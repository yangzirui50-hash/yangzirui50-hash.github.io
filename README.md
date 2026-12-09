# ZY Parallax — Zane Yang

杨梓睿（Zane）的个人作品集网站，用于展示软件项目、视觉实验与公开联系信息。

**Website:** https://yangzirui50-hash.github.io

个人站在 Visual Gallery 展出实时生成艺术、三维雕塑和产品界面，在 Selected Projects 收录项目背景与演示。

## Features

- Responsive single-page portfolio
- Site-wide Ion and Solar palettes, with a saved preference shared by the interface, gallery and 3D studio
- Vector Bloom, a field of parametric curves and particles with depth-aware lighting at overlapping folds
- Phase Form, an open metal shell with a gently turning homepage view, pointer-controlled reflections, and a full orbit viewer. Both themes include matched front and side stills for reduced motion and graphics fallback.
- MTG Vault gallery with layered and flat views, keyboard navigation and full-resolution inspection
- ZY Parallax gallery with full-size captures of the Ion Violet and Solar Orange homepages
- Visual Gallery and Selected Projects rotate horizontally every eight seconds while on screen, with manual selection, previous/next and pause controls.
- Project pages for MTG Vault and ZY Parallax share a layout. Dragon Universe has a reserved page for future work.
- Filterable, progressively disclosed skills after six items
- Scroll-aware navigation and reading progress
- Persistent mobile section navigation and reduced-motion support
- Automatic deployment through GitHub Actions

## Stack

React · TypeScript · Vite · GitHub Pages

## Local development

Requires Node.js 20 or later.

```bash
npm install
npm run dev
```

## Quality checks

```bash
npm run lint
npm run build
```

## Update content

- `src/data/portfolio.ts`: profile, artworks and project index
- `src/data/mtg.ts`: shared MTG Vault case details and demo sources
- `src/data/exhibits.ts`: gallery views with captions, alternative text and image dimensions
- `src/components/FluxField.tsx`: Vector Bloom canvas rendering and pointer interaction
- `src/data/skills.ts`: skills, categories and progressive disclosure
- `public/media/`: sculpture renders, glTF model, HDR lighting, demonstration screenshots and project film

The gallery accepts additional artwork records without a fixed item count. Project links can point directly to `#mtg-vault`, `#zy-parallax` or `#dragon-universe`. Skills automatically gain category filters and expand/collapse controls when there are more than six items.

## Project structure

- `src/components/`: shared components and project visuals
- `src/sections/`: page sections
- `src/data/`: editable content
- `src/hooks/`: viewport interactions
- `public/`: static assets
- `.github/workflows/deploy.yml`: Pages deployment

## Publish updates

```bash
git add .
git commit -m "Describe the update"
git push
```

Every push to `main` triggers a new build and deployment through GitHub Actions.

## Owner

- GitHub: [@yangzirui50-hash](https://github.com/yangzirui50-hash)
- School: Chengdu University of Technology
