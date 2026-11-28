# DawnRule — Generative Narrative Engine 3.1.0

*Every world begins with a rule.*

DawnRule（创世法则）是生成式交互叙事引擎原型。项目起源于日比谷校园角色扮演扩展，现以独立网页展示世界状态、人物知情范围、模型生成审核和剧情分支管理。日比谷是内置演示案例，项目与现实学校无官方关联。

**[在线演示（main 部署）](https://hygge05.github.io/Hibiya-Floating-Panel/preview-v2/)** · [项目案例 / Case study](docs/portfolio.md) · [更新记录](CHANGELOG.md) · [工作流](docs/preview-workflow.md)

No API key is required for the public walkthrough. Use **EN** to switch the navigation, guided experience and principal controls to English. Story content and some detailed runtime messages remain in Chinese.

## 体验方式

打开在线演示，默认进入 Showcase。六个步骤使用独立引擎会话运行，不消耗模型额度，也不改动已有存档。可随时切换至各个实际模块。

| 模块 | 功能 |
|---|---|
| World Studio | 内容包配置、独立世界及存档，JSON 导入导出 |
| Character Studio | 人物补充档案、显式关系图谱、日程匹配、限定知情事实 |
| Model Lab | Demo 与五类模型接口，提案审核后提交 |
| Consistency Lab | 校验结构、时间、地点、在场人物、知情范围与代行声明；正文疑点提示 |
| Narrative Studio | 检查点、分支、回溯、节点对比 |
| Benchmark Lab | 固定错误样本、冻结上下文、A/B 提示与报告导出 |
| Map / Basketball | 日比谷专属地图、赛事及统计；其他世界使用示意地图 |
| Test Lab / Showcase | 可重复的规则测试和独立引导演示 |

日比谷保留校园、篮球和东京地点数据；Neo Tokyo 为原创小型都市调查案例。两个世界共享规则，人物、地点及运行进度各自独立。

## 运行与接入

- 公开网页只运行固定示例，不调用真实语言模型。
- 真实模型通过本机 Python 服务接入。下载完整仓库，使用 [Windows 启动器](model-lab/Start-Model-Lab.cmd) 或运行 `python model-lab/server.py`。密钥留在用户本地进程，不写进网页或仓库。见 [Model Lab 指南](model-lab/README.md)。
- [共享规则引擎](engine/README.md) 支持浏览器及 Node.js，可通过 `createSession`、`dispatch`、`inspect`、`submit`、`checkpoint`、`restore` 和 `subscribe` 接入其他 JavaScript 应用。外部接入示例：`node examples/engine-demo.cjs`。
- [世界内容包](world-packs/README.md) 包含 JSON 配置约定和原创示例。

本项目尚未提供 Unity / Godot 插件、生产级多人服务或商业 IP 合作。真实模型语义与外部服务需实测。引擎原型不等于完整通用游戏框架。

## 验证

```sh
node tests/preview-narrative.cjs
node examples/engine-demo.cjs
```

3.1.0 已通过 15 组、72 项规则断言及 18 项集成检查，另在真实 Chromium 验证双标签页保存、旧档恢复、生成提交、地图瓦片和键盘操作。五种模型提供商使用回环 HTTP 模拟验证。详见 [工程修复与测试记录](docs/engineering-remediation-3.1.md)。

## 东京三维地图 · 数据来源

- 建筑：出典：国土交通省 [Project PLATEAU](https://www.mlit.go.jp/plateau/)，[3D Tiles 配信规范](https://docs.plateauview.mlit.go.jp/datasets/3d-tiles/)，[东京都 LOD1 目录](https://api.plateauview.mlit.go.jp/datacatalog/3dtiles/13-bldg-lod1-latest/tileset.json)，[千代田区备用目录](https://api.plateauview.mlit.go.jp/datacatalog/3dtiles/13101-bldg-lod1-latest/tileset.json)。
- 地形：国土交通省 [PLATEAU-Terrain](https://docs.plateauview.mlit.go.jp/datasets/terrain/)，[配信端点](https://tile.plateauview.mlit.go.jp/terrain/layer.json)。
- 底图：国土地理院 [地理院タイル（標準地図）](https://maps.gsi.go.jp/development/ichiran.html)。
- 渲染：[CesiumJS](https://cesium.com/platform/cesiumjs/) 1.127。

使用条件：[PLATEAU Site Policy](https://www.mlit.go.jp/plateau/site-policy/)、[地理院タイル利用案内](https://maps.gsi.go.jp/help/use.html)。建筑模型通过官方服务加载，未将模型文件复制进仓库。页面改变显示色彩并叠加虚构地点、标记及估算路线，不代表官方制作。LOD1 不是摄影级实景。外部服务失败时提供明确标记的离线示意地图；本地密钥会话不加载外部地图脚本。

## 原始酒馆扩展

[原版独立预览](https://hygge05.github.io/Hibiya-Floating-Panel/preview/) · [安装及回退](docs/installation.md) · [历史版本沿革](docs/version-history.md)

| 原始快照 | 定位 | 文件 |
|---|---|---|
| 3.10.23 | 实时篮球、导演台、人物视角、地图、分钟级时钟、待办 | [源码](versions/3.10.23/) / [原包](archive/3.10.23.zip) |
| 3.10.31 | 后期导演权限修订，保留实时篮球和地图 | [源码](versions/3.10.31/) / [原包](archive/3.10.31.zip) |
| 4.15.0（赛事记忆） | 手动赛事记录及作者侧档案注入 | [源码](versions/4.15.0-basketball-memory/) / [原包](archive/4.15.0-basketball-memory.zip) |
| 4.15.0（导演同步） | 身份目录嵌入、提示槽同步及字数限制 | [源码](versions/4.15.0-director-sync/) / [原包](archive/4.15.0-director-sync.zip) |

两套版本号相互独立，不能跨版本直接覆盖。原始发布包和原版预览保持原样。

## 仓库结构

| 路径 | 内容 |
|---|---|
| `engine/core.js` | 共享规则和 JavaScript 会话接口 |
| `preview-v2/` | HTML、CSS、前端运行时 |
| `world-packs/` | 内容包示例与格式 |
| `model-lab/` | 本地模型适配器 |
| `examples/` | 外部 JavaScript 接入示例 |
| `tests/` | 原包校验及演示回归 |
| `docs/` | [原系统架构](docs/architecture.md)、[工作流](docs/preview-workflow.md)、[案例研究](docs/portfolio.md)、[交互手册](docs/interactions.md) |
| `versions/`、`archive/`、`companions/` | 历史源码、原包及配套规则 |

## 维护

更新记录链接至实际 Git 提交。原始文件不做格式化或跨版本补丁。仓库公开不等于授予再分发许可；使用第三方资源与原创角色资料前须确认权利。实验结果区分本地规则检查、浏览器行为与真实模型调用，不将未运行的测试记为通过。

[工程修复与验收记录](docs/engineering-remediation-3.1.md) · [第三方资源与历史素材来源](docs/resource-sources.md)
