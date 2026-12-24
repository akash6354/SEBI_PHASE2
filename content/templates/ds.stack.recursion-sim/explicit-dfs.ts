/**
 * Trace questions on simulating recursive preorder with an explicit stack: pop a node, visit it, push its
 * children in REVERSE order so the first child is popped next. The program prints the visit order and the largest
 * stack size. Wrong options are executed mutations: children pushed in natural order, a queue used instead of a
 * stack (level order), and total pushes reported instead of the maximum stack size.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { kids: Record<string, string[]>; root: string };

function program(_lang: string, p: P, mut: string | null): string {
  const tree = "{" + Object.entries(p.kids).map(([k, v]) => `"${k}": [${v.map((x) => `"${x}"`).join(", ")}]`).join(", ") + "}";
  const queue = mut === "queue";
  return [
    ...(queue ? ["from collections import deque", ""] : []),
    `tree = ${tree}`,
    queue ? `stack = deque(["${p.root}"])` : `stack = ["${p.root}"]`,
    "order = []",
    "biggest = pushes = 1",
    "while stack:",
    queue ? "    node = stack.popleft()" : "    node = stack.pop()",
    "    order.append(node)",
    `    for child in ${mut === "natural" || queue ? "tree[node]" : "reversed(tree[node])"}:`,
    "        stack.append(child)",
    "        pushes += 1",
    "    biggest = max(biggest, len(stack))",
    `print(" ".join(order), ${mut === "pushes" ? "pushes" : "biggest"})`,
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-explicit-dfs",
  nodeIds: ["ds.stack.recursion-sim"],
  type: "trace",
  subconcepts: ["explicit-stack-dfs", "push-order-reversal", "recursion-to-stack"],
  languages: ["python"],
  salt: 6007,
  build(r, difficulty) {
    const names = r.shuffle(["A", "B", "C", "D", "E", "F", "G", "H", "J", "K"]);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 10 }[difficulty];
    const nodes = names.slice(0, n);
    const kids: Record<string, string[]> = Object.fromEntries(nodes.map((x) => [x, [] as string[]]));
    for (let i = 1; i < n; i++) kids[nodes[r.int(0, Math.min(i - 1, 2))]].push(nodes[i]);
    if (kids[nodes[0]].length < 2 || !nodes.slice(1).some((x) => kids[x].length >= 1)) return null;
    return { kids, root: nodes[0] };
  },
  program,
  stem: (p) => `Tree (children listed left to right): ${Object.entries(p.kids).filter(([, v]) => v.length).map(([k, v]) => `${k} → ${v.join(", ")}`).join("; ")}. Preorder is simulated with an explicit stack: pop a node, visit it, push its children in reverse order. The program prints the visit order and the largest stack size seen after a node's children are pushed. What is printed?`,
  watchedVars: ["stack", "order"],
  lineTags: [["stack.pop()", "explicit-stack-dfs"], ["reversed(tree[node])", "push-order-reversal"]],
  mutations: () => [
    { mut: "natural", tag: "stack-push-order-reversal", whyWrong: "This output pushes the children left to right, so the RIGHTmost child is popped first. Pushing them in reverse makes the leftmost come off next, as in recursion." },
    { mut: "queue", tag: "level-order-stack-confused", whyWrong: "This output uses a FIFO queue, which gives level order. Depth-first order needs a LIFO stack." },
    { mut: "pushes", tag: "stack-depth-vs-calls", whyWrong: "This output reports the total number of pushes. The question asks for the most nodes waiting on the stack at one time." },
  ],
  explain: (_p, answer) => `The stack holds the nodes still to visit; reversing the push order makes the leftmost child the next to pop, exactly like the recursive call order. Output: ${answer}`,
});
