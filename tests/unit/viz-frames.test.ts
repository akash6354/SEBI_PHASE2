import { describe, expect, it } from "vitest";
import {
  binarySearchFrames, bubbleSortFrames, chainFrames, changedVars, coinWaysFrames, editDistanceFrames, fibCallFrames, fibTableFrames, fixedWindowFrames,
  gridPathFrames, heapBuildFrames, heapPushFrames, heapSortFrames, insertionSortFrames, kmpFrames, knapsackFrames, lcsFrames, longestUniqueFrames,
  matMulFrames, mergeListFrames, middleFrames, openAddressFrames, pairSumFrames, palindromeFrames, prefixSumFrames, queueFrames, reverseListFrames,
  rotateFrames, selectionSortFrames, spiralFrames, subsetCallFrames, transposeFrames, type ListFrame,
} from "@/lib/viz/frames";
import { VIZ_NAMES, countVizFrames } from "@/lib/viz/from-props";

const last = <T,>(a: T[]) => a[a.length - 1];
const walk = (f: ListFrame, head: string | null) => {
  const by = new Map(f.nodes.map((n) => [n.id, n]));
  const out: unknown[] = [];
  for (let id = head; id && out.length < 50; id = by.get(id)!.next) out.push(by.get(id)!.v);
  return out;
};

describe("array frames", () => {
  it("binary search finds a present key and reports a missing one", () => {
    const a = [2, 5, 8, 12, 16, 23, 38];
    expect(last(binarySearchFrames(a, 23)).note).toContain("found at index 5");
    expect(last(binarySearchFrames(a, 7)).op).toBe("lo > hi");
  });
  it("two pointers find a pair or meet", () => {
    expect(last(pairSumFrames([1, 2, 4, 7, 11], 15)).note).toContain("indices 2, 4");
    expect(last(pairSumFrames([1, 2, 4], 100)).op).toBe("l == r");
  });
  it("prefix sums and a range query", () => {
    const f = prefixSumFrames([3, 1, 4, 1, 5], [1, 3]);
    expect(last(f).aux!.cells).toEqual([0, 3, 4, 8, 9, 14]);
    expect(last(f).note).toContain("= 6");
  });
  it("rotation by reversal matches the lesson", () => {
    expect(last(rotateFrames([1, 2, 3, 4, 5, 6], 2)).arr).toEqual([3, 4, 5, 6, 1, 2]);
    expect(last(rotateFrames([1, 2, 3, 4, 5, 6], 2, "right")).arr).toEqual([5, 6, 1, 2, 3, 4]);
  });
  it("fixed window keeps the running sum", () => {
    expect(last(fixedWindowFrames([2, 1, 5, 1, 3, 2], 3)).note).toContain("best 9");
  });
  it("every sort ends sorted", () => {
    const a = [5, 1, 4, 2, 8];
    for (const fn of [bubbleSortFrames, insertionSortFrames, selectionSortFrames]) expect(last(fn(a)).arr).toEqual([1, 2, 4, 5, 8]);
    expect(last(bubbleSortFrames([1, 2, 3])).op).toContain("no swap");
  });
});

describe("matrix frames", () => {
  const m = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  it("transpose and clockwise rotation", () => {
    expect(last(transposeFrames(m)).grids[0].cells).toEqual([[1, 4, 7], [2, 5, 8], [3, 6, 9]]);
    expect(last(transposeFrames(m, true)).grids[0].cells).toEqual([[7, 4, 1], [8, 5, 2], [9, 6, 3]]);
    expect(m[0]).toEqual([1, 2, 3]);
  });
  it("spiral order of a 3 × 4 matrix", () => {
    expect(last(spiralFrames([[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]])).note).toBe("1 2 3 4 8 12 11 10 9 5 6 7");
    expect(last(spiralFrames([[1], [2], [3]])).note).toBe("1 2 3");
  });
  it("matrix product", () => {
    expect(last(matMulFrames([[1, 2], [3, 4]], [[5, 6], [7, 8]])).grids[2].cells).toEqual([[19, 22], [43, 50]]);
  });
});

describe("linked list frames", () => {
  it("reverse turns every link", () => {
    const f = last(reverseListFrames([1, 2, 3, 4]));
    expect(walk(f, f.ptr!.head)).toEqual([4, 3, 2, 1]);
  });
  it("middle is the second middle for even lengths", () => {
    expect(last(middleFrames([1, 2, 3, 4, 5])).note).toContain("middle is 3");
    expect(last(middleFrames([1, 2, 3, 4, 5, 6])).note).toContain("middle is 4");
  });
  it("merge with a dummy head", () => {
    const f = last(mergeListFrames([1, 4, 5], [2, 3, 6, 7]));
    expect(walk(f, f.ptr!.head)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});

describe("queue frames", () => {
  it("circular queue keeps one slot free and wraps", () => {
    const f = queueFrames(5, [1, 2, 3, 4, 5, "deq", "deq", 6, 7], "circular");
    expect(f.some((x) => x.note?.includes("full with 4"))).toBe(true);
    const end = last(f);
    expect(end.live.map((i) => end.arr[i])).toEqual([3, 4, 6, 7]);
    expect(end.rear).toBe(1);
  });
  it("linear queue reports false fullness", () => {
    const f = queueFrames(3, [1, 2, 3, "deq", 4], "linear");
    expect(last(f).note).toContain("1 slot(s) at the front are free");
  });
});

describe("heap frames", () => {
  it("push sequence matches the lesson table", () => {
    expect(last(heapPushFrames([10, 20, 5, 30, 15])).arr).toEqual([30, 20, 5, 10, 15]);
  });
  it("bottom-up build matches the lesson trace", () => {
    expect(last(heapBuildFrames([3, 9, 2, 1, 4, 5])).arr).toEqual([9, 4, 5, 1, 3, 2]);
    expect(last(heapBuildFrames([3, 9, 2, 1, 4, 5], "min")).arr[0]).toBe(1);
  });
  it("heap sort sorts ascending", () => {
    expect(last(heapSortFrames([4, 10, 3, 5, 1])).arr).toEqual([1, 3, 4, 5, 10]);
  });
});

describe("hash frames", () => {
  it("chaining at the head", () => {
    expect(last(chainFrames([12, 7, 22, 3], 5)).chains![2]).toEqual([22, 7, 12]);
    expect(last(chainFrames([12, 7, 22], 5, "tail")).chains![2]).toEqual([12, 7, 22]);
  });
  it("linear probing matches the lesson example", () => {
    expect(last(openAddressFrames([10, 17, 24, 5], 7)).slots).toEqual([null, null, null, 10, 17, 24, 5]);
  });
  it("quadratic probing jumps by squares", () => {
    const f = last(openAddressFrames([10, 17, 24], 7, "quadratic"));
    expect(f.slots![3]).toBe(10);
    expect(f.slots![4]).toBe(17);
    expect(f.slots![0]).toBe(24);
  });
});

describe("recursion frames", () => {
  it("naive fib(5) makes 2·F(6) − 1 = 15 calls", () => {
    const f = last(fibCallFrames(5));
    expect(f.nodes.length).toBe(15);
    expect(f.nodes[0].ret).toBe("5");
  });
  it("memoised fib(5) makes 6 real calls", () => {
    const f = last(fibCallFrames(5, true));
    expect(f.nodes.filter((n) => !n.memo).length).toBe(6);
    expect(f.nodes[0].ret).toBe("5");
  });
  it("subsets: one leaf per subset, include branch first", () => {
    const leaves = last(subsetCallFrames([1, 2])).nodes.filter((n) => n.ret && n.ret !== "").map((n) => n.ret);
    expect(leaves).toEqual(["{1,2}", "{1}", "{2}", "{}"]);
  });
});

describe("DP frames", () => {
  it("answers match the lessons", () => {
    expect(last(lcsFrames("TRADING", "GRADIENT")).op).toBe("LCS length = 5");
    expect(last(editDistanceFrames("kitten", "sitting")).op).toBe("distance = 3");
    expect(last(knapsackFrames([1, 2, 3], [6, 10, 12], 5)).op).toBe("best value = 22");
    expect(last(coinWaysFrames([1, 2, 5], 5)).op).toBe("4 ways");
    expect(last(gridPathFrames(3, 3)).cells[2][2]).toBe(6);
    expect(last(gridPathFrames(3, 7)).cells[2][6]).toBe(28);
    expect(last(gridPathFrames(3, 3, [[1, 1]])).cells[2][2]).toBe(2);
    expect(last(fibTableFrames(10)).cells[0][10]).toBe(55);
  });
  it("large tables advance a row per frame", () => {
    expect(lcsFrames("ABCDEFGHI", "ABCDEFGHI").length).toBe(1 + 9 + 1);
    expect(lcsFrames("TRADING", "GRADIENT").length).toBe(1 + 7 * 8 + 1);
  });
});

describe("string frames", () => {
  it("palindrome check", () => {
    expect(last(palindromeFrames("racecar")).note).toContain("palindrome");
    expect(last(palindromeFrames("ab")).note).toContain("not a palindrome");
  });
  it("longest window without repeats", () => {
    expect(last(longestUniqueFrames("abcabcbb")).op).toBe("best = 3");
    expect(last(longestUniqueFrames("pwwkew")).note).toContain('"wke"');
  });
  it("KMP lps table and matches", () => {
    const f = kmpFrames("abababcab", "ababc");
    const lps = f.filter((x) => x.s === "ababc").map((x) => x.aux!.cells);
    expect(last(lps)).toEqual([0, 0, 1, 2, 0]);
    expect(last(f).op).toBe("matches at 2");
    expect(last(kmpFrames("aaaa", "aa")).op).toBe("matches at 0, 1, 2");
  });
});

describe("exec frames and props", () => {
  it("changedVars compares the same depth only", () => {
    const a = { line: 1, stack: [{ fn: "main", vars: { x: "1" } }] };
    const b = { line: 2, stack: [{ fn: "main", vars: { x: "2", y: "0" } }] };
    expect(changedVars(a, b)).toEqual(["x", "y"]);
    expect(changedVars(b, b)).toEqual([]);
  });
  it("every visualizer name builds frames from typical props", () => {
    const props: Record<(typeof VIZ_NAMES)[number], Record<string, unknown>> = {
      StackViz: { frames: [{ op: "x", items: [] }] }, TreeViz: { keys: [2, 1] },
      ArrayViz: { sort: { a: [2, 1], kind: "bubble" } }, MatrixViz: { spiral: [[1, 2], [3, 4]] }, LinkedListViz: { reverse: [1, 2] },
      QueueViz: { ops: [1, "deq"], circular: true }, HeapViz: { push: [1, 2] }, HashTableViz: { keys: [1, 8], size: 7 },
      RecursionTreeViz: { fib: 3 }, DPTableViz: { lcs: ["AB", "B"] }, StringPointerViz: { palindrome: "aba" },
      CallStackViz: { code: "x = 1\n", frames: [{ line: 1, stack: [] }] }, VariableTableViz: { code: "x = 1\n", frames: [{ line: 1, stack: [] }] },
    };
    for (const n of VIZ_NAMES) expect(countVizFrames(n, props[n])).toBeGreaterThan(0);
    expect(() => countVizFrames("ArrayViz", {})).toThrow();
    expect(() => countVizFrames("CallStackViz", { code: "x = 1", frames: [{ line: 9, stack: [] }] })).toThrow();
  });
});
