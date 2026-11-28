# 校验

环境：Python 3、Node.js。仓库根目录运行：

```sh
python tests/verify.py
```

检查范围：原包 SHA-256、ZIP CRC、目录内原文件字节一致性、文件清单、JavaScript 语法及 JSON 可解析性。命令把本次统计、错误和退出状态写到标准输出。不包括真实酒馆的宿主 API、网络地图、模型生成、存档迁移及运行时交互测试。

安装后建议使用独立聊天副本检查：悬浮球打开与拖动；MVU 读取；切换聊天隔离；地图路线及确认移动；篮球开始、编辑、终场、赛后确认；自动攻略及取消；女主视角返回；手动时间与自动结算；待办增删及历史；后期档案保存/重置/删除以及每轮提示注入。

## 独立网页回归检查

Node.js 18+，在仓库根目录执行：

```sh
node tests/preview-narrative.cjs
node examples/engine-demo.cjs
```

脚本加载 `engine/core.js` 与 `preview-v2/app.js`，使用模拟 DOM 和浏览器存储执行内置测试，并额外检查分支创建、回溯前快照、存储重载、世界隔离和确认生成后的自动记录。3.0 的结果为 15 组、72 项断言及 18 项集成检查通过。新增覆盖人物知情与日程、一致性声明、固定样本和独立引导演示。外部 Node 示例另外检查会话 API。脚本失败时返回非零退出码。

这不是实际浏览器测试，也不调用外部地图或语言模型服务。页面视觉和真实网络请求需另外验收。变更记录见 [CHANGELOG](../CHANGELOG.md)，维护步骤见 [工作流](../docs/preview-workflow.md)。


## 浏览器和服务回归

在仓库根目录运行，CI 使用 Ubuntu 24.04、Node 24 和 Python 3.12。

```sh
npm ci --prefix tests --ignore-scripts
npm exec --prefix tests -- playwright install --only-shell chromium
python -m py_compile model-lab/server.py
python tests/provider-mocks.py
node tests/bridge-startup.cjs
node tests/browser-smoke.cjs
node tests/browser-runtime.cjs
```

Linux 首次安装 Chromium 时可加 `--with-deps`。依赖锁文件固定 Playwright 1.65.1。Windows 默认调用 `python`，其他平台默认调用 `python3`，可通过环境变量 `PYTHON` 指定解释器。测试由系统分配回环端口，核对服务返回的 PID 和刚启动的子进程。启动失败或提前退出会产生非零退出状态。

冒烟测试通过真实页面控件检查六步演示、语言和世界切换、待审生成、自动剧情节点与固定规则样本。服务测试通过回环 HTTP 检查五种提供商的协议和错误响应。测试只使用模拟密钥。真实提供商账户、计费和生成质量由使用者另行验证。服务用例还模拟两个并发调用、客户端断连、忙碌响应和槽位释放。

公开子路径测试在真实浏览器中检查无网回退、SRI、390px 布局和抽屉键盘操作。在可联网的开发机执行 `node tests/browser-runtime.cjs --live-map` 可验证真实建筑瓦片、Viewer 暂停、返回、离线释放、重试和跨世界释放。

旧版安装器存在 TLS 证书校验问题；测试锁文件固定在修复后发布的版本。升级时检查锁文件和 `npm audit --prefix tests`。[安装器安全公告](https://github.com/SocketDev/security-research/security/advisories/GHSA-qxm8-4v54-964r)

GitHub Actions 对 push、pull_request 和手动运行执行归档检查、模拟回归、外部引擎示例、服务测试及真实浏览器检查。对照任务摘要中的实际 checkout SHA 阅读结果。Pages 部署有独立的状态。管理员可在 main 的分支规则中要求 `regression` 成功、限制绕过，并核对测试 SHA 与待发布提交。分支源 Pages 应只发布经过门禁的 main 提交。
