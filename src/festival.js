const cueNames=['Pulso','Voz','Acorde'];
const score=[[0,2,1],[1,0,2,1],[2,1,0,2,0]];
const noteButtons=[...document.querySelectorAll('[data-note]')];
let audioContext, audioMaster, soundtrack, soundOn=false, pendingAudio=false, beat=0, lastStep=0;
const melody=[69,72,76,74,72,69,null,67,65,69,72,74,76,72,67,null];
const harmony=[45,41,48,43];

function pitch(note){return 440*2**((note-69)/12);}
function tone(note,duration=.16,strength=.075,type='sine',delay=0,sweep=0){
  if(!soundOn||audioContext?.state!=='running')return;
  const time=audioContext.currentTime+delay;
  const voice=audioContext.createOscillator();
  const swell=audioContext.createGain();
  voice.type=type;
  voice.frequency.setValueAtTime(pitch(note),time);
  if(sweep)voice.frequency.exponentialRampToValueAtTime(pitch(note+sweep),time+duration);
  swell.gain.setValueAtTime(.0001,time);
  swell.gain.exponentialRampToValueAtTime(strength,time+.018);
  swell.gain.exponentialRampToValueAtTime(.0001,time+duration);
  voice.connect(swell);swell.connect(audioMaster);
  voice.start(time);voice.stop(time+duration+.012);
}
function soundEffect(name){
  if(name==='claw')tone(47,.18,.085,'triangle',0,-17);
  else if(name==='guard'){tone(57,.29,.11,'sine');tone(76,.22,.036,'triangle',.055);}
  else if(name==='spell'){tone(43,.27,.09,'triangle',0,24);tone(76,.17,.05,'sine',.08);}
  else if(name==='wisdom'){tone(71,.19,.053,'sine');tone(78,.28,.048,'triangle',.085);}
  else if(name==='hit')tone(43,.11,.092,'triangle',0,-9);
  else if(name==='collect'){tone(72,.15,.067,'sine');tone(81,.19,.056,'sine',.075);}
  else if(name==='victory')[69,72,76,81].forEach((n,i)=>tone(n,.38,.055,'triangle',i*.12));
}
function stepCue(){
  if(!soundOn||tick-lastStep<(current==='forest' ? .27 : .32))return;
  lastStep=tick;
  tone(current==='ruins'?39:33,.085,.035,'triangle',0,-5);
}
function musicBeat(){
  if(festival||document.hidden)return;
  const note=melody[beat];
  if(note!==null)tone(note,.30,.036,'triangle');
  if(beat%4===0)tone(harmony[beat/4],.52,.056,'sine');
  if(beat%4===2)tone(33,.12,.030,'sine',0,-8);
  beat=(beat+1)%melody.length;
}
async function toggleAudio(){
  if(pendingAudio)return;
  if(soundOn){
    soundOn=false;clearInterval(soundtrack);stopCombatVoices();
    audioMaster.gain.setValueAtTime(.0001,audioContext.currentTime);
    $('audio').textContent='Ativar som';$('audio').setAttribute('aria-pressed','false');
    return;
  }
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio){notify('O navegador está sem suporte ao áudio do jogo.');return;}
  pendingAudio=true;
  try{
    if(!audioContext){
      audioContext=new Audio();
      audioMaster=audioContext.createGain();audioMaster.connect(audioContext.destination);
    }
    await audioContext.resume();
    audioMaster.gain.setValueAtTime(.72,audioContext.currentTime);
    soundOn=true;primeCombatVoices();musicBeat();soundtrack=setInterval(musicBeat,310);
    $('audio').textContent='Silenciar';$('audio').setAttribute('aria-pressed','true');
  }catch{notify('Não foi possível ativar o som neste navegador.');}
  finally{pendingAudio=false;}
}
function playNote(note){
  if(note===0){tone(42,.17,.12,'triangle',0,-6);tone(54,.13,.03);}
  if(note===1){tone(69,.28,.095,'sine');tone(81,.19,.025,'sine');}
  if(note===2){for(const n of [62,65,72])tone(n,.28,.05,'triangle');}
}

function talkFestival(npc){
  if(npc.id==='lua'){
    if(progress.music===0){
      say('Hanni · microfone de maré',[
        'Charisma, escuta meu retorno. Eu cantei uma nota e o poço me devolveu duas. A segunda veio da floresta.',
        'Hyein gravou o eco. Encontre ela aqui na praça e reproduza as três frases. Se o sino responder, já sabemos qual trilha seguir.'
      ],()=>{progress.music=1;save();notify('Festival dos Ecos: procure Hyein na praça.');});
    }else{
      say('Hanni · microfone de maré',[progress.music===2?'Ouvi seu uivo mesmo lá do fundo do palco. Quando ouvir meu sino na floresta, pode continuar lutando. É minha cura chegando.':'Hyein toca primeiro. Escute cada frase e responda na mesma ordem.']);
    }
    return;
  }
  if(npc.id==='mika'){say('Minji · tambor de brasa',['Bate a mão aqui no couro. Sentiu o segundo pulso? É o mesmo intervalo entre os passos do Veado de Vidro. Eu consigo pegar ele na virada.']);return;}
  if(npc.id==='iris'){say('Haerin · teclado de runas',['A pedra perto da ponte tem três encaixes gastos. Tragam os selos até o arco. Quero ouvir a nota que alguém tentou apagar.']);return;}
  if(progress.music===0){say('Hyein · arco de eco',['Meu fone pegou um som vindo do poço. Hanni está com o outro lado da gravação. Fale com ela.']);return;}
  speakChallenge();
}
function speakChallenge(){
  const line=progress.music===2?'Agora até a praça sabe o refrão. Quer tocar mais uma vez?':'Vou tocar o que gravei. Responde com Pulso, Voz e Acorde. Na terceira frase, presta atenção no sino.';
  say('Hyein · arco de eco',[line],openFestival);
}
function festivalCue(message){$('festival-cue').textContent=message;}
function flashNote(which){
  for(const [index,button] of noteButtons.entries())button.setAttribute('aria-pressed',String(index===which));
}
function openFestival(){
  festival={round:0,index:0,phase:'ready',timers:[]};
  inputs.clear();$('festival').hidden=false;
  $('festival-start').disabled=false;
  $('festival-start').textContent='Começar rodada';
  $('festival-start').focus();
  festivalCue('Três rodadas. Observe os botões acesos ou ative o som para ouvir cada nota.');
}
function later(run,delay){
  const state=festival;
  state.timers.push(setTimeout(()=>{if(festival===state)run();},delay));
}
function closeFestival(){
  if(!festival)return;
  for(const timer of festival.timers)clearTimeout(timer);
  festival=undefined;$('festival').hidden=true;flashNote(-1);
  canvas.focus({preventScroll:true});
}
function roundStart(){
  if(!festival||festival.phase!=='ready')return;
  festival.phase='demo';festival.index=0;
  $('festival-start').disabled=true;
  const notes=score[festival.round];
  notes.forEach((note,index)=>{
    later(()=>{flashNote(note);playNote(note);festivalCue('Rodada '+(festival.round+1)+' de 3. Ouça ou observe: '+cueNames[note]+'.');},220+index*560);
    later(()=>flashNote(-1),540+index*560);
  });
  later(()=>{
    festival.phase='answer';festivalCue('Sua vez. Repita '+notes.length+' notas com 1, 2 e 3 ou use os botões.');
    if(noteButtons.length)noteButtons[0].focus();
  },240+notes.length*560);
}
function festivalNote(note){
  if(festival?.phase!=='answer')return;
  playNote(note);
  const notes=score[festival.round];
  if(note!==notes[festival.index]){
    festival.phase='ready';
    festivalCue('Quase. Ouça ou veja essa rodada outra vez.');
    $('festival-start').disabled=false;
    $('festival-start').textContent='Repetir rodada';
    return;
  }
  festival.index++;
  if(festival.index<notes.length){festivalCue('Certo! '+festival.index+' de '+notes.length+' notas.');return;}
  festival.round++;
  if(festival.round<score.length){
    festival.phase='ready';
    festivalCue('Boa! Próxima rodada: '+(festival.round+1)+' de 3.');
    $('festival-start').disabled=false;
    $('festival-start').textContent='Próxima rodada';
    return;
  }
  closeFestival();
  const first=progress.music!==2;
  if(first){progress.music=2;grant(25);save();}
  soundEffect('victory');
  say('Hyein · arco de eco',[
    'Ouviram? No fim do refrão, o sino respondeu do outro lado da mata. Minji, pega as baquetas.',
    'Essa é para as duas meninas que ensinaram o Charisma a gostar de música. No próximo refrão, a parte do uivo é de vocês!'
  ],()=>notify(first?'Festival dos Ecos concluído. Você recebeu 25 XP.':'O show voltou a iluminar a praça.'));
}

function drawStage(){
  const light=progress.music===2;
  ctx.fillStyle=light?'#583c64':'#44334e';ctx.fillRect(389,478,247,96);
  line(389,574,636,574,'#d5a5b8',3);
  line(396,480,629,480,'#a479a6',2);
  for(let i=0;i<6;i++){
    const x=398+i*46;
    const shade=light||festival?'#e6b7f6':'#9972a6';
    circle(x,580,4+(light?Math.sin(tick*5+i):0),shade);
  }
  text('PRAÇA DOS ECOS',503,591,12,'#efc4eb');
}

$('audio').onclick=toggleAudio;
$('festival-start').onclick=roundStart;
$('festival-exit').onclick=closeFestival;
for(const button of noteButtons)button.onclick=()=>festivalNote(Number(button.dataset.note));
