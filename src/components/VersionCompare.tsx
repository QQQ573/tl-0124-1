import { Component, createMemo, Show, For } from 'solid-js';
import { MindMapCanvas } from './MindMapCanvas';
import { useMindMapStore, refreshCompareDiff } from '@/store/mindmapStore';
import { computeNodeDiff, DIFF_COLORS, DIFF_LABELS, DiffType } from '@/services/versionDiff';
import { GitCompare, ArrowLeftRight, Sparkles } from 'lucide-solid';

export const VersionCompare: Component = () => {
  const state = useMindMapStore();
  const cs = () => state.compareState;

  const diff = createMemo(() => {
    if (!cs() || !cs()!.versionA || !cs()!.versionB) return new Map<string, DiffType>();
    const d = computeNodeDiff(cs()!.versionA!.nodes, cs()!.versionB!.nodes);
    //@ts-ignore
    refreshCompareDiff(d as any);
    return d;
  });

  const aDiffMap = createMemo(() => {
    const m = new Map<string, any>();
    for (const [id, type] of diff()) {
      if (type === 'deleted' || type === 'modified' || type === 'moved') {
        m.set(id, type);
      }
    }
    return m;
  });

  const bDiffMap = createMemo(() => {
    const m = new Map<string, any>();
    for (const [id, type] of diff()) {
      if (type === 'added' || type === 'modified' || type === 'moved') {
        m.set(id, type);
      }
    }
    return m;
  });

  const diffCounts = createMemo(() => {
    const counts = { added: 0, deleted: 0, modified: 0, moved: 0, unchanged: 0 };
    for (const [, type] of diff()) {
      counts[type] = (counts[type] ?? 0) + 1;
    }
    return counts;
  });

  const legendItems: Array<{ key: Exclude<DiffType, 'unchanged'>; label: string }> = [
    { key: 'added', label: DIFF_LABELS.added },
    { key: 'deleted', label: DIFF_LABELS.deleted },
    { key: 'modified', label: DIFF_LABELS.modified },
  ];

  return (
    <Show when={cs() && cs()!.versionA && cs()!.versionB}>
      <div class="flex flex-col h-full">
        <div class="bg-gradient-to-r from-indigo-deep/90 via-[#2a4f7a]/90 to-indigo-deep/90 border-b-2 border-gold-warm px-6 py-3">
          <div class="flex items-center justify-between flex-wrap gap-3">
            <div class="flex items-center gap-4">
              <div class="flex items-center gap-2">
                <div class="w-10 h-10 rounded-lg bg-gold-warm/20 border-2 border-gold-warm flex items-center justify-center">
                  <GitCompare size={20} class="text-gold-warm" stroke-width={2.2} />
                </div>
                <div>
                  <h2 class="text-white font-bold font-song text-base">版本对比视图</h2>
                  <p class="text-[11px] text-white/60">版本 A（原始）与 版本 B（修改后）差异对比</p>
                </div>
              </div>

              <div class="h-8 w-px bg-white/20" />

              <div class="flex items-center gap-4 text-xs">
                <For each={legendItems}>
                  {(item) => (
                    <div class="flex items-center gap-1.5">
                      <div
                        class="w-5 h-5 rounded"
                        style={{
                          border: `3px ${item.key === 'deleted' ? 'dashed' : 'dashed'} ${DIFF_COLORS[item.key]}`,
                          background: `${DIFF_COLORS[item.key]}15`,
                        }}
                      />
                      <span class="text-white/80">{item.label}</span>
                      <span
                        class="inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold text-white"
                        style={{ background: DIFF_COLORS[item.key] }}
                      >
                        {diffCounts()[item.key] ?? 0}
                      </span>
                    </div>
                  )}
                </For>
              </div>
            </div>

            <div class="flex items-center gap-2">
              <div class="flex items-center gap-1.5 text-xs text-white/70">
                <Sparkles size={14} class="text-gold-warm" />
                <span>
                  共 {diff().size} 处差异 · 建议课堂逐处讨论
                </span>
              </div>
            </div>
          </div>
        </div>

        <div class="flex-1 flex overflow-hidden relative">
          <div class="w-1/2 h-full flex flex-col border-r-4 border-gold-warm/60 relative">
            <div class="absolute top-3 left-3 z-10 bg-white/90 backdrop-blur px-3 py-1.5 rounded-lg shadow-md border-2 border-green-500/40 flex items-center gap-1.5">
              <div class="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
              <span class="text-xs font-bold text-green-700">版本 A · 原始稿</span>
            </div>
            <MindMapCanvas
              nodesOverride={cs()!.versionA!.nodes}
              edgesOverride={cs()!.versionA!.edges}
              diffMap={aDiffMap()}
              readOnly
              canvasId="compare-canvas-a"
            />
          </div>

          <div class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
            <div class="w-12 h-12 rounded-full bg-gold-warm border-4 border-white shadow-xl flex items-center justify-center">
              <ArrowLeftRight size={20} class="text-indigo-deep" stroke-width={2.5} />
            </div>
          </div>

          <div class="w-1/2 h-full flex flex-col relative">
            <div class="absolute top-3 right-3 z-10 bg-white/90 backdrop-blur px-3 py-1.5 rounded-lg shadow-md border-2 border-orange-500/40 flex items-center gap-1.5">
              <div class="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse" />
              <span class="text-xs font-bold text-orange-700">版本 B · 修改稿</span>
            </div>
            <MindMapCanvas
              nodesOverride={cs()!.versionB!.nodes}
              edgesOverride={cs()!.versionB!.edges}
              diffMap={bDiffMap()}
              readOnly
              canvasId="compare-canvas-b"
            />
          </div>
        </div>
      </div>
    </Show>
  );
};
