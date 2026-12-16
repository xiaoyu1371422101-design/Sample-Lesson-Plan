# AI+新媒体运营课程网站

这是完整的静态课程网站。`site/` 存放网页，GitHub Actions 自动发布；维护文档和工具不会发布成网页。

## 仓库文件怎么放

```text
仓库根目录/
├── .github/
│   └── workflows/
│       └── deploy-pages.yml       # 推送main分支后自动发布
├── site/                         # 网站内容：所有相对链接以这里为根
│   ├── index.html                # 首页
│   ├── 课程图谱.html
│   ├── 岗位能力图谱.html
│   ├── 思政素养.html
│   ├── 学习路径.html
│   ├── 课程资源.html
│   ├── 教学评价.html
│   ├── 资源库.html
│   ├── 任务_1.1.html … 任务_7.4.html
│   ├── _astro/                   # 原站基础样式
│   ├── landing-v4/               # 字体、插图和图谱依赖
│   ├── resources/                # 页面脚本、补充样式和PDF阅读器
│   ├── data/                     # 课程结构及资源清单
│   │   ├── course-outline.json
│   │   ├── course-outline.js
│   │   ├── course-resources.json # 自动生成
│   │   ├── course-resources.js   # 自动生成
│   │   └── resource-meta.json    # 可选：自定义资料标题与预览
│   ├── course-content/           # 后续上传课程资料的位置
│   │   ├── 01/1.1/课前预习/
│   │   ├── 01/1.1/教学设计/
│   │   ├── 01/1.1/教学课件/
│   │   ├── 01/1.1/微课视频/
│   │   ├── 01/1.1/教学案例/
│   │   ├── 01/1.1/课后实训/
│   │   ├── 01/1.1/验收评价/
│   │   ├── 01/1.1/未分类/
│   │   ├── …                     # 7个项目、27个任务，目录已建好
│   │   └── previews/             # Office文件对应的PDF/HTML预览
│   ├── preview/                  # 已保留的旧资料预览
│   ├── uploads/                  # 已保留的旧文件
│   └── .nojekyll
├── tools/
│   ├── sync-resources.cjs        # 根据资料文件夹生成资源清单
│   ├── check-site.cjs            # 检查任务、链接和文件大小
│   ├── build-pages.cjs           # 同步、检查并生成发布目录
│   └── serve.cjs                # 本地预览
├── docs/
│   ├── GitHub发布步骤.md
│   ├── 课程资料维护.md
│   └── 课程资料维护详解.md
├── package.json                 # 便捷命令；没有第三方依赖
├── .gitignore
├── 同步课程资源.cmd
├── 本地预览.cmd
└── README.md
```

**解压后，将本目录内的文件直接放到仓库根目录。** 根目录应能直接看到 `.github`、`site`、`tools` 和 `README.md`。不要只上传压缩包，也不要再套一层“GitHub仓库版”文件夹。

## 首次发布

1. 把这些文件推送到 GitHub 仓库的 `main` 分支。
2. 打开仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
3. 打开 **Actions**，运行“发布课程网站到 GitHub Pages”，或再推送一次提交。
4. 发布成功后，从 **Settings → Pages** 打开网站地址。

普通项目仓库通常发布到 `https://用户名.github.io/仓库名/`。站内使用相对链接，已经验证子目录部署，无需改成绝对路径。

如果默认分支不是 `main`，修改 `.github/workflows/deploy-pages.yml` 中 `branches: [main]`。

## 后续上传课程资料

例如，给“项目1任务1”添加课件：

```text
site/course-content/01/1.1/教学课件/短视频账号定位课件.pptx
```

将文件提交并推送到 `main` 后，GitHub Actions 会**自动同步资源清单并发布**。页面会出现新资料，不需要修改每个任务的 HTML。通过 GitHub 网页端上传文件时，也要进入对应资料文件夹后上传。

本地预览前可以运行 `同步课程资源.cmd`，再运行 `本地预览.cmd`。需要安装 Node.js 20或更新版本；没有 npm 包需要安装。

```sh
npm run sync     # 生成资源清单
npm run check    # 检查页面与资料链接
npm start        # 本地预览
npm run build    # 生成_site/，供发布使用
```

`_site/` 是自动生成的发布副本，不必提交。GitHub构建时生成的资源清单只进入发布副本，不会自动反向提交到你的分支。

## 文件维护原则

- 修改页面文字：编辑 `site/` 下对应的 HTML。
- 修改样式：编辑 `site/resources/` 或 `site/_astro/` 下页面实际引用的CSS。
- 添加学习资料：只需放入 `site/course-content/` 对应目录并推送。
- 更改资料标题或配置PDF预览：编辑 `site/data/resource-meta.json`，然后推送。
- HTML配套素材放进同级 `xxx_files/`，并保持HTML内部相对路径。
- 不要改动或删除字体、图谱、PDF阅读器的依赖文件。
- Office文档可下载；网页内阅读需附加PDF或HTML预览。详见维护说明。
- GitHub普通Git推送不接受达到100MiB的单个文件。大体积视频应压缩，或另用视频/对象存储服务；Git LFS指针也不能直接作为Pages视频使用。

新资源库目录来自最新课程映射表，为7个项目、27个任务。旧示例文件保留，未强行分配到新任务；其他图谱及学习路径维持上一版。详情见 `docs/课程资料维护.md`。
