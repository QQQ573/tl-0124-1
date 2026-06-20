import { Component, Show, createMemo, createSignal } from 'solid-js';
import {
  Lightbulb,
  BookOpen,
  Tag,
  FileText,
  Info,
  X,
  MousePointer,
  Hand,
} from 'lucide-solid';
import { useMindMapStore } from '@/store/mindmapStore';
import { NODE_TYPE_META } from '@/types/schema';
import { extractAllKeywords } from '@/services/validation';

export const QuickTips: Component = () => {
  const state = useMindMapStore();
  const [dismissed, setDismissed] = createSignal(false);

  const keywords = createMemo(() => extractAllKeywords(state.nodes));
  const showHint = createMemo(() => state.nodes.length <= 3 && !dismissed());

  const hasKeywords = createMemo(() => keywords().length > 0);

  return (
    <Show when={state.viewMode === 'edit'}>
      <div class="absolute left-4 bottom-4 w-80 z-20">
        <Show when={showHint()}>
          <div class="bg-gradient-to-br from-gold-warm/15 to-white border-2 border-gold-warm/40 rounded-2xl p-4 shadow-xl animate-slide-down">
            <div class="flex items-start justify-between mb-3">
              <div class="flex items-center gap-2">
                <div class="w-8 h-8 rounded-lg bg-gold-warm/20 flex items-center justify-center">
                  <Lightbulb size={18} class="text-amber-600" stroke-width={2.2} />
                </div>
                <span class="text-sm font-bold text-indigo-deep font-song">使用向导</span>
              </div>
              <button
                onClick={() => setDismissed(true)}
                class="text-gray-400 hover:text-gray-600 p-1 rounded hover:bg-gray-100 transition-colors"
              >
                <X size={15} />
              </button>
            </div>

            <ul class="space-y-2 text-xs text-gray-700">
              <li class="flex items-start gap-2">
                <MousePointer size={13} class="text-indigo-deep mt-0.5 flex-shrink-0" stroke-width={2.2} />
                <div>
                  <b class="text-indigo-deep">双击节点</b> 编辑文字内容
                </div>
              </li>
              <li class="flex items-start gap-2">
                <Hand size={13} class="text-indigo-deep mt-0.5 flex-shrink-0" stroke-width={2.2} />
                <div>
                  <b class="text-indigo-deep">拖拽节点</b> 调整位置（中心节点固定）
                </div>
              </li>
              <li class="flex items-start gap-2">
                <FileText size={13} class="text-green-700 mt-0.5 flex-shrink-0" stroke-width={2.2} />
                <div>
                  <b class="text-green-700">右键节点</b> 添加子节点（材料 / 立意 / 论据）
                </div>
              </li>
            </ul>
          </div>
        </Show>

        <Show when={!showHint() && hasKeywords() && state.nodes.length > 3 && !dismissed()}>
          <div class="bg-white/85 backdrop-blur border border-indigo-200 rounded-2xl p-3.5 shadow-lg">
            <div class="flex items-start justify-between mb-2">
              <div class="flex items-center gap-1.5">
                <Info size={14} class="text-indigo-600" stroke-width={2.2} />
                <span class="text-xs font-bold text-indigo-deep">当前立意关键词</span>
              </div>
              <button
                onClick={() => setDismissed(true)}
                class="text-gray-400 hover:text-gray-600 p-0.5 rounded"
              >
                <X size={13} />
              </button>
            </div>
            <div class="flex flex-wrap gap-1.5">
              {keywords().slice(0, 8).map((k) => (
                <span
                  class="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium"
                  style={{
                    background: `${NODE_TYPE_META.keyword.stroke}30`,
                    color: NODE_TYPE_META.keyword.fill,
                    border: `1px solid ${NODE_TYPE_META.keyword.stroke}50`,
                  }}
                >
                  {k.text}
                </span>
              ))}
              {keywords().length > 8 && (
                <span class="text-[11px] text-gray-500 self-center">+{keywords().length - 8}</span>
              )}
            </div>
            <p class="text-[10px] text-gray-500 mt-2 leading-tight">
              添加论据时需包含至少一个以上关键词中的字，否则无法保存
            </p>
          </div>
        </Show>
      </div>
    </Show>
  );
};
