/* Novidades na Falcon · pacote 3 (02/12/2026): as telas animadas do quadro de Novidades (maquete aprovada KXLxFhfs).
   Cada tela imita a página real da plataforma: um cursor faz o que o aluno faria e, no quadro, uma legenda conta o
   passo ("1/5 ..."). Na página Novidades e para quem pede menos movimento, a tela fica parada no último passo.
   Os dados são de verdade: a manchete da nº 1 do The Peregrine Herald (COP31, semana de 22 a 29/11/2026), com o
   verbete "Decisão de capa", o Para a prova, os tópicos do edital e um item do Treine; o verbete Tratado de
   Tordesilhas (20 vezes em 6 unidades de 2 matérias; item do CACD 2017); e um Quadro de exemplo do tutor.
   O index.html só carrega este arquivo quando uma novidade usa uma tela (Novidades.registrarTela). As cores são
   fixas, como uma foto da plataforma no tema escuro. Classes com o prefixo nvt- (nada vaza para o resto do app). */
(function(){
  'use strict';
  const N = window.Novidades;
  if(!N || !N.registrarTela) return;

  const CSS = [
    '.nvt{position:absolute;inset:0;overflow:hidden;background:#0f1013;color:#f0ece4;user-select:none;-webkit-user-select:none;font-family:var(--sans);font-weight:300;line-height:1.4;text-align:left}',
    '.nvt *{box-sizing:border-box}',
    '.nvt svg{display:block}',
    '.nvt-cur{position:absolute;left:78%;top:82%;width:3.6cqw;height:3.6cqw;min-width:16px;min-height:16px;z-index:20;pointer-events:none;transition:left .8s var(--ease),top .8s var(--ease);filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}',
    '.nvt-cur svg{width:100%;height:100%}',
    '.nvt-cur::after{content:"";position:absolute;left:-60%;top:-60%;width:120%;height:120%;border-radius:50%;border:2px solid #c8a97e;opacity:0;transform:scale(.4)}',
    '.nvt-cur.clic::after{animation:nvtClique .5s var(--ease)}',
    '@keyframes nvtClique{30%{opacity:.9}to{opacity:0;transform:scale(1.4)}}',
    '.nvt-gl{text-decoration:underline dotted rgba(200,169,126,.95);text-decoration-thickness:.22cqw;text-underline-offset:.45cqw;transition:background .3s}',
    '.nvt-gl.quente{background:rgba(200,169,126,.2)}',
    '.nvt-vcard{position:absolute;z-index:6;background:#181a20;border:1px solid rgba(200,169,126,.45);border-radius:.6cqw;padding:1.6cqw 1.9cqw;box-shadow:0 2cqw 4cqw rgba(0,0,0,.6);opacity:0;transform:translateY(1cqw);transition:all .35s var(--ease);pointer-events:none}',
    '.nvt-vcard.on{opacity:1;transform:none}',
    '.nvt-tp{font-family:var(--mono);font-size:1.1cqw;letter-spacing:.2em;color:#c8a97e;text-transform:uppercase}',
    '.nvt-vcard b{display:block;font-family:var(--serif-stable);font-weight:500;font-size:2.7cqw;margin:.4cqw 0 .5cqw;color:#f0ece4}',
    '.nvt-vcard p{font-size:1.55cqw;line-height:1.45;color:rgba(240,236,228,.78);margin:0 0 1.1cqw}',
    '.nvt-pe{display:flex;gap:.8cqw;flex-wrap:wrap}',
    '.nvt-bt.nvt-g{color:rgba(240,236,228,.7);border-color:rgba(240,236,228,.25)}',
    '.nvt-bt{display:inline-block;font-size:1.15cqw;letter-spacing:.16em;text-transform:uppercase;border:1px solid rgba(200,169,126,.5);padding:.6cqw 1.1cqw;border-radius:.3cqw;color:#c8a97e}',
    '.nvt-ce{display:flex;gap:1cqw;align-items:center;margin-top:1cqw;flex-wrap:wrap}',
    '.nvt-ce span.nvt-cb{width:4.2cqw;height:4.2cqw;border-radius:50%;border:1px solid rgba(200,169,126,.45);display:grid;place-items:center;color:#f0ece4;font-size:1.6cqw}',
    '.nvt-ce span.nvt-cb.certo,.nvt-ce span.nvt-cb.errado{background:#2c8a5e;border-color:#5dd49f}',
    '.nvt-ver{font-size:1.4cqw;color:#5dd49f;opacity:0;transition:opacity .4s}',
    '.resp .nvt-ver{opacity:1}',
    /* a News */
    '.nvt-nw{position:absolute;inset:0;background:#0b0c0f;overflow:hidden}',
    '.nvt-nw-pag{position:absolute;inset:0;padding:2cqw 3cqw}',
    '.nvt-nw-topo{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(200,169,126,.15);padding-bottom:.9cqw}',
    '.nvt-nw-or{font-size:1.15cqw;letter-spacing:.3em;text-transform:uppercase;color:#c8a97e}',
    '.nvt-nw-flags{display:flex;gap:.6cqw}',
    '.nvt-nw-flags span{display:inline-flex;align-items:center;gap:.5cqw;padding:.35cqw .7cqw;border:1px solid rgba(200,169,126,.2);border-radius:.4cqw;font-size:1.1cqw;letter-spacing:.1em;color:rgba(240,236,228,.6)}',
    '.nvt-nw-flags span.on{border-color:#c8a97e;color:#c8a97e;background:rgba(200,169,126,.12)}',
    '.nvt-nw-flags svg{width:2.2cqw;height:1.5cqw;border-radius:.2cqw}',
    '.nvt-nw-nome{font-family:"UnifrakturMaguntia","Cormorant Garamond",serif;font-size:6cqw;line-height:1.08;text-align:center;margin-top:1.1cqw}',
    '.nvt-nw-lema{text-align:center;font-family:"Newsreader",Georgia,serif;font-style:italic;font-size:1.55cqw;color:rgba(240,236,228,.62);margin:.3cqw 0 .9cqw}',
    '.nvt-nw-lema b{font-style:normal;font-variant:small-caps;letter-spacing:.06em;color:#f0ece4;font-weight:400}',
    '.nvt-nw-folio{display:flex;justify-content:center;gap:2.4cqw;border-top:3px double rgba(200,169,126,.35);border-bottom:1px solid rgba(200,169,126,.35);padding:.55cqw 0;font-family:"Newsreader",Georgia,serif;font-variant:small-caps;font-size:1.35cqw;letter-spacing:.05em;color:rgba(240,236,228,.62)}',
    '.nvt-nw-folio b{color:#f0ece4;font-weight:600}',
    '.nvt-nw-art{display:grid;grid-template-columns:42% 1fr;gap:2.4cqw;margin-top:1.9cqw}',
    '.nvt-nw-foto img{width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:.3cqw;display:block;background:#181a20}',
    '.nvt-nw-foto span{display:block;font-size:1.05cqw;line-height:1.35;color:rgba(240,236,228,.45);margin-top:.5cqw}',
    '.nvt-nw-tags{display:flex;flex-wrap:wrap;gap:.4cqw 1.2cqw;font-size:1cqw;letter-spacing:.14em;text-transform:uppercase;color:rgba(240,236,228,.6)}',
    '.nvt-nw-tags i{display:inline-block;width:.9cqw;height:.9cqw;border-radius:50%;margin-right:.5cqw;background:var(--m)}',
    '.nvt-nw h4{font-family:"Newsreader",Georgia,serif;font-weight:500;font-size:2.9cqw;line-height:1.1;margin:.8cqw 0 .9cqw;color:#f0ece4}',
    '.nvt-nw-txt{font-family:"Newsreader",Georgia,serif;font-size:1.72cqw;line-height:1.55;color:rgba(240,236,228,.84);margin:0;display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden}',
    '.nvt-nw-txt b{font-weight:600;font-variant:small-caps;letter-spacing:.04em;color:#f0ece4}',
    '.nvt-nw-pp{display:flex;align-items:center;justify-content:space-between;gap:1cqw;margin-top:1.2cqw;padding-top:1cqw;border-top:1px solid rgba(200,169,126,.18);font-size:1.15cqw;letter-spacing:.22em;text-transform:uppercase;color:#c8a97e}',
    '.nvt-nw-pp span{letter-spacing:.02em;text-transform:none;font-size:1.25cqw;color:rgba(240,236,228,.65);border:1px solid rgba(200,169,126,.35);border-radius:2cqw;padding:.3cqw 1cqw;white-space:nowrap}',
    '.nvt-nw-card{left:46%;top:44%;width:44%}',
    '.nvt-nw-box{position:absolute;left:45%;right:3cqw;top:27%;bottom:2.4cqw;z-index:4;background:#13151a;border:1px solid rgba(200,169,126,.3);border-radius:.6cqw;padding:1.6cqw 1.9cqw;transform:translateY(120%);transition:transform .6s var(--ease);overflow:hidden}',
    '.nvt-nw-box.on{transform:none}',
    '.nvt-k{display:block;font-size:1.1cqw;letter-spacing:.22em;text-transform:uppercase;color:#c8a97e;font-family:var(--sans)}',
    '.nvt-nw-box p{font-size:1.55cqw;line-height:1.5;color:rgba(240,236,228,.84);margin:.5cqw 0 1cqw}',
    '.nvt-nw-ed{display:grid;gap:.45cqw}',
    '.nvt-nw-ed span{font-size:1.3cqw;color:rgba(240,236,228,.78)}',
    '.nvt-nw-ed b{font-family:var(--mono);font-weight:400;color:#c8a97e;margin-right:.8cqw;font-size:1.15cqw;border:1px solid rgba(200,169,126,.3);padding:0 .5cqw;border-radius:.2cqw}',
    '.nvt-nw-ed i{font-style:normal;font-size:.95cqw;letter-spacing:.14em;text-transform:uppercase;color:rgba(240,236,228,.45);margin-left:.8cqw}',
    '.nvt-nw-cai{display:inline-block;margin-top:1cqw;font-size:1.25cqw;color:#c8a97e;border:1px solid rgba(200,169,126,.4);border-radius:2cqw;padding:.35cqw 1.1cqw}',
    '.nvt-nw-q{font-family:"Newsreader",Georgia,serif;font-size:1.65cqw;line-height:1.45;margin-top:.5cqw;border-left:2px solid #c8a97e;padding-left:1.2cqw}',
    /* os Verbetes */
    '.nvt-vu{position:absolute;inset:0;background:#0f1013;display:grid;grid-template-columns:23% 1fr}',
    '.nvt-vu-sum{border-right:1px solid rgba(200,169,126,.15);padding:4cqw 2.4cqw;display:flex;flex-direction:column;gap:1.4cqw;font-size:1.4cqw;color:rgba(240,236,228,.5)}',
    '.nvt-vu-sum b{font-family:var(--mono);font-weight:400;font-size:1.2cqw;letter-spacing:.2em;color:#c8a97e}',
    '.nvt-vu-sum .on{color:#f0ece4;border-left:2px solid #c8a97e;padding-left:.9cqw;margin-left:-1.1cqw}',
    '.nvt-vu-ler{padding:4.4cqw 5cqw}',
    '.nvt-vu-ler .nvt-k{font-family:var(--mono);font-size:1.25cqw}',
    '.nvt-vu-ler h4{font-family:var(--serif-stable);font-weight:400;font-size:4cqw;line-height:1.05;margin:1.2cqw 0 2cqw;color:#f0ece4}',
    '.nvt-vu-ler p{font-family:"Newsreader",Georgia,serif;font-size:2.15cqw;line-height:1.7;color:rgba(240,236,228,.86);margin:0}',
    '.nvt-vu-card{left:30%;top:47%;width:44%}',
    '.nvt-vp{position:absolute;inset:0;background:#0b0c0f;opacity:0;transition:opacity .5s;overflow:hidden;z-index:7}',
    '.nvt-vp.on{opacity:1}',
    '.nvt-vp-in{padding:2.2cqw 4cqw;transition:transform 1s var(--ease)}',
    '.nvt-vp.desce .nvt-vp-in{transform:translateY(-31cqw)}',
    '.nvt-vp-abc{display:flex;flex-wrap:wrap;gap:.8cqw;align-items:center;font-size:1.15cqw;color:rgba(240,236,228,.4);border-bottom:1px solid rgba(200,169,126,.15);padding-bottom:1cqw}',
    '.nvt-vp-abc b{color:#c8a97e;font-weight:400;letter-spacing:.2em;text-transform:uppercase;margin-right:1cqw}',
    '.nvt-vp-abc .on{color:#0b0c0f;background:#c8a97e;border-radius:.3cqw;padding:0 .5cqw}',
    '.nvt-vp-olho{font-size:1.1cqw;letter-spacing:.24em;text-transform:uppercase;color:#c8a97e;margin-top:2cqw}',
    '.nvt-vp h4{font-family:var(--serif-stable);font-weight:400;font-size:5.2cqw;line-height:1;margin:.6cqw 0 .8cqw;color:#f0ece4}',
    '.nvt-vp-linha{font-family:"Newsreader",Georgia,serif;font-style:italic;font-size:1.75cqw;color:rgba(240,236,228,.7);margin:0 0 1.8cqw}',
    '.nvt-vp-grade{display:grid;grid-template-columns:1fr 28%;gap:3cqw}',
    '.nvt-vp-def{font-family:"Newsreader",Georgia,serif;font-size:1.7cqw;line-height:1.6;color:rgba(240,236,228,.84);margin:0}',
    '.nvt-vp-sub{font-family:var(--serif-stable);font-size:2.4cqw;margin:1.8cqw 0 .4cqw}',
    '.nvt-vp-sub i{font-style:normal;font-family:var(--mono);font-size:1.1cqw;color:#c8a97e;margin-left:.6cqw}',
    '.nvt-vp-nota{font-size:1.25cqw;color:rgba(240,236,228,.55)}',
    '.nvt-vp-mapa svg{width:100%;height:auto;display:block;margin-top:.6cqw}',
    '.nvt-vp-ficha div{border-top:1px solid rgba(200,169,126,.15);padding:.9cqw 0;font-size:1.35cqw;line-height:1.4;color:rgba(240,236,228,.84)}',
    '.nvt-vp-ficha b{display:block;font-size:1cqw;letter-spacing:.2em;text-transform:uppercase;color:#c8a97e;font-weight:400}',
    '.nvt-vp-q{border:1px solid rgba(200,169,126,.2);border-radius:.5cqw;padding:1.4cqw 1.6cqw;display:grid;grid-template-columns:3.2cqw 1fr;gap:1.2cqw;margin-top:.8cqw}',
    '.nvt-vp-q .nvt-n{font-family:var(--serif-stable);font-size:2.6cqw;color:#c8a97e;line-height:1}',
    '.nvt-vp-q .nvt-bd{font-family:var(--mono);font-size:1cqw;letter-spacing:.16em;border:1px solid rgba(200,169,126,.35);padding:.2cqw .6cqw;border-radius:.2cqw;color:#c8a97e}',
    '.nvt-vp-q p{font-family:"Newsreader",Georgia,serif;font-size:1.7cqw;line-height:1.5;margin:.8cqw 0 0}',
    /* o Quadro do tutor */
    '.nvt-tq{position:absolute;inset:0;background:#0b0c0f;display:grid;grid-template-columns:40% 1fr}',
    '.nvt-tq-conv{display:flex;flex-direction:column;gap:1.4cqw;padding:2.6cqw 2.2cqw 2.2cqw;border-right:1px solid rgba(200,169,126,.13);font-size:1.6cqw;line-height:1.45}',
    '.nvt-tq-conv .nvt-k,.nvt-tq-topo .nvt-k{font-family:var(--mono)}',
    '.nvt-tq-cartao{margin-top:1.1cqw;border:1px solid rgba(200,169,126,.4);background:rgba(200,169,126,.06);border-radius:.5cqw;padding:.9cqw 1.2cqw;opacity:0;transition:opacity .4s}',
    '.nvt-tq-cartao.on{opacity:1}',
    '.nvt-tq-cartao b{display:block;font-family:var(--mono);font-size:1cqw;letter-spacing:.2em;text-transform:uppercase;color:#c8a97e;font-weight:400}',
    '.nvt-tq-cartao span{font-family:var(--serif-stable);font-size:1.9cqw;color:#f0ece4}',
    '.nvt-tq-comp{margin-top:auto;display:flex;align-items:center;gap:.8cqw;border:1px solid rgba(200,169,126,.2);border-radius:.6cqw;padding:1cqw 1.2cqw;font-size:1.35cqw;color:rgba(240,236,228,.4)}',
    '.nvt-qb{margin-left:auto;border:1px solid #c8a97e;color:#c8a97e;border-radius:.4cqw;padding:.3cqw .8cqw;font-size:1.05cqw;letter-spacing:.14em;text-transform:uppercase}',
    '.nvt-tq-pn{display:flex;flex-direction:column;background:#13151a;opacity:0;transition:opacity .5s}',
    '.nvt-tq-pn.on{opacity:1}',
    '.nvt-tq-topo{display:flex;align-items:center;gap:1cqw;padding:1.4cqw 1.8cqw;border-bottom:1px solid rgba(200,169,126,.13)}',
    '.nvt-tq-topo .nvt-t{flex:1;min-width:0}',
    '.nvt-tq-topo b{display:block;font-family:var(--serif-stable);font-weight:400;font-size:2.2cqw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.nvt-tq-ib{width:3.8cqw;height:3.8cqw;border:1px solid rgba(200,169,126,.25);border-radius:.4cqw;display:grid;place-items:center;flex:none;transition:all .3s}',
    '.nvt-tq-ib svg{width:55%;height:55%;fill:none;stroke:#f0ece4;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
    '.nvt-tq-ib.on{border-color:#c8a97e;background:rgba(200,169,126,.14)}',
    '.nvt-tq-ib.on svg{stroke:#c8a97e}',
    '.nvt-tq-palco{position:relative;flex:1;padding:2cqw}',
    '.nvt-tq-palco svg{position:absolute;left:2cqw;right:2cqw;top:4cqw;width:calc(100% - 4cqw);height:auto;overflow:visible}',
    '.nvt-tq-palco.on .nvt-qd-linha{stroke-dashoffset:0}',
    '.nvt-qd-ok{position:absolute;left:50%;bottom:2.4cqw;transform:translateX(-50%);font-size:1.45cqw;background:#181a20;border:1px solid rgba(93,212,159,.5);color:#5dd49f;padding:.8cqw 1.4cqw;border-radius:.4cqw;opacity:0;transition:opacity .3s;white-space:nowrap}',
    '.nvt-qd-ok.on{opacity:1}',
    '.nvt-bal{padding:1.3cqw 1.6cqw;border-radius:.8cqw;max-width:96%;opacity:0;transform:translateY(.8cqw);transition:all .4s var(--ease)}',
    '.nvt-bal.on{opacity:1;transform:none}',
    '.nvt-bal.nvt-eu{align-self:flex-end;background:rgba(200,169,126,.16);border:1px solid rgba(200,169,126,.3)}',
    '.nvt-bal.nvt-tu{background:#181a20;border:1px solid rgba(240,236,228,.08);color:rgba(240,236,228,.86)}',
    '.nvt-qd-linha{stroke:#c8a97e;stroke-width:.4;fill:none;stroke-dasharray:100;stroke-dashoffset:100;transition:stroke-dashoffset 1.6s var(--ease)}',
    '.nvt-qd-p{opacity:0;transition:opacity .4s var(--ease)}',
    '.nvt-qd-p.on{opacity:1}',
    '.nvt-qd-p text{font-family:var(--sans);fill:#f0ece4}',
    '.nvt-qd-p .nvt-ano{font-family:var(--mono);fill:#c8a97e}',
    /* a legenda do passo, embaixo da tela (no quadro) */
    '.nv-leg b{font-family:var(--serif-stable);font-weight:500;font-size:1.25rem;color:var(--accent);line-height:1;white-space:nowrap}',
    '.nv-leg b i{font-style:normal;font-size:.8rem;color:var(--text-mute)}',
    '@media (prefers-reduced-motion:reduce){.nvt *{transition:none !important;animation:none !important}}'
  ].join('\n');
  if(!document.getElementById('nvtCss')){
    const st = document.createElement('style'); st.id = 'nvtCss'; st.textContent = CSS; document.head.appendChild(st);
  }

  const $ = function(s, r){ return (r || document).querySelector(s); };
  const $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  const dorme = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); };
  const CURSOR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2l15 9-6.5 1.6L9 20z" fill="#f0ece4" stroke="#0b0c0f" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  const BANDEIRA = {
    pt: '<svg viewBox="0 0 20 14"><rect width="20" height="14" fill="#229e45"/><path d="M10 2 L18 7 L10 12 L2 7Z" fill="#f8d81c"/><circle cx="10" cy="7" r="3" fill="#2b49a3"/></svg>',
    en: '<svg viewBox="0 0 20 14"><rect width="20" height="14" fill="#1f3a8a"/><path d="M0 0L20 14M20 0L0 14" stroke="#fff" stroke-width="2.4"/><path d="M0 0L20 14M20 0L0 14" stroke="#c8102e" stroke-width="1"/><path d="M10 0v14M0 7h20" stroke="#fff" stroke-width="4"/><path d="M10 0v14M0 7h20" stroke="#c8102e" stroke-width="2.2"/></svg>',
    es: '<svg viewBox="0 0 20 14"><rect width="20" height="14" fill="#c60b1e"/><rect y="3.5" width="20" height="7" fill="#ffc400"/></svg>',
    fr: '<svg viewBox="0 0 20 14"><rect width="20" height="14" fill="#fff"/><rect width="6.7" height="14" fill="#0055a4"/><rect x="13.3" width="6.7" height="14" fill="#ef4135"/></svg>'
  };

  // ── a nº 1 do The Peregrine Herald (semana de 22 a 29/11/2026), como está no banco ──
  const FOTO_COP = 'https://kluqjqojxzpuiauuidwx.supabase.co/storage/v1/object/public/general-images/news/teste-9f4888f5/1-cop31-termina-sem-acordo-sobre-a-decisao.jpg';
  const LEG_COP = 'Chris Bowen e Murat Kurum na primeira plenária de encerramento da COP31, em Antália. Foto: Xuthoria';
  const COP = {
    pt: { lema: '<b>O Arauto Peregrino</b> · A semana do mundo, lida para o CACD', folio: '<b>Edição nº 1</b><span>22 a 29 de novembro de 2026</span><span>6 notícias</span>',
      tags: ['Política Internacional', 'Geografia', 'Direito Interno e Internacional'], lugar: 'Antália (Turquia)',
      t: 'COP31 termina sem acordo sobre a decisão de capa, mas avança na transição justa',
      o: 'A COP31 terminou em 22/11/2026, em Antália, sem acordo sobre a "<span class="nvt-gl" data-alvo="vb">decisão de capa</span>" da Presidência turca, segundo comunicado da UNFCCC de 23/11. Quase 200 países chegaram a acordos em finanças climáticas, adaptação, mitigação, tecnologia, transparência e o segundo <span class="nvt-gl">balanço global</span>.',
      pp: 'Para a prova', cai: 'Cai muito · 13 de 23 provas' },
    en: { lema: 'The week\'s world, read for the CACD', folio: '<b>Issue No. 1</b><span>22–29 November 2026</span><span>6 stories</span>',
      tags: ['International Politics', 'Geography', 'Domestic and International Law'], lugar: 'Antalya (Türkiye)',
      t: 'COP31 ends without agreement on the cover decision but advances on just transition',
      o: 'COP31 ended on 22 November 2026 in Antalya without agreement on the Turkish Presidency\'s "<span class="nvt-gl">cover decision</span>", according to a UNFCCC statement of 23 November. Nearly 200 countries reached agreements on climate finance, adaptation, mitigation, technology, transparency and the second <span class="nvt-gl">global stocktake</span>.',
      pp: 'For the exam', cai: 'Comes up often · 13 of 23 exams' }
  };
  function copHTML(l){
    const d = COP[l];
    return '<div class="nvt-nw-topo"><span class="nvt-nw-or">News da Falcon</span><span class="nvt-nw-flags">' + ['pt', 'en', 'es', 'fr'].map(function(k){ return '<span class="' + (k === l ? 'on' : '') + '" data-alvo="f-' + k + '">' + BANDEIRA[k] + k.toUpperCase() + '</span>'; }).join('') + '</span></div>'
      + '<div class="nvt-nw-nome">The Peregrine Herald</div><div class="nvt-nw-lema">' + d.lema + '</div><div class="nvt-nw-folio">' + d.folio + '</div>'
      + '<div class="nvt-nw-art"><div class="nvt-nw-foto"><img alt="" src="' + FOTO_COP + '" loading="lazy" decoding="async"><span>' + LEG_COP + '</span></div>'
      + '<div><div class="nvt-nw-tags">' + d.tags.map(function(t, i){ return '<span><i style="--m:' + ['#86a9d8', '#74b892', '#da8b80'][i] + '"></i>' + t + '</span>'; }).join('') + '</div><h4>' + d.t + '</h4><p class="nvt-nw-txt"><b>' + d.lugar + '</b> · ' + d.o + '</p>'
      + '<div class="nvt-nw-pp" data-alvo="pp">' + d.pp + '<span>' + d.cai + '</span></div></div></div>';
  }
  function mapaVerbete(){
    const U = [['HB 04', 7], ['HB 01', 4], ['HB 02', 4], ['HB 03', 3], ['HB 06', 1], ['HM 09', 1]];
    return '<svg viewBox="0 0 200 64">' + U.map(function(u, i){
      const x = 18 + i * 33, y = i % 2 ? 50 : 14, cor = u[0].indexOf('HM') === 0 ? '#86a9d8' : '#d8a55c';
      return '<line x1="100" y1="32" x2="' + x + '" y2="' + y + '" stroke="' + cor + '" stroke-opacity=".5" stroke-width="' + (0.6 + u[1] * 0.25) + '"/><circle cx="' + x + '" cy="' + y + '" r="' + (3 + u[1] * 0.5) + '" fill="#13151a" stroke="' + cor + '"/><text x="' + x + '" y="' + (y + (i % 2 ? 12 : -8)) + '" font-size="6" text-anchor="middle" fill="#f0ece4" opacity=".75">' + u[0] + '</text>';
    }).join('') + '<circle cx="100" cy="32" r="6" fill="#c8a97e"/></svg>';
  }

  // ── os passos: legenda, cursor e clique ──
  const ctx = new WeakMap();   // tela → { legenda, passos }
  function leg(e, i, txt, ms){
    const c = ctx.get(e);
    if(c && c.legenda) c.legenda.innerHTML = '<b>' + i + '<i>/' + c.passos + '</i></b><span>' + txt + '</span>';
    return dorme(ms || 0);
  }
  function ir(e, c, alvo, ms){
    const el = $('[data-alvo="' + alvo + '"]', e); if(!el) return dorme(10);
    const r = e.getBoundingClientRect(), a = el.getBoundingClientRect();
    c.style.left = (a.left - r.left + a.width * 0.55) + 'px'; c.style.top = (a.top - r.top + a.height * 0.55) + 'px';
    return dorme(ms || 900);
  }
  async function clicar(c, fn){ c.classList.remove('clic'); void c.offsetWidth; c.classList.add('clic'); await dorme(160); fn(); await dorme(350); }
  function okQuadro(e, t){ const o = $('.nvt-qd-ok', e); o.textContent = t; o.classList.add('on'); setTimeout(function(){ o.classList.remove('on'); }, 1500); }
  const ce = function(alvo, certo, ver){
    return '<div class="nvt-ce"><span class="nvt-cb"' + (certo ? ' data-alvo="' + alvo + '"' : '') + '>C</span><span class="nvt-cb"' + (certo ? '' : ' data-alvo="' + alvo + '"') + '>E</span><span class="nvt-ver">' + ver + '</span></div>';
  };

  const DEMOS = {
    news: {
      html: function(){
        return '<div class="nvt-nw"><div class="nvt-nw-pag">' + copHTML('pt') + '</div>'
          + '<div class="nvt-vcard nvt-nw-card"><b>Decisão de capa</b><p>Nas COPs, a decisão política que abre o pacote final e resume o que a conferência concluiu. Não é obrigatória: quando falta consenso, como na COP31, as Partes aprovam só as decisões dos itens da agenda.</p><span class="nvt-pe"><span class="nvt-bt nvt-g">Google</span><span class="nvt-bt">Abrir verbete</span></span></div>'
          + '<div class="nvt-nw-box"><span class="nvt-k">Por que importa para o CACD</span><p>As decisões da COP31 tratam da implementação do Acordo de Paris depois da COP30, em Belém. Ligue a transição justa, os indicadores de adaptação e o TFFF ao papel do Brasil.</p>'
          + '<div class="nvt-nw-ed"><span><b>3.13.4</b>Meio ambiente<i>Política Internacional</i></span><span><b>4.7.1</b>O meio ambiente nas relações internacionais<i>Geografia</i></span><span><b>7.18</b>Direito Internacional do Meio Ambiente<i>Direito</i></span></div>'
          + '<div class="nvt-nw-cai">Cai muito em 13 de 23 provas · 49 itens · última em 2026</div>'
          + '<span class="nvt-k" style="margin-top:1.4cqw">Treine</span><div class="nvt-nw-q">Na COP31, em Antália, o mecanismo de transição justa decidido na COP30, em Belém, foi adotado integralmente, sem previsão de etapas posteriores.'
          + ce('e', false, 'Errado: o mecanismo será posto em prática em fases, com adoção esperada na COP32.') + '</div></div></div>';
      },
      passos: 5,
      roteiro: [
        function(e){ return leg(e, 1, 'Toda segunda de manhã, as notícias da semana que podem cair na prova, cada uma com a fonte oficial.', 2200); },
        function(e, c){ return ir(e, c, 'vb'); },
        function(e){ $('.nvt-nw .nvt-gl', e).classList.add('quente'); $('.nvt-nw-card', e).classList.add('on'); return leg(e, 2, 'Nomes e termos pontilhados são verbetes: passe o mouse para ler o resumo.', 2600); },
        function(e){ $('.nvt-nw-card', e).classList.remove('on'); $('.nvt-nw .nvt-gl', e).classList.remove('quente'); return dorme(300); },
        function(e, c){ return ir(e, c, 'pp'); },
        function(e, c){ return clicar(c, function(){ $('.nvt-nw-box', e).classList.add('on'); }); },
        function(e){ return leg(e, 3, 'Em cada notícia, o Para a prova: por que importa, o tópico do edital e quantas vezes o tema já caiu.', 2600); },
        function(e, c){ return ir(e, c, 'e'); },
        function(e, c){ return clicar(c, function(){ $('[data-alvo="e"]', e).classList.add('errado'); $('.nvt-nw-box', e).classList.add('resp'); }); },
        function(e){ return leg(e, 4, 'Treine na hora, com o gabarito comentado.', 2400); },
        function(e){ $('.nvt-nw-box', e).classList.remove('on'); return dorme(500); },
        function(e, c){ return ir(e, c, 'f-en'); },
        function(e, c){ return clicar(c, function(){ $('.nvt-nw-pag', e).innerHTML = copHTML('en'); }); },
        function(e){ return leg(e, 5, 'Leia a mesma edição em inglês, espanhol ou francês: bom treino para as provas de línguas.', 3200); }
      ],
      fim: function(e){ $('.nvt-nw-box', e).classList.add('on', 'resp'); $('[data-alvo="e"]', e).classList.add('errado'); }
    },
    verbetes: {
      html: function(){
        return '<div class="nvt-vu"><div class="nvt-vu-sum"><b>HB 01</b><span>1. O cenário europeu</span><span>2. As navegações</span><span>3. Bulas e tratados</span><span class="on">4. A divisão do mundo</span></div>'
          + '<div class="nvt-vu-ler"><div class="nvt-k">História do Brasil · Unidade 1</div><h4>A divisão do mundo e a chegada ao Brasil</h4><p>Assinado em 7 de junho de 1494, o <span class="nvt-gl" data-alvo="t">Tratado de Tordesilhas</span> foi um marco na história da diplomacia e do direito internacional. O acordo substituiu a linha papal por um novo meridiano, a 370 léguas a oeste de Cabo Verde.</p></div></div>'
          + '<div class="nvt-vcard nvt-vu-card"><b>Tratado de Tordesilhas</b><p>Acordo de 1494 em que Portugal e Castela dividiram entre si as terras fora da Europa.</p><span class="nvt-pe"><span class="nvt-bt nvt-g">Google</span><span class="nvt-bt" data-alvo="abrir">Abrir verbete</span></span></div>'
          + '<div class="nvt-vp"><div class="nvt-vp-in"><div class="nvt-vp-abc"><b>Verbetes</b>' + 'ABCDEFGHIJLMNOPQRSTUVZ'.split('').map(function(l){ return '<span class="' + (l === 'T' ? 'on' : '') + '">' + l + '</span>'; }).join('') + '</div>'
          + '<div class="nvt-vp-olho">Verbete</div><h4>Tratado de Tordesilhas</h4><p class="nvt-vp-linha">Acordo de 1494 em que Portugal e Castela dividiram entre si as terras fora da Europa.</p>'
          + '<div class="nvt-vp-grade"><div><p class="nvt-vp-def">O tratado criou uma linha imaginária a 370 léguas a oeste de Cabo Verde: a leste, Portugal; a oeste, Castela. Moldou a colonização da América do Sul e as primeiras fronteiras do Brasil.</p>'
          + '<div class="nvt-vp-sub">Onde aparece no material</div><div class="nvt-vp-nota">20 vezes em 6 unidades de 2 matérias</div><div class="nvt-vp-mapa">' + mapaVerbete() + '</div>'
          + '<div class="nvt-vp-sub">Nas provas do CACD <i>5 itens</i></div><div class="nvt-vp-q"><span class="nvt-n">01</span><div><span class="nvt-bd">CACD 2017</span><p>A linha divisória entre Portugal e Espanha estabelecida pelo Tratado de Tordesilhas não abrangia o Pacífico, mas apenas o Atlântico.</p>' + ce('c', true, 'Certo. Gabarito oficial.') + '</div></div></div>'
          + '<div class="nvt-vp-ficha"><div><b>Quando</b>7 de junho de 1494</div><div><b>Onde</b>Tordesilhas, Castela</div><div><b>Partes</b>Portugal e Castela</div><div><b>Ligados</b>Tratado de Alcáçovas-Toledo · Inter Coetera</div></div></div></div></div>';
      },
      passos: 4,
      roteiro: [
        function(e){ return leg(e, 1, 'Na aula, nomes, tratados e conceitos importantes ficam pontilhados.', 2000); },
        function(e, c){ return ir(e, c, 't'); },
        function(e){ $('.nvt-vu .nvt-gl', e).classList.add('quente'); $('.nvt-vu-card', e).classList.add('on'); return leg(e, 2, 'Passe o mouse: o resumo aparece sem você sair do texto.', 2400); },
        function(e, c){ return ir(e, c, 'abrir'); },
        function(e, c){ return clicar(c, function(){ $('.nvt-vp', e).classList.add('on'); $('.nvt-vu-card', e).classList.remove('on'); }); },
        function(e){ return leg(e, 3, 'O verbete tem a ficha e mostra onde mais o nome aparece no material: aqui, 20 vezes em 6 unidades.', 3000); },
        function(e){ $('.nvt-vp', e).classList.add('desce'); return dorme(1000); },
        function(e, c){ return ir(e, c, 'c'); },
        function(e, c){ return clicar(c, function(){ $('[data-alvo="c"]', e).classList.add('certo'); $('.nvt-vp', e).classList.add('resp'); }); },
        function(e){ return leg(e, 4, 'E traz as questões do CACD que citam o nome, para treinar ali mesmo.', 3000); }
      ],
      fim: function(e){ $('.nvt-vp', e).classList.add('on'); }
    },
    quadro: {
      html: function(){
        const pts = [[10, '1895', 'Palmas', 'Cleveland (EUA)', 0], [36, '1900', 'Amapá', 'Conselho suíço', 0], [62, '1903', 'Acre', 'Petrópolis', 1], [88, '1904', 'Pirara', 'rei da Itália', 0]];
        return '<div class="nvt-tq"><div class="nvt-tq-conv"><span class="nvt-k">Tutor</span><div class="nvt-bal nvt-eu">Como o Brasil fechou as fronteiras sem guerra?</div><div class="nvt-bal nvt-tu">Por arbitragem e por tratado, quase sempre com Rio Branco à frente. Desenhei a linha do tempo no Quadro: três laudos e um tratado.<div class="nvt-tq-cartao"><b>Quadro</b><span>Fronteiras sem guerra, 1895 a 1904</span></div></div>'
          + '<div class="nvt-tq-comp">Pergunte ao tutor<span class="nvt-qb">Quadro</span></div></div>'
          + '<div class="nvt-tq-pn"><div class="nvt-tq-topo"><div class="nvt-t"><span class="nvt-k">Quadro</span><b>Fronteiras sem guerra, 1895 a 1904</b></div><span class="nvt-tq-ib" data-alvo="guardar"><svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg></span><span class="nvt-tq-ib" data-alvo="cards"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/></svg></span></div>'
          + '<div class="nvt-tq-palco"><svg viewBox="0 0 100 52"><path class="nvt-qd-linha" pathLength="100" d="M4 22 H96"/>'
          + pts.map(function(p, i){ return '<g class="nvt-qd-p" data-i="' + i + '"><circle cx="' + p[0] + '" cy="22" r="1.8" fill="' + (p[4] ? '#5dd49f' : '#c8a97e') + '"/><text class="nvt-ano" x="' + p[0] + '" y="15" font-size="4" text-anchor="middle">' + p[1] + '</text><text x="' + p[0] + '" y="31" font-size="4.4" text-anchor="middle">' + p[2] + '</text><text x="' + p[0] + '" y="36.5" font-size="2.9" text-anchor="middle" opacity=".7">' + p[3] + '</text></g>'; }).join('')
          + '<g class="nvt-qd-p" data-i="4"><circle cx="30" cy="46" r="1.4" fill="#c8a97e"/><text x="33" y="47.2" font-size="3">arbitragem</text><circle cx="58" cy="46" r="1.4" fill="#5dd49f"/><text x="61" y="47.2" font-size="3">tratado</text></g></svg>'
          + '<span class="nvt-qd-ok"></span></div></div></div>';
      },
      passos: 3,
      roteiro: [
        function(e){ $('.nvt-eu', e).classList.add('on'); return leg(e, 1, 'Pergunte ao tutor, como sempre.', 1600); },
        function(e){ $('.nvt-tu', e).classList.add('on'); $('.nvt-tq-pn', e).classList.add('on'); return dorme(500); },
        async function(e){
          $('.nvt-tq-palco', e).classList.add('on');
          leg(e, 2, 'Quando um esquema explica melhor, ele desenha o Quadro ao lado: linha do tempo, comparação, mapa.', 0);
          await dorme(900);
          for(const g of $$('.nvt-qd-p', e)){ g.classList.add('on'); await dorme(420); }
          $('.nvt-tq-cartao', e).classList.add('on'); await dorme(1600);
        },
        function(e, c){ return ir(e, c, 'guardar'); },
        function(e, c){ return clicar(c, function(){ $('[data-alvo="guardar"]', e).classList.add('on'); okQuadro(e, 'Guardado em Meus Quadros'); }); },
        function(){ return dorme(700); },
        function(e, c){ return ir(e, c, 'cards'); },
        function(e, c){ return clicar(c, function(){ $('[data-alvo="cards"]', e).classList.add('on'); okQuadro(e, '4 flashcards criados no seu caderno'); }); },
        function(e){ return leg(e, 3, 'Guarde o Quadro ou transforme em flashcards para revisar depois.', 3000); }
      ],
      fim: function(e){ $$('.nvt-bal', e).forEach(function(b){ b.classList.add('on'); }); $('.nvt-tq-pn', e).classList.add('on'); $('.nvt-tq-palco', e).classList.add('on'); $$('.nvt-qd-p', e).forEach(function(g){ g.classList.add('on'); }); $('.nvt-tq-cartao', e).classList.add('on'); }
    }
  };

  // Roda a tela em laço enquanto ela está na página; parado = desenha o fim, sem movimento.
  const vez = new WeakMap();
  async function rodar(e, id, opts){
    const d = DEMOS[id]; if(!d || !e) return;
    const minha = (vez.get(e) || 0) + 1; vez.set(e, minha);
    const viva = function(){ return vez.get(e) === minha && document.body.contains(e); };
    ctx.set(e, { legenda: opts.legenda || null, passos: d.passos });
    if(opts.parado){
      e.innerHTML = '<div class="nvt">' + d.html() + '</div>';
      try{ if(d.fim) d.fim(e); }catch(_){ }
      if(opts.legenda) opts.legenda.innerHTML = '';
      return;
    }
    while(viva()){
      e.innerHTML = '<div class="nvt">' + d.html() + '<span class="nvt-cur">' + CURSOR + '</span></div>';
      const c = $('.nvt-cur', e);
      for(const passo of d.roteiro){
        if(!viva()) return;
        try{ await passo(e, c); }catch(err){ console.warn('[novidades tela ' + id + ']', err); return; }
      }
    }
  }
  Object.keys(DEMOS).forEach(function(id){
    N.registrarTela(id, function(el, opts){ rodar(el, id, opts || {}); });
  });
})();
