# 更新记录

## 3.1.0 · Stable Portfolio Release

### 品牌更新 · DawnRule

独立引擎正式采用 DawnRule（创世法则）作为项目品牌。日比谷保留为内置演示世界，历史发布包、世界 ID、存档键、SDK 命名空间与本地桥接协议保持不变。仓库路径迁移前继续使用现有在线地址；本次不改变引擎版本或功能。

基于 3.0.1–3.0.4 修复，验收覆盖公开页真实东京建筑、离线与密钥模式、双页存储、2.1 实际旧档、五提供商回环协议与归档完整性。真实账户、授权凭据和管理员强制规则见 [工程修复报告](docs/engineering-remediation-3.1.md)。


### 合并前补充：工作台草稿隔离（P2-12）

- 世界切换时按 ID 保存本页会话中的行动、校验文本、节点名称、人物编辑草稿和世界编辑器草稿；模型审核日志及校验报告只在所属世界显示。返回原世界可继续编辑，但旧的待审提案必须重新生成。
- 切换时重建人物选择项，未配置世界默认私有记忆。旧的生成正文及隐藏的剧情节点详情被清除，延迟完成的文件导入不能写进另一个世界。
- 人物面板从状态副本读取数据，不因世界切换或渲染而初始化正式存档。原有 15 组、72 项断言、18 项集成检查和新增 14 项会话隔离检查在模拟环境通过。真实 Chromium 增补场景见 `tests/browser-integrity.cjs`，其结果以本次 PR 的 CI 为准。

## 3.0.4 · Engineering

P1-05、P2-05、P2-06、P3-01 至 P3-04：固定 Ubuntu 24.04 和 Playwright 版本，PR 及 push 检查归档和浏览器。冒烟服务使用系统分配端口并核对 PID。统一初始化与面板刷新入口，赛事列表显示最近 50 场，完整数据保留。补记基准历史：587c07f 添加浏览器冒烟，1eb04c4 建立 CI，f03022d 说明命令与范围。具体结果见工程修复报告。


## 3.0.3 · Runtime and security

P2-04、P2-07 至 P2-09、P2-11：切换世界或离线时销毁 Viewer，离开地图暂停渲染。公开页固定 Cesium 脚本与 CSS 的 SHA-384，限制资源来源。抽屉支持焦点循环与还原。傍晚场景按世界选择；历史资源授权见 docs/resource-sources.md。Node 回归通过。


## 3.0.2 · Model and privacy

P1-04、P1-06、P2-01 至 P2-03、P2-10：隔离世界实验与草稿；导出移除整份状态；两种提示共享字符与请求字节预算；固定样本使用 Neo Tokyo 初始状态。SDK 修订单调递增，本地桥接限制同时上游调用数。引擎示例、Node 回归通过。真实付费模型未调用。


## 3.0.1 · Data integrity

P0-01、P0-02、P1-01、P1-02、P1-03、P1-07：同源锁内比较存储原文，保留冲突及损坏记录；先校验存档，恢复可信角色身份；记录分支起点，提交前检查容量。Node 回归通过 15 组、72 项断言和 18 项集成检查；浏览器结果见最终验收记录。


本文件记录独立网页演示的变化。酒馆扩展的原始发布包另见 [版本沿革](docs/version-history.md)。两套版本号互不对应。以下早期记录根据仓库现有提交补写，未重新制作历史版本或补造提交。

## 3.0 — Portfolio Edition

- 默认进入六步 Showcase。每步运行独立 JavaScript 会话，不修改已存在的世界或存档，不发起外部模型请求。
- 加入中英文导航、引导演示及主要控件切换；剧情数据和部分运行日志仍保留中文。
- 补充英文案例研究、使用对象、应用边界及测试说明。
- 模拟 DOM 回归执行 15 组、72 项断言及 18 项集成检查，全部通过。

代码：[d4e9afee](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/d4e9afee4b87aecf9ca80062cbbe00996bb3dda0)、[495ef1ec](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/495ef1ec507bfc710ada782431fa23d27cc2faca)。

## 2.9 — Narrative Engine

- 将时钟、移动、关系、人物事实、一致性检查和快照操作移入 `engine/core.js`；前端拆为 HTML、CSS、运行脚本。
- 新增 JavaScript 会话 API、订阅、确认提交及过期提案拦截。Node 示例独立使用 Neo Tokyo 数据。
- 本地服务改为显式静态文件白名单，移除内联脚本权限；保留原有密钥隔离。
- 14 组模拟测试、65 项断言及 18 项集成检查通过；另检查会话接口。完整商业引擎插件未实现。

代码：[757de82e](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/757de82e7879d9167fdbec3b375db08eb2e01934)、[ffc2ec9f](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/ffc2ec9feba275a35b3ecb6e0fc164430f9bc20a)、[36215d45](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/36215d45c35bef11d53618d781e9601e6485d548)。

## 2.8 — Benchmark Lab

- 增加固定规则样本；将预期判定与实际判定逐项对比。
- 冻结世界和行动，生成基础与控制提示，支持手动粘贴两组输出，或经已连接的本地提供商发出两次请求。
- 记录模型标识、提示、输出、规则问题和实际请求耗时（如有），导出 JSON。实验不提交世界状态。
- 14 组模拟测试、65 项断言通过。未运行真实模型 A/B，未填写虚构错误率。

代码：[cca59d3d](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/cca59d3d241b5aa4eb54737d87406ea728d32d3d)。

## 2.7 — Consistency Lab

- 扩展模型提案，允许显式声明结束时间、场景地点、在场 NPC、引用事实及主角代行。
- 阻止明确的时间、地点、角色、日程、权限与知情范围冲突；缺少声明或正文疑点进入人工审核。
- 旧版四字段提案继续兼容，但标记待审核。正文提示不视为确定语义错误。
- 13 组模拟测试、62 项断言通过。

代码：[1b12a3c7](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/1b12a3c74ef51907355f674c99ac6c441f46ad72)。

## 2.6 — Character Studio

- 新增锁定身份、可编辑人物补充档案、显式 NPC 关系图谱、重复日程与已记录事实。
- 日程按当前时钟匹配地点及活动，未配置时显示未知；不自行创造关系或活动。
- 支持私有、公开及手动共享事实。生成上下文传入关注角色可知的结构化事实；普通剧情文本不提供绝对隔离。
- 角色状态纳入普通存档和剧情节点；旧存档按需补齐字段。
- 12 组模拟测试、55 项断言通过。

代码：[1b5f108f](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/1b5f108f290d93769dd5cf2eb753164237d3b8f3)。

## 2.5 — Narrative Studio

- 新增剧情节点、父子分支树、节点详情与状态对比。
- 回到旧节点时保留原有分支；未记录的当前进度先写入安全节点。节点达到上限时停止新增，不覆盖历史。
- Model Lab 确认提交后自动记录剧情节点；其他操作由用户手动记录。
- 剧情树按世界 ID 单独存储，每个世界最多 40 个节点。原有普通存档继续使用。
- 增加分支回归测试。模拟 DOM 环境执行 11 组内置测试、47 项断言及 18 项集成检查，全部通过。尚未完成真实浏览器及外部模型验收。

代码：[c0f61cbc](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/c0f61cbc48439170732e3e7421eb8b0e7dc4870a)、[537eb47d](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/537eb47d00513f2e5ed653b7ccaf15761bda7667)；[回归脚本](tests/preview-narrative.cjs)。

## 2.4 — World Studio

- 将故事背景、玩家、NPC、地点、开局与待办收纳进内容包，增加世界配置编辑、复制及 JSON 导入导出。
- 保留日比谷；增加原创都市调查案例 Neo Tokyo，用于检查角色、地点及模块能否更换。
- 按世界 ID 隔离运行状态和普通存档。Model Lab 随世界切换上下文。
- 篮球及真实东京地图保留为日比谷专属功能；其他世界使用示意地图。关系仍固定为三轴。
- 10 组模拟测试、41 项断言通过。

代码：[5d9250f6](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/5d9250f66d3b44f8a0faaadd65d2cc2b2100af01)、[437ea657](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/437ea65761444378cb9f7a918e490e5e37000de3)；[内容包说明](world-packs/README.md)。

## 2.3 — Model Lab

- 增加 Demo、OpenAI、Gemini、Anthropic、Ollama 及兼容 Chat Completions 的自定义接口。
- 公开页面不接收密钥。真实请求经本地 Python 服务发出；提供商凭据仅在本地进程使用。加入 Windows 启动器。
- 模型返回叙事、时间、场景与关系提案；程序检查结构及数值，再由用户确认。禁止直接写入地点、比分等未授权字段。
- 本地密钥会话限制第三方脚本，改用离线示意地图；公开页面保留在线地图。
- 独立结构检查通过；未使用真实密钥进行端到端测试。

代码：[1d5017c1](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/1d5017c12ff8f45cdd53f687f2c21e309d71c1b9)、[3cefdea1](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/3cefdea1c866738d9f8960d8dcad096992f8fe32)、[1feedbf6](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/1feedbf6211358386642813f51335b57dc605c41)；[接口说明](model-lab/README.md)。

## 2.2 — 东京三维地图

- 接入 PLATEAU 建筑目录及地形、国土地理院底图和 CesiumJS。
- 保留地点搜索、交通方式与移动耗时；增加地图扩大显示和官方数据加载状态。
- 官方数据不可用时尝试区域目录，必要时切换明确标记的离线示意地图。
- 页面和 README 补充数据来源、许可和显示加工说明。
- 8 项模拟地图接口断言通过；真实 WebGL 与远程瓦片尚待实测。

代码：[17c8c4e6](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/17c8c4e6dc6d7d2449a03b682ec42261a212d391)。

## 2.1 — 独立交互演示

- 新增 `preview-v2/`，将红黑白控制台、剧情舞台、关系档案、比赛 HUD 和系统日志整合为独立页面。
- 比赛按回合统计比分、时间、个人数据、加时与终场历史；不强制日比谷获胜。
- 关系记录按角色隔离；原地点库支持筛选、搜索、交通估算与世界时钟联动。
- 首次公开版本采用程序化立体建筑；并非真实东京测绘模型。
- 新增 Test Lab 与本地存档，避免演示过程依赖模型 API。

代码：[2690fbe1](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/2690fbe112072205af48eeeab447ef79c2b80680)。

## 初版独立预览

- `preview/` 复用 3.10.23 界面，配套本地宿主模拟器，用于展示原版操作。
- 原始扩展、发布包与配套文档继续按原目录存档。
- 2.0 的初步设计未单独提交到仓库，因此不列为正式发布快照。

代码：[ade257b8](https://github.com/Hygge05/Hibiya-Floating-Panel/commit/ade257b83974904d190386507ec0bb50c1dc179f)。

## 维护方式

每次更新在本文件记录新增功能、行为变化、兼容性和验证范围。实验、未完成的接口及外部依赖问题应明确列出。历史版本以 Git 提交和归档文件为准。
