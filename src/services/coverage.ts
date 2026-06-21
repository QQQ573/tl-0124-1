import { MindMapNode, KeywordCoverage, CoverageSummary, CoverageLevel } from '@/types/schema';
import { extractChars, extractAllKeywords } from './validation';

function collectSubtreeNodes(nodes: MindMapNode[], parentId: string): MindMapNode[] {
  const result: MindMapNode[] = [];
  const stack = [parentId];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    const children = nodes.filter((n) => n.parentId === cur);
    for (const c of children) {
      result.push(c);
      stack.push(c.id);
    }
  }
  return result;
}

function collectAncestorChain(nodes: MindMapNode[], nodeId: string): MindMapNode[] {
  const chain: MindMapNode[] = [];
  let curId: string | null = nodeId;
  while (curId) {
    const node = nodes.find((n) => n.id === curId);
    if (!node) break;
    chain.push(node);
    curId = node.parentId;
  }
  return chain;
}

function hasKeywordInAncestors(nodes: MindMapNode[], evidenceId: string): boolean {
  const chain = collectAncestorChain(nodes, evidenceId);
  return chain.some((n) => n.type === 'keyword');
}

function computeEvidenceKeywordMatch(
  evidenceText: string,
  keywordText: string,
): boolean {
  const eChars = extractChars(evidenceText);
  const kChars = extractChars(keywordText);
  if (eChars.size === 0 || kChars.size === 0) return false;
  for (const ch of eChars) {
    if (kChars.has(ch)) return true;
  }
  return false;
}

function computeCoverageLevel(
  subtreeEvidenceCount: number,
  matchedEvidenceCount: number,
): CoverageLevel {
  if (subtreeEvidenceCount === 0) return 'empty';
  if (matchedEvidenceCount === 0) return 'partial';
  return 'full';
}

export function computeKeywordCoverage(
  nodes: MindMapNode[],
  keywordNode: MindMapNode,
): KeywordCoverage {
  const subtree = collectSubtreeNodes(nodes, keywordNode.id);
  const subtreeEvidence = subtree.filter((n) => n.type === 'evidence');

  const matchedIds: string[] = [];
  for (const ev of subtreeEvidence) {
    if (computeEvidenceKeywordMatch(ev.text, keywordNode.text)) {
      matchedIds.push(ev.id);
    }
  }

  const level = computeCoverageLevel(subtreeEvidence.length, matchedIds.length);

  return {
    nodeId: keywordNode.id,
    keywordText: keywordNode.text,
    subtreeEvidenceCount: subtreeEvidence.length,
    matchedEvidenceCount: matchedIds.length,
    coverageLevel: level,
    matchedEvidenceIds: matchedIds,
  };
}

export function computeCoverageSummary(nodes: MindMapNode[]): CoverageSummary {
  const keywordNodes = extractAllKeywords(nodes);
  const evidenceNodes = nodes.filter((n) => n.type === 'evidence');

  const keywordCoverageList = keywordNodes.map((kw) =>
    computeKeywordCoverage(nodes, kw),
  );

  const coveredKeywords = keywordCoverageList.filter((k) => k.coverageLevel !== 'empty').length;

  const orphanEvidence = evidenceNodes.filter(
    (ev) => !hasKeywordInAncestors(nodes, ev.id),
  ).length;

  return {
    totalKeywords: keywordNodes.length,
    coveredKeywords,
    totalEvidence: evidenceNodes.length,
    orphanEvidence,
    keywordCoverageList,
  };
}
