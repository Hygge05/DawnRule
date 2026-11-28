# 日比谷世界控制台 · Hibiya Director Panel

面向 SillyTavern / TauriTavern 的日比谷校园篮球角色扮演扩展。仓库保留原始发布包、可阅读源码及配套规则，用于复现不同阶段的控制台。

## 交互演示

**[在线体验新版 Hibiya / Control 2.5](https://hygge05.github.io/Hibiya-Floating-Panel/preview-v2/)** · [HTML 源文件](preview-v2/index.html)

新版采用红黑白游戏 HUD 与现代控制台布局，包含五位角色的关系档案、比赛回合与赛事履历、东京三维城市地图、存档和 Test Lab。独立模拟器不依赖模型 API。在线地图需要网络和 WebGL，离线时可切换到明确标注的程序化示意地图。游戏地点标记与交通耗时为设定及估算，不是实际导航。

### Narrative Studio · 剧情分支

在任意世界记录节点，查看剧情树、对比时间地点及关系状态，或回到旧节点继续分支。回溯前保留未记录进度，Model Lab 确认提交后自动记录。每个世界最多 40 个节点，独立保存在浏览器中。

[更新记录](CHANGELOG.md) · [工作流与开发维护](docs/preview-workflow.md) · [回归测试脚本](tests/preview-narrative.cjs)

2.5 在模拟 DOM 环境通过 11 组内置测试（47 项断言）和 18 项集成检查。真实浏览器、在线地图与真实模型调用仍待验收。

### World Studio · 可配置叙事世界

日比谷是默认完整示范世界，Neo Tokyo / 夜城调查是独立原创迁移案例。支持创建、复制、导入导出 JSON 内容包，配置主角、人物、地点、开场、任务及模块开关；世界进度与存档按 ID 隔离。详见 [世界内容包说明](world-packs/README.md) 与 [示例配置](world-packs/neo-tokyo.json)。

2.4 的检查记录见 CHANGELOG。篮球及 PLATEAU 在线地图仅在日比谷启用，通用玩法插件和任意关系属性尚未实现。

### Model Lab · 多模型接入

支持 Demo、OpenAI、Gemini、Anthropic Claude、Ollama 与 OpenAI-compatible 接口。公开网页默认提供无密钥固定示例；真实模型经用户自己启动的本地 Python 服务调用，密钥不会进入浏览器、存档或 GitHub。详见 [本地启动与安全说明](model-lab/README.md)。

新增生成提案、结构校验、人工审核和确认提交；真实模型调用、Python 服务及端到端流程仍需实际验收。本地密钥会话禁用外部地图脚本，公开演示继续提供 PLATEAU 在线地图。

### 东京三维地图 · 数据来源

- 建筑：出典：国土交通省 [Project PLATEAU](https://www.mlit.go.jp/plateau/)；[3D Tiles 配信规范](https://docs.plateauview.mlit.go.jp/datasets/3d-tiles/)，[东京都 LOD1 最新可用年度目录](https://api.plateauview.mlit.go.jp/datacatalog/3dtiles/13-bldg-lod1-latest/tileset.json)，[千代田区备用目录](https://api.plateauview.mlit.go.jp/datacatalog/3dtiles/13101-bldg-lod1-latest/tileset.json)。LOD1 是基于实测地理数据的概化建筑模型，不是摄影级实景。
- 地形：国土交通省 [PLATEAU-Terrain](https://docs.plateauview.mlit.go.jp/datasets/terrain/)，[配信端点](https://tile.plateauview.mlit.go.jp/terrain/layer.json)。
- 底图：国土地理院 [地理院タイル（標準地図）](https://maps.gsi.go.jp/development/ichiran.html)。
- 显示引擎：[CesiumJS](https://cesium.com/platform/cesiumjs/) 1.127，无需 Cesium ion token。

数据使用依各自条款：[PLATEAU Site Policy](https://www.mlit.go.jp/plateau/site-policy/)、[地理院タイル利用案内](https://maps.gsi.go.jp/help/use.html)。模型通过官方服务按视野加载，未将第三方城市模型复制到仓库。项目调整建筑显示色彩并叠加虚构角色地点、游戏标记与估算连线；不代表官方制作。离线备用地图不使用上述建筑数据。外部服务不保证持续可用，加载失败时提示实际状态。

验证：JavaScript 语法检查通过；地图适配层的延迟初始化、标记、路线、移动、模式切换及故障回退共 8 项模拟接口断言通过。真实 Cesium WebGL 渲染及远程瓦片可达性仍需在线浏览器验收。

[独立网页演示（HTML）](preview/index.html) · [在线演示（启用 GitHub Pages 后可访问）](https://hygge05.github.io/Hibiya-Floating-Panel/preview/)

下载 `preview/index.html` 后直接使用浏览器打开。演示使用 v3.10.23 原版界面及本地模拟存档；无需酒馆或模型 API。地图瓦片和人物图片依赖网络，实际剧情生成与模型驱动的比赛结算不在独立演示范围内。

## 选择版本

| 版本 | 定位 | 安装目录 |
| --- | --- | --- |
| **3.10.23** | 功能覆盖最广的已归档版本：实时篮球、导演台、人物视角、地图、分钟级时钟、待办 | [源码](versions/3.10.23/) / [原包](archive/3.10.23.zip) |
| 3.10.31 | 后期导演权限修订，保留实时篮球和地图，世界时间改为日期级 | [源码](versions/3.10.31/) / [原包](archive/3.10.31.zip) |
| 4.15.0（赛事记忆） | 三轴导演、手动赛事记录及作者侧档案注入 | [源码](versions/4.15.0-basketball-memory/) / [原包](archive/4.15.0-basketball-memory.zip) |
| 4.15.0（导演同步） | 三轴控制、身份目录嵌入、提示槽同步及字数上限调整 | [源码](versions/4.15.0-director-sync/) / [原包](archive/4.15.0-director-sync.zip) |

3.x 与 4.x 是不同功能取舍下的独立快照，不能通过直接覆盖文件合并。两个 4.15.0 包具有相同 manifest 版本号但内容不同，分别存档。若需要原始完整体系，首先使用 3.10.23。

## 目录

- `versions/`：按版本解压的原始文件，保留文件名和原始字节。
- `archive/`：原始 ZIP 和 SHA-256 清单。安装时以此目录的发布包为准。
- `companions/`：配套 MVU、世界书与预设的原始文件，按对应版本选用。
- `docs/`：功能、交互、架构、版本差异、安装说明及源码索引。
- `tests/`：归档完整性、JavaScript/JSON 静态检查与独立网页回归测试。
- `world-packs/`：世界内容包配置与使用说明。
- `model-lab/`：本地模型适配器及 Windows 启动脚本。
- `CHANGELOG.md`：独立演示版本更新记录。

## 使用文档

- [安装及回退](docs/installation.md)
- [完整系统与数据流](docs/architecture.md)
- [导演台与关系系统](docs/director-and-relationships.md)
- [篮球控制与档案](docs/basketball.md)
- [东京地图、时钟与待办](docs/map-time-todo.md)
- [4.15.0 后期系统](docs/reference-and-memory.md)
- [版本沿革与区别](docs/version-history.md)
- [交互手册](docs/interactions.md)
- [3.10.23 源码索引](docs/source-index-3.10.23.md)
- [3.10.31 源码索引](docs/source-index-3.10.31.md)
- [4.15.0 赛事记忆源码索引](docs/source-index-4.15.0-basketball-memory.md)
- [4.15.0 导演同步源码索引](docs/source-index-4.15.0-director-sync.md)
- [归档校验](tests/README.md)

## 维护约定

原始文件不做格式化、重命名或跨版本补丁。新版网页改动集中在独立演示目录及配套文档，原始发布包保持不变。项目仅归档现有文件，未指定对外分发许可；发布前需确认人物资料、图库及第三方内容的权利和隐私范围。旧版功能依赖对应宿主与配套变量结构，静态检查通过不代表全部宿主交互已通过实测。
