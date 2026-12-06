// The eight hand-posed atlas frames share one baseline and face right.
function drawBandMember(id, x, y, action, direction, time, width, height) {
  const atlas = images['band-' + id];
  if (!atlas || !atlas.complete || !atlas.naturalWidth) return;
  const frames = {
    idle: [0],
    walk: [1, 2, 1, 3],
    attack: [4, 5, 5],
    cast: [6, 7, 7]
  };
  const sequence = frames[action] || frames.idle;
  const rate = action === 'walk' ? 9 : 7;
  const index = sequence[Math.floor(Math.max(0, time || 0) * rate) % sequence.length];
  const frameWidth = atlas.naturalWidth / 8;
  const frameHeight = atlas.naturalHeight;
  const drawHeight = height || 80;
  const drawWidth = Math.max(width || 0, drawHeight * frameWidth / frameHeight);
  const breath = action === 'idle' ? Math.sin((time || 0) * 2.7) * 0.7 : 0;
  ctx.save();
  ctx.translate(x, y);
  if (direction === 'left') ctx.scale(-1, 1);
  ctx.drawImage(atlas, index * frameWidth, 0, frameWidth, frameHeight,
    -drawWidth / 2, -drawHeight + breath, drawWidth, drawHeight - breath);
  ctx.restore();
}
