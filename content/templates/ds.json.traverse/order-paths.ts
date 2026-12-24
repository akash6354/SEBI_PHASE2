/**
 * Compute questions on following paths into parsed JSON: orders, each with a list of items (sku, qty). The program
 * prints order I's id, its number of items, the qty of its item J, and the total qty over all orders. Wrong
 * options are executed mutations: the next order taken (wrong index), the number of orders printed instead of
 * the number of items (wrong level), and the total taken over one order only.
 */
import { programTemplate, q } from "@/lib/templates/kit";

type P = { text: string; I: number; J: number; n: number };

function program(_lang: string, p: P, mut: string | null): string {
  const idx = mut === "wrongIndex" ? `${(p.I + 1) % p.n}` : `${p.I}`;
  return [
    "import json",
    "",
    `doc = json.loads(${q(p.text)})`,
    `order = doc["orders"][${idx}]`,
    mut === "wrongLevel" ? 'count = len(doc["orders"])' : 'count = len(order["items"])',
    mut === "oneOrder" ? 'total = sum(it["qty"] for it in order["items"])' : 'total = sum(it["qty"] for o in doc["orders"] for it in o["items"])',
    `print(order["id"], count, order["items"][${p.J}]["qty"], total)`,
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-json-order-paths",
  nodeIds: ["ds.json.traverse"],
  type: "compute",
  subconcepts: ["json-path-access", "json-arrays-of-objects"],
  languages: ["python"],
  salt: 9157,
  build(r, difficulty) {
    const n = { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty];
    const orders = Array.from({ length: n }, (_, i) => ({
      id: 100 + i * r.int(1, 9) + r.int(0, 5),
      items: Array.from({ length: r.int(2, 4) }, (_, k) => ({ sku: String.fromCharCode(65 + ((i * 3 + k) % 26)), qty: r.int(1, 9) })),
    }));
    if (new Set(orders.map((o) => o.items.length)).size < 2 && orders.length === orders[0].items.length) return null;
    const I = r.int(0, n - 1);
    const minItems = Math.min(orders[I].items.length, orders[(I + 1) % n].items.length);
    const J = r.int(0, minItems - 1);
    return { text: JSON.stringify({ orders }), I, J, n };
  },
  program,
  stem: (p) => `doc = ${p.text}. The program prints doc["orders"][${p.I}]["id"], the number of items in that order, the qty of its item ${p.J}, and the total qty over all orders. What is printed?`,
  watchedVars: ["order", "count", "total"],
  lineTags: [['order = doc["orders"]', "json-path-access"], ['for o in doc["orders"]', "json-arrays-of-objects"]],
  mutations: (p) => [
    { mut: "wrongIndex", tag: "json-path-index", whyWrong: `This output reads order ${(p.I + 1) % p.n}. Lists are 0-based, so doc["orders"][${p.I}] is the ${p.I + 1}th order.` },
    { mut: "wrongLevel", tag: "json-nesting-misread", whyWrong: "This output counts the orders, one level too high. The count asked for is the items inside this one order." },
    { mut: "oneOrder", tag: "json-sum-miscount", whyWrong: "This output sums only this order's items. The total runs over every order's items." },
  ],
  explain: (p, answer) => `doc["orders"] is a list, so [${p.I}] picks one order (a dict); ["items"] is that order's list, and [${p.J}]["qty"] one field of one item. The total walks both levels. Output: ${answer}`,
});
