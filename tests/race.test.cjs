'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../src/race.js');
const tick = 1/60;
const clamp = x => Math.max(-1, Math.min(1, x));

test('All five species and 32 individual competitors start on the beach', () => {
  const race = new R.Race(3);
  assert.equal(race.player.id, 3);
  assert.equal(race.racers.length, 32);
  assert.equal(new Set(race.racers.map(p => p.id)).size, 5);
  assert.equal(new Set(race.racers.map(p => p.rank)).size, 32);
  assert.equal(race.racers[0], race.player);
  assert.equal(race.player.d, 0);
  assert.deepEqual(R.stats.map(s => [s.speed,s.slide,s.shell,s.focus]), [
    [7,8,6,6], [6,9,9,5], [7,7,5,8], [9,6,5,6], [8,7,4,10]
  ]);
});

test('Consecutive terrain samples stay continuous from the crater through the waterline', () => {
  for (let x=-R.edge; x<=R.edge; x+=2) {
    for (let d=-12; d<R.finish; d+=.5) {
      assert.ok(Math.abs(R.height(x,d+.5)-R.height(x,d)) < .093);
      assert.ok(R.slope(x,d) > -.019);
    }
    assert.equal(R.height(x,R.surf), 0);
    assert.equal(R.height(x,R.finish), 0);
  }
  assert.ok(R.slope(0,0) > .1);
  assert.ok(R.slope(0,50) < .04);
  assert.deepEqual(R.zones.map(R.stage), [0,1,2,3,4,4]);
});

test('A fixed seed and inputs replay exactly, including course motion and events', () => {
  const a = new R.Race(2, 4545), b = new R.Race(2, 4545), c = new R.Race(2, 4546);
  const input = {slide:true, steer:.38};
  for(let j=0; j<420; j++)a.step(tick,input);
  for(let j=0; j<210; j++)b.step(tick*2,input);
  c.step(7,input);
  assert.deepEqual(a.racers,b.racers);
  assert.deepEqual(a.gull,b.gull);
  assert.deepEqual(a.hazards,b.hazards);
  assert.deepEqual(a.drain(),b.drain());
  assert.deepEqual(a.drain(),[]);
  assert.notEqual(a.racers[5].x,c.racers[5].x);
});

test('The player can bank a slide and release it for a timed burst', () => {
  const race = new R.Race();
  race.step(1.23,{slide:true});
  assert.equal(race.player.mode,'slide');
  assert.ok(race.player.charge>=25);
  race.step(tick);
  assert.ok(race.player.boost>0);
  assert.equal(race.player.charge,0);
  assert.deepEqual(race.drain(),['slide','burst']);
});

test('Equipment and species affect different hazards', () => {
  const green = new R.Race(0);
  green.hit(green.player,'egg',1);
  assert.equal(green.hits,0);
  assert.equal(green.player.helmet,false);
  green.hit(green.player,'egg',1);
  assert.equal(green.hits,1);
  const leather = new R.Race(1);
  leather.hit(leather.player,'crab',1);
  assert.equal(leather.hits,0);
  assert.equal(leather.saves,1);
  assert.ok(leather.player.boost>0);
  leather.hit(leather.player,'gull',1);
  assert.equal(leather.hits,1);
  assert.ok(leather.player.shield<100);
});

test('A Hawksbill turns tightest while an Olive Ridley wins the flipper sprint', () => {
  const turns=[], speeds=[];
  for(let i=0;i<5;i++){
    const race = new R.Race(i);
    race.step(.42,{steer:1});
    turns.push(race.player.vx);
    race.step(.75);
    speeds.push(race.player.v);
  }
  assert.equal(Math.max(...turns),turns[2]);
  assert.equal(Math.max(...speeds),speeds[3]);
});

test('Torch glow is visible before attraction starts, and sunglasses neutralize it', () => {
  const race = new R.Race(), p=race.player, torch=race.hazards.find(o => o.type==='torch');
  p.d=torch.d; p.x=torch.x+torch.range-.3;
  assert.equal(race.attraction(p),0);
  p.x=torch.x+3;
  assert.ok(race.attraction(p)<-.7);
  p.id=4;
  assert.equal(race.attraction(p),0);
  p.id=0; p.tuck=.4;
  assert.equal(race.attraction(p),0);
});

test('A tuck spends shield once per press. A held key cannot chain braces.', () => {
  const race = new R.Race();
  race.step(tick,{tuck:true});
  assert.equal(race.player.shield,80);
  assert.equal(race.player.mode,'tuck');
  race.hit(race.player,'gull',1);
  assert.deepEqual(race.drain(),['tuck','deflect']);
  race.step(2.1,{tuck:true});
  assert.equal(race.player.tuck,0);
  assert.equal(race.player.cool,0);
  race.step(.1);
  race.step(tick,{tuck:true});
  assert.ok(race.player.tuck>0);
  assert.deepEqual(race.drain().filter(e=>e==='tuck'),['tuck']);
});

test('A pearl restores shield and charge once, even when a rival gets it first', () => {
  const race = new R.Race(), p=race.player, b=race.racers[31];
  const o=race.hazards.find(a=>a.type==='pearl');
  p.d=b.d=o.d;p.x=b.x=o.x;p.shield=50;
  race.contact(b);
  assert.equal(o.used,false);
  race.contact(p);race.contact(p);race.contact(b);
  assert.equal(o.used,true);
  assert.ok(p.shield>50 && p.boost>0);
  assert.equal(race.pearls,1);
  assert.equal(p.charge,b.charge);
  assert.equal(race.score,100);
});

test('The first gull targets a rival unless the player has a bright shell', () => {
  const normal=new R.Race(0), bright=new R.Race(4);
  normal.step(3);bright.step(3);
  assert.ok(normal.gull.target>0);
  assert.equal(bright.gull.target,0);
});

test('The 123m bucket breaks a real lock with steering alone', () => {
  const race = new R.Race(), p = race.player;
  let warned=0,sheltered=0;
  while(p.d<133){
    const dx=p.d<72?0:4.2-p.x;
    race.step(tick,{slide:true,steer:clamp((dx-p.vx*.1)*.6)});
    for(const e of race.drain()){
      if(e==='warning'){
        warned=race.time;
        assert.ok(race.gull.eta>1.9);
      }
      if(e==='cover'){
        assert.ok(p.cover && race.gull.saved);
        sheltered=race.time;
      }
    }
  }
  assert.ok(warned>0 && sheltered>warned);
});

test('The very same dive can hit, be deflected or miss a late turn', () => {
  const go=(tuck,steer)=>{
    const race=new R.Race(3), p=race.player;
    p.d=120;p.x=0;p.v=11;
    race.gull={x:0,d:p.d+.39*p.v,phase:'dive',eta:.39,side:1,target:0,saved:false};
    race.step(.4,{tuck,steer});
    return race.drain();
  };
  assert.ok(go(false,0).includes('hit'));
  assert.ok(go(true,0).includes('deflect'));
  assert.ok(go(false,-1).includes('dodge'));
});

test('Wet sand carries momentum into the water and released strokes recharge', () => {
  const race=new R.Race(), p=race.player;
  p.d=665;p.v=14;p.charge=80;
  race.step(1.4,{slide:true});
  assert.equal(p.mode,'swim');
  assert.ok(p.sprint && p.v>13);
  assert.ok(race.drain().includes('surf'));
  race.step(1,{slide:true});
  const spent=p.charge;
  race.step(.75);
  assert.ok(p.charge>spent && !p.sprint);
});

test('A crowded edge does not trap racers or stack their shells', () => {
  const race=new R.Race(2,3212);
  for(let frame=0;frame<650;frame++){
    race.step(tick,{steer:Math.sin(race.time*.37)>.5?1:-1,slide:Math.cos(race.time*1.01)>.2,tuck:race.time%2.47<.03});
    for(const a of race.racers){
      assert.ok(a.v>0 && Math.abs(a.x)<=R.edge);
      for(let k=a.index+1;k<32;k++){
        const b=race.racers[k];
        if(Math.abs(a.d-b.d)<1.23)assert.ok(Math.hypot(a.x-b.x,a.d-b.d)>1.23);
      }
    }
  }
});

test('Dawn ends an unfinished race once and freezes subsequent simulation', () => {
  const race=new R.Race(1);
  race.time=R.limit-.5;
  race.step(1);
  assert.equal(race.status,'dawn');
  assert.equal(race.time,R.limit);
  assert.deepEqual(race.drain(),['dawn']);
  const d=race.player.d;
  race.step(3,{slide:true});
  assert.equal(race.player.d,d);
  assert.deepEqual(race.drain(),[]);
});

// Test driver uses the normal input interface. It sees ahead 16 m, seeks
// nearby pearls, and reacts to threats the player can see from the chase cam.
function drive(race){
  const p=race.player;
  let dx=0,danger=false,chosen=false;
  for(const o of race.hazards){
    const gap=o.d-p.d;
    if(gap<.5||gap>16||o.used)continue;
    if(o.type==='pearl'&&Math.abs(o.x-p.x)<7&&gap>1.2&&!chosen) {
      dx=o.x-p.x;chosen=true;
    }else if(!['wood','bucket','pearl'].includes(o.type)){
      const margin=o.r+(o.type==='torch'?3:1.5);
      if(Math.abs(o.x-p.x)<o.r+.9&&gap<5)danger=true;
      if(Math.abs(o.x-p.x)<margin&&gap<12){
        const sign=o.x>9?-1:o.x<-9?1:p.x>o.x?1:-1;
        dx=o.x+sign*margin-p.x;break;
      }
    }
  }
  const slide=p.d>R.surf?(p.sprint?p.charge>2:p.charge>40):p.d>R.wet||R.slope(p.x,p.d)>.069;
  const g=race.gull;
  const tuck=(g&&!g.target&&!g.saved&&g.eta>0&&g.eta<.58)||danger;
  return {steer:clamp((dx-p.vx*.12)*.63),slide,tuck};
}
for(let id=0;id<5;id++)test('A clean input-only line wins with hatchling '+(id+1),()=>{
  const race=new R.Race(id), p=race.player, reached=new Set();
  while(race.status==='race'){
    race.step(tick,drive(race));
    reached.add(race.zone);
    assert.ok(p.shield>=0 && p.shield<=100 && p.charge>=0 && p.charge<=100);
  }
  assert.equal(reached.size,5);
  assert.equal(race.status,'finish');
  assert.equal(race.time,p.finish);
  assert.ok(p.d>=R.finish && p.mode==='swim');
  assert.ok(race.pearls>0 && race.saves>0 && race.time<R.limit);
  assert.equal(p.rank,1);
  assert.equal(new Set(race.racers.map(a=>a.rank)).size,32);
  const score=race.score;race.step(5);
  assert.equal(race.score,score);
  assert.equal(race.events.filter(e=>e==='finish').length,1);
});
