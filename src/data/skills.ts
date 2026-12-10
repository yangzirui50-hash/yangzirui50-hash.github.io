export type SkillCategory = 'programming' | 'tools' | 'visual'
export type SkillFilter = 'all' | SkillCategory

export type Skill = {
  name: string
  status?: '学习中' | '能够使用' | '比较熟悉'
  note: string
  category: SkillCategory
  project?: '彼岸余烬'
}

export const skillCategoryLabels: Record<SkillFilter, string> = {
  all: '全部',
  visual: '影视创作',
  tools: '工具',
  programming: '编程语言',
}

export const skills: Skill[] = [
  { name: '分镜与调度', note: '用 KSR 分镜工作流把剧本拆成镜头，安排视线、走位和动作停顿。', category: 'visual', project: '彼岸余烬' },
  { name: 'Blender', note: '搭建三维白模，从不同机位预演双人走位和道具交接。', category: 'tools', project: '彼岸余烬' },
  { name: 'Midjourney', note: '为《断冠》制作长廊空景参考，在同一段表演中比较两种窗光效果。', category: 'tools', project: '彼岸余烬' },
  { name: 'GPT Image', note: '为黑发女军官制作角色四宫格，核对不同视角下的脸型和银甲细节。', category: 'tools', project: '彼岸余烬' },
  { name: 'Seedance 2.5', note: '将角色和场景参考图送入即梦，试拍动作镜头并检查表演节奏。', category: 'tools', project: '彼岸余烬' },
  { name: '剪辑与声音', note: '为 68 秒开场制作有声纸剪，用对白和动作停顿确定切点。', category: 'visual', project: '彼岸余烬' },
  { name: '镜头连续性', note: '逐帧对照前后镜头，检查人物姿势、持物手和服装能否接上。', category: 'visual', project: '彼岸余烬' },
  { name: '二维特效合成', note: '把金尘、火焰和水流叠回同一段底片，对照接触位置、反光与折射。', category: 'visual', project: '彼岸余烬' },
  { name: 'FFmpeg', note: '在实际剪点前后解码抽帧，制作画面对照表供审片。', category: 'tools', project: '彼岸余烬' },
  { name: 'Python', status: '学习中', note: '为镜头交接工具编写校验脚本和回归测试，标出改剪后需要复核的记录。', category: 'programming', project: '彼岸余烬' },
  { name: 'C', status: '学习中', note: '语言基础与编程思维', category: 'programming' },
  { name: 'Git', status: '学习中', note: '版本管理与协作基础', category: 'tools' },
]

export function getSkillsView(items: Skill[], filter: SkillFilter, expanded: boolean, limit = 6) {
  const filtered = filter === 'all' ? items : items.filter((skill) => skill.category === filter)
  return {
    filtered,
    visible: expanded ? filtered : filtered.slice(0, limit),
    hasMore: filtered.length > limit,
  }
}
