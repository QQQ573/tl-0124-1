import { Component, Show, onMount, createSignal } from 'solid-js';
import { Toolbar } from './components/Toolbar';
import { MindMapCanvas } from './components/MindMapCanvas';
import { NodeContextMenu } from './components/NodeContextMenu';
import { ValidationModal } from './components/ValidationModal';
import { VersionCompare } from './components/VersionCompare';
import { KeywordCoveragePanel } from './components/KeywordCoveragePanel';
import { useMindMapStore, initStore } from './store/mindmapStore';
import { Loader2, Monitor } from 'lucide-solid';

const App: Component = () => {
  const state = useMindMapStore();
  const [loading, setLoading] = createSignal(true);

  onMount(async () => {
    try {
      await initStore();
    } finally {
      setLoading(false);
    }
  });

  return (
    <div class="h-screen w-screen flex flex-col overflow-hidden bg-cream">
      <div class="screen-warning hidden fixed inset-0 z-[200] bg-indigo-deep flex-col items-center justify-center text-white p-8 text-center">
        <Monitor size={56} class="text-gold-warm mb-5" stroke-width={1.8} />
        <h2 class="text-2xl font-bold font-song mb-3">请使用桌面设备</h2>
        <p class="text-white/70 max-w-md leading-relaxed">
          作文思维导图工具专为课堂投影与桌面操作设计，建议在 1024px 以上宽度的设备上使用，以获得最佳编辑和对比体验。
        </p>
      </div>

      <Toolbar />

      <main class="flex-1 overflow-hidden relative">
        <Show when={loading()}>
          <div class="absolute inset-0 z-50 bg-cream flex flex-col items-center justify-center gap-4">
            <Loader2 size={48} class="text-gold-warm animate-spin" stroke-width={2} />
            <div class="text-indigo-deep font-song text-lg">正在加载导图数据…</div>
            <div class="text-sm text-gray-500">首次使用将自动创建空白导图</div>
          </div>
        </Show>

        <Show when={!loading() && state.viewMode === 'edit'}>
          <div id="main-canvas" class="w-full h-full">
            <MindMapCanvas canvasId="main-canvas" />
          </div>
          <KeywordCoveragePanel />
        </Show>

        <Show when={!loading() && state.viewMode === 'compare'}>
          <VersionCompare />
        </Show>
      </main>

      <NodeContextMenu />
      <ValidationModal />

      <footer class="bg-gradient-to-r from-indigo-deep/85 via-[#2a4f7a]/85 to-indigo-deep/85 text-white/60 text-[11px] px-6 py-2 border-t border-gold-warm/20 flex items-center justify-between flex-wrap gap-2">
        <div class="flex items-center gap-4">
          <span>© 考前冲刺班 · 语文教研组</span>
          <span class="text-white/30">|</span>
          <span>快捷键：Ctrl+Z 撤销 · Ctrl+Y 重做 · Delete 删除节点 · 双击编辑 · 右键菜单</span>
        </div>
        <div class="flex items-center gap-4">
          <span>校验口令：OVERRIDE（教研用）</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
