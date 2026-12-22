// The wrack line. Local coordinates are metres at hatchling scale, forward = -Z.
// Every rigid part of a model is drawn in one batch; templates share their buffers.
(function(){
'use strict';
const T=THREE, {PI,sin,cos,sqrt,abs,max,min,pow,floor}=Math, TAU=PI*2;
const seed=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
const sat=q=>max(0,min(1,q)),ease=x=>{x=sat(x);return x*x*(3-2*x);};
const palette=new Map();
function rgb(col){
  if(typeof col!=='number')return col;
  if(!palette.has(col))palette.set(col,new T.Color(col).convertSRGBToLinear());
  return palette.get(col);
}
function paint(n,draw){
  const c=document.createElement('canvas');c.width=c.height=n;
  draw(c.getContext('2d'),n,seed(231));
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t;
}
function node(g,name,x=0,y=0,z=0){
  const obj=new T.Group();g.add(obj);obj.position.set(x,y,z);obj.name=name;return obj;
}
class Batch{
  constructor(){this.p=[];this.c=[];this.u=[];this.f=[];}
  pt(x,y,z,col,lit=1,u=0,v=0){
    const a=rgb(col);this.p.push(x,y,z);this.c.push(a.r*lit,a.g*lit,a.b*lit);this.u.push(u,v);
  }
  grid(m,n,fn,wrap=true){
    const b=this.p.length/3,stride=m+(wrap?0:1);
    for(let j=0;j<=n;j++)for(let i=0;i<stride;i++){
      fn(i/m,j/n,i,j);
      if(j&&(wrap||i)){
        const a=b+j*stride+i,k=i?a-1:a+m-1;
        this.f.push(k-stride,a-stride,k,k,a-stride,a);
      }
    }
  }
  oval(x,y,z,w,h,d,col,m=10,n=5,tilt=0){
    this.grid(m,n,(u,v)=>{
      const a=(v-.5)*PI,q=cos(a),X=q*cos(TAU*u)*w,Y=q*sin(TAU*u)*h;
      this.pt(x+X*cos(tilt)-Y*sin(tilt),y+Y*cos(tilt)+X*sin(tilt),z+sin(a)*d,col,.90+.16*Y/h,u,v);
    });
  }
  // Variable radius tube with parallel-transported local frame.
  tube(path,col,m=7,rough=0){
    let side=new T.Vector3(),axis=new T.Vector3(),up=new T.Vector3();
    this.grid(m,path.length-1,(u,v,i,j)=>{
      if(!i){
        const A=path[max(0,j-1)],B=path[min(path.length-1,j+1)];
        axis.set(B[0]-A[0],B[1]-A[1],B[2]-A[2]).normalize();
        if(!j)up.set(abs(axis.y)>.9?1:0,abs(axis.y)>.9?0:1,0);
        side.crossVectors(up,axis).normalize();up.crossVectors(axis,side);
      }
      const [x,y,z,r,c]=path[j],a=u*TAU,amt=sin(a*5+v*5)+sin(a*9-v*3)+.55*cos(a*13+v*4);
      const R=r*(1+rough*amt),dx=cos(a)*R,dy=sin(a)*R;
      this.pt(x+side.x*dx+up.x*dy,y+side.y*dx+up.y*dy,z+side.z*dx+up.z*dy,c??col,1+rough*amt*3.5,u,v);
    });
  }
  ring(x,y,z,rad,r,col,m=20){
    let path=[];for(let i=0;i<=m;i++)path.push([x+rad*sin(TAU*i/m),y,z+rad*cos(TAU*i/m),r]);
    this.tube(path,col,6);
  }
  mesh(g,mat,name=''){
    const geo=new T.BufferGeometry();
    for(const [attr,data,n] of [['position',this.p,3],['color',this.c,3],['uv',this.u,2]])geo.setAttribute(attr,new T.Float32BufferAttribute(data,n));
    geo.setIndex(this.f);geo.computeVertexNormals();
    const ob=new T.Mesh(geo,mat);ob.name=name;g.add(ob);return ob;
  }
}
// Blend into the surf beyond the last readable obstacle.
// Preserve local colour in the distance, including the silhouettes of the fronds.
function distant(shader){
  const fog=T.ShaderChunk.fog_fragment.replace('fogColor, fogFactor','fogColor, fogFactor*.62');
  shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>', fog+`
    #ifdef USE_FOG
      if(fogDepth>75.)discard;
      gl_FragColor.a*=1.-smoothstep(51.,75.,fogDepth);
    #endif
  `);
}
function materials(focus,clock){
  const base={vertexColors:true,side:T.DoubleSide,blending:T.CustomBlending,
    blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor};
  const mat=(pow,shine=0x282b2f)=>new T.MeshPhongMaterial({...base,specular:shine,shininess:pow});
  const m={plastic:mat(52,0x51505b),dull:mat(8,0x181612),shell:mat(25),sand:mat(4,0x141419),wood:mat(9,0x211e1b),bright:new T.MeshBasicMaterial(base),film:mat(55,0x5d5c69)};
  m.film.transparent=true;m.film.depthWrite=false;m.film.opacity=.63;
  const noise=paint(256,(c,N,r)=>{
    const im=c.createImageData(N,N);
    for(let j=0;j<N*N;j++){
      const a=153+100*r()+(r()<.055?-74:0);
      im.data.set([a,a,a,255],4*j);
    }
    c.putImageData(im,0,0);
  });
  const bark=paint(256,(c,N,r)=>{
    c.fillStyle='#dddddd';c.fillRect(0,0,N,N);
    for(let i=0;i<810;i++){
      const x=r()*N,y=r()*432-180;
      c.beginPath();c.moveTo(x,y);c.lineWidth=.68+r()*4;
      c.strokeStyle=r()<.59?'#22140c96':'#ffecd482';
      c.bezierCurveTo(x+10,y+85,x-6,y+90,x+r()*8,y+192*r());c.stroke();
    }
  });
  // A hatchling running into a tunnel is still visible from the camera boom.
  // Cut a tapered viewport into the roof once its near edge passes the racer.
  for(const [name,material] of Object.entries(m)){
    material.customProgramCacheKey=()=>name;
    material.onBeforeCompile=s=>{
      distant(s);s.uniforms.shoreFocus=focus;s.uniforms.grit={value:name==='wood'?bark:noise};
      s.vertexShader='varying vec3 terrainPos;varying vec2 pattern;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n terrainPos=(modelMatrix*vec4(position,1.)).xyz;pattern=uv;');
      s.fragmentShader='uniform vec3 shoreFocus;uniform sampler2D grit; varying vec3 terrainPos;varying vec2 pattern;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 local=terrainPos-shoreFocus;
        float fade=0.;
        if(local.z>-.86 && local.y>.01){
          float aperture=smoothstep(-.86,1.7,local.z);
          float back=smoothstep(2.,4.,local.z);
          float width=1.38+aperture*1.5+back*1.6;
          fade=smoothstep(-.86,.05,local.z)*smoothstep(-.6,.5,width-abs(local.x));
          if(fade>.978)discard;
          diffuseColor.a*=1.-fade;
        }
        ${name==='wood'?'diffuseColor.rgb*=.17+texture2D(grit,pattern*vec2(1.,1.33)).r*.96;':name==='sand'?'diffuseColor.rgb*=.55+.74*texture2D(grit,(terrainPos.xz+vec2(.9,.5)*terrainPos.y)*.77).r;':name==='plastic'||name==='shell'?'diffuseColor.rgb*=.87+.18*texture2D(grit,(terrainPos.xy+terrainPos.z*.6)*.75).r;':''}
      `);
      if(name!=='wood'){s.vertexShader=s.vertexShader.replace('varying vec2 pattern;','').replace('pattern=uv;','');s.fragmentShader=s.fragmentShader.replace('varying vec2 pattern;','');}
    };
  }
  m.disposeMaps=()=>{bark.dispose();noise.dispose();};
  return m;
}
function egg(g,m){
  const b=new Batch(),r=seed(821),ridge=Array.from({length:32},(_,i)=>-.18+.32*r()+.37*sin(.19635*i-.23));
  b.grid(32,14,(u,v,i,j)=>{
    const a=u*TAU,inside=j>=8,q=min(j,14-j)/7,t=(ridge[i]+PI/2)*q-PI/2;
    const rad=(inside?.754:.796)*cos(t),x=cos(a)*rad,z=sin(a)*rad;
    b.pt(x,.67+(inside?.82:.88)*sin(t)-z*.54,z,inside?0xb59976:j===7?0xfffdf2:0xe9d8b8,inside?.45+.21*q:.41+q*.42);
  });
  for(let i=0;i<7;i++){
    const a=r()*TAU,x=cos(a)*(1+r()*.24),z=sin(a)*.97;
    b.oval(x,.021,z,.055+r()*.146,.03,.078+r()*.04,0xfcf1d9,5,3,.3*r());
  }
  b.mesh(g,m.shell);
}
function flip(g,m,variant=0){
  const b=new Batch();
  // Profile from heel to toe, synthetic rubber layered in a mould.
  const bands=[[0,-.85,0],[.71,-.48,-.1],[.96,-.13,-.14],[1.04,.6,-.14],[.95,1.25,-.1],[.94,1.97,-.01],[1.09,2.57,.01],[1.26,3.19,.07],[1.37,3.72,.05],[1.36,4.24,.03],[1.21,4.68,.025],[.98,4.96,.065],[.63,5.18,.08],[.29,5.26,.15],[0,5.28,.2]];
  const lean=[.17,-.115,.047][variant];
  function V(x,y,z,col,k=1){b.pt(x-y*lean,y,z-y*.07,col,k*.74);}
  const depth=[[-.41,0x06264d,.932],[-.37,0x074367,1],[-.3,0x188e9c,1],[-.2,0xffb55e,1],[-.132,0xf44939,1],[-.04,0xf54c3c,1],[0,0xff9562,.97]];
  for(const side of [-1,1]){
    b.grid(depth.length-1,bands.length-1,(u,v,i,j)=>{
      const [z,col,f]=depth[i],[w,y,x]=bands[j];V(x+side*w*f,y,z,col);
    },false);
  }
  const stripe=[
    [0x4b3587,0xc62871,0xff3d40,0xffab1d,0xffe37e,0x27dfb9,0x1998ba,0x044e91],
    [0x0b4e63,0x0e807a,0x2cb5ab,0x9bd78b,0xffda75,0xffc96b,0xff7f43,0xc3432a],
    [0x072647,0x14497d,0x199ba6,0xf2fff5,0xff8061,0xf33668,0xab185b,0x522857]
  ][variant];
  for(let face of [1,-1])b.grid(face<0?3:19,face<0?14:48,(u,v)=>{
    const q=v*(bands.length-1),i=min(floor(q),bands.length-2),a=q-i;
    const [w,y,x]=bands[i].map((k,j)=>k+(bands[i+1][j]-k)*a),X=x+(u*2-1)*w*(face<0?.932:.97);
    const l=(.5+cos([y*1.43-X*1.74+.38*sin(3*y),y*2.51+X*.61+sin(X*3)*.27,y*3.8-X*.26][variant])*.48)*6.99,k=floor(l);
    V(X,y,face<0?-.41:.024*sin(PI*u),face<0?0x044565:rgb(stripe[k]).clone().lerp(rgb(stripe[k+1]),l-k),face<0?.45:1);
  },false);
  for(const side of [-1,1]){
    const curve=[[.02,3.96,.01],[.03,3.94,.35],[.06,3.91,.67],[.19,3.8,.83],[.46,3.48,.95],[.84,2.88,.88],[1.02,2.4,.72],[1.035,2.01,.35],[.89,1.84,.0]];
    b.grid(12,curve.length-1,(u,v,i,j)=>{
      const [dx,y,z]=curve[j],a=u*TAU;
      V(dx*side+.21*cos(a),y+.12*cos(a)*side,z+.092*sin(a),i<2||i>=11?0xffdd86:[0x00d6db,0xe6412b,0xfacc59][variant],.79+.26*v);
    });
  }
  const pin=-3.90*lean;
  b.oval(pin,3.9,.545,.185,.17,.093,0xffae23);b.oval(pin,3.9,.63,.112,.108,.035,0xfffbcb);
  b.mesh(g,m.plastic);
}
function bucket(g,m){
  // The missing bottom makes a kiln-like passage all the way through.
  const b=new Batch(),r=seed(6955);
  const section=[[-2.42,2.39,0xf56d23],[-2.32,2.38,0xfbb63f],[1.61,2.61,0xfd681a],[1.67,2.7,0xffaa3d],[1.77,2.71,0xff9831],[1.82,2.62,0xc84312],[2.19,2.65,0xff7c19],[2.24,2.8,0xffdc56],[2.36,2.83,0xffdd68],[2.42,2.73,0xffed95],[2.42,2.57,0xffb33b],[2.35,2.52,0xd7621d],[1.97,2.49,0xba3b0d],[.36,2.42,0x9b310f],[-1.57,2.3,0x993616],[-2.37,2.29,0xf57e28],[-2.42,2.39,0xffbe5c]];
  b.grid(48,section.length-1,(u,v,i,j)=>{
    const [z,rad,col]=section[j],a=u*TAU;
    b.pt(cos(a)*rad,.42+sin(a)*rad,z,col,.64+.44*sin(a)+.13*r());
  });
  // Hoop handle, hinge plates, folded plastic seam.
  let path=[];
  for(let i=0;i<=31;i++){
    let a=i/31*PI;path.push([2.8*cos(a),.53+3.43*sin(a),1.97-1.41*sin(a),i>12&&i<19?.175:.11,i>12&&i<19?0xffe178:0x29b7c9]);
  }
  b.tube(path,0x43d7e0,9);
  for(let s of [-1,1]){
    b.oval(s*2.71,.56,1.96,.095,.295,.257,0xe2611e);
    b.oval(s*2.82,.55,1.99,.1,.15,.16,0x78ffed);
  }
  for(let z of [-1.99,-1.72])b.grid(36,1,(u,v)=>{let a=u*TAU;let w=2.409+(z+2.32)*.058;b.pt(cos(a)*w,.42+w*sin(a),z+v*.145,0xffdf52);});
  b.mesh(g,m.plastic);
}
function wood(g,m){
  const b=new Batch();
  const bark=0x785743,heart=0xc48751,black=0x402f28;
  b.tube([[-4.8,-.31,-.2,.25],[-4.03,.49,-.03,.48],[-3.42,.98,.05,.48],[-2.69,1.68,.17,.46],[-1.79,2.16,.21,.47],[-.79,2.61,.13,.54],[.13,2.78,-.04,.59],[1.08,2.8,-.17,.55],[1.76,2.62,-.21,.66],[2.57,2.33,.03,.75],[3.16,1.84,.27,.72],[3.53,1.14,.47,.59],[3.98,.44,.46,.37],[4.78,-.2,.61,.22]],bark,28,.076);
  for(let [p,c] of [
    [[[-3.45,.92,.04,.38],[-3.16,.56,.59,.23],[-2.99,-.05,1.25,.18]],black],
    [[[-2.46,1.66,.09,.23],[-3.07,1.6,.18,.17],[-3.68,1.72,.28,.16],[-3.72,1.75,.26,.015,heart]],bark],
    [[[1.8,2.71,-.23,.47],[2.18,3.02,-.6,.3],[2.66,3.22,-.76,.16],[3.39,3.34,-.98,.08],[3.56,3.31,-.98,.01,heart]],black],
    [[[3.11,1.92,.21,.41],[3.68,1.72,.11,.33],[4.44,.99,.03,.24],[4.87,.29,-.52,.18],[5.01,-.26,-.55,.08]],bark],
    [[[2.94,1.78,.3,.48],[3.12,1.05,-.47,.32],[3.13,.36,-.58,.26],[2.76,-.23,-.44,.19]],black],
    [[[2.55,2.56,.22,.22],[2.13,2.83,.53,.21],[1.21,2.95,.42,.19],[.55,3.17,.34,.15],[-.02,3.29,.49,.05],[-.1,3.3,.49,.001,heart]],0x94674e],
    [[[.54,3.12,.22,.39],[.25,3.55,.37,.19],[.12,3.74,.47,.14],[.14,3.76,.48,.001,heart]],bark],
    [[[-1.3,2.19,.11,.21],[-1.6,1.79,.23,.13],[-1.89,1.72,.2,.057],[-2.19,1.52,.18,.012]],black]
  ])b.tube(p,c,14,.095);
  // Index the trunk rings directly. Each splinter stays bonded to the
  // arch even at the irregular, twisted tips of the eroded trunk.
  const r=seed(4165);
  for(let i=0;i<28;i++){
    const path=[],first=floor(4*r()),last=11+floor(r()*3);
    for(let j=first;j<=last;j++){
      const k=3*(j*28+i),v=(j-first)/(last-first);
      path.push([b.p[k],b.p[k+1],b.p[k+2],.008+(.009+.021*r())*sin(PI*v)]);
    }
    b.tube(path,i%3?0x644632:0x927051,4);
  }
  b.mesh(g,m.wood);
}
function castle(g,m){
  const b=new Batch(),r=seed(931);
  const sand=0xd2a579,wet=0xa77856,edge=0xf1c892;
  function stone(x,y,z,w,h,d){
    b.grid(8,4,(u,v)=>{
      const a=u*TAU,s=q=>Math.sign(q)*pow(abs(q),.27),rad=[.001,1,.944,.896,.001][Math.round(v*4)];
      b.pt(x+w*s(cos(a))*rad,y+h*[-1,-1,.81,1,1][Math.round(v*4)],z-d*s(sin(a))*rad,sand,.66+.21*r()+.23*v);
    });
  }
  function arch(x,y,z,w,h,angle=0){
    const cs=cos(angle),ss=sin(angle);
    const portal=(i,j,a,col,c)=>b.pt(x+i*cs+a*ss,y+j,z+a*cs-i*ss,col,c);
    b.grid(9,2,(u,v,i,j)=>{
      const a=(u-.5)*PI,R=[1.18,1,.7][j],dx=sin(a)*w*R,Y=h-w+w*R*cos(a);
      portal(dx,Y,[0,.024,-.02][j],j===0?edge:wet,1-.28*v);
    },false);
    b.grid(9,1,(u,v)=>{
      const a=(u-.5)*PI;
      portal(sin(a)*w,v*(h-w+w*cos(a)),.038,0x322021,.32+.36*(1-v));
    },false);
    for(let s of [-1,1])b.grid(1,1,(u,v)=>portal(s*w*(.97+.22*u),v*(h-w),.02,wet,1+u*.3),false);
  }
  function turret(x,z,rad,h,roof){
    const rows=[[-.2,1.1,wet],[.28,1,sand],[h-.45,.75,sand],[h-.41,.75,wet],[h-.35,.91,edge],[h-.11,.9,sand],[h,.89,edge],[h+.01,.01,edge]];
    b.grid(18,rows.length-1,(u,v,i,j)=>{
      const [y,w,c]=rows[j],a=u*TAU,rr=rad*w*(.98+r()*.04);
      b.pt(x+cos(a)*rr,y,z-sin(a)*rr,c,.81+r()*.26);
    });
    for(let k=-1;k<=1;k++){
      const a=k*1.1;
      arch(x+.787*rad*sin(a),h-1.1,z+.787*rad*cos(a),rad*.135,.465,a);
    }
    for(let i=0;i<9;i++){
      const a=i*TAU/9;
      stone(x+cos(a)*rad*.77,h+.063,z+sin(a)*rad*.77,.132,.127,.124);
    }
    if(roof)b.tube([[x,h-.04,z,rad*.78,wet],[x,h+.18,z,rad*.82,edge],[x,h+.23,z,rad*.78],[x,h+rad*1.71,z,.053],[x,h+rad*1.75,z,.003]],sand,23,.023);
  }
  b.oval(0,.018,0,2.93,.528,2.2,wet,21,7);
  stone(0,.97,.12,1.83,1.16,1.16);
  stone(0,2.09,0,1.42,.78,.82);
  for(let i=-4;i<=4;i++)stone(.31*i,2.205,1.04,.104,.18,.134);
  for(const s of [-1,1]){
    turret(s*1.46,.81,.735,s>0?2.93:3.51,true);
    turret(s*1.64,-.77,.64,s>0?3.6:3,false);
    arch(s*.747,1.11,1.236,.109,.564);
  }
  arch(0,.26,1.265,.47,1.33);
  turret(.04,-.15,.908,4.51,true);
  b.tube([[.04,5.88,-.15,.035],[.04,7.08,-.15,.021]],0x6d3917);
  b.grid(7,1,(u,v)=>b.pt(.05+.95*u,6.63+.21*u+v*(1-u)*.424+.063*sin(u*TAU),-.14+.151*sin(7*u),0xf73325),false);
  for(let i=0;i<46;i++){
    const a=r()*TAU,q=r()*.18,d=r()*.66;
    b.oval(cos(a)*(2.16+d),.1-r()*.16,sin(a)*(1.4+d),.073+q,.087+q,.133+q,i%3?sand:wet,6,3);
  }
  b.mesh(g,m.sand);
}
function torch(g,m){
  const b=new Batch(),fire=new Batch();
  b.tube([[0,-.35,0,.127],[0,3.72,0,.115],[0,4.2,0,.072]],0x88501f,12,.015);
  b.tube([[0,3.27,0,.122],[0,3.94,0,.32],[0,4.47,0,.33],[0,4.49,0,.032]],0x33190b,13);
  for(let i=0;i<10;i++) {
    const a=i/10*TAU;b.tube([[.14*cos(a),3.22,.14*sin(a),.045],[.35*cos(a),3.96,.35*sin(a),.057],[.34*cos(a),4.48,.34*sin(a),.047],[.34*cos(a),4.51,.34*sin(a),.009]],0xca7730,6);
  }
  for(let [y,w] of [[1.11,.124],[1.18,.124],[2.46,.124],[2.51,.124],[3.25,.146],[3.32,.166],[3.37,.168],[3.65,.266],[3.81,.316],[4.03,.377],[4.09,.377],[4.33,.375],[4.41,.366]])b.ring(0,y,0,w,.048,0xd79a5d,13);
  b.mesh(g,m.dull);
  fire.tube([[0,0,0,.145,0xff801d],[0,.213,0,.26,0xfff997],[.023,.42,0,.238,0xffffb3],[-.04,.717,0,.144,0xffdb46],[.046,.921,0,.076,0xff9a12],[.054,1.25,0,.001,0xff6517]],0xffcc43,11,.056);
  for(let s of [-1,1])fire.tube([[.13*s,.085,.025,.073],[.18*s,.24,.067,.133,0xffffcc],[.25*s,.43,.088,.071],[.29*s,.71,.056,.001,0xff7821]],0xffc044,8);
  fire.mesh(g,m.bright,'flame').position.y=4.46;
}
function crab(g,m){
  const shell=new Batch(),r=seed(831);
  const red=0xe34215,orange=0xfc8829,butter=0xffdf8c,brown=0x962714;
  shell.oval(0,.457,0,.722,.364,.527,red,20,10);
  shell.oval(0,.36,.061,.652,.265,.494,butter,14,8);
  shell.oval(0,.537,-.032,.747,.315,.51,orange,16,8);
  for(let i=0;i<33;i++){
    const a=TAU*r(),q=sqrt(r()),x=.667*cos(a)*q,z=.44*sin(a)*q,d=.01+r()*.055;
    shell.oval(x,.537+.296*sqrt(1-q*q*.78),z-.032,d,d*.5,d,i%2?red:butter,5,3);
  }
  for(let s of [-1,1]){
    shell.tube([[s*.255,.49,.24,.114,brown],[s*.233,.74,.344,.104],[s*.28,1,.36,.076]],orange);
    shell.oval(s*.28,1.01,.37,.16,.187,.153,butter,12,7);
    shell.oval(s*.26,1.013,.45,.134,.169,.135,0x28101b,13,7);
    shell.oval(s*.26-.053,1.08,.567,.047,.042,.02,0xffffff,7,5);
    const claw=new Batch();
    claw.tube([[s*.337,.42,.18,.118],[s*.787,.29,.444,.164,red],[s*.94,.28,.61,.128],[s*1,.515,.7,.144]],orange);
    claw.oval(s*.983,.653,.729,.236,.259,.205,red,12,7);
    claw.tube([[s*1.074,.673,.72,.157,red],[s*1.166,.877,.738,.122],[s*1.124,1.028,.739,.088,butter],[s*.962,1.151,.741,.002,butter]],orange,9);
    claw.tube([[s*.854,.723,.729,.124,red],[s*.81,.856,.727,.104],[s*.854,.984,.73,.061,butter],[s*.951,1.012,.75,.003,butter]],orange,9);
    claw.mesh(g,m.shell,'claw'+s);
  }
  shell.mesh(g,m.shell,'carapace');
  for(let i=0;i<=1;i++){
    const legs=new Batch();
    for(let s of [-1,1])for(let k=0;k<4;k++)if((s===1?k:k+1)%2===i){
      const z=.25-k*.245,x=s*(.982+.13*sin(k)),a=.45+.12*sin(k);
      legs.tube([[s*.48,.375,z*.72,.093,brown],[s*.747,.361,z,.081],[x,a,z*1.15,.073,orange],[1.218*x,.29,z*1.32,.049,butter],[1.27*x,-.05,z*1.69,.008,brown]],red,7);
      legs.oval(x,a,z*1.15,.085,.079,.08,orange,7,4);
    }
    legs.mesh(g,m.shell,'legs'+i);
  }
}
function pearl(g,m){
  const b=new Batch();
  b.grid(24,13,(u,v)=>{
    const a=TAU*u,q=PI*(v-.5),x=cos(q)*cos(a),y=sin(q),z=cos(q)*sin(a);
    const hue=y>.68?0xfff9dd:y>.1?0xabffff:y>-.41?0x4abec8:0x256586;
    b.pt(.435*x,.435*y,.435*z,rgb(hue).clone().lerp(rgb(0xeaffff),.89*(1-abs(z))**2));
  });
  b.oval(-.131,.176,.374,.114,.091,.04,0xffffff);
  b.oval(.097,.249,.347,.038,.039,.03,0xffffff,7,4);
  const wing=(x,y,z,s)=>{
    for(let k=0;k<2;k++){
      const X=k?.49:0,Y=k?0:1;
      b.tube([[x-s*X,y-s*Y,z,.001],[x,y,z,s*.154],[x+s*X,y+s*Y,z,.001]],0xfffce8,4);
    }
  };
  wing(.386,.34,.256,.26);wing(-.436,-.212,.25,.138);
  b.mesh(g,m.bright,'bead');
}
function jelly(g,m){
  const bell=new Batch(),ribbons=new Batch();
  const p=0xff5296;
  bell.grid(32,12,(u,v)=>{
    const a=TAU*u,c=cos(v*PI*.5),w=(1+.046*sin(12*a))*c;
    bell.pt(w*cos(a),.27+.84*sin(v*PI*.5)+.05*sin(12*a)*c,-w*sin(a),v<.12?0xff236f:0xff629d,.69+.45*v);
  });
  ribbons.oval(0,.37,0,.578,.594,.56,p,12,8);
  for(let i=0;i<19;i++){
    const a=i*TAU/19,path=[];
    for(let j=0;j<=6;j++){
      const q=j/6,u=a+q*.35+.15*sin(q*7+i),w=.81+.21*sin(q*4+i*2);
      path.push([w*cos(u),.344-q*(.72+.31*sin(i)),w*sin(u),.064-q*.059,j<2?0xffd1e5:p]);
    }
    ribbons.tube(path,p,6);
    if(i%2===0){
      let arc=[];
      for(let j=0;j<=8;j++){
        let h=j*PI/16;arc.push([cos(h)*cos(a),.276+.846*sin(h),cos(h)*sin(a),.016]);
      }
      ribbons.tube(arc,0xffc8ea,5);
    }
  }
  bell.mesh(g,m.film,'bell');ribbons.mesh(g,m.bright,'tendrils');
}
function stamps(){
  function radial(stops,n=128){
    return paint(n,(ctx,n)=>{
      const d=n/2,a=ctx.createRadialGradient(d,d,0,d,d,d-.5);
      for(let [f,c] of stops)a.addColorStop(f,c);
      ctx.fillStyle=a;ctx.fillRect(0,0,n,n);
    });
  }
  const soft=radial([[0,'#fff'],[.35,'#ffffffe6'],[.65,'#ffffff80'],[.9,'#ffffff13'],[1,'#ffffff00']]);
  const warm=radial([[0,'#fff2baff'],[.16,'#ffa244dc'],[.45,'#ff7e26ac'],[.79,'#ff711b70'],[.9,'#ff7c1759'],[.934,'#ffcc60af'],[.975,'#ff83193f'],[1,'#ff660000']],256);
  const halo=radial([[0,'#ffffffff'],[.04,'#ffffffe1'],[.19,'#ffffff6c'],[.4,'#ffffff23'],[.68,'#ffffff0a'],[1,'#ffffff00']]);
  const ink={transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-1};
  const shadow=new T.MeshBasicMaterial({...ink,map:soft,color:0x110c1e,opacity:.66,fog:false});
  const cast=new T.MeshBasicMaterial({...ink,map:soft,color:0x18182d,opacity:.41,fog:false});
  const amber=new T.MeshBasicMaterial({...ink,map:warm,opacity:.32,blending:T.AdditiveBlending,fog:false});
  const sprite=(color,map,opacity)=>new T.SpriteMaterial({map,color,opacity,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false});
  return {shadow,cast,amber,warm:sprite(0xff8935,halo,.97),cold:sprite(0x61e7ff,halo,.52),pink:sprite(0xff2169,halo,.72)};
}
// Drape contact shadows over the same surface the racers follow.
function stamp(group,mat,x,d,w,h,offset=0,r=4,tilt=0){
  const geo=new T.PlaneGeometry(w,h,r,r),p=geo.attributes.position;
  for(let j=0;j<p.count;j++){
    const X=p.getX(j)+p.getY(j)*tilt,D=p.getY(j)-offset;
    p.setXYZ(j,X,WavesRace.height(x+X,d+D)-WavesRace.height(x,d)+.018,-D);
  }
  const obj=new T.Mesh(geo,mat);group.add(obj);obj.renderOrder=mat.blending===T.AdditiveBlending?1:2;
  return obj;
}
function sprite(group,mat,w,y){
  const obj=new T.Sprite(mat);obj.scale.set(w,w,1);
  obj.position.set(0,y,.06);obj.renderOrder=5;group.add(obj);return obj;
}
const shadowSizes={egg:[2.49,2.2,.19],flip:[4.6,4.9,1.3],wood:[10.4,4.57,.72],bucket:[8.4,8.2,.53],castle:[7.7,6.84,.8],crab:[3.61,2.23,.11],torch:[1.28,1.13,0],pearl:[1.7,1.56,.18]};
function create(scene,race){
  const api=window.WavesRace,root=node(scene,'wrack line'),focus={value:new T.Vector3()},clock={value:0},m=materials(focus,clock),decal=stamps();
  const definitions={egg,flip,bucket,wood,castle,torch,crab,pearl,jelly},templates={},items=[];
  const flames=[];
  const lights=Array.from({length:2},()=>{const l=new T.PointLight(0xff8636,0,12.8,1.7);root.add(l);return l;});
  for(const [type,build] of Object.entries(definitions)){
    const g=new T.Group();build(g,m);templates[type]=g;
    if(type==='flip')for(let n of [1,2]){const other=new T.Group();flip(other,m,n);templates['flip'+n]=other;}
  }
  function add(o){
    const {type,x,d}=o,group=node(root,type,x,api.height(x,d),-d),obj=(type==='flip'&&floor(d/31)%3?templates['flip'+floor(d/31)%3]:templates[type]).clone();
    group.add(obj);const anim={};obj.traverse(n=>{if(n.name)anim[n.name]=n;});
    const size=shadowSizes[type];
    if(size&&d<api.surf)stamp(group,decal.shadow,x,d,...size);
    // The broad lunar key casts long, soft contact tails down the dunes.
    if(type==='flip'||type==='castle'||type==='torch'||type==='egg'){
      const length={flip:7.2,castle:8.8,torch:7.42,egg:1.74}[type];
      const width={flip:3.75,castle:6.11,torch:.62,egg:1.73}[type];
      const drop=length*.42,drift=-.31*drop;
      const pen=stamp(group,decal.cast,x+drift,d,width,length,drop,type==='egg'?3:8,.31);
      pen.position.set(drift,api.height(x+drift,d)-api.height(x,d),0);
    }
    if(type!=='torch'&&type!=='castle')obj.rotation.x=-Math.atan(api.slope(x,d));
    if(type==='castle'||type==='flip'||type==='egg')obj.rotation.y=-o.side*(.19+.30*cos(d*1.16));
    if(type==='castle')obj.scale.y=.76+.29*(.5+.5*cos(d*.45));
    if(type==='wood'&&cos(d)>.16)obj.scale.x=-1;
    if(type==='torch'){
      anim.pool=stamp(group,decal.amber,x,d,o.range*2.2,o.range*2.2,0,22);
      anim.glow=sprite(group,decal.warm,6,5.01);
      flames.push({group,d,x,anim});
    }
    if(type==='pearl')anim.glow=sprite(group,decal.cold,4,1);
    if(type==='jelly')anim.glow=sprite(group,decal.pink,5,.52);
    if(type==='bucket'||type==='wood'){
      const spread=type==='wood'?3.7:2.6;
      for(let s of [-1,1]){
        const oc=stamp(group,decal.shadow,x+s*spread,d,1.96,type==='wood'?3.41:6.66,.09);
        oc.position.x=s*spread;oc.position.y=api.height(x+s*spread,d)-group.position.y;
      }
    }
    items.push({o,group,obj,anim});
  }
  for(const o of race.hazards)if(templates[o.type])add(o);
  const banks=coast(root,m,decal,clock);
  function update(race,t){
    const p=race.player;
    clock.value=t;focus.value.set(p.x,api.height(p.x,p.d),-p.d);
    for(const {group,obj,anim,o} of items){
      const cur=race.hazards[o.index]||o;
      const {type,d,x,used}=cur,q=d-p.d;
      group.visible=race.hazards.length>0&&q>-10&&q<75&&!used;
      if(!group.visible)continue;
      for(let part of group.children)if(part!==obj)part.visible=q<56;
      const a=t*3.45+d;
      if(type==='crab'){
        const motion=sin(t*19+d),pinch=ease(1-abs(q-1)/6);
        group.position.set(x,api.height(x,d),-d);
        obj.rotation.y=.113*sin(a)+.19*sat((p.x-x)/2);
        obj.rotation.z=.043*motion;
        anim.carapace.position.y=.055*abs(motion)+pinch*.097;
        for(let i=0;i<2;i++){
          const s=2*i-1,leg=anim['legs'+i],claw=anim['claw'+s];
          leg.position.set(s*.116*cos(t*19+d),.12*max(0,s*motion),0);
          claw.rotation.z=s*(.055+.133*sin(a*1.33+s)+pinch*.21);
          claw.position.z=pinch*.146;
        }
      }
      if(type==='pearl'){
        const h=(d>api.surf?1.32:1.03)+.133*sin(a*1.6);
        anim.bead.position.y=anim.glow.position.y=h;
        anim.bead.rotation.z=.14*cos(a);
        anim.glow.scale.setScalar(4.5+.57*sin(a));
      }
      if(type==='jelly'){
        const pulse=sin(a*1.58);
        group.position.set(x,.19+.15*sin(a*.94),-d);
        obj.scale.set(1-pulse*.11,1+pulse*.12,1-pulse*.11);anim.tendrils.rotation.y=t*.9+d;
      }
      if(type==='torch'){
        anim.pool.visible=anim.flame.visible=anim.glow.visible=cur.range>0&&q<56;
        anim.flame.scale.y=1+.112*cos(a*5.33)+.134*sin(a*3);
        anim.flame.rotation.z=.12*cos(a*3.36)+.123;
        anim.glow.scale.setScalar(6.9+.71*sin(a*5.1)+.41*cos(a*7));
      }
    }
    let i=0;
    for(const {group,d,x,anim} of flames){
      const q=d-p.d;
      if(q>36||q<-12||i>=lights.length)continue;
      const light=lights[i++];
      light.position.set(x,group.position.y+4.8,-d);
      light.intensity=anim.pool.visible?(2.2+.27*sin(t*22+d))*ease((36-q)/9)*ease((q+12)/5):0;
    }
    while(i<lights.length)lights[i++].intensity=0;
    banks(p.d,t);
  }
  function dispose(){
    const trash=new Set();
    root.traverse(o=>{if(o.geometry&&!o.isSprite)trash.add(o.geometry);if(o.material){trash.add(o.material);if(o.material.map)trash.add(o.material.map);}});
    for(const a of trash)a.dispose();m.disposeMaps();scene.remove(root);
  }
  update(race,0);return {root,update,dispose};
}
// The windward edge is dressed in 32-metre reaches. Folded leaf ribbons
// carry a cutout atlas so every distant tree retains a ragged silhouette.
function foliage(clock){
  const map=paint(512,(c,N,r)=>{
    const shape=(x,y,X,Y,d,color)=>{
      c.fillStyle=color;c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo((x+X)*.5-d,(y+Y)*.5-d,X,Y);
      c.quadraticCurveTo((x+X)*.5+d,(y+Y)*.5+d*.4,x,y);c.fill();
    };
    const palette=['#30564a','#356d48','#477e44','#528242','#6d9849','#96b460'];
    for(let i=0;i<90;i++)for(let s of [-1,1]){
      const t=i/90,y=508-t*490,span=pow(sin(PI*(t*.93+.07)),.67);
      const x=256+s*(174+72*r())*span,Y=max(2,y-80*span-22*r());
      shape(256-4*s,y,x,Y,9+r()*12,palette[floor(r()*5)]);
      shape(256,y,x+(r()-.5)*13,Y+5,2,palette[3+floor(r()*3)]);
    }
    shape(256,518,256,2,13,'#b7be6a');
    for(let i=0;i<20;i++)shape(254,90,216+r()*86,2+r()*55,3+r()*7,palette[floor(r()*6)]);
  });
  const leaf=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.42,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});
  leaf.onBeforeCompile=s=>{
    distant(s);
    s.uniforms.breeze=clock;
    s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n transformed.x+=.18*uv.y*uv.y*sin(.21*position.x+position.z*.51+breeze*1.85);');
  };
  return leaf;
}
function coast(root,m,decal,clock){
  const leaves=foliage(clock),tiles=[],R=window.WavesRace;
  function ground(x,d){
    const h=max(0,abs(x)-17)*(.088+.039*sin(d*.19+x*.35)+.019*cos(d*.62))*sat((590-d)/90);
    return R.height(x,d)+h;
  }
  for(let start=-8;start<675;start+=32){
    const b=new Batch(),leaf=new Batch(),junk=new Batch(),penumbra=new Batch(),r=seed(313555+start*9119);
    const center=start+16,g=node(root,'dunes');
    function contact(x,d,w,h){
      penumbra.grid(4,4,(u,v)=>{
        const X=x+(u-.5)*w,D=d+(v-.5)*h;
        penumbra.pt(X,ground(X,D)+.034,-D,0xffffff,1,u,v);
      },false);
    }
    function palm(x,d,H,lean){
      const z=-d,y=ground(x,d),L=r()*3-1,trunk=[],hub=x+lean,Z=z+L;
      contact(x,d,4.7,4.4);
      for(let i=0;i<=23;i++){
        const u=i/23,w=(i===0?.069:i===23?.061:.035+.012*(1-u))*H;
        const X=x+lean*(1-(1-u)**1.65)+.053*sin(u*10),Y=y-1+(H+1)*u;
        trunk.push([X,Y,z+u*L,w*.91,i%3?0x453929:0x35261d],[X,Y+.093,z+u*L,w*(1+.045*sin(i*3.24)),i%2?0x936345:0x7b5034]);
      }
      b.tube(trunk,0x866449,7,.026);
      for(let q=0;q<4;q++)b.oval(hub+.41*cos(q*1.55),y+H-.3,Z+.41*sin(q*1.55),.35,.473,.355,q===1?0x7c771c:0x635020,7,4);
      for(let k=0;k<16;k++){
        const a=k*2.3999+r()*.36,F=(.63+r()*.24)*H,q=cos(a),f=sin(a),
              elev=(k%3-1)*.35-.05+r()*.17,light=.47+.73*r();
        leaf.grid(2,7,(u,v)=>{
          const reach=v*F*(1-.36*max(0,elev)),width=(u-.5)*.41*F,
                drop=F*(elev*v+.27*sin(PI*v)-.26*v*v)-abs(width)*(.31+.37*v);
          leaf.pt(hub+q*reach+f*width,y+H+drop,Z+f*reach-q*width,0xb7dfdf,light*(.46+.64*v),u,v);
        },false);
      }
    }
    function grass(x,d,H){
      const z=-d,y=ground(x,d),blades=10+floor(12*r());
      contact(x,d,H*2.66,H*2.11);
      for(let j=0;j<blades;j++){
        const a=r()*TAU,w=H*(.094+.12*r()),dx=sin(a),dz=cos(a),h=(.53+.66*r())*H,len=r()*H;
        const c=r()<.4?0x97ab61:r()<.55?0x668547:0x3e6940;
        b.grid(1,2,(u,v)=>{
          const off=len*(.39+v*v),q=(u-.5)*w*(1-v*.99);
          b.pt(x+dx*off+dz*q,y-.179+h*(1.52*v-.61*v*v),z+dz*off-dx*q,c,.24+.96*v);
        },false);
      }
    }
    function umbrella(x,d){
      const z=-d,y=ground(x,d),tilt=.13+r()*.35,pole=x-Math.sign(x)*tilt*7;
      b.tube([[x,y-1,z,.113],[pole,y+6.9,z,.09],[pole,y+7.15,z,.006]],0xe6c58c);
      const tint=r()<.5?0xfe5728:0x069896;
      for(let k=0;k<12;k++){
        b.grid(5,5,(u,v)=>{
          const a=(k+u)*TAU/12,w=min(v*1.25,1)*5.82;
          const X=cos(a)*w,Z=sin(a)*w;
          const h=6.93-.14*w-.023*w*w-.5*max(0,v*5-4)-.124*sin(PI*u)*v;
          b.pt(pole+X,y+h+X*tilt*Math.sign(x),z+Z,k%2?tint:0xfde6b8,1-.09*sin(PI*u));
        },false);
      }
    }
    for(let side of [-1,1]){
      if(start<500){
        const x=side*(18.25+r()*3.78),treeD=start+8+r()*16;
        if(start<300||r()>.48)palm(x,treeD,8.8+r()*5.2,-side*(4+r()*3.21));
        if(start<200||r()>.49)palm(x+side*6,treeD+5+r()*10,8+r()*7,side*(r()*6-4));
        if(start>50&&start<315&&r()<.72)umbrella(side*(22+r()*4),start+3+r()*6);
      }
      if(start<569)for(let i=0;i<29;i++){
        let x=side*(16.27+pow(r(),1.5)*10),d=start+32*r();
        if(i%5===0){
          const w=.75+r()*1.9,h=w*(.34+.46*r());
          contact(x,d,w*3.31,w*3.15);
          const color=r()<.45?0x74635d:0x69564a;
          b.grid(9,4,(u,v)=>{
            const a=u*TAU,q=sin(v*PI)*(.93+.136*sin(a*4+d)),dx=cos(a)*w*q,dz=-sin(a)*w*q;
            b.pt(x+dx,ground(x,d)-h*.23-cos(PI*v)*h+dx*.162,-d+dz,color,.47+.63*v+.15*sin(a+d));
          });
        }else grass(x,d,(.42+r()*1.41)*(abs(x)>19?1.43:.89));
      }
      if(start>=496&&start<658){
        for(let i=0;i<8;i++){
          let x=side*(17.4+8*r()),d=start+32*r(),rad=.35+r()*1.5;
          b.oval(x,ground(x,d)-rad*.23,-d,rad,rad*.64,rad*.94,0x544644,10,4);
        }
      }
    }
    // Palm-sized cockles, scattered basalt chips, and dry sea stars.
    for(let i=0;i<(start<530?97:50);i++){
      const x=r()*35-17.5,d=start+r()*32,y=ground(x,d),z=-d;
      const q=.04+r()*.134;
      if(i%14===0){
        const a=r()*TAU;
        junk.grid(20,5,(u,v,k)=>{
          let t=(u-.5)*1.73+a,w=(1.3+2.28*v)*q,co=k%2===0;
          junk.pt(x+cos(t)*w,y+sin(PI*v)*(.054+.39*q)*(co?.7:1)-.029,z+sin(t)*w,(i%28?(co?0xbe6243:0xf89862):(co?0xe4c298:0xffd6a8)),.68+.28*v);
        },false);
      }else if(i%47===0)for(let k=0;k<5;k++){
        const a=k*TAU/5+d; junk.tube([[x,y+.026,z,.107],[x+.33*cos(a),y+.019,z+.33*sin(a),.056],[x+.476*cos(a),y,z+.476*sin(a),.005]],0xf36826,5);
      }else junk.oval(x,y-.04,z,q*(1+r()),q*.72,q, [0x694638,0x8d6f67,0xcdb295,0xe9dcc9][i%4],5,3);
    }
    if(b.p.length)b.mesh(g,m.dull);
    if(penumbra.p.length)penumbra.mesh(g,decal.shadow).renderOrder=2;
    if(leaf.p.length)leaf.mesh(g,leaves);
    const litter=junk.mesh(g,m.dull);
    tiles.push({g,litter,center});
  }
  return d=>{for(const {g,center,litter} of tiles){
    const gap=center-d;g.visible=gap>=-24&&gap<89;litter.visible=gap<48;
  }};
}

window.Beach={create};
})();
