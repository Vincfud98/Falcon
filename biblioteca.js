/* ═══════════ BIBLIOTECA DO CACD (16/12/2026, maquete v6 aprovada pelo dono em 16/12) ═══════════
   As estantes por matéria e módulo, o livro que sai da estante e abre em páginas, e as três prateleiras de cada aluno.
   Quem carrega é a BibliotecaPorta (index.html), só para quem abre #/biblioteca. Dados: aluno.biblioteca() (SQL 242).
   A página vive em dois shadow roots (um no lugar da página, outro por cima de tudo, para o livro aberto): o estilo da
   Biblioteca não encosta no do app, nem o do app no dela. */
window.BibliotecaTela = (() => {
'use strict';
const doc = document;

/* A folha que vira (15/12/2026). Dois pedaços:
   1. pinta(): desenha uma página da tela (texto, linhas, caixas, ícones) numa imagem, com as mesmas letras e cores;
   2. desenha(): enrola essa imagem num cilindro, em 3D (WebGL). O eixo do cilindro sai do ponto em que a pessoa pega a folha:
      pela ponta, a dobra é inclinada e fechada; pelo meio, a folha sobe reta e com a curva mais larga.
   Sem WebGL, quem usa troca a página sem o efeito (ok = false). */
const Folha = (() => {
  const doc = document, PI = Math.PI;
  const cv = doc.createElement('canvas');
  cv.className = 'lv-gl'; cv.setAttribute('aria-hidden', 'true'); cv.hidden = true;
  const FOLGA = { x: 70, y: 110 };   // a folha levantada passa um pouco da borda do livro
  let gl = null, U = {}, nIdx = 0, tA, tB, tS, fb, G = null;

  /* ---------- 1. a página vira imagem ---------- */
  const some = c => !c || c === 'transparent' || /^rgba\(\d+, \d+, \d+, 0\)$/.test(c);
  function pinta(pg, lado, papel, dobra, dpr) {
    const b0 = pg.getBoundingClientRect(), W = Math.round(b0.width), H = Math.round(b0.height);
    const t = doc.createElement('canvas'); t.width = Math.round(W * dpr); t.height = Math.round(H * dpr);
    t.className = 'lv-tela'; pg.append(t);   // dentro da página, o canvas herda o mesmo alisamento de letra da tela
    const c = t.getContext('2d'); c.scale(dpr, dpr);
    c.fillStyle = papel; c.fillRect(0, 0, W, H);
    const alfas = new Map([[pg, 1]]);
    const alfa = el => { if (alfas.has(el)) return alfas.get(el); const v = (el.parentElement ? alfa(el.parentElement) : 1) * +getComputedStyle(el).opacity; alfas.set(el, v); return v; };
    const R = el => { const r = el.getBoundingClientRect(); return { x: r.left - b0.left, y: r.top - b0.top, w: r.width, h: r.height }; };
    const els = [...pg.querySelectorAll('*')].filter(x => x !== t);
    for (const el of els) {
      if (el.closest('svg') && el.tagName !== 'svg') continue;
      const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none') continue;
      const r = R(el); if (!r.w || !r.h || s.clip === 'rect(0px, 0px, 0px, 0px)') continue;
      c.globalAlpha = alfa(el);
      if (el.tagName === 'svg') { icone(c, el, r); continue; }
      if (el.classList.contains('sw')) { fita(c, el, r, s); continue; }
      if (el.classList.contains('leg-dia')) { losango(c, r, el.offsetWidth); continue; }
      const raio = parseFloat(s.borderTopLeftRadius) || 0;
      if (!some(s.backgroundColor)) { c.fillStyle = s.backgroundColor; c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, raio); c.fill(); }
      const L = ['Top', 'Right', 'Bottom', 'Left'].map(k => ({ w: s['border' + k + 'Style'] === 'none' ? 0 : parseFloat(s['border' + k + 'Width']) || 0, c: s['border' + k + 'Color'], d: s['border' + k + 'Style'] === 'dashed' }));
      if (L.every(l => l.w && !some(l.c)) && L.every(l => l.w === L[0].w)) {
        c.strokeStyle = L[0].c; c.lineWidth = L[0].w; c.setLineDash(L[0].d ? [3, 3] : []); c.beginPath(); c.roundRect(r.x + L[0].w / 2, r.y + L[0].w / 2, r.w - L[0].w, r.h - L[0].w, raio); c.stroke(); c.setLineDash([]);
      } else {
        const cx = [[r.x, r.y, r.w, L[0].w], [r.x + r.w - L[1].w, r.y, L[1].w, r.h], [r.x, r.y + r.h - L[2].w, r.w, L[2].w], [r.x, r.y, L[3].w, r.h]];
        L.forEach((l, i) => { if (l.w && !some(l.c)) { c.fillStyle = l.c; c.fillRect(...cx[i]); } });
      }
    }
    const tw = doc.createTreeWalker(pg, NodeFilter.SHOW_TEXT), rg = doc.createRange();
    c.textBaseline = 'alphabetic'; c.fontKerning = 'normal'; if ('textRendering' in c) c.textRendering = 'optimizeLegibility';
    for (let n; (n = tw.nextNode());) {
      if (!n.data.trim()) continue;
      const el = n.parentElement; if (el.closest('svg')) continue;
      const s = getComputedStyle(el); if (s.visibility === 'hidden') continue;
      const ls = []; let l = null;
      for (const m of n.data.matchAll(/\S+/g)) {
        rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
        const q = rg.getClientRects()[0]; if (!q) continue;
        if (l && Math.abs(q.top - l.q.top) < 3) { l.t += ' ' + m[0]; l.dir = q.right; } else ls.push(l = { t: m[0], q, dir: q.right });
      }
      if (!ls.length) continue;
      c.globalAlpha = alfa(el); c.fillStyle = s.color;
      c.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      if ('letterSpacing' in c) c.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
      const asc = c.measureText('Ag').fontBoundingBoxAscent, up = s.textTransform === 'uppercase';
      for (const k of ls) {
        const x = k.q.left - b0.left, y = k.q.top - b0.top + asc;
        const tx = up ? k.t.toUpperCase() : k.t, esp = parseFloat(s.letterSpacing) || 0;
        if (esp && !('letterSpacing' in c)) { let cx = x; for (const ch of tx) { c.fillText(ch, cx, y); cx += c.measureText(ch).width + esp; } }   // Safari antigo
        else c.fillText(tx, x, y);
        if (s.textDecorationLine.includes('underline')) c.fillRect(x, y + (parseFloat(s.textUnderlineOffset) || 2), k.dir - k.q.left, 1);
      }
    }
    // a sombra da dobra do livro, do lado de dentro (o mesmo ::after da página)
    c.globalAlpha = 1; const f = W * .08, g = lado === 'e' ? c.createLinearGradient(W - f, 0, W, 0) : c.createLinearGradient(f, 0, 0, 0);
    if (dobra) { g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, dobra); c.fillStyle = g; c.fillRect(lado === 'e' ? W - f : 0, 0, f, H); }
    t.remove();
    return t;
  }
  function icone(c, el, r) {
    const vb = (el.getAttribute('viewBox') || '0 0 24 24').split(/[\s,]+/).map(Number), k = Math.min(r.w / vb[2], r.h / vb[3]);
    c.save(); c.translate(r.x + (r.w - vb[2] * k) / 2 - vb[0] * k, r.y + (r.h - vb[3] * k) / 2 - vb[1] * k); c.scale(k, k);
    c.lineCap = 'round'; c.lineJoin = 'round';
    el.querySelectorAll('path').forEach(p => {
      const s = getComputedStyle(p), d = new Path2D(p.getAttribute('d'));
      if (s.fill !== 'none' && !some(s.fill)) { c.fillStyle = s.fill; c.fill(d); }
      if (s.stroke !== 'none' && !some(s.stroke)) { c.strokeStyle = s.stroke; c.lineWidth = parseFloat(s.strokeWidth) || 1; c.stroke(d); }
    });
    c.restore();
  }
  function fita(c, el, r, s) {
    c.save(); c.beginPath(); [[0, 0], [1, 0], [1, 1], [.5, .74], [0, 1]].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](r.x + x * r.w, r.y + y * r.h)); c.closePath(); c.clip();
    if (el.classList.contains('rb-falta')) { c.fillStyle = getComputedStyle(el).getPropertyValue('--coral') || '#e39a7f'; for (let y = 0; y < r.h; y += 5) c.fillRect(r.x, r.y + y, r.w, 3); }
    else if (el.classList.contains('parte')) { const cor = getComputedStyle(el).getPropertyValue('--green').trim(); c.fillStyle = cor; c.fillRect(r.x, r.y, r.w, r.h * .5); const al = c.globalAlpha; c.globalAlpha = al * .3; c.fillRect(r.x, r.y + r.h * .5, r.w, r.h * .5); c.globalAlpha = al; }
    else { c.fillStyle = s.backgroundColor; c.fillRect(r.x, r.y, r.w, r.h); }
    c.restore();
  }
  function losango(c, r, l) {
    c.save(); c.translate(r.x + r.w / 2, r.y + r.h / 2); c.rotate(PI / 4);
    const g = c.createLinearGradient(-l / 2, -l / 2, l / 2, l / 2); g.addColorStop(0, '#f0d9a8'); g.addColorStop(1, '#b08d57');
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-l / 2 - 1, -l / 2 - 1, l + 2, l + 2); c.fillStyle = g; c.fillRect(-l / 2, -l / 2, l, l); c.restore();
  }

  /* ---------- 2. a folha em 3D ---------- */
  const VS = `attribute vec2 a;uniform vec2 uT,uC,uN,uL,uO;uniform float uR,uDir,uCx,uPasso;uniform vec2 uJ;varying vec2 vU;varying float vT,vZ,vS;
void main(){if(uPasso>2.5){vU=a;vT=vZ=vS=0.;gl_Position=vec4(a*2.-1.,0.,1.);return;}vec2 p=a*uT;float s=dot(p-uC,uN),z=0.,al=s,t=0.;
if(s>0.){if(s<3.14159265*uR){t=s/uR;al=uR*sin(t);z=uR*(1.-cos(t));}else{t=3.14159265;al=3.14159265*uR-s;z=2.*uR;}}
p+=uN*(al-s);vU=a;vT=t;vZ=z;vS=s;p.x*=uDir;
vec2 c=vec2(uCx,uT.y*.5);if(uPasso>1.5)p+=uJ*z;else p=c+(p-c)*(2800./(2800.-z));
vec2 q=p+uO;gl_Position=vec4(q.x/uL.x*2.-1.,1.-q.y/uL.y*2.,uPasso>1.5?0.:-z/2000.,1.);}`;
  const FS = `precision highp float;uniform sampler2D tA,tB,tS;uniform float uDir,uPasso,uEsc,uSom;uniform vec2 uT,uPx;varying vec2 vU;varying float vT,vZ,vS;
void main(){if(uPasso>2.5){float s=0.,n=0.;for(int i=-3;i<=3;i++)for(int j=-3;j<=3;j++){vec2 d=vec2(float(i),float(j));float w=exp(-dot(d,d)/6.);s+=texture2D(tS,vU+d*uPx).a*w;n+=w;}gl_FragColor=vec4(0.,0.,0.,s/n);return;}
if(uPasso<.5){if(vS>0.)discard;}else if(vS<=0.)discard;
if(uPasso>1.5){gl_FragColor=vec4(0.,0.,0.,uSom*smoothstep(0.,16.,vZ));return;}
float d=uDir>0.?vU.x:1.-vU.x;bool f=vT<1.5707963;
vec3 c=f?texture2D(tA,vec2(d,vU.y)).rgb:texture2D(tB,vec2(1.-d,vU.y)).rgb;
float sn=sin(min(vT,3.14159265)),lev=smoothstep(0.,20.,vZ);
c*=1.-mix(.34,.5,uEsc)*sn*sn*sn;
c+=mix(vec3(.05),vec3(.115,.1,.078),uEsc)*exp(-pow((vT-2.3)/.36,2.))*lev;
vec2 e=min(vU,1.-vU)*uT;float bo=1.-smoothstep(.4,1.5,min(e.x+(vU.x<.5?9.:0.),e.y));
c+=mix(vec3(-.12),vec3(.13,.115,.09),uEsc)*bo*lev;
gl_FragColor=vec4(c,1.);}`;
  function liga() {
    gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
    if (!gl) return false;
    const sh = (tp, s) => { const x = gl.createShader(tp); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    ['uT', 'uC', 'uN', 'uL', 'uO', 'uR', 'uDir', 'uCx', 'uPasso', 'uJ', 'uEsc', 'uSom', 'uPx', 'tA', 'tB', 'tS'].forEach(k => { U[k] = gl.getUniformLocation(pr, k); });
    const nx = 110, ny = 70, v = [], ix = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(i / nx, j / ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; ix.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); nIdx = ix.length;
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const tex = u => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(p => gl.texParameteri(gl.TEXTURE_2D, ...p)); return t; };
    tA = tex(0); tB = tex(1); tS = tex(2); gl.uniform1i(U.tA, 0); gl.uniform1i(U.tB, 1); gl.uniform1i(U.tS, 2); fb = gl.createFramebuffer();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  }
  const api = {
    cv, pinta, ok: false,
    /* W, H: a folha em px da tela; x, y: onde fica a lombada (o topo dela) dentro de "casa"; solo: uma página só (celular) */
    arma(o) {
      G = o; const d = o.dpr;
      const l = (o.solo ? o.W : o.W * 2) + FOLGA.x * 2, a = o.H + FOLGA.y * 2;
      cv.width = Math.round(l * d); cv.height = Math.round(a * d);
      Object.assign(cv.style, { left: o.x - (o.solo ? 0 : o.W) - FOLGA.x + 'px', top: o.y - FOLGA.y + 'px', width: l + 'px', height: a + 'px' });
      if (cv.parentNode !== o.casa) o.casa.append(cv);
      [[0, o.A], [1, o.B]].forEach(([u, t]) => { gl.activeTexture(gl.TEXTURE0 + u); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t); });
      G.sw = Math.round(l / 5); G.sh = Math.round(a / 5);
      gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, G.sw, G.sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tS, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.uniform2f(U.uPx, 1.15 / G.sw, 1.15 / G.sh);
      gl.uniform2f(U.uT, o.W, o.H); gl.uniform2f(U.uL, l, a); gl.uniform2f(U.uO, (o.solo ? 0 : o.W) + FOLGA.x, FOLGA.y);
      gl.uniform1f(U.uDir, o.dir); gl.uniform1f(U.uCx, o.solo ? o.W / 2 : 0); gl.uniform1f(U.uEsc, o.escuro ? 1 : 0);
    },
    /* px: onde está a borda de fora da folha, medida da lombada (W = deitada no lugar, -W = virada); yg: a altura em que ela foi pega; py: a altura do ponteiro */
    curva(px, yg, py) {
      const { W, H } = G, v = Math.max(0, W - px), pr = Math.min(1, v / (2 * W)), gy = Math.max(-1, Math.min(1, yg / H * 2 - 1)), pt = Math.sign(gy) * Math.pow(Math.abs(gy), 1.6);
      let fi = pt * (.5 * Math.pow(1 - pr, 7) + .34 * (1 - pr)) + Math.atan2(yg - py, Math.max(v, 90)) * .8 * Math.pow(1 - pr, .7);
      let R = Math.min(W * (.155 - .06 * Math.abs(pt)), v / PI, Math.max(0, (W + px) / PI * .8));
      fi = Math.max(-1, Math.min(1, fi));
      for (let i = 0; i < 4; i++) {           // a folha está presa na lombada: a dobra não pode passar dela
        const cs = Math.cos(fi), c = Math.max(.01, W - (v / cs + PI * R) / 2 / cs), lim = fi > 0 ? Math.atan2(c, Math.max(1, H - yg)) : -Math.atan2(c, Math.max(1, yg));
        if (Math.abs(fi) <= Math.abs(lim) + 1e-3) return { fi, R, c };
        fi = lim * .98;
      }
      return { fi: 0, R, c: Math.max(0, W - (v + PI * R) / 2) };
    },
    desenha(px, yg, py) {
      const k = api.curva(px, yg, py);
      gl.uniform2f(U.uC, k.c, yg); gl.uniform2f(U.uN, Math.cos(k.fi), Math.sin(k.fi)); gl.uniform1f(U.uR, Math.max(k.R, .001));
      const passa = n => { gl.uniform1f(U.uPasso, n); gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0); };
      gl.clearColor(0, 0, 0, 0); gl.disable(gl.DEPTH_TEST);
      // a sombra, somada em vários pontos de luz numa tela pequena
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.viewport(0, 0, G.sw, G.sh); gl.clear(gl.COLOR_BUFFER_BIT);
      const N = 30; gl.uniform1f(U.uSom, (G.escuro ? .95 : .42) / N);
      for (let i = 0; i < N; i++) { const a = i * 2.399963, r = .55 * Math.sqrt((i + .5) / N); gl.uniform2f(U.uJ, Math.cos(a) * r + .06, Math.sin(a) * r + .16); passa(2); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, tS);
      gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      passa(0); passa(3);
      gl.enable(gl.DEPTH_TEST); passa(1);
    },
  };
  try { api.ok = liga(); } catch (e) { console.warn('folha em 3D indisponível:', e.message); }
  return api;
})();

const LOGO = `<svg viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg"><g transform="translate(0,600) scale(0.1,-0.1)" stroke="none"><path d="M1805 4190 l-1190 -1190 1193 -1192 1192 -1193 1192 1192 1193 1193 -1190 1190 c-654 654 -1192 1190 -1195 1190 -3 0 -540 -535 -1195 -1190z m1375 875 l175 -175 -178 -178 -177 -177 -177 177 -178 178 175 175 c96 96 177 175 180 175 3 0 84 -79 180 -175z m-390 -390 l175 -175 -695 -698 c-382 -383 -712 -712 -733 -731 l-37 -33 -175 178 -175 179 727 727 c400 401 730 728 733 728 3 0 84 -79 180 -175z m1335 -555 l730 -730 -178 -177 -177 -178 -732 732 -733 733 175 175 c96 96 177 175 180 175 3 0 334 -328 735 -730z m-1215 134 c-33 -87 -117 -312 -187 -499 -70 -187 -127 -341 -128 -343 -1 -1 -188 -72 -416 -158 -228 -86 -454 -171 -504 -190 -49 -19 -94 -34 -100 -34 -5 0 305 315 690 700 385 385 701 696 703 692 1 -5 -25 -81 -58 -168z m1516 -1222 c-2 -2 -75 24 -162 56 -88 33 -305 115 -484 181 -179 67 -336 127 -350 134 -13 7 -30 28 -37 47 -7 19 -88 238 -181 485 -94 248 -173 461 -177 475 -4 15 269 -251 694 -675 385 -384 699 -701 697 -703z m-1227 798 c77 -206 147 -394 156 -416 16 -39 22 -43 113 -79 83 -32 546 -206 804 -301 43 -16 74 -32 70 -36 -4 -4 -128 -52 -277 -107 -148 -54 -349 -129 -445 -166 -96 -37 -190 -72 -209 -78 -42 -14 -33 5 -206 -457 -75 -201 -150 -402 -167 -447 -17 -46 -34 -83 -37 -83 -4 0 -25 51 -49 113 -310 831 -315 844 -328 856 -8 8 -154 63 -851 324 -62 23 -113 44 -113 48 0 4 197 80 438 170 550 205 535 198 549 240 6 19 48 131 93 249 44 118 115 307 157 420 41 113 82 221 90 240 l14 35 29 -75 c16 -41 92 -244 169 -450z m-1906 -648 c92 -93 167 -173 167 -178 0 -10 -334 -347 -348 -351 -4 -2 -86 76 -182 172 l-174 176 174 174 c96 96 179 175 185 175 5 0 85 -76 178 -168z m3777 -7 l175 -175 -178 -177 -177 -178 -175 175 c-96 96 -175 178 -175 183 0 9 341 347 350 347 3 0 84 -79 180 -175z m-3302 -272 c97 -37 323 -121 501 -188 l324 -121 189 -504 c104 -276 187 -506 186 -509 -2 -3 -316 308 -700 692 -383 383 -692 697 -687 697 5 0 89 -30 187 -67z m1966 -632 c-384 -385 -700 -696 -702 -693 -1 4 83 234 187 512 188 497 190 504 223 516 18 7 148 56 288 108 140 52 350 131 465 175 116 44 216 80 224 81 8 0 -301 -315 -685 -699z m-1499 -36 c399 -399 725 -729 725 -733 0 -4 -78 -85 -174 -181 l-174 -173 -732 732 -732 733 173 173 c96 96 177 174 182 174 4 0 333 -326 732 -725z m2445 550 l175 -175 -731 -731 -730 -730 -177 175 c-97 96 -177 176 -177 178 0 7 1453 1458 1459 1458 4 0 85 -79 181 -175z m-1330 -1670 c0 -6 -79 -89 -175 -185 l-175 -175 -176 178 c-135 136 -174 180 -165 190 6 8 85 89 177 181 l167 168 173 -173 c96 -96 174 -178 174 -184z"/><path d="M2865 3409 c-168 -58 -280 -203 -292 -378 -13 -180 86 -345 255 -424 62 -29 75 -31 173 -32 101 0 108 1 180 37 98 49 162 113 207 207 112 234 -9 514 -257 591 -83 26 -187 26 -266 -1z m246 -40 c32 -8 40 -17 71 -81 20 -40 38 -86 42 -101 l7 -28 -103 3 -103 3 -3 99 c-1 55 -1 105 2 112 5 12 11 12 87 -7z m-131 -99 l0 -111 -102 3 c-120 3 -117 -1 -66 110 41 91 58 104 136 107 l32 1 0 -110z m-210 28 c0 -2 -11 -32 -24 -68 -22 -59 -26 -65 -55 -68 -49 -5 -38 28 38 111 20 22 42 35 41 25z m506 -30 c33 -36 74 -92 74 -103 0 -3 -16 -5 -37 -3 -34 3 -37 6 -53 53 -9 28 -20 58 -25 68 -12 27 8 20 41 -15z m-566 -265 l0 -113 -39 0 c-46 0 -51 11 -51 110 0 105 6 115 67 115 23 0 23 -1 23 -112z m268 0 l3 -113 -110 0 -110 0 -7 46 c-7 49 -1 155 11 174 4 7 42 10 108 8 l102 -3 3 -112z m262 91 c11 -28 13 -146 4 -181 -6 -22 -11 -23 -115 -23 l-109 0 0 108 c0 60 3 112 7 115 3 4 51 7 105 7 97 0 99 -1 108 -26z m129 11 c9 -10 20 -109 15 -138 -13 -79 -12 -77 -52 -77 l-38 0 0 113 0 114 35 -4 c19 -2 37 -6 40 -8z m-625 -323 c10 -31 20 -63 23 -70 4 -11 1 -12 -15 -3 -22 12 -92 103 -92 120 0 6 15 11 33 11 30 0 33 -3 51 -58z m236 -52 l0 -110 -30 0 c-59 0 -94 23 -127 86 -17 32 -36 76 -41 97 l-10 37 104 0 104 0 0 -110z m244 83 c-4 -16 -22 -59 -41 -96 -27 -55 -41 -71 -70 -83 -19 -8 -47 -14 -62 -12 l-26 3 -3 108 -3 107 106 0 105 0 -6 -27z m112 -1 c-19 -36 -92 -119 -100 -111 -3 3 4 30 15 60 11 30 22 60 24 67 2 6 20 12 40 12 l36 0 -15 -28z"/></g></svg>`;
const PAGINA = `<main class="bib">
  <section class="bib-hero">
    <div class="bib-hero-txt">
      <span class="s-label">Biblioteca</span>
      <h1 class="bib-t">Biblioteca do CACD</h1>
      <p class="bib-lede">Para cada parte do edital, as obras que bastam para começar e as que servem para aprofundar. Puxe um livro da estante para ver a capa e guarde-o numa das suas três prateleiras.</p>
    </div>
    <dl class="bib-num" id="bibNum"></dl>
  </section>

  <div class="bib-bar" id="bibBar">
    <div class="seg" role="tablist" aria-label="Vista">
      <button class="seg-btn is-active" type="button" role="tab" aria-selected="true" data-vista="estantes">Estantes</button>
      <button class="seg-btn" type="button" role="tab" aria-selected="false" data-vista="minhas">Minhas prateleiras <span class="seg-n" id="nMinhas">0</span></button>
    </div>
    <div class="seg" role="group" aria-label="Nível" id="segNivel">
      <button class="seg-btn is-active" type="button" data-nivel="todos">Todos</button>
      <button class="seg-btn" type="button" data-nivel="base">Para começar</button>
      <button class="seg-btn" type="button" data-nivel="apro">Para aprofundar</button>
    </div>
    <label class="busca">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
      <span class="sr">Buscar livro ou autor</span>
      <input class="input" id="busca" type="search" placeholder="Buscar livro ou autor" autocomplete="off">
    </label>
  </div>

  <div class="bib-corpo">
    <aside class="idx" id="idx" aria-label="Matérias"></aside>
    <div class="bib-main">
      <div id="vEstantes"></div>
      <div id="vMinhas" hidden></div>
    </div>
  </div>
</main>`;
const POR_CIMA = `<div class="dica" id="dica" role="tooltip" hidden></div>

<div class="ov" id="ov" role="dialog" aria-modal="true" hidden>
  <div class="ov-scrim" id="ovScrim"></div>
  <div class="ov-chao" id="ovChao"></div>
  <p class="ov-giro" id="ovGiro"></p>
  <div class="fly" id="fly"><div class="flt" id="flt"></div></div>
  <div class="lv" id="lv" tabindex="-1" hidden></div>
  <p class="sr" id="lvAviso" aria-live="polite"></p>
  <div class="ov-nav" id="ovNav">
    <button class="ov-ib" type="button" id="ovAnt" aria-label="Livro anterior da prateleira"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    <span class="ov-pos" id="ovPos"></span>
    <button class="ov-ib" type="button" id="ovProx" aria-label="Próximo livro da prateleira"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
  </div>
  <button class="ov-ib ov-x" type="button" id="ovX" aria-label="Fechar e devolver o livro à estante"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
  <div class="pula" id="pula" role="dialog" aria-label="Ir para uma página" hidden></div>
  <div class="pf-ov" id="pf" hidden></div>
</div>

<div class="toast" id="toast" role="status" aria-live="polite"></div>`;

/* o pacote do servidor no formato que a página usa */
function traduz(E) {
  const cod = u => E.unid[u][0], cita = {}, li = {};
  Object.keys(E.cita).forEach(id => { cita[id] = E.cita[id].filter(u => E.unid[u]).map(cod); });
  /* cada linha de leitura: [tema, capítulos, onde, unidades que citam o livro ali, conferir, capítulo da Falcon, para quê] */
  Object.keys(E.li).forEach(id => {
    const us = (E.cita[id] || []).filter(u => E.unid[u]);
    li[id] = E.li[id].map(([m, ts]) => [String(m), ts.map(([t, caps, onde, conf, cap, pq]) => [t, caps, onde, us.filter(u => (cap ? E.unid[u][2] === cap : String(E.unid[u][3]) === String(m))).map(cod), conf, cap, pq])]);
  });
  return {
    equipe: !!E.equipe, mats: E.mats.map(m => [m[0], m[1]]), sid: Object.fromEntries(E.mats.map(m => [m[0], m[2]])), mods: E.mods, obras: E.obras, pl: E.pl,
    fc: Object.fromEntries(E.fc), fco: Object.fromEntries(E.fc.map((c, i) => [c[0], i])), temas: E.temas, pais: E.pais, sm: E.sm, li, cita, x: E.x || {},
    unid: Object.fromEntries(Object.values(E.unid).map(u => [u[0], u[1]])), pf: Object.fromEntries(E.pf.map(p => [p.id, p])),
  };
}

/* ctx (o que a Biblioteca precisa do app): tem(matéria), temBanco(matéria), banco(matéria, módulo), unidades(matéria, módulo),
   grava(livro, linha | null), marcaEndereco() = o endereço mudou sem sair da página, atras(elemento) = está na página de trás */
function cria(E, estilo, ctx) {
const D = traduz(E);
const casa = doc.createElement('div'), sobre = doc.createElement('div');
casa.className = 'bib-viva'; sobre.className = 'bib-cima'; sobre.hidden = true;
const R1 = casa.attachShadow({ mode: 'open' }), R2 = sobre.attachShadow({ mode: 'open' });
R1.innerHTML = `<style>${estilo}</style>${PAGINA}`; R2.innerHTML = `<style>${estilo}</style>${POR_CIMA}`;
doc.body.append(sobre);
const $ = (s, el) => (el ? el.querySelector(s) : R1.querySelector(s) || R2.querySelector(s));
const $$ = (s, el) => (el ? [...el.querySelectorAll(s)] : [...R1.querySelectorAll(s), ...R2.querySelectorAll(s)]);
const alvoDe = e => e.composedPath()[0];   // o elemento de verdade, mesmo dentro do shadow root
const capaDe = (id, mais = '') => { const o = OB[id]; return o.img ? `<img src="${esc(o.img)}" alt=""${mais}>` : `<span class="sem-capa" style="--c:${o.cor}"><b>${esc(o.t)}</b><span>${esc(autorCurto(o.a))}</span></span>`; };

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sem = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const dorme = ms => new Promise(r => setTimeout(r, ms));
const RM = matchMedia('(prefers-reduced-motion: reduce)');

const MAT = Object.fromEntries(D.mats);
const ORDEM = D.mats.map(m => m[0]);
const OB = D.obras;
const MODS = D.mods;
const PL = D.pl.map(r => ({ sig: r[0], mod: r[1] == null ? null : String(r[1]), o: String(r[2]), base: !!r[3], ord: r[4], orig: r[5], nota: r[6], parc: !!r[7] }));
Object.keys(OB).forEach(id => { const o = OB[id]; o.busca = sem([o.t, o.st, o.a].join(' ')); o.sg = ORDEM.filter(s => PL.some(p => p.o === id && p.sig === s)); });
const nomeDe = id => OB[id].t + (OB[id].vs ? ', ' + OB[id].vs : '');   // "O Brasil Republicano, volume 3"


const PRAT = [
  { id: 'lido', t: 'Já estudei', s: 'Leitura feita' },
  { id: 'tenho', t: 'Tenho, ainda não estudei', s: 'Está com você, na fila de leitura' },
  { id: 'falta', t: 'Ainda não tenho', s: 'Para conseguir' },
];
const PN = Object.fromEntries(PRAT.map(p => [p.id, p]));
const VAZIO = {
  lido: 'Nenhum livro aqui ainda. Ao terminar uma leitura, guarde o livro nesta prateleira.',
  tenho: 'Os livros que você já tem e ainda vai estudar ficam aqui.',
  falta: 'Os livros que você quer conseguir ficam aqui, para não esquecer.',
};

/* ---------- estado ---------- */
/* prat: a prateleira de cada livro. lidos: só os capítulos de verdade (a subdivisão conta no lugar do capítulo dela); de = a prateleira em que
   o livro estava antes da primeira marca. Cada mudança vai para o servidor sozinha; se não for, a tela volta ao que está guardado. */
let prat = {}, lidos = {};
const livroDe = r => ({ p: r[1], l: r[2] && r[2].length && D.sm[r[0]] && r[1] === 'lido' ? { c: r[2], de: r[3] || undefined } : undefined });
const guardado = {};   // o que o servidor já confirmou
const fila = {};       // o livro que está sendo gravado (true = mudou de novo enquanto ia)
function lePrateleiras(linhas) {
  prat = {}; lidos = {}; Object.keys(guardado).forEach(id => delete guardado[id]);
  (linhas || []).forEach(r => { const id = String(r[0]); if (!OB[id] || !PN[r[1]]) return; const f = livroDe(r); prat[id] = f.p; if (f.l) lidos[id] = f.l; guardado[id] = foto1(id); });
}
async function grava(id) {
  if (id in fila) { fila[id] = true; return; }
  fila[id] = false;
  let erro = null;
  do {
    fila[id] = false; await dorme(160);   // várias caixas marcadas em seguida vão numa gravação só
    if (fila[id]) continue;
    const f = foto1(id);
    try { await ctx.grava(+id, f.p ? { prateleira: f.p, capitulos: f.l ? f.l.c : [], veio_de: (f.l && f.l.de) || null } : null); guardado[id] = f; erro = null; } catch (e) { erro = e; }
  } while (fila[id]);
  delete fila[id];
  if (!erro) return;
  console.warn('[biblioteca] não gravou', erro && erro.message);
  const v = guardado[id] || {}; repoe(id, { p: v.p, l: v.l && { c: [...v.l.c], de: v.l.de } }, true);
  toast('Não consegui salvar esta mudança. Confira a internet e tente de novo.');
}
const ST = { vista: 'estantes', mat: '', nivel: 'todos', q: '', equipe: false };
const naConta = sig => ctx.tem(D.sid[sig]);      // a pessoa tem esta matéria na Falcon
/* o livro fora da estante: L = o livro 3D fechado, E = as duas páginas abertas; drag = arrasto em curso */
const OV = { aberto: false, pronto: false, ocupado: false, livro: false, troca: false, fila: 0, id: null, ctx: '', lista: [], i: 0, sp: null, L: null, E: null };
let drag = null;

/* ---------- ajudantes de livro ---------- */
const hsh = n => { let x = Math.imul(n ^ 0x9e3779b9, 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return x >>> 0; };
const GROSSO = /manual|curso|dicion|hist[oó]ria geral|principles|international law|legisla|gram[aá]tica|atlas|economia brasileira contempor/i;
const geo = id => { const o = OB[id], h = hsh(+o.k || +id); return { h: 198 + h % 40, w: 28 + (h >>> 7) % 17 + (GROSSO.test(o.t) ? 8 : 0) }; };
const lum = hex => {
  const n = parseInt(hex.slice(1), 16), f = c => (c /= 255) <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255);
};
const autores = a => String(a || '').split(/,\s*/).map(s => s.trim()).filter(Boolean);
const autorCurto = a => { const l = autores(a); return l.length > 2 ? l[0] + ' e outros' : l.join(' e '); };
const sobrenome = a => {
  const w = (autores(a)[0] || '').split(/\s+/); let s = w.pop() || '';
  if (/^(jr\.?|filho|neto|j[úu]nior)$/i.test(s) && w.length) s = /^jr/i.test(s) ? w.pop() : w.pop() + ' ' + s;
  return s;
};
const sigla = ed => {
  if (!ed) return '';
  const w = ed.split(/[\/(]| - /)[0].trim().split(/\s+/).filter(x => !/^(de|da|do|das|dos|e|the|of|&|editora|edições)$/i.test(x));
  if (!w.length) return '';
  if (w.length === 1) return w[0].length <= 5 ? w[0].toUpperCase() : w[0].slice(0, 3).toUpperCase();
  return w.slice(0, 3).map(x => x[0]).join('').toUpperCase();
};
const unCurto = u => { if (!u) return ''; const p = u.split('|'); return p.length === 1 ? 'un. ' + p[0] : 'un. ' + p[0] + '–' + p[1]; };
const ehBase = id => PL.some(p => p.o === id && p.base);
const ordemObra = (a, b) => (ORDEM.indexOf(OB[a].sg[0]) - ORDEM.indexOf(OB[b].sg[0])) || OB[a].t.localeCompare(OB[b].t, 'pt');

const miolo = (o, base) => `<span class="sb"></span>${base ? '<span class="sd"></span>' : ''}<span class="sa">${esc(sobrenome(o.a))}</span><span class="st">${esc(o.t)}</span>${o.n ? `<span class="sv">${o.n}</span>` : ''}<span class="se">${esc(sigla(o.ed))}</span><span class="sb"></span>`;
const rotulo = (id, base) => { const o = OB[id], st = prat[id]; return `${nomeDe(id)}, de ${autorCurto(o.a)}${base ? '. Para começar' : '. Para aprofundar'}${st ? '. Na prateleira ' + PN[st].t + (parcial(id) ? ', leitura em parte' : '') : ''}`; };
const lombada = (id, base, extra, larg) => {
  const o = OB[id], g = geo(id), st = prat[id], w = larg || g.w;
  return `<button class="sp${lum(o.cor) > .23 ? ' lt' : ''}${w < 33 ? ' estreita' : ''}" type="button" data-o="${id}" ${extra} style="--c:${o.cor};width:${w}px;height:${g.h}px" aria-label="${esc(rotulo(id, base))}">${miolo(o, base)}${st ? `<span class="rb rb-${st}${parcial(id) ? ' parte' : ''}"></span>` : ''}</button>`;
};

/* ---------- estantes: uma só por matéria ----------
   as seções (módulos) vão lado a lado na mesma prateleira, com o aparador dourado no fim de cada uma e o nome escrito na tábua.
   a largura das lombadas cede um pouco para a prateleira ficar cheia; o que não cabe desce para a tábua de baixo. */
const vE = $('#vEstantes'), vM = $('#vMinhas'), idx = $('#idx');
const APARA = 26, MARGEM = 46, VAO = 26, MAGRO = .92, CHEIO = 1.4;
const LARG = {};   // a largura com que cada lombada está desenhada agora
const secoesDe = sig => {
  const ms = Object.keys(MODS).filter(id => MODS[id][0] === sig).sort((a, b) => MODS[a][2] - MODS[b][2]);
  return [{ key: sig + ':all', mod: null, nome: 'Para a matéria inteira', un: '' }].concat(ms.map(id => ({ key: sig + ':' + id, mod: id, nome: MODS[id][1], un: MODS[id][3] })))
    .map(c => ({ ...c, itens: PL.filter(p => p.sig === sig && p.mod === c.mod).sort((a, b) => (b.base - a.base) || (a.ord - b.ord)) }));
};
/* o menor espaço em que o nome da seção cabe na tábua, em duas linhas (três, quando é comprido) */
const nomes = {};
const placa = c => `<b>${esc(c.nome)}</b>${c.un ? ` <i>${unCurto(c.un)}</i>` : ''}`;
function cabeNome(c) {
  if (nomes[c.key]) return nomes[c.key];
  const m = doc.createElement('p'); m.className = 'sec-n mede'; m.innerHTML = placa(c); R1.append(m);
  const uma = m.offsetWidth; m.style.width = 'min-content'; const menor = m.offsetWidth; m.remove();
  return (nomes[c.key] = Math.ceil(Math.max(menor, uma < 130 ? uma : uma < 300 ? uma * .56 : uma * .4)) + 16);
}
const largSec = (c, itens, f) => Math.max(itens.reduce((s, i) => s + Math.round(geo(i.o).w * f) + 2, 0) + APARA, cabeNome(c));
function emTabuas(secs, W, f) {
  const ts = []; let t = null, x = 0;
  const nova = () => { t = []; ts.push(t); x = 0; };
  nova();
  secs.forEach(c => {
    let resta = c.itens;
    while (resta.length) {
      let n = resta.length; while (n && x + largSec(c, resta.slice(0, n), f) > W) n--;
      if (n && n < resta.length && (n < 3 || resta.length - n < 2)) n = n > 3 ? n - 1 : 0;   // nada de um livro sozinho de um lado da quebra
      if (!n) { if (!x) n = 1; else { nova(); continue; } }
      const l = resta.slice(0, n), w = largSec(c, l, f); t.push({ c, l, w }); x += w; resta = resta.slice(n);
      if (resta.length) nova();
    }
  });
  return ts;
}
/* a maior largura de lombada que não pede mais uma tábua e, com mais de uma, os livros divididos por igual entre elas */
function arruma(secs, W) {
  const R = emTabuas(secs, W, MAGRO).length; let f = CHEIO;
  while (f > MAGRO && emTabuas(secs, W, f).length > R) f -= .02;
  f = Math.max(f, MAGRO); let w = W;
  const cabe = x => { const ts = emTabuas(secs, x, f); return ts.length <= R && ts.every(t => t.reduce((s, y) => s + y.w, 0) <= x); };
  if (R > 1) while (w > W * .5 && cabe(w - 12)) w -= 12;
  return { ts: emTabuas(secs, w, f), f };
}
const passaLivro = (i, q) => (ST.nivel === 'todos' || (i.base ? 'base' : 'apro') === ST.nivel) && (!q || OB[i.o].busca.includes(q));
const movel = (ts, f) => `<div class="movel">${ts.map(t => `<div class="tab" style="grid-template-columns:${t.map(s => s.w + 'px').join(' ')} minmax(0,1fr)">${t.map(({ c, l }, n) => `<section class="sec" data-key="${c.key}" style="grid-column:${n + 1}${n === t.length - 1 ? ' / -1' : ''}" aria-label="${esc(c.nome)}">
    <div class="sec-b">${l.map(i => { const w = LARG[c.key + i.o] = Math.round(geo(i.o).w * f); return lombada(i.o, i.base, `data-ctx="${c.key}" data-niv="${i.base ? 'base' : 'apro'}"`, w); }).join('')}<span class="aparador" aria-hidden="true"></span></div>
    <p class="sec-n">${placa(c)}</p></section>`).join('')}</div>`).join('')}</div>`;
let desenhada = '';
function renderEstantes(forca) {
  const C = vE.clientWidth; if (!C) return;
  const q = sem(ST.q).trim(), chave = [C, ST.mat, ST.nivel, q, ST.equipe].join('|');
  if (!forca && chave === desenhada) return; desenhada = chave;
  const ms = ORDEM.filter(sig => !ST.mat || sig === ST.mat).map(sig => {
    const todas = secoesDe(sig), secs = todas.map(c => ({ ...c, itens: c.itens.filter(i => passaLivro(i, q)) })).filter(c => c.itens.length);
    if (!secs.length) return null;
    const r = f => secs.reduce((s, c) => s + largSec(c, c.itens, f), 0) + MARGEM;
    return { sig, todas, secs, min: Math.max(r(MAGRO), 250), w: r };
  }).filter(Boolean);
  /* matéria com poucos livros divide a linha com a vizinha */
  const fs = []; let j = null, x = 0;
  ms.forEach(m => { if (j && x + VAO + m.min <= C && m.min < C * .6 && j.every(y => y.min < C * .6)) { j.push(m); x += VAO + m.min; } else { j = [m]; fs.push(j); x = m.min; } });
  const u = fs[fs.length - 1], pu = fs[fs.length - 2]; if (u && pu && u.length === 1 && pu.length > 2) u.unshift(pu.pop());   // a última não fica sozinha
  vE.innerHTML = fs.map(l => {
    let f = CHEIO; const soma = f => l.reduce((s, m) => s + Math.max(m.w(f), 250), 0) + VAO * (l.length - 1);
    if (l.length > 1) while (f > MAGRO && soma(f) > C) f -= .01;
    const estica = soma(f) > C * .8 ? 1 : 0;
    return `<div class="est-l">${l.map(m => {
      const a = l.length > 1 ? { ts: emTabuas(m.secs, 1e5, f), f } : arruma(m.secs, C - MARGEM);
      const larga = l.length > 1 ? Math.max(m.w(f), 250) : a.ts.length > 1 ? (C < 700 ? C : Math.max(...a.ts.map(t => t.reduce((x, y) => x + y.w, 0))) + MARGEM) : Math.max(m.w(a.f), 250);
      const ids = new Set(m.todas.flatMap(c => c.itens.map(i => i.o))), nB = new Set(m.todas.flatMap(c => c.itens.filter(i => i.base).map(i => i.o))).size;
      const falta = m.todas.filter(c => c.mod && !c.itens.length).map(c => c.nome);
      return `<article class="est" id="est-${m.sig}" data-sig="${m.sig}" style="flex:${l.length > 1 ? `${estica * Math.round(larga)} 1 ${Math.floor(larga)}px` : `0 1 ${Math.min(C, Math.ceil(larga))}px`}">
        <header class="est-h"><h2 class="est-t">${esc(MAT[m.sig])}</h2><p class="est-m"><b>${ids.size}</b> ${ids.size === 1 ? 'obra' : 'obras'} · <b>${nB}</b> para começar</p></header>
        ${movel(a.ts, a.f)}${ST.equipe && falta.length ? `<p class="est-falta">Módulos ainda sem livro: ${falta.map(esc).join('; ')}.</p>` : ''}</article>`;
    }).join('')}</div>`;
  }).join('') + `<p class="nada" id="nadaE"${ms.length ? ' hidden' : ''}>Nenhum livro com essa busca.</p>`;
  marcaFora();
}
function filtra() {
  const q = sem(ST.q).trim();
  if (ST.vista === 'minhas') $$('.sp', vM).forEach(sp => { sp.hidden = !!q && !OB[sp.dataset.o].busca.includes(q); });
  else renderEstantes();
}
new ResizeObserver(() => { if (ST.vista === 'estantes') renderEstantes(); }).observe(vE);

/* ---------- minhas prateleiras ---------- */
const lombMinha = (id, p) => lombada(id, ehBase(id), `data-ctx="m:${p}" draggable="true"`);
/* "Já estudei": o mesmo aparador da estante separa a leitura completa da leitura em parte */
const estudados = l => {
  const gs = [['Leitura completa', l.filter(id => !parcial(id))], ['Em parte', l.filter(parcial)]].filter(g => g[1].length);
  return `<div class="cub-row com-sec">${gs.map(([n, x]) => `<section class="mp-g" aria-label="${n}"><div class="mp-gb">${x.map(id => lombMinha(id, 'lido')).join('')}<span class="aparador" aria-hidden="true"></span></div><p class="sec-n"><b>${n}</b> <i>${x.length} ${x.length === 1 ? 'livro' : 'livros'}</i></p></section>`).join('')}</div>`;
};
function renderMinhas() {
  const ids = Object.keys(prat);
  const baseDe = sig => [...new Set(PL.filter(p => p.sig === sig && p.base).map(p => p.o))];
  const mats = ORDEM.filter(s => baseDe(s).length);
  const todosB = [...new Set(PL.filter(p => p.base).map(p => p.o))];
  const lidos = todosB.filter(id => prat[id] === 'lido').length;
  vM.innerHTML = `<div class="mp-res">
      <p class="mp-big"><b>${lidos}</b> de ${todosB.length} livros para começar já estudados<small>Conta os livros que você guardou em “Já estudei”, inteiros ou em parte, de todas as matérias.</small></p>
      <div class="mp-mats">${mats.map(s => { const b = baseDe(s), l = b.filter(id => prat[id] === 'lido').length; return `<div class="mp-m"><span>${esc(MAT[s])}</span><em>${l}/${b.length}</em><i class="mp-bar"><b style="width:${Math.round(100 * l / b.length)}%"></b></i></div>`; }).join('')}</div>
    </div>
    <p class="mp-dica">Arraste um livro de uma prateleira para outra, ou abra o livro e escolha a prateleira.</p>
    <div class="est-g">${PRAT.map(p => {
      const l = ids.filter(id => prat[id] === p.id).sort(ordemObra);
      return `<section class="cub mp-p" data-prat="${p.id}" style="--need:100%">
        <header class="cub-h"><span class="mp-pt"><span class="sw rb-${p.id}"></span>${p.t}</span><span class="mp-ps">${l.length} ${l.length === 1 ? 'livro' : 'livros'}</span></header>
        ${p.id === 'lido' && l.length ? estudados(l) : `<div class="cub-row">${l.length ? l.map(id => lombMinha(id, p.id)).join('') : `<p class="cub-vazio">${VAZIO[p.id]}</p>`}</div>
        <div class="tabua"></div>`}</section>`;
    }).join('')}</div>`;
  marcaFora();
  filtra();
}

/* ---------- índice, números, contadores ---------- */
function renderIdx() {
  const cont = s => new Set(PL.filter(p => !s || p.sig === s).map(p => p.o)).size;
  const mats = [['', 'Todas as matérias']].concat(D.mats.filter(m => PL.some(p => p.sig === m[0])));
  idx.innerHTML = '<p class="idx-h">Matérias</p>' + mats.map(([s, n]) => `<button class="idx-i${ST.mat === s ? ' is-on' : ''}" type="button" data-mat="${s}" aria-pressed="${ST.mat === s}">${esc(n)}<span>${cont(s)}</span></button>`).join('')
    + '<div class="idx-sep"></div><p class="idx-h idx-ph">Minhas prateleiras</p>'
    + PRAT.map(p => `<button class="idx-p" type="button" data-irp="${p.id}"><span class="sw rb-${p.id}"></span>${p.t}<b data-np="${p.id}">0</b></button>`).join('')
    + '<div class="idx-leg"><div><span class="leg-dia"></span>Losango dourado: para começar</div><div><span class="leg-sem"></span>Sem losango: para aprofundar</div><div><span class="sw rb-lido"></span>Fita: está numa das suas prateleiras</div><div><span class="sw rb-lido parte"></span>Fita pela metade: leitura em parte</div><div><span class="leg-est">' + ESTRELA + '</span>Estrela: da equipe de professores da Falcon</div></div>'
    + (D.equipe ? `<button class="idx-eq" type="button" id="bibEquipe" aria-pressed="${ST.equipe}" title="Só a equipe vê este botão">Modo equipe</button>` : '');
}
function numeros() {
  const ids = new Set(PL.map(p => p.o)), bs = new Set(PL.filter(p => p.base).map(p => p.o)), ms = new Set(PL.map(p => p.sig));
  $('#bibNum').innerHTML = [['Obras', ids.size], ['Matérias', ms.size], ['Para começar', bs.size], ['Nas prateleiras', 0, 'nP']]
    .map(([k, v, i]) => `<div><dt>${k}</dt><dd${i ? ` id="${i}"` : ''}>${v}</dd></div>`).join('');
}
function contadores() {
  const n = Object.keys(prat).length;
  $('#nMinhas').textContent = n; $('#nP').textContent = n;
  PRAT.forEach(p => { const b = $(`[data-np="${p.id}"]`); if (b) b.textContent = Object.values(prat).filter(v => v === p.id).length; });
}
function atualizaFitas(id) {
  $$(`.sp[data-o="${id}"]`, vE).forEach(sp => {
    const st = prat[id]; let rb = $('.rb', sp);
    if (!st) { rb && rb.remove(); } else { if (!rb) { rb = doc.createElement('span'); sp.append(rb); } rb.className = 'rb rb-' + st + (parcial(id) ? ' parte' : ''); }
    sp.setAttribute('aria-label', rotulo(id, sp.dataset.niv === 'base'));
  });
}

/* ---------- avisos ---------- */
const toastEl = $('#toast'); let tT;
function toast(msg, desfazer) {
  toastEl.innerHTML = `<span>${esc(msg)}</span>${desfazer ? '<button type="button">Desfazer</button>' : ''}`;
  toastEl.classList.toggle('alto', OV.aberto);
  toastEl.classList.add('is-on'); clearTimeout(tT); tT = setTimeout(() => toastEl.classList.remove('is-on'), 4400);
  if (desfazer) $('button', toastEl).onclick = () => { toastEl.classList.remove('is-on'); desfazer(); };
}
/* ---------- capítulos lidos ---------- */
const chv = x => [x[0] || '', x[7] || '', x[2], x[3]].join('|');
const filhosDe = (S, i) => S.c.reduce((l, x, k) => (x[6] === i ? l.concat(k) : l), []);
const pontas = (S, i) => { const f = filhosDe(S, i); return f.length ? f : [i]; };
const marcados = id => { const S = sumDe(id), k = new Set(S && lidos[id] ? lidos[id].c : []); return new Set(S ? S.c.flatMap((x, i) => (k.has(chv(x)) ? [i] : [])) : []); };
const capLido = (S, m, i) => { const f = pontas(S, i), n = f.filter(k => m.has(k)).length; return n === f.length ? 'true' : n ? 'mixed' : 'false'; };
/* o que conta para a leitura ficar completa: os capítulos indicados; sem indicação por capítulo, o livro todo */
const indicados = {};
function aLer(id) {
  if (indicados[id]) return indicados[id];
  const S = D.sm[id], l = new Set((D.li[id] || []).flatMap(([, ts]) => ts.flatMap(t => t[1])));
  return (indicados[id] = l.size ? [...l].filter(i => !l.has(S.c[i][6])).sort((a, b) => a - b) : S.c.flatMap((x, i) => (x[6] < 0 ? [i] : [])));
}
/* null: o livro não tem capítulos para marcar, ou está em "Já estudei" sem marca nenhuma (vale como leitura completa) */
function progresso(id) {
  const S = sumDe(id); if (!S) return null;
  const m = marcados(id), l = aLer(id), tops = S.c.flatMap((x, i) => (x[6] < 0 ? [i] : []));
  return { algum: m.size > 0, n: l.filter(i => capLido(S, m, i) === 'true').length, de: l.length, fora: tops.filter(i => !l.includes(i) && !filhosDe(S, i).some(k => l.includes(k)) && capLido(S, m, i) !== 'false').length, tudo: m.size > 0 && tops.every(i => capLido(S, m, i) === 'true'), ind: !!(D.li[id] || []).length, p: S.tp ? ['parte', 'partes'] : ['capítulo', 'capítulos'], os: S.tp ? 'as' : 'os', o: S.tp ? 'a' : 'o' };
}
const parcial = id => { if (prat[id] !== 'lido') return false; const g = progresso(id); return !!g && g.algum && g.n < g.de; };
const foto1 = id => ({ p: prat[id], l: lidos[id] && { c: [...lidos[id].c], de: lidos[id].de } });
const repoe = (id, f, semGravar) => { if (f.p) prat[id] = f.p; else delete prat[id]; if (f.l) lidos[id] = f.l; else delete lidos[id]; mudou(id, semGravar); };
function mudou(id, semGravar) {
  if (!semGravar) grava(id);
  atualizaFitas(id); contadores();
  if (ST.vista === 'minhas') renderMinhas();
  if (OV.aberto && OV.id === id) atualizaPrat();
}
const marcaTodos = id => { const S = sumDe(id); if (!S) return 0; const m = marcados(id), l = aLer(id); l.forEach(i => pontas(S, i).forEach(k => m.add(k))); lidos[id] = { c: [...m].map(k => chv(S.c[k])), de: (lidos[id] || {}).de || prat[id] }; return l.length; };
function poe(id, val, quieto) {
  const antes = foto1(id), p = val === 'lido' ? progresso(id) : null; let n = 0;
  if (val === 'lido') { n = marcaTodos(id); prat[id] = val; } else { delete lidos[id]; if (val) prat[id] = val; else delete prat[id]; }
  mudou(id);
  if (!quieto) toast(val ? `Guardado em “${PN[val].t}”.${n ? (n === 1 ? ` ${p.o.toUpperCase()} ${p.p[0]} ${p.ind ? `indicad${p.o} ` : ''}ficou marcad${p.o} como lid${p.o}.` : ` ${p.o.toUpperCase()}s ${n} ${p.p[1]} ${p.ind ? `indicad${p.os} ` : ''}ficaram marcad${p.os} como lid${p.os}.`) : antes.l ? ' As marcas dos capítulos saíram.' : ''}` : `Tirado das suas prateleiras${antes.l ? ', com as marcas dos capítulos' : ''}.`, () => repoe(id, antes));
}
/* marcar ou desmarcar um capítulo: o primeiro leva o livro para "Já estudei"; sem nenhum, ele volta para onde estava */
function marcaCap(id, i) {
  const S = sumDe(id); if (!S) return;
  const antes = foto1(id), era = parcial(id) || !lidos[id], m = marcados(id), f = pontas(S, i), tira = f.every(k => m.has(k));
  f.forEach(k => (tira ? m.delete(k) : m.add(k)));
  const de = lidos[id] ? lidos[id].de : prat[id];
  if (m.size) { lidos[id] = { c: [...m].map(k => chv(S.c[k])), de }; prat[id] = 'lido'; } else { delete lidos[id]; if (de && de !== 'lido') prat[id] = de; else delete prat[id]; }
  mudou(id);
  const volta = () => repoe(id, antes), g = progresso(id), comp = g.algum && g.n >= g.de;
  if (!m.size) toast(prat[id] ? `Sem ${g.p[0]} marcad${g.o}, o livro voltou para “${PN[prat[id]].t}”.` : `Sem ${g.p[0]} marcad${g.o}, o livro saiu de “Já estudei”.`, volta);
  else if (antes.p !== 'lido') toast(`O livro foi para “Já estudei”, com leitura ${comp ? 'completa' : 'em parte'}.`, volta);
  else if (comp && era) toast(g.ind ? `Leitura completa: tod${g.os} ${g.os} ${g.p[1]} indicad${g.os} para a prova.` : 'Leitura completa.', volta);
}
/* a linha embaixo das três prateleiras, com a conta dos capítulos */
function contaCap(id) {
  const g = progresso(id); if (!g) return '';
  const inc = (D.sm[id] || {}).inc && !ST.equipe, tipo = `${g.de === 1 ? g.p[0] : g.p[1]}${g.ind ? (g.de === 1 ? ' indicado' : ' indicados') : ''}`.replace(/parte(s?) indicado/, 'parte$1 indicada');
  if (prat[id] !== 'lido') return `<span class="pr-t">${inc ? `Marque ${g.os} ${g.p[1]} que já leu, em “Leia para estudar”.` : 'Não leu tudo? Marque no sumário só o que já leu.'}</span>`;
  const comp = !g.algum || g.n >= g.de, pc = g.algum ? Math.round(100 * g.n / g.de) : 100, fora = g.fora ? `, e mais ${g.fora} fora da lista` : '';
  return `<span class="pr-b"><i style="width:${pc}%"></i></span><span class="pr-t">${comp ? `<b>${g.tudo && g.ind && g.fora ? 'Livro lido inteiro' : 'Leitura completa'}</b>${g.algum && !g.tudo ? `: ${g.n} de ${g.de} ${tipo}${fora}` : ''}` : `<b>Leitura em parte</b>: ${g.n} de ${g.de} ${tipo}${fora}`}</span>${comp ? '' : '<button class="pr-m" type="button" data-todos>Marcar todos</button>'}`;
}
const CK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="ck-s" d="M5 12.8l4.4 4.4L19 7.4"/><path class="ck-m" d="M6 12h12"/></svg>';
const caixa = (S, m, i) => `<button class="ck" type="button" role="checkbox" aria-checked="${capLido(S, m, i)}" aria-label="Já li: ${esc([S.c[i][2] && numCap(S, S.c[i][2]), S.c[i][3]].filter(Boolean).join('. '))}">${CK}</button>`;

/* ---------- quem dá aula na Falcon ---------- */
const ESTRELA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6.2 6.6.8-4.9 4.6 1.3 6.7L12 17.6l-5.9 3.3 1.3-6.7L2.5 9.6l6.6-.8z"/></svg>';
const PF = D.pf, PFN = Object.entries(PF).flatMap(([id, p]) => p.nomes.map(n => [esc(n), id])).sort((a, b) => b[0].length - a[0].length);
const PFR = PFN.length ? new RegExp('(?:' + PFN.map(([n]) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\wÀ-ÿ])', 'g') : null;
const comEstrela = txt => { const h = esc(txt); return PFR ? h.replace(PFR, n => `<button class="pf" type="button" data-pf="${PFN.find(x => x[0] === n)[1]}" title="Da equipe de professores da Falcon: ver a apresentação">${n}${ESTRELA}</button>`) : h; };
const ehDe = (p, txt) => p.nomes.some(n => String(txt || '').includes(n));

/* ---------- dica ao passar o mouse ---------- */
const dica = $('#dica'); let dT;
function mostraDica(sp) {
  const id = sp.dataset.o, o = OB[id], st = prat[id], base = sp.dataset.niv ? sp.dataset.niv === 'base' : ehBase(id);
  dica.innerHTML = `${capaDe(id)}<div><b>${esc(nomeDe(id))}</b><i>${esc(autorCurto(o.a))}${o.ano ? ' · ' + o.ano : ''}</i><small>${base ? 'Para começar' : 'Para aprofundar'}${st ? ' · ' + esc(PN[st].t) + (parcial(id) ? ', em parte' : '') : ''}</small></div>`;
  dica.hidden = false; dica.classList.remove('is-on');
  const r = sp.getBoundingClientRect(), d = dica.getBoundingClientRect();
  const x = Math.max(12, Math.min(innerWidth - d.width - 12, r.left + r.width / 2 - d.width / 2));
  let y = r.top - d.height - 14; if (y < 64) y = r.bottom + 12;
  dica.style.left = x + 'px'; dica.style.top = y + 'px';
  requestAnimationFrame(() => dica.classList.add('is-on'));
}
const escondeDica = () => { clearTimeout(dT); dica.classList.remove('is-on'); dica.hidden = true; };
R1.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse' || OV.aberto) return;
  const sp = e.target.closest('.bib .sp'); if (!sp) return;
  clearTimeout(dT); dT = setTimeout(() => mostraDica(sp), 170);
});
R1.addEventListener('pointerout', e => { const sp = e.target.closest('.bib .sp'); if (sp && !sp.contains(e.relatedTarget)) escondeDica(); });

/* ---------- o livro: sai da estante, gira e abre em página dupla ---------- */
const giro = $('#ovGiro');
const ov = $('#ov'), scrim = $('#ovScrim'), chao = $('#ovChao'), fly = $('#fly'), flt = $('#flt'), lv = $('#lv');
const P = 1900, ANG = 22;
const tf = (z, s, ry, rx) => `perspective(${P}px) translateZ(${z}px) scale(${s}) rotateY(${ry}deg) rotateX(${rx}deg)`;
const DESC = tf(0, 1, ANG, 2);
const SUAVE = 'cubic-bezier(.22,1,.36,1)', SIMETRICA = 'cubic-bezier(.65,0,.35,1)';
const toque = () => matchMedia('(pointer: coarse)').matches;
const para = el => el.getAnimations().forEach(a => a.cancel());

/* o livro em 3D, fechado, no meio da tela */
function alvo(o) {
  const vw = innerWidth, vh = innerHeight, mob = vw <= 760;
  let H = mob ? Math.min(vh * .5, 360) : Math.min(vh * .6, 520);
  H = Math.min(H, vw * (mob ? .62 : .5) / o.ar);
  return { x: vw / 2, y: vh / 2 - (mob ? 30 : 24), H, W: H * o.ar, mob };
}
/* na lombada grande o título cabe inteiro: a letra diminui e, se a lombada for larga, ele vai para duas linhas */
function cabeLombada(sp) {
  const st = $('.st', sp); if (!st) return;
  const sobra = () => st.scrollHeight > st.clientHeight + 1 || st.scrollWidth > st.clientWidth + 1;
  for (const duas of [false, true]) {
    st.classList.toggle('duas', duas);
    for (let f = 1.16; f >= (duas ? .62 : .86); f -= .06) {
      st.style.fontSize = f.toFixed(2) + 'em';
      if (duas && st.scrollWidth > sp.clientWidth * .86) continue;
      if (!sobra()) return;
    }
  }
}
const rotVol = o => (o.rt ? `<span class="f-vol">${esc(o.rt)}</span>` : '');   // volumes com a mesma capa: uma etiqueta diz qual é
function montaLivro(id, base) {
  const o = OB[id], g = geo(id), A = alvo(o), k = A.H / g.h; g.w = LARG[OV.ctx + id] || g.w; const Dp = g.w * k;
  flt.innerHTML = `<div class="bk" tabindex="0" role="button" aria-label="Abrir o livro ${esc(nomeDe(id))}" style="--W:${A.W}px;--H:${A.H}px;--D:${Dp}px;--k:${k};--c:${o.cor};width:${A.W}px;height:${A.H}px;margin:${-A.H / 2}px 0 0 ${-A.W / 2}px">
    <div class="f f-fr">${capaDe(id, ' draggable="false"')}${rotVol(o)}<i class="brilho"></i></div>
    <div class="f f-tr${lum(o.cor) > .23 ? ' lt' : ''}"><b>${esc(nomeDe(id))}</b>${o.a ? `<span>${esc(o.a)}</span>` : ''}<i></i>${o.ed ? `<em>${esc(o.ed)}</em>` : ''}</div>
    <div class="f f-sp sp${lum(o.cor) > .23 ? ' lt' : ''}${g.w < 33 ? ' estreita' : ''}" style="font-size:${11 * k}px">${miolo(o, base)}</div>
    <div class="f f-pg"></div><div class="f f-tp"></div><div class="f f-bt"></div></div>`;
  cabeLombada($('.f-sp', flt));
  const L = { id, o, g, A, D: Dp, el: $('.bk', flt) };
  fly.style.left = A.x + 'px'; fly.style.top = A.y + 'px';
  Object.assign(chao.style, { left: A.x - A.W * .6 + 'px', top: A.y + A.H / 2 + 12 + 'px', width: A.W * 1.2 + 'px' });
  Object.assign(giro.style, { left: A.x + 'px', top: A.y + A.H / 2 + 44 + 'px' });
  giro.textContent = A.mob || toque() ? 'Toque no livro para abrir · arraste para girar' : 'Clique no livro para abrir · arraste para girar · Esc devolve à estante';
  giro.hidden = A.mob && innerHeight < 640;
  ov.setAttribute('aria-label', nomeDe(id));
  return L;
}
/* do lugar na estante até o meio da tela; "fim" é a pose de chegada (a de descanso, ou a do livro aberto) */
function quadros(L, r, fim) {
  const A = L.A, s0 = r.height / A.H, z0 = -s0 * L.D / 2;
  const dx = r.left + r.width / 2 - A.x, dy = r.top + r.height / 2 - A.y;
  const f = fim || { fly: 'translate(0px,0px)', bk: DESC };
  return {
    fly: [
      { transform: `translate(${dx}px,${dy}px)`, offset: 0, easing: 'cubic-bezier(.4,0,.2,1)' },
      { transform: `translate(${dx}px,${dy - 10}px)`, offset: .2, easing: 'cubic-bezier(.5,0,.25,1)' },
      { transform: `translate(${dx * .28}px,${dy * .28 - 26}px)`, offset: .62, easing: SUAVE },
      { transform: f.fly, offset: 1 },
    ],
    bk: [
      { transform: tf(z0, s0, 90, 0), offset: 0, easing: 'cubic-bezier(.4,0,.2,1)' },
      { transform: tf(z0 + 150, s0 * 1.02, 90, -7), offset: .2, easing: 'cubic-bezier(.5,0,.25,1)' },
      { transform: tf(110, (s0 + 1) / 2, 48, -4), offset: .62, easing: SUAVE },
      { transform: f.bk, offset: 1 },
    ],
  };
}

/* as duas páginas: tamanho e conteúdo */
function folhas(o) {
  const vw = innerWidth, vh = innerHeight;
  const tam = topo => { const lh = Math.floor(Math.min(vh - topo - 86, 780, (vw - 120) / (2 * o.ar))); return { topo, lh, lw: Math.round(lh * o.ar) }; };
  let t = tam(64);
  if (vh < 760) { const u = tam(14); if (vw / 2 - u.lw > 72) t = u; }   // janela baixa: o livro sobe até o alto, se não encostar no X
  const { lh, lw, topo } = t;
  if (vw <= 760 || lw < 330) { const w = Math.min(vw - 20, 560), h = Math.max(320, vh - 64 - 86); return { lh: h, lw: w, m: 0, x: Math.round((vw - w) / 2), y: 64, pilha: true }; }
  return { lh, lw, m: Math.round(Math.max(5, Math.min(9, lh * .012))), x: Math.round(vw / 2 - lw), y: Math.round(topo + (vh - topo - 86 - lh) / 2), pilha: false, fina: lw < 410 };
}
/* pose do livro 3D deitado exatamente sobre a página da direita (a capa fechada por cima dela) */
function poseAberta(L, F) {
  const s = F.lh / L.A.H;
  return { fly: `translate(${F.x + F.lw * 1.5 - L.A.x}px,${F.y + F.lh / 2 - L.A.y}px)`, bk: tf(-s * L.D / 2, s, 0, 0) };
}
const nivTxt = base => (base ? '<span class="leg-dia"></span>Para começar' : 'Para aprofundar');
const modPos = r => (r.mod ? MODS[r.mod][2] : -1);
const linhas = id => PL.filter(p => p.o === id).sort((a, b) => (ORDEM.indexOf(a.sig) - ORDEM.indexOf(b.sig)) || (modPos(a) - modPos(b)));
function ctxDe(id) {
  const rows = linhas(id), [cs, cm] = OV.ctx.split(':');
  return rows.find(r => r.sig === cs && (r.mod || 'all') === cm) || rows.find(r => r.base) || rows[0];
}
const unParte = c => { const m = /^([A-Z]+)(\d+)$/.exec(c); return { c, s: m[1], n: +m[2], t: m[1] + ' ' + m[2] }; };
const unOrdem = (a, b) => (ORDEM.indexOf(a.s) - ORDEM.indexOf(b.s)) || a.n - b.n;
function faixas(cods, curto) {
  const fs = [];
  [...new Set(cods)].map(unParte).sort(unOrdem).forEach(u => { const f = fs[fs.length - 1]; if (f && f.s === u.s && u.n === f.b.n + 1) f.b = u; else fs.push({ s: u.s, a: u, b: u }); });
  return fs.map(f => (f.a === f.b ? f.a.t : f.a.t + (curto ? '–' + String(f.b.n).padStart(2, '0') : ' a ' + f.b.t)));
}
const unMod = m => { const p = MODS[m][3].split('|'), s = MODS[m][0]; return p.length === 1 || p[0] === p[1] ? s + ' ' + p[0] : s + ' ' + p[0] + ' a ' + s + ' ' + p[1]; };
const capTxt = c => (/^(cap|parte|livro|se[cç][aã]o|vol)/i.test(c) ? cap(c) : 'Capítulo: ' + c);

/* as matérias em que o livro serve: primeiro a da estante em que ele foi aberto, depois as outras em que está na estante, depois as dos temas */
function materiasDe(id) {
  const c = ctxDe(id).sig, est = new Set(linhas(id).map(r => r.sig)), l = [...new Set([...est, ...(D.li[id] || []).map(([m]) => MODS[m][0])])];
  return l.sort((a, b) => (b === c) - (a === c) || est.has(b) - est.has(a) || ORDEM.indexOf(a) - ORDEM.indexOf(b));
}
/* o sumário: cada linha é [volume, parte, número, título, autor, página, linha de cima]; em dourado, os capítulos indicados para a prova */
/* sumário ainda por conferir no livro: só a equipe vê */
const sumDe = id => { const S = D.sm[id]; return S && (!S.cf || ST.equipe) ? S : null; };
const numCap = (S, n) => (/^(\d+|[IVXLC]+)$/.test(n) ? (S.tp || 'Capítulo') + ' ' + n : n);
function sumario(id) {
  const S = sumDe(id); if (!S || (S.inc && !ST.equipe)) return '';   // sumário incompleto: só os capítulos a ler
  const pag = S.c.some(x => x[5]), vai = new Set((D.li[id] || []).flatMap(([, ts]) => ts.flatMap(t => t[1])));
  S.c.forEach((x, i) => { if (x[6] >= 0 && vai.has(i)) vai.add(x[6]); });
  const sn = S.c.every(x => x[6] >= 0 || !x[2]), m = marcados(id); let v = 0, g = 0, h = '';
  S.c.forEach(([vol, gr, n, tit, au, pg, pai], i) => {
    if (pai < 0) {
      if (vol !== v) { v = vol; g = 0; if (vol) h += `<li class="sm-v">${esc(vol)}</li>`; }
      if (gr !== g) { g = gr; if (gr) h += `<li class="sm-g">${esc(gr)}</li>`; }
    }
    h += `<li class="sm-i${pai >= 0 ? ' sm-s' : ''}${vai.has(i) ? ' vai' : ''}${sn ? ' sn' : ''}" data-cap="${i}">${caixa(S, m, i)}<span class="sm-n">${pai >= 0 ? '' : esc(n)}</span><span class="sm-t">${pai >= 0 && n ? esc(n) + '. ' : ''}${esc(tit)}${au ? `<i>${comEstrela(au)}</i>` : ''}</span>${pg ? `<span class="sm-p">${pg}</span>` : ''}</li>`;
  });
  const ed = !S.ed ? 'A página muda de uma edição para outra.' : pag ? `Páginas da edição ${esc(S.ed)}.` : S.m ? `Edição ${esc(S.ed)}.` : `Capítulos conforme a edição ${esc(S.ed)}. A página muda de uma edição para outra.`;
  return subH('Sumário do livro', 'sumario') + `<p class="sm-ed">${ed}${vai.size ? ` Em dourado, ${S.tp ? 'as partes' : 'os capítulos'} para estudar.` : ''} Marque o que já leu.</p>${S.cf || (S.av && ST.equipe) ? `<p class="le-eq">${esc(S.cf || S.av)}</p>` : ''}<ol class="sm-l" style="--nw:${(Math.max(1, ...S.c.map(x => (x[6] < 0 ? x[2].length : 0))) * .43).toFixed(2)}rem">${h}</ol>`;
}
/* os capítulos a ler, um por linha, com a caixa de marcar e o título inteiro; a subdivisão vem embaixo do capítulo dela */
function capitulos(id, l) {
  const S = D.sm[id], m = marcados(id); let pai = -1, h = '';
  const quem = x => {   // "Volume 2, capítulo 3." (o nome inteiro do volume está no sumário)
    const v = [x[0] ? String(x[0]).split(/[:(]| - /)[0].trim() : '', x[7] || ''].filter(Boolean).map((p, i) => (i ? p[0].toLowerCase() + p.slice(1) : p)).join(', '), n = x[2] ? numCap(S, x[2]) : '';
    return v || n ? `<em>${esc([v, v && n ? n[0].toLowerCase() + n.slice(1) : n].filter(Boolean).join(', '))}${/[.:]$/.test(n) ? '' : '.'}</em> ` : '';
  };
  const prof = x => (x[4] && PFN.some(([n]) => esc(x[4]).includes(n)) ? `<i class="cp-a">${comEstrela(x[4])}</i>` : '');   // o autor do capítulo, quando é professor da casa
  l.forEach(i => {
    const x = S.c[i], sub = x[6] >= 0;
    if (sub && pai !== x[6]) h += `<li class="cp cp-x"><span class="cp-t">${quem(S.c[x[6]])}${esc(S.c[x[6]][3])}</span></li>`;
    pai = sub ? x[6] : i;
    h += `<li class="cp${sub ? ' cp-s' : ''}" data-cap="${i}">${caixa(S, m, i)}<span class="cp-t">${sub ? (x[2] ? esc(x[2]) + '. ' : '') : quem(x)}${esc(x[3])}${prof(x)}</span>${x[5] ? `<span class="sm-p">${x[5]}</span>` : ''}</li>`;
  });
  return `<ul class="le-c">${h}</ul>`;
}

/* na folha de rosto: para que o livro está indicado, e em que outras seções ele também está */
const notaDe = r => (r && (r.nota || r.parc) ? esc(r.nota ? cap(r.nota) : 'Cobre parte do módulo') : '');
const tambem = id => {
  const c = ctxDe(id), l = linhas(id).filter(r => r !== c);
  return l.length ? `<p class="rs-tb">Também ${l.map(r => `em <b>${r.mod ? esc(MODS[r.mod][1]) : esc(MAT[r.sig])}</b>${r.mod && r.sig !== c.sig ? ` (${esc(MAT[r.sig])})` : ''}, ${r.base ? 'para começar' : 'para aprofundar'}`).join('; ')}.</p>` : '';
};
function rosto(id, real) {
  const o = OB[id], c = ctxDe(id);
  return `<p class="rs-k">${esc(MAT[c.sig])}${c.mod ? ' · ' + esc(MODS[c.mod][1]) : ''}</p>
    <p class="rs-niv${c.base ? '' : ' apro'}">${nivTxt(c.base)}</p>${notaDe(c) ? `<p class="rs-nota">${notaDe(c)}</p>` : ''}
    <div class="rs-meio">
      <h2 class="rs-t"${real ? ' id="lvT" tabindex="-1"' : ''}>${esc(o.t)}</h2>
      ${o.st ? `<p class="rs-st">${esc(o.st)}</p>` : ''}
      <i class="rs-fio"></i>
      <p class="rs-a">${autores(o.a).map(a => `<span>${comEstrela(a)}</span>`).join('')}</p>
    </div>
    ${tambem(id)}
    <p class="rs-ed">${o.ed ? `<span>${esc(o.ed)}</span>` : ''}${o.ano ? `<span>${o.ano}</span>` : ''}</p>`;
}
/* a linha do edital, discreta, embaixo do que é da Falcon: "EDITAL 1.7.4 Política externa" */
const curto = t => { const x = t.replace(/ \(o tema inteiro\)| \(sem subtema próprio no edital\)/, ''); return x.length > 56 ? x.split(/[:;(]/)[0].trim() : x; };
function edital(id, ts) {
  const eq = t => (ST.equipe && t[4] ? ' <i class="le-cf">conferir</i>' : ''), tudo = ts.map(t => t[0] + ' ' + curto(D.temas[t[0]])).join('; ');
  let txt = ts.map(t => `<b>${t[0]}</b> ${esc(curto(D.temas[t[0]]))}${eq(t)}`).join('; ');
  if (tudo.length > 240) {   // muitos pontos de uma vez: só os números, com o nome do tema de cima
    const gs = []; ts.forEach(t => { const p = t[0].split('.'), n = +p.pop(), k = p.join('.'), g = gs[gs.length - 1]; if (g && g.k === k && !eq(t)) { const f = g.f[g.f.length - 1]; if (f[1] === n - 1) f[1] = n; else g.f.push([n, n]); } else gs.push({ k, f: [[n, n]], e: eq(t) }); });
    txt = gs.map(g => `${D.pais[g.k] ? esc(D.pais[g.k]) + ' ' : ''}<b>${g.f.map(([a, b]) => (a === b ? `${g.k}.${a}` : `${g.k}.${a} a ${g.k}.${b}`)).join(', ')}</b>${g.e}`).join('; ');
  }
  return `<p class="le-ed"><span class="le-tag">Edital</span>${txt}</p>`;
}
/* dentro de um capítulo da Falcon: os capítulos do livro, em ordem, e embaixo os pontos do edital que eles cobrem */
function blocos(id, ts) {
  if (!sumDe(id)) {   // livro sem sumário: o que a unidade diz, ou só o ponto do edital
    const gs = new Map(); ts.forEach(t => { const k = t[2] || ''; gs.set(k, (gs.get(k) || []).concat([t])); });
    return [...gs].map(([k, l]) => `<li class="le-i">${k ? `<p class="le-cs">${esc(capTxt(k))}</p>` : ''}${edital(id, l)}</li>`).join('');
  }
  const de = new Map(); ts.forEach(t => t[1].forEach(i => de.set(i, (de.get(i) || []).concat([t]))));
  const gs = []; [...de.keys()].sort((a, b) => a - b).forEach(i => { const k = de.get(i).map(t => t[0]).join(), g = gs[gs.length - 1]; if (g && g.k === k) g.l.push(i); else gs.push({ k, l: [i], ts: de.get(i) }); });
  return gs.map(g => `<li class="le-i">${capitulos(id, g.l)}${edital(id, g.ts)}</li>`).join('');
}
/* "Leia para estudar": matéria, módulo e capítulo da Falcon; em cada um, os capítulos do livro. O edital vem em letra menor, com etiqueta */
const paraQue = ts => { const r = [...new Set(ts.map(t => t[6]).filter(Boolean))]; return r.length ? `<p class="le-pq">${r.map(esc).join('. ')}.</p>` : ''; };   // para que o livro serve ali, embaixo do nome do capítulo
const FCO = D.fco;
function leia(id) {
  const S = sumDe(id), tem = !!S, g = (D.li[id] || []).map(([m, ts]) => [m, tem ? ts.filter(t => t[1].length) : ts]).filter(([, ts]) => ts.length);
  const sigs = materiasDe(id).filter(s => g.some(([m]) => MODS[m][0] === s));
  const uns = ts => { const u = [...new Set(ts.flatMap(t => t[3]))].filter(c => naConta(unParte(c).s)); return u.length ? `<span class="le-u">${faixas(u, true).map(f => `<span>${f}</span>`).join('')}</span>` : ''; };
  let h = sigs.map(sig => (sigs.length > 1 ? `<p class="le-mat">${esc(MAT[sig])}</p>` : '')
    + g.filter(([m]) => MODS[m][0] === sig).map(([m, ts]) => {
      const cs = [...new Set(ts.map(t => t[5]))].sort((a, b) => (a ? FCO[a] + 1 : 0) - (b ? FCO[b] + 1 : 0)), do0 = ts.filter(t => !t[5]);
      return `<section class="le-mod"><header class="le-mh"><span class="le-mn">${esc(MODS[m][1])}</span>${uns(do0)}</header>${cs.map(c => {
        const l = ts.filter(t => t[5] === c), b = `${paraQue(l)}<ol class="le-ts">${blocos(id, l)}</ol>`;
        return c ? `<section class="le-cap"><p class="le-pa"><span>${esc(D.fc[c])}</span>${uns(l)}</p>${b}</section>` : b;
      }).join('')}</section>`;
    }).join('')).join('');
  if (!h && !S) { const c = ctxDe(id); h = `<p class="le-todo">${c.mod ? `Indicado para o módulo ${esc(MODS[c.mod][1])} inteiro.` : 'Indicado para a matéria inteira.'}</p>`; }
  if (ST.equipe) {
    const semCap = tem ? (D.li[id] || []).flatMap(([, ts]) => ts.filter(t => !t[1].length)) : [], x = (D.x[id] || []).filter(k => !g.some(([, ts]) => ts.some(t => t[0] === k)));
    if (semCap.length) h += `<p class="le-eq">Unidades nossas citam este livro para temas sem capítulo no sumário: ${semCap.map(t => `<span>${t[0]}</span>${t[3].length ? ' (' + faixas(t[3], true).join(', ') + ')' : ''}`).join(', ')}</p>`;
    if (x.length) h += `<p class="le-eq">Outras listas também indicam para: ${x.map(n => `<span title="${esc(D.temas[n] || '')}">${n}</span>`).join(', ')}</p>`;
  }
  const ed = S && S.inc && !ST.equipe ? ` Capítulos conforme a edição ${esc(S.ed)}; o número muda de uma edição para outra.` : '';
  return h && subH('Leia para estudar', 'leia') + (g.length ? `<p class="sm-ed">${sigs.some(naConta) ? 'Pelos módulos e capítulos da Falcon. Embaixo, o ponto do edital.' : 'Por assunto. Embaixo, o ponto do edital.'}${ed}</p>` : '') + h;
}
/* "Na Falcon": as unidades que citam o livro (só para quem tem a matéria) */
function naFalcon(id) {
  const us = [...new Set(D.cita[id] || [])];
  const ms = [...new Set(PL.filter(p => p.o === id && p.mod && MODS[p.mod][3]).map(p => p.mod))].sort((a, b) => MODS[a][2] - MODS[b][2]);
  const meus = us.filter(c => naConta(unParte(c).s)), meusM = ms.filter(m => naConta(MODS[m][0]));   // só o que é das matérias que a pessoa tem
  if (!meus.length && !meusM.length) return us.length || ms.length ? `<p class="nf-txt">A Falcon tem unidades sobre ${us.length ? 'estes temas' : ms.length > 1 ? 'estes módulos' : 'este módulo'}.</p>` : '';
  if (meus.length) {
    const l = meus.map(unParte).sort(unOrdem);
    return `<p class="nf-txt">Este livro está nas referências de ${l.length === 1 ? '1 unidade' : l.length + ' unidades'}:<b class="nf-f">${faixas(meus).join(' · ')}</b></p>
      <ul class="nf-l">${l.map(u => `<li><span class="nf-c">${u.t}</span>${esc(D.unid[u.c] || '')}</li>`).join('')}</ul>`;
  }
  return meusM.length ? `<ul class="nf-l">${meusM.map(m => `<li><span class="nf-c">${esc(unMod(m))}</span>${esc(MODS[m][1])}</li>`).join('')}</ul>` : '';
}
function avisoTxt(sig) {
  return naConta(sig)
    ? `Como você tem <b>${esc(MAT[sig])}</b> na Falcon, já tem um material que cobre todo o edital, feito com base nas especificidades da prova. Este livro é recomendado para quem tem mais tempo e/ou quer ir além.`
    : `Você não tem <b>${esc(MAT[sig])}</b> na Falcon. O material da Falcon, sozinho, cobre todo o edital. Se não puder ou não quiser tê-lo, vai precisar dos livros básicos mais recomendados para a prova: em cada módulo, um livro “para começar” basta.`;
}
const subH = (t, s) => `<h3 class="sub-h"${s ? ` data-s="${s}"` : ''}><span class="sub-h-text">${t}</span><span class="sub-h-rule"></span></h3>`;
const PARTES = [['sumario', 'Sumário do livro'], ['leia', 'Leia para estudar'], ['falcon', 'Na Falcon']];   // cada parte começa numa página nova
function pagina(id, indice) {
  const o = OB[id], st = prat[id], c = ctxDe(id), nf = naFalcon(id);
  const origens = [...new Set(linhas(id).map(r => r.orig))].map(x => ({ unidades: 'citado nas referências das unidades da Falcon', joao_daniel: 'lista do João Daniel' })[x] || 'esteira de leituras da equipe pedagógica');
  return `${o.q ? subH('Por que este livro') + `<p class="pg-pq">${esc(o.q)}</p>` : ''}
    <div class="pg-prat" role="group" aria-labelledby="lvPk">
      <div class="pg-cab"><h3 class="sub-h" id="lvPk"><span class="sub-h-text">Na sua prateleira</span><span class="sub-h-rule"></span></h3><button class="pg-tira" type="button" data-tira${st ? '' : ' style="visibility:hidden"'}>Tirar das prateleiras</button></div>
      <div class="pg-ops">${PRAT.map(p => `<button class="op${st === p.id ? ' is-on' : ''}" type="button" aria-pressed="${st === p.id}" data-prat="${p.id}" title="${p.s}"><span class="sw rb-${p.id}${p.id === 'lido' && parcial(id) ? ' parte' : ''}"></span><span>${p.t}</span></button>`).join('')}</div>
      ${sumDe(id) ? `<p class="pg-pr">${contaCap(id)}</p>` : ''}
    </div>
    <div class="aviso"><span class="aviso-k">${naConta(c.sig) ? 'Você tem esta matéria na Falcon' : 'Você não tem esta matéria na Falcon'}</span>${avisoTxt(c.sig)}</div>
    ${indice ? `<nav class="pg-ix" aria-label="Nestas páginas">${indice.map(([k, t]) => `<button type="button" data-ir="${k}"><span>${t}</span><i></i><em></em></button>`).join('')}</nav>` : ''}
    ${sumario(id)}
    ${leia(id)}
    ${nf ? subH('Na Falcon', 'falcon') + nf : ''}
    ${naConta(c.sig) || ctx.temBanco(D.sid[c.sig]) ? `<div class="pg-acoes"><button class="btn btn-secondary" type="button" data-acao="banco"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M4 12h16M4 19h10"/></svg>Treinar ${c.mod ? 'este módulo' : 'a matéria'} no Banco</button>${naConta(c.sig) ? '<button class="btn btn-tertiary" type="button" data-acao="unidades">Ver as unidades</button>' : ''}</div>` : ''}
    ${ST.equipe ? `<p class="pg-fonte">Só a equipe vê. Origem da indicação: ${esc(origens.join('; '))}.</p>` : ''}`;
}
/* ---------- as páginas: o conteúdo repartido como num livro ---------- */
const SETA = { '1': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>', '-1': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>' };
const rostoCurto = id => {
  const o = OB[id], c = ctxDe(id);
  return `<header class="rc"><p class="rs-k">${esc(MAT[c.sig])}${c.mod ? ' · ' + esc(MODS[c.mod][1]) : ''}</p><p class="rs-niv${c.base ? '' : ' apro'}">${nivTxt(c.base)}</p>${notaDe(c) ? `<p class="rs-nota">${notaDe(c)}</p>` : ''}<h2 class="rs-t" id="lvT" tabindex="-1">${esc(o.t)}</h2>${o.st ? `<p class="rs-st">${esc(o.st)}</p>` : ''}<p class="rs-a">${comEstrela(autores(o.a).join(', '))}</p><p class="rs-ed">${esc([o.ed, o.ano].filter(Boolean).join(' · '))}</p>${tambem(id)}</header>`;
};
/* reparte o conteúdo em páginas da altura "alt". Título nunca fica sozinho no pé; módulo partido repete o nome na página seguinte */
function reparte(html, caixa, alt) {
  const fonte = doc.createElement('div'); fonte.innerHTML = html;
  const pags = []; let P = null;
  const nova = () => { P = doc.createElement('div'); P.className = 'lv-tx'; caixa.replaceChildren(P); pags.push(P); };
  const cabe = () => P.offsetHeight <= alt;
  const divide = n => n.matches('.le-mod,.le-cap,.le-ts,.nf-l,.sm-l,[data-alto]');
  const trilha = []; // os blocos abertos: [original, casca na página atual]
  const casca = () => (trilha.length ? trilha[trilha.length - 1][1] : P);
  function quebra(comAviso) {
    const leva = [], antes = P.cloneNode(true);
    for (let u; (u = P.lastElementChild);) {
      while (u.lastElementChild && divide(u)) u = u.lastElementChild;
      if ((divide(u) && !u.childNodes.length) || u.matches('.le-mh,.le-pa')) { u.remove(); continue; }
      if (u.matches('.sub-h,.le-mat,.sm-ed,.sm-g,.sm-v,.le-pq') || (comAviso && u.matches('.aviso'))) { leva.unshift(u); u.remove(); continue; }
      break;
    }
    const cheia = !P.childElementCount && leva.some(x => x.matches('.le-pq'));   // os títulos e o "para quê" já ocupam a página toda: ficam, e os capítulos vão para a seguinte
    if (cheia) { P.replaceChildren(...antes.childNodes); leva.length = 0; }
    const deLista = x => x.matches('.sm-g,.sm-v,.le-pq'), velha = P; nova(); P.append(...leva.filter(x => !deLista(x)));
    let onde = P;
    trilha.forEach(t => {
      const ficou = cheia || (t[1].isConnected === false && velha.contains(t[1]));
      const n = t[0].cloneNode(false); onde.append(n);
      if (t[0].matches('.le-mod,.le-cap')) {   // o nome do módulo e o do capítulo vão junto para a página nova; "continuação" só no de dentro
        const h = t[0].querySelector('.le-mh,.le-pa').cloneNode(true);
        if (ficou) { $$('.le-ct', P).forEach(x => x.remove()); h.querySelector('span').insertAdjacentHTML('beforeend', '<i class="le-ct"> · continuação</i>'); }
        n.append(h);
      }
      t[1] = n; onde = n;
    });
    onde.append(...leva.filter(deLista));
  }
  function poeNo(n, repetido) {
    casca().append(n);
    if (cabe()) return;
    if (n.matches('.le-i') && n.offsetHeight > alt * .5) { n.dataset.alto = 1; const c = n.querySelector('.le-c'); if (c) c.dataset.alto = 1; }   // tema com muitos capítulos: pode partir
    n.remove();
    if (divide(n)) {
      const filhos = [...n.children], c = n.cloneNode(false);
      casca().append(c); trilha.push([n, c]);
      filhos.forEach(f => poeNo(f.cloneNode(true)));
      trilha.pop(); return;
    }
    if (n.matches('.pg-pq')) {
      const ps = n.textContent.split(' '); casca().append(n);
      let a = 0, b = ps.length;
      while (a < b - 1) { const m = (a + b) >> 1; n.textContent = ps.slice(0, m).join(' '); if (cabe()) a = m; else b = m; }
      if (a < 18) { n.textContent = ps.join(' '); if (repetido) { P.classList.add('longa'); return; } n.remove(); quebra(); poeNo(n, true); return; }
      n.textContent = ps.slice(0, a).join(' ');
      const r = n.cloneNode(false); r.textContent = ps.slice(a).join(' '); quebra(); poeNo(r); return;
    }
    if (!P.childElementCount) { P.classList.add('longa'); casca().append(n); return; }
    quebra(n.matches('.pg-ix'));   // o índice não vai sozinho para outra página: leva o aviso junto
    if (n.matches('.le-mh,.le-pa') && casca().firstElementChild) return;   // a casca já levou o nome do módulo ou do capítulo
    casca().append(n);
    if (!cabe()) P.classList.add('longa');
  }
  nova(); [...fonte.children].forEach(n => { if (n.matches('.sub-h[data-s]') && P.childElementCount) nova(); poeNo(n); });   // cada parte começa numa página limpa
  return pags;
}
const exLibris = () => `<div class="ex"><span class="tb-brand-logo">${LOGO}</span><p>Biblioteca</p><small>Grupo Ubique · Falcon</small></div>`;
function montaFolhas(id) {
  const o = OB[id], F = folhas(o), solo = F.pilha, el = doc.createElement('div'), med = doc.createElement('div');
  const molde = `--c:${o.cor};--lw:${F.lw}px;--lh:${F.lh}px;--m:${F.m}px;left:${F.x}px;top:${F.y}px`;
  el.className = 'lv-livro' + (F.fina ? ' fina' : ''); el.style.cssText = molde;
  el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Páginas do livro');
  el.innerHTML = (solo ? '' : '<div class="lv-f lv-esq"><div class="lv-pg"></div></div>') + '<div class="lv-f lv-dir"><div class="lv-pg"></div></div>';
  lv.classList.toggle('pilha', solo);
  /* a régua: um livro invisível do mesmo tamanho, para medir e para desenhar as páginas que ainda não estão à vista */
  med.className = 'lv lv-regua' + (solo ? ' pilha' : ''); med.setAttribute('aria-hidden', 'true'); med.inert = true;
  med.innerHTML = `<div class="${el.className}" style="${molde}">${solo ? '' : '<div class="lv-f lv-esq"><div class="lv-pg"></div></div>'}<div class="lv-f lv-dir"><div class="lv-pg"></div></div></div>`;
  $$('.lv-regua', ov).forEach(x => x.remove()); ov.append(med);
  const E = { id, el, F, solo, k: 0, esq: $('.lv-esq', el), dir: $('.lv-dir', el), cxE: $('.lv-esq .lv-pg', el), cxD: $('.lv-dir .lv-pg', el), rgE: $('.lv-esq .lv-pg', med), rgD: $('.lv-dir .lv-pg', med) };
  E.W = F.lw - F.m; E.H = F.lh - 2 * F.m;
  const prova = doc.createElement('div'); prova.className = 'lv-in'; prova.innerHTML = '<div class="lv-corpo"></div><footer class="lv-pe"></footer>';
  E.rgD.replaceChildren(prova);
  const corpo = $('.lv-corpo', prova), cs = getComputedStyle(corpo);
  const alt = corpo.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom), parte = ix => reparte((solo ? rostoCurto(id) : '') + pagina(id, ix), corpo, alt);
  let tx = parte(); const ps = PARTES.filter(([k]) => tx.some(t => $(`[data-s="${k}"]`, t))); if (ps.length > 1) { tx = parte(ps); numeraIndice(tx, solo ? 1 : 2); }
  const n = tx.length;
  if (!solo && n % 2 === 0) { const x = doc.createElement('div'); x.className = 'lv-tx so-ex'; x.innerHTML = exLibris(); tx.push(x); }
  else if (!solo && n > 1) { corpo.replaceChildren(tx[n - 1]); if (tx[n - 1].offsetHeight < corpo.clientHeight * .5) { tx[n - 1].classList.add('curta'); tx[n - 1].insertAdjacentHTML('beforeend', exLibris()); } }
  E.max = solo ? n - 1 : (tx.length - 1) / 2;
  E.n = n + (solo ? 0 : 1); E.p1 = solo ? 1 : 2; E.ix = PARTES.map(([k, t]) => [t, tx.findIndex(x => $(`[data-s="${k}"]`, x))]).filter(x => x[1] >= 0);
  E.pags = tx.map((t, i) => {
    const e = !solo && i % 2 === 1, d = doc.createElement('div'); d.className = 'lv-in lado-' + (e ? 'e' : 'd');
    const volta = solo ? i > 0 : e, vai = solo ? i < E.max : !e && i / 2 < E.max;
    d.innerHTML = `<div class="lv-corpo"></div><footer class="lv-pe">${volta ? `<button class="vira v-volta" type="button" data-vira="-1" aria-label="Página anterior">${SETA['-1']}</button>` : ''}${i < n && n > 1 ? `<button class="fol" type="button" data-pula aria-label="Página ${i + E.p1} de ${E.n}. Ir para outra página" title="Ir para outra página">${i + E.p1} de ${E.n}</button>` : ''}${vai ? `<button class="vira v-vai" type="button" data-vira="1"><span>Virar a página</span>${SETA['1']}</button>` : ''}</footer>`;
    $('.lv-corpo', d).append(t); return d;
  });
  if (!solo) { E.rosto = doc.createElement('div'); E.rosto.className = 'lv-in rs'; E.rosto.innerHTML = rosto(id, true); }
  mostra(E);
  return E;
}
/* o índice da primeira página ganha o número da página de cada parte */
function numeraIndice(tx, p1) {
  const ix = $('.pg-ix', tx[0]) || tx.map(t => $('.pg-ix', t)).find(Boolean); if (!ix) return;
  $$('[data-ir]', ix).forEach(b => { const i = tx.findIndex(t => $(`.sub-h[data-s="${b.dataset.ir}"]`, t)); b.dataset.pag = i; $('em', b).textContent = i + p1; });
}
const pagD = (E, k) => (E.solo ? E.pags[k] : E.pags[2 * k]);
const pagE = (E, k) => (k ? E.pags[2 * k - 1] : E.rosto);
function mostra(E) { E.cxD.replaceChildren(pagD(E, E.k)); if (!E.solo) E.cxE.replaceChildren(pagE(E, E.k)); }

/* ---------- pular para uma página ---------- */
const pula = $('#pula');
const paraPag = i => { const E = OV.E; if (!E) return; const k = E.solo ? i : Math.ceil(i / 2); if (k !== E.k) vira(k > E.k ? 1 : -1, null, k).then(() => lv.focus({ preventScroll: true })); };
function abrePula(bt) {
  const E = OV.E; if (!E || OV.ocupado) return; cancelaFolha();
  const at = parseInt(bt.textContent, 10);
  pula.innerHTML = `<form novalidate><label for="pulaN">Ir para a página</label><span><input class="input" id="pulaN" type="number" inputmode="numeric" min="1" max="${E.n}" value="${at}" required><em>de ${E.n}</em><button class="btn btn-primary" type="submit">Ir</button></span></form>
    ${E.ix.length > 1 ? `<div class="pula-ix">${E.ix.map(([t, i]) => `<button type="button" data-pag="${i}"${i + E.p1 === at ? ' aria-current="page"' : ''}><span>${t}</span><i></i><em>${i + E.p1}</em></button>`).join('')}</div>` : ''}`;
  pula.hidden = false;
  const b = bt.getBoundingClientRect(), w = pula.offsetWidth, h = pula.offsetHeight;
  pula.style.left = Math.max(10, Math.min(innerWidth - w - 10, b.left + b.width / 2 - w / 2)) + 'px'; pula.style.top = Math.max(10, b.top - h - 8) + 'px';
  const n = $('#pulaN'); n.focus({ preventScroll: true }); n.select();
}
const fechaPula = () => { if (pula.hidden) return false; pula.hidden = true; pula.innerHTML = ''; return true; };
pula.addEventListener('submit', e => { e.preventDefault(); const i = Math.max(1, Math.min(OV.E.n, +$('#pulaN').value || 1)) - OV.E.p1; fechaPula(); lv.focus({ preventScroll: true }); paraPag(i); });
pula.addEventListener('click', e => { const b = e.target.closest('[data-pag]'); if (b) { fechaPula(); lv.focus({ preventScroll: true }); paraPag(+b.dataset.pag); } });
addEventListener('pointerdown', e => { const a = alvoDe(e); if (!pula.hidden && !pula.contains(a) && !(a.closest && a.closest('[data-pula]'))) fechaPula(); }, true);

/* ---------- virar a página ---------- */
let V = null;      // a folha no ar
let pega = null;   // o ponteiro apertado numa página
const aviso = $('#lvAviso');
const escuro = () => lum2(getComputedStyle(casa).getPropertyValue('--bg')) < .5;
const lum2 = h => { h = h.trim(); return /^#[0-9a-f]{6}$/i.test(h) ? lum(h) : 0; };
/* a imagem de uma página (guardada até o conteúdo mudar) */
function retrato(E, pg, lado) {
  const tema = doc.documentElement.dataset.theme || '', dpr = Math.min(2, devicePixelRatio || 1);
  if (pg && pg._r && pg._rt === tema + dpr) return pg._r;
  const cx = lado === 'e' ? E.rgE : E.rgD, cs = getComputedStyle(E.el);
  const copia = pg && pg.cloneNode(true); if (copia) $$('[id]', copia).forEach(x => x.removeAttribute('id'));
  cx.replaceChildren(copia || '');
  const r = Folha.pinta(cx, lado, cs.getPropertyValue('--papel').trim(), E.solo ? '' : cs.getPropertyValue('--dobra').trim(), dpr);
  if (pg) { pg._r = r; pg._rt = tema + dpr; }
  return r;
}
const esquece = E => [E.rosto, ...E.pags].forEach(p => { if (p) p._r = null; });
/* tira a folha do lugar: por baixo já fica a página de destino */
function levanta(dir, yg, destino) {
  const E = OV.E, k2 = E ? (destino == null ? E.k + dir : destino) : -1;
  if (!E || V || k2 < 0 || k2 > E.max) return null;
  const inv = E.solo && dir < 0;
  const A = E.solo ? retrato(E, pagD(E, inv ? k2 : E.k), 'd') : dir > 0 ? retrato(E, pagD(E, E.k), 'd') : retrato(E, pagE(E, E.k), 'e');
  const B = E.solo ? retrato(E, null, 'd') : dir > 0 ? retrato(E, pagE(E, k2), 'e') : retrato(E, pagD(E, k2), 'd');
  V = { E, dir, k2, inv, W: E.W, H: E.H, px: inv ? -E.W : E.W, yg, ygA: yg, py: yg, pyA: yg, fim: false, espia: false };
  V.alvo = V.px;
  Folha.arma({ casa: E.el, W: E.W, H: E.H, x: E.solo ? 0 : E.F.lw, y: E.F.m, solo: E.solo, dir: E.solo ? 1 : dir, A, B, dpr: Math.min(2, devicePixelRatio || 1), escuro: escuro() });
  Folha.desenha(V.px, V.yg, V.py); Folha.cv.hidden = false;
  if (!inv) { if (dir > 0) E.cxD.replaceChildren(pagD(E, k2)); else E.cxE.replaceChildren(pagE(E, k2)); }
  requestAnimationFrame(anda);
  return V;
}
function anda(t) {
  const v = V; if (!v) return;
  if (v.fim) {
    if (!v.t0) v.t0 = t;
    const u = Math.min(1, (t - v.t0) / v.T), e = v.sozinha ? (u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2) : 1 - (1 - u) ** 3;
    v.px = v.de + (v.ate - v.de) * e;
    v.py = v.sozinha ? v.yg - v.H * .1 * Math.sin(PIv * u) : v.pyD + (v.yg - v.pyD) * e;
    if (u >= 1) { pousa(v.ok); return; }
  } else {
    v.px += (v.alvo - v.px) * (v.espia ? .16 : .42); v.py += (v.pyA - v.py) * .42; v.yg += (v.ygA - v.yg) * .2;
    if (v.espia && v.alvo === v.W && v.W - v.px < .6) { pousa(false); return; }
  }
  Folha.desenha(v.px, v.yg, v.py);
  requestAnimationFrame(anda);
}
const PIv = Math.PI;
function pousa(ok) {
  const v = V; if (!v) return; V = null;
  if (ok) v.E.k = v.k2;
  mostra(v.E); Folha.cv.hidden = true; v.E.el.style.cursor = '';
  if (ok) aviso.textContent = avisoPag(v.E);
  if (v.feito) v.feito(ok);
}
const avisoPag = E => { if (E.solo) return `Página ${E.k + 1} de ${E.n}`; const a = 2 * E.k + 1, b = a + 1; return !E.k ? `Folha de rosto e página 2 de ${E.n}` : b > E.n ? `Página ${a} de ${E.n}` : `Páginas ${a} e ${b} de ${E.n}`; };
/* solta a folha: termina de virar ou volta para o lugar */
function solta1(vira, sozinha) {
  const v = V; if (!v || v.fim) return Promise.resolve(false);
  const virada = v.inv ? v.W : -v.W, casa = v.inv ? -v.W : v.W;
  v.fim = true; v.espia = false; v.ok = vira; v.sozinha = sozinha; v.de = v.px; v.pyD = v.py; v.ate = vira ? virada : casa;
  const falta = Math.abs(v.ate - v.px) / (2 * v.W);
  v.T = sozinha ? 560 + 440 * falta : 240 + 460 * falta;
  OV.ocupado = true;
  return new Promise(r => { v.feito = ok => { OV.ocupado = false; r(ok); }; });
}
const cancelaFolha = () => { if (V && !V.fim) pousa(false); pega = null; };
async function vira(dir, yg, destino) {
  fechaPula(); const E = OV.E; if (!OV.livro || OV.ocupado || !E) return false;
  const k2 = destino == null ? E.k + dir : destino;
  if (V && (V.dir !== dir || V.k2 !== k2)) cancelaFolha();
  if (k2 < 0 || k2 > E.max) return false;
  if (RM.matches || !Folha.ok) {
    OV.ocupado = true;
    const cs = [E.cxE, E.cxD].filter(Boolean).map(c => c.firstElementChild);
    await Promise.all(cs.map(c => c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: 'forwards' }).finished));
    E.k = k2; mostra(E); cs.forEach(para); aviso.textContent = avisoPag(E);
    [E.cxE, E.cxD].filter(Boolean).forEach(c => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 })); OV.ocupado = false; return true;
  }
  if (!V && !levanta(dir, yg == null ? E.H * .9 : yg, k2)) return false;
  const ok = await solta1(true, true);
  return ok;
}
/* onde o ponteiro está no livro: x a partir da lombada, y a partir do topo da folha */
function naFolha(e) {
  const E = OV.E; if (!E) return null;
  const b = E.el.getBoundingClientRect(), x = e.clientX - b.left - (E.solo ? 0 : E.F.lw), y = e.clientY - b.top - E.F.m, lado = E.solo ? 1 : x >= 0 ? 1 : -1, ax = Math.abs(x);
  return { x, y, lado, ax, dentro: ax <= E.W + 14 && y >= -14 && y <= E.H + 14, borda: ax > E.W - 42 || (ax > E.W - 96 && y > E.H - 70) };
}
lv.addEventListener('pointerdown', e => {
  if (e.button || !OV.livro || OV.ocupado) return;
  const E = OV.E, p = naFolha(e); if (!p || !p.dentro || e.target.closest('.longa')) return;
  pega = { x: e.clientX, y: e.clientY, p, mov: false, id: e.pointerId, bt: !!e.target.closest('button,a,[data-cap]'), vx: 0, ux: e.clientX, ut: e.timeStamp, dir: E.solo ? 0 : p.lado };
});
addEventListener('pointermove', e => {
  if (!OV.livro || OV.ocupado || !OV.E) return;
  const E = OV.E;
  if (pega && e.pointerId === pega.id) {
    const dx = e.clientX - pega.x, dy = e.clientY - pega.y;
    if (!pega.mov) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy) * .5) return;
      const dir = E.solo ? (dx < 0 ? 1 : -1) : pega.dir;
      if (!E.solo && dx * dir > 0) return;                 // puxando para fora do livro: nada a virar
      if (!Folha.ok || RM.matches) { pega = null; vira(dir); return; }
      if (V && V.dir !== dir) cancelaFolha();
      const v = V || levanta(dir, Math.max(0, Math.min(E.H, pega.p.y))); if (!v) { pega = null; return; }
      v.espia = false; pega.mov = true; pega.dir = dir; pega.px0 = v.px; E.el.style.cursor = 'grabbing';
      v.yg = v.ygA = Math.max(0, Math.min(E.H, pega.p.y));
      try { lv.setPointerCapture(e.pointerId); } catch { /* o ponteiro já saiu */ }
    }
    const v = V; if (!v) return;
    if (v.inv) v.alvo = Math.min(v.W, -v.W + dx * 2 * v.W / Math.max(120, v.W - pega.p.ax));
    else { const ida = -dx * v.dir, gan = Math.max(1, 2 * v.W / (pega.p.ax + (E.solo ? v.W * .25 : v.W))); v.alvo = Math.max(-v.W, Math.min(v.W, v.W - ida * gan)); }
    v.pyA = v.yg + dy;
    const dt = e.timeStamp - pega.ut; if (dt > 12) { pega.vx = (e.clientX - pega.ux) / dt; pega.ux = e.clientX; pega.ut = e.timeStamp; }
    return;
  }
  /* sem apertar: perto da borda, a folha levanta de leve para mostrar que dá para virar */
  if (e.pointerType !== 'mouse' || e.buttons || !Folha.ok || RM.matches) return;
  const p = naFolha(e), dir = p ? p.lado : 0, perto = p && p.dentro && p.borda && !(E.solo);
  if (perto) {
    if (V && V.dir !== dir) return;
    const v = V || levanta(dir, p.y); if (!v) return;
    const q = Math.abs(p.y / E.H * 2 - 1);
    v.espia = true; v.ygA = v.pyA = p.y; v.alvo = v.W - (26 + 34 * q * q); E.el.style.cursor = 'grab';
  } else if (V && V.espia) { V.alvo = V.W; E.el.style.cursor = ''; }
});
let semClique = 0;
const larga = e => {
  if (!pega || e.pointerId !== pega.id) return;
  const q = pega; pega = null;
  if (!q.mov) { if (e.type === 'pointerup' && !q.bt && q.p.borda && OV.livro && !OV.E.solo) vira(q.dir, q.p.y); return; }
  semClique = performance.now();
  const v = V; if (!v) return; v.E.el.style.cursor = '';
  const rumo = v.inv ? q.vx : -q.vx * v.dir, parou = e.timeStamp - q.ut > 90;
  const feito = v.inv ? (v.px + v.W) / (2 * v.W) : (v.W - v.px) / (2 * v.W);
  solta1(e.type === 'pointerup' && (!parou && Math.abs(rumo) > .35 ? rumo > 0 : feito > .4), false);
};
addEventListener('pointerup', larga); addEventListener('pointercancel', larga);
/* a rodinha também vira: uma página por gesto */
let rAc = 0, rT0 = 0, rSolta = true;
ov.addEventListener('wheel', e => {
  if (!OV.livro || e.target.closest('.longa') || e.target.closest('.pf-ov,.pula')) return;
  e.preventDefault();
  if (e.timeStamp - rT0 > 160) { rAc = 0; rSolta = true; } rT0 = e.timeStamp;
  if (!rSolta || OV.ocupado) return;
  rAc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  if (Math.abs(rAc) > 50) { rSolta = false; vira(rAc > 0 ? 1 : -1); rAc = 0; }
}, { passive: false });
/* na primeira vez que um livro com mais páginas abre, a ponta levanta sozinha */
let mostrou = 0;
async function convida() {
  const E = OV.E; if (!E || !E.max || mostrou > 1 || RM.matches || !Folha.ok) return;
  mostrou++; await dorme(350); if (OV.E !== E || V || pega || OV.ocupado || !OV.livro || E.solo) return;
  const v = levanta(1, E.H * .97); if (!v) return; v.espia = true; v.alvo = v.W - 78; await dorme(620); if (V === v && v.espia) v.alvo = v.W;
}

/* a capa como folha solta, presa na lombada: na frente a capa, no verso a folha de rosto */
function folhaCapa(E, aberta) {
  const c = doc.createElement('div');
  c.className = 'lv-capa'; c.setAttribute('aria-hidden', 'true');
  c.innerHTML = `<div class="lv-cf">${capaDe(OV.id)}${rotVol(OB[OV.id])}<i class="lv-luz"></i></div><div class="lv-cv lv-f lv-esq"><div class="lv-pg">${E.cxE.innerHTML.replace(/ id="[^"]*"| tabindex="[^"]*"/g, '')}</div><i class="lv-luz"></i></div>`;
  c.style.transform = `perspective(3400px) rotateY(${aberta ? -180 : 0}deg)`;
  E.el.append(c);
  const sb = doc.createElement('i'); sb.className = 'lv-sb'; $('.lv-pg', E.dir).append(sb);
  return { c, sb, fr: $('.lv-cf .lv-luz', c), vs: $('.lv-cv .lv-luz', c) };
}
function giraCapa(k, abrindo, T) {
  const o = { duration: T, easing: SIMETRICA, fill: 'forwards', direction: abrindo ? 'normal' : 'reverse' };
  k.fr.animate([{ opacity: 0 }, { opacity: .5, offset: .5 }, { opacity: .5 }], o);
  k.vs.animate([{ opacity: .45 }, { opacity: .45, offset: .5 }, { opacity: 0 }], o);
  k.sb.animate([{ opacity: 1 }, { opacity: 0, offset: .6 }, { opacity: 0 }], o);
  return k.c.animate([{ transform: 'perspective(3400px) rotateY(0deg)' }, { transform: 'perspective(3400px) rotateY(-180deg)' }], o).finished;
}

function acharLombada(id, ctx) {
  const v = ST.vista === 'minhas' ? vM : vE;
  const l = $$(`.sp[data-o="${id}"]`, v).filter(x => !x.hidden && x.offsetParent);
  return l.find(x => x.dataset.ctx === ctx) || l[0] || null;
}
function marcaFora() {
  if (!OV.aberto) return;
  $$('.sp.is-fora').forEach(x => x.classList.remove('is-fora'));
  OV.sp = acharLombada(OV.id, OV.ctx); if (OV.sp) OV.sp.classList.add('is-fora');
}
function trava(sim) { const s = doc.documentElement.style; s.scrollbarGutter = sim && innerWidth > doc.documentElement.clientWidth ? 'stable' : ''; s.overflow = sim ? 'hidden' : ''; }
function navega() {
  $('#ovPos').textContent = `Livro ${OV.i + 1} de ${OV.lista.length}`;
  $('#ovAnt').disabled = OV.i <= 0; $('#ovProx').disabled = OV.i >= OV.lista.length - 1;
}
function foco() {
  if (!OV.aberto) return;
  const el = OV.livro ? $('#lvT', lv) || lv : OV.pronto && OV.L ? OV.L.el : $('#ovX');
  if (el) el.focus({ preventScroll: true });
}
function finaliza() {
  const el = OV.L.el;
  para(el); para(fly);
  el.style.transform = DESC; el.style.opacity = ''; fly.style.transform = '';
  requestAnimationFrame(() => { el.classList.add('solto'); flt.classList.add('boia'); });
  OV.pronto = true; OV.ocupado = false; giro.classList.add('is-on');
  const br = $('.brilho', el);
  if (br && !RM.matches) br.animate([{ backgroundPosition: '130% 0' }, { backgroundPosition: '-30% 0' }], { duration: 1500, easing: 'ease-in-out' });
}

function abre(sp) {
  if (OV.aberto) return;
  escondeDica();
  const fila = $$('.sp', sp.closest('.est,.cub')).filter(x => !x.hidden);
  OV.lista = fila.map(x => ({ id: x.dataset.o, ctx: x.dataset.ctx, base: x.dataset.niv ? x.dataset.niv === 'base' : ehBase(x.dataset.o) }));
  OV.i = fila.indexOf(sp); OV.ctx = sp.dataset.ctx; OV.id = sp.dataset.o; OV.sp = sp;
  OV.aberto = true; OV.ocupado = true; OV.pronto = false; OV.livro = false;
  const r = sp.getBoundingClientRect();
  trava(true); ov.hidden = false;
  OV.L = montaLivro(OV.id, OV.lista[OV.i].base);
  navega();
  sp.classList.add('is-fora');
  if (RM.matches) {
    OV.L.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    scrim.style.opacity = 1; chao.style.opacity = .9;
    finaliza(); foco(); return;
  }
  const q = quadros(OV.L, r), T = 1200;
  fly.animate(q.fly, { duration: T, fill: 'forwards' });
  const a = OV.L.el.animate(q.bk, { duration: T, fill: 'forwards' });
  scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 520, easing: 'ease-out', fill: 'forwards' });
  chao.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 0, transform: 'scale(.4)', offset: .45 }, { opacity: .9, transform: 'scale(1)' }], { duration: T, easing: 'ease-out', fill: 'forwards' });
  a.finished.then(() => { finaliza(); foco(); }).catch(() => {});
}

/* clicar no livro: ele se deita sobre a página da direita e a capa gira em torno da lombada */
async function abreLivro(rapido) {
  if (!OV.aberto || OV.ocupado || OV.livro || !OV.pronto) return;
  OV.ocupado = true; OV.pronto = false; drag = null; giro.classList.remove('is-on');
  const L = OV.L, el = L.el, rm = RM.matches;
  const boia = new DOMMatrix(getComputedStyle(flt).transform).f;
  flt.classList.remove('boia'); el.classList.remove('solto', 'girando');
  const de = el.style.transform || DESC;
  const E = OV.E = montaFolhas(OV.id);
  lv.replaceChildren(E.el);
  chao.getAnimations().forEach(a => a.cancel());
  chao.animate([{ opacity: .9 }, { opacity: 0 }], { duration: rm ? 1 : 300, fill: 'forwards' });
  if (rm || E.F.pilha) {
    lv.hidden = false;
    el.animate([{ transform: de, opacity: 1 }, { transform: tf(-60, .92, ANG - 50, 0), opacity: 0 }], { duration: rm ? 120 : 300, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    await E.dir.animate([{ opacity: 0, transform: rm ? 'none' : 'translateY(56px)' }, { opacity: 1, transform: 'none' }], { duration: rm ? 160 : 480, delay: rm ? 0 : 200, easing: SUAVE, fill: 'backwards' }).finished;
  } else {
    const p = poseAberta(L, E.F), T = rapido ? 420 : 560;
    el.animate([{ transform: de }, { transform: p.bk }], { duration: T, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' });
    await fly.animate([{ transform: `translate(0px,${boia}px)` }, { transform: p.fly }], { duration: T, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' }).finished;
    const k = folhaCapa(E, false);
    E.esq.style.visibility = 'hidden'; lv.hidden = false; fly.style.visibility = 'hidden';
    await giraCapa(k, true, rapido ? 760 : 950);
    E.esq.style.visibility = ''; k.c.remove(); k.sb.remove();
  }
  fly.style.visibility = 'hidden';
  OV.livro = true; OV.ocupado = false; foco(); convida();
}
/* fecha a capa e devolve a pose de onde o livro 3D parte de volta para a estante */
async function fechaFolhas(T) {
  cancelaFolha();
  const E = OV.E, L = OV.L, rm = RM.matches;
  OV.livro = false;
  let pose = null;
  para(fly); para(L.el);
  if (rm || E.F.pilha) {
    fly.style.transform = ''; L.el.style.transform = DESC; fly.style.visibility = '';
    L.el.animate([{ opacity: 0, transform: rm ? DESC : tf(-60, .92, ANG + 40, 0) }, { opacity: 1, transform: DESC }], { duration: rm ? 120 : 380, easing: SUAVE, fill: 'backwards' });
    await E.el.animate([{ opacity: 1 }, { opacity: 0, transform: rm ? 'none' : 'translateY(24px)' }], { duration: rm ? 120 : 260, easing: 'ease-in', fill: 'forwards' }).finished;
  } else {
    pose = poseAberta(L, E.F);
    const k = folhaCapa(E, true);
    E.esq.style.visibility = 'hidden';
    await giraCapa(k, false, T || 520);
    fly.style.transform = pose.fly; L.el.style.transform = pose.bk; fly.style.visibility = '';
  }
  lv.hidden = true; lv.replaceChildren(); $$('.lv-regua', ov).forEach(x => x.remove()); OV.E = null;
  return pose;
}

async function fecha() {
  if (!OV.aberto || OV.ocupado) return; fechaPula();
  OV.ocupado = true; drag = null; giro.classList.remove('is-on');
  const de = OV.livro ? await fechaFolhas() : null;
  OV.pronto = false;
  const L = OV.L, el = L.el, p0 = de ? de.bk : DESC;
  flt.classList.remove('boia'); el.classList.remove('solto', 'girando');
  el.style.transform = p0;
  const sp = acharLombada(OV.id, OV.ctx);
  const r = sp && sp.getBoundingClientRect();
  const dentro = r && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  if (RM.matches || !dentro) {
    await el.animate([{ opacity: 1, transform: p0 }, { opacity: 0, transform: de ? p0 : tf(-80, .9, ANG, 2) }], { duration: RM.matches ? 160 : 380, easing: 'ease-in', fill: 'forwards' }).finished;
    scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' });
    chao.style.opacity = 0;
    await dorme(240);
    return encerra(sp);
  }
  $$('.sp.is-fora').forEach(x => x !== sp && x.classList.remove('is-fora'));
  sp.classList.add('is-fora');
  const q = quadros(L, r, de), T = de ? 1000 : 950;
  para(chao);
  if (!de) { chao.style.opacity = .9; chao.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 380, fill: 'forwards' }); }
  fly.animate(q.fly, { duration: T, direction: 'reverse', fill: 'forwards' });
  para(scrim); scrim.style.opacity = 1;
  scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 640, delay: 300, easing: 'ease-in-out', fill: 'forwards' });
  await el.animate(q.bk, { duration: T, direction: 'reverse', fill: 'forwards' }).finished;
  encerra(sp);
  sp.animate([{ transform: 'translateY(-6px)' }, { transform: 'none' }], { duration: 300, easing: SUAVE });
}
function encerra(sp) {
  $$('.sp.is-fora').forEach(x => x.classList.remove('is-fora'));
  [fly, scrim, chao].forEach(para);
  scrim.style.opacity = 0; chao.style.opacity = 0; fly.style.transform = ''; fly.style.visibility = '';
  flt.innerHTML = ''; lv.hidden = true; lv.replaceChildren(); ov.hidden = true; trava(false);
  OV.aberto = false; OV.ocupado = false; OV.pronto = false; OV.livro = false; OV.troca = false; OV.fila = 0; OV.L = null; OV.E = null; $$('.fly-sai', ov).forEach(x => x.remove());
  if (sp && sp.isConnected) sp.focus({ preventScroll: true });
}

/* setas: o livro da vez sai por um lado e o vizinho chega pelo outro, fechado, mostrando a capa. Se estava aberto, antes ele fecha, e o que chega abre */
async function vai(dir) {
  if (!OV.aberto) return;
  if (OV.ocupado) { if (OV.troca) OV.fila += dir; return; }   // cliques rápidos se somam: o próximo livro já é o certo
  const passo = d => Math.max(0, Math.min(OV.lista.length - 1, OV.i + d)) - OV.i;
  if (!passo(dir)) return;
  cancelaFolha(); fechaPula();
  OV.ocupado = true; OV.troca = true; OV.fila = 0; drag = null; giro.classList.remove('is-on');
  const rm = RM.matches, reabre = OV.livro;
  if (reabre) await fechaFolhas(460);
  OV.pronto = false;
  for (let n = dir; n;) {
    const d = Math.sign(n); OV.fila = 0;
    const L = OV.L, longe = innerWidth / 2 + L.A.W;
    flt.classList.remove('boia'); L.el.classList.remove('solto', 'girando');
    const velho = fly.cloneNode(true); velho.removeAttribute('id'); velho.classList.add('fly-sai'); velho.style.visibility = ''; $$('[id]', velho).forEach(x => x.removeAttribute('id'));
    fly.before(velho);
    const vb = $('.bk', velho), deF = fly.style.transform || 'translate(0px,0px)', deB = L.el.style.transform || DESC;
    OV.i += n; OV.id = OV.lista[OV.i].id; OV.ctx = OV.lista[OV.i].ctx; marcaFora(); navega();
    para(fly); fly.style.transform = ''; fly.style.visibility = '';
    const N = OV.L = montaLivro(OV.id, OV.lista[OV.i].base), vem = innerWidth / 2 + N.A.W;
    if (rm) { velho.remove(); await N.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }).finished; }
    else {
      velho.animate([{ transform: deF }, { transform: `translate(${-d * longe}px,26px)` }], { duration: 520, easing: 'cubic-bezier(.55,0,.75,.35)', fill: 'forwards' }).finished.then(() => velho.remove(), () => velho.remove());
      vb.animate([{ transform: deB }, { transform: tf(-90, .9, ANG - d * 46, 4) }], { duration: 520, easing: 'cubic-bezier(.45,0,.8,.5)', fill: 'forwards' });
      para(chao); chao.style.opacity = .9; chao.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 0, transform: 'scale(.6)', offset: .45 }, { opacity: .9, transform: 'none' }], { duration: 860 });
      fly.animate([{ transform: `translate(${d * vem}px,26px)` }, { transform: 'translate(0px,0px)' }], { duration: 640, delay: 200, easing: SUAVE, fill: 'both' });
      await N.el.animate([{ transform: tf(-90, .9, ANG + d * 52, 4) }, { transform: DESC }], { duration: 660, delay: 200, easing: SUAVE, fill: 'both' }).finished;
    }
    n = passo(OV.fila);
  }
  finaliza();
  if (reabre) { if (!rm) await dorme(160); await abreLivro(true); } else foco();
  OV.troca = false;
  if (passo(OV.fila)) { const f = OV.fila; OV.fila = 0; vai(f); }
}
function atualizaPrat() {
  const E = OV.E; if (!E) return;
  const id = OV.id, st = prat[id], S = sumDe(id), m = S && marcados(id);
  esquece(E);
  E.pags.forEach(pg => {
    $$('.op', pg).forEach(b => { const on = b.dataset.prat === st; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); if (b.dataset.prat === 'lido') $('.sw', b).classList.toggle('parte', parcial(id)); });
    const t = $('[data-tira]', pg); if (t) t.style.visibility = st ? '' : 'hidden';
    const r = $('.pg-pr', pg); if (r) r.innerHTML = contaCap(id);
    if (S) $$('[data-cap]', pg).forEach(l => $('.ck', l).setAttribute('aria-checked', capLido(S, m, +l.dataset.cap)));
  });
}
function refazPagina() {
  if (!OV.E || OV.ocupado) return; fechaPula();
  cancelaFolha(); const k = OV.E.k;
  OV.E = montaFolhas(OV.id); OV.E.k = Math.min(k, OV.E.max); mostra(OV.E); lv.replaceChildren(OV.E.el);
}


/* girar o livro fechado com o mouse ou o dedo; um clique sem arrasto abre */
ov.addEventListener('pointerdown', e => {
  const bk = e.target.closest('.bk'); if (!bk || !OV.pronto || OV.livro) return;
  e.preventDefault();
  drag = { x: e.clientX, y: e.clientY, mov: false };
  bk.setPointerCapture(e.pointerId);
});
ov.addEventListener('pointermove', e => {
  if (!OV.pronto || OV.livro) return;
  const el = OV.L.el;
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.mov && Math.hypot(dx, dy) < 6) return;
    if (!drag.mov) { drag.mov = true; el.classList.remove('solto'); el.classList.add('girando'); flt.classList.remove('boia'); }
    el.style.transform = tf(0, 1, ANG + dx * .55, Math.max(-28, Math.min(28, 2 - dy * .25))); return;
  }
  if (e.pointerType !== 'mouse' || OV.L.A.mob) return;
  const nx = (e.clientX - OV.L.A.x) / innerWidth, ny = (e.clientY - OV.L.A.y) / innerHeight;
  el.style.transform = tf(0, 1, ANG + nx * 14, 2 - ny * 9);
});
const solta = e => {
  if (!drag || !OV.L) return;
  const d = drag; drag = null;
  if (!d.mov) { if (e.type === 'pointerup') abreLivro(); return; }
  const el = OV.L.el; el.classList.remove('girando'); el.classList.add('solto');
  el.style.transform = DESC; flt.classList.add('boia');
};
ov.addEventListener('pointerup', solta); ov.addEventListener('pointercancel', solta);
scrim.addEventListener('click', fecha);
$('#ovX').addEventListener('click', fecha);
$('#ovAnt').addEventListener('click', () => vai(-1));
$('#ovProx').addEventListener('click', () => vai(1));
lv.addEventListener('click', e => {
  if (performance.now() - semClique < 60) return;
  const vb = e.target.closest('[data-vira]');
  if (vb) { const d = +vb.dataset.vira, teclado = e.detail === 0; vira(d).then(ok => { if (!ok || !OV.E) return; const b = $(`[data-vira="${d}"]`, OV.E.el) || $('[data-vira]', OV.E.el); if (b && teclado) b.focus({ preventScroll: true }); else if (!R2.activeElement) lv.focus({ preventScroll: true }); }); return; }
  const ir = e.target.closest('[data-ir]');
  if (ir) { paraPag(+ir.dataset.pag); return; }
  const pl = e.target.closest('[data-pula]'); if (pl) { if (!fechaPula()) abrePula(pl); return; }
  const pf = e.target.closest('[data-pf]'); if (pf) { abrePf(pf.dataset.pf, pf); return; }
  const lc = e.target.closest('[data-cap]'); if (lc) { marcaCap(OV.id, +lc.dataset.cap); return; }
  if (e.target.closest('[data-todos]')) { poe(OV.id, 'lido'); const b = $('.op[data-prat="lido"]', OV.E.el); if (b) b.focus({ preventScroll: true }); return; }
  const op = e.target.closest('.op'); if (op) { const v = op.dataset.prat; poe(OV.id, prat[OV.id] === v && !(v === 'lido' && parcial(OV.id)) ? null : v); return; }
  if (e.target.closest('[data-tira]')) { poe(OV.id, null); $('.op', OV.E.el).focus(); return; }
  const ac = e.target.closest('[data-acao]');
  if (ac) { const c = ctxDe(OV.id); ctx[ac.dataset.acao](D.sid[c.sig], c.mod); }
});
/* o teclado é do livro enquanto ele está aberto: a tecla usada aqui não chega aos atalhos do app */
addEventListener('keydown', e => {
  const a = alvoDe(e), no = a.closest ? a : sobre, usa = () => { e.preventDefault(); e.stopPropagation(); };
  if (!OV.aberto || !(R2.contains(a) || doc.activeElement === doc.body || casa.contains(doc.activeElement))) return;
  if (!pfEl.hidden) { if (e.key === 'Escape') { usa(); fechaPf(); } return; }
  if (e.key === 'Escape') { usa(); if (fechaPula()) lv.focus({ preventScroll: true }); else fecha(); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (!no.closest('input,textarea')) { usa(); const d = e.key === 'ArrowLeft' ? -1 : 1; if (OV.livro && !e.shiftKey) vira(d); else vai(d); } }
  else if (OV.livro && (e.key === 'PageDown' || e.key === 'PageUp')) { usa(); vira(e.key === 'PageUp' ? -1 : 1); }
  else if ((e.key === 'Enter' || e.key === ' ') && no.closest('.bk')) { usa(); abreLivro(); }
}, true);
/* o que se digita na busca também não é atalho do app */
[R1, R2].forEach(r => r.addEventListener('keydown', e => { if (e.target.closest('input')) e.stopPropagation(); }));
/* a apresentação, com as obras e os capítulos que escreveu: o mesmo cartão que a Falcon já abre nas aulas */
const pfEl = $('#pf'); let pfDe = null;
function abrePf(pid, de) {
  const p = PF[pid]; if (!p) return; pfDe = de || null; toastEl.classList.remove('is-on');
  const ids = Object.keys(OB).sort(ordemObra), obras = [], caps = [];
  ids.filter(id => ehDe(p, OB[id].a)).forEach(id => { const o = OB[id], g = o.vs && obras.find(x => x.t === o.t); if (g) g.ids.push(id); else obras.push({ t: o.t, ids: [id] }); });
  ids.forEach(id => { const S = sumDe(id), l = S ? S.c.filter(x => ehDe(p, x[4])) : []; if (l.length) caps.push({ id, S, l }); });
  const meta = o => esc([o.ed, o.ano].filter(Boolean).join(', ')), atual = id => (id === OV.id ? '<span class="pf-aq">É o livro aberto</span>' : `<button class="pf-ir" type="button" data-ir-livro="${id}">Abrir o livro</button>`), colecao = l => (l.length > 1 && l.includes(OV.id) ? '<span class="pf-aq">O livro aberto é um dos volumes</span>' : atual(l.includes(OV.id) ? OV.id : l[0]));
  const outros = x => { const l = String(x[4]).split(/,\s*| e /).filter(n => !p.nomes.includes(n.trim())); return l.length ? ` <i>Com ${esc(l.join(' e '))}.</i>` : ''; };
  pfEl.innerHTML = `<div class="pf-fundo" data-pf-x></div><article class="pf-c" role="dialog" aria-modal="true" aria-labelledby="pfT">
    <button class="ov-ib pf-x" type="button" data-pf-x aria-label="Fechar a apresentação"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <div class="pf-topo">${p.foto ? `<img class="pf-foto" src="${esc(p.foto)}" alt="Retrato de ${esc(p.n)}">` : '<span></span>'}<div>
      <p class="pf-p">${ESTRELA}Equipe de professores da Falcon${p.r && !/^professora?$/i.test(p.r) ? ' · ' + esc(p.r) : ''}</p><h2 class="pf-n" id="pfT" tabindex="-1">${esc(p.n)}</h2>
      ${p.q ? `<p class="pf-q">${esc(p.q.replace(/^["“]\s*|\s*["”]$/g, ''))}</p>` : ''}${p.b ? `<p class="pf-b">${esc(p.b)}</p>` : ''}</div></div>
    ${obras.length || p.ob.length ? `<h3 class="sub-h"><span class="sub-h-text">Obras</span><span class="sub-h-rule"></span></h3><ul class="pf-l">${obras.map(({ t, ids: l }) => {
      const o = OB[l[0]];
      return `<li>${capaDe(l[0])}<div><b>${esc(t)}</b><small>${l.length > 1 ? `${l.length} volumes · ${esc(o.ed)}` : meta(o)}</small>${colecao(l)}</div></li>`;
    }).join('')}${p.ob.map(([, t, , ano, ed, img]) => `<li>${img ? `<img src="${esc(img)}" alt="">` : '<span></span>'}<div><b>${esc(t)}</b><small>${esc([ed, ano].filter(Boolean).join(', '))}</small></div></li>`).join('')}</ul>` : ''}
    ${caps.length ? `<h3 class="sub-h"><span class="sub-h-text">Capítulos que escreveu</span><span class="sub-h-rule"></span></h3><ul class="pf-l">${caps.map(({ id, S, l }) => `<li>${capaDe(id)}<div><b>${esc(nomeDe(id))}</b>${l.map(x => `<p>${x[2] ? `<em>${esc(numCap(S, x[2]))}.</em> ` : ''}${esc(x[3])}${/[.?!]$/.test(x[3]) ? '' : '.'}${outros(x)}</p>`).join('')}${atual(id)}</div></li>`).join('')}</ul>` : ''}
  </article>`;
  pfEl.hidden = false; const c = $('.pf-c', pfEl); $('#pfT').focus({ preventScroll: true });
  if (!RM.matches) { $('.pf-fundo', pfEl).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 }); c.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: SUAVE }); }
}
function fechaPf() { if (pfEl.hidden) return false; pfEl.hidden = true; pfEl.innerHTML = ''; if (pfDe && pfDe.isConnected) pfDe.focus({ preventScroll: true }); else foco(); return true; }
/* do cartão para outro livro: ele entra na fila, ao lado do que está aberto */
function vaiPara(id) {
  fechaPf(); if (id === OV.id || OV.ocupado) return;
  let k = OV.lista.findIndex(x => x.id === id);
  if (k < 0) { const r = linhas(id).find(x => x.base) || linhas(id)[0]; k = OV.i + 1; OV.lista.splice(k, 0, { id, ctx: `${r.sig}:${r.mod || 'all'}`, base: r.base }); }
  vai(k - OV.i);
}
pfEl.addEventListener('click', e => { if (e.target.closest('[data-pf-x]')) fechaPf(); const b = e.target.closest('[data-ir-livro]'); if (b) vaiPara(b.dataset.irLivro); });
/* com o livro aberto, o Tab não escapa para a página de trás (as janelas do app que abrirem por cima ficam livres) */
doc.addEventListener('focusin', e => {
  if (!OV.aberto) return; const a = alvoDe(e);
  if (!pfEl.hidden) { if (!pfEl.contains(a) && (R2.contains(a) || ctx.atras(e.target))) $('#pfT').focus({ preventScroll: true }); } else if (!ov.contains(a) && ctx.atras(e.target)) foco();
});
let rT;
addEventListener('resize', () => {
  cancelAnimationFrame(rT);
  rT = requestAnimationFrame(() => {
    if (!OV.aberto || OV.ocupado) return;
    const base = OV.lista[OV.i].base;
    OV.L = montaLivro(OV.id, base);
    if (!OV.livro) { OV.L.el.style.transform = DESC; OV.L.el.classList.add('solto'); return; }
    fly.style.visibility = 'hidden';
    refazPagina();
  });
});

/* ---------- vistas e filtros ---------- */
function vista(v, semHash) {
  ST.vista = v === 'minhas' ? 'minhas' : 'estantes';
  vE.hidden = ST.vista !== 'estantes'; vM.hidden = ST.vista !== 'minhas';
  $('#segNivel').hidden = ST.vista !== 'estantes';
  $$('[data-vista]').forEach(b => { const on = b.dataset.vista === ST.vista; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on); });
  if (ST.vista === 'minhas') renderMinhas();
  filtra();
  if (!semHash) { history.replaceState(history.state, '', '#/biblioteca' + (ST.vista === 'minhas' ? '?v=minhas' : '')); ctx.marcaEndereco(); }
}
R1.addEventListener('click', e => {
  const sp = e.target.closest('.bib .sp'); if (sp) { abre(sp); return; }
  const vb = e.target.closest('[data-vista]'); if (vb) { vista(vb.dataset.vista); return; }
  const nb = e.target.closest('[data-nivel]');
  if (nb) { ST.nivel = nb.dataset.nivel; $$('[data-nivel]').forEach(b => b.classList.toggle('is-active', b === nb)); filtra(); return; }
  const mb = e.target.closest('[data-mat]');
  if (mb) {
    ST.mat = mb.dataset.mat;
    $$('[data-mat]').forEach(b => { const on = b === mb; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    if (ST.vista !== 'estantes') vista('estantes'); else filtra();
    const topo = $('.bib-corpo').getBoundingClientRect().top + scrollY - alturaTopo() - $('#bibBar').offsetHeight - 22;
    if (scrollY > topo) scrollTo({ top: topo, behavior: RM.matches ? 'auto' : 'smooth' });
    return;
  }
  const pb = e.target.closest('[data-irp]'); if (pb) { vista('minhas'); return; }
  if (e.target.closest('#bibEquipe')) {
    ST.equipe = !ST.equipe; $('#bibEquipe').setAttribute('aria-pressed', ST.equipe); filtra();
    toast(ST.equipe ? 'Modo equipe: mostra os módulos ainda sem livro e, no livro aberto, a origem da indicação e o que falta conferir. Só a equipe vê.' : 'Modo equipe desligado: é assim que o aluno vê.');
  }
});
let bT;
$('#busca').addEventListener('input', () => { clearTimeout(bT); bT = setTimeout(() => { ST.q = $('#busca').value; filtra(); }, 120); });

/* arrastar entre prateleiras (Minhas prateleiras) */
vM.addEventListener('dragstart', e => { const sp = e.target.closest('.sp'); if (!sp) return; escondeDica(); e.dataTransfer.setData('text/plain', sp.dataset.o); e.dataTransfer.effectAllowed = 'move'; });
vM.addEventListener('dragover', e => { const c = e.target.closest('.cub[data-prat]'); if (!c) return; e.preventDefault(); $$('.cub.is-over', vM).forEach(x => x !== c && x.classList.remove('is-over')); c.classList.add('is-over'); });
vM.addEventListener('dragleave', e => { const c = e.target.closest('.cub[data-prat]'); if (c && !c.contains(e.relatedTarget)) c.classList.remove('is-over'); });
vM.addEventListener('drop', e => {
  const c = e.target.closest('.cub[data-prat]'); if (!c) return; e.preventDefault(); c.classList.remove('is-over');
  const id = e.dataTransfer.getData('text/plain'); if (id && OB[id] && prat[id] !== c.dataset.prat) poe(id, c.dataset.prat);
});

/* ---------- começo, e o que o app chama ---------- */
lePrateleiras(E.prateleiras);
const alturaTopo = () => parseInt(getComputedStyle(casa).getPropertyValue('--nav-h'), 10) || 56;   // a barra do alto do app
function tema() {
  const t = doc.documentElement.dataset.theme || 'dark';
  [casa, sobre].forEach(h => { if (h.dataset.theme !== t) h.dataset.theme = t; });
  if (OV.E) esquece(OV.E);
}
new MutationObserver(tema).observe(doc.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
let pronta = false, acessoDe = '';
const quaisTem = () => ORDEM.map(s => (naConta(s) ? 1 : 0) + (ctx.temBanco(D.sid[s]) ? 1 : 0)).join('');
return {
  casa,
  /* a página entra na tela (a casa já está no lugar): desenha tudo de uma vez */
  entra(v) {
    sobre.hidden = false; tema(); this.acesso();
    if (!pronta) { pronta = true; numeros(); renderIdx(); contadores(); }
    vista(v, true);
  },
  vista: v => { if (v !== ST.vista) vista(v, true); },
  /* saiu da página: o livro aberto volta para a estante sem animação */
  sai() {
    escondeDica(); toastEl.classList.remove('is-on'); cancelaFolha(); fechaPula();
    if (!pfEl.hidden) { pfEl.hidden = true; pfEl.innerHTML = ''; }
    if (OV.aberto) { [fly, scrim, chao].concat($$('.bk')).forEach(para); encerra(null); }
    sobre.hidden = true;
  },
  /* as prateleiras podem ter mudado em outro aparelho (nada muda enquanto uma gravação está indo) */
  prateleiras(linhas) {
    if (Object.keys(fila).length || OV.aberto) return;
    const antes = JSON.stringify([prat, lidos]); lePrateleiras(linhas);
    if (JSON.stringify([prat, lidos]) === antes) return;
    Object.keys(OB).forEach(atualizaFitas); contadores(); if (ST.vista === 'minhas') renderMinhas();
  },
  /* mudou o que a pessoa tem (comprou, ganhou acesso): as páginas abertas são refeitas */
  acesso() { const k = quaisTem(); if (k === acessoDe) return; acessoDe = k; if (OV.livro) refazPagina(); },
  livre: () => !OV.aberto && !Object.keys(fila).length,
  fim() { this.sai(); casa.remove(); sobre.remove(); },
};
}
return { cria };
})();
