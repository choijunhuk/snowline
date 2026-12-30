// 눈 덮인 땅: 가까울수록 촘촘한 겹 그물, 패이는 자국, 눈판과 틈
import { HEIGHT, LIGHT, SHADE, THREE, U, mat } from "./gl.js";
import { GRID, STATE, gapFill, gapW, gapZ, slabThick } from "./rules.js";

/** 겹 그물: 한 겹마다 칸이 두 배로 커지고, 한 번에 그린다 */
function rings(n, levels, cell) {
  const pos = [], idx = [], half = n / 2; let base = 0;
  for (let l = 0; l < levels; l++) { const c = cell * 2 ** l, hole = l ? n / 4 - 3 : 0, off = -Math.round(half * .15); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pos.push(i - half, c, j - half); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i - half, z = j - half; if (hole && x >= -hole && x < hole && z >= off - hole && z < off + hole) continue; const a = base + j * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1; (i + j) % 2 ? idx.push(a, b, d, b, e, d) : idx.push(a, e, d, a, b, e); } base += (n + 1) ** 2; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
const VERT = /* glsl */`
uniform vec2 uMid; uniform float uHalf; varying vec3 vP; varying vec3 vC; varying float vCell;
${HEIGHT}
void main(){
  float cell=position.y; vec2 mid=floor(uMid.xy/(cell*2.)+uFwd()*0.)*cell*2.; vec2 g=position.xz*vec2(1.,uMid.y<0.?-1.:1.); mid=floor((uEye.xz*vec2(1.,-1.)+uMid*cell*uHalf)/(cell*2.))*cell*2.;
  vec2 e=abs(g)/uHalf; float mo=smoothstep(.8,.96,max(e.x,e.y)); vec2 odd=fract(g*.5)*2.; vec2 p=mid+(g-odd*mo)*cell; // p: 규칙의 x, z
  float h=land(p); vec3 c=crack(p); vC=c; vCell=cell;
  if(inPlay(p)>0.){ vec4 st=textureLod(tState,stateUv(p+warp(p)),0.); float s=textureLod(tS,playUv(p),0.).r*3.; h+=s*(1.-smoothstep(.2,.45,st.r)); float lump=textureLod(tM,p/9.,0.).b; h+=st.g*1.5*(.55+.9*lump);
    if(cell<3.){ float deep=c.x*mix(24.,.0,smoothstep(0.,1.,c.y)); h-=deep; }
    if(cell<.6){ vec2 near=abs(p-vec2(uFoot.x,-uFoot.z)); float k=smoothstep(23.,19.,max(near.x,near.y)); vec4 t=textureLod(tTrack,p/48.,0.); h+=(-.20*t.r+.13*t.g)*k; } }
  vP=vec3(p.x,h,-p.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`.replace("vec2 mid=floor(uMid.xy/(cell*2.)+uFwd()*0.)*cell*2.;", "vec2 mid;");
const FRAG = /* glsl */`
varying vec3 vP; varying vec3 vC; varying float vCell; uniform vec4 uBreak[3]; uniform float uFootAir;
${HEIGHT}
${SHADE}
vec3 h3(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
/** 갈라진 판의 이음매까지의 거리 */
float seam(vec2 p){ vec2 n=floor(p), f=p-n, mr=vec2(0.), mg=vec2(0.); float md=9.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j), r=g+h3(n+g).xy*.86+.07-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=g; } } md=9.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=mg+vec2(i,j), r=g+h3(n+g).xy*.86+.07-f; if(dot(mr-r,mr-r)>.0001) md=min(md,dot(.5*(mr+r),normalize(r-mr))); } return md; }
void main(){
  vec2 p=vec2(vP.x,-vP.z); vec3 V=uEye-vP; float dist=length(V); V/=dist; float play=inPlay(p);
  vec4 base; if(play>0.) base=texture2D(tN,playUv(p)); vec2 wu=(p-vec2(-1400.,-1000.))/8.;
  vec2 slope; float hz=-.2, hollow=0.; if(play<1.){ float e=9.; ivec2 S=ivec2(351,588); vec2 s2=vec2(rd(tW,wu+vec2(e/8.,0.),S)-rd(tW,wu-vec2(e/8.,0.),S),rd(tW,wu+vec2(0.,e/8.),S)-rd(tW,wu-vec2(0.,e/8.),S))/(2.*e); slope=s2; hz=-1.; }
  if(play>0.){ slope=mix(slope,base.rg,play); hz=mix(hz,base.b,play); hollow=base.a*play; } float steep=length(slope);
  vec4 n1=texture2D(tM,p/7.3), n2=texture2D(tM,p.yx/31.), n3=texture2D(tM,p/173.); float far=smoothstep(260.,20.,dist);
  vec4 st=vec4(0.); float slab=0., rim=0.; if(play>0.){ vec2 w=warp(p); st=texture2D(tState,stateUv(p+w)); vec2 su=playUv(p), t=1.25/vec2(1.25)/vec2(257.,2177.); slab=texture2D(tS,su).r*3.; vec2 ds=vec2(texture2D(tS,su+vec2(t.x,0.)).r-texture2D(tS,su-vec2(t.x,0.)).r,texture2D(tS,su+vec2(0.,t.y)).r-texture2D(tS,su-vec2(0.,t.y)).r)*3./2.5; float on=1.-smoothstep(.25,.4,st.r); slope+=ds*on; vec2 q=vec2(2.5,0.); float bx=texture2D(tState,stateUv(p+w+q.xy)).r-texture2D(tState,stateUv(p+w-q.xy)).r, bz=texture2D(tState,stateUv(p+w+q.yx)).r-texture2D(tState,stateUv(p+w-q.yx)).r; rim=clamp(length(vec2(bx,bz))*slab*.75,0.,1.)*on; slope+=-vec2(bx,bz)*slab*.35; slab*=on; }
  float bed=smoothstep(.2,.55,st.r)*play, heap=st.g*play; float drift=n3.b;
  // 잔물결. 눈판 위는 바람에 다져져 매끈하고, 쓸린 바닥은 아래로 긁혀 있다
  float gust=smoothstep(.52,.80,n3.b*.62+n2.b*.38); vec2 mic=(n1.rg-.5)*mix(.045,.30,gust)*far+vec2(n2.b-.5,texture2D(tM,p.yx/31.+.37).b-.5)*.62*smoothstep(1800.,60.,dist)+vec2(n3.b-texture2D(tM,p/173.+vec2(.02,0.)).b,n3.b-texture2D(tM,p/173.+vec2(0.,.02)).b)*1.7; mic*=mix(1.,.28,smoothstep(.2,.7,slab)); vec4 s1=texture2D(tM,vec2(p.x/3.1,p.y/41.)); mic=mix(mic,vec2((s1.r-.5)*1.1,(s1.g-.5)*.2)*far,bed); vec4 l1=texture2D(tM,p/11.); mic+=(l1.rg-.5)*heap*3.2;
  vec4 tr=vec4(0.); vec2 near=abs(p-vec2(uFoot.x,-uFoot.z)); float nk=smoothstep(23.5,20.,max(near.x,near.y)); if(nk>0.){ vec2 u=p/48.; float e=1./1024.; tr=texture2D(tTrack,u); vec2 a=texture2D(tTrack,u+vec2(e,0.)).rg-texture2D(tTrack,u-vec2(e,0.)).rg, b=texture2D(tTrack,u+vec2(0.,e)).rg-texture2D(tTrack,u-vec2(0.,e)).rg; vec2 g=vec2(-a.x*.20+a.y*.13,-b.x*.20+b.y*.13)/(2.*48./1024.); slope+=clamp(g,-2.2,2.2)*nk*smoothstep(22.,6.,dist); mic*=1.-.6*tr.r*nk; }
  vec3 N=normalize(vec3(-(slope.x+mic.x),1.,(slope.y+mic.y))), B=normalize(vec3(-slope.x,1.,slope.y));
  // 볕: 산등성이의 그늘은 해가 내려갈수록 올라온다
  float sun=smoothstep(-.012,.03,uElev-hz)*(play<1.&&play<=0.?1.:1.); float sh=sun; if(sh>0.&&dist<230.) sh*=shadeAt(vP+B*.03,.00012);
  float nl=dot(N,uSun), wrap=max((nl+.03)/1.03,0.); vec3 H=normalize(uSun+V); float ndh=max(dot(N,H),0.), fr=pow(1.-max(dot(B,V),0.),4.);
  float rock=smoothstep(1.12,1.42,steep+(n2.b-.5)*.75+(n1.b-.5)*.25+(n3.b-.5)*.5)*(1.-bed);
  vec3 alb=mix(vec3(.93,.94,.95),vec3(.80,.88,.945),bed*.75); alb*=.93+.1*drift; alb=mix(alb,vec3(.97),heap*.3);
  float occ=clamp(1.-hollow*.6,.5,1.15); vec3 amb=uShade*(.62+.38*B.y)*occ+uGlow*.10*max(dot(B,normalize(vec3(uSun.x,.1,uSun.z))),0.);
  vec3 lit=uSunCol*wrap*sh; vec3 col=alb*(amb+lit); col+=uSunCol*sh*(pow(ndh,14.)*.10+pow(ndh,70.)*(.10+.5*bed))*(.35+fr); float back=pow(max(dot(-V,normalize(vec3(uSun.x,0.,uSun.z))),0.),3.); col+=uSunCol*vec3(1.,.80,.58)*sh*fr*back*.95; // 역광에 타는 눈의 가장자리
  col+=uSunCol*vec3(1.,.55,.38)*sh*smoothstep(.35,.0,abs(nl+.02))*.07; // 볕의 가장자리에 도는 붉은 빛
  // 눈의 반짝임: 알갱이마다 다른 쪽을 본다
  if(dist<120.){ float cs=.0042*exp2(floor(log2(max(dist,1.5)/1.5))); vec2 id=floor(p/cs); vec3 r=h3(id); vec3 q=normalize(N+(r-.5)*1.5); float g=pow(max(dot(q,H),0.),900.)*step(.93,r.z); vec2 c=fract(p/cs)-.5; g*=smoothstep(.5,.15,length(c)); col+=mix(uSunCol,vec3(1.8),.35)*g*46.*sh*(1.-bed*.7)*smoothstep(120.,50.,dist); }
  // 자국의 바닥은 푸르고, 옆에 밀린 눈은 밝다
  col*=mix(vec3(1.),vec3(.70,.80,.93),clamp(tr.r*nk,0.,1.)*.75); col+=tr.g*nk*.05*uSunCol*sh;
  { vec2 fd=p-vec2(uFoot.x,-uFoot.z); float hgap=max(uFootAir,0.); col*=1.-.42*exp(-dot(fd,fd)/(.10+hgap*.5))*exp(-hgap*1.6); } // 발밑의 그늘
  col=mix(col,vec3(.105,.115,.14)*(.55+n1.b*.6+n2.b*.5)*(amb*2.4+uSunCol*max(dot(N,uSun),0.)*sh*1.1),rock*.93);
  // 눈판이 유리처럼 갈라진다
  if(slab>.04&&dist<260.){ float k=0.,pw=0.; for(int i=0;i<3;i++){ vec4 b=uBreak[i]; if(b.z>0.){ float d=length(p-b.xy)+(n2.b-.5)*7.; float a=smoothstep(b.z,b.z-3.,d); if(a>k){ k=a; pw=b.w; } } } if(k>0.){ float w=max(.022+.075*pw,dist*.0011), e=seam((p+(n1.b-.5)*1.5+(n2.b-.5)*3.)/6.4)*6.4, e2=seam((p+(n1.b-.5)*1.3)/2.3+7.)*2.3; float a=smoothstep(w,w*.3,e), c2=smoothstep(w*.55,w*.1,e2)*step(.45,n2.b)*pw; col=mix(col,vec3(.02,.10,.20)*(amb+.25),max(a,c2*.7)*k*.95*(1.-smoothstep(.05,.3,rim))); col+=uSunCol*sh*smoothstep(w*2.8,w*1.2,e)*(1.-a)*k*.35; } }
  // 금이 간 벽, 틈의 얼음
  float cut=smoothstep(.12,.6,rim); vec3 ice=mix(vec3(.26,.50,.68),vec3(.10,.30,.50),n1.b); col=mix(col,ice*(amb*1.5+lit*.35),cut*.85);
  if(vC.x>0.||vC.z<3.){ float open=1.-smoothstep(.55,.95,vC.y), deep=smoothstep(.0,-3.5,vC.z); vec3 band=mix(vec3(.30,.62,.78),vec3(.015,.07,.15),deep); band*=.75+.5*texture2D(tM,vec2(p.x/19.,vP.y/7.)).b; vec3 inside=band*(amb*1.7+uSunCol*.10*sh); inside=mix(inside,vec3(.80,.86,.93)*(.62+.6*n1.b)*(amb*.9+lit*.5),smoothstep(.15,.75,vC.y)*deep); col=mix(col,inside,smoothstep(.35,-.25,vC.z)*open); col=mix(col,vec3(.93)*(amb*.95+lit),smoothstep(1.6,.2,vC.z)*smoothstep(-.2,.3,vC.z)*open*.5); }
  // 바람에 쓸려 다니는 눈가루
  if(dist<340.){ vec2 q=vec2(p.x/9.+uTime*.9,p.y/70.+uTime*.07); float w=texture2D(tM,q).b*texture2D(tM,q*vec2(2.7,1.9)+uTime*.21).b; w=smoothstep(.30,.62,w)*smoothstep(14.,70.,dist)*smoothstep(340.,150.,dist); col=mix(col,uShade*.75+uSunCol*(.35+.5*pow(max(dot(-V,uSun),0.),3.))*sh+.02,w*.26*(1.-rock)); }
  // 산장의 불빛과 이마의 등
  float ll=length(uLamp.xyz-vP); col+=alb*vec3(1.,.62,.28)*uLamp.w/(1.+ll*ll*.02)*max(dot(N,normalize(uLamp.xyz+vec3(0.,1.5,0.)-vP)),0.);
  col=mix(col,col*vec3(.66,.78,.93),bed*smoothstep(200.,700.,dist)); // 멀리서도 무너진 자리가 보인다
  gl_FragColor=vec4(air(col,vP),1.);
}`;

export function makeSnow(r, low) {
  const n = low ? 72 : 152, mesh = new THREE.Mesh(rings(n, low ? 10 : 9, low ? .25 : .125), null); mesh.frustumCulled = false; const own = { uMid: { value: new THREE.Vector2(0, .3) }, uHalf: { value: n / 2 } };
  mesh.material = mat({ side: THREE.DoubleSide, vertexShader: LIGHT + VERT, fragmentShader: LIGHT + FRAG, uniforms: own });
  const f32 = (d, w, h) => { const t = new THREE.DataTexture(d, w, h, THREE.RedFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
  // 자국: 48미터가 되풀이되는 그림에 붓으로 판다
  const track = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); U.tTrack.value = track.texture;
  const MAXQ = 64, quad = new THREE.InstancedBufferGeometry(); quad.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]); const qa = new THREE.InstancedBufferAttribute(new Float32Array(MAXQ * 4), 4), qb = new THREE.InstancedBufferAttribute(new Float32Array(MAXQ * 4), 4); qa.setUsage(THREE.DynamicDrawUsage); qb.setUsage(THREE.DynamicDrawUsage); quad.setAttribute("a", qa); quad.setAttribute("b", qb);
  const brush = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, vertexShader: `attribute vec4 a,b; varying vec2 vU; varying vec4 vB; void main(){ vec2 d=b.xy, s=vec2(d.y,-d.x); vec2 p=a.xy+d*position.y*a.w+s*position.x*a.z; vU=position.xy; vB=b; gl_Position=vec4(p/24.-1.,0.,1.); }`, fragmentShader: `varying vec2 vU; varying vec4 vB; void main(){ float x=abs(vU.x), y=smoothstep(1.,.75,abs(vU.y)); float t=smoothstep(.55,.34,x)*y, w=smoothstep(.5,.66,x)*smoothstep(1.,.72,x)*y; float side=mix(1.,step(0.,vU.x*sign(vB.w))*1.7,min(1.,abs(vB.w))); gl_FragColor=vec4(t*vB.z,w*vB.z*side,0.,1.); }` });
  const pen = new THREE.Mesh(quad, brush); pen.frustumCulled = false; const wipe = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { r: { value: new THREE.Vector4() } }, vertexShader: `uniform vec4 r; void main(){ gl_Position=vec4(mix(r.xy,r.zw,position.xy*.5+.5),0.,1.); }`, fragmentShader: `void main(){ gl_FragColor=vec4(0.); }` })); wipe.frustumCulled = false;
  const ink = new THREE.Scene(), rub = new THREE.Scene(), cam = new THREE.Camera(); ink.add(pen); rub.add(wipe); let q = 0, seen = null; const wrap = (v) => ((v % 48) + 48) % 48;
  let state = null, bytes = null, gapData = null, M = null, gapTex = null;
  function put(x, z, half, len, dx, dz, deep, side) { for (const ox of [0, -48, 48]) for (const oz of [0, -48, 48]) { const u = wrap(x) + ox, v = wrap(z) + oz; if (u < -2 || u > 50 || v < -2 || v > 50 || q >= MAXQ) continue; qa.setXYZW(q, u, v, half, len); qb.setXYZW(q, dx, dz, deep, side); q++; } }
  return {
    mesh, own, /** 그물이 더 멀리 뻗는 쪽: 1 아래, -1 위 */ face(k) { own.uMid.value.y = .3 * k; },
    /** 새 산을 그림으로 옮긴다 */
    load(m, sunAz) {
      M = m; for (const k of ["tH", "tW", "tN", "tS", "tState", "tGap"]) U[k].value?.dispose(); const { nx, nz, step, x0, z0 } = GRID, H = m.H; U.tH.value = f32(H, nx, nz);
      const W = new Float32Array(351 * 588); for (let j = 0; j < 588; j++) for (let i = 0; i < 351; i++) W[j * 351 + i] = m.bare(-1400 + i * 8, -1000 + j * 8); U.tW.value = f32(W, 351, 588);
      const N = new Uint16Array(nx * nz * 4), half = THREE.DataUtils.toHalfFloat, T = new Uint8Array(nx * nz), sx = Math.sin(sunAz), sz = Math.cos(sunAz), wide = (x, z) => { const i = Math.max(0, Math.min(350, Math.round((x + 1400) / 8))), j = Math.max(0, Math.min(587, Math.round((z + 1000) / 8))); return W[j * 351 + i]; };
      const at = (i, j) => H[Math.max(0, Math.min(nz - 1, j)) * nx + Math.max(0, Math.min(nx - 1, i))], D = [4, 8, 14, 22, 32, 45, 62, 84, 112, 150, 210, 300, 430];
      // 지평선은 성긴 칸에서 재고 사이를 잇는다
      const cs = 3, cw = Math.ceil(nx / cs) + 1, ch = Math.ceil(nz / cs) + 1, Z = new Float32Array(cw * ch); for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const x = x0 + i * cs * step, z = z0 + j * cs * step, h = at(i * cs, j * cs) + .3; let t = -.5; for (const d of D) { const X = x + sx * d, Y = z + sz * d, gi = Math.round((X - x0) / step), gj = Math.round((Y - z0) / step), y = gi >= 0 && gi < nx && gj >= 0 && gj < nz ? H[gj * nx + gi] : wide(X, Y); t = Math.max(t, (y - h) / d); } Z[j * cw + i] = t; }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 4, u = i / cs, v = j / cs, a = Math.floor(u), b = Math.floor(v), fu = u - a, fv = v - b, c = b * cw + a; N[k] = half((at(i + 1, j) - at(i - 1, j)) / (2 * step)); N[k + 1] = half((at(i, j + 1) - at(i, j - 1)) / (2 * step)); N[k + 2] = half((Z[c] * (1 - fu) + Z[c + 1] * fu) * (1 - fv) + (Z[c + cw] * (1 - fu) + Z[c + cw + 1] * fu) * fv); N[k + 3] = half((at(i + 7, j) + at(i - 7, j) + at(i, j + 7) + at(i, j - 7)) / 4 - at(i, j)); }
      for (const b of m.slabs) for (let j = Math.floor((b.z - b.len * .15 - z0) / step); j < (b.z + b.len * 1.2 - z0) / step; j++) for (let i = Math.max(0, Math.floor((b.x - b.w * .6 - x0) / step)); i < Math.min(nx, (b.x + b.w * .6 - x0) / step); i++) T[j * nx + i] = Math.max(T[j * nx + i], slabThick(b, x0 + i * step, z0 + j * step) / 3 * 255);
      const tn = new THREE.DataTexture(N, nx, nz, THREE.RGBAFormat, THREE.HalfFloatType), ts = new THREE.DataTexture(T, nx, nz, THREE.RedFormat); ts.unpackAlignment = 1; for (const t of [tn, ts]) { t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; } U.tN.value = tn; U.tS.value = ts;
      bytes = new Uint8Array(STATE.nx * STATE.nz * 4); state = new THREE.DataTexture(bytes, STATE.nx, STATE.nz); state.minFilter = state.magFilter = THREE.LinearFilter; state.needsUpdate = true; U.tState.value = state;
      const rowsN = Math.max(2, m.gaps.length * 2); gapData = new Float32Array(256 * rowsN * 4); gapTex = new THREE.DataTexture(gapData, 256, rowsN, THREE.RGBAFormat, THREE.FloatType); gapTex.minFilter = gapTex.magFilter = THREE.NearestFilter; U.tGap.value = gapTex; U.uGaps.value = m.gaps.length; m.gaps.forEach((g, i) => { const k = (i * 2 + 1) * 1024; gapData[k] = g.z; gapData[k + 1] = g.w; gapData[k + 2] = g.x; gapData[k + 3] = g.half; for (let j = 0; j < 256; j++) { const x = g.x + (j / 255 * 2 - 1) * g.half, o = (i * 512 + j) * 4; gapData[o] = gapZ(g, x); gapData[o + 1] = gapW(g, x) / 2; } }); this.gaps();
    },
    gaps() { M.gaps.forEach((g, i) => { for (let k = 0; k < 256; k++) { const x = g.x + (k / 255 * 2 - 1) * g.half, o = (i * 512 + k) * 4; gapData[o + 2] = gapFill(g, x); } }); gapTex.needsUpdate = true; },
    /** 쓸리고 쌓인 눈을 화면으로 옮긴다 */
    sync(run) { const [a, b] = run.dirty; if (b < a) return; for (let k = a * STATE.nx; k < (b + 1) * STATE.nx; k++) { bytes[k * 4] = run.bed[k]; bytes[k * 4 + 1] = run.heap[k]; } run.dirty[0] = 1e9; run.dirty[1] = -1; state.needsUpdate = true; this.gaps(); },
    clear() { bytes.fill(0); state.needsUpdate = true; this.gaps(); seen = null; },
    groove: put,
    /** 새로 들어온 띠를 지우고 붓질을 한다 */
    ink(x, z) {
      const was = r.getRenderTarget(), auto = r.autoClear; r.autoClear = false; r.setRenderTarget(track); if (!seen || Math.abs(x - seen[0]) > 20 || Math.abs(z - seen[1]) > 20) { r.setClearColor(0, 0); r.clear(); seen = [x, z - 1]; }
      const strip = (from, to, axis) => { for (const o of [-48, 0, 48]) { const a = wrap(from) + o, b = a + to - from; if (b < 0 || a > 48) continue; const s = a / 24 - 1, e = b / 24 - 1; axis ? wipe.material.uniforms.r.value.set(-1, s, 1, e) : wipe.material.uniforms.r.value.set(s, -1, e, 1); r.render(rub, cam); } };
      if (Math.abs(z - seen[1]) > .5) { z > seen[1] ? strip(seen[1] + 23.5, z + 24, 1) : strip(z - 24, seen[1] - 23.5, 1); seen[1] = z; } if (Math.abs(x - seen[0]) > .5) { x > seen[0] ? strip(seen[0] + 23.5, x + 24, 0) : strip(x - 24, seen[0] - 23.5, 0); seen[0] = x; }
      if (q) { quad.instanceCount = q; qa.needsUpdate = qb.needsUpdate = true; r.render(ink, cam); q = 0; } r.setRenderTarget(was); r.autoClear = auto;
    },
  };
}
