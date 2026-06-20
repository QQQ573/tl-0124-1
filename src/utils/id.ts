export function genId(prefix = 'node'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`;
}

export function genMindMapId(): string {
  return genId('mm');
}

export function genNodeId(): string {
  return genId('nd');
}

export function genEdgeId(): string {
  return genId('eg');
}
