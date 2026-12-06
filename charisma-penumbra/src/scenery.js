// The terrain is static, so paint grass and masonry once per outdoor map.
const outdoorLayers = new Map();
function richExterior() {
  return current === 'village' || current === 'forest' || current === 'ruins';
}
function sceneReady(key) {
  return Boolean(images[key]?.complete && images[key].naturalWidth);
}
function drawGroundScenery() {
  if (!richExterior()) return;
  let surface = outdoorLayers.get(current);
  if (!surface) {
    surface = document.createElement('canvas');
    surface.width = WIDTH;
    surface.height = HEIGHT;
    const ink = surface.getContext?.('2d');
    if (!ink) return;
    const ruins = current === 'ruins';
    let seed = ruins ? 1549 : current === 'village' ? 2467 : 1831;
    const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
    for (let i = 0; i < 110; i++) {
      const x = random() * WIDTH, y = random() * HEIGHT, r = 20 + 40 * random();
      const fade = ink.createRadialGradient(x, y, 0, x, y, r);
      fade.addColorStop(0, ruins ? '#b480aa35' : '#86aa6937');
      fade.addColorStop(1, '#45474100');
      ink.fillStyle = fade;
      ink.fillRect(x-r,y-r,2*r,2*r);
    }
    for (let i = 0; i < 720; i++) {
      const x = random() * WIDTH, y = random() * HEIGHT;
      ink.strokeStyle = ruins ? '#a297b255' : '#99b28066';
      ink.beginPath(); ink.moveTo(x-2,y-2); ink.lineTo(x,y); ink.lineTo(x+1,y-3); ink.stroke();
      if (i % 21 === 0) {
        ink.fillStyle = ruins ? '#b297bb' : '#e2c380';
        ink.fillRect(x-3,y-2,2,2); ink.fillRect(x+1,y-3,2,2);
      }
    }
    outdoorLayers.set(current, surface);
  }
  ctx.drawImage(surface,0,0);
}
function stampScenery(key,x,y,w,h) {
  if (sceneReady(key)) ctx.drawImage(images[key],x,y,w,h);
}
function drawScenery() {
  if (!richExterior()) return;
  const area = map(), ruins = current === 'ruins', village = current === 'village';
  for (let i=0; i<15; i++) {
    const x = i*73-20, top = 30 + 10*Math.sin(i*2.9), size = 51 + i%4*5;
    const key = ruins ? (i%4 === 1 ? 'relic' : 'boulders') : 'canopy';
    stampScenery(key,x,top-size,size+15,size);
    stampScenery(key,x+22,HEIGHT-23-i%3*5,size+13,size);
  }
  area.walls.forEach(([x,y,w,h],i) => {
    const key = ruins && i%2===0 ? 'relic' : current==='forest' && i%3===1 ? 'canopy' : 'boulders';
    const height = h*(key==='canopy' ? 1.76 : key==='relic' ? 1.52 : 1.22);
    stampScenery(key,x-3,y+h-height,w+6,height);
  });
  for (const [x,y,w,h,label] of area.buildings) {
    if (!sceneReady('cottage')) continue;
    stampScenery('cottage',x-8,y-23,w+16,h+23);
    text(label,x+w/2,y+h+16,11,'#fce7c3');
  }
  for (let i=0; i<(village?7:15); i++) {
    const x=(39+i*149)%WIDTH+Math.sin(tick*.36+i*3)*7;
    const y=(81+i*73)%HEIGHT+Math.cos(tick*.42+i*2)*4;
    ctx.save(); ctx.globalAlpha=.3+.55*(.5+.5*Math.sin(tick*1.8+i));
    circle(x,y,3.2,ruins?'#bd91fa44':'#add79033');
    circle(x,y,1.3,ruins?'#e7d3ff':'#ecf5a9'); ctx.restore();
  }
}
