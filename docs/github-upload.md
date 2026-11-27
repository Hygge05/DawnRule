# GitHub 入库

建议为源码建立独立仓库，避免覆盖已存在的 `hibiya-rp-assets` 图库。默认推荐 Private；是否公开、是否包含 companions 原始角色资料由仓库所有者决定。保留历史 ZIP、版本目录和校验清单，使用普通 Git 提交，不补造历史提交日期或作者。

## 浏览器上传

在 GitHub 创建仓库（建议名称 `Hibiya-Floating-Panel`），选择 Private。在空仓库页面使用 uploading an existing file，将解压后的仓库文件与目录上传并提交；不要仅将外层压缩包上传成单一文件，否则 GitHub 无法直接浏览源码和文档。多文件上传若遇到数量限制，使用 GitHub Desktop 或 Git 命令。

## Git 命令

先创建一个不带初始 README 的空仓库，并确认仓库权限。解压外层归档，进入 `Hibiya-Floating-Panel` 目录，再执行：

```sh
git init -b main
git add .
git commit -m "Archive historical Hibiya director panel releases and documentation"
git remote add origin https://github.com/Hygge05/Hibiya-Floating-Panel.git
git push -u origin main
```

远程地址需与实际新仓库一致。Git 首次运行可能要求设置提交者姓名、邮件及通过 Git Credential Manager 登录；不要将访问令牌写入代码或仓库。提交前运行 `python tests/verify.py`。若选择公开仓库，应先审查角色资料、外部图库引用和分发许可。
