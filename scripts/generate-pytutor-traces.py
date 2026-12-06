#!/usr/bin/env python3
"""Generate static Python Tutor execution traces for all `py tutor` fences in docs/."""

from __future__ import annotations

import bdb
import gc
import inspect
import json
import math
import pathlib
import re
import types
from typing import Any

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOCS_DIR = ROOT / "docs"
OUTPUT_PATH = ROOT / ".vitepress" / "data" / "pytutor-traces.json"

FENCE_RE = re.compile(r"```(?:py|python)\s+tutor([^\n]*)\n(.*?)```", re.DOTALL)
MAX_STEPS = 500
BUILTIN_FUNC_TYPES = (
    types.BuiltinFunctionType,
    types.BuiltinMethodType,
    types.MethodDescriptorType,
    types.WrapperDescriptorType,
)


def hash_tutor_code(code: str) -> str:
    """Return a deterministic 16-hex-char dual 32-bit FNV-1a hash matching TypeScript."""
    data = code.encode("utf-8")
    h1 = 0x811C9DC5
    h2 = 0x050C5D1F
    for byte in data:
        h1 = ((h1 ^ byte) * 0x01000193) & 0xFFFFFFFF
        h2 = ((h2 ^ (byte ^ 0x5A)) * 0x01000193) & 0xFFFFFFFF
    return f"{h1:08x}{h2:08x}"


class FrameRecord:
    """Metadata for a traced Python stack frame kept alive for the whole trace."""

    def __init__(
        self,
        fid: int,
        frame: types.FrameType,
        func_name: str,
        parent_id: int | None,
    ) -> None:
        self.id = fid
        self.frame = frame
        self.func_name = func_name
        self.parent_id = parent_id
        self.active = True
        self.return_val: Any = None
        self.has_return_val = False
        # Snapshot of locals to preserve bindings across return/mutation safely
        self.cached_locals: dict[str, Any] = {}


class EnvDiagramTracer(bdb.Bdb):
    """Traces `<string>` execution frames into structured environment diagram steps."""

    def __init__(self) -> None:
        super().__init__()
        self.frames_in_order: list[FrameRecord] = []
        self.frame_to_record: dict[int, FrameRecord] = {}
        self.call_stack: list[FrameRecord] = []
        # Reserve id=0 strictly for Global frame (<module>)
        self.next_frame_id = 1

        self.heap_ids: dict[int, str] = {}
        self.next_heap_id = 1
        self.keep_alive: list[Any] = []
        self.func_parent_frame: dict[int, int] = {}

        self.steps: list[dict[str, Any]] = []
        self.prev_line: int | None = None
        self.uncaught_exception_step_index: int | None = None
        self.in_exception_unwind = False

    def reset_for_run(self) -> None:
        self.reset()
        self.frames_in_order.clear()
        self.frame_to_record.clear()
        self.call_stack.clear()
        self.next_frame_id = 1
        self.heap_ids.clear()
        self.next_heap_id = 1
        self.keep_alive.clear()
        self.func_parent_frame.clear()
        self.steps.clear()
        self.prev_line = None
        self.uncaught_exception_step_index = None
        self.in_exception_unwind = False

    def _hold(self, obj: Any) -> None:
        self.keep_alive.append(obj)

    def _get_heap_id(self, obj: Any) -> str:
        key = id(obj)
        existing = self.heap_ids.get(key)
        if existing is not None:
            return existing
        hid = f"h{self.next_heap_id}"
        self.next_heap_id += 1
        self.heap_ids[key] = hid
        self._hold(obj)
        return hid

    def _register_function_parent(self, fn: types.FunctionType) -> int:
        key = id(fn)
        if key in self.func_parent_frame:
            return self.func_parent_frame[key]
        self._hold(fn)

        qualname = getattr(fn, "__qualname__", fn.__name__)
        if "<locals>" not in qualname:
            parent_id = 0
        else:
            # Find enclosing function name before the last `.`<locals>.<name>
            marker = ".<locals>."
            idx = qualname.rfind(marker)
            prefix = qualname[:idx] if idx != -1 else ""
            enclosing_name = prefix.rsplit(".", 1)[-1] if prefix else ""
            parent_id = 0
            for rec in reversed(self.call_stack):
                if rec.frame.f_code.co_name == enclosing_name or rec.func_name == enclosing_name:
                    parent_id = rec.id
                    break
        self.func_parent_frame[key] = parent_id
        return parent_id

    def _resolve_called_function(self, frame: types.FrameType) -> types.FunctionType | None:
        frame_cells = {
            id(ref)
            for ref in gc.get_referents(frame)
            if type(ref).__name__ == "cell"
        }
        candidates: list[types.FunctionType] = []
        for item in self.keep_alive:
            if isinstance(item, types.FunctionType) and item.__code__ is frame.f_code:
                candidates.append(item)

        if not candidates:
            # Fallback for immediately invoked lambdas not yet stored in locals
            candidates = [
                obj
                for obj in gc.get_referrers(frame.f_code)
                if isinstance(obj, types.FunctionType) and obj.__code__ is frame.f_code
            ]
        if not candidates:
            return None

        if len(candidates) == 1:
            return candidates[0]

        for fn in candidates:
            closure = fn.__closure__ or ()
            fn_cells = {id(c) for c in closure}
            if fn_cells and fn_cells.issubset(frame_cells):
                return fn

        # Fallback: check caller locals if closures had no cells or nested ambiguity
        return candidates[-1]

    def _serialize_value(
        self,
        val: Any,
        heap: dict[str, Any],
        visiting: set[int],
    ) -> Any:
        if val is None or isinstance(val, bool):
            return val
        if isinstance(val, int):
            return val
        if isinstance(val, float):
            if math.isnan(val) or math.isinf(val):
                return {"type": "repr", "value": repr(val)}
            return val
        if isinstance(val, str):
            return val

        if isinstance(val, types.FunctionType):
            hid = self._get_heap_id(val)
            if hid not in heap:
                parent_id = self._register_function_parent(val)
                name = "λ" if val.__name__ == "<lambda>" else val.__name__
                params = _format_signature(val)
                heap[hid] = {
                    "type": "function",
                    "name": name,
                    "params": params,
                    "parentId": parent_id,
                    "builtin": False,
                }
            return {"ref": hid}

        if isinstance(val, BUILTIN_FUNC_TYPES):
            hid = self._get_heap_id(val)
            if hid not in heap:
                name = getattr(val, "__name__", repr(val))
                heap[hid] = {
                    "type": "function",
                    "name": name,
                    "params": "...",
                    "parentId": None,
                    "builtin": True,
                }
            return {"ref": hid}

        if isinstance(val, (list, tuple)):
            hid = self._get_heap_id(val)
            if hid not in heap and id(val) not in visiting:
                visiting.add(id(val))
                kind = "list" if isinstance(val, list) else "tuple"
                placeholder: dict[str, Any] = {"type": kind, "items": []}
                heap[hid] = placeholder
                placeholder["items"] = [
                    self._serialize_value(item, heap, visiting) for item in val
                ]
                visiting.remove(id(val))
            return {"ref": hid}

        if isinstance(val, dict):
            hid = self._get_heap_id(val)
            if hid not in heap and id(val) not in visiting:
                visiting.add(id(val))
                placeholder_dict: dict[str, Any] = {"type": "dict", "entries": []}
                heap[hid] = placeholder_dict
                placeholder_dict["entries"] = [
                    [
                        self._serialize_value(k, heap, visiting),
                        self._serialize_value(v, heap, visiting),
                    ]
                    for k, v in val.items()
                ]
                visiting.remove(id(val))
            return {"ref": hid}

        return {"type": "repr", "value": repr(val)}

    def _extract_visible_locals(self, rec: FrameRecord) -> dict[str, Any]:
        raw_locals = dict(rec.frame.f_locals)
        if raw_locals:
            rec.cached_locals = raw_locals
        source = raw_locals if raw_locals else rec.cached_locals

        if rec.id == 0:
            filtered: dict[str, Any] = {}
            for k, v in source.items():
                if k.startswith("__") and k.endswith("__"):
                    continue
                if isinstance(v, types.ModuleType):
                    continue
                filtered[k] = v
            return filtered

        freevars = set(rec.frame.f_code.co_freevars)
        return {
            k: v
            for k, v in source.items()
            if k not in freevars and not (k.startswith("__") and k.endswith("__"))
        }

    def _pre_register_functions(self) -> None:
        # Register any newly created functions from active & cached frames in order
        for rec in self.frames_in_order:
            for val in self._extract_visible_locals(rec).values():
                self._walk_register_functions(val, set())
            if rec.has_return_val:
                self._walk_register_functions(rec.return_val, set())

    def _walk_register_functions(self, val: Any, seen: set[int]) -> None:
        oid = id(val)
        if oid in seen:
            return
        if isinstance(val, types.FunctionType):
            seen.add(oid)
            self._register_function_parent(val)
        elif isinstance(val, (list, tuple)):
            seen.add(oid)
            for item in val:
                self._walk_register_functions(item, seen)
        elif isinstance(val, dict):
            seen.add(oid)
            for k, v in val.items():
                self._walk_register_functions(k, seen)
                self._walk_register_functions(v, seen)

    def _capture_step(
        self,
        line: int,
        event: str,
        exception: dict[str, str] | None = None,
    ) -> None:
        if len(self.steps) >= MAX_STEPS:
            raise RuntimeError(f"Exceeded {MAX_STEPS} trace steps")

        self._pre_register_functions()
        heap: dict[str, Any] = {}
        visiting: set[int] = set()
        serialized_frames: list[dict[str, Any]] = []
        highlighted_id = self.call_stack[-1].id if self.call_stack else 0

        for rec in self.frames_in_order:
            raw_locals = self._extract_visible_locals(rec)
            encoded_locals = [
                [name, self._serialize_value(val, heap, visiting)]
                for name, val in raw_locals.items()
            ]
            frame_obj: dict[str, Any] = {
                "id": rec.id,
                "name": rec.func_name,
                "parentId": rec.parent_id,
                "active": rec.active,
                "highlighted": rec.id == highlighted_id,
                "locals": encoded_locals,
            }
            if rec.has_return_val:
                frame_obj["returnVal"] = self._serialize_value(
                    rec.return_val, heap, visiting
                )
            serialized_frames.append(frame_obj)

        step_obj: dict[str, Any] = {
            "line": line,
            "prevLine": self.prev_line,
            "event": event,
            "frames": serialized_frames,
            "heap": heap,
        }
        if exception is not None:
            step_obj["exception"] = exception

        self.steps.append(step_obj)
        self.prev_line = line

    def _ensure_module_frame(self, frame: types.FrameType) -> FrameRecord | None:
        rec = self.frame_to_record.get(id(frame))
        if rec is not None:
            return rec
        if frame.f_code.co_name == "<module>":
            self._hold(frame)
            rec = FrameRecord(0, frame, "Global frame", None)
            self.frame_to_record[id(frame)] = rec
            self.frames_in_order.append(rec)
            self.call_stack.append(rec)
            return rec
        return None

    def user_call(self, frame: types.FrameType, argument_list: Any) -> None:
        if frame.f_code.co_filename != "<string>":
            return
        if frame.f_code.co_name == "<module>":
            self._ensure_module_frame(frame)
            return
        if id(frame) in self.frame_to_record:
            return

        self._hold(frame)
        fid = self.next_frame_id
        self.next_frame_id += 1

        fn = self._resolve_called_function(frame)
        if fn is not None:
            parent_id = self._register_function_parent(fn)
            func_name = "λ" if fn.__name__ == "<lambda>" else fn.__name__
        else:
            parent_id = 0
            func_name = (
                "λ" if frame.f_code.co_name == "<lambda>" else frame.f_code.co_name
            )
        rec = FrameRecord(fid, frame, func_name, parent_id)

        self.frame_to_record[id(frame)] = rec
        self.frames_in_order.append(rec)
        self.call_stack.append(rec)

    def user_line(self, frame: types.FrameType) -> None:
        if frame.f_code.co_filename != "<string>":
            return
        if self.in_exception_unwind:
            return
        rec = self.frame_to_record.get(id(frame)) or self._ensure_module_frame(frame)
        if rec is not None:
            rec.cached_locals = dict(frame.f_locals)
        self._capture_step(frame.f_lineno, "line")

    def user_return(self, frame: types.FrameType, return_value: Any) -> None:
        if frame.f_code.co_filename != "<string>":
            return
        rec = self.frame_to_record.get(id(frame)) or self._ensure_module_frame(frame)
        if rec is None:
            return

        if self.in_exception_unwind:
            rec.active = False
            if self.call_stack and self.call_stack[-1] is rec:
                self.call_stack.pop()
            return

        rec.cached_locals = dict(frame.f_locals)
        if rec.id != 0:
            self._hold(return_value)
            rec.return_val = return_value
            rec.has_return_val = True

        line = frame.f_lineno
        if rec.id == 0:
            rec.active = False
            if self.call_stack and self.call_stack[-1] is rec:
                self.call_stack.pop()
            self._capture_step(line, "return")
        else:
            self._capture_step(line, "return")
            rec.active = False
            if self.call_stack and self.call_stack[-1] is rec:
                self.call_stack.pop()

    def user_exception(
        self,
        frame: types.FrameType,
        exc_info: tuple[type[BaseException], BaseException, Any],
    ) -> None:
        if frame.f_code.co_filename != "<string>":
            return
        if self.in_exception_unwind:
            return
        self._ensure_module_frame(frame)
        exc_type, exc_val, _ = exc_info
        self.in_exception_unwind = True
        self._capture_step(
            frame.f_lineno,
            "exception",
            exception={
                "type": exc_type.__name__,
                "message": f"{exc_type.__name__}: {exc_val}",
            },
        )
        self.uncaught_exception_step_index = len(self.steps) - 1


def _format_signature(fn: types.FunctionType) -> str:
    sig = str(inspect.signature(fn))
    if sig.startswith("(") and sig.endswith(")"):
        return sig[1:-1]
    return sig


def trace_snippet(code: str) -> dict[str, Any]:
    """Trace a single Python code snippet into a TutorTrace dictionary."""
    tracer = EnvDiagramTracer()
    tracer.reset_for_run()
    compiled = compile(code, "<string>", "exec")
    ns: dict[str, Any] = {"__name__": "__main__"}
    uncaught: BaseException | None = None

    try:
        tracer.runctx(compiled, ns, ns)
    except BaseException as exc:  # Intentional: snippets may demonstrate errors like TypeError
        uncaught = exc

    if uncaught is not None and tracer.uncaught_exception_step_index is None:
        raise RuntimeError(f"Snippet failed without captured exception step: {uncaught}")

    return {
        "code": code,
        "steps": tracer.steps,
    }


def collect_tutor_blocks() -> tuple[dict[str, str], list[tuple[pathlib.Path, str, str]]]:
    """Scan docs/ for all `py tutor` fences and return unique code map + all usages."""
    unique_by_hash: dict[str, str] = {}
    usages: list[tuple[pathlib.Path, str, str]] = []

    for md_path in sorted(DOCS_DIR.rglob("*.md")):
        text = md_path.read_text(encoding="utf-8")
        for match in FENCE_RE.finditer(text):
            flags = match.group(1).strip()
            code = match.group(2).replace("\r\n", "\n").rstrip("\n")
            digest = hash_tutor_code(code)
            if digest in unique_by_hash and unique_by_hash[digest] != code:
                raise RuntimeError(f"Hash collision for {digest}")
            unique_by_hash[digest] = code
            usages.append((md_path, flags, code))

    return unique_by_hash, usages


def parse_step_flag(flags: str) -> int:
    for part in flags.split():
        if part.startswith("step="):
            try:
                val = int(part[5:])
                return val if val > 0 else 0
            except ValueError:
                return 0
    return 0


def main() -> None:
    unique_by_hash, usages = collect_tutor_blocks()
    traces: dict[str, Any] = {}

    for digest in sorted(unique_by_hash):
        code = unique_by_hash[digest]
        trace = trace_snippet(code)
        traces[digest] = trace

    # Verify every explicit step=N flag in docs/ is within range
    for md_path, flags, code in usages:
        digest = hash_tutor_code(code)
        step = parse_step_flag(flags)
        total_steps = len(traces[digest]["steps"])
        if step >= total_steps:
            rel = md_path.relative_to(ROOT)
            raise RuntimeError(
                f"{rel}: step={step} out of range (total steps = {total_steps})"
            )

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(
        json.dumps(traces, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    max_steps = max(len(t["steps"]) for t in traces.values())
    size_kb = OUTPUT_PATH.stat().st_size / 1024
    print(
        f"Generated {len(traces)} unique traces ({len(usages)} total blocks, "
        f"max {max_steps} steps, {size_kb:.1f} KB) -> {OUTPUT_PATH.relative_to(ROOT)}"
    )


if __name__ == "__main__":
    main()
