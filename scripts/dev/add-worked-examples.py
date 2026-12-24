"""Adds executed worked examples to Paper 2 lessons.

usage: python scripts/dev/add-worked-examples.py SPEC.json [--dry]

SPEC = { "<node>": [ { "title": str, "lang": "python"|"cpp"|"java", "subconcepts": [..],
                       "code": str, "steps": [ { "line": int, "note": str, "vars": {..}? } ] } ] }

The stated output is never written by hand: each program runs three times in Piston (C++ with the strict
sanitizer flags), must succeed without warnings, print the same single line every time, and that line
becomes output="...". The last step gets out=<output>. Subconcepts are checked against the syllabus.
Blocks are inserted at the end of the lesson's worked-examples section with the next free weN id.
content:verify re-runs every example afterwards.
"""
import io, json, re, sys, glob, urllib.request
import yaml

BS = chr(92)
RT = {"cpp": ("c++", "10.2.0", "main.cpp"), "java": ("java", "15.0.2", "Main"), "python": ("python", "3.12.0", "main.py")}
FLAGS = "-Wall -Wextra -fsanitize=undefined,address -fno-sanitize-recover=all -fno-omit-frame-pointer -g"

nodes = {}
for p in glob.glob("content/syllabus/track-*.yaml"):
    y = yaml.safe_load(io.open(p, encoding="utf-8"))
    for n in y.get("nodes", []):
        nodes[n["id"]] = n


def main_first_java(code):
    """Same reordering as lib/runner/piston.ts mainFirstJava: Piston launches the first top-level class."""
    lines = code.split("\n")
    i = 0
    while i < len(lines) and (re.match(r"\s*(import|package)\b", lines[i]) or not lines[i].strip()):
        i += 1
    at = next((k for k, l in enumerate(lines) if re.match(r"\s*public\s+(final\s+)?class\s+Main\b", l)), -1)
    if at <= i:
        return code
    return "\n".join(lines[:i] + lines[at:] + lines[i:at])


def resolve_lines(ex):
    """A step's line may be a 1-based number or a code fragment; a fragment resolves to the first line containing it."""
    lines = ex["code"].rstrip().split("\n")
    for st in ex["steps"]:
        if isinstance(st["line"], str):
            hit = next((k + 1 for k, l in enumerate(lines) if st["line"] in l), None)
            if hit is None:
                raise ValueError(f"fragment not found: {st['line']!r}")
            st["line"] = hit


def run(lang, code):
    language, version, fname = RT[lang]
    if lang == "java":
        code = main_first_java(code)
    files = [{"name": fname, "content": code}]
    if lang == "cpp":
        files.append({"name": "dryrun_flags", "content": FLAGS})
    body = {"language": language, "version": version, "files": files, "stdin": "",
            "run_timeout": 8000 if lang == "java" else 3000, "run_cpu_time": 15000 if lang == "java" else 3000,
            "compile_timeout": 15000}
    req = urllib.request.Request("http://localhost:2000/api/v2/execute", data=json.dumps(body).encode(),
                                 headers={"content-type": "application/json"})
    r = json.load(urllib.request.urlopen(req, timeout=60))
    comp = r.get("compile") or {}
    cout = (comp.get("stdout") or "") + (comp.get("stderr") or "")
    if comp and comp.get("code") not in (0, None):
        raise RuntimeError("compile error: " + cout[:300])
    if "warning:" in cout:
        raise RuntimeError("warning: " + cout[:300])
    run_ = r["run"]
    if run_.get("code") != 0 or run_.get("signal"):
        raise RuntimeError("runtime error: " + (run_.get("stderr") or "")[:300])
    return "\n".join(l.rstrip() for l in run_["stdout"].replace("\r\n", "\n").split("\n")).rstrip("\n")


def esc_template(code):
    return code.replace(BS, BS + BS).replace("`", BS + "`").replace("${", BS + "${")


def js(v):
    return json.dumps(v, ensure_ascii=False)


def block(wid, ex, output):
    steps = []
    for i, s in enumerate(ex["steps"]):
        parts = [f"line: {int(s['line'])}", f"note: {js(s['note'])}", "vars: {" + ", ".join(f"{k}: {js(str(v))}" for k, v in (s.get('vars') or {}).items()) + "}"]
        if i == len(ex["steps"]) - 1:
            parts.append(f"out: {js(output)}")
        steps.append("    { " + ", ".join(parts) + " }")
    return (f'<WorkedExample id="{wid}" title={js(ex["title"])} lang="{ex["lang"]}" subconcepts="{",".join(ex["subconcepts"])}"\n'
            f"  code={{`{esc_template(ex['code'].rstrip())}`}}\n"
            f'  output="{output}"\n'
            "  steps={[\n" + ",\n".join(steps) + "\n  ]} />\n")


def main():
    spec = json.load(io.open(sys.argv[1], encoding="utf-8"))
    dry = "--dry" in sys.argv
    bad = 0
    for node, exs in spec.items():
        if node not in nodes:
            print(f"!! unknown node {node}"); bad += 1; continue
        allowed = set(nodes[node].get("subconcepts", []))
        path = f"content/lessons/{node}.mdx"
        s = io.open(path, encoding="utf-8", newline="").read()
        nl = "\r\n" if "\r\n" in s else "\n"
        m = re.search(r'<Section id="worked-examples"[^>]*>', s)
        if not m:
            print(f"!! {node}: no worked-examples section"); bad += 1; continue
        end = s.index("</Section>", m.end())
        used = {int(x) for x in re.findall(r'<WorkedExample id="we(\d+)"', s)}
        add = []
        for ex in exs:
            if ex["lang"] not in RT:
                print(f"!! {node}: lang {ex['lang']} not allowed"); bad += 1; continue
            unknown = [c for c in ex["subconcepts"] if c not in allowed]
            if unknown:
                print(f"!! {node}: subconcepts {unknown} not in {sorted(allowed)}"); bad += 1; continue
            try:
                resolve_lines(ex)
            except ValueError as e:
                print(f"!! {node} '{ex['title']}': {e}"); bad += 1; continue
            nlines = len(ex["code"].rstrip().split("\n"))
            if any(not (1 <= int(st["line"]) <= nlines) for st in ex["steps"]):
                print(f"!! {node}: step line outside 1..{nlines} in '{ex['title']}'"); bad += 1; continue
            try:
                outs = {run(ex["lang"], ex["code"]) for _ in range(3)}
            except Exception as e:  # noqa: BLE001 - report and continue with the next example
                print(f"!! {node} '{ex['title']}': {e}"); bad += 1; continue
            if len(outs) != 1:
                print(f"!! {node} '{ex['title']}': nondeterministic"); bad += 1; continue
            out = outs.pop()
            if "\n" in out or '"' in out or not out:
                print(f"!! {node} '{ex['title']}': output must be one non-empty line without quotes: {out!r}"); bad += 1; continue
            n = 1
            while n in used:
                n += 1
            used.add(n)
            add.append(block(f"we{n}", ex, out))
            print(f"   {node} we{n} [{ex['lang']}] -> {out}")
        if add and not dry:
            ins = nl + nl.join(b.replace("\n", nl) for b in add) + nl
            s = s[:end].rstrip("\r\n") + nl + ins + s[end:]
            io.open(path, "w", encoding="utf-8", newline="").write(s)
    print("errors:", bad)


main()
