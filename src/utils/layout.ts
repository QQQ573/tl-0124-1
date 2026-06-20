import { MindMapNode, NodeType } from '@/types/schema';
import { genNodeId } from './id';

export function getCircularPosition(
  index: number,
  total: number,
  centerX: number,
  centerY: number,
  radius: number,
  startAngle = -Math.PI / 2,
): { x: number; y: number } {
  const angleStep = (Math.PI * 2) / Math.max(total, 1);
  const angle = startAngle + index * angleStep;
  return {
    x: centerX + Math.cos(angle) * radius,
    y: centerY + Math.sin(angle) * radius,
  };
}

export function computeChildPosition(
  parent: MindMapNode,
  siblingCount: number,
  siblingIndex: number,
  generation: number,
): { x: number; y: number } {
  const baseRadius = 280 + generation * 180;
  const spread = Math.min(Math.PI * 0.9, Math.PI * 0.3 + siblingCount * 0.15);
  const startAngle = -spread / 2;
  const angleStep = siblingCount > 1 ? spread / (siblingCount - 1) : 0;
  const angle = startAngle + siblingIndex * angleStep;

  const parentCenterX = parent.x + (parent.width ?? 200) / 2;
  const parentCenterY = parent.y + (parent.height ?? 60) / 2;

  return {
    x: parentCenterX + Math.cos(angle) * baseRadius - 100,
    y: parentCenterY + Math.sin(angle) * baseRadius - 30,
  };
}

export interface CreateNodeOptions {
  mindmapId: string;
  type: NodeType;
  text: string;
  parentId: string | null;
  parent?: MindMapNode;
  siblings?: MindMapNode[];
  generation?: number;
  existingNodes?: MindMapNode[];
}

export function createNewNode(opts: CreateNodeOptions): MindMapNode {
  const now = Date.now();
  let x = 0;
  let y = 0;
  const gen = opts.generation ?? 0;

  if (opts.type === 'center') {
    x = 800;
    y = 500;
  } else if (opts.parent) {
    const siblings = opts.siblings ?? [];
    const idx = siblings.length;
    const pos = computeChildPosition(opts.parent, siblings.length + 1, idx, gen);
    x = pos.x;
    y = pos.y;
  } else {
    x = 600 + Math.random() * 200;
    y = 400 + Math.random() * 200;
  }

  return {
    id: genNodeId(),
    mindmapId: opts.mindmapId,
    type: opts.type,
    text: opts.text,
    x,
    y,
    parentId: opts.parentId,
    createdAt: now,
    width: 200,
    height: 60,
  };
}

export function estimateNodeDimensions(text: string, type: NodeType): { width: number; height: number } {
  const avgCharWidth = type === 'center' ? 22 : 16;
  const basePadding = type === 'center' ? 80 : 40;
  const lineHeight = type === 'center' ? 48 : 32;
  const baseHeight = type === 'center' ? 80 : 56;

  const charsPerLine = 18;
  const charCount = text.length;
  const lineCount = Math.max(1, Math.ceil(charCount / charsPerLine));

  const width = Math.min(360, basePadding + Math.min(charCount, charsPerLine) * avgCharWidth);
  const height = Math.max(baseHeight, lineCount * lineHeight + 16);

  return { width, height };
}
