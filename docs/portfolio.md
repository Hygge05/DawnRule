# DawnRule — Generative Narrative Engine 3.1.0 — Case Study

*Every world begins with a rule.*

DawnRule is the independent project name; Hibiya is the original demonstration setting, not an affiliation with the real school.

## Problem

Generative roleplaying is flexible, but a model can lose track of time, character relationships and events over a long story. The project started as a control panel for a Tokyo school roleplay. The standalone version separates narrative generation from the state that the application can actually change.

## Intended users

Narrative designers, independent game developers and creators of interactive fiction. A game or licensed IP project could supply its own characters and content pack, then use the state and review interfaces. These are potential integration scenarios, not partnerships or shipped commercial integrations.

## Design approach

The red, black and white interface combines a game HUD with an authoring workspace. The first screen is a guided case study. Visitors can run six deterministic steps without credentials: world configuration, travel, character knowledge, generation review, branching and transfer to the Neo Tokyo example. The same rules are used by the main preview and a separate JavaScript session API.

Two layers are deliberately kept apart:

- The content pack defines characters, locations, opening events and enabled modules.
- The runtime holds the current clock, relationships, tasks, character facts and narrative snapshots. Model outputs are proposals, not direct state mutations.

A provider adapter sends the current context to the selected model. The rule gate validates structured claims; a human can then accept or discard the proposal. A committed scene can become a checkpoint. Returning to an earlier checkpoint leaves its existing descendants intact.

## Evaluation

The prototype includes deterministic test fixtures and a separate paired evaluation workflow. A paired experiment freezes the initial world and action, prepares baseline and controlled prompts, and records both outputs and rule-check results. The experiment does not commit either output. Manual evaluation is still necessary for prose quality and unreported claims.

The release has 15 built-in regression groups (72 assertions) and 18 integration checks executed with a simulated DOM and storage. No real-provider experiment result is claimed. Live model quality, online map availability and visual browser acceptance need separate evidence.

## Scope

The standalone experience supports Hibiya and one small original urban investigation case. Character schedules are time-based matches, not autonomous agent reasoning. Private structured facts are scoped to the focused character in the prompt; recent dialogue can still contain other information. The continuity gate checks declarations and a few textual cues, not arbitrary semantic truth. The language switch covers the guided experience, navigation and principal controls; Chinese story data and detailed runtime messages are intentionally retained.

The JavaScript session API offers portable time, travel, relationship, knowledge, validation and checkpoint operations. The host supplies authorization, persistence, model requests and presentation. A production game integration would require additional adapters, security review and performance testing.

## 项目定位

本项目关注生成式叙事的可控性，而不是单纯生成更多剧情。日比谷是完整案例，Neo Tokyo 是规则迁移样例。作品集中的实证部分应以真实对照实验和可复现测试为准，不用预设成绩代替模型表现。

[Live demo](https://hygge05.github.io/Hibiya-Floating-Panel/preview-v2/) · [Changelog](../CHANGELOG.md) · [Workflow](preview-workflow.md) · [Engine](../engine/README.md)

[工程修复与验收记录](engineering-remediation-3.1.md) · [第三方资源与历史素材来源](resource-sources.md)
