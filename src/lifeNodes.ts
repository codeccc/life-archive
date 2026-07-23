import { Dimension } from './types'

// ============================================================
// 通用人生节点模板 —— 人们大概率会经历的关键节点
// 让用户在这些节点上"照着填",而不必发愁记什么。
// prompts 是"必要信息"引导项,会拼成正文的填空脚手架。
// ============================================================

export interface LifeNode {
  key: string
  label: string          // 节点名
  emoji: string
  dimension: Dimension   // 默认归入的维度
  milestone: boolean     // 是否默认标为人生大事
  turning?: boolean      // 是否默认是转折点
  tags: string[]         // 建议标签
  titleTpl: string       // 建议标题
  prompts: string[]      // 必要信息引导项(填空)
}

// 按人生时间线大致排序,分为几个阶段
export interface LifeStage {
  stage: string
  nodes: LifeNode[]
}

export const LIFE_STAGES: LifeStage[] = [
  {
    stage: '生命起点',
    nodes: [
      {
        key: 'birth', label: '出生', emoji: '👶', dimension: 'family', milestone: true,
        tags: ['出生', '家庭'], titleTpl: '我出生了',
        prompts: ['出生日期与地点', '父母是怎样的人', '家里的境况 / 时代背景', '名字的由来或寓意'],
      },
      {
        key: 'childhood', label: '童年记忆', emoji: '🧸', dimension: 'family', milestone: false,
        tags: ['童年', '成长'], titleTpl: '难忘的童年片段',
        prompts: ['在哪里、和谁一起长大', '最深刻的一件事或一个人', '那时的我是什么样子'],
      },
    ],
  },
  {
    stage: '求学之路',
    nodes: [
      {
        key: 'school-start', label: '上学', emoji: '🎒', dimension: 'resume', milestone: true,
        tags: ['求学'], titleTpl: '开始上学',
        prompts: ['哪一年、哪所学校', '第一天的感受', '印象最深的老师或同学'],
      },
      {
        key: 'college', label: '考上大学 / 升学', emoji: '🎓', dimension: 'resume', milestone: true, turning: true,
        tags: ['求学', '转折'], titleTpl: '考上了 ___',
        prompts: ['学校与专业', '为什么选它', '离家远吗、第一次独立生活的感受', '对未来的期待'],
      },
      {
        key: 'graduation', label: '毕业', emoji: '🎏', dimension: 'resume', milestone: true,
        tags: ['毕业'], titleTpl: '从 ___ 毕业',
        prompts: ['哪一年毕业', '这几年最大的收获', '毕业时的心情与去向', '想感谢的人'],
      },
    ],
  },
  {
    stage: '职业生涯',
    nodes: [
      {
        key: 'first-job', label: '第一份工作', emoji: '💼', dimension: 'resume', milestone: true, turning: true,
        tags: ['工作', '职场', '转折'], titleTpl: '入职 ___,第一份工作',
        prompts: ['公司 / 岗位', '怎么得到这份工作的', '第一份薪水与感受', '学到的第一课'],
      },
      {
        key: 'job-change', label: '换工作 / 跳槽', emoji: '🔀', dimension: 'resume', milestone: true, turning: true,
        tags: ['工作', '转折'], titleTpl: '离开 ___,加入 ___',
        prompts: ['从哪到哪', '为什么做这个决定', '当时的顾虑与判断', '现在回头看是否正确'],
      },
      {
        key: 'promotion', label: '晋升 / 突破', emoji: '📈', dimension: 'resume', milestone: true,
        tags: ['职场', '成长'], titleTpl: '晋升为 ___',
        prompts: ['新的角色 / 职责', '靠什么获得的', '带来的改变与压力'],
      },
      {
        key: 'startup', label: '创业', emoji: '🚀', dimension: 'experience', milestone: true, turning: true,
        tags: ['创业', '转折'], titleTpl: '开始创业:___',
        prompts: ['做什么、和谁一起', '为什么下这个决心', '投入了什么(钱/时间/关系)', '当时的判断与现在的复盘'],
      },
      {
        key: 'setback', label: '重大挫折 / 低谷', emoji: '🌧️', dimension: 'experience', milestone: true, turning: true,
        tags: ['低谷', '教训', '转折'], titleTpl: '一段艰难的日子',
        prompts: ['发生了什么', '最难的是什么', '谁帮了你 / 你怎么撑过来的', '它教会了你什么'],
      },
    ],
  },
  {
    stage: '情感与家庭',
    nodes: [
      {
        key: 'love', label: '重要的感情', emoji: '💗', dimension: 'relation', milestone: true,
        tags: ['感情'], titleTpl: '遇见 ___',
        prompts: ['怎么认识的', 'TA 是怎样的人', 'TA 对你意味着什么', '这段关系带来的改变'],
      },
      {
        key: 'marriage', label: '结婚', emoji: '💍', dimension: 'family', milestone: true, turning: true,
        tags: ['婚姻', '家庭', '转折'], titleTpl: '和 ___ 结婚了',
        prompts: ['哪一年、和谁', '决定共度一生的理由', '婚礼 / 那一天的记忆', '对婚后生活的期待'],
      },
      {
        key: 'child', label: '孩子出生', emoji: '🍼', dimension: 'family', milestone: true, turning: true,
        tags: ['孩子', '家庭', '转折'], titleTpl: '成为父母 / ___ 出生',
        prompts: ['孩子的名字、出生时间', '第一次见到 TA 的感受', '身份转变带来的改变', '想对 TA 说的话'],
      },
      {
        key: 'loss', label: '亲人离别', emoji: '🕯️', dimension: 'family', milestone: true,
        tags: ['离别', '家庭'], titleTpl: '送别 ___',
        prompts: ['是谁、什么时候', 'TA 在你生命里的位置', 'TA 留给你的东西', '想说而没来得及说的话'],
      },
      {
        key: 'home', label: '买房 / 安家', emoji: '🏠', dimension: 'footprint', milestone: true,
        tags: ['安家', '足迹'], titleTpl: '在 ___ 安了家',
        prompts: ['哪座城市、哪一年', '为什么选这里', '安家的意义', '当时的心情'],
      },
    ],
  },
  {
    stage: '人生下半场',
    nodes: [
      {
        key: 'health', label: '健康转折', emoji: '🩺', dimension: 'character', milestone: true,
        tags: ['健康'], titleTpl: '一次健康的警示',
        prompts: ['发生了什么', '它改变了你的什么观念', '之后你做了哪些调整'],
      },
      {
        key: 'awakening', label: '重大领悟', emoji: '💡', dimension: 'thought', milestone: true, turning: true,
        tags: ['认知', '转折'], titleTpl: '我想通了一件事',
        prompts: ['你想通了什么', '是什么触发的', '它如何改变了你的选择'],
      },
      {
        key: 'retire', label: '退休 / 转身', emoji: '🌅', dimension: 'resume', milestone: true, turning: true,
        tags: ['退休', '转折'], titleTpl: '告别职业生涯',
        prompts: ['哪一年、告别了什么', '回望这段生涯的感受', '接下来想做什么'],
      },
    ],
  },
]

// 展平,便于按 key 查找
export const ALL_LIFE_NODES: LifeNode[] = LIFE_STAGES.flatMap(s => s.nodes)

// 把节点的必要信息生成正文脚手架(引导用户逐项填写)
export function buildScaffold(node: LifeNode): string {
  return node.prompts.map(p => `【${p}】\n`).join('\n')
}
