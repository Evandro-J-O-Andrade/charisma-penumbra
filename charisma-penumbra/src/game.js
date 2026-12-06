'use strict';

const $ = id => document.getElementById(id);
const canvas = $('world'), ctx = canvas.getContext('2d');
const WIDTH = 1000, HEIGHT = 620;
const images = {};
for (const [key, src] of Object.entries(%%ART%%)) {
  const image = new Image();
  image.src = src;
  images[key] = image;
}
const maps = {
  village: {
    name:'Freixo Baixo', ground:'#263333', path:'#5a5147', tree:'#19312e',
    roads:[[[80,328],[495,328],[590,275],[945,275]],[[495,328],[495,535]],
      [[236,222],[236,264],[294,328]],[[522,213],[522,281],[495,328]],[[608,276],[741,237],[863,108]],
      [[588,328],[629,479],[690,528],[784,522]],[[80,175],[101,251],[94,328],[76,390]]],
    buildings:[[150,112,171,106,'OFICINA'],[424,104,195,103,'CASAS DO FREIXO'],[704,405,155,100,'HOSPEDARIA']],
    walls:[[346,367,68,48],[687,136,71,49]],
    exits:[{x:948,y:275,to:'forest',spawn:[67,303],label:'Floresta'}],
    npcs:[{id:'nara',x:584,y:274,name:'Nara',art:'nara'},{id:'bento',x:238,y:259,name:'Bento',art:'bento'},{id:'lia',x:772,y:372,name:'Lia',art:'nara'},
      {id:'lua',x:478,y:482,name:'Hanni',art:'lua'},{id:'mika',x:420,y:552,name:'Minji',art:'mika'},
      {id:'iris',x:489,y:552,name:'Haerin',art:'iris'},{id:'vesper',x:578,y:489,name:'Hyein',art:'vesper'}],
  },
  forest: {
    name:'Floresta do Véu', ground:'#1d302d',path:'#4d4847',tree:'#172521',
    roads:[[[58,303],[340,303],[468,405],[715,400],[906,225]],[[340,303],[434,206],[540,172],[807,172]]],
    buildings:[],walls:[[174,193,104,45],[287,387,108,52],[457,252,112,53],[633,250,84,60],[718,455,72,49],[831,294,76,41]],
    exits:[{x:48,y:303,to:'village',spawn:[905,275],label:'Vila'},{x:941,y:176,to:'ruins',spawn:[70,310],label:'Ruínas',locked:true}],
    npcs:[],
    pickups:[{id:'seal-a',type:'seal',x:360,y:153},{id:'seal-b',type:'seal',x:609,y:439},{id:'seal-c',type:'seal',x:795,y:233},{id:'herb-a',type:'herb',x:206,y:465},{id:'herb-b',type:'herb',x:735,y:124}],
    enemies:[{kind:'jackal',x:330,y:188},{kind:'wisp',x:560,y:381},{kind:'jackal',x:735,y:349},{kind:'wisp',x:834,y:132}],
  },
  ruins: {
    name:'Santuário da Lua',ground:'#2d2438',path:'#51445c',tree:'#261f31',
    roads:[[[52,310],[263,310],[397,411],[627,414],[819,222]],[[263,310],[399,222],[650,223],[819,222]]],
    buildings:[],walls:[[213,184,74,62],[222,407,80,52],[409,296,141,39],[630,139,94,58],[670,460,103,53],[823,375,107,43]],
    exits:[{x:47,y:310,to:'forest',spawn:[890,176],label:'Floresta'}],npcs:[],
    enemies:[{kind:'wisp',x:335,y:375},{kind:'wisp',x:625,y:341},{kind:'boss',x:735,y:237}],
  }
};
const altar = {x:855,y:219};
const pictures = {jackal:'jackal',wisp:'wisp',boss:'stag'};
const stats = {
  jackal:{name:'Chacal de Névoa',hp:7,speed:98,award:16,reach:46},
  wisp:{name:'Sussurro',hp:6,speed:75,award:12,reach:49},
  boss:{name:'Veado de Vidro',hp:25,speed:104,award:65,reach:64},
};
const saveKey='charisma-rpg-festival-v1';
const originalSaveKey='charisma-rpg-freixo-v1';
const base = () => ({quest:0,side:0,opened:false,boss:false,loot:[],xp:0,potions:2,music:0});
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const clamp = (value,lo,hi) => Math.min(Math.max(value,lo),hi);
const safeInt = (value,max) => Number.isInteger(value) && value>=0 && value<=max;
let progress = base();
let current='village', player, mobs=[], shots=[], effects=[], dialog, guard=0, slash=0, invincible=0, cooldown=0, vision=0, tick=0, noticeUntil=0, hudKey='';
let activeHero='charisma', supportHero='lua', units={};
const crew={charisma:['Charisma','Uivo lunar'],lua:['Hanni','Canto de cura'],mika:['Minji','Quebra-vidro'],iris:['Haerin','Acorde do arco'],vesper:['Hyein','Eco cortante'],danielle:['Danielle','Clarão de aurora']};
let lastTime=0;
let festival;
const inputs=new Set();
const directionMap={w:'up',arrowup:'up',a:'left',arrowleft:'left',s:'down',arrowdown:'down',d:'right',arrowright:'right'};
const actionMap={e:'interact',f:'swing',' ':'guard',c:'spell',q:'vision',h:'potion',g:'signature'};
const level = () => 1+Math.floor(progress.xp/45);
const maxHp = () => 6+level();
const maxMana = () => 5+level();
const seals = () => progress.loot.filter(x=>x.startsWith('seal')).length;
const herbs = () => progress.loot.filter(x=>x.startsWith('herb')).length;
const near = (p,range=65) => distance(player,p)<range;
const map = () => maps[current];
const nearestNpc = () => map().npcs.reduce((nearest,npc)=>{
  if(!visibleCampaignNpc(npc)||!near(npc,65))return nearest;
  return !nearest||distance(player,npc)<distance(player,nearest)?npc:nearest;
},null);

function openSave() {
  try {
    const value=JSON.parse(readJourneySlot());
    const lootIds=maps.forest.pickups.map(p=>p.id);
    if(value?.version!==1 || !safeInt(value.quest,4) || !safeInt(value.side,2)
      || !safeInt(value.xp,100000) || !safeInt(value.potions,1000)
      || typeof value.opened!=='boolean' || typeof value.boss!=='boolean'
      || !Array.isArray(value.loot) || value.loot.some(id=>!lootIds.includes(id))) return;
    progress={quest:value.quest,side:value.side,opened:value.opened,boss:value.boss,
      loot:[...new Set(value.loot)],xp:value.xp,potions:value.potions,music:safeInt(value.music,2)?value.music:0,realm:normalizeRealm(value.realm),danielleFreed:value.danielleFreed===true};
    return value.checkpoint??true;
  } catch { /* A partida ainda pode ser jogada sem um save legível. */ }
}
function save(show=false) {
  try {
    if(!journeyHasRun || journeyMode==='survival')return;
    localStorage.setItem(journeySlot(),JSON.stringify({version:1,...progress,checkpoint:{area:current,x:player.x,y:player.y,hero:activeHero}}));
    if(show) notify('Progresso salvo neste ponto.');
  } catch {
    if(show) notify('O navegador bloqueou o salvamento para este arquivo.');
  }
}
const visitedScenes = new Set();
function reset() {
  visitedScenes.clear();
  progress=base();
  guard=slash=vision=cooldown=invincible=0;
  closeDialog();
  closeFestival();
  arrive('village',[360,327],true);
  save();
  notify('Uma nova jornada começa em Freixo Baixo.');
}
function arrive(key,[x,y],recover=false) {
  watchHunt=null;
  const old=player;
  current=key;
  player={x,y,hp:recover||!old?maxHp():old.hp,mana:recover||!old?maxMana():old.mana,face:{x:1,y:0},walking:false};
  formParty(x,y,recover||!old);
  mobs=(map().enemies??[]).filter(e=>(e.kind!=='boss'||!progress.boss)&&!realm().defeated.includes(e.kind)).map(e=>({...e,home:{x:e.x,y:e.y},hp:stats[e.kind].hp,state:'idle',time:0,dir:{x:0,y:0},hit:false}));
  shots=[]; effects=[]; inputs.clear();
  guard=slash=cooldown=vision=invincible=0;updateRoster();
  const line = key==='forest' ? 'Minji: Hyein, pega o de trás. Esse aqui já virou pra mim.' :
    key==='ruins' ? 'Hyein: Escute as galhadas. Minji vai abrir a guarda na volta da batida.' : '';
  if(!soloJourney() && line && !visitedScenes.has(key)){visitedScenes.add(key);notify(line,6);}
  hud();
}
function notify(message,seconds=3.8) {
  $('notice').textContent=message;
  noticeUntil=tick+seconds;
}
function say(name,lines,done) {
  dialog={name,lines,done,index:0};
  inputs.clear();
  $('dialog').hidden=false;
  $('speaker').textContent=name;
  $('dialog-text').textContent=lines[0];
  $('next').focus();
}
function closeDialog(){
  closeMarketMenu();
  dialog=undefined;
  $('dialog').hidden=true;
  canvas.focus({preventScroll:true});
}
function nextLine(){
  if(!dialog)return;
  dialog.index++;
  if(dialog.index<dialog.lines.length) {
    $('dialog-text').textContent=dialog.lines[dialog.index];
    return;
  }
  const done=dialog.done;
  closeDialog();
  done?.();
  hud();
}
function talk(npc){
  if(talkHunt(npc))return;
  if(settlementTalk(npc))return;
  if(activeHero==='lua' && npc.id==='vesper' && progress.music===0){
    say('Hyein',['Hanni, escuta o que eu gravei no poço. Se tocarmos de volta as três frases, vamos descobrir de onde veio a quinta voz.'],()=>{
      progress.music=1;save();speakChallenge();
    });return;
  }
  if(activeHero==='vesper' && npc.id==='lua' && progress.music===1){
    say('Hanni',['Hyein, você trouxe a gravação! Vou marcar o pulso enquanto você toca.'],openFestival);return;
  }
  if(talkOrigin(npc))return;
  if(['lua','mika','iris','vesper'].includes(npc.id)){talkFestival(npc);return;}
  if(npc.id==='nara'){
    const lines=[
      ['Eu vi o feitiço roubar sua forma humana, Charisma. O Regente levou Angel e Yasmin Lorena ao norte. Na sua casa ainda está o baú de viagem.',
       'Leve estas poções. Recolha os três selos prateados. Diante do arco, peça a Haerin que toque o acorde ou use Sabedoria. O santuário responde à nossa luz.'],
      ['Procure os selos nos clareiros. Os chacais avisam antes de avançar. O escudo pode deter a investida.'],
      ['O altar espera por você. Quando o Veado de Vidro estremecer, é a sua abertura.'],
      ['Eu vi o feixe daqui. Os espelhos estavam apontados para a estrada da capital.',
       'Você reacendeu nossa casa, Charisma. Da próxima vez, quem apagou nossa luz vai ter de responder.'],
      ['O portão está aberto para você. Enquanto este sino tocar, Freixo Baixo terá guardião.']
    ];
    say('Nara',lines[progress.quest],()=>{
      if(progress.quest===0){ progress.quest=1; notify('Missão aceita: A Luz de Freixo Baixo.'); }
      else if(progress.quest===3){ progress.quest=4; grant(35); notify('A Luz de Freixo Baixo concluída. A próxima pista leva à capital.'); }
      save();
    });
  } else if(npc.id==='bento'){
    if(progress.side===0){
      say('Bento',['Meu óleo lunar acabou. Traga duas ervas roxas da floresta e eu preparo uma poção para você.'],()=>{progress.side=1;save();});
    } else if(progress.side===1&&herbs()===2){
      say('Bento',['A névoa ainda não tomou as raízes. Aqui está seu preparo.'],()=>{progress.side=2;progress.potions+=2;grant(22);save();notify('Ervas para Bento concluída. Você recebeu duas poções.');});
    } else {
      say('Bento',[progress.side===1?'Uma erva cresce ao sul da primeira trilha. A outra fica ao norte do arco.':'Um guardião que traz remédio também conta como herói.']);
    }
  } else {
    say('Lia',['Quer descansar? Meu fogão ainda está aceso.'],()=>{for(const u of Object.values(units)){u.hp=maxHp();u.mana=maxMana();}notify('Vitalidade e energia recuperadas.');});
  }
}
function interaction(){
  if(dialog){nextLine();return;}
  if(interactRealm())return;
  const npc=nearestNpc();
  if(npc){talk(npc);return;}
  const exit=map().exits.find(e=>near(e,63));
  if(exit){
    if(exit.to==='forest'&&current==='village'&&progress.quest===0){notify('Converse com Nara antes de sair da vila.');return;}
    if(exit.locked&&!progress.opened){notify(seals()<3?'Reúna os três selos luminares.':'Use Sabedoria com Q para abrir o arco.');return;}
    arrive(exit.to,exit.spawn);return;
  }
  if(current==='ruins'&&near(altar,92)){
    notify(progress.boss?'Use o projétil lunar com C para reacender o altar.':'O Veado de Vidro ainda guarda o altar.');
  }
}
function grant(points) {
  const before=level();
  progress.xp+=points;
  if(level()>before){
    player.hp=maxHp();
    player.mana=maxMana();
    notify('Nível '+level()+'. A sua energia e vitalidade foram restauradas.');
  }
}
function action(name) {
  if(festival)return;
  if(name==='signature'&&!dialog){signature();return;}
  if(name==='interact'){interaction();return;}
  if(dialog)return;
  if(chorus)return;
  if(name==='swing')poseFor(player,'attack');
  if(name==='spell'||name==='vision')poseFor(player,'cast');
  if(name==='guard'&&guard<=0&&player.mana>=1){
    player.mana-=1;guard=1.1;soundEffect("guard");
  } else if(name==='swing'&&cooldown<=0){
    slash=.34;cooldown=.4;attackVoice(activeHero,affinity[activeHero]);
    for(const enemy of mobs){
      if(enemy.hp<=0 || distance(player,enemy)>94)continue;
      const dx=enemy.x-player.x,dy=enemy.y-player.y;
      if(dx*player.face.x+dy*player.face.y < -18)continue;
      hurtEnemy(enemy,2+weaponBonus());
    }
  } else if(name==='spell'&&cooldown<=0){
    if(current==='ruins'&&near(altar,100)&&progress.boss&&progress.quest===2) {
      progress.quest=3;soundEffect('victory');
      shots.push({x:player.x,y:player.y,vx:(altar.x-player.x)*2,vy:(altar.y-player.y)*2,life:.51,ritual:true});
      say('O altar',['O santuário voltou a brilhar. Acima do altar, o feixe da Lua revela que os espelhos foram desviados para a capital.'],save);
      save();
    } else if(player.mana>=2){
      player.mana-=2;cooldown=.3;attackVoice(activeHero,affinity[activeHero]);
      shots.push({x:player.x+player.face.x*24,y:player.y+player.face.y*24,vx:player.face.x*485,vy:player.face.y*485,life:.62});
    } else notify('Energia lunar insuficiente.');
  } else if(name==='vision'){
    vision=2.6;soundEffect("wisdom");
    if(current==='forest'&&near(map().exits[1],112)){
      if(seals()<3){notify('A Sabedoria revelou três selos na floresta. Recolha todos para abrir o arco.');return;}
      if(!progress.opened){
        progress.opened=true;progress.quest=Math.max(2,progress.quest);
        notify('Os selos responderam. O arco para o santuário está aberto.');save();
      }
    } else notify('A Sabedoria ilumina selos, ervas e passagens próximas.');
  } else if(name==='potion'){
    if(!progress.potions){notify('Você está sem poções.');return;}
    if(player.hp>=maxHp()){notify('A vitalidade já está cheia.');return;}
    progress.potions--;soundEffect("collect");
    player.hp=Math.min(maxHp(),player.hp+4);
    save();notify('Você recuperou vitalidade.');
  }
  hud();
}
function hurtEnemy(enemy,damage) {
  if(enemy.hp<=0)return;
  if(enemy.kind==='boss'&&enemy.state!=='staggered'){
    notify('O vidro protege o veado. Bloqueie ou esquive da investida e ataque na abertura.',2.1);return;
  }
  enemy.hp=Math.max(0,enemy.hp-damage);soundEffect("hit");
  effects.push({x:enemy.x,y:enemy.y,text:'−'+damage,t:.62,color:'#ffdbdc'});
  if(enemy.hp>0)return;
  if(enemy.kind==='boss'){
    progress.boss=true;
    notify('O Veado de Vidro se libertou. Use C junto ao altar.');
  }
  worldDeath(enemy.kind);
  grant(stats[enemy.kind].award);
  save();
}
function hurtPlayer(amount=1){
  if(invincible>0||player.ward>0)return;
  player.hp=Math.max(0,player.hp-amount);invincible=.75;player.immune=.75;soundEffect("hit");
  if(player.hp>0)return;
  const survivor=followers().find(u=>u.hp>0);
  if(survivor){changeHero(survivor.id);notify('Líder caído. '+crew[activeHero][0]+' assume o comando.');return;}
  arrive('village',[365,328],true);
  guard=slash=cooldown=invincible=0;
  say('Lia',['Você caiu na floresta. Trouxe você de volta para a vila. Seus selos e experiência estão a salvo.']);
}
function blocked(x,y,margin=10){
  if(x<26||x>WIDTH-26||y<27||y>HEIGHT-27)return true;
  return [...map().buildings,...map().walls].some(([left,top,w,h])=>x>left-margin&&x<left+w+margin&&y>top-margin&&y<top+h+margin);
}
function motion(entity,dx,dy,margin) {
  if(!blocked(entity.x+dx,entity.y,margin))entity.x+=dx;
  if(!blocked(entity.x,entity.y+dy,margin))entity.y+=dy;
}
function direct(source,target){
  const size=distance(source,target)||1;
  return {x:(target.x-source.x)/size,y:(target.y-source.y)/size};
}
function moveEnemy(enemy,dt) {
  const config=stats[enemy.kind], boss=enemy.kind==='boss';
  enemy.time-=dt;
  const target=nearestLiving(enemy);
  const gap=distance(target,enemy);
  if(enemyConjuration(enemy,target,dt))return;
  switch(enemy.state){
    case 'idle': {
      if(gap>(boss?240:165)){
        const home=direct(enemy,enemy.home);
        if(distance(enemy,enemy.home)>10)motion(enemy,home.x*45*dt,home.y*45*dt,9);
        return;
      }
      const dir=direct(enemy,target);
      if(gap<config.reach+(boss?39:20)){
        enemy.state='tell';enemy.time=boss ? .67 : .46;enemy.dir=dir;enemy.hit=false;
      }else motion(enemy,dir.x*config.speed*dt,dir.y*config.speed*dt,10);
      return;
    }
    case 'tell':
      if(enemy.time<=0){enemy.state='dash';enemy.time=boss ? .38 : .25;}
      return;
    case 'dash': {
      const speed=boss?355:260;
      motion(enemy,enemy.dir.x*speed*dt,enemy.dir.y*speed*dt,8);
      if(!enemy.hit&&distance(target,enemy)<(boss?49:34)){
        enemy.hit=true;
        if((target===player&&guard>0)||target.ward>0){enemy.state='staggered';enemy.time=boss?2.2:1.0;effects.push({x:target.x,y:target.y,text:'BLOQUEIO',t:.6,color:'#e8bcff'});}
        else hurtMember(target,boss?2:1,'Investida');
      }
      if(enemy.state==='dash'&&enemy.time<=0){enemy.state='staggered';enemy.time=boss ? 1.75 : .5;}
      return;
    }
    case 'staggered':
      if(enemy.time<=0){enemy.state='idle';}
  }
}
function update(dt) {
  if(!player || dialog || festival)return;
  updateHunt(dt);
  if(dialog)return;
  guard=Math.max(0,guard-dt);slash=Math.max(0,slash-dt);
  invincible=Math.max(0,invincible-dt);cooldown=Math.max(0,cooldown-dt);vision=Math.max(0,vision-dt);
  player.mana=Math.min(maxMana(),player.mana+dt*(current==='village'?1.1:.53));
  const dx=Number(inputs.has('right'))-Number(inputs.has('left'));
  const dy=Number(inputs.has('down'))-Number(inputs.has('up'));
  player.walking=!chorus&&Boolean(dx||dy);
  if(player.walking){
    stepCue();
    const scale=Math.hypot(dx,dy),speed=guard>0?158:225;
    player.face={x:dx/scale,y:dy/scale};
    motion(player,player.face.x*speed*dt,player.face.y*speed*dt,11);
  }
  for(const p of map().pickups??[]){
    if(progress.loot.includes(p.id)||!near(p,24))continue;
    progress.loot.push(p.id);soundEffect("collect");
    notify(p.type==='seal'?'Selo luminar encontrado ('+seals()+'/3).':'Erva lunar coletada ('+herbs()+'/2).');
    save();
  }
  advanceSupport(dt);
  const before=current;
  for(const enemy of mobs){
    if(enemy.hp>0)moveEnemy(enemy,dt);
    if(current!==before)return;
  }
  advanceEnemyRunes(dt);
  if(before!==current)return;
  for(const shot of shots){
    shot.life-=dt;
    shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;
    if(shot.ritual)continue;
    if(blocked(shot.x,shot.y,0)){shot.life=0;continue;}
    const hit=mobs.find(enemy=>enemy.hp>0&&distance(shot,enemy)<(enemy.kind==='boss'?37:26));
    if(hit){hurtEnemy(hit,shot.damage??3);shot.life=0;}
  }
  shots=shots.filter(s=>s.life>0);
  for(const e of effects){e.t-=dt;e.y-=39*dt;}
  effects=effects.filter(e=>e.t>0);
}
function nearbyHint(){
  const local=worldHint();if(local)return local;
  const npc=nearestNpc();
  if(npc)return 'E · Conversar com '+npc.name;
  const exit=map().exits.find(e=>near(e,72));
  if(exit)return exit.locked&&!progress.opened?'Q · Investigar o arco':'E · Ir para '+exit.label;
  if(current==='ruins'&&near(altar,106)&&progress.boss&&progress.quest===2)return 'C · Reacender o altar';
  return '';
}
function hud(){
  $('health').max=maxHp();$('health').value=player.hp;
  $('mana').max=maxMana();$('mana').value=player.mana;
  const main=[
    'A Luz de Freixo Baixo · Fale com Nara no portão leste.',
    'A Luz de Freixo Baixo · Recolha os selos ('+seals()+'/3) e use Sabedoria no arco da floresta.',
    progress.boss?'A Luz de Freixo Baixo · Conjure perto do altar.':'A Luz de Freixo Baixo · Liberte o Veado de Vidro.',
    'A Luz de Freixo Baixo · Volte à vila e fale com Nara.',
    'A Luz de Freixo Baixo · Concluída. O próximo destino na história é a capital.'
  ];
  const hint=dialog||festival?'':nearbyHint();
  const key=JSON.stringify([current,level(),player.hp,Math.floor(player.mana),progress.quest,progress.side,seals(),herbs(),progress.potions,progress.xp,hint,progress.boss,progress.music]);
  if(key===hudKey)return;
  hudKey=key;
  realmHud();
  $('chapter').textContent+=progress.danielleFreed?' · A quinta voz foi libertada.':' · A quinta voz: procure Danielle na prisão do Bastião.';
  $('place').textContent=map().name;
  $('character').textContent=crew[activeHero][0]+' · Nv. '+level();
  $('hp-value').textContent=player.hp+'/'+maxHp();
  const fieldHealth=$('field-health');
  if(fieldHealth.dataset.member===activeHero && player.hp<Number(fieldHealth.dataset.hp)){
    fieldHealth.animate?.([{background:'#a9324e',color:'#fff'},{background:'transparent'}],{duration:720});
  }
  fieldHealth.dataset.member=activeHero;fieldHealth.dataset.hp=player.hp;
  fieldHealth.textContent='♥ '+player.hp+' / '+maxHp();
  $('mana-value').textContent=Math.floor(player.mana)+'/'+maxMana();
  $('quest').textContent=main[progress.quest];
  $('side').textContent=['Ervas para Bento · Disponível na oficina.','Ervas para Bento · '+herbs()+'/2 recolhidas.','Ervas para Bento · Concluída.'][progress.side];
  const partner=progress.music===0?(activeHero==='lua'?'Hyein':'Hanni'):(activeHero==='vesper'?'Hanni':'Hyein');
  $('music-quest').textContent=progress.music===2?'Festival dos Ecos · Espetáculo concluído.':'Festival dos Ecos · Fale com '+partner+' na praça sul.';
  $('inventory').textContent=progress.potions+' poção(ões) · '+seals()+' selo(s) · '+herbs()+' erva(s)';
  $('xp').textContent=progress.xp+' XP · Próximo nível em '+(level()*45-progress.xp)+' XP';
  $('hint').textContent=hint;
}
function circle(x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function ring(x,y,r,color,width=2){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
}
function line(x,y,ex,ey,color,width=1){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();
}
function text(text,x,y,size=14,color='#f5e8d7',align='center'){
  ctx.font='600 '+size+'px system-ui';ctx.textAlign=align;
  ctx.lineWidth=3;ctx.strokeStyle='#17121fcc';ctx.strokeText(text,x,y);
  ctx.fillStyle=color;ctx.fillText(text,x,y);
}
function sprite(name,x,y,width,height,tint){
  const image=images[name];
  if(!image?.complete||!image.naturalWidth)return false;
  const scale=Math.min(width/image.naturalWidth,height/image.naturalHeight);
  const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
  if(tint)ctx.filter=tint;
  ctx.drawImage(image,x-w/2,y-h,w,h);
  if(tint)ctx.filter='none';
  return true;
}
function terrain(){
  const area=map();
  ctx.fillStyle=area.ground;ctx.fillRect(0,0,WIDTH,HEIGHT);
  drawGroundScenery();
  for(let i=0;i<420;i++){
    const x=(i*113.73)%WIDTH,y=(i*187.31)%HEIGHT;
    const size=1+(i%5)*.5;
    ctx.fillStyle=i%3===0?'#8a989423':'#07121222';ctx.fillRect(x,y,size*2,size);
  }
  for(const road of area.roads){
    ctx.beginPath();ctx.moveTo(...road[0]);
    for(const point of road.slice(1))ctx.lineTo(...point);
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.strokeStyle='#1b1c2399';ctx.lineWidth=71;ctx.stroke();
    ctx.strokeStyle=area.path;ctx.lineWidth=56;ctx.stroke();
    ctx.strokeStyle='#b4a39436';ctx.lineWidth=2;ctx.setLineDash([2,25]);ctx.stroke();ctx.setLineDash([]);
  }
  for(let i=0;i<42;i++){
    const x=28+i*23,y=i%2===0?22:598;
    circle(x,y,22+(i%3)*4,area.tree);circle(x-7,y-3,15,'#66836a27');
  }
  for(const [x,y,w,h,label] of area.buildings){
    if(richExterior() && sceneReady("cottage"))continue;
    ctx.fillStyle='#100f18aa';ctx.fillRect(x+6,y+7,w,h);
    ctx.fillStyle='#504552';ctx.fillRect(x,y,w,h);
    ctx.fillStyle='#673f4f';ctx.fillRect(x-7,y-10,w+14,h*.56);
    line(x-7,y+4,x+w+7,y+4,'#ba728063',4);
    ctx.fillStyle='#2d2533';ctx.fillRect(x+w/2-12,y+h-30,24,30);
    ctx.fillStyle='#f9c38aaa';ctx.fillRect(x+24,y+h-40,16,16);
    text(label,x+w/2,y+h+16,11,'#f8cc99');
  }
  for(const [x,y,w,h] of area.walls){
    if(richExterior() && sceneReady("boulders"))continue;
    ctx.fillStyle='#151921aa';ctx.fillRect(x+4,y+5,w,h);
    ctx.fillStyle=current==='ruins'?'#504460':'#384644';ctx.fillRect(x,y,w,h);
    for(let i=0;i<Math.floor(w/20);i++){
      const xx=x+12+i*20;
      line(xx,y+5,xx,y+h-8,'#10131f5e',2);
    }
    line(x+8,y+5,x+w-8,y+5,'#7b728665',3);
  }
}
function drawPortals(){
  for(const e of map().exits){
    const locked=e.locked&&!progress.opened;
    const color=locked?'#aa8bab':'#d7bafa';
    circle(e.x,e.y,31,locked?'#af789340':'#ab77d44d');
    ring(e.x,e.y,29,color,2.5);
    if(locked)line(e.x-12,e.y,e.x+12,e.y,color,4);
    text(e.label,e.x,e.y-41,12,color);
  }
  if(current==='ruins'){
    ring(altar.x,altar.y,54,progress.quest>=3?'#eac4ff':'#8d619e',3);
    ring(altar.x,altar.y,39,'#ad84bab0',1);
    circle(altar.x,altar.y,22,progress.quest>=3?'#dac3f8':'#764a8c');
    if(progress.quest>=3){
      const gradient=ctx.createRadialGradient(altar.x,altar.y,12,altar.x,altar.y,110);
      gradient.addColorStop(0,'#ebb9ffa0');gradient.addColorStop(1,'#ebb9ff00');
      circle(altar.x,altar.y,110,gradient);
    }
    text('Altar lunar',altar.x,altar.y-65,13);
  }
}
function wolf(){
  const {face,walking}=player;
  let row=0,frame=Math.floor(tick*7)%6,art='charisma';
  const vertical=Math.abs(face.y)>Math.abs(face.x);
  if(vertical&&(walking||face.y<0)){
    art='walk';
    row=face.y<0?1:0;
    frame=walking?Math.floor(tick*10)%4:1;
  }else if(walking){
    row=face.x>0?1:2;
    frame=Math.floor(tick*12)%8;
  }
  if(chorus||vision>0){art='charisma';row=7;frame=Math.floor(tick*8)%6;}
  if(guard>0){art='charisma';row=6;frame=3;}
  if(slash>0){art='charisma';row=4;frame=clamp(Math.floor((.34-slash)/.34*5),0,4);}
  const x=player.x,y=player.y;
  circle(x,y,22,'#a879e354');ring(x,y,19,'#c3a0e394',1);
  if(guard>0||player.ward>0)ring(x,y-13,37,'#e7c0ff',3);
  if(slash>0){
    ctx.strokeStyle='#fff0ff';ctx.lineWidth=4;ctx.beginPath();
    const angle=Math.atan2(face.y,face.x);
    ctx.arc(x,y-5,47,angle-1.08,angle+1.08);ctx.stroke();
  }
  if(vision>0)ring(x,y,22+(2.6-vision)*52,'#c4a1e55a',2);
  if(realm().restored){drawHumanAt(x,y,face.x,walking);return;}
  const img=images[art];
  if(img?.complete&&img.naturalWidth){
    ctx.globalAlpha=invincible>0&&Math.floor(tick*15)%2===0 ? .48 : 1;
    ctx.drawImage(img,frame*96,row*104,96,104,x-42,y-79,84,91);
    ctx.globalAlpha=1;
  }
}
function drawMob(enemy){
  const {x,y,kind,state}=enemy, boss=kind==='boss'||stats[kind].elite;
  circle(x,y,boss?31:19,'#130d1f8c');
  if(state==='tell'){
    line(x,y,x+enemy.dir.x*(boss?155:105),y+enemy.dir.y*(boss?155:105),'#f1a47caa',3);
    ring(x,y,boss?39:27,'#ffb288',2.6);
  }else if(state==='staggered')ring(x,y,boss?42:28,'#e8bfef',2.8);
  if(!sprite(pictures[kind],x,y+9,boss?108:68,boss?108:65))circle(x,y-10,boss?29:17,'#654572');
  const bar=boss?76:42;
  ctx.fillStyle='#24202b';ctx.fillRect(x-bar/2,y-(boss?92:54),bar,5);
  ctx.fillStyle='#f1acc7';ctx.fillRect(x-bar/2,y-(boss?92:54),bar*enemy.hp/stats[kind].hp,5);
  if(boss)text(stats[kind].name,x,y-104,12);
}
function render(){
  if(!player)return;
  terrain();drawScenery();drawWilds();drawPortals();if(current==='village')drawStage();
  drawWorldPlaces();
  for(const p of map().pickups??[]){
    if(progress.loot.includes(p.id))continue;
    const gem=p.type==='seal';
    const n=Math.sin(tick*3+p.y)*3;
    circle(p.x,p.y,vision>0?20:12,gem?'#b18ee65c':'#acdc9a54');
    text(gem?'✧':'❧',p.x,p.y+5+n,21,gem?'#f4d8ff':'#ceecaa');
  }
  const tiles=map().npcs.filter(visibleCampaignNpc).map(n=>({y:n.y,draw:()=>{
    circle(n.x,n.y,18,'#12141990');
    if(n.id==='captive-danielle')drawDanielle(n.x,n.y+6,'idle',1,tick);
    else if(crew[n.id])drawBandMember(n.id,n.x,n.y+6,'idle','right',tick+n.x*.01,58,78);
    else sprite(n.art,n.x,n.y+8,62,79,n.id==='lia'?'hue-rotate(55deg)':'');
    text(n.name,n.x,n.y-76,12,'#fce0a4');
  }}));
  for(const e of mobs){if(e.hp>0)tiles.push({y:e.y,draw:()=>drawMob(e)});}
  if(current!=='village'){
    for(const ally of followers())tiles.push({y:ally.y,draw:()=>drawAlly(ally.id,ally,false)});
  }
  tiles.push({y:player.y,draw:activeHero==='charisma'?wolf:()=>drawAlly(activeHero,player,true)});
  tiles.sort((a,b)=>a.y-b.y).forEach(tile=>tile.draw());
  for(const shot of shots){
    const gradient=ctx.createRadialGradient(shot.x,shot.y,2,shot.x,shot.y,26);
    gradient.addColorStop(0,'#f9dcff');gradient.addColorStop(1,'#a474ff00');
    circle(shot.x,shot.y,26,gradient);circle(shot.x,shot.y,5,'#ffefff');
  }
  drawSkillEffects();
  drawHunt();
  for(const e of effects)text(e.text,e.x,e.y-31,14,e.color);
}
function frame(now){
  if(journeyPaused()){lastTime=now;requestAnimationFrame(frame);return;}
  const dt=Math.min(.035,(now-lastTime)/1000);
  lastTime=now;tick+=Math.max(0,dt);
  if(noticeUntil>0&&tick>=noticeUntil){$('notice').textContent='';noticeUntil=0;}
  update(Math.max(0,dt));render();hud();
  requestAnimationFrame(frame);
}
addEventListener('keydown',event=>{
  const key=event.key.toLowerCase();
  if(journeyPaused())return;
  if(event.metaKey||event.ctrlKey||event.altKey)return;
  if(festival){
    if(key==='escape'&&!event.repeat){event.preventDefault();closeFestival();}
    else if(['1','2','3'].includes(key)&&!event.repeat){event.preventDefault();festivalNote(Number(key)-1);}
    return;
  }
  if(dialog){
    if((key==='e'||key==='escape')&&!event.repeat){event.preventDefault();nextLine();}
    return;
  }
  if(event.target.tagName==='BUTTON'&&(key===' '||key==='enter'))return;
  if(key==='x'&&!event.repeat){event.preventDefault();teamCombo();return;}
  if(!event.repeat&&(/^[1-9]$/.test(key)||['r','t','v'].includes(key))){
    event.preventDefault();
    if(key==='r')cycleMember('leader');else if(key==='t')cycleMember('support');else if(key==='v')callSupport();else castElement(Number(key));
    return;
  }
  if(directionMap[key]){event.preventDefault();inputs.add(directionMap[key]);}
  else if(actionMap[key]&&!event.repeat){event.preventDefault();action(actionMap[key]);}
});
addEventListener('keyup',event=>{if(directionMap[event.key.toLowerCase()])inputs.delete(directionMap[event.key.toLowerCase()]);});
addEventListener('blur',()=>inputs.clear());
for(const button of document.querySelectorAll('[data-action]')){
  button.onclick=()=>{action(button.dataset.action);if(!dialog)canvas.focus({preventScroll:true});};
}
for(const button of document.querySelectorAll('[data-direction]')){
  const id=button.dataset.direction;
  button.onpointerdown=event=>{button.setPointerCapture(event.pointerId);inputs.add(id);};
  for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>inputs.delete(id));
}
$('next').onclick=nextLine;
$('help').onclick=()=>say('Como jogar',[
  'WASD ou setas para andar. Aproxime-se de um personagem ou entrada e use E para interagir.',
  'Na floresta e no santuário, R troca o líder, T escolhe o apoio e V pede sua magia. As teclas de 1 a 9 conjuram elementos. Haerin abre o arco com três selos. Minji quebra a guarda do mestre e Hyein aproveita a abertura.',
  'F ataca, Espaço ergue a Guarda, C lança magia, Q usa Sabedoria e H bebe uma poção. O jogo salva missões e inventário quando o navegador permite.'
]);
$('potion').onclick=()=>{action('potion');canvas.focus({preventScroll:true});};
$('save').onclick=()=>save(true);
$('reset').onclick=()=>{if(confirm('Reiniciar a aventura e substituir o progresso salvo?'))reset();};

