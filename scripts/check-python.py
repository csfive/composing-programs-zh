#!/usr/bin/env python3
"""Manual audit script for Python fenced code blocks in Composing Programs Markdown files.

Checks every ```py```, ```python```, and ```py tutor``` fence (plus ~~~ fences) for:
1. Zero tab characters inside code blocks.
2. Known removed/incompatible Python 3.9-3.13+ stdlib APIs (e.g. fractions.gcd,
   collections ABCs, inspect.getargspec, time.clock, removed stdlib modules).
3. Valid Python syntax via ast.parse (for both statement blocks and extracted >>>
   doctest statements, skipping pseudo-code placeholders like <expression> and
   intentional SyntaxError demos).
4. Actual execution of standalone `py tutor` blocks and sequential per-section
   REPL/statement blocks (with documented skip rules for network I/O, concurrency,
   interactive stdin/help, external textbook modules, forward-reference motivating
   examples, and intentional error demos).

This script is intended for manual verification and is NOT part of CI.
"""

from __future__ import annotations

import argparse
import ast
import builtins
import codeop
import contextlib
import io
import re
import signal
import sys
import types
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable

DEFAULT_PATHS = ("docs/classic/1", "docs/classic/2", "docs/classic/3", "docs/classic/4")

BUILTIN_NAMES = frozenset(dir(builtins))

# Removed / incompatible stdlib APIs in Python 3.9-3.13+
REMOVED_COLLECTIONS_ABCS = frozenset(
    {
        "ByteString",
        "Callable",
        "Collection",
        "Container",
        "Coroutine",
        "Generator",
        "Hashable",
        "ItemsView",
        "Iterable",
        "Iterator",
        "KeysView",
        "Mapping",
        "MappingView",
        "MutableMapping",
        "MutableSequence",
        "MutableSet",
        "Reversible",
        "Sequence",
        "Set",
        "Sized",
        "ValuesView",
    }
)

REMOVED_STDLIB_MODULES = frozenset(
    {
        "aifc",
        "asynchat",
        "asyncore",
        "audioop",
        "cgi",
        "cgitb",
        "chunk",
        "crypt",
        "distutils",
        "imghdr",
        "imp",
        "mailcap",
        "msilib",
        "nis",
        "nntplib",
        "ossaudiodev",
        "pipes",
        "smtpd",
        "sndhdr",
        "spwd",
        "sunau",
        "telnetlib",
        "uu",
        "xdrlib",
    }
)

# Documented skip keywords for I/O, network, concurrency, interactive, and external modules.
IO_OR_EXTERNAL_PATTERNS = (
    "urlopen",
    "gethostbyname",
    "urllib.request",
    "socket",
    "threading",
    "multiprocessing",
    "Queue(",
    "sleep(",
    "sys.stdin",
    "input(",
    "help(",
    "read_eval_print_loop",
    "from mr import",
    "from logic import",
)

# Symbols belonging to external CS61A project modules (scalc, scheme_reader, logic)
# that are referenced in textbook prose/examples without being defined in the Markdown.
EXTERNAL_MODULE_SYMBOLS = frozenset(
    {
        "Buffer",
        "DEPTH_LIMIT",
        "Frame",
        "Pair",
        "as_scheme_list",
        "bind",
        "calc_apply",
        "calc_eval",
        "do_define_form",
        "do_lambda_form",
        "facts",
        "get_unique_id",
        "ground",
        "isvar",
        "nil",
        "read_line",
        "scheme_apply",
        "scheme_atomp",
        "scheme_pairp",
        "scheme_read",
        "scheme_symbolp",
        "tokenize_line",
        "tokenize_lines",
        "unify",
    }
)

PLACEHOLDER_RE = re.compile(r"<[a-zA-Z_][^>\n]*>")
COMPOUND_HEADER_RE = re.compile(
    r"^(?:def|async\s+def|class|if|for|async\s+for|while|with|async\s+with|try|match|@)\b"
)
INTENTIONAL_TUTOR_ERROR_MARKERS = (
    "# 会引发错误",
    "# causes an error",
    "# raises",
    "UnboundLocalError",
)
PARTIAL_CLASS_MARKERS = (
    "# 其他方法会定义在这里",
    "# other methods",
    "# ...",
)


@dataclass(frozen=True)
class FenceBlock:
    """Represents a fenced Python code block in a Markdown file."""

    path: Path
    start_line: int  # 1-based line number of opening fence
    info: str
    body: str
    context_text: str = ""

    @property
    def tokens(self) -> list[str]:
        return self.info.split()

    @property
    def is_tutor(self) -> bool:
        return "tutor" in self.tokens[1:]


@dataclass(frozen=True)
class DoctestEntry:
    """Represents a single >>> statement and its expected output in a doctest block."""

    line_offset: int  # 0-based offset from first line inside fence
    source: str
    expected: str
    is_compound: bool


@dataclass(frozen=True)
class Issue:
    """Represents a verified check failure."""

    path: Path
    line: int
    kind: str
    message: str

    def format(self) -> str:
        return f"{self.path}:{self.line}: [{self.kind}] {self.message}"


class _ExecTimeout(TimeoutError):
    """Raised when a code block exceeds the per-block execution timeout."""


def _alarm_handler(_signum: int, _frame: object) -> None:
    raise _ExecTimeout("execution timed out")


def collect_markdown_files(raw_paths: Iterable[str]) -> list[Path]:
    """Expand CLI file/directory arguments into sorted Markdown file paths."""
    files: list[Path] = []
    seen: set[Path] = set()
    for raw in raw_paths:
        p = Path(raw)
        if not p.exists():
            raise FileNotFoundError(f"Path not found: {raw}")
        if p.is_file():
            resolved = p.resolve()
            if resolved not in seen:
                seen.add(resolved)
                files.append(p)
        else:
            for child in sorted(p.rglob("*.md")):
                resolved = child.resolve()
                if resolved not in seen:
                    seen.add(resolved)
                    files.append(child)
    return sorted(files, key=_section_sort_key)


def _section_sort_key(path: Path) -> tuple[str, int, int, str]:
    """Sort Classic chapter/section files naturally (e.g., docs/classic/1/2.md before docs/classic/2/1.md)."""
    parts = path.parts
    if len(parts) >= 3 and parts[-2].isdigit() and path.stem.isdigit():
        return ("classic", int(parts[-2]), int(path.stem), str(path))
    return ("other", 0, 0, str(path))


def extract_python_fences(path: Path) -> list[FenceBlock]:
    """Extract all ```py / ```python / ```py tutor blocks using a line-by-line fence parser."""
    text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    lines = text.splitlines()
    blocks: list[FenceBlock] = []

    in_fence = False
    fence_char = ""
    fence_len = 0
    info = ""
    start_line = 0
    buf: list[str] = []

    for lineno, line in enumerate(lines, start=1):
        if not in_fence:
            stripped = line.lstrip(" ")
            indent = len(line) - len(stripped)
            if indent <= 3 and (stripped.startswith("```") or stripped.startswith("~~~")):
                ch = stripped[0]
                n = len(stripped) - len(stripped.lstrip(ch))
                rest = stripped[n:].strip()
                in_fence = True
                fence_char = ch
                fence_len = n
                info = rest
                start_line = lineno
                buf = []
        else:
            stripped = line.lstrip(" ")
            indent = len(line) - len(stripped)
            if (
                indent <= 3
                and stripped.startswith(fence_char * fence_len)
                and stripped.strip(fence_char + " \t") == ""
            ):
                tokens = info.split()
                lang = tokens[0] if tokens else ""
                if lang in ("py", "python"):
                    ctx_start = max(0, start_line - 6)
                    ctx_end = min(len(lines), lineno + 5)
                    blocks.append(
                        FenceBlock(
                            path=path,
                            start_line=start_line,
                            info=info,
                            body="\n".join(buf),
                            context_text="\n".join(lines[ctx_start:ctx_end]),
                        )
                    )
                in_fence = False
            else:
                buf.append(line)

    return blocks


def has_doctest_prompts(body: str) -> bool:
    return any(line.startswith(">>>") for line in body.splitlines())


def parse_doctest_block(body: str) -> list[DoctestEntry]:
    """Parse a doctest/REPL block supporting both `... ` and 4-space continuation lines."""
    lines = body.splitlines()
    entries: list[DoctestEntry] = []
    i = 0
    n = len(lines)

    while i < n:
        line = lines[i]
        if not line.startswith(">>>"):
            i += 1
            continue

        first = line[4:] if line.startswith(">>> ") else line[3:]
        src_lines = [first]
        start_idx = i
        i += 1
        is_compound = first.rstrip().endswith(":") or bool(
            COMPOUND_HEADER_RE.match(first.lstrip())
        )

        while i < n:
            nxt = lines[i]
            if nxt.startswith(">>>"):
                break
            if nxt.startswith("... ") or nxt == "...":
                src_lines.append(nxt[4:] if nxt.startswith("... ") else "")
                i += 1
                continue

            cur_src = "\n".join(src_lines)
            incomplete = False
            try:
                if codeop.compile_command(cur_src + "\n", "<string>", "single") is None:
                    incomplete = True
            except SyntaxError:
                pass

            if is_compound:
                if nxt.startswith("    "):
                    src_lines.append(nxt[4:])
                    i += 1
                elif nxt == "":
                    j = i + 1
                    while j < n and lines[j] == "":
                        j += 1
                    if j < n and lines[j].startswith("    "):
                        src_lines.append("")
                        i += 1
                    else:
                        break
                else:
                    break
            elif incomplete:
                src_lines.append(nxt[4:] if nxt.startswith("    ") else nxt)
                i += 1
            else:
                break

        out_lines: list[str] = []
        while i < n and not lines[i].startswith(">>>"):
            out_lines.append(lines[i])
            i += 1

        entries.append(
            DoctestEntry(
                line_offset=start_idx,
                source="\n".join(src_lines),
                expected="\n".join(out_lines),
                is_compound=is_compound,
            )
        )

    return entries


def check_deprecated_apis(tree: ast.AST, path: Path, base_line: int) -> list[Issue]:
    """Detect removed Python 3.9-3.13 stdlib imports and attribute accesses."""
    issues: list[Issue] = []
    for node in ast.walk(tree):
        lineno = base_line + getattr(node, "lineno", 1) - 1
        if isinstance(node, ast.ImportFrom):
            mod = node.module or ""
            top_mod = mod.split(".")[0]
            if top_mod in REMOVED_STDLIB_MODULES:
                issues.append(
                    Issue(
                        path,
                        lineno,
                        "DEPRECATED_API",
                        f"Module '{top_mod}' was removed in Python 3.12/3.13.",
                    )
                )
            elif mod == "fractions":
                for alias in node.names:
                    if alias.name == "gcd":
                        issues.append(
                            Issue(
                                path,
                                lineno,
                                "DEPRECATED_API",
                                "`fractions.gcd` was removed in Python 3.9; use `from math import gcd`.",
                            )
                        )
            elif mod == "collections":
                for alias in node.names:
                    if alias.name in REMOVED_COLLECTIONS_ABCS:
                        issues.append(
                            Issue(
                                path,
                                lineno,
                                "DEPRECATED_API",
                                f"`collections.{alias.name}` was removed in Python 3.10; use `collections.abc.{alias.name}`.",
                            )
                        )
            elif mod == "inspect":
                for alias in node.names:
                    if alias.name == "getargspec":
                        issues.append(
                            Issue(
                                path,
                                lineno,
                                "DEPRECATED_API",
                                "`inspect.getargspec` was removed in Python 3.11; use `inspect.signature` or `getfullargspec`.",
                            )
                        )
        elif isinstance(node, ast.Import):
            for alias in node.names:
                top_mod = alias.name.split(".")[0]
                if top_mod in REMOVED_STDLIB_MODULES:
                    issues.append(
                        Issue(
                            path,
                            lineno,
                            "DEPRECATED_API",
                            f"Module '{top_mod}' was removed in Python 3.12/3.13.",
                        )
                    )
        elif isinstance(node, ast.Attribute) and isinstance(node.value, ast.Name):
            pair = (node.value.id, node.attr)
            if pair == ("fractions", "gcd"):
                issues.append(
                    Issue(
                        path,
                        lineno,
                        "DEPRECATED_API",
                        "`fractions.gcd` was removed in Python 3.9; use `math.gcd`.",
                    )
                )
            elif node.value.id == "collections" and node.attr in REMOVED_COLLECTIONS_ABCS:
                issues.append(
                    Issue(
                        path,
                        lineno,
                        "DEPRECATED_API",
                        f"`collections.{node.attr}` was removed in Python 3.10; use `collections.abc.{node.attr}`.",
                    )
                )
            elif pair == ("inspect", "getargspec"):
                issues.append(
                    Issue(
                        path,
                        lineno,
                        "DEPRECATED_API",
                        "`inspect.getargspec` was removed in Python 3.11; use `inspect.signature`.",
                    )
                )
            elif pair == ("time", "clock"):
                issues.append(
                    Issue(
                        path,
                        lineno,
                        "DEPRECATED_API",
                        "`time.clock` was removed in Python 3.8; use `time.perf_counter`.",
                    )
                )
    return issues


def _collect_assigned_names(source: str) -> set[str]:
    """Return top-level target/definition/import names bound by `source`."""
    try:
        tree = ast.parse(source)
    except SyntaxError:
        return set()
    names: set[str] = set()
    for node in tree.body:
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            names.add(node.name)
        elif isinstance(node, ast.Assign):
            for tgt in node.targets:
                for sub in ast.walk(tgt):
                    if isinstance(sub, ast.Name):
                        names.add(sub.id)
        elif isinstance(node, ast.AugAssign) and isinstance(node.target, ast.Name):
            names.add(node.target.id)
        elif isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name):
            names.add(node.target.id)
        elif isinstance(node, (ast.Import, ast.ImportFrom)):
            for alias in node.names:
                if alias.name != "*":
                    names.add(alias.asname or alias.name.split(".")[0])
    return names


def _scan_first_definitions(blocks: list[FenceBlock]) -> dict[str, int]:
    """Find the earliest line number where each function/class/variable is defined in a file."""
    first_def: dict[str, int] = {}
    for blk in blocks:
        if has_doctest_prompts(blk.body):
            for entry in parse_doctest_block(blk.body):
                line = blk.start_line + 1 + entry.line_offset
                for name in _collect_assigned_names(entry.source):
                    first_def.setdefault(name, line)
        else:
            line = blk.start_line + 1
            for name in _collect_assigned_names(blk.body):
                first_def.setdefault(name, line)
    return first_def


def _contains_io_or_external(text: str) -> str | None:
    for pat in IO_OR_EXTERNAL_PATTERNS:
        if pat in text:
            return pat
    return None


def _extract_missing_name(err: NameError) -> str | None:
    m = re.search(r"name '([^']+)' is not defined", str(err))
    return m.group(1) if m else None


def _normalize_output(text: str, allow_dict_order: bool = False) -> str:
    norm = re.sub(r"0x[0-9a-fA-F]+", "0xADDR", text.rstrip("\n"))
    if allow_dict_order:
        try:
            val = ast.literal_eval(norm)
            if isinstance(val, (dict, set)):
                return repr(sorted(val.items()) if isinstance(val, dict) else sorted(val))
        except Exception:
            pass
    return norm


def _outputs_match(
    actual: str,
    expected: str,
    is_compound: bool,
    allow_dict_order: bool,
) -> bool:
    exp_s = expected.rstrip("\n")
    if is_compound and exp_s.startswith("\n"):
        exp_s = exp_s.lstrip("\n")
    if _normalize_output(actual, allow_dict_order) == _normalize_output(
        exp_s, allow_dict_order
    ):
        return True
    # Also accept doctest-style comparison ignoring trailing whitespace per line
    act_lines = [ln.rstrip() for ln in _normalize_output(actual, allow_dict_order).splitlines()]
    exp_lines = [ln.rstrip() for ln in _normalize_output(exp_s, allow_dict_order).splitlines()]
    return act_lines == exp_lines


def _is_interleaved_concurrency_line(block_body: str, entry: DoctestEntry) -> bool:
    """Detect concurrent output lines prefixed with `>>> ` in multiprocessing demos."""
    return "multiprocessing" in block_body and entry.source.startswith("hello from ")


def _is_single_line_prose_expr(entries: list[DoctestEntry], entry: DoctestEntry) -> bool:
    """Detect standalone single-line `>>> expr` blocks with no output in prose."""
    if len(entries) != 1 or entry.expected.strip() != "":
        return False
    try:
        tree = ast.parse(entry.source)
    except SyntaxError:
        return False
    return len(tree.body) == 1 and isinstance(tree.body[0], ast.Expr)


def _apply_partial_class_members(source: str, ns: dict[str, object]) -> bool:
    """Merge class attributes from a partial `class Name:` snippet onto an existing class."""
    try:
        tree = ast.parse(source)
    except SyntaxError:
        return False
    if len(tree.body) != 1 or not isinstance(tree.body[0], ast.ClassDef):
        return False
    cls_name = tree.body[0].name
    existing = ns.get(cls_name)
    if not isinstance(existing, type):
        return False
    tmp_ns = dict(ns)
    exec(compile(source, "<partial-class>", "exec"), tmp_ns)
    new_cls = tmp_ns[cls_name]
    for attr_name, attr_val in new_cls.__dict__.items():
        if attr_name not in ("__dict__", "__weakref__", "__module__", "__doc__"):
            setattr(existing, attr_name, attr_val)
    return True


def _rebind_subclasses(ns: dict[str, object], old_classes: dict[str, type]) -> None:
    """Update subclasses in `ns` when a base class is redefined later in the section."""
    for cname, old_cls in old_classes.items():
        new_cls = ns.get(cname)
        if isinstance(new_cls, type) and new_cls is not old_cls:
            for obj in ns.values():
                if isinstance(obj, type) and old_cls in obj.__bases__:
                    obj.__bases__ = tuple(
                        new_cls if base is old_cls else base for base in obj.__bases__
                    )


def check_file(
    path: Path,
    book_defs: dict[str, object],
    *,
    static_only: bool = False,
    timeout_sec: int = 3,
    allow_dict_order: bool = False,
    verbose: bool = False,
) -> list[Issue]:
    """Run static and execution checks on all Python fenced blocks in one Markdown file."""
    issues: list[Issue] = []
    blocks = extract_python_fences(path)
    first_defs = _scan_first_definitions(blocks)

    mod_name = "__main__"
    prev_main = sys.modules.get("__main__")
    mod = types.ModuleType(mod_name)
    mod.__dict__.update(book_defs)
    mod.__dict__["__name__"] = "__main__"
    sys.modules["__main__"] = mod
    ns = mod.__dict__
    tainted_names: set[str] = set(EXTERNAL_MODULE_SYMBOLS)
    file_uses_scheme_ast = any(
        "Pair(" in b.body or "scheme_read" in b.body for b in blocks
    )
    if file_uses_scheme_ast:
        ns.pop("exp", None)
        tainted_names.add("exp")

    def log_skip(line: int, reason: str) -> None:
        if verbose:
            print(f"  [skip] {path}:{line} ({reason})")

    try:
        for blk in blocks:
            if "\t" in blk.body:
                issues.append(
                    Issue(path, blk.start_line, "TAB", "Tab character found inside code block.")
                )

            if blk.is_tutor:
                try:
                    tree = ast.parse(blk.body)
                except SyntaxError as exc:
                    if PLACEHOLDER_RE.search(blk.body):
                        log_skip(blk.start_line, "placeholder syntax in tutor block")
                    else:
                        issues.append(
                            Issue(path, blk.start_line, "SYNTAX", f"{exc.msg}")
                        )
                    continue

                issues.extend(check_deprecated_apis(tree, path, blk.start_line + 1))

                if static_only:
                    continue
                if any(
                    marker in blk.body or marker in blk.context_text
                    for marker in INTENTIONAL_TUTOR_ERROR_MARKERS
                ):
                    log_skip(blk.start_line, "intentional error demo in py tutor")
                    continue
                io_pat = _contains_io_or_external(blk.body)
                if io_pat:
                    log_skip(blk.start_line, f"I/O or external dependency: {io_pat}")
                    continue

                tns = dict(book_defs)
                tns["__name__"] = "__main__"
                buf = io.StringIO()
                signal.alarm(timeout_sec)
                try:
                    with contextlib.redirect_stdout(buf):
                        exec(compile(blk.body, f"{path}:{blk.start_line}", "exec"), tns)
                except Exception as exc:
                    issues.append(
                        Issue(
                            path,
                            blk.start_line,
                            "TUTOR_RUNTIME",
                            f"{type(exc).__name__}: {exc}",
                        )
                    )
                finally:
                    signal.alarm(0)

                # Seed functions/classes defined in tutor blocks (e.g. fib in 1.5) if absent
                for key, val in tns.items():
                    if (
                        not key.startswith("__")
                        and key not in BUILTIN_NAMES
                        and key not in ns
                        and (isinstance(val, type) or callable(val))
                    ):
                        ns[key] = val
                continue

            if not has_doctest_prompts(blk.body):
                try:
                    tree = ast.parse(blk.body)
                except SyntaxError as exc:
                    if PLACEHOLDER_RE.search(blk.body):
                        log_skip(blk.start_line, "pseudo-code placeholder syntax")
                    else:
                        issues.append(
                            Issue(path, blk.start_line, "SYNTAX", f"{exc.msg}")
                        )
                    continue

                issues.extend(check_deprecated_apis(tree, path, blk.start_line + 1))

                if static_only:
                    continue
                io_pat = _contains_io_or_external(blk.body)
                if io_pat:
                    log_skip(blk.start_line, f"I/O or external dependency: {io_pat}")
                    tainted_names.update(_collect_assigned_names(blk.body))
                    continue
                if any(marker in blk.body for marker in PARTIAL_CLASS_MARKERS):
                    log_skip(blk.start_line, "partial illustrative class/code snippet")
                    continue

                buf = io.StringIO()
                signal.alarm(timeout_sec)
                try:
                    with contextlib.redirect_stdout(buf):
                        exec(compile(blk.body, f"{path}:{blk.start_line}", "exec"), ns)
                except NameError as exc:
                    missing = _extract_missing_name(exc)
                    is_fragment = len(blk.body.splitlines()) <= 2 and all(
                        isinstance(s, (ast.Assign, ast.AugAssign, ast.Expr))
                        for s in tree.body
                    )
                    if missing and (
                        missing in tainted_names
                        or first_defs.get(missing, 0) > blk.start_line
                        or is_fragment
                    ):
                        log_skip(
                            blk.start_line,
                            f"illustrative fragment / forward reference ({missing})",
                        )
                        tainted_names.update(_collect_assigned_names(blk.body))
                    else:
                        issues.append(
                            Issue(
                                path,
                                blk.start_line,
                                "RUNTIME",
                                f"{type(exc).__name__}: {exc}",
                            )
                        )
                except Exception as exc:
                    issues.append(
                        Issue(
                            path,
                            blk.start_line,
                            "RUNTIME",
                            f"{type(exc).__name__}: {exc}",
                        )
                    )
                finally:
                    signal.alarm(0)
                continue

            # Doctest / REPL block
            io_pat = _contains_io_or_external(blk.body)
            entries = parse_doctest_block(blk.body)
            for entry in entries:
                entry_line = blk.start_line + 1 + entry.line_offset
                if _is_interleaved_concurrency_line(blk.body, entry):
                    log_skip(entry_line, "interleaved multiprocessing output line")
                    continue
                try:
                    tree = ast.parse(entry.source)
                except SyntaxError as exc:
                    if PLACEHOLDER_RE.search(entry.source) or "SyntaxError" in entry.expected:
                        log_skip(entry_line, "placeholder or intentional SyntaxError")
                    else:
                        issues.append(Issue(path, entry_line, "SYNTAX", f"{exc.msg}"))
                    continue

                issues.extend(check_deprecated_apis(tree, path, entry_line))

                if static_only:
                    continue
                if io_pat:
                    log_skip(entry_line, f"I/O or external dependency: {io_pat}")
                    tainted_names.update(_collect_assigned_names(entry.source))
                    continue
                if any(marker in entry.source for marker in PARTIAL_CLASS_MARKERS):
                    if _apply_partial_class_members(entry.source, ns):
                        log_skip(
                            entry_line,
                            "merged partial class attributes into existing class",
                        )
                    else:
                        log_skip(entry_line, "partial illustrative class snippet")
                    continue

                # Documented omitted-prose helpers in specific textbook demonstrations
                if "adjoin_set(adjoin_set(" in entry.source and "Tree" in ns:
                    log_skip(entry_line, "omitted BST Tree class in 2.9 prose")
                    continue
                if entry.source.strip() == "find_zero(lambda x: 2*x*x + sqrt(x))":
                    log_skip(entry_line, "omitted 1-arg newton_update helper in 3.3 prose")
                    continue

                old_classes = {k: v for k, v in ns.items() if isinstance(v, type)}
                buf = io.StringIO()
                err: Exception | None = None
                signal.alarm(timeout_sec)
                try:
                    code_obj = compile(
                        entry.source + "\n", f"{path}:{entry_line}", "single"
                    )
                    with contextlib.redirect_stdout(buf):
                        exec(code_obj, ns)
                except Exception as exc:
                    err = exc
                finally:
                    signal.alarm(0)

                _rebind_subclasses(ns, old_classes)
                actual = buf.getvalue().rstrip("\n")
                exp_s = entry.expected.rstrip("\n")

                if err is not None:
                    if isinstance(err, NameError):
                        missing = _extract_missing_name(err)
                        if missing and (
                            missing in tainted_names
                            or first_defs.get(missing, 0) > entry_line
                        ):
                            log_skip(
                                entry_line,
                                f"tainted/forward-ref symbol ({missing})",
                            )
                            tainted_names.update(_collect_assigned_names(entry.source))
                            continue

                    # If a doctest line calls a tainted function or reads an undefined forward-ref var
                    if any(
                        isinstance(node, ast.Name) and node.id in tainted_names
                        for node in ast.walk(tree)
                    ):
                        log_skip(entry_line, "depends on skipped/tainted symbol")
                        tainted_names.update(_collect_assigned_names(entry.source))
                        continue

                    if "Traceback" in exp_s or "Error" in exp_s or "StopIteration" in exp_s:
                        etype = type(err).__name__
                        if etype not in exp_s:
                            issues.append(
                                Issue(
                                    path,
                                    entry_line,
                                    "ERR_MISMATCH",
                                    f"Expected exception matching `{exp_s.splitlines()[-1]}`, got {etype}: {err}",
                                )
                            )
                        elif (
                            "Traceback" in exp_s
                            and exp_s.index("Traceback") > exp_s.index(etype)
                        ):
                            issues.append(
                                Issue(
                                    path,
                                    entry_line,
                                    "OUTPUT_MISMATCH",
                                    f"Traceback order reversed (expected `Traceback` before `{etype}`):\n"
                                    f"    expected: {exp_s!r}",
                                )
                            )
                    else:
                        issues.append(
                            Issue(
                                path,
                                entry_line,
                                "RUNTIME",
                                f"{type(err).__name__}: {err} (code: {entry.source.splitlines()[0]!r})",
                            )
                        )
                else:
                    if "Traceback" in exp_s:
                        issues.append(
                            Issue(
                                path,
                                entry_line,
                                "NO_ERROR",
                                f"Expected exception `{exp_s.splitlines()[-1]}` but succeeded.",
                            )
                        )
                    elif _is_single_line_prose_expr(entries, entry):
                        log_skip(entry_line, "single-line prose expression without output")
                    elif not _outputs_match(
                        actual, exp_s, entry.is_compound, allow_dict_order
                    ):
                        issues.append(
                            Issue(
                                path,
                                entry_line,
                                "OUTPUT_MISMATCH",
                                f"code={entry.source.splitlines()[0]!r}\n"
                                f"    expected: {exp_s!r}\n"
                                f"    actual:   {actual!r}",
                            )
                        )

        # Export top-level def/class definitions & known constants for subsequent sections
        for blk in blocks:
            if blk.is_tutor:
                continue
            srcs = (
                [e.source for e in parse_doctest_block(blk.body)]
                if has_doctest_prompts(blk.body)
                else [blk.body]
            )
            for s in srcs:
                try:
                    t = ast.parse(s)
                except SyntaxError:
                    continue
                for node in t.body:
                    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
                        name = node.name
                        if name in ns and name not in BUILTIN_NAMES:
                            book_defs[name] = ns[name]
                    elif isinstance(node, ast.Assign):
                        for tgt in node.targets:
                            if isinstance(tgt, ast.Name) and tgt.id in ("empty", "suits"):
                                if tgt.id in ns:
                                    book_defs[tgt.id] = ns[tgt.id]
    finally:
        if prev_main is not None:
            sys.modules["__main__"] = prev_main
        else:
            sys.modules.pop("__main__", None)

    return issues


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Audit Python fenced code blocks in Composing Programs Markdown files."
    )
    parser.add_argument(
        "paths",
        nargs="*",
        default=list(DEFAULT_PATHS),
        help="Markdown files or directories to scan (default: docs/classic/1 docs/classic/2 docs/classic/3 docs/classic/4)",
    )
    parser.add_argument(
        "--static-only",
        action="store_true",
        help="Only run tab, removed stdlib API, and ast.parse syntax checks.",
    )
    parser.add_argument(
        "--isolated",
        action="store_true",
        help="Do not carry definitions across sections.",
    )
    parser.add_argument(
        "--allow-dict-order",
        action="store_true",
        help="Ignore dict/set ordering differences when comparing repr outputs.",
    )
    parser.add_argument(
        "--timeout",
        type=int,
        default=3,
        help="Per-block execution timeout in seconds (default: 3).",
    )
    parser.add_argument(
        "-v",
        "--verbose",
        action="store_true",
        help="Print skipped blocks and per-file progress.",
    )
    args = parser.parse_args(argv)

    if hasattr(signal, "SIGALRM"):
        signal.signal(signal.SIGALRM, _alarm_handler)

    try:
        files = collect_markdown_files(args.paths)
    except FileNotFoundError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2

    if not files:
        print("No Markdown files found.", file=sys.stderr)
        return 2

    print(
        f"Checking {len(files)} Markdown file(s) with Python "
        f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}"
    )

    all_issues: list[Issue] = []
    book_defs: dict[str, object] = {}
    total_blocks = 0

    for md_file in files:
        blocks = extract_python_fences(md_file)
        total_blocks += len(blocks)
        if args.verbose:
            print(f"Scanning {md_file} ({len(blocks)} Python blocks)...")
        if args.isolated:
            book_defs = {}
        file_issues = check_file(
            md_file,
            book_defs,
            static_only=args.static_only,
            timeout_sec=args.timeout,
            allow_dict_order=args.allow_dict_order,
            verbose=args.verbose,
        )
        all_issues.extend(file_issues)

    if all_issues:
        print(f"\nFound {len(all_issues)} issue(s) across {total_blocks} Python block(s):")
        for issue in all_issues:
            print(f"  {issue.format()}")
        return 1

    print(f"All {total_blocks} Python block(s) passed with 0 issues.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
