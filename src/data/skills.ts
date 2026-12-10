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
  { name: '分镜与调度', note: '规划镜头顺序、机位和人物走位。', category: 'visual', project: '彼岸余烬' },
  { name: 'Blender', note: '三维建模、动画与渲染。', category: 'tools', project: '彼岸余烬' },
  { name: 'Midjourney', note: '根据文字提示生成图像，探索视觉风格。', category: 'tools', project: '彼岸余烬' },
  { name: 'GPT Image', note: '根据描述生成图像或编辑已有图片。', category: 'tools', project: '彼岸余烬' },
  { name: 'Seedance 2.5', note: '根据文字或参考图生成视频。', category: 'tools', project: '彼岸余烬' },
  { name: '剪辑与声音', note: '编排画面、对白和音效，控制影片节奏。', category: 'visual', project: '彼岸余烬' },
  { name: '镜头连续性', note: '让相邻镜头的动作、视线和空间关系保持连贯。', category: 'visual', project: '彼岸余烬' },
  { name: '二维特效合成', note: '将多层画面和特效素材合成为一个镜头。', category: 'visual', project: '彼岸余烬' },
  { name: 'FFmpeg', note: '音视频转码、裁切与抽帧。', category: 'tools', project: '彼岸余烬' },
  { name: 'Python', status: '学习中', note: '编写自动化脚本、处理数据和开发应用。', category: 'programming', project: '彼岸余烬' },
  { name: 'C', status: '学习中', note: '开发系统软件和嵌入式程序。', category: 'programming' },
  { name: 'Git', status: '学习中', note: '记录代码变更，支持分支管理和多人协作。', category: 'tools' },
]

export function getSkillsView(items: Skill[], filter: SkillFilter, expanded: boolean, limit = 6) {
  const filtered = filter === 'all' ? items : items.filter((skill) => skill.category === filter)
  return {
    filtered,
    visible: expanded ? filtered : filtered.slice(0, limit),
    hasMore: filtered.length > limit,
  }
}
