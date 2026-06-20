import { Component, Show, onMount, onCleanup } from 'solid-js';
import {
  PlusSquare,
  Edit3,
  Trash2,
  FileText,
  Tag,
  BookOpen,
  X,
} from 'lucide-solid';
import {
  useMindMapStore,
  hideContextMenu,
  requestAddChildNode,
  deleteNode,
  selectNode,
  updateNodeText,
} from '@/store/mindmapStore';
import { NodeType, NODE_TYPE_META } from '@/types/schema';

const TYPE_OPTIONS: { type: NodeType; icon: any; color: string }[] = [
  { type: 'material', icon: FileText, color: NODE_TYPE_META.material.fill },
  { type: 'keyword', icon: Tag, color: NODE_TYPE_META.keyword.fill },
  { type: 'evidence', icon: BookOpen, color: NODE_TYPE_META.evidence.fill },
];

export const NodeContextMenu: Component = () => {
  const state = useMindMapStore();
  const menu = () => state.contextMenu;

  const selectedNode = () =>
    menu()?.nodeId ? state.nodes.find((n) => n.id === menu()!.nodeId) : undefined;

  const handleAddChild = (type: NodeType) => {
    if (!menu()?.nodeId) return;
    requestAddChildNode(menu()!.nodeId!, type);
  };

  const handleEdit = () => {
    if (!menu()?.nodeId) return;
    selectNode(menu()!.nodeId);
    const node = selectedNode();
    if (node) {
      const newText = prompt('编辑节点内容：', node.text);
      if (newText !== null && newText.trim() !== '') {
        updateNodeText(node.id, newText.trim());
      }
    }
    hideContextMenu();
  };

  const handleDelete = () => {
    if (!menu()?.nodeId) return;
    const node = selectedNode();
    if (node?.type === 'center') {
      alert('中心节点不可删除');
      hideContextMenu();
      return;
    }
    if (confirm(`确定要删除「${node?.text ?? '该节点'}」及其所有子节点？`)) {
      deleteNode(menu()!.nodeId!);
    }
    hideContextMenu();
  };

  const handleClickOutside = (e: MouseEvent) => {
    if ((e.target as Element).closest('[data-context-menu]')) return;
    hideContextMenu();
  };

  onMount(() => {
    document.addEventListener('mousedown', handleClickOutside);
    onCleanup(() => document.removeEventListener('mousedown', handleClickOutside));
  });

  return (
    <Show when={menu()?.visible}>
      <div
        data-context-menu
        class="fixed z-50 w-60 bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden animate-scale-in"
        style={{
          left: `${Math.min(menu()!.x, window.innerWidth - 260)}px`,
          top: `${Math.min(menu()!.y, window.innerHeight - 400)}px`,
        }}
      >
        <div class="px-4 py-3 bg-gradient-to-r from-indigo-deep to-[#2a4f7a] text-white flex items-center justify-between">
          <div class="flex items-center gap-2">
            <div
              class="w-3 h-3 rounded-full"
              style={{ background: selectedNode() ? NODE_TYPE_META[selectedNode()!.type].fill : '#ccc' }}
            />
            <span class="text-sm font-semibold font-song">
              {selectedNode() ? NODE_TYPE_META[selectedNode()!.type].label : '节点操作'}
            </span>
          </div>
          <button onClick={hideContextMenu} class="text-white/60 hover:text-white">
            <X size={16} />
          </button>
        </div>

        <Show when={selectedNode() && selectedNode()!.type !== 'center'}>
          <div class="px-3 py-2 border-b border-gray-100">
            <p class="text-[10px] text-gray-400 uppercase tracking-wider mb-2 px-1">添加子节点</p>
            <div class="space-y-1">
              {TYPE_OPTIONS.map((opt) => (
                <button
                  onClick={() => handleAddChild(opt.type)}
                  class="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 text-left transition-colors group"
                >
                  <div
                    class="w-8 h-8 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform"
                    style={{ background: `${opt.color}20` }}
                  >
                    <opt.icon size={15} style={{ color: opt.color }} stroke-width={2} />
                  </div>
                  <div>
                    <p class="text-sm font-medium text-gray-800">
                      {NODE_TYPE_META[opt.type].label}
                    </p>
                    <p class="text-[10px] text-gray-400 leading-tight">
                      {NODE_TYPE_META[opt.type].description}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </Show>

        <Show when={selectedNode() && selectedNode()!.type === 'center'}>
          <div class="px-3 py-2 border-b border-gray-100">
            <p class="text-[10px] text-gray-400 uppercase tracking-wider mb-2 px-1">添加第一层节点</p>
            <div class="space-y-1">
              {TYPE_OPTIONS.filter((t) => t.type !== 'evidence').map((opt) => (
                <button
                  onClick={() => handleAddChild(opt.type)}
                  class="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 text-left transition-colors group"
                >
                  <div
                    class="w-8 h-8 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform"
                    style={{ background: `${opt.color}20` }}
                  >
                    <opt.icon size={15} style={{ color: opt.color }} stroke-width={2} />
                  </div>
                  <div>
                    <p class="text-sm font-medium text-gray-800">
                      {NODE_TYPE_META[opt.type].label}
                    </p>
                    <p class="text-[10px] text-gray-400 leading-tight">
                      {NODE_TYPE_META[opt.type].description}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </Show>

        <div class="px-3 py-2">
          <button
            onClick={handleEdit}
            class="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-indigo-50 text-left transition-colors"
          >
            <div class="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
              <Edit3 size={15} class="text-indigo-deep" stroke-width={2} />
            </div>
            <div>
              <p class="text-sm font-medium text-gray-800">编辑内容</p>
              <p class="text-[10px] text-gray-400">双击节点快速编辑</p>
            </div>
          </button>

          <Show when={selectedNode() && selectedNode()!.type !== 'center'}>
            <button
              onClick={handleDelete}
              class="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-red-50 text-left transition-colors mt-1"
            >
              <div class="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
                <Trash2 size={15} class="text-red-600" stroke-width={2} />
              </div>
              <div>
                <p class="text-sm font-medium text-red-600">删除节点</p>
                <p class="text-[10px] text-gray-400">连同所有子节点一并删除</p>
              </div>
            </button>
          </Show>
        </div>

        <div class="px-4 py-2 bg-gray-50 border-t border-gray-100">
          <p class="text-[10px] text-gray-400 text-center">
            右键呼出菜单 · Esc 关闭
          </p>
        </div>
      </div>
    </Show>
  );
};
