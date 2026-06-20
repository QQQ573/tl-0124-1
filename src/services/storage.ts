import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { MindMap, MindMapNode, MindMapEdge } from '@/types/schema';
import { genMindMapId } from '@/utils/id';

interface MindMapDB extends DBSchema {
  mindmaps: {
    key: string;
    value: MindMap;
    indexes: { 'by-createdAt': number };
  };
  nodes: {
    key: string;
    value: MindMapNode;
    indexes: { 'by-mindmapId': string; 'by-type': string };
  };
  edges: {
    key: string;
    value: MindMapEdge;
    indexes: { 'by-mindmapId': string; 'by-sourceId': string };
  };
  settings: {
    key: string;
    value: { key: string; value: unknown };
  };
}

const DB_NAME = 'CompositionMindMapDB';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<MindMapDB>> | null = null;

function getDB(): Promise<IDBPDatabase<MindMapDB>> {
  if (!dbPromise) {
    dbPromise = openDB<MindMapDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('mindmaps')) {
          const mmStore = db.createObjectStore('mindmaps', { keyPath: 'id' });
          mmStore.createIndex('by-createdAt', 'createdAt');
        }
        if (!db.objectStoreNames.contains('nodes')) {
          const nStore = db.createObjectStore('nodes', { keyPath: 'id' });
          nStore.createIndex('by-mindmapId', 'mindmapId');
          nStore.createIndex('by-type', 'type');
        }
        if (!db.objectStoreNames.contains('edges')) {
          const eStore = db.createObjectStore('edges', { keyPath: 'id' });
          eStore.createIndex('by-mindmapId', 'mindmapId');
          eStore.createIndex('by-sourceId', 'sourceId');
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function saveMindmapFull(
  mindmap: MindMap,
  nodes: MindMapNode[],
  edges: MindMapEdge[],
): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['mindmaps', 'nodes', 'edges'], 'readwrite');

  await tx.objectStore('mindmaps').put({ ...mindmap, updatedAt: Date.now() });

  const existingNodes = await tx.objectStore('nodes').index('by-mindmapId').getAll(mindmap.id);
  const existingNodeIds = new Set(existingNodes.map((n) => n.id));
  const newNodeIds = new Set(nodes.map((n) => n.id));

  for (const node of nodes) {
    await tx.objectStore('nodes').put(node);
  }
  for (const oldNode of existingNodes) {
    if (!newNodeIds.has(oldNode.id)) {
      await tx.objectStore('nodes').delete(oldNode.id);
    }
  }

  const existingEdges = await tx.objectStore('edges').index('by-mindmapId').getAll(mindmap.id);
  const existingEdgeIds = new Set(existingEdges.map((e) => e.id));
  const newEdgeIds = new Set(edges.map((e) => e.id));

  for (const edge of edges) {
    await tx.objectStore('edges').put(edge);
  }
  for (const oldEdge of existingEdges) {
    if (!newEdgeIds.has(oldEdge.id)) {
      await tx.objectStore('edges').delete(oldEdge.id);
    }
  }

  await tx.done;

  await setSetting('lastMindmapId', mindmap.id);
}

export async function loadMindmapFull(mindmapId: string): Promise<{
  mindmap: MindMap | null;
  nodes: MindMapNode[];
  edges: MindMapEdge[];
}> {
  const db = await getDB();
  const tx = db.transaction(['mindmaps', 'nodes', 'edges'], 'readonly');

  const mindmap = await tx.objectStore('mindmaps').get(mindmapId) ?? null;
  const nodes = mindmap
    ? await tx.objectStore('nodes').index('by-mindmapId').getAll(mindmapId)
    : [];
  const edges = mindmap
    ? await tx.objectStore('edges').index('by-mindmapId').getAll(mindmapId)
    : [];

  await tx.done;
  return { mindmap, nodes, edges };
}

export async function createEmptyMindmap(title: string): Promise<MindMap> {
  const now = Date.now();
  const mindmap: MindMap = {
    id: genMindMapId(),
    title,
    createdAt: now,
    updatedAt: now,
    versionTag: '',
  };
  const db = await getDB();
  await db.put('mindmaps', mindmap);
  await setSetting('lastMindmapId', mindmap.id);
  return mindmap;
}

export async function listMindmaps(): Promise<MindMap[]> {
  const db = await getDB();
  const items = await db.getAllFromIndex('mindmaps', 'by-createdAt');
  return items.reverse();
}

export async function deleteMindmap(mindmapId: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['mindmaps', 'nodes', 'edges'], 'readwrite');
  await tx.objectStore('mindmaps').delete(mindmapId);

  const nodes = await tx.objectStore('nodes').index('by-mindmapId').getAll(mindmapId);
  for (const n of nodes) await tx.objectStore('nodes').delete(n.id);

  const edges = await tx.objectStore('edges').index('by-mindmapId').getAll(mindmapId);
  for (const e of edges) await tx.objectStore('edges').delete(e.id);

  await tx.done;
}

export async function forkMindmap(
  sourceId: string,
  versionTag: 'A' | 'B' | '' = '',
): Promise<MindMap> {
  const { mindmap, nodes, edges } = await loadMindmapFull(sourceId);
  if (!mindmap) {
    throw new Error('Source mindmap not found');
  }
  const now = Date.now();
  const newId = genMindMapId();
  const idMap = new Map<string, string>();

  const newMindmap: MindMap = {
    id: newId,
    title: `${mindmap.title}${versionTag ? `（版本${versionTag}）` : '（副本）'}`,
    createdAt: now,
    updatedAt: now,
    versionTag,
  };

  const newNodes = nodes.map((n) => {
    const newNodeId = `nd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    idMap.set(n.id, newNodeId);
    return {
      ...n,
      id: newNodeId,
      mindmapId: newId,
      parentId: n.parentId ? idMap.get(n.parentId) ?? null : null,
      createdAt: now,
    };
  });

  const newEdges = edges.map((e) => ({
    ...e,
    id: `eg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    mindmapId: newId,
    sourceId: idMap.get(e.sourceId) ?? e.sourceId,
    targetId: idMap.get(e.targetId) ?? e.targetId,
  }));

  await saveMindmapFull(newMindmap, newNodes, newEdges);
  return newMindmap;
}

export async function getSetting<T = unknown>(key: string): Promise<T | undefined> {
  const db = await getDB();
  const entry = await db.get('settings', key);
  return entry?.value as T | undefined;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  const db = await getDB();
  await db.put('settings', { key, value });
}
