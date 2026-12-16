# GitHub Pages 发布步骤

## 1. 上传仓库内容

把压缩包解压后，直接将其中的 `.github/`、`site/`、`tools/`、`docs/`、`README.md`、`package.json`、`.gitignore` 等提交至仓库根目录。

不要只上传ZIP文件，也不要在根目录外再套一层目录。Windows文件管理器若没有显示 `.github` 等目录，请先显示隐藏项目再确认。

已有其他用途的仓库，先将这套网站放入单独分支或新仓库，避免覆盖同名文件；本包没有执行推送。

## 2. 设置 Pages

进入仓库 `Settings → Pages`，在 `Build and deployment` 的 `Source` 中选择 **GitHub Actions**。

工作流默认监听 `main`。如果仓库使用 `master` 或其他分支，先修改 `.github/workflows/deploy-pages.yml` 中的分支名称。

## 3. 首次运行

打开 `Actions`，找到“发布课程网站到 GitHub Pages”，点击 `Run workflow`，选择正确分支后运行。之后每次向该分支推送都会自动发布。

工作流会执行：

1. 读取 `site/course-content/` 并生成课程资源清单。
2. 检查任务页、页面链接、资料链接和文件大小。
3. 将网站复制到 `_site/`。
4. 仅将 `_site/` 发布到 Pages，不公开仓库中的维护工具与文档。

## 4. 查看地址

发布完成后，地址位于 `Settings → Pages` 和 Actions 的 `github-pages` 环境。

- 项目仓库通常是 `https://用户名.github.io/仓库名/`。
- 名为 `用户名.github.io` 的个人站点仓库通常是 `https://用户名.github.io/`。

网站会从 `site/index.html` 发布为网站根目录的 `index.html`，访问地址不需要加 `/site/`。站内相对路径兼容仓库名子目录。

## 常见检查

- 没触发：确认推送的分支和工作流中配置一致。
- Pages尚未启用：先在 `Settings → Pages` 选择GitHub Actions。
- 构建失败：查看Actions日志。工具会指出缺失链接、资料文件或过大的文件。
- 资料没出现：确认文件放在对应任务的教学环节目录，而不是直接放在项目根目录。
- 本地预览需要先同步：运行根目录“同步课程资源.cmd”。
- 文件名区分大小写：保持文件、链接名称一致。
- 仓库受组织权限或套餐限制：以该仓库的Pages设置和Actions日志为准。
