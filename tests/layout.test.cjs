'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
const R=require('../src/race.js');
require('../src/interface.js');
const noop=()=>{};
const labels=[];
const painter=new Proxy({
  measureText:()=>({width:12}),fillText(v,x,y){labels.push(String(v));},
  createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),
  scale(x,y){assert.ok(Number.isFinite(x)&&Number.isFinite(y),'all HUD scales are finite');}
},{get:(o,k)=>o[k]||noop});
global.document={createElement:()=>({getContext:()=>painter})};
test('touch and keyboard overlays fit and each control has a unique target',()=>{
  const race=new R.Race(0);race.time=9.5;race.player.rank=3;
  for(const [width,height] of [[320,568],[390,844],[820,1180],[768,768],[844,390],[1024,768],[1366,768],[2560,1080]]){
    const ui=makeUI({width,height,getContext:()=>painter},{},{width:860,height:367});
    for(const zh of [false,true])for(const mode of ['select','help','countdown','race','pause','results']){
      labels.length=0;
      const {buttons,models}=ui.render({mode,race,zh,id:0,turn:0,t:2,held:{},count:2,touch:true,canFull:true},width,height);
      const check=width+'×'+height+' '+mode;
      assert.equal(buttons.length,new Set(buttons.map(b=>b.id)).size,check);
      for(const a of buttons){
        assert.ok(a.x>=-.01&&a.y>=-.01&&a.x+a.w<=width+.01&&a.y+a.h<=height+.01,check+' '+JSON.stringify(a));
        for(const b of buttons){
          if(a===b)continue;
          const x=a.x+a.w/2,y=a.y+a.h/2;
          assert.ok(x<=b.x||x>=b.x+b.w||y<=b.y||y>=b.y+b.h,check+' '+a.id+' overlaps '+b.id);
        }
      }
      if(mode==='select')assert.equal(models.find(m=>m.main).id,0);
      if(mode==='race'){
        assert.ok(labels.includes('3')&&labels.includes('01:16'),check+' rank and time');
        assert.ok(buttons.some(b=>b.id==='tuck'));
      }
    }
  }
});
