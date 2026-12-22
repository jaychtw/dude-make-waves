'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const noop=()=>{};
// A deterministic frame clock tests the real controller and simulation, with
// only the presentation, device and storage APIs substituted.
function harness(touch){
  const elements=new Map(),events={},timers=[],store=new Map(),played=[];
  function element(id){
    const el={id,style:{},dataset:{},children:[],attrs:{},
      clientWidth:touch?390:1366,clientHeight:touch?844:768,
      setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},
      append(child){this.children.push(child);elements.set(child.id,child);child.parent=this;},
      remove(){elements.delete(this.id);this.parent.children=this.parent.children.filter(e=>e!==this);},
      blur:noop,addEventListener:noop,setPointerCapture:noop,decode:async()=>{}
    };
    if(id)elements.set(id,el);return el;
  }
  'hud world game background poster sky logo controls guide status boot'.split(' ').forEach(element);
  let state,frames=0,records=0,showError=false;
  const find=id=>elements.get('act-'+id);
  const menu='lang mute prev next turtle0 turtle1 turtle2 turtle3 turtle4 dot0 dot1 dot2 dot3 dot4 race help';
  const race='pause left right slide tuck';
  const layouts={select:menu,help:'back',race,countdown:race,pause:'home resume restart calm help',results:'home restart',loading:''};
  const pads=[];
  const env={console:{error(e){if(!showError)throw e;}},document:{getElementById:id=>elements.get(id),createElement:()=>element(),documentElement:{},
      fonts:{load:async()=>{}},addEventListener:(k,f)=>events[k]=f},
    localStorage:{setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)},matchMedia:q=>({matches:touch&&q.includes('coarse')}),
    navigator:{maxTouchPoints:touch?2:0,getGamepads:()=>pads},
    requestAnimationFrame:cb=>timers.push(cb),addEventListener:(k,f)=>events[k]=f,
    THREE:{WebGLRenderer:class{setPixelRatio(){}setSize(){}clear(){}setClearColor(){}}},
    makeAudio:()=>({update:noop,play:name=>played.push(name),mute:noop,unlock:noop}),
    makeView:()=>({reset:noop,draw(){if(showError)throw Error('draw failure');},spray:noop,preview:noop,record(){records++;}}),
    turtleNames:Array.from({length:5},(_,i)=>['Turtle '+i,'龜'+i]),
    zoneNames:Array.from({length:6},(_,i)=>['Zone '+i,'區'+i]),
    makeUI:()=>({backdrop:noop,render(s){
      state=s;
      return {models:[],buttons:layouts[s.mode].split(' ').filter(Boolean).map(id=>({id,label:id,x:0,y:0,w:50,h:50}))};
    }})
  };
  env.window=env;const ctx=vm.createContext(env);
  const run=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/'+file+'.js'),'utf8'),ctx,{filename:file+'.js'});
  run('race');
  const tick=(n=1)=>{for(let i=0;i<n;i++){frames++;for(const cb of timers.splice(0))cb(1000*frames/30);}};
  const down=code=>events.keydown({code,preventDefault:noop,target:{tagName:'BODY'}});
  const up=code=>events.keyup({code});
  return {ready:run('main'),find,events,tick,store,played,elements,failDraw:()=>{showError=true;},records:()=>records,down,up,pads,state:()=>state,status:()=>elements.get('status').textContent,
    click(id){const el=find(id);assert.ok(el,'expected action '+id);el.onclick({detail:1});tick(4);},
    press(code){down(code);tick(2);up(code);tick();}
  };
}
test('Selection, keyboard steering, short tuck tap, pause and retry',async()=>{
  const h=harness(false);await h.ready;h.tick();
  h.click('help');h.click('back');
  const initial=h.status();
  h.click('turtle4');assert.notEqual(h.status(),initial);
  h.click('next');assert.equal(h.status(),initial);
  h.click('dot3');assert.equal(h.state().id,3);
  h.press('Digit3');h.press('Enter');h.tick(100);
  const r=h.state().race,p=r.player;
  assert.equal(h.status(),'Go!');
  assert.equal(p.id,2);
  assert.equal(h.records(),Math.round(r.time*60));
  h.down('KeyW');h.down('KeyA');h.tick(13);
  h.up('KeyA');assert.ok(p.x<0&&p.d>0);
  assert.equal(p.mode,'slide');
  h.down('KeyX');h.up('KeyX');h.tick(2);assert.ok(p.tuck>0);
  h.press('Escape');const t=r.time;h.tick(32);
  assert.equal(r.time,t);assert.equal(h.status(),'Paused');
  h.click('resume');h.tick(30);assert.equal(p.mode,'run');
  h.press('KeyP');h.click('restart');
  assert.notEqual(h.state().race,r);assert.equal(h.state().race.time,0);
  h.click('pause');h.click('home');assert.ok(h.find('race'));
});

test('Standard gamepad selector, start, analog steering, slide, tuck and pause',async()=>{
  const h=harness(false);await h.ready;h.tick();
  const g={mapping:'standard',axes:[0],buttons:Array.from({length:16},()=>({pressed:false}))};
  h.pads.push(g);
  const press=i=>{g.buttons[i].pressed=true;h.tick();g.buttons[i].pressed=false;h.tick();};
  press(2);assert.equal(h.state().mode,'help');
  press(2);assert.equal(h.state().mode,'select');
  press(5);assert.notEqual(h.state().id,0);
  press(4);assert.equal(h.state().id,0);
  g.buttons[0].pressed=true;h.tick(104);
  assert.equal(h.state().mode,'race');
  const p=h.state().race.player;
  assert.equal(p.tuck,0);
  g.buttons[0].pressed=false;
  g.buttons[7].pressed=true;g.axes[0]=.57;h.tick(10);
  assert.ok(p.x>0&&p.vx<6&&p.v>0);
  assert.equal(p.mode,'slide');
  press(0);assert.ok(p.tuck>0);
  press(9);assert.equal(h.state().mode,'pause');
  press(0);assert.equal(h.state().mode,'race');
  press(9);assert.equal(h.state().mode,'pause');
  press(2);assert.equal(h.state().mode,'help');
  press(2);assert.equal(h.state().mode,'pause');
  press(1);assert.equal(h.state().mode,'select');
  g.axes[0]=0;g.buttons[7].pressed=false;
  press(3);assert.equal(h.state().calm,true);
  press(0);h.tick(100);
  h.state().race.time=h.state().race.limit-.03;
  h.tick(3);assert.equal(h.state().mode,'results');
  press(0);h.tick(102);assert.equal(h.state().mode,'race');
  press(1);assert.equal(h.state().mode,'race');
});

test('Portrait multi-touch, persisted language and sound, pointer cancellation and focus loss',async()=>{
  const h=harness(true);await h.ready;h.tick();
  assert.equal(h.state().touch,true);
  h.click('lang');h.click('mute');
  assert.equal(h.store.get('waves4.zh'),'true');
  assert.equal(h.store.get('waves4.muted'),'true');
  h.click('turtle4');h.click('race');h.tick(102);
  const p=h.state().race.player;assert.equal(p.id,4);assert.ok(p.d>0);
  const touch=(id,pointerId)=>h.find(id).onpointerdown({pointerId,preventDefault:noop});
  touch('left',1);touch('slide',2);
  h.tick(6);assert.ok(p.x<-.5&&p.sliding);
  h.events.pointercancel({pointerId:1});h.events.pointerup({pointerId:2});
  h.tick(5);assert.ok(!p.sliding);
  touch('tuck',3);h.tick(3);assert.ok(p.tuck>0);
  h.events.pointerup({pointerId:3});h.tick(2);
  h.events.blur();h.tick(2);assert.ok(h.find('resume'));
  h.click('home');h.click('turtle0');h.click('race');h.tick(100);
  assert.equal(h.state().race.player.id,0);
});

test('Swipe, inspect, full auto-forward race, best time persistence, dawn and retry',async()=>{
  const h=harness(false);await h.ready;h.tick();
  h.events.pointerdown({target:h.find('turtle0'),clientX:120,pointerId:1});
  h.events.pointermove({clientX:260,pointerId:1});h.events.pointerup({type:'pointerup',clientX:260,pointerId:1});
  assert.ok(h.state().turn>1);
  h.events.pointerdown({target:h.find('turtle1'),clientX:620,pointerId:2});
  h.events.pointerup({type:'pointerup',clientX:420,pointerId:2});
  assert.equal(h.state().id,1);
  h.click('race');h.tick(32);h.down('Space');h.tick(2710);h.up('Space');
  assert.equal(h.state().mode,'results');assert.equal(h.state().race.status,'finish');
  const best=+h.store.get('waves4.best');assert.ok(best>50&&best<=85);
  h.click('restart');h.tick(100);
  h.state().race.time=h.state().race.limit-.03;h.tick(4);
  assert.equal(h.state().race.status,'dawn');assert.equal(+h.store.get('waves4.best'),best);
  h.click('home');assert.equal(h.state().mode,'select');
});

test('Reduced motion preference and countdown pause survive a visit to help',async()=>{
  const h=harness(false);await h.ready;h.tick();
  h.press('KeyC');
  assert.equal(h.store.get('waves4.calm'),'true');
  h.click('race');h.tick(19);
  h.press('Escape');assert.equal(h.state().mode,'pause');
  const left=h.state().count;
  h.click('help');h.tick(90);h.click('back');
  assert.equal(h.state().mode,'pause');assert.equal(h.state().count,left);
  assert.equal(h.find('calm').attrs['aria-pressed'],'true');
  h.click('calm');assert.equal(h.store.get('waves4.calm'),'false');
  h.click('resume');assert.equal(h.state().mode,'countdown');
  h.tick(100);assert.equal(h.state().mode,'race');
});

test('Rendering failure displays a readable fallback and stops the clock',async()=>{
  const h=harness(false);await h.ready;h.tick();
  h.click('race');h.tick(100);h.failDraw();h.tick();
  const t=h.state().race.time,boot=h.elements.get('boot');
  assert.equal(boot.hidden,false);
  assert.match(boot.textContent,/WebGL/);
  h.tick(30);assert.equal(h.state().race.time,t);
});
