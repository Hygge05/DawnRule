# 系统架构与数据流

## 3.10.23

入口为 `versions/3.10.23/index.js`，采用单文件 IIFE，内部包含数据、渲染、事件绑定与宿主适配。`style.css` 管理面板与地图样式，`manifest.json` 指定扩展入口，`locations.json` 为地点资料，`gallery-fallback.json` 提供图库回退内容。没有证据表明原项目使用独立模块打包或第三方编译流程，故归档不拆分原文件。

```mermaid
flowchart TD
    A[悬浮球与地图入口] --> B[控制台各页面]
    B --> C[本地交互状态与聊天 metadata]
    B --> D[MVU 读取及写入]
    C --> E[持续提示与一次性导演命令]
    D --> F[当前世界与角色事实]
    E --> G[宿主生成]
    G --> H[剧情结果与时间/关系/比赛结算]
    H --> D
    D --> B
    C --> B
```

### 数据边界

| 来源 | 职责 |
|---|---|
| 聊天 metadata `hibiyaDirector` | 当前聊天导演状态、控制配置和相关账本；不应跨聊天串档 |
| localStorage `hibiyaDirectorFabPositionV13` | 悬浮球位置 |
| MVU `stat_data` | 世界状态、角色状态、比赛及关系等剧情事实 |
| 持续提示 `hibiya-director-persistent` | 跨轮生效的导演参数与规则 |
| 一次性提示 `hibiya-director-once` | 本轮导演命令，执行后清理 |
| 地点库及地图 | 浏览参考、路线估算、解锁位置；浏览不等于移动事实 |
| 图库 | 角色封面和相册数据；图片与剧情状态分离 |

主要源码入口：`createUi`、`bindUi`、`bindFabDrag`、`bindSillyTavernEvents`、`startMvuRefreshLoop`、`renderCurrentStatus`、`renderWorldStatus`、`renderBasketballControl`、`renderTodoPage`、`renderInteractiveMap`。

## 4.15.0

4.x 改为轻量面板结构。`index.js` 仍为实际入口，核心工厂另有独立源码：`memory-core.js`、`auto-memory-core.js`、`relationship-notes-core.js`、`affinity-core.js`、`world-state-core.js`、`travel-core.js`、`worldline-runtime.js`。同时提供身份目录、赛事参考库、地点库、东京赛程对阵资料和图库回退数据。发布包中核心逻辑嵌入入口，不能只复制某个 core 文件当作完整扩展。

`reference-data.json` 提供静态候选与规则，`chatMetadata.hibiyaBasketballMemoryV48` 为赛事作者档案兼容键。4.x 的真实保存事实与临时编辑字段分离，角色实际知情与作者全局资料分离。不同版本对同名 metadata 的迁移和同步行为仍需以原文件为准。
