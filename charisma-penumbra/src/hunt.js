// Optional cliff encounter: read the nocturnal hunter's line and stand guard by its target.
const watchGuide = {id:'mira-watch',name:'Mira · guia do mirante',art:'nara',x:540,y:354};
maps.cliff.npcs.push(watchGuide);
let watchHunt = null;
function talkHunt(npc) {
  if(npc.id !== watchGuide.id)return false;
  if(realm().huntDone) {
    say('Mira',['A medalha traz duas mãos de criança e o nome de Charisma riscado entre elas. Até sob o feitiço, as princesas guardaram um lugar para ele.']);
  } else if(watchHunt) {
    notify('Fique junto da guia. Ative a guarda quando o círculo se fechar.');
  } else {
    say('Mira',[
      'O Rastro-de-Breu só aparece no mirante quando acendo a lanterna. Tem algo de prata preso à coleira. Quer me ajudar a ver?',
      'Fique a um passo de mim. Quando o círculo da investida estiver quase fechado, use Guarda. A lanterna aguenta três golpes. Depois de três bloqueios a fera solta a medalha.'
    ],()=>{
      watchHunt={time:2.4,blocked:0,lantern:3,turn:0};
      notify('Vigília do mirante · Proteja a lanterna de Mira.');
    });
  }
  return true;
}
function updateHunt(dt) {
  if(!watchHunt||current!=='cliff')return;
  const h=watchHunt;
  h.time-=dt;
  if(h.time>0)return;
  const shielded=distance(player,watchGuide)<=69 && (guard>0||player.ward>0);
  if(shielded){
    h.blocked++;
    soundEffect('guard');
  }else{
    h.lantern--;
    soundEffect('hit');
  }
  effects.push({x:watchGuide.x,y:watchGuide.y-17,t:.9,text:shielded?'Investida bloqueada':'Lanterna atingida',color:shielded?'#c6f4f2':'#ff9e98'});
  if(h.blocked===3){
    watchHunt=null;
    const s=realm();
    s.huntDone=true;s.gold=Math.min(999999,s.gold+15);
    grant(18);save();hudKey='';
    say('Mira',['A fera sumiu entre os pinheiros. Olha a medalha que caiu da coleira. Reconhece as mãos de Angel e Yasmin gravadas aqui?',
      'No verso, ainda se lê Charisma. Elas tentaram devolver seu nome muito antes de o espelho se partir. Guarde a medalha e estas 15 moedas pela escolta.']);
    return;
  }
  if(h.lantern<=0){
    watchHunt=null;
    say('Mira',['A lanterna apagou. A fera voltou à névoa. Fale comigo quando quiser acender outro pavio.']);
    return;
  }
  h.turn++;h.time=2.3+(h.turn%3)*.14;
}
function drawHunt() {
  if(!watchHunt||current!=='cliff')return;
  const h=watchHunt, guide=watchGuide, angle=[.15,3.3,5.2,2.5][h.turn%4];
  const lunge=Math.min(1,Math.max(0,h.time/.38));
  const reach=24+119*lunge, x=guide.x+Math.cos(angle)*reach,y=guide.y+Math.sin(angle)*reach;
  const warning=h.time<=1.05, color=warning?'#ffad79':'#bfa8ed';
  if(warning){
    line(x,y,guide.x,guide.y,color,2);
    ring(guide.x,guide.y,10+42*(h.time/1.05),color,3);
  }
  sprite('jackal',x,y+3,85,76,'hue-rotate(280deg)');
  text('Rastro-de-Breu',x,y-72,11,color);
  text('Lanterna '+h.lantern+'/3  ·  Bloqueios '+h.blocked+'/3',guide.x,guide.y+33,13,'#ffdf96');
}
