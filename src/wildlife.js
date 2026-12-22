// A projected gull silhouette gives warning well before the bird commits.
(function(){
'use strict';
const T=THREE,R=WavesRace,{sin,cos,max,min,PI,abs}=Math;
function skin(hex){return new T.MeshStandardMaterial({color:new T.Color(hex).convertSRGBToLinear(),roughness:.57,side:T.DoubleSide});}
function bird(scene){
  const g=new T.Group(),wings=[];
  const white=skin(0xfcf6e8),grey=skin(0xadbaca),beak=skin(0xffa22a),ink=skin(0x182336);
  const ball=new T.SphereGeometry(1,16,12);
  function piece(o,m,x,y,z,w,h,b){
    const mesh=new T.Mesh(ball,m);mesh.scale.set(w,h,b);mesh.position.set(x,y,z);o.add(mesh);return mesh;
  }
  piece(g,white,0,0,0,.383,.345,.96);
  piece(g,grey,0,.135,-.18,.39,.27,.79);
  piece(g,white,0,.215,.76,.326,.367,.39);
  piece(g,beak,0,.144,1.18,.134,.089,.337);
  piece(g,beak,0,.14,1.41,.096,.102,.085);
  for(const side of [-1,1]){
    piece(g,ink,.251*side,.248,.948,.064,.072,.064);
    piece(g,white,.265*side,.276,.994,.018,.023,.024);
    for(let i=0;i<4;i++)piece(g,white,(.055+i*.095)*side,.04,-1.09,.094,.048,.57-i*.027).rotation.y=side*(-.09-.136*i);
    const wing=new T.Group(),tip=new T.Group();g.add(wing);wing.position.set(.224*side,.052,0);
    wing.add(tip);tip.position.set(side*1.43,.278,.13);
    function blade(parent,pts){
      const v=[],tr=[],colors=[];
      pts.forEach(([x,y,z,r],i)=>{
        for(let j=0;j<10;j++){
          const a=j*PI/5;
          v.push(side*x,y+.145*r*sin(a),z+r*cos(a));
          const c=i>pts.length-3&&parent===tip? [.08,.12,.18]:j>4?[.95,.9,.8]:[.41,.53,.67];colors.push(...c);
          if(i){const a=(i-1)*10+j,b=(i-1)*10+(j+1)%10;tr.push(a,b,a+10,b,b+10,a+10);}
        }
      });
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(tr);geo.computeVertexNormals();
      parent.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})));
    }
    blade(wing,[[0,0,0,.51],[.66,.09,.04,.62],[1.07,.21,.098,.564],[1.49,.276,.143,.486]]);
    blade(tip,[[0,0,0,.492],[.54,-.08,-.127,.43],[1.01,-.207,-.35,.289],[1.56,-.181,-.705,.01]]);
    for(let i=0;i<5;i++){
      const feather=piece(tip,i>1?ink:grey,side*(.21+i*.208),-.054-i*.04,-.36-i*.096,.123,.043,.25+i*.038);
      feather.rotation.y=-side*(.36+i*.096);
    }
    wings.push({side,wing,tip});
  }
  g.userData.flap=(a,f)=>{for(const {side,wing,tip} of wings){wing.rotation.z=side*a;tip.rotation.z=side*f;}};
  scene.add(g);return g;
}
function silhouette(){
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d');ctx.fillStyle='#11122a';ctx.shadowBlur=10;ctx.shadowColor='#0e0f2c';
  for(let s of [-1,1]){
    ctx.save();ctx.translate(256,135);ctx.scale(s,1);ctx.beginPath();ctx.moveTo(0,-67);
    ctx.lineTo(8,-50);ctx.quadraticCurveTo(25,-50,26,-23);
    ctx.bezierCurveTo(151,-73,181,-19,242,27);ctx.quadraticCurveTo(211,23,191,18);
    for(let i=0;i<5;i++){ctx.lineTo(202-18*i,35-5*i);ctx.lineTo(170-18*i,20-6*i);}
    ctx.quadraticCurveTo(60,38,24,21);ctx.lineTo(16,40);ctx.lineTo(39,84);ctx.lineTo(0,92);
    ctx.fill();ctx.restore();
  }
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;
}
function buoyLine(scene){
  const banner=new T.Group();scene.add(banner);
  const red=skin(0xe94631),gold=skin(0xffae28),white=skin(0xfff4ce),dark=skin(0x112537);
  for(let i=-20;i<=20;i++){
    const m=new T.Mesh(new T.SphereGeometry(.26,12,8),i%2?gold:white);m.position.set(i,0,0);banner.add(m);
  }
  const c=document.createElement('canvas');c.width=1536;c.height=180;
  const ctx=c.getContext('2d');
  for(let x=0;x<c.width;x+=45)for(let y=0;y<180;y+=45){
    ctx.fillStyle=(x+y)%90?'#fff7d9':'#13233b';ctx.fillRect(x,y,45,45);
  }
  ctx.fillStyle='#086887';ctx.fillRect(425,0,686,180);
  ctx.fillStyle='#fff9d3';ctx.textAlign='center';ctx.font='800 149px Barlow,sans-serif';ctx.fillText('FINISH',768,140,621);
  const m=new T.CanvasTexture(c);m.generateMipmaps=false;m.minFilter=T.LinearFilter;m.encoding=T.sRGBEncoding;
  const flag=new T.Mesh(new T.PlaneGeometry(36,3.6,32,3),new T.MeshBasicMaterial({map:m,side:T.DoubleSide}));
  flag.position.y=7;banner.add(flag);
  for(const s of [-1,1]){
    const pole=new T.Mesh(new T.CylinderGeometry(.14,.2,10),dark);pole.position.set(18*s,4,0);banner.add(pole);
    const buoy=new T.Mesh(new T.CylinderGeometry(.5,1,2.6),red);buoy.position.x=18*s;banner.add(buoy);
  }
  // Reveal the checkers as the swimmer breaks through the surf. The beach
  // fog would otherwise flatten the distant flag into a solid blue rectangle.
  const signal=[red,gold,white,dark,flag.material];
  for(const mat of signal){mat.fog=false;mat.transparent=true;}
  banner.position.z=-R.finish;return (p,t)=>{
    const u=min(1,max(0,(p.d-R.surf+5)/23));
    banner.visible=u>0;
    if(!banner.visible)return;
    for(const mat of signal)mat.opacity=u*u*(3-2*u);
    for(let i=0;i<41;i++)banner.children[i].position.y=.05+.148*sin(t*2.8+i*.48);
  };
}
window.makeFlock=function(scene){
  const gull=bird(scene),line=buoyLine(scene);
  const shape=new T.Mesh(new T.PlaneGeometry(1,1,10,5),new T.MeshBasicMaterial({map:silhouette(),side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  shape.renderOrder=3;scene.add(shape);
  const geo=shape.geometry,uv=geo.attributes.uv,pt=geo.attributes.position;
  // Distant gulls across the beam make the near bird's dive easier to anticipate.
  const group=new T.Group(),distant=[];
  for(let i=0;i<4;i++){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(18),3));
    const line=new T.Line(g,new T.LineBasicMaterial({color:0x303b52}));group.add(line);distant.push(line);
  }
  scene.add(group);
  return function(r,t){
    const p=r.player,b=r.gull;
    line(p,t);
    for(let i=0;i<4;i++){
      const a=distant[i],x=14*sin(t*.23+i*.14+1),flap=sin(t*5+i*2);
      a.position.set(p.x+x+i*2-3.5,R.height(p.x,p.d)+5.5+i*.57,-p.d-32-i*4);
      const v=a.geometry.attributes.position;
      for(let j=0;j<6;j++)v.setXYZ(j,(j-2.5)*.392,(j===0||j===5?.14+.21*flap:j===1||j===4?.136:0),0);
      v.needsUpdate=true;
    }
    shape.visible=gull.visible=!!b;
    if(!b)return;
    const {x,d,eta:e,side,saved}=b;
    const attack=max(0,min(1,(2-e)*.5)),flight=max(0,-e),bank=side*sin(t*3)*.09;
    const y=R.height(x,d),flap=.27*sin(t*6.5);
    const h=saved?5.2+2*attack:min(5.94, .81+max(0,e)*2.45+flight*7.4);
    gull.position.set(x+side*(1-attack)*1.78,y+h,-d-2.75*max(e,0));
    gull.rotation.set(.21+.35*attack-flight*1.2,-side*(e>0?.57:1.72),bank+side*flight*.72,'YXZ');
    gull.scale.setScalar(1.15-.58*attack);
    gull.userData.flap(e>.6||flight>.06?flap:.48,flap*.53-.32);
    const width=10.4-attack*6.3;
    const a=-side*.32;
    for(let k=0;k<pt.count;k++){
      const dx=width*(uv.getX(k)-.5),dz=width*.55*(uv.getY(k)-.5);
      const u=x+dx*cos(a)+dz*sin(a),v=d+dx*sin(a)-dz*cos(a);
      pt.setXYZ(k,u,R.height(u,v)+.052,-v);
    }
    shape.visible=!saved;shape.frustumCulled=false;pt.needsUpdate=true;
    shape.material.opacity=(.43+.37*attack)*max(0,1-flight*2.2);
  };
};
})();
