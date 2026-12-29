// Equal spacing keeps a slow stroke from growing denser than a flick.
function spine(points, count) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    const [x,y] = points[i], [u,v] = points[i-1];
    lengths.push(lengths[i-1] + Math.hypot(x-u,y-v));
  }
  const length = lengths.at(-1);
  let j = 1;
  const path = Array.from({length:count+1}, (_,i) => {
    const d = length*i/count;
    while (j < points.length-1 && lengths[j] < d) j++;
    const k = (d-lengths[j-1]) / (lengths[j]-lengths[j-1] || 1);
    return points[j-1].map((v,a) => v + k*(points[j][a]-v));
  });
  return {length, path};
}

export function paint(ctx, points, hues, seed, growth = 1, count = 750) {
  const {length, path} = spine(points,count);
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const size = Math.min(length, Math.hypot(ctx.canvas.width,ctx.canvas.height)/ctx.getTransform().a);
  const reach = Math.round(count*.036);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i=0; i<count*growth; i++) {
    const t = i/count, [x,y] = path[i];
    const [ax,ay] = path[Math.max(0,i-reach)], [bx,by] = path[Math.min(count,i+reach)];
    const angle = Math.atan2(by-ay,bx-ax);
    const bloom = Math.min(1,(growth-t)*6 + growth**12);
    const width = Math.min(size*.137,ctx.canvas.height/ctx.getTransform().d*.18)*Math.sin(Math.PI*t)**.73*bloom;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    for (const side of [-1,1]) {
      // Groups of neighbouring barbs split apart at the outer edge.
      const split = Math.sin(t*37+side*5)+.4*Math.sin(t*91+side)+.18*Math.sin(t*214);
      const w = width*side*(side === 1 ? .78 : 1)*(.94+split*.08+random()*.065);
      const sweep = Math.min((1-t)*length*.94, width*(1.28+.29*split+random()*.08));
      const hue = hues[side===1 && t<.57+.04*split ? 1 : 0];
      const light = .15+.45*random()**3+.28*Math.sin(t*13+side)**6;
      const grad = ctx.createLinearGradient(0,0,sweep,w);
      grad.addColorStop(0, 'hsla('+hue+',95%,60%,.06)');
      grad.addColorStop(.38, 'hsla('+(hue+16)+',98%,42%,'+light*.57+')');
      grad.addColorStop(.82, 'hsla('+(hue-9)+',95%,56%,'+light+')');
      grad.addColorStop(1, 'hsla('+hue+',100%,80%,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = size/count*(.22+random()*.54);
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.bezierCurveTo(sweep*.25,w*.53,sweep*.54,w*(.92+.12*split),sweep,w);
      ctx.stroke();
      if (random()<.42) {
        ctx.fillStyle = 'hsla('+hue+',100%,76%,'+random()*.8+')';
        const r = random()**3*size*.0017+.25;
        ctx.beginPath();
        ctx.arc(sweep+random()*width*.33,w*(.85+random()*.47),r,0,7);
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.lineWidth = (.4+size*.002*(1-t))*bloom;
    ctx.strokeStyle = 'rgba(255,225,171,.7)';
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(...path[i+1]);
    ctx.stroke();
  }
  ctx.restore();
}
