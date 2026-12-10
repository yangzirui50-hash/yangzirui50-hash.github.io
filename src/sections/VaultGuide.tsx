const views = [
  {
    title: '先看收藏概览',
    note: '用卡牌数量、参考总值和价值走势图了解收藏全貌。',
    src: '/media/mtg-overview.webp', width: 1585, height: 892,
    alt: '收藏概览中的数量、参考估值与走势图',
  },
  {
    title: '按印次区分同名卡',
    note: '先核对系列，再看收藏编号。两张 Mox Opal 同属 2XM，编号分别是 275 和 362，卡面与报价可以不同。',
    src: '/media/mtg-printings.webp', width: 580, height: 464,
    alt: '2XM 系列 Mox Opal 的 275 号常规版与 362 号无边框版',
  },
  {
    title: '核对收藏清单',
    note: '展开系列，检查每条记录的印次、语言、闪面、品相和数量。',
    src: '/media/mtg-collection.webp', width: 1585, height: 892,
    alt: '按系列列出卡牌版本与收藏规格的清单',
  },
  {
    title: '追溯成本与参考盈亏',
    note: '对照购入批次的成本和参考估值，查看不同日期的变化。缺少报价的日期留空。',
    src: '/media/mtg-pnl.webp', width: 1424, height: 862,
    alt: '显示购入成本与参考盈亏历史的资产页',
  },
]

export default function VaultGuide() {
  return (
    <div className="case-guide-body">
      <p>以下界面使用合成示例账本。点选图片可查看原图。</p>
      <ol>
        {views.map(view => (
          <li key={view.src}>
            <div>
              <h4>{view.title}</h4>
              <p>{view.note}</p>
            </div>
            <a href={view.src} target="_blank" rel="noreferrer" aria-label={'查看原图 · ' + view.alt}>
              <img src={view.src} width={view.width} height={view.height} alt={view.alt} loading="lazy" decoding="async" />
            </a>
          </li>
        ))}
      </ol>
    </div>
  )
}
