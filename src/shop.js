// Freixo's indoor residents and errands use the same interaction radius as other villagers.
const townsfolk = {
  ilara: {id:'ilara',name:'Ilara · ferreira',art:'nara',x:407,y:294},
  celso: {id:'celso',name:'Celso · estalajadeiro',art:'bento',x:585,y:385},
  maia: {id:'maia',name:'Maia · arquivista',art:'nara',x:690,y:255}
};
maps.smithy.npcs.push(townsfolk.ilara);
maps.lodge.npcs.push(townsfolk.celso);
maps.cottage.npcs.push(townsfolk.maia);
const orePoint={type:'ore',key:'ember',label:'Ferro das estrelas',x:203,y:140};
(places.forest??=[]).push(orePoint);
const errands={
  ore:['Ferro das estrelas · Disponível na forja.','Procure o meteorito ao norte das primeiras rochas da floresta.','Você encontrou o minério. Leve-o a Ilara na forja.','Ferro das estrelas · Concluída.'],
  letter:['Carta da pousada · Disponível na hospedaria.','Entregue a carta de Celso a Maia, na casa de Charisma.','Leve a resposta de Maia a Celso na hospedaria.','Carta da pousada · Concluída.']
};
function normalizeErrands(data){
  return {ore:safeInt(data?.ore,3)?data.ore:0,letter:safeInt(data?.letter,3)?data.letter:0};
}
function updateErrandJournal(){
  const anchor=$('side');
  if(!anchor)return;
  let list=$('errands');
  if(!list){
    list=document.createElement('p');
    list.id='errands';list.style.whiteSpace='pre-line';
    anchor.after(list);
  }
  const journal=Object.entries(errands).map(([id,steps])=>steps[realm().errands[id]]).join('\n');
  if(list.textContent!==journal)list.textContent=journal;
}
function closeMarketMenu(){
  const choices=$('market-choices');
  if(choices)choices.remove();
  $('next').textContent='Continuar';
}
function shopMenu(name,greeting,items){
  closeMarketMenu();
  say(name,[greeting]);
  const choices=document.createElement('div');
  choices.id='market-choices';choices.className='buttons';
  for(const [label,handle] of items){
    const b=document.createElement('button');
    b.type='button';b.textContent=label;
    b.onclick=()=>{closeDialog();handle();};choices.append(b);
  }
  $('next').before(choices);$('next').textContent='Despedir-se';
  choices.firstElementChild?.focus();
}
function visitSmith(){
  const smith=townsfolk.ilara.name;
  const choices=['silver','dusk'].map(id=>{
    const w=armory[id],owned=realm().gear.includes(id);
    return [(owned?'Equipar ':'Comprar ')+w.name+' (+'+w.power+')'+(owned?'':' · '+w.price+' moedas'),()=>{
      const response=tradeWeapon(id);shopMenu(smith,response,[['Voltar às mercadorias',visitSmith]]);
    }];
  });
  choices.push(['Perguntar sobre o meteorito',()=>{
    const s=realm();
    if(s.errands.ore===0){
      say(smith,['Ontem uma estrela caiu na Floresta do Véu. A terra ao norte do primeiro rochedo ainda deve estar quente. Traga o ferro e eu pago doze moedas.'],()=>{
        s.errands.ore=1;finishWorldAction('Missão aceita · Ferro das estrelas.');});
    }else if(s.errands.ore===2){
      s.errands.ore=3;s.gold+=12;grant(14);finishWorldAction('Ferro das estrelas · +12 moedas e +14 XP.');
      say(smith,['Veja as faíscas azuis. Com esse ferro consigo consertar a grade do bastião quando as princesas voltarem. Aqui estão suas doze moedas.']);
    }else say(smith,[s.errands.ore===1?'O meteorito caiu ao norte das primeiras rochas da floresta.':'A grade já está no fogo. Obrigada pelo ferro.']);
  }]);
  shopMenu(smith,'Espreite o fio das lâminas antes de escolher. Você trouxe '+realm().gold+' moedas.',choices);
}
function visitInn(){
  const inn=townsfolk.celso.name;
  shopMenu(inn,'A ponte do norte fechou cedo. Tem caldo no fogo, poções no balcão e uma carta sem mensageiro.',[
    ['Comprar poção · 6 moedas',()=>{
      const s=realm();
      if(s.gold<6){say(inn,['Uma poção custa seis moedas. Você tem '+s.gold+'.']);return;}
      if(progress.potions>=1000){say(inn,['Sua bolsa de poções está cheia.']);return;}
      s.gold-=6;progress.potions++;finishWorldAction('Poção comprada · −6 moedas.');say(inn,['Leve a poção. Ainda restam '+s.gold+' moedas na sua bolsa.']);}],
    ['Descansar',()=>{
      for(const u of Object.values(units)){u.hp=maxHp();u.mana=maxMana();}
      hudKey='';hud();updateRoster();say(inn,['A casa emprestou estes quartos aos guardiões. Descansem o tempo que precisarem.']);}],
    ['Perguntar sobre a carta',()=>{
      const s=realm();
      if(s.errands.letter===0){
        say(inn,['Leve esta carta à arquivista Maia, na casa de Charisma. Preciso saber por onde os refugiados podem sair. Traga a resposta para mim.'],()=>{
          s.errands.letter=1;finishWorldAction('Missão aceita · Carta da pousada.');});
      }else if(s.errands.letter===2){
        s.errands.letter=3;s.gold+=8;grant(12);finishWorldAction('Carta da pousada · +8 moedas e +12 XP.');say(inn,['A trilha do moinho! Eu tinha esquecido. Vou mandar alguém avisar às famílias. Estas oito moedas são suas.']);
      }else say(inn,[s.errands.letter===1?'Maia está catalogando os retratos na casa de Charisma.':'As famílias já chegaram ao moinho.']);}]
  ]);
}
function settlementTalk(npc){
  if(npc.id==='ilara'){visitSmith();return true;}
  if(npc.id==='celso'){visitInn();return true;}
  if(npc.id==='maia'){
    const s=realm();
    if(s.errands.letter===1)say(npc.name,['Reconheço o lacre de Celso. Marquei a trilha do moinho atrás da carta. Volte e entregue o mapa a ele.'],()=>{
      s.errands.letter=2;finishWorldAction('Resposta de Maia recebida. Volte à hospedaria.');});
    else say(npc.name,['Charisma me pediu que guardasse este retrato antes de virar lobo. À noite, ainda ouço duas vozes perto da moldura.']);
    return true;
  }
  return false;
}
function recoverOre(){
  if(realm().errands.ore!==1)return;
  realm().errands.ore=2;soundEffect('collect');finishWorldAction('Ferro das estrelas recolhido. Volte à forja.');
}
