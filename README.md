# 森木 Senmu

用 Astro 和 TypeScript 构建的个人站点。文章、周记和日报都在构建时生成静态页面，搜索在浏览器中进行。首页的三篇精选和 AI 栏目的外部选读在 `src/lib/data.ts` 中维护。

## 本地预览

使用 Node.js 24 和 pnpm 11.25.0。项目已附带锁文件。

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run dev
```

项目中如果已有 `dist/`，可以直接运行 `node scripts/serve.mjs`，在浏览器打开 http://127.0.0.1:4321/ 。这个预览脚本只提供构建好的静态文件。可通过 `PORT` 修改端口。

## 写作与旧站迁移

- 原文来自 [旧站快照](https://github.com/senmu98/senmu98.github.io/tree/511ad92937fc844113f3cd62e4b0a5a044f527c8)。41 份正文 Markdown 保留在 `src/writing/`，旧首页配置和 VuePress 导航存放在 `archive/`。原有 11 个公共资源都在 `public/`，4 张新增的插画在 `public/art/`。
- 32 篇技术内容、8 篇周记和旧版个人介绍保留原目录及大小写。构建额外生成 41 个同路径的 `.html` 页面。域名和站点根路径由部署目标决定，站内兼容页无法控制旧的域名。
- `docs/deeply/serverless.md` 和 `docs/interview/otherInfo.md` 原文未标日期，分别按首次提交日 2025-03-15 和 2025-03-16 排序。第三篇 TypeScript 练习标题与第二篇相同，页面使用带题目名的标题以便区分。旧版 TypeScript 翻译保留两张语雀外链图片。
- 新增笔记放在 `src/writing/docs/` 下。周记放在 `src/writing/records/weekly/年份/` 下。文件名会用在网址中，建议用小写英文和连字符。文件开头写明标题和日期。

```md
---
title: 你的文章标题
date: 2026-01-01
---

## 小标题

正文
```

## 导入日报

先在独立目录生成并审核日报。以下命令的最后一个参数是对应的产物目录，可替换成实际路径。

```sh
pnpm run import papers ../hf-daily-papers/daily
pnpm run import news ../senmu-skills/senmu-ai-daily/output/ai-daily
pnpm run build
pnpm run test
```

- 论文导入 `YYYY-MM-DD.md`，保留章节、原文链接和折叠归档。资讯导入 `YYYY-MM-DD_community_brief.txt`，保留标题、导读、分组和追问引用。目录只扫描第一层。
- 若同目录有已审核的 `YYYY-MM-DD_public.json`，可在资讯导入命令后加 `--metadata`。核对日期、编号、标题与链接后，只提取已收录条目的来源和主题到 `YYYY-MM-DD_labels.json`，用于来源筛选、详情和搜索。默认只读简报，不复制原始 JSON、缓存或 HTML 工作台。
- `/papers/` 展示最新一期及按日归档，`/papers/YYYY-MM-DD/` 是固定链接。按优先读、值得一看、其余归档分组，可搜索标题、方向和 arXiv 编号，筛选附代码的论文。条目保留阅读依据和原文提供的笔记。格式不匹配时，仍以经过清理的 Markdown 展示。
- `/news/` 展示最新一期及按日归档，`/news/YYYY-MM-DD/` 是每一期的固定链接。筛选和待读限本期，书签保存在当前浏览器。优先读条目可展开分析和实验，追问可跳回对应条目。
- 资讯排版依据公开简报的标题和 `[N001]` 等编号解析。旧格式或缺少依据时回退到完整文本，不需要导入 JSON、HTML 或私人笔记。
- 文件导入到 `imports/papers/` 或 `imports/news/`。重复导入会跳过已有文件，如需更新同名日报可追加 `--replace`。替换时按原文链接沿用上一版资讯编号，冲突时分配新编号并同步追问引用，以免待读指向其他文章。构建后进入对应栏目、时间归档、站内搜索和 RSS。
- AI 栏目还有直接链接到作者原文的论文和工程实践选读。选读与日报分开，初始版本没有样例日报。日报采集和导入由站点维护者单独运行。
- 原 Skill 的 API 配置和署名独立于站点。生成前请核对模型服务的地址，当前论文脚本未指定地址时默认使用 DeepSeek。资讯简报里的作者点评会按原文保留。

## 部署

```sh
pnpm run check
pnpm run build
pnpm run test
```

正式地址为 [森木 Senmu](https://senmu98.github.io/)。主分支使用 Astro，保留原有文章路径和历史提交。站点仅发布 dist 目录。

主分支推送与手动运行 Publish Senmu 工作流会执行类型检查、构建和链接检查，再通过 GitHub Pages 发布。工作流使用 Pages 提供的实际地址。仓库的 Pages 发布来源保持为 GitHub Actions。gh-pages 分支保留的是旧版博客。参见 [GitHub Pages 发布来源](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

在 PowerShell 中按站点根路径构建和预览。

```powershell
$env:SITE_URL = 'https://senmu98.github.io/'
pnpm run build
pnpm run test
node scripts/serve.mjs
```

预览地址为 http://127.0.0.1:4321/ 。不设置 SITE_URL 时，本地使用根路径预览。字体和图标来自 Newsreader、Noto Serif SC 与 Lucide，对应许可见 public/licenses。
