# 3.10.31 · 源码索引

源码：[index.js](../versions/3.10.31/index.js)。行号以归档文件为准。动态模板的文案按源码表示；本表不是运行测试。

## 界面控件

| 行 | 元素 | ID / 属性 | 文案或字段 |
|---:|---|---|---|
| [12106](../versions/3.10.31/index.js#L12106) | button | `hibiya-fab` | 🎛陈 |
| [12107](../versions/3.10.31/index.js#L12107) | button | `hibiya-map-fab` | 🗺 |
| [12115](../versions/3.10.31/index.js#L12115) | button | `hibiya-close` | × |
| [12119](../versions/3.10.31/index.js#L12119) | button | `current` | 📍 当前状态 |
| [12120](../versions/3.10.31/index.js#L12120) | button | `status` | 📅 世界状态 |
| [12121](../versions/3.10.31/index.js#L12121) | button | `basketball` | 🏀 篮球控制 |
| [12122](../versions/3.10.31/index.js#L12122) | button | `todo` | ✅ 待办事项 |
| [12123](../versions/3.10.31/index.js#L12123) | button | `director` | 🎛 导演控制 |
| [12158](../versions/3.10.31/index.js#L12158) | button | `hibiya-current-refresh` | 刷新当前状态 |
| [12159](../versions/3.10.31/index.js#L12159) | button | `hibiya-history-clear` | 清空关系记录 |
| [12173](../versions/3.10.31/index.js#L12173) | button | `hibiya-refresh-mvu` | 刷新数据 |
| [12190](../versions/3.10.31/index.js#L12190) | input | `hibiya-story-date-input` |  |
| [12191](../versions/3.10.31/index.js#L12191) | button | `hibiya-story-date-save` | 修改剧情日期 |
| [12252](../versions/3.10.31/index.js#L12252) | select | `hibiya-edit-match-period` |  |
| [12261](../versions/3.10.31/index.js#L12261) | input | `hibiya-edit-match-clock` | MM:SS |
| [12279](../versions/3.10.31/index.js#L12279) | input | `hibiya-edit-hibiya-score` |  |
| [12282](../versions/3.10.31/index.js#L12282) | input | `hibiya-edit-opponent-score` |  |
| [12288](../versions/3.10.31/index.js#L12288) | input | `hibiya-edit-player-points` |  |
| [12291](../versions/3.10.31/index.js#L12291) | input | `hibiya-edit-player-rebounds` |  |
| [12294](../versions/3.10.31/index.js#L12294) | input | `hibiya-edit-player-assists` |  |
| [12297](../versions/3.10.31/index.js#L12297) | input | `hibiya-edit-player-steals` |  |
| [12300](../versions/3.10.31/index.js#L12300) | input | `hibiya-edit-player-blocks` |  |
| [12303](../versions/3.10.31/index.js#L12303) | input | `hibiya-edit-player-turnovers` |  |
| [12306](../versions/3.10.31/index.js#L12306) | input | `hibiya-edit-player-fouls` |  |
| [12309](../versions/3.10.31/index.js#L12309) | input | `hibiya-edit-player-stamina` |  |
| [12314](../versions/3.10.31/index.js#L12314) | button | `hibiya-bball-save-numbers` | 保存 |
| [12315](../versions/3.10.31/index.js#L12315) | button | `hibiya-bball-reset-numbers` | 重置 |
| [12316](../versions/3.10.31/index.js#L12316) | button | `hibiya-bball-run-numbers` | 运行 |
| [12320](../versions/3.10.31/index.js#L12320) | button | `hibiya-bball-start-match` | 开始比赛 |
| [12323](../versions/3.10.31/index.js#L12323) | button | `hibiya-bball-end-match` | 结束比赛 · 自动模拟 |
| [12339](../versions/3.10.31/index.js#L12339) | select | `hibiya-play-form` |  |
| [12348](../versions/3.10.31/index.js#L12348) | select | `hibiya-play-offense` |  |
| [12369](../versions/3.10.31/index.js#L12369) | select | `hibiya-play-defense` |  |
| [12386](../versions/3.10.31/index.js#L12386) | input | `hibiya-play-guaranteed` |  |
| [12390](../versions/3.10.31/index.js#L12390) | button | `hibiya-bball-save-play` | 保存 |
| [12391](../versions/3.10.31/index.js#L12391) | button | `hibiya-bball-reset-play` | 重置 |
| [12392](../versions/3.10.31/index.js#L12392) | button | `hibiya-bball-run-play` | 运行 |
| [12417](../versions/3.10.31/index.js#L12417) | button | `hibiya-bball-auto-opponent` | 自动确定并锁定对手 |
| [12418](../versions/3.10.31/index.js#L12418) | button | `hibiya-bball-open-tournament-editor` | 修改赛事信息 |
| [12421](../versions/3.10.31/index.js#L12421) | button | `hibiya-bball-run-tournament-info` | 运行赛事信息 · 进入备赛剧情 |
| [12437](../versions/3.10.31/index.js#L12437) | select | `hibiya-edit-competition-select` |  |
| [12443](../versions/3.10.31/index.js#L12443) | input | `hibiya-edit-competition-custom` | 输入赛事名称 |
| [12447](../versions/3.10.31/index.js#L12447) | select | `hibiya-edit-round-select` |  |
| [12453](../versions/3.10.31/index.js#L12453) | input | `hibiya-edit-round-custom` | 例如：资格赛 / 排位赛 |
| [12457](../versions/3.10.31/index.js#L12457) | select | `hibiya-edit-opponent-select` |  |
| [12467](../versions/3.10.31/index.js#L12467) | input | `hibiya-edit-opponent-custom` | 输入现实存在的高校名称 |
| [12472](../versions/3.10.31/index.js#L12472) | select | `hibiya-edit-date-mode` |  |
| [12480](../versions/3.10.31/index.js#L12480) | select | `hibiya-edit-time-mode` |  |
| [12489](../versions/3.10.31/index.js#L12489) | input | `hibiya-edit-next-match-date` |  |
| [12493](../versions/3.10.31/index.js#L12493) | input | `hibiya-edit-next-match-time` |  |
| [12497](../versions/3.10.31/index.js#L12497) | select | `hibiya-edit-tournament-status` |  |
| [12512](../versions/3.10.31/index.js#L12512) | button | `hibiya-bball-cancel-tournament-edit` | 取消修改 |
| [12513](../versions/3.10.31/index.js#L12513) | button | `hibiya-bball-save-tournament` | 保存赛事信息 |
| [12540](../versions/3.10.31/index.js#L12540) | button | `hibiya-tournament-history-add` | 补录旧赛事 |
| [12557](../versions/3.10.31/index.js#L12557) | select | `hibiya-postgame-stats-mode` |  |
| [12573](../versions/3.10.31/index.js#L12573) | input | `hibiya-postgame-points` |  |
| [12576](../versions/3.10.31/index.js#L12576) | input | `hibiya-postgame-rebounds` |  |
| [12579](../versions/3.10.31/index.js#L12579) | input | `hibiya-postgame-assists` |  |
| [12582](../versions/3.10.31/index.js#L12582) | input | `hibiya-postgame-steals` |  |
| [12585](../versions/3.10.31/index.js#L12585) | input | `hibiya-postgame-blocks` |  |
| [12588](../versions/3.10.31/index.js#L12588) | input | `hibiya-postgame-turnovers` |  |
| [12591](../versions/3.10.31/index.js#L12591) | input | `hibiya-postgame-fouls` |  |
| [12594](../versions/3.10.31/index.js#L12594) | input | `hibiya-postgame-stamina` |  |
| [12599](../versions/3.10.31/index.js#L12599) | button | `hibiya-postgame-generate` | 生成自动预览 |
| [12602](../versions/3.10.31/index.js#L12602) | button | `hibiya-postgame-reset` | 重置 |
| [12605](../versions/3.10.31/index.js#L12605) | button | `hibiya-postgame-save` | 保存赛后数据 · 解锁赛果 |
| [12612](../versions/3.10.31/index.js#L12612) | button | `hibiya-bball-win` | 直接战胜该对手 |
| [12615](../versions/3.10.31/index.js#L12615) | button | `hibiya-bball-lose` | 输给该对手 |
| [12620](../versions/3.10.31/index.js#L12620) | button | `hibiya-bball-clear-target` | 清除赛果导演目标 |
| [12629](../versions/3.10.31/index.js#L12629) | button | `hibiya-bball-confirm-no` | 否 |
| [12630](../versions/3.10.31/index.js#L12630) | button | `hibiya-bball-confirm-yes` | 是 |
| [12655](../versions/3.10.31/index.js#L12655) | input | `hibiya-todo-new-title` | 待办事项 |
| [12656](../versions/3.10.31/index.js#L12656) | input | `hibiya-todo-new-person` | 相关人物（可留空） |
| [12658](../versions/3.10.31/index.js#L12658) | input | `hibiya-todo-new-date` |  |
| [12659](../versions/3.10.31/index.js#L12659) | input | `hibiya-todo-new-time` |  |
| [12662](../versions/3.10.31/index.js#L12662) | input | `hibiya-todo-new-location` | 可留空 |
| [12663](../versions/3.10.31/index.js#L12663) | input | `hibiya-todo-new-duration` | 未知可留空 |
| [12665](../versions/3.10.31/index.js#L12665) | button | `hibiya-todo-add` | 添加待办 |
| [12681](../versions/3.10.31/index.js#L12681) | button | `hibiya-clear-one-shot` | 清除 |
| [12696](../versions/3.10.31/index.js#L12696) | select | `hibiya-rel-auto-target-mode` |  |
| [12703](../versions/3.10.31/index.js#L12703) | select | `hibiya-rel-auto-char` |  |
| [12711](../versions/3.10.31/index.js#L12711) | select | `hibiya-rel-auto-positive-intensity` |  |
| [12719](../versions/3.10.31/index.js#L12719) | select | `hibiya-rel-auto-negative-intensity` |  |
| [12728](../versions/3.10.31/index.js#L12728) | button | `hibiya-rel-auto-courtship` | 💗 自动攻略 · 单次 |
| [12731](../versions/3.10.31/index.js#L12731) | button | `hibiya-rel-auto-decrease` | 💔 自动降值 · 单次 |
| [12759](../versions/3.10.31/index.js#L12759) | select | `hibiya-perspective-char` |  |
| [12765](../versions/3.10.31/index.js#L12765) | button | `hibiya-perspective-observe` | 👁 观察并切入 |
| [12766](../versions/3.10.31/index.js#L12766) | button | `hibiya-perspective-control` | 🎮 控制并切入 |
| [12770](../versions/3.10.31/index.js#L12770) | button | `where` | 她在哪 / 在干嘛 |
| [12771](../versions/3.10.31/index.js#L12771) | button | `mind` | 看内心活动 |
| [12772](../versions/3.10.31/index.js#L12772) | button | `reaction` | 对主角的真实反应 |
| [12773](../versions/3.10.31/index.js#L12773) | button | `full` | 完整幕后视角 |
| [12777](../versions/3.10.31/index.js#L12777) | textarea | `hibiya-perspective-command` | 观察模式：例如‘我想看她怎么消化刚才那场比赛’。控制模式：例如‘让她放学后主动去篮球馆外等陈予哲，但先不要发消息告诉他。’ |
| [12780](../versions/3.10.31/index.js#L12780) | button | `hibiya-perspective-run` | 按当前模式执行并生成 |
| [12781](../versions/3.10.31/index.js#L12781) | button | `hibiya-perspective-exit` | ↩ 退出女主视角 · 返回陈予哲 |
| [12787](../versions/3.10.31/index.js#L12787) | select | `hibiya-pacing` |  |
| [12793](../versions/3.10.31/index.js#L12793) | select | `hibiya-route` |  |
| [12800](../versions/3.10.31/index.js#L12800) | select | `hibiya-route-strength` |  |
| [12806](../versions/3.10.31/index.js#L12806) | select | `hibiya-story-focus` |  |
| [12814](../versions/3.10.31/index.js#L12814) | select | `hibiya-player-agency` |  |
| [12824](../versions/3.10.31/index.js#L12824) | select | `hibiya-dialogue-density` |  |
| [12829](../versions/3.10.31/index.js#L12829) | select | `hibiya-narration-density` |  |
| [12836](../versions/3.10.31/index.js#L12836) | select | `hibiya-npc-spotlight` |  |
| [12842](../versions/3.10.31/index.js#L12842) | button | `hibiya-save-director` | 保存并更新 AI 持续参数 |
| [12851](../versions/3.10.31/index.js#L12851) | button | `hibiya-advance-current` | ▶ 推动当前剧情 |
| [12852](../versions/3.10.31/index.js#L12852) | button | `hibiya-world-event` | 🎬 世界主动事件 |
| [12862](../versions/3.10.31/index.js#L12862) | select | `hibiya-encounter-char` |  |
| [12867](../versions/3.10.31/index.js#L12867) | select | `hibiya-encounter-mode` |  |
| [12872](../versions/3.10.31/index.js#L12872) | button | `hibiya-run-encounter` | 安排互动并生成 |
| [12886](../versions/3.10.31/index.js#L12886) | select | `hibiya-rel-char` |  |
| [12892](../versions/3.10.31/index.js#L12892) | input | `hibiya-rel-closeness` |  |
| [12893](../versions/3.10.31/index.js#L12893) | input | `hibiya-rel-trust` |  |
| [12894](../versions/3.10.31/index.js#L12894) | input | `hibiya-rel-romance` |  |
| [12898](../versions/3.10.31/index.js#L12898) | select | `hibiya-rel-stage` |  |
| [12907](../versions/3.10.31/index.js#L12907) | button | `hibiya-rel-apply-natural` | 应用修改 · 从当前关系继续自然发展 |
| [12908](../versions/3.10.31/index.js#L12908) | button | `hibiya-rel-apply-lock` | 应用修改并锁定当前关系 |
| [12910](../versions/3.10.31/index.js#L12910) | button | `hibiya-rel-reload` | 重新读取 MVU |
| [12911](../versions/3.10.31/index.js#L12911) | button | `hibiya-rel-unlock` | 从当前关系继续自然发展 |
| [12913](../versions/3.10.31/index.js#L12913) | button | `hibiya-rel-restore-snapshot` | 撤销手动修改 · 恢复修改前关系 |
| [12914](../versions/3.10.31/index.js#L12914) | button | `hibiya-rel-accept-snapshot` | 接受当前关系 · 清除修改前快照 |
| [12925](../versions/3.10.31/index.js#L12925) | textarea | `hibiya-scene-goal` | 例如：和橘葵一起去吃午饭。重点是轻松自然的聊天和互动，不要急着结束饭局。 |
| [12929](../versions/3.10.31/index.js#L12929) | button | `hibiya-start-scene` | 设为持续场景并生成 |
| [12932](../versions/3.10.31/index.js#L12932) | button | `hibiya-end-scene` | 结束当前场景并生成 |
| [12940](../versions/3.10.31/index.js#L12940) | button | `hibiya-reset-director` | 恢复导演参数为默认 |
| [12952](../versions/3.10.31/index.js#L12952) | button | `hibiya-map-close` | × |
| [12956](../versions/3.10.31/index.js#L12956) | button | `hibiya-map-nearby` | 📍 附近 |
| [12957](../versions/3.10.31/index.js#L12957) | select | `hibiya-map-intent` |  |
| [12970](../versions/3.10.31/index.js#L12970) | select | `hibiya-map-region` |  |
| [12982](../versions/3.10.31/index.js#L12982) | button | `hibiya-map-current` | ◎ 当前 |
| [12983](../versions/3.10.31/index.js#L12983) | button | `hibiya-map-layers-toggle` | ☷ 图层 |
| [12997](../versions/3.10.31/index.js#L12997) | button | `hibiya-map-zoom-in` | ＋ |
| [12998](../versions/3.10.31/index.js#L12998) | button | `hibiya-map-zoom-out` | − |

## 命名函数

| 行 | 函数 |
|---:|---|
| [192](../versions/3.10.31/index.js#L192) | `loadExternalMapLocations` |
| [437](../versions/3.10.31/index.js#L437) | `relationshipAddressForStage` |
| [590](../versions/3.10.31/index.js#L590) | `getStageConfig` |
| [594](../versions/3.10.31/index.js#L594) | `inferRelationshipStage` |
| [607](../versions/3.10.31/index.js#L607) | `relationshipStageProgress` |
| [623](../versions/3.10.31/index.js#L623) | `relationshipIntensityLabel` |
| [631](../versions/3.10.31/index.js#L631) | `buildRelationshipTexture` |
| [670](../versions/3.10.31/index.js#L670) | `relationRangeText` |
| [676](../versions/3.10.31/index.js#L676) | `analyzeRelationshipBalance` |
| [691](../versions/3.10.31/index.js#L691) | `relationshipSemanticProfile` |
| [730](../versions/3.10.31/index.js#L730) | `ctx` |
| [734](../versions/3.10.31/index.js#L734) | `notify` |
| [739](../versions/3.10.31/index.js#L739) | `esc` |
| [748](../versions/3.10.31/index.js#L748) | `cloneData` |
| [753](../versions/3.10.31/index.js#L753) | `getPath` |
| [757](../versions/3.10.31/index.js#L757) | `setPath` |
| [768](../versions/3.10.31/index.js#L768) | `clamp100` |
| [778](../versions/3.10.31/index.js#L778) | `waitForMvu` |
| [808](../versions/3.10.31/index.js#L808) | `getLatestMvuData` |
| [820](../versions/3.10.31/index.js#L820) | `getRawLatestStatData` |
| [824](../versions/3.10.31/index.js#L824) | `committedClockOverride` |
| [831](../versions/3.10.31/index.js#L831) | `applyCommittedClockOverrideToStat` |
| [854](../versions/3.10.31/index.js#L854) | `getLatestStatData` |
| [860](../versions/3.10.31/index.js#L860) | `enforceCommittedClockOnVariables` |
| [871](../versions/3.10.31/index.js#L871) | `replaceLatestMvuData` |
| [885](../versions/3.10.31/index.js#L885) | `updateMvu` |
| [899](../versions/3.10.31/index.js#L899) | `getNarrativeChatMessageCount` |
| [905](../versions/3.10.31/index.js#L905) | `getNarrativeChatMessages` |
| [911](../versions/3.10.31/index.js#L911) | `messageNarrativeText` |
| [916](../versions/3.10.31/index.js#L916) | `getRecentNarrativeText` |
| [924](../versions/3.10.31/index.js#L924) | `worldSnapshotFromStat` |
| [938](../versions/3.10.31/index.js#L938) | `parseWorldSnapshotDateTime` |
| [954](../versions/3.10.31/index.js#L954) | `isWorldSnapshotUsable` |
| [963](../versions/3.10.31/index.js#L963) | `isLegacyBootstrapSnapshot` |
| [975](../versions/3.10.31/index.js#L975) | `isExactGameStartWorldTime` |
| [985](../versions/3.10.31/index.js#L985) | `sameWorldSnapshot` |
| [992](../versions/3.10.31/index.js#L992) | `recentNarrativeClearlyPreApril` |
| [1006](../versions/3.10.31/index.js#L1006) | `recentNarrativeClearlySupportsApril8Start` |
| [1014](../versions/3.10.31/index.js#L1014) | `getMvuDataAtMessageId` |
| [1023](../versions/3.10.31/index.js#L1023) | `findPreviousTrustedWorldSnapshot` |
| [1044](../versions/3.10.31/index.js#L1044) | `rememberTrustedWorldSnapshot` |
| [1059](../versions/3.10.31/index.js#L1059) | `inferLocationIdFromSnapshot` |
| [1075](../versions/3.10.31/index.js#L1075) | `restoreWorldSnapshotToLatest` |
| [1100](../versions/3.10.31/index.js#L1100) | `repairLegacyWorldBootstrapIfNeeded` |
| [1171](../versions/3.10.31/index.js#L1171) | `ensureGameStartWorldTimeBaseline` |
| [1262](../versions/3.10.31/index.js#L1262) | `strictWorldClock` |
| [1280](../versions/3.10.31/index.js#L1280) | `clockFromEpochMinutes` |
| [1287](../versions/3.10.31/index.js#L1287) | `shiftWorldClock` |
| [1293](../versions/3.10.31/index.js#L1293) | `worldClockDifferenceMinutes` |
| [1300](../versions/3.10.31/index.js#L1300) | `minutesToClockText` |
| [1305](../versions/3.10.31/index.js#L1305) | `dayOfYearUtc` |
| [1313](../versions/3.10.31/index.js#L1313) | `calculateTokyoSunTimes` |
| [1339](../versions/3.10.31/index.js#L1339) | `deriveTokyoSeason` |
| [1357](../versions/3.10.31/index.js#L1357) | `deriveDaylightPhase` |
| [1375](../versions/3.10.31/index.js#L1375) | `deterministicUnit` |
| [1385](../versions/3.10.31/index.js#L1385) | `generateTokyoWeather` |
| [1418](../versions/3.10.31/index.js#L1418) | `estimateTokyoTemperature` |
| [1430](../versions/3.10.31/index.js#L1430) | `deriveNaturalEnvironment` |
| [1466](../versions/3.10.31/index.js#L1466) | `currentTimePolicy` |
| [1477](../versions/3.10.31/index.js#L1477) | `captureTimeTransactionStart` |
| [1495](../versions/3.10.31/index.js#L1495) | `beginTimeTransaction` |
| [1530](../versions/3.10.31/index.js#L1530) | `buildTimeTransactionPromptLines` |
| [1554](../versions/3.10.31/index.js#L1554) | `buildNaturalLightHardBoundaryLines` |
| [1594](../versions/3.10.31/index.js#L1594) | `minimumElapsedMinutesForDirectorSource` |
| [1601](../versions/3.10.31/index.js#L1601) | `buildTimeEnginePromptLines` |
| [1605](../versions/3.10.31/index.js#L1605) | `parseTimeMarker` |
| [1631](../versions/3.10.31/index.js#L1631) | `estimateElapsedMinutesFallback` |
| [1667](../versions/3.10.31/index.js#L1667) | `basketballElapsedFallback` |
| [1680](../versions/3.10.31/index.js#L1680) | `writeWorldClockWithEnvironment` |
| [1757](../versions/3.10.31/index.js#L1757) | `scheduleWorldClockReadbackVerification` |
| [1783](../versions/3.10.31/index.js#L1783) | `reconcileCommittedWorldClockOverride` |
| [1844](../versions/3.10.31/index.js#L1844) | `syncNaturalEnvironmentToLatestMvu` |
| [1866](../versions/3.10.31/index.js#L1866) | `chineseClockNumber` |
| [1888](../versions/3.10.31/index.js#L1888) | `narrativeClockCandidate` |
| [1917](../versions/3.10.31/index.js#L1917) | `containingDialogueQuote` |
| [1941](../versions/3.10.31/index.js#L1941) | `isExplicitOneOClockContext` |
| [1973](../versions/3.10.31/index.js#L1973) | `isNarrativeTimeAnchorContext` |
| [1992](../versions/3.10.31/index.js#L1992) | `extractNarrativeTimeAnchors` |
| [2073](../versions/3.10.31/index.js#L2073) | `extractNarrativeTimeAnchor` |
| [2078](../versions/3.10.31/index.js#L2078) | `userExplicitlyAuthorizedTimeSkip` |
| [2084](../versions/3.10.31/index.js#L2084) | `automaticAdvanceCap` |
| [2114](../versions/3.10.31/index.js#L2114) | `detectUnauthorizedNarrativeTimeJump` |
| [2144](../versions/3.10.31/index.js#L2144) | `resolveTimeSettlement` |
| [2226](../versions/3.10.31/index.js#L2226) | `settlePendingTimeTransaction` |
| [2351](../versions/3.10.31/index.js#L2351) | `completeExternalTimeTransaction` |
| [2367](../versions/3.10.31/index.js#L2367) | `rollbackProvisionalTimeAnomaly` |
| [2399](../versions/3.10.31/index.js#L2399) | `acceptProvisionalTimeAnomaly` |
| [2415](../versions/3.10.31/index.js#L2415) | `renderTimeEnvironmentSummary` |
| [2425](../versions/3.10.31/index.js#L2425) | `galleryEscapeRegex` |
| [2429](../versions/3.10.31/index.js#L2429) | `getGalleryStemFromUrl` |
| [2440](../versions/3.10.31/index.js#L2440) | `getGalleryFilenameFromUrl` |
| [2451](../versions/3.10.31/index.js#L2451) | `stripGalleryVersion` |
| [2455](../versions/3.10.31/index.js#L2455) | `clearCharacterCoverCache` |
| [2460](../versions/3.10.31/index.js#L2460) | `encodeGalleryRelativePath` |
| [2468](../versions/3.10.31/index.js#L2468) | `galleryRawUrl` |
| [2474](../versions/3.10.31/index.js#L2474) | `galleryCdnUrl` |
| [2480](../versions/3.10.31/index.js#L2480) | `normalizeGalleryTreeEntries` |
| [2497](../versions/3.10.31/index.js#L2497) | `buildBuiltinGalleryTree` |
| [2515](../versions/3.10.31/index.js#L2515) | `readPersistedGalleryTree` |
| [2527](../versions/3.10.31/index.js#L2527) | `persistGalleryTree` |
| [2541](../versions/3.10.31/index.js#L2541) | `fetchWithTimeout` |
| [2559](../versions/3.10.31/index.js#L2559) | `fetchGalleryRepoTree` |
| [2659](../versions/3.10.31/index.js#L2659) | `fetchCharacterCoverIndex` |
| [2693](../versions/3.10.31/index.js#L2693) | `setGalleryImageSource` |
| [2712](../versions/3.10.31/index.js#L2712) | `applyCharacterCoverUrl` |
| [2738](../versions/3.10.31/index.js#L2738) | `refreshCharacterCoverForCard` |
| [2761](../versions/3.10.31/index.js#L2761) | `refreshCharacterCoversForCards` |
| [2786](../versions/3.10.31/index.js#L2786) | `fetchGalleryFolderFiles` |
| [2816](../versions/3.10.31/index.js#L2816) | `galleryImageExists` |
| [2837](../versions/3.10.31/index.js#L2837) | `fallbackProbeGalleryFiles` |
| [2844](../versions/3.10.31/index.js#L2844) | `discoverGalleryFiles` |
| [2897](../versions/3.10.31/index.js#L2897) | `setGalleryPage` |
| [2942](../versions/3.10.31/index.js#L2942) | `renderGalleryThumbnails` |
| [2986](../versions/3.10.31/index.js#L2986) | `updateGalleryThumbActiveState` |
| [2998](../versions/3.10.31/index.js#L2998) | `loadGalleryImagesForCard` |
| [3062](../versions/3.10.31/index.js#L3062) | `closeCharacterGallery` |
| [3068](../versions/3.10.31/index.js#L3068) | `upgradeCharacterGalleryCard` |
| [3250](../versions/3.10.31/index.js#L3250) | `refreshAllCharacterGalleries` |
| [3282](../versions/3.10.31/index.js#L3282) | `initCharacterGallery` |
| [3360](../versions/3.10.31/index.js#L3360) | `parseDateUtc` |
| [3367](../versions/3.10.31/index.js#L3367) | `deriveStorySeason` |
| [3377](../versions/3.10.31/index.js#L3377) | `storyCalendarSnapshot` |
| [3383](../versions/3.10.31/index.js#L3383) | `daysBetweenDates` |
| [3390](../versions/3.10.31/index.js#L3390) | `parseNameSet` |
| [3401](../versions/3.10.31/index.js#L3401) | `nameSetContainsLoose` |
| [3411](../versions/3.10.31/index.js#L3411) | `tournamentMatches` |
| [3418](../versions/3.10.31/index.js#L3418) | `getVisibleImportantEvents` |
| [3485](../versions/3.10.31/index.js#L3485) | `renderStoryCalendar` |
| [3499](../versions/3.10.31/index.js#L3499) | `saveStoryCalendarDate` |
| [3515](../versions/3.10.31/index.js#L3515) | `renderImportantSchedule` |
| [3580](../versions/3.10.31/index.js#L3580) | `ensureStatusTemplate` |
| [3594](../versions/3.10.31/index.js#L3594) | `renderWorldStatus` |
| [3630](../versions/3.10.31/index.js#L3630) | `startMvuRefreshLoop` |
| [3656](../versions/3.10.31/index.js#L3656) | `truncateStatusText` |
| [3662](../versions/3.10.31/index.js#L3662) | `getChatMessageText` |
| [3679](../versions/3.10.31/index.js#L3679) | `stripNonNarrativeStatusText` |
| [3695](../versions/3.10.31/index.js#L3695) | `getStrictCurrentNarrativeText` |
| [3710](../versions/3.10.31/index.js#L3710) | `normalizeSceneCharactersField` |
| [3750](../versions/3.10.31/index.js#L3750) | `resolveRegisteredSceneCharacter` |
| [3767](../versions/3.10.31/index.js#L3767) | `buildHeroineRelationSnapshot` |
| [3795](../versions/3.10.31/index.js#L3795) | `ensureRelationshipHistoryBaseline` |
| [3810](../versions/3.10.31/index.js#L3810) | `syncRelationshipHistoryBaselineWithoutLog` |
| [3820](../versions/3.10.31/index.js#L3820) | `relationDeltaInfo` |
| [3844](../versions/3.10.31/index.js#L3844) | `relationshipTrendSummary` |
| [3882](../versions/3.10.31/index.js#L3882) | `currentWorldHistoryContext` |
| [3894](../versions/3.10.31/index.js#L3894) | `relationshipHistorySourceIsManual` |
| [3899](../versions/3.10.31/index.js#L3899) | `freshRelationshipChangeReason` |
| [3912](../versions/3.10.31/index.js#L3912) | `captureRelationshipChanges` |
| [4070](../versions/3.10.31/index.js#L4070) | `findCurrentSceneCharacters` |
| [4142](../versions/3.10.31/index.js#L4142) | `currentCharacterRelationBadge` |
| [4156](../versions/3.10.31/index.js#L4156) | `renderCurrentPeoplePanel` |
| [4193](../versions/3.10.31/index.js#L4193) | `normalizeHistoryDeltas` |
| [4232](../versions/3.10.31/index.js#L4232) | `normalizeHistoryStageChange` |
| [4255](../versions/3.10.31/index.js#L4255) | `renderRelationDeltaChip` |
| [4273](../versions/3.10.31/index.js#L4273) | `renderStageChangeChip` |
| [4286](../versions/3.10.31/index.js#L4286) | `renderRelationshipHistory` |
| [4346](../versions/3.10.31/index.js#L4346) | `countVisibleDialogueSpans` |
| [4352](../versions/3.10.31/index.js#L4352) | `deriveLiveConversationScene` |
| [4374](../versions/3.10.31/index.js#L4374) | `reconcileObviousStaleCurrentScene` |
| [4384](../versions/3.10.31/index.js#L4384) | `currentSceneDisplayText` |
| [4389](../versions/3.10.31/index.js#L4389) | `renderCurrentStatus` |
| [4421](../versions/3.10.31/index.js#L4421) | `nonNegativeInt` |
| [4427](../versions/3.10.31/index.js#L4427) | `clampInt` |
| [4434](../versions/3.10.31/index.js#L4434) | `parseWorldDateTime` |
| [4455](../versions/3.10.31/index.js#L4455) | `parseMatchDateTime` |
| [4475](../versions/3.10.31/index.js#L4475) | `formatDurationMs` |
| [4483](../versions/3.10.31/index.js#L4483) | `getBasketballLockState` |
| [4509](../versions/3.10.31/index.js#L4509) | `setControlDisabled` |
| [4515](../versions/3.10.31/index.js#L4515) | `randomUnit` |
| [4526](../versions/3.10.31/index.js#L4526) | `parseQuarterIndex` |
| [4538](../versions/3.10.31/index.js#L4538) | `parseClockMinutes` |
| [4546](../versions/3.10.31/index.js#L4546) | `estimateRemainingMinutes` |
| [4562](../versions/3.10.31/index.js#L4562) | `estimateHibiyaWinProbability` |
| [4589](../versions/3.10.31/index.js#L4589) | `basketballStartPromptText` |
| [4634](../versions/3.10.31/index.js#L4634) | `showBasketballConfirm` |
| [4677](../versions/3.10.31/index.js#L4677) | `chineseWeekdayFromDate` |
| [4691](../versions/3.10.31/index.js#L4691) | `resolveDirectStartWorldTime` |
| [4709](../versions/3.10.31/index.js#L4709) | `buildFreshBasketballLedgerForDirectStart` |
| [4735](../versions/3.10.31/index.js#L4735) | `enterBasketballMatchImmediately` |
| [4850](../versions/3.10.31/index.js#L4850) | `requestStartBasketballMatch` |
| [4927](../versions/3.10.31/index.js#L4927) | `normalizeBasketballClock` |
| [4945](../versions/3.10.31/index.js#L4945) | `readBasketballSnapshotEditor` |
| [4981](../versions/3.10.31/index.js#L4981) | `currentSavedBasketballSnapshot` |
| [5002](../versions/3.10.31/index.js#L5002) | `buildBasketballSnapshotPrompt` |
| [5036](../versions/3.10.31/index.js#L5036) | `runBasketballDataFromSavedFacts` |
| [5076](../versions/3.10.31/index.js#L5076) | `resetBasketballDataEditor` |
| [5082](../versions/3.10.31/index.js#L5082) | `readBasketballPlayEditor` |
| [5091](../versions/3.10.31/index.js#L5091) | `writeBasketballPlayEditor` |
| [5105](../versions/3.10.31/index.js#L5105) | `saveBasketballPlayPreset` |
| [5129](../versions/3.10.31/index.js#L5129) | `resetBasketballPlayEditor` |
| [5158](../versions/3.10.31/index.js#L5158) | `pickRandomItem` |
| [5164](../versions/3.10.31/index.js#L5164) | `resolveGuaranteedAutoObjectives` |
| [5181](../versions/3.10.31/index.js#L5181) | `buildPlayDirective` |
| [5238](../versions/3.10.31/index.js#L5238) | `runBasketballPlayPreset` |
| [5270](../versions/3.10.31/index.js#L5270) | `estimateAutomaticSimulation` |
| [5286](../versions/3.10.31/index.js#L5286) | `requestAutomaticEndBasketballMatch` |
| [5325](../versions/3.10.31/index.js#L5325) | `reconcileBasketballLifecycle` |
| [5387](../versions/3.10.31/index.js#L5387) | `basketballMatchKey` |
| [5395](../versions/3.10.31/index.js#L5395) | `readCumulativeBasketballValues` |
| [5406](../versions/3.10.31/index.js#L5406) | `buildBasketballLedgerFromView` |
| [5415](../versions/3.10.31/index.js#L5415) | `ensureBasketballLedger` |
| [5446](../versions/3.10.31/index.js#L5446) | `getAuthoritativeBasketballValues` |
| [5460](../versions/3.10.31/index.js#L5460) | `buildBasketballLedgerAuthorityLines` |
| [5492](../versions/3.10.31/index.js#L5492) | `basketballLedgerEventSignature` |
| [5505](../versions/3.10.31/index.js#L5505) | `parseBasketballDeltaComments` |
| [5547](../versions/3.10.31/index.js#L5547) | `getLatestAssistantNarrativeMessage` |
| [5567](../versions/3.10.31/index.js#L5567) | `getLatestUserNarrativeMessage` |
| [5581](../versions/3.10.31/index.js#L5581) | `writeBasketballLedgerToLatestMvu` |
| [5638](../versions/3.10.31/index.js#L5638) | `reconcileBasketballLedgerMonotonic` |
| [5664](../versions/3.10.31/index.js#L5664) | `processHiddenBasketballEventDelta` |
| [5733](../versions/3.10.31/index.js#L5733) | `reconcileAuthoritativeBasketballLedger` |
| [5752](../versions/3.10.31/index.js#L5752) | `syncBasketballLedgerFromManualSave` |
| [5804](../versions/3.10.31/index.js#L5804) | `getBasketballViewState` |
| [5862](../versions/3.10.31/index.js#L5862) | `basketballOutcomeTargetText` |
| [5870](../versions/3.10.31/index.js#L5870) | `renderBasketballControl` |
| [6096](../versions/3.10.31/index.js#L6096) | `saveBasketballNumbers` |
| [6364](../versions/3.10.31/index.js#L6364) | `isCompetitionEliminated` |
| [6374](../versions/3.10.31/index.js#L6374) | `isCompetitionActuallyBlocked` |
| [6386](../versions/3.10.31/index.js#L6386) | `firstRoundForCompetition` |
| [6390](../versions/3.10.31/index.js#L6390) | `automaticScheduleForTournament` |
| [6414](../versions/3.10.31/index.js#L6414) | `resolveAutomaticRoundForCompetition` |
| [6433](../versions/3.10.31/index.js#L6433) | `resetTournamentEditorForCompetitionSwitch` |
| [6465](../versions/3.10.31/index.js#L6465) | `tournamentPoolKind` |
| [6494](../versions/3.10.31/index.js#L6494) | `getOpponentPoolForTournament` |
| [6502](../versions/3.10.31/index.js#L6502) | `fillSelectOptions` |
| [6514](../versions/3.10.31/index.js#L6514) | `setConditionalFieldVisible` |
| [6519](../versions/3.10.31/index.js#L6519) | `tournamentEditorSelectedCompetition` |
| [6537](../versions/3.10.31/index.js#L6537) | `resolveAutomaticCompetition` |
| [6551](../versions/3.10.31/index.js#L6551) | `resolveAutomaticRound` |
| [6564](../versions/3.10.31/index.js#L6564) | `nextTournamentRoundLabel` |
| [6594](../versions/3.10.31/index.js#L6594) | `nextScheduledTournamentDateForAdvance` |
| [6622](../versions/3.10.31/index.js#L6622) | `buildPostWinTournamentAdvance` |
| [6652](../versions/3.10.31/index.js#L6652) | `tournamentNeedsLegacyRoundAdvance` |
| [6667](../versions/3.10.31/index.js#L6667) | `nextAutomaticTournamentDate` |
| [6682](../versions/3.10.31/index.js#L6682) | `stableStringHash` |
| [6692](../versions/3.10.31/index.js#L6692) | `automaticMatchTime` |
| [6700](../versions/3.10.31/index.js#L6700) | `randomOpponentFromPool` |
| [6713](../versions/3.10.31/index.js#L6713) | `renderOpponentSelectForTournament` |
| [6751](../versions/3.10.31/index.js#L6751) | `syncTournamentEditorConditionalUi` |
| [6833](../versions/3.10.31/index.js#L6833) | `isTournamentEditorOpen` |
| [6838](../versions/3.10.31/index.js#L6838) | `fillTournamentEditorFromCurrent` |
| [6931](../versions/3.10.31/index.js#L6931) | `setTournamentEditorOpen` |
| [6955](../versions/3.10.31/index.js#L6955) | `cancelTournamentEditor` |
| [6961](../versions/3.10.31/index.js#L6961) | `saveTournamentEditor` |
| [7124](../versions/3.10.31/index.js#L7124) | `autoDetermineAndLockOpponent` |
| [7250](../versions/3.10.31/index.js#L7250) | `runTournamentInfoForPreparation` |
| [7347](../versions/3.10.31/index.js#L7347) | `remainingRegulationMinutes` |
| [7386](../versions/3.10.31/index.js#L7386) | `readPostgameCustomStats` |
| [7406](../versions/3.10.31/index.js#L7406) | `writePostgameCustomStats` |
| [7424](../versions/3.10.31/index.js#L7424) | `syncPostgameStatsEditor` |
| [7460](../versions/3.10.31/index.js#L7460) | `currentPostgameBaseline` |
| [7476](../versions/3.10.31/index.js#L7476) | `clearPostgameEditorFields` |
| [7492](../versions/3.10.31/index.js#L7492) | `samePostgamePreviewMatch` |
| [7497](../versions/3.10.31/index.js#L7497) | `postgamePreviewValidation` |
| [7521](../versions/3.10.31/index.js#L7521) | `updatePostgamePreviewUi` |
| [7552](../versions/3.10.31/index.js#L7552) | `generatePostgameStatsPreview` |
| [7604](../versions/3.10.31/index.js#L7604) | `savePostgameStatsPreview` |
| [7642](../versions/3.10.31/index.js#L7642) | `resetPostgameStatsPreview` |
| [7660](../versions/3.10.31/index.js#L7660) | `markPostgamePreviewDirty` |
| [7676](../versions/3.10.31/index.js#L7676) | `validateCustomPostgameStats` |
| [7694](../versions/3.10.31/index.js#L7694) | `randomIntInclusive` |
| [7701](../versions/3.10.31/index.js#L7701) | `simulateAutomaticPlayerFinalStats` |
| [7838](../versions/3.10.31/index.js#L7838) | `resolveTerminalPlayerStats` |
| [7861](../versions/3.10.31/index.js#L7861) | `buildFinalGameReactionInstruction` |
| [7908](../versions/3.10.31/index.js#L7908) | `simulateForcedTerminalSnapshot` |
| [7982](../versions/3.10.31/index.js#L7982) | `finalizeBasketballResultImmediately` |
| [8235](../versions/3.10.31/index.js#L8235) | `setBasketballOutcomeTarget` |
| [8263](../versions/3.10.31/index.js#L8263) | `clearBasketballOutcomeTarget` |
| [8276](../versions/3.10.31/index.js#L8276) | `syncBasketballOutcomeTarget` |
| [8319](../versions/3.10.31/index.js#L8319) | `historyEscape` |
| [8329](../versions/3.10.31/index.js#L8329) | `tournamentSeasonLabel` |
| [8347](../versions/3.10.31/index.js#L8347) | `tournamentHistoryPlacement` |
| [8390](../versions/3.10.31/index.js#L8390) | `inferTournamentQualification` |
| [8429](../versions/3.10.31/index.js#L8429) | `ensureTournamentCurrentRun` |
| [8478](../versions/3.10.31/index.js#L8478) | `tournamentHistoryUpsert` |
| [8505](../versions/3.10.31/index.js#L8505) | `tournamentGameSignature` |
| [8516](../versions/3.10.31/index.js#L8516) | `registerTournamentFinishedGame` |
| [8639](../versions/3.10.31/index.js#L8639) | `registerNaturalTournamentFinishIfNeeded` |
| [8736](../versions/3.10.31/index.js#L8736) | `tournamentHistoryPromptLines` |
| [8785](../versions/3.10.31/index.js#L8785) | `tournamentHistoryListHtml` |
| [8895](../versions/3.10.31/index.js#L8895) | `tournamentHistoryRenderSignature` |
| [8917](../versions/3.10.31/index.js#L8917) | `rememberTournamentHistoryExpandedFromDom` |
| [8945](../versions/3.10.31/index.js#L8945) | `restoreTournamentHistoryExpanded` |
| [8984](../versions/3.10.31/index.js#L8984) | `renderTournamentHistory` |
| [9022](../versions/3.10.31/index.js#L9022) | `findTournamentHistory` |
| [9030](../versions/3.10.31/index.js#L9030) | `editTournamentHistory` |
| [9109](../versions/3.10.31/index.js#L9109) | `addManualTournamentHistory` |
| [9207](../versions/3.10.31/index.js#L9207) | `basketballPerformanceTier` |
| [9265](../versions/3.10.31/index.js#L9265) | `buildBasketballAtmosphereLines` |
| [9281](../versions/3.10.31/index.js#L9281) | `buildBasketballImpactLines` |
| [9304](../versions/3.10.31/index.js#L9304) | `buildBasketballOutcomeLines` |
| [9347](../versions/3.10.31/index.js#L9347) | `readStateFromMetadata` |
| [9544](../versions/3.10.31/index.js#L9544) | `saveStateToMetadata` |
| [9562](../versions/3.10.31/index.js#L9562) | `buildCurrentRelationshipSemantics` |
| [9591](../versions/3.10.31/index.js#L9591) | `buildPlayerAgencyLines` |
| [9634](../versions/3.10.31/index.js#L9634) | `buildFinalPlayerAgencyOverrideLines` |
| [9666](../versions/3.10.31/index.js#L9666) | `buildDensityLines` |
| [9704](../versions/3.10.31/index.js#L9704) | `buildNpcSpotlightLines` |
| [9731](../versions/3.10.31/index.js#L9731) | `buildSceneGoalLines` |
| [9789](../versions/3.10.31/index.js#L9789) | `buildHeroinePerspectiveLines` |
| [9845](../versions/3.10.31/index.js#L9845) | `todoId` |
| [9856](../versions/3.10.31/index.js#L9856) | `todoMarkerId` |
| [9860](../versions/3.10.31/index.js#L9860) | `todoComparableText` |
| [9866](../versions/3.10.31/index.js#L9866) | `todoTitleSimilarity` |
| [9887](../versions/3.10.31/index.js#L9887) | `todoSameSchedule` |
| [9898](../versions/3.10.31/index.js#L9898) | `todoLikelyDuplicate` |
| [9910](../versions/3.10.31/index.js#L9910) | `cleanTodoText` |
| [9914](../versions/3.10.31/index.js#L9914) | `normalizeTodoItem` |
| [9945](../versions/3.10.31/index.js#L9945) | `isLegacySchoolVisitTodoExample` |
| [9957](../versions/3.10.31/index.js#L9957) | `normalizeTodoState` |
| [9980](../versions/3.10.31/index.js#L9980) | `todoWorldClock` |
| [9984](../versions/3.10.31/index.js#L9984) | `todoDueClock` |
| [9989](../versions/3.10.31/index.js#L9989) | `todoEndClock` |
| [9996](../versions/3.10.31/index.js#L9996) | `todoExpiryClock` |
| [10005](../versions/3.10.31/index.js#L10005) | `formatTodoCountdown` |
| [10017](../versions/3.10.31/index.js#L10017) | `todoScheduleText` |
| [10023](../versions/3.10.31/index.js#L10023) | `todoConflictMap` |
| [10051](../versions/3.10.31/index.js#L10051) | `refreshTodoStatuses` |
| [10069](../versions/3.10.31/index.js#L10069) | `findTodoForAction` |
| [10103](../versions/3.10.31/index.js#L10103) | `upsertTodoFromMarker` |
| [10140](../versions/3.10.31/index.js#L10140) | `applyTodoMarkerAction` |
| [10159](../versions/3.10.31/index.js#L10159) | `parseTodoMarkers` |
| [10174](../versions/3.10.31/index.js#L10174) | `processTodoMarkers` |
| [10221](../versions/3.10.31/index.js#L10221) | `activeTodoPromptLines` |
| [10254](../versions/3.10.31/index.js#L10254) | `renderTodoPage` |
| [10297](../versions/3.10.31/index.js#L10297) | `manualAddTodo` |
| [10320](../versions/3.10.31/index.js#L10320) | `updateTodoStatusManual` |
| [10332](../versions/3.10.31/index.js#L10332) | `deleteTodoManual` |
| [10342](../versions/3.10.31/index.js#L10342) | `inferredFastForwardClock` |
| [10360](../versions/3.10.31/index.js#L10360) | `todosCrossedByFastForward` |
| [10370](../versions/3.10.31/index.js#L10370) | `confirmTodoFastForward` |
| [10378](../versions/3.10.31/index.js#L10378) | `buildStoryCalendarPromptLines` |
| [10409](../versions/3.10.31/index.js#L10409) | `buildPersistentPrompt` |
| [10527](../versions/3.10.31/index.js#L10527) | `applyPersistentPrompt` |
| [10544](../versions/3.10.31/index.js#L10544) | `compactContinuityExcerpt` |
| [10555](../versions/3.10.31/index.js#L10555) | `buildLiveNarrativeContinuityLines` |
| [10578](../versions/3.10.31/index.js#L10578) | `captureCurrentProtagonistAnchor` |
| [10596](../versions/3.10.31/index.js#L10596) | `getDirectorContinuityAnchor` |
| [10605](../versions/3.10.31/index.js#L10605) | `buildDirectorContinuityLockLines` |
| [10640](../versions/3.10.31/index.js#L10640) | `directorOneShotConflictReason` |
| [10651](../versions/3.10.31/index.js#L10651) | `blockIfPersistentSceneWouldBeAbandoned` |
| [10658](../versions/3.10.31/index.js#L10658) | `wrapOneShot` |
| [10689](../versions/3.10.31/index.js#L10689) | `renderArmedState` |
| [10696](../versions/3.10.31/index.js#L10696) | `clearOneShotPrompt` |
| [10712](../versions/3.10.31/index.js#L10712) | `armOneShot` |
| [10737](../versions/3.10.31/index.js#L10737) | `getLatestVisibleNarrativeTurn` |
| [10758](../versions/3.10.31/index.js#L10758) | `buildDirectorLoudContinuationPrompt` |
| [10782](../versions/3.10.31/index.js#L10782) | `stripRepeatedDirectorEcho` |
| [10804](../versions/3.10.31/index.js#L10804) | `generateDirectorContinuationAsNewMessage` |
| [10841](../versions/3.10.31/index.js#L10841) | `triggerGenerationRobust` |
| [10913](../versions/3.10.31/index.js#L10913) | `setActionButtonsBusy` |
| [10920](../versions/3.10.31/index.js#L10920) | `executeOneShot` |
| [10989](../versions/3.10.31/index.js#L10989) | `advanceCurrentPlotOneStep` |
| [11015](../versions/3.10.31/index.js#L11015) | `introduceWorldActiveEvent` |
| [11050](../versions/3.10.31/index.js#L11050) | `startPersistentSceneGoal` |
| [11104](../versions/3.10.31/index.js#L11104) | `requestEndCurrentScene` |
| [11142](../versions/3.10.31/index.js#L11142) | `finalizeSceneCloseAfterGeneration` |
| [11185](../versions/3.10.31/index.js#L11185) | `syncMapFabPosition` |
| [11203](../versions/3.10.31/index.js#L11203) | `mapClamp` |
| [11207](../versions/3.10.31/index.js#L11207) | `mapProject` |
| [11217](../versions/3.10.31/index.js#L11217) | `mapUnproject` |
| [11225](../versions/3.10.31/index.js#L11225) | `mapDistanceKm` |
| [11237](../versions/3.10.31/index.js#L11237) | `isMapLocationDiscovered` |
| [11242](../versions/3.10.31/index.js#L11242) | `getMapVisibleLocations` |
| [11251](../versions/3.10.31/index.js#L11251) | `normalizeMapLocationText` |
| [11257](../versions/3.10.31/index.js#L11257) | `inferCurrentMapLocation` |
| [11281](../versions/3.10.31/index.js#L11281) | `getMapWorldDateTime` |
| [11292](../versions/3.10.31/index.js#L11292) | `weekdayZhFromDate` |
| [11299](../versions/3.10.31/index.js#L11299) | `addMinutesToWorldDateTime` |
| [11310](../versions/3.10.31/index.js#L11310) | `estimateMapTravel` |
| [11344](../versions/3.10.31/index.js#L11344) | `mapIntentMatches` |
| [11367](../versions/3.10.31/index.js#L11367) | `mapCategoryIcon` |
| [11371](../versions/3.10.31/index.js#L11371) | `mapCategoryLabel` |
| [11375](../versions/3.10.31/index.js#L11375) | `renderMapLayers` |
| [11395](../versions/3.10.31/index.js#L11395) | `setMapView` |
| [11406](../versions/3.10.31/index.js#L11406) | `focusMapLocation` |
| [11412](../versions/3.10.31/index.js#L11412) | `scheduleMapRender` |
| [11421](../versions/3.10.31/index.js#L11421) | `renderInteractiveMap` |
| [11517](../versions/3.10.31/index.js#L11517) | `closeMapPopup` |
| [11522](../versions/3.10.31/index.js#L11522) | `showMapPopup` |
| [11551](../versions/3.10.31/index.js#L11551) | `renderMapSidebar` |
| [11611](../versions/3.10.31/index.js#L11611) | `updateMapWorldSummary` |
| [11618](../versions/3.10.31/index.js#L11618) | `setMapOpen` |
| [11643](../versions/3.10.31/index.js#L11643) | `bindMapUi` |
| [11723](../versions/3.10.31/index.js#L11723) | `mapDiscoverySignature` |
| [11727](../versions/3.10.31/index.js#L11727) | `parseMapDiscoveryComments` |
| [11746](../versions/3.10.31/index.js#L11746) | `processMapDiscoveryMarkers` |
| [11778](../versions/3.10.31/index.js#L11778) | `requestMapTravel` |
| [11850](../versions/3.10.31/index.js#L11850) | `schedulePendingMapTravelCommit` |
| [11859](../versions/3.10.31/index.js#L11859) | `finalizePendingMapTravel` |
| [11914](../versions/3.10.31/index.js#L11914) | `clampFabPosition` |
| [11925](../versions/3.10.31/index.js#L11925) | `setFabPosition` |
| [11943](../versions/3.10.31/index.js#L11943) | `loadFabPosition` |
| [11954](../versions/3.10.31/index.js#L11954) | `positionPanelNearFab` |
| [11978](../versions/3.10.31/index.js#L11978) | `bindFabDrag` |
| [12099](../versions/3.10.31/index.js#L12099) | `createUi` |
| [13022](../versions/3.10.31/index.js#L13022) | `setPanelOpen` |
| [13043](../versions/3.10.31/index.js#L13043) | `renderSceneGoalState` |
| [13070](../versions/3.10.31/index.js#L13070) | `heroinePerspectiveShortName` |
| [13081](../versions/3.10.31/index.js#L13081) | `renderHeroinePerspectiveUi` |
| [13127](../versions/3.10.31/index.js#L13127) | `saveHeroinePerspective` |
| [13153](../versions/3.10.31/index.js#L13153) | `enterHeroinePerspective` |
| [13187](../versions/3.10.31/index.js#L13187) | `buildQuickHeroineObservationInstruction` |
| [13197](../versions/3.10.31/index.js#L13197) | `runQuickHeroineObservation` |
| [13221](../versions/3.10.31/index.js#L13221) | `runHeroinePerspectiveCommand` |
| [13266](../versions/3.10.31/index.js#L13266) | `exitHeroinePerspective` |
| [13288](../versions/3.10.31/index.js#L13288) | `countTextOccurrences` |
| [13302](../versions/3.10.31/index.js#L13302) | `getRecentNarrativeMessages` |
| [13316](../versions/3.10.31/index.js#L13316) | `detectRelationshipAutopilotTarget` |
| [13433](../versions/3.10.31/index.js#L13433) | `getRelationshipAutopilotTarget` |
| [13451](../versions/3.10.31/index.js#L13451) | `getHeroineRelationFull` |
| [13467](../versions/3.10.31/index.js#L13467) | `relationshipAutopilotDelta` |
| [13479](../versions/3.10.31/index.js#L13479) | `formatSignedDelta` |
| [13485](../versions/3.10.31/index.js#L13485) | `parseRelationshipAutopilotMarkerFromRecentMessages` |
| [13522](../versions/3.10.31/index.js#L13522) | `relationshipAutopilotIntensityRank` |
| [13528](../versions/3.10.31/index.js#L13528) | `relationshipAutopilotResultText` |
| [13565](../versions/3.10.31/index.js#L13565) | `renderRelationshipAutopilotUi` |
| [13646](../versions/3.10.31/index.js#L13646) | `latestVisibleTurnReferencesCharacter` |
| [13654](../versions/3.10.31/index.js#L13654) | `buildRelationshipAutopilotCommonLines` |
| [13700](../versions/3.10.31/index.js#L13700) | `buildRelationshipAutopilotInstruction` |
| [13765](../versions/3.10.31/index.js#L13765) | `relationshipAutopilotHistorySource` |
| [13772](../versions/3.10.31/index.js#L13772) | `runRelationshipAutopilot` |
| [13867](../versions/3.10.31/index.js#L13867) | `finalizeRelationshipAutopilotResult` |
| [14032](../versions/3.10.31/index.js#L14032) | `scheduleRelationshipAutopilotFinalize` |
| [14043](../versions/3.10.31/index.js#L14043) | `clearRelationshipAutopilotPending` |
| [14054](../versions/3.10.31/index.js#L14054) | `renderStateToUi` |
| [14095](../versions/3.10.31/index.js#L14095) | `updateRelationStageUi` |
| [14122](../versions/3.10.31/index.js#L14122) | `applyStageDefaultsToEditor` |
| [14131](../versions/3.10.31/index.js#L14131) | `inferStageFromEditorValues` |
| [14142](../versions/3.10.31/index.js#L14142) | `getCurrentEditorRelation` |
| [14147](../versions/3.10.31/index.js#L14147) | `getCurrentMvuRelation` |
| [14148](../versions/3.10.31/index.js#L14148) | `ensureRelationshipSnapshot` |
| [14149](../versions/3.10.31/index.js#L14149) | `writeRelationToMvu` |
| [14150](../versions/3.10.31/index.js#L14150) | `applyManualRelation` |
| [14151](../versions/3.10.31/index.js#L14151) | `continueNaturalFromCurrent` |
| [14152](../versions/3.10.31/index.js#L14152) | `restoreRelationshipSnapshot` |
| [14153](../versions/3.10.31/index.js#L14153) | `acceptCurrentAndClearSnapshot` |
| [14154](../versions/3.10.31/index.js#L14154) | `renderRelationshipOverrideState` |
| [14162](../versions/3.10.31/index.js#L14162) | `renderRelationEditor` |
| [14182](../versions/3.10.31/index.js#L14182) | `bindUi` |
| [14745](../versions/3.10.31/index.js#L14745) | `syncDerivedRelationshipFieldsToLatestMvu` |
| [14783](../versions/3.10.31/index.js#L14783) | `reapplyRelationshipOverridesToLatestMvu` |
| [14834](../versions/3.10.31/index.js#L14834) | `bindSillyTavernEvents` |
| [14960](../versions/3.10.31/index.js#L14960) | `init` |
