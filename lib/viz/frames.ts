/**
 * Pure frame builders for the lesson visualizers (SPEC §6.3). Each function runs the algorithm for real and records
 * one frame per meaningful step, so the pictures a lesson shows are computed, never hand-typed.
 */
export type Cell = string | number | null;
export type RC = [number, number];

// ───────────────────────────── arrays ─────────────────────────────
export type ArrayFrame = {
  op: string;
  arr: Cell[];
  /** Named index pointers (lo, hi, mid, i, j…). Values outside the array are listed, not drawn. */
  ptr?: Record<string, number>;
  /** Inclusive index range still in play (binary search range, window, segment being reversed). */
  range?: RC;
  hi?: number[];
  done?: number[];
  aux?: { label: string; cells: Cell[]; hi?: number[] };
  note?: string;
};

export function binarySearchFrames(a: number[], x: number): ArrayFrame[] {
  const f: ArrayFrame[] = [];
  let lo = 0, hi = a.length - 1;
  f.push({ op: `search ${x}`, arr: a, ptr: { lo, hi }, range: [lo, hi], note: `if ${x} is present it is in a[${lo}..${hi}]` });
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (a[mid] === x) {
      f.push({ op: `mid = ${mid}`, arr: a, ptr: { lo, mid, hi }, range: [lo, hi], hi: [mid], note: `a[${mid}] = ${a[mid]} equals ${x}: found at index ${mid}` });
      return f;
    }
    const right = a[mid] < x;
    f.push({ op: `mid = ${mid}`, arr: a, ptr: { lo, mid, hi }, range: [lo, hi], hi: [mid],
      note: `a[${mid}] = ${a[mid]} ${right ? "<" : ">"} ${x}: ${right ? `lo = mid + 1 = ${mid + 1}` : `hi = mid − 1 = ${mid - 1}`}` });
    if (right) lo = mid + 1; else hi = mid - 1;
  }
  f.push({ op: "lo > hi", arr: a, ptr: { lo, hi }, note: `the range is empty: ${x} is not in the array (return −1)` });
  return f;
}

export function pairSumFrames(a: number[], t: number): ArrayFrame[] {
  const f: ArrayFrame[] = [];
  let l = 0, r = a.length - 1;
  f.push({ op: `target ${t}`, arr: a, ptr: { l, r }, note: "sorted input: start at both ends" });
  while (l < r) {
    const s = a[l] + a[r];
    if (s === t) {
      f.push({ op: `${a[l]} + ${a[r]}`, arr: a, ptr: { l, r }, hi: [l, r], note: `sum ${s} = ${t}: found (indices ${l}, ${r})` });
      return f;
    }
    const up = s < t;
    f.push({ op: `${a[l]} + ${a[r]}`, arr: a, ptr: { l, r }, hi: [l, r], note: `sum ${s} ${up ? "<" : ">"} ${t}: ${up ? "need a bigger sum, l++" : "need a smaller sum, r--"}` });
    if (up) l++; else r--;
  }
  f.push({ op: "l == r", arr: a, ptr: { l, r }, note: `pointers met: no pair sums to ${t}` });
  return f;
}

export function prefixSumFrames(a: number[], query?: RC): ArrayFrame[] {
  const p: Cell[] = [0, ...a.map(() => null)];
  const f: ArrayFrame[] = [{ op: "p[0] = 0", arr: a, aux: { label: "p", cells: [...p], hi: [0] }, note: "p[k] = sum of the first k values; p[0] = 0" }];
  for (let i = 0; i < a.length; i++) {
    p[i + 1] = (p[i] as number) + a[i];
    f.push({ op: `p[${i + 1}] = p[${i}] + a[${i}]`, arr: a, hi: [i], aux: { label: "p", cells: [...p], hi: [i, i + 1] }, note: `${p[i]} + ${a[i]} = ${p[i + 1]}` });
  }
  if (query) {
    const [l, r] = query;
    const s = (p[r + 1] as number) - (p[l] as number);
    f.push({ op: `sum a[${l}..${r}]`, arr: a, range: [l, r], aux: { label: "p", cells: [...p], hi: [l, r + 1] }, note: `p[${r + 1}] − p[${l}] = ${p[r + 1]} − ${p[l]} = ${s}` });
  }
  return f;
}

/** Rotation by three reversals, one frame per swap. */
export function rotateFrames(a0: number[], k0: number, dir: "left" | "right" = "left"): ArrayFrame[] {
  const a = [...a0], n = a.length, k = ((k0 % n) + n) % n;
  const f: ArrayFrame[] = [{ op: `rotate ${dir} by ${k}`, arr: [...a], note: dir === "left" ? "rev(0, k−1); rev(k, n−1); rev(0, n−1)" : "rev(0, n−1); rev(0, k−1); rev(k, n−1)" }];
  const rev = (i: number, j: number) => {
    const seg: RC = [i, j];
    f.push({ op: `rev(${i}, ${j})`, arr: [...a], range: seg, note: `reverse a[${i}..${j}]` });
    while (i < j) {
      [a[i], a[j]] = [a[j], a[i]];
      f.push({ op: `swap a[${i}], a[${j}]`, arr: [...a], range: seg, hi: [i, j], ptr: { i, j } });
      i++; j--;
    }
  };
  if (dir === "left") { rev(0, k - 1); rev(k, n - 1); rev(0, n - 1); } else { rev(0, n - 1); rev(0, k - 1); rev(k, n - 1); }
  f.push({ op: "done", arr: [...a], note: `rotated ${dir} by ${k}: ${a.join(" ")}` });
  return f;
}

export function fixedWindowFrames(a: number[], k: number): ArrayFrame[] {
  let sum = 0;
  for (let i = 0; i < k; i++) sum += a[i];
  let best = sum;
  const f: ArrayFrame[] = [{ op: `first window`, arr: a, range: [0, k - 1], note: `sum of a[0..${k - 1}] = ${sum}` }];
  for (let i = k; i < a.length; i++) {
    sum += a[i] - a[i - k];
    best = Math.max(best, sum);
    f.push({ op: `slide to ${i - k + 1}..${i}`, arr: a, range: [i - k + 1, i], hi: [i], note: `+ a[${i}] (${a[i]}) − a[${i - k}] (${a[i - k]}) → ${sum}; best ${best}` });
  }
  return f;
}

export function bubbleSortFrames(a0: number[]): ArrayFrame[] {
  const a = [...a0], n = a.length, done: number[] = [];
  const f: ArrayFrame[] = [{ op: "start", arr: [...a] }];
  for (let p = 0; p < n - 1; p++) {
    let swapped = false;
    for (let j = 0; j < n - 1 - p; j++) {
      const sw = a[j] > a[j + 1];
      if (sw) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; swapped = true; }
      f.push({ op: `pass ${p + 1}: compare a[${j}], a[${j + 1}]`, arr: [...a], hi: [j, j + 1], done: [...done], note: sw ? "out of order → swap" : "in order" });
    }
    done.unshift(n - 1 - p);
    if (!swapped) {
      f.push({ op: `pass ${p + 1} made no swap`, arr: [...a], done: a.map((_, i) => i), note: "already sorted: stop early" });
      return f;
    }
  }
  f.push({ op: "sorted", arr: [...a], done: a.map((_, i) => i) });
  return f;
}

export function insertionSortFrames(a0: number[]): ArrayFrame[] {
  const a: Cell[] = [...a0];
  const f: ArrayFrame[] = [{ op: "start", arr: [...a], done: [0], note: "a[0] alone is a sorted prefix" }];
  for (let i = 1; i < a.length; i++) {
    const key = a[i] as number;
    let j = i - 1;
    f.push({ op: `key = a[${i}] = ${key}`, arr: [...a], hi: [i], done: range(0, i - 1), aux: { label: "key", cells: [key] } });
    while (j >= 0 && (a[j] as number) > key) {
      a[j + 1] = a[j];
      f.push({ op: `shift a[${j}] right`, arr: [...a], hi: [j, j + 1], done: range(0, i), aux: { label: "key", cells: [key] }, note: `${a[j]} > ${key}` });
      j--;
    }
    a[j + 1] = key;
    f.push({ op: `a[${j + 1}] = ${key}`, arr: [...a], hi: [j + 1], done: range(0, i), note: `a[0..${i}] is sorted` });
  }
  return f;
}

export function selectionSortFrames(a0: number[]): ArrayFrame[] {
  const a = [...a0], n = a.length;
  const f: ArrayFrame[] = [{ op: "start", arr: [...a] }];
  for (let i = 0; i < n - 1; i++) {
    let m = i;
    for (let j = i + 1; j < n; j++) {
      if (a[j] < a[m]) m = j;
      f.push({ op: `pass ${i + 1}: scan a[${j}]`, arr: [...a], ptr: { i, j, min: m }, hi: [m], done: range(0, i - 1) });
    }
    [a[i], a[m]] = [a[m], a[i]];
    f.push({ op: m === i ? `a[${i}] already the minimum` : `swap a[${i}], a[${m}]`, arr: [...a], hi: [i], done: range(0, i), note: `smallest of a[${i}..${n - 1}] is now at index ${i}` });
  }
  f.push({ op: "sorted", arr: [...a], done: range(0, n - 1) });
  return f;
}

function range(a: number, b: number): number[] {
  const r: number[] = [];
  for (let i = a; i <= b; i++) r.push(i);
  return r;
}

// ───────────────────────────── matrices ─────────────────────────────
export type Grid = { label?: string; cells: Cell[][]; hi?: RC[]; done?: RC[] };
export type MatrixFrame = { op: string; grids: Grid[]; note?: string };

const copy = (m: Cell[][]) => m.map((r) => [...r]);

export function transposeFrames(m0: Cell[][], thenRotate = false): MatrixFrame[] {
  const m = copy(m0), n = m.length;
  const f: MatrixFrame[] = [{ op: "start", grids: [{ cells: copy(m) }], note: thenRotate ? "90° clockwise = transpose, then reverse each row" : "swap the upper triangle with the lower" }];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    [m[i][j], m[j][i]] = [m[j][i], m[i][j]];
    f.push({ op: `swap m[${i}][${j}], m[${j}][${i}]`, grids: [{ cells: copy(m), hi: [[i, j], [j, i]] }] });
  }
  f.push({ op: "transposed", grids: [{ cells: copy(m) }], note: m.map((r) => r.join(" ")).join(" / ") });
  if (thenRotate) {
    for (let i = 0; i < n; i++) {
      m[i].reverse();
      f.push({ op: `reverse row ${i}`, grids: [{ cells: copy(m), hi: m[i].map((_, j) => [i, j] as RC) }] });
    }
    f.push({ op: "rotated 90° clockwise", grids: [{ cells: copy(m) }], note: m.map((r) => r.join(" ")).join(" / ") });
  }
  return f;
}

export function spiralFrames(m: Cell[][]): MatrixFrame[] {
  let top = 0, bottom = m.length - 1, left = 0, right = m[0].length - 1;
  const out: Cell[] = [], seen: RC[] = [];
  const f: MatrixFrame[] = [{ op: "start", grids: [{ cells: m }], note: `top ${top}, bottom ${bottom}, left ${left}, right ${right}` }];
  const visit = (i: number, j: number, dir: string) => {
    out.push(m[i][j]); seen.push([i, j]);
    f.push({ op: `${dir}: m[${i}][${j}]`, grids: [{ cells: m, hi: [[i, j]], done: [...seen] }], note: out.join(" ") });
  };
  while (top <= bottom && left <= right) {
    for (let j = left; j <= right; j++) visit(top, j, "right");
    top++;
    for (let i = top; i <= bottom; i++) visit(i, right, "down");
    right--;
    if (top <= bottom) { for (let j = right; j >= left; j--) visit(bottom, j, "left"); bottom--; }
    if (left <= right) { for (let i = bottom; i >= top; i--) visit(i, left, "up"); left++; }
  }
  return f;
}

export function matMulFrames(A: number[][], B: number[][]): MatrixFrame[] {
  const n = A.length, p = B[0].length, k = B.length;
  const C: Cell[][] = A.map(() => B[0].map(() => null));
  const f: MatrixFrame[] = [{ op: `${n}×${k} times ${k}×${p}`, grids: [{ label: "A", cells: A }, { label: "B", cells: B }, { label: "C", cells: copy(C) }], note: "C[i][j] = row i of A · column j of B" }];
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) {
    let s = 0;
    const terms: string[] = [];
    for (let t = 0; t < k; t++) { s += A[i][t] * B[t][j]; terms.push(`${A[i][t]}·${B[t][j]}`); }
    C[i][j] = s;
    f.push({
      op: `C[${i}][${j}]`,
      grids: [{ label: "A", cells: A, hi: A[i].map((_, t) => [i, t] as RC) }, { label: "B", cells: B, hi: B.map((_, t) => [t, j] as RC) }, { label: "C", cells: copy(C), hi: [[i, j]] }],
      note: `${terms.join(" + ")} = ${s}`,
    });
  }
  return f;
}

// ───────────────────────────── linked lists ─────────────────────────────
export type ListNode = { id: string; v: Cell; next: string | null };
export type ListFrame = { op: string; nodes: ListNode[]; ptr?: Record<string, string | null>; hi?: string[]; note?: string };

const snapList = (nodes: ListNode[]) => nodes.map((n) => ({ ...n }));
function makeList(vals: Cell[], prefix = "n"): ListNode[] {
  return vals.map((v, i) => ({ id: `${prefix}${i}`, v, next: i + 1 < vals.length ? `${prefix}${i + 1}` : null }));
}

export function reverseListFrames(vals: Cell[]): ListFrame[] {
  const nodes = makeList(vals);
  const by = new Map(nodes.map((n) => [n.id, n]));
  let prev: string | null = null, cur: string | null = nodes[0]?.id ?? null;
  const f: ListFrame[] = [{ op: "prev = null, cur = head", nodes: snapList(nodes), ptr: { prev, cur } }];
  while (cur) {
    const c: ListNode = by.get(cur)!;
    const nxt: string | null = c.next;
    f.push({ op: "nxt = cur.next", nodes: snapList(nodes), ptr: { prev, cur, nxt }, hi: [cur], note: "save the rest of the list first" });
    c.next = prev;
    f.push({ op: "cur.next = prev", nodes: snapList(nodes), ptr: { prev, cur, nxt }, hi: [cur], note: `${c.v} now points back${prev ? ` to ${by.get(prev)!.v}` : " to null"}` });
    prev = cur; cur = nxt;
    f.push({ op: "prev = cur; cur = nxt", nodes: snapList(nodes), ptr: { prev, cur, nxt } });
  }
  f.push({ op: "head = prev", nodes: snapList(nodes), ptr: { head: prev }, note: `reversed: new head is ${prev ? by.get(prev)!.v : "null"}` });
  return f;
}

export function middleFrames(vals: Cell[]): ListFrame[] {
  const nodes = makeList(vals);
  const by = new Map(nodes.map((n) => [n.id, n]));
  let slow: string | null = nodes[0].id, fast: string | null = nodes[0].id;
  const f: ListFrame[] = [{ op: "slow = fast = head", nodes, ptr: { slow, fast } }];
  while (fast && by.get(fast)!.next) {
    slow = by.get(slow!)!.next;
    fast = by.get(by.get(fast)!.next!)!.next;
    f.push({ op: "slow += 1, fast += 2", nodes, ptr: { slow, fast }, hi: [slow!] });
  }
  f.push({ op: "stop", nodes, ptr: { slow, fast }, hi: [slow!], note: `fast ${fast ? "is on the last node" : "fell off the end"}: the middle is ${by.get(slow!)!.v}` });
  return f;
}

export function mergeListFrames(a: number[], b: number[]): ListFrame[] {
  const A = makeList(a, "a"), B = makeList(b, "b");
  const d: ListNode = { id: "d", v: "d", next: null };
  const nodes = [d, ...A, ...B];
  const by = new Map(nodes.map((n) => [n.id, n]));
  let pa: string | null = A[0]?.id ?? null, pb: string | null = B[0]?.id ?? null, t = "d";
  const f: ListFrame[] = [{ op: "dummy d; tail = d", nodes: snapList(nodes), ptr: { a: pa, b: pb, tail: t } }];
  while (pa && pb) {
    const na: ListNode = by.get(pa)!, nb: ListNode = by.get(pb)!;
    const takeA = (na.v as number) <= (nb.v as number);
    const take = takeA ? na : nb;
    by.get(t)!.next = take.id;
    if (takeA) pa = na.next; else pb = nb.next;
    t = take.id;
    f.push({ op: `take ${take.v}`, nodes: snapList(nodes), ptr: { a: pa, b: pb, tail: t }, hi: [take.id], note: `${na.v} ${takeA ? "≤" : ">"} ${nb.v}: tail.next = ${take.v}` });
  }
  by.get(t)!.next = pa ?? pb;
  f.push({ op: "tail.next = rest", nodes: snapList(nodes), ptr: { a: pa, b: pb, tail: t }, note: pa || pb ? "one list ran out: attach the other's remainder" : "both lists used up" });
  f.push({ op: "return d.next", nodes: snapList(nodes), ptr: { head: d.next }, hi: d.next ? [d.next] : [], note: "the dummy is scaffolding; the merged list starts after it" });
  return f;
}

// ───────────────────────────── queues ─────────────────────────────
export type QueueFrame = { op: string; arr: Cell[]; front: number; rear: number; mode: "linear" | "circular"; live: number[]; note?: string };
export type QueueOp = number | "deq";

/** linear: front = 0, rear = −1, rear is the last element. circular: front = rear = 0, rear is the next free slot, one slot kept empty. */
export function queueFrames(cap: number, ops: QueueOp[], mode: "linear" | "circular"): QueueFrame[] {
  const arr: Cell[] = Array(cap).fill(null);
  let front = 0, rear = mode === "linear" ? -1 : 0;
  const live = () => {
    const r: number[] = [];
    if (mode === "linear") for (let i = front; i <= rear; i++) r.push(i);
    else for (let i = front; i !== rear; i = (i + 1) % cap) r.push(i);
    return r;
  };
  const count = () => live().length;
  const f: QueueFrame[] = [{ op: "start", arr: [...arr], front, rear, mode, live: [], note: mode === "linear" ? "front = 0, rear = −1 (empty)" : "front = rear = 0 (empty); one slot always stays free" }];
  for (const o of ops) {
    if (o === "deq") {
      const empty = mode === "linear" ? front > rear : front === rear;
      if (empty) { f.push({ op: "dequeue", arr: [...arr], front, rear, mode, live: live(), note: mode === "linear" ? "front > rear: empty" : "front == rear: empty" }); continue; }
      const x = arr[front];
      front = mode === "linear" ? front + 1 : (front + 1) % cap;
      f.push({ op: `dequeue → ${x}`, arr: [...arr], front, rear, mode, live: live(), note: `front → ${front}; ${count()} element(s) left (the value stays in the array but is no longer in the queue)` });
    } else {
      const full = mode === "linear" ? rear === cap - 1 : (rear + 1) % cap === front;
      if (full) {
        f.push({ op: `enqueue ${o}`, arr: [...arr], front, rear, mode, live: live(),
          note: mode === "linear" ? (front > 0 ? `rear == CAP − 1: "full", although ${front} slot(s) at the front are free` : "rear == CAP − 1: full") : `(rear + 1) % ${cap} == front: full with ${count()} elements` });
        continue;
      }
      if (mode === "linear") { rear++; arr[rear] = o; } else { arr[rear] = o; rear = (rear + 1) % cap; }
      f.push({ op: `enqueue ${o}`, arr: [...arr], front, rear, mode, live: live(), note: mode === "linear" ? `q[++rear] = ${o}; rear → ${rear}` : `a[${(rear - 1 + cap) % cap}] = ${o}; rear → ${rear}${rear === 0 ? " (wrapped)" : ""}` });
    }
  }
  return f;
}

// ───────────────────────────── heaps ─────────────────────────────
export type HeapFrame = { op: string; arr: number[]; hi?: number[]; size?: number; note?: string };
type Kind = "max" | "min";
const better = (k: Kind, x: number, y: number) => (k === "max" ? x > y : x < y);

function siftDown(a: number[], i: number, n: number, kind: Kind, f: HeapFrame[], size?: number) {
  for (;;) {
    const l = 2 * i + 1, r = l + 1;
    let b = i;
    if (l < n && better(kind, a[l], a[b])) b = l;
    if (r < n && better(kind, a[r], a[b])) b = r;
    if (b === i) { f.push({ op: `sift-down ${a[i]} stops`, arr: [...a], hi: [i], size, note: l < n ? `no child is ${kind === "max" ? "larger" : "smaller"} than ${a[i]}` : `index ${i} is a leaf` }); return; }
    [a[i], a[b]] = [a[b], a[i]];
    f.push({ op: `swap ${a[b]} ↓ with ${a[i]}`, arr: [...a], hi: [i, b], size, note: `${kind === "max" ? "larger" : "smaller"} child of index ${i} is at ${b}` });
    i = b;
  }
}

export function heapPushFrames(keys: number[], kind: Kind = "max"): HeapFrame[] {
  const a: number[] = [];
  const f: HeapFrame[] = [{ op: "empty", arr: [], note: `${kind}-heap, 0-based: parent of i is (i − 1) / 2` }];
  for (const k of keys) {
    a.push(k);
    let i = a.length - 1;
    f.push({ op: `push ${k}`, arr: [...a], hi: [i], note: `added at index ${i}` });
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      if (!better(kind, a[i], a[p])) { f.push({ op: `${k} stays`, arr: [...a], hi: [i], note: `parent a[${p}] = ${a[p]} is ${kind === "max" ? "not smaller" : "not larger"}` }); break; }
      [a[i], a[p]] = [a[p], a[i]];
      f.push({ op: `swap ${k} ↑`, arr: [...a], hi: [p, i], note: `${k} ${kind === "max" ? ">" : "<"} parent ${a[i]}: swap with index ${p}` });
      i = p;
    }
  }
  return f;
}

export function heapBuildFrames(a0: number[], kind: Kind = "max"): HeapFrame[] {
  const a = [...a0], n = a.length;
  const f: HeapFrame[] = [{ op: "start", arr: [...a], note: `indices ${Math.floor(n / 2)} … ${n - 1} are leaves; sift down ${Math.floor(n / 2) - 1} … 0` }];
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    f.push({ op: `sift-down index ${i}`, arr: [...a], hi: [i] });
    siftDown(a, i, n, kind, f);
  }
  f.push({ op: "heap built", arr: [...a], note: a.join(" ") });
  return f;
}

export function heapSortFrames(a0: number[]): HeapFrame[] {
  const a = [...a0], n = a.length;
  const f = heapBuildFrames(a0, "max");
  a.splice(0, n, ...f[f.length - 1].arr);
  for (let end = n - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    f.push({ op: `swap root ${a[end]} to index ${end}`, arr: [...a], hi: [0, end], size: end, note: `the largest of a[0..${end}] is now final` });
    siftDown(a, 0, end, "max", f, end);
  }
  f.push({ op: "sorted", arr: [...a], size: 0, note: a.join(" ") });
  return f;
}

// ───────────────────────────── hash tables ─────────────────────────────
export type HashFrame = { op: string; chains?: number[][]; slots?: Cell[]; probe?: number[]; at?: number; note?: string };

export function chainFrames(keys: number[], m: number, at: "head" | "tail" = "head"): HashFrame[] {
  const chains: number[][] = Array.from({ length: m }, () => []);
  const f: HashFrame[] = [{ op: "empty", chains: chains.map((c) => [...c]), note: `m = ${m}, h(k) = k mod ${m}; new keys go at the ${at} of the chain` }];
  for (const k of keys) {
    const s = ((k % m) + m) % m;
    const before = chains[s].length;
    if (at === "head") chains[s].unshift(k); else chains[s].push(k);
    f.push({ op: `insert ${k}`, chains: chains.map((c) => [...c]), at: s, note: `${k} mod ${m} = ${s}${before ? `: collision, chain length ${before + 1}` : ""}` });
  }
  return f;
}

export function openAddressFrames(keys: number[], m: number, method: "linear" | "quadratic" = "linear"): HashFrame[] {
  const slots: Cell[] = Array(m).fill(null);
  const f: HashFrame[] = [{ op: "empty", slots: [...slots], note: `m = ${m}, h(k) = k mod ${m}; probe i is (h + ${method === "linear" ? "i" : "i²"}) mod ${m}` }];
  for (const k of keys) {
    const h = ((k % m) + m) % m;
    const path: number[] = [];
    let placed = false;
    for (let i = 0; i < m; i++) {
      const s = (h + (method === "linear" ? i : i * i)) % m;
      path.push(s);
      if (slots[s] === null) {
        slots[s] = k; placed = true;
        f.push({ op: `insert ${k}`, slots: [...slots], probe: [...path], at: s, note: `${path.length} probe(s): ${path.join(" → ")}` });
        break;
      }
      f.push({ op: `insert ${k}: probe ${i}`, slots: [...slots], probe: [...path], note: `slot ${s} holds ${slots[s]}: collision` });
    }
    if (!placed) f.push({ op: `insert ${k} fails`, slots: [...slots], probe: path, note: `no free slot on ${k}'s probe sequence` });
  }
  return f;
}

// ───────────────────────────── recursion trees ─────────────────────────────
export type RecNode = { id: number; label: string; parent: number | null; ret?: string; memo?: boolean };
export type RecFrame = { op: string; nodes: RecNode[]; active: number[]; cur: number; note?: string };
type Recorder = { call: (label: string, body: () => string) => string; hit: (label: string, value: string) => string };

/** Records every call and return of `run` as frames of a growing call tree. */
export function traceCalls(run: (r: Recorder) => void): RecFrame[] {
  const nodes: RecNode[] = [], stack: number[] = [], frames: RecFrame[] = [];
  const snap = (op: string, cur: number, note?: string) => frames.push({ op, nodes: nodes.map((n) => ({ ...n })), active: [...stack], cur, note });
  const r: Recorder = {
    call(label, body) {
      const id = nodes.length;
      nodes.push({ id, label, parent: stack.length ? stack[stack.length - 1] : null });
      stack.push(id);
      snap(`call ${label}`, id, `depth ${stack.length}`);
      const v = body();
      nodes[id].ret = v;
      snap(v === "" ? `${label} done` : `${label} returns ${v}`, id);
      stack.pop();
      return v;
    },
    hit(label, value) {
      const id = nodes.length;
      nodes.push({ id, label, parent: stack.length ? stack[stack.length - 1] : null, ret: value, memo: true });
      snap(`${label} = ${value} from the memo`, id, "no new calls");
      return value;
    },
  };
  run(r);
  return frames;
}

export function fibCallFrames(n: number, memo = false): RecFrame[] {
  return traceCalls((r) => {
    const cache = new Map<number, number>();
    const fib = (k: number): number => {
      if (memo && cache.has(k)) return Number(r.hit(`fib(${k})`, String(cache.get(k))));
      return Number(r.call(`fib(${k})`, () => {
        const v = k < 2 ? k : fib(k - 1) + fib(k - 2);
        if (memo) cache.set(k, v);
        return String(v);
      }));
    };
    fib(n);
  });
}

/** Include/exclude decision tree of the subsets backtracking (choose a[i] first, then leave it out). */
export function subsetCallFrames(items: Cell[]): RecFrame[] {
  return traceCalls((r) => {
    const cur: Cell[] = [];
    const rec = (i: number): string => r.call(`i=${i} {${cur.join(",")}}`, () => {
      if (i === items.length) return `{${cur.join(",")}}`;
      cur.push(items[i]); rec(i + 1); cur.pop();
      rec(i + 1);
      return "";
    });
    rec(0);
  });
}

// ───────────────────────────── DP tables ─────────────────────────────
export type DPFrame = { op: string; rows: string[]; cols: string[]; cells: Cell[][]; cur?: RC; deps?: RC[]; note?: string };

/** Fills cells in row-major order; one frame per cell for small tables, one per row for larger ones. */
function fillTable(rows: string[], cols: string[], init: (i: number, j: number) => Cell, step: (i: number, j: number, c: Cell[][]) => { v: Cell; deps: RC[]; note: string }, title: string, skipFirstRow = true, skipFirstCol = true): DPFrame[] {
  const cells: Cell[][] = rows.map((_, i) => cols.map((__, j) => init(i, j)));
  const f: DPFrame[] = [{ op: title, rows, cols, cells: copy(cells), note: "base cases filled" }];
  const perCell = rows.length * cols.length <= 90;
  for (let i = skipFirstRow ? 1 : 0; i < rows.length; i++) {
    for (let j = skipFirstCol ? 1 : 0; j < cols.length; j++) {
      const s = step(i, j, cells);
      cells[i][j] = s.v;
      if (perCell) f.push({ op: `cell [${i}][${j}] = ${s.v}`, rows, cols, cells: copy(cells), cur: [i, j], deps: s.deps, note: s.note });
    }
    if (!perCell) f.push({ op: `row ${i} (${rows[i]})`, rows, cols, cells: copy(cells), note: `row ${i} filled` });
  }
  return f;
}

export function lcsFrames(x: string, y: string): DPFrame[] {
  const f = fillTable(["∅", ...x], ["∅", ...y], (i, j) => (i === 0 || j === 0 ? 0 : null), (i, j, c) => {
    if (x[i - 1] === y[j - 1]) return { v: (c[i - 1][j - 1] as number) + 1, deps: [[i - 1, j - 1]], note: `${x[i - 1]} = ${y[j - 1]}: diagonal + 1` };
    const up = c[i - 1][j] as number, left = c[i][j - 1] as number;
    return { v: Math.max(up, left), deps: [[i - 1, j], [i, j - 1]], note: `${x[i - 1]} ≠ ${y[j - 1]}: max(up ${up}, left ${left})` };
  }, `LCS(${x}, ${y})`);
  const last = f[f.length - 1];
  f.push({ ...last, op: `LCS length = ${last.cells[x.length][y.length]}`, cur: [x.length, y.length], deps: [], note: "the answer is the bottom-right cell" });
  return f;
}

export function editDistanceFrames(s: string, t: string): DPFrame[] {
  const f = fillTable(["∅", ...s], ["∅", ...t], (i, j) => (i === 0 ? j : j === 0 ? i : null), (i, j, c) => {
    if (s[i - 1] === t[j - 1]) return { v: c[i - 1][j - 1], deps: [[i - 1, j - 1]], note: `${s[i - 1]} = ${t[j - 1]}: copy the diagonal` };
    const del = c[i - 1][j] as number, ins = c[i][j - 1] as number, rep = c[i - 1][j - 1] as number;
    return { v: 1 + Math.min(del, ins, rep), deps: [[i - 1, j], [i, j - 1], [i - 1, j - 1]], note: `1 + min(delete ${del}, insert ${ins}, replace ${rep})` };
  }, `edit distance ${s} → ${t}`);
  const last = f[f.length - 1];
  f.push({ ...last, op: `distance = ${last.cells[s.length][t.length]}`, cur: [s.length, t.length], deps: [], note: "bottom-right cell" });
  return f;
}

export function knapsackFrames(w: number[], v: number[], W: number): DPFrame[] {
  const rows = ["0 items", ...w.map((wi, i) => `item ${i + 1} (w ${wi}, v ${v[i]})`)];
  const cols = Array.from({ length: W + 1 }, (_, c) => String(c));
  const f = fillTable(rows, cols, (i, j) => (i === 0 || j === 0 ? 0 : null), (i, j, c) => {
    const skip = c[i - 1][j] as number, wi = w[i - 1];
    if (wi > j) return { v: skip, deps: [[i - 1, j]], note: `weight ${wi} > ${j}: skip only → ${skip}` };
    const take = v[i - 1] + (c[i - 1][j - wi] as number);
    return { v: Math.max(skip, take), deps: [[i - 1, j], [i - 1, j - wi]], note: `max(skip ${skip}, take ${v[i - 1]} + ${c[i - 1][j - wi]} = ${take})` };
  }, `0/1 knapsack, W = ${W}`);
  const last = f[f.length - 1];
  f.push({ ...last, op: `best value = ${last.cells[w.length][W]}`, cur: [w.length, W], deps: [], note: "all items, full capacity" });
  return f;
}

/** Number of ways (combinations): coins in the outer loop, so each coin set is counted once. */
export function coinWaysFrames(coins: number[], amount: number): DPFrame[] {
  const rows = ["no coins", ...coins.map((c) => `+ coin ${c}`)];
  const cols = Array.from({ length: amount + 1 }, (_, a) => String(a));
  const f = fillTable(rows, cols, (i, j) => (j === 0 ? 1 : i === 0 ? 0 : null), (i, j, c) => {
    const coin = coins[i - 1], without = c[i - 1][j] as number;
    if (coin > j) return { v: without, deps: [[i - 1, j]], note: `coin ${coin} > ${j}: ways without it = ${without}` };
    const withIt = c[i][j - coin] as number;
    return { v: without + withIt, deps: [[i - 1, j], [i, j - coin]], note: `without ${coin}: ${without} + using ${coin} (amount ${j - coin}): ${withIt}` };
  }, `ways to make ${amount}`);
  const last = f[f.length - 1];
  f.push({ ...last, op: `${last.cells[coins.length][amount]} ways`, cur: [coins.length, amount], deps: [], note: "bottom-right cell" });
  return f;
}

export function gridPathFrames(r: number, c: number, blocked: RC[] = []): DPFrame[] {
  const isB = (i: number, j: number) => blocked.some(([a, b]) => a === i && b === j);
  const rows = Array.from({ length: r }, (_, i) => String(i)), cols = Array.from({ length: c }, (_, j) => String(j));
  return fillTable(rows, cols, () => null, (i, j, g) => {
    if (isB(i, j)) return { v: 0, deps: [], note: "obstacle: 0 paths" };
    if (i === 0 && j === 0) return { v: 1, deps: [], note: "start" };
    const up = i > 0 ? (g[i - 1][j] as number) : 0, left = j > 0 ? (g[i][j - 1] as number) : 0;
    const deps: RC[] = [];
    if (i > 0) deps.push([i - 1, j]);
    if (j > 0) deps.push([i, j - 1]);
    return { v: up + left, deps, note: `from above ${up} + from the left ${left}` };
  }, `paths in a ${r} × ${c} grid`, false, false);
}

export function fibTableFrames(n: number): DPFrame[] {
  const cols = Array.from({ length: n + 1 }, (_, i) => String(i));
  return fillTable(["fib"], cols, (_, j) => (j === 0 ? 0 : j === 1 ? 1 : null), (_, j, c) => {
    if (j === 1) return { v: 1, deps: [], note: "base case" };
    return { v: (c[0][j - 1] as number) + (c[0][j - 2] as number), deps: [[0, j - 1], [0, j - 2]], note: `${c[0][j - 1]} + ${c[0][j - 2]}` };
  }, `tabulate fib(0 … ${n})`, false, true);
}

// ───────────────────────────── string pointers ─────────────────────────────
export type StrFrame = {
  op: string; s: string; ptr?: Record<string, number>; range?: RC; hi?: number[]; ok?: number[]; bad?: number[];
  pattern?: { s: string; at: number; j?: number }; aux?: { label: string; cells: Cell[]; hi?: number[] }; note?: string;
};

export function palindromeFrames(s: string): StrFrame[] {
  let i = 0, j = s.length - 1;
  const ok: number[] = [];
  const f: StrFrame[] = [{ op: "i = 0, j = n − 1", s, ptr: { i, j } }];
  while (i < j) {
    if (s[i] !== s[j]) { f.push({ op: `${s[i]} ≠ ${s[j]}`, s, ptr: { i, j }, ok: [...ok], bad: [i, j], note: "mismatch: not a palindrome" }); return f; }
    ok.push(i, j);
    f.push({ op: `${s[i]} = ${s[j]}`, s, ptr: { i, j }, ok: [...ok], hi: [i, j], note: "match: move both inwards" });
    i++; j--;
  }
  f.push({ op: "i ≥ j", s, ptr: { i, j }, ok: s.split("").map((_, k) => k), note: "every pair matched: palindrome" });
  return f;
}

export function longestUniqueFrames(s: string): StrFrame[] {
  const last = new Map<string, number>();
  let l = 0, best = 0, bestAt: RC = [0, -1];
  const f: StrFrame[] = [{ op: "l = 0", s, note: "window s[l..r] never holds a repeated character" }];
  for (let r = 0; r < s.length; r++) {
    const ch = s[r];
    const seen = last.get(ch);
    let note = `add ${ch}`;
    if (seen !== undefined && seen >= l) { note = `${ch} repeats (at ${seen}): l jumps to ${seen + 1}`; l = seen + 1; }
    last.set(ch, r);
    if (r - l + 1 > best) { best = r - l + 1; bestAt = [l, r]; }
    f.push({ op: `r = ${r}`, s, ptr: { l, r }, range: [l, r], hi: [r], note: `${note}; length ${r - l + 1}, best ${best}` });
  }
  f.push({ op: `best = ${best}`, s, range: bestAt, note: `longest window without repeats: "${s.slice(bestAt[0], bestAt[1] + 1)}"` });
  return f;
}

export function kmpFrames(text: string, pat: string): StrFrame[] {
  const m = pat.length, lps: Cell[] = Array(m).fill(null);
  lps[0] = 0;
  const f: StrFrame[] = [{ op: "lps[0] = 0", s: pat, aux: { label: "lps", cells: [...lps], hi: [0] }, note: "lps[i] = length of the longest proper prefix of pat[0..i] that is also a suffix" }];
  let len = 0;
  for (let i = 1; i < m;) {
    if (pat[i] === pat[len]) {
      len++; lps[i] = len;
      f.push({ op: `lps[${i}] = ${len}`, s: pat, ptr: { len: len - 1, i }, ok: [len - 1, i], aux: { label: "lps", cells: [...lps], hi: [i] }, note: `${pat[i]} = pat[${len - 1}]: extend` });
      i++;
    } else if (len > 0) {
      const back = lps[len - 1] as number;
      f.push({ op: `fall back len = ${back}`, s: pat, ptr: { len, i }, bad: [len, i], aux: { label: "lps", cells: [...lps] }, note: `${pat[i]} ≠ ${pat[len]}: len = lps[${len - 1}]` });
      len = back;
    } else {
      lps[i] = 0;
      f.push({ op: `lps[${i}] = 0`, s: pat, ptr: { i }, bad: [i], aux: { label: "lps", cells: [...lps], hi: [i] }, note: `${pat[i]} ≠ ${pat[0]}` });
      i++;
    }
  }
  const L = lps as number[], found: number[] = [];
  let j = 0;
  for (let i = 0; i < text.length;) {
    if (text[i] === pat[j]) {
      f.push({ op: `text[${i}] = pat[${j}]`, s: text, ptr: { i }, ok: [i], pattern: { s: pat, at: i - j, j }, aux: { label: "lps", cells: L }, note: `${text[i]} matches` });
      i++; j++;
      if (j === m) {
        found.push(i - m);
        f.push({ op: `match at ${i - m}`, s: text, range: [i - m, i - 1], pattern: { s: pat, at: i - m }, aux: { label: "lps", cells: L }, note: `found; j = lps[${m - 1}] = ${L[m - 1]}` });
        j = L[m - 1];
      }
    } else if (j > 0) {
      f.push({ op: `mismatch: j = lps[${j - 1}] = ${L[j - 1]}`, s: text, ptr: { i }, bad: [i], pattern: { s: pat, at: i - j, j }, aux: { label: "lps", cells: L, hi: [j - 1] }, note: "slide the pattern; i does not move back" });
      j = L[j - 1];
    } else {
      f.push({ op: `mismatch at j = 0`, s: text, ptr: { i }, bad: [i], pattern: { s: pat, at: i, j: 0 }, aux: { label: "lps", cells: L }, note: "advance i" });
      i++;
    }
  }
  f.push({ op: found.length ? `matches at ${found.join(", ")}` : "no match", s: text, hi: found, note: `${found.length} occurrence(s)` });
  return f;
}

// ───────────────────────────── execution traces (call stack, variables) ─────────────────────────────
/**
 * Recorded by running real Python under sys.settrace (`python scripts/dev/viz-trace.py file.py`), never typed by hand.
 * `line` is the 1-based line about to run; `ret` marks a return event of the top frame.
 */
export type StackEntry = { fn: string; vars: Record<string, string> };
export type ExecFrame = { line: number; stack: StackEntry[]; out?: string; ret?: string };

/** Names whose value differs from the previous frame's top-level entry for the same function depth. */
export function changedVars(prev: ExecFrame | undefined, cur: ExecFrame): string[] {
  const top = cur.stack[cur.stack.length - 1];
  if (!top) return [];
  const before = prev && prev.stack.length === cur.stack.length ? prev.stack[prev.stack.length - 1]?.vars ?? {} : {};
  return Object.keys(top.vars).filter((k) => before[k] !== top.vars[k]);
}
