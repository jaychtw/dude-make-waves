// The same world-space stroke is cut into dry sand, polished on the
// wet apron and dispersed in water. Fixed-tick sampling preserves turns.
(function(){
'use strict';
const T=THREE,R=WavesRace,{sin,cos,min,max,abs}=Math;
function trails(scene){
  const count=2400,g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(count*18),3),m=new T.BufferAttribute(new Float32Array(count*24),4);
  const uniform={value:0};let cursor=0,size=0;
  const previous=[];
  g.setAttribute('position',p);g.setAttribute('stroke',m);
  const mat=new T.ShaderMaterial({
    vertexShader:`attribute vec4 stroke;varying vec4 mark; varying float d;uniform float t;
      void main(){
        mark=stroke;d=-position.z;
        vec3 pos=position;
        float age=max(0.,t-mark.z);
        float x=pos.x;
        if(d>674.){
          pos.x+=age*mark.x*1.45;
          pos.y+=smoothstep(674.,694.,d)*.105*(sin(.82*d+(t+3.)*2.+sin(x*.5)*.43)+.39*sin(2.45*d+(t+3.)*3.6+x*.95)+.26*sin(.47*d+x*1.67+(t+3.)*2.8))+.042;
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`uniform float t;varying vec4 mark;varying float d;
      void main(){
        float x=mark.x,a=abs(x),age=max(0.,t-mark.z),s=d+mark.y;
        bool mainTurtle=mark.w>=4.;
        float mode=mod(mark.w,4.);
        float opacity=(mainTurtle?.82:.53)*(1.-smoothstep(.34,1.8,age));
        float jitter=.5*sin(s*37.14)+.31*sin(30.*x+s*23.4)+.19*sin(s*10.91);
        float edge=a+.012*jitter;
        float hollow=1.-smoothstep(.34,.48,edge);
        float rim=smoothstep(.44,.51,edge)*(1.-smoothstep(.55,.72,edge));
        vec3 dark=vec3(.115,.074,.085),sun=vec3(1.,.87,.71);
        vec3 col=mix(dark,sun,rim);
        float alpha=hollow*.37+rim*.49;
        if(mode<.5){
          float v=fract(s*.46-(a-.5)*.23+step(x,0.)*.5);
          float fin=length(vec2((v-.5)*4.4,(edge-.55)*4.4));
          alpha=(1.-smoothstep(.65,1.08,fin))*.74;
          col=mix(dark,sun,smoothstep(.42,.68,v));
        }
        if(d>516.||mode>1.5){
          float spread=smoothstep(.0,.42,age);
          float line=abs(edge-.48-spread*.22-.045*jitter);
          float spray=1.-smoothstep(.008,.16+spread*.06,line);
          float wet=smoothstep(516.,530.,d);
          col=mix(col,vec3(.6,1.,1.),wet);
          alpha=mix(alpha,(.07+spray*.82)*(1.-smoothstep(.17,.81,age)),wet);
          if(mode>1.5&&mainTurtle){
            float glow=(1.-smoothstep(.006,.086,abs(edge-.72-age*.52)))*(1.-smoothstep(.0,.48,age));
            col=mix(col,vec3(.38,.98,1.),glow);alpha=max(alpha,glow);
          }
        }
        float rimFade=(1.-smoothstep(.83,1.,a))*smoothstep(0.,.055,age);
        gl_FragColor=vec4(col,alpha*opacity*rimFade);
      }`,uniforms:{t:uniform},transparent:true,side:T.DoubleSide,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2
  });
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=2;scene.add(mesh);
  function record(race){
    for(const f of race.racers){
      if(f.d<race.player.d-8||f.d>race.player.d+52)continue;
      const old=previous[f.index];
      if(old&&f.d-.18-old.d<.33)continue;
      const x=f.x,d=f.d-.18,point={d,x,t:race.time,y:R.height(x,d)+.039};
      previous[f.index]=point;
      if(!old||d-old.d>2||d<=old.d)continue;
      const mode=(f.index?0:4)+(f.mode==='slide'||f.boost>0||f.mode==='swim'?2:f.mode==='tuck'?1:0);
      function vertex(i,pt,side){
        p.setXYZ(cursor*6+i,pt.x+side*1.18,pt.y,-pt.d);
        m.setXYZW(cursor*6+i,side,f.index*.17,pt.t,mode);
      }
      vertex(0,old,-1);vertex(1,old,1);vertex(2,point,1);vertex(3,point,1);vertex(4,point,-1);vertex(5,old,-1);
      size=min(count,size+1);cursor=(cursor+1)%count;
    }
  }
  return {record,update(r){uniform.value=r.time;g.setDrawRange(0,size*6);p.needsUpdate=m.needsUpdate=true;},reset(){size=cursor=previous.length=0;}};
}
window.makeWake=function(scene){
  const paths=trails(scene),n=1250;
  const g=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(n*3),3),meta=new T.BufferAttribute(new Float32Array(n*3),3);
  g.setAttribute('position',xyz);g.setAttribute('particle',meta);
  const pixel={value:720};
  const mat=new T.ShaderMaterial({
    vertexShader:`attribute vec3 particle;uniform float pixel;varying vec2 ink;
      void main(){vec4 pos=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(particle.x*pixel/max(1.,-pos.z),1.,82.);ink=particle.yz;gl_Position=projectionMatrix*pos;}`,
    fragmentShader:`varying vec2 ink;
      void main(){vec2 uv=gl_PointCoord-.5;float k=length(uv);
        if(k>.5)discard;
        vec3 c=ink.y<.5?vec3(.92,.812,.653):ink.y<1.5?vec3(.76,.977,1.):ink.y<2.5?vec3(1.,.856,.35):vec3(.33,.98,1.);
        float a=1.-smoothstep(.12,.49,k);
        if(ink.y<-.5)a=pow(max(0.,1.-k*2.),1.65)*.58;
        else if(ink.y>1.5)a+=max(0.,1.-min(abs(uv.x),abs(uv.y))*19.)*(1.-2.*k);
        gl_FragColor=vec4(c+vec3(.38*(1.-smoothstep(.05,.19,k))),a*ink.x);}`,
    uniforms:{pixel},transparent:true,depthWrite:false});
  const foam=new T.Points(g,mat);foam.frustumCulled=false;foam.renderOrder=6;scene.add(foam);
  const items=[];let seed=777;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function spawn(f,pop=false){
    const sand=f.d<R.wet,jet=f.boost||f.sprint,s=rng()<.5?-1:1,d=f.d-(pop?0:rng()*.68);
    const plump=!pop&&sand&&rng()<.32,kind=pop?2:jet&&rng()<.39?3:plump?-1:sand?0:1;
    const y=R.height(f.x,d)+.11;
    items.push({x:f.x+s*(.34+rng()*.4),d,y,
      vx:(rng()*2.5+(pop?2:f.sliding?1.55:.44))*s,vd:pop?rng()*8-4:rng()*4-2,
      vy:pop?2+rng()*4:plump?.5+rng()*.8:sand?1.1+rng()*1.4:1.2+rng()*2.1,
      a:0,life:pop?.36+rng()*.32:.2+rng()*.21,
      w:pop?.19:plump?.48+rng()*.49:(.016+rng()*.083)*(sand?.75:1),kind});
  }
  const bubble=new T.Mesh(new T.SphereGeometry(1.04,32,24),new T.ShaderMaterial({
    transparent:true,depthWrite:false,vertexShader:`varying float edge;void main(){
       vec4 pos=modelViewMatrix*vec4(position,1.);
       edge=1.-max(0.,dot(normalMatrix*normal,normalize(-pos.xyz)));
       gl_Position=projectionMatrix*pos;}`,
    fragmentShader:`varying float edge;void main(){gl_FragColor=vec4(.35,1.,.9,.074+.94*edge*edge);}`}));
  bubble.renderOrder=4;scene.add(bubble);
  function update(r,t,dt,h,calm){
    pixel.value=h;paths.record(r);paths.update(r);
    const p=r.player;
    bubble.visible=p.tuck>0;bubble.position.set(p.x,R.height(p.x,p.d)+.33,-p.d);bubble.scale.set(1,.84,1);
    if(p.v>1)for(const f of r.racers){
      if(abs(p.d-f.d)>21||abs(p.x-f.x)>13)continue;
      const rate=(f.index?22:165)*(f.sliding||f.mode==='swim'||f.boost?1:.54)*(calm?.36:1);
      for(let k=dt*rate+rng();k>=1;k--)spawn(f);
    }
    let count=0;
    for(let i=items.length-1;i>=0;i--){
      const q=items[i];q.a+=dt;
      if(q.a>q.life||i>=n){items[i]=items[items.length-1];items.pop();continue;}
      const a=q.a,b=a/q.life,yy=q.y+q.vy*a-(q.kind<0?.35:7)*a*a;
      xyz.setXYZ(count,q.x+q.vx*a,yy,-q.d-q.vd*a);
      meta.setXYZ(count++,q.w*(q.kind<0?.6+b:1),1-b*b,q.kind);
    }
    xyz.needsUpdate=meta.needsUpdate=true;g.setDrawRange(0,count);
  }
  return {record:paths.record,update,burst(f,n){for(let i=0;i<n;i++)spawn(f,true);},reset(){paths.reset();items.length=0;}};
};
})();
