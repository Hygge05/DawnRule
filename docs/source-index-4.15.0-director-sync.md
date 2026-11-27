# 4.15.0-director-sync · 源码索引

源码：[index.js](../versions/4.15.0-director-sync/index.js)。行号以归档文件为准。动态模板的文案按源码表示；本表不是运行测试。

## 界面控件

| 行 | 元素 | ID / 属性 | 文案或字段 |
|---:|---|---|---|
| [1383](../versions/4.15.0-director-sync/index.js#L1383) | select | `${id}` |  |
| [1384](../versions/4.15.0-director-sync/index.js#L1384) | select | `${id}` |  |
| [1385](../versions/4.15.0-director-sync/index.js#L1385) | button | `${id}` | ${text} |
| [1395](../versions/4.15.0-director-sync/index.js#L1395) | input | `${id}` | 未录入 |
| [1396](../versions/4.15.0-director-sync/index.js#L1396) | input | `${id}` | 未录入 |
| [1407](../versions/4.15.0-director-sync/index.js#L1407) | button | `hb-edit-ref` | 编辑 |
| [1407](../versions/4.15.0-director-sync/index.js#L1407) | button | `hb-delete-ref` | 删除记忆 |
| [1417](../versions/4.15.0-director-sync/index.js#L1417) | input | `hb-story-date` |  |
| [1417](../versions/4.15.0-director-sync/index.js#L1417) | input | `hb-story-time` |  |
| [1419](../versions/4.15.0-director-sync/index.js#L1419) | input | `hb-event-date` |  |
| [1456](../versions/4.15.0-director-sync/index.js#L1456) | textarea | `hb-note-text` |  |
| [1513](../versions/4.15.0-director-sync/index.js#L1513) | input | `hb-edit-${f}` |  |
| [1556](../versions/4.15.0-director-sync/index.js#L1556) | input | `hb-todo-title` |  |
| [1556](../versions/4.15.0-director-sync/index.js#L1556) | input | `hb-todo-date` |  |
| [1759](../versions/4.15.0-director-sync/index.js#L1759) | button | `hb-close` | × |
| [1759](../versions/4.15.0-director-sync/index.js#L1759) | button | `${id}` | ${name} |

## 命名函数

| 行 | 函数 |
|---:|---|
| [5](../versions/4.15.0-director-sync/index.js#L5) | `createHibiyaMemoryCore` |
| [10](../versions/4.15.0-director-sync/index.js#L10) | `readable` |
| [14](../versions/4.15.0-director-sync/index.js#L14) | `parseNotes` |
| [31](../versions/4.15.0-director-sync/index.js#L31) | `visibleNotes` |
| [34](../versions/4.15.0-director-sync/index.js#L34) | `completeNoteSchema` |
| [46](../versions/4.15.0-director-sync/index.js#L46) | `scopedState` |
| [64](../versions/4.15.0-director-sync/index.js#L64) | `normalizeAccess` |
| [65](../versions/4.15.0-director-sync/index.js#L65) | `accessAfterEdit` |
| [66](../versions/4.15.0-director-sync/index.js#L66) | `validStats` |
| [67](../versions/4.15.0-director-sync/index.js#L67) | `statsForSave` |
| [72](../versions/4.15.0-director-sync/index.js#L72) | `validateScore` |
| [73](../versions/4.15.0-director-sync/index.js#L73) | `averages` |
| [74](../versions/4.15.0-director-sync/index.js#L74) | `sportsView` |
| [75](../versions/4.15.0-director-sync/index.js#L75) | `trustPlan` |
| [84](../versions/4.15.0-director-sync/index.js#L84) | `promptData` |
| [90](../versions/4.15.0-director-sync/index.js#L90) | `allowedCommand` |
| [100](../versions/4.15.0-director-sync/index.js#L100) | `directorContract` |
| [117](../versions/4.15.0-director-sync/index.js#L117) | `lengthBudget` |
| [134](../versions/4.15.0-director-sync/index.js#L134) | `createHibiyaRelationshipNotesCore` |
| [139](../versions/4.15.0-director-sync/index.js#L139) | `decode` |
| [156](../versions/4.15.0-director-sync/index.js#L156) | `item` |
| [166](../versions/4.15.0-director-sync/index.js#L166) | `parse` |
| [175](../versions/4.15.0-director-sync/index.js#L175) | `fingerprint` |
| [176](../versions/4.15.0-director-sync/index.js#L176) | `entries` |
| [180](../versions/4.15.0-director-sync/index.js#L180) | `edit` |
| [191](../versions/4.15.0-director-sync/index.js#L191) | `remove` |
| [202](../versions/4.15.0-director-sync/index.js#L202) | `createHibiyaAutoMemoryCore` |
| [206](../versions/4.15.0-director-sync/index.js#L206) | `story` |
| [207](../versions/4.15.0-director-sync/index.js#L207) | `unquote` |
| [210](../versions/4.15.0-director-sync/index.js#L210) | `hash` |
| [211](../versions/4.15.0-director-sync/index.js#L211) | `speech` |
| [224](../versions/4.15.0-director-sync/index.js#L224) | `aliases` |
| [228](../versions/4.15.0-director-sync/index.js#L228) | `namesIn` |
| [229](../versions/4.15.0-director-sync/index.js#L229) | `userFocus` |
| [246](../versions/4.15.0-director-sync/index.js#L246) | `arrivals` |
| [256](../versions/4.15.0-director-sync/index.js#L256) | `departed` |
| [266](../versions/4.15.0-director-sync/index.js#L266) | `plan` |
| [287](../versions/4.15.0-director-sync/index.js#L287) | `proof` |
| [297](../versions/4.15.0-director-sync/index.js#L297) | `relationTextReason` |
| [312](../versions/4.15.0-director-sync/index.js#L312) | `relationText` |
| [313](../versions/4.15.0-director-sync/index.js#L313) | `relationRefs` |
| [331](../versions/4.15.0-director-sync/index.js#L331) | `lastRejected` |
| [332](../versions/4.15.0-director-sync/index.js#L332) | `relationFactDetail` |
| [350](../versions/4.15.0-director-sync/index.js#L350) | `relationFact` |
| [355](../versions/4.15.0-director-sync/index.js#L355) | `relationProof` |
| [364](../versions/4.15.0-director-sync/index.js#L364) | `records` |
| [366](../versions/4.15.0-director-sync/index.js#L366) | `notes` |
| [367](../versions/4.15.0-director-sync/index.js#L367) | `recall` |
| [375](../versions/4.15.0-director-sync/index.js#L375) | `scope` |
| [380](../versions/4.15.0-director-sync/index.js#L380) | `literal` |
| [381](../versions/4.15.0-director-sync/index.js#L381) | `commandPath` |
| [387](../versions/4.15.0-director-sync/index.js#L387) | `prepare` |
| [420](../versions/4.15.0-director-sync/index.js#L420) | `normalized` |
| [421](../versions/4.15.0-director-sync/index.js#L421) | `contentText` |
| [422](../versions/4.15.0-director-sync/index.js#L422) | `historyFilter` |
| [440](../versions/4.15.0-director-sync/index.js#L440) | `textFilter` |
| [457](../versions/4.15.0-director-sync/index.js#L457) | `createHibiyaAffinityCore` |
| [465](../versions/4.15.0-director-sync/index.js#L465) | `unquote` |
| [467](../versions/4.15.0-director-sync/index.js#L467) | `stripStrayPaths` |
| [476](../versions/4.15.0-director-sync/index.js#L476) | `dayKey` |
| [477](../versions/4.15.0-director-sync/index.js#L477) | `guardScalars` |
| [538](../versions/4.15.0-director-sync/index.js#L538) | `isGenerating` |
| [539](../versions/4.15.0-director-sync/index.js#L539) | `saveMetadata` |
| [540](../versions/4.15.0-director-sync/index.js#L540) | `sessionToken` |
| [541](../versions/4.15.0-director-sync/index.js#L541) | `sameSession` |
| [542](../versions/4.15.0-director-sync/index.js#L542) | `assertSession` |
| [550](../versions/4.15.0-director-sync/index.js#L550) | `stage` |
| [551](../versions/4.15.0-director-sync/index.js#L551) | `dateValue` |
| [552](../versions/4.15.0-director-sync/index.js#L552) | `countdown` |
| [553](../versions/4.15.0-director-sync/index.js#L553) | `getMvuApi` |
| [560](../versions/4.15.0-director-sync/index.js#L560) | `getWaitGlobalInitialized` |
| [566](../versions/4.15.0-director-sync/index.js#L566) | `waitForMvu` |
| [583](../versions/4.15.0-director-sync/index.js#L583) | `normalizeHomeLocation` |
| [589](../versions/4.15.0-director-sync/index.js#L589) | `pristineOpeningState` |
| [596](../versions/4.15.0-director-sync/index.js#L596) | `ensureWorldline` |
| [617](../versions/4.15.0-director-sync/index.js#L617) | `confirmInitialMvu` |
| [630](../versions/4.15.0-director-sync/index.js#L630) | `normalizeLocationCommand` |
| [643](../versions/4.15.0-director-sync/index.js#L643) | `mvuSnapshot` |
| [657](../versions/4.15.0-director-sync/index.js#L657) | `statData` |
| [658](../versions/4.15.0-director-sync/index.js#L658) | `projectStat` |
| [670](../versions/4.15.0-director-sync/index.js#L670) | `active` |
| [671](../versions/4.15.0-director-sync/index.js#L671) | `defaults` |
| [672](../versions/4.15.0-director-sync/index.js#L672) | `chatKey` |
| [681](../versions/4.15.0-director-sync/index.js#L681) | `basketballMeta` |
| [682](../versions/4.15.0-director-sync/index.js#L682) | `saveBasketballMeta` |
| [694](../versions/4.15.0-director-sync/index.js#L694) | `save` |
| [695](../versions/4.15.0-director-sync/index.js#L695) | `directorMeta` |
| [696](../versions/4.15.0-director-sync/index.js#L696) | `saveDirectorMeta` |
| [701](../versions/4.15.0-director-sync/index.js#L701) | `loadLocal` |
| [741](../versions/4.15.0-director-sync/index.js#L741) | `validPlayerStats` |
| [742](../versions/4.15.0-director-sync/index.js#L742) | `matchAverages` |
| [743](../versions/4.15.0-director-sync/index.js#L743) | `savedSports` |
| [744](../versions/4.15.0-director-sync/index.js#L744) | `promptData` |
| [746](../versions/4.15.0-director-sync/index.js#L746) | `autoMemoryPlan` |
| [758](../versions/4.15.0-director-sync/index.js#L758) | `currentSpeakers` |
| [759](../versions/4.15.0-director-sync/index.js#L759) | `autoMemoryScope` |
| [760](../versions/4.15.0-director-sync/index.js#L760) | `scopedMemoryPrompt` |
| [789](../versions/4.15.0-director-sync/index.js#L789) | `autoSportsView` |
| [808](../versions/4.15.0-director-sync/index.js#L808) | `prepareAutoMemoryCommands` |
| [824](../versions/4.15.0-director-sync/index.js#L824) | `filterAutoMemoryPayload` |
| [833](../versions/4.15.0-director-sync/index.js#L833) | `basketballMemoryPrompt` |
| [866](../versions/4.15.0-director-sync/index.js#L866) | `identityPrompt` |
| [875](../versions/4.15.0-director-sync/index.js#L875) | `currentInputLength` |
| [885](../versions/4.15.0-director-sync/index.js#L885) | `persistentPrompt` |
| [903](../versions/4.15.0-director-sync/index.js#L903) | `affinityLedger` |
| [904](../versions/4.15.0-director-sync/index.js#L904) | `pruneLedger` |
| [910](../versions/4.15.0-director-sync/index.js#L910) | `logGuardNotes` |
| [917](../versions/4.15.0-director-sync/index.js#L917) | `budgetPrompt` |
| [929](../versions/4.15.0-director-sync/index.js#L929) | `applyPrompt` |
| [948](../versions/4.15.0-director-sync/index.js#L948) | `mutateStat` |
| [963](../versions/4.15.0-director-sync/index.js#L963) | `recordRelations` |
| [972](../versions/4.15.0-director-sync/index.js#L972) | `relationAutoState` |
| [976](../versions/4.15.0-director-sync/index.js#L976) | `relationHistoryFor` |
| [979](../versions/4.15.0-director-sync/index.js#L979) | `enforceRelationshipAutoTrust` |
| [999](../versions/4.15.0-director-sync/index.js#L999) | `resetRelationAutoAnchor` |
| [1002](../versions/4.15.0-director-sync/index.js#L1002) | `locationText` |
| [1005](../versions/4.15.0-director-sync/index.js#L1005) | `resolveCurrentLocation` |
| [1020](../versions/4.15.0-director-sync/index.js#L1020) | `createWorldStateCore` |
| [1022](../versions/4.15.0-director-sync/index.js#L1022) | `literal` |
| [1028](../versions/4.15.0-director-sync/index.js#L1028) | `worldPath` |
| [1035](../versions/4.15.0-director-sync/index.js#L1035) | `placeAtStart` |
| [1045](../versions/4.15.0-director-sync/index.js#L1045) | `location` |
| [1049](../versions/4.15.0-director-sync/index.js#L1049) | `scene` |
| [1061](../versions/4.15.0-director-sync/index.js#L1061) | `assess` |
| [1069](../versions/4.15.0-director-sync/index.js#L1069) | `prepare` |
| [1097](../versions/4.15.0-director-sync/index.js#L1097) | `worldStateStatus` |
| [1109](../versions/4.15.0-director-sync/index.js#L1109) | `enforceWorldLocation` |
| [1127](../versions/4.15.0-director-sync/index.js#L1127) | `worldStateNotice` |
| [1133](../versions/4.15.0-director-sync/index.js#L1133) | `correctLocationFromScene` |
| [1148](../versions/4.15.0-director-sync/index.js#L1148) | `distance` |
| [1149](../versions/4.15.0-director-sync/index.js#L1149) | `estimate` |
| [1160](../versions/4.15.0-director-sync/index.js#L1160) | `validTime` |
| [1161](../versions/4.15.0-director-sync/index.js#L1161) | `validDate` |
| [1162](../versions/4.15.0-director-sync/index.js#L1162) | `advance` |
| [1167](../versions/4.15.0-director-sync/index.js#L1167) | `sceneTime` |
| [1172](../versions/4.15.0-director-sync/index.js#L1172) | `setSceneTime` |
| [1177](../versions/4.15.0-director-sync/index.js#L1177) | `stripQuotes` |
| [1178](../versions/4.15.0-director-sync/index.js#L1178) | `detect` |
| [1219](../versions/4.15.0-director-sync/index.js#L1219) | `makePlan` |
| [1225](../versions/4.15.0-director-sync/index.js#L1225) | `haversineKm` |
| [1226](../versions/4.15.0-director-sync/index.js#L1226) | `estimateRoute` |
| [1227](../versions/4.15.0-director-sync/index.js#L1227) | `routeState` |
| [1239](../versions/4.15.0-director-sync/index.js#L1239) | `travelMessage` |
| [1252](../versions/4.15.0-director-sync/index.js#L1252) | `travelHash` |
| [1253](../versions/4.15.0-director-sync/index.js#L1253) | `travelKey` |
| [1258](../versions/4.15.0-director-sync/index.js#L1258) | `travelRows` |
| [1259](../versions/4.15.0-director-sync/index.js#L1259) | `previousTravel` |
| [1263](../versions/4.15.0-director-sync/index.js#L1263) | `travelWorld` |
| [1270](../versions/4.15.0-director-sync/index.js#L1270) | `saveTravelPlan` |
| [1275](../versions/4.15.0-director-sync/index.js#L1275) | `resumeTravelPlan` |
| [1284](../versions/4.15.0-director-sync/index.js#L1284) | `travelMessageIndex` |
| [1292](../versions/4.15.0-director-sync/index.js#L1292) | `travelAnchor` |
| [1316](../versions/4.15.0-director-sync/index.js#L1316) | `currentTravelRequest` |
| [1343](../versions/4.15.0-director-sync/index.js#L1343) | `travelExecutionPrompt` |
| [1356](../versions/4.15.0-director-sync/index.js#L1356) | `travelReceipt` |
| [1364](../versions/4.15.0-director-sync/index.js#L1364) | `stEscape` |
| [1365](../versions/4.15.0-director-sync/index.js#L1365) | `runTravel` |
| [1388](../versions/4.15.0-director-sync/index.js#L1388) | `opponentGroups` |
| [1395](../versions/4.15.0-director-sync/index.js#L1395) | `matchScoreInput` |
| [1396](../versions/4.15.0-director-sync/index.js#L1396) | `matchStatInput` |
| [1397](../versions/4.15.0-director-sync/index.js#L1397) | `matchRecordRow` |
| [1402](../versions/4.15.0-director-sync/index.js#L1402) | `matchAverageBlock` |
| [1403](../versions/4.15.0-director-sync/index.js#L1403) | `savedReferenceBlock` |
| [1409](../versions/4.15.0-director-sync/index.js#L1409) | `eventList` |
| [1413](../versions/4.15.0-director-sync/index.js#L1413) | `overview` |
| [1422](../versions/4.15.0-director-sync/index.js#L1422) | `reference` |
| [1437](../versions/4.15.0-director-sync/index.js#L1437) | `director` |
| [1448](../versions/4.15.0-director-sync/index.js#L1448) | `splitRelationshipNotes` |
| [1449](../versions/4.15.0-director-sync/index.js#L1449) | `joinRelationshipNotes` |
| [1450](../versions/4.15.0-director-sync/index.js#L1450) | `relationNotesBlock` |
| [1459](../versions/4.15.0-director-sync/index.js#L1459) | `bindRelationNotes` |
| [1502](../versions/4.15.0-director-sync/index.js#L1502) | `relations` |
| [1510](../versions/4.15.0-director-sync/index.js#L1510) | `relationInputs` |
| [1515](../versions/4.15.0-director-sync/index.js#L1515) | `visibleLocations` |
| [1519](../versions/4.15.0-director-sync/index.js#L1519) | `mapPage` |
| [1534](../versions/4.15.0-director-sync/index.js#L1534) | `mapPoint` |
| [1535](../versions/4.15.0-director-sync/index.js#L1535) | `renderMap` |
| [1544](../versions/4.15.0-director-sync/index.js#L1544) | `showPlace` |
| [1555](../versions/4.15.0-director-sync/index.js#L1555) | `todosPage` |
| [1560](../versions/4.15.0-director-sync/index.js#L1560) | `gallerySources` |
| [1569](../versions/4.15.0-director-sync/index.js#L1569) | `galleryItems` |
| [1575](../versions/4.15.0-director-sync/index.js#L1575) | `galleryPage` |
| [1579](../versions/4.15.0-director-sync/index.js#L1579) | `renderPictures` |
| [1590](../versions/4.15.0-director-sync/index.js#L1590) | `on` |
| [1591](../versions/4.15.0-director-sync/index.js#L1591) | `render` |
| [1601](../versions/4.15.0-director-sync/index.js#L1601) | `bind` |
| [1665](../versions/4.15.0-director-sync/index.js#L1665) | `captureGenerationAccess` |
| [1673](../versions/4.15.0-director-sync/index.js#L1673) | `bindMvuGuard` |
| [1709](../versions/4.15.0-director-sync/index.js#L1709) | `bindRelationStagePreview` |
| [1715](../versions/4.15.0-director-sync/index.js#L1715) | `refresh` |
| [1732](../versions/4.15.0-director-sync/index.js#L1732) | `bindHost` |
| [1750](../versions/4.15.0-director-sync/index.js#L1750) | `init` |
