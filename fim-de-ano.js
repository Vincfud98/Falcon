/* Fim de ano na Falcon (pedido do dono, 19/12/2026): enfeites de Natal (guirlanda com pisca-pisca na barra do alto,
   gorro no falcão e nas fotos dos professores, neve por trás), fogos de Ano Novo, "O meu 2026" (como o Wrapped) e
   resoluções de Ano Novo.
   NO AR PARA TODOS (dono 20/12/2026): Natal de 20 a 31/12 (guirlanda, gorros, neve, laço no sino, bola no cronômetro,
   estrelinhas no acerto e as caixinhas da história diplomática); Ano Novo de 1º a 10/1 (botão Soltar fogos). O index.html
   só carrega este arquivo nesses dias. Cada um desliga na engrenagem (Aa) ou na Conta.
   PRÉVIA: administrador com ?fimdeano=1 no endereço vê tudo junto, com o painel (O meu 2026, resoluções e o presente
   ficam só na prévia por enquanto).
   Os desenhos (guirlanda, neve, fogos) ficam em window.FimDeAno; as telas "natal" e "anonovo" das Novidades usam. */
(function(){
  'use strict';
  if(window.FimDeAno) return;
  const H = document.documentElement;
  const $ = function(s, r){ return (r || document).querySelector(s); }, $$ = function(s, r){ return Array.from((r || document).querySelectorAll(s)); };
  const ler = function(k, pad){ try{ const v = localStorage.getItem('fa_' + k); return v == null ? pad : v === '1'; }catch(_){ return pad; } };
  const gravar = function(k, v){ try{ localStorage.setItem('fa_' + k, v ? '1' : '0'); }catch(_){ } };
  const vivo = function(el){ return !!(el && el.isConnected); };
  // as datas (dono 20/12/2026): Natal até 31/12, Ano Novo de 1º a 10/1, no relógio do aparelho
  const NATAL_INI = new Date(2026, 11, 20), ANO_INI = new Date(2027, 0, 1), ANO_FIM = new Date(2027, 0, 11);
  let PREVIA = false, faseAtual = '';
  function fase(){ const a = new Date(); return (a >= NATAL_INI && a < ANO_INI) ? 'natal' : ((a >= ANO_INI && a < ANO_FIM) ? 'anonovo' : ''); }
  function emNatal(){ return PREVIA || faseAtual === 'natal'; }
  function emAnoNovo(){ return PREVIA || faseAtual === 'anonovo'; }
  // a escolha que a engrenagem liga e desliga: no Natal, os enfeites; no Ano Novo, o botão dos fogos
  function chave(){ return emNatal() ? 'natal' : 'anonovo'; }

  const CSS = [
    /* guirlanda na barra do alto */
    '.fa-guir{position:absolute;left:0;right:0;top:calc(100% - 13px);height:60px;pointer-events:none;z-index:3;opacity:0;transform:translateY(-6px);transition:opacity .6s,transform .8s cubic-bezier(.22,1,.36,1)}',
    'html[data-fa-natal="on"] .fa-guir{opacity:1;transform:none}',
    '.fa-guir canvas{position:absolute;left:0;top:0}.fa-sw{position:absolute;top:0;height:100%}.fa-sw>div{position:absolute;inset:0}.fa-lacos{z-index:2}',
    '.fa-luz{position:absolute;width:3.2px;height:3.2px;margin:-1.6px 0 0 -1.6px;border-radius:50%;background:#fff6e2;box-shadow:0 0 3px 1px rgba(255,238,200,.95),0 0 11px 3px rgba(255,214,150,.32);animation:faLuz var(--t,5s) ease-in-out var(--d,0s) infinite}',
    '.fa-luz.o{background:#ffd98c;box-shadow:0 0 3px 1px rgba(255,208,120,.95),0 0 11px 3px rgba(236,178,84,.34)}',
    '.fa-luz.c::before,.fa-luz.c::after{content:"";position:absolute;left:50%;top:50%;width:13px;height:1px;margin:-.5px 0 0 -6.5px;background:linear-gradient(90deg,transparent,rgba(255,246,226,.95),transparent);opacity:0;animation:faCint var(--t,5s) ease-in-out var(--d,0s) infinite}',
    '.fa-luz.c::after{transform:rotate(90deg)}',
    '@keyframes faLuz{0%,100%{opacity:.38;transform:scale(.8)}48%{opacity:1;transform:scale(1.18)}60%{opacity:.9;transform:scale(1)}}',
    '@keyframes faCint{0%,40%,70%,100%{opacity:0}52%{opacity:1}}',
    'html[data-theme="light"] .fa-luz{box-shadow:0 0 3px 1px rgba(230,180,90,.9),0 0 9px 2px rgba(214,160,70,.35)}',
    /* gorro no falcão e nas fotos dos professores */
    '.fa-gorro{position:absolute;pointer-events:none;z-index:4;opacity:0;transition:opacity .4s,transform .5s cubic-bezier(.22,1,.36,1)}',
    'html[data-fa-natal="on"] .fa-gorro{opacity:1}',
    '.tb-brand-logo{position:relative}.tb-brand-logo>.fa-gorro{width:22px;left:4px;top:-9px;transform-origin:40% 79%;transform:rotate(-14deg)}',   // a aba do gorro na ponta de cima do losango
    /* a barra pinta de dourado todo path dentro do logo (.tb-brand-logo svg path); o gorro guarda as cores dele */
    '.tb-brand-logo svg.fa-gorro path.fa-gv{fill:url(#faGv)}.tb-brand-logo svg.fa-gorro path.fa-gl{fill:none}',
    /* neve por trás de tudo */
    'html[data-fa-natal="on"][data-fa-neve="on"]{background:var(--bg)}html[data-fa-natal="on"][data-fa-neve="on"] body{background:transparent}',
    '#faNeve{position:fixed;inset:0;width:100vw;height:100vh;z-index:-1;pointer-events:none;opacity:0;transition:opacity .8s}',
    'html[data-fa-natal="on"][data-fa-neve="on"] #faNeve{opacity:1}',
    /* fogos na tela toda */
    '#faFogos{position:fixed;inset:0;width:100vw;height:100vh;z-index:3000;pointer-events:none;transition:opacity 1.2s}',
    '.fa-veu{position:fixed;inset:0;z-index:2999;background:rgba(5,6,9,.62);opacity:0;transition:opacity .8s;pointer-events:none}.fa-veu.on{opacity:1}',
    '.fa-depois{position:fixed;left:50%;bottom:34px;z-index:3001;transform:translate(-50%,20px);opacity:0;transition:opacity .6s,transform .7s cubic-bezier(.22,1,.36,1);display:flex;align-items:center;gap:14px;background:var(--bg-card);border:1px solid var(--accent-border);border-radius:4px;padding:14px 16px 14px 20px;box-shadow:0 20px 60px rgba(0,0,0,.45);font-family:var(--sans)}',
    /* botão no canto: mesma família do "?" (#ajdBtn: 34 px, fundo #1a1d24, borda dourada fraca), logo acima dele */
    '.fa-btfogos{position:fixed;right:16px;bottom:102px;z-index:905;height:34px;display:inline-flex;align-items:center;gap:7px;padding:0 14px 0 10px;border-radius:99px;background:#1a1d24;border:1px solid rgba(200,169,126,.22);box-shadow:0 4px 14px rgba(0,0,0,.16);color:var(--accent);font:400 .68rem var(--sans);letter-spacing:.14em;text-transform:uppercase;cursor:pointer;transition:border-color .25s,color .25s}',
    '.fa-btfogos:hover{border-color:var(--accent);color:var(--accent-hi)}.fa-btfogos svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round}',
    'html[data-theme="light"] .fa-btfogos{background:var(--bg-card);border-color:var(--accent-border)}',
    '.fa-depois.on{opacity:1;transform:translate(-50%,0)}.fa-depois p{margin:0;font-size:.9rem;color:var(--text-dim)}.fa-depois p b{display:block;font-family:var(--serif);font-weight:500;font-size:1.35rem;color:var(--text)}',
    /* sino das notificações: laço vermelho; com aviso novo, balança de vez em quando (e ao passar o mouse) */
    '#tbBell svg.fa-laco{position:absolute;left:9px;top:17px;width:14px;height:11px;stroke:none;stroke-width:0;pointer-events:none;transform-origin:7px -8px;filter:drop-shadow(0 1px 1px rgba(0,0,0,.35));display:none}',
    'html[data-fa-natal="on"] #tbBell svg.fa-laco{display:block}',
    /* o laço fica na boca do sino (no alto ficaria debaixo do número de avisos) e balança junto: os dois giram em torno do topo do sino */
    'html[data-fa-natal="on"] #tbBell svg:not(.fa-laco){transform-origin:50% 10%}',
    'html[data-fa-natal="on"] #tbBell:has(.tb-bell-badge:not([hidden])) svg{animation:faSino 6s ease-in-out infinite}',
    'html[data-fa-natal="on"] #tbBell:hover svg{animation:faSino 1.2s ease-in-out}',
    '@keyframes faSino{0%,78%,100%{transform:none}81%{transform:rotate(16deg)}84%{transform:rotate(-13deg)}87%{transform:rotate(9deg)}90%{transform:rotate(-6deg)}93%{transform:rotate(3deg)}96%{transform:rotate(-1deg)}}',
    /* a bolinha do cronômetro vira bola de árvore: vermelha, brilho, presilha dourada e argola; balança devagar */
    'html[data-fa-natal="on"] #stIdle{width:38px;height:38px;padding:0;border-radius:50%;overflow:visible;border-color:rgba(232,207,160,.5);background:radial-gradient(circle at 33% 28%,#f39a9d 0,#cf3f4b 24%,#8e1d2a 70%,#5e0f1a 100%);box-shadow:inset -4px -6px 9px rgba(0,0,0,.32),inset 3px 3px 6px rgba(255,255,255,.14),0 12px 26px -10px rgba(0,0,0,.75);transform-origin:50% -9px;animation:faBola 4.8s ease-in-out infinite}',
    'html[data-fa-natal="on"] #stIdle:hover{animation-play-state:paused;filter:brightness(1.08)}',
    'html[data-fa-natal="on"] #stIdle svg{stroke:#fff6e2;opacity:.92}',
    'html[data-fa-natal="on"] #stIdle::before{content:"";position:absolute;left:50%;top:-5px;width:12px;height:6px;margin-left:-6px;border-radius:2px 2px 1px 1px;background:linear-gradient(90deg,#8f6d3c,#f2dcab 45%,#b8925a);box-shadow:0 1px 0 rgba(0,0,0,.35)}',
    'html[data-fa-natal="on"] #stIdle::after{content:"";position:absolute;left:50%;top:-11px;width:6px;height:6px;margin-left:-4.5px;border:1.5px solid #d8bd93;border-radius:50%}',
    '@keyframes faBola{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}',
    /* estrelinhas douradas quando o aluno acerta */
    '.fa-brilho{position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:3050}',
    '.fa-brilho svg{position:absolute;left:-7px;top:-7px;width:14px;height:14px;overflow:visible}',
    /* painel da prévia (só na prévia) */
    '.fa-painel{position:fixed;left:16px;bottom:16px;z-index:2500;width:250px;background:var(--bg-card);border:1px dashed var(--accent-border);border-radius:6px;padding:12px 14px;font-family:var(--sans);font-size:.78rem;color:var(--text-dim);box-shadow:0 14px 40px rgba(0,0,0,.35)}',
    '.fa-painel b{display:block;font-weight:500;letter-spacing:.14em;text-transform:uppercase;font-size:.62rem;color:var(--accent);margin-bottom:8px}',
    '.fa-painel button{display:block;width:100%;text-align:left;background:none;border:1px solid var(--border);border-radius:3px;color:var(--text);font:inherit;padding:6px 9px;margin-top:5px;cursor:pointer}.fa-painel button:hover{border-color:var(--accent-border)}',
    '.fa-painel button[aria-pressed]::after{content:"desligado";float:right;color:var(--text-mute)}.fa-painel button[aria-pressed="true"]::after{content:"ligado";color:var(--accent)}',
    '.fa-painel.min>:not(b){display:none}.fa-painel b{cursor:pointer}',
    /* O meu 2026 */
    '.fa-wr{position:fixed;inset:0;z-index:3100;background:#07080a;display:flex;align-items:center;justify-content:center;font-family:var(--sans);color:#f4efe6;opacity:0;transition:opacity .5s}.fa-wr.on{opacity:1}',
    '.fa-wr-palco{position:relative;width:min(430px,94vw);height:min(760px,92vh);border-radius:14px;overflow:hidden;box-shadow:0 30px 90px rgba(0,0,0,.6)}',
    '.fa-wr-barras{position:absolute;left:12px;right:12px;top:12px;display:flex;gap:4px;z-index:5}.fa-wr-barras i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.25);overflow:hidden}.fa-wr-barras i::after{content:"";display:block;height:100%;width:var(--p,0%);background:#fff}',
    '.fa-wr-top{position:absolute;left:14px;right:10px;top:24px;display:flex;align-items:center;justify-content:space-between;z-index:5;font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.75)}',
    '.fa-wr-top button{background:none;border:0;color:#fff;cursor:pointer;padding:6px;opacity:.85}.fa-wr-top svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round}',
    '.fa-wr-s{position:absolute;inset:0;padding:84px 28px 40px;display:flex;flex-direction:column;justify-content:center;opacity:0;pointer-events:none;transition:opacity .45s}.fa-wr-s.on{opacity:1;pointer-events:auto}',
    '.fa-wr-s h2{font-family:var(--serif);font-weight:500;font-size:2.6rem;line-height:1.05;margin:0 0 .8rem;position:relative}.fa-wr-s p{font-size:1.02rem;line-height:1.55;margin:0;color:rgba(244,239,230,.82);position:relative}',
    '.fa-wr-big{font-family:var(--serif);font-weight:500;font-size:6.2rem;line-height:.9;letter-spacing:-.02em;position:relative}',
    '.fa-wr-k{font-size:.72rem;letter-spacing:.18em;text-transform:uppercase;color:rgba(244,239,230,.6);margin-bottom:.7rem;position:relative}',
    '.fa-wr-ex{position:absolute;left:0;right:0;bottom:12px;text-align:center;font-size:.62rem;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.4);z-index:5}',
    '.fa-wr-in{opacity:0;transform:translateY(26px);transition:opacity .6s,transform .8s cubic-bezier(.22,1,.36,1)}.fa-wr-s.on .fa-wr-in{opacity:1;transform:none}',
    '.fa-wr-s.on .fa-wr-in:nth-child(2){transition-delay:.15s}.fa-wr-s.on .fa-wr-in:nth-child(3){transition-delay:.35s}.fa-wr-s.on .fa-wr-in:nth-child(4){transition-delay:.55s}.fa-wr-s.on .fa-wr-in:nth-child(5){transition-delay:.75s}',
    '.fa-wr-blob{position:absolute;border-radius:50%;filter:blur(2px);animation:faBlob 9s ease-in-out infinite alternate}',
    '@keyframes faBlob{to{transform:translate(30px,-40px) scale(1.15)}}',
    '.fa-wr-anel{position:absolute;border-radius:50%;border:2px dashed rgba(255,255,255,.18);animation:faGira 26s linear infinite}@keyframes faGira{to{transform:rotate(360deg)}}',
    '.fa-wr-faixas{position:absolute;inset:-40%;background:repeating-linear-gradient(115deg,rgba(255,255,255,.05) 0 18px,transparent 18px 46px);animation:faFaixa 12s linear infinite}@keyframes faFaixa{to{transform:translateX(92px)}}',
    '.fa-wr-op{display:block;width:100%;margin-top:10px;padding:14px 16px;border-radius:40px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.06);color:#fff;font:400 1rem var(--sans);text-align:left;cursor:pointer;transition:background .25s,border-color .25s}',
    '.fa-wr-op.certo{background:#e8d3a6;color:#1a140b;border-color:#e8d3a6}.fa-wr-op.errado{opacity:.45}',
    '.fa-wr-corr{position:relative;height:250px;margin-top:1.2rem}.fa-wr-corr div{position:absolute;left:0;right:0;height:42px;transition:top .9s cubic-bezier(.22,1,.36,1)}',
    '.fa-wr-corr span{display:block;font-size:.82rem;margin-bottom:4px}.fa-wr-corr i{display:block;height:12px;border-radius:6px;background:linear-gradient(90deg,#f1dcae,#c8a97e);transition:width .9s cubic-bezier(.22,1,.36,1)}',
    '.fa-wr-mes{font-family:var(--serif);font-size:1.6rem;position:relative}',
    '.fa-wr-cal{display:grid;grid-template-columns:repeat(11,1fr);gap:5px;margin-top:1.4rem;position:relative}.fa-wr-cal i{aspect-ratio:1;border-radius:3px;background:rgba(255,255,255,.08);transition:background .3s}.fa-wr-cal i.e{background:rgba(232,211,166,.45)}.fa-wr-cal i.s{background:#f1dcae;box-shadow:0 0 8px rgba(241,220,174,.6)}',
    '.fa-wr-sum{position:relative;border:1px solid rgba(255,255,255,.2);border-radius:10px;padding:18px;background:rgba(0,0,0,.25);display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:1rem 0 1.4rem}',
    '.fa-wr-sum b{display:block;font-family:var(--serif);font-weight:500;font-size:1.9rem;line-height:1}.fa-wr-sum span{font-size:.72rem;color:rgba(244,239,230,.7)}',
    '.fa-wr-bt{position:relative;display:inline-block;padding:12px 18px;border-radius:30px;border:0;background:#f1dcae;color:#16110a;font:500 .82rem var(--sans);letter-spacing:.08em;text-transform:uppercase;cursor:pointer;margin:0 8px 8px 0}.fa-wr-bt.g{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.4)}',
    '.fa-wr-zona{position:absolute;top:60px;bottom:0;z-index:2}.fa-wr-zona.a{left:0;width:30%}.fa-wr-zona.b{right:0;width:70%}',
    '.fa-wr-s.on .fa-wr-op,.fa-wr-s.on .fa-wr-bt{z-index:3}',
    /* resoluções */
    '.fa-res-l{display:flex;flex-direction:column;gap:.6rem;margin:.4rem 0 1rem}.fa-res-l input{width:100%;padding:.7rem .85rem;background:var(--bg);border:1px solid var(--border-strong);border-radius:3px;color:var(--text);font:300 .95rem var(--sans)}.fa-res-l input:focus{outline:none;border-color:var(--accent)}',
    '.fa-chips{display:flex;flex-wrap:wrap;gap:.4rem;margin-bottom:1rem}.fa-chip{border:1px solid var(--border-strong);background:none;border-radius:20px;padding:.35rem .75rem;color:var(--text-dim);font:300 .8rem var(--sans);cursor:pointer}.fa-chip:hover{border-color:var(--accent-border);color:var(--text)}',
    '.fa-res-ok{display:none;border:1px solid var(--green-border,rgba(93,212,159,.35));background:var(--green-lo,rgba(93,212,159,.1));border-radius:3px;padding:.8rem 1rem;font-size:.88rem;color:var(--text);line-height:1.55;margin-bottom:1rem}.fa-res-ok.on{display:block}',
    '.fa-res-chk{display:flex;align-items:center;gap:.7rem;padding:.65rem 0;border-bottom:1px solid var(--border);font-size:.95rem}.fa-res-chk input{width:18px;height:18px;accent-color:var(--accent)}.fa-res-chk.feito span{text-decoration:line-through;color:var(--text-dim)}',
    '.fa-mod-pe{display:flex;justify-content:flex-end;gap:.6rem;flex-wrap:wrap}',
    /* Natal na história diplomática: faixa no Início e o calendário */
    '.fa-calbar{display:flex;align-items:center;gap:1rem;width:100%;margin:0 0 1.4rem;padding:.85rem 1.1rem;background:linear-gradient(100deg,color-mix(in srgb,#8e2433 14%,var(--bg-card)),var(--bg-card) 55%);border:1px solid var(--accent-border);border-radius:4px;color:var(--text);text-align:left;cursor:pointer;font:inherit;transition:border-color .2s,transform .2s}',
    '.fa-calbar:hover{border-color:var(--accent);transform:translateY(-1px)}',
    '.fa-calbar-i{width:34px;height:34px;flex:none;color:var(--accent)}.fa-calbar-i svg{width:100%;height:100%}',
    '.fa-calbar-c{flex:1;display:flex;flex-direction:column;gap:.2rem}.fa-calbar-c .s-label{margin:0}.fa-calbar-txt{font-size:.92rem;color:var(--text-dim)}',
    '.fa-calbar-a{flex:none;font-size:.68rem;letter-spacing:.16em;text-transform:uppercase;color:var(--accent);border:1px solid var(--accent-border);border-radius:3px;padding:.45rem .9rem}',
    '.fa-cal-fundo{position:fixed;inset:0;z-index:1700;background:rgba(5,6,8,.72);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);display:grid;place-items:center;padding:20px;opacity:0;transition:opacity .35s}',
    'html[data-theme="light"] .fa-cal-fundo{background:rgba(26,26,26,.4)}.fa-cal-fundo.on{opacity:1}',
    '.fa-cal{position:relative;width:min(760px,100%);max-height:88vh;overflow:auto;background:linear-gradient(125deg,color-mix(in srgb,#8e2433 20%,var(--bg-card)) 0%,var(--bg-card) 40%,var(--bg-card) 60%,color-mix(in srgb,#2f6b4a 20%,var(--bg-card)) 100%);border:1px solid var(--accent-border);border-radius:4px;box-shadow:0 30px 90px rgba(0,0,0,.5);padding:2rem 2.2rem 2.2rem;transform:translateY(14px);transition:transform .5s cubic-bezier(.22,1,.36,1)}',
    '.fa-cal-fundo.on .fa-cal{transform:none}.fa-cal-x{position:absolute;top:.8rem;right:.8rem}',
    '.fa-cal h2{font-family:var(--serif);font-weight:500;font-size:2rem;line-height:1.12;margin:.4rem 0 .6rem;color:var(--text)}',
    '.fa-cal-sub{margin:0 0 1.4rem;color:var(--text-dim);font-size:.92rem;line-height:1.6}',
    '.fa-cal-grade{display:grid;grid-template-columns:repeat(6,1fr);gap:.7rem}',
    '@media (max-width:640px){.fa-cal-grade{grid-template-columns:repeat(3,1fr)}.fa-cal{padding:1.6rem 1.2rem}}',
    '.fa-cal-cx{position:relative;aspect-ratio:1/1.1;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:.1rem;padding:.7rem .4rem .5rem;background:var(--bg-elev);border:1px solid var(--border);border-radius:4px;color:var(--text);cursor:pointer;font:inherit;transition:border-color .2s,transform .2s,box-shadow .2s}',
    '.fa-cal-cx:not(:disabled):hover{border-color:var(--accent);transform:translateY(-2px)}',
    '.fa-cal-n{font-family:var(--serif);font-size:1.9rem;line-height:1;color:var(--text)}.fa-cal-m{font-size:.6rem;letter-spacing:.18em;text-transform:uppercase;color:var(--text-mute)}',
    '.fa-cal-i{width:30px;height:30px;margin-top:auto;color:var(--accent)}.fa-cal-i svg{width:100%;height:100%}',
    '.fa-cal-t{margin-top:auto;font-size:.66rem;line-height:1.3;color:var(--text-dim);text-align:center}',
    '.fa-cal-cx.hoje{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent),0 0 22px -4px color-mix(in srgb,var(--accent) 55%,transparent)}',
    '.fa-cal-cx.aberta{background:color-mix(in srgb,var(--accent) 7%,var(--bg-elev))}',
    '.fa-cal-cx.fechada{opacity:.45;cursor:default}.fa-cal-cx.fechada .fa-cal-i{color:var(--text-mute);width:18px;height:18px}',
    '.fa-cal-volta{display:block;background:none;border:0;padding:0;margin:0 0 1.2rem;color:var(--accent);font:inherit;font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}',
    '.fa-cal-txt{margin:0 0 1rem;font-size:1rem;line-height:1.75;color:var(--text)}',
    '.fa-cal-tag{display:inline-block;font-size:.7rem;letter-spacing:.08em;color:var(--text-mute);border:1px solid var(--border);border-radius:3px;padding:.25rem .6rem}',
    '.fa-cal-q{margin-top:1.6rem;padding:1.2rem 1.3rem;background:var(--bg-elev);border:1px solid var(--border);border-radius:4px}',
    '.fa-cal-q p{margin:.5rem 0 1rem;font-size:.95rem;line-height:1.7;color:var(--text)}',
    '.fa-cal-bt{display:flex;gap:.6rem}.fa-cal-q.feita .fa-cal-bt button{pointer-events:none}',
    '.fa-cal-q.acertou .escolha{border-color:#5dd49f;color:#5dd49f}.fa-cal-q.errou .escolha{border-color:#e07a7a;color:#e07a7a}',
    '.fa-cal-res{margin-top:1rem;font-size:.92rem;line-height:1.65;color:var(--text-dim)}.fa-cal-res b{color:var(--text)}',
    /* presente de Natal com cupom */
    '.fa-pr .modal{max-width:460px;text-align:center}.fa-pr .modal-body{padding-top:.4rem}',
    '.fa-pr-palco{position:relative;height:270px;display:flex;align-items:flex-end;justify-content:center;margin-bottom:.6rem}',
    '.fa-pr-cx{position:relative;width:150px;height:150px;cursor:pointer;transform-origin:50% 100%;animation:faBal 2.6s ease-in-out infinite;border:0;background:none;padding:0}',
    '.fa-pr-cx:focus-visible{outline:2px solid var(--accent);outline-offset:6px}',
    '@keyframes faBal{0%,60%,100%{transform:none}66%{transform:rotate(-5deg)}72%{transform:rotate(5deg)}78%{transform:rotate(-3deg)}84%{transform:none}}',
    '.fa-pr-cx svg{position:absolute;left:0;width:100%;overflow:visible}.fa-pr-corpo{bottom:0}.fa-pr-tampa{bottom:96px;z-index:3;transition:transform .9s cubic-bezier(.22,1,.36,1),opacity .9s}',
    '.fa-pr.aberto .fa-pr-cx{animation:none;cursor:default}.fa-pr.aberto .fa-pr-tampa{transform:translate(-70px,-150px) rotate(-38deg);opacity:0}',
    '.fa-pr-cup{position:absolute;left:50%;bottom:70px;z-index:2;width:250px;margin-left:-125px;padding:16px 16px 14px;border:1px dashed var(--accent);border-radius:6px;background:var(--bg-elev);box-shadow:0 18px 50px rgba(0,0,0,.4);opacity:0;transform:translateY(60px) scale(.5);transition:opacity .5s .25s,transform 1s .25s cubic-bezier(.22,1,.36,1)}',
    '.fa-pr.aberto .fa-pr-cup{opacity:1;transform:translateY(-34px) scale(1)}',
    '.fa-pr-cup::before,.fa-pr-cup::after{content:"";position:absolute;top:50%;width:16px;height:16px;margin-top:-8px;border-radius:50%;background:var(--bg-card);border:1px dashed var(--accent)}.fa-pr-cup::before{left:-9px;clip-path:inset(0 0 0 50%)}.fa-pr-cup::after{right:-9px;clip-path:inset(0 50% 0 0)}',
    '.fa-pr-cup small{display:block;font-size:.62rem;letter-spacing:.18em;text-transform:uppercase;color:var(--accent)}',
    '.fa-pr-cup b{display:block;font-family:var(--serif);font-weight:500;font-size:2.6rem;line-height:1.05;color:var(--text)}',
    '.fa-pr-cod{display:inline-block;margin-top:6px;padding:5px 12px;border-radius:3px;background:var(--accent-lo);font:500 .95rem var(--sans);letter-spacing:.14em;color:var(--accent-hi)}',
    '.fa-pr-tx{min-height:3.2em;font-size:.92rem;line-height:1.6;color:var(--text-dim);margin:0 0 1rem}',
    '.fa-pr-pe{display:none;justify-content:center;gap:.6rem;flex-wrap:wrap}.fa-pr.aberto .fa-pr-pe{display:flex}',
    '.fa-pr-ex{display:block;margin-top:.9rem;font-size:.7rem;color:var(--text-mute)}',
    '.fa-pr-faisca{position:absolute;left:50%;bottom:120px;width:6px;height:6px;margin-left:-3px;border-radius:50%;background:var(--c,#e8cfa0);box-shadow:0 0 8px var(--c,#e8cfa0);animation:faFai 1.1s cubic-bezier(.22,1,.36,1) forwards;z-index:4}',
    '@keyframes faFai{from{transform:none;opacity:1}to{transform:translate(var(--x),var(--y)) scale(.3);opacity:0}}'
  ].join('\n');

  /* ---------- desenhos ---------- */
  const GORRO = '<svg class="fa-gorro" viewBox="0 0 40 34" aria-hidden="true"><defs><linearGradient id="faGv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cf3a46"/><stop offset="1" stop-color="#6d1220"/></linearGradient><radialGradient id="faGb" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d8d1c4"/></radialGradient></defs>'
    + '<path class="fa-gv" d="M5 26 C8 12 20 2 33 8 C29 11 27 16 26 26 Z" fill="url(#faGv)"/><path class="fa-gl" d="M13 10 C18 6 25 5 30 7" stroke="rgba(255,255,255,.2)" stroke-width="1.2" fill="none"/>'
    + '<rect x="3" y="23" width="26" height="7.5" rx="3.7" fill="url(#faGb)"/><circle cx="34" cy="8" r="4.2" fill="url(#faGb)"/></svg>';

  // guirlanda de pinheiro, um festão por vez: agulhas em camadas (das escuras atrás às claras na frente), um cordão de
  // contas douradas e uma bola no meio. Cada festão tem a sua semente: redesenhado com outra curva (quando o mouse
  // empurra), as agulhas são as mesmas e só acompanham a curva.
  const FESTAO_Y0 = 9;
  function sorteio(sem){ let s = sem; return function(){ s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function festao(c, ox, w, s, i){
    const rnd = sorteio(11 + i * 7919), y0 = FESTAO_Y0;
    const pt = function(t, extra){ return { x: ox + w * t, y: y0 + 4 * (s + (extra || 0)) * t * (1 - t) }; };
    c.fillStyle = 'rgba(216,189,147,.85)';
    for(let t = .04; t < .97; t += .021){ const p = pt(t, 3); c.beginPath(); c.arc(p.x, p.y + 5, .9, 0, 6.29); c.fill(); }
    const verdes = ['#14301f', '#1a3a27', '#21452f', '#285237', '#2f5f40', '#386e4a', '#447c55', '#548b62'];
    c.lineCap = 'round';
    verdes.forEach(function(cor, L){
      c.strokeStyle = cor; c.lineWidth = L < 3 ? 1.25 : 1; c.beginPath();
      for(let t = 0; t <= 1.0001; t += .0055){
        const p = pt(t), esp = 1 - Math.pow(Math.abs(t - .5) * 2, 3) * .3;
        for(let k = 0; k < 2; k++){
          const a = rnd() * 6.283, len = (3 + rnd() * 5) * esp, dx = (rnd() - .5) * 5 * esp, dy = (rnd() - .5) * 6 * esp;
          c.moveTo(p.x + dx, p.y + dy); c.lineTo(p.x + dx + Math.cos(a) * len, p.y + dy + Math.sin(a) * len * .75);
        }
      }
      c.stroke();
    });
    c.fillStyle = 'rgba(255,255,255,.28)';   // geada leve por cima
    for(let t = .02; t < .98; t += .02){ const p = pt(t); c.fillRect(p.x + (rnd() - .5) * 8, p.y - 3 - rnd() * 3, .9, .9); }
    const p = pt(.5), cor = i % 2 === 0 ? ['#fbe8c0', '#c39a5c', '#6e4f25'] : ['#e48a98', '#8e2433', '#3a0a13'], r = 4.3, by = p.y + 3.5;
    const g = c.createRadialGradient(p.x - 1.8, by - 2, .4, p.x, by, r); g.addColorStop(0, cor[0]); g.addColorStop(.5, cor[1]); g.addColorStop(1, cor[2]);
    c.fillStyle = g; c.beginPath(); c.arc(p.x, by, r, 0, 6.29); c.fill();
    c.fillStyle = '#c8a97e'; c.fillRect(p.x - 1.4, by - r - 1.5, 2.8, 1.9);
  }
  // laços de veludo nas emendas (onde a guirlanda fica presa; não se mexem)
  function lacos(c, xs){
    const y = FESTAO_Y0 - 1;
    xs.forEach(function(x){
      c.save(); c.translate(x, y); c.scale(.72, .72); c.translate(-x, -y);
      const g = c.createLinearGradient(x - 11, y - 7, x + 11, y + 9); g.addColorStop(0, '#c0303f'); g.addColorStop(1, '#5a0d1a');
      c.fillStyle = g; c.beginPath();
      c.moveTo(x, y); c.bezierCurveTo(x - 13, y - 9, x - 14, y + 7, x, y + 1.5);
      c.moveTo(x, y); c.bezierCurveTo(x + 13, y - 9, x + 14, y + 7, x, y + 1.5); c.fill();
      c.beginPath(); c.moveTo(x - 1, y + 1); c.quadraticCurveTo(x - 4, y + 9, x - 7.5, y + 16); c.lineTo(x - 4, y + 15); c.quadraticCurveTo(x - 2, y + 8, x + 1, y + 2); c.fill();
      c.beginPath(); c.moveTo(x + 1, y + 1); c.quadraticCurveTo(x + 4, y + 9, x + 7.5, y + 16); c.lineTo(x + 4, y + 15); c.quadraticCurveTo(x + 2, y + 8, x - 1, y + 2); c.fill();
      c.fillStyle = '#7a1424'; c.beginPath(); c.arc(x, y + .8, 2.5, 0, 6.29); c.fill();
      c.strokeStyle = 'rgba(255,215,215,.28)'; c.lineWidth = .7; c.beginPath(); c.moveTo(x - 9.5, y - 3); c.quadraticCurveTo(x - 6, y - 5.5, x - 2, y - 1); c.moveTo(x + 9.5, y - 3); c.quadraticCurveTo(x + 6, y - 5.5, x + 2, y - 1); c.stroke(); c.restore();
    });
  }
  // luzinhas de um festão: onde ficam na curva (t), um pequeno desvio e o jeito de piscar
  function luzesDoFestao(i){
    const rnd = sorteio(5 + i * 104729), L = [];
    for(let t = .05; t < .97; t += .07) L.push({ t: t, dx: (rnd() - .5) * 3, dy: (rnd() - .5) * 5, k: rnd() });
    return L;
  }
  function tela(cv, W, Hc){
    const dpr = window.devicePixelRatio || 1; cv.width = Math.round(W * dpr); cv.height = Math.round(Hc * dpr); cv.style.width = W + 'px'; cv.style.height = Hc + 'px';
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, Hc); return c;
  }
  // a guirlanda inteira parada, num canvas só (tela animada das Novidades); devolve onde ficam as luzinhas
  function guirlanda(cv, W, Hc){
    const c = tela(cv, W, Hc), n = Math.max(2, Math.round(W / 210)), w = W / n, s = Math.min(24, Hc * .42), L = [], xs = [];
    for(let i = 0; i < n; i++){
      festao(c, i * w, w, s, i); if(i) xs.push(i * w);
      luzesDoFestao(i).forEach(function(l){ L.push({ x: i * w + w * l.t + l.dx, y: FESTAO_Y0 + 4 * s * l.t * (1 - l.t) + l.dy, k: l.k }); });
    }
    lacos(c, xs);
    return L;
  }
  function luzes(caixa, L, W){
    caixa.innerHTML = L.map(function(l, i){
      const cls = 'fa-luz' + (l.k > .8 ? ' o' : '') + (i % 9 === 4 ? ' c' : '');
      return '<i class="' + cls + '" style="left:' + l.x.toFixed(1) + 'px;top:' + l.y.toFixed(1) + 'px;--t:' + (4.6 + l.k * 1.8).toFixed(2) + 's;--d:-' + ((l.x / W) * 5.2 + l.k * .7).toFixed(2) + 's"></i>';
    }).join('');
  }

  // neve: flocos de tamanhos diferentes; os maiores caem mais rápido e balançam mais (dá profundidade)
  function neve(cv, opts){
    opts = opts || {};
    const c = cv.getContext('2d'); let F = [], W = 0, Hc = 0, parado = false;
    function tam(){ const r = opts.tela ? { width: innerWidth, height: innerHeight } : cv.getBoundingClientRect(); W = r.width; Hc = r.height; const dpr = window.devicePixelRatio || 1;
      cv.width = Math.round(W * dpr); cv.height = Math.round(Hc * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const qtd = Math.round(W * Hc / (opts.densidade || 15000));
      F = Array.from({ length: qtd }, function(){ const z = Math.random(); return { x: Math.random() * W, y: Math.random() * Hc, z: z, r: .6 + z * 2.1, v: .12 + z * .5, o: Math.random() * 6.28, b: .15 + z * .35 }; }); }
    tam(); if(opts.tela) addEventListener('resize', tam);
    function q(){
      if(!vivo(cv) || parado) return;
      if(opts.tela && !(H.getAttribute('data-fa-natal') === 'on' && H.getAttribute('data-fa-neve') === 'on')){ setTimeout(function(){ requestAnimationFrame(q); }, 500); return; }   // desligada: não desenha
      const claro = H.getAttribute('data-theme') === 'light';
      c.clearRect(0, 0, W, Hc);
      F.forEach(function(f){
        f.y += f.v; f.o += .008 + f.z * .006; f.x += Math.sin(f.o) * (.15 + f.z * .3);
        if(f.y > Hc + 4){ f.y = -4; f.x = Math.random() * W; }
        c.globalAlpha = .25 + f.z * .55; c.fillStyle = claro ? 'rgb(140,156,182)' : 'rgb(240,236,228)';
        c.beginPath(); c.arc(f.x, f.y, f.r, 0, 6.29); c.fill();
      });
      c.globalAlpha = 1; requestAnimationFrame(q);
    }
    requestAnimationFrame(q);
    return { parar: function(){ parado = true; }, tam: tam };
  }

  // fogos com as cores da casa: peônia (esfera), salgueiro (dourado que cai devagar), anel e estalinhos
  const CORES = ['#e8cfa0', '#f4efe6', '#e9b65a', '#8fb5dc', '#6fd3a6', '#ea8d8d', '#d8bd93'];
  function fogos(cv, opts){
    opts = opts || {};
    const c = cv.getContext('2d'); let W = 0, Hc = 0, P = [], R = [], parado = false; const t0 = performance.now();
    function tam(){ const r = opts.tela ? { width: innerWidth, height: innerHeight } : cv.getBoundingClientRect(); W = r.width; Hc = r.height; const dpr = window.devicePixelRatio || 1; cv.width = Math.round(W * dpr); cv.height = Math.round(Hc * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); }
    tam();
    const sobe = function(){ R.push({ x: W * (.12 + Math.random() * .76), y: Hc + 4, py: Hc + 4, vy: -(Hc / 62) * (.8 + Math.random() * .25), alvo: Hc * (.1 + Math.random() * .36), cor: CORES[Math.floor(Math.random() * CORES.length)], tipo: ['peonia', 'peonia', 'salgueiro', 'anel'][Math.floor(Math.random() * 4)] }); };
    function estoura(r){
      const n = r.tipo === 'anel' ? 54 : r.tipo === 'salgueiro' ? 90 : 80, forca = (Hc / 260) * (r.tipo === 'salgueiro' ? 1.05 : 1.25) * (.85 + Math.random() * .3);
      for(let i = 0; i < n; i++){
        const a = (i / n) * 6.283 + Math.random() * .08, s = r.tipo === 'anel' ? forca : forca * (.35 + Math.random() * .65);
        P.push({ x: r.x, y: r.y, px: r.x, py: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * (r.tipo === 'anel' ? .55 : 1), v: 1, d: r.tipo === 'salgueiro' ? .0065 : .0115, g: r.tipo === 'salgueiro' ? .028 : .045, cor: r.tipo === 'salgueiro' ? '#e9c27a' : (Math.random() < .18 ? '#f4efe6' : r.cor), est: Math.random() < .12 });
      }
    }
    function q(){
      if(!vivo(cv) || parado) return;
      const t = performance.now() - t0;
      c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,' + (opts.rastro || .22) + ')'; c.fillRect(0, 0, W, Hc);
      c.globalCompositeOperation = 'lighter';
      const ritmo = opts.loop ? .035 : (t < 7000 ? .075 : t < 9000 ? .03 : 0);
      if(Math.random() < ritmo) sobe();
      R = R.filter(function(r){ r.py = r.y; r.y += r.vy; r.vy *= .986; c.strokeStyle = r.cor; c.globalAlpha = .9; c.lineWidth = 1.6; c.beginPath(); c.moveTo(r.x, r.py + 6); c.lineTo(r.x, r.y); c.stroke(); if(r.y <= r.alvo){ estoura(r); return false; } return true; });
      P = P.filter(function(p){
        p.px = p.x; p.py = p.y; p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= .982; p.vy *= .982; p.v -= p.d;
        c.globalAlpha = Math.max(0, p.v) * (p.est && Math.random() < .5 ? .25 : 1); c.strokeStyle = p.cor; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(p.px, p.py); c.lineTo(p.x, p.y); c.stroke(); return p.v > 0;
      });
      c.globalAlpha = 1;
      if(!opts.loop && t > 9500 && !R.length && !P.length){ if(opts.fim) opts.fim(); return; }
      requestAnimationFrame(q);
    }
    requestAnimationFrame(q);
    return { parar: function(){ parado = true; } };
  }

  /* ---------- na plataforma ---------- */
  let ligado = false, nv = null;
  function aplicar(){ H.setAttribute('data-fa-natal', emNatal() && ler('natal', true) ? 'on' : 'off'); H.setAttribute('data-fa-neve', ler('neve', true) ? 'on' : 'off'); pintarControles(); }
  // Na barra do alto, cada festão é um canvas. O mouse "empurra": chegando por baixo, o festão sobe até ficar acima
  // do ponteiro e deixa ler e clicar o que está atrás; saindo, ele volta a pender com um balanço (mola).
  const GUIR_ALT = 60, GUIR_SAG = 24, GUIR_PAD = 10;   // dono 19/12: "pode ser maior ainda" e "as guirlandas podem mexer"
  let G = null, gmx = -1e4, gmy = -1e4, gAnim = 0;
  function desenhaFestao(q){
    const c = q.c; c.clearRect(0, 0, G.w + 2 * GUIR_PAD, GUIR_ALT);
    festao(c, GUIR_PAD, G.w, q.s, q.i); q.d = q.s;
    q.luzes.forEach(function(l){ l.el.style.top = (FESTAO_Y0 + 4 * q.s * l.t * (1 - l.t) + l.dy).toFixed(1) + 'px'; });
  }
  function poeGuirlanda(){
    const tb = $('header.topbar'); if(!tb) return;
    let g = $('.fa-guir', tb);
    if(!g){ g = document.createElement('div'); g.className = 'fa-guir'; g.setAttribute('aria-hidden', 'true'); tb.appendChild(g); }
    const W = tb.clientWidth; if(G && G.g === g && G.W === W) return;
    const n = Math.max(2, Math.round(W / 210)), w = W / n;
    g.innerHTML = Array.from({ length: n }, function(_, i){ return '<div class="fa-sw" style="left:' + (i * w - GUIR_PAD).toFixed(1) + 'px;width:' + (w + 2 * GUIR_PAD).toFixed(1) + 'px"><canvas></canvas><div></div></div>'; }).join('') + '<canvas class="fa-lacos"></canvas>';
    G = { g: g, W: W, w: w, sw: [] };
    $$('.fa-sw', g).forEach(function(el, i){
      const q = { i: i, s: GUIR_SAG, v: 0, d: -1, c: tela($('canvas', el), w + 2 * GUIR_PAD, GUIR_ALT), luzes: [] };
      const caixa = $('div', el);
      caixa.innerHTML = luzesDoFestao(i).map(function(l, k){
        const x = GUIR_PAD + w * l.t + l.dx, cls = 'fa-luz' + (l.k > .8 ? ' o' : '') + (k % 9 === 4 ? ' c' : '');
        return '<i class="' + cls + '" style="left:' + x.toFixed(1) + 'px;--t:' + (4.6 + l.k * 1.8).toFixed(2) + 's;--d:-' + (((i * w + x) / W) * 5.2 + l.k * .7).toFixed(2) + 's"></i>';
      }).join('');
      q.luzes = luzesDoFestao(i).map(function(l, k){ return { t: l.t, dy: l.dy, el: caixa.children[k] }; });
      desenhaFestao(q); G.sw.push(q);
    });
    lacos(tela($('.fa-lacos', g), W, GUIR_ALT), Array.from({ length: n - 1 }, function(_, i){ return (i + 1) * w; }));
  }
  function empurra(){
    gAnim = 0;
    if(!G || !vivo(G.g) || H.getAttribute('data-fa-natal') !== 'on') return;
    const r = G.g.getBoundingClientRect(); let mexe = false;
    G.sw.forEach(function(q, i){
      let alvo = GUIR_SAG;
      const lx = gmx - r.left - i * G.w, ly = gmy - r.top;
      if(lx > -4 && lx < G.w + 4 && ly > -10 && ly < FESTAO_Y0 + GUIR_SAG + 34){
        const t = Math.min(.97, Math.max(.03, lx / G.w));
        alvo = Math.max(1.5, Math.min(GUIR_SAG, (ly - FESTAO_Y0 - 18) / (4 * t * (1 - t))));   // o ponto mais baixo fica ~18 px acima do ponteiro
      }
      q.v += (alvo - q.s) * .14; q.v *= .74; q.s += q.v;   // mola: sobe rápido, volta balançando
      if(Math.abs(q.s - q.d) > .25) desenhaFestao(q);
      if(Math.abs(q.v) > .03 || Math.abs(alvo - q.s) > .1) mexe = true;
    });
    if(mexe) acordaGuirlanda();
  }
  function acordaGuirlanda(){ if(!gAnim) gAnim = requestAnimationFrame(empurra); }
  function segueMouse(ev){ gmx = ev.clientX; gmy = ev.clientY; acordaGuirlanda(); }
  function soltaMouse(){ gmx = gmy = -1e4; acordaGuirlanda(); }
  function poeGorros(){
    const lg = $('#tbBrand .tb-brand-logo'); if(lg && !$('.fa-gorro', lg)) lg.insertAdjacentHTML('beforeend', GORRO);
    // fotos dos professores: o gorro fica no pai (a foto costuma cortar o que passa da borda redonda)
    // .catalog-card-avatar = fotos nos cartões da página Matérias; #tbAvatar = a foto do próprio aluno na barra do alto
    $$('.lugar-prof-av, .vb-prof-foto, .cmt-avatar.is-prof, .catalog-card-avatar, #tbAvatar').forEach(function(f){
      const alvo = f.tagName === 'IMG' ? f.parentElement : f; if(!alvo || alvo._faG) return; alvo._faG = true;
      const pai = alvo.parentElement; if(!pai) return; if(getComputedStyle(pai).position === 'static') pai.style.position = 'relative';
      const s = document.createElement('span'); s.innerHTML = GORRO; const gr = s.firstChild; gr._alvo = alvo; pai.appendChild(gr);
      // a aba do gorro (40% x 79% do desenho) fica no meio do alto da cabeça, quase reta (dono 19/12: "mais corretinho",
      // a versão inclinada ficava desajeitada); a ponta cai para a direita
      const pos = function(){ const w = alvo.offsetWidth || 24, gw = w * .86; gr.style.width = Math.round(gw) + 'px';
        gr.style.left = Math.round(alvo.offsetLeft + w * .5 - gw * .4) + 'px'; gr.style.top = Math.round(alvo.offsetTop + w * .19 - gw * .85 * .79) + 'px';
        gr.style.transformOrigin = '40% 79%'; gr.style.transform = 'rotate(-3deg)'; };
      pos(); alvo._faPos = pos;
    });
  }
  function poeNeve(){
    if($('#faNeve')) return;
    const cv = document.createElement('canvas'); cv.id = 'faNeve'; document.body.prepend(cv); nv = neve(cv, { tela: true, densidade: 16000 });
  }
  // a neve cai por trás de tudo, também por trás do texto da unidade (dono 19/12: "faça aparecer por trás do texto
  // mesmo"). Com a barra lateral recolhida ela continua (dono 20/12): só para quando a pessoa desliga a neve.
  // a mesma escolha na engrenagem (Aa) e na Conta
  function poeEngrenagem(){
    const pop = $('#displayPrefsPopover'); if(!pop || $('#faDp', pop)) return;
    pop.insertAdjacentHTML('beforeend', '<div class="dp-section" id="faDp"><div class="dp-label">Enfeites de fim de ano</div><div class="ff-ctrl"><button class="lm-btn" data-fa-e="1">Ligados</button><button class="lm-btn" data-fa-e="0">Desligados</button></div></div>');
    $$('[data-fa-e]', pop).forEach(function(b){ b.addEventListener('click', function(ev){ ev.stopPropagation(); gravar(chave(), b.getAttribute('data-fa-e') === '1'); aplicar(); }); });
    pintarControles();   // já abre marcando a escolha atual
  }
  function poeConta(){
    if(!/^#\/conta\/?$/.test(location.hash) || $('#faConta')) return;
    const ref = $('.acc-tutor-lic'); if(!ref) return;
    const sw = function(k, txt){ return '<label class="acc-sw"><input type="checkbox" data-fa-c="' + k + '"><span class="acc-sw-track" aria-hidden="true"><span class="acc-sw-thumb"></span></span><span>' + txt + '</span></label>'; };
    const ajuda = PREVIA ? 'Prévia: para os alunos, o Natal vai de 20 a 31/12 e os fogos, de 1º a 10/1.' : (emNatal() ? 'Os enfeites saem sozinhos em 1º de janeiro.' : 'O botão sai sozinho em 11 de janeiro.');
    ref.insertAdjacentHTML('afterend', '<section class="account-fields-section" id="faConta" style="margin-top:1.2rem"><div class="field"><span class="acc-lic-tit">Enfeites de fim de ano</span>'
      + (emNatal() ? sw('natal', 'Enfeites de Natal: a guirlanda na barra do alto, o gorro no falcão e as estrelinhas quando você acerta') + sw('neve', 'Neve no fundo, caindo por trás de tudo, também do texto') : '')
      + (emAnoNovo() ? sw('anonovo', 'O botão Soltar fogos, no canto da tela') : '')
      + '<span class="field-help">' + ajuda + ' Você também pode ligar e desligar na engrenagem (Aa) do alto.</span></div></section>');
    $$('[data-fa-c]').forEach(function(i){ i.addEventListener('change', function(){ gravar(i.getAttribute('data-fa-c'), i.checked); aplicar(); }); });
    pintarControles();
  }
  function pintarControles(){
    const on = ler(chave(), true);
    $$('[data-fa-e]').forEach(function(b){ b.classList.toggle('active', (b.getAttribute('data-fa-e') === '1') === on); });
    $$('[data-fa-c]').forEach(function(i){ i.checked = ler(i.getAttribute('data-fa-c'), true); });
    $$('.fa-painel [data-fa-p]').forEach(function(b){ b.setAttribute('aria-pressed', String(ler(b.getAttribute('data-fa-p'), true))); });
  }

  /* ---------- fogos na tela toda ---------- */
  // op.noQuadro: a novidade "Feliz 2027" acabou de abrir; o fundo do quadro já escurece, então sem véu
  function soltarFogos(op){
    op = op || {};
    if($('#faFogos')) return;
    $$('.fa-depois').forEach(function(x){ x.remove(); });
    const veu = document.createElement('div'); veu.className = 'fa-veu'; if(!op.noQuadro) document.body.appendChild(veu);
    const cv = document.createElement('canvas'); cv.id = 'faFogos'; document.body.appendChild(cv);
    requestAnimationFrame(function(){ veu.classList.add('on'); });
    fogos(cv, { tela: true, fim: function(){ cv.style.opacity = '0'; veu.classList.remove('on'); setTimeout(function(){ cv.remove(); veu.remove(); if(PREVIA) depoisDoQuadro(); }, 1200); } });
  }
  // o cartão "O meu 2026 | Minhas resoluções" espera o aluno fechar o quadro das Novidades
  function depoisDoQuadro(){
    if(!document.body.classList.contains('nv-aberto')){ depois(); return; }
    const t = setInterval(function(){ if(!document.body.classList.contains('nv-aberto')){ clearInterval(t); setTimeout(depois, 400); } }, 400);
  }
  // botão "Soltar fogos" no canto, junto do "?" e da bolinha do cronômetro: de 1º a 10/1 (e na prévia)
  function poeBotaoFogos(){
    let b = $('#faBtFogos'); const quer = emAnoNovo() && ler('anonovo', true);
    if(!quer){ if(b) b.remove(); return; }
    if(b) return;
    b = document.createElement('button'); b.type = 'button'; b.id = 'faBtFogos'; b.className = 'fa-btfogos'; b.title = 'Soltar fogos';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/></svg><span>Soltar fogos</span>';
    b.addEventListener('click', function(){ soltarFogos(); });
    document.body.appendChild(b);
  }
  function depois(){
    $$('.fa-depois').forEach(function(x){ x.remove(); });
    const d = document.createElement('div'); d.className = 'fa-depois';
    d.innerHTML = '<p><b>Feliz 2027</b>Que tal olhar para trás antes de começar?</p><button type="button" class="btn-ghost" data-fa="wrap">O meu 2026</button><button type="button" class="btn-primary" data-fa="res">Minhas resoluções</button><button type="button" class="modal-close" aria-label="Fechar" data-fa="x">×</button>';
    document.body.appendChild(d); requestAnimationFrame(function(){ d.classList.add('on'); });
    d.addEventListener('click', function(ev){ const b = ev.target.closest('[data-fa]'); if(!b) return; d.remove(); if(b.dataset.fa === 'wrap') meu2026(); else if(b.dataset.fa === 'res') resolucoes(); });
  }

  /* ---------- O meu 2026 (números de exemplo nesta prévia) ---------- */
  const EX = { inicio: 'outubro', semanas: 11, horas: 212, questoes: 1284, acerto: 71, top: 'Política Internacional', cresceu: ['Economia', 54, 72], seq: 23, coruja: true };
  const CORRIDA = [
    ['Outubro', [['Política Internacional', 40], ['História do Brasil', 34], ['Economia', 22], ['Português', 18], ['Geografia', 12]]],
    ['Novembro', [['Economia', 58], ['Política Internacional', 55], ['História do Brasil', 41], ['Geografia', 30], ['Português', 26]]],
    ['Dezembro', [['Política Internacional', 88], ['Economia', 79], ['História do Brasil', 52], ['Português', 44], ['Geografia', 39]]]
  ];
  function fundo(cor1, cor2, extra){ return '<div style="position:absolute;inset:0;background:radial-gradient(120% 80% at 20% 0%,' + cor1 + ',' + cor2 + ')"></div>' + (extra || ''); }
  function meu2026(){
    $$('.fa-wr').forEach(function(x){ x.remove(); });
    const S = [
      { bg: fundo('#1d5a40', '#0b2219', '<div class="fa-wr-anel" style="width:520px;height:520px;left:-160px;top:-120px"></div><div class="fa-wr-anel" style="width:300px;height:300px;right:-90px;bottom:-60px;animation-duration:18s"></div>'),
        html: '<div class="fa-wr-k fa-wr-in">O seu 2026 na Falcon</div><div class="fa-wr-big fa-wr-in">2026</div><h2 class="fa-wr-in" style="margin-top:1rem">Foi curto, mas foi seu.</h2><p class="fa-wr-in">Você chegou em ' + EX.inicio + '. Em ' + EX.semanas + ' semanas, olha só o que deu.</p>' },
      { bg: fundo('#7a1f30', '#24070e', '<div class="fa-wr-faixas"></div>'),
        html: '<div class="fa-wr-k fa-wr-in">Tempo de estudo</div><h2 class="fa-wr-in">Você estudou</h2><div class="fa-wr-big fa-wr-in"><span data-conta="' + EX.horas + '">0</span> h</div><p class="fa-wr-in" style="margin-top:1rem">Dá quase 9 dias inteiros, sem parar nem para dormir.</p>' },
      { bg: fundo('#1c4472', '#08152a', '<div class="fa-wr-blob" style="width:260px;height:260px;right:-60px;top:80px;background:radial-gradient(circle,rgba(143,181,220,.35),transparent 70%)"></div>'),
        html: '<div class="fa-wr-k fa-wr-in">Questões</div><div class="fa-wr-big fa-wr-in" style="font-size:5rem"><span data-conta="' + EX.questoes + '">0</span></div><h2 class="fa-wr-in">questões resolvidas</h2>'
          + '<div class="fa-wr-in" style="position:relative;display:flex;align-items:center;gap:16px;margin-top:1rem"><svg viewBox="0 0 80 80" width="86" height="86"><circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="7"/><circle data-anel cx="40" cy="40" r="34" fill="none" stroke="#f1dcae" stroke-width="7" stroke-linecap="round" stroke-dasharray="213.6" stroke-dashoffset="213.6" transform="rotate(-90 40 40)" style="transition:stroke-dashoffset 1.6s cubic-bezier(.22,1,.36,1) .5s"/></svg><p><b style="font-family:var(--serif);font-size:2rem;color:#fff">' + EX.acerto + '%</b><br>de acerto</p></div>' },
      { bg: fundo('#5c4613', '#1c1405'), quiz: true,
        html: '<div class="fa-wr-k fa-wr-in">Um teste rápido</div><h2 class="fa-wr-in">Qual matéria você mais estudou em 2026?</h2><div class="fa-wr-in" style="position:relative">'
          + ['Economia', 'Política Internacional', 'História do Brasil'].map(function(m){ return '<button type="button" class="fa-wr-op" data-op="' + m + '">' + m + '</button>'; }).join('') + '</div><p class="fa-wr-in" data-quiz-r style="margin-top:1rem;min-height:1.6em"></p>' },
      { bg: fundo('#16324f', '#070f1a'), corrida: true,
        html: '<div class="fa-wr-k fa-wr-in">A corrida das matérias</div><div class="fa-wr-mes fa-wr-in" data-mes>Outubro</div><div class="fa-wr-corr fa-wr-in" data-corr></div>' },
      { bg: fundo('#20523a', '#071a10', '<div class="fa-wr-blob" style="width:300px;height:300px;left:-80px;bottom:-40px;background:radial-gradient(circle,rgba(111,211,166,.3),transparent 70%)"></div>'),
        html: '<div class="fa-wr-k fa-wr-in">Onde você mais cresceu</div><h2 class="fa-wr-in">' + EX.cresceu[0] + '</h2><div class="fa-wr-big fa-wr-in" style="font-size:4.4rem">' + EX.cresceu[1] + '% <span style="font-size:2.4rem;opacity:.7">para</span> ' + EX.cresceu[2] + '%</div><p class="fa-wr-in" style="margin-top:1rem">de acerto, entre a primeira e a última semana. Quem disse que Economia não entra?</p>' },
      { bg: fundo('#4a2a12', '#170c04'), cal: true,
        html: '<div class="fa-wr-k fa-wr-in">Constância</div><div class="fa-wr-big fa-wr-in">' + EX.seq + ' dias</div><h2 class="fa-wr-in" style="font-size:2rem">seguidos, a sua maior sequência</h2><div class="fa-wr-cal fa-wr-in" data-cal></div>' },
      { bg: fundo('#24204f', '#09081a', '<svg viewBox="0 0 100 100" style="position:absolute;right:28px;top:96px;width:90px;opacity:.9"><path d="M62 12a38 38 0 1 0 26 58A30 30 0 1 1 62 12z" fill="#f1dcae"/></svg>'),
        html: '<div class="fa-wr-k fa-wr-in">O seu jeito de estudar</div><h2 class="fa-wr-in" style="font-size:3.2rem">Você é Coruja.</h2><p class="fa-wr-in">Metade do seu estudo foi depois das 22h. O silêncio da noite rendeu: foi quando você mais acertou.</p>' },
      { bg: fundo('#1d5a40', '#08160f', '<div class="fa-wr-anel" style="width:420px;height:420px;right:-200px;top:-150px"></div>'),
        html: '<div class="fa-wr-k fa-wr-in">O seu 2026</div><h2 class="fa-wr-in">Um ano de estudo</h2><div class="fa-wr-sum fa-wr-in"><div><b>' + EX.horas + ' h</b><span>de estudo</span></div><div><b>1.284</b><span>questões</span></div><div><b>' + EX.acerto + '%</b><span>de acerto</span></div><div><b>' + EX.seq + ' dias</b><span>de sequência</span></div><div style="grid-column:1/-1"><b style="font-size:1.4rem">' + EX.top + '</b><span>a matéria do seu ano</span></div></div>'
          + '<div class="fa-wr-in" style="position:relative"><button type="button" class="fa-wr-bt" data-fa-wr="res">Escrever minhas resoluções</button><button type="button" class="fa-wr-bt g" data-fa-wr="x">Começar 2027</button></div>' }
    ];
    const w = document.createElement('div'); w.className = 'fa-wr';
    w.innerHTML = '<div class="fa-wr-palco"><div class="fa-wr-barras">' + S.map(function(){ return '<i></i>'; }).join('') + '</div>'
      + '<div class="fa-wr-top"><span>Falcon · 2026</span><span><button type="button" data-fa-wr="pausa" aria-label="Pausar"><svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg></button><button type="button" data-fa-wr="x" aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></span></div>'
      + S.map(function(s, i){ return '<section class="fa-wr-s" data-i="' + i + '">' + s.bg + s.html + '</section>'; }).join('')
      + '<span class="fa-wr-zona a" data-fa-wr="volta"></span><span class="fa-wr-zona b" data-fa-wr="vai"></span><div class="fa-wr-ex">Prévia: números de exemplo</div></div>';
    document.body.appendChild(w); requestAnimationFrame(function(){ w.classList.add('on'); });
    let i = -1, tempo = 0, pausa = false, ultimo = performance.now(), quizFeito = false, timers = [];
    const DUR = 7000, barras = $$('.fa-wr-barras i', w), secs = $$('.fa-wr-s', w);
    function limpa(){ timers.forEach(clearTimeout); timers = []; }
    function vai(n){
      if(n >= S.length){ fecha(); return; } if(n < 0) n = 0;
      limpa(); i = n; tempo = 0;
      secs.forEach(function(s, k){ s.classList.toggle('on', k === i); });
      barras.forEach(function(b, k){ b.style.setProperty('--p', k < i ? '100%' : '0%'); });
      const s = secs[i], d = S[i];
      $$('[data-conta]', s).forEach(function(el){ const alvo = Number(el.getAttribute('data-conta')), t0 = performance.now(); (function q(){ const p = Math.min(1, (performance.now() - t0) / 1500), v = Math.round(alvo * (1 - Math.pow(1 - p, 3))); el.textContent = v.toLocaleString('pt-BR'); if(p < 1 && w.isConnected) requestAnimationFrame(q); })(); });
      const an = $('[data-anel]', s); if(an){ an.style.strokeDashoffset = '213.6'; timers.push(setTimeout(function(){ an.style.strokeDashoffset = String(213.6 * (1 - EX.acerto / 100)); }, 60)); }
      if(d.corrida){ const box = $('[data-corr]', s), mes = $('[data-mes]', s);
        const nomes = CORRIDA[0][1].map(function(x){ return x[0]; });
        box.innerHTML = nomes.map(function(n2){ return '<div data-m="' + n2 + '"><span>' + n2 + '</span><i style="width:0"></i></div>'; }).join('');
        CORRIDA.forEach(function(etapa, k){ timers.push(setTimeout(function(){ mes.textContent = etapa[0]; const max = etapa[1][0][1];
          etapa[1].forEach(function(x, pos){ const r = $('[data-m="' + x[0] + '"]', box); if(!r) return; r.style.top = (pos * 50) + 'px'; $('i', r).style.width = Math.round(x[1] / max * 100) + '%'; }); }, 300 + k * 1900)); }); }
      if(d.cal){ const cal = $('[data-cal]', s); cal.innerHTML = Array.from({ length: 77 }, function(){ return '<i></i>'; }).join(''); const q = $$('i', cal);
        q.forEach(function(c2, k){ const estudou = k % 7 !== 6 || k > 40, seq = k >= 44 && k < 44 + EX.seq; timers.push(setTimeout(function(){ if(seq) c2.className = 's'; else if(estudou && (k * 7) % 5 !== 0) c2.className = 'e'; }, 400 + k * 22)); }); }
    }
    function fecha(){ limpa(); w.classList.remove('on'); setTimeout(function(){ w.remove(); }, 450); }
    function q(){
      if(!w.isConnected) return; const agora = performance.now(), dt = agora - ultimo; ultimo = agora;
      const segura = S[i] && S[i].quiz && !quizFeito;
      if(!pausa && !segura && i < S.length - 1){ tempo += dt; if(barras[i]) barras[i].style.setProperty('--p', Math.min(100, tempo / DUR * 100) + '%'); if(tempo >= DUR) vai(i + 1); }
      requestAnimationFrame(q);
    }
    w.addEventListener('click', function(ev){
      const op = ev.target.closest('[data-op]');
      if(op){ if(quizFeito) return; quizFeito = true; const certo = op.getAttribute('data-op') === EX.top;
        $$('[data-op]', w).forEach(function(b){ b.classList.add(b.getAttribute('data-op') === EX.top ? 'certo' : 'errado'); });
        $('[data-quiz-r]', w).textContent = certo ? 'Acertou. Foi ela, de longe.' : 'Quase: foi ' + EX.top + '.'; timers.push(setTimeout(function(){ vai(i + 1); }, 2600)); return; }
      const b = ev.target.closest('[data-fa-wr]'); if(!b) return; const a = b.getAttribute('data-fa-wr');
      if(a === 'x') fecha(); else if(a === 'res'){ fecha(); resolucoes(); } else if(a === 'pausa'){ pausa = !pausa; b.style.opacity = pausa ? '.45' : ''; }
      else if(a === 'volta') vai(i - 1); else if(a === 'vai') vai(i + 1);
    });
    document.addEventListener('keydown', function tecla(ev){ if(!w.isConnected){ document.removeEventListener('keydown', tecla); return; } if(ev.key === 'Escape') fecha(); else if(ev.key === 'ArrowRight') vai(i + 1); else if(ev.key === 'ArrowLeft') vai(i - 1); });
    vai(0); requestAnimationFrame(q);
  }

  /* ---------- resoluções de Ano Novo ---------- */
  const SUG = ['Resolver 3 mil questões no ano', 'Fechar o edital de Economia', 'Revisar os flashcards todo dia', 'Fazer um simulado por mês', 'Ler a News toda segunda', 'Dormir antes da meia-noite'];
  function resolucoes(modo){
    $$('#faRes').forEach(function(x){ x.remove(); });
    let lista = []; try{ lista = JSON.parse(localStorage.getItem('fa_res') || '[]'); }catch(_){ }
    const m = document.createElement('div'); m.className = 'modal-backdrop active'; m.id = 'faRes'; m.style.zIndex = '1700';
    const fim = modo === 'fim';
    m.innerHTML = '<div class="modal" role="dialog" aria-modal="true" style="max-width:560px"><header class="modal-header"><div><span class="s-label">' + (fim ? 'Dezembro de 2027' : 'Ano Novo') + '</span><h2>' + (fim ? 'As resoluções que você fez' : 'Suas resoluções para 2027') + '</h2></div><button class="modal-close" type="button" data-fa-r="x" aria-label="Fechar">×</button></header><div class="modal-body">'
      + (fim
        ? '<p style="margin:0 0 .8rem;color:var(--text-dim);font-size:.92rem">Em janeiro você escreveu estas metas. Marque o que cumpriu.</p>' + (lista.length ? lista : SUG.slice(0, 4)).map(function(r, k){ return '<label class="fa-res-chk' + (k < 2 ? ' feito' : '') + '"><input type="checkbox"' + (k < 2 ? ' checked' : '') + '><span>' + r.replace(/</g, '&lt;') + '</span></label>'; }).join('') + '<p data-fa-conta style="margin:1rem 0;color:var(--text-dim);font-size:.88rem"></p><div class="fa-mod-pe"><button class="btn-primary" type="button" data-fa-r="x">Guardar</button></div>'
        : '<p style="margin:0 0 .8rem;color:var(--text-dim);font-size:.92rem;line-height:1.6">Escreva até três metas. Elas ficam no seu Plano de estudos e, em dezembro de 2027, a gente devolve para você marcar o que cumpriu.</p>'
          + '<div class="fa-res-l">' + [0, 1, 2].map(function(k){ return '<input type="text" maxlength="90" placeholder="Meta ' + (k + 1) + '" value="' + (lista[k] || '').replace(/"/g, '&quot;') + '">'; }).join('') + '</div>'
          + '<div class="fa-chips">' + SUG.map(function(s){ return '<button type="button" class="fa-chip">' + s + '</button>'; }).join('') + '</div>'
          + '<div class="fa-res-ok" data-fa-ok>Guardado. As suas metas estão no Plano de estudos. Boa sorte em 2027: a gente torce por você.</div>'
          + '<div class="fa-mod-pe"><button class="btn-ghost" type="button" data-fa-r="x">Agora não</button><button class="btn-primary" type="button" data-fa-r="ok">Guardar minhas metas</button></div>')
      + '</div></div>';
    document.body.appendChild(m);
    const conta = function(){ const c = $('[data-fa-conta]', m); if(!c) return; const t = $$('.fa-res-chk input', m), f = t.filter(function(x){ return x.checked; }).length; c.textContent = f + ' de ' + t.length + ' cumpridas. ' + (f === t.length ? 'Todas! Que ano.' : f ? 'Bom trabalho. O resto vem em 2028.' : 'Tudo bem: 2028 está aí.'); };
    conta();
    m.addEventListener('change', function(ev){ const l = ev.target.closest('.fa-res-chk'); if(l){ l.classList.toggle('feito', ev.target.checked); conta(); } });
    m.addEventListener('click', function(ev){
      if(ev.target === m){ m.remove(); return; }
      const ch = ev.target.closest('.fa-chip'); if(ch){ const vazio = $$('.fa-res-l input', m).find(function(x){ return !x.value.trim(); }); if(vazio){ vazio.value = ch.textContent; vazio.focus(); } return; }
      const b = ev.target.closest('[data-fa-r]'); if(!b) return;
      if(b.getAttribute('data-fa-r') === 'ok'){ const v = $$('.fa-res-l input', m).map(function(x){ return x.value.trim(); }).filter(Boolean); try{ localStorage.setItem('fa_res', JSON.stringify(v)); }catch(_){ } $('[data-fa-ok]', m).classList.add('on'); setTimeout(function(){ m.remove(); }, 2400); return; }
      m.remove();
    });
  }

  /* ---------- presente de Natal: cupom de 10% (ideia do dono 19/12; ainda passa pelo marketing) ---------- */
  const CUPOM = 'FALCONNATAL10';   // código de exemplo da prévia
  function presente(){
    $$('#faPr').forEach(function(x){ x.remove(); });
    const m = document.createElement('div'); m.className = 'modal-backdrop active fa-pr'; m.id = 'faPr'; m.style.zIndex = '1700';   // acima do quadro das Novidades (1600)
    m.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><header class="modal-header"><div><span class="s-label">Boas festas</span><h2>Um presente para você</h2></div><button class="modal-close" type="button" data-fa-pr="x" aria-label="Fechar">×</button></header><div class="modal-body">'
      + '<div class="fa-pr-palco"><div class="fa-pr-cup"><small>Cupom de Natal</small><b>10% off</b><span class="fa-pr-cod">' + CUPOM + '</span></div>'
      + '<button type="button" class="fa-pr-cx" data-fa-pr="abre" aria-label="Abrir o presente">'
      + '<svg class="fa-pr-tampa" viewBox="0 0 150 54"><defs><linearGradient id="faPt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6b4a"/><stop offset="1" stop-color="#1c4430"/></linearGradient><linearGradient id="faPf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cf3a46"/><stop offset="1" stop-color="#6d1220"/></linearGradient></defs>'
      + '<path d="M75 30 C52 6 32 4 34 18 C36 30 58 31 75 30 Z M75 30 C98 6 118 4 116 18 C114 30 92 31 75 30 Z" fill="url(#faPf)"/><path d="M44 17 C50 11 62 16 70 26" stroke="rgba(255,220,220,.35)" stroke-width="1.4" fill="none"/>'
      + '<rect x="4" y="28" width="142" height="24" rx="3" fill="url(#faPt)"/><rect x="66" y="28" width="18" height="24" fill="url(#faPf)"/><rect x="4" y="28" width="142" height="3" fill="rgba(255,255,255,.12)"/><circle cx="75" cy="30" r="6" fill="#7a1424"/></svg>'
      + '<svg class="fa-pr-corpo" viewBox="0 0 150 100"><defs><linearGradient id="faPc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#28583d"/><stop offset="1" stop-color="#143222"/></linearGradient></defs>'
      + '<rect x="12" y="0" width="126" height="100" rx="3" fill="url(#faPc)"/><rect x="66" y="0" width="18" height="100" fill="url(#faPf)"/><rect x="12" y="0" width="126" height="8" fill="rgba(0,0,0,.22)"/>'
      + '<g fill="rgba(216,189,147,.5)"><circle cx="34" cy="30" r="1.6"/><circle cx="48" cy="62" r="1.6"/><circle cx="28" cy="82" r="1.6"/><circle cx="104" cy="26" r="1.6"/><circle cx="118" cy="58" r="1.6"/><circle cx="100" cy="84" r="1.6"/></g></svg>'
      + '</button></div>'
      + '<p class="fa-pr-tx" data-fa-pr-tx>Toque no presente para abrir.</p>'
      + '<div class="fa-pr-pe"><button class="btn-ghost" type="button" data-fa-pr="copia">Copiar cupom</button><button class="btn-primary" type="button" data-fa-pr="loja">Ir para a Loja</button></div>'
      + '<span class="fa-pr-ex">Prévia: cupom de exemplo. O desconto de verdade ainda passa pelo marketing.</span></div></div>';
    document.body.appendChild(m);
    const tx = $('[data-fa-pr-tx]', m);
    m.addEventListener('click', function(ev){
      if(ev.target === m){ m.remove(); return; }
      const b = ev.target.closest('[data-fa-pr]'); if(!b) return; const a = b.getAttribute('data-fa-pr');
      if(a === 'x'){ m.remove(); return; }
      if(a === 'abre'){
        if(m.classList.contains('aberto')) return; m.classList.add('aberto');
        const palco = $('.fa-pr-palco', m);
        for(let k = 0; k < 26; k++){ const i = document.createElement('i'), ang = (k / 26) * 6.283, d = 70 + Math.random() * 70;
          i.className = 'fa-pr-faisca'; i.style.setProperty('--x', Math.round(Math.cos(ang) * d) + 'px'); i.style.setProperty('--y', Math.round(Math.sin(ang) * d * .8 - 40) + 'px'); i.style.setProperty('--c', CORES[k % CORES.length]); palco.appendChild(i); setTimeout(function(){ i.remove(); }, 1200); }
        tx.textContent = 'É seu: 10% de desconto na compra de qualquer coisa da Loja. Use o cupom na hora de pagar.';
        return;
      }
      if(a === 'copia'){ try{ navigator.clipboard.writeText(CUPOM).then(function(){ b.textContent = 'Copiado'; }, function(){ b.textContent = CUPOM; }); }catch(_){ b.textContent = CUPOM; } return; }
      if(a === 'loja'){ m.remove(); location.hash = '#/concursos'; }
    });
  }

  // prévia do aniversário (aniversario.js; ideia do dono 19/12, estreia com a Andrea em 21/12)
  function aniversario(){
    const abre = function(){ window.Aniversario.mostrar({ previa: true }); };
    if(window.Aniversario){ abre(); return; }
    const s = document.createElement('script'); s.src = 'aniversario.js?v=3'; s.onload = abre; document.body.appendChild(s);
  }

  /* ---------- Natal na história diplomática: uma caixinha por dia, de 20 a 31/12 (ideia aprovada pelo dono 19/12) ----------
     Cada caixinha: um fato que aconteceu naquele dia e uma questão de prova (CEBRASPE, do nosso banco) sobre o assunto.
     O "Por quê" é nosso (os itens escolhidos não têm comentário no banco). */
  const CAL = [
    { d: 20, data: '20 de dezembro de 1999', tit: 'Macau volta à China', mat: 'Política Internacional',
      txt: 'À meia-noite de 20 de dezembro de 1999, Portugal entregou a administração de Macau à China. Terminavam mais de quatro séculos de presença portuguesa no território, iniciada em meados do século XVI. Macau virou uma região administrativa especial, com leis e moeda próprias, no modelo "um país, dois sistemas", o mesmo aplicado a Hong Kong dois anos antes. A data costuma ser lembrada como o fim da era colonial europeia na Ásia.',
      q: { id: 5827, cod: '[#18-2/2012]', gab: 'E', item: 'A recuperação do exercício da soberania chinesa sobre Macau gerou um impasse diplomático entre Brasil e China, em razão de o governo brasileiro ter reconhecido Macau como Estado independente.',
        pq: 'O Brasil nunca reconheceu Macau como Estado independente: acompanhou a transferência e segue a política de uma só China. Não houve impasse diplomático.' } },
    { d: 21, data: '21 de dezembro de 1965', tit: 'Uma convenção contra a discriminação racial', mat: 'Direito Internacional Público',
      txt: 'Em 21 de dezembro de 1965, a Assembleia Geral da ONU adotou a Convenção Internacional sobre a Eliminação de Todas as Formas de Discriminação Racial. Foi o primeiro dos grandes tratados de direitos humanos das Nações Unidas e criou um comitê para acompanhar o que cada Estado faz para cumpri-lo. O Brasil a ratificou poucos anos depois. Diferente de uma declaração, uma convenção obriga quem a ratifica.',
      q: { id: 5816, cod: '[#179/2026]', gab: 'E', item: 'A Declaração e o Plano de Ação de Durban, adotados pela III Conferência Mundial contra o Racismo, realizada em 2001, na África do Sul, constitui tratado vinculante de direitos humanos, que estabeleceu obrigações legais para os Estados signatários no combate ao racismo, à discriminação racial, à xenofobia e às intolerâncias correlatas, além de ter servido de base para iniciativas como a criação do Fórum Permanente das Nações Unidas sobre Afrodescendentes.',
        pq: 'A Declaração e o Programa de Ação de Durban são um compromisso político, sem força de tratado: não criam obrigações jurídicas para os Estados. A convenção de 1965, sim, obriga quem a ratificou.' } },
    { d: 22, data: '22 de dezembro de 1989', tit: 'O Portão de Brandemburgo se abre', mat: 'História Mundial',
      txt: 'Seis semanas depois da queda do Muro de Berlim, em 22 de dezembro de 1989, o Portão de Brandemburgo foi reaberto. O chanceler da Alemanha Ocidental, Helmut Kohl, atravessou-o para encontrar o primeiro-ministro da Alemanha Oriental, Hans Modrow, diante de uma multidão. Menos de um ano depois, em 3 de outubro de 1990, as duas Alemanhas se reunificaram.',
      q: { id: 3844, cod: '[#79/2025]', gab: 'C', item: 'A queda de seus satélites europeus a partir do final dos anos 1980 e a difícil aceitação por Moscou da reunificação alemã contribuíram para incrementar o colapso da então União Soviética como superpotência internacional.',
        pq: 'A perda dos aliados do Leste Europeu a partir de 1989 e a reunificação alemã, aceita a contragosto por Moscou, aceleraram o fim da União Soviética como superpotência.' } },
    { d: 23, data: '23 de dezembro de 1913', tit: 'Nasce o Federal Reserve', mat: 'Economia',
      txt: 'Em 23 de dezembro de 1913, o presidente Woodrow Wilson assinou a lei que criou o Federal Reserve, o banco central dos Estados Unidos. A ideia ganhou força depois do Pânico de 1907, quando banqueiros privados tiveram de socorrer o sistema. O Fed nasceu para ser o emprestador de última instância: dar dinheiro aos bancos numa crise, para que o pânico não vire uma quebradeira.',
      q: { id: 4773, cod: '[#69-4/2017]', gab: 'E', item: 'As funções do Federal Reserve System (FED) dos Estados Unidos da América incluem a de emprestador de última instância, utilizada para enfrentar danos causados por crises financeiras severas. Exercida pelo FED no enfrentamento da crise de 1929, essa função não foi adotada no trato da crise financeira de 2008, que, por isso, teve sua dimensão sistêmica ampliada.',
        pq: 'É o contrário. Em 1929, o Fed não agiu como emprestador de última instância e deixou milhares de bancos quebrarem, o que aprofundou a Depressão. Em 2008, agiu com força: cortou os juros e pôs dinheiro no sistema em larga escala.' } },
    { d: 24, data: '24 de dezembro de 1814', tit: 'Paz assinada na véspera de Natal', mat: 'História Mundial',
      txt: 'Na véspera de Natal de 1814, americanos e britânicos assinaram em Gante, na atual Bélgica, o tratado que encerrou a Guerra de 1812. Ninguém ganhou território: tudo voltou a ser como antes da guerra. Como a notícia atravessava o Atlântico de navio, ainda houve uma grande batalha depois da paz assinada, em Nova Orleans, em janeiro de 1815. Cem anos depois, na mesma noite, soldados inimigos fariam outra pausa: é a caixinha de amanhã.',
      q: { id: 2892, cod: '[#56-1/2022]', gab: 'E', item: 'A Guerra de 1812 foi um dos fatores de fortalecimento do nacionalismo norte-americano nos anos seguintes, reunindo, com grande apoio popular, os interesses da opinião pública aos dos políticos diante das disputas contra a Inglaterra.',
        pq: 'O fim da guerra trouxe, sim, uma onda de nacionalismo. Mas o conflito dividiu o país: a declaração de guerra passou por pouco no Congresso, e a Nova Inglaterra resistiu a ela. Não houve essa união da opinião pública com os políticos.' } },
    { d: 25, data: '25 de dezembro de 1914', tit: 'A trégua de Natal', mat: 'História Mundial',
      txt: 'No primeiro Natal da Primeira Guerra Mundial, em vários trechos da frente ocidental, soldados britânicos e alemães saíram das trincheiras sem ordem de ninguém. Cantaram, trocaram cigarros e chocolate, enterraram os seus mortos e, em alguns lugares, jogaram futebol na terra de ninguém. A trégua não se repetiu nos anos seguintes: os comandos proibiram. Feliz Natal, de toda a equipe da Falcon.',
      q: { id: 5439, cod: '[#54-3/2018]', gab: 'E', item: 'Aliado comercial das principais potências beligerantes, o Brasil declarou neutralidade na Primeira Guerra Mundial e enfrentou represálias impostas pelos ingleses às nações que mantiveram relações comerciais com a Alemanha. O país manteve essa posição até o final do conflito, a despeito da pressão exercida pelo governo dos Estados Unidos da América para o estabelecimento de um bloco americano contrário aos germânicos.',
        pq: 'O Brasil não ficou neutro até o fim. Depois do afundamento de navios brasileiros por submarinos alemães, declarou guerra à Alemanha em outubro de 1917.' } },
    { d: 26, data: '26 de dezembro de 1991', tit: 'O fim da União Soviética', mat: 'História Mundial',
      txt: 'Na noite de 25 de dezembro de 1991, Mikhail Gorbachev renunciou em um pronunciamento na televisão, e a bandeira vermelha desceu do Kremlin. No dia seguinte, o Soviete das Repúblicas declarou que a União Soviética deixava de existir. As quinze repúblicas viraram Estados independentes, e a Rússia ficou com a cadeira permanente no Conselho de Segurança.',
      q: { id: 6260, cod: '[#55-1/2007]', gab: 'E', item: 'A experiência atualmente vivida pela China não difere, em seus aspectos estruturais e definidores, daquela conduzida por Gorbachev na extinta URSS, ou seja, faz-se a adequação entre a abertura econômica e a liberalização política do regime.',
        pq: 'A China abriu a economia sem abrir a política: o Partido Comunista manteve o controle do regime. Gorbachev juntou a reforma econômica (perestroika) com a abertura política (glasnost).' } },
    { d: 27, data: '27 de dezembro de 1945', tit: 'FMI e Banco Mundial passam a existir', mat: 'Economia',
      txt: 'Os acordos foram negociados em Bretton Woods, nos Estados Unidos, em julho de 1944, por 44 países, entre eles o Brasil. Mas o Fundo Monetário Internacional e o Banco Internacional para Reconstrução e Desenvolvimento só passaram a existir de fato em 27 de dezembro de 1945, quando países suficientes assinaram os seus convênios constitutivos. O FMI cuidaria do câmbio e das crises de balanço de pagamentos; o BIRD, da reconstrução e do desenvolvimento.',
      q: { id: 3782, cod: '[#70-1/2010]', gab: 'E', item: 'O FMI e o BIRD emanaram da Carta de Havana (1947). Por sua vez, o GATT foi criado pelo Acordo de Bretton Woods (1944), tendo sido o Brasil um dos 23 signatários originais.',
        pq: 'Está trocado. O FMI e o BIRD nasceram em Bretton Woods (1944). O GATT é de 1947, assinado em Genebra, e a Carta de Havana, que criaria a Organização Internacional do Comércio, nunca entrou em vigor.' } },
    { d: 28, data: '28 de dezembro de 1836', tit: 'A Espanha reconhece o México', mat: 'História do Brasil',
      txt: 'O México se declarou independente em 1821, mas a Espanha só o reconheceu em 28 de dezembro de 1836, pelo Tratado de Santa María-Calatrava, assinado em Madri. O reconhecimento pela antiga metrópole era a peça mais difícil para os novos Estados americanos. O Brasil teve o seu em 1825, com a mediação britânica e o pagamento de uma indenização a Portugal.',
      q: { id: 2004, cod: '[#43-2/2011]', gab: 'E', item: 'O reconhecimento da independência brasileira pela Inglaterra ocorreu quase simultaneamente à decisão dos Estados Unidos da América (EUA) de reconhecer o nascimento do Estado brasileiro sob a liderança do antigo príncipe regente português; em ambos os casos, condicionou-se o reconhecimento à abertura do mercado brasileiro ao comércio internacional.',
        pq: 'Os Estados Unidos reconheceram o Brasil em 1824, sem exigir contrapartida comercial. A Inglaterra só o fez depois do reconhecimento português, em 1825, e garantiu os seus privilégios comerciais em tratado próprio, mais tarde.' } },
    { d: 29, data: '29 de dezembro de 1992', tit: 'Collor renuncia', mat: 'História do Brasil',
      txt: 'Em 29 de dezembro de 1992, no dia em que o Senado começou a julgá-lo no processo de impeachment, Fernando Collor renunciou à Presidência. Não adiantou: o Senado seguiu com o julgamento e suspendeu os seus direitos políticos por oito anos. Itamar Franco, que já ocupava o cargo interinamente desde outubro, assumiu de vez. Collor tinha sido o primeiro presidente eleito pelo voto direto desde 1960.',
      q: { id: 4950, cod: '[#59/2004]', gab: 'C', item: 'O breve governo de Fernando Collor, o primeiro eleito diretamente desde Jânio Quadros, foi marcado por um vertiginoso processo de ultra-liberalização da economia brasileira, um modelo de inserção internacional que, com menor ou igual intensidade, muitos outros países latino-americanos colocaram em prática nos anos 90 do século passado.',
        pq: 'O governo Collor abriu a economia depressa: cortou as tarifas de importação e começou as privatizações, num movimento que boa parte da América Latina também fez nos anos 1990.' } },
    { d: 30, data: '30 de dezembro de 1993', tit: 'A Santa Sé e Israel', mat: 'Direito Internacional Público',
      txt: 'Em 30 de dezembro de 1993, a Santa Sé e o Estado de Israel assinaram em Jerusalém o Acordo Fundamental, que abriu caminho para relações diplomáticas plenas no ano seguinte. A Santa Sé é um caso único no direito internacional: tem personalidade jurídica própria, distinta da do Estado da Cidade do Vaticano, criado em 1929 pelos Tratados de Latrão.',
      q: { id: 3390, cod: '[#52-1/2013]', gab: 'E', item: 'A questão romana e do pontificado somente seria resolvida em 1929, no Tratado de Locarno, em que se estabeleceu a criação do Estado do Vaticano.',
        pq: 'Os tratados que resolveram a questão romana e criaram o Estado do Vaticano, em 1929, foram os de Latrão, assinados com a Itália. Os de Locarno (1925) trataram das fronteiras da Europa ocidental.' } },
    { d: 31, data: '31 de dezembro de 1999', tit: 'O canal passa ao Panamá', mat: 'História Mundial',
      txt: 'Ao meio-dia de 31 de dezembro de 1999, o Panamá assumiu o controle total do canal que corta o seu território, como previam os Tratados Torrijos-Carter, de 1977. Aberto em 1914, o canal foi construído e administrado pelos Estados Unidos, que em 1903 apoiaram a separação do Panamá da Colômbia para conseguir a obra. Amanhã começa 2027. Feliz Ano Novo!',
      q: { id: 3565, cod: '[#57-2/2017]', gab: 'E', item: 'Para obter o controle do canal no istmo do Panamá, o governo norte-americano incentivou a conquista da independência do Panamá em relação à Costa Rica e obteve da Colômbia a desistência do litígio acerca das ilhas panamenhas no Caribe.',
        pq: 'O Panamá se separou da Colômbia, e não da Costa Rica, em 1903, com o apoio dos Estados Unidos, que logo depois obtiveram o direito de construir e controlar o canal.' } }
  ];
  const CAIXA = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="16" width="28" height="19" rx="2" fill="currentColor" opacity=".16" stroke="currentColor" stroke-width="1.3"/><rect x="4" y="11" width="32" height="7" rx="1.5" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="1.3"/>'
    + '<path d="M20 11 V35" stroke="currentColor" stroke-width="1.3"/><path d="M20 11 C16 4 10 5 11 9 C12 12 17 11 20 11 C23 11 28 12 29 9 C30 5 24 4 20 11 Z" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';
  const CADEADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  function esc(t){ return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function diaDeHoje(){ const a = new Date(); return (a.getFullYear() === 2026 && a.getMonth() === 11) ? a.getDate() : (a.getFullYear() > 2026 ? 32 : 0); }
  // na prévia (painel do admin) todas abrem, para conferir; para o aluno, só até o dia de hoje
  function podeAbrir(d){ return PREVIA || d <= diaDeHoje(); }
  function calendario(abrirDia){
    if($('#faCal')) return;
    const f = document.createElement('div'); f.id = 'faCal'; f.className = 'fa-cal-fundo';
    f.innerHTML = '<div class="fa-cal" role="dialog" aria-modal="true" aria-label="Natal na história diplomática"><button class="modal-close fa-cal-x" type="button" aria-label="Fechar">×</button><div class="fa-cal-corpo"></div></div>';
    document.body.appendChild(f);
    const corpo = $('.fa-cal-corpo', f); let atual = null;
    function grade(){
      const hoje = diaDeHoje();
      corpo.innerHTML = '<span class="s-label">Natal na história diplomática</span><h2>Uma caixinha por dia, até o Ano Novo</h2>'
        + '<p class="fa-cal-sub">Cada uma guarda algo que aconteceu naquele dia e uma questão de prova sobre o assunto.' + (PREVIA ? ' Prévia: todas abertas para conferir.' : '') + '</p>'
        + '<div class="fa-cal-grade">' + CAL.map(function(c){
            const aberta = ler('cal' + c.d, false), pode = podeAbrir(c.d);
            return '<button type="button" class="fa-cal-cx' + (aberta ? ' aberta' : '') + (c.d === hoje ? ' hoje' : '') + (pode ? '' : ' fechada') + '" data-d="' + c.d + '"' + (pode ? '' : ' disabled') + '>'
              + '<span class="fa-cal-n">' + c.d + '</span><span class="fa-cal-m">dez</span>'
              + (aberta ? '<span class="fa-cal-t">' + esc(c.tit) + '</span>' : '<span class="fa-cal-i">' + (pode ? CAIXA : CADEADO) + '</span>')
              + '</button>';
          }).join('') + '</div>';
    }
    function dia(d){
      const c = CAL.find(function(x){ return x.d === d; }); if(!c) return; atual = c;
      const nova = !ler('cal' + d, false); gravar('cal' + d, true);
      corpo.innerHTML = '<button type="button" class="fa-cal-volta">Voltar ao calendário</button>'
        + '<span class="s-label">' + esc(c.data) + '</span><h2>' + esc(c.tit) + '</h2><p class="fa-cal-txt">' + esc(c.txt) + '</p>'
        + '<span class="fa-cal-tag">No edital: ' + esc(c.mat) + '</span>'
        + '<div class="fa-cal-q"><span class="s-label">Questão de prova · CEBRASPE ' + esc(c.q.cod) + '</span><p>' + esc(c.q.item) + '</p>'
        + '<div class="fa-cal-bt"><button type="button" class="btn-ghost" data-r="C">Certo</button><button type="button" class="btn-ghost" data-r="E">Errado</button></div><div class="fa-cal-res" hidden></div></div>';
      if(nova){ const r = $('.fa-cal', f).getBoundingClientRect(); setTimeout(function(){ estrelas(r.left + r.width / 2, r.top + 70); }, 120); }
      $('.fa-cal', f).scrollTop = 0;
    }
    function fecha(){ f.classList.remove('on'); document.removeEventListener('keydown', tecla, true); setTimeout(function(){ f.remove(); pintaFaixa(); }, 350); }
    function tecla(ev){ if(ev.key === 'Escape'){ ev.stopPropagation(); fecha(); } }
    document.addEventListener('keydown', tecla, true);
    f.addEventListener('click', function(ev){
      if(ev.target === f || ev.target.closest('.fa-cal-x')){ fecha(); return; }
      if(ev.target.closest('.fa-cal-volta')){ grade(); return; }
      const cx = ev.target.closest('.fa-cal-cx'); if(cx && !cx.disabled){ dia(+cx.getAttribute('data-d')); return; }
      const r = ev.target.closest('.fa-cal-bt [data-r]');
      if(r){
        const qd = ev.target.closest('.fa-cal-q'); if(qd.classList.contains('feita')) return;
        const c = atual, certo = r.getAttribute('data-r') === c.q.gab;
        qd.classList.add('feita', certo ? 'acertou' : 'errou'); r.classList.add('escolha');
        const res = $('.fa-cal-res', qd); res.hidden = false;
        res.innerHTML = '<b>' + (certo ? 'Você acertou.' : 'Não foi dessa vez.') + '</b> Gabarito: ' + (c.q.gab === 'C' ? 'Certo' : 'Errado') + '. ' + esc(c.q.pq);
        if(certo){ const b = r.getBoundingClientRect(); estrelas(b.left + b.width / 2, b.top + b.height / 2); }
      }
    });
    if(abrirDia) dia(abrirDia); else grade();
    requestAnimationFrame(function(){ f.classList.add('on'); });
  }
  // faixa no Início: a caixinha de hoje (some depois de 31/12)
  function pintaFaixa(){
    const fx = $('.fa-calbar'); if(!fx) return;
    const hoje = diaDeHoje(), c = CAL.find(function(x){ return x.d === hoje; }), previa = PREVIA;
    let txt;
    if(c) txt = ler('cal' + c.d, false) ? 'Você já abriu a caixinha de hoje. Amanhã tem outra.' : 'A caixinha de hoje, ' + c.d + ' de dezembro, está esperando por você.';
    else if(hoje < 20) txt = 'Começa em 20 de dezembro: uma caixinha por dia, até o Ano Novo.' + (previa ? ' (Na prévia, já dá para abrir todas.)' : '');
    else txt = 'As caixinhas de 2026 estão todas abertas. Até o próximo Natal!';
    $('.fa-calbar-txt', fx).textContent = txt;
  }
  // abre o calendário: a caixinha de hoje (se ainda não foi aberta, ou se pediram a de hoje) ou a grade
  function caixinha(deHoje){
    if(!emNatal()) return;
    const h = diaDeHoje(), tem = CAL.some(function(c){ return c.d === h; });
    calendario(tem && (deHoje || !ler('cal' + h, false)) ? h : 0);
  }
  function poeFaixa(){
    if(!emNatal() || (diaDeHoje() > 31 && !PREVIA)) return;
    const hero = $('.ini-page > .ini-hero'); if(!hero || $('.fa-calbar')) return;
    hero.insertAdjacentHTML('afterend', '<button type="button" class="fa-calbar"><span class="fa-calbar-i">' + CAIXA + '</span><span class="fa-calbar-c"><span class="s-label">Natal na história diplomática</span><span class="fa-calbar-txt"></span></span><span class="fa-calbar-a">Abrir</span></button>');
    pintaFaixa();
  }

  /* ---------- sino com laço ---------- */
  const LACO = '<svg class="fa-laco" viewBox="0 0 24 20" aria-hidden="true"><path d="M12 9 C8 2 2 2 2 6 C2 10 8 10 12 9 Z" fill="#c23a46" stroke="#7a1622" stroke-width=".8"/>'
    + '<path d="M12 9 C16 2 22 2 22 6 C22 10 16 10 12 9 Z" fill="#c23a46" stroke="#7a1622" stroke-width=".8"/><path d="M11 9 L7 19 L9.5 17.5 L10.5 20 L12.5 10 Z" fill="#a52d39"/>'
    + '<path d="M13 9 L17 19 L14.5 17.5 L13.5 20 L11.5 10 Z" fill="#b3303d"/><circle cx="12" cy="9" r="2.4" fill="#d9505b" stroke="#7a1622" stroke-width=".8"/></svg>';
  function poeSino(){
    const b = $('#tbBell'); if(!b || $('.fa-laco', b)) return;
    b.insertAdjacentHTML('afterbegin', LACO);
  }

  /* ---------- estrelinhas quando o aluno acerta ---------- */
  const ESTRELA = '<svg viewBox="-10 -10 20 20"><path d="M0 -9 L2 -2 L9 0 L2 2 L0 9 L-2 2 L-9 0 L-2 -2 Z" fill="#f2dcab"/><circle r="1.6" fill="#fff8e8"/></svg>';
  function estrelas(x, y){
    const c = document.createElement('div'); c.className = 'fa-brilho'; c.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    document.body.appendChild(c);
    const n = 14;
    for(let k = 0; k < n; k++){
      const e = document.createElement('span'); e.innerHTML = ESTRELA; const sv = e.firstChild; c.appendChild(sv);
      const a = (k / n) * Math.PI * 2 + Math.random() * .4, d = 34 + Math.random() * 46, esc = .45 + Math.random() * .7, gira = (Math.random() - .5) * 280;
      sv.animate([
        { transform: 'translate(0,0) scale(.2) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + (Math.cos(a) * d * .7).toFixed(1) + 'px,' + (Math.sin(a) * d * .7).toFixed(1) + 'px) scale(' + esc.toFixed(2) + ') rotate(' + (gira * .6).toFixed(0) + 'deg)', opacity: 1, offset: .45 },
        { transform: 'translate(' + (Math.cos(a) * d).toFixed(1) + 'px,' + (Math.sin(a) * d + 18).toFixed(1) + 'px) scale(.1) rotate(' + gira.toFixed(0) + 'deg)', opacity: 0 }
      ], { duration: 950 + Math.random() * 450, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    }
    setTimeout(function(){ c.remove(); }, 1600);
  }
  // Só o acerto feito agora: conta os acertos na tela antes do clique e logo depois; se aumentou, brilha no acerto novo.
  const ACERTOS = '.q-result-correct, .q-option.correct.selected, .pq-q.is-certo';
  function vigiaAcertos(){
    document.addEventListener('click', function(ev){
      if(H.getAttribute('data-fa-natal') !== 'on') return;
      const area = ev.target.closest('.q-item, .pq-q'); if(!area) return;
      const antes = $$(ACERTOS).length, x = ev.clientX, y = ev.clientY;
      setTimeout(function(){
        if($$(ACERTOS).length <= antes) return;
        const alvo = vivo(area) ? (area.matches('.pq-q.is-certo') ? $('.pq-q-btn.is-escolha', area) : $('.q-option.correct.selected, .q-result-correct', area)) : null;
        if(alvo){ const r = alvo.getBoundingClientRect(); estrelas(r.left + r.width / 2, r.top + r.height / 2); }
        else estrelas(x, y);
      }, 420);
    }, true);
  }

  /* ---------- painel da prévia ---------- */
  function painel(){
    if($('.fa-painel')) return;
    const p = document.createElement('div'); p.className = 'fa-painel';
    p.innerHTML = '<b title="Recolher">Prévia de fim de ano · só admins</b>'
      + '<button type="button" data-fa-p="natal">Enfeites de Natal</button><button type="button" data-fa-p="neve">Neve no fundo</button>'
      + '<button type="button" data-fa-a="nov20">Novidade de Natal</button><button type="button" data-fa-a="nov21">Novidade de Ano Novo</button>'
      + '<button type="button" data-fa-a="cal">Natal na história diplomática</button><button type="button" data-fa-a="estrelas">Estrelinhas do acerto</button><button type="button" data-fa-a="aniv">Aniversário</button><button type="button" data-fa-a="presente">Presente de Natal</button><button type="button" data-fa-a="fogos">Soltar fogos</button><button type="button" data-fa-a="wrap">O meu 2026</button>'
      + '<button type="button" data-fa-a="res">Resoluções (janeiro)</button><button type="button" data-fa-a="resfim">Resoluções (dezembro de 2027)</button>';
    document.body.appendChild(p);
    p.addEventListener('click', function(ev){
      if(ev.target.tagName === 'B'){ p.classList.toggle('min'); return; }
      const t = ev.target.closest('[data-fa-p]'); if(t){ const k = t.getAttribute('data-fa-p'); gravar(k, !ler(k, true)); aplicar(); return; }
      const a = ev.target.closest('[data-fa-a]'); if(!a) return; const q = a.getAttribute('data-fa-a');
      if(q === 'nov20' || q === 'nov21') location.hash = '#/novidades?previa=' + q.slice(3);
      else if(q === 'cal') calendario();
      else if(q === 'estrelas') estrelas(innerWidth / 2, innerHeight / 2);
      else if(q === 'aniv') aniversario();
      else if(q === 'presente') presente(); else if(q === 'fogos') soltarFogos(); else if(q === 'wrap') meu2026(); else if(q === 'res') resolucoes(); else if(q === 'resfim') resolucoes('fim');
    });
  }

  // virada com a página aberta (meia-noite de 31/12 e de 10/1): sai o Natal, entra o Ano Novo; os controles mudam
  function trocaFase(antes){
    if(!emNatal()){ $$('.fa-guir, .fa-gorro, .fa-laco, #faNeve, .fa-calbar').forEach(function(x){ x.remove(); }); G = null; }
    $$('#faConta, #faDp').forEach(function(x){ x.remove(); });
    aplicar();
    // quem está na plataforma na virada do ano vê os fogos
    if(antes === 'natal' && faseAtual === 'anonovo' && ler('anonovo', true)) setTimeout(function(){ soltarFogos(); }, 600);
  }
  function iniciar(){
    if(ligado) return; ligado = true; faseAtual = fase();
    const st = document.createElement('style'); st.id = 'faCss'; st.textContent = CSS; document.head.appendChild(st);
    aplicar(); if(emNatal()){ poeNeve(); poeGuirlanda(); poeGorros(); poeSino(); } poeEngrenagem(); poeBotaoFogos(); if(PREVIA) painel(); vigiaAcertos();
    addEventListener('resize', function(){ if(emNatal()) poeGuirlanda(); });
    document.addEventListener('pointermove', segueMouse, { passive: true });
    document.addEventListener('pointerdown', segueMouse, { passive: true });
    document.addEventListener('pointerup', function(ev){ if(ev.pointerType !== 'mouse') setTimeout(soltaMouse, 700); }, { passive: true });   // no toque: sobe e volta
    document.documentElement.addEventListener('mouseleave', soltaMouse);
    document.addEventListener('click', function(ev){
      if(PREVIA && ev.target.closest('.nvt-fa-gift')) presente();
      if(ev.target.closest('.fa-calbar')) caixinha(false);
    });
    setInterval(function(){
      const f = fase(); if(f !== faseAtual){ const antes = faseAtual; faseAtual = f; trocaFase(antes); }
      if(emNatal()){ poeNeve(); poeGuirlanda(); poeGorros(); poeSino(); poeFaixa(); }
      poeEngrenagem(); poeConta(); poeBotaoFogos(); $$('.fa-gorro').forEach(function(g){ if(g._alvo && g._alvo._faPos) g._alvo._faPos(); }); }, 700);
  }

  window.FimDeAno = { guirlanda: guirlanda, luzes: luzes, neve: neve, fogos: fogos, gorro: GORRO, soltarFogos: soltarFogos, presente: presente, meu2026: meu2026, resolucoes: resolucoes, estrelas: estrelas, calendario: calendario, caixinha: function(){ caixinha(true); } };

  // liga para quem entrou na plataforma, nos dias do Natal e do Ano Novo; a prévia, só para administradores com ?fimdeano=
  const espera = setInterval(function(){
    try{
      const A = window.Auth; if(!(A && A.getUser && A.getUser())) return;
      clearInterval(espera);
      PREVIA = /[?&]fimdeano=/.test(location.search) && !!(A.isAdmin && A.isAdmin());
      if(PREVIA || fase()) iniciar();
    }catch(_){ }
  }, 400);
})();
