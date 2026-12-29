import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import * as trial from './src/trial.js';
import { quietStep } from './src/quiet.js';
const T = Date.UTC(2026, 11, 29, 0, 30);
test('a mention of bedding is not a bedding task, and repeated dry bedding work can become a quiet stay', () => {
  assert.equal(life.stayKind('sitting in the burrow out of the wind, resting on the oak leaves and keeping my feet warm'), 'warmfeet');
  assert.equal(life.stayKind('sit on the crisp oak leaves'), 'sit');
  assert.equal(life.stayKind('sit on the dry mat'), 'sit');
  assert.equal(life.stayKind('turn over the flat mat of crisp oak leaves'), 'bed');
  assert.equal(life.stayKind('tidy the bedding'), 'bed');
  assert.equal(life.stayKind('sort my pack'), 'pack');
  assert.equal(life.stayKind('sitting at the mouth watching the snow'), 'door');
  let s = {...life.initialState(T), pos: life.HOME, weather:{kind:'storm',tempC:-1}};
  const m = {...brain.emptyMind(T), turnedBed:T-60_000,out:[{id:'p1',name:'a mat of oak leaves',place:'burrow',wet:5,...life.homeSpot('bed')}]};
  s=quietStep(s,m,T).sim;
  assert.equal(life.stayPlan(s,'bed').what,'sit');
  const wet=quietStep(s,{...m,out:[{...m.out[0],wet:70}]},T).sim;
  assert.equal(life.stayPlan(wet,'bed').what,'bed');
});
test('ordinary sitting, waiting and warm-up are not registered as handwork experiments',()=>{
  const m={...brain.emptyMind(T),pack:[{id:'p1',name:'a wet willow stick'}]};
  for(const intent of ['wait for the wood to dry','sit by the fire and watch the embers','to stay in the burrow and warm my feet','just rest on the leaves']){
    assert.equal(trial.passiveTry(intent),true,intent);
    assert.match(trial.canTry(m,{ids:['p1'],intent},T).error,/not an experiment/);
  }
  const mat={...m,pack:[{id:'p1',name:'a flat mat of oak leaves'}]};
  assert.ok(trial.canTry(mat,{ids:['p1'],intent:'lie down on it at the back of the burrow, to keep my belly off the cold earth'},T).items);
  for(const intent of ['bend the willow stick to see if it springs back','hold the wet stick beside the fire','sit and then bend the willow stick','sitting on the ledge, trying the hollow']){
    assert.equal(trial.passiveTry(intent),false,intent);
  }
});

test('new replay context preserves actual weather and older scenes are not given invented grass', async()=>{
  const {sceneEnvironment,sceneOf}=await import('./src/scenes.js');
  const {replayEnvironment}=await import('../docs/stage.js');
  const m={...brain.emptyMind(T),snow:{deep:0.3}}, s={...life.initialState(T),pos:{...life.HOME},weather:{kind:'storm',tempC:-1,windKmh:38}};
  const env=sceneEnvironment(s,m,T);
  assert.equal(env.place,'burrow'); assert.equal(env.sheltered,true); assert.equal(env.falling,'snow'); assert.match(env.weather,/snowstorm/);
  const sc=sceneOf(m,{intent:'bend the stick',sceneEnv:env},[],{what:'It bent.'});
  assert.deepEqual(sc.environment,env);
  const profile=replayEnvironment(env); assert.match(profile.label,/burrow.*snowstorm.*sheltered/);
  assert.notEqual(replayEnvironment({...env,sheltered:false,place:'hill'}).ground,profile.ground);
  assert.equal(replayEnvironment(undefined).label,'Setting was not recorded');
});

test('a nearly dry bow does not make independent dry rubbing surfaces wet or stop their use',async()=>{
  const F=await import('./src/fire.js');
  const sim={...life.initialState(T),pos:life.HOME,weather:{kind:'clear',tempC:3}};
  const bow={id:'p108',name:'a small strung bow',wet:40.08};
  const wood=[{id:'p1',name:'a dry willow spindle',wood:'willow',wet:10},{id:'p2',name:'a dry willow stick',wood:'willow',wet:10}];
  const intent='spin the spindle in the notch of the willow stick with the bow to make fire';
  const m={...brain.emptyMind(T),pack:[bow,...wood],rubs:12,tries:[{intent,what:'The wood grew warm and smoked.'}]};
  const go=(b)=>F.work(m,sim,{intent,on:[],ids:['p108','p1','p2']},[b,...wood],[],life.HOME,T,()=>0.99);
  assert.equal(go(bow).fact,go({...bow,wet:10}).fact);
  assert.match(F.fireLines(sim,m,T).join(' '),/other things will work/);
  assert.doesNotMatch(F.fireLines(sim,{...m,tries:[]},T).join(' '),/other things will work/);
});
