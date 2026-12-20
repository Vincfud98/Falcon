/* Aniversário do aluno (ideia do dono, 19/12/2026; estreia com a Andrea em 21/12): no dia do aniversário, na primeira
   entrada, um quadro de parabéns com festa (confete saindo de dois canhões, balões subindo) e um recado da equipe.
   A data vem do perfil (campo nascimento, SQL 134, só a própria pessoa lê pela get_my_profile).
   Aniversario.mostrar({ nome }) abre a festa; Aniversario.verificar() abre só se hoje for o dia e ainda não abriu
   neste ano, neste aparelho. Quem chama verificar() é o index.html (depois do ok do dono). */
(function(){
  'use strict';
  if(window.Aniversario) return;
  const $ = function(s, r){ return (r || document).querySelector(s); };
  const CORES = ['#e8cfa0', '#c8a97e', '#f4efe6', '#8e2433', '#cf3a46', '#2f6b4a', '#6fd3a6', '#7aa6d1', '#e9b65a'];
  const BALOES = [['#d8bd93', '#8a6a3c'], ['#b3303d', '#5a0d1a'], ['#2f6b4a', '#123222'], ['#7aa6d1', '#2c4c6e'], ['#f0e6d2', '#a89878'], ['#c8a97e', '#6e4f25'], ['#8e2433', '#3a0a13']];

  const CSS = [
    '.an-fundo{position:fixed;inset:0;z-index:3200;background:rgba(5,6,8,.72);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);display:grid;place-items:center;padding:20px;opacity:0;transition:opacity .5s;font-family:var(--sans)}',
    'html[data-theme="light"] .an-fundo{background:rgba(26,26,26,.42)}',
    '.an-fundo.on{opacity:1}',
    '.an-conf{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:3}',
    '.an-baloes{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:1}',
    '.an-bal{position:absolute;bottom:-190px;width:var(--w,64px);animation:anSobe var(--dur,11s) cubic-bezier(.35,.1,.5,1) var(--del,0s) forwards}',
    '.an-bal>div{animation:anBalanca var(--bal,3.6s) ease-in-out infinite alternate;transform-origin:50% 100%}',
    '.an-bal svg{display:block;width:100%;overflow:visible}',
    '@keyframes anSobe{to{transform:translateY(calc(-100vh - 260px))}}',
    '@keyframes anBalanca{from{transform:rotate(-6deg) translateX(-8px)}to{transform:rotate(6deg) translateX(8px)}}',
    '.an-card{position:relative;z-index:2;width:min(480px,100%);background:var(--bg-card);border:1px solid var(--accent-border);border-radius:4px;box-shadow:0 30px 90px rgba(0,0,0,.5);padding:2.2rem 2rem 1.6rem;text-align:center;transform:translateY(24px) scale(.96);opacity:0;transition:opacity .6s .25s,transform .8s .25s cubic-bezier(.22,1,.36,1)}',
    '.an-fundo.on .an-card{transform:none;opacity:1}',
    '.an-card .s-label{display:inline-block;margin-bottom:1rem}',
    '.an-card h2{font-family:var(--serif);font-weight:500;font-size:2.5rem;line-height:1.08;margin:0 0 1rem;color:var(--text)}',
    '.an-card p{font-size:.98rem;line-height:1.7;color:var(--text-dim);margin:0 auto 1.5rem;max-width:36ch}',
    '.an-bolo{width:92px;margin:0 auto 1rem;display:block}',
    '.an-chama{transform-origin:50% 100%;animation:anChama 1.1s ease-in-out infinite alternate}',
    '.an-chama.b{animation-delay:-.4s}.an-chama.c{animation-delay:-.8s}',
    '@keyframes anChama{from{transform:scale(.9,1) rotate(-4deg)}to{transform:scale(1.08,1.12) rotate(4deg)}}',
    '.an-pe{display:flex;justify-content:center;gap:.6rem;flex-wrap:wrap}',
    '.an-x{position:absolute;top:.8rem;right:.8rem}'
  ].join('\n');

  // bolo com três velinhas (sem emoji: desenho)
  const BOLO = '<svg class="an-bolo" viewBox="0 0 92 84" aria-hidden="true">'
    + '<g fill="#f4efe6"><rect x="22" y="22" width="4" height="16" rx="1.5"/><rect x="44" y="18" width="4" height="20" rx="1.5"/><rect x="66" y="22" width="4" height="16" rx="1.5"/></g>'
    + '<path class="an-chama" d="M24 12 C21 16 21 20 24 21 C27 20 27 16 24 12 Z" fill="#e9b65a"/><path class="an-chama b" d="M46 8 C43 12 43 16 46 17 C49 16 49 12 46 8 Z" fill="#e9b65a"/><path class="an-chama c" d="M68 12 C65 16 65 20 68 21 C71 20 71 16 68 12 Z" fill="#e9b65a"/>'
    + '<rect x="8" y="38" width="76" height="20" rx="3" fill="#8e2433"/><path d="M8 44 q6 7 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 v-6 h-72 z" fill="#f4efe6"/>'
    + '<rect x="4" y="58" width="84" height="20" rx="3" fill="#c8a97e"/><path d="M4 63 q7 7 14 0 t14 0 t14 0 t14 0 t14 0 t14 0 v-5 h-84 z" fill="#f4efe6"/>'
    + '<rect x="0" y="78" width="92" height="4" rx="2" fill="rgba(240,236,228,.35)"/></svg>';

  function balao(cor){
    return '<svg viewBox="0 0 60 150"><defs><radialGradient id="anB' + cor[0].slice(1) + '" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".25" stop-color="' + cor[0] + '"/><stop offset="1" stop-color="' + cor[1] + '"/></radialGradient></defs>'
      + '<path d="M30 76 C30 96 22 104 32 120 C40 134 26 140 30 150" stroke="rgba(240,236,228,.45)" stroke-width="1" fill="none"/>'
      + '<ellipse cx="30" cy="36" rx="26" ry="33" fill="url(#anB' + cor[0].slice(1) + ')"/><path d="M26 69 L34 69 L30 76 Z" fill="' + cor[1] + '"/></svg>';
  }

  // confete: dois canhões nos cantos de baixo e uma chuva leve de cima; papéis que giram e "nadam" ao cair
  function confete(cv){
    const c = cv.getContext('2d'); let W = 0, Hc = 0, P = [];
    function tam(){ W = innerWidth; Hc = innerHeight; const dpr = window.devicePixelRatio || 1; cv.width = Math.round(W * dpr); cv.height = Math.round(Hc * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); }
    tam(); addEventListener('resize', tam);
    function papel(x, y, vx, vy){ return { x: x, y: y, vx: vx, vy: vy, r: Math.random() * 6.28, vr: (Math.random() - .5) * .3, w: 5 + Math.random() * 6, h: 3 + Math.random() * 5, f: Math.random() * 6.28, cor: CORES[Math.floor(Math.random() * CORES.length)], fita: Math.random() < .18 }; }
    function canhoes(){
      const v = Hc / 38;
      for(let k = 0; k < 90; k++){
        const a1 = -Math.PI / 2 + .25 + Math.random() * .55, a2 = -Math.PI / 2 - .25 - Math.random() * .55, s1 = v * (.7 + Math.random() * .6), s2 = v * (.7 + Math.random() * .6);
        P.push(papel(-10, Hc + 10, Math.cos(a1) * s1, Math.sin(a1) * s1), papel(W + 10, Hc + 10, Math.cos(a2) * s2, Math.sin(a2) * s2));
      }
    }
    let chuva = 140;
    function q(){
      if(!cv.isConnected) return;
      c.clearRect(0, 0, W, Hc);
      if(chuva > 0){ chuva--; if(Math.random() < .7) P.push(papel(Math.random() * W, -12, (Math.random() - .5) * 1.5, 1 + Math.random() * 2)); }
      P = P.filter(function(p){
        p.vy += .16; p.vx *= .985; p.vy *= .985; if(p.vy > 3.2) p.vy = 3.2;
        p.f += .08; p.x += p.vx + Math.sin(p.f) * .8; p.y += p.vy; p.r += p.vr;
        c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, Math.cos(p.f * 1.3)); c.fillStyle = p.cor;
        if(p.fita) c.fillRect(-1, -p.h * 1.6, 2, p.h * 3.2); else c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        c.restore();
        return p.y < Hc + 30 && p.x > -60 && p.x < W + 60;
      });
      requestAnimationFrame(q);
    }
    canhoes(); requestAnimationFrame(q);
    return { mais: function(){ canhoes(); chuva = 80; } };
  }

  function soltaBaloes(caixa){
    const n = innerWidth < 600 ? 5 : 9;
    for(let k = 0; k < n; k++){
      const b = document.createElement('div'); b.className = 'an-bal';
      b.style.left = (4 + (k / n) * 88 + Math.random() * 6) + '%';
      b.style.setProperty('--w', (48 + Math.random() * 30) + 'px'); b.style.setProperty('--dur', (9 + Math.random() * 5) + 's');
      b.style.setProperty('--del', (Math.random() * 2.2) + 's'); b.style.setProperty('--bal', (2.8 + Math.random() * 2) + 's');
      b.innerHTML = '<div>' + balao(BALOES[k % BALOES.length]) + '</div>';
      caixa.appendChild(b); setTimeout(function(){ b.remove(); }, 17000);
    }
  }

  function primeiroNome(u){
    const n = (u && (u.nickname || u.displayName || u.name)) || '';
    if(!n || n.indexOf('@') >= 0) return '';
    return n.trim().split(/\s+/)[0];
  }

  function mostrar(op){
    op = op || {};
    if($('.an-fundo')) return;
    if(!$('#anCss')){ const st = document.createElement('style'); st.id = 'anCss'; st.textContent = CSS; document.head.appendChild(st); }
    const nome = op.nome != null ? op.nome : primeiroNome(window.Auth && window.Auth.getUser && window.Auth.getUser());
    const f = document.createElement('div'); f.className = 'an-fundo'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-label', 'Feliz aniversário');
    f.innerHTML = '<div class="an-baloes"></div><canvas class="an-conf"></canvas>'
      + '<div class="an-card"><button class="modal-close an-x" type="button" data-an="x" aria-label="Fechar">×</button>' + BOLO
      + '<span class="s-label">Hoje é o seu dia</span><h2>Feliz aniversário' + (nome ? ', ' + nome.replace(/</g, '&lt;') : '') + '!</h2>'
      + '<p>Toda a equipe da Falcon deseja a você um novo ano de vida com saúde, alegria e muito aprendizado. Hoje, se quiser, pegue leve: os flashcards prometeram ter paciência. A gente segue aqui, torcendo por você.</p>'
      + '<div class="an-pe"><button class="btn-ghost" type="button" data-an="mais">Mais confete</button><button class="btn-primary" type="button" data-an="x">Começar o dia</button></div>'
      + (op.previa ? '<p style="margin:1rem 0 0;font-size:.72rem;color:var(--text-mute)">Prévia: só administradores veem.</p>' : '')
      + '</div>';
    document.body.appendChild(f);
    requestAnimationFrame(function(){ f.classList.add('on'); });
    const conf = confete($('.an-conf', f)); soltaBaloes($('.an-baloes', f));
    function fecha(){ f.classList.remove('on'); document.removeEventListener('keydown', tecla, true); setTimeout(function(){ f.remove(); }, 500); }
    function tecla(ev){ if(ev.key === 'Escape'){ ev.stopPropagation(); fecha(); } }
    document.addEventListener('keydown', tecla, true);
    f.addEventListener('click', function(ev){
      const b = ev.target.closest('[data-an]'); if(!b) return;
      if(b.getAttribute('data-an') === 'mais'){ conf.mais(); soltaBaloes($('.an-baloes', f)); } else fecha();
    });
    setTimeout(function(){ const b = $('[data-an="x"].btn-primary', f); if(b) b.focus({ preventScroll: true }); }, 700);
  }

  // hoje é o aniversário? (29/02 festeja em 28/02 nos anos sem 29)
  function ehHoje(nasc, agora){
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(nasc || ''); if(!m) return false;
    agora = agora || new Date();
    let mes = +m[2], dia = +m[3];
    const bissexto = function(a){ return (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0; };
    if(mes === 2 && dia === 29 && !bissexto(agora.getFullYear())) dia = 28;
    return agora.getMonth() + 1 === mes && agora.getDate() === dia;
  }
  // a tela está livre? (sem o quadro das Novidades, prova em andamento, tour, outra janela ou tela de entrada)
  function livre(){
    const b = document.body;
    if(b.classList.contains('nv-aberto') || b.dataset.simExam) return false;
    if(window.TourFalcon && window.TourFalcon.aberto && window.TourFalcon.aberto()) return false;
    if(document.querySelector('.modal-backdrop.active, .modal.open, .note-modal.open, .tf-camada')) return false;
    return !/^#\/(login|nova-senha|conta)/.test(location.hash || '');
  }
  // Chamado pelo index.html depois da entrada. Abre uma vez por ano, por pessoa, neste aparelho.
  function verificar(){
    try{
      if(window.__embedEstudio) return false;   // dentro do Estúdio a festa entraria na gravação
      const u = window.Auth && window.Auth.getUser && window.Auth.getUser(); if(!u || !u.nascimento) return false;
      if(!ehHoje(u.nascimento)) return false;
      const chave = 'fa_aniv_' + new Date().getFullYear() + '_' + u.id;
      if(localStorage.getItem(chave)) return false;
      let n = 0;
      const t = setInterval(function(){
        if(++n > 600){ clearInterval(t); return; }   // 10 minutos sem tela livre: fica para a próxima entrada
        if(!livre()) return;
        clearInterval(t); localStorage.setItem(chave, '1'); mostrar();
      }, 1000);
      return true;
    }catch(_){ return false; }
  }

  window.Aniversario = { mostrar: mostrar, verificar: verificar, ehHoje: ehHoje };
})();
