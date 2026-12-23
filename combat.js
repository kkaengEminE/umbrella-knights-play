// 세 우산 기사단 — 적 행동 · 투사체 · 위험 구역 · 보스 패턴.
// game.js 가 create(api) 로 한 번 만들고 매 프레임 update(dt) 를 부른다. 그림은 pixel-world.js 가 hazards 목록을 읽어 그린다.
// 공통 규칙: 모든 공격은 예고(wind) 뒤에 나간다. 길막 전투·보스가 부른 적(arena)은 거리가 멀어도 쫓아온다. 휘두르기·돌진·투사체·충격파는 정면으로 막을 수 있고,
// 바닥·기둥 예고 구역(zone)은 막을 수 없어 자리를 비켜야 한다. 대시 중 무적은 어디에나 통한다.
(function(root){
function create(api){
 const C=root.CONTENT,G=C.GROUND,AGGRO=700;
 let hazards=[];
 const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sign=v=>Math.sign(v)||1;
 const slowMove=e=>e.slow>0?(e.boss?.75:.4):1,slowWind=e=>e.slow>0&&!e.boss?.7:1;

 function make(kindId,x,chapterIndex,opts={}){
  const k=C.kinds[kindId],ch=C.chapters[chapterIndex],el=opts.elite?C.elite:null,hp=Math.round(ch.hp*k.hp*(el?el.hp:1)),lift=k.lift||0;
  return{kind:kindId,ai:k.ai,sheet:k.sheet+(ch.variant?'--'+ch.variant:''),name:opts.name||k.name,x,y:G-lift,baseLift:lift,lift,hp,max:hp,
   dmg:Math.round(ch.dmg*k.dmg*(el?el.dmg:1)),xp:Math.round(ch.xp*(el?el.xp:1)),gold:Math.round(ch.gold*(el?el.gold:1)),
   speed:k.speed,reach:k.reach||92,tele:k.reach||92,elite:!!el,phase:Math.random()*4,cool:rnd(.8,2.4),wind:0,swing:0,face:-1,hit:0,slow:0,
   type:C.order.indexOf(kindId)%3,state:'idle',t:0,broken:0,turn:0,arena:!!opts.arena,spawnT:opts.arena?.45:0};
 }
 function makeBoss(id,x){
  const d=C.bosses[id];
  return{boss:true,id,def:d,name:d.name,sheet:d.sheet,crown:d.crown,x,y:G,hp:d.hp,max:d.hp,dmg:d.dmg,speed:d.speed,xp:d.xp,gold:d.gold,
   phaseIndex:0,moveIndex:0,act:null,cool:2,wind:0,swing:0,hit:0,slow:0,face:-1,phase:0,inv:0,ghost:0,rest:0,reach:210,tele:210,type:0,
   weakNow:d.weakCycle?0:null,weakT:d.weakCycle||0};
 }

 // ── 위험 요소 ──────────────────────────────────────────────
 // zone: 예고 뒤 한 번 터지는 자리 (kind: slam·thorn·frost 는 바닥, bolt·icicle 은 기둥이라 공중에서도 맞는다)
 // wave: 바닥을 따라 달리는 충격파 (뛰어넘는다) · shot: 날아오는 불씨 (막거나 쳐낸다)
 function addZone(x,w,delay,dmg,kind,air=false){hazards.push({type:'zone',kind,x,w,delay,max:delay,dmg:Math.round(dmg),air,fired:false,life:.4})}
 function addWave(x,dir,dmg,speed=360,delay=0,life=2.4){hazards.push({type:'wave',x,dir,speed,dmg:Math.round(dmg),delay,life,hit:false})}
 function addShot(x,y,tx,ty,dmg,speed=290,spread=0){const a=Math.atan2(ty-y,tx-x)+spread;hazards.push({type:'shot',x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,dmg:Math.round(dmg),life:3.4})}
 function tickHazards(dt,p){
  for(const h of hazards){
   if(h.type==='zone'){
    if(h.fired){h.life-=dt;continue}
    h.delay-=dt;
    if(h.delay<=0){h.fired=true;api.tone(h.air?95:70,.18);
     if(Math.abs(p.x-h.x)<h.w/2+10&&(h.air||p.y>G-(h.kind==='frost'?22:64)))api.hurt(h.dmg,p.x,{unblockable:true})}
   }else if(h.type==='wave'){
    if(h.delay>0){h.delay-=dt;continue}
    h.x+=h.dir*h.speed*dt;h.life-=dt;const[lo,hi]=api.bounds();if(h.x<lo-60||h.x>hi+60)h.life=0;
    if(!h.hit&&h.life>0&&Math.abs(p.x-h.x)<26&&p.y>G-44&&api.hurt(h.dmg,h.x-h.dir*12))h.hit=true;
   }else{
    h.x+=h.vx*dt;h.y+=h.vy*dt;h.life-=dt;if(h.y>G+4)h.life=0;
    if(h.life>0&&Math.abs(p.x-h.x)<24&&Math.abs(p.y-46-h.y)<50&&api.hurt(h.dmg,h.x-sign(h.vx)*14))h.life=0;
   }
  }
  hazards=hazards.filter(h=>h.life>0);
 }
 // 우산을 휘두르면 닿는 불씨는 꺼진다
 function deflect(px,py,face,range,all){let n=0;
  for(const h of hazards)if(h.type==='shot'&&h.life>0){const dx=h.x-px;if(Math.abs(dx)<range&&(all||dx*face>-20)&&Math.abs(py-46-h.y)<90){h.life=0;n++;api.effect({type:'ring',x:h.x,y:h.y,life:.3,color:'#ffe2a0',size:30})}}
  return n}

 // ── 피해 보정: 지역 속성 · 방패 · 무적 ─────────────────────────
 function modify(e,damage,kind,hero,px){
  let m=1,tag='';const ch=api.chapter();
  if(e.inv>0||e.spawnT>0)return{damage:0,tag:'immune'};
  if(e.boss&&e.weakNow!=null){if(e.weakNow===hero){m=1.5;tag='weak'}else m=.75}
  else if(ch.weak===hero){m=1.5;tag='weak'}
  else if(ch.resist===hero){m=.6;tag='resist'}
  if(e.ai==='shield'&&e.broken<=0&&(px-e.x)*e.face>0){
   const hold=e.elite?.6:1;
   if(kind==='heavy'){m*=.5;e.broken=2.6*hold;tag='break'}
   else if(kind==='skill'){m*=.7;e.broken=1.6*hold;tag='break'}
   else{m*=.2;tag='guard'}
  }
  if(e.rest>0||e.state==='rest'||e.state==='tired')m*=1.25;       // 숨 고르는 틈은 더 아프다
  return{damage:Math.max(1,Math.round(damage*m)),tag};
 }

 // ── 일반 적 ────────────────────────────────────────────────
 function strike(e,p,ripple){
  e.swing=.3;api.effect({type:'enemySlash',x:e.x,y:e.y-35,face:e.face,life:.3,color:'#eda28a',size:e.reach});
  if(Math.abs(p.x-e.x)<e.reach&&(p.x-e.x)*e.face>-22&&Math.abs(p.y-e.y)<115)api.hurt(e.dmg,e.x);
  if(ripple)addWave(e.x+e.face*30,e.face,e.dmg*.7,300,0,1.4);
  e.cool=2.1*(e.elite?.7:1);
 }
 const AI={
  // 잔향: 다가와 휘두른다. 예고가 시작되면 방향을 바꾸지 못한다.
  melee(e,dt,p){
   const dist=p.x-e.x,ad=Math.abs(dist);
   if(e.wind>0){e.wind-=dt*slowWind(e);if(e.wind<=0){e.wind=0;strike(e,p,e.elite)}return}
   e.face=sign(dist);if(ad>AGGRO&&!e.arena)return;e.cool-=dt;
   if(ad<e.reach-14&&e.cool<=0){e.wind=.65;e.tele=e.reach}
   else if(ad>55&&e.swing<=0){e.moving=true;e.x+=e.face*e.speed*slowMove(e)*dt}
  },
  // 종벌레: 몸을 젖혔다가 길게 굴러온다. 지나간 뒤 숨을 고르는 동안이 틈이다.
  charger(e,dt,p){
   const dist=p.x-e.x,ad=Math.abs(dist);
   if(e.state==='wind'){e.wind-=dt*slowWind(e);if(e.wind<=0){e.wind=0;e.state='charge';e.t=.8;e.struck=false;e.swing=.8}return}
   if(e.state==='charge'){
    e.t-=dt;e.moving=true;e.x+=e.face*520*slowMove(e)*dt;
    if(!e.struck&&Math.abs(p.x-e.x)<46&&p.y>G-70&&api.hurt(e.dmg,p.x-e.face*12))e.struck=true;
    if(e.t<=0){e.swing=0;if(e.elite&&!e.again){e.again=true;e.state='wind';e.wind=.5;e.face=sign(p.x-e.x)}else{e.again=false;e.state='rest';e.t=1.5}}
    return}
   if(e.state==='rest'){e.t-=dt;if(e.t<=0){e.state='idle';e.cool=rnd(1.2,2)}return}
   e.face=sign(dist);if(ad>AGGRO&&!e.arena)return;e.cool-=dt;
   if(ad<400&&ad>70&&e.cool<=0&&p.y>G-140){e.state='wind';e.wind=.7;e.tele=400}
   else if(ad>300){e.moving=true;e.x+=e.face*e.speed*slowMove(e)*dt}
   else if(ad<=70&&e.cool<=0){e.moving=true;e.x-=e.face*e.speed*dt}
  },
  // 등불 잔향: 거리를 두고 불씨를 뱉는다.
  ranged(e,dt,p){
   const dist=p.x-e.x,ad=Math.abs(dist);e.face=sign(dist);e.y=G-e.baseLift+Math.sin(e.phase*2.6)*4;
   if(e.wind>0){e.wind-=dt*slowWind(e);if(e.wind<=0){e.wind=0;e.swing=.25;const ox=e.x+e.face*18,oy=e.y-52;
     if(e.elite)for(const s of[-.24,0,.24])addShot(ox,oy,p.x,p.y-46,e.dmg,300,s);else addShot(ox,oy,p.x,p.y-46,e.dmg);
     e.cool=rnd(2.2,3)*(e.elite?.7:1)}return}
   if(ad>AGGRO+100&&!e.arena)return;e.cool-=dt;
   if(ad<230){e.moving=true;e.x-=e.face*e.speed*slowMove(e)*dt}
   else if(ad>430){e.moving=true;e.x+=e.face*e.speed*slowMove(e)*dt}
   if(e.cool<=0&&ad<620){e.wind=.6;e.tele=0}
  },
  // 우산 허수아비: 정면 공격을 우산으로 받아낸다. 강공격으로 방어를 깨거나 뒤로 돌아간다. 돌아서는 데 시간이 걸린다.
  shield(e,dt,p){
   const dist=p.x-e.x,ad=Math.abs(dist),want=sign(dist);
   if(e.wind>0){e.wind-=dt*slowWind(e);if(e.wind<=0){e.wind=0;strike(e,p,e.elite)}return}
   if(want!==e.face){e.turn+=dt;if(e.turn>.55){e.face=want;e.turn=0}}else e.turn=0;
   if(ad>AGGRO&&!e.arena)return;e.cool-=dt;
   if(ad<e.reach-16&&e.cool<=0&&want===e.face){e.wind=.75;e.tele=e.reach}
   else if(ad>70&&e.swing<=0&&want===e.face){e.moving=true;e.x+=e.face*e.speed*slowMove(e)*dt}
  },
  // 먹구름 잔향: 머리 위로 날아와 번개를 떨어뜨리고, 지쳐서 내려온다. 뛰어올라 치거나 내려왔을 때 친다.
  flyer(e,dt,p){
   const dist=p.x-e.x,ad=Math.abs(dist);e.face=sign(dist);
   e.lift+=((e.state==='tired'?64:e.baseLift)-e.lift)*Math.min(1,dt*4);e.y=G-e.lift+Math.sin(e.phase*2.2)*6;
   if(e.state==='wind'){e.wind-=dt*slowWind(e);if(e.wind<=0){e.wind=0;e.swing=.35;e.state='tired';e.t=2.4;e.cool=rnd(1.6,2.4)}return}
   if(e.state==='tired'){e.t-=dt;if(e.t<=0)e.state='idle';return}
   if(ad>AGGRO+150&&!e.arena)return;e.cool-=dt;
   if(ad>40){e.moving=true;e.x+=e.face*e.speed*slowMove(e)*(ad<120?.5:1)*dt}
   if(ad<70&&e.cool<=0){e.state='wind';e.wind=.9;e.tele=0;addZone(e.x,74,.9,e.dmg,'bolt',true);
    if(e.elite){addZone(e.x-150,74,1.15,e.dmg,'bolt',true);addZone(e.x+150,74,1.4,e.dmg,'bolt',true)}}
  }
 };

 // ── 보스 패턴 ──────────────────────────────────────────────
 // 각 패턴은 (보스, 진행 상태, dt, 플레이어) 를 받아 끝나면 true 를 돌려준다. a.step·a.t 로 단계를 센다.
 function strikeBoss(b,p){
  b.swing=.3;api.effect({type:'enemySlash',x:b.x,y:b.y-35,face:b.face,life:.3,color:'#eda28a',size:210});
  if(Math.abs(p.x-b.x)<215&&(p.x-b.x)*b.face>-30&&Math.abs(p.y-b.y)<120)api.hurt(b.dmg,b.x);
 }
 function leap(b,a,dt,p,ripple){a.t+=dt;
  if(a.step===0){const[lo,hi]=api.bounds();a.from=b.x;a.to=clamp(p.x,lo+90,hi-90);b.face=sign(a.to-b.x);addZone(a.to,270,1.05,b.dmg*1.15,'slam');b.wind=1.05;b.tele=0;a.step=1}
  else if(a.step===1){const k=Math.min(1,a.t/1.05);b.wind=Math.max(.001,1.05-a.t);b.x=a.from+(a.to-a.from)*k*k;b.y=G-Math.sin(Math.PI*k)*170;
   if(k>=1){b.y=G;b.wind=0;b.swing=.35;api.shake(.3);if(ripple){addWave(a.to,-1,b.dmg*.8);addWave(a.to,1,b.dmg*.8)}a.step=2;a.t=0}}
  else if(a.t>.7)return true}
 function volley(b,a,dt,p,count,fan){a.t+=dt;
  if(a.step===0){b.face=sign(p.x-b.x);b.wind=.6;b.tele=0;a.n=0;a.step=1}
  else if(a.step===1){b.wind=Math.max(.001,.6-a.t);if(a.t>=.6){b.wind=0;a.step=2;a.t=.4}}
  else if(a.step===2){if(a.t>=.4){a.t=0;a.n++;b.swing=.2;b.face=sign(p.x-b.x);const ox=b.x+b.face*40,oy=b.y-110;
    if(fan)for(let i=-fan;i<=fan;i++)addShot(ox,oy,p.x,p.y-46,b.dmg*.7,300,i*.2);else addShot(ox,oy,p.x,p.y-46,b.dmg*.7,330);
    if(a.n>=count){a.step=3;a.t=0}}}
  else if(a.t>.5)return true}
 function thorns(b,a,dt,p,n){a.t+=dt;
  if(a.step===0){b.wind=.5+n*.42;b.tele=0;a.n=0;a.t=.42;a.step=1}
  b.wind=Math.max(.001,b.wind-dt);
  if(a.t>=.42&&a.n<n){a.t=0;a.n++;addZone(p.x+(a.n>1?p.vx*.35:0),130,.8,b.dmg,'thorn')}
  if(a.n>=n&&a.t>=.9){b.wind=0;return true}}
 function icicles(b,a,dt,p,n,gap){a.t+=dt;
  if(a.step===0){const[lo,hi]=api.bounds();b.wind=.9;b.tele=0;a.step=1;
   if(gap){const skip=1+Math.floor(Math.random()*(n-2));for(let i=0;i<n;i++){const x=p.x+(i-(n-1)/2)*150;if(i!==skip&&x>lo&&x<hi)addZone(x,96,1.1+i*.1,b.dmg,'icicle',true)}}
   else for(let i=0;i<n;i++)addZone(i?clamp(p.x+rnd(-420,420),lo+40,hi-40):p.x,84,1+i*.2,b.dmg,'icicle',true)}
  else{b.wind=a.t<.9?Math.max(.001,.9-a.t):0;if(a.t>=(gap?2.2:1.9))return true}}
 function toll(b,a,dt,p,hard){a.t+=dt;
  if(a.step===0){const[lo,hi]=api.bounds();b.wind=.9;b.tele=0;api.bell(1.2);addWave(lo+10,1,b.dmg*.8,330,.9,4);addWave(hi-10,-1,b.dmg*.8,330,hard?1.5:.9,4);
   if(hard){addWave(lo+10,1,b.dmg*.8,330,2.1,4);for(let i=0;i<3;i++)addZone(clamp(p.x+rnd(-300,300),lo+40,hi-40),84,1.4+i*.3,b.dmg,'icicle',true)}a.step=1}
  else{b.wind=a.t<.9?Math.max(.001,.9-a.t):0;if(a.t>=(hard?3:2))return true}}
 const MOVES={
  // 다가와 크게 휘두른다
  sweep(b,a,dt,p){a.t+=dt;
   if(a.step===0){const d=p.x-b.x;b.face=sign(d);if(Math.abs(d)>170&&a.t<1.3){b.moving=true;b.x+=b.face*b.speed*1.5*slowMove(b)*dt}else{a.step=1;a.t=0;b.wind=.8;b.tele=210}}
   else if(a.step===1){b.wind=Math.max(.001,.8-a.t);if(a.t>=.8){b.wind=0;strikeBoss(b,p);a.step=2;a.t=0}}
   else if(a.t>.35)return true},
  // 뛰어올라 플레이어 자리에 내려찍는다 (slamWave 는 충격파가 양쪽으로 퍼진다)
  slam:(b,a,dt,p)=>leap(b,a,dt,p,false),
  slamWave:(b,a,dt,p)=>leap(b,a,dt,p,true),
  // 방 끝까지 돌진하고 숨을 고른다
  charge(b,a,dt,p){a.t+=dt;
   if(a.step===0){b.face=sign(p.x-b.x);b.wind=.9;b.tele=700;a.step=1}
   else if(a.step===1){b.wind=Math.max(.001,.9-a.t);if(a.t>=.9){b.wind=0;b.swing=1.1;a.struck=false;a.step=2;a.t=0}}
   else if(a.step===2){const[lo,hi]=api.bounds();b.moving=true;b.x+=b.face*640*dt;if(b.x<lo+70||b.x>hi-70){b.x=clamp(b.x,lo+70,hi-70);a.t=9}
    if(!a.struck&&Math.abs(p.x-b.x)<70&&p.y>G-120&&api.hurt(b.dmg*1.1,p.x-b.face*12))a.struck=true;
    if(a.t>=1.1){b.swing=0;b.rest=1.3;a.step=3;a.t=0}}
   else if(a.t>=1.3)return true},
  // 잔향을 불러낸다
  summon(b,a,dt,p){a.t+=dt;
   if(a.step===0){b.wind=1;b.tele=0;a.step=1}
   else if(a.step===1){b.wind=Math.max(.001,1-a.t);if(a.t>=1){b.wind=0;const[lo,hi]=api.bounds();b.def.summon.forEach((k,i)=>api.spawn(k,i%2?hi-90:lo+90,{arena:true}));a.step=2;a.t=0}}
   else if(a.t>.4)return true},
  volley:(b,a,dt,p)=>volley(b,a,dt,p,3,0),
  volley3:(b,a,dt,p)=>volley(b,a,dt,p,2,2),
  // 사라졌다가 등 뒤에 나타나 휘두른다
  blink(b,a,dt,p){a.t+=dt;
   if(a.step===0){b.inv=.95;b.ghost=.95;a.step=1}
   else if(a.step===1){if(a.t>=.45){const[lo,hi]=api.bounds();b.x=clamp(p.x-p.face*180,lo+80,hi-80);b.face=sign(p.x-b.x);a.step=2}}
   else if(a.step===2){if(a.t>=.9){b.wind=.5;b.tele=210;a.step=3;a.t=0}}
   else if(a.step===3){b.wind=Math.max(.001,.5-a.t);if(a.t>=.5){b.wind=0;strikeBoss(b,p);a.step=4;a.t=0}}
   else if(a.t>.4)return true},
  thorns:(b,a,dt,p)=>thorns(b,a,dt,p,3),
  thorns2:(b,a,dt,p)=>thorns(b,a,dt,p,5),
  // 발을 굴러 충격파를 양쪽으로 보낸다
  wave(b,a,dt,p){a.t+=dt;
   if(a.step===0){b.wind=.7;b.tele=0;a.step=1}
   else if(a.step===1){b.wind=Math.max(.001,.7-a.t);if(a.t>=.7){b.wind=0;b.swing=.3;api.shake(.2);addWave(b.x,-1,b.dmg*.85);addWave(b.x,1,b.dmg*.85);a.step=2;a.t=0}}
   else if(a.t>.6)return true},
  icicles:(b,a,dt,p)=>icicles(b,a,dt,p,4,false),
  icicles2:(b,a,dt,p)=>icicles(b,a,dt,p,7,true),
  // 바닥 전체가 얼어붙는다: 터지는 순간 공중에 있어야 한다
  frostfloor(b,a,dt,p){a.t+=dt;
   if(a.step===0){const[lo,hi]=api.bounds();b.wind=1.3;b.tele=0;addZone((lo+hi)/2,hi-lo+200,1.3,b.dmg,'frost');api.hint('frost');a.step=1}
   else{b.wind=a.t<1.3?Math.max(.001,1.3-a.t):0;if(a.t>=1.9)return true}},
  // 첫종이 울린다: 방 양쪽 끝에서 충격파가 밀려온다
  toll:(b,a,dt,p)=>toll(b,a,dt,p,false),
  toll2:(b,a,dt,p)=>toll(b,a,dt,p,true),
  // 선두의 이름을 지운다 (되찾는 방법은 game.js 의 erase/recall)
  erase(b,a,dt,p){a.t+=dt;
   if(a.step===0){b.wind=1.2;b.tele=0;api.eraseWarn();a.step=1}
   else if(a.step===1){b.wind=Math.max(.001,1.2-a.t);if(a.t>=1.2){b.wind=0;api.erase();api.bell(.8);a.step=2;a.t=0}}
   else if(a.t>.6)return true}
 };
 function bossTick(b,dt,p){
  b.inv=Math.max(0,b.inv-dt);b.ghost=Math.max(0,b.ghost-dt);b.rest=Math.max(0,b.rest-dt);
  if(b.def.weakCycle){b.weakT-=dt;if(b.weakT<=0){b.weakT=b.def.weakCycle;b.weakNow=(b.weakNow+1)%3;api.weakShift(b)}}
  const ph=b.def.phases;
  if(b.phaseIndex<ph.length-1&&b.hp/b.max<=ph[b.phaseIndex+1].at){
   b.phaseIndex++;b.moveIndex=0;b.act=null;b.wind=0;b.swing=0;b.y=G;b.inv=1.6;b.cool=1.8;hazards=[];api.phase(b,b.phaseIndex);return}
  if(b.act){if(MOVES[b.act.name](b,b.act,dt,p)){b.act=null;const c=ph[b.phaseIndex].cool;b.cool=rnd(c[0],c[1])}return}
  const dist=p.x-b.x,ad=Math.abs(dist);b.face=sign(dist);b.cool-=dt*(b.slow>0?.8:1);
  if(b.cool<=0){const list=ph[b.phaseIndex].moves;let name=list[b.moveIndex%list.length];b.moveIndex++;
   if(name==='summon'&&api.enemies().filter(e=>e.hp>0).length>=3)name='sweep';
   if(name==='erase'&&!api.canErase())name='volley';
   b.act={name,t:0,step:0};return}
  if(ad>150&&b.swing<=0){b.moving=true;b.x+=b.face*b.speed*slowMove(b)*dt}
 }

 function update(dt){
  const p=api.player(),list=api.enemies(),b=api.boss(),[lo,hi]=api.bounds(),locked=api.locked();
  for(const e of list){
   if(e.hp<=0)continue;
   e.swing=Math.max(0,e.swing-dt);e.hit=Math.max(0,e.hit-dt);e.slow=Math.max(0,e.slow-dt);e.broken=Math.max(0,e.broken-dt);e.phase+=dt;e.moving=false;
   if(e.spawnT>0){e.spawnT-=dt;continue}
   if(locked&&!e.arena)continue;          // 잠긴 구간 밖의 적은 장막 너머에서 기다린다
   AI[e.ai](e,dt,p);
   if(locked&&e.arena)e.x=clamp(e.x,lo+24,hi-24);
  }
  // 겹쳐 서지 않게 살짝 밀어낸다 (날아다니는 적은 제외)
  const near=list.filter(e=>e.hp>0&&e.ai!=='flyer'&&e.state!=='charge'&&Math.abs(e.x-p.x)<820);
  for(let i=0;i<near.length;i++)for(let j=i+1;j<near.length;j++){const a=near[i],c=near[j],d=a.x-c.x;if(Math.abs(d)<36){const s=d?Math.sign(d):(i%2?1:-1);a.x+=s*40*dt;c.x-=s*40*dt}}
  if(b&&b.hp>0){b.swing=Math.max(0,b.swing-dt);b.hit=Math.max(0,b.hit-dt);b.slow=Math.max(0,b.slow-dt);b.phase+=dt;b.moving=false;bossTick(b,dt,p);b.x=clamp(b.x,lo+60,hi-60)}
  tickHazards(dt,p);
 }
 const phaseNow=()=>{const b=api.boss();return b&&b.hp>0?b.def.phases[b.phaseIndex]:null};
 // 구역이 스스로 일으키는 위험 요소(낙뢰·낙석·가시·고드름). 보스 패턴과 같은 예고 구역을 쓴다.
 const ZONE_W={slam:132,thorn:96,frost:150,bolt:84,icicle:74};
 function zone(x,kind,dmg,delay=1){addZone(x,ZONE_W[kind]||100,delay,dmg,kind,kind==='bolt'||kind==='icicle')}
 return{make,makeBoss,update,modify,deflect,zone,moves:Object.keys(MOVES),
  reset(){hazards=[]},clearHazards(){hazards=[]},
  get hazards(){return hazards},
  wind(){const ph=phaseNow();return ph&&ph.wind||0},
  dark(){const ph=phaseNow();return!!(ph&&ph.dark)}};
}
root.UmbrellaCombat={create};
})(typeof window!=='undefined'?window:globalThis);
