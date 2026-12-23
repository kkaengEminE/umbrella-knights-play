// 세 우산 기사단 — 장·구역·적·보스 수치. 이야기 글은 story.js, 행동은 combat.js 가 맡는다.
// 구성: 프롤로그(구역 1) + 1~5장(구역 3개씩: 길 → 험로(끝에 정예) → 보스가 기다리는 곳) + 장 사이 마을.
// 험로(storms)는 그 구간 안에서 낙뢰·낙석·가시·고드름이 스스로 떨어지는 길이다.
(function(root){
const GROUND=526;
// 적 종류. hp·dmg 는 그 장의 기본값에 곱하는 배수다.
const kinds={
 wisp:{ai:'melee',sheet:'forest-wisp',name:'잔향',hp:1,dmg:1,speed:46,reach:92},
 beetle:{ai:'charger',sheet:'bell-beetle',name:'종벌레',hp:1.25,dmg:1.3,speed:38},
 lantern:{ai:'ranged',sheet:'lantern-wisp',name:'등불 잔향',hp:.8,dmg:1,speed:60,lift:26},
 scarecrow:{ai:'shield',sheet:'umbrella-scarecrow',name:'우산 허수아비',hp:1.7,dmg:1.2,speed:30,reach:112},
 cloud:{ai:'flyer',sheet:'storm-cloud',name:'먹구름 잔향',hp:.9,dmg:1.15,speed:95,lift:190}
};
const letters={w:'wisp',b:'beetle',l:'lantern',s:'scarecrow',c:'cloud'};
const elite={hp:11,dmg:1.3,xp:6,gold:5};
// 'w@700 b@980' → [{kind:'wisp',x:700},…]
const spread=s=>s.trim().split(/\s+/).filter(Boolean).map(t=>{const[k,x]=t.split('@');return{kind:letters[k]||k,x:Number(x)}});
const wave=s=>[...s].map(k=>letters[k]);
// 발판: 지면(526)에서 한 번·두 번 점프로 오를 높이만 쓴다
const plats=list=>list.map(([x,y,w])=>({x,y,w}));
function field(o){return{goal:'section',...o,plats:plats(o.plats||[]),mobs:spread(o.mobs||''),food:spread(o.food||'').map(f=>({x:f.x,type:f.kind==='a'?'apple':'meat'})),
 arenas:(o.arenas||[]).map(a=>({x:a.x,waves:a.waves.map(wave),elite:a.elite?{kind:letters[a.elite[0]],name:a.elite[1]}:null,food:a.food||null}))}}

const chapters=[
 {id:'prologue',name:'무너진 다리',theme:'bridge',variant:null,weather:'rain',hp:72,dmg:8,xp:5,gold:4,weak:null,resist:null,boss:null,town:0,
  sections:[field({name:'무너진 다리',len:5700,goal:'chapter',
   plats:[[620,430,220],[1260,398,200],[2900,420,230],[3500,388,210]],
   mobs:'w@760 w@1180 w@1620 w@1780 w@1960 w@3220 w@3400',food:'a@1450 m@3300 a@4380',
   tips:[[230,'← → 또는 A D 로 걷고, 같은 방향을 두 번 누르면 대시'],[520,'Space 로 점프 · 공중에서 한 번 더'],[700,'J 약공격 · K 강공격'],[1100,'붉은 예고가 보이면 U 로 막거나 대시로 빠져나가세요'],[1520,'Q · E 로 동료와 교대 — HP는 각자 따로입니다'],[1820,'L 고유 스킬 · T 스킬 트리']],
   story:{x:2180,id:'prologue.child'},
   arenas:[{x:2560,waves:['ww','www']},{x:3760,waves:['www','wwww'],food:'apple'},{x:4960,waves:['ww'],elite:['w','다리를 막은 큰 잔향']}],
   frag:{x:1330,y:350,id:'f00'}})]},

 {id:'forest',name:'비가 잠든 숲',theme:'forest',variant:null,weather:'rain',hp:150,dmg:15,xp:7,gold:8,weak:null,resist:null,boss:'guardian',town:1,
  sections:[
   field({name:'여우비 숲길',len:7000,
    plats:[[560,422,230],[1090,372,210],[2460,382,200],[3960,398,220],[5440,376,210]],
    mobs:'w@650 w@900 b@1150 w@2500 w@2650 b@4000 w@4150 b@5500 b@5650',food:'a@1000 m@2580 a@4080 m@5560',
    arenas:[{x:1800,waves:['www','wwb','wbb']},{x:3300,waves:['wwb','bbw','wwwb'],food:'apple'},{x:4800,waves:['wwww','bbb','wwbb'],food:'meat'},{x:6350,waves:['wbb','wwwb','bbbw']}],
    frag:{x:2560,y:336,id:'f11'}}),
   field({name:'천둥 우는 골짜기',len:6700,
    plats:[[600,410,220],[1300,372,200],[3150,396,210],[4500,380,220]],
    mobs:'w@700 b@950 w@3200 w@3350 b@4550 w@4700',food:'a@1250 m@3280 a@4620 m@6150',
    storms:[{from:1500,to:3000,kind:'bolt',every:2.6,n:1},{from:4150,to:5000,kind:'bolt',every:2.34,n:1}],
    tips:[[1420,'천둥이 가까워집니다 — 바닥에 붉은 표시가 뜨면 그 자리를 벗어나세요']],
    arenas:[{x:2250,waves:['wwb','wbb','wwwb']},{x:3900,waves:['wwww','bbw','wwbb'],food:'apple'},{x:5600,waves:['wbb','wwwb','bbbw'],elite:['b','이끼 덮인 종벌레'],food:'meat'}],
    frag:{x:3250,y:350,id:'f12'}}),
   field({name:'이끼 낀 중계탑',len:6900,goal:'boss',
    plats:[[540,414,220],[1080,370,210],[2470,392,210],[3960,378,200]],
    mobs:'w@650 b@900 w@1150 w@2500 b@2650 b@4000 w@4150',food:'m@1000 a@2580 m@4080 a@5450',
    arenas:[{x:1800,waves:['wwb','bbw','wwbb']},{x:3300,waves:['wwww','bbb','wwbb'],food:'apple'},{x:4800,waves:['wbb','wwwb','bbbw'],food:'meat'}],
    frag:{x:4060,y:332,id:'f13'}})]},

 {id:'corridor',name:'달그림자 회랑',theme:'corridor',variant:'moon',weather:'rain',hp:250,dmg:25,xp:10,gold:11,weak:0,resist:1,boss:'phantom',town:2,
  sections:[
   field({name:'꺼진 등불 길',len:7000,
    plats:[[560,428,230],[1090,366,210],[2460,388,200],[3960,392,220],[5440,382,210]],
    mobs:'w@650 l@900 w@1150 s@2500 l@2650 w@4000 l@4150 s@5500 w@5650',food:'a@1000 m@2580 a@4080 m@5560',
    arenas:[{x:1800,waves:['wwl','lls','wsl']},{x:3300,waves:['wll','ssw','wwll'],food:'apple'},{x:4800,waves:['wsl','lll','wwsl'],food:'meat'},{x:6350,waves:['lls','wsl','wwss']}],
    frag:{x:2560,y:342,id:'f21'}}),
   field({name:'무너지는 회랑',len:6700,
    plats:[[600,416,220],[1300,366,200],[3150,402,210],[4500,374,220]],
    mobs:'l@700 w@950 s@3200 l@3350 w@4550 l@4700',food:'a@1250 m@3280 a@4620 m@6150',
    storms:[{from:1500,to:3000,kind:'slam',every:2.4,n:1},{from:4150,to:5000,kind:'slam',every:2.16,n:1}],
    tips:[[1420,'천장이 흔들립니다 — 바닥에 붉은 표시가 뜨는 자리를 피하세요']],
    arenas:[{x:2250,waves:['wsl','lls','wwll']},{x:3900,waves:['wws','sll','wwsl'],food:'apple'},{x:5600,waves:['lls','wsl','wwss'],elite:['l','꺼지지 않는 등불'],food:'meat'}],
    frag:{x:3250,y:356,id:'f22'}}),
   field({name:'달그림자 종루',len:6900,goal:'boss',
    plats:[[540,408,220],[1080,376,210],[2470,386,210],[3960,384,200]],
    mobs:'l@650 w@900 s@1150 w@2500 l@2650 l@4000 s@4150',food:'m@1000 a@2580 m@4080 a@5450',
    arenas:[{x:1800,waves:['wsl','lll','wwsl']},{x:3300,waves:['wws','sll','wwsl'],food:'apple'},{x:4800,waves:['lls','wwss','wsll'],food:'meat'}],
    frag:{x:4060,y:338,id:'f23'}})]},

 {id:'garden',name:'가시꽃 폐원',theme:'garden',variant:'thorn',weather:'rain',hp:350,dmg:34,xp:14,gold:15,weak:1,resist:2,boss:'thornking',town:3,
  sections:[
   field({name:'시든 덩굴 온실',len:7000,
    plats:[[560,418,230],[1090,376,210],[2460,378,200],[3960,402,220],[5440,372,210]],
    mobs:'w@650 b@900 c@1150 s@2500 w@2650 c@4000 b@4150 s@5500 w@5650',food:'a@1000 m@2580 a@4080 m@5560',
    arenas:[{x:1800,waves:['wwb','ccw','sbb']},{x:3300,waves:['wcc','ssb','wwbc'],food:'apple'},{x:4800,waves:['bbc','wsc','wwsb'],food:'meat'},{x:6350,waves:['scc','bbw','wscb']}],
    frag:{x:2560,y:332,id:'f31'}}),
   field({name:'가시 돋는 미로',len:6700,
    plats:[[600,406,220],[1300,376,200],[3150,392,210],[4500,384,220]],
    mobs:'c@700 b@950 s@3200 w@3350 c@4550 b@4700',food:'a@1250 m@3280 a@4620 m@6150',
    storms:[{from:1500,to:3000,kind:'thorn',every:2.2,n:2},{from:4150,to:5000,kind:'thorn',every:1.98,n:2}],
    tips:[[1420,'땅 밑에서 가시가 자랍니다 — 발밑의 표시를 보고 비켜서세요']],
    arenas:[{x:2250,waves:['wsc','bbc','wwsb']},{x:3900,waves:['ccs','wbb','wscb'],food:'apple'},{x:5600,waves:['scc','bbw','wscb'],elite:['s','가시 허수아비 대장'],food:'meat'}],
    frag:{x:3250,y:346,id:'f32'}}),
   field({name:'가시왕의 안뜰',len:6900,goal:'boss',
    plats:[[540,418,220],[1080,366,210],[2470,396,210],[3960,374,200]],
    mobs:'c@650 w@900 s@1150 b@2500 c@2650 w@4000 s@4150',food:'m@1000 a@2580 m@4080 a@5450',
    arenas:[{x:1800,waves:['wsc','bbb','wwsc']},{x:3300,waves:['ccs','wbb','wscb'],food:'apple'},{x:4800,waves:['scc','bbw','wscb'],food:'meat'}],
    frag:{x:4060,y:328,id:'f33'}})]},

 {id:'observatory',name:'서리 관측소',theme:'observatory',variant:'frost',weather:'snow',hp:520,dmg:47,xp:19,gold:19,weak:2,resist:0,boss:'archivist',town:4,
  sections:[
   field({name:'눈 덮인 측량길',len:7000,
    plats:[[560,430,230],[1090,364,210],[2460,390,200],[3960,390,220],[5440,384,210]],
    mobs:'w@650 l@900 c@1150 b@2500 l@2650 c@4000 w@4150 b@5500 l@5650',food:'a@1000 m@2580 a@4080 m@5560',
    arenas:[{x:1800,waves:['wwl','ccb','wlc']},{x:3300,waves:['bbl','ccl','wwbc'],food:'apple'},{x:4800,waves:['lcc','wbb','wlcb'],food:'meat'},{x:6350,waves:['lcb','wwcc','blcb']}],
    frag:{x:2560,y:344,id:'f41'}}),
   field({name:'고드름 처마길',len:6700,
    plats:[[600,418,220],[1300,364,200],[3150,404,210],[4500,372,220]],
    mobs:'l@700 c@950 b@3200 w@3350 l@4550 c@4700',food:'a@1250 m@3280 a@4620 m@6150',
    storms:[{from:1500,to:3000,kind:'icicle',every:2.0,n:2},{from:4150,to:5000,kind:'icicle',every:1.8,n:2}],
    tips:[[1420,'처마 끝 고드름이 떨어집니다 — 머리 위를 살피며 지나가세요']],
    arenas:[{x:2250,waves:['wlc','bbl','wwlc']},{x:3900,waves:['ccl','wbb','wlcb'],food:'apple'},{x:5600,waves:['lcb','wwcc','blcb'],elite:['c','눈보라 먹구름'],food:'meat'}],
    frag:{x:3250,y:358,id:'f42'}}),
   field({name:'얼어붙은 기록실',len:6900,goal:'boss',
    plats:[[540,406,220],[1080,378,210],[2470,384,210],[3960,386,200]],
    mobs:'l@650 w@900 c@1150 b@2500 l@2650 w@4000 c@4150',food:'m@1000 a@2580 m@4080 a@5450',
    arenas:[{x:1800,waves:['wlc','bbl','wwlc']},{x:3300,waves:['ccl','wbb','wlcb'],food:'apple'},{x:4800,waves:['lcb','wwcc','blcb'],food:'meat'}],
    frag:{x:4060,y:340,id:'f43'}})]},

 {id:'tower',name:'첫종의 탑',theme:'tower',variant:'bell',weather:'bell',hp:700,dmg:58,xp:24,gold:10,weak:null,resist:null,boss:'keeper',town:5,
  sections:[
   field({name:'이름 등불 계단',len:7000,
    plats:[[560,424,230],[1090,370,210],[2460,384,200],[3960,396,220],[5440,378,210]],
    mobs:'w@650 s@900 l@1150 b@2500 c@2650 w@4000 l@4150 s@5500 c@5650',food:'a@1000 m@2580 a@4080 m@5560',
    arenas:[{x:1800,waves:['wbl','scc','wwsl']},{x:3300,waves:['bbc','lls','wscb'],food:'apple'},{x:4800,waves:['slc','wbb','wslc'],food:'meat'},{x:6350,waves:['lsc','wbbc','wslcb']}],
    frag:{x:2560,y:338,id:'f51'}}),
   field({name:'울리는 층계참',len:6700,
    plats:[[600,412,220],[1300,370,200],[3150,398,210],[4500,378,220]],
    mobs:'s@700 c@950 l@3200 b@3350 w@4550 s@4700',food:'a@1250 m@3280 a@4620 m@6150',
    storms:[{from:1500,to:3000,kind:['bolt','thorn','icicle'],every:1.9,n:2},{from:4150,to:5000,kind:['bolt','thorn','icicle'],every:1.71,n:2}],
    tips:[[1420,'첫종의 울림이 지나온 길을 모두 불러냅니다 — 예고를 보고 움직이세요']],
    arenas:[{x:2250,waves:['wsc','bbl','wslc']},{x:3900,waves:['ccs','lbb','wslcb'],food:'apple'},{x:5600,waves:['lsc','wbbc','wslcb'],elite:['s','이름 없는 문지기'],food:'meat'}],
    frag:{x:3250,y:352,id:'f52'}}),
   field({name:'첫종의 방',len:6900,goal:'boss',
    plats:[[540,412,220],[1080,372,210],[2470,390,210],[3960,380,200]],
    mobs:'s@650 l@900 c@1150 b@2500 w@2650 c@4000 s@4150',food:'m@1000 a@2580 m@4080 a@5450',
    arenas:[{x:1800,waves:['wsc','bbl','wslc']},{x:3300,waves:['ccs','lbb','wslcb'],food:'apple'},{x:4800,waves:['lsc','wbbc','wslcb'],food:'meat'}],
    frag:{x:4060,y:334,id:'f53'}})]},
];

// 보스. phases[n].at = 이 체력 비율 아래로 내려가면 그 단계로 넘어간다. moves 는 combat.js 의 패턴 이름.
// crown 은 머리 장식 시트, crownBehind 는 장식을 몸 뒤에 그린다는 뜻이다.
const bosses={
 guardian:{name:'종을 삼킨 파수꾼',sheet:'forest-guardian',crown:null,hp:9000,dmg:24,speed:70,xp:100,gold:200,summon:['wisp','wisp'],
  phases:[{at:1,cool:[1.5,2.1],moves:['sweep','slam','sweep']},{at:.5,cool:[1.1,1.6],moves:['sweep','slamWave','summon','charge']}]},
 phantom:{name:'달을 가린 망령',sheet:'forest-guardian--moon',crown:'crown-moon',crownBehind:true,hp:22000,dmg:40,speed:82,xp:160,gold:320,summon:['lantern','wisp'],
  phases:[{at:1,cool:[1.4,2],moves:['sweep','volley','blink']},{at:.5,cool:[1,1.5],moves:['blink','volley3','charge','summon'],dark:true}]},
 thornking:{name:'잠들지 않는 가시왕',sheet:'forest-guardian--thorn',crown:'crown-thorn',hp:29000,dmg:50,speed:66,xp:200,gold:440,summon:['scarecrow','wisp'],
  phases:[{at:1,cool:[1.4,2],moves:['sweep','thorns','volley']},{at:.55,cool:[1,1.5],moves:['thorns2','charge','summon','wave']}]},
 archivist:{name:'얼어붙은 기록관',sheet:'forest-guardian--frost',crown:'crown-frost',hp:50000,dmg:63,speed:74,xp:250,gold:560,summon:['cloud','lantern'],
  phases:[{at:1,cool:[1.3,1.9],moves:['sweep','icicles','wave']},{at:.5,cool:[1,1.4],moves:['icicles2','frostfloor','blink','summon'],wind:-55}]},
 keeper:{name:'첫 종지기',sheet:'forest-guardian--bell',crown:'crown-bell',hp:105000,dmg:82,speed:80,xp:0,gold:0,summon:['wisp','lantern'],bell:true,weakCycle:10,
  phases:[{at:1,cool:[1.3,1.8],moves:['sweep','slamWave','volley','charge']},{at:.66,cool:[1.1,1.5],moves:['toll','erase','icicles','blink']},{at:.33,cool:[.9,1.3],moves:['toll2','thorns2','volley3','erase','charge'],scene:'ch5.phase3'}]}
};

// 마을: 장 번호(1~5)와 같다. 주민 위치는 화면 좌표.
const towns=[null,
 {name:'우산지기 마을',local:{sheet:'npc-child',name:'다온'}},
 {name:'달등 나루',local:{sheet:'npc-lampkeeper',name:'초롱',title:'등지기'}},
 {name:'가시울 온실',local:{sheet:'npc-gardener',name:'새봄',title:'정원사'}},
 {name:'눈꽃 산장',local:{sheet:'npc-lodgekeeper',name:'마루',title:'산장지기'}},
 {name:'우산지기 마을',local:{sheet:'npc-child',name:'다온'}}];
const townSpots={local:700,moa:520,ru:900,exit:1220};
// 대화 창에 보일 얼굴: 말하는 사람 이름 → [시트, 잘라 낼 왼쪽, 위, 시트의 칸 수]. 칸 안의 96×116 영역을 2배로 보여 준다.
// 여기에 없는 이름(목소리만 들리는 사람 등)은 두건 쓴 실루엣으로 나온다.
const cast={'모아':['npc-moa',82,90,2],'루':['npc-ru',76,83,2],'다온':['npc-child',78,92,2],'노란 비옷 아이':['npc-child',78,92,2],
 '초롱':['npc-lampkeeper',92,80,2],'새봄':['npc-gardener',87,85,2],'마루':['npc-lodgekeeper',81,83,2],
 '종을 삼킨 파수꾼':['forest-guardian',85,8,6],'파수꾼 바우':['forest-guardian',85,8,6],'달을 가린 망령':['forest-guardian--moon',85,8,6],
 '잠들지 않는 가시왕':['forest-guardian--thorn',85,8,6],'얼어붙은 기록관':['forest-guardian--frost',85,8,6],'첫 종지기':['forest-guardian--bell',85,8,6],
 '우산지기 모아':['npc-moa',82,90,2],'기록지기 루':['npc-ru',76,83,2]};

// 구역 길이에서 문·보스 자리·카메라 끝을 정한다
function layout(s){const boss=s.goal==='boss';return{len:s.len,gate:boss?s.len-1300:Infinity,arenaLeft:s.len-1190,bossX:s.len-300,exit:s.len-50,camMax:s.len-1210,camBoss:s.len-1250}}

// 공방 가격: [첫 단계 값, 단계마다 더해지는 값]
const shop={weapon:[360,280],armor:[320,240]};
root.CONTENT={GROUND,kinds,letters,elite,chapters,bosses,towns,townSpots,cast,layout,shop,order:Object.keys(kinds),fragmentCount:16};
})(typeof window!=='undefined'?window:globalThis);
