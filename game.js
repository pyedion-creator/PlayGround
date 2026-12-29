import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const canvas = $('#world');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#10282b');
scene.fog = new THREE.FogExp2('#10282b', 0.018);
const camera = new THREE.PerspectiveCamera(47, innerWidth / innerHeight, .1, 150);
camera.position.set(0, 5.3, 10.2);
camera.lookAt(0, 1.1, -6);
scene.add(new THREE.HemisphereLight('#b7ffea', '#17232c', 2.25));
const keyLight = new THREE.DirectionalLight('#e5ffd5', 3.2);
keyLight.position.set(-5, 11, 6); keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024,1024); scene.add(keyLight);
const pinkLight = new THREE.PointLight('#ff6681', 18, 19); pinkLight.position.set(5, 3, -8); scene.add(pinkLight);
const cyanLight = new THREE.PointLight('#47d8c0', 15, 20); cyanLight.position.set(-6, 4, -12); scene.add(cyanLight);
const mat = (color, roughness=.6, metalness=.05, emissive=null, intensity=0) => new THREE.MeshStandardMaterial({color,roughness,metalness, ...(emissive?{emissive:new THREE.Color(emissive),emissiveIntensity:intensity}:{})});
const materials = { road:mat('#17292e',.9), edge:mat('#d8ff43',.34,.1,'#d8ff43',.5), white:mat('#d8e8d9'), lime:mat('#d8ff43',.4,.15,'#d8ff43',.4), dark:mat('#112329'), pink:mat('#fa7781',.36,.1,'#fa536e',.5), teal:mat('#41cdb4',.38,.1,'#35bca7',.3), gold:mat('#ffe26c',.3,.15,'#ffb800',.8) };
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200,180),mat('#182d31'));
ground.rotation.x=-Math.PI/2; ground.position.set(0,-.3,-38); ground.receiveShadow=true; scene.add(ground);
const road = new THREE.Mesh(new THREE.PlaneGeometry(8.7,150),materials.road); road.rotation.x=-Math.PI/2; road.position.set(0,-.27,-42); road.receiveShadow=true; scene.add(road);
const lineMat=mat('#59756e',.7,0,'#38645a',.35);
for(let laneEdge of [-1.48,1.48]){const line=new THREE.Mesh(new THREE.BoxGeometry(.035,.025,150),lineMat);line.position.set(laneEdge,-.245,-42);scene.add(line)}
for(let x of [-4.3,4.3]){const rail=new THREE.Mesh(new THREE.BoxGeometry(.13,.15,150),materials.edge);rail.position.set(x,-.18,-42);scene.add(rail)}
const dashMat=mat('#9cb7a6',.7,0,'#66927a',.3), roadDashes=[];
for(let lane of [-1,1]) for(let i=0;i<15;i++){const dash=new THREE.Mesh(new THREE.BoxGeometry(.035,.016,1.8),dashMat);dash.position.set(lane*1.48,-.245,5-i*6);scene.add(dash);roadDashes.push(dash)}
// Abstract, low-poly neon district skyline.
const city=new THREE.Group(); scene.add(city);
for(let side of [-1,1]) for(let i=0;i<17;i++){
  const h=3+Math.random()*9,w=1.5+Math.random()*2.2, depth=2+Math.random()*2;
  const building=new THREE.Mesh(new THREE.BoxGeometry(w,h,depth),mat(i%3?'#1a3438':'#233b3d',.92));
  building.position.set(side*(7+Math.random()*7),h/2-0.2,-4-i*5.2-(Math.random()*2));city.add(building);
  const strips=2+Math.floor(Math.random()*4);
  for(let n=0;n<strips;n++){const windowLine=new THREE.Mesh(new THREE.BoxGeometry(w*.6,.035,.04),i%4===0?materials.pink:lineMat);windowLine.position.set(building.position.x, .7+n*h/(strips+1),building.position.z+depth/2+.025);city.add(windowLine)}
  const sign=new THREE.Mesh(new THREE.BoxGeometry(.08,h*.42,.09),side===-1?materials.teal:materials.pink);sign.position.set(building.position.x+(side===-1?w/2+.04:-w/2-.04),h*.55,building.position.z+depth/2+.03);city.add(sign);
}
const laneX=[-2.2,0,2.2];
const runner = new THREE.Group(); scene.add(runner); runner.position.set(0,0,1.5);
const avatarRig = new THREE.Group(); runner.add(avatarRig);
let currentSkin='Pulse';
const skinData=[
 {name:'Pulse',color:'#d8ff43',price:0,tag:'EQUIPPED'},
 {name:'Volt',color:'#67e8d5',price:120,tag:'120 ◆'},
 {name:'Cherry',color:'#ff6e85',price:220,tag:'220 ◆'},
 {name:'Ultraviolet',color:'#a995ff',price:360,tag:'360 ◆'},
 {name:'Solar',color:'#ffc95a',price:500,tag:'500 ◆'},
 {name:'Ghost',color:'#e4f2ee',price:700,tag:'700 ◆'}
];
const saveDefault={coins:240,earned:0,best:0,runs:0,rivals:0,sparks:3,levels:{magnet:0,boost:0,guard:0},owned:['Pulse'],skin:'Pulse'};
let data; try{data={...saveDefault,...JSON.parse(localStorage.getItem('runriot-save')||'{}')};data.levels={...saveDefault.levels,...(data.levels||{})};data.owned=data.owned||['Pulse']}catch{data={...saveDefault,levels:{...saveDefault.levels},owned:['Pulse']}}
function save(){localStorage.setItem('runriot-save',JSON.stringify(data));updateProfile()}
let runnerParts={};
function buildRunner(){
  avatarRig.clear(); const color=skinData.find(s=>s.name===currentSkin)?.color||'#d8ff43';
  const suit=mat(color,.42,.12,color,.14), black=mat('#0c171a',.5,.1), face=mat('#f3f5e9',.35,.04), glow=mat(color,.3,.2,color,.7);
  const capsule=(a,b,r,material)=>{const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),dir=new THREE.Vector3().subVectors(end,start);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r*.82,r,dir.length(),8),material);mesh.position.copy(start).add(end).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());mesh.castShadow=true;avatarRig.add(mesh);return mesh};
  const sphere=(pos,r,material,scale=[1,1,1])=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,10),material);m.position.set(...pos);m.scale.set(...scale);m.castShadow=true;avatarRig.add(m);return m};
  const torso=capsule([0,1.02,0],[0,1.82,0],.17,suit);
  sphere([0,1.97,0],.24,face,[.85,1.05,.8]);
  sphere([0,1.94,.19],.105,black,[1,.65,.25]);
  sphere([0,1.97,.222],.023,glow,[1,1,.5]);
  capsule([0,1.16,0],[0,.91,0],.13,black);
  const limbs={};
  for(let side of [-1,1]){
    limbs['arm'+side]=new THREE.Group();limbs['arm'+side].position.set(side*.16,1.65,0);avatarRig.add(limbs['arm'+side]);
    const upper=new THREE.Mesh(new THREE.CylinderGeometry(.075,.09,.43,8),suit);upper.position.set(side*.09,-.23,0);upper.rotation.z=side*-.28;upper.castShadow=true;limbs['arm'+side].add(upper);
    const fore=new THREE.Mesh(new THREE.CylinderGeometry(.055,.072,.37,8),black);fore.position.set(side*.16,-.58,.015);fore.rotation.z=side*-.3;fore.castShadow=true;limbs['arm'+side].add(fore);
    sphere([side*.18,-.78,.02],.075,glow,[.8,.85,.85]);
    limbs['leg'+side]=new THREE.Group();limbs['leg'+side].position.set(side*.105,.9,0);avatarRig.add(limbs['leg'+side]);
    const thigh=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,.48,8),black);thigh.position.y=-.23;thigh.castShadow=true;limbs['leg'+side].add(thigh);
    const shin=new THREE.Mesh(new THREE.CylinderGeometry(.065,.085,.42,8),suit);shin.position.set(0,-.63,.02);shin.castShadow=true;limbs['leg'+side].add(shin);
    const shoe=new THREE.Mesh(new THREE.BoxGeometry(.19,.11,.34),glow);shoe.position.set(0,-.86,.11);shoe.castShadow=true;limbs['leg'+side].add(shoe);
  }
  runnerParts={...limbs,torso};
}
buildRunner();

let state='lobby',selectedMode='solo',teamSize=4,selectedSkin=data.skin||'Pulse',lane=1,targetX=0,speed=15,distance=0,runCoins=0,spawnTimer=1.1,entities=[],clock=new THREE.Clock(),jumpTime=0,slideTime=0,toastTimer;
const entityGroup=new THREE.Group();scene.add(entityGroup);
function addEntity(type,laneIndex,z){
  const root=new THREE.Group();root.position.set(laneX[laneIndex],0,z);root.userData={type,lane:laneIndex,hit:false};
  if(type==='coin'){
    const coin=new THREE.Mesh(new THREE.TorusGeometry(.24,.075,8,18),materials.gold);coin.position.y=1.15;coin.rotation.x=Math.PI/2;coin.castShadow=true;root.add(coin);
    const core=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),materials.gold);core.position.y=1.15;root.add(core);
  } else if(type==='gate'){
    for(let x of [-.6,.6]){const post=new THREE.Mesh(new THREE.BoxGeometry(.12,1.65,.18),materials.pink);post.position.set(x,.82,0);post.castShadow=true;root.add(post)}
    const beam=new THREE.Mesh(new THREE.BoxGeometry(1.34,.24,.3),materials.pink);beam.position.set(0,1.55,0);beam.castShadow=true;root.add(beam);
    const light=new THREE.Mesh(new THREE.BoxGeometry(.64,.035,.32),materials.white);light.position.set(0,1.39,.02);root.add(light);
  } else if(type==='wall'){
    const block=new THREE.Mesh(new THREE.BoxGeometry(1.15,1.58,.65),materials.pink);block.position.y=.79;block.castShadow=true;block.receiveShadow=true;root.add(block);
    const stripe=new THREE.Mesh(new THREE.BoxGeometry(1.17,.12,.67),materials.white);stripe.position.y=1.15;root.add(stripe);
  } else {
    const block=new THREE.Mesh(new THREE.BoxGeometry(1.14,.6,.7),materials.teal);block.position.y=.3;block.castShadow=true;root.add(block);
    const cap=new THREE.Mesh(new THREE.BoxGeometry(.72,.08,.72),materials.white);cap.position.y=.63;root.add(cap);
  }
  entityGroup.add(root);entities.push(root);return root;
}
function spawnWave(){
  const z=-57; const r=Math.random();
  if(r<.34){const blocked=Math.floor(Math.random()*3);addEntity(Math.random()<.54?'hurdle':'gate',blocked,z);let safe=(blocked+1+Math.floor(Math.random()*2))%3;for(let i=0;i<5;i++)addEntity('coin',safe,z-2.2-i*1.6)}
  else if(r<.57){const blocked=Math.floor(Math.random()*3);addEntity('wall',blocked,z);for(let l=0;l<3;l++)if(l!==blocked&&Math.random()<.75)addEntity('coin',l,z-3)}
  else {const l=Math.floor(Math.random()*3);for(let i=0;i<7;i++)addEntity('coin',l,z-i*1.65);if(Math.random()<.45)addEntity(Math.random()<.5?'hurdle':'gate',(l+1+Math.floor(Math.random()*2))%3,z-10)}
}
function cleanupEntities(){entities=entities.filter(e=>{if(e.position.z>8){entityGroup.remove(e);e.traverse(o=>{if(o.geometry)o.geometry.dispose()});return false}return true})}
function setView(view){if(state==='running'||state==='countdown'||state==='paused')return;$$('.view').forEach(v=>v.classList.toggle('active',v.id===`${view}-view`));$$('.nav-item').forEach(v=>v.classList.toggle('active',v.dataset.view===view));$('#game-hud').classList.remove('show');state='lobby';}
function showToast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2100)}
function refreshWallet(){$('#wallet-count').textContent=data.coins.toLocaleString();$('#spark-count').textContent=data.sparks;}
function updateProfile(){$('#wallet-count').textContent=data.coins.toLocaleString();$('#best-stat').innerHTML=`${data.best} <i>m</i>`;$('#runs-stat').textContent=data.runs;$('#earned-stat').textContent=data.earned;$('#rivals-stat').textContent=data.rivals;$('#spark-count').textContent=data.sparks;$('#runner-level').textContent=String(1+Object.values(data.levels).reduce((a,b)=>a+b,0)).padStart(2,'0');}
function renderSkins(){
  $('#skin-grid').innerHTML=skinData.map(s=>{const owned=data.owned.includes(s.name);return `<button class="skin-card ${selectedSkin===s.name?'selected':''}" data-skin="${s.name}"><span class="skin-swatch" style="background:${s.color};color:${s.color}"></span><b>${s.name}</b><small>${owned?'OWNED':s.tag}</small>${owned&&data.skin===s.name?'<span class="owned">✓</span>':''}</button>`}).join('');
  $$('.skin-card').forEach(btn=>btn.onclick=()=>{selectedSkin=btn.dataset.skin;renderSkins();const skin=skinData.find(s=>s.name===selectedSkin);if(!data.owned.includes(selectedSkin))$('#equip-button').textContent=`UNLOCK · ${skin.price} ◆`;else $('#equip-button').innerHTML='EQUIP SKIN <b>↗</b>'});
  const skin=skinData.find(s=>s.name===selectedSkin);$('#equip-button').innerHTML=data.owned.includes(selectedSkin)?'EQUIP SKIN <b>↗</b>':`UNLOCK · ${skin.price} ◆`;
}
const skillInfo=[['magnet','◉','Coin magnet','Pull credits from a wider lane.','+18% pickup range'],['boost','↗','Quick start','Begin every run with a speed burst.','+0.6s boost duration'],['guard','◇','Second wind','A little more room for mistakes.','+1 near-miss shield']];
function renderSkills(){
  $('#skill-list').innerHTML=skillInfo.map(([id,glyph,name,desc,benefit])=>{const level=data.levels[id],cost=level+1;return `<div class="skill-row"><div class="skill-glyph">${glyph}</div><div class="skill-info"><b>${name}</b><small>${desc} <span style="color:#d8ff43">${benefit}</span></small></div><div class="skill-level"><b>LV ${level}</b>${level>=3?'MAX':'NEXT · '+cost+' ✳'}</div><button class="upgrade" data-skill="${id}" ${level>=3||data.sparks<cost?'disabled':''}>${level>=3?'MAX':'UPGRADE'}</button></div>`}).join('');
  $$('.upgrade').forEach(b=>b.onclick=()=>{const id=b.dataset.skill,cost=data.levels[id]+1;if(data.sparks<cost||data.levels[id]>=3)return;data.sparks-=cost;data.levels[id]++;save();renderSkills();showToast('UPGRADE UNLOCKED · '+skillInfo.find(s=>s[0]===id)[2].toUpperCase())});
  updateProfile();
}
function startRun(){
  if(state==='running'||state==='countdown')return;
  $$('.view').forEach(v=>v.classList.remove('active'));$$('.nav-item').forEach(v=>v.classList.remove('active'));
  $('#game-hud').classList.add('show');$('#result-modal').classList.remove('show');$('#countdown').classList.add('show');
  $('#hud-mode').innerHTML=`${selectedMode==='solo'?'SOLO SPRINT':selectedMode==='squad'?`SQUAD RUN · ${teamSize} PLAYERS`:'RIVAL RACE'} <span>•</span> ${selectedMode==='rivals'?'PVP RIVALS':'PVE ENDLESS'}`;
  $('.rank-stat').style.display=selectedMode==='rivals'?'block':'none';
  $('#race-strip').innerHTML=selectedMode==='rivals'?['NOVA','KAI','MICA'].map((n,i)=>`<span class="racer-chip"><strong>${i+2}</strong>${n}</span>`).join(''):selectedMode==='squad'?Array.from({length:teamSize-1},(_,i)=>`<span class="racer-chip"><strong>+</strong>${['NOVA','KAI','MICA'][i]} · CREW</span>`).join(''):'';
  lane=1;targetX=0;runner.position.x=0;runner.position.y=0;distance=0;runCoins=0;speed=15;spawnTimer=1.35;jumpTime=0;slideTime=0;
  entities.forEach(e=>entityGroup.remove(e));entities=[];
  $('#distance').innerHTML='0<span>m</span>';$('#run-coins').textContent='0';$('#position').innerHTML='1<span>/4</span>';
  state='countdown';let n=3;$('#countdown span').textContent=n;
  const timer=setInterval(()=>{if(state!=='countdown'){clearInterval(timer);return}n--;if(n>0){const el=$('#countdown span');el.textContent=n;el.style.animation='none';void el.offsetWidth;el.style.animation=''}else{clearInterval(timer);$('#countdown').classList.remove('show');state='running';showToast(selectedMode==='rivals'?'RIVALS LOCKED IN — GO!':'RUN STARTED — STAY SHARP')}} ,750);
}
function finishRun(reason='CRASHED OUT'){
  if(state!=='running')return;state='result';$('#game-hud').classList.remove('show');
  const meters=Math.floor(distance),bonus=Math.floor(meters/100)+runCoins;
  data.coins+=bonus;data.earned+=bonus;data.runs++;if(meters>data.best)data.best=meters;if(selectedMode==='rivals'&&meters>350)data.rivals++;if(data.runs%4===0)data.sparks++;
  save();$('#result-kicker').textContent=reason;$('#result-title').innerHTML=meters>350?'NICE<br><em>RUN.</em>':'RUN<br><em>OVER.</em>';
  $('#result-subtitle').textContent=selectedMode==='rivals'&&meters>350?'You left the pack in your dust.':'Every step gets you closer to your next unlock.';
  $('#result-distance').textContent=meters+'m';$('#result-coins').textContent='+'+bonus;$('#result-best').textContent=data.best+'m';$('#result-modal').classList.add('show');
}
function moveLane(dir){if(state!=='running')return;lane=Math.max(0,Math.min(2,lane+dir));targetX=laneX[lane]}
function jump(){if(state==='running'&&jumpTime<=0&&slideTime<=0)jumpTime=.01}
function slide(){if(state==='running'&&slideTime<=0&&jumpTime<=0)slideTime=.72}
function handleAction(action){if(action==='left')moveLane(-1);if(action==='right')moveLane(1);if(action==='jump')jump();if(action==='slide')slide()}
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','a','d','w','s','A','D','W','S'].includes(e.key))e.preventDefault();if(e.key==='ArrowLeft'||e.key==='a'||e.key==='A')handleAction('left');if(e.key==='ArrowRight'||e.key==='d'||e.key==='D')handleAction('right');if(e.key==='ArrowUp'||e.key==='w'||e.key==='W'||e.key===' ')handleAction('jump');if(e.key==='ArrowDown'||e.key==='s'||e.key==='S')handleAction('slide');if(e.key==='Escape'||e.key==='p'||e.key==='P'){if(state==='running')pauseRun();else if(state==='paused')resumeRun()}});
$$('.touch-controls button').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();handleAction(b.dataset.touch)})});
$$('.nav-item').forEach(b=>b.onclick=()=>{setView(b.dataset.view);if(b.dataset.view==='skins')renderSkins();if(b.dataset.view==='skills')renderSkills()});
$$('.brand').forEach(b=>b.onclick=()=>setView('play'));
$$('.mode-card').forEach(b=>b.onclick=()=>{$$('.mode-card').forEach(c=>c.classList.remove('selected'));b.classList.add('selected');selectedMode=b.dataset.mode;$('#team-size').classList.toggle('show',selectedMode==='squad')});
$$('.size-choice').forEach(b=>b.onclick=()=>{$$('.size-choice').forEach(c=>c.classList.remove('selected'));b.classList.add('selected');teamSize=Number(b.dataset.size)});
$('#play-button').onclick=startRun;$('#retry-button').onclick=startRun;$('#home-button').onclick=()=>{$('#result-modal').classList.remove('show');setView('play')};
$('#equip-button').onclick=()=>{const skin=skinData.find(s=>s.name===selectedSkin);if(!data.owned.includes(selectedSkin)){if(data.coins<skin.price){showToast('NOT ENOUGH CREDITS — KEEP RUNNING!');return}data.coins-=skin.price;data.owned.push(selectedSkin)}data.skin=selectedSkin;currentSkin=selectedSkin;buildRunner();save();renderSkins();showToast(`${selectedSkin.toUpperCase()} SKIN EQUIPPED`)};
$('#profile-button').onclick=()=>{setView('profile');updateProfile()};$('#how-button').onclick=()=>$('#info-modal').classList.add('show');$('#close-info').onclick=$('#got-it').onclick=()=>$('#info-modal').classList.remove('show');$('#info-modal').addEventListener('click',e=>{if(e.target===$('#info-modal'))$('#info-modal').classList.remove('show')});
$('#reset-button').onclick=()=>{if(confirm('Reset all run stats and unlocked cosmetics?')){localStorage.removeItem('runriot-save');data={...saveDefault,owned:['Pulse'],levels:{...saveDefault.levels}};currentSkin='Pulse';selectedSkin='Pulse';save();renderSkins();renderSkills();showToast('RUN DATA RESET')}};
function pauseRun(){if(state!=='running')return;state='paused';$('#countdown').classList.add('show');$('#countdown span').textContent='Ⅱ';$('#countdown span').style.animation='none';$('#countdown').style.pointerEvents='auto';$('#countdown').onclick=()=>resumeRun()}
function resumeRun(){if(state!=='paused')return;$('#countdown').classList.remove('show');$('#countdown').style.pointerEvents='none';$('#countdown').onclick=null;$('#countdown span').style.animation='';state='running'}
$('#pause-button').onclick=pauseRun;
function updateGame(dt,time){
  // Idle motion keeps the lobby alive while the runner waits to sprint.
  const active=state==='running';
  const animTime=time*(active?1.0:.52);
  runnerParts['arm1'].rotation.x=Math.sin(animTime*11)*.72;runnerParts['arm1'].rotation.z=.12;
  runnerParts['arm-1'].rotation.x=-Math.sin(animTime*11)*.72;runnerParts['arm-1'].rotation.z=-.12;
  runnerParts['leg1'].rotation.x=-Math.sin(animTime*11)*.78;runnerParts['leg-1'].rotation.x=Math.sin(animTime*11)*.78;
  if(active){
    speed=Math.min(25,speed+dt*.19);distance+=speed*dt*.74;
    $('#distance').innerHTML=`${Math.floor(distance)}<span>m</span>`;
    spawnTimer-=dt;if(spawnTimer<=0){spawnWave();spawnTimer=Math.max(.95,1.8-distance/650)}
    jumpTime=jumpTime>0?jumpTime+dt:0;slideTime=slideTime>0?slideTime-dt:0;
    runner.position.y=jumpTime>0&&jumpTime<.88?Math.sin(jumpTime/.88*Math.PI)*1.45:0;
    if(jumpTime>=.88)jumpTime=0;
    avatarRig.scale.y=slideTime>0?.55:1;avatarRig.position.y=slideTime>0?.02:0;
    runner.position.x+=(targetX-runner.position.x)*Math.min(1,dt*11);
    roadDashes.forEach(d=>{d.position.z+=speed*dt;if(d.position.z>7)d.position.z-=90});
    for(const entity of entities){
      entity.position.z+=speed*dt;
      if(entity.userData.hit)continue;
      const laneGap=Math.abs(entity.position.x-runner.position.x),zGap=Math.abs(entity.position.z-runner.position.z);
      if(entity.userData.type==='coin'){
        const magnet=1+(data.levels.magnet||0)*.7;
        if(laneGap<(data.levels.magnet?magnet:.68)&&zGap<1.05){entity.userData.hit=true;entityGroup.remove(entity);runCoins++;$('#run-coins').textContent=runCoins;continue}
      } else if(laneGap<.72&&zGap<.9){
        const type=entity.userData.type,cleared=(type==='hurdle'&&runner.position.y>.72)||(type==='gate'&&slideTime>0);
        entity.userData.hit=true;
        if(cleared){continue}
        if(data.levels.guard>0){data.levels.guard--;save();entityGroup.remove(entity);showToast('SECOND WIND — SHIELD USED');renderSkills();continue}
        finishRun('OBSTACLE HIT');break;
      }
    }
    cleanupEntities();
    if(selectedMode==='rivals'){
      const rivals=[.92,.77,.62].map((p,i)=>Math.max(0,Math.floor(distance*p+Math.sin(time*(i+1))*22)));
      const rank=1+rivals.filter(r=>r>distance).length;$('#position').innerHTML=`${rank}<span>/4</span>`;
      $$('.racer-chip').forEach((el,i)=>{el.innerHTML=`<strong>${i+2}</strong>${['NOVA','KAI','MICA'][i]} · ${rivals[i]}m`});
    }
  } else {
    roadDashes.forEach(d=>{d.position.z+=dt*2;if(d.position.z>7)d.position.z-=90});
    runner.position.x+=(0-runner.position.x)*Math.min(1,dt*4);
    runner.position.y=Math.sin(time*2.8)*.055;
    avatarRig.scale.y=1;avatarRig.position.y=0;
  }
  entities.forEach(e=>{if(e.userData.type==='coin')e.rotation.y+=dt*2.3});
  camera.position.x+=(runner.position.x*.16-camera.position.x)*Math.min(1,dt*1.5);
  camera.lookAt(runner.position.x*.12,1.15,-6);
  pinkLight.intensity=17+Math.sin(time*2)*2;cyanLight.intensity=14+Math.cos(time*1.7)*2;
}
function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.04),time=clock.elapsedTime;updateGame(dt,time);renderer.render(scene,camera)}
window.addEventListener('resize',()=>{renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
renderSkins();renderSkills();updateProfile();refreshWallet();frame();
