/** Turns a visualizer's MDX props into frames. Pure, so the lesson tests can run every lesson's props through it. */
import {
  binarySearchFrames, bubbleSortFrames, chainFrames, coinWaysFrames, editDistanceFrames, fibCallFrames, fibTableFrames, fixedWindowFrames,
  gridPathFrames, heapBuildFrames, heapPushFrames, heapSortFrames, insertionSortFrames, kmpFrames, knapsackFrames, lcsFrames, longestUniqueFrames,
  matMulFrames, mergeListFrames, middleFrames, openAddressFrames, pairSumFrames, palindromeFrames, prefixSumFrames, queueFrames, reverseListFrames,
  rotateFrames, selectionSortFrames, spiralFrames, subsetCallFrames, transposeFrames,
  type ArrayFrame, type Cell, type DPFrame, type HashFrame, type HeapFrame, type ListFrame, type MatrixFrame, type QueueFrame, type QueueOp,
  type RC, type RecFrame, type StrFrame,
} from "./frames";

export type ArrayVizProps = {
  frames?: ArrayFrame[];
  binarySearch?: { a: number[]; x: number };
  pairSum?: { a: number[]; t: number };
  prefix?: { a: number[]; query?: RC };
  rotate?: { a: number[]; k: number; dir?: "left" | "right" };
  window?: { a: number[]; k: number };
  sort?: { a: number[]; kind: "bubble" | "insertion" | "selection" };
  title?: string;
};

export function arrayFrames(p: ArrayVizProps): ArrayFrame[] {
  if (p.frames) return p.frames;
  if (p.binarySearch) return binarySearchFrames(p.binarySearch.a, p.binarySearch.x);
  if (p.pairSum) return pairSumFrames(p.pairSum.a, p.pairSum.t);
  if (p.prefix) return prefixSumFrames(p.prefix.a, p.prefix.query);
  if (p.rotate) return rotateFrames(p.rotate.a, p.rotate.k, p.rotate.dir);
  if (p.window) return fixedWindowFrames(p.window.a, p.window.k);
  if (p.sort) return { bubble: bubbleSortFrames, insertion: insertionSortFrames, selection: selectionSortFrames }[p.sort.kind](p.sort.a);
  return [{ op: "(no frames)", arr: [] }];
}

export type MatrixVizProps = {
  frames?: MatrixFrame[];
  transpose?: Cell[][];
  rotate?: Cell[][];
  spiral?: Cell[][];
  multiply?: { a: number[][]; b: number[][] };
  title?: string;
};

export function matrixFrames(p: MatrixVizProps): MatrixFrame[] {
  if (p.frames) return p.frames;
  if (p.transpose) return transposeFrames(p.transpose);
  if (p.rotate) return transposeFrames(p.rotate, true);
  if (p.spiral) return spiralFrames(p.spiral);
  if (p.multiply) return matMulFrames(p.multiply.a, p.multiply.b);
  return [{ op: "(no frames)", grids: [] }];
}

export type LinkedListVizProps = {
  frames?: ListFrame[];
  reverse?: Cell[];
  middle?: Cell[];
  merge?: { a: number[]; b: number[] };
  title?: string;
};

export function listFrames(p: LinkedListVizProps): ListFrame[] {
  if (p.frames) return p.frames;
  if (p.reverse) return reverseListFrames(p.reverse);
  if (p.middle) return middleFrames(p.middle);
  if (p.merge) return mergeListFrames(p.merge.a, p.merge.b);
  return [{ op: "(no frames)", nodes: [] }];
}

export type HeapVizProps = {
  frames?: HeapFrame[];
  push?: number[];
  build?: number[];
  sort?: number[];
  kind?: "max" | "min";
  title?: string;
};

export function heapFrames(p: HeapVizProps): HeapFrame[] {
  if (p.frames) return p.frames;
  if (p.push) return heapPushFrames(p.push, p.kind);
  if (p.build) return heapBuildFrames(p.build, p.kind);
  if (p.sort) return heapSortFrames(p.sort);
  return [{ op: "(no frames)", arr: [] }];
}

export type HashTableVizProps = {
  frames?: HashFrame[];
  keys?: number[];
  size?: number;
  mode?: "chain" | "linear" | "quadratic";
  /** Chaining only: where a new key joins its chain. */
  at?: "head" | "tail";
  title?: string;
};

export function hashFrames(p: HashTableVizProps): HashFrame[] {
  if (p.frames) return p.frames;
  const m = p.size ?? 7, keys = p.keys ?? [];
  return p.mode === "linear" || p.mode === "quadratic" ? openAddressFrames(keys, m, p.mode) : chainFrames(keys, m, p.at);
}

export type RecursionTreeVizProps = {
  frames?: RecFrame[];
  fib?: number;
  memo?: boolean;
  subsets?: Cell[];
  title?: string;
};

export function recursionFrames(p: RecursionTreeVizProps): RecFrame[] {
  if (p.frames) return p.frames;
  if (p.fib !== undefined) return fibCallFrames(p.fib, p.memo);
  if (p.subsets) return subsetCallFrames(p.subsets);
  return [{ op: "(no frames)", nodes: [], active: [], cur: -1 }];
}

export type DPTableVizProps = {
  frames?: DPFrame[];
  lcs?: [string, string];
  edit?: [string, string];
  knapsack?: { w: number[]; v: number[]; W: number };
  coinWays?: { coins: number[]; amount: number };
  grid?: { r: number; c: number; blocked?: RC[] };
  fib?: number;
  title?: string;
};

export function dpFrames(p: DPTableVizProps): DPFrame[] {
  if (p.frames) return p.frames;
  if (p.lcs) return lcsFrames(p.lcs[0], p.lcs[1]);
  if (p.edit) return editDistanceFrames(p.edit[0], p.edit[1]);
  if (p.knapsack) return knapsackFrames(p.knapsack.w, p.knapsack.v, p.knapsack.W);
  if (p.coinWays) return coinWaysFrames(p.coinWays.coins, p.coinWays.amount);
  if (p.grid) return gridPathFrames(p.grid.r, p.grid.c, p.grid.blocked);
  if (p.fib !== undefined) return fibTableFrames(p.fib);
  return [{ op: "(no frames)", rows: [], cols: [], cells: [] }];
}

export type StringPointerVizProps = {
  frames?: StrFrame[];
  palindrome?: string;
  longestUnique?: string;
  kmp?: { text: string; pattern: string };
  title?: string;
};

export function stringFrames(p: StringPointerVizProps): StrFrame[] {
  if (p.frames) return p.frames;
  if (p.palindrome !== undefined) return palindromeFrames(p.palindrome);
  if (p.longestUnique !== undefined) return longestUniqueFrames(p.longestUnique);
  if (p.kmp) return kmpFrames(p.kmp.text, p.kmp.pattern);
  return [{ op: "(no frames)", s: "" }];
}

export type QueueVizProps = {
  frames?: QueueFrame[];
  /** Operations: a number enqueues it, "deq" dequeues. */
  ops?: QueueOp[];
  capacity?: number;
  circular?: boolean;
  title?: string;
};

export function queueFramesFrom(p: QueueVizProps): QueueFrame[] {
  return p.frames ?? queueFrames(p.capacity ?? 5, p.ops ?? [], p.circular ? "circular" : "linear");
}

/** Every visualizer a lesson may embed (SPEC §6.3). The lesson renderer, cheat sheet and lesson tests all use this list. */
export const VIZ_NAMES = [
  "StackViz", "TreeViz", "ArrayViz", "MatrixViz", "LinkedListViz", "QueueViz", "HeapViz", "HashTableViz",
  "RecursionTreeViz", "DPTableViz", "StringPointerViz", "CallStackViz", "VariableTableViz",
] as const;
export type VizName = (typeof VIZ_NAMES)[number];

/**
 * Builds the frames a lesson's visualizer would show, so tests can fail on bad props without rendering React.
 * Returns the number of frames; throws when the props produce none or a frame list is malformed.
 */
export function countVizFrames(name: VizName, props: Record<string, unknown>): number {
  // Props arrive from MDX as untyped JSX attributes; each builder validates the shape it needs.
  const p = props as never;
  let n: number;
  switch (name) {
    case "ArrayViz": n = arrayFrames(p).filter((f) => f.op !== "(no frames)").length; break;
    case "MatrixViz": n = matrixFrames(p).filter((f) => f.op !== "(no frames)").length; break;
    case "LinkedListViz": n = listFrames(p).filter((f) => f.op !== "(no frames)").length; break;
    case "QueueViz": n = queueFramesFrom(p).length; break;
    case "HeapViz": n = heapFrames(p).filter((f) => f.op !== "(no frames)").length; break;
    case "HashTableViz": n = hashFrames(p).length; break;
    case "RecursionTreeViz": n = recursionFrames(p).filter((f) => f.op !== "(no frames)").length; break;
    case "DPTableViz": n = dpFrames(p).filter((f) => f.op !== "(no frames)").length; break;
    case "StringPointerViz": n = stringFrames(p).filter((f) => f.op !== "(no frames)").length; break;
    case "CallStackViz": case "VariableTableViz": {
      const { code, frames } = props as { code?: unknown; frames?: unknown };
      if (typeof code !== "string" || !Array.isArray(frames)) throw new Error(`${name} needs code and recorded frames`);
      const lines = code.replace(/\n$/, "").split("\n").length;
      for (const f of frames as { line?: unknown; stack?: unknown }[]) {
        if (typeof f.line !== "number" || f.line < 0 || f.line > lines || !Array.isArray(f.stack)) throw new Error(`${name}: frame outside the code`);
      }
      n = frames.length; break;
    }
    case "StackViz": n = Array.isArray((props as { frames?: unknown }).frames) ? ((props as { frames: unknown[] }).frames).length : 0; break;
    case "TreeViz": n = 1; break;
  }
  if (n < 1) throw new Error(`${name}: no frames from props ${JSON.stringify(props).slice(0, 120)}`);
  return n;
}
