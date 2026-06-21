import { Component, createSignal, onMount, onCleanup } from 'solid-js';
import { MindMapNode as MindMapNodeType, NODE_TYPE_META, NodeType } from '@/types/schema';
import {
  selectNode,
  showContextMenu,
  updateNodePosition,
  updateNodeText,
  commitNodePosition,
  useMindMapStore,
} from '@/store/mindmapStore';

interface MindMapNodeProps {
  node: MindMapNodeType;
  isSelected?: boolean;
  diffStyle?: 'added' | 'deleted' | 'modified' | 'moved' | null;
  readOnly?: boolean;
}

const DIFF_STROKE: Record<string, { color: string; width: number; dash: string }> = {
  added: { color: '#22c55e', width: 5, dash: '10 6' },
  deleted: { color: '#9ca3af', width: 4, dash: '6 4' },
  modified: { color: '#f97316', width: 5, dash: '10 6' },
  moved: { color: '#f97316', width: 5, dash: '10 6' },
};

export const MindMapNode: Component<MindMapNodeProps> = (props) => {
  const state = useMindMapStore();
  let nodeRef: SVGGElement | undefined;
  const [isEditing, setIsEditing] = createSignal(false);
  const [editText, setEditText] = createSignal(props.node.text);
  const [isDragging, setIsDragging] = createSignal(false);
  const dragOffset = { x: 0, y: 0 };

  const meta = () => NODE_TYPE_META[props.node.type];
  const w = () => props.node.width ?? 200;
  const h = () => props.node.height ?? 60;

  const isFocused = () => state.focusedNodeId === props.node.id;
  const isPulsing = () => state.pulsingNodeIds.has(props.node.id);

  const diffStroke = () => (props.diffStyle ? DIFF_STROKE[props.diffStyle] : null);

  const handleMouseDown = (e: MouseEvent) => {
    if (props.readOnly) return;
    if (isEditing()) return;
    if (e.button !== 0) return;
    e.stopPropagation();
    selectNode(props.node.id);

    if (props.node.type !== 'center') {
      const canvasEl = (e.currentTarget as Element).closest('svg')?.parentElement;
      if (!canvasEl) return;
      const rect = canvasEl.getBoundingClientRect();
      const zoom = state.canvasZoom;
      const pan = state.canvasPan;
      const mouseX = (e.clientX - rect.left - pan.x) / zoom;
      const mouseY = (e.clientY - rect.top - pan.y) / zoom;
      dragOffset.x = mouseX - props.node.x;
      dragOffset.y = mouseY - props.node.y;
      setIsDragging(true);

      const handleMouseMove = (ev: MouseEvent) => {
        const mvX = (ev.clientX - rect.left - pan.x) / zoom;
        const mvY = (ev.clientY - rect.top - pan.y) / zoom;
        updateNodePosition(props.node.id, mvX - dragOffset.x, mvY - dragOffset.y);
      };
      const handleMouseUp = () => {
        setIsDragging(false);
        commitNodePosition(props.node.id);
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
  };

  const handleTouchStart = (e: TouchEvent) => {
    if (props.readOnly || isEditing()) return;
    if (props.node.type === 'center') return;
    e.stopPropagation();
    const t = e.touches[0];
    const canvasEl = (e.currentTarget as Element).closest('svg')?.parentElement;
    if (!canvasEl || !t) return;
    selectNode(props.node.id);

    const rect = canvasEl.getBoundingClientRect();
    const zoom = state.canvasZoom;
    const pan = state.canvasPan;
    dragOffset.x = (t.clientX - rect.left - pan.x) / zoom - props.node.x;
    dragOffset.y = (t.clientY - rect.top - pan.y) / zoom - props.node.y;
    setIsDragging(true);

    const handleTouchMove = (ev: TouchEvent) => {
      const tv = ev.touches[0];
      if (!tv) return;
      ev.preventDefault();
      const mvX = (tv.clientX - rect.left - pan.x) / zoom;
      const mvY = (tv.clientY - rect.top - pan.y) / zoom;
      updateNodePosition(props.node.id, mvX - dragOffset.x, mvY - dragOffset.y);
    };
    const handleTouchEnd = () => {
      setIsDragging(false);
      commitNodePosition(props.node.id);
      window.removeEventListener('touchmove', handleTouchMove as EventListener);
      window.removeEventListener('touchend', handleTouchEnd);
    };
    window.addEventListener('touchmove', handleTouchMove as EventListener, { passive: false } as AddEventListenerOptions);
    window.addEventListener('touchend', handleTouchEnd);
  };

  const handleContextMenu = (e: MouseEvent) => {
    if (props.readOnly) return;
    e.preventDefault();
    e.stopPropagation();
    selectNode(props.node.id);
    showContextMenu(props.node.id, e.clientX, e.clientY);
  };

  const handleDoubleClick = (e: MouseEvent) => {
    if (props.readOnly) return;
    e.stopPropagation();
    setEditText(props.node.text);
    setIsEditing(true);
  };

  const commitEdit = () => {
    const t = editText().trim();
    if (t && t !== props.node.text) {
      updateNodeText(props.node.id, t);
    }
    setIsEditing(false);
  };

  const cancelEdit = () => {
    setEditText(props.node.text);
    setIsEditing(false);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      commitEdit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
    }
  };

  onMount(() => {
    if (isEditing()) {
      const input = document.querySelector<HTMLTextAreaElement>(`[data-edit-id="${props.node.id}"]`);
      input?.focus();
      input?.select();
    }
  });

  const typeBadgeColor = () => {
    switch (props.node.type) {
      case 'center': return 'bg-indigo-deep';
      case 'material': return 'bg-green-ink';
      case 'keyword': return 'bg-red-ink';
      case 'evidence': return 'bg-purple-ink';
    }
  };

  return (
    <g
      ref={nodeRef}
      transform={`translate(${props.node.x}, ${props.node.y})`}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      onContextMenu={handleContextMenu}
      onDblClick={handleDoubleClick}
      style={{
        cursor: props.node.type === 'center' ? 'default' : props.readOnly ? 'default' : 'grab',
        opacity: props.diffStyle === 'deleted' ? 0.45 : 1,
        transition: isDragging() ? 'none' : 'transform 0.12s ease-out',
      }}
      class="mindmap-node animate-scale-in"
    >
      <defs>
        <filter id={`shadow-${props.node.id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow
            dx={isFocused() ? '0' : props.isSelected ? '0' : '2'}
            dy={isFocused() ? '0' : props.isSelected ? '0' : '4'}
            stdDeviation={isFocused() ? '12' : props.isSelected ? '8' : '5'}
            flood-color={isFocused() ? '#d4a853' : meta().stroke}
            flood-opacity={isFocused() ? '0.8' : props.isSelected ? '0.6' : '0.35'}
          />
        </filter>
      </defs>

      <rect
        x={0}
        y={0}
        rx={h() / 2}
        ry={h() / 2}
        width={w()}
        height={h()}
        fill={meta().fill}
        stroke={
          diffStroke()?.color ??
          isPulsing()
            ? '#fbbf24'
            : isFocused()
              ? '#ffffff'
              : props.isSelected
                ? '#ffffff'
                : meta().stroke
        }
        stroke-width={
          diffStroke()?.width ??
          isPulsing()
            ? 6
            : isFocused()
              ? 5
              : props.isSelected
                ? 4
                : 2.5
        }
        stroke-dasharray={isPulsing() ? '6 3' : diffStroke()?.dash}
        filter={`url(#shadow-${props.node.id})`}
        style={{
          'transform-origin': `${w() / 2}px ${h() / 2}px`,
          transform: `scale(${
            isDragging() ? 1.03 : isFocused() ? 1.08 : props.isSelected ? 1.02 : 1
          })`,
          transition: 'transform 0.18s ease-out, stroke 0.2s ease-out',
        }}
        class={isPulsing() ? 'node-pulse-animation' : ''}
      />

      {props.node.type === 'center' && (
        <rect
          x={12}
          y={12}
          rx={(h() - 24) / 2}
          ry={(h() - 24) / 2}
          width={w() - 24}
          height={h() - 24}
          fill="none"
          stroke="#d4a853"
          stroke-width={1.5}
          stroke-opacity={0.6}
        />
      )}

      {!isEditing() ? (
        <foreignObject x={20} y={10} width={w() - 40} height={h() - 20}>
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              'align-items': 'center',
              'justify-content': 'center',
              color: meta().textColor,
              'font-family': props.node.type === 'center'
                ? '"Noto Serif SC", "Source Han Serif SC", serif'
                : '"Noto Sans SC", "Source Han Sans SC", sans-serif',
              'font-weight': props.node.type === 'center' ? 700 : 500,
              'font-size': props.node.type === 'center' ? '20px' : '15px',
              'line-height': props.node.type === 'center' ? '1.4' : '1.5',
              'text-align': 'center',
              overflow: 'hidden',
              'word-break': 'break-all',
              'text-decoration': props.diffStyle === 'deleted' ? 'line-through' : 'none',
              'user-select': 'none',
            }}
          >
            <span>{props.node.text}</span>
          </div>
        </foreignObject>
      ) : (
        <foreignObject x={10} y={6} width={w() - 20} height={h() - 12}>
          <textarea
            data-edit-id={props.node.id}
            value={editText()}
            onInput={(e) => setEditText(e.currentTarget.value)}
            onBlur={commitEdit}
            onKeyDown={handleKeyDown}
            style={{
              width: '100%',
              height: '100%',
              'box-sizing': 'border-box',
              border: 'none',
              outline: 'none',
              resize: 'none',
              background: 'rgba(255,255,255,0.1)',
              color: meta().textColor,
              'font-family': 'inherit',
              'font-size': props.node.type === 'center' ? '20px' : '15px',
              'font-weight': props.node.type === 'center' ? '700' : '500',
              'text-align': 'center',
              padding: '6px 10px',
              'border-radius': '8px',
            }}
          />
        </foreignObject>
      )}

      {props.node.type !== 'center' && (
        <g transform={`translate(${(w() - 36)}, ${-8})`}>
          <circle cx={18} cy={18} r={14} fill={typeBadgeColor()} stroke="#ffffff" stroke-width={2} />
          <text
            x={18}
            y={22}
            text-anchor="middle"
            fill="#ffffff"
            font-size="11"
            font-weight="700"
            style={{ 'user-select': 'none' }}
          >
            {typeLabelShort(props.node.type)}
          </text>
        </g>
      )}
    </g>
  );
};

function typeLabelShort(type: NodeType): string {
  switch (type) {
    case 'material': return '材';
    case 'keyword': return '意';
    case 'evidence': return '据';
    default: return '';
  }
}
