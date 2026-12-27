# ZY Parallax — Zane Yang

杨梓睿（Zane Yang）的个人作品集，收录独立软件、交互作品与实时生成艺术。

[浏览作品集](https://yangzirui50-hash.github.io/) · [下载单页作品集（PDF）](https://yangzirui50-hash.github.io/media/Zane-Yang-Portfolio.pdf) · [GitHub](https://github.com/yangzirui50-hash)

## 参观路线

| 入口 | 内容与交互 |
| --- | --- |
| [Iris Loop](https://yangzirui50-hash.github.io/#iris-loop) | 由十二层珠光薄片构成的曲面雕塑。移动指针调光，在三维展台切换视角、调整层间距或开启环绕。拖动或缩放会停止环绕。首页可切换至 Phase Form。 |
| [Vector Bloom](https://yangzirui50-hash.github.io/#gallery-flow) | 选择涡旋、星环或双翼，用拖动或方向键改变涡旋中心。进入沉浸模式可拖动时间轴，保存高清 PNG 或分享[定格画面](https://yangzirui50-hash.github.io/#gallery-flow?shape=wings&color=solar&strength=94&t=13.2&x=0.4&y=0.5&spin=-0.96)。 |
| [折面光场](https://yangzirui50-hash.github.io/#gallery-fold) | 切换雕塑和视角，拖动分界线对照离子紫与日冕橙两种光色。 |
| [印次之间](https://yangzirui50-hash.github.io/#gallery-mtg) | 拖动分界线比较同名卡的两个版本。在上方切换栏右滑，直接在画廊内横屏播放 48 秒短片《Alpha 经典卡展》。左滑回到对照时保留分界位置。 |
| [光谱取样](https://yangzirui50-hash.github.io/#gallery-palette) | 切换离子紫和日冕橙，选取色组，在光场中定位、复制色值或分享当前选择。可回到同一组参数的 Vector Bloom 原作。 |
| 精选项目 | [MTG Vault](https://yangzirui50-hash.github.io/#mtg-vault) 提供 45 秒速览和四张卡的示例账本，在“比较版本”中可直接拖动卡面。[项目案例](https://yangzirui50-hash.github.io/projects/mtg-vault/) 从六张 Alpha 牌面进入，提供插画放大、跨印次对照、四部短片、系列筛选、补录收据试算与项目 PDF。[ZY Parallax](https://yangzirui50-hash.github.io/#zy-parallax) 用电脑首页、平板画廊和手机项目页展示整站设计，介绍响应式布局、三维渲染和自动发布流程。封面打开三端设计对照，另有创作时间轴和 GitHub 源码入口。[Palette Lab](https://yangzirui50-hash.github.io/#palette-lab) 展示从图像取色、分配角色到预览的流程，可进入工作台、体验取色或查阅源码。 |
| [能力与工具](https://yangzirui50-hash.github.io/#capabilities) | 按交互与前端开发、生成视觉与实时图形、影像设计与制作分组，展开查看简要用途和对应作品。 |

按 `Ctrl / ⌘ + K` 或 `/` 搜索作品和工具。目录支持左右方向键与 Home、End。画廊与精选项目可以单独暂停，自动播放时每 8 秒切换一次。作品链接可直接定位到对应展项。Dragon Universe 只预留手动浏览入口。

网站会记住手动选择的主题，遵循系统的减少动态效果设置。首页将首屏排版和两套主题随 HTML 一起发送，先显示姓名、作品入口和对应的雕塑封面。站点样式表同步下载。脚本或样式加载失败时，页面仍提供作品集 PDF、MTG Vault 案例与短片。滚动时保留作品当前画面，停稳后恢复视口内的播放。视频在打开演示后才加载。

首页与展台共享一张 WebGL 画布。浏览器支持时，模型生成、材质编译和绘制交给 Worker 中的 OffscreenCanvas，主线程处理相机和输入。三维首帧就绪前保留封面和操作栏位置。旧设备可使用主线程渲染，WebGL 不可用时仍可浏览正侧面静帧或重试。

Phase Form 的源文件是 `public/media/vesper-form.glb`。正式构建会生成一个带内容哈希的 gzip 数据流，并校验完整解码结果与源文件逐字节相同。第一段保留全部三角面、顶点色和量化的位置与法线，收到后即可操作。第二段原位还原原始浮点精度，保持相机、光色和操作状态。尾段中断时可以继续浏览第一段。开发环境、缺少流式解压支持或第一段下载失败时使用原 GLB。

允许动画和预加载时，页面先请求主程序与样式，再准备当前作品的相机和渲染脚本。直达 `#phase-form` 时，渲染脚本内含模型和光照解析器，避免解析器排在整个模型之后下载。首页预览和展台复用同一份模型，环境光只请求当前主题。单独浏览 Iris Loop 不会加载 Phase Form 模型、环境光或解析模块。

Vector Bloom 使用同一套流线、粒子和遮挡计算绘制实时画面及高清 PNG。绘制脚本随首页送达，浏览器先提交封面，再准备渐变和混合模式。画廊被展台挡住时会暂停绘制。低速网络、省流量、减弱动态效果和其他章节的直达链接会跳过提前准备。浏览器限制内嵌 Worker 时可以加载独立文件。实时绘制每次只处理一帧，结束后读取最新的拖动位置。导出时将定格参数交给临时 Worker，编码结束后释放。

画廊在 930 像素及以下使用横向裁切转场，桌面画廊和精选项目保持整页横滑。画廊在视口内停稳后，网络允许时才低优先级准备下一组对照图。

分享链接把画廊参数放在 `#` 后，由浏览器在本地还原。流场链接会暂停在指定时刻，采用分享者的配色，保留访客原来的主题偏好。不同屏幕会按可用画幅重新构图。需要固定构图时可保存 PNG。

## 本地运行

使用 Node.js 24 和 npm，在仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

## 内容维护

- `src/data/portfolio.ts` 管理个人资料、项目与新增图片作品。使用稳定的 `id` 可保留分享链接。
- 新项目在 `projects` 中占一项。用 `caseStudy` 写清问题、实现与可重现的结果。`preview` 放公开截图和体验链接，有互动展品与公开仓库时加上 `preview.actions`。保留项放在列表末尾。搜索和目录会从项目数据生成入口。
- 画廊独立展示可操作的视觉样本。用 `src/data/exhibits.ts` 登记入口，`Gallery.tsx` 挂载交互，`galleryLinks.ts` 读写分享参数。更新关联能力和搜索词后，在 `scripts/preview.test.mjs` 检查项目、展品、外链及返回路径。
- 光谱取样基于 [Palette Lab 公开版本](https://github.com/yangzirui50-hash/palette-lab/tree/ed7d32f337e9b284bb598e913faded395ea8d76d) 的六色聚类结果。两张原始 PNG 由光场时间轴终点导出，尺寸为 1049 × 734。重新取样时需一起更新色值、占比、代表位置、工作台截图与缩略图。占比独立取整至一位小数。展示时只读取本站的静态样本。
- `src/data/mtg.ts` 维护项目速览、卡册短片与示例账本。`VaultPrints` 提供卡面交互，`PrintExhibit` 在画廊内播放横版短片，`VaultViewer` 负责精选项目中的速览和示例账本。
- 画廊和精选项目共用 `VaultCaseLink`，以“查看项目案例”指向同一个地址。当前标签页暂存返回位置，分享网址不带来源参数。`#gallery-mtg?image=film&split=50` 打开短片封面，主动切换或点击播放才读取视频。旧版 `image=pair` 链接会打开卡面对照并保留分界位置。搜索「经典卡展」直达影片封面，搜索「印次」回到卡面对照。旧的 `#gallery-mtg?image=overview` 和 `image=pnl` 链接仍可查看相应截图。
- `public/projects/mtg-vault/` 是独立静态案例页。速览在窄屏竖持设备上使用竖版，点击播放前不加载视频。通过 `#brief` 观看《收藏账本速览》，`#story` 对照两版闪电击的估值，`#lesson` 学习补录买价，`#gallery` 欣赏 Alpha 经典卡展。四片都有中英字幕和可跳转的中文文字稿，`#demo` 直达收据试算，`#engineering` 查看重复同步、写入冲突和备份恢复的测试记录。试算仅使用固定样例，不连接个人账本。
- 经典牌面可用两侧卡牌、方向键或左右滑动切换，点中间的牌可查看插画和画师。[版本对照](https://yangzirui50-hash.github.io/projects/mtg-vault/#printings)展示《闪电击》和《反击咒语》的 Alpha 及斯翠海文秘典印次。卡图来自 [Scryfall](https://scryfall.com/)，版权归 Wizards of the Coast 等权利人所有。素材保存在 `media/classic/`，更新时同步核对页面署名和构建测试。
- [系列筛选](https://yangzirui50-hash.github.io/projects/mtg-vault/#series)用 6 张示例牌展示父子系列下拉菜单。展开「虚空边域」，按主牌库（EOE，3 张）、指挥官（EOC，2 张）、星际奇景（EOS，1 张）筛选，或回到整个系列。修改网页示例时同步核对 `scripts/preview.test.mjs` 中的筛选结果。网页收据试算用阳光戒演示补录，价格为示例数字。教学片保留演示库里的蛋白玛珂，方便跟着旁白在原项目中复现。
- 工程验证数字来自 MTG Vault 演示仓库 2026 年 12 月 14 日的检查记录。直接运行依赖由 24 项降至 6 项，26 个回归脚本通过，恢复测试另计 8 组。首屏数据仅衡量 534 张持仓样本的未压缩响应体积。更新数字时同时复核页面和项目单页。
- `src/data/exhibits.ts` 管理展项锚点、图像尺寸、替代文字及旧链接映射。
- ZY Parallax 封面使用两套配色的实站截图。更新 `parallaxViews` 时，分别截取电脑首页、平板画廊与手机项目页，保留同一主题的配色和画幅。
- `src/data/skills.ts` 按领域维护工具、简要用途及学习状态。站内索引读取同一份数据。
- `src/lib/irisForm.ts` 生成曲面与着色器，`src/lib/phaseViewer.ts` 负责 Three.js 展台、灯光、交互和资源释放。
- `src/components/FluxField.tsx` 处理流场交互和播放。`src/lib/fluxPainter.ts` 计算流线和遮挡，`src/lib/fluxSurface.ts` 调度实时绘制与导出。`src/lib/galleryLinks.ts` 读写分享参数。
- `public/media/` 存放公开的模型、渲染图、演示和单页作品集。更新个人资料和项目后也需检查 PDF 内容、链接和二维码。

## 验证与发布

```sh
npm audit --package-lock-only --include=dev
npm run check
npm run preview
```

`npm run check` 依次执行代码检查、类型检查、正式构建、资源校验和浏览器测试。Windows 默认使用已安装的 Edge，其他系统默认使用 Chrome，也可设置环境变量 `CHROME_PATH` 指向本机浏览器可执行文件。仅构建并校验静态文件可运行 `npm run build`。

主站使用 GitHub Pages 静态托管。向 `main` 推送后，GitHub Actions 先按锁文件审计生产和开发依赖，审计通过后再安装。构建校验会检查整个发布目录，拦截环境配置、私钥和本地数据库文件。随后在 390、768 和 1440 像素宽度验证正式页面。通过检查后仅发布 `dist/`，随后比对线上首页和 PDF 的 SHA-256。工作流定义位于 [deploy.yml](.github/workflows/deploy.yml)。
