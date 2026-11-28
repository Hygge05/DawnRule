// node examples/engine-demo.cjs
const assert = require('node:assert/strict');
const engine = require('../engine/core.js');
const pack = require('../world-packs/neo-tokyo.json');
const location = pack.locations.find(p => p.id === pack.start.locationId);
const initialState = {
  packId: pack.id,
  world: {date: pack.start.date,time: pack.start.time,locationId: location.id,location: location.name,scene:'Opening'},
  focus: pack.characters[0].name,
  relationships: pack.characters.map(p => ({...p})),
  relationHistory: [],
  story: [{role:'system',name:'SYSTEM',text:pack.start.opening}]
};
const session = engine.createSession({pack,initialState});
const events = [];
const unsubscribe = session.subscribe((_state,event) => events.push(event.type));
const checkpoint = session.checkpoint('Opening');
session.dispatch({type:'time.advance',minutes:15});
assert.equal(session.getState().world.time,'19:25');
session.dispatch({type:'location.travel',locationId:'terminal',mode:'walk'});
assert.equal(session.getState().world.locationId,'terminal');
session.dispatch({type:'relation.adjust',name:'岑遥',delta:{trust:2}});
assert.equal(session.getState().relationships[0].trust,20);
session.restore(checkpoint);
assert.equal(session.getState().world.time,'19:10');
assert.equal(session.getState().world.locationId,'archive');
const before = session.getState();
const raw = JSON.stringify({narrative:'场景继续。',elapsed_minutes:2,scene:'继续',relations:[],claims:engine.clClaims(before,2)});
assert.equal(session.inspect(raw).decision,'pass');
const earlier = session.revision();
session.restore(checkpoint);
assert.throws(()=>session.submit(raw,{confirmed:true,expectedState:earlier}),/Stale/);
const rev = session.revision();
session.submit(raw,{confirmed:true,expectedState:rev});
assert.equal(session.getState().world.time,'19:12');
assert.throws(()=>session.submit(raw,{confirmed:true,expectedState:rev}),/Stale/);
assert.throws(()=>session.submit(raw),/confirmation/);
const clone = session.getState();clone.world.time='00:00';
assert.equal(session.getState().world.time,'19:12');
const bad = JSON.parse(raw);bad.claims.location_id='missing';
assert.equal(session.inspect(JSON.stringify(bad)).decision,'block');
assert.throws(()=>session.dispatch({type:'unknown'}));
unsubscribe();
console.log(JSON.stringify({engine:engine.version,events,state:session.getState(),result:'PASS'},null,2));
