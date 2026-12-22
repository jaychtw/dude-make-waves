// Night beach. Lighting and footing are sampled in world space so each
// ridge stays still under the paddles when the camera banks.
(function(){
'use strict';
const T=THREE,R=WavesRace,{sin,cos,PI,min,max,abs}=Math;
function noise(){
  // One repeatable tile. R stores strata, G a finer grain, B an independent scatter.
  const n=512, a=new Uint8Array(n*n*4);
  let seed=283728;
  const rand=()=>((seed=Math.imul(seed,16807)>>>0) / 4294967296);
  const octaves=[];
  for(let f=4;f<=256;f*=2){
    const grid=Float32Array.from({length:f*f},rand);
    const get=(u,v)=>grid[(v%f)*f+(u%f)];
    octaves.push((x,y)=>{
      const t=x/n*f,b=y/n*f,u=t|0,v=b|0;
      let l=t-u,r=b-v;l*=l*(3-2*l);r*=r*(3-2*r);
      return (get(u,v)*(1-l)+get(u+1,v)*l)*(1-r)+(get(u,v+1)*(1-l)+get(u+1,v+1)*l)*r;
    });
  }
  for(let x=0;x<n;x++)for(let y=0;y<n;y++){
    let i=(y*n+x)*4,v=0,g=0;
    for(let k=0;k<7;k++){let w=octaves[k](x,y);v+=w*[.28,.225,.166,.12,.09,.07,.049][k];if(k>3)g+=w/3;}
    a[i]=v*255;a[i+1]=g*255;a[i+2]=rand()*255;a[i+3]=255;
  }
  const m=new T.DataTexture(a,n,n);m.wrapS=m.wrapT=T.RepeatWrapping;
  m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;m.anisotropy=4;m.needsUpdate=true;return m;
}
function makeShore(scene,image){
  const sky=new T.Texture(image);sky.needsUpdate=true;sky.minFilter=T.LinearFilter;sky.generateMipmaps=false;
  const uniforms={map:{value:sky},grain:{value:noise()},time:{value:0},aspect:{value:1},heading:{value:0},dawn:{value:0},band:{value:.21},player:{value:new T.Vector2()},flare:{value:0},lureA:{value:new T.Vector3()},lureB:{value:new T.Vector3()}};
  // The ocean horizon is deliberately compressed, keeping the moon above
  // the ground plane as the chase camera follows successive drops.
  const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,depthTest:false,uniforms,
    vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:`varying vec2 q;
    uniform sampler2D map;uniform float time,band,aspect,heading,dawn;
    void main(){
      float x=q.x-.5+heading;
      float y=q.y-1.+band;
      float u=clamp(x*aspect*1.19,-.177,.177);
      float rem=x-u/max(1.19*aspect,.01);u+=.323*rem/sqrt(rem*rem+.102);
      float v=.325+y*(y>0.?2.13:2.53);
      float water=1.-smoothstep(.312,.325,v);
      vec2 uv=vec2(.5+u,v < .022 ? .022+(.022-v)*.68:v);
      uv.x+=water*.003*sin(time*1.8+v*189.);
      uv.y+=water*.0045*sin(time*1.5+x*18.+v*38.);
      vec3 c=texture2D(map,uv).rgb;
      c+=vec3(.49,.32,.14)*dawn*exp(-abs(y)*5.);
      gl_FragColor=vec4(c,1.);
    }`
  }));
  backdrop.frustumCulled=false;backdrop.renderOrder=-1000;scene.add(backdrop);
  const mat=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:true,
    vertexShader:`varying vec3 P;varying float dist;varying vec2 N;uniform float time;
      void main(){
        P=position; N=normal.xy;
        float x=P.x,d=-P.z;
        float wave=sin(.82*d+time*2.+sin(x*.5)*.43)+.39*sin(2.45*d+time*3.6+x*.95)+.26*sin(.47*d+x*1.67+time*2.8);
        P.y+=smoothstep(674.,694.,d)*(.105*wave);
        dist=-P.z+cameraPosition.z;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`varying vec3 P; varying float dist; varying vec2 N;
    uniform sampler2D grain;uniform float time,dawn,flare;
    uniform vec2 player;uniform vec3 lureA,lureB;
    float sat(float n){return clamp(n,0.,1.);}
    float lamp(vec2 p,vec3 torch){float d=length(p-torch.xy);return torch.z*(1.-smoothstep(0.,9.,d))*(.4+1.3*exp(-d*.5));}
    void main(){
      vec2 p=vec2(P.x,-P.z);
      float x=p.x,d=p.y;
      vec3 coarse=texture2D(grain,p*.027).rgb;
      vec3 medium=texture2D(grain,p*.115).rgb-.5;
      vec3 fine=texture2D(grain,p*.312).rgb-.5;
      float angle=(x-cameraPosition.x)/max(dist,1.);
      float wide=coarse.r-.5;
      float rip=sin(d*5.35+1.8*sin(.85*x+d*.32)+.64*x+wide*27.+medium.x*2.);
      float sparkle=pow(sat(.52+fine.b+.23*fine.g),11.);
      float sand=wide*.26+medium.r*.19+medium.g*.08+fine.g*.17+fine.b*.19;
      sand+=rip*(.024+wide*.08)+.17*sparkle;
      // Wind-combed sand, amber fill and scattered flakes of mica.
      float across=1.-smoothstep(11.,23.,abs(x)+wide*5.);
      float light=sat(.30+1.74*N.y-1.2*N.x+wide*.7+.21*cos(x*.28+.1*d)+.08*across);
      vec3 color=mix(vec3(.245,.282,.375),vec3(.81,.736,.624),light)+sand;
      float streak=exp(-abs(angle)*6.);
      color+=vec3(.145,.17,.215)*streak*smoothstep(3.,44.,dist);
      color*=.72+.28*across;
      color+=vec3(.116,.076,.042)*exp(-.058*dot(p-player,p-player));
      float lp=lamp(p,lureA)+lamp(p,lureB);
      color+=vec3(.49,.16,.016)*lp;
      // Broken specular lobe. Wet sand keeps the same grain, but darkens and shines.
      float wet=smoothstep(501.,549.,d+wide*30.);
      if(wet>0.){
        vec3 tide=texture2D(grain,vec2(x*.043,d*.38+time*.017)).rgb-.5;
        float shine=sat((streak*.89+.27+tide.x*1.7+medium.g*.66+fine.b*.23));
        vec3 slick=mix(vec3(.24,.267,.354),vec3(.53,.51,.477),coarse.r)+sand*.49;
        slick+=vec3(.65,.81,.97)*(pow(shine,4.)*(.32+.68*streak)+.15*shine);
        color=mix(color,slick,wet);
      }
      // Travelling swash edge, noisy whitewater and deepening blue.
      float coast=d-677.+sin(x*.54+time*.45)*.83+sin(time*1.65+x*.12)*2.8+medium.x*3.+fine.y*.65;
      if(coast> -4.){
        vec3 r=texture2D(grain,vec2(.063*x,.143*d+time*.083)).rgb-.5;
        vec3 m=texture2D(grain,vec2(x*.094-time*.025,d*.62+time*.155)).rgb-.5;
        float crest=sin(d*.82+time*2.+sin(x*.5)*.43+r.x*.7);
        float crossChop=texture2D(grain,vec2(.076*x-.095*d,.289*d+time*.17)).g-.5;
        float chop=.265*crest+1.42*m.x+1.10*r.x+.45*medium.g+.16*fine.g+.52*crossChop;
        float spec=pow(sat(.71*streak+.24+chop*.69),6.);
        vec3 water=mix(vec3(.026,.17,.31),vec3(.035,.67,.725),sat(.365+chop*.46+r.x+.185*crest));
        water+=vec3(.76,.93,1.)*(spec*(.27+streak*.84)+.16*streak+.06*fine.g);
        float foam=smoothstep(.615,1.067,crest*.43+chop*.44+r.y*.49+medium.r*.7+.15*fine.b);
        float edge=(1.-smoothstep(0.,3.6,abs(coast-1.1)))*(.95+.56*r.g);
        foam=max(foam,sat(edge+.085*chop));
        color=mix(color,mix(water,vec3(.87,.97,1.)+.19*fine.g,foam),smoothstep(-1.,.26,coast));
        color+=.08*exp(-abs(coast+1.));
      }
      float finish=abs(d-784.);
      if(finish<1.)color=mix(color,vec3(1.,.84,.34),1.-smoothstep(.08,.24,finish));
      color+=dawn*vec3(.18,.075,.013);
      float shade=1.-.145*smoothstep(.42,1.51,abs(angle));
      color*=shade;
      float haze=smoothstep(24.,80.,dist);
      color=mix(color,vec3(.5,.678,.798),.63*haze);
      gl_FragColor=vec4(color,1.-smoothstep(69.,82.,dist));
    }`
  });
  // The sand must draw before other geometry, even though its far edge feathers.
  mat.transparent=false;
  mat.blending=T.CustomBlending;mat.blendSrc=T.SrcAlphaFactor;mat.blendDst=T.OneMinusSrcAlphaFactor;mat.blendSrcAlpha=T.OneFactor;mat.blendDstAlpha=T.OneMinusSrcAlphaFactor;
  let pieces=[];
  for(let i=-1;i<30;i++){
    const start=i*32,geo=new T.PlaneGeometry(112,32,96,56);
    const a=geo.attributes.position,n=geo.attributes.normal;
    for(let j=0;j<a.count;j++){
      let x=a.getX(j),d=start+16+a.getY(j);
      // Extra tessellation at the playable centreline.
      x*=.59+.41*abs(x)/56;
      const dune=max(0,abs(x)-17);
      const mound=dune*(.088+.039*sin(d*.19+x*.35)+.019*cos(d*.62)) * min(1,max(0,(590-d)/90));
      a.setXYZ(j,x,R.height(x,d)+mound,-d);
      n.setXYZ(j,R.height(x+.5,d)-R.height(x-.5,d),R.slope(x,d),0);
    }
    const mesh=new T.Mesh(geo,mat);mesh.renderOrder=-990;mesh.frustumCulled=false;scene.add(mesh);pieces.push({mesh,start});
  }
  return (s,heading,aspect,band)=>{
    let r=s.race,p=r.player;
    for(const a of pieces)a.mesh.visible=a.start<p.d+82&&a.start+32>p.d-12;
    uniforms.time.value=s.t;uniforms.player.value.set(p.x,p.d);uniforms.heading.value=heading;uniforms.aspect.value=aspect;
    uniforms.band.value=band;uniforms.dawn.value=Math.max(0,1-(r.limit-r.time)/20);
    const f=r.hazards.filter(o=>o.type==='torch'&&o.d-p.d>-15&&o.d-p.d<38);
    for(let i=0;i<2;i++){const o=f[i];(i?uniforms.lureB:uniforms.lureA).value.set(o?.x||0,o?.d||0,o?.range?(.89+.06*sin(s.t*16)):0);}
  };
}
window.makeShore=makeShore;
})();
