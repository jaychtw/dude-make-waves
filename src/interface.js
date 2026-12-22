// Shoreline instruments. The same layout drives both paint and focusable controls.
(function(){
'use strict';
const R=WavesRace,{PI,sin,cos,min,max,abs}=Math,TAU=PI*2;
const names=window.turtleNames=[['GREEN TURTLE','綠蠵龜'],['LEATHERBACK','革龜'],['HAWKSBILL','玳瑁'],['OLIVE RIDLEY','欖蠵龜'],['ALBINO','白化龜']];
const roles=[['ALL-ROUNDER','全能好手'],['HEAVY SLIDER','重裝滑手'],['AGILE CARVER','靈巧轉彎'],['SAND SPRINTER','沙灘飛毛腿'],['WILDCARD','神祕王牌']];
const perks=[['Eggshell blocks the first bump','蛋殼可擋下第一次輕撞'],['Shrugs off crab attacks','無懼螃蟹夾擊'],['Takes the tightest turns','轉彎半徑最小'],['Fastest on dry sand','乾沙爬行速度最快'],['Ignores lights, attracts gulls','不受燈光影響，容易吸引海鷗']];
const zones=window.zoneNames=[['THE NEST','孵化沙窩'],['TIKI DUNES','火炬沙丘'],['CRAB FLATS','螃蟹灘地'],['TIDE LINE','潮間沙灘'],['OPEN WATER','月光海灣']];
const cream='#fff1c6',mint='#93fff9',gold='#ffdd7c',night='#102b3e';
const clamp=(n,a,b)=>min(b,max(a,n));
const suffix=n=>(n>=11&&n<=13)?'th':(['th','st','nd','rd'][n%10]||'th');
const clock=t=>('0'+Math.floor(t/60)).slice(-2)+':'+('0'+Math.floor(t%60)).slice(-2);
window.makeUI=(cv,poster,logo)=>{
 const c=cv.getContext('2d');
 let W,H,U,b,models,S,Z,portrait,small;
 const word=(en,zh)=>Z?zh:en;
 function rect(x,y,w,h,r,col,stroke,size=1){
   c.beginPath();c.roundRect(x,y,w,h,r);
   if(col){c.fillStyle=col;c.fill();}
   if(stroke){c.lineWidth=size;c.strokeStyle=stroke;c.stroke();}
 }
 function grad(y,h,...colors){
   let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));return g;
 }
 function circle(x,y,r,col,stroke,lw=1){
   c.beginPath();c.arc(x,y,r,0,TAU);if(col){c.fillStyle=col;c.fill();}if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke();}
 }
 function arc(x,y,r,s,e,col,w,cap='round'){
   if(e<=s)return;
   c.lineCap=cap;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,s,e);c.stroke();
 }
 function path(p,col,lw=2,fill){
   c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
   if(fill){c.fillStyle=fill;c.fill();}if(col){c.strokeStyle=col;c.lineCap=c.lineJoin='round';c.lineWidth=lw;c.stroke();}
 }
 function ink(color='#050f22c2',n=5,y=3){c.shadowColor=color;c.shadowBlur=n*cv.width/W;c.shadowOffsetY=y*cv.width/W;}
 function clear(){c.shadowColor='transparent';c.shadowBlur=c.shadowOffsetY=0;}
 function text(s,x,y,h,color=cream,w=W,align='center',wide=false,shadow=true){
   c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
   const tc=/[\u3400-\u9fff]/.test(s);
   c.font='800 '+(tc?h*.83:h)+'px '+(wide?'Space':'Barlow')+',"PingFang TC","Microsoft JhengHei",Arial,sans-serif';
   if(shadow)ink('#071122ee',h*.115,h*.066);
   c.fillText(String(s),x,y+h*(tc?.04:-.013),w);clear();
 }
 function btn(id,label,x,y,w,h){b.push({id,label,x:x-w/2,y:y-h/2,w,h});}
 function halo(x,y,r,color){
   const v=c.createRadialGradient(x,y,0,x,y,r);v.addColorStop(0,color);v.addColorStop(1,'rgba(0,8,21,0)');c.fillStyle=v;c.fillRect(x-r,y-r,r*2,r*2);
 }
 function wood(x,y,w,h,r=10){
   c.save();c.translate(x-w/2,y-h/2);const u=min(h/55,w/116);r=min(r*u,h*.28);
   ink('#1b0a0dbc',7*u,5*u);
   rect(0,2*u,w,h,r,'#48241a','#371c12',3*u);clear();
   rect(0,0,w,h-2*u,r,grad(0,h,'#d4985c','#96603c','#77432c','#985932','#6b3924'),'#edbb7b',1.6*u);
   c.save();c.clip();
   for(let i=0;i<14;i++){
     c.beginPath();
     for(let j=0;j<=22;j++){let xx=j/22;c.lineTo(xx*w,h*(.08+i*.066+.021*sin(xx*11+i*.55)+.018*cos(xx*4+i*8)));}
     c.strokeStyle=i%2?'#39170c4a':'#ffde9532';c.lineWidth=(i%3===0?1.55:.8)*u;c.stroke();
   }
   c.restore();
   for(let xx of [9*u,w-9*u]){circle(xx,h*.46,u*2.95,'#4e281a','#e1a064',u);circle(xx-u*.5,h*.46-u*.91,1.4*u,'#e5be89');}
   c.restore();
 }
 function rope(x,y,u){
   path([x,0,x,y],'#462816',10*u);path([x,0,x,y],'#ad7f53',7*u);
   for(let k=y;k>0;k-=6*u)path([x-3*u,k-4*u,x+3*u,k],'#f8cd88',1.8*u);
   circle(x,y,7*u,'#67401d','#f6cb8c',u*1.7);
   for(let k=-1;k<2;k++)path([x-6*u,y+k*4*u-3*u,x+6*u,y+k*4*u+1*u],'#d7a776',2.9*u);
 }
 function shell(x,y,r,blue=false,angle=0){
   c.save();c.translate(x,y);c.rotate(angle);
   const a=blue?'#aeffff':'#fff0be',v=blue?'#027d95':'#ad5a3b';
   for(let i=-4;i<=4;i++){
     c.save();c.rotate(i*.281);c.beginPath();c.ellipse(0,-.68*r,.253*r,.84*r,0,0,TAU);
     c.fillStyle=grad(-r*1.39,1.46*r,a,blue?'#48eceb':'#efb487',v);
     c.fill();c.lineWidth=r*.062;c.strokeStyle=v;c.stroke();c.restore();
   }
   rect(-r*.47,-r*.06,r*.94,r*.26,r*.09,a,v,r*.07);c.restore();
 }
 function jewel(x,y,w,h,hot=false){
   c.save();const u=h/68;c.translate(x-w/2,y-h/2);
   ink(hot?'#74ffff':'#28140cbb',hot?20:8,4);
   rect(0,0,w,h,15*u,'#4d3024','#2e160c',4*u);clear();
   rect(1*u,-1*u,w-2*u,h-4*u,14*u,grad(0,h,'#fff1b9','#986331','#fdc579'));
   rect(u*5,4*u,w-10*u,h-14*u,10*u,grad(0,h,hot?'#95fffd':'#51ded6','#05a9ba','#057e9e','#004b6b'),'#043e50',2*u);
   rect(u*7,6*u,w-14*u,h-18*u,8*u,null,'#b8fbeb',1.4*u);c.restore();
 }
 function action(id,label,x,y,w,h,primary=false){
   const over=S.hover===id||S.held[id];
   if(primary||over)jewel(x,y,w,h,over);else wood(x,y,w,h);
   text(label,x,y-h*.035,h*.52,over||primary?'#f5fffe':cream,w*.84);
   btn(id,label,x,y,w,h);
 }
 function arrow(id,x,y,sign,h){
   c.save();c.translate(x,y);c.scale(sign*h/72,h/72);
   const p=[-8,-25,17,0,-8,25];
   ink('#2b120dca',6,5);
   for(const [a,n] of [['#542813',27],['#ddaa75',24],['#452e1a',20],['#057085',16],[S.hover===id?'white':'#4ae6ea',12]]){path(p,a,n);clear();}
   path([-8,-28,17,-3,-8,22],'#b2fff3',2.6);c.restore();
   btn(id,sign>0?word('Next','下一隻'):word('Previous','上一隻'),x,y,h*.83,h*1.1);
 }
 const iconName={help:['How to play','玩法說明'],lang:['繁體中文','English'],mute:['Sound','音效'],full:['Fullscreen','全螢幕'],pause:['Pause','暫停']};
 function icon(id,x,y,h){
   const u=h/48,hot=S.hover===id;
   c.save();c.translate(x,y);c.scale(u,u);
   ink('#08182da6',5,2);circle(0,0,21,hot?'#026b85':'#152937d9',hot?mint:'#dcb178',2.4);clear();
   if(id==='lang'||id==='help')text(id==='lang'?word('繁','EN'):'?',0,-.6,id==='help'?30:23.5,cream,32);
   if(id==='pause')for(let j of [-1,1])rect(j*5-2.5,-8,5,16,1,cream);
   if(id==='mute'){
     path([-12,-4,-7,-4,-1,-10,-1,10,-7,4,-12,4,-12,-4],cream,1,cream);
     if(S.muted){path([4,-5,12,5],cream,2.2);path([4,5,12,-5],cream,2.2);}
     else for(let r of [6,11])arc(-1,0,r,-.86,.86,cream,2.2);
   }
   if(id==='full')for(let i=0;i<4;i++){path([4,-9,9,-9,9,-4],cream,2.5);c.rotate(PI/2);}
   c.restore();btn(id,iconName[id][Z],x,y,h,h);
 }
 function tools(x,y,h){
   ['help','lang','mute',...(S.canFull?['full']:[])].forEach((id,i)=>icon(id,x+i*h*1.1,y,h));
 }
 function stats(cx,y,w){
   const u=w/303,card=names[S.id][Z],d=R.stats[S.id];
   c.save();c.translate(cx,0);c.scale(u,u);y/=u;
   halo(0,y+182,209,'#08162df4');
   for(let side of [-1,1])rope(side*112,y+4,1.05);
   wood(0,y+36,303,68);
   text(card,0,y+34,40,cream,254);
   const k=y+74;ink('#452714',4,2);path([-93,k-16,93,k-16,87,k,93,k+16,-93,k+16,-87,k,-93,k-16],'#f9ce78',1.8,'#b55722');clear();
   text(roles[S.id][Z],0,k-1,24,'#fff2c7',158);
   shell(-129,y+70,12,false,-.41);shell(128,y+70,12,false,.41);

   ['speed','slide','shell','focus'].forEach((name,i)=>{
     const Y=y+110+37*i;
     text([['SPEED','速度'],['SLIDE','滑行'],['SHELL','防禦'],['FOCUS','專注']][i][Z],-112,Y,19.6,'#f0f8ff',138,'left');
     text(d[name]+'/10',116,Y,18.5,cream,72,'right');
     rect(-112,Y+12,228,10,5,'#101d28','#e7bc88',1.2);
     for(let j=0;j<10;j++)rect(-110+j*22.5,Y+13.6,20.8,6.9,1.25,j<d[name]?grad(Y+13,8,'#f3ffff','#61ffff','#16b4c7'):'#694937');
     const x=-135,t=Y+6;
     if(i===0){arc(x,t+4,12,PI,2*PI,mint,3);path([x,t+4,x+7,t-7],mint,3);}
     if(i===1){for(let j=0;j<2;j++){c.beginPath();c.moveTo(x-12,t+j*6-3);c.bezierCurveTo(x-5,t-14+j*6,x,t+10+j*6,x+12,t-5+j*6);c.lineWidth=2.8;c.strokeStyle=mint;c.stroke();}}
     if(i===2)shell(x,t+8,10,true);
     if(i===3){circle(x,t,9,null,mint,2.4);circle(x,t,3,mint);path([x-14,t,x-6,t],mint,2);path([x+6,t,x+14,t],mint,2);}
   });
   text(perks[S.id][Z],0,y+267,16.9,'#ffe8ae',284,'center',true);
   c.restore();
 }
 function choose(){
   const w=W,h=H,u=U;
   const lw=portrait?min(w*.522,h*.297):min(w*.302,h*.534);
   const lx=portrait?.014*w:max(.018*w,13*u);
   c.drawImage(logo,lx,0,lw,lw*logo.height/logo.width);
   const cy=lw*logo.height/logo.width+lw*.056;
   wood(lx+lw*.5,cy,lw*.809,lw*.114);
   text(word('SELECT YOUR HATCHLING','選擇你的小海龜'),lx+lw*.5,cy-lw*.006,lw*.069,cream,lw*.74);
   const sw=portrait?min(w*.429,h*.256):min(w*.25,h*.429);
   stats(w-sw*(portrait?.55:.61),sw*.131,sw);
   const compact=h/w>1.29,heroY=compact?h*.699:h*.783;
   const focusWidth=compact?min(w*.669,h*.391):min(w*.304,h*.523);
   // Side racers are directly selectable even on a narrow portrait screen.
   const Y=compact?[.516,.454,.699,.454,.516]:[.718,.627,.783,.627,.718];
   const X=compact?[.126,.366,.5,.634,.874]:[.132,.306,.50,.694,.868];
   const sz=compact?[.254,.243,0,.243,.254]:[.224,.184,0,.184,.224];
   for(let i=0;i<5;i++){
     const id=(S.id+[1,2,0,3,4][i])%5,main=i===2;
     const width=main?focusWidth:min(w*sz[i],h*.401),x=w*X[i],y=Y[i]*h;
     const face=[.91,.65,.39,-.65,-.91][i];
     const alpha=S.slide/.28;
     const zoom=main?1-.16*alpha:1;
     models.push({id,main,x:x-S.dir*alpha*width*.135,y,width:width*zoom,face:face+alpha*S.dir*.33});
     const bw=main?focusWidth*.79:width*.805,bh=width*.53;
     btn('turtle'+id,names[id][Z],x,y-bh*.43,bw,bh);
   }
   const ah=compact?w*.134:min(w*.064,h*.112);
   const dx=compact?.402*w:focusWidth*.576;
   arrow('prev',w/2-dx,heroY-.011*h,-1,ah);arrow('next',w/2+dx,heroY-.011*h,1,ah);
   const pitch=compact?w*.086:clamp(w*.034,24,h*.061);
   const dotY=compact?h*.784:h*.916;
   for(let i=0;i<5;i++){
     let x=w*.5+(i-2)*pitch;
     if(i===S.id){ink('#13e3f8',12,0);shell(x,dotY+pitch*.24,pitch*.385,true);clear();}
     else{ink('#412014',4,2);circle(x,dotY,pitch*.184,'#513527','#fad199',max(1.5,pitch*.062));clear();}
     btn('dot'+i,names[i][Z],x,dotY,pitch*.98,pitch*.95);
   }
   const bw=compact?min(w*.765,h*.444):min(w*.239,h*.422);
   const by=compact?h*.866:h*.917,bx=compact?w*.5:w-bw*.632,bh=bw*.222;
   action('race',word('HIT THE SURF!','衝向大海！'),bx,by,bw,bh,true);
   shell(bx+bw*.444,by-bh*.27,bh*.241,false,.53);
   if(compact){
     const n=S.canFull?4:3,side=min(w*.103,h*.053);
     tools(w*.5-(n-1)*.55*side,h*.954,side);
   }else{
     const side=min(.051*w,.082*h);
     tools(.034*w+side*.48,h*.918,side);
   }
 }

 function shield(x,y,u,p){
   c.save();c.translate(x,y);c.scale(u,u);
   halo(0,0,119,'#041522f2');halo(0,0,86,'#041522b9');
   for(let i=0;i<5;i++){
     const a=-1.99+i*.46;
     arc(-12,19,84,a,a+.371,'#29202a',33,'butt');
     arc(-12,19,84,a+.012,a+.36,'#f7cf88',29,'butt');
     arc(-12,19,84,a+.026,a+.346,'#24364a',24,'butt');
     arc(-12,19,84,a+.026,a+.026+.32*clamp((p.shield-i*20)/20,0,1),grad(-65,114,'#bbf574','#20d5a0','#24becf'),20,'butt');
     arc(-12,19,90,a+.049,a+.323,'#fff9ccad',2.5,'butt');
   }
   text(word('SHELL','龜殼'),-7,-20,21,mint,91);text(word('SHIELD','防禦'),-7,0,21,mint,91);
   text(Math.ceil(p.shield)+'%',-7,31,33,cream,94);
   c.restore();
 }
 function speed(x,y,u,p){
   c.save();c.translate(x,y);c.scale(u,u);halo(0,0,134,'#05182bf5');
   circle(0,5,74,'#071f33b8','#e4b981',4);
   arc(0,5,70,2.72,6.74,'#72d7eb',3);
   arc(0,5,89,2.75,6.69,'#191b29',15);
   arc(0,5,89,2.75,6.69,'#5d8792',10);
   ink('#35ffff',7,0);
   arc(0,5,89,2.75,2.75+3.94*p.charge*.01,mint,10);clear();
   const r=clamp(p.v/19,0,1);
   for(let i=0;i<=30;i++){const a=2.75+3.94*i/30;
     path([cos(a)*(i%5?59:52),5+sin(a)*(i%5?59:52),cos(a)*65,5+sin(a)*65],i<=30*r?(i>24?'#ffd08b':mint):'#6c8592',i%5?1.6:3.3);}
   circle(69*cos(2.75+3.94*r),5+69*sin(2.75+3.94*r),5,'#fff4a6','#e59d35',2);
   text(Math.round(p.v*3.6),0,1,55,'#f3fcff',86);text(word('KM/H','公里／時'),0,36,19,mint,89);
   const s=p.mode==='swim'?word('SPRINT','衝刺'):p.boost>0?word('BOOST','加速'):word('SHELL SLIDE','滑行蓄力');
   if(p.mode!=='swim'){
     const a=2.75+3.94*.25;
     path([cos(a)*81,5+sin(a)*81,cos(a)*98,5+sin(a)*98],gold,2);
   }
   text(s,0,-106,20,mint,138);shell(-68,51,18,false,-.67);c.restore();
 }
 function bar(r,p){
   const w=W,h=H,u=min(w/804,h/500,1.24*U);
   const q=portrait?min(w/633,h/679):u;
   c.save();c.translate(q*21,q*19);c.scale(q,q);
   const track=portrait?192:300;
   wood(track/2+4,37,track,51);
   rect(104,31,track-127,12,6,'#3c271f','#edcb88',1.5);
   const advance=max(1,(track-127)*p.d/R.finish);
   rect(104,31,advance,12,6,grad(30,13,'#fff5c8','#ffcf63','#e58a36'));
   ink('#f9db6f',8,0);circle(104+advance,37,6.3,'#fdf3d4');clear();
   shell(track-14,43,11,true,.18);
   wood(47,37,102,72);
   text(p.rank,36,34,53,cream,52);text(suffix(p.rank),73,22,22,cream,30);
   text('/32',76,46,21,'#ffe4a7',33);
   c.restore();
   const right=w-23*q;
   c.save();c.translate(right,54*q);c.scale(q,q);
   rect(-245,-23,198,48,24,'#04192dc2','#b9ffff73',1.5);
   const left=Math.ceil(max(0,r.limit-r.time));
   text(word('DAWN','黎明'),-199,0,21,mint,66);
   text(clock(left),-122,-1,32,left<15?'#ff9066':'#fff7db',90);
   const x=-44;
   circle(x,0,37,'#473127','#fee3ac',2.5);
   circle(x,0,32,'#123057','#989dab',2);
   circle(x-1,-1,21,'#c5f6ff');circle(x+7,-8,20,'#123057');
   c.save();c.translate(x,0);c.rotate(p.pull*.96);
   path([0,-42,6,-27,0,-31,-6,-27,0,-42],'#fff4c4',.9,p.pull?'#fd682a':'#ffd984');c.restore();
   c.restore();
   const side=portrait?min(.102*w,52):min(h*.078,w*.055);
   icon('pause',right-43*q,109*q+side*.32,side);
   if(!portrait&&w>660){
     text(zones[r.zone][Z],26*q,113*q,19*q,'#f2f9fe',205*q,'left',true);
     text(Math.max(0,Math.ceil(R.finish-p.d))+word(' M',' 公尺'),316*q,113*q,19*q,cream,103*q,'right',true);
   }
 }
 function race(){
   const w=W,h=H,r=S.race,p=r.player;
   const touch=S.touch||portrait;
   const size=touch?min(h*.164,w*.185,99):0;
   const margin=min(24,max(9,w*.017));
   const gy=h-(touch?size*1.53:0),scale=touch?min(w/658,h/749):min(w/1180,h/698);
   bar(r,p);
   shield(93*scale,gy-85*scale,scale,p);
   speed(w-123*scale,gy-105*scale,scale,p);
   if(touch){
     const y=h-margin-size*.52;
     function pad(id,label,x,dir){
       const hot=S.held[id],disabled=id==='tuck'&&(p.cool>0||p.shield<20);
       ink('#001526a1',5,3);
       circle(x,y,size*.48,hot?'#00a6abcf':'#062037ac',disabled?'#8f8d85':hot?'white':'#e3d09d',2);clear();
       circle(x,y,size*.427,null,disabled?'#b5c3c598':mint,1.18);
       if(dir)path([x-dir*size*.079,y-size*.161,x+dir*size*.108,y,x-dir*size*.079,y+size*.161],cream,size*.072);
       else text(disabled?(p.cool>0?p.cool.toFixed(1):'—'):label,x,y,size*.247,cream,size*.696);
       btn(id,label,x,y,size,size);
     }
     pad('left',word('Left','向左'),margin+size*.5,-1);
     pad('right',word('Right','向右'),margin+size*1.56,1);
     pad('tuck',word('TUCK','縮殼'),w-margin-size*1.56);
     pad('slide',r.zone===4?word('SPRINT','衝刺'):word('SLIDE','滑行'),w-margin-size*.5);
   }
   if(S.mode==='countdown'||r.time<.7){
     const n=S.count?Math.ceil(S.count):word('GO!','出發！');
     const a=min(w*.19,h*.14);
     halo(w/2,h*.415,a*1.28,'#04213da8');
     text(n,w/2,h*.412,a,S.count?cream:mint,w*.48);
   }
   let label='',color=cream;
   if(S.note&&r.time<S.note.until){label=S.note.value;color=S.note.color;}
   else if(S.count||r.time<5.6){
     label=touch?word('Hold SLIDE downhill  ·  Release to boost','下坡按住滑行，放開加速'):word('← →  STEER     SPACE  SLIDE     ↓  TUCK','← → 轉向　空白鍵 滑行　↓ 縮殼');
   }else if(r.zone===4&&p.charge<10)label=word('RELEASE TO RECHARGE','放開恢復體力');
   else if(r.zone===4&&r.time%7<2.2)label=word('HOLD TO SPRINT','按住衝刺');
   else if(r.zone===3&&p.d<566&&!p.sliding)label=word('SLIDE ON WET SAND','濕沙滑行加速');
   else if(p.charge>=60&&r.zone<3&&R.slope(p.x,p.d)<.06)label=word('RELEASE FOR A BURST','放開滑行，衝刺！');
   else if(r.time>5.6&&r.time<8.8)label=word('HOLD TO SLIDE  ·  RELEASE TO BOOST','按住滑行，放開加速');
   const g=r.gull;
   if(g&&!g.target&&!g.saved&&g.eta>0&&g.eta<1.95){
     label=g.eta<.7?word('TUCK NOW!','現在縮殼！'):word('GULL!  GET UNDER COVER','海鷗來了！快找掩護');
     color=g.eta<.7?'#ffac7b':'#ffe595';
   }
   if(label){
     const h1=clamp(min(w*.047,h*.034),13,34),w1=min(w*.76,h1*(Z?label.length*.9+3:label.length*.487+3));
     const y=portrait?h*.199:h*.928;
     rect((w-w1)/2,y-h1*.874,w1,h1*1.75,h1*.9,'#06192fc2','#e7ffff67',1.4);
     text(label,w/2,y,h1,color,w1-h1*1.35);
   }
   if(p.hit>0){
     const edge=c.createRadialGradient(w/2,h/2,h*.29,w/2,h/2,max(h,w)*.59);
     edge.addColorStop(0,'#fc591100');edge.addColorStop(1,'#f251118a');c.fillStyle=edge;c.fillRect(0,0,w,h);
   }
 }
 function panel(){
   const help=S.mode==='help',paused=S.mode==='pause',r=S.race,finished=r?.status==='finish';
   const tall=help&&H/W>1.31;
   const cw=help?tall?480:735:560,ch=help?tall?816:582:508;
   const u=min(W*.937/cw,H*.909/ch),x=W/2,y=H/2;
   c.fillStyle='#03132894';c.fillRect(0,0,W,H);
   c.save();c.translate(x,y);c.scale(u,u);c.translate(0,-ch/2);
   ink('#090d1bdc',24,13);rect(-cw/2,10,cw,ch-12,30,'#401f16','#c9975f',6);clear();
   rect(-cw/2+8,13,cw-16,ch-22,24,grad(0,ch,'#124360','#071c32','#0c3342'),'#f3c897',2);
   wood(0,25,cw*.79,85);
   const title=help?word('HOW TO RACE','怎麼玩'):paused?word('RACE PAUSED','比賽暫停'):!finished?word('DAWN BROKE','天亮了'):r.player.rank===1?word('FIRST TO THE REEF!','第一名！'):word('YOU MADE WAVES!','乘風破浪！');
   text(title,0,21,48,cream,cw*.63);
   shell(-cw*.36,52,22,false,-.5);shell(cw*.36,52,22,false,.5);
   const hit=(id,s,X,Y,w,h,hot=false)=>{
     action(id,s,X,Y,w,h,hot);
     const v=b[b.length-1];v.x=x+v.x*u;v.y=y+(v.y-ch*.5)*u;v.w*=u;v.h*=u;
   };
   if(help){
     const hints=Z?[
       ['轉向','自動前進。按 ← → 或 A / D，搶珍珠加速。'],
       ['滑行','下坡與濕沙按住空白鍵，放開消耗蓄力加速。'],
       ['縮殼','鳥影縮小時按 ↓ 或 S。也可躲進桶子或樹拱。'],
       ['火光','琥珀色光圈會把你拉向火把，往反方向轉。'],
       ['海泳','按住滑行鍵衝刺，放開恢復。避開水母。'],
       ['暫停','按 P 或 Esc。搶在黎明前游過終點線！']
     ]:[
       ['STEER','Auto-run. Use ← → or A / D. Pearls give speed and shield.'],
       ['SLIDE','Hold Space downhill or on wet sand. Release for a burst.'],
       ['TUCK','Tap ↓ or S as the shadow closes, or slip under cover.'],
       ['LIGHTS','Steer away from amber pools. Look for the silver path.'],
       ['SWIM','Hold slide to sprint. Release to recharge. Dodge jellies.'],
       ['PAUSE','Press P or Esc. Reach the finish before dawn.']
     ];
     hints.forEach(([a,t],i)=>{
       if(tall){
         const y0=104+97*i;
         text(a,0,y0,26,mint,416);
         let n=t.length>>1;
         if(!Z){while(n<t.length&&t[n]!==' ')n++;}
         text(t.slice(0,n),0,y0+29,23.5,'#f5f8ef',415);
         text(t.slice(n).trim(),0,y0+54,23.5,'#f5f8ef',415);
         path([-193,y0+75,193,y0+75],'#78d6e332',1);
         return;
       }
       const yy=116+58*i;
       text(a,-308,yy,28,mint,89,'left');
       text(t,-199,yy,23.5,'#f5f8ef',505,'left');
       path([-308,yy+28,307,yy+28],'#78d6e332',1);
     });
     text(word('Gamepad   •   Steer with stick   /   RT slide   /   A tuck','手把   •   左搖桿轉向   /   RT 滑行   /   A 縮殼'),0,tall?680:462,tall?20:21,gold,tall?420:609);
     hit('back',word('GOT IT','了解'),0,tall?752:523,245,63,true);
   }else if(paused){
     text(zones[r.zone][Z]+'   ·   '+clock(Math.ceil(r.limit-r.time)),0,112,32,mint,450);
     hit('resume',word('RESUME','繼續比賽'),0,188,328,72,true);
     hit('restart',word('RETRY','重來'),-117,272,218,62);
     hit('home',word('HATCHLINGS','重選海龜'),117,272,218,62);
     hit('calm',S.calm?word('MOTION  ·  LOW','減少動態效果  ·  開'):word('MOTION  ·  FULL','減少動態效果  ·  關'),0,354,326,52);
   }else{
     const p=r.player;
     text(finished?(Z?'第 '+p.rank+' 名':p.rank+suffix(p.rank)+'  /  32'):word('TRY THE TIDE LINE','下次試試濕沙滑行'),0,126,58,gold,440);
     text(finished?names[S.id][Z]+'    ·    '+p.finish.toFixed(2)+' s':word('Slide downhill. Release on the flats.','下坡滑行，平地放開衝刺。'),0,185,28,mint,475);
     const a=[[word('PEARLS','珍珠'),r.pearls],[word('SAVES','防禦'),r.saves],[word('SCORE','得分'),r.score]];
     a.forEach(([l,v],i)=>{const dx=(i-1)*151;text(l,dx,244,22,mint,137);text(v,dx,282,40,cream,144);});
     text(S.newBest?word('NEW PERSONAL BEST','個人新紀錄'):S.best?word('BEST  ','最佳成績  ')+S.best.toFixed(2)+' s':'',0,339,26,gold,443);
     hit('home',word('HATCHLINGS','重選海龜'),-116,425,219,66);
     hit('restart',word('RACE AGAIN','再賽一場'),116,425,219,66,true);
   }
   c.restore();
   if(paused){
     const hh=u*55,count=S.canFull?4:3;
     tools(x-(count-1)*hh*.55,y+188*u,hh);
   }
 }
 function backdrop(canvas){
   const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
   const aspect=w/h,z=poster.width/poster.height;
   if(aspect>=1.28&&aspect<=2.19)ctx.drawImage(poster,0,0,w,h);
   else if(aspect>2.19)ctx.drawImage(poster,0,0,w,w/z);
   else{
     const marginTop=aspect<.76?h*.111:0;
     const scale=(h-marginTop)/poster.height;
     const margin=w*.5-poster.width*scale*.563;
     ctx.drawImage(poster,0,0,poster.width,3,margin,0,poster.width*scale,marginTop+1);
     ctx.drawImage(poster,margin,marginTop,poster.width*scale,h-marginTop);
     const g=ctx.createLinearGradient(0,0,0,h*.44);
     g.addColorStop(0,'#04152b91');g.addColorStop(1,'#06193800');ctx.fillStyle=g;ctx.fillRect(0,0,w,h*.44);
   }
 }
 function render(state,w,h){
   S=state;W=w;H=h;U=min(w/1366,h/768);portrait=w/h<1.03;small=w<680;Z=+S.zh;
   b=[];models=[];c.setTransform(cv.width/w,0,0,cv.height/h,0,0);c.clearRect(0,0,w,h);
   if(S.mode==='select')choose();
   else if(S.mode==='race'||S.mode==='countdown')race();
   else if(S.mode==='loading'){
     c.fillStyle='#071f35';c.fillRect(0,0,w,h);text(word('TO THE WATER…','衝向大海…'),w/2,h/2,min(h*.057,w*.07),cream);
   }else panel();
   return {buttons:b,models};
 }
 return {render,backdrop};
};
})();
