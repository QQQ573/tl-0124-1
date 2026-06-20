import { Component, createMemo } from 'solid-js';
import { computeBezierPath, computeEdgeOpacity, getNodeAnchorPoint } from '@/utils/bezier';
import { MindMapNode } from '@/types/schema';

interface BezierEdgeProps {
  source: MindMapNode;
  target: MindMapNode;
  color?: string;
  highlightStyle?: 'added' | 'deleted' | 'modified' | null;
  animated?: boolean;
}

const HIGHLIGHT_COLORS = {
  added: '#22c55e',
  deleted: '#9ca3af',
  modified: '#f97316',
};

export const BezierEdge: Component<BezierEdgeProps> = (props) => {
  const pathData = createMemo(() => {
    const w = props.target.width ?? 200;
    const h = props.target.height ?? 60;
    const targetCenter = {
      x: props.target.x + w / 2,
      y: props.target.y + h / 2,
    };
    const sourceAnchor = getNodeAnchorPoint(props.source, targetCenter);
    const targetAnchor = getNodeAnchorPoint(props.target, {
      x: props.source.x + (props.source.width ?? 200) / 2,
      y: props.source.y + (props.source.height ?? 60) / 2,
    });
    return computeBezierPath(sourceAnchor, targetAnchor);
  });

  const opacity = createMemo(() => {
    const w = props.target.width ?? 200;
    const h = props.target.height ?? 60;
    const sourceCenter = {
      x: props.source.x + (props.source.width ?? 200) / 2,
      y: props.source.y + (props.source.height ?? 60) / 2,
    };
    const targetCenter = { x: props.target.x + w / 2, y: props.target.y + h / 2 };
    return computeEdgeOpacity(sourceCenter, targetCenter);
  });

  const strokeColor = () => {
    if (props.highlightStyle) return HIGHLIGHT_COLORS[props.highlightStyle];
    return props.color ?? '#d4a853';
  };

  const strokeWidth = () => (props.highlightStyle ? 4 : 2.5);
  const dashArray = () => (props.highlightStyle === 'deleted' ? '8 6' : props.animated ? '1000' : undefined);

  return (
    <g class="bezier-edge">
      <path
        d={pathData().d}
        fill="none"
        stroke={strokeColor()}
        stroke-width={strokeWidth()}
        stroke-opacity={opacity()}
        stroke-linecap="round"
        stroke-dasharray={dashArray()}
        class={props.animated ? 'animate-draw-line' : ''}
      />
      {props.highlightStyle && props.highlightStyle !== 'deleted' && (
        <path
          d={pathData().d}
          fill="none"
          stroke={HIGHLIGHT_COLORS[props.highlightStyle]}
          stroke-width={8}
          stroke-opacity={0.12}
          stroke-linecap="round"
        />
      )}
    </g>
  );
};
