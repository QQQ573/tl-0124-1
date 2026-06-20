import {
  Component,
  createMemo,
  onMount,
  onCleanup,
  Show,
  For,
} from 'solid-js';
import { MindMapNode as MindMapNodeComp } from './MindMapNode';
import { BezierEdge } from './BezierEdge';
import {
  useMindMapStore,
  selectNode,
  hideContextMenu,
  setCanvasZoom,
  setCanvasPan,
} from '@/store/mindmapStore';
import { MindMapNode, MindMapEdge } from '@/types/schema';

interface MindMapCanvasProps {
  nodesOverride?: MindMapNode[];
  edgesOverride?: MindMapEdge[];
  diffMap?: Map<string, 'added' | 'deleted' | 'modified' | 'moved'>;
  readOnly?: boolean;
  canvasId?: string;
}

export const MindMapCanvas: Component<MindMapCanvasProps> = (props) => {
  const state = useMindMapStore();
  let containerRef: HTMLDivElement | undefined;
  let svgRef: SVGSVGElement | undefined;

  const nodes = () => props.nodesOverride ?? state.nodes;
  const edges = () => props.edgesOverride ?? state.edges;

  const nodeMap = createMemo(() => {
    const m = new Map<string, MindMapNode>();
    for (const n of nodes()) m.set(n.id, n);
    return m;
  });

  const edgesWithNodes = createMemo(() => {
    return edges()
      .map((e) => ({
        edge: e,
        source: nodeMap().get(e.sourceId),
        target: nodeMap().get(e.targetId),
      }))
      .filter((x) => x.source && x.target) as Array<{
      edge: MindMapEdge;
      source: MindMapNode;
      target: MindMapNode;
    }>;
  });

  const viewBox = createMemo(() => {
    const allNodes = nodes();
    if (allNodes.length === 0) return { x: 0, y: 0, w: 2000, h: 1400 };
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const n of allNodes) {
      const w = n.width ?? 200;
      const h = n.height ?? 60;
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + w);
      maxY = Math.max(maxY, n.y + h);
    }
    const pad = 300;
    const x = minX - pad;
    const y = minY - pad;
    const w = Math.max(1600, maxX - minX + pad * 2);
    const h = Math.max(1000, maxY - minY + pad * 2);
    return { x, y, w, h };
  });

  let isPanning = false;
  const panStart = { x: 0, y: 0, panX: 0, panY: 0 };

  const handleCanvasMouseDown = (e: MouseEvent) => {
    if (props.readOnly) return;
    if (e.button !== 0 && e.button !== 1) return;
    if ((e.target as Element).closest('.mindmap-node')) return;
    selectNode(null);
    hideContextMenu();

    isPanning = true;
    panStart.x = e.clientX;
    panStart.y = e.clientY;
    panStart.panX = state.canvasPan.x;
    panStart.panY = state.canvasPan.y;

    const handleMove = (ev: MouseEvent) => {
      if (!isPanning) return;
      setCanvasPan(panStart.panX + (ev.clientX - panStart.x), panStart.panY + (ev.clientY - panStart.y));
    };
    const handleUp = () => {
      isPanning = false;
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
  };

  const handleWheel = (e: WheelEvent) => {
    if (props.readOnly) return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = -e.deltaY * 0.001;
      setCanvasZoom(state.canvasZoom + delta);
    } else {
      setCanvasPan(state.canvasPan.x - e.deltaX, state.canvasPan.y - e.deltaY);
    }
  };

  const getDiffStyle = (nodeId: string) => {
    if (!props.diffMap) return null;
    return props.diffMap.get(nodeId) ?? null;
  };

  const getEdgeDiffStyle = (edgeId: string, sourceId: string, targetId: string) => {
    if (!props.diffMap) return null;
    const sDiff = props.diffMap.get(sourceId);
    const tDiff = props.diffMap.get(targetId);
    if (sDiff === 'added' || tDiff === 'added') return 'added';
    if (sDiff === 'deleted' || tDiff === 'deleted') return 'deleted';
    if (sDiff === 'modified' || tDiff === 'modified' || sDiff === 'moved' || tDiff === 'moved') return 'modified';
    return null;
  };

  onMount(() => {
    const el = containerRef;
    if (el) {
      el.addEventListener('wheel', handleWheel, { passive: false } as AddEventListenerOptions);
      onCleanup(() => {
        el.removeEventListener('wheel', handleWheel as EventListener);
      });
    }
  });

  return (
    <div
      ref={containerRef}
      id={props.canvasId}
      class="w-full h-full overflow-hidden relative bg-cream"
      onMouseDown={handleCanvasMouseDown}
      style={{
        'background-image': `radial-gradient(circle, #c9bfac 1px, transparent 1px)`,
        'background-size': '24px 24px',
        cursor: isPanning ? 'grabbing' : 'default',
      }}
    >
      <svg
        ref={svgRef}
        class="w-full h-full"
        viewBox={`${viewBox().x} ${viewBox().y} ${viewBox().w} ${viewBox().h}`}
        preserveAspectRatio="xMidYMid meet"
        style={{
          transform: `translate(${state.canvasPan.x}px, ${state.canvasPan.y}px) scale(${state.canvasZoom})`,
          'transform-origin': 'center center',
          transition: isPanning ? 'none' : 'transform 0.08s ease-out',
        }}
      >
        <defs>
          <radialGradient id="canvas-vignette" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stop-color="transparent" />
            <stop offset="100%" stop-color="#e8dfcb" stop-opacity="0.5" />
          </radialGradient>
        </defs>
        <rect
          x={viewBox().x}
          y={viewBox().y}
          width={viewBox().w}
          height={viewBox().h}
          fill="url(#canvas-vignette)"
          pointer-events="none"
        />

        <g class="edges-layer">
          <For each={edgesWithNodes()}>
            {(item) => (
              <BezierEdge
                source={item.source}
                target={item.target}
                highlightStyle={getEdgeDiffStyle(item.edge.id, item.source.id, item.target.id) as any}
                animated
              />
            )}
          </For>
        </g>

        <g class="nodes-layer">
          <For each={nodes()}>
            {(node) => (
              <MindMapNodeComp
                node={node}
                isSelected={!props.readOnly && state.selectedNodeId === node.id}
                diffStyle={getDiffStyle(node.id) as any}
                readOnly={props.readOnly}
              />
            )}
          </For>
        </g>
      </svg>

      <Show when={!props.readOnly}>
        <div class="absolute bottom-4 right-4 bg-white/80 backdrop-blur-md rounded-xl px-4 py-2 shadow-lg border border-gold-warm/30 flex items-center gap-3 text-xs text-indigo-deep">
          <span class="font-semibold">缩放 {Math.round(state.canvasZoom * 100)}%</span>
          <span class="text-gray-400">Ctrl+滚轮</span>
        </div>
      </Show>
    </div>
  );
};
