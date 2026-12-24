"""Builds Track E banked questions from compact specs (scratch helper, not part of the app).

Usage: python scripts/dev/build-eng-questions.py SPEC.json [SPEC2.json ...]

SPEC: {"<node-id>": {"prefix": "eng-art-b", "items": [
    [subconcept, type, difficulty, stem, correct_text,
     [[wrong_text, misconception_id, why_wrong], ...], explanation], ...]}}
Writes content/questions/<node-id>/bank-2.json (appending to any existing bank-2.json, skipping ids already present)
and prints per-leaf coverage: groups / 40 and empty MCQ type x difficulty cells.
"""
import glob, json, io, os, sys
import yaml

MCQ = {"output", "trace", "bug", "error_class", "syntax", "fill_line", "compute", "logic_flow", "complexity", "data_analysis",
       "equivalence", "concept", "sentence_correction", "error_spotting", "fill_blank", "vocab_context", "main_idea",
       "intro_conclusion", "outline", "precis_steps", "comprehension", "paraphrase", "concision"}
DIFFS = ["easy", "medium", "hard", "exam_plus"]

syl = yaml.safe_load(open("content/syllabus/track-e-english.yaml", encoding="utf-8"))
default_types = syl["defaults"]["types"]
nodes = {n["id"]: n for n in syl["nodes"] if n.get("subconcepts")}
mis = yaml.safe_load(open("content/syllabus/misconceptions.yaml", encoding="utf-8"))
mis_ids = {m["id"] for m in (mis["misconceptions"] if isinstance(mis, dict) else mis)}

errors = []
for spec_path in sys.argv[1:]:
    spec = json.load(open(spec_path, encoding="utf-8"))
    for node, block in spec.items():
        n = nodes[node]
        types = n.get("types", default_types)
        subs = set(n["subconcepts"])
        out_path = f"content/questions/{node}/bank-2.json"
        existing = json.load(open(out_path, encoding="utf-8")) if os.path.exists(out_path) else []
        have = {q["id"] for q in existing}
        start = len(existing) + 1
        for k, it in enumerate(block["items"]):
            sub, typ, diff, stem, correct, wrongs, expl = it
            qid = "%s%03d" % (block["prefix"], start + k)
            if qid in have:
                continue
            if sub not in subs: errors.append(f"{qid}: subconcept {sub} not in {node}")
            if typ not in types: errors.append(f"{qid}: type {typ} not allowed on {node}")
            if diff not in DIFFS: errors.append(f"{qid}: bad difficulty {diff}")
            texts = [correct] + [w[0] for w in wrongs]
            if len(set(t.strip() for t in texts)) != len(texts): errors.append(f"{qid}: duplicate option text")
            if not (2 <= len(texts) <= 5): errors.append(f"{qid}: needs 2-5 options")
            opts = [{"text": correct, "correct": True}]
            for w, m, y in wrongs:
                if m not in mis_ids: errors.append(f"{qid}: unknown misconception {m}")
                opts.append({"text": w, "misconception": m, "whyWrong": y})
            existing.append({"id": qid, "subconcepts": [sub], "type": typ, "difficulty": diff, "stem": stem, "options": opts, "explanation": expl})
        if not errors:
            os.makedirs(os.path.dirname(out_path), exist_ok=True)
            io.open(out_path, "w", encoding="utf-8").write(json.dumps(existing, ensure_ascii=False, indent=1) + "\n")

if errors:
    print("\n".join(errors)); sys.exit(1)

# coverage report over every authored file
for node, n in nodes.items():
    types = [t for t in n.get("types", default_types) if t in MCQ]
    qs = []
    for f in glob.glob(f"content/questions/{node}/*.json"):
        qs += json.load(open(f, encoding="utf-8"))
    cells = {(q["type"], q["difficulty"]) for q in qs}
    empty = [f"{t}/{d}" for t in types for d in DIFFS if (t, d) not in cells]
    if len(qs) < 40 or empty:
        print(f"{node:32} {len(qs):3}/40  empty: {' '.join(empty) if empty else '-'}")
print("built ok")
