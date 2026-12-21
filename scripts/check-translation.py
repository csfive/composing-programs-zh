#!/usr/bin/env python3
"""Automated translation & formatting audit script for Composing Programs (zh).

Checks Markdown chapters under docs/classic/ and docs/3ed/ for mechanical issues
specified in TRANSLATION.md and GLOSSARY.md so human/AI reviewers can focus on
accuracy, logic, and prose quality.

Hard checks (exit code 1 on any violation):
1. Frontmatter & legacy markup (source/sourceTitle, no ::: details INFO, no raw
   <iframe> or <img> tags).
2. Code fence conventions (no bare ```, no plain ```py, no ```scheme off, no Tabs).
3. Bold punctuation placement (no CJK punctuation inside **...**).
4. Zero residual italics (*...* / _..._) in prose and footnotes.
5. CJK-Latin spacing (including across Markdown link boundaries like 中的[Gleam).
6. No repeated English parentheticals (e.g. （local） twice in the same chapter).
7. Glossary drift & common typos (语句组 for suite, 点号记法/点号表示法/点表示法/点语法,
   基线条件, 元祖, 缺省, 堆栈, 数据系列, duplicated stray characters).

Style warnings (printed when --warnings is passed, or exit 1 with --strict):
- High-frequency translationese patterns (进行+动词 / 加以+动词).
- Dense double em-dash (——...——) parenthetical lines.
"""

from __future__ import annotations

import argparse
from collections import Counter
from dataclasses import dataclass
from pathlib import Path
import re
import sys
from typing import Iterable

DEFAULT_ROOTS = ("docs/classic", "docs/3ed")

# Hard-error terminology / typo rules: (regex, code, message)
HARD_TERM_RULES: tuple[tuple[re.Pattern[str], str, str], ...] = (
    (
        re.compile(r"语句组(?![成合])"),
        "glossary-suite",
        "术语漂移：「语句组」请统一为「语句块」（GLOSSARY.md: suite -> 语句块）",
    ),
    (
        re.compile(r"点号?(?:记法|表示法)|点语法"),
        "glossary-dot-notation",
        "术语漂移：dot notation 请统一为「点记法」（GLOSSARY.md）",
    ),
    (
        re.compile(r"基线条件|基本情形"),
        "glossary-base-case",
        "术语漂移：「基线条件 / 基本情形」请统一为「基本情况」（GLOSSARY.md: base case）",
    ),
    (
        re.compile(r"元祖"),
        "typo-tuple",
        "错别字：「元祖」应为「元组」",
    ),
    (
        re.compile(r"缺省"),
        "glossary-default",
        "术语漂移：「缺省」请统一为「默认」",
    ),
    (
        re.compile(r"堆栈(?!回溯)"),
        "glossary-stack",
        "术语漂移：「堆栈」请统一为「栈」（GLOSSARY.md: stack）",
    ),
    (
        re.compile(r"数据系列"),
        "typo-sequence",
        "形近错词：「数据系列」疑似应为「数据序列」",
    ),
    (
        re.compile(r"最后一个索引"),
        "typo-last-index",
        "搭配疑似有误：「最后一个索引」请核对是否应为「最后一个元素」",
    ),
)

# Duplicated character guard (excluding legitimate reduplications like 实实在在 / 对对)
DUP_CHAR_RE = re.compile(r"(将将|和和|的的|了了|把把|被被|就就|也也|都都|而而|且且)")
DUP_CHAR_ALLOW = ("实实在在",)

STYLE_RULES: tuple[tuple[re.Pattern[str], str, str], ...] = (
    (
        re.compile(r"进行[\u4e00-\u9fff]{2}"),
        "style-jinxing",
        "轻度翻译腔提示：「进行+动词」可检查能否精简为直接动词",
    ),
    (
        re.compile(r"加以[\u4e00-\u9fff]{2}"),
        "style-jiayi",
        "轻度翻译腔提示：「加以+动词」可检查能否精简为直接动词",
    ),
)

# Exclude pure index landing pages from frontmatter source requirement
INDEX_FILES = {"docs/3ed/index.md"}
MISANS_FONTS_CSS = Path(".vitepress/theme/fonts/misans/fonts.css")


def load_covered_regular_codepoints() -> set[int] | None:
    """Parse unicode-range codepoints covered by MiSans Regular (400) slices."""
    if not MISANS_FONTS_CSS.is_file():
        return None
    covered: set[int] = set()
    for line in MISANS_FONTS_CSS.read_text(encoding="utf-8").splitlines():
        if "font-weight:400" not in line and "font-weight: 400" not in line:
            continue
        m = re.search(r"unicode-range:\s*([^;]+)", line)
        if not m:
            continue
        for token in m.group(1).split(","):
            part = token.strip()
            if not part.upper().startswith("U+"):
                continue
            body = part[2:]
            if "-" in body:
                start_s, end_s = body.split("-", 1)
                covered.update(range(int(start_s, 16), int(end_s, 16) + 1))
            else:
                covered.add(int(body, 16))
    return covered


def check_font_coverage(files: list[Path]) -> list[Issue]:
    """Ensure all CJK chars in checked docs are covered by the MiSans Regular font slices."""
    covered = load_covered_regular_codepoints()
    if not covered:
        return []
    issues: list[Issue] = []
    for path in files:
        text = path.read_text(encoding="utf-8")
        missing = sorted(
            {ch for ch in text if "\u4e00" <= ch <= "\u9fff" and ord(ch) not in covered}
        )
        if missing:
            sample = "".join(missing[:16])
            suffix = f" 等 {len(missing)} 字" if len(missing) > 16 else ""
            issues.append(
                Issue(
                    path,
                    1,
                    "error",
                    "font-subset-stale",
                    f"字体子集缺少汉字「{sample}」{suffix}，请运行 `uv run --with fonttools --with brotli python scripts/build-fonts.py` 重建",
                )
            )
    return issues


@dataclass
class Issue:
    path: Path
    line: int
    severity: str  # "error" | "warning"
    code: str
    message: str
    snippet: str = ""


def iter_markdown_files(paths: Iterable[str]) -> list[Path]:
    result: list[Path] = []
    for raw in paths:
        p = Path(raw)
        if p.is_file() and p.suffix == ".md":
            result.append(p)
        elif p.is_dir():
            result.extend(sorted(p.rglob("*.md")))
    return sorted(set(result))


def strip_inline_non_prose(line: str, keep_link_text: bool = True) -> str:
    """Mask inline code, math, HTML tags, and URLs while preserving readable prose."""
    s = re.sub(r"`[^`]+`", " ", line)
    s = re.sub(r"\$\$[^$]+\$\$", " ", s)
    s = re.sub(r"\$[^$]+\$", " ", s)
    if keep_link_text:
        # Handle both [text](url) and [text](<url with parens>)
        s = re.sub(r"!?\[([^\]]*)\]\(<[^>]+>\)", r"\1", s)
        s = re.sub(r"!?\[([^\]]*)\]\([^)]+\)", r"\1", s)
    else:
        s = re.sub(r"!?\[[^\]]*\]\(<[^>]+>\)", " ", s)
        s = re.sub(r"!?\[[^\]]*\]\([^)]+\)", " ", s)
    s = re.sub(r"<https?://[^>]+>", " ", s)
    s = re.sub(r"<[^>]+>", " ", s)
    # Remove footnote reference markers like [^foo]
    s = re.sub(r"\[\^[^\]]+\]:?", " ", s)
    return s


def check_bold_spans(line: str) -> list[str]:
    """Return any **...** spans with leading/trailing CJK punctuation inside."""
    bad: list[str] = []
    # Mask inline code so `` `**` `` is not misparsed as bold opener
    masked = re.sub(r"`[^`]+`", lambda m: " " * len(m.group(0)), line)
    pos = 0
    while True:
        start = masked.find("**", pos)
        if start == -1:
            break
        end = masked.find("**", start + 2)
        if end == -1:
            break
        inner = masked[start + 2 : end]
        if inner and (inner[-1] in "。，、：；！？）】」" or inner[0] in "（【「"):
            bad.append(f"**{inner}**")
        pos = end + 2
    return bad


def check_file(path: Path) -> list[Issue]:
    issues: list[Issue] = []
    rel = path.as_posix()
    text = path.read_text(encoding="utf-8")
    lines = text.splitlines()

    # 1. Frontmatter & legacy markup
    if rel not in INDEX_FILES:
        if not text.startswith("---\n"):
            issues.append(Issue(path, 1, "error", "frontmatter-missing", "缺少顶部 YAML frontmatter"))
        else:
            fm_end = text.find("\n---", 4)
            fm = text[4:fm_end] if fm_end != -1 else ""
            if "source:" not in fm or "sourceTitle:" not in fm:
                issues.append(
                    Issue(path, 1, "error", "frontmatter-fields", "frontmatter 缺少 source 或 sourceTitle")
                )

    if "::: details INFO" in text:
        issues.append(Issue(path, 1, "error", "legacy-details", "存在旧版 `::: details INFO` 折叠块"))
    if "<iframe" in text.lower():
        issues.append(Issue(path, 1, "error", "raw-iframe", "存在裸 `<iframe>` 标签，请使用 ```py tutor"))
    if "<img " in text.lower():
        issues.append(Issue(path, 1, "error", "raw-img", "存在裸 `<img>` 标签，请使用 Markdown 图片语法"))

    in_fm = False
    in_code = False
    fence_char = ""
    in_math_block = False
    math_block_start_line = 0
    en_parens: dict[str, list[int]] = {}

    for idx, line in enumerate(lines, 1):
        if idx == 1 and line.strip() == "---":
            in_fm = True
            continue
        if in_fm:
            if line.strip() == "---":
                in_fm = False
            continue

        # Code fences
        m_fence = re.match(r"^(\s*)(`{3,}|~{3,})(.*)$", line)
        if m_fence:
            f_str, info = m_fence.group(2), m_fence.group(3).strip()
            if not in_code:
                in_code = True
                fence_char = f_str[0]
                if info == "":
                    issues.append(Issue(path, idx, "error", "bare-fence", "裸代码围栏，请标注语言（如 text）", line))
                elif info == "py":
                    issues.append(Issue(path, idx, "error", "py-fence", "普通 Python 代码块请用 ```python（非 ```py）", line))
                elif info.startswith("scheme off"):
                    issues.append(Issue(path, idx, "error", "scheme-off", "不再使用 `scheme off`，请改用 ```scheme", line))
            elif f_str[0] == fence_char and info == "":
                in_code = False
            continue

        if in_code:
            if "\t" in line:
                issues.append(Issue(path, idx, "error", "code-tab", "代码块内包含 Tab，请统一为 4 空格缩进", line[:60]))
            if re.search(r"\[\^[A-Za-z0-9_-]+\]", line):
                issues.append(
                    Issue(path, idx, "error", "footnote-in-code", "代码块内误写入 Markdown 脚注引用，请移到正文", line[:80])
                )
            continue

        # Block math
        if line.strip().startswith("$$"):
            stripped_math = line.strip()
            if re.search(r"\$\$\s*\[\^", stripped_math):
                issues.append(
                    Issue(path, idx, "error", "math-glued-footnote", "块级公式闭合 `$$` 后不应紧贴脚注引用，请移至前文", line[:80])
                )
            if stripped_math == "$$":
                if not in_math_block:
                    in_math_block = True
                    math_block_start_line = idx
                else:
                    in_math_block = False
            continue
        if in_math_block:
            continue

        # Nested blockquotes (> >) render double vertical borders in VitePress
        if re.match(r"^\s*>\s*>", line):
            issues.append(
                Issue(path, idx, "error", "nested-blockquote", "存在双层嵌套引用 `> >`，请改为单层引用 `>`", line[:80])
            )

        # 3. Bold punctuation
        for bad_bold in check_bold_spans(line):
            issues.append(
                Issue(path, idx, "error", "bold-inner-punct", f"中文标点不应放在加粗内侧：{bad_bold}", line[:80])
            )

        cleaned = strip_inline_non_prose(line, keep_link_text=True)
        no_bold = re.sub(r"\*\*[^*]+\*\*", "", cleaned)

        # 4. Residual italics
        for m in re.finditer(r"(?<!\*)\*(?!\s)([^*\n]+?)(?<!\s)\*(?!\*)", no_bold):
            issues.append(Issue(path, idx, "error", "residual-italic", f"残留星号斜体：{m.group(0)}", line[:80]))
        for m in re.finditer(r"(?<![A-Za-z0-9_])_(?!\s)([^_\n]+?)(?<!\s)_(?![A-Za-z0-9_])", no_bold):
            issues.append(Issue(path, idx, "error", "residual-italic", f"残留底线斜体：{m.group(0)}", line[:80]))

        # 5. CJK-Latin spacing (check rendered text with link brackets resolved)
        # Ignore lines that are headings/URLs/HTML; keep inline code as space so only real CJK+Latin clashes fire
        for m in re.finditer(r"[\u4e00-\u9fff][A-Za-z]|[A-Za-z][\u4e00-\u9fff]", cleaned):
            ctx = cleaned[max(0, m.start() - 6) : m.end() + 6]
            # Allow known compound tokens like 3ed / λ-calculus / C语言? Actually C 语言 has space in repo.
            issues.append(Issue(path, idx, "error", "cjk-latin-space", f"中英文之间缺少空格：「{ctx.strip()}」", line[:80]))
            break

        # 6. Repeated English parentheticals (only count definitions in prose, skip footnotes)
        if not line.lstrip().startswith("[^"):
            for m in re.finditer(r"（([A-Za-z][A-Za-z0-9 -]{2,30})）", cleaned):
                term = m.group(1).strip().lower()
                en_parens.setdefault(term, []).append(idx)

        # 7. Hard terminology & typo checks
        for pat, code, msg in HARD_TERM_RULES:
            for m in pat.finditer(cleaned):
                # Allow 「点记法」 itself (regex matches 点记法? Wait: exclude 点记法!)
                if code == "glossary-dot-notation" and m.group(0) == "点记法":
                    continue
                issues.append(Issue(path, idx, "error", code, f"{msg}（命中：{m.group(0)}）", line[:80]))

        # Duplicated stray characters
        for m in DUP_CHAR_RE.finditer(cleaned):
            span = cleaned[max(0, m.start() - 3) : m.end() + 3]
            if any(ok in span for ok in DUP_CHAR_ALLOW):
                continue
            issues.append(Issue(path, idx, "error", "dup-char", f"疑似叠字：「{span.strip()}」", line[:80]))

        # Style warnings
        for pat, code, msg in STYLE_RULES:
            for m in pat.finditer(cleaned):
                issues.append(Issue(path, idx, "warning", code, f"{msg}（{m.group(0)}）", line[:80]))

        if cleaned.count("——") >= 2:
            issues.append(
                Issue(path, idx, "warning", "style-double-emdash", "句中出现成对破折号插入语，可检查是否更适合拆句或用括号", line[:80])
            )

    if in_math_block:
        issues.append(
            Issue(path, math_block_start_line, "error", "math-unclosed", "存在未闭合或孤立的块级公式分隔符 `$$`")
        )

    for term, line_nums in sorted(en_parens.items()):
        if len(line_nums) >= 2:
            issues.append(
                Issue(
                    path,
                    line_nums[1],
                    "error",
                    "repeated-en-paren",
                    f"同章重复附英文括注 `（{term}）`（首次在 L{line_nums[0]}，重复在 L{', L'.join(map(str, line_nums[1:]))}）",
                )
            )

    return issues


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit Composing Programs Chinese translation files.")
    parser.add_argument("paths", nargs="*", default=list(DEFAULT_ROOTS), help="Markdown files or directories to check")
    parser.add_argument("--warnings", action="store_true", help="Also display style warnings (进行+动词, double em-dash)")
    parser.add_argument("--strict", action="store_true", help="Treat style warnings as errors (non-zero exit)")
    args = parser.parse_args()

    files = iter_markdown_files(args.paths)
    if not files:
        print("No Markdown files found.", file=sys.stderr)
        return 1

    all_issues: list[Issue] = []
    for f in files:
        all_issues.extend(check_file(f))
    all_issues.extend(check_font_coverage(files))

    errors = [i for i in all_issues if i.severity == "error"]
    warnings = [i for i in all_issues if i.severity == "warning"]

    for issue in errors:
        print(f"ERROR   {issue.path}:{issue.line} [{issue.code}] {issue.message}")

    if args.warnings or args.strict:
        for issue in warnings:
            print(f"WARNING {issue.path}:{issue.line} [{issue.code}] {issue.message}")

    err_by_code = Counter(i.code for i in errors)
    warn_by_code = Counter(i.code for i in warnings)
    print(f"\nChecked {len(files)} files: {len(errors)} error(s), {len(warnings)} style warning(s).")
    if err_by_code:
        print("  Errors by rule:  ", dict(err_by_code.most_common()))
    if warn_by_code:
        print("  Warnings by rule:", dict(warn_by_code.most_common()))

    if errors or (args.strict and warnings):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
