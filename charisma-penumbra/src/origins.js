// The selected origin owns its campaign slot. The original group slot is still readable.
const origins={
  charisma:{area:'cottage',start:[470,430],place:'Casa de Charisma',color:'#cbafe9',story:'Na moldura da sala ainda existe um homem de capa vermelha. O reflexo é seu. As garras, também.',line:'O Regente levou as duas princesas que conhecem seu nome. Antes de sair, procure o baú de viagem e o retrato.'},
  lua:{area:'lodge',start:[385,382],place:'Hospedaria da Estrela',color:'#8be7df',story:'Na enfermaria, Hanni ouve um pedido de socorro atravessar a água de uma bacia. É a voz de Danielle.',line:'Siga a água até a cela do Bastião. Antes, fale com os moradores da hospedaria e prepare seu cantil.'},
  mika:{area:'smithy',start:[375,410],place:'Forja do Poente',color:'#ffaf88',story:'Minji reconhece o compasso das correntes do Regente no metal quente. Há alguém marcando o tempo lá dentro.',line:'Uma corrente pode ser quebrada entre duas batidas. Examine a forja e siga ao norte da aldeia.'},
  iris:{area:'grove',start:[310,320],place:'Pomar das Runas',color:'#c2ed91',story:'Haerin enterrou cinco sementes depois do ensaio. Hoje uma delas nasceu com raízes de vidro.',line:'O vidro aponta para o Bastião. Siga pela trilha leste até Freixo Baixo.'},
  vesper:{area:'cliff',start:[330,305],place:'Mirante dos Ventos',color:'#b3ccff',story:'Do alto da falésia, Hyein grava o vento. Ao tocar de trás para a frente, a fita pronuncia o nome de uma amiga.',line:'A gravação veio da cela de Danielle. A estrada a leste conduz à aldeia e ao Bastião.'},
  danielle:{area:'auditorium',start:[410,340],place:'Teatro da Aurora',color:'#f5d788',story:'De volta ao palco, Danielle descobre que sua luz continua gravada nas paredes da prisão.',line:'Você saiu do Bastião com o Clarão de Aurora. Agora pode conduzir uma jornada sua.'}
};
const modeText={story:['História','Uma protagonista por jornada, sem acompanhantes.'],group:['Grupo','Equipe de aventureiras com apoio automático.'],survival:['Sobrevivência','Percurso lateral solo, com salto e combate.']};
let journeyMode='group', journeyOrigin='charisma',journeyHasRun=false;
let menuMode='group',menuHero='charisma',menuStep='choose',sceneNumber=0,menuFrame=0,sceneStart=0;
const menu=$('journey-menu');
const menuButton=$('choose-journey');
function soloJourney(){return journeyMode==='story';}
function journeyPaused(){return (typeof coopModeActive==='function' && coopModeActive())||menu.open||journeyMode==='survival'||!journeyHasRun;}
function journeySlot(){return journeyMode==='group'?saveKey:'charisma-historia-'+journeyOrigin+'-v1';}
function readJourneySlot(){return localStorage.getItem(journeySlot())??(journeyMode==='group'?localStorage.getItem(originalSaveKey):null);}
function recalledDanielle(){
  if(progress.danielleFreed)return true;
  try{return localStorage.getItem('charisma-quinta-voz')==='livre';}catch{return false;}
}
function visibleCampaignNpc(n){
  if(n.id==='captive-danielle')return !progress.danielleFreed;
  return n.id!==activeHero;
}
function drawDanielle(x,y,pose,facing,time){
  const lift=pose==='walk'?Math.abs(Math.sin(time*9))*4:pose==='cast'?3:0;
  ctx.save();ctx.translate(x,y-lift);if(facing<0)ctx.scale(-1,1);
  sprite('danielle',0,5,70,81);
  if(pose==='attack'||pose==='cast')ring(21,-35,8+4*Math.sin(time*10),'#ffdc76',2);
  ctx.restore();
}
function makeTrail(name,ground,path,tree,walls){
  return {name,ground,path,tree,walls,buildings:[],roads:[[[84,402],[322,297],[560,365],[897,290]]],
    npcs:[],exits:[{x:920,y:291,label:'Freixo Baixo',to:'village',spawn:[111,309]}]};
}
maps.grove=makeTrail('Pomar das Runas','#293d37','#5b5347','#254235',[[161,115,72,90],[370,121,103,56],[563,186,81,58],[420,446,100,64]]);
maps.cliff=makeTrail('Mirante dos Ventos','#343b51','#635a66','#3e4860',[[130,111,195,52],[340,479,155,69],[563,149,116,64],[785,381,96,108]]);
maps.auditorium=makeTrail('Teatro da Aurora','#483546','#654d58','#533d56',[[162,121,155,56],[367,467,221,52],[655,135,126,50]]);
maps.prison.npcs.push({id:'captive-danielle',name:'Danielle',art:'danielle',x:345,y:145});
maps.village.exits.push({x:72,y:174,label:'Pomar',to:'grove',spawn:[842,296]},
  {x:75,y:390,label:'Mirante',to:'cliff',spawn:[842,296]});
function talkOrigin(npc){
  if(npc.id!=='captive-danielle')return false;
  if(!realm().defeated.includes('gaoler')){
    say('Danielle',['Estou aqui! O Carcereiro de Cinzas guarda o diapasão que mantém esta cela fechada.']);return true;
  }
  say('Danielle',['Escute: a quinta nota voltou. Eu deixei uma fita para Hyein no caminho. Então vocês ouviram!','No Grupo, posso assumir a frente com meu Clarão de Aurora. Minha origem no teatro também está aberta.'],()=>{
    if(progress.danielleFreed)return;
    progress.danielleFreed=true;
    try{localStorage.setItem('charisma-quinta-voz','livre');}catch{/* Session unlock still applies. */}
    if(!soloJourney()){
      const prior=units;
      formParty(player.x,player.y,false);
      Object.assign(units,prior);player=units[activeHero];
    }
    grant(30);save();hudKey='';hud();updateRoster();
  });
  return true;
}
const scenes=[
  ['O homem no espelho','Angel e Yasmin Lorena guardavam seu nome verdadeiro. Quando o Regente as levou, a sombra do espelho prendeu Charisma no corpo de um lobo.'],
  ['A quinta voz','Danielle sustentou a última nota para abrir uma saída às companheiras. O Regente a puxou para dentro do espelho. A gravação de Hyein captou o fecho da cela.'],
  ['A trilha começa','']
];
function artFrame(g,id,x,y,h,time,walk=false){
  let image=images[id],sx=0,sy=0,sw,sh;
  if(id==='charisma'){image=images.charisma;sx=(walk?Math.floor(time*8)%8:0)*96;sy=walk?104:0;sw=96;sh=104;}
  else if(images['band-'+id]){image=images['band-'+id];sw=image.naturalWidth/8;sh=image.naturalHeight;sx=sw*(walk?[1,2,1,3][Math.floor(time*7)%4]:0);}
  if(!image?.complete||!image.naturalWidth)return;
  sw=sw||image.naturalWidth;sh=sh||image.naturalHeight;
  const w=h*sw/sh;
  g.drawImage(image,sx,sy,sw,sh,x-w/2,y-h,w,h);
}
function paintIntro(){
  cancelAnimationFrame(menuFrame);
  const surface=$('chapter-screen');if(!surface||!menu.open||menuStep!=='intro')return;
  const g=surface.getContext('2d'),t=(performance.now()-sceneStart)/1000,w=surface.width,h=surface.height;
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const phase=reduced?2.4:t;
  const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#12162d');grad.addColorStop(1,sceneNumber===1?'#522c4c':'#304746');g.fillStyle=grad;g.fillRect(0,0,w,h);
  g.fillStyle='#ffe3a4';g.beginPath();g.arc(w*.82,36,16,0,2*Math.PI);g.fill();
  for(let i=0;i<44;i++){g.fillStyle=i%3?'#dfd6bd':'#a7bed5';g.fillRect((i*113)%w,4+i*67%99,1.7,1.7);}
  for(let i=0;i<16;i++){g.fillStyle=i%2?'#242e3a':'#283544';g.beginPath();g.moveTo(i*45-28,159);g.lineTo(i*45+18,61+i*19%46);g.lineTo(i*45+67,159);g.fill();}
  g.fillStyle='#201d30';g.fillRect(0,h-50,w,50);
  if(sceneNumber===0){
    g.globalAlpha=Math.max(.12,1-phase*.38);artFrame(g,'human',w*.43,h-30,105,t);g.globalAlpha=Math.min(1,phase*.45);artFrame(g,'charisma',w*.43,h-30,98,t);
    g.globalAlpha=1;artFrame(g,'angel',w*.64,h-38,78,t);artFrame(g,'yasmin',w*.76,h-38,78,t);
  }else if(sceneNumber===1){
    ['lua','mika','iris','vesper'].forEach((id,i)=>artFrame(g,id,55+i*76,h-28,89,t,true));
    const f=Math.min(1,phase/3.4);g.strokeStyle='#f3abe8';g.lineWidth=4;
    g.beginPath();g.ellipse(w*.8,h-71,30+4*Math.sin(phase*3),51,0,0,Math.PI*2);g.stroke();
    g.globalAlpha=Math.max(.18,1-f*.87);artFrame(g,'danielle',w*(.61+.19*f),h-25,98,t);g.globalAlpha=1;
  }else{artFrame(g,menuHero,w*.35+Math.min(68,phase*16),h-25,113,t,true);artFrame(g,'relic',w*.69,h-29,84,t);}
  if(!reduced)menuFrame=requestAnimationFrame(paintIntro);
}
function choiceButton(label,selected,action){
  const b=document.createElement('button'); b.type='button';b.textContent=label;b.setAttribute('aria-pressed',String(selected));b.onclick=action;return b;
}
function drawSelection(){
  menuStep='choose';cancelAnimationFrame(menuFrame);
  menu.innerHTML='<h2 id="journey-title">Escolha sua jornada</h2><div id="journey-modes" role="group" aria-label="Modalidade"></div><p id="mode-detail"></p><div id="journey-cast" role="group" aria-label="Personagem inicial"></div><h3 id="origin-name"></h3><p id="origin-story"></p><div class="journey-buttons"><button id="play-origin">Iniciar pela origem</button><button id="resume-origin">Continuar do ponto salvo</button><button id="online-play">Sobrevivência online · 2 jogadores</button></div>';
  for(const [key,[label]] of Object.entries(modeText)){
    const b=choiceButton(label,key===menuMode,()=>{menuMode=key;drawSelection();$('journey-modes').querySelector('[aria-pressed=true]').focus();});$('journey-modes').append(b);
  }
  $('online-play').onclick=()=>{menu.close();openCoop();};
  $('mode-detail').textContent=modeText[menuMode][1];
  for(const [id,o] of Object.entries(origins)){
    const available=id!=='danielle'||recalledDanielle();
    const b=choiceButton(crew[id][0],id===menuHero,()=>{menuHero=id;drawSelection();$('journey-cast').querySelector('[aria-pressed=true]').focus();});
    b.disabled=!available;b.dataset.pick=id;b.style.setProperty('--hero-color',o.color);
    if(!available){b.title='Liberte Danielle no Bastião';b.append(document.createElement('small'));b.lastChild.textContent='Libertar no Bastião';}
    const pic=document.createElement('canvas');pic.width=94;pic.height=90;b.prepend(pic);
    const paint=()=>artFrame(pic.getContext('2d'),id,47,87,85,0);
    const img=images['band-'+id]||images[id];if(img&&!img.complete)img.addEventListener('load',paint,{once:true});else paint();
    $('journey-cast').append(b);
  }
  $('origin-name').textContent=crew[menuHero][0]+' · '+origins[menuHero].place;
  $('origin-story').textContent=origins[menuHero].story;
  const unlocked=id=>id!=='danielle'||recalledDanielle();
  $('play-origin').textContent=menuMode==='survival'?'Entrar na sobrevivência':'Ver prólogo e partir';
  $('play-origin').onclick=()=>{if(!unlocked(menuHero))return;if(menuMode==='survival'){menu.close();journeyMode='survival';startSurvival(menuHero,showJourneyMenu);return;}showScene(0);};
  const resume=$('resume-origin');let saved=false;
  try{saved=Boolean(localStorage.getItem(menuMode==='group'?saveKey:'charisma-historia-'+menuHero+'-v1')||(menuMode==='group'&&localStorage.getItem(originalSaveKey)));}catch{}
  resume.hidden=!saved||menuMode==='survival';resume.onclick=()=>beginOrigin(true);
}
function showScene(index){
  menuStep='intro';sceneNumber=index;sceneStart=performance.now();
  menu.innerHTML='<canvas id="chapter-screen" width="640" height="206" aria-hidden="true"></canvas><h2 id="journey-title"></h2><p id="scene-story"></p><div class="journey-buttons"><button id="scene-next"></button><button id="scene-skip">Pular prólogo</button></div>';
  $('journey-title').textContent=scenes[index][0];$('scene-story').textContent=index===2?origins[menuHero].story:scenes[index][1];
  $('scene-next').textContent=index===2?'Começar aventura':'Próxima cena';$('scene-next').onclick=()=>index===2?beginOrigin(false):showScene(index+1);
  $('scene-skip').onclick=()=>beginOrigin(false);$('scene-next').focus();paintIntro();
}
function beginOrigin(resume){
  const unlocked=recalledDanielle();
  cancelAnimationFrame(menuFrame);menu.close();journeyMode=menuMode;journeyOrigin=menuHero;
  journeyHasRun=true;progress=base();const checkpoint=openSave();
  if(menuHero==='danielle'&&unlocked)progress.danielleFreed=true;
  units={};activeHero=menuHero;let area=origins[menuHero].area, spawn=origins[menuHero].start;
  if(resume&&checkpoint){
    area=maps[checkpoint.area]?checkpoint.area:'village';spawn=Number.isFinite(checkpoint.x)&&Number.isFinite(checkpoint.y)?[clamp(checkpoint.x,27,973),clamp(checkpoint.y,28,592)]:[365,328];
    if(!soloJourney()&&crew[checkpoint.hero]&&(checkpoint.hero!=='danielle'||progress.danielleFreed))activeHero=checkpoint.hero;
  }
  inputs.clear();visitedScenes.clear();hudKey='';closeDialog();closeFestival();arrive(area,spawn,true);save();
  if(!resume)say(crew[menuHero][0],[origins[menuHero].line]);else canvas.focus();
}
function showJourneyMenu(){
  if(journeyHasRun&&journeyMode!=='survival'){save();menuHero=activeHero;menuMode=journeyMode;}
  if(menuHero==='danielle'&&!recalledDanielle())menuHero='charisma';
  menuStep='choose';inputs.clear();menu.showModal();drawSelection();
}
function startJourneyMenu(){
  try {
    if(JSON.parse(localStorage.getItem(saveKey))?.danielleFreed)localStorage.setItem('charisma-quinta-voz','livre');
  } catch { /* Local storage may be disabled. */ }
  menuButton.onclick=showJourneyMenu;
  menu.addEventListener('cancel',e=>{e.preventDefault();if(menuStep==='intro')drawSelection();else if(journeyHasRun&&journeyMode!=='survival'){menu.close();canvas.focus();}});
  showJourneyMenu();
}
