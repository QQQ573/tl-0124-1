import { MindMapNode, ValidationResult } from '@/types/schema';

export function extractChars(text: string): Set<string> {
  const clean = text
    .replace(/[\s，。！？、；：""''（）【】《》…—\-—.,!?;:"'()<>\[\]]/g, '')
    .toLowerCase();
  return new Set(Array.from(clean));
}

export function validateEvidenceNode(
  evidenceText: string,
  keywordNodes: MindMapNode[],
): ValidationResult {
  if (keywordNodes.length === 0) {
    return { valid: true, matchedKeyword: undefined, overlapChars: [] };
  }

  const evidenceChars = extractChars(evidenceText);

  if (evidenceChars.size === 0) {
    return { valid: false, overlapChars: [] };
  }

  let bestMatch: { keyword: string; overlap: string[]; score: number } | null = null;

  for (const kw of keywordNodes) {
    const kwChars = extractChars(kw.text);
    if (kwChars.size === 0) continue;

    const overlap: string[] = [];
    for (const ch of evidenceChars) {
      if (kwChars.has(ch)) {
        overlap.push(ch);
      }
    }

    if (overlap.length > 0) {
      const score = overlap.length / Math.max(kwChars.size, 1);
      if (!bestMatch || score > bestMatch.score) {
        bestMatch = { keyword: kw.text, overlap, score };
      }
    }
  }

  if (bestMatch) {
    return {
      valid: true,
      matchedKeyword: bestMatch.keyword,
      overlapChars: bestMatch.overlap,
    };
  }

  return { valid: false, overlapChars: [] };
}

export function extractAllKeywords(nodes: MindMapNode[]): MindMapNode[] {
  return nodes.filter((n) => n.type === 'keyword');
}

export function getKeywordListText(keywordNodes: MindMapNode[]): string {
  return keywordNodes.map((k) => `「${k.text}」`).join('、');
}
