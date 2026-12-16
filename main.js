// 2つの顔は同じポインターを参照。画面内の現在位置から顔ごとに視線を求める。
function createHiFiGaze(win, doc) {
 const targets=new Set();
 const motion=win.matchMedia('(prefers-reduced-motion: reduce)');
 let pointer=null, raf=0, stamp=0, release=0;
 const hooks=[];
 function on(obj,key,fn){
   const options={capture:true,passive:true};
   obj.addEventListener(key,fn,options);
   hooks.push(()=>obj.removeEventListener(key,fn,options));
 }
 function wake(){
   if(!raf&&!doc.hidden)raf=win.requestAnimationFrame(step);
 }
 function step(now){
   raf=0;
   const dt=stamp?Math.max(2,Math.min(50,now-stamp)):16.7;
   const easing=motion.matches?1:1-Math.exp(-dt/(pointer?63:99));
   let moving=false;
   for(const item of targets){
     const r=item.el.getBoundingClientRect();
     const c=pointer && r.width>0 && r.height>0 && r.bottom>0 && r.top<win.innerHeight && r.right>0 && r.left<win.innerWidth ? item.center(r):null;
     const visible=c && c[1]>-r.height*.12 && c[1]<win.innerHeight+r.height*.12;
     let tx=0,ty=0;
     if(visible){
       const x=pointer.x-c[0],y=pointer.y-c[1];
       const f=(motion.matches?.62:1)/Math.hypot(x,y,Math.max(24,r.width*item.soft));
       tx=x*f;ty=y*f;
     }
     let nx=visible||!pointer ? item.x+(tx-item.x)*easing : 0;
     let ny=visible||!pointer ? item.y+(ty-item.y)*easing : 0;
     if(Math.abs(tx-nx)+Math.abs(ty-ny)<.003){nx=tx;ny=ty}
     else moving=true;
     if(item.x!==nx||item.y!==ny){
       item.x=nx;item.y=ny;
       item.draw(nx,ny);
     }
   }
   stamp=moving?now:0;
   if(moving)wake();
 }
 function clear(){
   win.clearTimeout(release);release=0;pointer=null;wake()
 }
 function reset(){
   win.clearTimeout(release);release=0;pointer=null;
   win.cancelAnimationFrame(raf);raf=0;stamp=0;
   for(const item of targets){
     if(item.x||item.y){item.x=item.y=0;item.draw(0,0)}
   }
 }
 function follow(e){
   if(e.isPrimary===false || !Number.isFinite(e.clientX) || !Number.isFinite(e.clientY))return;
   if(e.pointerType==='touch' && e.type==='pointermove' && !e.buttons)return;
   win.clearTimeout(release);
   pointer={x:e.clientX,y:e.clientY,touch:e.pointerType==='touch'};
   wake();
 }
 if('PointerEvent' in win){
   on(win,'pointermove',follow);on(win,'pointerdown',follow);
   on(win,'pointerup',e=>{
     if(e.pointerType==='touch'&&e.isPrimary!==false){
       win.clearTimeout(release);release=win.setTimeout(clear,720);
     }
   });
   on(win,'pointerout',e=>{if(!e.relatedTarget&&e.pointerType!=='touch')clear()});
   on(win,'pointercancel',e=>{if(e.isPrimary!==false)clear()});
 }else{
   on(win,'mousemove',follow);on(win,'mouseout',e=>{if(!e.relatedTarget)clear()});
 }
 on(win,'blur',reset);on(win,'pagehide',reset);
 on(doc,'visibilitychange',()=>{if(doc.hidden)reset()});
 on(win,'resize',wake);
 on(win,'scroll',()=>{if(pointer?.touch)clear();else if(pointer)wake()});
 on(motion,'change',reset);
 function attach(el,center,draw,soft){
   const item={el,center,draw,soft,x:0,y:0};targets.add(item);
   if(pointer)wake();
   return item;
 }
 // 冒頭の相棒の目は動かさない（2026-12-16 りょう指示）。視線は相棒製作所だけ。
 return {attach,wake,destroy(){reset();hooks.forEach(off=>off());targets.clear()}}
}
const followEyes=typeof window.addEventListener==='function' && document.querySelector ? createHiFiGaze(window,document):null;

;(async function(){
const targets=Array.from(document.querySelectorAll('.workshop button'));
targets.forEach(b=>b.disabled=true);
try {
 // 公開先の表示環境は .glb を配信できないため、同じGLBをbase64の文字列にしたJSONで受け取る。
 const response=await fetch('hifi-action.json');
 if(!response.ok)throw new Error('model');
 const modelData=await response.json(),finishSound='finish.mp3';
 targets.forEach(b=>b.disabled=false);
 
;/* 選んだ仕事だけで相棒をつくる。選択や件数の変更では決して起動しない。 */
(function(root){
'use strict'
const names=['Automation','Support','Search','Connect','Improve']
const jobs=['事務処理','顧客対応','社内検索','外部連携','業務改善']
const clip=mask=>mask?'Pose_'+String(mask).padStart(2,'0'):null
const labels=mask=>jobs.filter((_,i)=>mask&(1<<i))
const message=m=>({
 1:'伝票入力を任せられる相棒です。',2:'問い合わせへの返信を手伝う相棒です。',4:'社内資料を探す相棒です。',8:'システム間の転記を手伝う相棒です。',16:'仕事の進み具合を整理する相棒です。',9:'伝票から会計ソフトへの転記を手伝う相棒です。',10:'問い合わせの内容を顧客台帳につなぐ相棒です。'
}[m]||'御社が選んだ仕事に合わせた相棒です。')
function init({view,paint,play=()=>{},silence=()=>{},startMask=0}){
 const media=window.matchMedia('(prefers-reduced-motion: reduce)')
 // 回転台は常に回す(2026-12-16 りょう指示)。ボタンで正面に戻して止め、もう一度押すと回る。
 const SPEED=2*Math.PI/9,ease=k=>k*k*(3-2*k);
 const norm=a=>{a%=2*Math.PI;return a>Math.PI?a-2*Math.PI:a<-Math.PI?a+2*Math.PI:a};
 let mask=startMask&31,phase='choose',handle=0,angle=0,sound=false,stamp=0,rot=0;
 let spin=!media.matches,seen=true,loop=0,last=0;
 function state(){return {mask,phase,sound,angle,rotating:spin&&!media.matches,motion:!media.matches,clip:clip(mask),jobs:labels(mask),result:message(mask)}}
 function signal(){view(state())}
 function frame(t=-1){paint({...state(),display:phase==='assembling'||phase==='ready'?mask:0,t})}
 // 合体中・画面外・ページ非表示・動きを減らす設定では回転を休む
 function tick(now){
  loop=0;
  if(!spin||media.matches||!seen||document.hidden||phase==='assembling'){last=0;return}
  const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
  angle=norm(angle+SPEED*dt);frame();loop=requestAnimationFrame(tick)
 }
 function wake(){if(!loop&&!handle&&spin&&!media.matches&&seen&&!document.hidden&&phase!=='assembling'){last=0;loop=requestAnimationFrame(tick)}}
 function sleep(){cancelAnimationFrame(loop);loop=0;last=0}
 function halt(){if(handle&&!spin)angle=0;cancelAnimationFrame(handle);handle=0;stamp++;silence()}
 function choose(next){
  halt();mask=next&31;phase='choose';signal();frame();wake()
 }
 function toggle(i){if(Number.isInteger(i)&&i>=0&&i<5)choose(mask^(1<<i))}
 function finish(){phase='ready';signal();frame();wake()}
 function assemble(){
  if(mask===0||phase==='assembling'||document.hidden)return false
  halt();
  if(media.matches){finish();return true}
  sleep();phase='assembling';signal()
  const tag=stamp,from=norm(angle);
  if(sound){try{const p=play();if(p&&p.catch)p.catch(()=>{})}catch{}}
  const zero=performance.now();
  function step(now){
   if(stamp!==tag)return;
   const t=Math.max(0,(now-zero)/1000)
   angle=from*(1-ease(Math.min(1,t/.36)));   // 装着の0.36秒で正面へ
   if(t>=2.35){handle=0;angle=0;finish();return}
   frame(t);handle=requestAnimationFrame(step)
  }
  step(zero);return true
 }
 function rotate(){
  if(phase==='assembling'||document.hidden)return;
  if(media.matches){rot=(rot+1)%4;angle=rot*Math.PI/2;signal();frame();return}
  halt();
  if(!spin){spin=true;signal();wake();return}
  spin=false;sleep();signal();
  const tag=stamp,from=norm(angle),zero=performance.now();
  function step(now){
   if(stamp!==tag)return;
   const k=Math.min(1,(now-zero)/650);angle=from*(1-ease(k));frame();
   handle=k<1?requestAnimationFrame(step):0
  }
  step(zero)
 }
 function audio(){sound=!sound;if(!sound)silence();signal()}
 function settle(){
  if(phase==='assembling'){halt();angle=0;finish()}
  else {halt();if(media.matches)angle=0;signal();frame()}
  if(media.matches)sleep();else wake()
 }
 function onVisibility(){if(document.hidden){sleep();settle()}else wake()}
 function visible(v){seen=!!v;if(seen)wake();else sleep()}
 media.addEventListener('change',settle);document.addEventListener('visibilitychange',onVisibility)
 const functions={choose,toggle,assemble,rotate,audio,visible,state:()=>state(),redraw:()=>{signal();frame()},destroy(){halt();sleep();document.removeEventListener('visibilitychange',onVisibility);media.removeEventListener('change',settle)}}
 signal();frame();wake();return functions
}
root.HiFiChoice={names,jobs,labels,clip,message,init}
})(globalThis)


;/* Hi-Fi 合体の演出部品。外部依存なし。座標は1120×620。時刻は確定ボタンを押した時点からの秒数。 */
(function(root){
'use strict';
const W=1120,H=620,pi=Math.PI,D=2.35,lock=.36,hit=.74;
const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=sat(x),x*x*(3-2*x)),ramp=(t,a,b)=>smooth((t-a)/(b-a));
const seed=n=>{let q=Math.sin(n*136.1+50.78)*47531.695;return q-Math.floor(q)};
const poly=(c,points,fill)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill()};
const line=(c,points,color,w)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()};
function glow(c,x,y,rx,ry,color,k=1){
 if(k<=.001||rx<.01||ry<.01)return;
 c.save();c.translate(x,y);c.scale(rx,ry);c.globalAlpha*=sat(k);
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,color);g.addColorStop(.33,color+'85');g.addColorStop(.64,color+'22');g.addColorStop(1,color+'00');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function ellipse(c,x,y,rx,ry,color,stroke=2){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*pi);c.strokeStyle=color;c.lineWidth=stroke;c.stroke()
}
function star(c,x,y,size,k,angle=0){
 if(k<=.001)return;
 c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=sat(k);
 glow(c,0,0,size*1.4,size*1.4,'#ffc014',.64);
 for(let i=0;i<2;i++){
  c.beginPath();let w=size*(i?.5:1),o=w*.07;
  c.moveTo(0,-w);c.quadraticCurveTo(o,-o,w,0);c.quadraticCurveTo(o,o,0,w);
  c.quadraticCurveTo(-o,o,-w,0);c.quadraticCurveTo(-o,-o,0,-w);
  c.fillStyle=i?'#ffffff':'#fff9c0';c.fill();c.rotate(pi/4);
 }c.restore()
}
function offset(t){
 const u=t-hit;
 if(u<0||u>.29)return {x:0,y:0};
 const k=(1-u/.29)**2;
 return {x:k*8*Math.sin(2*pi*15*u-.52),y:k*12*Math.sin(2*pi*18.7*u+1.04)};
}
// 手描きの切り文字。端末のフォントが違っても形を保つ。
const symbolPaths=[
'M-112 -18 L-123 -48 Q-60 -71 -26 -114 L19 -114 Q54 -76 119 -54 L106 -21 L72 -34 L72 -13 H-78 V-34 Z M-54 -49 H48 Q20 -66 -3 -89 Q-26 -66 -54 -49 Z M-95 3 H93 V112 H54 V103 H-56 V112 H-95 Z M-56 36 V70 H54 V36 Z',
'M-124 -14 Q-93 -50 -79 -114 L-42 -109 L-62 -56 V113 H-99 V21 L-116 40 Z M-50 -72 H14 V-113 H51 V-72 H111 V-38 H69 Q84 -2 126 37 L105 70 Q70 38 48 -10 L50 39 H78 V71 H51 V111 H14 V71 H-15 V39 H16 L17 -9 Q-5 40 -40 71 L-60 39 Q-23 6 -5 -38 H-50 Z'
];
let glyphs;
function title(c,u){
 if(u<.012||u>1.05)return;
 if(!glyphs)glyphs=symbolPaths.map(d=>new Path2D(d));
 const travel=1-(1-sat((u-.012)/.124))**3,leave=ramp(u,.777,1.05);
 c.save();c.globalAlpha*=sat(u/.048)*(1-leave);
 for(let i=0;i<2;i++){
  const s=i?1:-1;
  c.save();c.translate(560+s*(390+310*(1-travel)+140*leave),257-s*18);
  const size=.97+.08*Math.exp(-(((u-.14)/.055)**2));
  c.rotate(-.077);c.transform(size,0,-.154,size,0,0);
  const g=c.createLinearGradient(0,-111,0,108);
  g.addColorStop(0,'#fffdeb');g.addColorStop(.36,'#ffed7a');g.addColorStop(.53,'#ffdb18');g.addColorStop(1,'#ff9c04');
  c.lineJoin='miter';c.miterLimit=3;
  let p=glyphs[i];
  function layer(x,y,z,b,w){
   c.save();c.translate(x,y);c.lineWidth=w;c.strokeStyle=b;c.stroke(p);c.fillStyle=z;c.fill(p,'evenodd');c.restore()
  }
  layer(-5,13,'#071326','#071326',25);
  layer(-4,10,'#c92c16','#091321',15);
  layer(0,4,'#ff5713','#ff5918',6);
  layer(0,0,g,'#fff8b0',3.5);
  for(let j=0;j<1;j++){
    let x=-136-j*12;poly(c,[[x,122],[x+292,122],[x+247,129],[x+8,129]],j===0?'#ffd124':'#fff5ba');
    if(j===0)break;
  }
  const sweep=sat((u-.195-i*.095)/.38);
  if(sweep>0&&sweep<1){
   c.clip(p,'evenodd');c.fillStyle='#ffffffa9';c.transform(1,0,-.4,1,(sweep-.5)*400,0);
   c.fillRect(-22,-130,33,260);c.fillRect(22,-130,8,260)
  }
  c.restore()
 }
 c.restore()
}
function charge(c,t){
 let p=sat((t-lock)/(hit-lock));
 if(p===0||p===1)return;
 c.save();c.translate(560,344);c.globalAlpha*=Math.sin(pi*p);
 for(let i=0;i<36;i++){
  const a=seed(i)*2*pi-.09*p,r=360*(1-p)+seed(i+24)*285+33;
  const h=(36+100*seed(i+47))*p;
  c.save();c.rotate(a);poly(c,[[r,-1.25],[r+h,0],[r,1.25]],i%3?'#ffe067':'#fff7cb');c.restore()
 }
 for(let i=0;i<6;i++){
  const a=2*pi*i/6+p*.86;
  c.beginPath();c.arc(0,0,255+130*(1-p),a,a+.55);c.lineWidth=5;c.strokeStyle='#ffe280';c.stroke()
 }
 c.restore()
}
function back(c,t){
 if(!(t>=lock&&t<D))return;
 const u=t-hit;
 c.save();
 if(u<0){
  c.fillStyle='rgba(0,7,22,'+(.54*ramp(t,.38,.65))+')';c.fillRect(-18,-18,W+36,H+36);
  charge(c,t);c.restore();return
 }
 const k=1-ramp(u,.52,1.23),p=1-(1-sat(u/.48))**3;
 if(k>0){
  c.save();c.globalAlpha*=k;
  // 濃紺の背景を残して、光と斜線を中心から開く
  glow(c,560,312,740,510,'#e34709',.71);
  c.save();c.translate(560,315);
  for(let i=0;i<81;i++){
   let a=i*2*pi/81+.04*seed(i+5),r=77+seed(i+65)*150,far=430+seed(60+i)*550;
   let l=seed(i+3),th=i%5===0?l*.086:l*.02;
   c.save();c.rotate(a);
   const gr=c.createLinearGradient(r,0,far,0);
   let col=i%5===0?'#ff3915':i%3?'#ffb30d':'#fff2ad';
   gr.addColorStop(0,col+'00');gr.addColorStop(.26,col+(i%5===0?'f5':'ae'));gr.addColorStop(1,col+'00');
   poly(c,[[r-40,0],[far,-th*far],[far,th*far]],gr);c.restore()
  }
  c.restore();
  for(const s of [-1,1]){
   c.save();c.translate(560,337);c.scale(s,1);
   for(let i=0;i<10;i++){
    let y=(i-5)*49+seed(i+7)*33,x=150+seed(i)*240+205*sat(u*.96);
    poly(c,[[x,y*.44],[x+525,y*1.6-10],[x+580,y*1.65+(i%3===1?42:3)]],['#ff8920b0','#ef3112d9','#ffc115'][i%3])
   }c.restore()
  }
  glow(c,560,312,424,400,'#ffac07',.92);
  glow(c,560,300,375,332,'#fff1a6',.94);
  if(p<1){
   c.save();c.globalAlpha*=1-p*p;ellipse(c,560,316,220+p*369,220+p*369,'#fff4af',10-8*p);
   ellipse(c,560,316,224+p*423,224+p*423,'#ffc23c',2);c.restore()
  }
  c.restore()
 }
 // 散る火花と台座から広がる衝撃波
 for(let i=0;i<122;i++){
  let age=u-seed(i+8)*.16,life=.36+seed(i+29)*1.02,d=age/life;
  if(d<0||d>1)continue;
  const side=i%2?1:-1,a=(seed(44+i)-.5)*2.26,speed=198+seed(i)*630;
  const x=560+side*(130+(1-(1-d)**2)*speed*Math.cos(a)),y=319+speed*d*Math.sin(a)+164*d*d;
  c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,(1-d)*2);c.rotate(side*(a+.7*d));
  const m=(4+seed(i+84)*42)*((1-d)**3)+1.8,w=1+seed(i+5)*2.4;
  poly(c,[[-m,0],[0,w],[w,0],[0,-w]],i%3?'#ffd252':'#fffad5');c.restore()
 }
 for(let i=0;i<2;i++){
  const d=(u-i*.075)/.52;
  if(d>=0&&d<1){
   c.save();c.globalAlpha*=1-d;let r=166+560*(1-(1-d)**2);
   ellipse(c,560,550,r,r*.152,'#ffbc08',10*(1-d));ellipse(c,560,550,r-2,r*.152-1,'#fff9cb',3);c.restore()
  }
 }
 title(c,u);
 c.restore()
}
function front(c,t){
 if(!(t>=lock&&t<D))return;
 let u=t-hit;
 c.save();c.globalCompositeOperation='lighter';
 if(u<0){
  let p=sat((t-lock)/(hit-lock));
  glow(c,560,340+p*10,80*p,72*p,'#ffb103',p);
  star(c,560,340+p*10,50*p,p,-.22+.22*p);
  glow(c,560,340+p*10,360*p,4,'#ffe277',p);
 }else{
  let a=1-ramp(u,.025,.275);
  glow(c,560,337,168,146,'#ffc82e',a);
  glow(c,560,337,498,7,'#ffda60',a);
  star(c,560,337,113,a,.18*u);
  for(let i=0;i<3;i++){
    let dt=u-.43-.115*i, k=Math.max(0,Math.sin(pi*sat(dt/.32)));
    if(k>.01)star(c,[413,955,250][i],[177,136,317][i],k*[49,47,30][i],k,dt*1.2)
  }
  for(let j=0;j<35;j++){
    let d=(u-seed(j)*.23)/(1.05+seed(j+1)*.55);
    if(d<=0||d>=1)continue;
    let s=(j%2?1:-1),x=560+s*(120+(1-(1-d)**3)*(118+seed(j+81)*350)),y=545-(102+seed(10+j)*420)*d+140*d*d;
    let k=(1-d)**1.5;
    glow(c,x,y,10,10,'#ff9100',k);c.fillStyle='rgba(255,232,142,'+k+')';c.fillRect(x-1.6,y-2,3.2,5);
  }
 }
 c.restore()
}
root.HiFiChoiceFX={back,front,offset,W,H,lock,hit,duration:D};
})(globalThis)


;/* HiFi-Action.glb の三角形とアニメーションを直接使う簡易3D表示。 */
(function(scope){
'use strict'
const clamp=x=>x<0?0:x>1?1:x;
const rise=(x,a,b)=>(x=clamp((x-a)/(b-a)),x*x*(3-2*x));
function rigid(t=[0,0,0],q=[0,0,0,1]){
 const [x,y,z,w]=q,h=2/(x*x+y*y+z*z+w*w);
 return [1-h*(y*y+z*z),h*(x*y-z*w),h*(x*z+y*w),t[0],h*(x*y+z*w),1-h*(x*x+z*z),h*(y*z-x*w),t[1],h*(x*z-y*w),h*(y*z+x*w),1-h*(x*x+y*y),t[2]]
}
function mult(a,b){
 const v=[];
 for(let i=0;i<12;i+=4)for(let j=0;j<4;j++)v.push(a[i]*b[j]+a[i+1]*b[4+j]+a[i+2]*b[8+j]+(j===3?a[i+3]:0))
 return v
}
function unpack(file){
 const bytes=typeof file==='string'?Uint8Array.from(atob(file),c=>c.charCodeAt(0)):file;
 const count=new DataView(bytes.buffer,bytes.byteOffset).getUint32(12,true);
 const g=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+count)));
 const data=g.accessors.map(a=>{
  const v=g.bufferViews[a.bufferView],T={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  return new T(bytes.buffer,bytes.byteOffset+28+count+(v.byteOffset||0)+(a.byteOffset||0),a.count*({VEC4:4,VEC3:3,VEC2:2,SCALAR:1}[a.type]))
 });
 const mesh=g.meshes.map(m=>m.primitives.map(p=>{
  let pos=data[p.attributes.POSITION],norm=data[p.attributes.NORMAL],idx=data[p.indices];
  return {pos,norm,idx,mat:['磨き鋼','継ぎ手','濃紺','磁器白','ひまわり','淡い白','白い光','つなぎ目','ガラス','映り込み','読み取り灯','光学レンズ','起動灯','縁取り'].indexOf(g.materials[p.material].name),xyz:new Float32Array(pos.length),rgb:new Float32Array(pos.length)}
 }));
 const anim={}; for(const a of g.animations)anim[a.name]=a.channels.map(c=>({node:c.target.node,path:c.target.path,times:data[a.samplers[c.sampler].input],v:data[a.samplers[c.sampler].output]}));
 return {scene:g.scenes[0].nodes,mesh,nodes:g.nodes,anim}
}
const pal=[[37,49,67],[6,18,31],[15,28,46],[252,241,220],[255,187,9],[247,246,242],[255,255,243],[167,169,176],[6,21,38],[220,235,255],[75,226,243],[18,83,143],[255,201,14],[137,161,180]];
function paintMesh(b,m,N,zbuf,rgba,hot){
 const {pos,norm,idx,mat,xyz,rgb}=b,base=pal[mat],pale=mat===3||mat===5,black=mat<3||mat===8||mat===11;
 const u=N/2-.5,heavy=mat===8?.84:black?.85:.79;
 for(let i=0;i<pos.length;i+=3){
  let x=pos[i],y=pos[i+1],z=pos[i+2];
  xyz[i]=u+(m[0]*x+m[1]*y+m[2]*z+m[3])*u;
  xyz[i+1]=u-(m[4]*x+m[5]*y+m[6]*z+m[7])*u;
  xyz[i+2]=m[8]*x+m[9]*y+m[10]*z+m[11];
  x=norm[i];y=norm[i+1];z=norm[i+2];
  const X=(m[0]*x+m[1]*y+m[2]*z)*2.55,Y=(m[4]*x+m[5]*y+m[6]*z)*2.55,Z=m[8]*x+m[9]*y+m[10]*z;
  const main=clamp((-.435*X+.72*Y+.536*Z+.24)*.81),fill=clamp(.75*X+.48*Y+.44*Z);
  const lit=mat===6||mat===9||mat===10?1:heavy-.135+.32*main+.105*fill+.099*Y;
  let glos=clamp(-X*.342+Y*.535+Z*.773);glos*=glos;glos*=glos;glos*=glos;glos*=glos;
  let rim=clamp(1-Math.abs(Z));rim*=rim;
  const spec=(glos*glos*(black?50:44)+glos*12+rim*(black?68:35))*(mat===8?.32:.85);
  const heat=hot*rim*95;
  rgb[i]=base[0]*lit+spec*.9+heat;rgb[i+1]=base[1]*lit+spec+heat*.66;
  rgb[i+2]=base[2]*lit+spec*1.12+heat*.09+(pale?15*(1-main):0)
 }
 for(let j=0;j<idx.length;j+=3){
  let a=idx[j]*3,b=idx[j+1]*3,d=idx[j+2]*3;
  const x=xyz[a],y=xyz[a+1],xx=xyz[b],yy=xyz[b+1],xxx=xyz[d],yyy=xyz[d+1];
  const l=Math.max(0,Math.ceil(Math.min(x,xx,xxx))),r=Math.min(N-1,Math.floor(Math.max(x,xx,xxx)));
  const lo=Math.max(0,Math.ceil(Math.min(y,yy,yyy))),hi=Math.min(N-1,Math.floor(Math.max(y,yy,yyy)));
  if(r<l||hi<lo)continue;
  const den=(yy-yyy)*(x-xxx)+(xxx-xx)*(y-yyy);
  if(den===0)continue;
  const wx=(yy-yyy)/den,wy=(xxx-xx)/den,vx=(yyy-y)/den,vy=(x-xxx)/den;
  for(let j=lo;j<=hi;j++){
   let w=wx*(l-xxx)+wy*(j-yyy),v=vx*(l-xxx)+vy*(j-yyy),k=j*N+l;
   for(let i=l;i<=r;i++,k++,w+=wx,v+=vx){
    if(w<-.00001||v<-.00001||w+v>1.00001)continue;
    const h=1-w-v,z=xyz[a+2]*w+xyz[b+2]*v+xyz[d+2]*h;
    if(z<=zbuf[k])continue;
    zbuf[k]=z;
    rgba[k*4]=rgb[a]*w+rgb[b]*v+rgb[d]*h;
    rgba[k*4+1]=rgb[a+1]*w+rgb[b+1]*v+rgb[d+1]*h;
    rgba[k*4+2]=rgb[a+2]*w+rgb[b+2]*v+rgb[d+2]*h;
    rgba[k*4+3]=255
   }
  }
 }
}
// The visor's glowing ovals and mouth use a shared white material. Separate
// only the eye triangles, retaining the original rest coordinates and normals.
function splitEyes(nodes,mesh){
 const head=nodes.find(n=>n.name==='NeckPivot_mesh');
 const light=head&&mesh[head.mesh].find(p=>p.mat===6);
 if(!light)return null;
 const {pos,idx}=light,eye=[],mouth=[];
 for(let i=0;i<idx.length;i+=3){
  const group=Math.abs(pos[idx[i]*3])>.20?eye:mouth;
  group.push(idx[i],idx[i+1],idx[i+2])
 }
 if(!eye.length||!mouth.length)return null;
 light.idx=new Uint32Array(mouth);
 const moving={...light,pos:pos.slice(),idx:new Uint32Array(eye)};
 // Match the curved front surface of the glass so that an eye doesn't
 // sink into it when moving inward or lift off it when moving outward.
 function depth(x,y){
  const u=Math.abs(x/1.0775),v=Math.abs((y-2.95)/.677);
  return .1815*Math.pow(Math.max(0,1-Math.pow(u**(2/.57)+v**(2/.57),.57/.83)),.415)-.041*(u*u+v*v)
 }
 const vertices=Array.from(new Set(eye),j=>j*3);
 const rest=vertices.map(i=>depth(pos[i],pos[i+1]));
 function move(x,y){
  if(x===0&&y===0){moving.pos.set(pos);return}
  for(let j=0;j<vertices.length;j++){
   const i=vertices[j],X=pos[i]+x,Y=pos[i+1]+y;
   moving.pos[i]=X;moving.pos[i+1]=Y;moving.pos[i+2]=pos[i+2]+depth(X,Y)-rest[j]
  }
 }
 return {id:head.mesh,moving,move}
}
function model(source,N=490){
 const {scene,mesh,nodes,anim}=unpack(source);
 const surface=document.createElement('canvas');surface.width=N;surface.height=N;
 const c=surface.getContext('2d'),img=c.createImageData(N,N),zbuf=new Float32Array(N*N);
 const eyes=splitEyes(nodes,mesh),rgba=new Uint32Array(img.data.buffer);
 let head=null,scale=1,light=0,center=null,area=null,previousX,previousY;
 // Save only the eye region before drawing the eyes. A pointer movement
 // needs a small depth-tested pass even with a lens or a hand in front.
 const clean=new Uint32Array(Math.ceil(.4*N+8)**2),depth=new Float32Array(clean.length);
 function cacheEyes(){
  previousX=previousY=undefined;
  center=null;area=null;
  if(!head)return;
  const m=head;
  const x=.5*(1+m[1]*2.937+m[2]*.89+m[3]),y=.5*(1-m[5]*2.937-m[6]*.89-m[7]);
  if(m[10]>.05)center={x,y};
  // Project the bounding volume of the two eyes, including their travel.
  const pad=j=>Math.ceil((.72*Math.abs(m[j])+.33*Math.abs(m[j+1])+.11*Math.abs(m[j+2]))*N/2)+3;
  const rx=pad(0),ry=pad(4),cx=Math.floor(x*N),cy=Math.floor(y*N);
  const l=Math.max(0,cx-rx),r=Math.min(N,cx+rx+1),u=Math.max(0,cy-ry),d=Math.min(N,cy+ry+1);
  if(l>=r||u>=d)return;
  area={l,u,w:r-l,h:d-u};
  for(let row=u,at=0;row<d;row++,at+=r-l){
   const p=row*N+l;
   clean.set(rgba.subarray(p,p+r-l),at);
   depth.set(zbuf.subarray(p,p+r-l),at)
  }
 }
 function gaze(dx=0,dy=0,full=false){
  if(!head||!area){if(full)c.putImageData(img,0,0);return surface}
  const m=head,{l,u,w,h}=area;
  // Undo the projected head roll and foreshortening. Near profile, ease
  // towards neutral instead of flipping the gaze as the head turns away.
  const mag=Math.max(1,Math.hypot(dx,dy));
  const gain=clamp((m[10]-.06)/.33)/(mag*scale*Math.max(.52,m[10]));
  let x=(m[5]*dx*.171+m[1]*dy*.108)*gain;
  let y=(-m[4]*dx*.171-m[0]*dy*.108)*gain;
  // Maintain a clear gap to the smile even if the robot is leaning.
  const limit=Math.max(1,Math.hypot(x/.177,y/.127),(Math.abs(x)+.82*Math.max(0,-y))/.17);
  x/=limit;y/=limit;
  if(!full&&x===previousX&&y===previousY)return surface;
  previousX=x;previousY=y;
  if(!full)for(let j=0;j<h;j++){
   const i=(u+j)*N+l;
   rgba.set(clean.subarray(j*w,j*w+w),i);
   zbuf.set(depth.subarray(j*w,j*w+w),i)
  }
  eyes.move(x,y);
  paintMesh(eyes.moving,head,N,zbuf,img.data,light);
  if(full)c.putImageData(img,0,0);
  else c.putImageData(img,0,0,l,u,w,h);
  return surface
 }
 const bits={Automation:1,Support:2,Search:4,Connect:8,Improve_L:16,Improve_R:16}
 const offsets={Automation:[2.55,.3,0],Support:[2.3,.8,0],Search:[-2.3,.8,0],Connect:[-2.55,.3,0],Improve_L:[-1.61,.23,1.08],Improve_R:[1.61,.23,1.08]};
 function render(mask,t=3,yaw=0,dx=0,dy=0){
  const clip=anim['Pose_'+('0'+mask).slice(-2)],transform={};
  // Sample the actual clip times and clamp to the last keyframe, including on rotation.
  if(clip&&t>=.36){
   const times=clip[0].times,age=t-.36;
   let j=1;
   while(j<times.length-1&&times[j]<age)j++;
   const at=j-1,f=clamp((age-times[at])/(times[j]-times[at]));
   for(const {node,path,v} of clip){
    const k=path==='rotation'?4:3,p=[];
    for(let s=0;s<k;s++)p.push(v[at*k+s]*(1-f)+v[j*k+s]*f);
    (transform[node]??={})[path]=p
   }
  }
  let dip=rise(t,.365,.668)-rise(t,.67,.785),arm=rise(t,.68,.808)-rise(t,1.31,1.92);
  const hot=rise(t,.67,.8)-rise(t,1.04,1.68),offset=(1-rise(t,0,.36));
  const rad=Math.atan((2.922+.70*dip-1.92*arm)/18),sh=2/(5.31+.196*dip-.061*arm+(.1*rise(t,.36,.89)+.38*Math.sin(yaw)**2)*(mask?1:0));
  const a=Math.cos(rad),s=Math.sin(rad),center=1.818-.08*dip+.068*arm;
  const view=[1,0,0,0,0,a,-s,-a*center,0,s,a,-s*center];
  img.data.fill(0);zbuf.fill(-1e5);head=null;
  function draw(id,parent){
   let n=nodes[id],tr=transform[id]||n,rot=tr.rotation||n.rotation,p=tr.translation||n.translation;
   if(bits[n.name]){
    if(!(mask&bits[n.name])||t<.012)return;
    if(offset>0)p=offsets[n.name].map(x=>x*offset)
   }
   if(n.name==='Turntable')rot=[0,Math.sin(yaw/2),0,Math.cos(yaw/2)];
   const m=mult(parent,rigid(p,rot));
   if(n.mesh!=null){
    const world=mult(view,m);
    const prim=mesh[n.mesh];
    for(let k=0;k<8;k++)world[k]*=sh;
    if(eyes&&n.mesh===eyes.id){head=world;light=hot;scale=sh}
    for(const b of prim)paintMesh(b,world,N,zbuf,img.data,hot)
   }
   if(n.children)for(const i of n.children)draw(i,m)
  }
  for(const i of scene)draw(i,rigid());
  cacheEyes();return gaze(dx,dy,true)
 }
 return {render,gaze,eyeCenter:()=>center,clips:Object.keys(anim)}
}
scope.robotModel=model
})(globalThis)


;/* Standalone demo canvas and lighting. */
const fx=HiFiChoiceFX, gold='#ffd323',W=1120,H=620,ink='#0b1424',pi=Math.PI;
const sat=x=>Math.max(0,Math.min(1,x)),rise=x=>(x=sat(x),x*x*(3-2*x));
const buf=document.createElement('canvas');buf.width=W;buf.height=H;
const bg=buf.getContext('2d');
function drawStage(c){
 const grad=(y,e,...cols)=>{let g=c.createLinearGradient(0,y,0,e);cols.forEach((cl,i)=>g.addColorStop(i/(cols.length-1),cl));return g};
 const poly=(points,fill)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill()};
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function line(pts,col,w){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 function halo(x,y,w,h,col){c.save();c.translate(x,y);c.scale(w,h);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');rect(-1,-1,2,2,g);c.restore()}
 function ring(x,y,r,s,color,z){c.beginPath();c.ellipse(x,y,r,s,0,0,2*pi);c.strokeStyle=color;c.lineWidth=z;c.stroke()}
 rect(0,0,1120,620,grad(0,620,'#0b1626','#182f49','#0d1a2d'));
 halo(560,238,569,517,'#457191b4');
 for(let i=-8;i<=8;i++)rect(560+72*i,0,1,498,'#95bfe91f');
 for(let i=0;i<8;i++)rect(0,58+i*65,1120,1,'#95bfe91c');
 for(let side of [-1,1]){
  c.save();c.translate(560,0);c.scale(side,1);
  poly([[318,0],[520,0],[340,494],[128,494]],'#8cc5e30b');
  poly([[350,0],[360,0],[195,465],[185,465]],'#d3f9ff0b');
  poly([[509,0],[560,0],[560,496],[411,496],[411,416],[446,370],[446,74]],'#0c192c');
  line([[507,1],[442,73],[442,367],[405,415],[405,498]],'#44596c',2);
  line([[543,1],[478,81],[478,344],[429,431],[429,497]],'#263b52',4);
  line([[526,1],[460,82],[460,208]],'#070e19',9);
  line([[553,32],[495,100],[495,313],[485,325]],'#3b556c',2);
  line([[487,254],[487,339],[452,389]],'#0a1426',7);
  rect(510,107,40,192,'#070d19');
  for(let i=0;i<12;i++)rect(514,112+i*15,32,7,'#223147');
  for(let x=0;x<4;x++)poly([[460,445+x*13],[560,445+x*13],[560,453+x*13],[456,453+x*13]],'#344660');
  poly([[299,0],[506,0],[457,54],[360,54]],'#111e2f');
  line([[314,0],[356,38],[474,38]],'#7995ab',2);
  line([[0,30],[106,30],[153,11],[295,11],[343,54],[458,54]],'#688da744',2);
  line([[307,0],[355,42],[461,42]],'#070d1d',5);
  for(let j=0;j<3;j++)poly([[369+j*26,15],[387+j*26,15],[376+j*26,30],[358+j*26,30]],'#ffc521');
  rect(459,100,7,101,'#c2eeff');halo(461,143,34,143,'#61c2ff72');
  rect(459,209,7,16,'#ffce16');
  for(let j=0;j<4;j++){let x=297+j*23;poly([[x,359],[x+13,359],[x-5,388],[x-18,388]],'#bed2d815')}
  for(let j=0;j<9;j++)rect(327,134+19*j,j%4?12:29,2,'#e8f8ff52');
  poly([[318,209],[302,219],[318,229]],'#ffd017');
  line([[274,102],[274,83],[249,83]],'#acdcff77',2);
  line([[274,402],[274,426],[249,426]],'#acdcff77',2);
  line([[147,464],[222,464],[259,438],[560,438]],'#071222',7);
  line([[167,471],[223,471],[260,445],[560,445]],'#48627e',2);
  line([[0,487],[340,487],[370,472],[560,472]],'#91aec030',3);c.restore()
 }
 rect(0,493,1120,127,grad(493,620,'#23364c','#132538','#0a1523'));
 for(let i=-12;i<=12;i++)line([[560+i*55,493],[560+i*150,620]],'#bed4e21a',1.6);
 for(let i of [504,530,572,613])rect(0,i,1120,1,'#91b7d421');
 halo(560,512,498,99,'#769abb84');
 ring(560,531,335,64,'#bad3ee4f',1.5);
 c.setLineDash([12,10]);ring(560,531,358,71,'#b4d4ff59',2);c.setLineDash([]);
 halo(560,551,298,63,'#010915f5');halo(560,560,270,45,'#010612ff');
 rect(0,584,1120,36,grad(584,620,'#0a162500','#0a1625'));
}
drawStage(bg);
const el=id=>document.getElementById(id),scene=el('scene'),ctx=scene.getContext('2d',{alpha:false});
const parts=Array.from(document.querySelectorAll('.part'));
const sound=el('sound'),clearKey=el('clear'),startKey=el('start');
const robotSide=580,ox=270,oy=7;
function sparkle(x,y,t){
 const c=ctx;
 let p=sat((t-.335)/.235);if(p<=0||p>=1)return;
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,(1-p)*1.6);
 let g=c.createRadialGradient(0,0,0,0,0,75);g.addColorStop(0,'#ffe7a5');g.addColorStop(1,'#ff8b0800');
 c.fillStyle=g;c.fillRect(-75,-75,150,150);
 for(let a=0;a<11;a++){
  let d=13+73*p*(1+.3*Math.cos(a*5));c.rotate(pi*2/11);
  c.beginPath();c.moveTo(d,0);c.lineTo(d+38*(1-p),0);c.strokeStyle=a%2?'#fff9e9':'#ffcc18';c.lineWidth=1+a%4;c.stroke()
 }c.restore()
}
const points=[[698,363],[716,174],[416,174],[420,371],[560,485]];
function renderScene({display,t,angle},actor){
 const c=ctx; c.save();c.drawImage(buf,0,0);
 const v=fx.offset(t);c.translate(v.x,v.y);fx.back(c,t);
 actor(c,display,t,angle);
 if(t>.33&&t<.59)for(let i=0;i<5;i++)if(display&(1<<i)){
  if(i===4){sparkle(508,485,t);sparkle(612,485,t)}else sparkle(...points[i],t)
 }
 fx.front(c,t);c.restore()
}


;const hints=['伝票の品名や数量を読み取り、いつもの台帳に下書きします。','問い合わせ内容に合わせて、返信の下書きを作ります。','ふだんの言葉で、必要な資料を社内から探します。','受注表から出荷用の一覧に、注文内容を転記します。','担当者ごとに、確認待ちの仕事を一覧にします。'];
const model=robotModel(modelData,window.innerWidth<=600?368:540);
const note=el('note'),rotateKey=el('rotate'),audioFx=new Audio(finishSound);
audioFx.volume=.72;
function quiet(){audioFx.pause();try{audioFx.currentTime=0}catch{}}
function show(s){
 parts.forEach((b,i)=>b.setAttribute('aria-pressed',String(!!(s.mask&1<<i))))
 const creating=s.phase==='assembling',complete=s.phase==='ready';
 startKey.disabled=!s.mask||creating;clearKey.disabled=!s.mask;
 startKey.textContent=creating?'合体中…':complete?'もう一度見る':'こんな相棒を作りたい'
 rotateKey.disabled=creating;
 el('rotateText').textContent=s.motion?(s.rotating?'正面で止める':'回す'):'向きを変える';
 sound.setAttribute('aria-pressed',String(s.sound));el('soundText').textContent=s.sound?'効果音あり':'効果音なし'
 let copy='任せたい仕事をひとつ選ぶところから。'
 if(s.mask)copy=s.jobs.length===1?hints[Math.log2(s.mask)]:s.jobs.join('・')+' を選択中'
 if(creating)copy='選んだ仕事に合わせて、相棒を組み立てています。'
 if(complete)copy=s.result;
 note.classList.toggle('done',complete);note.textContent=copy;
 scene.setAttribute('aria-label',complete?s.result:'回転台の相棒')
}
// コピーの上の目はSVG、製作所の目はGLBモデルの2つの発光面。
let gazeTarget=null,lastFrame=null;
function paint(s){
 lastFrame=s;
 const g=s.t<0?gazeTarget:null;
 renderScene(s,(c,display,t,angle)=>{
   const pose=model.render(display,t<0?3:t,angle,g?.x||0,g?.y||0);
   c.drawImage(pose,ox,oy,robotSide,robotSide)
 });
 if(gazeTarget&&s.t<0)followEyes.wake();
}
const state=HiFiChoice.init({view:show,paint,play:()=>audioFx.play(),silence:quiet})
if(followEyes){
 gazeTarget=followEyes.attach(scene,r=>{
   if(!lastFrame||lastFrame.t>=0)return null;
   const center=model.eyeCenter();
   if(!center)return null;
   return [r.left+(ox+robotSide*center.x)/W*r.width,r.top+(oy+robotSide*center.y)/H*r.height];
 },(dx,dy)=>{
   if(!lastFrame || lastFrame.t>=0)return;
   const pose=model.gaze(dx,dy);
   renderScene(lastFrame,c=>c.drawImage(pose,ox,oy,robotSide,robotSide));
 },.104);
}
parts.forEach((btn,i)=>{
 btn.addEventListener('click',()=>state.toggle(i))
 function hint(){if(state.state().phase==='choose')note.textContent=hints[i]}
 function restore(){if(state.state().phase==='choose')show(state.state())}
 btn.addEventListener('mouseenter',hint);btn.addEventListener('focus',hint)
 btn.addEventListener('mouseleave',restore);btn.addEventListener('blur',restore)
})
startKey.addEventListener('click',()=>state.assemble())
clearKey.addEventListener('click',()=>state.choose(0))
sound.addEventListener('click',()=>state.audio())
rotateKey.addEventListener('click',()=>state.rotate())

// 説明は読み始めたら順に表示。回転台は画面に見えている間だけ回す。
if('IntersectionObserver' in window){
 if(state.state().motion){
  const reason=document.querySelector('[data-hifi-reason]');
  const listen=new IntersectionObserver(entries=>{
    if(entries.some(x=>x.isIntersecting)){reason.classList.add('seen');listen.disconnect()}
  },{threshold:.06});
  listen.observe(reason);
 }
 const watch=new IntersectionObserver(entries=>state.visible(entries.some(x=>x.isIntersecting)));
 watch.observe(scene);
}

} catch(error) {
 document.getElementById('note').textContent='相棒を読み込めませんでした。再読み込みをお試しください。';
 const action=document.getElementById('start');action.disabled=false;action.textContent='再読み込み';action.onclick=()=>location.reload();
}
})();