(function(root){
// True pixel sheets from art/pixel/*.aseprite: 256px cells, foot pivot (128,200), drawn 1:1.
// 시트는 이름으로 불러 쓴다. 색 바꿈 판(<원본>--<판>)이 없으면 원본으로 그린다.
const GY=526,cache={};
function sheet(name){if(typeof Image==='undefined')return null;let s=cache[name];if(!s){s=cache[name]=new Image();s.onerror=()=>{s.failed=true};s.src='assets/pixel/px/'+name+'.png'}return s}
const ready=s=>s&&!s.failed&&s.complete&&s.naturalWidth>0;
function pick(name){const s=sheet(name);if(ready(s))return s;if(s&&s.failed&&name.includes('--')){const b=sheet(name.split('--')[0]);if(ready(b))return b}return null}
function preload(names){for(const n of names)if(n)sheet(n)}
// 시트의 한 칸을 발 기준점에 맞춰 1배로 그린다. 그리지 못하면 false.
function cell(c,name,frame,x,y,face=1,alpha=1){const s=pick(name);if(!s)return false;c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));c.scale(face,1);if(alpha<1)c.globalAlpha=alpha;c.drawImage(s,frame*256,0,256,256,-128,-200,256,256);c.restore();return true}
preload(['forest-wisp','forest-guardian']);
// 지역 테마: [하늘, 먼 띠, 가까운 띠, 밝은 강조]
const themes=[['#142536','#254752','#47706b','#829d7a'],['#202338','#39394f','#596272','#b1ad8e'],['#282333','#443449','#6e4a59','#b98e89']];
const THEME={
 bridge:{pal:['#172a3a','#2b4d5a','#4c7672','#93aa86'],kind:'bridge'},
 forest:{pal:themes[0],kind:'forest'},
 corridor:{pal:themes[1],kind:'hall'},
 garden:{pal:themes[2],kind:'garden'},
 observatory:{pal:['#111a2e','#22355a','#48688c','#dfeaf2'],kind:'snow'},
 tower:{pal:['#17131c','#2b2330','#59463a','#d8b06a'],kind:'tower'}
};
const legacy=['forest','corridor','garden'];
function themeOf(t){return THEME[typeof t==='number'?legacy[t%3]:t]||THEME.forest}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x/2)*2,Math.round(y/2)*2,Math.ceil(w/2)*2,Math.ceil(h/2)*2)}
// Layered pixel scenery uses stable world coordinates: scenery never swims with time.
function roof(c,x,y,w,color){for(let r=0;r<7;r++)rect(c,x+r*10,y-r*8,w-r*20,8,color)}
function lamp(c,x,y,time,lit=true){rect(c,x,y,4,70,'#263340');rect(c,x-8,y,20,4,'#9d8567');rect(c,x-6,y+4,16,22,'#594b3e');if(lit){rect(c,x-4,y+6,12,16,Math.sin(time*2+x)>.4?'#e6c681':'#cda864');rect(c,x-2,y+8,4,10,'#ffe2a0')}else rect(c,x-4,y+6,12,16,'#2f3340')}
function trees(c,W,cam,layers){
 for(const layer of layers){const step=layer===0?190:320,offset=cam*[.12,.28,.5][layer],col=['#29444b','#20393f','#172e34'][layer];
  for(let i=-1;i<Math.ceil(W/step)+2;i++){const x=i*step-offset%step,w=20+layer*10;rect(c,x,0,w,526,col);
   for(let n=0;n<5;n++){rect(c,x-12*n,100+n*12,18,12,col);rect(c,x+w+n*14,220-n*12,18,12,col)}
   for(let n=0;n<7;n++){rect(c,x-64+n*18,34+n%3*14,42,16,col);rect(c,x+6,120+n*54,6,24,'#35504d')}
   if(layer===2){rect(c,x-16,514,w+32,12,col);for(let n=0;n<4;n++)rect(c,x+w+18+n*10,180+n*14,4,30,'#42665a')}}}
}
function halls(c,cam,p,kind){
 for(let layer=0;layer<2;layer++)for(let i=-1;i<9;i++){const x=i*230-(cam*(layer?.36:.16))%230,h=180+(i+10)%3*48,base=layer?'#29313e':p[0];
  rect(c,x,510-h,146,h,base);roof(c,x-12,510-h,170,base);
  for(let y=530-h;y<490;y+=36)for(let k=0;k<3;k++){rect(c,x+20+k*40,y,14,22,p[2]);rect(c,x+22+k*40,y+2,8,14,kind==='hall'?'#55607a55':'#c5ae6d55')}
  rect(c,x+8,510-h,6,h,'#55515c');
  if(kind==='garden'){rect(c,x+60,400-h,26,100,base);rect(c,x+68,384-h,10,18,p[3]);rect(c,x+54,456-h,38,8,p[3]);
   if(layer)for(let n=0;n<6;n++){rect(c,x+150+n%2*8,300+n*36,4,36,'#4b5a3c');if(n%2)rect(c,x+146+n%3*6,306+n*36,6,6,'#c0475a')}}}
 if(kind==='garden'){const x=710-cam*.06;rect(c,x,122,150,390,'#302939');roof(c,x-24,122,198,'#6c5362');rect(c,x+36,160,78,120,'#171c2c');rect(c,x+55,184,40,52,'#ab8566');rect(c,x+45,232,60,10,'#d0aa7c');rect(c,x+72,244,8,14,'#d0aa7c');for(let y=300;y<510;y+=36)rect(c,x+12,y,126,4,'#594253')}
}
function snowfield(c,W,cam,p){
 // 먼 산과 관측소 돔, 눈 얹은 침엽수
 for(let i=-1;i<6;i++){const x=i*360-(cam*.07)%360;for(let n=0;n<11;n++){rect(c,x+n*16,470-n*26,360-n*32,26,'#1b2a4a');if(n>7)rect(c,x+n*16+6,470-n*26,360-n*32-12,8,p[3])}}
 const d=880-cam*.1;for(let r=0;r<6;r++)rect(c,d+r*10,250-r*10,150-r*20,10,'#3a5278');rect(c,d,260,150,120,'#2a3f63');rect(c,d+64,200,10,60,'#0e1424');rect(c,d+20,290,14,22,'#e8d48a');rect(c,d+112,290,14,22,'#e8d48a');rect(c,d-10,376,170,8,p[3]);
 for(let layer=0;layer<2;layer++)for(let i=-1;i<8;i++){const step=layer?300:210,x=i*step-(cam*(layer?.45:.24))%step,col=layer?'#16243a':'#20324f';
  rect(c,x+26,360,8,166,col);for(let n=0;n<6;n++){rect(c,x+30-(n+1)*9,470-n*36,(n+1)*18,30,col);rect(c,x+30-(n+1)*9+4,470-n*36,(n+1)*18-8,4,p[3])}}
}
function belfry(c,W,cam,time,p){
 // 탑 안: 돌벽, 큰 톱니, 높은 창, 매달린 작은 종
 for(let i=-1;i<8;i++){const x=i*200-(cam*.1)%200;rect(c,x,0,8,526,'#241d28');for(let y=40;y<526;y+=60)rect(c,x+8,y,192,2,'#241d28')}
 for(let i=-1;i<5;i++){const x=i*520-(cam*.2)%520;rect(c,x+70,90,90,300,'#0e0d15');rect(c,x+78,98,74,284,'#2a3350');rect(c,x+112,98,6,284,'#0e0d15');rect(c,x+78,230,74,6,'#0e0d15');for(let r=0;r<5;r++)rect(c,x+70+r*9,90-r*8,90-r*18,8,'#0e0d15')}
 for(let i=-1;i<4;i++){const x=i*640-(cam*.32)%640,cx=x+360,cy=300,turn=Math.floor(time*2)%2;
  for(let r=0;r<9;r++)for(let k=0;k<9;k++){const d=(r-4)**2+(k-4)**2;if(d<17&&d>5)rect(c,cx+(k-4)*22,cy+(r-4)*22,22,22,'#3d3134')}
  for(let n=0;n<8;n++){const a=n*Math.PI/4+(turn?Math.PI/8:0);rect(c,cx+Math.cos(a)*104-8,cy+Math.sin(a)*104-8,20,20,'#3d3134')}rect(c,cx-10,cy-10,22,22,p[2])}
 for(let i=-1;i<8;i++){const x=i*250-(cam*.5)%250,len=60+(i+9)%3*40;rect(c,x+40,0,2,len,'#6d5a44');rect(c,x+32,len,18,6,p[3]);rect(c,x+30,len+6,22,14,'#8a6c3c');rect(c,x+28,len+20,26,4,p[3]);rect(c,x+39,len+24,4,6,'#3a2c22')}
}
function background(c,W,H,cam,time,stage,town=false){
 // 마지막 마을(5장 뒤)은 비가 그친 맑은 낮이다. 그 밖의 마을은 저녁 하늘.
 const th=themeOf(stage),clear=town&&stage===5,p=town?(clear?['#2e5f8c','#6aa7cc','#a9d3d0','#fff3b8']:['#273c4b','#49616b','#627e79','#dfc995']):th.pal,kind=town?'town':th.kind;
 // 맑은 하늘은 위쪽 짙은 파랑을 한 단 더 내려, 그 위에 얹히는 화면 글자가 읽히게 한다
 rect(c,0,0,W,H,p[0]);for(let y=clear?184:120;y<H;y+=64)rect(c,0,y,W,64,y<320?p[1]:p[2]);
 if(kind!=='tower')for(let r=0;r<8;r++)for(let k=0;k<8;k++)if((r-3.5)**2+(k-3.5)**2<15)rect(c,920-cam*.05+k*6,60+r*6,6,6,p[3]);
 if(kind!=='tower'&&kind!=='snow')for(let i=-1;i<9;i++){const x=i*210-(cam*.08)%210;for(let n=0;n<6;n++)rect(c,x+n*18,280-n*14,220-n*36,250+n*14,p[0])}
 if(kind==='forest'){trees(c,W,cam,[0,1,2]);for(let i=0;i<24;i++){const x=((i*137-cam*.4)%W+W)%W;rect(c,x,190+i*47%240,2,2,'#c9cc8c')}}
 else if(kind==='bridge'){trees(c,W,cam,[0]);
  // 골짜기 아래로 흐르는 불어난 강
  rect(c,0,430,W,96,'#1d3a4a');for(let i=0;i<26;i++){const x=((i*113-cam*.5-time*40)%W+W)%W;rect(c,x,440+i*29%80,26,2,'#4f7f8a');rect(c,x+8,444+i*29%80,10,2,'#9cc0c0')}
  for(let i=-1;i<8;i++){const x=i*260-(cam*.7)%260;rect(c,x,360,10,166,'#3b2f2a');rect(c,x-4,356,18,6,'#5c4a3c');rect(c,x+10,372,250,4,'#5c4a3c');for(let n=1;n<6;n++)rect(c,x+10+n*42,376,2,20+n%2*10,'#4b3c33')}}
 else if(kind==='hall'||kind==='garden')halls(c,cam,p,kind);
 else if(kind==='snow')snowfield(c,W,cam,p);
 else if(kind==='tower')belfry(c,W,cam,time,p);
 else{
  const roofs=[['#4c6964','#c5b77e'],['#4c6964','#c5b77e'],['#3f4a6e','#e6d28f'],['#6b4a55','#d9b98a'],['#dfe8ee','#e8c98a'],['#5f7d66','#f0dc9a']][typeof stage==='number'?stage:0]||['#4c6964','#c5b77e'];
  for(let i=0;i<7;i++){let x=i*210-50;rect(c,x,364,148,160,clear?'#6f8f8a':'#3c555b');roof(c,x-14,364,176,roofs[0]);for(let n=0;n<3;n++)rect(c,x+18+n*40,390,18,26,roofs[1])}
  for(let x=0;x<W;x+=42){rect(c,x,462,6,64,'#829085');rect(c,x,482,42,6,'#758879')}
 }
}
function ground(c,W,H,G,cam,platforms,stage,town=false,len=3000){
 const th=themeOf(stage),p=th.pal,kind=town?'town':th.kind,stone=kind!=='forest'&&kind!=='bridge',snow=kind==='snow',wood=kind==='bridge';
 rect(c,0,G,W,H-G,wood?'#16212b':stone?'#252b36':'#101e2b');
 for(let wx=Math.floor(cam/32)*32;wx<cam+W+32;wx+=32){let x=wx-cam;
  rect(c,x,G,32,6,town?'#b4ab8d':wood?'#8a6f52':p[3]);rect(c,x+2,G+6,28,10,wood?'#5c4a3c':p[2]);
  if(wood){rect(c,x+30,G,2,16,'#2a211d');if(wx%128===0)rect(c,x+12,G+16,8,H-G,'#3b2f2a')}
  else for(let y=G+18;y<H;y+=24){const off=((y-G)/24|0)%2*12;rect(c,x+off,y,28,20,stone?(snow?'#3a4760':'#44454c'):'#203b40');rect(c,x+off+2,y+2,24,2,stone?(snow?'#7f93b0':'#606066'):'#304b48')}
  if(kind==='forest'&&wx%96===0){rect(c,x+8,G-14,4,14,p[3]);rect(c,x+4,G-18,4,6,p[2]);rect(c,x+12,G-10,4,10,p[3])}
  if(snow&&wx%64===0)rect(c,x+6,G-4,20,4,p[3]);
  if(wx%224===0){rect(c,x+2,G+6,26,2,'#9aaba588');rect(c,x+8,G+10,14,2,'#9aaba544')}
 }
 for(const a of platforms){let x=a.x-cam;rect(c,x,a.y,a.w,6,wood?'#8a6f52':p[3]);rect(c,x+4,a.y+6,a.w-8,12,wood?'#5c4a3c':p[2]);for(let i=8;i<a.w-12;i+=24)rect(c,x+i,a.y+18,16,10,p[1])}
 if(!town)for(let wx=180;wx<len;wx+=390){const x=wx-cam;if(x<-100||x>W+100)continue;
  if(kind==='forest'){rect(c,x,G-14,30,14,'#46605b');rect(c,x+4,G-20,20,8,'#6c8270');for(let n=0;n<3;n++){rect(c,x+40+n*14,G-10,4,10,'#b9b29b');rect(c,x+36+n*14,G-14,12,4,'#b66e64')}}
  else if(wood){rect(c,x,G-46,6,46,'#3b2f2a');rect(c,x-4,G-50,14,6,'#5c4a3c');rect(c,x+6,G-34,40,2,'#6d5a44')}
  else if(snow){rect(c,x,G-18,40,18,p[3]);rect(c,x+6,G-28,26,10,p[3]);rect(c,x+70,G-40,4,40,'#263340');rect(c,x+62,G-46,20,8,'#9fb4c8')}
  else if(kind==='tower'){rect(c,x,G-30,36,30,'#4a3b33');rect(c,x+4,G-36,28,6,p[3]);rect(c,x+14,G-26,8,14,'#e8c66a');rect(c,x+70,G-12,22,12,'#3a2c22')}
  else{rect(c,x,G-24,44,24,'#55515b');rect(c,x+6,G-36,26,12,'#79717a');rect(c,x+20,G-32,4,24,'#333340');if(kind==='hall')lamp(c,x+70,G-70,0,wx%780===180);
   if(kind==='garden'){rect(c,x+64,G-26,4,26,'#4b5a3c');rect(c,x+58,G-30,6,6,'#c0475a');rect(c,x+70,G-20,6,6,'#c0475a')}}}
}
const body=[
'...11......11...',
'...121....121...',
'....12211221....',
'...1222222221...',
'..122322232221..',
'..122322232221..',
'.12222222222221.',
'.12222222222221.',
'.12222222222221.',
'..122222222221..',
'..122222222221..',
'...1222222221...',
'...1111111111...',
'...11..11..11...'];
// 그림 높이(예고 표시·체력 줄 자리)와 보스 머리 장식 자리.
// 장식 자리는 파수꾼 시트 6칸마다 투구 꼭지 끝에서 13픽셀 내려온 곳이다(띠가 정수리에 걸치고 뿔이 그 사이로 올라온다).
const TALL={wisp:92,beetle:66,lantern:96,scarecrow:126,cloud:66},CROWN=[[14,-147],[11,-146],[8,-147],[-3,-144],[24,-119],[-11,-103]];
function monster(c,e,cam,time,stage=0){
 if(e.hp<=0)return;
 const x0=e.x-cam,recoil=e.hit>0?-e.face*4:0,wind=e.wind>0&&!e.act?Math.round(Math.min(1,e.wind)*5):0,face=e.face||1;
 const frame=e.wind>0?4:e.swing>0?5:e.moving?2+Math.floor(e.phase*8)%2:Math.floor(e.phase*2)%2;
 const name=e.sheet||(e.boss?'forest-guardian':'forest-wisp'),tall=e.boss?190:TALL[e.kind]||92,top=e.y-tall;
 const alpha=e.spawnT>0?(Math.floor(time*20)%2?.3:.7):e.ghost>0?.28:e.hit>0?.65:1;
 if(e.elite)for(let i=0;i<10;i++){const a=time*1.6+i*.63,r=46+i%3*10;rect(c,x0+Math.cos(a)*r,e.y-tall/2+Math.sin(a*1.3)*tall*.45,4,4,i%2?'#ffd98a':'#f08a6a')}
 const at=e.crown&&CROWN[frame],behind=e.def&&e.def.crownBehind,crown=()=>cell(c,e.crown,Math.floor(time*2)%2,x0+recoil+face*at[0],e.y+wind+at[1],face,alpha);
 if(at&&behind&&pick(name))crown();            // 초승달처럼 몸 뒤에 걸리는 장식
 if(cell(c,name,frame,x0+recoil,e.y+wind,face,alpha)){
  if(at&&!behind)crown();
 }else{
  let s=e.boss?7:4,x=Math.round(x0-8*s)+recoil,y=e.y-14*s+wind;
  const palette=['transparent','#102330',e.hit>0?'#e3f1de':e.boss?'#59646a':['#46646a','#5c6659','#5c586c'][e.type||0],e.wind>0?'#ff9575':'#e7cd8e'];
  let bob=e.wind>0?0:Math.round(Math.sin(e.phase*4)*2);
  for(let r=0;r<body.length;r++)for(let k=0;k<16;k++){const n=Number(body[r][k]);if(n)rect(c,x+k*s,y+r*s+bob,s,s,palette[n])}
 }
 if(e.wind>0){rect(c,x0-2,top-24,5,11,'#ffd7a2');rect(c,x0-2,top-9,5,4,'#ffd7a2');const len=e.tele==null?(e.boss?110:60):e.tele;if(len>0)rect(c,face>0?x0+8:x0-8-len,GY-7,len,4,'#d88165')}
 if(e.hp<e.max&&!e.boss&&!e.elite){rect(c,x0-32,top-10,64,4,'#11232a');rect(c,x0-32,top-10,64*e.hp/e.max,4,'#a6d4b7')}
 if(e.slow>0)for(let i=0;i<4;i++)rect(c,x0-28+i*14,e.y-8-i%2*8,6,12,'#82ddeb');
 if(e.ai==='shield'){if(e.broken>0)for(let i=0;i<3;i++)rect(c,x0+face*(30+i*8),top+30+i*18+Math.sin(time*18+i)*3,6,6,'#ffe08a');else rect(c,x0+face*52,top+8,4,4,'#cfd8dc')}
 if(e.state==='rest'||e.state==='tired'||e.rest>0)for(let i=0;i<3;i++){const a=time*5+i*2.1;rect(c,x0+Math.cos(a)*22,top-6+Math.sin(a)*5,4,4,'#ffe9a8')}
 if(e.boss&&e.weakNow!=null){const col=['#75d9ff','#b6bccb','#ff8c89'][e.weakNow];for(let i=0;i<4;i++)rect(c,x0-12+i*8,top-42,6,6,i===0||i===3?'#0c202b':col);rect(c,x0-4,top-50,8,6,col)}
}
// 위험 요소: 예고(바닥 띠가 차오르고 깜박인다) → 터짐. 기둥형은 위쪽까지 점선을 올린다.
function hazards(c,list,cam,time,G=GY){
 for(const h of list){const x=h.x-cam;
  if(h.type==='zone'){
   const w=h.w,left=x-w/2;if(left>1400||left+w<-120)continue;
   if(!h.fired){const k=1-h.delay/h.max,blink=Math.floor(time*(6+k*12))%2,cold=h.kind==='icicle'||h.kind==='frost';
    // 위험한 자리를 옅게 칠해 둔다. 터질 때가 가까울수록 짙어지고 높아진다
    c.globalAlpha=(blink?.3:.16)+k*.14;rect(c,left,h.air?40:G-56-k*44,w,h.air?G-40:56+k*44,cold?'#bfe9ff':'#ff7a5a');c.globalAlpha=1;
    rect(c,left,G-4,w,4,blink?(cold?'#bfe9ff':'#ff9a7a'):(cold?'#5f8fb5':'#b5523f'));rect(c,x-w/2*k,G-10,w*k,4,cold?'#eaf8ff':'#ffd0a0');
    rect(c,left,G-18,4,18,cold?'#bfe9ff':'#ff9a7a');rect(c,left+w-4,G-18,4,18,cold?'#bfe9ff':'#ff9a7a');
    if(h.air)for(let y=G-30;y>40;y-=28)rect(c,x-2,y,4,12,h.kind==='bolt'?(blink?'#fff3a8':'#a89a5a'):(blink?'#dff4ff':'#7fa6c4'));
    if(h.kind==='icicle'){const y=40+k*40;rect(c,x-8,y,16,10,'#dff4ff');rect(c,x-4,y+10,8,12,'#bfe9ff');rect(c,x-2,y+22,4,8,'#8fc6e6')}
   }else{const t=1-h.life/.4;
    if(h.kind==='slam')for(let i=0;i<9;i++){const dx=(i-4)*w/9;rect(c,x+dx-6,G-12-(1-t)*(40+i%3*26),12,12,i%2?'#8d7f70':'#c9b79a')}
    else if(h.kind==='thorn')for(let i=0;i<7;i++){const dx=(i-3)*w/7,hh=(1-t*.6)*(60+i%2*34);rect(c,x+dx-4,G-hh,8,hh,'#7a2e3e');rect(c,x+dx-2,G-hh-8,4,8,'#e06a78')}
    else if(h.kind==='frost'){for(let wx=Math.max(left,-20);wx<Math.min(left+w,1300);wx+=40){const hh=(1-t)*(18+(Math.round(wx+cam)/40|0)%3*10);rect(c,wx,G-hh,10,hh,'#bfe9ff');rect(c,wx+4,G-hh-6,4,6,'#ffffff')}}
    else if(h.kind==='bolt'){let bx=x;for(let y=60;y<G;y+=26){const nx=x+((y/26|0)%2?10:-10);rect(c,Math.min(bx,nx)-3,y,Math.abs(nx-bx)+8,6,'#fff7c2');rect(c,nx-3,y,8,26,t<.5?'#ffffff':'#ffe66a');bx=nx}rect(c,x-w/2,G-8,w,8,'#fff3a8')}
    else{rect(c,x-10,G-70*(1-t)-30,20,34,'#dff4ff');rect(c,x-6,G-70*(1-t)+4,12,16,'#bfe9ff');for(let i=0;i<6;i++)rect(c,x+(i-2.5)*w/7,G-8-t*(20+i%2*16),6,6,'#eaf8ff')}
   }
  }else if(h.type==='wave'){if(h.delay>0)continue;const s=h.dir;
   rect(c,x-s*4-8,G-34,16,34,'#f6c08a');rect(c,x-s*18-8,G-22,16,22,'#d88165');rect(c,x-s*32-8,G-12,16,12,'#8f4c3f');rect(c,x+s*8-4,G-44,8,12,'#ffe6b8')}
  else{const blink=Math.floor(time*14)%2;rect(c,h.x-cam-7,h.y-7,14,14,'#ff9a5a');rect(c,h.x-cam-4,h.y-4,8,8,blink?'#fff0b8':'#ffd27a');
   rect(c,h.x-cam-Math.sign(h.vx)*12-3,h.y-3-Math.sign(h.vy)*4,6,6,'#d8703f');rect(c,h.x-cam-Math.sign(h.vx)*22-2,h.y-2-Math.sign(h.vy)*8,4,4,'#8f4c3f')}
 }
}
function house(c,x,G,roofColor,tile,sign){
 rect(c,x-110,336,220,G-336,'#726d60');rect(c,x-104,342,208,G-342,'#95856b');
 for(let y=354;y<G;y+=28)rect(c,x-104,y,208,2,'#756b5d');
 roof(c,x-140,334,280,roofColor);
 for(let r=0;r<6;r++)for(let k=0;k<12-r;k++)rect(c,x-130+r*10+k*22,332-r*8,16,2,tile);
 for(const dx of [-100,94])rect(c,x+dx,336,8,G-336,'#3c4646');
 rect(c,x-26,418,52,108,'#29363e');rect(c,x-20,424,40,102,'#52605a');rect(c,x+10,470,4,6,'#dfc393');
 for(const dx of [-76,52]){rect(c,x+dx-4,366,36,48,'#4a4944');rect(c,x+dx,370,28,36,'#d6b66e');rect(c,x+dx+12,370,4,36,'#5a5447');rect(c,x+dx,386,28,4,'#5a5447');rect(c,x+dx-6,410,40,6,'#c7af86')}
 lamp(c,x+106,416,0);rect(c,x-94,436,56,28,'#394c4c');rect(c,x-90,440,48,20,'#c2ab77');
 // Workshop umbrella sign / archive book sign.
 if(sign==='umbrella'){roof(c,x-84,450,34,'#9f5260');rect(c,x-68,450,2,10,'#e2c994')}
 else{rect(c,x-82,444,28,12,'#506b79');rect(c,x-69,444,2,12,'#e6d2a2')}
 for(let n=0;n<3;n++){rect(c,x-122+n*14,G-18,10,18,'#6c594b');rect(c,x-124+n*14,G-24,14,8,'#729075');rect(c,x-120+n*14,G-28,6,6,'#c68b83')}
}
// o: {gate: 보스 문 x, exit: 동쪽 출구 x, barriers: [잠긴 구간 왼쪽, 오른쪽], town: 마을 번호}
function props(c,cam,G,town,cleared,o={}){
 if(town){
  const snowy=o.town===4;house(c,460,G,snowy?'#cfdbe4':'#8a5550',snowy?'#ffffff':'#be8170','umbrella');house(c,860,G,snowy?'#cfdbe4':'#4b696d',snowy?'#ffffff':'#799397','book');
  // 주민 자리: 등과 긴 의자
  lamp(c,196,G-70,0);rect(c,224,G-22,64,6,'#6c594b');rect(c,228,G-16,6,16,'#4a3f36');rect(c,278,G-16,6,16,'#4a3f36');
  return}
 const gate=o.gate===undefined?3050:o.gate;
 if(gate!=null&&isFinite(gate)){let x=gate-cam;if(x>-300&&x<1400){rect(c,x,180,65,G-180,'#30474f');rect(c,x+195,180,65,G-180,'#30474f');for(let n=0;n<5;n++)rect(c,x+15+n*18,180-n*14,230-n*36,14,'#5a7070');for(let y=200;y<G;y+=32){rect(c,x,y,65,3,'#172f38');rect(c,x+195,y,65,3,'#172f38')}if(!cleared)for(let n=0;n<6;n++)rect(c,x+76+n*20,205,5,G-205,'#7b9290')}}
 if(o.barriers)for(const bx of o.barriers){const x=bx-cam;if(x<-40||x>1320)continue;for(let y=40;y<G;y+=26){const on=Math.floor((y+(o.time||0)*120)/26)%2;rect(c,x-4,y,8,18,on?'#f6c08a':'#b5523f');rect(c,x-12,y+8,4,6,'#d88165');rect(c,x+8,y+2,4,6,'#d88165')}}
 if(o.exit!=null){const x=o.exit-cam;if(x>-60&&x<1340){rect(c,x,G-96,6,96,'#4a3f36');rect(c,x-4,G-100,58,22,'#6c594b');rect(c,x,G-96,50,14,'#c7af86');rect(c,x+40,G-92,6,6,'#6c594b');rect(c,x+44,G-90,6,2,'#6c594b')}}
}
// 마을 주민·기억 조각·첫종: 시트가 아직 없으면 false 를 돌려주고, 부르는 쪽이 대신 그린다.
function npc(c,name,x,y,time,face=1){return cell(c,name,Math.floor(time*1.6)%2,x,y,face)}
function fragment(c,x,y,time){const bob=Math.round(Math.sin(time*3+x)*4);
 for(let i=0;i<4;i++){const a=time*2+i*1.57;rect(c,x+Math.cos(a)*18,y+bob+Math.sin(a)*18,2,2,'#fff3c4')}
 if(cell(c,'memory-fragment',Math.floor(time*2.5)%2,x,y+13+bob))return true;
 rect(c,x-6,y-10+bob,12,20,'#f3e2a8');rect(c,x-4,y-12+bob,8,24,'#fff6d0');rect(c,x-2,y-6+bob,4,4,'#c9a85a');return false}
function bell(c,x,y,frame){return cell(c,'first-bell',frame,x,y)}
function rain(c,W,H,time){for(let i=0;i<120;i++){let x=(i*73+time*80)%W,y=(i*109+time*580)%H;rect(c,x,y,2,8,'#89aeb166');rect(c,x-2,y+8,2,8,'#89aeb144')}}
function weather(c,W,H,time,kind){
 if(kind==='rain')rain(c,W,H,time);
 else if(kind==='snow')for(let i=0;i<110;i++){const x=((i*97+Math.sin(time*.7+i)*26-time*22)%W+W)%W,y=(i*61+time*(46+i%5*9))%H,s=i%4?2:4;rect(c,x,y,s,s,i%3?'#e8f2f8':'#b9cfe0')}
 else if(kind==='motes')for(let i=0;i<46;i++){const x=((i*131+Math.sin(time*.5+i)*30)%W+W)%W,y=H-((i*83+time*(18+i%4*7))%H);rect(c,x,y,i%5?2:4,i%5?2:4,i%2?'#f6d58a':'#d9a85a')}
}
// 어둠: 빛(등불·우산)이 닿는 둥근 자리만 남기고 10픽셀 계단으로 덮는다.
function dark(c,W,H,lights){c.fillStyle='#05060cd8';
 for(let y=0;y<H;y+=10){const spans=[];for(const l of lights){const dy=y+5-l.y;if(Math.abs(dy)<l.r){const half=Math.sqrt(l.r*l.r-dy*dy);spans.push([Math.floor((l.x-half)/10)*10,Math.ceil((l.x+half)/10)*10])}}
  spans.sort((a,b)=>a[0]-b[0]);let x=0;for(const s of spans){if(s[0]>x)c.fillRect(x,y,s[0]-x,10);x=Math.max(x,s[1])}if(x<W)c.fillRect(x,y,W-x,10)}}
function death(c,e,cam){const t=1-e.life/.45,size=e.boss?8:4;for(let i=0;i<16;i++){const a=i*Math.PI/8,r=t*(e.boss?95:55);rect(c,e.x-cam+Math.cos(a)*r,e.y-30+Math.sin(a)*r-t*25,size*(1-t)+2,size*(1-t)+2,'#a5b7ad'+Math.round(255*(1-t)).toString(16).padStart(2,'0'))}}
root.PixelWorld={background,ground,monster,props,rain,weather,dark,death,hazards,npc,fragment,bell,preload,cell,themes:Object.keys(THEME)};
})(typeof window!=='undefined'?window:globalThis);
