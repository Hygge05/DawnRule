# DawnRule / Narrative Engine

The core module is shared by the browser preview and the external Node example. It has no DOM, network, model API or storage dependency.

## Run the example

```sh
node examples/engine-demo.cjs
```

The example loads the Neo Tokyo content pack, constructs a minimal initial state, subscribes to committed events, advances time, travels, changes a relationship, restores a checkpoint and submits a reviewed proposal.

## Browser or Node

```js
const engine = require('./engine/core.js');
const session = engine.createSession({pack, initialState});
const off = session.subscribe((state, event) => {
  // Update the host UI from the new snapshot.
});
session.dispatch({type:'time.advance', minutes:15});
const revision = session.revision();
const report = session.inspect(rawModelOutput);
if (report.decision !== 'block') {
  // Call only after an actual user confirmation.
  session.submit(rawModelOutput, {confirmed:true, expectedState:revision});
}
off();
```

In a browser load `engine/core.js` before the application script; the exported namespace remains `HibiyaEngine` for backwards compatibility.

| Interface | Purpose |
|---|---|
| `getState()` | Detached snapshot; mutating it does not modify the session |
| `dispatch(action)` | Time, travel, relationship adjustment, remember and share commands |
| `inspect(raw)` | Check structured proposal against current state |
| `revision()` | Monotonic session revision for stale proposal detection |
| `submit(raw, options)` | Explicitly confirmed, validated proposal commit |
| `checkpoint(label)` / `restore(id)` | In-memory checkpoints |
| `subscribe(fn)` | Observe committed changes; returns unsubscribe function |

The host provides the content pack and initial state, rendering, persistent storage, model calls and authorization. The standalone session API does not implement the entire UI, full narrative tree, basketball or a general combat system. It is a JavaScript integration prototype, not a Unity/Godot plugin, production HTTP service or published npm package. For those platforms, an adapter or host-side bridge is still needed. The browser uses the same clock, travel estimate, relationship, character, continuity and checkpoint primitives, with UI-specific state handling in `preview-v2/app.js`.

Content packs and state are trusted application inputs; do not treat this prototype as a hardened multi-tenant server. Validate external content before accepting it.

会话的 `revision()` 返回从 0 开始的单调整数。提交及恢复检查点都会推进修订。把本次会话生成前的返回值原样传给 `submit(raw,{confirmed:true,expectedState:rev})`。旧版手工序列化的状态字符串需重新取得修订号。省略 expectedState 的调用保持原行为。
