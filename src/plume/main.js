import './style.css';
import { paint } from './feather.js';

const canvas = document.querySelector('canvas');
const ink = document.querySelector('#ink');
const palettes = [['Kingfisher',197,29],['Orchid',269,334],['Mangrove',157,49]];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let palette = 0, seed = 29, stroke, drawing, frame;
const hues = () => palettes[palette].slice(1);

function render(target, growth = 1) {
  const ctx = target.getContext('2d');
  const w = innerWidth, h = innerHeight;
  ctx.setTransform(target.width/w,0,0,target.height/h,0,0);
  const bg = ctx.createRadialGradient(w*.56,h*.48,0,w*.56,h*.48,Math.hypot(w,h)*.59);
  bg.addColorStop(0,'hsl('+hues()[0]+',65%,12%)');
  bg.addColorStop(1,'#02050a');
  ctx.fillStyle = bg;
  ctx.fillRect(0,0,w,h);
  ctx.fillStyle = '#c8eeff50';
  for (let i=1;i<700;i++) ctx.fillRect((i*.618034%1)*w,(i*i*.414214%1)*h,1,1);
  const points = drawing?.length>1 ? drawing : stroke;
  paint(ctx,points.map(([x,y])=>[x*w,y*h]),hues(),seed,growth,drawing ? 200 : 750);
}

function grow() {
  cancelAnimationFrame(frame);
  const start = performance.now();
  function tick(now) {
    const t = reduced.matches ? 1 : Math.min(1,(now-start)/1150);
    render(canvas,1-(1-t)**2);
    if (t<1) frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
}

function resize() {
  const scale = Math.min(devicePixelRatio,2);
  canvas.width = innerWidth*scale;
  canvas.height = innerHeight*scale;
  canvas.style.width = innerWidth+'px';
  canvas.style.height = innerHeight+'px';
  render(canvas);
}
function shape(bend) {
  stroke = Array.from({length:101},(_,i)=>{
    const t = i/100;
    return [.12+.75*t,.79-.48*t+bend*Math.sin(2*Math.PI*t)];
  });
  grow();
}
const point = e => [e.clientX/innerWidth,e.clientY/innerHeight];
canvas.onpointerdown = e => {
  if (!e.isPrimary || e.button!==0) return;
  canvas.setPointerCapture(e.pointerId);
  drawing = [point(e)];
  cancelAnimationFrame(frame);
};
canvas.onpointermove = e => {
  if (!drawing || !canvas.hasPointerCapture(e.pointerId)) return;
  drawing.push(point(e));
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(()=>render(canvas));
};
canvas.onlostpointercapture = e => {
  if (!drawing || !e.isPrimary) return;
  const [x,y] = drawing[0];
  if (drawing.some(([u,v])=>Math.hypot(u-x,v-y)>.05)) {
    stroke = drawing;
    seed++;
  }
  drawing = null;
  grow();
};
ink.onclick = () => {
  palette = (palette+1)%palettes.length;
  ink.querySelector('span').textContent = palettes[palette][0];
  ink.querySelector('i').style.background = 'linear-gradient(130deg,'+hues().map(h=>'hsl('+h+',95%,60%)').join(',')+')';
  grow();
};
document.querySelector('#shape').onclick = () => {
  seed++;
  shape((seed%2 ? 1 : -1)*(.04+Math.random()*.09));
};
document.querySelector('#save').onclick = () => {
  const print = document.createElement('canvas');
  const scale = 3200/Math.max(innerWidth,innerHeight);
  print.width = innerWidth*scale;
  print.height = innerHeight*scale;
  render(print);
  const ctx = print.getContext('2d');
  ctx.resetTransform();
  ctx.fillStyle = '#fff8e9';
  ctx.font = 'italic 76px Georgia,serif';
  ctx.fillText('Plume',80,print.height-80);
  ctx.textAlign = 'right';
  ctx.font = '32px monospace';
  ctx.fillText('7YMERA  /  '+palettes[palette][0].toUpperCase(),print.width-80,print.height-80);
  print.toBlob(blob=>{
    const a = document.createElement('a');
    a.download = 'plume-'+palettes[palette][0]+'.png';
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  });
};
addEventListener('resize',resize);
shape(.055);
resize();
