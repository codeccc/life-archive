// ============================================================
// 数据模型 —— 人生史册的核心抽象
// 一切皆"碎片"(Fragment):最小的记录单元。
// 碎片通过"维度(dimension)"归类,通过"标签(tags)"交织成网。
// ============================================================

// 人生的八个维度 —— 正交地切分"与个人有关的一切"
export type Dimension =
  | 'resume'    // 履历 —— 求学、工作、职业节点
  | 'experience'// 经验 —— 方法论、教训、复盘(可复用资产)
  | 'footprint' // 足迹 —— 去过的地方、旅行、迁徙
  | 'thought'   // 思想 —— 想通的道理、观点、认知迭代
  | 'character' // 性格 —— 对自己的观察、特质、变化
  | 'hobby'     // 爱好 —— 兴趣、玩物、长期投入的事
  | 'relation'  // 关系 —— 遇到的人、贵人、协作与冲突
  | 'family'    // 家庭 —— 亲情、家族记忆、传承

export interface DimensionMeta {
  key: Dimension
  label: string
  emoji: string
  hint: string      // 录入时的引导语,降低"不知道写什么"的门槛
  color: string     // 主题色
}

export const DIMENSIONS: DimensionMeta[] = [
  { key: 'resume',     label: '履历', emoji: '📜', color: '#b08968', hint: '一个职业节点、一次求学、一段工作……你走过的台阶' },
  { key: 'experience', label: '经验', emoji: '🛠️', color: '#c9843e', hint: '一条教训、一个方法、一次复盘。写清:当时怎么判断?结果如何?现在看错在哪?' },
  { key: 'footprint',  label: '足迹', emoji: '🗺️', color: '#6a994e', hint: '去过的城市、难忘的旅途、一次搬迁。你的脚步落在过哪里?' },
  { key: 'thought',    label: '思想', emoji: '💭', color: '#4a7ba6', hint: '一个想通的道理、一次观点的转变。此刻你相信什么?' },
  { key: 'character',  label: '性格', emoji: '🧭', color: '#8e7cc3', hint: '一个关于"我是谁"的观察。你是怎样的人?又在如何变化?' },
  { key: 'hobby',      label: '爱好', emoji: '🎨', color: '#e07a5f', hint: '一件让你投入、忘记时间的事。你为什么喜欢它?' },
  { key: 'relation',   label: '关系', emoji: '🤝', color: '#d4a373', hint: '一个人、一段关系、一次协作或冲突。他/她如何塑造了你?' },
  { key: 'family',     label: '家庭', emoji: '🏡', color: '#a68a64', hint: '一段亲情、一份家族记忆、想留给后人的话' },
]

export const DIMENSION_MAP: Record<Dimension, DimensionMeta> =
  DIMENSIONS.reduce((acc, d) => { acc[d.key] = d; return acc }, {} as Record<Dimension, DimensionMeta>)

// 碎片 —— 最小记录单元
export interface Fragment {
  id: string
  dimension: Dimension
  title: string          // 可选的一句话标题
  content: string        // 正文(支持多行,先沉淀原料)
  tags: string[]         // 自由标签,横向串联(人名、地名、主题)
  date: string           // 该事件"发生"的时间(YYYY-MM-DD,可只到年/月),空=未定
  mood?: number          // 情绪回望 1-5,可选
  isMilestone?: boolean  // 是否人生大事/重大节点 —— 决定是否出现在左侧足迹画布上
  turning?: boolean      // 是否为"转折点"(人生方向的改变),画布上以特殊节点强调
  createdAt: number      // 录入时间戳
  updatedAt: number
}

export interface ArchiveData {
  version: number
  owner: string          // 史册主人的名字
  fragments: Fragment[]
}

export const CURRENT_VERSION = 1
