# ESCOOP · 协力站位表

按公司、组合、成员与站位筛选歌曲的静态网页。
默认按公司、组合顺序展示全部歌曲，多选条件采用 AND，RESET 清除全部选择。

## 本地预览

Windows 上双击项目根目录的 `preview.bat`，即可导入 `data/source/maintenance.xlsx` 与 `song_placements.csv` 并生成网页数据、启动本地预览并自动打开浏览器。保持该窗口运行，结束时按 Ctrl+C 或关闭窗口。修改后先保存工作簿与展示顺序表，关闭之前的预览窗口再双击一次即可。生成失败时会保留错误信息，不会继续启动页面。

此文件直接使用项目已安装的 Vite，无需全局 npm；首次安装依赖仍需运行 `npm ci`。本地预览不会提交或发布到 GitHub。

启动器会依次寻找 PATH、标准安装目录、本机 Codex 运行环境中的 Node.js，所以无需把 Codex 的 Node.js 加入系统 PATH。批处理提示使用英文，以兼容 Windows 的不同控制台编码；网页仍显示中文。

Python 会优先使用本机 MSYS2 的 Python，再寻找 PATH 中可运行的 Python 3.10 或更新版本，并跳过 Windows Store 占位快捷方式。启动时会显示实际使用的 Python 路径；数据生成失败会显示退出码，不会继续启动网页服务。

也可以在终端中手动运行：

```powershell
npm ci
python scripts/prepare_data.py
npm run dev
```

打开 http://127.0.0.1:4175。前端使用 React + TypeScript + Vite，样式采用 CSS Modules。页面使用 Noto Sans JP，字体通过 Google Fonts 加载。

当前 Codex 环境若没有全局 npm，可用 `node .tools/package/bin/npm-cli.js` 替代命令中的 `npm`；`.tools` 仅为本机工具，不提交到仓库。

## 更新与验证

只维护 `data/source/maintenance.xlsx` 和 `data/source/song_placements.csv`。工作簿的「歌曲」页一行一首，新歌 ID 可留空自动生成；展示顺序表也可留空 ID、填写准确歌名，导入成功后同时回填。已有 ID 始终保留。保存并关闭 Excel 后再导入。共用资料在独立工作表维护；其余 CSV 和 display.json 自动生成，不再直接编辑。填写方法见 [数据维护说明](../data/source/README.md)。导入使用 Python 标准库，无需 pip 安装依赖。

保存后执行：

```powershell
python scripts/import_maintenance.py
python scripts/prepare_data.py --check
python -m unittest discover -s tests -p 'test_*.py'
node --test tests/*.test.mjs
npm run build
node scripts/build-site.mjs
```

网页入口是 `index.html`，组件位于 `src/App.tsx`，样式位于 `src/App.module.css`。`npm run build` 先检查工作簿、CSV 与网站 JSON 同步并校验 TypeScript，再输出 `dist`，可通过 `npm run preview` 预览。Vite 使用相对基础路径，兼容 GitHub 用户主页和仓库子路径。

GitHub Pages 目标地址为 `https://peppercoriander.github.io/escoop/`，仓库为 `peppercoriander/escoop`。在仓库 Settings → Pages 中选择 GitHub Actions，提交到 `main` 后由 `.github/workflows/pages.yml` 自动校验、测试、构建并发布；也可在 Actions 中手动运行工作流。修改工作簿或展示顺序表后请先运行上面的导入命令，再提交维护源及生成结果。

工作流分为 `build` 和 `deploy`：前者校验、测试、构建并上传 `github-pages` 产物，后者等待前者成功，再确认本次上传的产物 ID 已出现在当前运行的产物列表中后发布。产物保留 7 天；列表暂时不可见时每 5 秒查询一次，最多 12 次，超时明确报错。此检查缓解上传后的可见性延迟，但不能保证 GitHub 内部部署服务同时恢复。

如果出现 `No artifacts named "github-pages"`，先检查同一次运行的上传步骤和底部 Artifacts。上传成功且产物仍在时可以重跑；产物已过期或缺失时选择 **Re-run all jobs**，重新构建上传。修改工作流后应 push 新提交或在最新分支上选择 **Run workflow**；重跑旧记录不会使用刚修改的工作流。`punycode` 的弃用警告本身不是这个错误的原因。

`sites/escoop/dist` 是独立的 Sites 私有发布副本，`sites/escoop/.openai/hosting.json` 保存该私有站点身份；该目录不加入 GitHub 仓库。

## 操作方式

- 各组合歌单按 `data/source/song_placements.csv` 的独立序号显示。合作曲可以在多个分区出现；选择公司／组合只显示相应分区，结果计数按唯一歌曲统计。
- 点击公司图标筛选公司；点击组合图标直接筛选对应歌单，同时显示成员，再次点击取消该组合筛选。
- 选择成员时自动清除公司和组合条件，只按成员筛选；站位筛选仍独立叠加。切回公司或组合时清除成员条件。
- 成员与站位支持 AND 多选；具体成员筛选排除所有含通用数字站位的歌曲，仅匹配已录入固定人物。
- 取消公司或组合时，成员菜单同步更新；取消最后一项后清空。选择成员导致公司／组合条件自动清除时，保留当前成员菜单供继续多选。
- 手机可收起整个筛选区，已选条件与 RESET 仍可见。
- RESET 悬浮在右上角，可拖动改变位置。拖动不重置，点击松开后清除所有筛选并将页面回到左上角；刷新页面恢复按钮初始位置。
- 结果表格随整页纵横向滚动，不创建内嵌滚动窗口；窄屏按站位信息、歌曲名与 1–5 号位的宽度等比缩放，默认完整显示到第 5 号位，6–10 号位通过整页横向滑动查看。窗口调整或手机横竖屏切换时自动更新比例，宽屏最大恢复原尺寸；标题、结果数量和筛选区不参与表格缩放。
- 站位信息与歌曲名列按当前结果的单行内容测宽，成员十列各保留完整基准宽度，再按前两列加 1–5 号位计算整表缩放。使用 `transform: scale()` 同时缩放文字和网格，外层按缩放后的尺寸占位；不从已缩放的容器反推列宽，也不使用 CSS `zoom`，避免手机端文字与单元格缩放不一致。表头与歌曲名的固定偏移按相同比例换算，并兼容手机可视视口的横向移动。
- 按钮和表格字号比初版增大约 25%，外边距、内边距与间隙缩小约 20%。
- 公司／组合按钮再缩至原来的 80%；窄屏时统一按比例继续缩小，保持同样的五行布局，不换行。站位按钮仍可换行。
- 歌曲表格的基准字号不变，窄屏随整表等比缩小；单元格上下内边距进一步缩小 80%，取消固定数据行高。
- RESET 改为灰蓝底白字。已移除品牌页头、宣传文案、页脚、独立收录数量、颜色图例及表格说明。

## 更新日志

维护根目录 `update.md`。文件顶部用 `---` 包住 YAML 配置，`brief` 专门控制首页更新提示；配置不会显示在日志页。例如：

```md
---
brief: "20261122心兔巡演"
---

## 2026-11-22

- 在这里填写实际更新内容。
```

日志正文使用二级标题，最新条目放在最上方；标题使用纯文本。标题下可添加 Markdown 段落、列表、加粗和链接。`brief` 建议写为带引号的单行字符串；没有配置、留空或格式无效时，首页回退到第一条二级标题，两者都没有时显示「(更新日志)」。

首页标题下方左对齐显示「(上次更新：brief 内容)」，字号为主标题的一半。点击进入 `#updates` 更新日志页，可刷新、直接打开或通过浏览器前进／后退访问，兼容 GitHub Pages 仓库子路径。点击「返回歌曲一览」保留当前筛选条件。

`update.md` 由 Vite 在构建时读取并打包，修改后本地开发预览自动更新；线上生效仍需重新构建、发布。它是更新日志的唯一维护文件，不需要修改 React 代码，也不影响工作簿导入流程。

## 颜色与数据

- 歌曲和成员颜色分别取组合、人物配置；合作曲保留等分底色。
- 在 `data/source/maintenance.xlsx`「歌曲」页填写实装日期（Excel 日期或 YYYY-MM-DD / YYYY/MM/DD 文本，生成时统一为 YYYY-MM-DD）。按日本时间，空白／未来日期的固定成员格显示白底成员色文字，实装当天及之后显示成员色底白字。已发布日期跨天自动生效；修改工作簿后仍需导入、构建并发布。
- Other 默认使用 `#004D99`。特殊歌曲底色在工作簿「歌曲」页的「特殊底色」列维护，自动生成 display.json 中的配置。
- 站位信息白底，数字按次数规则着色，不再显示图例。
- 未录入的组合显示「待录入」，明确没有的显示「无」。人物空格与自由站位保持独立语义。

数据接口详见 [data/WEBSITE_DATA.md](../data/WEBSITE_DATA.md)，目录职责见 [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md)。本文中的命令均从项目根目录执行。
