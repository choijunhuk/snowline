// 모든 재질이 함께 쓰는 빛과 공기. 화면의 Z 는 규칙의 z 를 뒤집은 것이다 (앞이 -Z)
import * as THREE from "three";
export { THREE };
export const U = { // 함께 쓰는 값. 한 번 바꾸면 모든 재질이 바뀐다
  uSun: { value: new THREE.Vector3(0, .2, -1) }, uSunCol: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uShade: { value: new THREE.Color() },
  uEye: { value: new THREE.Vector3() }, uTime: { value: 0 }, uCloudY: { value: -1000 }, uFoot: { value: new THREE.Vector3() }, uLamp: { value: new THREE.Vector4() },
  tH: { value: null }, tW: { value: null }, tN: { value: null }, tS: { value: null }, tState: { value: null }, tGap: { value: null }, tTrack: { value: null }, tM: { value: null }, tShadow: { value: null }, uShadow: { value: new THREE.Matrix4() }, uShadowOn: { value: 1 }, uGaps: { value: 0 }, uElev: { value: .1 }, uFine: { value: 1 }, uFootAir: { value: 0 }, uBreak: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, -1, 0)) },
};
export const LIGHT = /* glsl */`
uniform vec3 uSun, uSunCol, uZen, uHor, uGlow, uShade, uEye, uFoot; uniform vec4 uLamp; uniform float uTime, uCloudY, uElev; uniform sampler2D tM;
vec3 skyCol(vec3 d){ float h=max(d.y,0.); vec2 f=normalize(d.xz+vec2(1e-5)), s=normalize(uSun.xz); float az=max(dot(f,s)*.5+.5,0.), m=max(dot(d,uSun),0.);
  vec3 c=mix(mix(uZen*1.25+uHor*.22,uHor,smoothstep(.12,.92,az)),uZen,1.-exp(-h*3.4)); c+=uGlow*(pow(az,7.)*exp(-h*6.5)*.62+pow(m,18.)*.34+pow(m,160.)*.55); return c; }
vec3 cloudCol(vec3 p, vec3 v, float n){ float m=max(dot(v,uSun),0.); vec3 lit=uSunCol*(.16+.30*n)+uShade*.62; return lit+uGlow*pow(m,5.)*.32*n; }
/** 공기: 멀수록 하늘빛에 잠기고, 구름바다에 가까우면 구름에 잠긴다 */
vec3 air(vec3 col, vec3 p){ vec3 d=p-uEye; float l=length(d); vec3 v=d/max(l,.001); float low=smoothstep(uCloudY+900.,uCloudY,p.y); float a=1.-exp(-max(l-500.,0.)*(.00005+.00010*low)-pow(l/15000.,2.));
  col=mix(col,skyCol(vec3(v.x,max(v.y,.015)+.01,v.z)),a); float n=texture2D(tM,p.xz/420.+uTime*.0016).b; float top=uCloudY+(textureLod(tM,p.xz/5600.+uTime*.0003,1.).b-.5)*330.+(textureLod(tM,p.xz/2100.-uTime*.0005,1.5).b-.5)*120.; float c=smoothstep(top+120.,top+6.,p.y+(n-.5)*90.); return mix(col,cloudCol(p,v,n),c); }
`;
export const HEIGHT = /* glsl */`
uniform highp sampler2D tH, tW, tGap; uniform sampler2D tN, tS, tState, tTrack; uniform int uGaps; uniform float uFine;
float rd(highp sampler2D t, vec2 f, ivec2 s){ f=clamp(f,vec2(0.),vec2(s)-1.001); ivec2 i=ivec2(floor(f)); vec2 u=f-vec2(i); return mix(mix(texelFetch(t,i,0).r,texelFetch(t,i+ivec2(1,0),0).r,u.x),mix(texelFetch(t,i+ivec2(0,1),0).r,texelFetch(t,i+ivec2(1,1),0).r,u.x),u.y); }
const vec2 PS=vec2(257.,2177.); // 규칙의 GRID 와 같다
vec2 playUv(vec2 p){ return ((p-vec2(-160.,-160.))/1.25+.5)/PS; }
vec2 stateUv(vec2 p){ return (p-vec2(-160.,-160.))/2.5/vec2(128.,1024.); }
vec2 warp(vec2 p){ return vec2(textureLod(tM,p/29.,0.).b-.5,textureLod(tM,p.yx/33.+.31,0.).b-.5)*7.+vec2(textureLod(tM,p/7.,0.).b-.5)*1.6; }
float inPlay(vec2 p){ vec2 e=min(p-vec2(-160.,-160.),vec2(160.,2560.)-p); return smoothstep(0.,14.,min(e.x,e.y)); }
float land(vec2 p){ float k=inPlay(p); vec2 o=max(max(vec2(-1390.,-990.)-p,p-vec2(1390.,3690.)),0.); float w=k<1.?rd(tW,(p-vec2(-1400.,-1000.))/8.,ivec2(351,588))-(o.x+o.y)*1.1:0.; float h=k>0.?rd(tH,(p-vec2(-160.,-160.))/1.25,ivec2(257,2177)):0.; return mix(w,h,k); }
/** 틈. x: 얼마나 깊은가(0..1), y: 메워진 정도, z: 가장자리까지의 거리 */
vec3 crack(vec2 p){ vec3 r=vec3(0.,0.,99.); for(int i=0;i<uGaps;i++){ vec4 g=texelFetch(tGap,ivec2(0,i*2+1),0); if(abs(p.y-g.x)>g.y+16.) continue; float u=((p.x-g.z)/g.w*.5+.5); if(u<=0.||u>=1.) continue; vec4 a=texelFetch(tGap,ivec2(int(u*255.),i*2),0), b=texelFetch(tGap,ivec2(min(int(u*255.)+1,255),i*2),0); a=mix(a,b,fract(u*255.)); float d=abs(p.y-a.x)-a.y; r=vec3(smoothstep(.0,-.9,d)*step(.8,a.y),a.z,d); } return r; }
`;
/** 여럿이 쓰는 그늘: 산등성이가 만드는 그늘과 가까운 것의 그림자 */
export const SHADE = /* glsl */`
uniform highp sampler2D tShadow; uniform mat4 uShadow; uniform float uShadowOn;
float shadeAt(vec3 p, float bias){ if(uShadowOn<.5) return 1.; vec4 q=uShadow*vec4(p,1.); vec3 c=q.xyz/q.w*.5+.5; if(any(lessThan(c,vec3(.002)))||any(greaterThan(c,vec3(.998)))) return 1.; float s=0.; float r=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)*6.283; mat2 m=mat2(cos(r),-sin(r),sin(r),cos(r)); for(int i=0;i<5;i++){ vec2 o=i==0?vec2(0.):i==1?vec2(1.,.2):i==2?vec2(-.3,1.):i==3?vec2(-1.,-.4):vec2(.4,-1.); s+=step(c.z-bias,texture2D(tShadow,c.xy+m*o*vec2(.00055,.0009)).r); } vec2 e=min(c.xy,1.-c.xy); return mix(1.,s/5.,smoothstep(0.,.06,min(e.x,e.y))); }
`;
/** 만든 재질에 함께 쓰는 값을 잇는다 */
export function mat(o) { const m = new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms ?? {}) } }); return m; }

/** 이어 붙는 잡음 그림 한 장: rg 잔물결의 기울기, b 구름 같은 잡음, a 고운 알갱이 */
export function noiseTexture(size = 512) {
  const per = (n, seed) => { const g = new Float32Array(n * n); let s = seed; for (let i = 0; i < n * n; i++) { s = (s * 16807) % 2147483647; g[i] = s / 2147483647; } return (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = i % n, b = (i + 1) % n, c = (j % n) * n, d = ((j + 1) % n) * n; return (g[c + a] * (1 - u) + g[c + b] * u) * (1 - v) + (g[d + a] * (1 - u) + g[d + b] * u) * v; }; };
  const O = [4, 8, 16, 32, 64, 128].map((n, i) => [n, per(n, 91 + i * 37)]), H = new Float32Array(size * size), B = new Float32Array(size * size), rip = per(6, 777), rip2 = per(40, 1331), grain = per(size / 2, 4242);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const u = x / size, v = y / size; let f = 0, a = .5; for (const [n, q] of O) { f += q(u * n, v * n) * a; a *= .5; } B[y * size + x] = f; const w = rip(u * 6, v * 6) * 2.4 + f * 1.6, r = Math.sin((v * 22 + w) * 6.2832) * .5 + .5; H[y * size + x] = r * r * .55 * (.35 + .65 * rip(u * 6 + 3, v * 6)) + rip2(u * 40, v * 40) * .35 + grain(u * size / 2, v * size / 2) * .1; }
  const d = new Uint8ClampedArray(size * size * 4), at = (x, y) => H[((y + size) % size) * size + ((x + size) % size)]; let lo = 9, hi = -9; for (const v of B) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  let s = 5; for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4; s = (s * 16807) % 2147483647; d[i] = 127.5 + (at(x + 1, y) - at(x - 1, y)) * 620; d[i + 1] = 127.5 + (at(x, y + 1) - at(x, y - 1)) * 620; d[i + 2] = (B[y * size + x] - lo) / (hi - lo) * 255; d[i + 3] = s % 256; }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer), size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
