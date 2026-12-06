// A side-view expedition. Distances in the simulation are world coordinates.
const survivalHeroes={
  charisma:{name:'Charisma',color:'#c6a3ff',spell:'Uivo da Penumbra',slot:8},
  lua:{name:'Hanni',color:'#84e9ef',spell:'Maré de cura',slot:2},
  mika:{name:'Minji',color:'#ff9571',spell:'Tambor de brasa',slot:1},
  iris:{name:'Haerin',color:'#c9de8a',spell:'Muralha de jade',slot:4},
  vesper:{name:'Hyein',color:'#c6baff',spell:'Rajada de vento',slot:3},
  danielle:{name:'Danielle',color:'#ffdb88',spell:'Clarão dourado',slot:7}
};
const survivalGround=445;
let survivalRun=null;
function survivalModeActive(){return !!survivalRun;}
function newSurvivalState(hero){
  return {hero,x:200,y:survivalGround,vy:0,grounded:true,facing:1,travel:0,
    life:7,kills:0,age:0,wave:1,spawn:1.3,fire:0,special:0,shield:0,hurt:0,pose:0,step:0,
    enemies:[],bolts:[],enemyBolts:[],bursts:[],state:'playing',camera:0,view:1000};
}
function survivalPlatform(i){
  return {x:430+i*560,y:370-(i%3)*15,w:142+(i%2)*35};
}
function spawnSurvivalFoe(s){
  const front=Math.random()<.76||s.x<500;
  const x=front?s.camera+s.view+32:s.camera-30;
  const flying=Math.random()<.38;
  s.enemies.push({x,y:flying?survivalGround-60:survivalGround,kind:flying?'wisp':'jackal',hp:flying?2:3,
    speed:Math.min(177,73+s.wave*9+Math.random()*22),shot:1.6+Math.random()*1.2,phase:Math.random()*6,fall:0});
}
function survivalHit(s){
  if(s.hurt>0||s.shield>0)return;
  s.life--;s.hurt=1.1;
  if(s.life<=0)s.state='ended';
}
function survivalShoot(s,strong){
  if(strong?s.special>0:s.fire>0)return;
  const role=survivalHeroes[s.hero],d=s.facing;
  if(strong){
    s.special=5;s.pose=.52;
    if(s.hero==='lua')s.life=Math.min(7,s.life+2);
    if(s.hero==='iris')s.shield=2.8;
    if(s.hero==='vesper')s.x=Math.max(20,s.x+80*d);
  }else{s.fire=.22;s.pose=.2;}
  const origin=s.y-36;
  const foes=s.enemies.filter(e=>(e.x-s.x)*d>0&&Math.abs(e.x-s.x)<650).sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x));
  const target=foes[0];
  const aim=target?Math.max(-.35,Math.min(.35,(target.y-27-origin)/Math.max(40,Math.abs(target.x-s.x)))):0;
  const spread=strong&&s.hero==='vesper'?[-.18,0,.18]:[0];
  for(const offset of spread)s.bolts.push({x:s.x+19*d,y:origin,vx:d*640,vy:640*(aim+offset),life:1.25,
    power:strong?4:1,large:strong,color:role.color});
  if(typeof attackVoice==='function')attackVoice(s.hero,role.slot);
}
function advanceSurvival(s,keys,dt){
  if(s.state!=='playing')return;
  s.age+=dt;s.wave=1+Math.floor(s.age/23);
  for(const k of ['fire','special','shield','hurt','pose'])s[k]=Math.max(0,s[k]-dt);
  const axis=Number(keys.has('right'))-Number(keys.has('left'));
  s.x=Math.max(20,s.x+axis*290*dt);s.travel=Math.max(s.travel,s.x-200);
  if(axis){s.facing=axis;s.step+=dt;}
  if(keys.has('jumpTap')&&s.grounded){s.vy=-540;s.grounded=false;}
  keys.delete('jumpTap');
  const oldY=s.y;s.vy+=1450*dt;s.y+=s.vy*dt;s.grounded=false;
  if(s.vy>=0){
    const i=Math.floor((s.x-430)/560);
    const p=i>=0?survivalPlatform(i):null;
    const surface=p&&s.x>=p.x-6&&s.x<=p.x+p.w+6&&oldY<=p.y+1&&s.y>=p.y?p.y:survivalGround;
    if(s.y>=surface){s.y=surface;s.vy=0;s.grounded=true;}
  }
  s.camera=Math.max(0,s.x-s.view*.35);
  if(keys.has('fire'))survivalShoot(s,false);
  if(keys.has('spellTap'))survivalShoot(s,true);
  keys.delete('spellTap');
  s.spawn-=dt;
  if(s.spawn<=0){if(s.enemies.length<18)spawnSurvivalFoe(s);s.spawn=Math.max(.48,2.05-s.wave*.12);}
  for(const e of s.enemies){
    const side=Math.sign(s.x-e.x),gap=Math.abs(s.x-e.x);
    if(e.kind==='jackal'||gap>245)e.x+=side*e.speed*dt;
    if(e.kind==='wisp'){
      e.y=survivalGround-52+Math.sin(s.age*3+e.phase)*22;
      e.shot-=dt;
      if(e.shot<0&&gap<520){
        const dx=s.x-e.x,dy=s.y-35-(e.y-22),len=Math.max(1,Math.hypot(dx,dy));
        s.enemyBolts.push({x:e.x,y:e.y-22,vx:dx/len*220,vy:dy/len*220,life:3.6});
        e.shot=2.6;
      }
    }
    if(gap<27&&Math.abs(s.y-e.y)<47)survivalHit(s);
  }
  for(const b of s.enemyBolts){
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    if(Math.abs(b.x-s.x)<17&&Math.abs(b.y-(s.y-32))<27){b.life=0;survivalHit(s);}
  }
  for(const b of s.bolts){
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    const e=s.enemies.find(foe=>foe.hp>0&&Math.abs(foe.x-b.x)<(b.large?32:24)&&Math.abs(foe.y-24-b.y)<33);
    if(!e)continue;
    if(b.large){
      const radius=s.hero==='mika'?110:62;
      for(const foe of s.enemies)if(Math.hypot(foe.x-e.x,foe.y-e.y)<radius)foe.hp-=b.power;
    }else e.hp--;
    b.life=0;s.bursts.push({x:e.x,y:e.y-26,life:.22,color:b.color});
  }
  s.kills+=s.enemies.filter(e=>e.hp<=0).length;
  s.enemies=s.enemies.filter(e=>e.hp>0&&Math.abs(e.x-s.x)<s.view+420);
  s.bolts=s.bolts.filter(b=>b.life>0);
  s.enemyBolts=s.enemyBolts.filter(b=>b.life>0);
  s.bursts=s.bursts.filter(b=>(b.life-=dt)>0);
}
function survivalLandscape(c,s){
  const w=s.view,h=500,sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#1a1d3a');sky.addColorStop(.65,'#755274');sky.addColorStop(1,'#d4947e');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  c.fillStyle='#f6dcc4';c.beginPath();c.arc(w*.76-s.camera*.012%100,95,36,0,Math.PI*2);c.fill();
  for(let layer=0;layer<3;layer++){
    const offset=s.camera*(.12+layer*.13),stride=140-layer*26,base=333+layer*28;
    c.fillStyle=['#494064','#3b4057','#303e49'][layer];
    c.beginPath();c.moveTo(0,h);
    for(let i=Math.floor(offset/stride)-1;i<=Math.ceil((w+offset)/stride)+1;i++){
      c.lineTo(i*stride-offset,base-28-42*Math.cos(i*.83+layer)-24*Math.sin(i*1.91));
    }
    c.lineTo(w+stride,h);c.fill();
  }
  for(let i=Math.floor(s.camera*.68/170)-1;i<=(s.camera*.68+w)/170+1;i++){
    const x=i*170-s.camera*.68, key=i%3===0?'relic':'canopy';
    const img=images[key];if(img?.naturalWidth)c.drawImage(img,x,297+(i%3)*10,115,150);
  }
  c.fillStyle='#53634c';c.fillRect(0,survivalGround,w,8);
  c.fillStyle='#343b39';c.fillRect(0,survivalGround+8,w,52);
  for(let i=Math.floor(s.camera/44);i<(s.camera+w)/44+1;i++){
    const x=i*44-s.camera;c.fillStyle=i%2?'#464643':'#4a4a42';c.fillRect(x,survivalGround+14+(i%3)*6,31,7);
  }
  for(let i=Math.max(0,Math.floor((s.camera-640)/560));i<=(s.camera+w)/560;i++){
    const p=survivalPlatform(i),x=p.x-s.camera;
    c.fillStyle='#6b5d63';c.fillRect(x,p.y,p.w,14);c.fillStyle='#b6a479';c.fillRect(x-3,p.y-1,p.w+6,4);
    c.fillStyle='#423940';for(const end of [x+10,x+p.w-18])c.fillRect(end,p.y+14,8,survivalGround-p.y-14);
  }
}
function drawSurvival(c,s,keys){
  survivalLandscape(c,s);
  c.save();c.translate(-s.camera,0);
  for(const e of s.enemies){
    const image=images[e.kind],h=e.kind==='wisp'?51:59;
    if(image?.naturalWidth){c.save();c.translate(e.x,e.y);if(e.x<s.x)c.scale(-1,1);c.drawImage(image,-h/2,-h,h,h);c.restore();}
  }
  const walk=keys.has('left')||keys.has('right'),casting=s.pose>.22;
  const role=survivalHeroes[s.hero];
  c.save();c.translate(s.x,s.y);c.scale(s.facing,1);
  if(s.hurt>0&&Math.floor(s.hurt*13)%2)c.globalAlpha=.45;
  if(s.hero==='charisma'){
    const img=images.charisma;
    const row=casting?7:s.pose>0?4:walk||!s.grounded?1:0;
    const n=row===7?6:row===4?5:row===1?8:6;
    const i=Math.floor(s.age*(row===0?5:10))%n;
    if(img.naturalWidth)c.drawImage(img,i*96,row*104,96,104,-38,-74,77,83);
  }else{
    const img=images['band-'+s.hero],pose=casting?[6,7]:s.pose>0?[4,5]:walk||!s.grounded?[1,2,1,3]:[0];
    if(img?.naturalWidth){const fw=img.naturalWidth/8,h=84,w=h*fw/img.naturalHeight;
      c.drawImage(img,pose[Math.floor(s.age*9)%pose.length]*fw,0,fw,img.naturalHeight,-w/2,-h,w,h);}
    else if(images[s.hero]?.naturalWidth)c.drawImage(images[s.hero],-26,-76,52,76);
  }
  c.restore();
  if(s.shield>0){c.strokeStyle=role.color;c.lineWidth=2;c.beginPath();c.ellipse(s.x,s.y-36,34,49,0,0,Math.PI*2);c.stroke();}
  for(const b of s.bolts){
    c.strokeStyle=b.color;c.lineWidth=b.large?12:5;c.lineCap='round';c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x-b.vx*.018,b.y-b.vy*.018);c.stroke();
  }
  c.fillStyle='#ffab78';for(const b of s.enemyBolts){c.beginPath();c.arc(b.x,b.y,6,0,Math.PI*2);c.fill();}
  for(const b of s.bursts){c.strokeStyle=b.color;c.lineWidth=2;c.beginPath();c.arc(b.x,b.y,8+(.22-b.life)*110,0,Math.PI*2);c.stroke();}
  c.restore();
}
function stopSurvival(){
  const run=survivalRun;if(!run)return;
  survivalRun=null;cancelAnimationFrame(run.frame);
  run.events.abort();run.root.remove();
}
function startSurvival(heroId,onExit){
  stopSurvival();
  const id=survivalHeroes[heroId]?heroId:'charisma',role=survivalHeroes[id];
  const root=document.createElement('section');
  root.className='survival-stage';root.setAttribute('aria-label','Sobrevivência lateral');
  root.innerHTML='<header><div><small>Sobrevivência</small><h2>Passagem dos Vigias</h2></div><div class="survival-menu"><button data-sv="sound">Ativar som</button><button data-sv="pause">Pausar</button><button data-sv="exit">Sair</button></div></header><div class="survival-stats" aria-live="off"></div><div class="survival-field"><canvas tabindex="0" aria-label="Arena lateral"></canvas><div class="survival-cover" hidden><div><h3></h3><p></p><button data-sv="again">Continuar</button></div></div></div><footer><div class="survival-pad"><button data-hold="left" aria-label="Andar para esquerda">◀</button><button data-hold="right" aria-label="Andar para direita">▶</button></div><p>← → mover · ↑ pular · F disparar · X magia</p><div class="survival-pad"><button data-hold="jump">Pular</button><button data-hold="fire">Disparar</button><button data-hold="spell">Magia</button></div></footer>';
  (document.fullscreenElement||document.querySelector('main')||document.body).append(root);
  const field=root.querySelector('canvas'),c=field.getContext('2d'),cover=root.querySelector('.survival-cover');
  const byAction=id=>root.querySelector('[data-sv="'+id+'"]');
  const run={root,events:new AbortController(),frame:0};
  survivalRun=run;
  let s=newSurvivalState(id),held=new Map(),keys=new Set(),last=performance.now(),lastHud='';
  const event=(el,name,cb,extra={})=>el.addEventListener(name,cb,{...extra,signal:run.events.signal});
  const enter=(source,k)=>{
    if(s.state!=='playing'||held.has(source))return;
    held.set(source,k);keys.add(k);if(k==='jump'||k==='spell')keys.add(k+'Tap');
  };
  const leave=source=>{const k=held.get(source);held.delete(source);if(![...held.values()].includes(k))keys.delete(k);};
  function overlay(){
    cover.hidden=s.state==='playing';byAction('pause').disabled=s.state==='ended';
    byAction('pause').textContent=s.state==='paused'?'Continuar':'Pausar';
    if(!cover.hidden){
      cover.querySelector('h3').textContent=s.state==='ended'?'Expedição encerrada':'Jogo pausado';
      cover.querySelector('p').textContent=s.state==='ended'?s.kills+' inimigos derrotados em '+Math.floor(s.age)+' segundos.':'';
      byAction('again').textContent=s.state==='ended'?'Jogar de novo':'Continuar';held.clear();keys.clear();
    }
  }
  const pause=()=>{if(s.state==='ended')return;s.state=s.state==='paused'?'playing':'paused';overlay();};
  const exit=()=>{stopSurvival();if(onExit)onExit();else if(typeof showJourneyMenu==='function')showJourneyMenu();};
  event(byAction('pause'),'click',pause);event(byAction('exit'),'click',exit);
  event(byAction('again'),'click',()=>{if(s.state==='ended')s=newSurvivalState(id);else s.state='playing';overlay();field.focus();});
  event(byAction('sound'),'click',async()=>{await toggleAudio();});
  const mapping={a:'left',arrowleft:'left',d:'right',arrowright:'right',w:'jump',arrowup:'jump',' ':'jump',f:'fire',z:'fire',x:'spell'};
  event(window,'keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const k=e.key.toLowerCase(),cmd=mapping[k];
    if(k==='escape'||k==='p'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)pause();return;}
    if(!cmd)return;
    if(k===' '&&e.target?.tagName==='BUTTON')return;
    e.preventDefault();e.stopImmediatePropagation();enter('key-'+k,cmd);
  },{capture:true});
  event(window,'keyup',e=>{const k=e.key.toLowerCase();if(mapping[k]){e.stopImmediatePropagation();leave('key-'+k);}},{capture:true});
  for(const button of root.querySelectorAll('[data-hold]')){
    event(button,'pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);enter(e.pointerId,button.dataset.hold);});
    for(const type of ['pointerup','pointercancel','lostpointercapture'])event(button,type,e=>leave(e.pointerId));
  }
  const suspend=()=>{if(s.state==='playing')pause();};event(window,'blur',suspend);
  event(document,'visibilitychange',()=>{if(document.hidden)suspend();});
  function frame(now){
    if(survivalRun!==run)return;
    const rect=field.getBoundingClientRect();
    s.view=Math.min(1170,Math.max(730,500*rect.width/Math.max(1,rect.height)));
    const w=Math.round(s.view);
    if(field.width!==w||field.height!==500){field.width=w;field.height=500;}
    const dt=Math.max(0,Math.min((now-last)/1000,.08));last=now;
    // Short integration steps prevent tunnelling through thin platforms or fast targets.
    for(let left=dt;left>.00001;left-=1/60)advanceSurvival(s,keys,Math.min(left,1/60));
    if(s.state==='ended'&&cover.hidden)overlay();
    drawSurvival(c,s,keys);
    const hud=role.name+'   ·   Vida '+s.life+'/7   ·   Onda '+s.wave+'   ·   Abates '+s.kills+'   ·   '+Math.floor(s.age)+' s   ·   '+role.spell+(s.special>0?' ('+Math.ceil(s.special)+' s)':' ✓');
    if(hud!==lastHud){root.querySelector('.survival-stats').textContent=hud;lastHud=hud;}
    byAction('sound').textContent=soundOn?'Silenciar':'Ativar som';
    run.frame=requestAnimationFrame(frame);
  }
  field.focus();run.frame=requestAnimationFrame(frame);
}
