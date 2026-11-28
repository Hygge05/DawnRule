# Hibiya / Narrative Engine 3.1.0 工程修复报告

审查基准为 `main@f03022db71b82e0308adbbe245cc1fdd54eac8ee`，本地完整克隆取得 50 个可达提交，`git fsck --full --strict` 通过。工作分支为 `fix/narrative-engine-stability`。本文记录 2026-11-28 的验证。合并由项目所有者决定。[修复 PR](https://github.com/Hygge05/Hibiya-Floating-Panel/pull/1)

## 逐项追踪

下表的 app 指 `preview-v2/app.js`，HTML 指 `preview-v2/index.html`。提交均可在本分支直接检出。测试环境与命令见后表。

| 问题 | 状态 | 修改文件与处理 | 修复提交 | 验证方法及实测结果 | 剩余边界 |
|---|---|---|---|---|---|
| P0-01 | 已验证 | app 在同源 Web Lock 中比较读取的原文，再写入剧情树、普通档与世界目录 | c59e190、31d9a83、04914f4 | Chromium 同源双页分别记录，晚写提示冲突；重开保留 A。普通档与自定义世界目录也拒绝旧页写入 | 不支持 Web Locks 的环境仅保留会话。更新前已打开的旧客户端应刷新 |
| P0-02 | 已验证 | app 区分缺失与读取、解析、校验异常，锁定异常键，提供原文下载 | c59e190、04914f4 | 坏节点后记录，比较持久化原文和下载字节；模拟读取抛错后再次比较，均相同 | 浏览器拒绝读取时必须先恢复访问；部分损坏需从副本人工恢复 |
| P1-01 | 已验证 | app 在临时对象检查时钟、地点、人物集合、数值、比赛及相关数组，固定身份从内容包重建 | c59e190 | Chromium 加载缺地点、重复人物、非法选项、不完整比赛后状态相同；由 2690fbe1 原页面实际保存的 2.1 样本恢复至 16:35 | 旧版兼容依据为实测样本 |
| P1-02 | 已验证 | app 将普通档关联到节点 ID、创建标识和快照指纹，首次使用、刷新、重置和载入时重建来源，支持独立根 | c59e190 | 普通档载入较早节点后再保存，父节点回到 n2；快速回归验证回溯保护、兄弟分支及重载 | 旧档即使状态与某个节点相同，也从独立起点继续 |
| P1-03 | 已验证 | app 先检查容量并构造新状态，用同一次同步提交记录节点和世界。持久化失败在生成页提示 | c59e190、04914f4 | 39→40 成功一次；40 个节点时状态及待审结果保留；注入配额失败只增加一个会话节点 | 保存失败时关闭标签会丢失内存改动，可在剧情面板导出 |
| P1-04 | 已验证 | app 按世界保存实验草稿、冻结状态和结果。导出只含模型、设置、判定与耗时 | 5958e71、04914f4 | 双世界切换和切回恢复草稿；另一 NPC 的私有标记未出现在 A/B 提示或导出，导出也省略行动与原始提示 | 人工输入到模型名称等导出字段的内容仍由使用者决定 |
| P1-05 | 已验证 | .github/workflows/preview-checks.yml、tests/package*.json 固定 Ubuntu 24.04 和 Playwright 1.65.1 | 31d9a83 | 无缓存 Actions runner 安装 Chromium 并完成真实浏览器任务。Windows 也独立安装通过 | 软件源和浏览器版本须随维护更新 |
| P1-06 | 已验证 | app 共用 A/B 和生成上下文，人物身份仅一份，按字符和序列化 UTF-8 字节预算裁剪较早剧情 | 5958e71 | 20 人、每人 1200 字的合法世界两类提示均低于 60000 字符和 245000 请求预留字节预算 | 必需事实本身超限会提示缩短档案；供应商有各自 token 限制 |
| P1-07 | 已验证 | app 校验存档与节点快照，选项用 DOM 文本和 dataset 构建，样式数值限定为合法关系值 | c59e190、31d9a83 | 带引号、尖括号的非法按钮键由真实加载入口拒绝，现有状态保留；旧档正常恢复 | 覆盖当前有效路径，新增视图需持续复核 |
| P2-01 | 已验证 | app 跟踪行动编辑版本，修改草稿即撤销旧提案，请求返回时复核行动 | 5958e71、31d9a83 | Chromium 待审中编辑保留新输入；延迟模拟请求期间编辑也拒绝旧输出 | 取消不保证终止上游计费 |
| P2-02 | 已验证 | engine/core.js、engine/README.md、app 为会话变更与恢复推进修订，保留可选 expectedState 参数 | 5958e71、31d9a83、04914f4 | 外部示例恢复相同值后旧修订被拒，重复提交也被拒；浏览器在途状态变化丢弃 | revision 是会话本地令牌，自行构造旧 JSON 指纹的宿主需改取 revision() |
| P2-03 | 已验证 | app 每次从独立 Neo Tokyo 初始状态产生固定样本 | 5958e71 | 两个世界均得到 11/11；活动世界存满 80 条事实仍生成全部样本 | 此分数只描述固定规则 |
| P2-04 | 已验证 | app 暂停不可见 Viewer，离线、切换世界及重试使任务失效并销毁 Viewer；超时返回的资源可释放 | 3f76d5b、04914f4 | 真实东京建筑 tileLoad、离开暂停、返回恢复、离线销毁、重试及切世界销毁通过 | 真机峰值 GPU 内存未测 |
| P2-05 | 已验证 | model-lab/server.py、tests/test-bridge.cjs、bridge-startup.cjs 由操作系统分配端口并核对 PID | 5958e71、31d9a83 | 默认端口占用、无效解释器、子进程提前退出均按预期处理；2 个启动测试通过 | 依赖可用本地回环接口 |
| P2-06 | 自动检查已验证，强制门禁待所有者配置 | workflow 对 PR、push、手动运行执行归档与程序验证，摘要记录检出 SHA | 31d9a83 | 本分支 push 和 PR 均实际完成；管理员设置查询显示 main 未受保护，无生效分支规则 | Pages 从 main 根目录发布。管理员需为 main 启用 required status check `regression` 并限制绕过 |
| P2-07 | 已验证 | HTML、app 为抽屉加对话框名称、展开状态、背景 inert、焦点循环和恢复 | 3f76d5b | 390px 与桌面 Chromium 的 Q、Tab、Shift+Tab、Escape、恢复到入口均通过 | 实体读屏设备未测 |
| P2-08 | 已验证 | HTML、app 给固定 Cesium 脚本和样式加 SHA-384，公开 CSP 限制脚本、Worker 和数据来源 | 3f76d5b、31d9a83 | 改写的脚本被 SRI 拒载；本地密钥页零外部地图请求；准入实际瓦片域后真实地图通过 | 外部服务和引擎内部依赖仍依赖供应方维护 |
| P2-09 | 已验证 | app 依据世界选择傍晚场景，保留日比谷措辞 | 3f76d5b | 日比谷、Neo Tokyo 和自定义世界实际点击推进至傍晚，校园措辞仅出现在日比谷 | 自定义包自带文案由作者负责 |
| P2-10 | 已验证 | server.py、model-lab/README.md 用双槽信号量限制上游，繁忙返回 429，异常和断连后归还 | 5958e71、31d9a83 | 回环 HTTP 模拟同时占用两槽、断开客户端、拒绝第三个请求、上游结束后再成功 | 上游超时是网络操作超时，取消后的真实账单未测 |
| P2-11 | 清单已完成，权利凭据待所有者核实 | docs/resource-sources.md 分列地图、软件、项目内容、14 个历史包及配套文件 | 3f76d5b | 清单对照 archive/index.json 和 companions；归档逐字节校验通过 | 历史文件逐项许可及商业再利用范围需权利人确认 |
| P3-01 | 已验证 | app 收敛 renderAll、setSection、runTests、modelApply；脚本末尾统一绑定 | c59e190、31d9a83、04914f4 | 页面实际事件、完整引导、模型单次提交、分支回溯、外部 SDK 均通过 | 仍保留部分较早的非入口辅助函数 |
| P3-02 | 已验证 | app 根据活动面板派发渲染，赛事列表最多显示最近 50 项，完整历史参与统计与存档 | 31d9a83、04914f4 | 在 Stage 推进时钟时隐藏路线列表的 DOM 修改数为 0，进入地图后列表有数据 | 未做真机帧率或长赛季压力基准 |
| P3-03 | 已验证 | CHANGELOG、README、docs/preview-workflow.md、tests/README.md 补记真实提交和验收命令 | 31d9a83 | 与 587c07f、1eb04c4、f03022d 及实际 CI 步骤核对 | 合并后的 Pages 部署须由所有者核对 |
| P3-04 | 已验证 | tests/browser-*.cjs、provider-mocks.py、fixtures/legacy-2.1.json 补充浏览器和协议测试 | 31d9a83、04914f4，及本报告所在发布提交 | 浏览器点击、双页、存档故障、容量、隐私与延迟返回通过；五提供商 HTTP mock 通过 | 测试没有使用真实商业密钥，详细语义质量未测 |

## 最终测试记录

Windows，Node 24.20.0，Python 3.11.9，Playwright 1.65.1，Chromium Headless Shell 159.0.8154.6。功能候选 `04914f4283a05cbe1b0ae8b09a3f6f8e1c98dd0d` 在独立干净检出运行下列命令。发布测试随后加入延迟返回、隐藏面板与三世界傍晚操作，并在本地真实 Chromium 通过。远端 Ubuntu 24.04 使用 Node 24 和 Python 3.12。[候选 push 检查](https://github.com/Hygge05/Hibiya-Floating-Panel/actions/runs/46116235742) · [候选 PR 检查](https://github.com/Hygge05/Hibiya-Floating-Panel/actions/runs/46116239501)

| 命令 | 退出码 | 实测范围 |
|---|---:|---|
| node tests/preview-narrative.cjs | 0 | 15 组、72 项内置断言、18 项集成检查 |
| node examples/engine-demo.cjs | 0 | 外部 API、状态副本、授权提交与旧修订拒绝 |
| python -m py_compile model-lab/server.py | 0 | Python 语法 |
| python tests/verify.py | 0 | 14 个历史 ZIP、112 个原文件、28 个 JS 语法、57 个 JSON |
| python tests/provider-mocks.py | 0 | 3 个 unittest 方法，包括 5 提供商协议、错误响应、并发及断连 |
| node tests/bridge-startup.cjs | 0 | 2 个启动测试，覆盖端口占用、启动错误与提前退出 |
| node tests/browser-smoke.cjs | 0 | 六步引导、语言、生成与节点、11/11 规则、双页、读档原子性、旧档、容量、隔离及预算 |
| node tests/browser-runtime.cjs | 0 | 本地公开子路径下的网络失败、SRI、390px 和桌面键盘操作 |
| node tests/browser-runtime.cjs --live-map | 0 | 本地公开子路径访问真实上游，收到建筑瓦片并验证 Viewer 暂停、恢复、销毁、重试和切世界 |

浏览器脚本按失败即退出记录，没有汇总断言总数。第一次 Windows 默认换行转换导致历史字节校验失败；按 Git 原始字节检出后复测通过，.gitattributes 指定历史目录按原文检出。公开地图初测遭 CSP 拦截实际瓦片域，加入精确域后复测通过。20 人测试夹具最初引用了已替换人物的待办，校验器按预期拒绝；修正夹具并复测通过。最终候选上述命令失败数为 0。

## 所有者验收

1. 在 PR 核对最终 HEAD 对应的 regression 运行，区分 push 的 HEAD 与 PR 测试合并提交。检查通过后由所有者选择合并。
2. 若要强制拦截失败合并，在 Settings → Rules → Rulesets 为 main 建立激活的分支规则，要求 PR、最新提交通过 regression 并审查绕过权限。当前 Pages 使用 main 根目录的分支源。合并后核对部署 SHA，再验证公开 URL。
3. 实际供应商账户、计费与生成质量、第三方历史资料许可、移动真机与读屏需另行验证。素材依据见 [来源清单](resource-sources.md)。
## 合并前复核：P2-12

独立复核在 02baadf0 发现，Benchmark Lab 已按世界隔离，但 Model Lab 审核日志、Consistency Lab 输入和 Character Studio 未保存的输入仍可跨世界显示。修复提交 `9dc5a5e`、`819ebf4` 将临时工作台数据按世界 ID 保留在页面会话内，返回原世界恢复草稿；待审提案不会恢复，人物选择项依据当前世界重建。延迟文件导入通过切换序号拒绝过期结果。人物渲染读取状态副本，避免改变存档。新增 Chromium 回归场景（`eeaddae`）检查两个世界往返、人物选择、私有默认值、日志与校验报告、编辑器及待审提案。原有模拟回归 15 组、72 项断言、18 项集成检查及额外 14 项模拟检查通过；真实浏览器结果以最终提交 CI 为准。草稿仅在页面会话存活，刷新不保证保留；已保存的世界数据不受影响。真实账户与第三方素材许可及管理员门禁仍按原报告处理。
