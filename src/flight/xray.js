import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { G, NOISE, SEA, lerp } from "./glsl.js";

/* X-ray, off until it is asked for. A line of light runs over a thing in the world; behind it the solid parts are cut away and drawn again as thin blue light,
   and what is inside stays. One scan per thing: uX is the way the line runs (xyz) and how far it has come (w), in metres. */
export const SCAN = /* glsl */ `uniform vec4 uX; float xs(vec3 p){ return uX.w-dot(p,uX.xyz)+(fract(sin(dot(floor(p*1.6),vec3(12.9,78.2,37.7)))*43758.5)-.5)*.5; }`;
const EDGE = (w) => `vec3(.45,1.,1.3)*exp(-x*x/${w})`;

export function createScan({ width = 0.5, power = 1, far = 0 } = {}) {
  const u = { ...G, uX: { value: new THREE.Vector4(0, 1, 0, -1e6) } }, ghosts = [], people = /^(skin|cloth)/;
  const ghost = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `${far ? "attribute float aK;" : ""} varying vec3 vN,vP; void main(){ vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; ${far ? "if(aK>2.5) gl_Position=vec4(2.,2.,2.,1.);" : ""} }`,
    fragmentShader: `${SCAN} uniform float uClipSea; varying vec3 vN,vP; void main(){ if(uClipSea>.5&&vP.y<${SEA.toFixed(1)}) discard; float x=xs(vP); if(x<0.) discard; vec3 V=cameraPosition-vP; float L=length(V),f=pow(1.-abs(dot(normalize(vN),V/L)),2.2); gl_FragColor=vec4((vec3(.22,.62,1.)*(f*.42+.016)*${power.toFixed(2)}+${EDGE((width * width).toFixed(3))}*.5)*exp(-L*${far.toFixed(5)}),1.); }` });
  return { u, ghost, ghosts,
    /** draw this mesh again as light */
    trace(o) { const c = new THREE.Mesh(o.geometry, ghost); c.renderOrder = 7; c.frustumCulled = o.frustumCulled; c.visible = false; c.userData.ghost = true; o.add(c); ghosts.push(c); return c; },
    /** cut a three material that airy() has been through; people stay, and glow */
    cut(m) { const was = m.onBeforeCompile, warm = people.test(m.name);
      m.onBeforeCompile = (s) => { was(s); s.uniforms.uX = u.uX; s.fragmentShader = s.fragmentShader.replace("void main() {", `${SCAN}\nvoid main() { float x=xs(vAir);${warm ? "" : " if(x>0.) discard;"}`).replace(/}\s*$/, `${warm ? "if(x>0.){ float f=1.-abs(dot(normalize(normal),normalize(vViewPosition))); gl_FragColor.rgb=vec3(1.5,.62,.20)*(.20+f*1.05); }" : ""} gl_FragColor.rgb+=${EDGE((width * width).toFixed(3))}*1.6; }`); };
      m.customProgramCacheKey = () => (warm ? "xr-people" : "xr-shell") + width; return m; },
    /** k 0 to 1, along dir from a to b (metres along dir) */
    set(k, dir, a, b) { u.uX.value.set(dir.x, dir.y, dir.z, k <= 0 ? -1e6 : k >= 1 ? 1e6 : lerp(a, b, k)); ghosts.forEach((g) => (g.visible = k > 0)); } };
}

/* What the power station keeps inside, in its own metres: the hot loop in each round building (vessel, pumps, four steam generators), the steam lines, and the long turbine shaft in the hall.
   Schematic on purpose, like the station itself. Only drawn while the x-ray is on. */
export function plantInside(u) {
  const bits = [], HOT = [1.5, 0.5, 0.12], STEAM = [0.75, 0.95, 1.05], COOL = [0.12, 0.62, 1.3], CORE = [0.5, 1.5, 2.4], A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  const add = (g, c, x, y, z, flow = 0) => { if (g.index) g = g.toNonIndexed(); g.translate(x, y, z); g.deleteAttribute("uv"); const n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set(c, i * 3); g.setAttribute("aC", new THREE.BufferAttribute(col, 3)); g.setAttribute("aF", new THREE.BufferAttribute(new Float32Array(n).fill(flow), 1)); bits.push(g); };
  const tank = (x, y, z, r, h, c) => add(new THREE.CapsuleGeometry(r, h, 6, 18), c, x, y, z), pipe = (a, b, r, c) => { A.set(...a); B.set(...b); const g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8, 1, true); g.applyQuaternion(Q.setFromUnitVectors(UP, B.clone().sub(A).normalize())); add(g, c, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, 1); };
  for (const z of [38, -38]) { const x = -78; tank(x, 13, z, 3.4, 9, HOT); add(new THREE.CylinderGeometry(3.7, 3.7, 6, 18), CORE, x, 11.5, z); add(new THREE.CylinderGeometry(4.6, 4.6, 0.5, 24), COOL, x, 20.5, z);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.2832 + 0.785, cx = Math.cos(a), cz = Math.sin(a); tank(x + cx * 13, 20, z + cz * 13, 2.5, 13, STEAM); pipe([x + cx * 3, 15, z + cz * 3], [x + cx * 12.4, 12.5, z + cz * 12.4], 0.85, HOT); pipe([x + cx * 12, 10.6, z + cz * 12], [x + cx * 3, 9, z + cz * 3], 0.85, COOL); pipe([x + cx * 13, 29, z + cz * 13], [x + 12, 33, z + cz * 4], 0.55, STEAM); }
    tank(x - 6, 24, z, 1.5, 9, HOT); for (const s of [-6, 6]) pipe([x + 12, 33, z + s * 0.6], [-20, 27, z + s], 0.6, STEAM), pipe([-20, 27, z + s], [-11, 15, z + s * 0.3], 0.6, STEAM); }
  for (const [z0, dir] of [[38, 1], [-46, 1]]) { add(new THREE.CylinderGeometry(0.8, 0.8, 62, 12).rotateX(Math.PI / 2), STEAM, -10, 12, z0 - 8); [[-26, 3.2], [-12, 5.6], [2, 5.6], [16, 5.6]].forEach(([dz, r], i) => { for (let k = -3; k <= 3; k++) add(new THREE.CylinderGeometry(r * (0.55 + 0.15 * Math.abs(k)), r * (0.55 + 0.15 * Math.abs(k)), 0.35, 28).rotateX(Math.PI / 2), i ? STEAM : HOT, -10, 12, z0 - 8 + dz * dir + k * 1.5, 2); }); add(new THREE.CylinderGeometry(3.4, 3.4, 9, 24).rotateX(Math.PI / 2), COOL, -10, 12, z0 + 21); }
  const m = new THREE.Mesh(mergeGeometries(bits), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: "attribute vec3 aC; attribute float aF; varying vec3 vP,vL,vN,vC; varying float vF; void main(){ vC=aC; vF=aF; vL=position; vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
    fragmentShader: `${NOISE} ${SCAN} uniform float uTime; varying vec3 vP,vL,vN,vC; varying float vF; void main(){ float x=xs(vP); if(x<0.) discard; float f=1.-abs(dot(normalize(vN),normalize(cameraPosition-vP))); float run=vF>.5&&vF<1.5?.55+.75*pow(.5+.5*sin((vL.x+vL.y+vL.z*.3)*1.3-uTime*7.),3.):1.; if(vF>1.5) run=.7+.5*step(.5,fract(atan(vL.y-12.,vL.x+10.)*2.8648-uTime*1.4)); gl_FragColor=vec4(vC*(.24+.85*f)*run*.85+${EDGE("4.")},1.); }` }));
  m.frustumCulled = false; m.visible = false; return m;
}
