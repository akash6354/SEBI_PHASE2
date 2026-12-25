"""Record execution frames for CallStackViz / VariableTableViz by running a Python snippet under sys.settrace.

Usage: python scripts/dev/viz-trace.py snippet.py  > frames.json
Prints a JSON array of {line, stack: [{fn, vars}], out, ret?}. Only frames of the snippet itself are recorded;
module-level variables are the user's own names (no functions, modules or dunders).
"""
import io, json, sys, types

MAX_FRAMES = 120
src_path = sys.argv[1]
code_text = open(src_path, encoding="utf-8").read()
code = compile(code_text, "<snippet>", "exec")
frames, out = [], io.StringIO()


def short(v):
    r = repr(v)
    return r if len(r) <= 40 else r[:37] + "..."


def vars_of(fr):
    items = fr.f_locals.items()
    return {k: short(v) for k, v in items
            if not k.startswith("__") and not isinstance(v, (types.FunctionType, types.ModuleType, type))}


def stack_of(fr):
    chain = []
    while fr is not None and fr.f_code.co_filename == "<snippet>":
        chain.append({"fn": "main" if fr.f_code.co_name == "<module>" else fr.f_code.co_name, "vars": vars_of(fr)})
        fr = fr.f_back
    return chain[::-1]


def tracer(fr, event, arg):
    if fr.f_code.co_filename != "<snippet>":
        return None
    if len(frames) >= MAX_FRAMES:
        raise SystemExit("too many frames: shorten the snippet")
    if event == "line":
        frames.append({"line": fr.f_lineno, "stack": stack_of(fr), "out": out.getvalue()})
    elif event == "return" and fr.f_code.co_name != "<module>":
        frames.append({"line": fr.f_lineno, "stack": stack_of(fr), "out": out.getvalue(), "ret": short(arg)})
    return tracer


real = sys.stdout
sys.stdout = out
sys.settrace(tracer)
try:
    exec(code, {"__name__": "__main__"})
finally:
    sys.settrace(None)
    sys.stdout = real
frames.append({"line": 0, "stack": [], "out": out.getvalue()})
print(json.dumps(frames, ensure_ascii=False))
