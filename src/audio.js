// Moonlit Shuffle • Jolly Chubby Studio
// Original island groove in A. Four re-entrant uke strings, wood marimba,
// glassy pans, muted electric bass and a percussion section in call-and-response.
// Each line is a bar of 4/4: harmony, then [sixteenth, MIDI note, duration].
(() => {
  'use strict';
  const A  =[45,[69,61,64,69]],  A6=[45,[69,61,66,69]],  AM=[45,[68,61,64,69]];
  const E  =[40,[68,64,68,71]],  E7=[40,[68,62,64,71]],  E9=[40,[68,62,66,71]];
  const D  =[38,[69,62,66,69]],  DM=[38,[69,62,66,73]],  D9=[38,[69,62,64,69]];
  const Fm =[42,[69,61,66,69]],  F7=[42,[70,61,66,76]],  Cm=[37,[68,61,64,71]];
  const Bm =[47,[69,62,66,71]];
  const chart=[
    [A, [0,73,3],[3,76,2],[6,78,3],[10,76,1],[12,73,2],[14,69,2]],
    [Cm,[2,71,4],[7,73,1],[8,71,2],[11,68,4]],
    [DM,[0,69,3],[3,73,2],[6,76,3],[10,74,2],[13,73,2]],
    [E7,[0,71,6],[8,68,3],[12,69,2],[14,71,2]],
    [Fm,[0,73,3],[3,76,2],[6,78,3],[10,81,2],[12,78,2],[14,76,2]],
    [Bm,[0,74,4],[7,71,2],[10,69,2],[12,66,3]],
    [D9,[2,69,3],[5,71,1],[6,73,3],[10,74,2],[13,76,2]],
    [E9,[0,71,4],[6,68,2],[8,66,2],[11,64,3]],
    [Bm,[0,66,3],[3,69,2],[6,71,3],[9,74,2],[12,78,2],[14,76,2]],
    [E7,[0,74,4],[6,71,2],[9,68,4],[14,71,2]],
    [AM,[0,73,2],[3,71,2],[6,69,4],[11,64,2],[14,68,2]],
    [F7,[0,70,3],[3,73,2],[6,76,3],[10,73,3],[14,70,2]],
    [Bm,[0,71,3],[3,74,2],[6,78,6],[12,74,2],[14,73,2]],
    [E, [0,71,3],[4,68,2],[7,71,3],[10,76,2],[13,80,2]],
    [A6,[0,81,3],[3,78,2],[6,76,3],[10,73,3],[14,71,2]],
    [E7,[0,68,5],[8,64,3],[12,69,2],[14,71,2]]
  ];
  const tau=2*Math.PI, ratio=n=>2**(n/12), clamp=x=>Math.max(0,Math.min(1,x||0));
  // Generate our own one-shots. Every wave, instrument and bird is synthesized
  // here once, leaving mixing and playback to the native audio thread.
  function synthesize(ctx) {
    const rate=24000, bank={}, {exp,sin,tanh}=Math;
    let seed=1621;
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    function make(key,seconds,fn,room=0) {
      const b=bank[key]=ctx.createBuffer(1,Math.ceil(rate*seconds),rate);
      const a=b.getChannelData(0);
      let low=0,mid=0,last=0;
      for(let i=0;i<a.length;i++){
        const n=2*rnd()-1;
        low+=.032*(n-low);
        mid+=.31*(n-mid);
        a[i]=fn(i/rate,n,low,mid-low,(n-last)*.5);
        last=n;
      }
      // Short ambient reflection. Decorrelate the early reflections by a few ms.
      if(room) for(const delay of [787,1019,1861,2053]){
        let smooth=0;
        for(let i=delay;i<a.length;i++){
          smooth+=.5*(a[i-delay]-smooth);
          a[i]+=room*smooth;
        }
      }
      for(let i=0;i<192;i++) a[a.length-1-i]*=i/192;
    }
    make('marimba',1.53,(t,n,l,m)=>{
      const p=tau*440*t;
      return (.82*sin(p)*exp(-5.3*t)+.31*sin(4.01*p)*exp(-22*t)+
        (.14*sin(9.26*p)+.48*m)*exp(-103*t))*(1-exp(-1280*t));
    },.105);
    make('uke',1.65,(t,n,l,m,h)=>{
      const p=tau*(440*t+.038*(1-exp(-120*t)))+.009*sin(36*t);
      const pick=(.47*m+.07*h+.15*sin(p*7.15))*exp(-94*t);
      const body=.64*sin(p)+.27*sin(2.001*p)*exp(-1.4*t)+
        (.14*sin(3.004*p)+.16*sin(4.012*p)+.07*sin(6.065*p))*exp(-6.5*t);
      return pick+body*exp(-3.2*t);
    },.098);
    make('pan',1.9,(t,n,l,m)=>{
      const p=tau*(440*t+.066*(1-exp(-47*t)));
      return (.5*sin(p)+.26*sin(1.005*p)+.29*sin(2.007*p)*exp(-2.8*t)+
         (.13*sin(3.02*p)+.14*sin(4.04*p))*exp(-6.3*t)+.24*m*exp(-70*t))*
         exp(-3.37*t)*(1-exp(-450*t));
    },.125);
    make('glass',2.04,t=>{
      const p=tau*440*t;
      return (.46*sin(p)+.34*sin(p*1.004)+.29*sin(p*2.003)*exp(-3*t)+
        .22*sin(p*4.93)*exp(-7*t))*exp(-2.3*t);
    },.114);
    make('bass',1.12,(t,n,l,m)=>{
      const p=tau*(110*t+.068*(1-exp(-105*t)));
      return tanh(1.25*sin(p)+(.53*sin(2*p)+.31*sin(3*p)+.22*sin(4*p))*exp(-4.1*t)
        +(.13*sin(7*p)+.29*m)*exp(-58*t))*exp(-2.77*t);
    });
    make('kick',.53,(t,n,l,m)=>tanh(1.69*sin(tau*(55*t+2.7*(1-exp(-81*t))))*exp(-12*t))+.6*m*exp(-118*t));
    make('conga',.81,(t,n,l,m)=>{
      const p=tau*(166*t+.92*(1-exp(-49*t)));
      return tanh(.95*sin(p)+.39*sin(1.54*p)*exp(-7*t)+.24*sin(2.13*p)*exp(-12*t))*
        exp(-7.45*t)+(1.3*m+.34*n)*exp(-76*t);
    },.077);
    make('slap',.36,(t,n,l,m,h)=>{
      const pulse=exp(-30*t)+(t>.014 ? .67*exp(-24*(t-.014)):0);
      return (.85*m+.58*h+.18*sin(tau*211*t))*pulse;
    },.09);
    make('block',.32,(t,n,l,m)=>.64*sin(4900*t)*exp(-28*t)+.28*sin(10388*t)*exp(-41*t)+(.36*n+.97*m)*exp(-95*t),.108);
    make('shaker',.19,(t,n,l,m,h)=>(h+.51*m)*exp(-39*Math.abs(t-.012)));
    make('swell',1.26,(t,n,l,m,h)=>(h+.65*m+.16*sin(18175*t)*sin(27118*t))*(.88+.12*sin(47*t))*exp(-3.8*t));
    // Two depths of wind-driven foam. Slow swells are independent of the beat.
    make('break',4.85,(t,n,l,m,h)=>(2*l+.39*m+.072*h)*(.73+.2*sin(1.2955*t)+.057*sin(13*t)+.038*sin(41*t)));
    make('wash',2.76,(t,n,l,m,h)=>(.76*l+.58*m+.11*h)*(.69+.19*sin(28*t+1.2*sin(6*t))+.11*sin(52*t)));
    make('rush',.83,(t,n,l,m,h)=>(2*l+.82*m+.23*h)*sin(t*Math.PI/.83)**2);
    make('splash',1.07,(t,n,l,m,h)=>(1.61*l+.98*m+.39*h)*(.86+.13*sin(67*t)+.13*sin(152*t))*
      (1-exp(-113*t))*exp(-4.21*t)+.28*sin(tau*(72*t+2.46*(1-exp(-50*t))))*exp(-18*t));
    make('plip',.23,(t,n,l,m)=>.72*sin(tau*(412*t+2450*t*t))*exp(-35*t)+.34*m*exp(-57*t),.09);
    make('sand',2.07,(t,n,l,m,h)=>.7*l+.43*m+.096*h);
    const grains=bank.sand.getChannelData(0);
    for(let i=0;i<1720;i++){
      const j=Math.floor(rnd()*(grains.length-128)), v=rnd()**2*.64, f=.47+1.6*rnd();
      for(let k=0;k<128;k++)grains[j+k]+=v*sin(f*k)*exp(-.083*k);
    }
    make('scuff',.25,(t,n,l,m,h)=>(1.13*l+.48*m+.16*h)*sin(Math.min(1,t/.23)*Math.PI)**2+
       .21*sin(tau*(83*t+.48*(1-exp(-103*t))))*exp(-39*t));
    let phase=0;
    make('gull',.72,(t,n,l,m)=>{
      // The raspy call climbs sharply, then falls with a quiver.
      phase+=tau*(670+425*(1-exp(-39*t))-550*t+43*sin(26*t)+18*sin(117*t)+63*l)/rate;
      const cry=.56*sin(phase)+.23*sin(2*phase)+.098*sin(3*phase)+.06*sin(5*phase)+.17*m;
      return cry*(1-exp(-79*t))*exp(-3.4*t)*(.81+.18*sin(48*t))*(1-sin(4.4*t)**12*.69);
    },.069);
    return bank;
  }
  window.makeAudio = function makeAudio(){
    let ctx, bank, master, music, fx, filter, ambience, timer, next=0, cursor=0;
    let mode='select', silent=false, speed=0, stage=0, sliding=false, steer=0, nextStep=0, foot=-1, lastMix=-1;
    const played=Object.create(null);
    const arrangement=m=>m==='race'?'run':(m==='help'||m==='select')?'nest':'';
    function gain(out,v){
      const g=ctx.createGain();
      g.gain.value=v;
      g.connect(out);
      return g;
    }
    function pan(src,out,value){
      if(!value||!ctx.createStereoPanner) return src.connect(out);
      const s=ctx.createStereoPanner();
      s.pan.value=value;
      src.connect(s); s.connect(out);
    }
    function voice(key,t,v,pitch=1,len=0,side=0,dest=music,endPitch=0){
      const src=ctx.createBufferSource(), amp=gain(dest,0);
      src.buffer=bank[key];
      pan(src,amp,side);
      src.playbackRate.setValueAtTime(pitch,t);
      if(endPitch) src.playbackRate.exponentialRampToValueAtTime(endPitch,t+len);
      amp.gain.setValueAtTime(0,t);
      amp.gain.linearRampToValueAtTime(v,t+(key==='bass'?.005:.0012));
      src.start(t);
      if(len){
        const release=key==='bass'?.048:.092;
        amp.gain.setValueAtTime(v,t+len);
        amp.gain.exponentialRampToValueAtTime(.00001,t+len+release);
        src.stop(t+len+release+.005);
      }
    }
    function loop(key,side,cut){
      const src=ctx.createBufferSource(), g=gain(master,0), lp=ctx.createBiquadFilter();
      src.buffer=bank[key]; src.loop=true;
      lp.frequency.value=cut;
      src.connect(lp); pan(lp,g,side);
      src.start();
      let volume=-1,rate=-1;
      return (vol,hz)=>{
        if(Math.abs(vol-volume)>.001) g.gain.setTargetAtTime(volume=vol,ctx.currentTime,.083);
        if(Math.abs(hz-rate)>.004) src.playbackRate.setTargetAtTime(rate=hz,ctx.currentTime,.11);
      };
    }
    // The menu is the same tune, stripped down to fingerpicking. The rolling
    // eighths on the wet sand then open out into a steel-pan chorus at sea.
    function compose(t,k,step){
      const quiet=arrangement(mode)==='nest', bar=(k>>4)%16,b=k%16;
      const surge=stage>=3, sea=stage===4, flats=stage===2, second=k>=256;
      const [[root,voicing],...melody]=chart[bar];
      const tone=(key,midi,v,len,side=0,delay=0)=>voice(key,t+delay,v,ratio(midi-69),step*len,side);
      const strum=(v,len,reverse=false)=>{
        voicing.forEach((p,i)=>tone('uke',p,v,len,(i-1.5)*.28,.008*(reverse?3-i:i)));
      };
      if(quiet){
        if(!b)tone('bass',root+12,.105,7);
        if(!(b%2)){
          const string=[1,2,0,3,1,2,3,0][b/2];
          tone('uke',voicing[string],b%4 ? .117:.165,4.5,(string-1.5)*.28);
        }
        if(b===6||b===12)tone('glass',voicing[b===6?3:0]+12,.048,5,.44);
      }else{
        const fill=(bar===7||bar===15)&&b>=12;
        if(!b&&bar%4===0)voice('swell',t,.156,.98,0,.36);
        if(b===0||b===6||b===10||b===8&&surge||b===14&&bar%2)
          voice('kick',t,!b ? .34:.26,b?1.09:1);
        if(b===4||b===12){
          voice('slap',t,.245,1.08,0,-.18);
          voice('block',t+.008,.181,.77,0,.13);
        }
        if(b===3||b===8||b===11||b===14||fill){
          voice('conga',t,fill ? .212:b===8 ? .158:.129,fill?1.39-.177*(b-12):b===3||b===11?1.24:.88,.179,b%2 ? .4:-.41);
        }
        if(!(b%2)||surge||b===7||b===13)
          voice('shaker',t,b%2 ? .045:b%4 ? .126:.072,b%2?1.26:.92,0,b%4 ? .46:-.41);
        if(!fill&&(b===0||b===6||b===10||b===14)){
          const n=b===0?root:b===6?root+7:b===10?root+12:chart[(bar+1)%16][0][0]+7;
          voice('bass',t,b ? .226:.304,ratio(n-45),step*(b===0?4.25:b===14?1.44:2.56));
        }
        if(!fill&&(b===2||b===10||b===6||b===15&&bar%2===0))
          strum(b===2 ? .121:b===15 ? .065:.091,b===6?1.86:.99,b===6||b===15);
        if((flats||surge)&&!fill&&(b===1||b===5||b===9||b===13))
          tone('marimba',voicing[b>>2]-12,.099,1.27,b%8===1?-.54:.55);
      }
      for(const [at,pitch,len] of melody){
        if(at!==b)continue;
        const key=quiet?'glass':sea||stage===1||second?'pan':'marimba';
        tone(key,pitch,quiet ? .129:.246,len,-.09);
        if(!quiet){
          tone(key,pitch,.042,len,.54,step*3);
          if(b===0||b===6)tone(sea?'marimba':'uke',pitch-12,.132,len,.38,.011);
        }
      }
    }
    function schedule(){
      const t=ctx.currentTime, step=15/(mode==='race'?[113,118,122,128,132][stage]:77);
      if(next<t) next=t+.007;
      while(next<t+.195){
        compose(next+(cursor%2?step*.082:0),cursor,step);
        next+=step;cursor=(cursor+1)%512;
      }
    }
    function arrange(reset){
      if(reset) cursor=0;
      if(!ctx) return;
      clearInterval(timer);
      if(music) music.gain.setTargetAtTime(0,ctx.currentTime,.052);
      if(!silent&&arrangement(mode)){
        music=gain(filter,mode==='race'?.793:.755);
        next=ctx.currentTime+.019;
        schedule();
        timer=setInterval(schedule,54);
      }
    }
    function mix(force){
      if(!ctx||silent||(!force&&ctx.currentTime-lastMix<.042))return;
      lastMix=ctx.currentTime;
      const run=mode==='race', nest=arrangement(mode)==='nest', wet=stage>=3, sea=stage===4;
      const surf=mode==='pause'?.027:nest ? .119:run ? .062+.032*stage:.093;
      const spray=run&&wet?speed*(sea ? .245:sliding ? .18:.115):0;
      const grit=run&&!wet?speed*(sliding ? .174:.056):0;
      ambience[0](surf,.65);ambience[1](surf*.94,.79);
      ambience[2](grit*(1-.5*steer),.64+.69*speed);
      ambience[3](grit*(1+.5*steer),.82+.59*speed);
      ambience[4](spray*(1-.44*steer),.68+.65*speed);
      ambience[5](spray*(1+.44*steer),.8+.68*speed);
      if(force)filter.frequency.setTargetAtTime(nest?6580:11820,lastMix,.079);
      if(run&&speed>.12&&(!sliding||sea)&&ctx.currentTime>=nextStep){
        foot=-foot;
        voice(wet?'splash':'scuff',lastMix+.003,wet ? .073:.196,(foot>0?1.19:.94)+.14*speed,.192,foot*.45,fx);
        nextStep=lastMix+(sea ? .4:.32)-speed*.135;
      }
    }
    function update(name,velocity=0,zone=0,slide=false,turn=0){
      const old=mode,change=mode!==name||zone!==stage||!!slide!==sliding;
      mode=name;speed=clamp(velocity);stage=Math.max(0,Math.min(4,zone|0));
      sliding=!!slide;steer=Math.max(-1,Math.min(1,turn||0));
      if(arrangement(old)!==arrangement(mode))arrange(old!=='pause'&&mode!=='pause');
      mix(change);
    }
    function mute(value){
      if(silent===!!value) return;
      silent=!!value;
      if(master){
        master.gain.setTargetAtTime(silent?0:.875,ctx.currentTime,.014);
        arrange(false); mix(true);
      }
    }
    function unlock(){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio) return;
      if(ctx){
        if(ctx.state!=='running') ctx.resume().catch(()=>{});
        return;
      }
      try{ ctx=new Audio({latencyHint:'interactive'}); }catch(_){ return; }
      ctx.resume().catch(()=>{});
      const comp=ctx.createDynamicsCompressor(), hp=ctx.createBiquadFilter();
      comp.threshold.value=-12; comp.knee.value=10; comp.ratio.value=4;
      comp.attack.value=.003; comp.release.value=.13;
      comp.connect(ctx.destination);
      hp.type='highpass'; hp.frequency.value=29; hp.connect(comp);
      master=gain(hp,silent?0:.875);
      filter=ctx.createBiquadFilter(); filter.frequency.value=8500; filter.connect(master);
      fx=gain(master,.96);
      bank=synthesize(ctx);
      ambience=[loop('break',-.72,3780),loop('break',.7,3640),
        loop('sand',-.61,5750),loop('sand',.58,6610),loop('wash',-.63,6900),loop('wash',.61,7450)];
      mix(true);arrange(false);
    }
    function play(name){
      if(!ctx||silent)return;
      const t=ctx.currentTime+.006,jitter=.951+Math.random()*.098;
      const cooldown={hit:.15,slide:.41,pull:.6,warning:1.1,burst:.25,zone:.5};
      if(t-(played[name]??-2)<(cooldown[name]||.048))return;
      played[name]=t;
      const s=(key,v,p=1,len=0,side=0,delay=0,end=0)=>voice(key,t+delay,v,p,len,side,fx,end);
      const ring=(notes,v,gap,key='glass')=>notes.forEach((n,i)=>
        s(key,v,ratio(n-69),0,(i-(notes.length-1)*.5)*.16,.008+i*gap));
      const splash=()=>{
        s('splash',.54,.93*jitter);s('splash',.35,1.32*jitter,0,.51,.056);
        for(let i=0;i<6;i++)s('plip',.172-.013*i,.65+2*Math.random(),0,Math.random()-.5,.045*i);
      };
      switch(name){
        case 'change':
          s('block',.23,.85*jitter);s('plip',.212,1.35*jitter,0,0,.033);
          s('marimba',.175,ratio(4),0,0,.048);break;
        case 'start':
          s('conga',.31,.72);ring([69,73,76,81],.237,.082,'pan');break;
        case 'tick':
          s('conga',.31,.72);s('block',.32,1.06);
          s('marimba',.307,1,.167);break;
        case 'go':
          s('kick',.31,.84);s('swell',.213,1.19);
          ring([73,76,81],.218,.077);s('rush',.59,1.87,0,-.37);break;
        case 'pause':case 'resume':
          s('block',.236,name==='pause'?.82:1.13);
          s('plip',.22,name==='pause'?.68:1.3,0,0,.036);break;
        case 'slide':
          s('rush',.37,1.9,.44,.35,0,.87);
          s(stage<3?'sand':'wash',.32,1.72,.32,-.28,0,.69);break;
        case 'burst':
          s('rush',.68,.85,.59,.44,0,2.52);
          s('kick',.227,1.04);s('marimba',.22,.51,.21,-.24,.01,2.28);
          ring([76,81],.139,.084);break;
        case 'tuck':
          s('block',.41,.61);s('conga',.316,.71,.164,.17,.012,.42);break;
        case 'hit':
          s('kick',.45,.83);s('conga',.47,.78*jitter,.19,-.11,0,.48);
          s('slap',.31,.64,0,.28,.021);
          s('bass',.31,1.95,.24,0,0,.55);
          if(stage>=3)s('splash',.49,1.37);
          else s('sand',.35,1.46,.23);
          break;
        case 'deflect':
          s('block',.38,1.18);s('pan',.334,.68,.27,0,0,2.24);
          ring([76,81],.207,.089);break;
        case 'cover':
          s('conga',.244,1.51);ring([69,73,76],.207,.078,'uke');break;
        case 'warning':
          s('gull',.421,.98*jitter,0,-.35);s('gull',.33,1.11*jitter,0,.29,.33);
          s('rush',.53,.69,.7,.38,.11,1.58);break;
        case 'dodge':
          s('rush',.53,2.55,.42,-.52,0,.82);s('gull',.127,.79,0,.58,.11);break;
        case 'helmet':
          s('slap',.36,1.85);s('block',.41,1.63,0,-.28,.019);
          s('block',.19,2.1,0,.52,.093);ring([69,76],.151,.098,'marimba');break;
        case 'pull':
          s('pan',.27,.96,.38,0,0,.54);s('pan',.18,.89,.38,.18,.078,.44);
          s('sand',.27,.89,.42);break;
        case 'pearl':
          s('plip',.21,1.7);ring([81,88],.203,.069);break;
        case 'zone':
          if(stage===4)break;
          ring([69,73,76,78],.174,.075,'marimba');s('swell',.168,1.2);break;
        case 'surf':
          splash();s('rush',.51,.69,.77,-.36,.02,1.78);ring([73,76,78,81],.193,.093);break;
        case 'finish':
          splash();s('swell',.223,.87);s('kick',.26,.83);
          ring([69,73,76,78,76,81],.27,.126,'pan');
          A[1].forEach((n,i)=>s('uke',.18,ratio(n-69),0,(i-1.5)*.31,.635+.01*i));
          s('bass',.3,1,0,0,.638);s('glass',.198,2,0,.17,.646);break;
        case 'dawn':
          ring([76,73,71,69,66],.286,.23,'uke');
          s('break',.195,1.2,1.5,.23,.1);s('pan',.19,ratio(-3),0,0,.935);break;
      }
    }
    return {unlock,mute,play,update};
  };
})();
