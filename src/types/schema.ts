export type NodeType = 'center' | 'material' | 'keyword' | 'evidence';

export interface MindMapNode {
  id: string;
  mindmapId: string;
  type: NodeType;
  text: string;
  x: number;
  y: number;
  parentId: string | null;
  createdAt: number;
  width?: number;
  height?: number;
}

export interface MindMapEdge {
  id: string;
  mindmapId: string;
  sourceId: string;
  targetId: string;
}

export interface MindMap {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  versionTag: '' | 'A' | 'B';
}

export interface MindMapState {
  mindmap: MindMap | null;
  nodes: MindMapNode[];
  edges: MindMapEdge[];
  selectedNodeId: string | null;
  contextMenu: {
    visible: boolean;
    x: number;
    y: number;
    nodeId: string | null;
  } | null;
  validationModal: {
    visible: boolean;
    pendingNode: Partial<MindMapNode> | null;
  } | null;
  overrideDialog: {
    visible: boolean;
    pendingNode: Partial<MindMapNode> | null;
  } | null;
  viewMode: 'edit' | 'compare';
  compareState: {
    versionA: {
      mindmap: MindMap | null;
      nodes: MindMapNode[];
      edges: MindMapEdge[];
    } | null;
    versionB: {
      mindmap: MindMap | null;
      nodes: MindMapNode[];
      edges: MindMapEdge[];
    } | null;
    diffMap: Map<string, 'added' | 'deleted' | 'modified'>;
  } | null;
  canvasZoom: number;
  canvasPan: { x: number; y: number };
  focusedNodeId: string | null;
  pulsingNodeIds: Set<string>;
}

export interface ValidationResult {
  valid: boolean;
  matchedKeyword?: string;
  overlapChars?: string[];
}

export const NODE_TYPE_META: Record<NodeType, {
  label: string;
  fill: string;
  stroke: string;
  textColor: string;
  description: string;
}> = {
  center: {
    label: '作文题目',
    fill: '#1e3a5f',
    stroke: '#d4a853',
    textColor: '#ffffff',
    description: '中心节点：作文题目（唯一固定）',
  },
  material: {
    label: '材料句引用',
    fill: '#2d5a3d',
    stroke: '#7fb896',
    textColor: '#ffffff',
    description: '子节点：作文材料中的原文引用',
  },
  keyword: {
    label: '立意关键词',
    fill: '#7a2e2e',
    stroke: '#d49494',
    textColor: '#ffffff',
    description: '子节点：从题目/材料中提炼的核心立意词',
  },
  evidence: {
    label: '可用论据类型',
    fill: '#4a2e6b',
    stroke: '#b094d4',
    textColor: '#ffffff',
    description: '子节点：支撑立意的具体论据（名人事例、名言等）',
  },
};

export const OVERRIDE_PASSWORD = 'OVERRIDE';

export const MAX_UNDO_STACK = 20;
export const NODE_WARNING_THRESHOLD = 80;

export type CoverageLevel = 'empty' | 'partial' | 'full';

export interface KeywordCoverage {
  nodeId: string;
  keywordText: string;
  subtreeEvidenceCount: number;
  matchedEvidenceCount: number;
  coverageLevel: CoverageLevel;
  matchedEvidenceIds: string[];
}

export interface CoverageSummary {
  totalKeywords: number;
  coveredKeywords: number;
  totalEvidence: number;
  orphanEvidence: number;
  keywordCoverageList: KeywordCoverage[];
}

export const COVERAGE_LEVEL_META: Record<CoverageLevel, {
  label: string;
  color: string;
  bgColor: string;
  description: string;
}> = {
  empty: {
    label: '待补充',
    color: '#dc2626',
    bgColor: '#fee2e2',
    description: '子树内无论据，需要补充支撑材料',
  },
  partial: {
    label: '可能偏题',
    color: '#ea580c',
    bgColor: '#ffedd5',
    description: '有论据但与该立意零交集，可能读偏材料',
  },
  full: {
    label: '已支撑',
    color: '#16a34a',
    bgColor: '#dcfce7',
    description: '论据与立意有字符交集，紧扣立意展开',
  },
};
