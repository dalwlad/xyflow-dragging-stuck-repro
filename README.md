# `dragging: true` persists after aborted drag

Minimal reproduction for [xyflow/xyflow](https://github.com/xyflow/xyflow) — `dragging: true` is never cleared when a drag operation is aborted, causing `getNodesInside` to unconditionally include stale-dragging nodes in selection results.

## Setup

```sh
npm install
npm run dev
```

## Steps to reproduce

1. Open the app — you'll see three nodes: **Node A**, **Node B**, and **Node C**
2. Node A and Node B start pre-selected (both highlighted)
3. Click **Arm deletion** in the panel
4. Start dragging **Node B** — since both A and B are selected, this initiates a multi-node drag
5. Node B is programmatically deleted mid-drag via `onNodeDrag`, which causes xyflow's `XYDrag` to set `abortDrag = true` (because the node is no longer in `nodeLookup`)
6. Click **Log node states** — observe that **Node A has `dragging: true`** even though no drag is in progress
7. Hold **Shift** and draw a selection rectangle **away from all nodes** (e.g. in an empty area of the canvas)
8. **Node A is incorrectly included in the selection** regardless of the rectangle position

## Root cause

In `@xyflow/system`, the `XYDrag` `end` handler returns early when `abortDrag` is `true` without calling `updateNodePositions(dragItems, false)`:

```js
.on('end', (event) => {
    if (!dragStarted || abortDrag) {
        return; // ← dragging: false is never emitted
    }
    // ...
    if (nodePositionsChanged) {
        updateNodePositions(dragItems, false); // ← this is skipped
    }
})
```

The stale `dragging: true` then causes `getNodesInside` to unconditionally include the node in selection results via:

```js
if (isVisible || node.dragging) {
  visibleNodes.push(node);
}
```

## Versions

- `@xyflow/react`: 12.10.2
- `react`: 19.x
- `vite`: 6.x
