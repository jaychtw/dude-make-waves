// A meter-based, deterministic race. The beach runs along world -Z.
// Rendering, input devices, the pre-race countdown and pause live outside.
(function (root) {
  'use strict';
  const finish=784, surf=680, wet=520, limit=85, edge=16;
  const zones=[0,100,310,wet,surf,finish];
  const stats=[
    {speed:7,slide:8,shell:6,focus:6}, // Green
    {speed:6,slide:9,shell:9,focus:5}, // Leatherback
    {speed:7,slide:7,shell:5,focus:8}, // Hawksbill
    {speed:9,slide:6,shell:5,focus:6}, // Olive Ridley
    {speed:8,slide:7,shell:4,focus:10} // Albino
  ];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const stage=d=>d<100?0:d<310?1:d<wet?2:d<surf?3:4;
  // A continuous profile permits the chase camera, surface normals, effects
  // and physics to use the exact same slopes. The last dune rolls into a flat.
  function height(x,d){
    if(d>=surf)return 0;
    const y=(surf-d)*.010, u=wet-d;
    if(u<=0)return y;
    const phase=.31*Math.sin(x*.146)+.003*x;
    const roll=.86*Math.sin(u*Math.PI/48+phase-2.6)+.065*Math.sin(u*.168+x*.22);
    return y+(.062*u+roll)*smooth(u/36);
  }
  function slope(x,d){return height(x,d-.5)-height(x,d+.5);}
  const shapes={
    // horizontal half width, half depth, and optional influence or patrol radius
    egg:[.74,.7],castle:[2.3,1.6],flip:[1.3,1],torch:[.5,.5,9],
    bucket:[2.35,2.4],wood:[3.3,1.2],crab:[1.1,.8,3.9],
    pearl:[1.15,1.15],jelly:[1.2,1.2,1.6]
  };
  // Pearls trace a quick but exposed line across the sand. There is always
  // another way through. The final 104 m are a swim to the outer break.
  const course=[
    [11,-8,'egg'],[13,9,'egg'],[17,0,'pearl'],[20,-11,'torch'],[22,-7,'flip'],
    [26,5,'wood'],[30,-3,'egg'],[32,12,'egg'],[36,2,'pearl'],[42,-9,'castle'],
    [46,8,'bucket'],[48,-1,'egg'],[54,13,'flip'],[57,5,'pearl'],[63,-6,'egg'],
    [69,3,'egg'],[73,-13,'egg'],[78,-2,'pearl'],[82,10,'castle'],[86,-9,'wood'],
    [92,3,'egg'],[97,-4,'flip'],
    [104,-12,'torch'],[106,1,'pearl'],[110,9,'flip'],[117,-4,'castle'],
    [123,4,'bucket'],[133,12,'torch'],[136,1,'flip'],[137,-14,'flip'],
    [142,7,'pearl'],[148,-8,'castle'],[154,13,'flip'],[160,-2,'pearl'],
    [166,6,'castle'],[178,-10,'torch'],[180,1,'pearl'],[185,-5,'bucket'],
    [186,13,'egg'],[196,6,'flip'],[202,-4,'pearl'],[208,12,'torch'],
    [212,-13,'flip'],[217,-2,'castle'],[224,6,'wood'],[225,6,'pearl'],
    [233,-9,'torch'],[237,11,'egg'],[240,2,'flip'],[245,-4,'pearl'],
    [249,9,'castle'],[255,-13,'flip'],[264,-3,'bucket'],[266,3,'pearl'],
    [274,12,'torch'],[277,-9,'castle'],[288,1,'crab'],[292,9,'pearl'],
    [296,-12,'torch'],[302,-2,'wood'],[310,11,'castle'],
    [319,-8,'crab'],[322,2,'pearl'],[326,9,'crab'],[336,-3,'bucket'],
    [342,9,'wood'],[348,-14,'flip'],[354,1,'crab'],[359,-7,'pearl'],
    [368,11,'torch'],[372,-9,'crab'],[381,4,'wood'],[381,4,'pearl'],
    [392,-5,'castle'],[398,8,'crab'],[401,-12,'bucket'],[410,0,'pearl'],
    [415,-10,'torch'],[420,11,'flip'],[426,-4,'wood'],[430,5,'crab'],
    [438,-3,'pearl'],[445,-11,'crab'],[451,9,'castle'],[457,1,'crab'],
    [464,-6,'pearl'],[472,5,'bucket'],[477,-11,'wood'],[483,-2,'crab'],
    [490,7,'pearl'],[493,12,'crab'],[504,-6,'crab'],[514,1,'pearl'],
    [522,9,'wood'],[531,-11,'crab'],[537,4,'crab'],[544,-4,'pearl'],
    [558,10,'crab'],[568,-3,'wood'],[576,1,'pearl'],[584,-10,'crab'],
    [594,6,'crab'],[602,-3,'pearl'],[613,0,'crab'],[624,11,'crab'],
    [631,6,'pearl'],[639,-10,'crab'],[648,2,'crab'],[662,-4,'pearl'],
    [692,-1,'pearl'],[704,6,'jelly'],[711,-9,'jelly'],[718,1,'jelly'],
    [725,-5,'pearl'],[737,11,'jelly'],[743,-5,'jelly'],[751,3,'pearl'],
    [759,7,'jelly'],[767,-1,'jelly'],[772,-8,'pearl']
  ];
  function makeHazards(seed){
    return course.map(([d,x,type],index)=>{
      const [r,z,range=0]=shapes[type];
      return {index,type,x,d,r,z,range,base:x,side:x>0?1:-1,
        phase:(index*2.4+seed*.781)%(Math.PI*2),angle:0,used:false,mask:0};
    });
  }
  function racer(id,index,seed){
    // The player sits in a pocket. Two staggered fans frame the first pearl.
    const row=Math.floor((index-1)/8),col=(index-1)%8;
    const phase=((index+.125)*3.784+seed*.805)%(Math.PI*2);
    const x=index?(col-3.5)*3.37+(row===1?0:row%2===0 ? .65:-.65)+Math.sin(phase)*.24:0;
    const d=index?[6.5,3.2,-2.9,-6.1][row]+.44*Math.cos(phase):0;
    return {id,index,x,d,v:0,vx:0,steer:0,rank:0,mode:'run',shield:100,charge:0,
      hit:0,boost:0,tuck:0,cool:0,cover:false,pull:0,finish:0,
      helmet:id===0,sliding:false,braced:false,sprint:false,lured:false,
      next:0,phase,lane:x,home:x,think:0,ai:{steer:0,slide:false,tuck:false},
      skill:1-((index*11+seed*7)%31)/30};
  }
  const timers=['hit','boost','tuck','cool'];
  const flights=[23,91,153,234,307,396,441,533,605];
  class Race {
    constructor(id=0,seed=1){
      this.seed=seed>>>0;this.pairs=[];
      this.hazards=makeHazards(this.seed);
      // Four distinct silhouettes flank the selected turtle at the start.
      const grid=[0,1,2,0,3,1,4,3,2,3,0,1,2,3,4,0,1,2,1,4,3,2,0,1,4,0,3,2,4,0,1,4];
      this.racers=grid.map((offset,i)=>racer((id+offset)%5,i,this.seed));
      this.player=this.racers[0];this.events=[];
      this.time=0;this.limit=limit;this.zone=0;this.status='race';
      this.pearls=this.saves=this.hits=this.score=0;
      this.gull=null;this.flight=0;
      this.rank();
    }
    drain(){return this.events.splice(0);}
    rank(){
      for(const a of this.racers){
        let rank=1;
        for(const b of this.racers){
          if(a.finish?(b.finish>0&&(b.finish<a.finish||b.finish===a.finish&&b.index<a.index)):
            (b.d>a.d||b.d===a.d&&b.index<a.index))rank++;
        }
        a.rank=rank;
      }
    }
    animate(){
      for(const o of this.hazards){
        if(o.type==='crab'){
          // Hesitate at the ends of the patrol, then scuttle sideways.
          const t=this.time*(.83+.14*Math.sin(o.index))+o.phase;
          o.x=o.base+o.range*Math.tanh(1.5*Math.sin(t));
        }else if(o.type==='jelly')o.x=o.base+o.range*Math.sin(this.time*.96+o.phase);
      }
    }
    step(dt,input={}){
      while(dt>1e-9&&this.status==='race'){
        const h=Math.min(dt,1/60,this.limit-this.time);
        this.time+=h;dt-=h;this.animate();
        for(const p of this.racers)this.move(p,h,input);
        this.separate();this.air(h);this.rank();
        const p=this.player;
        if(this.zone!==stage(p.d)){
          this.zone=stage(p.d);this.events.push('zone');
          if(this.zone===4)this.events.push('surf');
        }
        if(p.finish){
          this.status='finish';this.time=p.finish;
          this.score+=Math.round(100*(33-p.rank)+25*(this.limit-p.finish)+p.shield*3);
          this.events.push('finish');
        }else if(this.time>=this.limit){this.status='dawn';this.events.push('dawn');}
      }
    }
    // Decisions are sampled at individual reaction intervals. Every rival
    // uses the same slide, stamina, shelter and collision rules as the player.
    cpu(p,h,grade){
      const aim=p.ai,skill=p.skill,t=this.time;
      p.think-=h;
      if(p.think<=0){
        p.think=.37-.18*skill+.06*Math.sin(p.phase+1.8*t);
        const roam=p.home*.58+Math.sin(p.phase+t*.55)*4.8+Math.sin(p.phase*4+t*.19)*3.1;
        let lane=roam*.65+p.x*.35;
        const look=9+skill*9;
        let goal=null;
        for(let k=p.next;k<this.hazards.length;k++){
          const o=this.hazards[k], gap=o.d-p.d;
          if(gap>look)break;
          if(gap<0||o.mask&(1<<p.index))continue;
          const dx=Math.abs(o.x-p.x);
          if(o.type==='pearl'&&dx<1.7+skill*3){
            goal=o;break;
          }
          if((o.type==='bucket'||o.type==='wood')&&this.gull?.target===p.index&&dx<6){
            goal=o;break;
          }
        }
        if(goal)lane=goal.x;
        aim.tuck=false;
        for(let k=p.next;k<this.hazards.length;k++){
          const o=this.hazards[k], gap=o.d-p.d;
          if(gap>look)break;
          if(gap<-.6||o.mask&(1<<p.index)||o.type==='pearl'||o.type==='bucket'||o.type==='wood')continue;
          if(o.type==='crab'&&p.id===1)continue;
          const wide=o.r+(o.type==='torch'&&p.id!==4?3.2:1.2);
          if(Math.abs(o.x-p.x)>wide+3)continue;
          if(Math.sin(p.phase*71+k*2.5)<-.43-.56*skill)continue;
          if(Math.abs(o.x-lane)<wide||Math.abs(o.x-p.x)<wide){
            const side=Math.abs(o.x)>11?-o.side:p.x>o.x?1:-1;
            lane=o.x+side*wide;
            if(gap<3&&Math.abs(o.x-p.x)<o.r+.45&&skill>.53)aim.tuck=true;
            break;
          }
        }
        if(this.gull?.target===p.index&&this.gull.eta<.58&&this.gull.eta>0&&skill>.38)aim.tuck=true;
        p.lane=clamp(lane,-14,14);
        const anticipation=.013*Math.sin(t+p.phase*5);
        aim.slide=p.d>=surf?(p.sprint?p.charge>2:p.charge>43):
          p.d>=wet||grade>.128-.055*skill+anticipation;
        if(Math.cos(.65*t+p.phase*2)>.4+.48*skill)aim.slide=false;
      }
      aim.steer=clamp((p.lane-p.x)*.57,-.9,.9);
      return aim;
    }
    // A visible warm halo reaches to nine metres. The force starts one metre
    // inside that edge so there is a warning on approach even without the HUD.
    attraction(p){
      if(p.id===4||p.tuck||p.d>440)return 0;
      const susceptibility=(10-stats[p.id].focus)*.25;
      for(let k=p.next;k<this.hazards.length;k++){
        const o=this.hazards[k],dd=o.d-p.d;
        if(dd>9)break;
        if(o.type!=='torch'||dd< -9)continue;
        const dx=o.x-p.x, r=Math.sqrt(dd*dd+dx*dx);
        if(r<8)return clamp(susceptibility*smooth((8-r)/5)*dx/Math.max(r,.4),-1,1);
      }
      return 0;
    }
    move(p,h,input){
      if(p.finish){p.d+=h*9;return;}
      const me=!p.index, stat=stats[p.id], sea=p.d>=surf, slick=p.d>=wet&&!sea;
      const grade=sea||slick?0:slope(p.x,p.d);
      for(const timer of timers)p[timer]=Math.max(0,p[timer]-h);
      while(p.next<this.hazards.length&&this.hazards[p.next].d<p.d-10)p.next++;
      const c=me?input:this.cpu(p,h,grade);
      if(c.tuck&&!p.braced&&!p.cool&&!p.hit&&p.shield>=20){
        p.tuck=.84;p.cool=2;p.shield-=20;
        if(me)this.events.push('tuck');
      }
      p.braced=!!c.tuck;
      if(!p.cool&&!p.hit)p.shield=Math.min(100,p.shield+h*(4+.48*stat.shell));
      const slid=p.sliding;
      p.sliding=!!c.slide&&!p.tuck&&!p.hit&&!sea;
      if(sea){
        if(p.mode!=='swim'&&p.d-h*p.v<surf+.02)p.charge=Math.max(p.charge,65);
        p.sprint=!!c.slide&&!p.tuck&&!p.hit&&p.charge>0;
        if(p.sprint)p.charge=Math.max(0,p.charge-25*h);
        else if(!c.slide)p.charge=Math.min(100,p.charge+23*h);
      }else if(p.sliding){
        if(!slid&&me)this.events.push('slide');
        p.charge=clamp(p.charge+h*(slick?29:clamp((grade-.045)*380,-10,36)),0,100);
      }else if(slid&&!p.hit&&!p.tuck&&p.charge>=25){
        p.boost=Math.max(p.boost,.4+.018*p.charge);
        p.charge=0;
        if(me)this.events.push('burst');
      }else if(!p.tuck)p.charge=Math.max(0,p.charge-4*h);
      p.mode=p.tuck?'tuck':sea?'swim':p.sliding?'slide':'run';
      p.pull=this.attraction(p);
      if(me&&Math.abs(p.pull)>.16&&!p.lured){p.lured=true;this.events.push('pull');}
      if(!p.pull)p.lured=false;
      p.steer=clamp(c.steer||0,-1,1);
      const steering=(p.id===2?11.9:p.id===3?10.6:9.7)+(stat.focus-7)*.14;
      const grip=p.tuck ? .12:p.sliding ? .82:p.hit ? .57:1;
      const desiredX=steering*(p.steer*grip+p.pull*.72);
      const response=p.hit>0?4:p.sliding?(p.id===2?8.6:5.5):p.id===2?17:12;
      p.vx+=(desiredX-p.vx)*(1-Math.exp(-h*response));
      p.x=clamp(p.x+p.vx*h,-edge,edge);
      if(Math.abs(p.x)>=edge)p.vx=0;
      // Sand moves beneath the belly only at speed. A downhill slide banks
      // energy for the next flat; slick sand lets even a short slide charge.
      let speed=9.8+.34*(stat.speed-7)+grade*5;
      if(sea)speed=9.9+.16*(stat.speed-7)+(p.sprint?4.45:0);
      else if(p.sliding){
        speed=slick?14.15+.27*(stat.slide-7):
          7.2+.42*(stat.slide-7)+6.2*smooth((grade-.025)/.084);
      }
      if(p.boost)speed+=me?2.95:2.1;
      if(p.tuck)speed=clamp(p.v-.12,7.6,15.5);
      if(p.hit)speed*=.51;
      speed-=.23*Math.abs(p.steer)+(sea?0:2.5*smooth((Math.abs(p.x)-13.4)/2.6));
      if(!me){
        const gap=this.player.d-p.d;
        const phase=this.time*.75+p.phase;
        const pace=1-smooth((p.d-540)/156);
        const desiredGap=13*(1-p.skill)-4*p.skill+5*Math.cos(phase*.68);
        const pull=clamp((gap-desiredGap)*.18,-3.5,3.75);
        speed+=-1.25+.59*p.skill+.58*Math.sin(phase)+pace*pull;
      }
      // Brief impacts hurt. Recovery is quick enough for a bad start to
      // remain playable; wedging against a barrier cannot end a run.
      const acceleration=p.boost?21:p.v<6?14:9.6;
      p.v+=clamp(Math.max(speed,2.5)-p.v,-h*(p.hit?19:p.sliding?5.6:10),h*acceleration);
      p.d+=p.v*h;
      this.contact(p);
      if(p.d>=finish)p.finish=this.time-(p.d-finish)/Math.max(1,p.v);
    }
    hit(p,type,side){
      const me=!p.index, stat=stats[p.id];
      if(p.hit)return;
      if(p.tuck||(type==='crab'&&p.id===1)){
        p.boost=Math.max(p.boost,.88);
        if(me){this.saves++;this.score+=125;this.events.push('deflect');}
        return;
      }
      if(p.helmet&&type!=='gull'){
        p.helmet=false;
        if(me){this.saves++;this.score+=60;this.events.push('helmet');}
        return;
      }
      const hard=type==='gull';
      p.boost=0;p.charge*=.52;
      p.hit=(hard ? .88:.64)-stat.shell*.024;
      p.v*=hard ? .16+.018*stat.shell:.22+.034*stat.shell;
      p.vx=side*(11-.42*stat.shell);
      p.shield=Math.max(0,p.shield-(hard?38:29)+stat.shell*1.4);
      if(me){this.hits++;this.events.push('hit');}
    }
    contact(p){
      const me=!p.index;
      p.cover=false;
      for(let k=p.next;k<this.hazards.length;k++){
        const o=this.hazards[k],dd=o.d-p.d;
        if(dd>3.1)break;
        if(dd< -3.1||o.mask&(1<<p.index))continue;
        const dx=p.x-o.x, dist=Math.abs(dx);
        if(o.type==='bucket'||o.type==='wood'){
          if(Math.abs(dd)<o.z+.3&&dist<o.r-.12)p.cover=true;
          continue;
        }
        if(o.type==='pearl'){
          if(dx*dx+dd*dd>(o.r+.43)**2)continue;
          p.boost=Math.max(p.boost,1.22);p.charge=Math.min(100,p.charge+22);
          p.shield=Math.min(100,p.shield+14);
          if(me){o.used=true;this.pearls++;this.score+=100;this.events.push('pearl');}
        }else{
          if(Math.abs(dd)>o.z+.68||dist>o.r+.44)continue;
          if((dd/(o.z+.68))**2+(dx/(o.r+.44))**2>1)continue;
          const side=dx>=0?1:-1;
          this.hit(p,o.type,side);
          if(o.type==='castle'||o.type==='flip'||o.type==='torch'){
            // Deflect around a solid object. Steer the shell to the nearest
            // shoulder instead of travelling through a sandcastle wall.
            p.wall=o;p.away=side;
          }
        }
        o.mask|=1<<p.index;
      }
      if(p.wall){
        const o=p.wall, t=(o.d-p.d)/(o.z+.68);
        if(t< -1){p.wall=null;return;}
        const minX=(o.r+.44)*Math.sqrt(Math.max(0,1-t*t));
        if((p.x-o.x)*p.away<minX)p.x=clamp(o.x+p.away*minX,-edge,edge);
      }
    }
    separate(){
      // Flippers can brush. Resolve nearby pairs and let a dense
      // group settle for a few additional passes if it meets an edge.
      const pairs=this.pairs;
      let count=0;
      for(let i=0;i<31;i++)for(let j=i+1;j<32;j++){
        const a=this.racers[i], b=this.racers[j], dd=a.d-b.d;
        if(Math.abs(dd)>=1.92||Math.abs(a.x-b.x)>=4.5)continue;
        pairs[count++]=i;pairs[count++]=j;
        pairs[count++]=1.73*Math.sqrt(1-dd*dd/3.6864);
      }
      for(let pass=0;pass<12;pass++){
        let penetration=0;
        for(let k=0;k<count;k+=3){
          const a=this.racers[pairs[k]], b=this.racers[pairs[k+1]], reach=pairs[k+2];
          const dx=a.x-b.x;
          if(Math.abs(dx)>=reach)continue;
          const shift=(dx>=0?1:-1)*(reach-Math.abs(dx));
          penetration=Math.max(penetration,Math.abs(shift));
          const w=pass>1 ? .5:!a.index ? .018:a.wall ? .08:b.wall ? .92:.5;
          const da=clamp(shift*w,-edge-a.x,edge-a.x);
          const db=clamp(da-shift,-edge-b.x,edge-b.x);
          a.x=clamp(a.x+shift+db,-edge,edge);b.x+=db;
        }
        if(penetration<.075)break;
      }
    }
    air(h){
      const p=this.player;
      // Sweeps are triggered by race distance. The closing shadow follows
      // the swimmer until the gull commits to the dive. A late carve works!
      if(!this.gull&&this.flight<flights.length&&p.d>=flights[this.flight]){
        const num=this.flight++, side=num%2?1:-1;
        const target=(num===0||num===3)&&p.id!==4?1+(this.seed+num*9)%23:0;
        this.gull={x:p.x+side*17,d:p.d+15,phase:'sweep',eta:3.3,side,target,saved:false};
      }
      const g=this.gull;
      if(!g)return;
      const a=this.racers[g.target], prev=g.eta;
      g.eta-=h;
      const eta=g.eta;
      if(eta>1.95){
        const t=smooth((3.3-eta)/1.35);
        g.x=a.x+g.side*(17-20*t);g.d=a.d+15-7*t;
      }else if(eta>.4){
        if(g.phase==='sweep'&&!g.target)this.events.push('warning');
        g.phase='lock';
        const t=smooth((1.95-eta)/1.55);
        g.x=a.x-g.side*3*(1-t);g.d=a.d+8+(a.v*.4-8)*t;
      }else if(eta>0){
        g.phase='dive';
        g.d+=(a.d+a.v*eta-g.d)*h*4;
      }else{
        if(prev>0&&!g.saved){
          if(Math.abs(a.x-g.x)>1.62||Math.abs(a.d-g.d)>2.55){
            if(!g.target){this.score+=80;this.events.push('dodge');}
          }else this.hit(a,'gull',-g.side);
        }
        g.phase='leave';g.x-=h*g.side*17;g.d+=h*14;
        if(eta<-.95)this.gull=null;
      }
      if(eta>0&&eta<=1.95&&a.cover&&!g.saved){
        g.saved=true;
        if(!g.target){this.saves++;this.score+=160;this.events.push('cover');}
      }
    }

  }
  const api={finish,surf,wet,edge,limit,zones,stats,stage,height,slope,Race};
  root.WavesRace=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
