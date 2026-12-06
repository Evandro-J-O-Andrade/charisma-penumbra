// Geography is fixed so leaves and wildlife never jump as the camera moves.
const wildRegions = {
  village: {flowers:'#e9adba', grass:'#78a16c', clusters:[[88,225],[361,112],[657,522],[917,390]], flock:[[382,87],[813,344]]},
  forest: {flowers:'#eeb87d', grass:'#71966b', clusters:[[99,136],[287,239],[612,86],[841,478],[377,525],[595,330],[91,469]], flock:[[282,222],[596,90],[811,483]]},
  grove: {flowers:'#f19cc1', grass:'#93ad71', clusters:[[145,208],[299,113],[515,259],[638,438],[207,497]], flock:[[159,211],[594,457],[496,225]]},
  ruins: {flowers:'#be9be2', grass:'#727e79', clusters:[[102,189],[336,239],[547,471],[894,415]], flock:[[336,238],[870,431]]},
  cliff: {flowers:'#aec6ea', grass:'#83967b', clusters:[[153,201],[507,108],[673,239],[831,508]], flock:[[227,222],[652,215]]}
};
const wildLayers = new Map();
function wildGround(region) {
  if(wildLayers.has(current)) return wildLayers.get(current);
  const layer = document.createElement('canvas');
  layer.width=WIDTH; layer.height=HEIGHT;
  const ink=layer.getContext('2d');
  if(!ink) return null;
  for(const [x,y] of region.clusters) {
    for(let i=0;i<27;i++) {
      const phase=i*2.39996;
      const px=Math.round(x+Math.cos(phase)*Math.sqrt(i)*6);
      const py=Math.round(y+Math.sin(phase)*Math.sqrt(i)*3.8);
      ink.fillStyle='#18282475'; ink.fillRect(px-3,py+1,8,2);
      if(i%7===0) {
        ink.fillStyle='#444e50';ink.fillRect(px-4,py-3,9,4);
        ink.fillStyle='#87918a';ink.fillRect(px-2,py-4,5,2);
      } else {
        ink.strokeStyle=region.grass;ink.beginPath();ink.moveTo(px-3,py-5);
        ink.lineTo(px,py);ink.lineTo(px+3,py-6);ink.stroke();
        if(i%3===0){ink.fillStyle=region.flowers;ink.fillRect(px+1,py-8,4,3);}
      }
    }
  }
  wildLayers.set(current,layer);return layer;
}
function drawWilds(){
  const region=wildRegions[current];
  if(!region)return;
  const layer=wildGround(region);
  if(layer)ctx.drawImage(layer,0,0);
  // Large landmarks stay anchored to the collision geometry of the origin maps.
  if(current==='grove'||current==='cliff') {
    for(const [x,y,w,h] of map().walls) {
      const key=current==='grove'?'canopy':'boulders';
      stampScenery(key,x-4,y-h*.4,w+8,h*1.4);
    }
  }
  ctx.save();
  region.flock.forEach(([cx,cy],i)=>{
    const t=tick*.77+i*2.5;
    const x=cx+23*Math.sin(t)+7*Math.sin(t*2.4);
    const y=cy-14+7*Math.cos(2*t)+3*Math.sin(t*3.7);
    const wing=.9+2.8*Math.abs(Math.sin(tick*7+i));
    ctx.fillStyle=current==='ruins'?'#d5b8f1':i%2?'#eec17d':'#a5d0ce';
    ctx.fillRect(x-wing,y-2,wing,2.4);ctx.fillRect(x+1,y-3,wing,3);
    ctx.fillStyle='#424249';ctx.fillRect(x,y-2,1.3,3.5);
    const x2=cx+6*Math.sin(t*.65),y2=cy+3;
    ctx.strokeStyle=region.grass;
    ctx.beginPath();ctx.moveTo(cx-3,y2+4);ctx.quadraticCurveTo(cx-1,y2-4,x2,y2-12);ctx.stroke();
    ctx.fillStyle=region.flowers;ctx.fillRect(x2-1,y2-13,3,2);
  });
  ctx.restore();
}
