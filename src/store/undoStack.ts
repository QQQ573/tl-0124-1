import { MindMap, MindMapNode, MindMapEdge, MAX_UNDO_STACK } from '@/types/schema';

export interface StateSnapshot {
  mindmap: MindMap | null;
  nodes: MindMapNode[];
  edges: MindMapEdge[];
  timestamp: number;
}

export class UndoStack {
  private undoStack: StateSnapshot[] = [];
  private redoStack: StateSnapshot[] = [];
  private maxSize: number = MAX_UNDO_STACK;

  push(snapshot: StateSnapshot): void {
    const last = this.undoStack[this.undoStack.length - 1];
    if (last && this.isSameSnapshot(last, snapshot)) {
      return;
    }
    this.undoStack.push(snapshot);
    if (this.undoStack.length > this.maxSize) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  canUndo(): boolean {
    return this.undoStack.length > 1;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  undo(current: StateSnapshot): StateSnapshot | null {
    if (!this.canUndo()) return null;
    if (this.undoStack.length > 0) {
      this.redoStack.push(current);
      const prev = this.undoStack.pop()!;
      return prev;
    }
    return null;
  }

  redo(current: StateSnapshot): StateSnapshot | null {
    if (!this.canRedo()) return null;
    const next = this.redoStack.pop()!;
    this.undoStack.push(current);
    return next;
  }

  reset(initial: StateSnapshot): void {
    this.undoStack = [initial];
    this.redoStack = [];
  }

  get undoCount(): number {
    return Math.max(0, this.undoStack.length - 1);
  }

  get redoCount(): number {
    return this.redoStack.length;
  }

  private isSameSnapshot(a: StateSnapshot, b: StateSnapshot): boolean {
    if (a.nodes.length !== b.nodes.length) return false;
    if (a.edges.length !== b.edges.length) return false;
    const aNodeMap = new Map(a.nodes.map((n) => [n.id, n]));
    for (const bn of b.nodes) {
      const an = aNodeMap.get(bn.id);
      if (!an) return false;
      if (
        an.text !== bn.text ||
        an.type !== bn.type ||
        Math.abs(an.x - bn.x) > 0.5 ||
        Math.abs(an.y - bn.y) > 0.5 ||
        an.parentId !== bn.parentId
      ) {
        return false;
      }
    }
    return true;
  }
}
