/**
 * Compute questions on fixed-size sliding windows: for n elements and window size k, the program prints the
 * number of windows, the additions done by recomputing every window from scratch, and the operations of the
 * sliding version (k additions for the first window, then one addition and one subtraction per slide). Wrong
 * options are executed formula mutations: n − k windows, n windows, and a slide that forgets the subtraction.
 */
import { formulaTemplate } from "@/lib/templates/kit";

export const template = formulaTemplate({
  id: "tpl-window-ops",
  nodeIds: ["ds.array.sliding-window"],
  type: "compute",
  subconcepts: ["fixed-window-sum", "window-add-remove"],
  salt: 5171,
  build(r, difficulty) {
    const n = r.int(...({ easy: [6, 10], medium: [11, 40], hard: [41, 500], exam_plus: [501, 100000] } as Record<string, [number, number]>)[difficulty]);
    const k = r.int(2, Math.max(3, Math.floor(n / 3)));
    return {
      params: { n, k },
      vars: [["n", n], ["k", k]],
      outs: [["windows", "n - k + 1"], ["naiveAdds", "(n - k + 1) * k"], ["slidingOps", "k + 2 * (n - k)"]],
      stem: `An array has ${n} elements and every window of ${k} consecutive elements is summed. The program prints the number of windows, the additions needed when each window is summed from scratch, and the additions plus subtractions of the sliding-window method. What is printed?`,
      explain: (answer) => `Windows start at 0 … n − k: n − k + 1 of them. From scratch each costs k additions. Sliding: k additions for the first window, then each of the n − k slides adds one element and subtracts one. Output: ${answer}`,
      lineTags: [["n - k + 1", "fixed-window-sum"], ["2 * (n - k)", "window-add-remove"]],
      mutations: [
        { tag: "window-count-wrong", whyWrong: "This output counts n − k windows. The last window starts at index n − k, so there are n − k + 1.", outs: [["windows", "n - k"], ["naiveAdds", "(n - k) * k"], ["slidingOps", "k + 2 * (n - k)"]] },
        { tag: "window-index-wrong", whyWrong: "This output counts one window per element. A window needs k elements, so it cannot start in the last k − 1 positions.", outs: [["windows", "n"], ["naiveAdds", "n * k"], ["slidingOps", "k + 2 * (n - k)"]] },
        { tag: "window-remove-forgotten", whyWrong: "This output only adds the entering element. The leaving element must also be subtracted, so each slide costs two operations.", outs: [["windows", "n - k + 1"], ["naiveAdds", "(n - k + 1) * k"], ["slidingOps", "n"]] },
      ],
    };
  },
});
