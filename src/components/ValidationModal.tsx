import { Component, createSignal, Show } from 'solid-js';
import { AlertTriangle, X, Shield, Check, RefreshCw } from 'lucide-solid';
import {
  useMindMapStore,
  cancelValidation,
  retryValidationWithText,
  confirmValidationWithOverride,
} from '@/store/mindmapStore';
import { extractAllKeywords, getKeywordListText } from '@/services/validation';

export const ValidationModal: Component = () => {
  const state = useMindMapStore();
  const modal = () => state.validationModal;
  const [overrideInput, setOverrideInput] = createSignal('');
  const [showOverride, setShowOverride] = createSignal(false);
  const [editText, setEditText] = createSignal(modal()?.pendingNode?.text ?? '');

  const keywords = () => extractAllKeywords(state.nodes);
  const pendingNode = () => modal()?.pendingNode;

  const handleClose = () => {
    setShowOverride(false);
    setOverrideInput('');
    cancelValidation();
  };

  const handleRetry = () => {
    const text = editText().trim();
    if (!text) return;
    retryValidationWithText(text);
    setEditText(text);
  };

  const handleSubmitOverride = () => {
    confirmValidationWithOverride(overrideInput().trim());
    setOverrideInput('');
    setShowOverride(false);
  };

  return (
    <Show when={modal()?.visible && pendingNode()}>
      <div class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div
          class="absolute inset-0 bg-black/50 backdrop-blur-sm"
          onClick={handleClose}
        />

        <div class="relative z-10 w-full max-w-lg bg-white rounded-2xl shadow-2xl border-2 border-gold-warm animate-bounce-in overflow-hidden">
          <div class="bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 px-6 py-4 text-white">
            <div class="flex items-start justify-between">
              <div class="flex items-start gap-3">
                <div class="w-12 h-12 rounded-xl bg-white/20 border-2 border-white/40 flex items-center justify-center flex-shrink-0 animate-pulse">
                  <AlertTriangle size={28} stroke-width={2.5} />
                </div>
                <div>
                  <h2 class="text-lg font-bold font-song">论据校验未通过</h2>
                  <p class="text-sm text-white/80 mt-1">
                    该论据与现有立意关键词零交集，可能存在「材料读偏」的问题
                  </p>
                </div>
              </div>
              <button
                onClick={handleClose}
                class="text-white/70 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          <div class="p-6 space-y-5">
            <div class="bg-purple-50 border border-purple-200 rounded-xl p-4">
              <p class="text-[11px] text-purple-500 uppercase tracking-wider font-semibold mb-1.5">
                待校验论据
              </p>
              <Show when={!showOverride()}>
                <textarea
                  value={editText()}
                  onInput={(e) => setEditText(e.currentTarget.value)}
                  class="w-full px-3 py-2 text-sm text-gray-800 bg-white border border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none"
                  rows={3}
                  placeholder="编辑论据内容，使其包含立意关键词"
                />
              </Show>
              <Show when={showOverride()}>
                <p class="text-sm text-gray-700 line-clamp-3 break-all">
                  {pendingNode()?.text}
                </p>
              </Show>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div class="bg-red-50 border border-red-100 rounded-xl p-3.5">
                <p class="text-[11px] text-red-500 uppercase tracking-wider font-semibold mb-1.5">
                  现有立意关键词 ({keywords().length})
                </p>
                <div class="flex flex-wrap gap-1.5">
                  {keywords().length > 0 ? (
                    keywords().map((k) => (
                      <span class="inline-block px-2.5 py-1 bg-red-200/60 text-red-800 rounded-lg text-xs font-medium">
                        {k.text}
                      </span>
                    ))
                  ) : (
                    <span class="text-xs text-gray-400">暂无</span>
                  )}
                </div>
                {keywords().length === 0 && (
                  <p class="text-[11px] text-gray-400 mt-2">
                    建议先添加立意关键词再添加论据
                  </p>
                )}
              </div>

              <div class="bg-gray-50 border border-gray-200 rounded-xl p-3.5">
                <p class="text-[11px] text-gray-500 uppercase tracking-wider font-semibold mb-1.5">
                  校验规则
                </p>
                <ul class="space-y-1 text-xs text-gray-600">
                  <li class="flex items-start gap-1.5">
                    <Check size={13} class="text-green-600 mt-0.5 flex-shrink-0" stroke-width={2.5} />
                    <span>论据需包含任一关键词中的字</span>
                  </li>
                  <li class="flex items-start gap-1.5">
                    <Check size={13} class="text-green-600 mt-0.5 flex-shrink-0" stroke-width={2.5} />
                    <span>避免堆砌与立意无关的材料</span>
                  </li>
                </ul>
              </div>
            </div>

            <Show when={showOverride()}>
              <div class="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
                <div class="flex items-start gap-2.5 mb-3">
                  <div class="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center flex-shrink-0">
                    <Shield size={16} class="text-indigo-700" stroke-width={2.2} />
                  </div>
                  <div>
                    <p class="text-sm font-semibold text-indigo-900">教研人员通道</p>
                    <p class="text-xs text-indigo-600">
                      输入教研口令可临时绕过校验（仅本次生效）
                    </p>
                  </div>
                </div>
                <div class="flex gap-2">
                  <input
                    type="password"
                    value={overrideInput()}
                    onInput={(e) => setOverrideInput(e.currentTarget.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSubmitOverride()}
                    placeholder="请输入教研口令 OVERRIDE"
                    class="flex-1 px-3.5 py-2.5 text-sm border border-indigo-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 font-mono tracking-widest"
                  />
                  <button
                    onClick={handleSubmitOverride}
                    disabled={!overrideInput().trim()}
                    class="px-5 py-2.5 bg-indigo-deep hover:bg-[#2a4f7a] disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg text-sm font-semibold transition-colors"
                  >
                    确认
                  </button>
                </div>
              </div>
            </Show>
          </div>

          <div class="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-3">
            <button
              onClick={handleClose}
              class="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              取消添加
            </button>

            <Show when={!showOverride()}>
              <button
                onClick={handleRetry}
                disabled={!editText().trim()}
                class="px-5 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:from-gray-300 disabled:to-gray-300 disabled:cursor-not-allowed text-white rounded-lg text-sm font-semibold transition-all shadow-md hover:shadow-lg flex items-center gap-1.5"
              >
                <RefreshCw size={14} stroke-width={2.2} />
                重新校验
              </button>
              <button
                onClick={() => setShowOverride(true)}
                class="px-5 py-2 bg-indigo-deep hover:bg-[#2a4f7a] text-white rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5"
              >
                <Shield size={14} stroke-width={2.2} />
                教研口令
              </button>
            </Show>
          </div>
        </div>
      </div>
    </Show>
  );
};
