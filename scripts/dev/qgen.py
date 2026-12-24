"""Authoring helper for Paper 2 banked questions whose answers come from execution.

Usage in a spec script:
    import sys; sys.path.insert(0, "scripts/dev"); from qgen import *
    Q = Node("oop.class.references-equality", "bank-3.json")
    Q.out("oop-re-024", [sub], "trace", "easy", stem, {"java": code, "python": code}, [("needle", sub)], [(wrong, tag, why), ...], expl)
    Q.err(...); Q.eq(...); Q.syn(...); Q.fill(...); Q.bug(...); Q.theory(...)
    Q.write()

Nothing executable is keyed by hand: every program runs in Piston (C++ with the strict sanitizer flags) and
  - out:  the correct option IS the program's stdout (all language variants must agree); wrong candidates that
          equal it are an error.
  - err:  each option names an outcome (ok / compile_error / runtime_error); the option whose outcome matches the
          real run becomes correct, and no other option may share that outcome.
  - eq:   exactly one option program must print what the shown program prints; that one is keyed.
  - syn:  exactly one option program must compile and run cleanly; every other one must fail to compile.
  - fill: exactly one option must reproduce `expected`; it is keyed (expected is the behaviour the stem asks for).
  - bug:  the expected output is the FIXED program's stdout; the buggy one must differ; bugLine is computed.
Subconcepts, misconception tags, node types and line anchors are checked against the syllabus. content:verify
re-checks everything afterwards.
"""
import glob, io, json, os, re, sys, urllib.request

import yaml

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RT = {"cpp": ("c++", "10.2.0", "main.cpp"), "java": ("java", "15.0.2", "Main"), "python": ("python", "3.12.0", "main.py")}
FLAGS = "-Wall -Wextra -fsanitize=undefined,address -fno-sanitize-recover=all -fno-omit-frame-pointer -g"
BLANK = "/*__BLANK__*/"

_nodes = {}
_defaults = {}
for _p in glob.glob(os.path.join(ROOT, "content/syllabus/track-*.yaml")):
    _y = yaml.safe_load(io.open(_p, encoding="utf-8"))
    for _n in _y["nodes"]:
        _nodes[_n["id"]] = _n
        _defaults[_n["id"]] = _y.get("defaults", {})
MISC = {m["id"] for m in yaml.safe_load(io.open(os.path.join(ROOT, "content/syllabus/misconceptions.yaml"), encoding="utf-8"))["misconceptions"]}
_cache = {}


def main_first_java(code):
    lines = code.split("\n")
    i = 0
    while i < len(lines) and (re.match(r"\s*(import|package)\b", lines[i]) or not lines[i].strip()):
        i += 1
    at = next((k for k, l in enumerate(lines) if re.match(r"\s*public\s+(final\s+)?class\s+Main\b", l)), -1)
    if at <= i:
        return code
    return "\n".join(lines[:i] + lines[at:] + lines[i:at])


def run(lang, code):
    """Returns (outcome, stdout) with outcome in ok / compile_error / runtime_error / timeout / sanitizer / warning."""
    key = (lang, code)
    if key in _cache:
        return _cache[key]
    language, version, fname = RT[lang]
    files = [{"name": fname, "content": main_first_java(code) if lang == "java" else code}]
    if lang == "cpp":
        files.append({"name": "dryrun_flags", "content": FLAGS})
    body = {"language": language, "version": version, "files": files, "stdin": "",
            "run_timeout": 8000 if lang == "java" else 3000, "run_cpu_time": 15000 if lang == "java" else 3000, "compile_timeout": 15000}
    req = urllib.request.Request("http://localhost:2000/api/v2/execute", data=json.dumps(body).encode(), headers={"content-type": "application/json"})
    r = json.load(urllib.request.urlopen(req, timeout=90))
    comp = r.get("compile") or {}
    cout = (comp.get("stdout") or "") + (comp.get("stderr") or "")
    rr = r["run"]
    out = "\n".join(l.rstrip() for l in (rr.get("stdout") or "").replace("\r\n", "\n").split("\n")).rstrip("\n")
    err = rr.get("stderr") or ""
    if comp and comp.get("code") not in (0, None):
        res = ("compile_error", out)
    elif "warning:" in cout:
        res = ("warning", out)
    elif lang == "java" and rr.get("code") != 0 and re.search(r"^\S+\.java:\d+: error:", err, re.M):
        res = ("compile_error", out)
    elif lang == "python" and rr.get("code") != 0 and re.search(r"^(SyntaxError|IndentationError|TabError)\b", err, re.M):
        res = ("compile_error", out)
    elif rr.get("signal") == "SIGKILL" and rr.get("code") is None:
        res = ("timeout", out)
    elif re.search(r"runtime error:|AddressSanitizer|UndefinedBehaviorSanitizer|LeakSanitizer", err):
        res = ("sanitizer", out)
    elif rr.get("code") != 0 or rr.get("signal"):
        res = ("runtime_error", out)
    else:
        res = ("ok", out)
    _cache[key] = res
    return res


def L(code):
    return code.rstrip("\n").split("\n")


def tags(code, marks):
    lines = L(code)
    out = {}
    for needle, tag in marks:
        hit = next((i for i, l in enumerate(lines) if needle in l), None)
        if hit is not None:  # needles may be language-specific; each variant needs at least one hit
            out.setdefault(str(hit + 1), tag)
    if not out:
        raise AssertionError(f"no lineTag needle found among {[m[0] for m in marks]}")
    return out


class Node:
    def __init__(self, node, filename):
        assert node in _nodes, node
        self.node = node
        self.subs = set(_nodes[node].get("subconcepts", []))
        self.types = set(_nodes[node].get("types") or _defaults[node].get("types", []))
        self.langs = set(_nodes[node].get("applicableLanguages") or _defaults[node].get("applicableLanguages", []))
        self.path = os.path.join(ROOT, "content/questions", node, filename)
        assert not os.path.exists(self.path), f"refusing to overwrite {self.path}"
        existing = set()
        for f in glob.glob(os.path.join(ROOT, "content/questions", node, "*.json")):
            existing |= {q["id"] for q in json.load(io.open(f, encoding="utf-8"))}
        self.existing = existing
        self.qs = []
        self.errors = []

    # ---------- checks ----------
    def _tags(self, code, marks):
        bad = [t for _, t in marks if t not in self.subs]
        assert not bad, f"lineTag values must be subconcepts of {self.node}: {bad}"
        return tags(code, marks)

    def _check(self, id_, sub, typ, langs, wrong_tags):
        assert id_ not in self.existing and all(q["id"] != id_ for q in self.qs), f"duplicate id {id_}"
        bad = [s for s in sub if s not in self.subs]
        assert not bad, f"{id_}: subconcepts {bad} not in {sorted(self.subs)}"
        assert typ in self.types, f"{id_}: type {typ} not allowed ({sorted(self.types)})"
        for l in langs:
            assert l in self.langs, f"{id_}: language {l} not allowed"
        for t in wrong_tags:
            assert t in MISC, f"{id_}: unknown misconception {t}"

    def _fail(self, id_, msg):
        self.errors.append(f"{id_}: {msg}")
        print("!!", id_, msg)

    @staticmethod
    def _wrong(text, tag, why, code=None):
        o = {"text": text, "misconception": tag, "whyWrong": why}
        if code is not None:
            o["code"] = code
        return o

    # ---------- question kinds ----------
    def out(self, id_, sub, typ, diff, stem, codes, marks, wrongs, expl, watched=None):
        self._check(id_, sub, typ, codes, [w[1] for w in wrongs])
        outs = {}
        for l, c in codes.items():
            oc, o = run(l, c)
            if oc != "ok" or not o:
                return self._fail(id_, f"{l} does not run cleanly ({oc}): {o[:120]}")
            outs[l] = o
        if len(set(outs.values())) != 1:
            return self._fail(id_, f"languages disagree: {outs}")
        ans = next(iter(outs.values()))
        ws = [w for w in wrongs if w[0].strip() != ans.strip()]
        if len(ws) != len(wrongs):
            return self._fail(id_, f"a wrong candidate equals the real output {ans!r}")
        if len({w[0] for w in ws}) != len(ws):
            return self._fail(id_, "duplicate wrong options")
        q = {"id": id_, "subconcepts": sub, "type": typ, "difficulty": diff, "stem": stem,
             "variants": {l: {"code": L(c), "lineTags": self._tags(c, marks)} for l, c in codes.items()},
             "options": [{"text": ans, "correct": True}] + [self._wrong(*w) for w in ws], "explanation": expl.replace("{KEY}", ans)}
        if watched:
            q["watchedVars"] = watched
        self.qs.append(q)
        print("  ", id_, typ, diff, "->", ans.replace("\n", " / ")[:70])

    def err(self, id_, sub, diff, stem, codes, marks, options, expl, tags_=()):
        """options: (text, outcome, tag, why); outcomes must be distinct; the real one is keyed."""
        self._check(id_, sub, "error_class", codes, [o[2] for o in options if o[2]])
        real = {}
        for l, c in codes.items():
            oc, o = run(l, c)
            if oc not in ("ok", "compile_error", "runtime_error"):
                return self._fail(id_, f"{l}: unusable outcome {oc}")
            real[l] = oc
        if len(set(real.values())) != 1:
            return self._fail(id_, f"languages disagree: {real}")
        oc = next(iter(real.values()))
        if len({o[1] for o in options}) != len(options):
            return self._fail(id_, "option outcomes must be distinct")
        if oc not in {o[1] for o in options}:
            return self._fail(id_, f"no option has the real outcome {oc}")
        opts, outcomes = [], {}
        for i, (t, o_, g, w) in enumerate(options):
            outcomes[str(i)] = o_
            opts.append({"text": t, "correct": True} if o_ == oc else self._wrong(t, g, w))
        q = {"id": id_, "subconcepts": sub, "type": "error_class", "difficulty": diff, "stem": stem,
             "variants": {l: {"code": L(c), "lineTags": self._tags(c, marks)} for l, c in codes.items()},
             "verify": {"kind": "error_class", "outcomes": outcomes}, "options": opts, "explanation": expl}
        if tags_:
            q["tags"] = list(tags_)
        self.qs.append(q)
        print("  ", id_, "error_class", diff, "->", oc)

    def eq(self, id_, sub, diff, stem, codes, marks, options, expl):
        """options: (text, {lang: code}, tag, why) — exactly one must print what the shown program prints."""
        self._check(id_, sub, "equivalence", codes, [o[2] for o in options if o[2]])
        keyed = None
        for l, c in codes.items():
            oc, ref = run(l, c)
            if oc != "ok":
                return self._fail(id_, f"{l} reference {oc}")
            same = [i for i, o in enumerate(options) if run(l, o[1][l]) == ("ok", ref)]
            if len(same) != 1:
                return self._fail(id_, f"{l}: {len(same)} options equivalent ({same})")
            if keyed is not None and keyed != same[0]:
                return self._fail(id_, "languages key different options")
            keyed = same[0]
        opts = []
        for i, (t, c, g, w) in enumerate(options):
            cc = {l: L(x) for l, x in c.items()}
            opts.append({"text": t, "correct": True, "code": cc} if i == keyed else self._wrong(t, g, w, cc))
        self.qs.append({"id": id_, "subconcepts": sub, "type": "equivalence", "difficulty": diff, "stem": stem,
                        "variants": {l: {"code": L(c), "lineTags": self._tags(c, marks)} for l, c in codes.items()},
                        "verify": {"kind": "equivalence"}, "options": opts, "explanation": expl})
        print("  ", id_, "equivalence", diff, "-> option", keyed)

    def syn(self, id_, sub, diff, lang, stem, make, options, marks, expl):
        """make(snippet) builds the program; options: (snippet, tag, why). Exactly one compiles and runs."""
        self._check(id_, sub, "syntax", [lang], [o[1] for o in options if o[1]])
        res = [run(lang, make(o[0])) for o in options]
        good = [i for i, r in enumerate(res) if r[0] == "ok"]
        if len(good) != 1:
            return self._fail(id_, f"{len(good)} options run cleanly: {[r[0] for r in res]}")
        if any(r[0] != "compile_error" for i, r in enumerate(res) if i != good[0]):
            return self._fail(id_, f"a wrong option is not a compile error: {[r[0] for r in res]}")
        opts = [({"text": t, "correct": True} if i == good[0] else self._wrong(t, g, w)) | {"code": {lang: L(make(t))}} for i, (t, g, w) in enumerate(options)]
        self.qs.append({"id": id_, "subconcepts": sub, "type": "syntax", "difficulty": diff, "stem": stem,
                        "variants": {lang: {"code": L(make(None)), "lineTags": tags(make(None), marks)}},
                        "verify": {"kind": "syntax"}, "options": opts, "explanation": expl})
        print("  ", id_, "syntax", diff, "-> option", good[0], res[good[0]][1][:40])

    def fill(self, id_, sub, diff, stem, codes, expected, options, marks, expl):
        """codes: {lang: code containing BLANK}; options: (text, {lang: snippet}, tag, why). Exactly one gives expected."""
        self._check(id_, sub, "fill_line", codes, [o[2] for o in options if o[2]])
        keyed = None
        for l, c in codes.items():
            assert BLANK in c, f"{id_}: {l} code lacks the blank"
            ok = [i for i, o in enumerate(options) if run(l, c.replace(BLANK, o[1][l])) == ("ok", expected)]
            if len(ok) != 1:
                return self._fail(id_, f"{l}: {len(ok)} options give {expected!r}: {[run(l, c.replace(BLANK, o[1][l])) for o in options]}")
            if keyed is not None and keyed != ok[0]:
                return self._fail(id_, "languages key different options")
            keyed = ok[0]
        opts = []
        for i, (t, sn, g, w) in enumerate(options):
            opts.append(({"text": t, "correct": True} if i == keyed else self._wrong(t, g, w)) | {"code": sn})
        self.qs.append({"id": id_, "subconcepts": sub, "type": "fill_line", "difficulty": diff, "stem": stem,
                        "variants": {l: {"code": L(c), "lineTags": self._tags(c, marks)} for l, c in codes.items()},
                        "verify": {"kind": "fill_line", "expectedOutput": expected}, "options": opts, "explanation": expl})
        print("  ", id_, "fill_line", diff, "-> option", keyed)

    def bug(self, id_, sub, diff, stem, goods, bads, marks, correct, wrongs, expl):
        """goods/bads: {lang: code}, differing in exactly one line. stem may use {EXP} and {GOT}."""
        self._check(id_, sub, "bug", goods, [w[1] for w in wrongs])
        exp, got = None, None
        var, fixed = {}, {}
        for l in goods:
            g, b = L(goods[l]), L(bads[l])
            diffs = [i for i, (x, y) in enumerate(zip(g, b)) if x != y]
            if len(g) != len(b) or len(diffs) != 1:
                return self._fail(id_, f"{l}: good/bad must differ in exactly one line")
            og, eg = run(l, goods[l])
            ob, eb = run(l, bads[l])
            if og != "ok":
                return self._fail(id_, f"{l}: fixed program {og}")
            if ob not in ("ok", "runtime_error") or (ob == "ok" and eb == eg):
                return self._fail(id_, f"{l}: buggy program must run and differ ({ob} {eb!r})")
            if exp is not None and exp != eg:
                return self._fail(id_, "languages disagree on expected output")
            exp, got = eg, (eb if ob == "ok" else "a runtime error")
            var[l] = {"code": b, "lineTags": self._tags(bads[l], marks), "bugLine": diffs[0] + 1}
            fixed[l] = g
        self.qs.append({"id": id_, "subconcepts": sub, "type": "bug", "difficulty": diff,
                        "stem": stem.replace("{EXP}", exp).replace("{GOT}", got), "variants": var,
                        "verify": {"kind": "bug", "expectedOutput": exp, "fixed": fixed},
                        "options": [{"text": correct, "correct": True}] + [self._wrong(*w) for w in wrongs], "explanation": expl})
        print("  ", id_, "bug", diff, "->", exp.replace("\n", " / ")[:50])

    def compute(self, id_, sub, diff, stem, funcs, harness, marks, options, expl):
        """'What does f compute?': funcs {lang: shown function}, harness {lang: full program = function + calls on fixed
        inputs}; options (description, python reference program, tag, why). Exactly one reference must print what
        the harness prints."""
        self._check(id_, sub, "compute", funcs, [o[2] for o in options if o[2]])
        want = None
        for l in funcs:
            fl, hl = L(funcs[l]), L(harness[l])
            pos = 0
            for x in fl:
                while pos < len(hl) and hl[pos] != x:
                    pos += 1
                if pos == len(hl):
                    return self._fail(id_, f"{l}: harness does not contain the shown function verbatim")
                pos += 1
            oc, o = run(l, harness[l])
            if oc != "ok" or not o:
                return self._fail(id_, f"{l}: harness {oc}")
            if want is not None and want != o:
                return self._fail(id_, f"languages disagree: {want!r} vs {o!r}")
            want = o
        same = [i for i, op in enumerate(options) if run("python", op[1]) == ("ok", want)]
        if len(same) != 1:
            return self._fail(id_, f"{len(same)} descriptions match {want!r}: {[run('python', op[1]) for op in options]}")
        opts = []
        for i, (t, ref, g, w) in enumerate(options):
            opts.append(({"text": t, "correct": True} if i == same[0] else self._wrong(t, g, w)) | {"code": {"python": L(ref)}})
        self.qs.append({"id": id_, "subconcepts": sub, "type": "compute", "difficulty": diff, "stem": stem,
                        "variants": {l: {"code": L(funcs[l]), "lineTags": self._tags(funcs[l], marks), "verifyCode": L(harness[l])} for l in funcs},
                        "verify": {"kind": "compute"}, "options": opts, "explanation": expl})
        print("  ", id_, "compute", diff, "-> option", same[0])

    def theory(self, id_, sub, typ, diff, stem, correct, wrongs, expl):
        self._check(id_, sub, typ, [], [w[1] for w in wrongs])
        assert len({correct, *[w[0] for w in wrongs]}) == 1 + len(wrongs), f"{id_}: options not distinct"
        self.qs.append({"id": id_, "subconcepts": sub, "type": typ, "difficulty": diff, "stem": stem, "verify": {"kind": "theory"},
                        "options": [{"text": correct, "correct": True}] + [self._wrong(*w) for w in wrongs], "explanation": expl})
        print("  ", id_, typ, diff, "(theory)")

    def write(self):
        if self.errors:
            print(f"NOT WRITTEN: {len(self.errors)} error(s)")
            for e in self.errors:
                print("   ", e)
            sys.exit(1)
        os.makedirs(os.path.dirname(self.path), exist_ok=True)
        io.open(self.path, "w", encoding="utf-8", newline="\n").write(json.dumps(self.qs, ensure_ascii=False, indent=1) + "\n")
        print(f"wrote {len(self.qs)} questions to {os.path.relpath(self.path, ROOT)}")
