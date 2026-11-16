/*
 * Aurora background — adapted from react-bits (MIT).
 * WebGL2 canvas: soft flowing aurora bands with mouse drift and an intro reveal.
 * Used behind the curtain to give the loading screen a cosmic feel.
 *
 * Default colours tuned to Halcyon's indigo/cyan/gold palette.
 */
import { useEffect, useRef } from "react";

const MAX_STOPS = 5;
const MAX_LAYERS = 3;
const INTRO_SECONDS = 2.4;

const VERTEX = `#version 300 es
in vec2 aPosition;
void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
uniform vec3 uStops[${MAX_STOPS}];
uniform int uStopCount;
uniform float uAmplitude;
uniform float uBlend;
uniform float uHeight;
uniform float uScale;
uniform float uGlow;
uniform float uBrightness;
uniform int uLayers;
uniform vec3 uPointer;
uniform float uReveal;
out vec4 outColor;

vec3 permute(vec3 x){return mod(((x*34.)+1.)*x,289.);}
float snoise(vec2 v){
  const vec4 C=vec4(.211,.366,-.577,.024);
  vec2 i=floor(v+dot(v,C.yy));
  vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=x0.x>x0.y?vec2(1,0):vec2(0,1);
  vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1;
  i=mod(i,289.);
  vec3 p=permute(permute(i.y+vec3(0,i1.y,1))+i.x+vec3(0,i1.x,1));
  vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);
  m*=m; m*=m;
  vec3 x=2.*fract(p*C.www)-1.;
  vec3 h=abs(x)-.5;
  vec3 ox=floor(x+.5);
  vec3 a0=x-ox;
  m*=1.79284-.85373*(a0*a0+h*h);
  vec3 g;
  g.x=a0.x*x0.x+h.x*x0.y;
  g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.*dot(m,g);
}
float ss(float e0,float e1,float x){float t=clamp((x-e0)/(e1-e0),0.,1.);return t*t*t*(t*(t*6.-15.)+10.);}
vec3 ramp(float t){
  float x=clamp(t,0.,1.)*float(uStopCount-1);
  int i=int(min(floor(x),float(uStopCount-2)));
  float f=x-float(i); f=f*f*(3.-2.*f);
  return mix(uStops[i],uStops[i+1],f);
}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}

void main(){
  vec2 frag=gl_FragCoord.xy;
  float y=1.-frag.y/uResolution.y;
  float u=frag.x/uResolution.x;
  float X=(frag.x-uResolution.x*.5)/uResolution.y;
  float t=uTime;
  float reach=uPointer.z*exp(-pow((X-uPointer.x)/.38,2.));
  vec3 glow=vec3(0.); float cover=0.;
  for(int k=0;k<${MAX_LAYERS};k++){
    if(k>=uLayers)break;
    float l=float(k),seed=l*13.7,pace=t*(1.-l*.18);
    float warp=snoise(vec2(X*.45*uScale+pace*.02+seed,pace*.05+seed));
    float wave=snoise(vec2(X*.75*uScale+warp*.35-pace*.03+seed,pace*.07-seed))*.72
      +snoise(vec2(X*1.6*uScale+warp*.5+pace*.04-seed,pace*.1+seed*.5))*.28;
    float hem=uHeight+l*.07+wave*.15*uAmplitude;
    hem+=reach*.08*(l<.5?1.:.4);
    hem=mix(-.25,hem,uReveal);
    float soft=(.04+uBlend*.16)*(1.+l*.9);
    float rise=hem-y;
    float body=pow(ss(-soft-uGlow*.14,.26+soft*.6,rise),1.5+uGlow*.6);
    float lobes=.86+.14*snoise(vec2(X*.9*uScale-pace*.025+seed,y*.3+pace*.04));
    float alpha=body*lobes*(l<.5?1.:.32/l);
    alpha=clamp(alpha*(1.+reach*.25*ss(.9,0.,abs(y-hem))),0.,1.);
    vec3 tint=ramp(u+.05*sin(pace*.08+l*2.3)+l*.1+max(rise,0.)*.05);
    glow=1.-(1.-glow)*(1.-tint*alpha);
    cover=1.-(1.-cover)*(1.-alpha);
  }
  float fade=ss(0.,.7,uReveal);
  float strength=clamp(uBrightness,0.,2.);
  glow*=fade*min(strength,1.);
  cover*=fade*min(strength,1.);
  glow=1.-pow(1.-glow,vec3(max(strength,1.)));
  float dither=(hash(frag)-.5)/255.;
  outColor=vec4(glow+dither,clamp(cover+dither,0.,1.));
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : (gl.deleteShader(s), null);
}

function linkProgram(gl) {
  const v = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const f = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const p = gl.createProgram();
  if (!v || !f || !p) return null;
  gl.attachShader(p, v); gl.attachShader(p, f);
  gl.bindAttribLocation(p, 0, "aPosition");
  gl.linkProgram(p);
  gl.deleteShader(v); gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl.deleteProgram(p); return null; }
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(p, i);
    if (info) u[info.name.replace("[0]", "")] = gl.getUniformLocation(p, info.name);
  }
  return { program: p, u };
}

function toOklch(r, g, b) {
  const lin = (c) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const [rl, gl2, bl] = [r / 255, g / 255, b / 255].map(lin);
  const l = Math.cbrt(0.4122 * rl + 0.5363 * gl2 + 0.0514 * bl);
  const m = Math.cbrt(0.2119 * rl + 0.6807 * gl2 + 0.1074 * bl);
  const s = Math.cbrt(0.0883 * rl + 0.2817 * gl2 + 0.6300 * bl);
  const L = 0.2105 * l + 0.7936 * m - 0.0041 * s;
  const a = 1.9780 * l - 2.4286 * m + 0.4506 * s;
  const b2 = 0.0259 * l + 0.7828 * m - 0.8087 * s;
  return [L, Math.hypot(a, b2), Math.atan2(b2, a)];
}

// One shared 1x1 canvas and a cache: this runs for every colour stop on every frame.
let parseCtx = null;
const parsed = new Map();
function parseColor(str) {
  let v = parsed.get(str);
  if (v) return v;
  parseCtx ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  parseCtx.fillStyle = "#fff"; parseCtx.fillStyle = str; parseCtx.fillRect(0, 0, 1, 1);
  const [r, g, b] = parseCtx.getImageData(0, 0, 1, 1).data;
  v = toOklch(r, g, b);
  parsed.set(str, v);
  return v;
}

export default function Aurora({
  colorStops = ["#050716", "#1a1060", "#0a4060", "#59f0ff", "#ffc933"],
  amplitude = 1.1,
  blend = 0.5,
  speed = 0.6,
  height = 0.5,
  scale = 1.2,
  glow = 0.8,
  brightness = 1.1,
  layers = 2,
  opacity = 1,
  style,
  className = "",
}) {
  const divRef  = useRef(null);
  const cvRef   = useRef(null);
  const wakeRef = useRef(null);
  const settings = { colorStops, amplitude, blend, speed, height, scale, glow, brightness, layers, opacity };
  const sRef = useRef(settings);
  sRef.current = settings;

  useEffect(() => {
    const div = divRef.current;
    const cv  = cvRef.current;
    const gl  = cv?.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (!div || !cv || !gl) return;
    const prog = linkProgram(gl);
    if (!prog) return;
    const { u } = prog;

    const buf = gl.createBuffer(), vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const palette = new Float32Array(MAX_STOPS * 3);
    const view = { w: 1, h: 1 };
    const ptr = { x: 0, y: 0, inside: false };
    const state = { clock: 0, px: 0, py: 0.5, reach: 0, reveal: 0 };
    let raf = 0, last = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const render = () => {
      const s = sRef.current;
      const stops = s.colorStops.slice(0, MAX_STOPS);
      stops.forEach((c, i) => {
        const [L, C2, h] = parseColor(c);
        palette.set([L, C2, h], i * 3);
      });
      gl.viewport(0, 0, cv.width, cv.height);
      gl.useProgram(prog.program);
      gl.bindVertexArray(vao);
      gl.uniform2f(u.uResolution, cv.width, cv.height);
      gl.uniform1f(u.uTime, state.clock);
      gl.uniform3fv(u.uStops, palette);
      gl.uniform1i(u.uStopCount, stops.length);
      gl.uniform1f(u.uAmplitude, s.amplitude);
      gl.uniform1f(u.uBlend, s.blend);
      gl.uniform1f(u.uHeight, s.height);
      gl.uniform1f(u.uScale, s.scale);
      gl.uniform1f(u.uGlow, s.glow);
      gl.uniform1f(u.uBrightness, s.brightness);
      gl.uniform1i(u.uLayers, s.layers);
      gl.uniform3f(u.uPointer, state.px, state.py, state.reach);
      gl.uniform1f(u.uReveal, 1 - Math.pow(1 - state.reveal, 3));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const frame = (now) => {
      raf = 0;
      const s = sRef.current;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      if (!reduce) state.clock += dt * s.speed;
      const eng = ptr.inside && !reduce;
      const f = 1 - Math.exp(-dt / 0.6);
      if (eng) {
        state.px += ((ptr.x - view.w / 2) / view.h - state.px) * f;
        state.py += (ptr.y / view.h - state.py) * f;
      }
      state.reach += ((eng ? 1 : 0) - state.reach) * (1 - Math.exp(-dt / (eng ? 0.9 : 1.4)));
      state.reveal = Math.min(1, state.reveal + dt / INTRO_SECONDS);
      render();
      raf = requestAnimationFrame(frame);
    };

    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      view.w = div.clientWidth; view.h = div.clientHeight;
      cv.width  = Math.round(view.w * dpr);
      cv.height = Math.round(view.h * dpr);
      render(); wake();
    };

    const onMove = (e) => {
      const r = div.getBoundingClientRect();
      ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top;
      ptr.inside = ptr.x >= 0 && ptr.y >= 0 && ptr.x <= r.width && ptr.y <= r.height;
    };

    const ro = new ResizeObserver(resize);
    ro.observe(div);
    window.addEventListener("pointermove", onMove, { passive: true });
    resize();
    wakeRef.current = wake;

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      gl.deleteProgram(prog.program);
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
    };
  }, []);

  return (
    <div
      ref={divRef}
      className={`aurora-wrap${className ? ` ${className}` : ""}`}
      style={{ position: "absolute", inset: 0, overflow: "hidden", ...style }}
    >
      <canvas
        ref={cvRef}
        aria-hidden="true"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      />
    </div>
  );
}
