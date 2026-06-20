import { Component, Show, createMemo } from 'solid-js';
import {
  Undo2,
  Redo2,
  Plus,
  Download,
  GitCompare,
  ArrowLeft,
  FileText,
  AlertTriangle,
} from 'lucide-solid';
import {
  useMindMapStore,
  undoAction,
  redoAction,
  canUndo,
  canRedo,
  createNewMindMap,
  enterCompareMode,
  exitCompareMode,
  requestAddChildNode,
} from '@/store/mindmapStore';
import { NODE_WARNING_THRESHOLD, NODE_TYPE_META } from '@/types/schema';
import { exportCanvasToPng } from '@/services/exportPng';
import { extractAllKeywords } from '@/services/validation';

export const Toolbar: Component = () => {
  const state = useMindMapStore();

  const nodeCount = createMemo(() => state.nodes.length);
  const showWarning = createMemo(() => nodeCount() > NODE_WARNING_THRESHOLD);
  const keywordsCount = createMemo(() => extractAllKeywords(state.nodes).length);

  const handleExport = async () => {
    const el = document.querySelector('#main-canvas > svg');
    if (!el) return;
    try {
      await exportCanvasToPng(el as SVGElement, {
        scale: 2,
        filename: `作文导图_${state.mindmap?.title ?? '未命名'}_${new Date().toISOString().slice(0, 10)}.png`,
      });
    } catch {
      alert('导出失败，请重试');
    }
  };

  const handleNewMindmap = async () => {
    if (nodeCount() > 1 && !confirm('确定要新建导图？当前未保存的内容将丢失。')) return;
    const title = prompt('请输入作文题目（中心节点内容）：', '新的作文题目');
    if (title === null) return;
    await createNewMindMap(title.trim() || '作文题目');
  };

  return (
    <header class="bg-gradient-to-r from-indigo-deep via-[#2a4f7a] to-indigo-deep text-white shadow-2xl border-b-4 border-gold-warm">
      <div class="max-w-full mx-auto px-6 py-3 flex items-center justify-between gap-4 flex-wrap">
        <div class="flex items-center gap-4">
          <div class="flex items-center gap-2">
            <div class="w-10 h-10 rounded-lg bg-gold-warm/20 border-2 border-gold-warm flex items-center justify-center">
              <FileText size={22} class="text-gold-warm" stroke-width={2.2} />
            </div>
            <div>
              <h1 class="text-lg font-bold tracking-wider font-song">作文思维导图</h1>
              <p class="text-[11px] text-white/60 tracking-wide">考前冲刺班 · 语文教研组</p>
            </div>
          </div>

          <div class="h-8 w-px bg-white/15 mx-2" />

          <Show when={state.viewMode === 'edit'}>
            <div class="flex items-center gap-1">
              <span class="text-xs text-white/50 mr-2">快捷添加：</span>
              <ToolbarBtn
                label={NODE_TYPE_META.material.label}
                color="#2d5a3d"
                disabled={!state.selectedNodeId || state.selectedNodeId === null}
                onClick={() => state.selectedNodeId && requestAddChildNode(state.selectedNodeId, 'material')}
              />
              <ToolbarBtn
                label={NODE_TYPE_META.keyword.label}
                color="#7a2e2e"
                disabled={!state.selectedNodeId}
                onClick={() => state.selectedNodeId && requestAddChildNode(state.selectedNodeId, 'keyword')}
              />
              <ToolbarBtn
                label={NODE_TYPE_META.evidence.label}
                color="#4a2e6b"
                disabled={!state.selectedNodeId}
                onClick={() => state.selectedNodeId && requestAddChildNode(state.selectedNodeId, 'evidence')}
              />
            </div>
          </Show>
        </div>

        <div class="flex items-center gap-2">
          <Show when={showWarning()}>
            <div class="flex items-center gap-1.5 bg-orange-500/20 border border-orange-400/50 text-orange-200 px-3 py-1.5 rounded-lg text-xs font-medium animate-bounce-in mr-2">
              <AlertTriangle size={14} />
              <span>节点 {nodeCount()} {'>'} {NODE_WARNING_THRESHOLD}，建议拆分</span>
            </div>
          </Show>

          <Show when={state.viewMode === 'edit'}>
            <ToolbarStat label="总节点" value={nodeCount()} accent={showWarning() ? '#f97316' : '#d4a853'} />
            <ToolbarStat label="立意词" value={keywordsCount()} accent="#d49494" />
          </Show>

          <div class="h-8 w-px bg-white/15 mx-1" />

          <div class="flex items-center gap-1">
            <IconBtn
              icon={Undo2}
              label="撤销 (Ctrl+Z)"
              disabled={!canUndo() || state.viewMode !== 'edit'}
              onClick={undoAction}
              rotateOnClick
            />
            <IconBtn
              icon={Redo2}
              label="重做 (Ctrl+Y)"
              disabled={!canRedo() || state.viewMode !== 'edit'}
              onClick={redoAction}
              rotateOnClick
            />
          </div>

          <div class="h-8 w-px bg-white/15 mx-1" />

          <Show when={state.viewMode === 'edit'}>
            <IconBtn icon={Plus} label="新建导图" onClick={handleNewMindmap} />
            <IconBtn
              icon={GitCompare}
              label="Fork 版本对比"
              onClick={enterCompareMode}
              disabled={nodeCount() < 2}
            />
          </Show>
          <Show when={state.viewMode === 'compare'}>
            <IconBtn
              icon={ArrowLeft}
              label="返回编辑"
              onClick={exitCompareMode}
              variant="accent"
            />
          </Show>

          <div class="h-8 w-px bg-white/15 mx-1" />

          <IconBtn
            icon={Download}
            label="导出 PNG"
            onClick={handleExport}
            variant="primary"
          />
        </div>
      </div>
    </header>
  );
};

const ToolbarBtn: Component<{
  label: string;
  color: string;
  disabled?: boolean;
  onClick: () => void;
}> = (props) => (
  <button
    onClick={props.onClick}
    disabled={props.disabled}
    class="px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 border-2 disabled:opacity-40 disabled:cursor-not-allowed hover:translate-y-[-1px] hover:shadow-lg active:translate-y-0"
    style={{
      'background-color': `${props.color}30`,
      'border-color': props.color,
      color: '#ffffff',
    }}
  >
    + {props.label}
  </button>
);

const IconBtn: Component<{
  icon: any;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'default' | 'primary' | 'accent';
  rotateOnClick?: boolean;
}> = (props) => {
  let rotation = 0;
  const variantBg = {
    default: 'bg-white/5 hover:bg-white/10 border-white/10',
    primary: 'bg-gold-warm hover:bg-[#e0b762] border-gold-warm text-indigo-deep',
    accent: 'bg-green-600 hover:bg-green-500 border-green-400',
  };
  const cls = variantBg[props.variant ?? 'default'];

  const handleClick = () => {
    if (props.rotateOnClick) {
      rotation += 180;
    }
    props.onClick();
  };

  return (
    <button
      onClick={handleClick}
      disabled={props.disabled}
      title={props.label}
      class={`group relative flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed hover:translate-y-[-1px] hover:shadow-lg active:translate-y-0 ${cls}`}
    >
      <props.icon
        size={17}
        stroke-width={2}
        style={{
          transform: props.rotateOnClick ? `rotate(${rotation}deg)` : undefined,
          transition: 'transform 0.3s ease',
        }}
      />
      <span class="hidden sm:inline">{props.label}</span>
    </button>
  );
};

const ToolbarStat: Component<{ label: string; value: number | string; accent?: string }> = (props) => (
  <div class="flex items-center gap-1.5 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg">
    <span class="text-[10px] text-white/50 uppercase tracking-wider">{props.label}</span>
    <span class="text-base font-bold" style={{ color: props.accent ?? '#d4a853' }}>
      {props.value}
    </span>
  </div>
);
