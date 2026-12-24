/**
 * Compute questions on a linear (non-circular) array queue of N slots: front is the index of the first element
 * and rear the next free slot, both starting at 0. After a enqueues and b dequeues the program prints front,
 * rear, the element count, and how many more enqueues fit before rear reaches N. Wrong options are executed
 * formula mutations: freed front slots reused, the count taken from rear, and removal from the rear end.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-linear-queue-overflow",
  nodeIds: ["ds.queue.linear"],
  type: "compute",
  subconcepts: ["linear-queue-false-overflow", "enqueue-rear", "dequeue-front"],
  salt: 1949,
  build(r, difficulty) {
    const N = r.int(...({ easy: [5, 8], medium: [8, 15], hard: [15, 40], exam_plus: [40, 200] } as Record<string, [number, number]>)[difficulty]);
    const a = r.int(3, N - 1);
    const b = r.int(1, a - 1);
    return {
      params: { N, a, b },
      vars: [["N", N], ["a", a], ["b", b]],
      outs: [["front", "b"], ["rear", "a"], ["count", "a - b"], ["canEnqueue", "N - a"]],
      stem: `A linear queue uses an array of ${N} slots without wrap-around; front is the index of the first element and rear the next free slot, both starting at 0. After ${a} enqueues and ${b} dequeues, the program prints front, rear, the number of elements, and how many more items can be enqueued. What is printed?`,
      explain: (answer) => `Dequeues advance front and enqueues advance rear; nothing moves back. Enqueuing stops when rear reaches ${N}, even though the ${b} slots before front are free — the 'false overflow' that circular queues fix. Output: ${answer}`,
      lineTags: [["N - a", "linear-queue-false-overflow"]],
      mutations: [
        { tag: "queue-false-overflow-missed", whyWrong: "This output reuses the slots freed at the front. A linear queue never wraps, so only the slots after rear are usable.", outs: [["front", "b"], ["rear", "a"], ["count", "a - b"], ["canEnqueue", "N - (a - b)"]] },
        { tag: "queue-empty-full-misread", whyWrong: "This output reads the count from rear alone. The elements lie between front and rear: rear − front.", outs: [["front", "b"], ["rear", "a"], ["count", "a"], ["canEnqueue", "N - a"]] },
        { tag: "queue-lifo-confused", whyWrong: "This output removes items from the rear, like a stack. A queue dequeues from the front.", outs: [["front", "0"], ["rear", "a - b"], ["count", "a - b"], ["canEnqueue", "N - (a - b)"]] },
      ],
    };
  },
});
