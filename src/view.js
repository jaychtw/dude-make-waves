(function(){
'use strict';
const T=THREE,R=WavesRace,{sin,cos,exp,PI,min,max,abs}=Math;
const sat=x=>max(0,min(1,x));
function light(s,menu){
  const sun=new T.DirectionalLight(0xc2efff,menu?1.58:1.32);sun.position.set(.27,.62,-.85);
  const fill=new T.DirectionalLight(0xffe3bf,menu?1.26:.43);fill.position.set(-.54,.71,.64);
  const ambient=new T.HemisphereLight(0xc6e9ff,0xbca189,menu?.97:.55);
  s.add(sun,fill,ambient);
  if(menu){
    const eye=new T.DirectionalLight(0xfff6ef,.42);eye.position.set(.17,.12,1);s.add(eye);
  }
}
function softContact(){
  const el=document.createElement('canvas');el.width=el.height=128;
  const c=el.getContext('2d'),g=c.createRadialGradient(64,64,3,64,64,64);
  for(const [v,a] of [[0,.96],[.32,.87],[.53,.58],[.74,.21],[1,0]])g.addColorStop(v,'rgba(23,12,21,'+a+')');
  c.fillStyle=g;c.fillRect(0,0,128,128);const tx=new T.CanvasTexture(el);tx.encoding=T.sRGBEncoding;
  return tx;
}
window.makeView=function(renderer,sky){
  const menu=new T.Scene(),front=new T.OrthographicCamera(-1,1,1,-1,.01,90);
  light(menu,true);front.position.z=20;
  const contact=softContact();
  function decal(width,length,strength,group){
    const m=new T.Mesh(new T.PlaneGeometry(width,length,4,4),new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false,opacity:strength}));
    m.renderOrder=1;group.add(m);return m;
  }
  const models=R.stats.map((_,id)=>{
    const g=new T.Group(),m=Hatchlings.create(id,2);
    const base=decal(2.55,.70,.72,g),shadow=decal(1.73,.48,.90,g);
    base.position.set(0,0,-1.8);shadow.position.set(0,-.026,-1.7);g.add(m);menu.add(g);
    const fins=Array.from({length:4},(_,j)=>decal(j<2?.78:.69,j<2?.24:.22,.68,g));
    return {m,g,base,shadow,fins};
  });
  function preview(s,w,h,layout){
    renderer.setClearColor(0,0);renderer.clear();
    front.left=-5*w/h;front.right=5*w/h;front.top=5;front.bottom=-5;front.updateProjectionMatrix();
    const t=s.calm?1:s.t;
    for(const {id,x,y,width,main,face} of layout){
      const {m,g,base,shadow,fins}=models[id];
      g.scale.setScalar(width*10/(h*2.18));
      g.position.set((x-w*.5)/h*10,(h*.5-y)/h*10,main?3:0);
      m.rotation.set(.265,PI+face+(main?s.turn:0)+.043*sin(t*1.53+id),0,'XYZ');
      m.position.y=.003;
      const v=main?1:.65;
      m.children[0].material.color.setRGB(v,v*(main?1:1.06),v*(main?1:1.16));
      m.userData.pose(t,{mode:main&&t%5.1<2.35?'cheer':'idle',phase:id*.44});
      base.position.y=.06;
      shadow.position.y=.052;
      const a=m.rotation.y;
      for(let k=0;k<4;k++){
        const fin=fins[k],x=(k%2?1:-1)*(k<2?.724:.464),z=k<2?-.30:.58;
        fin.position.set(x*cos(a)+z*sin(a),-.262*(-x*sin(a)+z*cos(a))+.03,-1.74);
        fin.rotation.z=.25*sin(2*a);
        fin.material.opacity=main&&k===1&&t%5.1<2.35?.17:.67;
      }
    }
    renderer.render(menu,front);
  }
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.085,160);
  light(scene,false);
  scene.fog=new T.Fog(0x8dabcb,25,86);
  let shore,beach,fx,flock;
  const pack=[],pool=new Map();
  function take(id,lod,index){
    const key=lod*1000+id*100+index;
    if(!pool.has(key))pool.set(key,Hatchlings.create(id,lod));
    let a=pool.get(key);a.visible=true;return a;
  }
  let turn=0,zoom=0,sway=0,lag=0;
  function reset(r){
    if(!shore){
      shore=makeShore(scene,sky);
      beach=window.Beach?.create(scene,r);
      fx=window.makeWake?.(scene);flock=window.makeFlock?.(scene);
    }
    fx?.reset();turn=zoom=sway=lag=0;
    for(const {m,shadow} of pack){scene.remove(m);shadow.visible=false;}
    for(const f of r.racers){
      const index=f.index,lod=index?1:2;
      const m=take(f.id,lod,index);scene.add(m);
      const shadow=pack[index]?.shadow||decal(2.18,2.46,.87,scene);shadow.visible=true;
      pack[index]={m,shadow,lod};
    }
  }
  function draw(s,w,h,dt,quality=1){
    const {race:r,calm}=s,p=r.player,x=p.x,d=p.d;
    const t=r.time+3-(s.count||0),a=w/h,portrait=a<1,slim=sat((1.03-a)/.6);
    const y=R.height(x,d),grade=R.slope(x,d),water=sat((d-675)/10);
    const ease=1-exp(-dt*8.8);
    const steer=min(1,max(-1,p.vx*.132));
    zoom+=((calm?0:(p.boost>0?4.25:0)+(p.mode==='slide'?1.6:0))-zoom)*ease;
    turn+=(steer-turn)*ease;
    sway+=((calm?0:-.027*turn)-sway)*ease;
    lag+=((p.hit>0&&!calm?.065:0)-lag)*ease;
    cam.aspect=a;cam.fov=49+18*slim+zoom;cam.updateProjectionMatrix();
    const follow=5.16+1.96*slim+.3*water;
    const lift=2.72+1.66*slim-.5*water;
    const cx=x-.72*turn+.12+lag*sin(t*52);
    cam.position.set(cx,y+lift+lag*cos(t*43),-d+follow);
    const pitch=.201+grade*.54+.124*slim-.016*water;
    const heading=-.16*turn+.02;
    cam.rotation.set(-pitch,heading,sway,'YXZ');cam.updateMatrixWorld();
    shore({race:r,t},-heading/(2*a*Math.tan(cam.fov*PI/360)),a,.219+.034*slim+.028*water);
    beach?.update(r,t,dt);
    for(const f of r.racers){
      const gap=f.d-d,xd=f.x-x,b=pack[f.index],hero=!f.index;
      const near=gap>-(abs(xd)<1.38?1.04:2.30) && gap<67 && (abs(xd)<(gap+follow)*Math.tan(cam.fov*PI/360)*a*1.41+2.6);
      b.m.visible=b.shadow.visible=near;
      if(!near)continue;
      const lod=hero?2:gap>(quality<.8?9:17)?0:1;
      if(lod!==b.lod){scene.remove(b.m);b.m=take(f.id,lod,f.index);scene.add(b.m);b.lod=lod;}
      const {m,shadow}=b;
      const yaw=-Math.atan2(f.vx,max(f.v,6))*.7;
      const lean=min(1,max(-1,f.vx*.13));
      const g=R.slope(f.x,f.d),ground=R.height(f.x,f.d);
      const swim=sat((f.d-675)*.105),bob=.102*sin(f.d*.82+t*2.+sin(f.x*.5)*.43);
      const stunned=min(1,f.hit*3);
      m.position.set(f.x,ground+.008+swim*(bob-.246)+stunned*.105,-f.d);
      m.rotation.set(-g+.053*swim*cos(t*6.7+f.d)+.17*stunned,yaw,-lean*.035+.26*stunned*sin(t*24),'YXZ');
      m.scale.setScalar(hero?1.12:1);
      m.userData.pose(t,{mode:f.v<.1?'idle':f.mode,speed:sat(f.v/16),steer:lean,phase:f.phase,blink:f.hit>.24});
      shadow.position.set(f.x-.055,ground+.052,-f.d+.09);
      const across=R.height(f.x+.5,f.d)-R.height(f.x-.5,f.d);
      shadow.rotation.set(-PI/2-g,across,-yaw,'XYZ');
      shadow.material.opacity=(hero?.93:.82)*(1-.81*swim);
      shadow.scale.setScalar(hero?1.14:.96);
    }
    flock?.(r,t);
    fx?.update(r,t,dt,renderer.domElement.height,s.calm);
    renderer.setClearColor(0x263e59,1);renderer.clear();renderer.render(scene,cam);
  }
  return {preview,reset,draw,record(r){fx?.record(r);},spray(p,n){fx?.burst(p,n);}};
};
})();
