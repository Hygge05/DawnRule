# 更新记录

本文件记录独立网页演示的变化。酒馆扩展的原始发布包另见 [版本沿革](docs/version-history.md)。两套版本号互不对应。以下早期记录根据仓库现有提交补写，未重新制作历史版本或补造提交。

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
