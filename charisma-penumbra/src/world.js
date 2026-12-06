// Royal seals and the forge are independent of Nara's original sanctuary quest.
const armory={
  pilgrim:{name:'Faca do Peregrino',power:1},
  silver:{name:'Sabre de Prata',power:2,price:18},
  dusk:{name:'Lâmina do Eclipse',power:4,price:42}
};
const chests={
  attic:{gold:22,weapon:'pilgrim'}, innbox:{gold:10}, cache:{gold:16}
};
const captives={
  angel:{name:'Angel',captor:'gaoler',map:'prison',x:800,y:163},
  yasmin:{name:'Yasmin Lorena',captor:'regent',map:'tower',x:810,y:140}
};
function normalizeRealm(raw={}){
  const unique=(list,allowed)=>(Array.isArray(list)?[...new Set(list)].filter(k=>allowed.includes(k)):[]);
  const gear=unique(raw?.gear,Object.keys(armory));
  const defeated=unique(raw?.defeated,['gaoler','regent']);
  const freed=unique(raw?.freed,Object.keys(captives)).filter(id=>defeated.includes(captives[id].captor));
  return {huntDone:raw?.huntDone===true,errands:normalizeErrands(raw?.errands),gold:safeInt(raw?.gold,999999)?raw.gold:0,
    opened:unique(raw?.opened,Object.keys(chests)),gear,equipped:gear.includes(raw?.equipped)?raw.equipped:null,
    defeated,freed,restored:raw?.restored===true&&freed.length===2};
}
function realm(){return progress.realm??(progress.realm=normalizeRealm());}
function weaponBonus(){return armory[realm().equipped]?.power??0;}
function worldDeath(kind){
  const state=realm();
  if(stats[kind].elite&&!state.defeated.includes(kind))state.defeated.push(kind);
  const coins=stats[kind].elite?20:kind==='boss'?12:3;
  state.gold=Math.min(999999,state.gold+coins);
  effects.push({x:player.x+18,y:player.y,text:'+'+coins+' moedas',t:.95,color:'#ffe385'});
}
function room(name,walls,enemies=[]){
  return {name,ground:'#302736',tree:'#2b2637',path:'#534453',roads:[],buildings:[],walls,
    npcs:[],exits:[],enemies,interior:true};
}
Object.assign(maps,{
  cottage:room('Casa de Charisma',[[190,140,146,62],[645,340,150,58]]),
  smithy:room('Forja do Poente',[[100,150,180,66],[475,205,320,56]]),
  lodge:room('Hospedaria da Estrela',[[150,152,130,61],[450,152,130,61],[665,341,125,55]]),
  prison:room('Bastião das Correntes',[[244,174,82,68],[452,360,76,86],[674,216,58,100]],
    [{kind:'wisp',x:416,y:293},{kind:'gaoler',x:674,y:160}]),
  tower:room('Torre do Espelho Negro',[[296,126,62,90],[483,318,92,63],[690,204,47,68]],
    [{kind:'jackal',x:355,y:323},{kind:'regent',x:685,y:143}])
});
Object.assign(stats,{
  gaoler:{name:'Carcereiro de Cinzas',hp:20,speed:80,award:36,reach:55,elite:true},
  regent:{name:'Regente do Espelho',hp:32,speed:94,award:52,reach:68,elite:true}
});
Object.assign(pictures,{gaoler:'jackal',regent:'stag'});
function gate(x,y,label,to,spawn,requiresAngel=false){return {x,y,label,to,spawn,requiresAngel,type:'door'};}
const places={
  village:[
    gate(235,227,'Forja', 'smithy',[475,486]),gate(522,216,'Sua casa','cottage',[475,486]),
    gate(782,514,'Hospedaria','lodge',[475,486]),gate(860,100,'Bastião do Norte','prison',[124,469])
  ],
  cottage:[gate(475,552,'Freixo Baixo','village',[522,249]),{type:'chest',key:'attic',label:'Baú de viagem',x:345,y:271},
    {type:'mirror',label:'Retrato de família',x:545,y:153}],
  smithy:[gate(475,552,'Freixo Baixo','village',[240,299]),
    {type:'shelf',key:'silver',label:'Sabre de Prata',x:541,y:277},
    {type:'shelf',key:'dusk',label:'Lâmina do Eclipse',x:748,y:277},
    {type:'rack',label:'Arma encontrada',x:253,y:305}],
  lodge:[gate(475,552,'Freixo Baixo','village',[782,549]),{type:'chest',key:'innbox',label:'Baú de Lia',x:310,y:306},
    {type:'rest',label:'Descansar',x:454,y:216}],
  prison:[gate(76,485,'Freixo Baixo','village',[843,144]),gate(904,397,'Torre do Espelho','tower',[109,475],true),
    {type:'chest',key:'cache',label:'Tesouro do bastião',x:370,y:413},{type:'captive',key:'angel',label:'Angel',x:800,y:163}],
  tower:[gate(77,492,'Bastião','prison',[848,397]),{type:'captive',key:'yasmin',label:'Yasmin Lorena',x:810,y:140}]
};
function visiblePlaces(){
  return (places[current]??[]).filter(p=>(p.type!=='captive'||!realm().freed.includes(p.key))&&(p.type!=='ore'||realm().errands.ore===1));
}
function nearbyWorldPoint(){
  return visiblePlaces().filter(p=>near(p,p.type==='door'&&current==='village'?31:52)).sort((a,b)=>distance(a,player)-distance(b,player))[0];
}
function worldHint(){
  const p=nearbyWorldPoint();if(!p)return '';
  if(p.type==='shelf'){const w=armory[p.key];return realm().gear.includes(p.key)?'E · Equipar '+w.name:'E · Comprar '+w.name+' por '+w.price+' moedas';}
  if(p.type==='chest')return realm().opened.includes(p.key)?'Baú aberto':'E · Abrir '+p.label;
  return 'E · '+p.label;
}
function finishWorldAction(message){hudKey='';save();hud();notify(message);}
function tradeWeapon(id){
  const s=realm(), w=armory[id];
  if(!s.gear.includes(id)){
    if(s.gold<w.price)return 'Faltam '+(w.price-s.gold)+' moedas para comprar '+w.name+'.';
    s.gold-=w.price;s.gear.push(id);soundEffect('collect');
  }
  s.equipped=id;
  const message=w.name+' equipada · +'+w.power+' de ataque físico.';
  finishWorldAction(message);return message;
}
function interactRealm(){
  const p=nearbyWorldPoint();if(!p)return false;
  const s=realm();
  if(p.type==='door'){
    if(p.requiresAngel&&!s.freed.includes('angel'))notify('O selo de Angel abre o caminho. Liberte a princesa no bastião.');
    else arrive(p.to,p.spawn);
  }else if(p.type==='chest'){
    if(s.opened.includes(p.key)){notify('Você já recolheu este tesouro.');return true;}
    const loot=chests[p.key];s.opened.push(p.key);s.gold+=loot.gold;
    if(loot.weapon){s.gear.push(loot.weapon);s.equipped=loot.weapon;}
    soundEffect('collect');finishWorldAction('+'+loot.gold+' moedas'+(loot.weapon?' · '+armory[loot.weapon].name+' equipada.':'.'));
  }else if(p.type==='shelf'){
    notify(tradeWeapon(p.key));
  }else if(p.type==='ore'){
    recoverOre();
  }else if(p.type==='rack'){
    if(!s.gear.includes('pilgrim'))notify('Há uma faca de viagem no baú da sua casa.');
    else{s.equipped='pilgrim';finishWorldAction('Faca do Peregrino equipada.');}
  }else if(p.type==='rest'){
    for(const u of Object.values(units)){u.hp=maxHp();u.mana=maxMana();}
    hudKey='';hud();updateRoster();notify('A equipe descansou e recuperou vida e energia.');
  }else if(p.type==='captive'){
    const princess=captives[p.key];
    if(!s.defeated.includes(princess.captor)){notify(stats[princess.captor].name+' ainda sustenta o selo da cela.');return true;}
    s.freed.push(p.key);soundEffect('victory');finishWorldAction('Princesa '+princess.name+' libertada.');
    say(princess.name,p.key==='angel'?
      ['Eu reconheceria seu uivo até neste escuro. O Regente me prendeu porque guardei metade do seu nome humano.',
       'Leve meu selo até a porta leste. Yasmin Lorena ficou com a outra metade, na torre. Eu encontro vocês em casa.']:
      ['Angel guardou a primeira sílaba. Eu escondi a última numa canção. Foi por isso que o Regente tomou nossas vozes.',
       'Agora podemos dizer seu nome inteiro. Volte ao retrato na sua casa em Freixo Baixo.']);
  }else if(p.type==='mirror'){
    if(s.restored)say('Angel e Yasmin Lorena',['Olhe de novo. Você trouxe as duas de volta, e foi você quem voltou também.']);
    else if(s.freed.length===2){
      say('O nome de Charisma',['Angel encosta seu selo no retrato. Yasmin Lorena canta a nota que faltava. Pela primeira vez, o lobo vê o rosto do homem que foi.',
        'A sombra se desprende das suas mãos. Você recuperou sua forma humana e conservou a magia da Penumbra.'],()=>{
        s.restored=true;soundEffect('victory');finishWorldAction('Maldição desfeita. Charisma recuperou sua humanidade.');});
    }else say('Retrato de família',['Este homem de capa vermelha é você, antes do feitiço. Angel e Yasmin Lorena guardaram seu nome verdadeiro. O Regente levou as duas para o norte.']);
  }
  return true;
}
function realmHud(){
  const s=realm();
  $('chapter').textContent=s.restored?'Jornada concluída · Angel e Yasmin Lorena estão em casa. Charisma recuperou a humanidade.':
    s.freed.includes('yasmin')?'As duas princesas estão livres. Reúnam-se no retrato, na sua casa em Freixo Baixo.':
    s.freed.includes('angel')?'Siga pela saída leste do bastião. Vença o Regente e liberte Yasmin Lorena na torre.':
    'Você era humano. O Regente o transformou no Lobo da Penumbra e aprisionou Angel e Yasmin Lorena. Procure seu baú em casa e siga ao Bastião do Norte para libertar Angel.';
  updateErrandJournal();
  const w=armory[s.equipped];
  $('purse').textContent=s.gold+' moedas · '+(w?w.name+' equipada (+'+w.power+' ataque físico)':'Garras da Penumbra');
}
function drawRoom(){
  if(!map().interior)return;
  const fortress=current==='prison'||current==='tower';
  ctx.fillStyle=fortress?'#383142':'#514038';ctx.fillRect(0,0,WIDTH,HEIGHT);
  const tileW=fortress?64:120,tileH=fortress?34:23;
  for(let row=0;row<HEIGHT/tileH;row++){
    const y=row*tileH;line(0,y,WIDTH,y,'#211c2680',2);
    for(let x=(row%2)*tileW/2;x<WIDTH;x+=tileW){line(x,y,x,y+tileH,'#251b2775',2);}
  }
  ctx.fillStyle=fortress?'#211f30':'#382c31';ctx.fillRect(0,0,WIDTH,69);
  for(let x=62;x<WIDTH;x+=149){ctx.fillStyle='#b28a56';ctx.fillRect(x,42,8,20);circle(x+4,40,8,'#ffba6f');circle(x+4,39,16,'#ffb36b24');}
  ctx.fillStyle=fortress?'#47344c':'#733f4c';ctx.fillRect(420,112,131,422);
  for(const x of [425,544])line(x,112,x,534,'#b99c6480',2);
  for(const [x,y,w,h] of map().walls){
    ctx.fillStyle=fortress?'#272633':'#4b302f';ctx.fillRect(x+3,y+4,w,h);
    ctx.fillStyle=fortress?'#555066':'#785747';ctx.fillRect(x,y,w,h-8);
    line(x+3,y+4,x+w-3,y+4,fortress?'#9590a5':'#af8257',3);
  }
  if(current==='cottage'&&realm().freed.length) {
    if(realm().freed.includes('angel'))sprite('angel',605,182,60,77);
    if(realm().freed.includes('yasmin'))sprite('yasmin',678,191,60,77);
  }
}
function drawWorldPlaces(){
  drawRoom();
  for(const p of visiblePlaces()){
    const {x,y}=p;
    if(p.type==='door'){
      if(current==='village'&&p.to==='prison'){ctx.fillStyle='#423543';ctx.fillRect(x-32,y-38,64,40);line(x-21,y-38,x-21,y-50,'#dac388',4);line(x+21,y-38,x+21,y-50,'#dac388',4);}
      circle(x,y,15,'#ffe1a824');ring(x,y,12,'#f5d399',2);
    }else if(p.type==='chest'){
      const open=realm().opened.includes(p.key);
      ctx.fillStyle='#332124';ctx.fillRect(x-19,y-16,38,27);
      ctx.fillStyle=open?'#432d35':'#b17a3f';ctx.fillRect(x-16,y-14,32,18);
      ctx.fillStyle='#e4bd6c';ctx.fillRect(x-11,y-14,4,19);ctx.fillRect(x+7,y-14,4,19);
      if(!open)ctx.fillRect(x-2,y-4,5,6);
    }else if(p.type==='captive'){
      const imprisoned=!realm().defeated.includes(captives[p.key].captor);
      sprite(p.key,x,y+5,66,82);
      if(imprisoned){for(let i=-2;i<=2;i++)line(x+i*15,y-77,x+i*15,y+6,'#be96e189',3);ring(x,y+3,33,'#bb87da',2);}
    }else if(p.type==='ore'){
      circle(x,y-7,12,'#25425a');ring(x,y-7,15,'#a5dfea',2);
      line(x-7,y-9,x+5,y-13,'#daf8ff',3);
    }else if(p.type==='shelf'||p.type==='rack'){
      line(x-10,y+5,x+12,y-19,'#cdd1dc',5);line(x-9,y-2,x-1,y+5,'#dea868',4);
    }else if(p.type==='mirror'){
      ctx.fillStyle='#b58a59';ctx.fillRect(x-21,y-44,42,41);ctx.fillStyle='#443348';ctx.fillRect(x-17,y-40,34,33);
      sprite('human',x,y-6,27,31);
    }else if(p.type==='rest'){
      ctx.fillStyle='#baa49c';ctx.fillRect(x-23,y-22,46,28);ctx.fillStyle='#a65e6d';ctx.fillRect(x-23,y-12,46,19);
    }
    text(p.label,x,y+(p.type==='door'?23:22),11,'#ffe3ab');
  }
}
function drawHumanAt(x,y,facing,walking){
  ctx.save();ctx.translate(x,y);if(facing<0)ctx.scale(-1,1);
  const lift=walking?Math.abs(Math.sin(tick*9))*3:0;
  sprite('human',0,5-lift,67,84);ctx.restore();
}
