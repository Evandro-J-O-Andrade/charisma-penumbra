const elements=[
  ['Brasa','#ff956b','Explosão no alvo'],['Maré','#77e5e7','Restaura vida'],['Vento','#b9f1ae','Empurra um inimigo'],
  ['Rocha','#ebc384','Protege um aliado'],['Raio','#fae973','Salta entre dois alvos'],['Gelo','#97d9ff','Paralisa um alvo'],
  ['Luz','#fff0ac','Reanima ou cura'],['Sombra','#c49af3','Drena vitalidade'],['Lua','#fac5ed','Magia pessoal']
];

const formations={charisma:[-45,28],lua:[-55,42],mika:[45,26],iris:[-38,-43],vesper:[50,-46],danielle:[0,-65]};
let traces=[];
function formParty(x,y,recover){
  const prior=units;
  units={};traces=[];clearCombatEffects();if(recover)chorusCooldown=0;
  for(const [id,offset] of Object.entries(formations)){
    if((soloJourney()&&id!==activeHero)||(id==='danielle'&&!progress.danielleFreed&&id!==activeHero))continue;
    const old=prior[id];
    const ally={id,x,y,hp:recover||!old?maxHp():old.hp,mana:recover||!old?maxMana():old.mana,face:{x:1,y:0},
      focusClock:0,positionClock:0,ward:0,rest:.35+Math.random()*.6,immune:0,walking:false,pose:'idle',poseTime:0,facing:1,skillWait:0,route:[],pathWait:0};
    if(id!==activeHero&&!blocked(x+offset[0],y+offset[1],9)){ally.x+=offset[0];ally.y+=offset[1];}
    units[id]=ally;
  }
  player=units[activeHero];
  if(player.hp<=0)player.hp=1;
  if(supportHero===activeHero||!units[supportHero])supportHero=Object.keys(units).find(k=>k!==activeHero)??activeHero;
}
function poseFor(u,action){u.pose=action;u.poseTime=.52;}
function followers(){return Object.values(units).filter(u=>u!==player);}
function nearestLiving(point){return Object.values(units).filter(u=>u.hp>0&&(u===player||current!=='village')).sort((a,b)=>distance(a,point)-distance(b,point))[0]||player;}
function leastHealthy(origin,range,revive=false){
  return Object.values(units).filter(u=>(current!=='village'||u===player)&&distance(u,origin)<=range&&u.hp<maxHp()&&(u.hp>0||revive))
    .sort((a,b)=>a.hp-b.hp||distance(origin,a)-distance(origin,b))[0];
}
function damageAlly(unit,amount=1){
  if(unit.immune>0||unit.ward>0||unit.hp<=0)return;
  unit.hp=Math.max(0,unit.hp-amount);unit.immune=.7;
  if(unit.hp===0)effects.push({x:unit.x,y:unit.y,text:'Caída',color:'#ffcacd',t:.75});
}
function changeHero(id){
  if(dialog||festival||soloJourney()||!units[id])return;
  if(units[id].hp===0){notify('Reanime '+crew[id][0]+' com Luz (7).');return;}
  const old=activeHero;
  activeHero=id;player=units[id];
  if(id===supportHero)supportHero=old;
  guard=slash=cooldown=0;invincible=player.immune;hudKey='';hud();updateRoster();
  notify('Você controla '+crew[id][0]+'.');
}
function cycleMember(job){
  if(dialog||festival||soloJourney())return;
  const ids=Object.keys(units).filter(id=>units[id].hp>0&&(job==='leader'||id!==activeHero));
  if(!ids.length)return;
  const next=ids[(ids.indexOf(job==='leader'?activeHero:supportHero)+1)%ids.length];
  if(job==='leader')changeHero(next);
  else{supportHero=next;updateRoster();notify(crew[next][0]+' responde ao comando V.');}
}
function updateRoster(){
  $('leader').textContent=crew[activeHero][0];
  $('signature').textContent='G · '+crew[activeHero][1];
  const chorusButton=$('team-combo');
  if(chorusButton)chorusButton.hidden=soloJourney();
  $('cycle-support').hidden=soloJourney();$('call-support').hidden=soloJourney();
  if(chorusButton)chorusButton.textContent=chorusCooldown>0?'X · Coro ('+Math.ceil(chorusCooldown)+' s)':'X · Coro dos Cinco';
  $('cycle-support').textContent='T · Apoio: '+crew[supportHero][0];
  for(const b of $('roster').children){
    const id=b.dataset.hero,unit=units[id];
    b.hidden=!unit;
    b.setAttribute('aria-pressed',String(id===activeHero));
    const label=crew[id][0]+' · '+identityElement[id]+(unit?' · '+unit.hp+' PV':'');
    if(b.textContent!==label)b.textContent=label;
  }
}
function closest(origin,range){
  return mobs.filter(e=>e.hp>0&&distance(e,origin)<range).sort((a,b)=>distance(a,origin)-distance(b,origin))[0];
}
function beam(from,to,color,label){
  traces.push({ax:from.x,ay:from.y-22,bx:to.x,by:to.y-18,color,t:.42});
  if(label)effects.push({x:to.x,y:to.y-15,text:label,t:.75,color});
}
function castElement(slot,caster=player,command=false){
  if(!caster||dialog||festival||chorus)return;
  if(caster.hp<=0){notify('O apoio precisa de Luz (7).');return;}
  if(caster.skillWait>0||caster.mana<1){notify(caster.skillWait>0?'Magia em recarga.':'Energia insuficiente.');return;}
  const [name,color]=elements[slot-1],bonus=Number(affinity[caster.id]===slot);
  const radius=caster.id==='vesper'?320:230;
  const foe=closest(caster,radius), hurt=leastHealthy(caster,300,slot===7);
  let target=foe, tag=name;
  switch(slot){
    case 1:
      if(!foe)break;
      for(const e of mobs.filter(e=>e.hp>0&&distance(e,foe)<75))hurtEnemy(e,2+bonus);
      break;
    case 2:case 7:
      target=hurt;
      if(target){const down=target.hp===0;target.hp=Math.min(maxHp(),target.hp+(slot===7?2:3)+bonus);tag=down?'Reanimada':name+' +PV';}
      break;
    case 3:
      if(foe){const dir=direct(caster,foe);for(let i=0;i<8;i++)motion(foe,dir.x*5,dir.y*5,8);hurtEnemy(foe,1+bonus);}
      break;
    case 4:
      target=command?player:caster;target.ward=2.8+bonus;tag='Guarda de rocha';break;
    case 5:
      if(foe){
        hurtEnemy(foe,2+bonus);
        const other=mobs.find(e=>e!==foe&&e.hp>0&&distance(foe,e)<140);
        if(other){beam(foe,other,color,'');hurtEnemy(other,1+bonus);}
      }
      break;
    case 6:
      if(foe){if(foe.kind!=='boss'){foe.state='staggered';foe.time=2+bonus;}hurtEnemy(foe,1);}
      break;
    case 8:
      if(foe){const hp=foe.hp;hurtEnemy(foe,2+bonus);if(foe.hp<hp)caster.hp=Math.min(maxHp(),caster.hp+1);}
      break;
    case 9:
      tag=crew[caster.id][1];
      if(caster.id==='lua'){
        target=leastHealthy(caster,345,true);
        if(target)target.hp=Math.min(maxHp(),target.hp+4);
      }else if(caster.id==='iris'){
        target=command?player:caster;
        if(current==='forest'&&distance(caster,map().exits[1])<155&&seals()===3){
          progress.opened=true;progress.quest=Math.max(progress.quest,2);save();tag='Portal aberto';
        }else target.ward=3.4;
      }else if(caster.id==='charisma'){
        target=caster;caster.ward=1.6;
        for(const e of mobs.filter(e=>e.hp>0&&distance(e,caster)<165&&e.kind!=='boss')){e.state='staggered';e.time=1.5;hurtEnemy(e,1);}
      }else if(caster.id==='danielle'&&foe){
        foe.state='staggered';foe.time=1.5;hurtEnemy(foe,3);
      }else if(foe){
        if(caster.id==='mika'){foe.state='staggered';foe.time=2;}
        hurtEnemy(foe,caster.id==='vesper'?4:2);
      }
      break;
  }
  if(!target){notify([2,7].includes(slot)||caster.id==='lua'&&slot===9?'A equipe ao alcance já está recuperada.':'Nenhum alvo ao alcance.');return;}
  caster.mana--;caster.skillWait=slot===9?2.7:1.05;
  poseFor(caster,'cast');attackVoice(caster.id,slot);beam(caster,target,color,tag);
  if(target!==caster)caster.facing=target.x<caster.x?-1:1;
  hud();updateRoster();
}
function signature(){castElement(9);}
function callSupport(){
  if(soloJourney())return;
  castElement(9,units[supportHero],true);
}
function clearRoute(from,to){
  const d=distance(from,to), steps=Math.ceil(d/13);
  for(let i=1;i<=steps;i++)if(blocked(from.x+(to.x-from.x)*i/steps,from.y+(to.y-from.y)*i/steps,8))return false;
  return true;
}
// Short routes around rectangular map obstacles; recalculate only as a moving destination changes.
function findRoute(from,goal){
  const step=28,cols=36,rows=23;
  const key=(x,y)=>x+y*cols;
  const point=k=>({x:(k%cols)*step,y:Math.floor(k/cols)*step});
  const start=key(Math.round(from.x/step),Math.round(from.y/step));
  const queue=[start],parent=new Map([[start,null]]);
  let end=start,score=distance(from,goal);
  for(let i=0;i<queue.length;i++){
    const k=queue[i],p=point(k),d=distance(p,goal);
    if(d<score){score=d;end=k;if(d<step)break;}
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=k%cols+dx,y=Math.floor(k/cols)+dy,next=key(x,y);
      if(x<1||x>=cols||y<1||y>=rows||parent.has(next)||blocked(x*step,y*step,9))continue;
      parent.set(next,k);queue.push(next);
    }
  }
  const path=[];
  while(end!==start){path.unshift(point(end));end=parent.get(end);}
  return path;
}
function approach(u,dest,dt){
  let next=dest;
  if(!clearRoute(u,dest)){
    if(u.pathWait<=0){u.route=findRoute(u,dest);u.pathWait=.65;}
    if(u.route.length&&distance(u,u.route[0])<9)u.route.shift();
    next=u.route[0];if(!next)return;
  }else u.route=[];
  const dir=direct(u,next),speed=u.id==='mika'?188:177;
  const step=Math.min(speed*dt,distance(u,next));
  const x=u.x,y=u.y;motion(u,dir.x*step,dir.y*step,8);
  u.walking=Math.hypot(u.x-x,u.y-y)>.02;
  if(Math.abs(dir.x)>.12)u.facing=Math.sign(dir.x);
  u.face=dir;
}
function advanceSupport(dt){
  tickChorus(dt);
  for(const tr of traces)tr.t-=dt;
  traces=traces.filter(tr=>tr.t>0);
  for(const u of Object.values(units)){
    u.ward=Math.max(0,u.ward-dt);u.skillWait=Math.max(0,u.skillWait-dt);
    u.poseTime=Math.max(0,u.poseTime-dt);u.immune=Math.max(0,u.immune-dt);u.pathWait-=dt;
    u.focusClock-=dt;u.positionClock-=dt;
    if(chorus){u.walking=false;continue;}
    if(u===player){if(Math.abs(u.face.x)>.12)u.facing=Math.sign(u.face.x);continue;}
    if(current==='village'||u.hp<=0)continue;
    u.rest-=dt;u.mana=Math.min(maxMana(),u.mana+dt*.55);u.walking=false;
    const target=chosenFoe(u),injured=u.id==='lua'&&partyCritical()?leastHealthy(u,360,true):null;
    let dest,range,activity;
    if(injured){dest=injured;range=145;activity='heal';}
    else if(target&&distance(player,target)<360){dest=target;range={charisma:51,mika:58,iris:110,lua:128,vesper:161,danielle:155}[u.id];activity='attack';}
    else {const [dx,dy]=formations[u.id];dest={x:clamp(player.x+dx,28,WIDTH-28),y:clamp(player.y+dy,30,HEIGHT-30)};range=12;}
    if(activity==='attack'){
      const aim=attackPoint(u,dest,range);
      if(distance(u,dest)>range+12||!clearRoute(u,dest)){approach(u,aim,dt);continue;}
      if(u.rest>.5&&distance(u,aim)>16)approach(u,aim,dt);
    }else if(distance(u,dest)>range||activity&&!clearRoute(u,dest)){approach(u,dest,dt);continue;}
    if(!activity||u.rest>0)continue;
    if(dest!==u)u.facing=dest.x<u.x?-1:1;
    if(activity==='heal'){
      dest.hp=Math.min(maxHp(),dest.hp+2);beam(u,dest,'#95f3cd','Cura +2');poseFor(u,'cast');u.rest=2.8;
    }else{
      if(dest.kind==='boss'&&dest.state!=='staggered'){if(u.id!=='mika')continue;dest.state='staggered';dest.time=1.35;}
      hurtEnemy(dest,1+(u.id==='mika'||u.id==='vesper'?1:0));poseFor(u,'attack');
      beam(u,dest,elements[affinity[u.id]-1][1],identityElement[u.id]);
      u.rest=(u.id==='mika'?2.6:2.2)+Math.random()*.45;
    }
    attackVoice(u.id,affinity[u.id]);
  }
  updateRoster();
}
function drawSkillEffects(){
  paintSpellCues();
  for(const tr of traces){
    ctx.save();ctx.globalAlpha=Math.max(.15,tr.t/.42);
    line(tr.ax,tr.ay,tr.bx,tr.by,tr.color,3);
    ring(tr.bx,tr.by,7+(1-tr.t/.42)*29,tr.color,2);ctx.restore();
  }
}
function drawAlly(id,p,leader){
  const x=p.x,y=p.y;
  if(p.hp===0){ring(x,y,13,'#ff9aa6',2);text('✚',x,y-4,18,'#ffadba');return;}
  const pose=p.poseTime>0?p.pose:p.walking?'walk':'idle';
  if(leader)ring(x,y,17,'#ffe1a4',2);
  if(p.ward>0)ring(x,y-19,30,'#a9e6ff',2);
  if(id==='charisma'&&realm().restored){
    drawHumanAt(x,y,p.facing,p.walking);
  }else if(id==='charisma'){
    const img=images.charisma,row=pose==='attack'?4:pose==='cast'?7:p.walking?(p.facing<0?2:1):0;
    const count=pose==='attack'?5:pose==='cast'?6:p.walking?8:1;
    if(img.complete&&img.naturalWidth)ctx.drawImage(img,Math.floor(tick*10)%count*96,row*104,96,104,x-31,y-62,62,67);
  }else if(id==='danielle')drawDanielle(x,y+4,pose,p.facing,tick);
  else drawBandMember(id,x,y+4,pose,p.facing<0?'left':'right',tick,56,76);
  const ys=y-78;ctx.fillStyle='#33283e';ctx.fillRect(x-17,ys,34,3);ctx.fillStyle='#b3e6bb';ctx.fillRect(x-17,ys,34*p.hp/maxHp(),3);
  if(leader)text(crew[id][0],x,ys-5,12);
}
for(const [id,[name]] of Object.entries(crew)){
  const button=document.createElement('button');button.textContent=name;button.dataset.hero=id;
  button.onclick=()=>{changeHero(id);if(!dialog&&!festival)canvas.focus();};
  $('roster').append(button);
}
for(const [i,[name,color,detail]] of elements.entries()){
  const button=document.createElement('button');
  button.textContent=(i+1)+' · '+name;button.title=detail;button.style.borderColor=color;
  button.onclick=()=>{castElement(i+1);canvas.focus();};$('elements').append(button);
}
$('cycle-support').onclick=()=>cycleMember('support');
$('call-support').onclick=callSupport;
$('signature').onclick=()=>{action('signature');if(!dialog&&!festival)canvas.focus();};


// Elemental combat, autonomous positioning and ensemble attacks.
const affinity = {charisma:8, lua:2, mika:1, iris:4, vesper:3,danielle:7};
const identityElement = {charisma:'Penumbra', lua:'Água', mika:'Fogo', iris:'Terra', vesper:'Vento',danielle:'Aurora'};
let enemyRunes=[], chorus=null, chorusCooldown=0, bossContact=0;
function clearCombatEffects(){
  enemyRunes=[];chorus=null;bossContact=0;
}
function partyCritical(){
  return Object.values(units).every(u=>u.hp<=Math.max(1,Math.ceil(maxHp()*.28)));
}
function isElite(enemy){return enemy.kind==='boss'||!!stats[enemy.kind]?.elite;}
function getComboTarget(){
  return mobs.filter(e=>e.hp>0&&isElite(e)&&distance(player,e)<325).sort((a,b)=>distance(a,player)-distance(b,player))[0];
}
function teamCombo(automatic=false){
  if(dialog||festival||chorus||soloJourney())return false;
  const foe=getComboTarget(), band=Object.values(units);
  const reason=chorusCooldown>0?'O coro recupera o fôlego.':!foe?'Procure um mestre ou inimigo de elite.':
    band.some(u=>u.hp<=0||u.mana<1)?'Todos precisam estar de pé e com energia.':
    band.some(u=>distance(foe,u)>370)?'Reúna a equipe perto do mestre.':'';
  if(reason){if(!automatic)notify(reason);return false;}
  chorus={foe,band,left:1.9,map:current};chorusCooldown=19;bossContact=0;
  for(const u of band){u.mana--;u.walking=false;u.facing=foe.x<u.x?-1:1;poseFor(u,'cast');u.poseTime=2.05;}
  playComboSong();notify('Coro dos Cinco · As vozes invocam os cinco elementos.',3.5);
  return true;
}
function tickChorus(dt){
  chorusCooldown=Math.max(0,chorusCooldown-dt);
  if(chorus){
    const c=chorus;
    if(current!==c.map||c.foe.hp<=0||c.band.some(u=>u.hp<=0)){chorus=null;return;}
    c.left-=dt;
    if(c.left>0)return;
    chorus=null;c.foe.state='staggered';c.foe.time=2;
    for(const u of c.band)beam(u,c.foe,elements[affinity[u.id]-1][1],'');
    hurtEnemy(c.foe,9);effects.push({x:c.foe.x,y:c.foe.y-20,text:'CORO DOS CINCO',color:'#ffedc5',t:1.1});return;
  }
  if(!chorusCooldown&&getComboTarget()){
    bossContact+=dt;
    if(!soloJourney()&&bossContact>=4.5)teamCombo(true);
  }else bossContact=0;
}
function chosenFoe(u){
  const pool=mobs.filter(e=>e.hp>0&&distance(e,u)<245&&distance(e,player)<390);
  if(!pool.length){u.focus=null;return null;}
  if(u.focusClock<=0||!pool.includes(u.focus)){
    pool.sort((a,b)=>distance(a,u)-distance(b,u));
    u.focus=pool[Math.floor(Math.random()*Math.min(pool.length,2))];u.focusClock=1.5+Math.random()*2.5;
  }
  return u.focus;
}
function attackPoint(u,target,range){
  if(!Number.isFinite(u.bearing)||u.positionClock<=0){
    u.bearing=Math.atan2(u.y-target.y,u.x-target.x)+(Math.random()-.5)*1.9;
    u.positionClock=1.7+Math.random()*2.8;
  }
  const radius=Math.max(28,range-13);
  for(const delta of [0,.6,-.8,1.8,-2.2]){
    const x=target.x+radius*Math.cos(u.bearing+delta),y=target.y+radius*Math.sin(u.bearing+delta);
    if(!blocked(x,y,9)&&clearRoute(target,{x,y}))return {x,y};
  }
  return target;
}
function hurtMember(u,n,name){
  const prev=u.hp;
  if(u.ward>0||u===player&&guard>0){effects.push({x:u.x,y:u.y,text:'BLOQUEIO',t:.6,color:'#fff0bc'});return;}
  if(u===player)hurtPlayer(n);else damageAlly(u,n);
  if(prev>u.hp)effects.push({x:u.x,y:u.y,text:name+' −'+(prev-u.hp),t:.95,color:'#ff979d'});
}
function enemyConjuration(e,target,dt){
  if(e.kind!=='wisp'&&!isElite(e))return false;
  e.castCooldown=Math.max(0,(e.castCooldown??0)-dt);
  if(e.state==='casting'){if(e.time<=0)e.state='idle';return true;}
  if(e.castCooldown||e.state!=='idle')return false;
  const strong=isElite(e), range=strong?290:198;
  const aim=distance(player,e)<range&&clearRoute(e,player)?player:target;
  if(distance(e,aim)>range||!clearRoute(e,aim))return false;
  const iron=e.kind==='gaoler';
  const color=iron?'#f3aa76':strong?'#df99ff':'#9edcff',windup=strong?.9:.65;
  tone(iron?43:strong?48:77,.24,.035,iron?'triangle':'sine',0,strong?-5:5);
  enemyRunes.push({x:aim.x,y:aim.y,source:e,color,delay:windup,windup,hit:false,
    radius:strong?47:35,power:strong?3:2,name:iron?'Correntes de cinza':strong?'Umbra':'Faísca'});
  e.castCooldown=strong?4.9:3.4;e.state='casting';e.time=windup+.15;return true;
}
function advanceEnemyRunes(dt){
  const area=current;
  for(const r of enemyRunes){
    r.delay-=dt;
    if(r.hit||r.delay>0)continue;
    r.hit=true;
    if(r.source.hp<=0||r.source.state==='staggered'){r.delay=-1;continue;}
    for(const u of Object.values(units)){
      if(u.hp>0&&distance(u,r)<r.radius)hurtMember(u,r.power,r.name);
      if(current!==area)return;
    }
  }
  enemyRunes=enemyRunes.filter(r=>r.delay>-.28&&r.source.hp>0);
}
function paintSpellCues(){
  for(const r of enemyRunes){
    line(r.source.x,r.source.y-20,r.x,r.y,r.color,1);
    ring(r.x,r.y,r.radius,r.color,2);
    if(r.hit)circle(r.x,r.y,r.radius*.92,r.color+'77');
    else{ring(r.x,r.y,Math.max(2,r.delay/r.windup*r.radius),r.color,2);text(r.name,r.x,r.y-r.radius-2,11,r.color);}
  }
  if(chorus){
    for(const u of chorus.band){
      const c=elements[affinity[u.id]-1][1];ring(u.x,u.y-6,22+Math.sin(tick*8)*3,c,2);
      line(u.x,u.y-24,chorus.foe.x,chorus.foe.y-14,c,2);
    }
  }
}
if($('team-combo'))$('team-combo').onclick=()=>{teamCombo();canvas.focus();};
