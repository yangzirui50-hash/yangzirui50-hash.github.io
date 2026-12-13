# ZY Parallax — Zane Yang

杨梓睿（Zane Yang）的个人作品集，收录独立软件、交互作品与实时生成艺术。

[浏览作品集](https://yangzirui50-hash.github.io/) · [下载单页作品集（PDF）](https://yangzirui50-hash.github.io/media/Zane-Yang-Portfolio.pdf) · [GitHub](https://github.com/yangzirui50-hash)

## 参观路线

| 入口 | 内容与交互 |
| --- | --- |
| [Iris Loop](https://yangzirui50-hash.github.io/#iris-loop) | 十二层沿空间曲线翻折的珠光薄片。移动指针调光，在三维展台旋转、缩放或调整层间距。首页也可切换至 Phase Form。 |
| [Vector Bloom](https://yangzirui50-hash.github.io/#gallery-flow) | 选择涡旋、星环或双翼，拖动或用方向键改变中心，调整强度。可在沉浸模式继续操作并保存 PNG。 |
| [折面光场](https://yangzirui50-hash.github.io/#gallery-fold) | 切换雕塑和视角，拖动分界线对照离子紫与日冕橙两种光色。 |
| [印次之间](https://yangzirui50-hash.github.io/#gallery-mtg) | 对照同一张卡的两种印次，查看 MTG Vault 的收藏估值与参考盈亏界面。 |
| 精选项目 | [MTG Vault](https://yangzirui50-hash.github.io/#mtg-vault) 和 [ZY Parallax](https://yangzirui50-hash.github.io/#zy-parallax) 分别说明目标用户、问题与实现，附演示或源码。 |
| [能力与工具](https://yangzirui50-hash.github.io/#capabilities) | 按交互与前端开发、生成视觉与实时图形、影像设计与制作分组，展开查看简要用途和对应作品。 |

按 `Ctrl / ⌘ + K` 或 `/` 搜索作品和工具。目录支持左右方向键与 Home、End。画廊与精选项目可以单独暂停，自动播放时每 8 秒切换一次。作品链接可直接定位到对应展项。Dragon Universe 只预留手动浏览入口。

两种主题贯穿页面、画廊与三维展台。网站会记住配色，遵循系统的减少动态效果设置，在三维渲染不可用时提供正面和侧面静帧。

## 本地运行

使用 Node.js 20.19+ 或 22.12+，在仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

## 内容维护

- `src/data/portfolio.ts` 管理个人资料、项目与新增图片作品。使用稳定的 `id` 可保留分享链接。
- `src/data/mtg.ts` 维护 MTG Vault 案例与演示地址。
- `src/data/exhibits.ts` 管理展项锚点、图像尺寸、替代文字及旧链接映射。
- `src/data/skills.ts` 按领域维护工具、简要用途及学习状态。站内索引读取同一份数据。
- `src/lib/irisForm.ts` 生成曲面与着色器，`src/lib/phaseViewer.ts` 负责 Three.js 展台、灯光、交互和资源释放。
- `src/components/FluxField.tsx` 负责流场绘制、景深遮挡和指针操作。
- `public/media/` 存放公开的模型、渲染图、演示和单页作品集。更新个人资料和项目后也需检查 PDF 内容、链接和二维码。

## 验证与发布

```sh
npm run lint
npm run build
npm run preview
```

发布前检查窄屏和宽屏布局、两种主题、减少动态效果、弹窗焦点恢复、作品直链、演示播放和 PDF 下载。推送至 `main` 后，GitHub Actions 根据 `.github/workflows/deploy.yml` 构建并将 `dist/` 部署至 GitHub Pages。
