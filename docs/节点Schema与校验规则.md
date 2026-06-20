# 节点类型 Schema 与校验规则

## 1. 节点类型枚举（NodeType）

| 类型值 | 中文名称 | 父节点限制 | 代表色 | 全图数量限制 |
|--------|----------|------------|--------|--------------|
| `center` | 作文题目（中心节点） | 无（所有节点的根） | 深靛蓝 `#1e3a5f` + 暖金描边 | **= 1**，必须唯一 |
| `material` | 材料句引用 | `center` 或 `material` | 墨绿 `#2d5a3d` | 无上限，建议 ≤ 30 |
| `keyword` | 立意关键词 | `center` 或 `keyword` | 暗红 `#7a2e2e` | 建议 3~8 个 |
| `evidence` | 可用论据类型 | `keyword` 或 `material` | 深紫 `#4a2e6b` | 无上限，总数 ≤ 80 触发拆分提示 |

## 2. 节点数据结构（TypeScript Schema）

```typescript
type NodeType = 'center' | 'material' | 'keyword' | 'evidence';

interface MindMapNode {
  id: string;                    // 唯一ID，格式 nd_{timestamp36}_{rand8}
  mindmapId: string;             // 所属导图ID
  type: NodeType;                // 节点类型枚举
  text: string;                  // 节点显示文本（非空）
  x: number;                     // SVG 画布 X 坐标（px）
  y: number;                     // SVG 画布 Y 坐标（px）
  parentId: string | null;       // 父节点ID，center 为 null
  createdAt: number;             // 创建时间戳（ms）
  width?: number;                // 预估宽度（px），默认 200
  height?: number;               // 预估高度（px），默认 60
}
```

### 2.1 唯一性与完整性约束

| 字段 | 约束 | 说明 |
|------|------|------|
| `id` | 全局唯一 | 用于 IndexedDB 主键、连线引用、版本对比 |
| `mindmapId` | 必填外键 | 节点归属导图，删除导图时级联删除 |
| `type` | 四选一 | 非法值拒绝入库 |
| `text` | `trim().length > 0` | 空文本节点不允许保存 |
| `parentId` | 存在性校验 | 非 `center` 节点必须指向存在的节点 ID |
| `x` / `y` | 有限范围 | 不强制，但渲染会扩展 viewBox |

## 3. 父子关系规则

```mermaid
graph TD
  C["center（作文题目）"] --> M["material（材料句引用）"]
  C --> K["keyword（立意关键词）"]
  M --> M2["material（材料拆解）"]
  M --> K2["keyword（从材料提炼）"]
  M --> E["evidence（论据）"]
  K --> K3["keyword（二级细分）"]
  K --> E2["evidence（论据）"]
  M2 --> E3["evidence（论据）"]
  K3 --> E4["evidence（论据）"]

  style C fill:#1e3a5f,stroke:#d4a853,stroke-width:3px,color:#fff
  style M fill:#2d5a3d,color:#fff
  style K fill:#7a2e2e,color:#fff
  style E fill:#4a2e6b,color:#fff
  style M2 fill:#2d5a3d,color:#fff
  style K2 fill:#7a2e2e,color:#fff
  style E2 fill:#4a2e6b,color:#fff
  style K3 fill:#7a2e2e,color:#fff
  style E3 fill:#4a2e6b,color:#fff
  style E4 fill:#4a2e6b,color:#fff
```

**禁止的关系：**
- ❌ `evidence` → 任何节点（evidence 是叶子节点，不可再添加子节点）
- ❌ `keyword` → `material`（材料必须在立意之前被引用）
- ❌ `center` 节点作为子节点被创建

## 4. 论据节点校验规则（核心业务规则）

### 4.1 字符交集算法

**触发时机**：添加/修改 `evidence` 类型节点时。

**算法伪代码**：
```
function validateEvidence(evidenceText, keywordNodes):
  evidenceChars = extractChars(evidenceText)      // 去标点、小写化
  if keywordNodes 为空:
    return VALID   // 无关键词时不校验，避免阻塞
  for each keyword in keywordNodes:
    kwChars = extractChars(keyword.text)
    overlap = evidenceChars ∩ kwChars
    if overlap 非空:
      return VALID + matchedKeyword + overlap
  return INVALID
```

### 4.2 `extractChars` 规范化规则

- 去除全角/半角标点：`，。！？、；：""''（）【】《》…——-—,.!?;:"()<>`
- 去除空白字符（空格、换行、制表符）
- 中文大小写：不转换（中文无大小写）
- 英文：`toLowerCase()` 统一小写
- 返回 `Set<string>`，每个字符唯一

### 4.3 判定示例

| 立意关键词集合 | 论据文本 | 判定 | 说明 |
|---------------|----------|------|------|
| `[责任, 担当]` | 范仲淹「先天下之忧而忧」 | ✅ 通过 | 含「担」字 → 匹配「担当」 |
| `[责任, 担当]` | 陶渊明采菊东篱下 | ❌ 拒绝 | 与两词零交集，读偏材料 |
| `[文化传承, 创新]` | 故宫文创让文物「活」起来 | ✅ 通过 | 含「文」「化」→ 匹配「文化传承」 |
| `[]`（空） | 任意论据 | ✅ 通过 | 尚未添加关键词时放行，引导先加关键词 |

### 4.4 教研口令绕过

- **口令常量**：`OVERRIDE`（硬编码于代码，不入 IndexedDB，不随网络传输）
- **生效范围**：仅当前弹窗的本次添加操作
- **审计建议**：课堂上如需使用，教师应公开说明理由（案例特殊、教学演示等）

## 5. 撤销栈规则

| 参数 | 值 | 说明 |
|------|-----|------|
| 最大容量 `MAX_UNDO_STACK` | 20 | 超过自动 FIFO 淘汰最旧快照 |
| 入栈触发 | 新增/删除/改字/拖动松手 | 拖动过程不连续入栈（防抖 300ms） |
| redo 栈 | 对称 20 步 | 执行任何新操作后清空 redo 栈 |
| 快照去重 | 与栈顶完全相同则跳过 | 避免重复状态占用空间 |

## 6. 节点数量警告

| 阈值 | 80 个节点（含 center） |
|------|------------------------|
| 触发条件 | 第 81 个节点**保存成功后** |
| UI 形式 | 画布顶部淡橙色横幅 + 工具栏计数橙字 |
| 强度 | 仅提示，不阻塞操作 |
| 教学依据 | 80+ 节点几乎必然堆砌材料，建议拆分多张小图 |

## 7. 版本对比差异判定规则

| 差异类型 | 判定条件 | 高亮样式 |
|----------|----------|----------|
| 新增 added | 版本 B 有、版本 A 无（按 id） | 绿色 5px 虚线描边 `#22c55e` |
| 删除 deleted | 版本 A 有、版本 B 无 | 灰色 4px 虚线描边 + 文字删除线 + 45% 不透明度 |
| 修改 modified | 同 id 但 `text` / `type` / `parentId` 任一不同 | 橙色 5px 虚线描边 `#f97316` |
| 位置变动 moved | 同 id 但 `|Δx| > 20` 或 `|Δy| > 20` | 同修改（橙色虚线描边） |
| 未变 unchanged | 以上均不满足 | 正常样式 |
