type Skill = {
  name: string
  note: string
  status?: '学习中'
}

type SkillArea = {
  title: string
  examples: { label: string; href?: string }[]
  skills: Skill[]
}

// The same slug is used in the search index and on the actual tool row.
export function skillAnchor(name: string) {
  return 'skill-' + name.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
}

export const skillAreas: SkillArea[] = [
  {
    title: '交互与前端开发',
    examples: [{ label: 'MTG Vault', href: '#mtg-vault' }, { label: 'Palette Lab', href: '#palette-lab' }],
    skills: [
      { name: 'React', note: '用组件组织界面和交互状态。' },
      { name: 'TypeScript', note: '用类型描述数据，检查代码中的不一致。' },
      { name: 'Web Worker', note: '在后台线程处理计算任务，让界面保持响应。' },
      { name: 'Git', status: '学习中', note: '记录代码变更，支持分支管理和多人协作。' },
      { name: 'Python', status: '学习中', note: '编写自动化脚本、处理数据和开发应用。' },
      { name: 'C', status: '学习中', note: '开发系统软件和嵌入式程序。' },
    ],
  },
  {
    title: '生成视觉与实时图形',
    examples: [{ label: 'Vector Bloom', href: '#gallery-flow' }, { label: '光谱取样', href: '#gallery-palette' }],
    skills: [
      { name: 'Canvas 2D', note: '在网页中逐帧绘制曲线与粒子。' },
      { name: 'Three.js', note: '在浏览器中渲染三维形体、材质与光照。' },
      { name: 'OKLCH', note: '用明度、彩度和色相描述与调整颜色。' },
      { name: 'Blender', note: '三维建模、动画与渲染。' },
      { name: 'Midjourney', note: '根据文字提示生成图像，探索视觉风格。' },
      { name: 'GPT Image', note: '根据描述生成图像或编辑已有图片。' },
    ],
  },
  {
    title: '影像设计与制作',
    examples: [{ label: '《彼岸余烬》动画制作' }],
    skills: [
      { name: '分镜与调度', note: '规划镜头顺序、机位和人物走位。' },
      { name: 'Seedance 2.5', note: '根据文字或参考图生成视频。' },
      { name: '剪辑与声音', note: '编排画面、对白和音效，控制影片节奏。' },
      { name: '镜头连续性', note: '让相邻镜头的动作、视线和空间关系保持连贯。' },
      { name: '二维特效合成', note: '将多层画面和特效素材合成为一个镜头。' },
      { name: 'FFmpeg', note: '音视频转码、裁切与抽帧。' },
    ],
  },
]
