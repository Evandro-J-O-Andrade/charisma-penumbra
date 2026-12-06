const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname, 'Charisma-RPG-Palco-Lunar.html'),'utf8');
const source=html.match(/<script>([\s\S]+)<\/script>/)[1];
const dom=new Map(), store=new Map();
const timers=new Map();
let t=0, voices=0;
const parameters=()=>({linearRampToValueAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){}});
class MockAudio {
 constructor(){this.state='suspended';this.currentTime=0;this.destination={};}
 async resume(){this.state='running';}
 createGain(){return {gain:parameters(),connect(){}};}
 createOscillator(){return {frequency:parameters(),connect(){},start(){voices++;},stop(){}};}
}
const notes=Array.from({length:3},(_,i)=>({dataset:{note:String(i)},focus(){},setAttribute(){}}));

const canvas=new Proxy({}, {get:(target,name)=>target[name]??(name==='createRadialGradient'?()=>({addColorStop(){}}):()=>{})});
const runtime=vm.createContext({
  document:{createElement(){return {style:{},dataset:{},setAttribute(){}}},getElementById(id){if(!dom.has(id))dom.set(id,{children:[],append(n){this.children.push(n)},focus(){},setAttribute(){},textContent:'',hidden:true,getContext:()=>canvas});return dom.get(id);},querySelectorAll:(s)=>s==='[data-note]'?notes:[]},
  Image:class{complete=true;naturalWidth=768;naturalHeight=1144;},
  localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
  window:{AudioContext:MockAudio},setTimeout:(f,delay)=>{timers.set(++t,{f,delay});return t;},
  clearTimeout:(id)=>timers.delete(id),setInterval:()=>1,clearInterval(){},
  requestAnimationFrame(){},addEventListener(){},confirm:()=>true,
});
vm.runInContext(source,runtime);
const run=(js)=>vm.runInContext(js,runtime);
const check=(label,js)=>assert.equal(run(js),true,label);
check('Abre na vila e renderiza', "render();current==='village' && progress.quest===0 && player.hp===maxHp()");
check('Portão exige missão', "Object.assign(player,map().exits[0]);action('interact');current==='village'");
check('Aceita quest por diálogo', "Object.assign(player,map().npcs[0]);action('interact');nextLine();nextLine();progress.quest===1");
check('Aceita missão secundária', "Object.assign(player,map().npcs[1]);action('interact');nextLine();progress.side===1");
check('Corre e colide com terreno', "player.x=120;player.y=150;inputs.add('right');for(let i=0;i<30;i++)update(.016);inputs.clear();player.x<151&&player.x>120");
check('Entra na floresta', "Object.assign(player,map().exits[0]);interaction();current==='forest'&&mobs.length===4");
check('Progresso exige os três selos e Sabedoria', "Object.assign(player,map().exits[1]);action('vision');!progress.opened");
check('Coleta com deslocamento e persiste inventário', "for(const p of map().pickups){player.x=p.x;player.y=p.y;update(.01)} seals()===3&&herbs()===2");
check('Escudo contra a investida', "player.x=355;player.y=350;const foe=mobs[0];foe.x=320;foe.y=350;foe.state='dash';foe.dir={x:1,y:0};foe.time=.3;action('guard');moveEnemy(foe,.03);foe.state==='staggered'&&player.hp===maxHp()");
check('Magia acerta inimigo à distância', "player.x=550;player.y=350;player.face={x:1,y:0};mobs[1].x=627;mobs[1].y=350;mobs[1].state='staggered';mobs[1].time=5;action('spell');for(let i=0;i<10;i++)update(.015);mobs[1].hp===0");
check('Abre o arco e chega ao santuário', "Object.assign(player,map().exits[1]);action('vision');interaction();current==='ruins'&&progress.quest===2");
check('Chefe bloqueia golpes fora da abertura', "const boss=mobs.at(-1);hurtEnemy(boss,2);boss.hp===9");
check('Combate, XP e subida de nível', "boss.state='staggered';boss.time=2;for(let i=0;i<5;i++)hurtEnemy(boss,2);progress.boss&&level()>=2");
check('Conjuração reacende o altar', "player.x=altar.x-40;player.y=altar.y;action('spell');nextLine();progress.quest===3");
check('Pode completar o retorno e missão secundária', "Object.assign(player,map().exits[0]);interaction();Object.assign(player,map().exits[0]);interaction();Object.assign(player,map().npcs[0]);interaction();nextLine();nextLine();Object.assign(player,map().npcs[1]);interaction();nextLine();progress.quest===4&&progress.side===2");
check('Save carrega os dois objetivos, nível e inventário', "progress=base();openSave();progress.quest===4&&progress.side===2&&progress.boss&&progress.potions===4&&level()>=2");
check('Derrota leva à vila preservando missões', "arrive('forest',[300,300]);for(const u of followers())u.hp=0;player.hp=1;invincible=0;hurtPlayer();current==='village'&&progress.quest===4");
assert.doesNotMatch(html,/%%(?:ART|JS|CSS)%%/);
assert(!/<(?:script|link)\s[^>]*(?:src|href)\s*=/i.test(html));
console.log('RPG: DOM/Canvas simulado, três mapas, colisão, diálogos, duas missões, poderes, chefão, derrota e save passaram.');

(async ()=>{
check('Save antigo migra sem missão musical', "closeDialog();progress=base();localStorage.setItem(originalSaveKey,JSON.stringify({...progress,version:1,music:undefined,quest:1}));localStorage.setItem(saveKey,'null');progress.music=2;const fresh=localStorage.getItem(saveKey);openSave();progress.music===2 && fresh==='null'");
store.delete(run('saveKey'));run('openSave()');
check('Migração do formato antigo', "progress.music===0&&progress.quest===1");
check('Vila tem os quatro músicos', "arrive('village',[478,482],true);map().npcs.filter(n=>['lua','mika','iris','vesper'].includes(n.id)).length===4");
check('Aceita a missão em diálogo', "action('interact');nextLine();nextLine();progress.music===1");
check('Desafio com Vesper abre a interface', "player.x=578;player.y=489;interaction();nextLine();festival?.phase==='ready'");
check('Inicia sequência sem áudio', "roundStart();festival.phase==='demo'");
function fireTimers(){
 const scheduled=[...timers].sort((a,b)=>a[1].delay-b[1].delay);
 for (const [id,entry] of scheduled) {if(timers.delete(id))entry.f();}
}
fireTimers();
check('Erro permite repetir rodada sem perder estado', "festivalNote(2);festival.phase==='ready' && festival.round===0");
for(let i=0;i<3;i++){
 run('roundStart()');fireTimers();
 check('Sequência entra no estado de resposta', "festival.phase==='answer'");
 run('for(const note of score[festival.round])festivalNote(note)');
}
check('Completa e grava o festival', "progress.music===2&&festival===undefined&&progress.xp===25&&JSON.parse(localStorage.getItem(saveKey)).music===2");
await run('toggleAudio()');
assert(voices>0);
const before=voices;
run("soundEffect('guard');soundEffect('victory');playNote(2)");
assert(voices>=before+9);
await run('toggleAudio()');
assert.equal(run('soundOn'),false);
console.log('Festival: migração de save, quatro NPCs, reprodução visual, três rodadas, erro e repetição, prêmio e síntese Web Audio verificados.');
})().catch(error=>{console.error(error);process.exitCode=1;});
