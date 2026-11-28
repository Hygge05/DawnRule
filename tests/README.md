# 校验

环境：Python 3、Node.js。仓库根目录运行：

```sh
python tests/verify.py
```

检查范围：原包 SHA-256、ZIP CRC、目录内原文件字节一致性、文件清单、JavaScript 语法及 JSON 可解析性。`results.json` 保存本次实际静态检查结果。不包括真实酒馆的宿主 API、网络地图、模型生成、存档迁移及运行时交互测试。

安装后建议使用独立聊天副本检查：悬浮球打开与拖动；MVU 读取；切换聊天隔离；地图路线及确认移动；篮球开始、编辑、终场、赛后确认；自动攻略及取消；女主视角返回；手动时间与自动结算；待办增删及历史；后期档案保存/重置/删除以及每轮提示注入。

## 独立网页回归检查

Node.js 18+，在仓库根目录执行：

```sh
node tests/preview-narrative.cjs
node examples/engine-demo.cjs
```

脚本加载 `engine/core.js` 与 `preview-v2/app.js`，使用模拟 DOM 和浏览器存储执行内置测试，并额外检查分支创建、回溯前快照、存储重载、世界隔离和确认生成后的自动记录。3.0 的结果为 15 组、72 项断言及 18 项集成检查通过。新增覆盖人物知情与日程、一致性声明、固定样本和独立引导演示。外部 Node 示例另外检查会话 API。脚本失败时返回非零退出码。

这不是实际浏览器测试，也不调用外部地图或语言模型服务。页面视觉和真实网络请求需另外验收。变更记录见 [CHANGELOG](../CHANGELOG.md)，维护步骤见 [工作流](../docs/preview-workflow.md)。

## 浏览器冒烟测试

在本机安装 Playwright 与 Chromium 后运行：

```sh
npm install --no-save --package-lock=false playwright@1.51.1
npx playwright install chromium
node tests/browser-smoke.cjs
```

脚本启动本地 Python 服务（默认端口 8765），验证六步引导、中英文切换、世界切换、固定示例生成审核、自动节点及规则样本。Windows 可通过环境变量 `PYTHON` 指定 Python 命令。该测试不请求真实模型或远程瓦片。GitHub Actions 的 `Preview checks` 工作流执行回归、引擎示例、Python 语法及浏览器冒烟；是否通过以 Actions 实际结果为准。
