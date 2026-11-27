# 3.10.23 · 源码索引

源码：[index.js](../versions/3.10.23/index.js)。行号以归档文件为准。动态模板的文案按源码表示；本表不是运行测试。

## 界面控件

| 行 | 元素 | ID / 属性 | 文案或字段 |
|---:|---|---|---|
| [12427](../versions/3.10.23/index.js#L12427) | button | `hibiya-fab` | 🎛陈 |
| [12428](../versions/3.10.23/index.js#L12428) | button | `hibiya-map-fab` | 🗺 |
| [12436](../versions/3.10.23/index.js#L12436) | button | `hibiya-close` | × |
| [12440](../versions/3.10.23/index.js#L12440) | button | `current` | 📍 当前状态 |
| [12441](../versions/3.10.23/index.js#L12441) | button | `status` | 📅 世界状态 |
| [12442](../versions/3.10.23/index.js#L12442) | button | `basketball` | 🏀 篮球控制 |
| [12443](../versions/3.10.23/index.js#L12443) | button | `todo` | ✅ 待办事项 |
| [12444](../versions/3.10.23/index.js#L12444) | button | `director` | 🎛 导演控制 |
| [12456](../versions/3.10.23/index.js#L12456) | button | `hibiya-current-time-edit` | 编辑 |
| [12464](../versions/3.10.23/index.js#L12464) | input | `hibiya-manual-current-date` |  |
| [12465](../versions/3.10.23/index.js#L12465) | input | `hibiya-manual-current-time` |  |
| [12467](../versions/3.10.23/index.js#L12467) | select | `hibiya-manual-season` |  |
| [12472](../versions/3.10.23/index.js#L12472) | select | `hibiya-manual-weather` |  |
| [12476](../versions/3.10.23/index.js#L12476) | input | `hibiya-manual-temperature` |  |
| [12477](../versions/3.10.23/index.js#L12477) | input | `hibiya-manual-daylight` | 如：下午 / 日落后薄暮 |
| [12478](../versions/3.10.23/index.js#L12478) | input | `hibiya-manual-sunrise` |  |
| [12479](../versions/3.10.23/index.js#L12479) | input | `hibiya-manual-sunset` |  |
| [12480](../versions/3.10.23/index.js#L12480) | input | `hibiya-manual-season-phase` | 如：春季，新学年时段 |
| [12484](../versions/3.10.23/index.js#L12484) | button | `hibiya-current-env-recalc` | 按日期/时间重算自然环境 |
| [12485](../versions/3.10.23/index.js#L12485) | button | `hibiya-current-auto-reset` | 重置为系统自动值 |
| [12486](../versions/3.10.23/index.js#L12486) | button | `hibiya-current-edit-cancel` | 取消 |
| [12487](../versions/3.10.23/index.js#L12487) | button | `hibiya-current-edit-save` | 保存手动修正 |
| [12519](../versions/3.10.23/index.js#L12519) | button | `hibiya-current-refresh` | 刷新当前状态 |
| [12520](../versions/3.10.23/index.js#L12520) | button | `hibiya-history-clear` | 清空关系记录 |
| [12534](../versions/3.10.23/index.js#L12534) | button | `hibiya-refresh-mvu` | 刷新数据 |
| [12595](../versions/3.10.23/index.js#L12595) | select | `hibiya-edit-match-period` |  |
| [12604](../versions/3.10.23/index.js#L12604) | input | `hibiya-edit-match-clock` | MM:SS |
| [12622](../versions/3.10.23/index.js#L12622) | input | `hibiya-edit-hibiya-score` |  |
| [12625](../versions/3.10.23/index.js#L12625) | input | `hibiya-edit-opponent-score` |  |
| [12631](../versions/3.10.23/index.js#L12631) | input | `hibiya-edit-player-points` |  |
| [12634](../versions/3.10.23/index.js#L12634) | input | `hibiya-edit-player-rebounds` |  |
| [12637](../versions/3.10.23/index.js#L12637) | input | `hibiya-edit-player-assists` |  |
| [12640](../versions/3.10.23/index.js#L12640) | input | `hibiya-edit-player-steals` |  |
| [12643](../versions/3.10.23/index.js#L12643) | input | `hibiya-edit-player-blocks` |  |
| [12646](../versions/3.10.23/index.js#L12646) | input | `hibiya-edit-player-turnovers` |  |
| [12649](../versions/3.10.23/index.js#L12649) | input | `hibiya-edit-player-fouls` |  |
| [12652](../versions/3.10.23/index.js#L12652) | input | `hibiya-edit-player-stamina` |  |
| [12657](../versions/3.10.23/index.js#L12657) | button | `hibiya-bball-save-numbers` | 保存 |
| [12658](../versions/3.10.23/index.js#L12658) | button | `hibiya-bball-reset-numbers` | 重置 |
| [12659](../versions/3.10.23/index.js#L12659) | button | `hibiya-bball-run-numbers` | 运行 |
| [12663](../versions/3.10.23/index.js#L12663) | button | `hibiya-bball-start-match` | 开始比赛 |
| [12666](../versions/3.10.23/index.js#L12666) | button | `hibiya-bball-end-match` | 结束比赛 · 自动模拟 |
| [12682](../versions/3.10.23/index.js#L12682) | select | `hibiya-play-form` |  |
| [12691](../versions/3.10.23/index.js#L12691) | select | `hibiya-play-offense` |  |
| [12712](../versions/3.10.23/index.js#L12712) | select | `hibiya-play-defense` |  |
| [12729](../versions/3.10.23/index.js#L12729) | input | `hibiya-play-guaranteed` |  |
| [12733](../versions/3.10.23/index.js#L12733) | button | `hibiya-bball-save-play` | 保存 |
| [12734](../versions/3.10.23/index.js#L12734) | button | `hibiya-bball-reset-play` | 重置 |
| [12735](../versions/3.10.23/index.js#L12735) | button | `hibiya-bball-run-play` | 运行 |
| [12760](../versions/3.10.23/index.js#L12760) | button | `hibiya-bball-auto-opponent` | 自动确定并锁定对手 |
| [12761](../versions/3.10.23/index.js#L12761) | button | `hibiya-bball-open-tournament-editor` | 修改赛事信息 |
| [12764](../versions/3.10.23/index.js#L12764) | button | `hibiya-bball-run-tournament-info` | 运行赛事信息 · 进入备赛剧情 |
| [12780](../versions/3.10.23/index.js#L12780) | select | `hibiya-edit-competition-select` |  |
| [12786](../versions/3.10.23/index.js#L12786) | input | `hibiya-edit-competition-custom` | 输入赛事名称 |
| [12790](../versions/3.10.23/index.js#L12790) | select | `hibiya-edit-round-select` |  |
| [12796](../versions/3.10.23/index.js#L12796) | input | `hibiya-edit-round-custom` | 例如：资格赛 / 排位赛 |
| [12800](../versions/3.10.23/index.js#L12800) | select | `hibiya-edit-opponent-select` |  |
| [12810](../versions/3.10.23/index.js#L12810) | input | `hibiya-edit-opponent-custom` | 输入现实存在的高校名称 |
| [12815](../versions/3.10.23/index.js#L12815) | select | `hibiya-edit-date-mode` |  |
| [12823](../versions/3.10.23/index.js#L12823) | select | `hibiya-edit-time-mode` |  |
| [12832](../versions/3.10.23/index.js#L12832) | input | `hibiya-edit-next-match-date` |  |
| [12836](../versions/3.10.23/index.js#L12836) | input | `hibiya-edit-next-match-time` |  |
| [12840](../versions/3.10.23/index.js#L12840) | select | `hibiya-edit-tournament-status` |  |
| [12855](../versions/3.10.23/index.js#L12855) | button | `hibiya-bball-cancel-tournament-edit` | 取消修改 |
| [12856](../versions/3.10.23/index.js#L12856) | button | `hibiya-bball-save-tournament` | 保存赛事信息 |
| [12883](../versions/3.10.23/index.js#L12883) | button | `hibiya-tournament-history-add` | 补录旧赛事 |
| [12900](../versions/3.10.23/index.js#L12900) | select | `hibiya-postgame-stats-mode` |  |
| [12916](../versions/3.10.23/index.js#L12916) | input | `hibiya-postgame-points` |  |
| [12919](../versions/3.10.23/index.js#L12919) | input | `hibiya-postgame-rebounds` |  |
| [12922](../versions/3.10.23/index.js#L12922) | input | `hibiya-postgame-assists` |  |
| [12925](../versions/3.10.23/index.js#L12925) | input | `hibiya-postgame-steals` |  |
| [12928](../versions/3.10.23/index.js#L12928) | input | `hibiya-postgame-blocks` |  |
| [12931](../versions/3.10.23/index.js#L12931) | input | `hibiya-postgame-turnovers` |  |
| [12934](../versions/3.10.23/index.js#L12934) | input | `hibiya-postgame-fouls` |  |
| [12937](../versions/3.10.23/index.js#L12937) | input | `hibiya-postgame-stamina` |  |
| [12942](../versions/3.10.23/index.js#L12942) | button | `hibiya-postgame-generate` | 生成自动预览 |
| [12945](../versions/3.10.23/index.js#L12945) | button | `hibiya-postgame-reset` | 重置 |
| [12948](../versions/3.10.23/index.js#L12948) | button | `hibiya-postgame-save` | 保存赛后数据 · 解锁赛果 |
| [12955](../versions/3.10.23/index.js#L12955) | button | `hibiya-bball-win` | 直接战胜该对手 |
| [12958](../versions/3.10.23/index.js#L12958) | button | `hibiya-bball-lose` | 输给该对手 |
| [12963](../versions/3.10.23/index.js#L12963) | button | `hibiya-bball-clear-target` | 清除赛果导演目标 |
| [12972](../versions/3.10.23/index.js#L12972) | button | `hibiya-bball-confirm-no` | 否 |
| [12973](../versions/3.10.23/index.js#L12973) | button | `hibiya-bball-confirm-yes` | 是 |
| [12998](../versions/3.10.23/index.js#L12998) | input | `hibiya-todo-new-title` | 例如：和千夏去学校参观 |
| [12999](../versions/3.10.23/index.js#L12999) | input | `hibiya-todo-new-person` | 例如：藤原千夏 |
| [13001](../versions/3.10.23/index.js#L13001) | input | `hibiya-todo-new-date` |  |
| [13002](../versions/3.10.23/index.js#L13002) | input | `hibiya-todo-new-time` |  |
| [13005](../versions/3.10.23/index.js#L13005) | input | `hibiya-todo-new-location` | 可留空 |
| [13006](../versions/3.10.23/index.js#L13006) | input | `hibiya-todo-new-duration` | 未知可留空 |
| [13008](../versions/3.10.23/index.js#L13008) | button | `hibiya-todo-add` | 添加待办 |
| [13024](../versions/3.10.23/index.js#L13024) | button | `hibiya-clear-one-shot` | 清除 |
| [13039](../versions/3.10.23/index.js#L13039) | select | `hibiya-rel-auto-target-mode` |  |
| [13046](../versions/3.10.23/index.js#L13046) | select | `hibiya-rel-auto-char` |  |
| [13054](../versions/3.10.23/index.js#L13054) | select | `hibiya-rel-auto-positive-intensity` |  |
| [13062](../versions/3.10.23/index.js#L13062) | select | `hibiya-rel-auto-negative-intensity` |  |
| [13071](../versions/3.10.23/index.js#L13071) | button | `hibiya-rel-auto-courtship` | 💗 自动攻略 · 单次 |
| [13074](../versions/3.10.23/index.js#L13074) | button | `hibiya-rel-auto-decrease` | 💔 自动降值 · 单次 |
| [13102](../versions/3.10.23/index.js#L13102) | select | `hibiya-perspective-char` |  |
| [13108](../versions/3.10.23/index.js#L13108) | button | `hibiya-perspective-observe` | 👁 观察并切入 |
| [13109](../versions/3.10.23/index.js#L13109) | button | `hibiya-perspective-control` | 🎮 控制并切入 |
| [13113](../versions/3.10.23/index.js#L13113) | button | `where` | 她在哪 / 在干嘛 |
| [13114](../versions/3.10.23/index.js#L13114) | button | `mind` | 看内心活动 |
| [13115](../versions/3.10.23/index.js#L13115) | button | `reaction` | 对主角的真实反应 |
| [13116](../versions/3.10.23/index.js#L13116) | button | `full` | 完整幕后视角 |
| [13120](../versions/3.10.23/index.js#L13120) | textarea | `hibiya-perspective-command` | 观察模式：例如‘我想看她怎么消化刚才那场比赛’。控制模式：例如‘让她放学后主动去篮球馆外等陈予哲，但先不要发消息告诉他。’ |
| [13123](../versions/3.10.23/index.js#L13123) | button | `hibiya-perspective-run` | 按当前模式执行并生成 |
| [13124](../versions/3.10.23/index.js#L13124) | button | `hibiya-perspective-exit` | ↩ 退出女主视角 · 返回陈予哲 |
| [13130](../versions/3.10.23/index.js#L13130) | select | `hibiya-pacing` |  |
| [13136](../versions/3.10.23/index.js#L13136) | select | `hibiya-route` |  |
| [13143](../versions/3.10.23/index.js#L13143) | select | `hibiya-route-strength` |  |
| [13149](../versions/3.10.23/index.js#L13149) | select | `hibiya-story-focus` |  |
| [13157](../versions/3.10.23/index.js#L13157) | select | `hibiya-player-agency` |  |
| [13166](../versions/3.10.23/index.js#L13166) | select | `hibiya-dialogue-density` |  |
| [13171](../versions/3.10.23/index.js#L13171) | select | `hibiya-narration-density` |  |
| [13178](../versions/3.10.23/index.js#L13178) | select | `hibiya-npc-spotlight` |  |
| [13184](../versions/3.10.23/index.js#L13184) | button | `hibiya-save-director` | 保存并更新 AI 持续参数 |
| [13193](../versions/3.10.23/index.js#L13193) | button | `hibiya-advance-current` | ▶ 推动当前剧情 |
| [13194](../versions/3.10.23/index.js#L13194) | button | `hibiya-world-event` | 🎬 世界主动事件 |
| [13204](../versions/3.10.23/index.js#L13204) | button | `下一节课` | 下一节课 |
| [13205](../versions/3.10.23/index.js#L13205) | button | `午休` | 午休 |
| [13206](../versions/3.10.23/index.js#L13206) | button | `放学` | 放学 |
| [13207](../versions/3.10.23/index.js#L13207) | button | `晚上` | 晚上 |
| [13208](../versions/3.10.23/index.js#L13208) | button | `第二天早晨` | 第二天 |
| [13211](../versions/3.10.23/index.js#L13211) | input | `hibiya-custom-date` |  |
| [13212](../versions/3.10.23/index.js#L13212) | input | `hibiya-custom-time` |  |
| [13215](../versions/3.10.23/index.js#L13215) | button | `hibiya-reset-custom-time` | ↺ 重置日期和时间 |
| [13217](../versions/3.10.23/index.js#L13217) | button | `hibiya-run-custom-time` | 快进到指定日期 / 时间并生成 |
| [13225](../versions/3.10.23/index.js#L13225) | select | `hibiya-encounter-char` |  |
| [13230](../versions/3.10.23/index.js#L13230) | select | `hibiya-encounter-mode` |  |
| [13235](../versions/3.10.23/index.js#L13235) | button | `hibiya-run-encounter` | 安排互动并生成 |
| [13249](../versions/3.10.23/index.js#L13249) | select | `hibiya-rel-char` |  |
| [13255](../versions/3.10.23/index.js#L13255) | input | `hibiya-rel-closeness` |  |
| [13256](../versions/3.10.23/index.js#L13256) | input | `hibiya-rel-trust` |  |
| [13257](../versions/3.10.23/index.js#L13257) | input | `hibiya-rel-romance` |  |
| [13261](../versions/3.10.23/index.js#L13261) | select | `hibiya-rel-stage` |  |
| [13270](../versions/3.10.23/index.js#L13270) | button | `hibiya-rel-apply-natural` | 应用修改 · 从当前关系继续自然发展 |
| [13271](../versions/3.10.23/index.js#L13271) | button | `hibiya-rel-apply-lock` | 应用修改并锁定当前关系 |
| [13273](../versions/3.10.23/index.js#L13273) | button | `hibiya-rel-reload` | 重新读取 MVU |
| [13274](../versions/3.10.23/index.js#L13274) | button | `hibiya-rel-unlock` | 从当前关系继续自然发展 |
| [13276](../versions/3.10.23/index.js#L13276) | button | `hibiya-rel-restore-snapshot` | 撤销手动修改 · 恢复修改前关系 |
| [13277](../versions/3.10.23/index.js#L13277) | button | `hibiya-rel-accept-snapshot` | 接受当前关系 · 清除修改前快照 |
| [13288](../versions/3.10.23/index.js#L13288) | textarea | `hibiya-scene-goal` | 例如：和橘葵一起去吃午饭。重点是轻松自然的聊天和互动，不要急着结束饭局。 |
| [13292](../versions/3.10.23/index.js#L13292) | button | `hibiya-start-scene` | 设为持续场景并生成 |
| [13295](../versions/3.10.23/index.js#L13295) | button | `hibiya-end-scene` | 结束当前场景并生成 |
| [13303](../versions/3.10.23/index.js#L13303) | button | `hibiya-reset-director` | 恢复导演参数为默认 |
| [13315](../versions/3.10.23/index.js#L13315) | button | `hibiya-map-close` | × |
| [13319](../versions/3.10.23/index.js#L13319) | button | `hibiya-map-nearby` | 📍 附近 |
| [13320](../versions/3.10.23/index.js#L13320) | select | `hibiya-map-intent` |  |
| [13333](../versions/3.10.23/index.js#L13333) | select | `hibiya-map-region` |  |
| [13345](../versions/3.10.23/index.js#L13345) | button | `hibiya-map-current` | ◎ 当前 |
| [13346](../versions/3.10.23/index.js#L13346) | button | `hibiya-map-layers-toggle` | ☷ 图层 |
| [13360](../versions/3.10.23/index.js#L13360) | button | `hibiya-map-zoom-in` | ＋ |
| [13361](../versions/3.10.23/index.js#L13361) | button | `hibiya-map-zoom-out` | − |

## 命名函数

| 行 | 函数 |
|---:|---|
| [197](../versions/3.10.23/index.js#L197) | `loadExternalMapLocations` |
| [569](../versions/3.10.23/index.js#L569) | `getStageConfig` |
| [573](../versions/3.10.23/index.js#L573) | `inferRelationshipStage` |
| [586](../versions/3.10.23/index.js#L586) | `relationshipStageProgress` |
| [602](../versions/3.10.23/index.js#L602) | `relationshipIntensityLabel` |
| [610](../versions/3.10.23/index.js#L610) | `buildRelationshipTexture` |
| [649](../versions/3.10.23/index.js#L649) | `relationRangeText` |
| [655](../versions/3.10.23/index.js#L655) | `analyzeRelationshipBalance` |
| [670](../versions/3.10.23/index.js#L670) | `relationshipSemanticProfile` |
| [709](../versions/3.10.23/index.js#L709) | `ctx` |
| [713](../versions/3.10.23/index.js#L713) | `notify` |
| [718](../versions/3.10.23/index.js#L718) | `esc` |
| [727](../versions/3.10.23/index.js#L727) | `cloneData` |
| [732](../versions/3.10.23/index.js#L732) | `getPath` |
| [736](../versions/3.10.23/index.js#L736) | `setPath` |
| [747](../versions/3.10.23/index.js#L747) | `clamp100` |
| [757](../versions/3.10.23/index.js#L757) | `waitForMvu` |
| [787](../versions/3.10.23/index.js#L787) | `getLatestMvuData` |
| [799](../versions/3.10.23/index.js#L799) | `getRawLatestStatData` |
| [803](../versions/3.10.23/index.js#L803) | `committedClockOverride` |
| [810](../versions/3.10.23/index.js#L810) | `applyCommittedClockOverrideToStat` |
| [833](../versions/3.10.23/index.js#L833) | `getLatestStatData` |
| [839](../versions/3.10.23/index.js#L839) | `enforceCommittedClockOnVariables` |
| [850](../versions/3.10.23/index.js#L850) | `replaceLatestMvuData` |
| [864](../versions/3.10.23/index.js#L864) | `updateMvu` |
| [878](../versions/3.10.23/index.js#L878) | `getNarrativeChatMessageCount` |
| [884](../versions/3.10.23/index.js#L884) | `getNarrativeChatMessages` |
| [890](../versions/3.10.23/index.js#L890) | `messageNarrativeText` |
| [895](../versions/3.10.23/index.js#L895) | `getRecentNarrativeText` |
| [903](../versions/3.10.23/index.js#L903) | `worldSnapshotFromStat` |
| [917](../versions/3.10.23/index.js#L917) | `parseWorldSnapshotDateTime` |
| [933](../versions/3.10.23/index.js#L933) | `isWorldSnapshotUsable` |
| [942](../versions/3.10.23/index.js#L942) | `isLegacyBootstrapSnapshot` |
| [954](../versions/3.10.23/index.js#L954) | `isExactGameStartWorldTime` |
| [964](../versions/3.10.23/index.js#L964) | `sameWorldSnapshot` |
| [971](../versions/3.10.23/index.js#L971) | `recentNarrativeClearlyPreApril` |
| [985](../versions/3.10.23/index.js#L985) | `recentNarrativeClearlySupportsApril8Start` |
| [993](../versions/3.10.23/index.js#L993) | `getMvuDataAtMessageId` |
| [1002](../versions/3.10.23/index.js#L1002) | `findPreviousTrustedWorldSnapshot` |
| [1023](../versions/3.10.23/index.js#L1023) | `rememberTrustedWorldSnapshot` |
| [1038](../versions/3.10.23/index.js#L1038) | `inferLocationIdFromSnapshot` |
| [1054](../versions/3.10.23/index.js#L1054) | `restoreWorldSnapshotToLatest` |
| [1079](../versions/3.10.23/index.js#L1079) | `repairLegacyWorldBootstrapIfNeeded` |
| [1150](../versions/3.10.23/index.js#L1150) | `ensureGameStartWorldTimeBaseline` |
| [1241](../versions/3.10.23/index.js#L1241) | `strictWorldClock` |
| [1259](../versions/3.10.23/index.js#L1259) | `clockFromEpochMinutes` |
| [1266](../versions/3.10.23/index.js#L1266) | `shiftWorldClock` |
| [1272](../versions/3.10.23/index.js#L1272) | `worldClockDifferenceMinutes` |
| [1279](../versions/3.10.23/index.js#L1279) | `minutesToClockText` |
| [1284](../versions/3.10.23/index.js#L1284) | `dayOfYearUtc` |
| [1292](../versions/3.10.23/index.js#L1292) | `calculateTokyoSunTimes` |
| [1318](../versions/3.10.23/index.js#L1318) | `deriveTokyoSeason` |
| [1336](../versions/3.10.23/index.js#L1336) | `deriveDaylightPhase` |
| [1354](../versions/3.10.23/index.js#L1354) | `deterministicUnit` |
| [1364](../versions/3.10.23/index.js#L1364) | `generateTokyoWeather` |
| [1397](../versions/3.10.23/index.js#L1397) | `estimateTokyoTemperature` |
| [1409](../versions/3.10.23/index.js#L1409) | `deriveNaturalEnvironment` |
| [1445](../versions/3.10.23/index.js#L1445) | `currentTimePolicy` |
| [1456](../versions/3.10.23/index.js#L1456) | `captureTimeTransactionStart` |
| [1474](../versions/3.10.23/index.js#L1474) | `beginTimeTransaction` |
| [1508](../versions/3.10.23/index.js#L1508) | `buildTimeTransactionPromptLines` |
| [1532](../versions/3.10.23/index.js#L1532) | `buildNaturalLightHardBoundaryLines` |
| [1572](../versions/3.10.23/index.js#L1572) | `minimumElapsedMinutesForDirectorSource` |
| [1579](../versions/3.10.23/index.js#L1579) | `buildTimeEnginePromptLines` |
| [1613](../versions/3.10.23/index.js#L1613) | `parseTimeMarker` |
| [1640](../versions/3.10.23/index.js#L1640) | `estimateElapsedMinutesFallback` |
| [1676](../versions/3.10.23/index.js#L1676) | `basketballElapsedFallback` |
| [1689](../versions/3.10.23/index.js#L1689) | `writeWorldClockWithEnvironment` |
| [1767](../versions/3.10.23/index.js#L1767) | `scheduleWorldClockReadbackVerification` |
| [1793](../versions/3.10.23/index.js#L1793) | `reconcileCommittedWorldClockOverride` |
| [1856](../versions/3.10.23/index.js#L1856) | `syncNaturalEnvironmentToLatestMvu` |
| [1877](../versions/3.10.23/index.js#L1877) | `chineseClockNumber` |
| [1899](../versions/3.10.23/index.js#L1899) | `narrativeClockCandidate` |
| [1928](../versions/3.10.23/index.js#L1928) | `containingDialogueQuote` |
| [1952](../versions/3.10.23/index.js#L1952) | `isExplicitOneOClockContext` |
| [1984](../versions/3.10.23/index.js#L1984) | `isNarrativeTimeAnchorContext` |
| [2003](../versions/3.10.23/index.js#L2003) | `extractNarrativeTimeAnchors` |
| [2084](../versions/3.10.23/index.js#L2084) | `extractNarrativeTimeAnchor` |
| [2089](../versions/3.10.23/index.js#L2089) | `userExplicitlyAuthorizedTimeSkip` |
| [2095](../versions/3.10.23/index.js#L2095) | `automaticAdvanceCap` |
| [2125](../versions/3.10.23/index.js#L2125) | `detectUnauthorizedNarrativeTimeJump` |
| [2155](../versions/3.10.23/index.js#L2155) | `resolveTimeSettlement` |
| [2237](../versions/3.10.23/index.js#L2237) | `settlePendingTimeTransaction` |
| [2364](../versions/3.10.23/index.js#L2364) | `completeExternalTimeTransaction` |
| [2381](../versions/3.10.23/index.js#L2381) | `rollbackProvisionalTimeAnomaly` |
| [2414](../versions/3.10.23/index.js#L2414) | `acceptProvisionalTimeAnomaly` |
| [2430](../versions/3.10.23/index.js#L2430) | `renderTimeEnvironmentSummary` |
| [2472](../versions/3.10.23/index.js#L2472) | `galleryEscapeRegex` |
| [2476](../versions/3.10.23/index.js#L2476) | `getGalleryStemFromUrl` |
| [2487](../versions/3.10.23/index.js#L2487) | `getGalleryFilenameFromUrl` |
| [2498](../versions/3.10.23/index.js#L2498) | `stripGalleryVersion` |
| [2502](../versions/3.10.23/index.js#L2502) | `clearCharacterCoverCache` |
| [2507](../versions/3.10.23/index.js#L2507) | `encodeGalleryRelativePath` |
| [2515](../versions/3.10.23/index.js#L2515) | `galleryRawUrl` |
| [2521](../versions/3.10.23/index.js#L2521) | `galleryCdnUrl` |
| [2527](../versions/3.10.23/index.js#L2527) | `normalizeGalleryTreeEntries` |
| [2544](../versions/3.10.23/index.js#L2544) | `buildBuiltinGalleryTree` |
| [2562](../versions/3.10.23/index.js#L2562) | `readPersistedGalleryTree` |
| [2574](../versions/3.10.23/index.js#L2574) | `persistGalleryTree` |
| [2588](../versions/3.10.23/index.js#L2588) | `fetchWithTimeout` |
| [2606](../versions/3.10.23/index.js#L2606) | `fetchGalleryRepoTree` |
| [2706](../versions/3.10.23/index.js#L2706) | `fetchCharacterCoverIndex` |
| [2740](../versions/3.10.23/index.js#L2740) | `setGalleryImageSource` |
| [2759](../versions/3.10.23/index.js#L2759) | `applyCharacterCoverUrl` |
| [2785](../versions/3.10.23/index.js#L2785) | `refreshCharacterCoverForCard` |
| [2808](../versions/3.10.23/index.js#L2808) | `refreshCharacterCoversForCards` |
| [2833](../versions/3.10.23/index.js#L2833) | `fetchGalleryFolderFiles` |
| [2863](../versions/3.10.23/index.js#L2863) | `galleryImageExists` |
| [2884](../versions/3.10.23/index.js#L2884) | `fallbackProbeGalleryFiles` |
| [2891](../versions/3.10.23/index.js#L2891) | `discoverGalleryFiles` |
| [2944](../versions/3.10.23/index.js#L2944) | `setGalleryPage` |
| [2989](../versions/3.10.23/index.js#L2989) | `renderGalleryThumbnails` |
| [3033](../versions/3.10.23/index.js#L3033) | `updateGalleryThumbActiveState` |
| [3045](../versions/3.10.23/index.js#L3045) | `loadGalleryImagesForCard` |
| [3109](../versions/3.10.23/index.js#L3109) | `closeCharacterGallery` |
| [3115](../versions/3.10.23/index.js#L3115) | `upgradeCharacterGalleryCard` |
| [3297](../versions/3.10.23/index.js#L3297) | `refreshAllCharacterGalleries` |
| [3329](../versions/3.10.23/index.js#L3329) | `initCharacterGallery` |
| [3404](../versions/3.10.23/index.js#L3404) | `parseDateUtc` |
| [3411](../versions/3.10.23/index.js#L3411) | `daysBetweenDates` |
| [3418](../versions/3.10.23/index.js#L3418) | `parseNameSet` |
| [3429](../versions/3.10.23/index.js#L3429) | `nameSetContainsLoose` |
| [3439](../versions/3.10.23/index.js#L3439) | `tournamentMatches` |
| [3446](../versions/3.10.23/index.js#L3446) | `getVisibleImportantEvents` |
| [3513](../versions/3.10.23/index.js#L3513) | `renderImportantSchedule` |
| [3571](../versions/3.10.23/index.js#L3571) | `ensureStatusTemplate` |
| [3585](../versions/3.10.23/index.js#L3585) | `renderWorldStatus` |
| [3622](../versions/3.10.23/index.js#L3622) | `startMvuRefreshLoop` |
| [3659](../versions/3.10.23/index.js#L3659) | `truncateStatusText` |
| [3665](../versions/3.10.23/index.js#L3665) | `getChatMessageText` |
| [3682](../versions/3.10.23/index.js#L3682) | `stripNonNarrativeStatusText` |
| [3698](../versions/3.10.23/index.js#L3698) | `getStrictCurrentNarrativeText` |
| [3713](../versions/3.10.23/index.js#L3713) | `normalizeSceneCharactersField` |
| [3753](../versions/3.10.23/index.js#L3753) | `resolveRegisteredSceneCharacter` |
| [3770](../versions/3.10.23/index.js#L3770) | `buildHeroineRelationSnapshot` |
| [3792](../versions/3.10.23/index.js#L3792) | `ensureRelationshipHistoryBaseline` |
| [3807](../versions/3.10.23/index.js#L3807) | `syncRelationshipHistoryBaselineWithoutLog` |
| [3817](../versions/3.10.23/index.js#L3817) | `relationDeltaInfo` |
| [3841](../versions/3.10.23/index.js#L3841) | `relationshipTrendSummary` |
| [3879](../versions/3.10.23/index.js#L3879) | `currentWorldHistoryContext` |
| [3891](../versions/3.10.23/index.js#L3891) | `relationshipHistorySourceIsManual` |
| [3896](../versions/3.10.23/index.js#L3896) | `freshRelationshipChangeReason` |
| [3909](../versions/3.10.23/index.js#L3909) | `relationshipEvidenceNarrativeText` |
| [3914](../versions/3.10.23/index.js#L3914) | `relationshipEvidenceHasTargetContext` |
| [3925](../versions/3.10.23/index.js#L3925) | `relationshipEvidenceMatch` |
| [3929](../versions/3.10.23/index.js#L3929) | `relationshipAutoAcceptedValue` |
| [3938](../versions/3.10.23/index.js#L3938) | `buildAutoRelationshipEvidence` |
| [4080](../versions/3.10.23/index.js#L4080) | `writeAutoRelationshipEvidenceToMvu` |
| [4092](../versions/3.10.23/index.js#L4092) | `rollbackUnverifiedNaturalRelationshipChange` |
| [4115](../versions/3.10.23/index.js#L4115) | `captureRelationshipChanges` |
| [4262](../versions/3.10.23/index.js#L4262) | `findCurrentSceneCharacters` |
| [4334](../versions/3.10.23/index.js#L4334) | `currentCharacterRelationBadge` |
| [4348](../versions/3.10.23/index.js#L4348) | `renderCurrentPeoplePanel` |
| [4385](../versions/3.10.23/index.js#L4385) | `normalizeHistoryDeltas` |
| [4424](../versions/3.10.23/index.js#L4424) | `normalizeHistoryStageChange` |
| [4447](../versions/3.10.23/index.js#L4447) | `renderRelationDeltaChip` |
| [4465](../versions/3.10.23/index.js#L4465) | `renderStageChangeChip` |
| [4478](../versions/3.10.23/index.js#L4478) | `renderRelationshipHistory` |
| [4538](../versions/3.10.23/index.js#L4538) | `countVisibleDialogueSpans` |
| [4544](../versions/3.10.23/index.js#L4544) | `deriveLiveConversationScene` |
| [4566](../versions/3.10.23/index.js#L4566) | `reconcileObviousStaleCurrentScene` |
| [4576](../versions/3.10.23/index.js#L4576) | `currentSceneDisplayText` |
| [4581](../versions/3.10.23/index.js#L4581) | `currentAutomaticTimeEnvironmentSnapshot` |
| [4600](../versions/3.10.23/index.js#L4600) | `setCurrentStatusEditorValues` |
| [4617](../versions/3.10.23/index.js#L4617) | `currentStatusEditorValues` |
| [4632](../versions/3.10.23/index.js#L4632) | `setCurrentStatusEditorOpen` |
| [4640](../versions/3.10.23/index.js#L4640) | `recalcCurrentEditorEnvironment` |
| [4655](../versions/3.10.23/index.js#L4655) | `saveManualCurrentTimeEnvironment` |
| [4733](../versions/3.10.23/index.js#L4733) | `renderCurrentStatus` |
| [4772](../versions/3.10.23/index.js#L4772) | `nonNegativeInt` |
| [4778](../versions/3.10.23/index.js#L4778) | `clampInt` |
| [4785](../versions/3.10.23/index.js#L4785) | `parseWorldDateTime` |
| [4806](../versions/3.10.23/index.js#L4806) | `parseMatchDateTime` |
| [4826](../versions/3.10.23/index.js#L4826) | `formatDurationMs` |
| [4834](../versions/3.10.23/index.js#L4834) | `getBasketballLockState` |
| [4860](../versions/3.10.23/index.js#L4860) | `setControlDisabled` |
| [4866](../versions/3.10.23/index.js#L4866) | `randomUnit` |
| [4877](../versions/3.10.23/index.js#L4877) | `parseQuarterIndex` |
| [4889](../versions/3.10.23/index.js#L4889) | `parseClockMinutes` |
| [4897](../versions/3.10.23/index.js#L4897) | `estimateRemainingMinutes` |
| [4913](../versions/3.10.23/index.js#L4913) | `estimateHibiyaWinProbability` |
| [4940](../versions/3.10.23/index.js#L4940) | `basketballStartPromptText` |
| [4982](../versions/3.10.23/index.js#L4982) | `showBasketballConfirm` |
| [5025](../versions/3.10.23/index.js#L5025) | `chineseWeekdayFromDate` |
| [5039](../versions/3.10.23/index.js#L5039) | `resolveDirectStartWorldTime` |
| [5084](../versions/3.10.23/index.js#L5084) | `buildFreshBasketballLedgerForDirectStart` |
| [5110](../versions/3.10.23/index.js#L5110) | `enterBasketballMatchImmediately` |
| [5233](../versions/3.10.23/index.js#L5233) | `requestStartBasketballMatch` |
| [5310](../versions/3.10.23/index.js#L5310) | `normalizeBasketballClock` |
| [5328](../versions/3.10.23/index.js#L5328) | `readBasketballSnapshotEditor` |
| [5364](../versions/3.10.23/index.js#L5364) | `currentSavedBasketballSnapshot` |
| [5385](../versions/3.10.23/index.js#L5385) | `buildBasketballSnapshotPrompt` |
| [5419](../versions/3.10.23/index.js#L5419) | `runBasketballDataFromSavedFacts` |
| [5459](../versions/3.10.23/index.js#L5459) | `resetBasketballDataEditor` |
| [5465](../versions/3.10.23/index.js#L5465) | `readBasketballPlayEditor` |
| [5474](../versions/3.10.23/index.js#L5474) | `writeBasketballPlayEditor` |
| [5488](../versions/3.10.23/index.js#L5488) | `saveBasketballPlayPreset` |
| [5512](../versions/3.10.23/index.js#L5512) | `resetBasketballPlayEditor` |
| [5541](../versions/3.10.23/index.js#L5541) | `pickRandomItem` |
| [5547](../versions/3.10.23/index.js#L5547) | `resolveGuaranteedAutoObjectives` |
| [5564](../versions/3.10.23/index.js#L5564) | `buildPlayDirective` |
| [5621](../versions/3.10.23/index.js#L5621) | `runBasketballPlayPreset` |
| [5653](../versions/3.10.23/index.js#L5653) | `estimateAutomaticSimulation` |
| [5669](../versions/3.10.23/index.js#L5669) | `requestAutomaticEndBasketballMatch` |
| [5708](../versions/3.10.23/index.js#L5708) | `reconcileBasketballLifecycle` |
| [5770](../versions/3.10.23/index.js#L5770) | `basketballMatchKey` |
| [5778](../versions/3.10.23/index.js#L5778) | `readCumulativeBasketballValues` |
| [5789](../versions/3.10.23/index.js#L5789) | `buildBasketballLedgerFromView` |
| [5798](../versions/3.10.23/index.js#L5798) | `ensureBasketballLedger` |
| [5829](../versions/3.10.23/index.js#L5829) | `getAuthoritativeBasketballValues` |
| [5843](../versions/3.10.23/index.js#L5843) | `buildBasketballLedgerAuthorityLines` |
| [5875](../versions/3.10.23/index.js#L5875) | `basketballLedgerEventSignature` |
| [5888](../versions/3.10.23/index.js#L5888) | `parseBasketballDeltaComments` |
| [5930](../versions/3.10.23/index.js#L5930) | `getLatestAssistantNarrativeMessage` |
| [5950](../versions/3.10.23/index.js#L5950) | `getLatestUserNarrativeMessage` |
| [5964](../versions/3.10.23/index.js#L5964) | `writeBasketballLedgerToLatestMvu` |
| [6021](../versions/3.10.23/index.js#L6021) | `reconcileBasketballLedgerMonotonic` |
| [6047](../versions/3.10.23/index.js#L6047) | `processHiddenBasketballEventDelta` |
| [6116](../versions/3.10.23/index.js#L6116) | `reconcileAuthoritativeBasketballLedger` |
| [6135](../versions/3.10.23/index.js#L6135) | `syncBasketballLedgerFromManualSave` |
| [6187](../versions/3.10.23/index.js#L6187) | `getBasketballViewState` |
| [6245](../versions/3.10.23/index.js#L6245) | `basketballOutcomeTargetText` |
| [6253](../versions/3.10.23/index.js#L6253) | `renderBasketballControl` |
| [6479](../versions/3.10.23/index.js#L6479) | `saveBasketballNumbers` |
| [6747](../versions/3.10.23/index.js#L6747) | `isCompetitionEliminated` |
| [6757](../versions/3.10.23/index.js#L6757) | `isCompetitionActuallyBlocked` |
| [6769](../versions/3.10.23/index.js#L6769) | `firstRoundForCompetition` |
| [6773](../versions/3.10.23/index.js#L6773) | `automaticScheduleForTournament` |
| [6797](../versions/3.10.23/index.js#L6797) | `resolveAutomaticRoundForCompetition` |
| [6816](../versions/3.10.23/index.js#L6816) | `resetTournamentEditorForCompetitionSwitch` |
| [6848](../versions/3.10.23/index.js#L6848) | `tournamentPoolKind` |
| [6877](../versions/3.10.23/index.js#L6877) | `getOpponentPoolForTournament` |
| [6885](../versions/3.10.23/index.js#L6885) | `fillSelectOptions` |
| [6897](../versions/3.10.23/index.js#L6897) | `setConditionalFieldVisible` |
| [6902](../versions/3.10.23/index.js#L6902) | `tournamentEditorSelectedCompetition` |
| [6920](../versions/3.10.23/index.js#L6920) | `resolveAutomaticCompetition` |
| [6934](../versions/3.10.23/index.js#L6934) | `resolveAutomaticRound` |
| [6947](../versions/3.10.23/index.js#L6947) | `nextTournamentRoundLabel` |
| [6977](../versions/3.10.23/index.js#L6977) | `nextScheduledTournamentDateForAdvance` |
| [7005](../versions/3.10.23/index.js#L7005) | `buildPostWinTournamentAdvance` |
| [7035](../versions/3.10.23/index.js#L7035) | `tournamentNeedsLegacyRoundAdvance` |
| [7050](../versions/3.10.23/index.js#L7050) | `nextAutomaticTournamentDate` |
| [7065](../versions/3.10.23/index.js#L7065) | `stableStringHash` |
| [7075](../versions/3.10.23/index.js#L7075) | `automaticMatchTime` |
| [7083](../versions/3.10.23/index.js#L7083) | `randomOpponentFromPool` |
| [7096](../versions/3.10.23/index.js#L7096) | `renderOpponentSelectForTournament` |
| [7134](../versions/3.10.23/index.js#L7134) | `syncTournamentEditorConditionalUi` |
| [7216](../versions/3.10.23/index.js#L7216) | `isTournamentEditorOpen` |
| [7221](../versions/3.10.23/index.js#L7221) | `fillTournamentEditorFromCurrent` |
| [7314](../versions/3.10.23/index.js#L7314) | `setTournamentEditorOpen` |
| [7338](../versions/3.10.23/index.js#L7338) | `cancelTournamentEditor` |
| [7344](../versions/3.10.23/index.js#L7344) | `saveTournamentEditor` |
| [7507](../versions/3.10.23/index.js#L7507) | `autoDetermineAndLockOpponent` |
| [7633](../versions/3.10.23/index.js#L7633) | `runTournamentInfoForPreparation` |
| [7730](../versions/3.10.23/index.js#L7730) | `remainingRegulationMinutes` |
| [7769](../versions/3.10.23/index.js#L7769) | `readPostgameCustomStats` |
| [7789](../versions/3.10.23/index.js#L7789) | `writePostgameCustomStats` |
| [7807](../versions/3.10.23/index.js#L7807) | `syncPostgameStatsEditor` |
| [7843](../versions/3.10.23/index.js#L7843) | `currentPostgameBaseline` |
| [7859](../versions/3.10.23/index.js#L7859) | `clearPostgameEditorFields` |
| [7875](../versions/3.10.23/index.js#L7875) | `samePostgamePreviewMatch` |
| [7880](../versions/3.10.23/index.js#L7880) | `postgamePreviewValidation` |
| [7904](../versions/3.10.23/index.js#L7904) | `updatePostgamePreviewUi` |
| [7935](../versions/3.10.23/index.js#L7935) | `generatePostgameStatsPreview` |
| [7987](../versions/3.10.23/index.js#L7987) | `savePostgameStatsPreview` |
| [8025](../versions/3.10.23/index.js#L8025) | `resetPostgameStatsPreview` |
| [8043](../versions/3.10.23/index.js#L8043) | `markPostgamePreviewDirty` |
| [8059](../versions/3.10.23/index.js#L8059) | `validateCustomPostgameStats` |
| [8077](../versions/3.10.23/index.js#L8077) | `randomIntInclusive` |
| [8084](../versions/3.10.23/index.js#L8084) | `simulateAutomaticPlayerFinalStats` |
| [8221](../versions/3.10.23/index.js#L8221) | `resolveTerminalPlayerStats` |
| [8244](../versions/3.10.23/index.js#L8244) | `buildFinalGameReactionInstruction` |
| [8291](../versions/3.10.23/index.js#L8291) | `simulateForcedTerminalSnapshot` |
| [8365](../versions/3.10.23/index.js#L8365) | `finalizeBasketballResultImmediately` |
| [8618](../versions/3.10.23/index.js#L8618) | `setBasketballOutcomeTarget` |
| [8646](../versions/3.10.23/index.js#L8646) | `clearBasketballOutcomeTarget` |
| [8659](../versions/3.10.23/index.js#L8659) | `syncBasketballOutcomeTarget` |
| [8702](../versions/3.10.23/index.js#L8702) | `historyEscape` |
| [8712](../versions/3.10.23/index.js#L8712) | `tournamentSeasonLabel` |
| [8730](../versions/3.10.23/index.js#L8730) | `tournamentHistoryPlacement` |
| [8773](../versions/3.10.23/index.js#L8773) | `inferTournamentQualification` |
| [8812](../versions/3.10.23/index.js#L8812) | `ensureTournamentCurrentRun` |
| [8861](../versions/3.10.23/index.js#L8861) | `tournamentHistoryUpsert` |
| [8888](../versions/3.10.23/index.js#L8888) | `tournamentGameSignature` |
| [8899](../versions/3.10.23/index.js#L8899) | `registerTournamentFinishedGame` |
| [9022](../versions/3.10.23/index.js#L9022) | `registerNaturalTournamentFinishIfNeeded` |
| [9119](../versions/3.10.23/index.js#L9119) | `tournamentHistoryPromptLines` |
| [9168](../versions/3.10.23/index.js#L9168) | `tournamentHistoryListHtml` |
| [9278](../versions/3.10.23/index.js#L9278) | `tournamentHistoryRenderSignature` |
| [9300](../versions/3.10.23/index.js#L9300) | `rememberTournamentHistoryExpandedFromDom` |
| [9328](../versions/3.10.23/index.js#L9328) | `restoreTournamentHistoryExpanded` |
| [9367](../versions/3.10.23/index.js#L9367) | `renderTournamentHistory` |
| [9405](../versions/3.10.23/index.js#L9405) | `findTournamentHistory` |
| [9413](../versions/3.10.23/index.js#L9413) | `editTournamentHistory` |
| [9492](../versions/3.10.23/index.js#L9492) | `addManualTournamentHistory` |
| [9590](../versions/3.10.23/index.js#L9590) | `basketballPerformanceTier` |
| [9648](../versions/3.10.23/index.js#L9648) | `buildBasketballAtmosphereLines` |
| [9664](../versions/3.10.23/index.js#L9664) | `buildBasketballImpactLines` |
| [9687](../versions/3.10.23/index.js#L9687) | `buildBasketballOutcomeLines` |
| [9730](../versions/3.10.23/index.js#L9730) | `readStateFromMetadata` |
| [9943](../versions/3.10.23/index.js#L9943) | `saveStateToMetadata` |
| [9961](../versions/3.10.23/index.js#L9961) | `buildCurrentRelationshipSemantics` |
| [9986](../versions/3.10.23/index.js#L9986) | `buildPlayerAgencyLines` |
| [10018](../versions/3.10.23/index.js#L10018) | `buildDensityLines` |
| [10056](../versions/3.10.23/index.js#L10056) | `buildNpcSpotlightLines` |
| [10083](../versions/3.10.23/index.js#L10083) | `buildSceneGoalLines` |
| [10141](../versions/3.10.23/index.js#L10141) | `buildHeroinePerspectiveLines` |
| [10197](../versions/3.10.23/index.js#L10197) | `todoId` |
| [10208](../versions/3.10.23/index.js#L10208) | `todoMarkerId` |
| [10212](../versions/3.10.23/index.js#L10212) | `todoComparableText` |
| [10218](../versions/3.10.23/index.js#L10218) | `todoTitleSimilarity` |
| [10239](../versions/3.10.23/index.js#L10239) | `todoSameSchedule` |
| [10250](../versions/3.10.23/index.js#L10250) | `todoLikelyDuplicate` |
| [10262](../versions/3.10.23/index.js#L10262) | `cleanTodoText` |
| [10266](../versions/3.10.23/index.js#L10266) | `normalizeTodoItem` |
| [10297](../versions/3.10.23/index.js#L10297) | `normalizeTodoState` |
| [10319](../versions/3.10.23/index.js#L10319) | `todoWorldClock` |
| [10323](../versions/3.10.23/index.js#L10323) | `todoDueClock` |
| [10328](../versions/3.10.23/index.js#L10328) | `todoEndClock` |
| [10335](../versions/3.10.23/index.js#L10335) | `todoExpiryClock` |
| [10344](../versions/3.10.23/index.js#L10344) | `formatTodoCountdown` |
| [10356](../versions/3.10.23/index.js#L10356) | `todoScheduleText` |
| [10362](../versions/3.10.23/index.js#L10362) | `todoConflictMap` |
| [10390](../versions/3.10.23/index.js#L10390) | `refreshTodoStatuses` |
| [10408](../versions/3.10.23/index.js#L10408) | `findTodoForAction` |
| [10442](../versions/3.10.23/index.js#L10442) | `upsertTodoFromMarker` |
| [10479](../versions/3.10.23/index.js#L10479) | `applyTodoMarkerAction` |
| [10498](../versions/3.10.23/index.js#L10498) | `parseTodoMarkers` |
| [10513](../versions/3.10.23/index.js#L10513) | `processTodoMarkers` |
| [10560](../versions/3.10.23/index.js#L10560) | `activeTodoPromptLines` |
| [10593](../versions/3.10.23/index.js#L10593) | `renderTodoPage` |
| [10636](../versions/3.10.23/index.js#L10636) | `manualAddTodo` |
| [10659](../versions/3.10.23/index.js#L10659) | `updateTodoStatusManual` |
| [10671](../versions/3.10.23/index.js#L10671) | `deleteTodoManual` |
| [10681](../versions/3.10.23/index.js#L10681) | `inferredFastForwardClock` |
| [10699](../versions/3.10.23/index.js#L10699) | `todosCrossedByFastForward` |
| [10709](../versions/3.10.23/index.js#L10709) | `confirmTodoFastForward` |
| [10717](../versions/3.10.23/index.js#L10717) | `buildPersistentPrompt` |
| [10831](../versions/3.10.23/index.js#L10831) | `applyPersistentPrompt` |
| [10848](../versions/3.10.23/index.js#L10848) | `compactContinuityExcerpt` |
| [10859](../versions/3.10.23/index.js#L10859) | `buildLiveNarrativeContinuityLines` |
| [10882](../versions/3.10.23/index.js#L10882) | `captureCurrentProtagonistAnchor` |
| [10903](../versions/3.10.23/index.js#L10903) | `getDirectorContinuityAnchor` |
| [10912](../versions/3.10.23/index.js#L10912) | `buildDirectorContinuityLockLines` |
| [10950](../versions/3.10.23/index.js#L10950) | `directorOneShotConflictReason` |
| [10961](../versions/3.10.23/index.js#L10961) | `blockIfPersistentSceneWouldBeAbandoned` |
| [10968](../versions/3.10.23/index.js#L10968) | `wrapOneShot` |
| [10999](../versions/3.10.23/index.js#L10999) | `renderArmedState` |
| [11006](../versions/3.10.23/index.js#L11006) | `clearOneShotPrompt` |
| [11022](../versions/3.10.23/index.js#L11022) | `armOneShot` |
| [11047](../versions/3.10.23/index.js#L11047) | `getLatestVisibleNarrativeTurn` |
| [11068](../versions/3.10.23/index.js#L11068) | `buildDirectorLoudContinuationPrompt` |
| [11092](../versions/3.10.23/index.js#L11092) | `stripRepeatedDirectorEcho` |
| [11114](../versions/3.10.23/index.js#L11114) | `generateDirectorContinuationAsNewMessage` |
| [11151](../versions/3.10.23/index.js#L11151) | `triggerGenerationRobust` |
| [11223](../versions/3.10.23/index.js#L11223) | `setActionButtonsBusy` |
| [11230](../versions/3.10.23/index.js#L11230) | `executeOneShot` |
| [11299](../versions/3.10.23/index.js#L11299) | `advanceCurrentPlotOneStep` |
| [11325](../versions/3.10.23/index.js#L11325) | `introduceWorldActiveEvent` |
| [11360](../versions/3.10.23/index.js#L11360) | `startPersistentSceneGoal` |
| [11414](../versions/3.10.23/index.js#L11414) | `requestEndCurrentScene` |
| [11452](../versions/3.10.23/index.js#L11452) | `finalizeSceneCloseAfterGeneration` |
| [11495](../versions/3.10.23/index.js#L11495) | `syncMapFabPosition` |
| [11513](../versions/3.10.23/index.js#L11513) | `mapClamp` |
| [11517](../versions/3.10.23/index.js#L11517) | `mapProject` |
| [11527](../versions/3.10.23/index.js#L11527) | `mapUnproject` |
| [11535](../versions/3.10.23/index.js#L11535) | `mapDistanceKm` |
| [11547](../versions/3.10.23/index.js#L11547) | `isMapLocationDiscovered` |
| [11552](../versions/3.10.23/index.js#L11552) | `getMapVisibleLocations` |
| [11561](../versions/3.10.23/index.js#L11561) | `normalizeMapLocationText` |
| [11567](../versions/3.10.23/index.js#L11567) | `inferCurrentMapLocation` |
| [11591](../versions/3.10.23/index.js#L11591) | `getMapWorldDateTime` |
| [11601](../versions/3.10.23/index.js#L11601) | `weekdayZhFromDate` |
| [11608](../versions/3.10.23/index.js#L11608) | `addMinutesToWorldDateTime` |
| [11619](../versions/3.10.23/index.js#L11619) | `estimateMapTravel` |
| [11655](../versions/3.10.23/index.js#L11655) | `mapIntentMatches` |
| [11678](../versions/3.10.23/index.js#L11678) | `mapCategoryIcon` |
| [11682](../versions/3.10.23/index.js#L11682) | `mapCategoryLabel` |
| [11686](../versions/3.10.23/index.js#L11686) | `renderMapLayers` |
| [11706](../versions/3.10.23/index.js#L11706) | `setMapView` |
| [11717](../versions/3.10.23/index.js#L11717) | `focusMapLocation` |
| [11723](../versions/3.10.23/index.js#L11723) | `scheduleMapRender` |
| [11732](../versions/3.10.23/index.js#L11732) | `renderInteractiveMap` |
| [11828](../versions/3.10.23/index.js#L11828) | `closeMapPopup` |
| [11833](../versions/3.10.23/index.js#L11833) | `showMapPopup` |
| [11864](../versions/3.10.23/index.js#L11864) | `renderMapSidebar` |
| [11926](../versions/3.10.23/index.js#L11926) | `updateMapWorldSummary` |
| [11933](../versions/3.10.23/index.js#L11933) | `setMapOpen` |
| [11958](../versions/3.10.23/index.js#L11958) | `bindMapUi` |
| [12038](../versions/3.10.23/index.js#L12038) | `mapDiscoverySignature` |
| [12042](../versions/3.10.23/index.js#L12042) | `parseMapDiscoveryComments` |
| [12061](../versions/3.10.23/index.js#L12061) | `processMapDiscoveryMarkers` |
| [12093](../versions/3.10.23/index.js#L12093) | `requestMapTravel` |
| [12173](../versions/3.10.23/index.js#L12173) | `schedulePendingMapTravelCommit` |
| [12182](../versions/3.10.23/index.js#L12182) | `finalizePendingMapTravel` |
| [12235](../versions/3.10.23/index.js#L12235) | `clampFabPosition` |
| [12246](../versions/3.10.23/index.js#L12246) | `setFabPosition` |
| [12264](../versions/3.10.23/index.js#L12264) | `loadFabPosition` |
| [12275](../versions/3.10.23/index.js#L12275) | `positionPanelNearFab` |
| [12299](../versions/3.10.23/index.js#L12299) | `bindFabDrag` |
| [12420](../versions/3.10.23/index.js#L12420) | `createUi` |
| [13385](../versions/3.10.23/index.js#L13385) | `setPanelOpen` |
| [13406](../versions/3.10.23/index.js#L13406) | `renderSceneGoalState` |
| [13433](../versions/3.10.23/index.js#L13433) | `heroinePerspectiveShortName` |
| [13444](../versions/3.10.23/index.js#L13444) | `renderHeroinePerspectiveUi` |
| [13490](../versions/3.10.23/index.js#L13490) | `saveHeroinePerspective` |
| [13516](../versions/3.10.23/index.js#L13516) | `enterHeroinePerspective` |
| [13550](../versions/3.10.23/index.js#L13550) | `buildQuickHeroineObservationInstruction` |
| [13560](../versions/3.10.23/index.js#L13560) | `runQuickHeroineObservation` |
| [13584](../versions/3.10.23/index.js#L13584) | `runHeroinePerspectiveCommand` |
| [13629](../versions/3.10.23/index.js#L13629) | `exitHeroinePerspective` |
| [13651](../versions/3.10.23/index.js#L13651) | `countTextOccurrences` |
| [13665](../versions/3.10.23/index.js#L13665) | `getRecentNarrativeMessages` |
| [13679](../versions/3.10.23/index.js#L13679) | `detectRelationshipAutopilotTarget` |
| [13796](../versions/3.10.23/index.js#L13796) | `getRelationshipAutopilotTarget` |
| [13814](../versions/3.10.23/index.js#L13814) | `getHeroineRelationFull` |
| [13830](../versions/3.10.23/index.js#L13830) | `relationshipAutopilotDelta` |
| [13842](../versions/3.10.23/index.js#L13842) | `formatSignedDelta` |
| [13848](../versions/3.10.23/index.js#L13848) | `parseRelationshipAutopilotMarkerFromRecentMessages` |
| [13885](../versions/3.10.23/index.js#L13885) | `relationshipAutopilotIntensityRank` |
| [13891](../versions/3.10.23/index.js#L13891) | `relationshipAutopilotResultText` |
| [13928](../versions/3.10.23/index.js#L13928) | `renderRelationshipAutopilotUi` |
| [14009](../versions/3.10.23/index.js#L14009) | `latestVisibleTurnReferencesCharacter` |
| [14017](../versions/3.10.23/index.js#L14017) | `buildRelationshipAutopilotCommonLines` |
| [14063](../versions/3.10.23/index.js#L14063) | `buildRelationshipAutopilotInstruction` |
| [14128](../versions/3.10.23/index.js#L14128) | `relationshipAutopilotHistorySource` |
| [14135](../versions/3.10.23/index.js#L14135) | `runRelationshipAutopilot` |
| [14230](../versions/3.10.23/index.js#L14230) | `finalizeRelationshipAutopilotResult` |
| [14395](../versions/3.10.23/index.js#L14395) | `scheduleRelationshipAutopilotFinalize` |
| [14406](../versions/3.10.23/index.js#L14406) | `clearRelationshipAutopilotPending` |
| [14417](../versions/3.10.23/index.js#L14417) | `renderStateToUi` |
| [14459](../versions/3.10.23/index.js#L14459) | `updateRelationStageUi` |
| [14486](../versions/3.10.23/index.js#L14486) | `applyStageDefaultsToEditor` |
| [14495](../versions/3.10.23/index.js#L14495) | `inferStageFromEditorValues` |
| [14506](../versions/3.10.23/index.js#L14506) | `getCurrentEditorRelation` |
| [14511](../versions/3.10.23/index.js#L14511) | `getCurrentMvuRelation` |
| [14512](../versions/3.10.23/index.js#L14512) | `ensureRelationshipSnapshot` |
| [14513](../versions/3.10.23/index.js#L14513) | `writeRelationToMvu` |
| [14514](../versions/3.10.23/index.js#L14514) | `applyManualRelation` |
| [14515](../versions/3.10.23/index.js#L14515) | `continueNaturalFromCurrent` |
| [14516](../versions/3.10.23/index.js#L14516) | `restoreRelationshipSnapshot` |
| [14517](../versions/3.10.23/index.js#L14517) | `acceptCurrentAndClearSnapshot` |
| [14518](../versions/3.10.23/index.js#L14518) | `renderRelationshipOverrideState` |
| [14526](../versions/3.10.23/index.js#L14526) | `renderRelationEditor` |
| [14546](../versions/3.10.23/index.js#L14546) | `bindUi` |
| [15193](../versions/3.10.23/index.js#L15193) | `reapplyRelationshipOverridesToLatestMvu` |
| [15238](../versions/3.10.23/index.js#L15238) | `bindSillyTavernEvents` |
| [15393](../versions/3.10.23/index.js#L15393) | `init` |
