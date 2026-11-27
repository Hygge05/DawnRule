# 4.15.0-basketball-memory · 源码索引

源码：[index.js](../versions/4.15.0-basketball-memory/index.js)。行号以归档文件为准。动态模板的文案按源码表示；本表不是运行测试。

## 界面控件

| 行 | 元素 | ID / 属性 | 文案或字段 |
|---:|---|---|---|
| [1384](../versions/4.15.0-basketball-memory/index.js#L1384) | select | `${id}` |  |
| [1385](../versions/4.15.0-basketball-memory/index.js#L1385) | select | `${id}` |  |
| [1386](../versions/4.15.0-basketball-memory/index.js#L1386) | button | `${id}` | ${text} |
| [1396](../versions/4.15.0-basketball-memory/index.js#L1396) | input | `${id}` | 未录入 |
| [1397](../versions/4.15.0-basketball-memory/index.js#L1397) | input | `${id}` | 未录入 |
| [1408](../versions/4.15.0-basketball-memory/index.js#L1408) | button | `hb-edit-ref` | 编辑 |
| [1408](../versions/4.15.0-basketball-memory/index.js#L1408) | button | `hb-delete-ref` | 删除记忆 |
| [1418](../versions/4.15.0-basketball-memory/index.js#L1418) | input | `hb-story-date` |  |
| [1418](../versions/4.15.0-basketball-memory/index.js#L1418) | input | `hb-story-time` |  |
| [1420](../versions/4.15.0-basketball-memory/index.js#L1420) | input | `hb-event-date` |  |
| [1456](../versions/4.15.0-basketball-memory/index.js#L1456) | textarea | `hb-note-text` |  |
| [1513](../versions/4.15.0-basketball-memory/index.js#L1513) | input | `hb-edit-${f}` |  |
| [1556](../versions/4.15.0-basketball-memory/index.js#L1556) | input | `hb-todo-title` |  |
| [1556](../versions/4.15.0-basketball-memory/index.js#L1556) | input | `hb-todo-date` |  |
| [1758](../versions/4.15.0-basketball-memory/index.js#L1758) | button | `hb-close` | × |
| [1758](../versions/4.15.0-basketball-memory/index.js#L1758) | button | `${id}` | ${name} |

## 命名函数

| 行 | 函数 |
|---:|---|
| [5](../versions/4.15.0-basketball-memory/index.js#L5) | `createHibiyaMemoryCore` |
| [10](../versions/4.15.0-basketball-memory/index.js#L10) | `readable` |
| [14](../versions/4.15.0-basketball-memory/index.js#L14) | `parseNotes` |
| [31](../versions/4.15.0-basketball-memory/index.js#L31) | `visibleNotes` |
| [34](../versions/4.15.0-basketball-memory/index.js#L34) | `completeNoteSchema` |
| [46](../versions/4.15.0-basketball-memory/index.js#L46) | `scopedState` |
| [64](../versions/4.15.0-basketball-memory/index.js#L64) | `normalizeAccess` |
| [65](../versions/4.15.0-basketball-memory/index.js#L65) | `accessAfterEdit` |
| [66](../versions/4.15.0-basketball-memory/index.js#L66) | `validStats` |
| [67](../versions/4.15.0-basketball-memory/index.js#L67) | `statsForSave` |
| [72](../versions/4.15.0-basketball-memory/index.js#L72) | `validateScore` |
| [73](../versions/4.15.0-basketball-memory/index.js#L73) | `averages` |
| [74](../versions/4.15.0-basketball-memory/index.js#L74) | `sportsView` |
| [75](../versions/4.15.0-basketball-memory/index.js#L75) | `trustPlan` |
| [84](../versions/4.15.0-basketball-memory/index.js#L84) | `promptData` |
| [90](../versions/4.15.0-basketball-memory/index.js#L90) | `allowedCommand` |
| [100](../versions/4.15.0-basketball-memory/index.js#L100) | `directorContract` |
| [118](../versions/4.15.0-basketball-memory/index.js#L118) | `lengthBudget` |
| [137](../versions/4.15.0-basketball-memory/index.js#L137) | `createHibiyaRelationshipNotesCore` |
| [142](../versions/4.15.0-basketball-memory/index.js#L142) | `decode` |
| [159](../versions/4.15.0-basketball-memory/index.js#L159) | `item` |
| [169](../versions/4.15.0-basketball-memory/index.js#L169) | `parse` |
| [178](../versions/4.15.0-basketball-memory/index.js#L178) | `fingerprint` |
| [179](../versions/4.15.0-basketball-memory/index.js#L179) | `entries` |
| [183](../versions/4.15.0-basketball-memory/index.js#L183) | `edit` |
| [194](../versions/4.15.0-basketball-memory/index.js#L194) | `remove` |
| [205](../versions/4.15.0-basketball-memory/index.js#L205) | `createHibiyaAutoMemoryCore` |
| [209](../versions/4.15.0-basketball-memory/index.js#L209) | `story` |
| [210](../versions/4.15.0-basketball-memory/index.js#L210) | `unquote` |
| [213](../versions/4.15.0-basketball-memory/index.js#L213) | `hash` |
| [214](../versions/4.15.0-basketball-memory/index.js#L214) | `speech` |
| [227](../versions/4.15.0-basketball-memory/index.js#L227) | `aliases` |
| [231](../versions/4.15.0-basketball-memory/index.js#L231) | `namesIn` |
| [232](../versions/4.15.0-basketball-memory/index.js#L232) | `userFocus` |
| [249](../versions/4.15.0-basketball-memory/index.js#L249) | `arrivals` |
| [259](../versions/4.15.0-basketball-memory/index.js#L259) | `departed` |
| [269](../versions/4.15.0-basketball-memory/index.js#L269) | `plan` |
| [290](../versions/4.15.0-basketball-memory/index.js#L290) | `proof` |
| [300](../versions/4.15.0-basketball-memory/index.js#L300) | `relationTextReason` |
| [315](../versions/4.15.0-basketball-memory/index.js#L315) | `relationText` |
| [316](../versions/4.15.0-basketball-memory/index.js#L316) | `relationRefs` |
| [334](../versions/4.15.0-basketball-memory/index.js#L334) | `lastRejected` |
| [335](../versions/4.15.0-basketball-memory/index.js#L335) | `relationFactDetail` |
| [353](../versions/4.15.0-basketball-memory/index.js#L353) | `relationFact` |
| [358](../versions/4.15.0-basketball-memory/index.js#L358) | `relationProof` |
| [367](../versions/4.15.0-basketball-memory/index.js#L367) | `records` |
| [369](../versions/4.15.0-basketball-memory/index.js#L369) | `notes` |
| [370](../versions/4.15.0-basketball-memory/index.js#L370) | `recall` |
| [378](../versions/4.15.0-basketball-memory/index.js#L378) | `scope` |
| [383](../versions/4.15.0-basketball-memory/index.js#L383) | `literal` |
| [384](../versions/4.15.0-basketball-memory/index.js#L384) | `commandPath` |
| [390](../versions/4.15.0-basketball-memory/index.js#L390) | `prepare` |
| [423](../versions/4.15.0-basketball-memory/index.js#L423) | `normalized` |
| [424](../versions/4.15.0-basketball-memory/index.js#L424) | `contentText` |
| [425](../versions/4.15.0-basketball-memory/index.js#L425) | `historyFilter` |
| [443](../versions/4.15.0-basketball-memory/index.js#L443) | `textFilter` |
| [460](../versions/4.15.0-basketball-memory/index.js#L460) | `createHibiyaAffinityCore` |
| [468](../versions/4.15.0-basketball-memory/index.js#L468) | `unquote` |
| [470](../versions/4.15.0-basketball-memory/index.js#L470) | `stripStrayPaths` |
| [479](../versions/4.15.0-basketball-memory/index.js#L479) | `dayKey` |
| [480](../versions/4.15.0-basketball-memory/index.js#L480) | `guardScalars` |
| [540](../versions/4.15.0-basketball-memory/index.js#L540) | `isGenerating` |
| [541](../versions/4.15.0-basketball-memory/index.js#L541) | `saveMetadata` |
| [542](../versions/4.15.0-basketball-memory/index.js#L542) | `sessionToken` |
| [543](../versions/4.15.0-basketball-memory/index.js#L543) | `sameSession` |
| [544](../versions/4.15.0-basketball-memory/index.js#L544) | `assertSession` |
| [552](../versions/4.15.0-basketball-memory/index.js#L552) | `stage` |
| [553](../versions/4.15.0-basketball-memory/index.js#L553) | `dateValue` |
| [554](../versions/4.15.0-basketball-memory/index.js#L554) | `countdown` |
| [555](../versions/4.15.0-basketball-memory/index.js#L555) | `getMvuApi` |
| [562](../versions/4.15.0-basketball-memory/index.js#L562) | `getWaitGlobalInitialized` |
| [568](../versions/4.15.0-basketball-memory/index.js#L568) | `waitForMvu` |
| [585](../versions/4.15.0-basketball-memory/index.js#L585) | `normalizeHomeLocation` |
| [591](../versions/4.15.0-basketball-memory/index.js#L591) | `pristineOpeningState` |
| [598](../versions/4.15.0-basketball-memory/index.js#L598) | `ensureWorldline` |
| [619](../versions/4.15.0-basketball-memory/index.js#L619) | `confirmInitialMvu` |
| [632](../versions/4.15.0-basketball-memory/index.js#L632) | `normalizeLocationCommand` |
| [645](../versions/4.15.0-basketball-memory/index.js#L645) | `mvuSnapshot` |
| [659](../versions/4.15.0-basketball-memory/index.js#L659) | `statData` |
| [660](../versions/4.15.0-basketball-memory/index.js#L660) | `projectStat` |
| [672](../versions/4.15.0-basketball-memory/index.js#L672) | `active` |
| [673](../versions/4.15.0-basketball-memory/index.js#L673) | `defaults` |
| [674](../versions/4.15.0-basketball-memory/index.js#L674) | `chatKey` |
| [683](../versions/4.15.0-basketball-memory/index.js#L683) | `basketballMeta` |
| [684](../versions/4.15.0-basketball-memory/index.js#L684) | `saveBasketballMeta` |
| [696](../versions/4.15.0-basketball-memory/index.js#L696) | `save` |
| [697](../versions/4.15.0-basketball-memory/index.js#L697) | `directorMeta` |
| [698](../versions/4.15.0-basketball-memory/index.js#L698) | `saveDirectorMeta` |
| [703](../versions/4.15.0-basketball-memory/index.js#L703) | `loadLocal` |
| [743](../versions/4.15.0-basketball-memory/index.js#L743) | `validPlayerStats` |
| [744](../versions/4.15.0-basketball-memory/index.js#L744) | `matchAverages` |
| [745](../versions/4.15.0-basketball-memory/index.js#L745) | `savedSports` |
| [746](../versions/4.15.0-basketball-memory/index.js#L746) | `promptData` |
| [748](../versions/4.15.0-basketball-memory/index.js#L748) | `autoMemoryPlan` |
| [760](../versions/4.15.0-basketball-memory/index.js#L760) | `currentSpeakers` |
| [761](../versions/4.15.0-basketball-memory/index.js#L761) | `autoMemoryScope` |
| [762](../versions/4.15.0-basketball-memory/index.js#L762) | `scopedMemoryPrompt` |
| [794](../versions/4.15.0-basketball-memory/index.js#L794) | `autoSportsView` |
| [802](../versions/4.15.0-basketball-memory/index.js#L802) | `prepareAutoMemoryCommands` |
| [818](../versions/4.15.0-basketball-memory/index.js#L818) | `filterAutoMemoryPayload` |
| [830](../versions/4.15.0-basketball-memory/index.js#L830) | `basketballMemoryPrompt` |
| [867](../versions/4.15.0-basketball-memory/index.js#L867) | `identityPrompt` |
| [876](../versions/4.15.0-basketball-memory/index.js#L876) | `currentInputLength` |
| [886](../versions/4.15.0-basketball-memory/index.js#L886) | `persistentPrompt` |
| [905](../versions/4.15.0-basketball-memory/index.js#L905) | `affinityLedger` |
| [906](../versions/4.15.0-basketball-memory/index.js#L906) | `pruneLedger` |
| [912](../versions/4.15.0-basketball-memory/index.js#L912) | `logGuardNotes` |
| [919](../versions/4.15.0-basketball-memory/index.js#L919) | `budgetPrompt` |
| [927](../versions/4.15.0-basketball-memory/index.js#L927) | `applyPrompt` |
| [949](../versions/4.15.0-basketball-memory/index.js#L949) | `mutateStat` |
| [964](../versions/4.15.0-basketball-memory/index.js#L964) | `recordRelations` |
| [973](../versions/4.15.0-basketball-memory/index.js#L973) | `relationAutoState` |
| [977](../versions/4.15.0-basketball-memory/index.js#L977) | `relationHistoryFor` |
| [980](../versions/4.15.0-basketball-memory/index.js#L980) | `enforceRelationshipAutoTrust` |
| [1000](../versions/4.15.0-basketball-memory/index.js#L1000) | `resetRelationAutoAnchor` |
| [1003](../versions/4.15.0-basketball-memory/index.js#L1003) | `locationText` |
| [1006](../versions/4.15.0-basketball-memory/index.js#L1006) | `resolveCurrentLocation` |
| [1021](../versions/4.15.0-basketball-memory/index.js#L1021) | `createWorldStateCore` |
| [1023](../versions/4.15.0-basketball-memory/index.js#L1023) | `literal` |
| [1029](../versions/4.15.0-basketball-memory/index.js#L1029) | `worldPath` |
| [1036](../versions/4.15.0-basketball-memory/index.js#L1036) | `placeAtStart` |
| [1046](../versions/4.15.0-basketball-memory/index.js#L1046) | `location` |
| [1050](../versions/4.15.0-basketball-memory/index.js#L1050) | `scene` |
| [1062](../versions/4.15.0-basketball-memory/index.js#L1062) | `assess` |
| [1070](../versions/4.15.0-basketball-memory/index.js#L1070) | `prepare` |
| [1098](../versions/4.15.0-basketball-memory/index.js#L1098) | `worldStateStatus` |
| [1110](../versions/4.15.0-basketball-memory/index.js#L1110) | `enforceWorldLocation` |
| [1128](../versions/4.15.0-basketball-memory/index.js#L1128) | `worldStateNotice` |
| [1134](../versions/4.15.0-basketball-memory/index.js#L1134) | `correctLocationFromScene` |
| [1149](../versions/4.15.0-basketball-memory/index.js#L1149) | `distance` |
| [1150](../versions/4.15.0-basketball-memory/index.js#L1150) | `estimate` |
| [1161](../versions/4.15.0-basketball-memory/index.js#L1161) | `validTime` |
| [1162](../versions/4.15.0-basketball-memory/index.js#L1162) | `validDate` |
| [1163](../versions/4.15.0-basketball-memory/index.js#L1163) | `advance` |
| [1168](../versions/4.15.0-basketball-memory/index.js#L1168) | `sceneTime` |
| [1173](../versions/4.15.0-basketball-memory/index.js#L1173) | `setSceneTime` |
| [1178](../versions/4.15.0-basketball-memory/index.js#L1178) | `stripQuotes` |
| [1179](../versions/4.15.0-basketball-memory/index.js#L1179) | `detect` |
| [1220](../versions/4.15.0-basketball-memory/index.js#L1220) | `makePlan` |
| [1226](../versions/4.15.0-basketball-memory/index.js#L1226) | `haversineKm` |
| [1227](../versions/4.15.0-basketball-memory/index.js#L1227) | `estimateRoute` |
| [1228](../versions/4.15.0-basketball-memory/index.js#L1228) | `routeState` |
| [1240](../versions/4.15.0-basketball-memory/index.js#L1240) | `travelMessage` |
| [1253](../versions/4.15.0-basketball-memory/index.js#L1253) | `travelHash` |
| [1254](../versions/4.15.0-basketball-memory/index.js#L1254) | `travelKey` |
| [1259](../versions/4.15.0-basketball-memory/index.js#L1259) | `travelRows` |
| [1260](../versions/4.15.0-basketball-memory/index.js#L1260) | `previousTravel` |
| [1264](../versions/4.15.0-basketball-memory/index.js#L1264) | `travelWorld` |
| [1271](../versions/4.15.0-basketball-memory/index.js#L1271) | `saveTravelPlan` |
| [1276](../versions/4.15.0-basketball-memory/index.js#L1276) | `resumeTravelPlan` |
| [1285](../versions/4.15.0-basketball-memory/index.js#L1285) | `travelMessageIndex` |
| [1293](../versions/4.15.0-basketball-memory/index.js#L1293) | `travelAnchor` |
| [1317](../versions/4.15.0-basketball-memory/index.js#L1317) | `currentTravelRequest` |
| [1344](../versions/4.15.0-basketball-memory/index.js#L1344) | `travelExecutionPrompt` |
| [1357](../versions/4.15.0-basketball-memory/index.js#L1357) | `travelReceipt` |
| [1365](../versions/4.15.0-basketball-memory/index.js#L1365) | `stEscape` |
| [1366](../versions/4.15.0-basketball-memory/index.js#L1366) | `runTravel` |
| [1389](../versions/4.15.0-basketball-memory/index.js#L1389) | `opponentGroups` |
| [1396](../versions/4.15.0-basketball-memory/index.js#L1396) | `matchScoreInput` |
| [1397](../versions/4.15.0-basketball-memory/index.js#L1397) | `matchStatInput` |
| [1398](../versions/4.15.0-basketball-memory/index.js#L1398) | `matchRecordRow` |
| [1403](../versions/4.15.0-basketball-memory/index.js#L1403) | `matchAverageBlock` |
| [1404](../versions/4.15.0-basketball-memory/index.js#L1404) | `savedReferenceBlock` |
| [1410](../versions/4.15.0-basketball-memory/index.js#L1410) | `eventList` |
| [1414](../versions/4.15.0-basketball-memory/index.js#L1414) | `overview` |
| [1423](../versions/4.15.0-basketball-memory/index.js#L1423) | `reference` |
| [1438](../versions/4.15.0-basketball-memory/index.js#L1438) | `director` |
| [1448](../versions/4.15.0-basketball-memory/index.js#L1448) | `splitRelationshipNotes` |
| [1449](../versions/4.15.0-basketball-memory/index.js#L1449) | `joinRelationshipNotes` |
| [1450](../versions/4.15.0-basketball-memory/index.js#L1450) | `relationNotesBlock` |
| [1459](../versions/4.15.0-basketball-memory/index.js#L1459) | `bindRelationNotes` |
| [1502](../versions/4.15.0-basketball-memory/index.js#L1502) | `relations` |
| [1510](../versions/4.15.0-basketball-memory/index.js#L1510) | `relationInputs` |
| [1515](../versions/4.15.0-basketball-memory/index.js#L1515) | `visibleLocations` |
| [1519](../versions/4.15.0-basketball-memory/index.js#L1519) | `mapPage` |
| [1534](../versions/4.15.0-basketball-memory/index.js#L1534) | `mapPoint` |
| [1535](../versions/4.15.0-basketball-memory/index.js#L1535) | `renderMap` |
| [1544](../versions/4.15.0-basketball-memory/index.js#L1544) | `showPlace` |
| [1555](../versions/4.15.0-basketball-memory/index.js#L1555) | `todosPage` |
| [1560](../versions/4.15.0-basketball-memory/index.js#L1560) | `gallerySources` |
| [1569](../versions/4.15.0-basketball-memory/index.js#L1569) | `galleryItems` |
| [1575](../versions/4.15.0-basketball-memory/index.js#L1575) | `galleryPage` |
| [1579](../versions/4.15.0-basketball-memory/index.js#L1579) | `renderPictures` |
| [1590](../versions/4.15.0-basketball-memory/index.js#L1590) | `on` |
| [1591](../versions/4.15.0-basketball-memory/index.js#L1591) | `render` |
| [1601](../versions/4.15.0-basketball-memory/index.js#L1601) | `bind` |
| [1664](../versions/4.15.0-basketball-memory/index.js#L1664) | `captureGenerationAccess` |
| [1672](../versions/4.15.0-basketball-memory/index.js#L1672) | `bindMvuGuard` |
| [1708](../versions/4.15.0-basketball-memory/index.js#L1708) | `bindRelationStagePreview` |
| [1714](../versions/4.15.0-basketball-memory/index.js#L1714) | `refresh` |
| [1731](../versions/4.15.0-basketball-memory/index.js#L1731) | `bindHost` |
| [1749](../versions/4.15.0-basketball-memory/index.js#L1749) | `init` |
