import { Component, Show, createMemo, createSignal } from 'solid-js';
import {
  ChevronDown,
  ChevronUp,
  BarChart3,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Users,
  Target,
  FileText,
  Baby,
  Tag,
  Lightbulb,
  MousePointer,
  Hand,
} from 'lucide-solid';
import { useMindMapStore, focusNode, startPulseNode } from '@/store/mindmapStore';
import { computeCoverageSummary } from '@/services/coverage';
import { COVERAGE_LEVEL_META } from '@/types/schema';

export const KeywordCoveragePanel: Component = () => {
  const state = useMindMapStore();
  const [collapsed, setCollapsed] = createSignal(false);

  const showGuide = createMemo(() => state.nodes.length <= 3);

  const summary = createMemo(() => computeCoverageSummary(state.nodes));

  const handleClick = (nodeId: string) => {
    focusNode(nodeId);
  };

  const handleHover = (nodeId: string) => {
    startPulseNode(nodeId, 2000);
  };

  const coverageRate = createMemo(() => {
    const s = summary();
    if (s.totalKeywords === 0) return 0;
    return Math.round((s.coveredKeywords / s.totalKeywords) * 100);
  });

  return (
    <Show when={state.viewMode === 'edit'}>
      <div class="absolute left-4 bottom-4 w-80 z-20 flex flex-col gap-3">
        <Show when={showGuide()}>
          <div class="bg-gradient-to-br from-gold-warm/15 to-white border-2 border-gold-warm/40 rounded-2xl p-4 shadow-xl animate-slide-down">
            <div class="flex items-start justify-between mb-3">
              <div class="flex items-center gap-2">
                <div class="w-8 h-8 rounded-lg bg-gold-warm/20 flex items-center justify-center">
                  <Lightbulb size={18} class="text-amber-600" stroke-width={2.2} />
                </div>
                <span class="text-sm font-bold text-indigo-deep font-song">使用向导</span>
              </div>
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

            <div class="mt-3 pt-3 border-t border-amber-200/50">
              <p class="text-[11px] text-amber-700 leading-relaxed">
                <b class="font-song">教学提示：</b>
                先添加「立意关键词」，再在其下添加「论据」。诊断面板将实时检测论据与立意的关联度，防止材料读偏。
              </p>
            </div>
          </div>
        </Show>

        <div class="bg-white/95 backdrop-blur-md border border-indigo-200 rounded-2xl shadow-xl overflow-hidden animate-slide-down">
          <div
            class="px-4 py-3 bg-gradient-to-r from-indigo-deep via-[#2a4f7a] to-indigo-deep text-white flex items-center justify-between cursor-pointer select-none"
            onClick={() => setCollapsed(!collapsed())}
          >
            <div class="flex items-center gap-2.5">
              <div class="w-8 h-8 rounded-lg bg-gold-warm/25 flex items-center justify-center">
                <BarChart3 size={17} class="text-gold-warm" stroke-width={2.2} />
              </div>
              <div>
                <h3 class="text-sm font-bold font-song">立意覆盖度诊断</h3>
                <p class="text-[10px] text-white/60">实时检测论据与立意关联度</p>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <div class="text-right">
                <div class="text-lg font-bold text-gold-warm leading-none">
                  {summary().totalKeywords > 0 ? coverageRate() : '--'}%
                </div>
                <div class="text-[9px] text-white/50 mt-0.5">已覆盖</div>
              </div>
              {collapsed() ? (
                <ChevronDown size={18} class="text-white/70" stroke-width={2.5} />
              ) : (
                <ChevronUp size={18} class="text-white/70" stroke-width={2.5} />
              )}
            </div>
          </div>

          <Show when={!collapsed()}>
            <div class="px-3.5 py-3 bg-gradient-to-r from-indigo-50 to-transparent border-b border-indigo-100">
              <div class="grid grid-cols-4 gap-2 text-center">
                <StatBadge
                  icon={Target}
                  label="立意词"
                  value={summary().totalKeywords}
                  color="#7a2e2e"
                />
                <StatBadge
                  icon={CheckCircle2}
                  label="已覆盖"
                  value={summary().coveredKeywords}
                  color="#16a34a"
                />
                <StatBadge
                  icon={FileText}
                  label="论据数"
                  value={summary().totalEvidence}
                  color="#4a2e6b"
                />
                <StatBadge
                  icon={Baby}
                  label="孤儿论"
                  value={summary().orphanEvidence}
                  color={summary().orphanEvidence > 0 ? '#dc2626' : '#9ca3af'}
                  warn={summary().orphanEvidence > 0}
                />
              </div>
              <Show when={summary().orphanEvidence > 0}>
                <div class="mt-2.5 px-2.5 py-1.5 bg-red-50 border border-red-200 rounded-lg flex items-start gap-1.5">
                  <AlertTriangle size={13} class="text-red-500 mt-0.5 flex-shrink-0" stroke-width={2} />
                  <p class="text-[10.5px] text-red-700 leading-tight">
                    检测到 <b>{summary().orphanEvidence}</b> 个论据的祖先链上无任何立意关键词，建议调整父节点归属。
                  </p>
                </div>
              </Show>
            </div>

            <div class="max-h-[240px] overflow-y-auto">
              <Show when={summary().totalKeywords === 0}>
                <div class="px-4 py-8 text-center">
                  <div class="w-12 h-12 mx-auto mb-3 rounded-full bg-gray-100 flex items-center justify-center">
                    <Tag size={22} class="text-gray-400" stroke-width={1.8} />
                  </div>
                  <p class="text-sm text-gray-600 font-medium mb-1">暂未添加立意关键词</p>
                  <p class="text-[11px] text-gray-400 leading-relaxed">
                    右键中心节点 → 添加「立意关键词」<br />
                    即可开始实时诊断
                  </p>
                </div>
              </Show>

              <Show when={summary().totalKeywords > 0}>
                <div class="p-2.5 space-y-1.5">
                  {summary().keywordCoverageList.map((item) => {
                    const levelMeta = COVERAGE_LEVEL_META[item.coverageLevel];
                    return (
                      <div
                        class="group px-3 py-2.5 rounded-xl border cursor-pointer transition-all duration-150 hover:shadow-md hover:translate-x-[1px]"
                        style={{
                          'background-color': levelMeta.bgColor + '70',
                          'border-color': levelMeta.color + '50',
                        }}
                        onClick={() => handleClick(item.nodeId)}
                        onMouseEnter={() => handleHover(item.nodeId)}
                      >
                        <div class="flex items-start justify-between gap-2">
                          <div class="flex items-start gap-2 min-w-0 flex-1">
                            <div
                              class="w-6 h-6 rounded-md flex-shrink-0 flex items-center justify-center text-white text-[11px] font-bold mt-0.5"
                              style={{ background: levelMeta.color }}
                            >
                              {item.coverageLevel === 'empty'
                                ? '!'
                                : item.coverageLevel === 'partial'
                                  ? '?'
                                  : '✓'}
                            </div>
                            <div class="min-w-0 flex-1">
                              <p class="text-sm font-medium text-gray-800 truncate font-song">
                                {item.keywordText}
                              </p>
                              <p class="text-[10.5px] text-gray-500 mt-0.5 leading-tight">
                                子树论据 <b class="text-gray-700">{item.subtreeEvidenceCount}</b> 个 ·
                                有效支撑 <b style={{ color: levelMeta.color, 'font-weight': 700 }}>{item.matchedEvidenceCount}</b> 个
                              </p>
                            </div>
                          </div>
                          <div class="flex-shrink-0">
                            <span
                              class="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold"
                              style={{
                                background: levelMeta.color,
                                color: '#ffffff',
                              }}
                            >
                              {levelMeta.label}
                            </span>
                          </div>
                        </div>
                        <Show when={item.coverageLevel !== 'full' && item.subtreeEvidenceCount > 0}>
                          <div class="mt-2 ml-8 text-[10px] text-gray-500 flex items-start gap-1">
                            <AlertTriangle size={12} class="flex-shrink-0 mt-0.5 text-amber-500" stroke-width={2} />
                            <span>
                              {item.coverageLevel === 'partial'
                                ? `部分论据与「${item.keywordText}」零交集，可能读偏材料，建议修改论据或调整立意`
                                : `该立意下暂无论据支撑，点击上方「+ 可用论据类型」添加`}
                            </span>
                          </div>
                        </Show>
                      </div>
                    );
                  })}
                </div>
              </Show>
            </div>

            <div class="px-3.5 py-2 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-[10px] text-gray-400">
              <span>点击条目聚焦画布</span>
              <span>悬停描边脉冲 2 秒</span>
            </div>
          </Show>
        </div>
      </div>
    </Show>
  );
};

const StatBadge: Component<{
  icon: any;
  label: string;
  value: number;
  color: string;
  warn?: boolean;
}> = (props) => (
  <div
    class={`rounded-lg py-1.5 border ${props.warn ? 'bg-red-50 border-red-200' : 'bg-white/60 border-gray-200'}`}
  >
    <div class="flex items-center justify-center gap-1 mb-0.5">
      <props.icon size={12} style={{ color: props.color }} stroke-width={2.2} />
      <span class="text-[10px] text-gray-500">{props.label}</span>
    </div>
    <div
      class="text-base font-bold leading-none"
      style={{ color: props.color }}
    >
      {props.value}
    </div>
  </div>
);
