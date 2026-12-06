import assert from 'node:assert/strict';
import {once} from 'node:events';
import {makeServer} from './server.mjs';

const server=makeServer();server.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port;
const stop=new AbortController();
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function post(path,data,token){
  const res=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});
  return {status:res.status,...await res.json()};
}
async function watch(user){
  const response=await fetch(base+'/coop/rooms/'+user.code+'/events',{headers:{Authorization:'Bearer '+user.token},signal:stop.signal});
  assert.equal(response.status,200);
  const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
  return {async next(accept){const end=Date.now()+4000;while(Date.now()<end){const boundary=buffer.indexOf('\n\n');
    if(boundary<0){const {done,value}=await reader.read();if(done)throw Error('stream closed');buffer+=decoder.decode(value,{stream:true});continue;}
    const block=buffer.slice(0,boundary);buffer=buffer.slice(boundary+2);const state=JSON.parse(block.slice(6));if(accept(state))return state;
  }throw Error('snapshot timeout');},cancel:()=>reader.cancel()};
}
try{
  const one=await post('/coop/rooms',{hero:'lua'});assert.equal(one.status,201);assert.equal(one.slot,1);
  const path='/coop/rooms/'+one.code;
  const viewer1=await watch(one);await viewer1.next(r=>r.status==='waiting');
  const two=await post(path+'/join',{hero:'mika'});assert.equal(two.status,200);
  assert.equal((await post(path+'/join',{hero:'vesper'})).status,409);
  assert.equal((await post(path+'/input',{move:-1,seq:1},'wrong')).status,403);
  const viewer2=await watch(two);await viewer2.next(r=>r.status==='playing'&&!r.paused);
  await post(path+'/input',{seq:1,move:-1,jump:true,shoot:true},one.token);
  await post(path+'/input',{seq:1,move:1,shoot:true},two.token);
  const moved=r=>r.players[0].x<365 && r.players[1].x>584 && r.players[0].y<320 && r.shots.length>=2;
  const frames=await Promise.all([viewer1.next(moved),viewer2.next(moved)]);
  for(const r of frames)assert.deepEqual(r.players.map(p=>p.hero),['lua','mika']);
  await viewer2.cancel();await viewer1.next(r=>r.paused);
  const again=await watch(two);await viewer1.next(r=>!r.paused);await again.next(r=>!r.paused);
  await post(path+'/leave',{},two.token);await viewer1.next(r=>r.status==='waiting'&&r.players.length===1);
  assert.equal((await post(path+'/input',{seq:99,move:1},two.token)).status,403);
  await post(path+'/leave',{},one.token);
  assert.equal((await post(path+'/join',{})).status,404);
  console.log('Two clients: waiting room, join limit, auth, both moving/firing, jump, disconnect pause, reconnection and cleanup passed.');
}finally{stop.abort();server.closeAllConnections();server.close();}
