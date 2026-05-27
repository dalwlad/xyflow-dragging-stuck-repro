import React, { useCallback, useState } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  useNodesState,
  useEdgesState,
  Background,
  Panel,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

/**
 * Minimal reproduction: `dragging: true` persists after aborted drag
 *
 * Steps to reproduce:
 * 1. Click "Delete Node B during drag" to arm the deletion trigger
 * 2. Start dragging Node B — it will be deleted mid-drag via onNodeDrag
 * 3. The drag aborts (XYDrag sets abortDrag = true because the node
 *    leaves nodeLookup), but `dragging: false` is never emitted
 * 4. Click "Log node states" — observe that Node A still has dragging: true
 *    (it was part of the drag selection but wasn't the deleted node)
 * 5. Hold Shift and draw a selection rectangle anywhere on the canvas
 * 6. Node A is included in every selection regardless of rectangle position
 *
 * Root cause: XYDrag's `end` handler returns early when `abortDrag` is true
 * without calling `updateNodePositions(dragItems, false)`, so `dragging: true`
 * is never cleared on the remaining nodes.
 */

const initialNodes = [
  {
    id: 'a',
    type: 'default',
    position: { x: 50, y: 50 },
    data: { label: 'Node A' },
    selected: true,
  },
  {
    id: 'b',
    type: 'default',
    position: { x: 250, y: 50 },
    data: { label: 'Node B' },
    selected: true,
  },
  {
    id: 'c',
    type: 'default',
    position: { x: 450, y: 50 },
    data: { label: 'Node C (not selected)' },
  },
];

const initialEdges = [];

function Flow() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [armed, setArmed] = useState(false);
  const [logEntries, setLogEntries] = useState([]);
  const { getNodes } = useReactFlow();

  const log = useCallback(message => {
    setLogEntries(prev => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] ${message}`,
    ]);
  }, []);

  const onNodeDrag = useCallback(
    (_event, dragNode) => {
      if (armed && dragNode.id === 'b') {
        // Delete Node B mid-drag. This causes XYDrag to set abortDrag = true
        // because the node is no longer in nodeLookup.
        setNodes(currentNodes => currentNodes.filter(n => n.id !== 'b'));
        setArmed(false);
        log('Deleted Node B mid-drag → drag aborted by xyflow');
        log('Node A should now have stale dragging: true');
      }
    },
    [armed, setNodes, log],
  );

  const logNodeStates = useCallback(() => {
    const currentNodes = getNodes();

    for (const node of currentNodes) {
      log(`${node.id}: dragging=${node.dragging}, selected=${node.selected}`);
    }

    if (currentNodes.length === 0) {
      log('No nodes in flow');
    }
  }, [getNodes, log]);

  const reset = useCallback(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
    setArmed(false);
    setLogEntries([]);
  }, [setNodes, setEdges]);

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDrag={onNodeDrag}
        selectNodesOnDrag
        selectionOnDrag={false}
        multiSelectionKeyCode="Shift"
        selectionKeyCode="Shift"
        fitView
      >
        <Background />
        <Panel position="top-left">
          <div
            style={{
              background: 'white',
              border: '1px solid #ccc',
              borderRadius: 6,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              maxWidth: 380,
              padding: 12,
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14 }}>
              Reproduction: <code>dragging: true</code> stuck after abort
            </h3>

            <ol
              style={{
                margin: 0,
                paddingLeft: 18,
                fontSize: 12,
                lineHeight: 1.6,
              }}
            >
              <li>Both Node A and Node B start selected</li>
              <li>
                Click <strong>Arm deletion</strong>
              </li>
              <li>
                Drag Node B (this triggers a multi-node drag since both are
                selected)
              </li>
              <li>Node B is deleted mid-drag → xyflow aborts the drag</li>
              <li>
                Click <strong>Log node states</strong> — Node A has{' '}
                <code>dragging: true</code>
              </li>
              <li>
                Hold Shift and draw a selection rectangle{' '}
                <em>away from Node A</em>
              </li>
              <li>Node A is incorrectly included in the selection</li>
            </ol>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                onClick={() => {
                  setArmed(true);
                  log('Armed — now drag Node B');
                }}
                disabled={armed}
                style={{
                  background: armed ? '#fee' : '#fff',
                  border: `1px solid ${armed ? 'red' : '#ccc'}`,
                  borderRadius: 4,
                  cursor: 'pointer',
                  padding: '4px 10px',
                }}
              >
                {armed ? '⚠ Armed — drag Node B' : 'Arm deletion'}
              </button>

              <button
                onClick={logNodeStates}
                style={{
                  background: '#fff',
                  border: '1px solid #ccc',
                  borderRadius: 4,
                  cursor: 'pointer',
                  padding: '4px 10px',
                }}
              >
                Log node states
              </button>

              <button
                onClick={reset}
                style={{
                  background: '#fff',
                  border: '1px solid #ccc',
                  borderRadius: 4,
                  cursor: 'pointer',
                  padding: '4px 10px',
                }}
              >
                Reset
              </button>
            </div>

            {logEntries.length > 0 && (
              <pre
                style={{
                  background: '#f5f5f5',
                  border: '1px solid #ddd',
                  borderRadius: 4,
                  fontSize: 11,
                  margin: 0,
                  maxHeight: 160,
                  overflow: 'auto',
                  padding: 8,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {logEntries.join('\n')}
              </pre>
            )}
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}

export default function App() {
  return (
    <ReactFlowProvider>
      <Flow />
    </ReactFlowProvider>
  );
}
