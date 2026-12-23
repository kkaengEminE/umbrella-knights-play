/* True pixel sheets exported from art/pixel/*.aseprite by tools/pixel/export.sh.
   One 256px cell per pose, foot pivot at (128,200), one sheet pixel = one canvas pixel.
   Draw at integer scale only; neighbouring poses are already separated in the sheet. */
(function(root){
const CELL=256,COLS=5,PIVOT=[128,200],sheets=['seol','muyeong','honga'];
const pose=(hero,i)=>({file:'px/'+sheets[hero]+'.png',pose:i,x:i%COLS*CELL,y:Math.floor(i/COLS)*CELL,w:CELL,h:CELL,px:PIVOT[0],py:PIVOT[1],scale:1});
// Pose order is shared by the three heroes (see the tags in the .aseprite files):
// 0-1 idle, 2-5 run, 6-8 light, 9-11 heavy, 12-13 jump, 14 dash, 15 hurt, 16 skill1, 17 skill2, 18 block, 19 down.
const characterClips=sheets.map((_,hero)=>{const select=ids=>ids.map(i=>pose(hero,i));return{
 idle:{loop:true,durations:[450,450],frames:select([0,1])},
 run:{loop:true,durations:[140,140,140,140],frames:select([2,3,4,5])},
 light:{loop:false,durations:[85,110,85],active:[1],frames:select([6,7,8])},
 heavy:{durations:[200,160,190],active:[1],frames:select([9,10,11])},
 jump:{durations:[180,180],frames:select([12,13])},
 dash:{durations:[120,110],frames:select([14,3])},
 hurt:{durations:[140,140],frames:select([15,0])},
 skill0:{durations:[120,120,120],active:[1],frames:select([6,7,8])},
 skill1:{durations:[180,150,150],active:[1],frames:select([9,16,11])},
 skill2:{durations:[240,180,180],active:[1],frames:select([9,17,11])},
 block:{loop:true,durations:[300],frames:select([18])},
 block_hit:{durations:[120],frames:select([18])},
 down:{durations:[500],frames:select([19])}
}});
const clips=characterClips[0];

function frameAt(clip,seconds){const total=clip.durations.reduce((a,b)=>a+b,0);let t=Math.max(0,seconds*1000);t=clip.loop?t%total:Math.min(t,total-.001);let frame=0;while(frame<clip.durations.length-1&&t>=clip.durations[frame])t-=clip.durations[frame++];return frame}

// 이동 중 우산: 시트의 umbrella 태그 세 장(20 접힘 · 21 반쯤 · 22 펼침)을 캐릭터 뒤에 1배로 그린다.
// 붙는 자리는 Aseprite 원본의 attach 레이어 점(px/attach.js)에서 온다: 접힌 우산은 허리, 편 우산은 머리 꼭대기.
// 몸보다 먼저 불러야 자루가 얼굴을 가리지 않는다.
const UMBRELLA=[20,21,22],attachTable=root.PartyPixelAttach||(typeof require!=='undefined'?(()=>{try{require('./assets/pixel/px/attach.js');return globalThis.PartyPixelAttach}catch(e){return null}})():null)||{};
function umbrellaAt(hero,action,seconds,opening){
 const set=characterClips[hero]||clips,clip=set[action]||set.idle,body=clip.frames[frameAt(clip,seconds)];
 const a=Math.max(0,Math.min(1,opening)),stage=a<.3?0:a<.7?1:2,table=(attachTable[sheets[hero]]||{})[stage?'head':'hip'];
 const at=(table&&table[body.pose])||(stage?[0,-120]:[-4,-51]);
 return{stage,frame:pose(hero,UMBRELLA[stage]),dx:at[0],dy:at[1]};
}
function travelUmbrella(ctx,hero,x,y,face,scale,opening,time,action='idle',seconds=0){
 const u=umbrellaAt(hero,action,seconds,opening),f=u.frame,im=images[f.file];
 if(!im||!im.complete||!im.naturalWidth)return false;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(x),Math.round(y));ctx.scale(face*scale,scale);
 ctx.drawImage(im,f.x,f.y,CELL,CELL,u.dx-PIVOT[0],u.dy-PIVOT[1],CELL,CELL);ctx.restore();return true;
}
const images={};
if(typeof Image!=='undefined') for(const set of characterClips)for(const clip of Object.values(set))for(const f of clip.frames){
 const file=f.file||clip.file;if(!images[file]){let im=new Image();im.src='assets/pixel/'+file;images[file]=im}
}
function draw(ctx,action,seconds,x,y,face=1,scale=1,hero=0){
 const set=characterClips[hero]||clips,clip=set[action]||set.idle,f=clip.frames[frameAt(clip,seconds)],im=images[f.file||clip.file];
 if(!im||!im.complete||!im.naturalWidth)return false;

 ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(x),Math.round(y));ctx.scale(face*scale,scale);
 if(action==='block_hit')ctx.translate(-Math.round(7*Math.max(0,1-seconds/.12)),0);
 ctx.drawImage(im,f.x,f.y,f.w,f.h,-f.px*f.scale,-f.py*f.scale,f.w*f.scale,f.h*f.scale);ctx.restore();return true;
}

// Effects are snapped to a 3px grid; no extra image frames or blur are needed.
function fx(ctx,action,t,x,y,face=1,scale=1,hero=0){
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(face*scale,scale);
 const palette=hero===1?{'#70d9ff':'#767784','#ecffff':'#cbc7d8','#a9e8ff':'#777182','#bcefff':'#9d96aa'}:hero===2?{'#70d9ff':'#ed6275','#ecffff':'#ffd2a5','#a9e8ff':'#f0878f','#bcefff':'#f7b6a3'}:{};
 const dot=(x,y,size,color)=>{ctx.fillStyle=palette[color]||color;ctx.fillRect(Math.round(x/3)*3,Math.round(y/3)*3,size,size)};
 const line=(x1,y1,x2,y2,color,size=3)=>{const n=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)/3));for(let i=0;i<=n;i++)dot(x1+(x2-x1)*i/n,y1+(y2-y1)*i/n,size,color)};
 const crystal=(x,y,h)=>{line(x,y,x-8,y-h+10,'#2e8dd2',6);line(x-8,y-h+10,x,y-h,'#d6ffff',3);line(x,y-h,x+9,y-h+14,'#9eeeff',3);line(x+9,y-h+14,x,y,'#5ecbfa',5)};

 if(hero>0&&action.startsWith('skill')){
 const n=Number(action.slice(-1)),u=t-[.12,.18,.24][n];
 if(u>=0&&u<.9){ctx.globalAlpha=1-u/.9;
 if(hero===1){
  if(n===0){let xx=u*230;line(xx-45,0,xx+55,-110,'#171824',9);line(xx-40,0,xx+60,-110,'#bbb4d0',3)}
  else{for(let i=0;i<28;i++){let a=i*Math.PI/14,r=n===1?55+(i%3)*10:Math.max(8,110-u*110);dot(Math.cos(a)*r,-55+Math.sin(a)*r,9+i%3*3,'#11121c');if(i%3===0)dot(Math.cos(a)*(r+5),-55+Math.sin(a)*(r+5),3,'#858294')}}
 }else{
  if(n===1){for(let i=0;i<20;i++){let a=i*Math.PI/10;line(Math.cos(a)*65,-55+Math.sin(a)*65,Math.cos(a)*(i%2?76:70),-55+Math.sin(a)*(i%2?76:70),'#ef7b88',4)}}
  else{for(let i=0;i<(n===2?11:6);i++){let xx=n===2?(i-5)*26:15+i*30;if(u<i*.025)continue;let h=40+20*Math.sin(i*2);line(xx,0,xx+8,-h,'#b92d4e',7);line(xx+8,-h,xx+17,-h+12,'#ffa7a0',3);line(xx+4,-h/2,xx-9,-h/2-8,'#e56b7b',3)}}
 }
 }
 ctx.restore();return;
 }
 if(action==='light'||action==='heavy'){
  const start=action==='heavy'?.20:.085,duration=action==='heavy'?.22:.15,u=(t-start)/duration;
  if(u>=0&&u<1){ctx.globalAlpha=1-u;for(let i=0;i<24;i++){const a=-1.6+i*.115,r=action==='heavy'?100:76;dot(Math.cos(a)*r,Math.sin(a)*r-48,6,'#70d9ff');if(i%2===0)dot(Math.cos(a)*(r+7),Math.sin(a)*(r+7)-48,3,'#ecffff')}}
 }else if(action==='dash'){for(let i=0;i<5;i++){ctx.globalAlpha=Math.max(0,1-t/.3)*.6;line(-20-i*15,-30-i%3*18,-65-i*15,-30-i%3*18,'#a9e8ff',3)}}
 else if(action==='jump'){for(let i=0;i<7;i++){ctx.globalAlpha=Math.max(0,1-t/.7);dot(-18+i*6,8+t*65+i%2*9,3,'#bcefff')}}
 else if(action==='hurt'){if(t<.22){ctx.globalAlpha=1-t/.22;for(let i=0;i<8;i++){let a=i*Math.PI/4;line(Math.cos(a)*12,-60+Math.sin(a)*12,Math.cos(a)*30,-60+Math.sin(a)*30,'#fff0c6',3)}}}
 else if(action==='skill0'&&t>=.12){let u=t-.12;if(u<.65){ctx.globalAlpha=1-u/.65;let xx=30+u*230;line(xx-50,-48,xx+25,-48,'#69ceff',6);line(xx+25,-48,xx+5,-65,'#e0ffff');line(xx+25,-48,xx+5,-31,'#e0ffff')}} 
 else if(action==='skill1'&&t>=.18){let u=t-.18;if(u<.8){ctx.globalAlpha=1-u/.8;for(let i=0;i<6;i++)if(u>i*.055)crystal(15+i*32,0,35+18*Math.sin(i*2))}}
 else if(action==='skill2'&&t>=.24){let u=t-.24;if(u<.9){ctx.globalAlpha=1-u/.9;for(let i=0;i<12;i++){let a=i*Math.PI/6,r=35+u*125;crystal(Math.cos(a)*r,-55+Math.sin(a)*r,28)} }}
 ctx.restore();
}
const apis=characterClips.map((set,hero)=>({clips:set,frameAt,draw:(ctx,a,t,x,y,face=1,scale=1)=>draw(ctx,a,t,x,y,face,scale,hero),fx:(ctx,a,t,x,y,face=1,scale=1)=>fx(ctx,a,t,x,y,face,scale,hero)}));
root.SeolPixel=apis[0];
root.PartyPixel={forHero:hero=>apis[hero]||apis[0],travelUmbrella,umbrellaAt,characters:['설','무영','홍아']};
root.SeolPixel.forHero=root.PartyPixel.forHero;
if(typeof module!=='undefined')module.exports=root.SeolPixel;
})(typeof window!=='undefined'?window:globalThis);
