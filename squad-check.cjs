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

check('5 hérois com posições e PV próprios', "arrive('forest',[370,320],true); Object.values(units).every(u=>u.hp===maxHp()) && new Set(Object.values(units).map(u=>u.x+','+u.y)).size===5");
check('troca para o corpo que já está no mapa', "const wolfBody=player; const m=units.mika; const xy=[m.x,m.y];changeHero('mika');player===m&&player.x===xy[0]&&player.y===xy[1]&&followers().includes(wolfBody)");
check('escolhe suporte separadamente', "const before=supportHero;cycleMember('support');supportHero!==before && activeHero==='mika' && supportHero!==activeHero");
check('orbe apoia sem mudar líder', "supportHero='iris';callSupport();player.ward>0&&activeHero==='mika'");
check('inimigo persegue e atinge um parceiro', "const victim=units.vesper;victim.x=600;victim.y=360;const e=mobs[1];Object.assign(e,{x:600,y:352,state:'dash',dir:{x:0,y:1},time:.3,hit:false});moveEnemy(e,.01);victim.hp===maxHp()-1 && player.hp===maxHp()");
check('AI caminha atrás de alvo próprio e mata com líder parado', "arrive('forest',[430,400],true);changeHero('charisma');const mob=mobs[0];mobs=[mob];mob.x=570;mob.y=404;const originalX=units.mika.x,leaderX=player.x;for(let i=0;i<200;i++){advanceSupport(.025);if(mob.hp<=0)break;}mob.hp===0 && units.mika.x!==originalX && player.x===leaderX");
check('Hanni identifica quem está ferido e cura', "units.vesper.hp=1;for(let i=0;i<200;i++)advanceSupport(.025);units.vesper.hp>1");
check('retorno de uma personagem derrubada', "units.mika.hp=0;units.mika.x=player.x;units.mika.y=player.y;castElement(7);units.mika.hp>0");
check('Líder cai e outra unidade assume', "const fallen=player;player.ward=invincible=0;player.hp=1;hurtPlayer();player!==fallen&&fallen.hp===0&&current==='forest'");
check('Cura restaura Hanni no membro ferido', "changeHero('lua');player.skillWait=0;player.mana=6;castElement(9);fallen.hp===4");
check('Sete efeitos de combate e energia', "arrive('forest',[355,330],true);const target=mobs[0];mobs=[target,mobs[1]];for(const unit of mobs){unit.x=player.x+25;unit.y=player.y;unit.hp=40;}function spell(n){player.skillWait=0;player.mana=6;castElement(n);if(player.mana!==5)throw Error('Element '+n);} spell(1);units.iris.hp=2;spell(2);const pre=target.x;spell(3);if(target.x===pre)throw Error('vento');spell(4);if(player.ward<=0)throw Error('rocha');spell(5);spell(6);player.hp=2;spell(8);player.hp>2&&traces.length>0");
check('Haerin abre portal; Minji abre guarda; Hyein finaliza', "changeHero('iris');progress.loot=maps.forest.pickups.map(p=>p.id);Object.assign(player,map().exits[1]);signature();if(!progress.opened)throw Error('portal');arrive('ruins',[740,230],true);const boss=mobs.at(-1);mobs=[boss];changeHero('mika');signature();if(boss.state!=='staggered')throw Error('break');changeHero('vesper');boss.hp=4;signature();boss.hp===0 && progress.boss");
console.log('Formação, controles, apoio, IA autônoma, nove magias, cura, reanimação, portal e mestre verificados.');
