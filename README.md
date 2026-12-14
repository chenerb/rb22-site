# 维斯塔潘车手主页与 RB22 赛车工程 LAB

**简体中文** · [English](README.en.md)

[打开车手主页](https://chenerb.github.io/rb22-site/) · [进入赛车工程 LAB](https://chenerb.github.io/rb22-site/lab.html)

主页收录了马克斯·维斯塔潘的生涯节点。进入 LAB 后，可以拖动旋转 Three.js 赛车模型，用滑块控制拆解进度，或点选部件近看细节。自动巡览会按编号展示十个部件，支持暂停和继续。主页和 LAB 共用中英文偏好。

## 本地运行

安装 Python 3 后，在仓库根目录运行以下命令。网页、模型代码和 Three.js 依赖均已随仓库存放在 `dist/` 中，可以直接预览。

```sh
python3 -m http.server 8226 --bind 127.0.0.1 --directory dist
```

如果已安装 npm 和 Python 3，也可以运行 `npm start` 启动同一个服务。

打开[本地主页](http://127.0.0.1:8226/)或[本地 LAB](http://127.0.0.1:8226/lab.html)。修改 `dist/` 中的文件后刷新浏览器即可查看效果。在终端按 `Ctrl+C` 停止服务。

## 推送到 main 并自动部署

1. 开始修改前，在仓库根目录切换到 `main` 并同步远端。

   ```sh
   git switch main
   git pull --ff-only origin main
   ```

2. 完成修改并在本地预览后，检查变更，暂存本次要发布的文件。例如，修改 LAB 页面后可以这样提交：

   ```sh
   git status --short
   git add dist/lab.html
   git diff --cached
   git commit -m "更新 LAB 页面"
   git push origin main
   ```

3. 每次推送到 `main` 都会触发 [Publish RB22 to Pages 工作流](.github/workflows/pages.yml)。它会检查首页和 LAB 入口、校验 JavaScript 语法，然后将 `dist/` 发布到 GitHub Pages。可以在 [Actions 运行记录](https://github.com/chenerb/rb22-site/actions/workflows/pages.yml) 查看打包和部署结果。

部署成功后，[线上版本信息](https://chenerb.github.io/rb22-site/release.json) 中的 `source_commit` 应与此次推送的提交号一致，可用 `git rev-parse HEAD` 查看本地提交号。
