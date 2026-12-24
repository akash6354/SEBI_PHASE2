/**
 * Compute questions on a circular queue of N slots in the one-empty-slot design (front = index of the first
 * element, rear = next free slot). Starting empty at 0, a items are enqueued, b dequeued and c enqueued again
 * (never overflowing). The program prints front, rear, the element count and the free capacity. Wrong options
 * are executed formula mutations: no wrap-around, count as rear − front, and capacity taken as N.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-circular-state",
  nodeIds: ["ds.queue.circular"],
  type: "compute",
  subconcepts: ["circular-rear-modulo", "circular-front-modulo", "circular-count", "circular-one-slot-wasted"],
  salt: 4417,
  build(r, difficulty) {
    const N = r.int(...({ easy: [5, 7], medium: [6, 10], hard: [8, 16], exam_plus: [10, 40] } as Record<string, [number, number]>)[difficulty]);
    const a = r.int(2, N - 1);
    const b = r.int(1, a);
    const c = r.int(1, N - 1 - (a - b));
    if (a + c < N || (a + c) % N >= b % N) return null;
    return {
      params: { N, a, b, c },
      vars: [["N", N], ["a", a], ["b", b], ["c", c]],
      outs: [["front", "b % N"], ["rear", "(a + c) % N"], ["count", "a - b + c"], ["free", "N - 1 - (a - b + c)"]],
      stem: `A circular queue uses an array of ${N} slots and keeps one slot empty to tell full from empty; front is the index of the first element and rear the next free slot, both starting at 0. ${a} items are enqueued, ${b} are dequeued, then ${c} more are enqueued. The program prints front, rear, the number of elements and how many more can be enqueued. What is printed?`,
      explain: (answer) => `Each dequeue moves front and each enqueue moves rear one step mod ${N}. The count is enqueues − dequeues, and only ${N} − 1 slots can be used. Output: ${answer}`,
      lineTags: [["(a + c) % N", "circular-rear-modulo"], ["N - 1 -", "circular-one-slot-wasted"]],
      mutations: [
        { tag: "circular-modulo-forgotten", whyWrong: `This output never wraps front and rear around. They advance modulo ${N}.`, outs: [["front", "b"], ["rear", "a + c"], ["count", "a - b + c"], ["free", "N - 1 - (a - b + c)"]] },
        { tag: "circular-count-negative", whyWrong: "This output computes the size as rear − front, which goes negative after rear wraps. Use (rear − front + N) % N.", outs: [["front", "b % N"], ["rear", "(a + c) % N"], ["count", "(a + c) % N - b % N"], ["free", "N - 1 - ((a + c) % N - b % N)"]] },
        { tag: "circular-capacity-n", whyWrong: `This output lets all ${N} slots be used. With one slot kept empty, only ${N} − 1 elements fit.`, outs: [["front", "b % N"], ["rear", "(a + c) % N"], ["count", "a - b + c"], ["free", "N - (a - b + c)"]] },
      ],
    };
  },
});
