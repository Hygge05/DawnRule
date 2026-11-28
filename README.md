# 日比谷世界控制台 · Hibiya Director Panel

面向 SillyTavern / TauriTavern 的日比谷校园篮球角色扮演扩展。仓库保留原始发布包、可阅读源码及配套规则，用于复现不同阶段的控制台。

## 交互演示

**[在线体验新版 Hibiya / Control 2.1](https://hygge05.github.io/Hibiya-Floating-Panel/preview-v2/)** · [HTML 源文件](preview-v2/index.html)

新版采用红黑白游戏 HUD 与现代控制台布局，包含五位角色的关系档案、比赛回合与赛事履历、立体东京地点示意地图、存档和 Test Lab。测试覆盖独立模拟器，地图建筑为示意模型，交通耗时为估算；不依赖模型 API。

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
- `tests/`：归档完整性和 JavaScript/JSON 静态检查。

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

原始文件不做格式化、重命名或跨版本补丁。后续修改在独立开发分支进行，原始发布包保持不变。项目仅归档现有文件，未指定对外分发许可；发布前需确认人物资料、图库及第三方内容的权利和隐私范围。旧版功能依赖对应宿主与配套变量结构，静态检查通过不代表全部宿主交互已通过实测。
