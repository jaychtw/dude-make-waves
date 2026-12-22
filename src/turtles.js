// The five hatchlings share a six-link rig. Each skin and each level of mesh
// detail is built once. Parts, patterns, eyes and found objects use one atlas.
(() => {
'use strict';
const T=THREE,{PI,sin,cos,min,max,sqrt,pow,abs,exp}=Math,TAU=2*PI,
  V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), sat=x=>max(0,min(x,1)),
  mix=(x,y,t)=>x+(y-x)*t, color=h=>new T.Color(h).convertSRGBToLinear();
const skins=[
 // Belly, skin, dorsal, scale, light, shield ground, scute, core, rim, seam
 ['#ffe78f','#9cd451','#429647','#4c773e','#e4eb76','#49221c','#a74421','#e09245','#ffa953','#602219'],
 ['#b3cae5','#608ab8','#294469','#8db9dc','#b7cfe4','#14223f','#263d62','#5577a5','#a0c9e5','#091927'],
 ['#ffe7a8','#ebaa55','#b25223','#6e2a1c','#fff0a9','#521513','#a51a10','#ee6918','#ffb74a','#451314'],
 ['#fff1bb','#97d6a9','#488d83','#40837b','#cff6a9','#20494a','#438961','#9ec45a','#bce786','#29483e'],
 ['#ffecd4','#ffd9c3','#f9c5aa','#e5ad98','#fff6e5','#b7896e','#ffe0ad','#fffaee','#fff2b5','#ac7457']
];
const maps=[],meshes=[],ice=color('#ffffff');
function atlas(id){
 if(maps[id])return maps[id];
 const p=skins[id],cv=document.createElement('canvas');cv.width=cv.height=1024;
 const c=cv.getContext('2d');
 let seed=928+id*11;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const grad=(g,...stops)=>{stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;};
 const radial=(x,y,r,...stops)=>grad(c.createRadialGradient(x,y,0,x,y,r),...stops);
 function oval(x,y,rx,ry,col,angle=0){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fill();}
 function edge(col,w){c.lineWidth=w;c.strokeStyle=col;c.stroke();}
 function line(x,y,a,b,col,w){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);edge(col,w);}
 function poly(ps,t=.13){
   c.beginPath();const n=ps.length;
   for(let i=0;i<n;i++){
     const [x,y]=ps[i],a=ps[(i+n-1)%n],b=ps[(i+1)%n];
     const u=mix(x,a[0],t),v=mix(y,a[1],t);
     if(i)c.lineTo(u,v);else c.moveTo(u,v);
     c.quadraticCurveTo(x,y,mix(x,b[0],t),mix(y,b[1],t));
   }c.closePath();
 }
 function space(x,y,w,h){
   c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
 }
 c.fillStyle='#fff';c.fillRect(0,0,1024,1024);c.lineJoin=c.lineCap='round';
 space(0,0,512,512);c.fillStyle=p[5];c.fillRect(0,0,512,512);
 function scute(points,rim=false){
   const ps=points.map(([x,y])=>[256+x*238,256+y*238]);
   const mid=ps.reduce((a,b)=>a.map((v,i)=>v+b[i]/ps.length),[0,0]);
   const x=mid[0],y=mid[1],r=Math.max(...ps.map(([a,b])=>Math.hypot(a-x,b-y)));
   c.save();poly(ps,rim?.08:.11);c.fillStyle=radial(x-r*.12,y+r*.17,r*1.04,rim?p[8]:p[7],p[6],p[5]);c.fill();c.clip();
   for(let i=0;i<(rim?42:126);i++){
     const a=rand()*TAU,d=rand()*.9;
     line(x+d*cos(a)*r,y+d*sin(a)*r,x+cos(a)*r,y+sin(a)*r,rand()>.52?'#ffd3722e':'#470e101e',1+rand()*5);
   }
   for(let i=0;i<7;i++){
     const t=.29+.11*i;
     poly(ps.map(([a,b])=>[mix(x,a,t),mix(y,b,t)]),.4-t*.21);
     edge(i%2?'#3e181220':'#fff1b02f',.8+rand()*1.25);
   }
   if(id===2)for(let j=0;j<18;j++){
     const a=rand()*TAU,d=rand()*.91;
     oval(x+d*cos(a)*r,y+d*sin(a)*r,rand()*7,rand()*13,j%3?'#5a170847':'#ffca438e',a-1.6);
   }
   poly(ps,rim?.08:.11);edge(p[9]+'86',11);edge(p[9],5.5);
   edge(p[8],1.7);
   poly(ps.map(([a,b])=>[mix(x,a,.931),mix(y,b,.931)]),.13);edge('#ffeaab66',1.7);c.restore();
 }
 const ring=(a,r)=>[r*cos(a),r*sin(a)];
 if(id===1){
   c.fillStyle=radial(256,265,230,p[7],p[6],p[5]);c.fillRect(0,0,512,512);
   for(let j=0;j<1800;j++)oval(rand()*512,rand()*512,rand()*2.5+.3,rand()*2.8+.2,j%4?'#b0d8ff3b':'#00132440');
   for(let i=-2;i<=2;i++){
     for(let y=-250;y<=250;y+=3){
       const x=256+i*82*sqrt(1-(y/268)**2);
       oval(x+rand()*5-2,y+256,1+rand()*1.7,1+rand()*2.3,'#d3eeffbe');
     }
   }
 }else{
   const rows=[0,.185,.235,.235,.185,0],zz=[-.85,-.52,-.18,.18,.52,.85];
   const mid=[.235,.31,.33,.31,.235];
   for(const s of [-1,1]){
     const a=i=>[s*rows[i],zz[i]],b=i=>[s*mid[i],(zz[i]+zz[i+1])*.5],
       d=i=>ring(-PI/2+(i/5)*PI,.85).map((v,j)=>j?v:s*v);
     for(let i=0;i<5;i++)scute([a(i),b(i),a(i+1),d(i+1),d(i)]);
   }
   for(let i=0;i<5;i++){
     const a=rows[i],b=rows[i+1],z=(zz[i]+zz[i+1])*.5,k=mid[i];
     scute([[-a,zz[i]],[a,zz[i]],[k,z],[b,zz[i+1]],[-b,zz[i+1]],[-k,z]]);
   }
   for(let j=0;j<24;j++){
     const a=j*TAU/24,b=(j+1)*TAU/24;
     scute([ring(a,.823),ring(b,.823),ring(b+.02,1.05),ring(a+.02,1.05)],true);
   }
 }
 for(let j=0;j<1900;j++)oval(rand()*512,rand()*512,.2+rand()*1.35,.14+rand()*.91,j%2?'#fffec243':'#2211193b');
 c.restore();
 // Equirectangular head, clear patches around the eye sockets and muzzle.
 space(0,512,512,512);
 c.fillStyle=grad(c.createLinearGradient(0,25,0,362),p[3],p[2],p[1],p[0]);c.fillRect(0,0,512,512);
 for(let j=0;j<9;j++)for(let i=0;i<=24;i++){
   const x=i*22+(j%2?10:0)+rand()*4,y=30+j*28+rand()*7;
   const q=(x-256)/80;
   if((abs(q)<1.34&&y>148)||(abs(q)<1.8&&y>209))continue;
   const f=id===2?1:id===1?.38:.63,r=(.6+rand()*.37)*10;
   c.globalAlpha=f;
   poly(Array.from({length:6},(_,i)=>[x+cos(i*PI/3)*r,y+sin(i*PI/3)*r*1.32]),.33);
   c.fillStyle=p[3];c.fill();edge(p[4]+'88',1.3);
 }
 c.globalAlpha=1;
 for(const s of [-1,1]){
   oval(256+s*72,281,32,52,radial(256+s*72,281,36,'#ff705d85','#fba47700'));
   for(let j=0;j<12;j++){
     let x=256+s*(70+rand()*46),y=220+rand()*71;
     oval(x,y,rand()*4+1,rand()*7+2,j%4?p[3]+'ba':p[4]+'bb');
   }
 }
 for(const [x,y,r] of [[0,145,8],[-11,161,5],[11,161,5],[0,177,4],[-9,190,2],[9,190,2]]){
   oval(256+x,y,r,r*1.5,p[3]+'af');edge(p[4]+'7a',1.1);
 }
 for(let i=0;i<560;i++)oval(rand()*512,rand()*339,.3+rand()*.89,.7+rand()*2,i%2?'#ffffff33':'#130d1422');
 c.restore();
 // Soft-edged, overlapping flipper scales.
 space(512,0,512,512);c.fillStyle=grad(c.createLinearGradient(0,0,512,0),p[2],p[1],p[4]);c.fillRect(0,0,512,512);
 for(let j=0;j<=9;j++)for(let i=0;i<=10;i++){
   const x=i*55-20+(j%2)*27,y=j*55+rand()*7;
   const t=1-.46*sat((x-335)/165),r=26*t;
   poly(Array.from({length:6},(_,a)=>[x+r*cos(PI/6+PI*a/3)*(1+rand()*.18),y+r*sin(PI/6+PI*a/3)*(1.05+rand()*.29)]),.31);
   c.fillStyle=grad(c.createLinearGradient(x-16,y-15,x+21,y+17),p[2],p[3]);c.globalAlpha=(id===2?.98:id===0?.83:.49)+rand()*.13;c.fill();
   edge(p[4]+'a6',1.7);
 }
 c.globalAlpha=1;
 for(let i=0;i<(id===1?400:800);i++){
   const r=rand()*(id===1?6:2)+.9;
   oval(rand()*512,rand()*512,r,r,id===1?'#d2fbff77':i%2?'#ffeeb74e':'#05092937');
 }
 c.restore();
 // Iris, pupil, amber limbal ring and a curved sky reflection in the cornea.
 space(512,512,256,256);
 c.fillStyle=radial(128,128,124,'#1e0b0b','#73310e','#c05e22','#1a1010');c.fillRect(0,0,256,256);
 for(let i=0;i<197;i++){
   const a=i*2.41;
   line(128+cos(a)*73,128+sin(a)*73,128+cos(a)*112,128+sin(a)*112,rand()>.5?'#fff0804c':'#260c0843',rand()*2.7);
 }
 c.fillStyle=grad(c.createLinearGradient(0,0,0,220),'#0b1121ef','#2310118e','#9a350900');c.fillRect(0,0,256,256);
 oval(128,112,81,86,'#100a13');
 oval(123,75,95,60,grad(c.createLinearGradient(0,15,0,123),'#c1f4ff78','#f9eeff00'));
 oval(82,61,24,22,'#fffff8');oval(158,67,10,10,'#e1f9ff');oval(176,177,7,6,'#ffd794');
 c.restore();
 // Polaroid gradient (the white square to the lower right supplies solid hues).
 space(512,768,256,256);
 c.fillStyle=grad(c.createLinearGradient(0,0,0,256),'#0a1121','#374961','#121527','#1e1420','#54372c');c.fillRect(0,0,256,256);
 for(const [x,w] of [[20,25],[62,8],[240,4]])line(x,-20,x-106,208,'#acdeea44',w);
 c.restore();
 const m=new T.CanvasTexture(cv);m.encoding=T.sRGBEncoding;m.anisotropy=4;
 return maps[id]=m;
}
function build(id,lod){
 const key=id+lod*5;if(meshes[key])return meshes[key];
 const size=(low,medium,high)=>[low,medium,high][lod];
 const pos=[],ids=[],uv=[],normalPairs=[],parts=[],rgb=[],p=skins[id],blue=id===1,
   C=p.map(color),skin=C[1],belly=C[0],dark=color('#2f1210'),black=color('#13131b');
 let bone=0,shine=.28,blink=0;
 function patch(n,m,at,reverse=false,wrap=true){
   const start=pos.length/3;
   for(let j=0;j<=m;j++){
     for(let i=0;i<=n;i++){
       const [v,col=ice,x=950,y=640,flex=0]=at(i/n,j/m,i,j);
       pos.push(v.x,v.y,v.z);rgb.push(col.r,col.g,col.b);
       parts.push(bone,shine,blink,flex);uv.push(x/1024,1-y/1024);
       if(i&&j){
         const a=start+(n+1)*j+i,b=a-1,c=b-n-1,d=c+1;
         if(reverse)ids.push(c,a,d,c,b,a);else ids.push(c,d,a,c,a,b);
       }
     }
     if(wrap)normalPairs.push([start+j*(n+1),start+j*(n+1)+n]);
   }
 }
 function ball(o,x,y,z,col,yaw=0,roll=0,n=size(6,9,22),m=size(3,5,12),map){
   patch(n,m,(u,v)=>{
     const a=u*TAU,t=(v-.5)*PI,r=cos(t);
     const xx=x*sin(a)*r,yy=y*sin(t),zz=z*cos(a)*r,b=xx*cos(roll)-yy*sin(roll),h=yy*cos(roll)+xx*sin(roll);
     const pt=V(b*cos(yaw)+zz*sin(yaw),h,zz*cos(yaw)-b*sin(yaw)).add(o);
     return [pt,col,...(map?map(xx/x,yy/y):[])];
   });
 }
 function tube(steps,at,col,sides=size(4,6,8)){
   let up=V(0,1,0);
   const axes=[];
   for(let i=0;i<=steps;i++){
     const t=i/steps,[center,r]=at(t);
     const d=at(min(1,t+.001))[0].sub(at(max(0,t-.001))[0]).normalize();
     if(abs(d.dot(up))>.99)up=V(1);
     const e1=V().crossVectors(up,d).normalize(),e2=V().crossVectors(d,e1);
     up=e2;axes.push([center,e1,e2,r]);
   }
   patch(sides,steps,(u,v,i,j)=>{
     const [o,a,b,r]=axes[j];
     return [o.clone().addScaledVector(a,r*cos(TAU*u)).addScaledVector(b,r*sin(TAU*u)),col];
   });
 }
 // Buff plastron and upper shell, rolled margin at the scute boundary.
 ball(V(0,.243,.083),.508,.219,.612,belly.clone().multiplyScalar(.87),0,0,size(7,12,32),size(3,5,13));
 if(lod===2){
   for(const a of [-.28,0,.28]){
     tube(13,v=>{
       const phi=(v-.5)*PI*1.17,t=sqrt(1-(a/.508)**2);
       return [V(a,.243-.219*t*cos(phi),.083+.612*t*sin(phi)),.004];
     },C[5].clone().lerp(belly,.41),5);
   }
 }
 // Neck, tail and soft folds.
 ball(V(0,.369,-.48),.222,.264,.265,skin.clone().lerp(belly,.43));
 patch(size(6,9,13),size(3,5,8),(u,t)=>{
   const a=TAU*u,r=pow(1-t,.65);
   return [V(.103*cos(a)*r,.178+.084*sin(a)*r-.049*t,.605+t*.296),skin.clone().multiplyScalar(.53+.41*t)];
 });
 const R=blue?.57:.545,H=blue?.354:.386;
 const shell=(x,z,r)=>{
   const carve=max(0,1-r*r),crown=pow(carve,.61),
    lip=.022*exp(-((r-.935)**2)*310)-.016*exp(-((r-.854)**2)*1155);
   let ribs=0;
   if(blue)ribs=.052*pow(.5+.5*cos(18.28*x/sqrt(1-.781*z*z)),7)*sqrt(carve);
   return V(x*R*(1-.12*z),.28+H*crown*(1-.135*z)+lip+ribs+.026*z,.093+z*.683);
 };
 shine=.91;
 patch(size(12,28,72),size(5,10,28),(u,v)=>{
   const a=u*TAU,r=.0001+.9999*v,x=r*cos(a),z=r*sin(a),pt=shell(x,z,r);
   let light=1;
   if(blue)light+=pow(.5+.5*cos(18.28*x/sqrt(1-.781*z*z)),7)*.83;
   if(blue||id===3)light*=1-.75*exp(-((x*x+(z-.15)**2)*7));
   if(id!==4)light*=1-.59*exp(-((x*x+(z+.92)**2)*6));
   return [pt,ice.clone().multiplyScalar(light),256+238*x,256+238*z];
 });
 patch(size(12,28,72),size(2,3,6),(u,v)=>{
   const a=u*TAU,x=cos(a),z=sin(a),pt=shell(x,z,1);
   pt.x*=1-.18*v;pt.z=.093+(pt.z-.093)*(1-.18*v);pt.y-=.086*sqrt(v);
   return [pt,C[8].clone().lerp(C[9],.72*v),950,640];
 });
 // Bottle-cap armour, crimped sides and a pressed circular medallion.
 if(blue){
   shine=1.5;
   const silver=color('#d3e4eb'),steel=color('#697a93');
   const disc=(r,h,a)=>V(r*sin(a),.723+h-r*cos(a)*.21,.198+r*cos(a));
   const ring=[[.001,.031],[.14,.031],[.147,.024],[.154,.033],[.207,.033],[.225,.018],[.244,-.065],[.237,-.072],[.227,-.048]];
   patch(size(14,34,100),ring.length-1,(u,v,i,j)=>{
     const a=u*TAU,fold=cos(25*a),r=ring[j][0]+(j>=6?.011*fold:0);
     return [disc(r,ring[j][1],a),j===2||j===7?steel:silver.clone().multiplyScalar(j>5?.60+.33*fold:1)];
   },true);
   if(lod===2)for(let j=0;j<5;j++){
     tube(8,t=>[disc(.078-.026*cos(t*TAU),.031,j*TAU/5+t*.72),.005],steel,5);
   }
 }
 if(id===3){
   shine=.77;
   // An aragonite conch. A tapering helical tube follows the shell's axis.
   const shellColor=color('#ffdea5'),flame=color('#ab5c42');
   patch(size(7,10,22),size(11,30,90),(u,v)=>{
     const a=v*TAU*3.32,t=u*TAU,m=pow(1-v,.97),r=.129*m+.002,q=.087*m+r*cos(t);
     const x=q*sin(a),y=q*cos(a),z=.423*v-.102*m*sin(t);
     return [V(x-.16*v,.755+y*.94+z*.34,.031+z*.91-y*.34),
       shellColor.clone().lerp(flame,.42*pow(.5+.5*cos(a*13),3)+.24*pow(.5+.5*sin(t*14),1.9)+.25*(1-sat(5*v)))];
   });
   ball(V(0,.747,.069),.161,.143,.147,shellColor);
   ball(V(0,.837,.005),.119,.117,.084,flame.clone().lerp(shellColor,.37));
 }
 // Paired front paddles and short hind rudders. Dorsal scutes fade under
 // each leading edge to expose a lighter ventral surface in the upstroke.
 shine=.26;
 for(const s of [-1,1])for(const back of [false,true]){
   bone=(back?4:2)+(s===1?1:0);
   patch(size(6,8,18),size(7,12,23),(u,v,i,j)=>{
     const a=u*TAU,t=max(0,j-1)/size(6,11,22),flank=j?sin(a):0,top=j?cos(a):0,
       span=pow(max(.0001,1-t*t),.45),w=(.134+.091*sin(t*PI))*span,
       h=(.057+.055*(1-t)**3)*pow(max(.0001,1-t*t),.49);
     const x=back?.186+.37*t+flank*w*.76:.179+.932*t+.19*flank*w*(t-.52),
       y=(back?.055:.048)+(back?.13:.186)*(1-t)**3+.005*t+(back?.82:1)*h*top,
       z=back?.371+.57*t-flank*w*.59:-.32+.148*t*t-.102*sin(PI*t)-w*flank;
     const shineDown=.34+.66*sat(2*t);
     const ventral=sat(-top*2.3),col=ice.clone().lerp(belly,ventral*.64).multiplyScalar(shineDown);
     return [V(s*x,y,z),col,523+488*t,256+flank*span*197,0];
   },s>0);
 }
 bone=1;shine=.29;
 // Cranium and cheek. Smile opens between two sculpted lips.
 const w=.345,h=.34,d=.321,front=blue?.94:1;
 const snout=(a,y,offset=0)=>{
   const b=sqrt(max(0,1-(y/h)**2)),f=cos(a),forward=.071*exp(-(((y+.091)/.124)**2+(a/.68)**2));
   const cheek=.021*exp(-((y+.096)**2)*68-((abs(a)-.82)**2)*5),chin=.039*exp(-((y+.233)**2)*124-(a*a)*1.9);
   return V((w*b+offset+cheek)*sin(a),y,-(d*b+offset+cheek+chin)*f-forward*front);
 };
 const smile=a=>{
   const u=abs(a)/.545;return [-.136+.023*pow(min(1,u),2.27),pow(max(0,1-u*u),.95)*(id===4?.007:.091)];
 };
 const headStart=pos.length/3,headN=size(12,22,64);
 for(const upper of [true,false]){
   patch(headN,upper?size(4,8,22):size(2,5,10),(u,v)=>{
     const a=(u-.5)*TAU,[top,gap]=smile(a);
     const y=upper?mix(top,h,sin(v*PI/2)):mix(-h,top-gap,1-cos(v*PI/2));
     const pt=snout(a,y),shade=sat((-.137-y)*2.7);
     return [pt,ice.clone().multiplyScalar(1-.19*shade),3+506*u,768-249*y/h];
   },true);
 }
 for(let i=0;i<=headN;i++)if(abs(i/headN-.5)*TAU>.55)normalPairs.push([headStart+i,pos.length/3-1-headN+i]);
 patch(size(8,13,34),size(2,4,10),(u,v)=>{
   const a=(u-.5)*1.09,[y,g]=smile(a);
   const tongue=v<.44-.27*pow(a/.37,2);
   return [snout(a,y-g*(1-v),-.012*sin(v*PI)*g/.091+.005),tongue?color('#ff8282'):color('#461024')];
 },true,false);
 if(lod===2){
   for(let i=0;i<2;i++)tube(30,v=>{
     const a=(v-.5)*1.17,[y,g]=smile(a);
     return [snout(a,y-i*g,.005),.0047+.0015*sin(v*PI)];
   },dark,5);
 }
 for(const s of [-1,1]){
   if(lod===2){
     const a=s*.091;
     const nostril=snout(a,-.057,.002);
     ball(nostril,.01,.013,.008,dark,-a, s*.16,10,6);
   }
   const yaw=-s*.516,face=V(-sin(yaw),0,-cos(yaw));
   const eye=V(s*.177,.046,-.255);
   const at=q=>eye.clone().addScaledVector(face,q);
   if(id!==4){
     blink=1;
     if(lod===2){
       shine=.18;
       ball(at(-.023),.144,.153,.077,C[2].clone().lerp(belly,.44),yaw);
       ball(at(-.008),.131,.14,.067,dark,yaw);
     }
     shine=.69;
     if(lod)ball(at(0),.124,.134,.067,color('#fff0cf'),yaw);
     shine=.91;
     const gaze=at(.034);gaze.x-=s*.017;gaze.y+=.001;
     ball(gaze,.105,.119,.052,ice,yaw*.87,0,size(6,11,28),size(4,7,16),(x,y)=>[640+120*x,640-120*y]);
     if(lod===2){
       shine=.05;
       tube(16,t=>{
         const a=t*PI;
         return [at(.018).add(V(cos(a)*.125*cos(yaw),sin(a)*.135,-sin(yaw)*cos(a)*.125)),.004+.006*sin(a)];
       },dark,6);
     }
     blink=0;
   }else{
     shine=1.16;
     const lens=at(.071);
     lens.y=.073;
     const rotation=-s*.309;
     ball(lens,.192,.158,.052,black,rotation,s*.099);
     const colorLens=lens.clone().add(V(-sin(rotation)*.029,0,-cos(rotation)*.029));
     ball(colorLens,.163,.133,.042,ice,rotation,s*.099,size(6,10,24),size(4,6,12),(x,y)=>[640+x*120,896-y*120]);
     tube(size(4,7,9),t=>[V(s*(.342+.037*sin(PI*t)),.133-.03*t*t,-.301+.51*t),.023],black);
     tube(size(5,9,14),t=>[V(s*t*.403,.174+.032*sin(PI*t),-.382+.073*t*t),.021],black);
     if(lod===2)ball(V(s*.363,.16,-.339),.012,.01,.012,ice,0,0,8,5);
   }
 }
 if(id===0){
   shine=.31;
   const ivory=color('#fff9db'),lip=color('#987d67');
   const rim=[.192,.226,.155,.182,.143,.111,.054,.071,-.025,.039,.07,.131,.063,.164,.075,.183,.065,.139,.056,.097,.031,.064,.03,.128,.151,.204,.154,.211,.15,.173];
   const cap=(a,t,r=1)=>{
     const pos=(a/TAU+1)*rim.length%rim.length,j=Math.floor(pos);
     const z=mix(rim[j],rim[(j+1)%rim.length],pos-j);
     const b=mix(Math.asin(z/.372),PI*.49999,t),m=cos(b)*r;
     return V(.382*sin(a)*m-.022*sin(b),.021+.382*sin(b),-.371*cos(a)*m+.012);
   };
   patch(size(15,30,60),size(4,6,16),(u,v)=>[cap(u*TAU,v),ivory.clone().multiplyScalar(mix(.65,1,sat(v*4)))],true);
   patch(size(15,30,60),2,(u,v)=>[cap(u*TAU,0,1-.13*v).add(V(0,-.009*sin(v*PI),0)),lip],false);
   if(lod===2){
     for(const a of [.419,2.711,3.562,4.19,5.865]){
       tube(7,t=>[cap(a+.074*sin(t*10),.352*t,1.009),.0035*(1-t*.67)],lip,4);
     }
   }
 }
 if(id===2){
   shine=.47;
   patch(size(10,20,52),size(4,6,12),(u,v)=>{
     const a=u*TAU,t=v*TAU,h=.181+.025*cos(a)+.012*sin(a),r=sqrt(1-(h/.34)**2)+.064+.036*cos(t);
     return [V(.353*r*sin(a),h+.044*sin(t),-.345*r*cos(a)),color('#79c841').multiplyScalar(.79+.23*cos(2*t)+.18*sin(a))];
   },true);
   const green=color('#67aa38');
   ball(V(.06,.14,.323),.082,.065,.06,green);
   for(const s of [-1,1]){
     patch(size(4,5,8),size(7,11,22),(u,t)=>{
       const a=u*TAU,q=pow(1-t*t,.41);
       return [V(.06+s*(.35*t+.053*sin(11*t))+.042*q*cos(a),.141+.06*sin(t*8+s)+.012*sin(a)+.144*t,.312+t*(.669-s*.091)+.015*cos(a)),
         green.clone().multiplyScalar(.84+.24*cos(a)),950,640,t];
     });
   }
 }
 const g=new T.BufferGeometry();
 for(const [name,data,n] of [['position',pos,3],['uv',uv,2],['color',rgb,3],['rig',parts,4]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
 g.setIndex(ids);g.computeVertexNormals();
 const norm=g.attributes.normal;
 for(const [i,j] of normalPairs){
   const v=V().fromBufferAttribute(norm,i).add(V().fromBufferAttribute(norm,j)).normalize();
   norm.setXYZ(i,v.x,v.y,v.z);norm.setXYZ(j,v.x,v.y,v.z);
 }
 g.computeBoundingSphere();g.boundingSphere.radius+=1.13;
 return meshes[key]=g;
}
function bind(shader,rig,clock){
 shader.uniforms.links={value:rig};shader.uniforms.beat={value:clock};
 shader.vertexShader='uniform mat4 links[6]; uniform vec2 beat; attribute vec4 rig; varying float vGlaze;\n'+shader.vertexShader
 .replace('#include <beginnormal_vertex>',`
   #include <beginnormal_vertex>
   mat4 joint = links[int(rig.x+0.5)];
   objectNormal = mat3(joint)*objectNormal;
   vGlaze = rig.y;
 `).replace('#include <begin_vertex>',`
   #include <begin_vertex>
   transformed.y = mix(transformed.y,.041,beat.y*rig.z);
   float wave = beat.x - 9.*rig.w;
   transformed.y += rig.w * .062 * sin(wave);
   transformed.x += rig.w * .085 * cos(wave);
   transformed = (joint*vec4(transformed,1.)).xyz;
 `);
 shader.fragmentShader='varying float vGlaze;\n'+shader.fragmentShader
 .replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor = max(.235,.72-.36*vGlaze);
 `).replace('#include <tonemapping_fragment>',`
   float edge = 1.-saturate(dot(normal,normalize(vViewPosition)));
   float pearl = edge*edge*(.31+.69*edge);
   gl_FragColor.rgb += pearl * vec3(.21,.31,.38) * (.24+.64*vGlaze);
   gl_FragColor.rgb += diffuseColor.rgb * (.081 + .115 * vGlaze);
   vec3 hdr = gl_FragColor.rgb * (isOrthographic ? .51:.68);
   gl_FragColor.rgb = hdr / (vec3(1.)+.29*max(vec3(0.), hdr-.53));
   #include <tonemapping_fragment>
 `);
}
function create(id,detail=2){
 const root=new T.Group(),rig=Array.from({length:6},()=>new T.Matrix4()),clock=new T.Vector2();
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map:atlas(id),roughness:.48,metalness:.035});
 mat.onBeforeCompile=s=>bind(s,rig,clock);
 const mesh=new T.Mesh(build(id,detail),mat);
 root.add(mesh);
 root.name=['Green Turtle','Leatherback','Hawksbill','Olive Ridley','Albino'][id];
 const e=new T.Euler(0,0,0,'YXZ'),axis=V(),sc=V();
 function joint(i,x,y,z,rx,ry,rz,q=1){
   rig[i].makeRotationFromEuler(e.set(rx,ry,rz,'YXZ')).scale(sc.setScalar(q)).setPosition(x,y,z);
 }
 let last,beat=0,brace=0,skim=0,greetBlend=0;
 root.userData.pose=(time,state={})=>{
   const {mode='idle',speed=.6,steer=0,phase=0}=state;
   const dt=last===undefined||time<last?0:min(.12,time-last);
   const idle=mode==='idle'||mode==='cheer',wet=mode==='swim',wave=mode==='cheer';
   greetBlend=mix(greetBlend,+wave,last===undefined||time<last?1:1-exp(-dt*10));
   brace=mix(brace,+(mode==='tuck'),last===undefined||time<last?1:1-exp(-dt*21));
   skim=mix(skim,+(mode==='slide'),last===undefined||time<last?1:1-exp(-dt*15));
   beat+=dt*(wet?6+speed*4:7+speed*9);last=time;
   const t=time+phase,a=beat+phase*4,breath=sin(3*t),bob=idle?.011*breath:wet?.035*sin(a):.023*abs(sin(a))*(1-skim);
   clock.set(t*8, state.blink?1:sat(1-abs((t+id*.334+1.6)%4.47-.14)*11.4));
   const roll=idle?0:-(.08+.16*skim)*steer+.043*sin(a)*(1-skim);
   joint(0,0,bob-.042*skim-.028*brace+.032*greetBlend,0,wet?.045*sin(a):.147*greetBlend,idle?0:.036*sin(a),roll+.071*greetBlend);
   const tilt=idle?.114*sin(1.34*t):.042*steer,look=idle?.118*sin(t*1.78):-.17*steer;
   joint(1,idle?.014*sin(t*2):-.045*steer,.658+bob+.012*breath-(idle?0:.185)-skim*.056-brace*.174+.099*greetBlend,
       -.695-.034*greetBlend+.21*brace+.03*sin(t*2),idle?.222+.049*breath:.049+.046*sin(a),look,tilt+roll-.104*greetBlend,1-.52*brace);
   for(const s of [-1,1])for(const back of [false,true]){
     const i=(back?4:2)+(s===1?1:0),p=back?-.37:.32;
     const angle=wet?a+(back?PI:0):a+((s===1)!==back?PI:0),f=sin(angle),lift=max(0,cos(angle));
     const greet=s===1&&!back?greetBlend:0,turn=idle?.049*breath:(back?.20:.45)*f*(1-skim)+(back?-.011:.49)*skim;
     const yaw=-s*turn*(1-brace)-steer*.18;
     const flap=idle?mix(.021*max(0,s*breath),.793+.184*sin(t*8),greet):wet?(back?.25:.59)*cos(angle):(.191*lift*(1-skim)+.03*skim);
     const q=1-.69*brace-.09*skim;
     const hinge=axis.set(s*.19,.17,-p);
     joint(i,0,0,0,0,yaw,s*flap,q);
     hinge.applyMatrix4(rig[i]);
     rig[i].setPosition(s*.19-hinge.x,.17-hinge.y+greet*.14+.018*brace,-p-hinge.z);
   }
 };
 root.userData.pose(0);last=undefined;
 return root;
}
window.Hatchlings={create};
})();
