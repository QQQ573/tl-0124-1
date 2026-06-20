export interface Point {
  x: number;
  y: number;
}

export interface BezierCurve {
  d: string;
  controlPoint1: Point;
  controlPoint2: Point;
}

export function computeBezierPath(
  source: Point,
  target: Point,
  curvature = 0.4,
): BezierCurve {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const offset = Math.max(80, distance * curvature);

  const isHorizontal = Math.abs(dx) >= Math.abs(dy);

  let cp1x: number, cp1y: number, cp2x: number, cp2y: number;

  if (isHorizontal) {
    cp1x = source.x + offset * Math.sign(dx || 1);
    cp1y = source.y;
    cp2x = target.x - offset * Math.sign(dx || 1);
    cp2y = target.y;
  } else {
    cp1x = source.x;
    cp1y = source.y + offset * Math.sign(dy || 1);
    cp2x = target.x;
    cp2y = target.y - offset * Math.sign(dy || 1);
  }

  const d = `M ${source.x} ${source.y} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${target.x} ${target.y}`;

  return {
    d,
    controlPoint1: { x: cp1x, y: cp1y },
    controlPoint2: { x: cp2x, y: cp2y },
  };
}

export function computeEdgeOpacity(source: Point, target: Point): number {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const maxDist = 1200;
  const baseOpacity = 0.85;
  const fade = Math.max(0.25, 1 - distance / maxDist);
  return baseOpacity * fade;
}

export function getNodeAnchorPoint(
  node: { x: number; y: number; width?: number; height?: number },
  target: Point,
): Point {
  const w = node.width ?? 200;
  const h = node.height ?? 60;
  const nodeCenter = { x: node.x + w / 2, y: node.y + h / 2 };

  const dx = target.x - nodeCenter.x;
  const dy = target.y - nodeCenter.y;

  if (Math.abs(dx) * h >= Math.abs(dy) * w) {
    const sign = dx >= 0 ? 1 : -1;
    return {
      x: node.x + (sign > 0 ? w : 0),
      y: nodeCenter.y + (dy * w) / (2 * Math.abs(dx || 1)),
    };
  } else {
    const sign = dy >= 0 ? 1 : -1;
    return {
      x: nodeCenter.x + (dx * h) / (2 * Math.abs(dy || 1)),
      y: node.y + (sign > 0 ? h : 0),
    };
  }
}
