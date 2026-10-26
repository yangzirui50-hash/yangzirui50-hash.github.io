# Zane Yang — Portfolio

杨梓睿（Zane）的个人作品集网站，用于展示软件项目、视觉实验与公开联系信息。

**Website:** https://yangzirui50-hash.github.io

**Status:** V1 / continuous development

## Features

- Responsive single-page portfolio
- Expandable projects and artwork gallery
- Project structure visualizations and status labels
- Filterable, progressively disclosed skills after six items
- Scroll-aware navigation and reading progress
- Accessible mobile menu and reduced-motion support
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

- `src/data/portfolio.ts`: profile, practice areas, artworks and projects
- `src/data/skills.ts`: skills, categories and progressive disclosure
- `public/images/`: optimized public images

The gallery accepts additional artwork records without a fixed item count. Projects support optional links and different structure visualizations. Skills automatically gain category filters and expand/collapse controls when there are more than six items.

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
