import {createServer} from 'node:http';
import {randomBytes, randomInt} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const rooms=new Map(), width=960, ground=330, dt=.05;
const heroes=['charisma','lua','mika','iris','vesper','danielle'];
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeCode(){
  let code;
  do {code=Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('');} while(rooms.has(code));
  return code;
}
function player(slot,hero){
  return {slot,hero:heroes.includes(hero)?hero:'charisma',x:slot===1?389:560,y:ground,vy:0,face:slot===1?1:-1,hp:6,immune:0,fire:0,move:0,shoot:false,jump:false,
    seq:-1,lastInput:0,token:randomBytes(24).toString('hex'),stream:null};
}
function stopInput(p){p.move=0;p.shoot=false;p.jump=false;}
function resetRoom(r){
  r.status='playing';r.clock=0;r.kills=0;r.spawn=.5;r.shots=[];r.enemies=[];r.serial=0;
  for(const p of r.players){p.hp=6;p.x=p.slot===1?389:560;p.y=ground;p.vy=0;p.immune=0;p.fire=0;stopInput(p);}
}
function step(r){
  if(r.status!=='playing'||r.players.some(p=>!p.stream))return;
  r.clock+=dt;
  const wave=1+Math.min(2,Math.floor(r.kills/5));
  for(const p of r.players){
    if(!p.hp)continue;
    if(Date.now()-p.lastInput>1100)stopInput(p);
    p.x=Math.max(25,Math.min(width-25,p.x+p.move*220*dt));
    if(p.move)p.face=p.move;
    if(p.jump&&p.y===ground)p.vy=-355;
    p.jump=false;p.vy+=850*dt;p.y=Math.min(ground,p.y+p.vy*dt);if(p.y===ground)p.vy=0;
    p.fire=Math.max(0,p.fire-dt);p.immune=Math.max(0,p.immune-dt);
    if(p.shoot&&!p.fire){r.shots.push({x:p.x,y:p.y-23,v:p.face*490,slot:p.slot});p.fire=.26;}
  }
  r.spawn-=dt;
  if(r.spawn<=0&&r.enemies.length<8){
    r.enemies.push({id:++r.serial,x:r.serial%2?935:25,hp:wave<3?2:3});
    r.spawn=2.1-wave*.26;
  }
  for(const e of r.enemies){
    const target=r.players.filter(p=>p.hp).sort((a,b)=>Math.abs(a.x-e.x)-Math.abs(b.x-e.x))[0];
    if(!target)break;
    e.x+=Math.sign(target.x-e.x)*(52+wave*12)*dt;
    for(const p of r.players)if(p.hp&&!p.immune&&Math.abs(p.x-e.x)<27&&p.y>ground-34){p.hp--;p.immune=1.5;}
  }
  for(const shot of r.shots){
    shot.x+=shot.v*dt;
    const hit=r.enemies.find(e=>e.hp&&Math.abs(e.x-shot.x)<25&&shot.y>ground-68);
    if(hit){shot.used=true;hit.hp--;if(!hit.hp)r.kills++;}
  }
  r.enemies=r.enemies.filter(e=>e.hp);
  r.shots=r.shots.filter(s=>!s.used&&s.x>-20&&s.x<width+20);
  if(r.kills>=15)r.status='won';else if(r.players.every(p=>!p.hp))r.status='lost';
}
function snapshot(r){
  return {status:r.status,paused:r.status==='playing'&&r.players.some(p=>!p.stream),code:r.code,kills:r.kills,clock:r.clock,
    players:r.players.map(({slot,hero,x,y,face,hp,immune,move})=>({slot,hero,x:Math.round(x),y:Math.round(y),face,hp,hit:immune>0,move})),
    enemies:r.enemies.map(({x,hp})=>[Math.round(x),hp]),shots:r.shots.map(s=>[Math.round(s.x),Math.round(s.y),s.slot])};
}
const reply=(res,code,obj)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj));};
async function readBody(req){
  if(req.headers['content-type']?.split(';')[0]!=='application/json')throw Error('Envie JSON.');
  let data='';for await(const part of req){data+=part;if(data.length>1200)throw Error('Pedido grande demais.');}
  const parsed=JSON.parse(data||'{}');if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('Pedido inválido.');
  return parsed;
}
function leave(r,p){
  const i=r.players.indexOf(p);if(i<0)return;
  r.players.splice(i,1);p.stream?.end();
  if(!r.players.length){rooms.delete(r.code);return;}
  r.status='waiting';r.enemies=[];r.shots=[];r.kills=0;r.clock=0;
  r.touched=Date.now();
}
export function makeServer(){
  const server=createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,'http://local');
      if(req.method==='GET'&&url.pathname==='/health')return reply(res,200,{ok:true});
      if(req.method==='GET'&&['/','/index.html','/Charisma-Penumbra.html'].includes(url.pathname)){
        const html=await readFile(new URL('../Charisma-Penumbra.html',import.meta.url));
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Referrer-Policy':'no-referrer'});return res.end(html);
      }
      if(req.method==='POST'&&url.pathname==='/coop/rooms'){
        const data=await readBody(req);if(rooms.size>=48)return reply(res,503,{error:'Salas ocupadas. Tente mais tarde.'});
        const code=makeCode(),p=player(1,data.hero);rooms.set(code,{code,players:[p],enemies:[],shots:[],status:'waiting',kills:0,clock:0,touched:Date.now()});
        return reply(res,201,{code,token:p.token,slot:p.slot});
      }
      const match=/^\/coop\/rooms\/([A-Z2-9]{6})\/(join|events|input|leave|restart)$/.exec(url.pathname);
      if(!match)return reply(res,404,{error:'Endereço desconhecido.'});
      const r=rooms.get(match[1]);if(!r)return reply(res,404,{error:'Sala encerrada ou código incorreto.'});
      const action=match[2];
      if(action==='join'&&req.method==='POST'){
        const data=await readBody(req);
        if(r.players.length>=2)return reply(res,409,{error:'Já há duas pessoas nesta sala.'});
        const p=player(r.players[0].slot===1?2:1,data.hero);r.players.push(p);resetRoom(r);r.touched=Date.now();
        return reply(res,200,{code:r.code,token:p.token,slot:p.slot});
      }
      const p=r.players.find(p=>req.headers.authorization==='Bearer '+p.token);
      if(!p)return reply(res,403,{error:'Seu ingresso expirou.'});
      r.touched=Date.now();
      if(req.method==='GET'&&action==='events'){
        p.stream?.end();p.stream=res;
        res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'});
        res.write('data: '+JSON.stringify(snapshot(r))+'\n\n');
        res.on('close',()=>{if(p.stream===res){p.stream=null;p.disconnectedAt=Date.now();stopInput(p);}});
        return;
      }
      if(req.method!=='POST')return reply(res,405,{error:'Método inválido.'});
      const d=await readBody(req);
      if(action==='input'){
        if(Number.isSafeInteger(d.seq)&&d.seq>p.seq){p.seq=d.seq;p.move=[-1,1].includes(d.move)?d.move:0;p.jump=p.jump||d.jump===true;p.shoot=d.shoot===true;p.lastInput=Date.now();}
      }else if(action==='leave')leave(r,p);
      else if(action==='restart'&&['lost','won'].includes(r.status)&&r.players.length===2)resetRoom(r);
      else return reply(res,409,{error:'Comando indisponível.'});
      return reply(res,200,{ok:true});
    }catch{return reply(res,400,{error:'Pedido inválido.'});}
  });
  let frame=0;
  const timer=setInterval(()=>{
    frame++;const now=Date.now();
    for(const r of rooms.values()){
      if(!r.players.some(p=>p.stream)&&now-r.touched>120000){rooms.delete(r.code);continue;}
      for(const p of [...r.players])if(!p.stream&&now-(p.disconnectedAt||r.touched)>60000)leave(r,p);
      step(r);
      if(frame%2===0){const event='data: '+JSON.stringify(snapshot(r))+'\n\n';for(const p of r.players)if(p.stream&&!p.stream.writableNeedDrain)p.stream.write(event);}
    }
  },dt*1000);
  timer.unref();server.on('close',()=>clearInterval(timer));return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT)||3000;makeServer().listen(port,'0.0.0.0',()=>console.log('Charisma • porta '+port));
}
