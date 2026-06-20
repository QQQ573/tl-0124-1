import { MindMapNode, MindMapEdge } from '@/types/schema';

export type DiffType = 'added' | 'deleted' | 'modified' | 'moved' | 'unchanged';

export interface DiffInfo {
  type: DiffType;
  nodeId: string;
}

const MOVE_THRESHOLD = 20;

function nodeShallowEqual(a: MindMapNode, b: MindMapNode): boolean {
  return (
    a.text === b.text &&
    a.type === b.type &&
    a.parentId === b.parentId
  );
}

function nodeMoved(a: MindMapNode, b: MindMapNode): boolean {
  return Math.abs(a.x - b.x) > MOVE_THRESHOLD || Math.abs(a.y - b.y) > MOVE_THRESHOLD;
}

export function computeNodeDiff(
  versionANodes: MindMapNode[],
  versionBNodes: MindMapNode[],
): Map<string, DiffType> {
  const diffMap = new Map<string, DiffType>();
  const aMap = new Map(versionANodes.map((n) => [n.id, n]));
  const bMap = new Map(versionBNodes.map((n) => [n.id, n]));
  const allIds = new Set([...aMap.keys(), ...bMap.keys()]);

  for (const id of allIds) {
    const inA = aMap.has(id);
    const inB = bMap.has(id);

    if (inA && !inB) {
      diffMap.set(id, 'deleted');
    } else if (!inA && inB) {
      diffMap.set(id, 'added');
    } else if (inA && inB) {
      const a = aMap.get(id)!;
      const b = bMap.get(id)!;
      if (!nodeShallowEqual(a, b)) {
        diffMap.set(id, 'modified');
      } else if (nodeMoved(a, b)) {
        diffMap.set(id, 'moved');
      } else {
        diffMap.set(id, 'unchanged');
      }
    }
  }

  return diffMap;
}

export function computeEdgeDiff(
  versionAEdges: MindMapEdge[],
  versionBEdges: MindMapEdge[],
): Map<string, DiffType> {
  const diffMap = new Map<string, DiffType>();
  const aKeySet = new Set(versionAEdges.map((e) => `${e.sourceId}->${e.targetId}`));
  const bKeySet = new Set(versionBEdges.map((e) => `${e.sourceId}->${e.targetId}`));
  const allKeys = new Set([...aKeySet, ...bKeySet]);

  const aByKey = new Map(versionAEdges.map((e) => [`${e.sourceId}->${e.targetId}`, e]));
  const bByKey = new Map(versionBEdges.map((e) => [`${e.sourceId}->${e.targetId}`, e]));

  for (const key of allKeys) {
    const inA = aKeySet.has(key);
    const inB = bKeySet.has(key);
    const edgeId = (inA ? aByKey.get(key)?.id : bByKey.get(key)?.id) ?? key;

    if (inA && !inB) {
      diffMap.set(edgeId, 'deleted');
    } else if (!inA && inB) {
      diffMap.set(edgeId, 'added');
    } else {
      diffMap.set(edgeId, 'unchanged');
    }
  }

  return diffMap;
}

export const DIFF_COLORS: Record<Exclude<DiffType, 'unchanged'>, string> = {
  added: '#22c55e',
  deleted: '#9ca3af',
  modified: '#f97316',
  moved: '#f97316',
};

export const DIFF_LABELS: Record<Exclude<DiffType, 'unchanged'>, string> = {
  added: '新增节点',
  deleted: '删除节点',
  modified: '修改节点',
  moved: '位置变动',
};
