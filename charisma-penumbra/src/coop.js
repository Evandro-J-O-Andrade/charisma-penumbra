// Two browsers share the authoritative arena. The campaign and the offline side-scroller keep separate saves.
let coopSession=null;
function coopModeActive(){return coopSession!==null;}
function openCoop(){
  if(coopSession)return;
  if(menu.open)menu.close();
  const panel=document.createElement('dialog');panel.id='coop-arena';
  panel.innerHTML='<div class="coop-header"><h2>Vigília a dois</h2><button data-exit>Sair</button></div><p data-status role="status"></p><div data-lobby><p>Protejam a clareira até derrotar 15 feras. O parceiro entra pelo mesmo endereço do jogo.</p><button data-create>Criar sala</button> <label>Código <input data-code maxlength="6" autocapitalize="characters" spellcheck="false"></label> <button data-join>Entrar</button></div><div data-offline hidden><p>Abra a versão hospedada do jogo nos dois aparelhos. Para jogar no Wi-Fi, inicie o servidor incluído no projeto.</p><form><label>Endereço do servidor <input data-url type="url" placeholder="https://seu-jogo.onrender.com" required></label> <button>Abrir jogo</button></form></div><canvas data-board width="960" height="385" aria-label="Arena cooperativa"></canvas><div class="coop-actions" data-controls hidden><button data-control="left" aria-label="Esquerda">◀</button><button data-control="right" aria-label="Direita">▶</button><button data-control="jump">Saltar</button><button data-control="shoot">Atirar</button><button data-again hidden>Revanche</button></div><small>← → ou A/D para andar · ↑ ou W para saltar · Espaço para atirar</small>';
  document.querySelector('main').append(panel);
  const el=selector=>panel.querySelector(selector),status=el('[data-status]'),board=el('canvas'),ink=board.getContext('2d');
  const s=coopSession={panel,closed:false,session:null,seq:0,keys:new Set(),touch:new Map(),jump:false,frame:null,timer:null,
    controller:new AbortController(),sendBusy:false,statusLast:'',dirty:false};
  const service=location.protocol==='http:'||location.protocol==='https:';
  const msg=t=>{if(t!==status.textContent)status.textContent=t;};
  const heroes={charisma:'Charisma',lua:'Hanni',mika:'Minji',iris:'Haerin',vesper:'Hyein',danielle:'Danielle'};
  const colors=['#f4be73','#78e3ce'];
  function paint(snapshot){
    const g=ink.createLinearGradient(0,0,0,385);g.addColorStop(0,'#1d2443');g.addColorStop(1,'#444b56');ink.fillStyle=g;ink.fillRect(0,0,960,385);
    ink.fillStyle='#e9d99c';ink.beginPath();ink.arc(740,70,31,0,Math.PI*2);ink.fill();
    for(let i=0;i<22;i++){const x=i*47,h=92+(i*41)%95;ink.fillStyle=i%2?'#2b3d45':'#33474d';ink.beginPath();ink.moveTo(x-45,290);ink.lineTo(x+7,h);ink.lineTo(x+79,295);ink.fill();}
    ink.fillStyle='#344941';ink.fillRect(0,326,960,59);ink.fillStyle='#759169';ink.fillRect(0,327,960,5);
    if(!snapshot)return;
    for(const [x,hp] of snapshot.enemies){
      const im=images.jackal;if(im?.naturalWidth)ink.drawImage(im,x-31,272,62,60);
      ink.fillStyle='#e6a793';ink.fillRect(x-16,272,10*hp,3);
    }
    for(const [x,y,slot] of snapshot.shots){ink.fillStyle=colors[slot-1];ink.beginPath();ink.ellipse(x,y,10,3,0,0,Math.PI*2);ink.fill();}
    for(const p of snapshot.players){
      ink.save();ink.translate(p.x,p.y);if(p.face<0)ink.scale(-1,1);ink.globalAlpha=p.hp?(p.hit?.62:1):.35;
      const im=images['band-'+p.hero]||images[p.hero];
      if(im?.naturalWidth){
        if(p.hero==='charisma'){const f=p.move?Math.floor(snapshot.clock*10)%8:0;ink.drawImage(im,96*f,p.move?104:0,96,104,-33,-71,66,74);}
        else if(images['band-'+p.hero]){const w=im.naturalWidth/8,h=im.naturalHeight;const frame=p.move?1+Math.floor(snapshot.clock*8)%3:0;ink.drawImage(im,w*frame,0,w,h,-38,-77,76,78);}
        else ink.drawImage(im,-28,-75,56,75);
      }
      ink.restore();ink.textAlign='center';ink.font='bold 14px system-ui';ink.fillStyle=colors[p.slot-1];ink.fillText(heroes[p.hero]+' · '+p.hp+' PV',p.x,p.y-84);
    }
    ink.textAlign='left';ink.font='bold 18px system-ui';ink.fillStyle='#fff1d8';ink.fillText('Feras '+snapshot.kills+'/15',16,27);
  }
  const request=async(path,body,opts={})=>{
    const headers={'Content-Type':'application/json'};
    if(s.session)headers.Authorization='Bearer '+s.session.token;
    const res=await fetch(path,{method:'POST',headers,body:JSON.stringify(body),signal:s.controller.signal,...opts});
    let out;try{out=await res.json();}catch{throw Error('Este endereço não está executando o servidor cooperativo.');}
    if(!res.ok)throw Error(out.error||'Servidor indisponível.');return out;
  };
  const path=action=>'/coop/rooms/'+s.session.code+'/'+action;
  function handleFrame(frame){
    s.frame=frame;paint(frame);let message='Sala '+s.session.code+' · Você é J'+s.session.slot+'. ';
    if(frame.status==='waiting')message+='Compartilhe o código. Aguardando o parceiro.';
    else if(frame.status==='lost')message+='A clareira caiu.';
    else if(frame.status==='won')message+='Clareira protegida!';
    else if(frame.paused)message+='O parceiro está reconectando.';
    else message+='Defendam a clareira juntos.';
    msg(message);el('[data-again]').hidden=!['lost','won'].includes(frame.status);
  }
  async function stream(){
    while(!s.closed){
      try{
        const resp=await fetch(path('events'),{headers:{Authorization:'Bearer '+s.session.token},signal:s.controller.signal});
        if(resp.status===403||resp.status===404){msg('A sala expirou. Saia e crie outra.');return;}
        if(!resp.ok||!resp.body)throw Error('stream');
        const streamReader=resp.body.getReader(),decoder=new TextDecoder();let pending='';
        while(!s.closed){const {done,value}=await streamReader.read();if(done)break;pending+=decoder.decode(value,{stream:true});let idx;
          while((idx=pending.indexOf('\n\n'))>=0){const event=pending.slice(0,idx);pending=pending.slice(idx+2);if(event.startsWith('data: '))handleFrame(JSON.parse(event.slice(6)));}
        }
      }catch{/* recover after a transient connection loss */}
      if(!s.closed){msg('Reconectando à sala '+s.session.code+'…');await new Promise(resolve=>setTimeout(resolve,900));}
    }
  }
  function inputState(action){return s.keys.has(action)||[...s.touch.values()].includes(action);}
  async function send(){
    if(s.closed||!s.session||s.sendBusy)return;
    const moving=Number(inputState('right'))-Number(inputState('left')),shoot=inputState('shoot');
    if(!moving&&!shoot&&!s.jump&&!s.dirty)return;
    const jump=s.jump;s.jump=false;s.dirty=false;s.sendBusy=true;
    try{await request(path('input'),{seq:++s.seq,move:moving,shoot,jump});}catch{}finally{s.sendBusy=false;}
  }
  async function enter(code){
    const create=el('[data-create]'),join=el('[data-join]');if(create.disabled)return;
    if(code!==null&&!/^[A-Z2-9]{6}$/.test(code)){msg('Digite o código de seis caracteres.');return;}
    create.disabled=join.disabled=true;msg('Conectando…');
    try{
      s.session=await request(code===null?'/coop/rooms':'/coop/rooms/'+code+'/join',{hero:menuHero});
      if(s.closed)return;
      el('[data-lobby]').hidden=true;el('[data-controls]').hidden=false;s.timer=setInterval(send,100);stream();
    }catch(e){if(!s.closed)msg(e.message);}
    finally{create.disabled=join.disabled=false;}
  }
  const mapped={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'jump',w:'jump',' ':'shoot'};
  function key(e){if(!s.session||!mapped[e.key])return;e.preventDefault();e.stopImmediatePropagation();const action=mapped[e.key];
    if(e.type==='keydown'){s.keys.add(action);if(!e.repeat&&action==='jump')s.jump=true;}else s.keys.delete(action);s.dirty=true;send();}
  for(const b of panel.querySelectorAll('[data-control]')){
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);s.touch.set(e.pointerId,b.dataset.control);if(b.dataset.control==='jump')s.jump=true;s.dirty=true;send();};
    b.onlostpointercapture=e=>{s.touch.delete(e.pointerId);s.dirty=true;send();};
  }
  function blur(){s.keys.clear();s.touch.clear();s.jump=false;s.dirty=true;send();}
  function end(){
    if(s.closed)return;s.closed=true;clearInterval(s.timer);
    if(s.session)fetch(path('leave'),{method:'POST',headers:{Authorization:'Bearer '+s.session.token,'Content-Type':'application/json'},body:'{}',keepalive:true}).catch(()=>{});
    s.controller.abort();removeEventListener('keydown',key,true);removeEventListener('keyup',key,true);removeEventListener('blur',blur);panel.close();panel.remove();coopSession=null;showJourneyMenu();
  }
  el('[data-exit]').onclick=end;panel.oncancel=e=>{e.preventDefault();end();};
  el('[data-create]').onclick=()=>enter(null);el('[data-join]').onclick=()=>enter(el('[data-code]').value.trim().toUpperCase());
  el('[data-again]').onclick=()=>request(path('restart'),{}).catch(e=>msg(e.message));
  el('form').onsubmit=e=>{e.preventDefault();let u;try{u=new URL(el('[data-url]').value);}catch{return;}
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password){msg('Use um endereço HTTP ou HTTPS válido.');return;}location.assign(u.origin+'/');};
  el('[data-lobby]').hidden=!service;el('[data-offline]').hidden=service;
  addEventListener('keydown',key,true);addEventListener('keyup',key,true);addEventListener('blur',blur);panel.showModal();paint(null);
}
