"use client";
import { useFramePlayer, PlayerControls, VizFrame } from "./player";

/** A binary tree as nested arrays: [key, left, right]; missing / null children are empty. */
export type TreeLit = [string | number, (TreeLit | null)?, (TreeLit | null)?] | null;
export type TreeFrame = { op: string; tree: TreeLit; path?: (string | number)[]; mark?: (string | number)[]; note?: string };

type Placed = { key: string | number; x: number; y: number; parent?: { x: number; y: number } };

/** Inorder position gives x, depth gives y: a tidy, overlap-free layout for small trees. */
function layout(t: TreeLit): { nodes: Placed[]; width: number; depth: number } {
  const nodes: Placed[] = [];
  let next = 0, maxDepth = 0;
  const walk = (n: TreeLit, d: number): Placed | null => {
    if (!n) return null;
    maxDepth = Math.max(maxDepth, d);
    const left = walk(n[1] ?? null, d + 1);
    const me: Placed = { key: n[0], x: next++, y: d };
    nodes.push(me);
    const right = walk(n[2] ?? null, d + 1);
    if (left) left.parent = { x: me.x, y: d };
    if (right) right.parent = { x: me.x, y: d };
    return me;
  };
  walk(t, 0);
  return { nodes, width: Math.max(next, 1), depth: maxDepth };
}

/** Builds the frames of inserting keys one by one into an (initially empty) BST, showing each search path. */
export function bstInsertFrames(keys: number[], search?: number): TreeFrame[] {
  type N = { k: number; l: N | null; r: N | null };
  let root: N | null = null;
  const lit = (n: N | null): TreeLit => (n ? [n.k, lit(n.l), lit(n.r)] : null);
  const frames: TreeFrame[] = [{ op: "start", tree: null, note: "empty tree" }];
  for (const k of keys) {
    const path: number[] = [];
    if (!root) root = { k, l: null, r: null };
    else {
      let cur: N = root;
      for (;;) {
        path.push(cur.k);
        if (k < cur.k) { if (cur.l) cur = cur.l; else { cur.l = { k, l: null, r: null }; break; } }
        else { if (cur.r) cur = cur.r; else { cur.r = { k, l: null, r: null }; break; } }
      }
    }
    const dirs = path.map((p) => `${k} ${k < p ? "<" : "≥"} ${p} → go ${k < p ? "left" : "right"}`).join(" · ");
    frames.push({ op: `insert ${k}`, tree: lit(root), path, mark: [k], note: path.length ? `${dirs}; empty spot → new leaf` : "tree was empty: becomes the root" });
  }
  if (search !== undefined) {
    const path: number[] = [];
    let cur = root;
    while (cur && cur.k !== search) { path.push(cur.k); cur = search < cur.k ? cur.l : cur.r; }
    if (cur) path.push(cur.k);
    frames.push({ op: `search ${search}`, tree: lit(root), path, mark: cur ? [search] : [], note: cur ? `found after ${path.length} comparisons` : `not found: fell off the tree after ${path.length} comparisons` });
  }
  return frames;
}

export function TreeViz({ frames, keys, search, title }: { frames?: TreeFrame[]; keys?: number[]; search?: number; title?: string }) {
  const fs = frames ?? bstInsertFrames(keys ?? [], search);
  const p = useFramePlayer(fs.length);
  const f = fs[p.i];
  const { nodes, width, depth } = layout(f.tree);
  const W = Math.max(width * 48, 96), H = (depth + 1) * 60 + 10;
  const X = (x: number) => 24 + x * 48, Y = (y: number) => 26 + y * 60;
  const onPath = new Set((f.path ?? []).map(String));
  const marked = new Set((f.mark ?? []).map(String));
  return (
    <VizFrame title={title} note={<><span className="font-mono text-primary">{f.op}</span>{f.note ? <> — {f.note}</> : null}</>} controls={<PlayerControls p={p} />}>
      {f.tree === null ? (
        <p className="text-sm text-muted-foreground">(empty tree)</p>
      ) : (
        <svg width={W} height={H} role="img" aria-label={`Tree: ${nodes.map((n) => n.key).join(", ")}`} className="block">
          {nodes.filter((n) => n.parent).map((n, i) => (
            <line key={`e${i}`} x1={X(n.parent!.x)} y1={Y(n.parent!.y)} x2={X(n.x)} y2={Y(n.y)} className="stroke-border" strokeWidth={2} />
          ))}
          {nodes.map((n, i) => {
            const isMark = marked.has(String(n.key)), isPath = onPath.has(String(n.key));
            return (
              <g key={`n${i}`}>
                <circle cx={X(n.x)} cy={Y(n.y)} r={17} strokeWidth={2}
                  className={isMark ? "fill-primary stroke-primary" : isPath ? "fill-primary/20 stroke-primary" : "fill-card stroke-muted-foreground/50"} />
                <text x={X(n.x)} y={Y(n.y) + 4} textAnchor="middle" className={isMark ? "fill-primary-foreground font-mono text-xs font-semibold" : "fill-foreground font-mono text-xs"}>{n.key}</text>
              </g>
            );
          })}
        </svg>
      )}
    </VizFrame>
  );
}
