'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const game=pathToFileURL(path.resolve(__dirname,'../Dude-Make-Waves.html')).href;

async function smoke(browser,touch){
  const viewport=touch?{width:390,height:844}:{width:960,height:540};
  const page=await browser.newPage({viewport,hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  const errors=[];
  const error=text=>{errors.push(text);console.error(text);};
  page.on('pageerror',e=>error(e.stack||e.message));
  page.on('console',msg=>{
    if(msg.type()==='error'||/shader error|webgl: invalid_|context lost/i.test(msg.text()))error(msg.text());
  });
  page.setDefaultTimeout(120000);
  const button=id=>page.locator('#act-'+id);
  const press=id=>touch?button(id).tap():button(id).click();
  try{
    await page.goto(game);
    await button('race').waitFor();
    const renderer=await page.locator('#world').evaluate(canvas=>{
      const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
      if(!gl||gl.isContextLost())throw new Error('No live WebGL context');
      const info=gl.getExtension('WEBGL_debug_renderer_info');
      return gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
    });
    console.log(viewport,renderer);
    const status=page.locator('#status');
    const initial=await status.textContent();
    await press('turtle4');
    assert.notEqual(await status.textContent(),initial,'direct selection should change the turtle');
    await press('next');
    assert.equal(await status.textContent(),initial,'next should wrap from the last turtle to the first');
    await press('lang');
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hant');
    await press('lang');
    await press('help');await press('back');
    await press('race');
    await button('pause').waitFor();
    // The game's clock caps elapsed time per frame on slow software renderers.
    // Observe the actual race start rather than sleeping for three wall seconds.
    await page.waitForFunction(()=>document.getElementById('status').textContent==='Go!'||document.getElementById('status').textContent.startsWith('PEARL'));
    if(touch){
      for(const id of ['left','right','slide','tuck']){
        const box=await button(id).boundingBox();
        assert.ok(box&&box.width>0&&box.height>0&&box.x>=-1&&box.y>=-1&&
          box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1,id+' outside portrait viewport');
      }
      await press('tuck');
    }else{await page.keyboard.down('ArrowUp');await page.keyboard.press('ArrowDown');}
    await press('pause');
    await button('resume').waitFor();
    assert.equal(await status.textContent(),'Paused');
    await press('resume');await button('pause').waitFor();await press('pause');
    if(!touch){
      // Keep the actual 60 Hz collision and actor updates, but sample the display
      // less frequently on software GL. Never change the shipping game clock.
      await page.evaluate(()=>{
        const step=WavesRace.Race.prototype.step;
        let clock=-1;
        window.passedZones=[];
        WavesRace.Race.prototype.step=function(h,input){
          const frame=performance.now();
          if(frame-clock>20){
            clock=frame;
            step.call(this,2.25,{...input,slide:true});
            window.passedZones.push(this.zone);
          }else step.call(this,h,input);
        };
      });
      await press('resume');
      // Pause has its own restart action. Wait for the finish announcement
      // before inspecting the results screen and its Race Again action.
      await page.waitForFunction(()=>/^(Place |Dawn\.)/.test(document.getElementById('status').textContent));
      await button('restart').waitFor();
      const phases=await page.evaluate(()=>[...new Set(window.passedZones)]);
      assert.deepEqual(phases,[0,1,2,3,4]);
      assert.match(await status.textContent(),/^Place /);
      console.log('Accelerated simulation reached open water and results');
      await press('restart');await button('pause').waitFor();await press('pause');
    }
    await press('home');await button('race').waitFor();
    assert.deepEqual(errors,[]);
    console.log('Selection, race start, tuck and pause passed');
  }finally{await page.close();}
}

(async()=>{
  const browser=await chromium.launch({
    channel:'chrome',headless:true,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
  });
  try{await smoke(browser,false);await smoke(browser,true);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
