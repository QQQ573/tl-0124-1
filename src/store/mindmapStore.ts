import { createStore } from 'solid-js/store';
import { createEffect, onCleanup } from 'solid-js';
import {
  MindMapState,
  MindMapNode,
  MindMapEdge,
  MindMap,
  NodeType,
  OVERRIDE_PASSWORD,
} from '@/types/schema';
import { UndoStack, StateSnapshot } from './undoStack';
import { createNewNode, estimateNodeDimensions } from '@/utils/layout';
import { genEdgeId, genMindMapId } from '@/utils/id';
import { validateEvidenceNode, extractAllKeywords } from '@/services/validation';
import {
  saveMindmapFull,
  loadMindmapFull,
  createEmptyMindmap as dbCreateEmptyMindmap,
  forkMindmap as dbForkMindmap,
  getSetting,
} from '@/services/storage';

const initialState: MindMapState = {
  mindmap: null,
  nodes: [],
  edges: [],
  selectedNodeId: null,
  contextMenu: null,
  validationModal: null,
  overrideDialog: null,
  viewMode: 'edit',
  compareState: null,
  canvasZoom: 1,
  canvasPan: { x: 0, y: 0 },
  focusedNodeId: null,
  pulsingNodeIds: new Set(),
};

const undoStack = new UndoStack();
let saveDebounceTimer: number | null = null;

function schedulePersist(mindmap: MindMap | null, nodes: MindMapNode[], edges: MindMapEdge[]) {
  if (!mindmap) return;
  if (saveDebounceTimer) {
    window.clearTimeout(saveDebounceTimer);
  }
  saveDebounceTimer = window.setTimeout(() => {
    saveMindmapFull(mindmap, nodes, edges).catch((err) =>
      console.error('持久化失败：', err),
    );
  }, 500);
}

function snapshotFromState(
  mindmap: MindMap | null,
  nodes: MindMapNode[],
  edges: MindMapEdge[],
): StateSnapshot {
  return {
    mindmap: mindmap ? { ...mindmap } : null,
    nodes: nodes.map((n) => ({ ...n })),
    edges: edges.map((e) => ({ ...e })),
    timestamp: Date.now(),
  };
}

const [state, setState] = createStore<MindMapState>(initialState);

function pushUndo() {
  if (!state.mindmap) return;
  undoStack.push(snapshotFromState(state.mindmap, state.nodes, state.edges));
}

function applySnapshot(snap: StateSnapshot) {
  setState('mindmap', snap.mindmap);
  setState('nodes', snap.nodes);
  setState('edges', snap.edges);
  schedulePersist(snap.mindmap, snap.nodes, snap.edges);
}

export function useMindMapStore() {
  return state;
}

export function canUndo(): boolean {
  return undoStack.canUndo();
}

export function canRedo(): boolean {
  return undoStack.canRedo();
}

export function undoAction() {
  const snap = snapshotFromState(state.mindmap, state.nodes, state.edges);
  const prev = undoStack.undo(snap);
  if (prev) applySnapshot(prev);
}

export function redoAction() {
  const snap = snapshotFromState(state.mindmap, state.nodes, state.edges);
  const next = undoStack.redo(snap);
  if (next) applySnapshot(next);
}

export async function initStore() {
  const lastId = await getSetting<string>('lastMindmapId');
  if (lastId) {
    const { mindmap, nodes, edges } = await loadMindmapFull(lastId);
    if (mindmap) {
      setState({ mindmap, nodes, edges });
      undoStack.reset(snapshotFromState(mindmap, nodes, edges));
      return;
    }
  }
  await createNewMindMap('请在此输入作文题目');
}

export async function createNewMindMap(title: string) {
  const now = Date.now();
  const mindmapId = genMindMapId();
  const mindmap: MindMap = {
    id: mindmapId,
    title,
    createdAt: now,
    updatedAt: now,
    versionTag: '',
  };
  const centerNode = createNewNode({
    mindmapId,
    type: 'center',
    text: title,
    parentId: null,
  });
  Object.assign(centerNode, estimateNodeDimensions(title, 'center'));

  setState({
    mindmap,
    nodes: [centerNode],
    edges: [],
    selectedNodeId: centerNode.id,
    contextMenu: null,
    validationModal: null,
    overrideDialog: null,
    viewMode: 'edit',
    compareState: null,
    focusedNodeId: null,
    pulsingNodeIds: new Set(),
  });
  undoStack.reset(snapshotFromState(mindmap, [centerNode], []));
  await saveMindmapFull(mindmap, [centerNode], []);
}

export function selectNode(nodeId: string | null) {
  setState('selectedNodeId', nodeId);
  setState('contextMenu', null);
  setState('focusedNodeId', null);
}

export function focusNode(nodeId: string | null) {
  setState('focusedNodeId', nodeId);
  if (nodeId) {
    const node = state.nodes.find((n) => n.id === nodeId);
    if (node) {
      const w = node.width ?? 200;
      const h = node.height ?? 60;
      const targetX = -(node.x + w / 2) * state.canvasZoom + window.innerWidth / 2;
      const targetY = -(node.y + h / 2) * state.canvasZoom + window.innerHeight / 2;
      setCanvasPan(targetX, targetY);
    }
  }
}

const pulseTimers = new Map<string, number>();

export function startPulseNode(nodeId: string, durationMs = 2000) {
  setState('pulsingNodeIds', (prev) => {
    const next = new Set(prev);
    next.add(nodeId);
    return next;
  });

  if (pulseTimers.has(nodeId)) {
    window.clearTimeout(pulseTimers.get(nodeId)!);
  }

  pulseTimers.set(
    nodeId,
    window.setTimeout(() => {
      setState('pulsingNodeIds', (prev) => {
        const next = new Set(prev);
        next.delete(nodeId);
        return next;
      });
      pulseTimers.delete(nodeId);
    }, durationMs),
  );
}

export function showContextMenu(nodeId: string | null, x: number, y: number) {
  setState('contextMenu', { visible: true, x, y, nodeId });
}

export function hideContextMenu() {
  setState('contextMenu', null);
}

export function updateNodePosition(nodeId: string, x: number, y: number) {
  setState(
    'nodes',
    (n) => n.id === nodeId,
    (n) => ({ ...n, x, y }),
  );
  schedulePersist(state.mindmap, state.nodes, state.edges);
}

export function commitNodePosition(nodeId: string) {
  pushUndo();
}

export function updateNodeText(nodeId: string, text: string) {
  pushUndo();
  const node = state.nodes.find((n) => n.id === nodeId);
  const dims = node ? estimateNodeDimensions(text, node.type) : null;
  setState(
    'nodes',
    (n) => n.id === nodeId,
    (n) => ({
      ...n,
      text,
      width: dims?.width ?? n.width,
      height: dims?.height ?? n.height,
    }),
  );
  if (node?.type === 'center' && state.mindmap) {
    setState('mindmap', 'title', text);
  }
  schedulePersist(state.mindmap, state.nodes, state.edges);
}

export function requestAddChildNode(parentId: string, type: NodeType, defaultText = '') {
  const parent = state.nodes.find((n) => n.id === parentId);
  if (!parent) return;

  const siblings = state.nodes.filter((n) => n.parentId === parentId);
  const generation = computeGeneration(state.nodes, parentId);
  const draft = createNewNode({
    mindmapId: state.mindmap!.id,
    type,
    text: defaultText || getDefaultTextForType(type),
    parentId,
    parent,
    siblings,
    generation,
  });
  Object.assign(draft, estimateNodeDimensions(draft.text, type));

  if (type === 'evidence') {
    const keywordNodes = extractAllKeywords(state.nodes);
    const result = validateEvidenceNode(draft.text, keywordNodes);
    if (!result.valid && keywordNodes.length > 0) {
      setState('validationModal', { visible: true, pendingNode: draft });
      return;
    }
  }

  commitAddChildNode(draft, parentId);
}

function commitAddChildNode(node: MindMapNode, parentId: string) {
  pushUndo();
  const edge: MindMapEdge = {
    id: genEdgeId(),
    mindmapId: state.mindmap!.id,
    sourceId: parentId,
    targetId: node.id,
  };
  setState('nodes', (prev) => [...prev, node]);
  setState('edges', (prev) => [...prev, edge]);
  setState('selectedNodeId', node.id);
  setState('validationModal', null);
  setState('overrideDialog', null);
  schedulePersist(state.mindmap, state.nodes, state.edges);
}

export function confirmValidationWithOverride(password: string) {
  const modal = state.validationModal;
  if (!modal || !modal.pendingNode) return;
  const pending = modal.pendingNode as MindMapNode;

  if (password === OVERRIDE_PASSWORD) {
    const parentId = pending.parentId!;
    commitAddChildNode(pending, parentId);
  } else {
    setState('overrideDialog', { visible: true, pendingNode: modal.pendingNode });
  }
}

export function cancelValidation() {
  setState('validationModal', null);
  setState('overrideDialog', null);
}

export function retryValidationWithText(newText: string) {
  const modal = state.validationModal;
  if (!modal || !modal.pendingNode) return;
  const pending = { ...(modal.pendingNode as MindMapNode), text: newText };
  Object.assign(pending, estimateNodeDimensions(newText, pending.type));

  const keywordNodes = extractAllKeywords(state.nodes);
  const result = validateEvidenceNode(newText, keywordNodes);

  if (result.valid || keywordNodes.length === 0) {
    const parentId = pending.parentId!;
    commitAddChildNode(pending, parentId);
  } else {
    setState('validationModal', { visible: true, pendingNode: pending });
  }
}

export function deleteNode(nodeId: string) {
  const node = state.nodes.find((n) => n.id === nodeId);
  if (!node) return;
  if (node.type === 'center') return;

  pushUndo();
  const descendants = collectDescendants(state.nodes, nodeId);
  const allToDelete = new Set([nodeId, ...descendants]);

  setState('nodes', (prev) => prev.filter((n) => !allToDelete.has(n.id)));
  setState(
    'edges',
    (prev) =>
      prev.filter((e) => !allToDelete.has(e.sourceId) && !allToDelete.has(e.targetId)),
  );
  setState('selectedNodeId', null);
  setState('contextMenu', null);
  schedulePersist(state.mindmap, state.nodes, state.edges);
}

function collectDescendants(nodes: MindMapNode[], parentId: string): string[] {
  const result: string[] = [];
  const stack = [parentId];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    const children = nodes.filter((n) => n.parentId === cur);
    for (const c of children) {
      result.push(c.id);
      stack.push(c.id);
    }
  }
  return result;
}

function computeGeneration(nodes: MindMapNode[], parentId: string): number {
  let gen = 0;
  let curId: string | null = parentId;
  while (curId) {
    const n = nodes.find((x) => x.id === curId);
    if (!n) break;
    curId = n.parentId;
    gen++;
  }
  return gen;
}

function getDefaultTextForType(type: NodeType): string {
  switch (type) {
    case 'material':
      return '点击编辑材料引用';
    case 'keyword':
      return '关键词';
    case 'evidence':
      return '论据：点击编辑';
    default:
      return '节点';
  }
}

export function setCanvasZoom(zoom: number) {
  setState('canvasZoom', Math.max(0.3, Math.min(2, zoom)));
}

export function setCanvasPan(x: number, y: number) {
  setState('canvasPan', { x, y });
}

export async function enterCompareMode() {
  if (!state.mindmap) return;
  try {
    const versionA = await dbForkMindmap(state.mindmap.id, 'A');
    const aData = await loadMindmapFull(versionA.id);

    setState({
      viewMode: 'compare',
      compareState: {
        versionA: aData,
        versionB: {
          mindmap: state.mindmap ? { ...state.mindmap, versionTag: 'B' as const } : null,
          nodes: state.nodes.map((n) => ({ ...n })),
          edges: state.edges.map((e) => ({ ...e })),
        },
        diffMap: new Map(),
      },
    });
  } catch (err) {
    console.error('Fork 失败：', err);
  }
}

export function exitCompareMode() {
  setState({
    viewMode: 'edit',
    compareState: null,
  });
}

export function refreshCompareDiff(diff: Map<string, 'added' | 'deleted' | 'modified'>) {
  setState('compareState', 'diffMap', diff);
}

function handleKeydown(e: KeyboardEvent) {
  const isMac = navigator.platform.toUpperCase().includes('MAC');
  const mod = isMac ? e.metaKey : e.ctrlKey;

  if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
    e.preventDefault();
    undoAction();
  } else if (mod && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
    e.preventDefault();
    redoAction();
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedNodeId) {
    const activeEl = document.activeElement as HTMLElement | null;
    const isEditing = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || (activeEl as any).isContentEditable);
    if (!isEditing) {
      e.preventDefault();
      deleteNode(state.selectedNodeId);
    }
  } else if (e.key === 'Escape') {
    setState('contextMenu', null);
    setState('validationModal', null);
    setState('overrideDialog', null);
    setState('selectedNodeId', null);
  }
}

createEffect(() => {
  window.addEventListener('keydown', handleKeydown);
  onCleanup(() => {
    window.removeEventListener('keydown', handleKeydown);
    if (saveDebounceTimer) window.clearTimeout(saveDebounceTimer);
  });
});
