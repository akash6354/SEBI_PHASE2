/** Every lesson visualizer by its MDX name (SPEC §6.3). Keep in step with VIZ_NAMES in lib/viz/from-props.ts. */
import type { ComponentType } from "react";
import type { VizName } from "@/lib/viz/from-props";
import { StackViz } from "./stack-viz";
import { TreeViz } from "./tree-viz";
import { ArrayViz } from "./array-viz";
import { MatrixViz } from "./matrix-viz";
import { LinkedListViz } from "./linked-list-viz";
import { QueueViz } from "./queue-viz";
import { HeapViz } from "./heap-viz";
import { HashTableViz } from "./hash-table-viz";
import { RecursionTreeViz } from "./recursion-tree-viz";
import { DPTableViz } from "./dp-table-viz";
import { StringPointerViz } from "./string-pointer-viz";
import { CallStackViz, VariableTableViz } from "./exec-viz";

// The value type is loose on purpose: MDX passes untyped attributes to whichever component a lesson names.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- MDX component map takes components with differing props
export const VIZ_COMPONENTS: Record<VizName, ComponentType<any>> = {
  StackViz, TreeViz, ArrayViz, MatrixViz, LinkedListViz, QueueViz, HeapViz, HashTableViz,
  RecursionTreeViz, DPTableViz, StringPointerViz, CallStackViz, VariableTableViz,
};
