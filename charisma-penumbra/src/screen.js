const fullscreenButton = $('fullscreen');
const gameShell = document.querySelector('main');
const fieldPanel = gameShell.querySelector('.panel');
const fieldViewport = gameShell.querySelector('.viewport');
const compactScreen = matchMedia('(pointer: coarse), (max-width: 720px), (max-height: 600px) and (orientation: landscape)');
fieldPanel.id = 'field-journal';
function fieldButton(label, id) {
  const node = document.createElement('button');
  node.type = 'button';
  node.textContent = label;
  if (id) node.id = id;
  return node;
}
const journalToggle = fieldButton('Diário', 'journal-toggle');
journalToggle.setAttribute('aria-controls',fieldPanel.id);
journalToggle.setAttribute('aria-expanded','false');
fullscreenButton.after(journalToggle);
const closeJournal = fieldButton('Voltar ao mapa','close-journal');
fieldPanel.prepend(closeJournal);
function setJournal(open) {
  if(open) inputs.clear();
  gameShell.classList.toggle('journal-open',open);
  journalToggle.setAttribute('aria-expanded',String(open));
  if(open) closeJournal.focus(); else journalToggle.focus();
}
journalToggle.onclick = () => setJournal(!gameShell.classList.contains('journal-open'));
closeJournal.onclick = () => setJournal(false);

const viewSelect = document.createElement('select');
for(const [value,label] of [['auto','Automático'],['wide','16:9'],['cinema','21:9']]) {
  const opt = document.createElement('option');
  opt.value=value;opt.textContent=label;viewSelect.append(opt);
}
const chooseView = document.createElement('label');
chooseView.className = 'field-view-option';
chooseView.textContent='Formato da câmera';
chooseView.append(viewSelect);
fieldPanel.append(chooseView);
viewSelect.onchange=()=>{gameShell.dataset.view=viewSelect.value;};
const rotateNote=document.createElement('span');
rotateNote.id='rotate-note';
rotateNote.setAttribute('role','status');
fieldViewport.append(rotateNote);
let rotateTimeout;
function screenChanged() {
  const expanded = !!document.fullscreenElement || gameShell.classList.contains('expanded');
  const portrait=compactScreen.matches && matchMedia('(orientation: portrait)').matches;
  fullscreenButton.textContent = expanded ? 'Sair da tela cheia' : portrait ? 'Jogar deitado' : 'Tela cheia';
  fullscreenButton.setAttribute('aria-pressed',String(expanded));
}
fullscreenButton.addEventListener('click', async () => {
  if(document.fullscreenElement) await document.exitFullscreen();
  else if(gameShell.classList.contains('expanded')) gameShell.classList.remove('expanded');
  else {
    try { await gameShell.requestFullscreen(); }
    catch { gameShell.classList.add('expanded'); }
    if(compactScreen.matches && matchMedia('(orientation: portrait)').matches) {
      try { await screen.orientation.lock('landscape'); }
      catch {
        rotateNote.textContent='Gire o aparelho para jogar deitado.';
        clearTimeout(rotateTimeout);
        rotateTimeout=setTimeout(()=>{rotateNote.textContent='';},4000);
      }
    }
  }
  screenChanged();
  canvas.focus({preventScroll:true});
});
document.addEventListener('fullscreenchange',screenChanged);
window.addEventListener('resize',screenChanged);
screenChanged();
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && gameShell.classList.contains('journal-open')) {
    event.stopPropagation();setJournal(false);
  } else if(event.key==='Escape' && gameShell.classList.contains('expanded')){
    gameShell.classList.remove('expanded');screenChanged();
  }
},true);

// Pointer capture keeps the left thumb steering while the right thumb casts.
const pad=document.createElement('div');
pad.id='field-pad';pad.setAttribute('role','group');pad.setAttribute('aria-label','Controles do mapa');
const stick=document.createElement('div');
stick.className='field-stick';stick.setAttribute('aria-label','Direcional virtual');
const thumb=document.createElement('span');stick.append(thumb);
const buttons=document.createElement('div');buttons.className='field-buttons';
for(const [name,label,title] of [['interact','E','Interagir'],['spell','✦','Conjurar'],['guard','B','Defender'],['swing','A','Atacar']]){
  const button=fieldButton(label);button.dataset.command=name;
  button.setAttribute('aria-label',title);button.title=title;
  button.onpointerdown=event=>{
    if(event.button!==0)return;
    event.preventDefault();action(name);
  };
  button.onclick=event=>{if(event.detail===0)action(name);};
  buttons.append(button);
}
const quickbar = document.createElement('div');
quickbar.className='field-quickbar';
for(const [label,run] of [
  ['Trocar',()=>cycleMember('leader')], ['Apoio',()=>callSupport()],
  ['Visão',()=>action('vision')], ['Coro',()=>teamCombo()]
]){
  const button=fieldButton(label);
  button.onclick=run;
  quickbar.append(button);
}
pad.append(stick,buttons,quickbar);fieldViewport.append(pad);
let touchPointer=null;
const touchHeld=new Set();
function clearStick(){
  for(const direction of touchHeld) inputs.delete(direction);
  touchHeld.clear();
  thumb.style.transform='translate(-50%, -50%)';
}
function trackStick(e){
  const b=stick.getBoundingClientRect(),radius=b.width/2;
  if(!radius)return;
  const x=(e.clientX-b.left-radius)/radius,y=(e.clientY-b.top-radius)/radius;
  const m=Math.hypot(x,y),scale=Math.min(m,1)*radius*.52;
  clearStick();
  if(m<.13)return;
  const nx=x/m,ny=y/m;
  if(Math.abs(nx)>.38) touchHeld.add(nx<0?'left':'right');
  if(Math.abs(ny)>.38) touchHeld.add(ny<0?'up':'down');
  for(const d of touchHeld) inputs.add(d);
  thumb.style.transform='translate(calc(-50% + '+(nx*scale)+'px), calc(-50% + '+(ny*scale)+'px))';
}
stick.onpointerdown=e=>{
  if(touchPointer!==null||e.button!==0)return;
  e.preventDefault();touchPointer=e.pointerId;
  try { stick.setPointerCapture(e.pointerId); } catch { /* A disconnected controller can lose its pointer. */ }
  trackStick(e);
};
stick.onpointermove=e=>{if(e.pointerId===touchPointer)trackStick(e);};
function releaseStick(e){
  if(!e||e.pointerId===touchPointer){touchPointer=null;clearStick();}
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,releaseStick);
window.addEventListener('blur',()=>releaseStick());
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseStick();});
new MutationObserver(()=>{
  const blocked=!!gameShell.querySelector('.viewport .overlay:not([hidden]), dialog[open]');
  gameShell.classList.toggle('field-blocked',blocked);
  if(blocked)releaseStick();
}).observe(gameShell,{attributes:true,subtree:true,attributeFilter:['hidden','open']});

// Keep the controlled character in frame while cropping the map to the display's aspect ratio.
let lastFieldFocus='';
function followFieldCamera(){
  if(compactScreen.matches && typeof player!=='undefined' && player && !document.hidden) {
    const b=canvas.getBoundingClientRect();
    if(b.width && b.height){
      const scale=Math.max(b.width/WIDTH,b.height/HEIGHT);
      const overflowX=WIDTH*scale-b.width,overflowY=HEIGHT*scale-b.height;
      const focus=(offset,overflow,size)=>overflow<1?50:Math.round(Math.max(0,Math.min(1,(offset*scale-size/2)/overflow))*1000)/10;
      const pos=focus(player.x,overflowX,b.width)+'% '+focus(player.y-20,overflowY,b.height)+'%';
      if(pos!==lastFieldFocus){canvas.style.objectPosition=pos;lastFieldFocus=pos;}
    }
  }
  requestAnimationFrame(followFieldCamera);
}
requestAnimationFrame(followFieldCamera);
