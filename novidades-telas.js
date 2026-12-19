/* Novidades na Falcon · pacote 3 (02/12/2026): as telas animadas do quadro de Novidades (maquete aprovada KXLxFhfs).
   Cada tela imita a página real da plataforma: um cursor faz o que o aluno faria e, no quadro, uma legenda conta o
   passo ("1/5 ..."). Na página Novidades e para quem pede menos movimento, a tela fica parada no último passo.
   Os dados são de verdade: a manchete da nº 1 do The Peregrine Herald (COP31, semana de 22 a 29/11/2026), com o
   verbete "Decisão de capa", o Para a prova, os tópicos do edital e um item do Treine; o verbete Tratado de
   Tordesilhas (20 vezes em 6 unidades de 2 matérias; item do CACD 2017); e um Quadro de exemplo do tutor.
   16/12/2026: a Biblioteca (a estante Brasil República com os títulos, as cores e a capa de verdade; o item 51 do
   CACD 2026, gabarito oficial Errado) e o Plano de estudos (dados de exemplo; os selos são os do PDF, img/plano).
   16/12/2026: a barra do alto (os links que rolam e o mural), com as páginas de quem está vendo (_tbMural).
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
    /* a barra do alto (16/12/2026) */
    '.nvt-mb{position:absolute;inset:0;background:#0f1013}',
    '.nvt-mb-top{position:absolute;left:0;right:0;top:0;height:8.4cqw;z-index:5;display:flex;align-items:center;gap:1.6cqw;padding:0 2.4cqw;background:#0e0f13;border-bottom:1px solid rgba(200,169,126,.16)}',
    '.nvt-mb-lg{flex:none;font-family:var(--serif-stable);font-size:2.7cqw;color:#f0ece4}',
    '.nvt-mb-tr{position:relative;flex:1 1 auto;min-width:0;overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 var(--e,0cqw),#000 calc(100% - var(--d,7cqw)),transparent);mask-image:linear-gradient(90deg,transparent,#000 var(--e,0cqw),#000 calc(100% - var(--d,7cqw)),transparent)}',
    '.nvt-mb-tr.rolou{--e:7cqw;--d:0cqw}',
    '.nvt-mb-tr.meio{--d:7cqw}',
    '.nvt-mb-fi{position:relative;display:flex;gap:.5cqw;width:max-content;transition:transform 1.1s var(--ease)}',
    '.nvt-mb-fi span{flex:none;font-size:1.38cqw;letter-spacing:.14em;text-transform:uppercase;color:rgba(240,236,228,.62);padding:.75cqw 1.2cqw;border:1px solid transparent;border-radius:3cqw}',
    '.nvt-mb-fi span.on{color:#c8a97e;border-color:rgba(200,169,126,.55);background:rgba(200,169,126,.12)}',
    '.nvt-mb-ib{flex:none;width:4.4cqw;height:4.4cqw;border-radius:50%;border:1px solid transparent;display:grid;place-items:center;color:rgba(240,236,228,.66);transition:all .3s}',
    '.nvt-mb-ib svg{width:2.1cqw;height:2.1cqw;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;transition:transform .5s var(--ease)}',
    '.nvt-mb-ib.qd svg{width:2.4cqw;height:2.4cqw;fill:currentColor;stroke:none}',
    '.nvt-mb-ib.on{color:#c8a97e;border-color:rgba(200,169,126,.5);background:rgba(200,169,126,.12)}',
    '.nvt-mb-ib.qd.on svg{transform:rotate(45deg)}',
    '.nvt-mb-av{flex:none;width:3.4cqw;height:3.4cqw;border-radius:50%;background:#c8a97e;color:#0f1013;display:grid;place-items:center;font-family:var(--serif-stable);font-size:2cqw}',
    '.nvt-mb-pg{position:absolute;left:0;right:0;top:8.4cqw;bottom:0;padding:4.4cqw 6cqw;opacity:0;transform:translateY(1cqw);transition:all .5s var(--ease)}',
    '.nvt-mb-pg.on{opacity:1;transform:none}',
    '.nvt-mb-pg h4{font-family:var(--serif-stable);font-weight:400;font-size:5.4cqw;line-height:1.05;margin:.8cqw 0 2.4cqw;color:#f0ece4}',
    '.nvt-mb-ln{display:grid;grid-template-columns:1.5fr 1fr;gap:1.8cqw}',
    '.nvt-mb-ln div{height:16cqw;border:1px solid rgba(200,169,126,.18);border-radius:.6cqw;background:#15171c;padding:1.8cqw 2cqw}',
    '.nvt-mb-ln b{display:block;font-family:var(--serif-stable);font-weight:400;font-size:2.3cqw;line-height:1.1;color:#f0ece4;margin-bottom:1.9cqw}',
    '.nvt-mb-ln u{display:block;height:.9cqw;width:84%;border-radius:1cqw;background:rgba(240,236,228,.09);margin-top:1.2cqw}',
    '.nvt-mb-fc{border:1px solid rgba(200,169,126,.3);border-radius:.8cqw;background:#15171c;padding:3cqw 3.4cqw;max-width:64cqw}',
    '.nvt-mb-fc p{font-family:var(--serif-stable);font-size:3cqw;line-height:1.3;margin:1cqw 0 2.2cqw;color:#f0ece4}',
    '.nvt-mb-mu{position:absolute;left:0;right:0;top:8.4cqw;z-index:4;display:grid;grid-template-rows:0fr;transition:grid-template-rows .55s var(--ease)}',
    '.nvt-mb-mu.on{grid-template-rows:1fr}',
    '.nvt-mb-co{min-height:0;overflow:hidden;background:#0e0f13;box-shadow:0 2cqw 4cqw rgba(0,0,0,.5)}',
    '.nvt-mb-in{padding:1.5cqw 2.4cqw 1.4cqw;border-bottom:1px solid rgba(200,169,126,.35)}',
    '.nvt-mb-bl{display:flex;flex-wrap:wrap;gap:1.3cqw 1cqw}',
    '.nvt-mb-g{flex:var(--n) 1 calc((100% - 5cqw) / 6 * var(--n) + (var(--n) - 1) * 1cqw - 1px);min-width:0;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:.7cqw 1cqw}',
    '.nvt-mb-g.g-praticar{order:1}.nvt-mb-g.g-notas{order:2}.nvt-mb-g.g-estudar{order:3}.nvt-mb-g.g-caminho{order:4}.nvt-mb-g.g-turma{order:5}',
    '.nvt-mb-bl.fim .g-caminho{order:1}.nvt-mb-bl.fim .g-praticar{order:4}.nvt-mb-bl.fim .g-loja{order:6}',
    '.nvt-mb-g small{grid-column:1/-1;display:flex;align-items:center;gap:.8cqw;font-size:1.3cqw;color:rgba(240,236,228,.62);white-space:nowrap}',
    '.nvt-mb-g small::after{content:"";flex:1;height:1px;background:rgba(200,169,126,.18)}',
    '.nvt-mb-c{position:relative;height:11.6cqw;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.9cqw;padding:0 .4cqw;border:1px solid rgba(200,169,126,.16);border-radius:.5cqw;background:#15171c;text-align:center;font-size:1.5cqw;line-height:1.15;color:#f0ece4;transition:border-color .25s,transform .25s,background .25s}',
    '.nvt-mb-c svg{width:3cqw;height:3cqw;fill:none;stroke:#c8a97e;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}',
    '.nvt-mb-c.on{border-color:#c8a97e;transform:translateY(-.3cqw);background:#1c1c1f}',
    '.nvt-mb-c i{position:absolute;top:.6cqw;right:.6cqw;font:400 1.2cqw/1 var(--mono);background:#c8a97e;color:#0f1013;border-radius:1cqw;padding:.35cqw .6cqw}',
    '.nvt-mb-pe{margin-top:1.4cqw;padding-top:1.1cqw;border-top:1px solid rgba(200,169,126,.16);font-size:1.6cqw;line-height:1.3;color:rgba(240,236,228,.66);min-height:3.4cqw}',
    '.nvt-mb-pe b{font-weight:400;color:#f0ece4}',
    /* a Biblioteca (16/12/2026) */
    '.nvt-bi{position:absolute;inset:0;background:radial-gradient(90% 70% at 50% 8%,#1d1812 0,#0f1013 70%)}',
    '.nvt-bi-topo{position:absolute;left:5cqw;right:5cqw;top:2.6cqw;display:flex;align-items:flex-end;justify-content:space-between}',
    '.nvt-bi-topo h4{font-family:var(--serif-stable);font-weight:400;font-size:4.4cqw;line-height:1;margin:.5cqw 0 0;color:#f0ece4}',
    '.nvt-bi-topo span:last-child{font-family:var(--mono);font-size:1.5cqw;color:rgba(240,236,228,.6)}',
    '.nvt-bi-movel{position:absolute;left:3.4cqw;right:3.4cqw;top:12.4cqw;bottom:-4cqw;padding:1.2cqw 1.4cqw 0;border-radius:.5cqw .5cqw 0 0;background:linear-gradient(90deg,#1a150e,#3a2f20 45%,#1a150e) 0 0/1.4cqw 100% no-repeat,linear-gradient(270deg,#1a150e,#3a2f20 45%,#1a150e) 100% 0/1.4cqw 100% no-repeat,linear-gradient(180deg,#3a2f20,#1a150e) 0 0/100% 1.2cqw no-repeat,radial-gradient(70% 60% at 50% 0,rgba(200,169,126,.13),transparent),#0d0b08}',
    '.nvt-bi-fila{display:flex;align-items:flex-end;justify-content:center;gap:.28cqw;height:32cqw}',
    '.nvt-bi-tabua{position:relative;z-index:1;height:3.4cqw;margin:0 -.1cqw;display:flex;align-items:center;justify-content:center;font-size:1.35cqw;letter-spacing:.26em;text-transform:uppercase;color:#dcc595;background:linear-gradient(180deg,#6d5839 0,#6d5839 .15cqw,#33291b .3cqw,#1b160f 100%);box-shadow:0 1.2cqw 2cqw -.8cqw rgba(0,0,0,.8)}',
    '.nvt-bi-sp{position:relative;flex:none;display:flex;flex-direction:column;align-items:center;padding:.9cqw 0 .7cqw;border-radius:.3cqw .3cqw .1cqw .1cqw;color:#f4ecdc;background-color:var(--c);background-image:linear-gradient(90deg,rgba(0,0,0,.34) 0%,rgba(255,255,255,.12) 13%,rgba(255,255,255,.03) 32%,rgba(0,0,0,0) 62%,rgba(0,0,0,.26) 100%),linear-gradient(180deg,rgba(255,255,255,.06),rgba(0,0,0,.12));box-shadow:.6cqw 0 1cqw -.4cqw rgba(0,0,0,.65),inset 0 .1cqw 0 rgba(255,255,255,.12);transition:transform .5s var(--ease)}',
    '.nvt-bi-sp.lt{color:rgba(27,24,19,.9)}',
    '.nvt-bi-sp.sobe{transform:translateY(-2cqw)}',
    '.nvt-bi-sp.pega{transform:translateY(-3.4cqw)}',
    '.nvt-bi-sp.fora{visibility:hidden}',
    '.nvt-bi-fx{width:100%;height:.3cqw;flex:none;margin:.3cqw 0;background:linear-gradient(90deg,rgba(0,0,0,0),#b08d57 18%,#f0d9a8 50%,#b08d57 82%,rgba(0,0,0,0));opacity:.9}',
    '.nvt-bi-lo{width:1cqw;height:1cqw;flex:none;margin:.5cqw 0 .3cqw;transform:rotate(45deg);background:linear-gradient(135deg,#f6e2b6,#b08d57);box-shadow:0 0 0 .14cqw rgba(0,0,0,.35)}',
    '.nvt-bi-tt{writing-mode:vertical-rl;flex:1 1 auto;min-height:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-family:var(--serif-stable);font-weight:600;font-size:1.72cqw;line-height:1.1;letter-spacing:.02em;padding:.4cqw 0}',
    '.nvt-bi-fita{position:absolute;top:-1.8cqw;left:calc(50% - .65cqw);width:1.3cqw;height:2.3cqw;background:#7fb3e6;clip-path:polygon(0 0,50% 30%,100% 0,100% 100%,0 100%);opacity:0;transform:translateY(1.6cqw);transition:all .5s var(--ease)}',
    '.nvt-bi-sp.tenho .nvt-bi-fita{opacity:1;transform:none}',
    '.nvt-bi-veu{position:absolute;inset:0;z-index:2;background:rgba(8,8,10,.8);opacity:0;transition:opacity .7s}',
    '.nvt-bi.foco .nvt-bi-veu{opacity:1}',
    '.nvt-bi-cena{position:absolute;inset:0;z-index:3;perspective:170cqw;perspective-origin:50% 45%;visibility:hidden}',
    '.nvt-bi-cena.on{visibility:visible}',
    '.nvt-bi-liv{position:absolute;left:0;top:0;width:36cqw;height:50cqw;transform-origin:0 0;transform-style:preserve-3d}',
    '.nvt-bi-liv.anda{transition:transform 1.15s cubic-bezier(.45,.05,.2,1)}',
    '.nvt-bi-lomb{position:absolute;right:100%;top:0;width:6.4cqw;height:100%;transform-origin:100% 50%;transform:rotateY(-90deg);backface-visibility:hidden;border-radius:0;box-shadow:none;padding:1.6cqw 0 1.2cqw}',
    '.nvt-bi-lomb .nvt-bi-tt{font-size:3.1cqw}',
    '.nvt-bi-lomb .nvt-bi-fx{height:.5cqw;margin:.5cqw 0}',
    '.nvt-bi-corte{position:absolute;left:100%;top:.5cqw;width:6.4cqw;bottom:.5cqw;transform-origin:0 50%;transform:rotateY(90deg);background:repeating-linear-gradient(90deg,#e9dfc8 0 .16cqw,#cfc2a4 .16cqw .3cqw)}',
    '.nvt-bi-tras{position:absolute;inset:0;background:#b9733b;transform:translateZ(-6.4cqw)}',
    '.nvt-bi-pag{position:absolute;inset:0;background:#f6efdf;color:#2b241a;padding:3.2cqw 3cqw;display:flex;flex-direction:column;overflow:hidden}',
    '.nvt-bi-dir{box-shadow:inset 3cqw 0 3.4cqw -2.6cqw rgba(70,48,18,.5);transform:translateZ(-.05cqw)}',
    '.nvt-bi-capa{position:absolute;inset:0;transform-origin:0 50%;transform-style:preserve-3d;transition:transform 1.25s cubic-bezier(.5,.05,.2,1)}',
    '.nvt-bi-liv.aberto .nvt-bi-capa{transform:rotateY(-180deg)}',
    '.nvt-bi-fr,.nvt-bi-esq{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}',
    '.nvt-bi-fr{background:#dc8c4e;overflow:hidden;border-radius:0 .3cqw .3cqw 0;box-shadow:0 0 0 .05cqw rgba(0,0,0,.3)}',
    '.nvt-bi-fr img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}',
    '.nvt-bi-fr b{position:absolute;left:3cqw;right:3cqw;top:16cqw;font-family:var(--serif-stable);font-weight:500;font-size:5cqw;line-height:1.05;color:#2b1a0c}',
    '.nvt-bi-fr::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.28) 0,rgba(255,255,255,.16) 3%,rgba(0,0,0,.1) 6%,transparent 12%,transparent 80%,rgba(0,0,0,.12))}',
    '.nvt-bi-esq{transform:rotateY(180deg);box-shadow:inset -3cqw 0 3.4cqw -2.6cqw rgba(70,48,18,.5)}',
    '.nvt-bi-pag .nvt-k{color:#8a6420;font-size:1.3cqw}',
    '.nvt-bi-esq .nvt-bi-sel{align-self:flex-start;margin-top:6.4cqw;border:1px solid rgba(138,100,32,.5);border-radius:.2cqw;padding:.4cqw 1cqw;font-size:1.25cqw;letter-spacing:.18em;text-transform:uppercase;color:#8a6420}',
    '.nvt-bi-esq h4{font-family:var(--serif-stable);font-weight:500;font-size:5.4cqw;line-height:1;margin:1.6cqw 0 1.2cqw;color:#2b241a}',
    '.nvt-bi-esq em{font-family:var(--serif-stable);font-size:2.3cqw;line-height:1.25;color:#6b5a3e}',
    '.nvt-bi-esq .nvt-bi-au{margin-top:auto;font-size:2cqw;color:#2b241a}',
    '.nvt-bi-esq .nvt-bi-au small{display:block;font-size:1.45cqw;color:#7d6c50;margin-top:.3cqw}',
    '.nvt-bi-dir p{font-family:"Newsreader",Georgia,serif;font-size:2.1cqw;line-height:1.4;margin:.7cqw 0 1.7cqw}',
    '.nvt-bi-tp{border-top:1px solid rgba(138,100,32,.28);padding:.7cqw 0;font-size:1.65cqw;line-height:1.35;display:grid;grid-template-columns:5cqw 1fr;gap:.6cqw}',
    '.nvt-bi-tp b{font-family:var(--mono);font-weight:400;font-size:1.4cqw;color:#8a6420;line-height:1.6}',
    '.nvt-bi-pr{margin-top:auto;display:grid;gap:.9cqw}',
    '.nvt-bi-pr div{display:flex;gap:.7cqw}',
    '.nvt-bi-op{flex:1 1 auto;text-align:center;border:1px solid rgba(43,36,26,.3);border-radius:.4cqw;padding:.9cqw .2cqw;font-size:1.45cqw;white-space:nowrap;color:#4d4231;transition:all .3s}',
    '.nvt-bi-op.on{background:#2f6ea8;border-color:#2f6ea8;color:#fff}',
    '.nvt-bi-q{position:absolute;left:7cqw;right:7cqw;bottom:3.4cqw;z-index:6;background:#13151a;border:1px solid rgba(200,169,126,.45);border-radius:.8cqw;padding:2.4cqw 2.8cqw 2.2cqw;box-shadow:0 -1cqw 5cqw rgba(0,0,0,.6);transform:translateY(125%);transition:transform .75s var(--ease)}',
    '.nvt-bi-q.on{transform:none}',
    '.nvt-bi-q .nvt-bi-qt{display:flex;justify-content:space-between;align-items:baseline}',
    '.nvt-bi-q .nvt-bi-qt span:last-child{font-size:1.4cqw;color:rgba(240,236,228,.55)}',
    '.nvt-bi-q p{font-family:"Newsreader",Georgia,serif;font-size:2.35cqw;line-height:1.48;margin:1.1cqw 0 1.5cqw;color:rgba(240,236,228,.92)}',
    '.nvt-bi-q mark{background:linear-gradient(90deg,rgba(220,140,78,.42),rgba(220,140,78,.42)) 0 50%/0 100% no-repeat;border-radius:.3cqw;padding:.1cqw .3cqw;margin:0 -.3cqw;color:#fff;transition:background-size .9s var(--ease)}',
    '.nvt-bi-q.on mark{background-size:100% 100%;transition-delay:.7s}',
    /* o Plano de estudos (16/12/2026) */
    '.nvt-pl{position:absolute;inset:0;background:#0b0c0f}',
    '.nvt-pl-c{position:absolute;inset:0;padding:3cqw 4cqw;opacity:0;transform:translateY(1.4cqw);transition:opacity .22s,transform .3s var(--ease);pointer-events:none}',
    '.nvt-pl-c.on{opacity:1;transform:none;transition:opacity .5s .2s,transform .55s .2s var(--ease)}',
    '.nvt-pl h4{font-family:var(--serif-stable);font-weight:400;font-size:4.2cqw;line-height:1.05;margin:.6cqw 0 1.6cqw;color:#f0ece4}',
    '.nvt-pl-sem{display:grid;grid-template-columns:1fr 24cqw;gap:3.4cqw}',
    '.nvt-pl-gr{display:grid;grid-template-columns:4.6cqw repeat(7,1fr);border:1px solid rgba(200,169,126,.18);border-radius:.5cqw;overflow:hidden;background:#13151a}',
    '.nvt-pl-gr span{font-size:1.45cqw;color:rgba(240,236,228,.62);text-align:center;padding:.8cqw 0;border-left:1px solid rgba(200,169,126,.12)}',
    '.nvt-pl-gr span:first-child{border-left:0}',
    '.nvt-pl-gr em{font-style:normal;font-family:var(--mono);font-size:1.2cqw;color:rgba(240,236,228,.45);text-align:right;padding:.4cqw .7cqw 0 0;border-top:1px solid rgba(200,169,126,.07)}',
    '.nvt-pl-ce{height:4.5cqw;border-left:1px solid rgba(200,169,126,.12);border-top:1px solid rgba(200,169,126,.07);position:relative}',
    '.nvt-pl-ce.w{background:repeating-linear-gradient(135deg,rgba(240,236,228,.1) 0 .5cqw,rgba(240,236,228,.04) .5cqw 1cqw)}',
    '.nvt-pl-ce::after{content:"";position:absolute;inset:.16cqw;border-radius:.3cqw;background:linear-gradient(160deg,#dcbf92,#b08d57);opacity:0;transform:scale(.5);transition:all .32s var(--ease)}',
    '.nvt-pl-ce.e::after{opacity:1;transform:none}',
    '.nvt-pl-lado{display:flex;flex-direction:column;align-items:flex-start}',
    '.nvt-pl-n{font-family:var(--serif-stable);font-size:10cqw;line-height:.9;color:#f0ece4;font-variant-numeric:lining-nums tabular-nums}',
    '.nvt-pl-n i{font-style:normal;font-size:4.6cqw;color:#c8a97e;margin-left:.4cqw}',
    '.nvt-pl-lado small{font-size:1.7cqw;color:rgba(240,236,228,.65);margin:.7cqw 0 2.6cqw}',
    '.nvt-pl-ob{display:flex;align-items:center;gap:.9cqw;font-size:1.5cqw;color:rgba(240,236,228,.7);margin-bottom:.9cqw}',
    '.nvt-pl-ob::before{content:"";width:1.8cqw;height:1.8cqw;border-radius:.3cqw;background:linear-gradient(160deg,#dcbf92,#b08d57)}',
    '.nvt-pl-ob.w::before{background:repeating-linear-gradient(135deg,rgba(240,236,228,.28) 0 .4cqw,rgba(240,236,228,.1) .4cqw .8cqw)}',
    '.nvt-pl-bt{margin-top:2.2cqw;background:#c8a97e;color:#0b0c0f;font-weight:400;font-size:1.5cqw;letter-spacing:.14em;text-transform:uppercase;padding:1.2cqw 1.8cqw;border-radius:.4cqw}',
    '.nvt-pl-gt{position:relative;display:grid;grid-template-columns:19cqw 1fr;border:1px solid rgba(200,169,126,.18);border-radius:.5cqw;background:#13151a;overflow:hidden}',
    '.nvt-pl-nm{display:grid;grid-template-rows:8cqw repeat(8,4.5cqw);border-right:1px solid rgba(200,169,126,.18)}',
    '.nvt-pl-nm span{display:flex;align-items:center;padding-left:1.4cqw;font-size:1.6cqw;color:rgba(240,236,228,.8);border-top:1px solid rgba(200,169,126,.07);white-space:nowrap}',
    '.nvt-pl-nm span:first-child{border-top:0}',
    '.nvt-pl-ar{position:relative}',
    '.nvt-pl-ci{position:absolute;top:0;bottom:0;border-left:1px dashed rgba(200,169,126,.26);padding:.7cqw 0 0 .9cqw;font-size:1.2cqw;line-height:1.35;color:rgba(240,236,228,.55);white-space:nowrap}',
    '.nvt-pl-ci:first-child{border-left:0}',
    '.nvt-pl-ci b{display:block;font-weight:400;font-size:1.4cqw;color:#c8a97e}',
    '.nvt-pl-b{position:absolute;height:2.5cqw;border-radius:.5cqw;background:var(--m);transform:scaleX(0);transform-origin:0 50%;transition:transform .9s var(--ease),left .9s var(--ease),width .9s var(--ease),opacity .4s}',
    '.nvt-pl-b.af{opacity:.5}',
    '.nvt-pl-gt.on .nvt-pl-b{transform:none}',
    '.nvt-pl-bu{position:absolute;height:2.5cqw;width:2.4%;border-radius:.3cqw;background:repeating-linear-gradient(135deg,#e2897c 0 .35cqw,transparent .35cqw .8cqw);border:1px solid #e2897c;opacity:0;transition:opacity .4s}',
    '.nvt-pl-gt.falta .nvt-pl-bu{opacity:1}',
    '.nvt-pl-hj{position:absolute;top:7.2cqw;bottom:0;left:13%;width:.2cqw;background:#f0ece4;opacity:0;transition:opacity .5s .5s;z-index:3}',
    '.nvt-pl-hj::before{content:"hoje";position:absolute;left:50%;top:-2cqw;transform:translateX(-50%);font-size:1.25cqw;font-style:normal;background:#f0ece4;color:#0b0c0f;border-radius:.3cqw;padding:.15cqw .7cqw}',
    '.nvt-pl-gt.on .nvt-pl-hj{opacity:1}',
    '.nvt-pl-av{position:absolute;right:4cqw;bottom:2.6cqw;width:47cqw;z-index:5;background:#1d1a16;border:1px solid rgba(200,169,126,.3);border-left:.4cqw solid #c8a97e;border-radius:.5cqw;padding:1.5cqw 1.9cqw;font-size:1.85cqw;line-height:1.45;color:rgba(240,236,228,.8);box-shadow:0 2cqw 5cqw rgba(0,0,0,.6);opacity:0;transform:translateY(2cqw);transition:all .5s var(--ease)}',
    '.nvt-pl-av b{font-weight:400;color:#fff}',
    '.nvt-pl-av.on{opacity:1;transform:none}',
    '.nvt-pl-hc{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:2cqw}',
    '.nvt-pl-hc h4{margin-bottom:0}',
    '.nvt-pl-pg{width:30cqw}',
    '.nvt-pl-pg small{display:block;font-size:1.5cqw;color:rgba(240,236,228,.65);text-align:right;margin-bottom:.7cqw}',
    '.nvt-pl-pg i{display:block;height:.6cqw;border-radius:1cqw;background:rgba(200,169,126,.18);overflow:hidden}',
    '.nvt-pl-pg i::after{content:"";display:block;height:100%;width:var(--f,0%);background:#5dd49f;transition:width .6s var(--ease)}',
    '.nvt-pl-t{display:grid;grid-template-columns:3.4cqw 7cqw 1fr auto;gap:1.6cqw;align-items:center;padding:1.75cqw 1.8cqw;border:1px solid rgba(200,169,126,.16);border-radius:.6cqw;background:#13151a;margin-bottom:1.1cqw;transition:opacity .4s}',
    '.nvt-pl-ck{width:3cqw;height:3cqw;border:1px solid rgba(200,169,126,.5);border-radius:.4cqw;display:grid;place-items:center}',
    '.nvt-pl-ck svg{width:70%;stroke:#0b0c0f;fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:24;stroke-dashoffset:24;transition:stroke-dashoffset .35s .1s}',
    '.nvt-pl-t.ok .nvt-pl-ck{background:#5dd49f;border-color:#5dd49f}',
    '.nvt-pl-t.ok .nvt-pl-ck svg{stroke-dashoffset:0}',
    '.nvt-pl-t.ok{opacity:.62}',
    '.nvt-pl-si{text-align:center;border-radius:2cqw;background:var(--m);color:#0b0c0f;font-family:var(--mono);font-weight:500;font-size:1.4cqw;padding:.35cqw 0}',
    '.nvt-pl-t b{display:block;font-weight:400;font-size:2.15cqw;color:#f0ece4;line-height:1.3}',
    '.nvt-pl-t small{font-size:1.6cqw;color:rgba(240,236,228,.58)}',
    '.nvt-pl-t>span:last-child{font-size:1.8cqw;color:rgba(240,236,228,.8);white-space:nowrap}',
    '.nvt-pl-pa{display:grid;place-items:center;background:radial-gradient(70% 80% at 50% 45%,#231a17,#0b0c0f)}',
    '.nvt-pl-ab{position:relative;width:86cqw;height:54cqw;display:grid;grid-template-columns:1fr 1fr;padding:1cqw;border-radius:1.2cqw;background:linear-gradient(160deg,#5e1d2a,#4a1520 55%,#330d15);box-shadow:0 2cqw 6cqw rgba(0,0,0,.6)}',
    '.nvt-pl-fo{position:relative;overflow:hidden;padding:3cqw 3cqw;color:#2b3440;background:repeating-radial-gradient(circle at 20% 110%,transparent 0 1.1cqw,rgba(31,68,104,.085) 1.1cqw 1.25cqw),repeating-radial-gradient(circle at 90% -10%,transparent 0 1.3cqw,rgba(23,80,60,.075) 1.3cqw 1.45cqw),#eef1ea}',
    '.nvt-pl-fo:first-child{border-radius:.6cqw 0 0 .6cqw;box-shadow:inset -3cqw 0 3cqw -2.6cqw rgba(0,0,0,.4)}',
    '.nvt-pl-fo:last-child{border-radius:0 .6cqw .6cqw 0;box-shadow:inset 3cqw 0 3cqw -2.6cqw rgba(0,0,0,.4)}',
    '.nvt-pl-vi{border:1px solid rgba(31,68,104,.4);border-radius:.5cqw;background:rgba(255,255,255,.6);padding:2cqw;transform:rotate(-1deg)}',
    '.nvt-pl-vi .nvt-k{color:#1f4468;font-size:1.25cqw}',
    '.nvt-pl-vi h5{font-family:var(--serif-stable);font-weight:500;font-size:3.6cqw;line-height:1.05;margin:.8cqw 0 1.4cqw;color:#16273a}',
    '.nvt-pl-vi dl{display:grid;grid-template-columns:1fr 1fr;gap:1cqw;margin:0}',
    '.nvt-pl-vi dt{font-size:1.1cqw;letter-spacing:.1em;text-transform:uppercase;color:#5f6d7c}',
    '.nvt-pl-vi dd{margin:0;font-size:1.75cqw;color:#16273a}',
    '.nvt-pl-mz{margin-top:1.6cqw;font-family:var(--mono);font-size:1.3cqw;letter-spacing:.12em;color:#3c4a59;white-space:nowrap;overflow:hidden}',
    '.nvt-pl-se{position:absolute;opacity:0;transform:scale(1.9) rotate(var(--r,0deg));filter:drop-shadow(0 .5cqw .6cqw rgba(40,30,10,.35))}',
    '.nvt-pl-se img{display:block;width:100%;height:auto}',
    '.nvt-pl-se em{position:absolute;text-align:center;font-style:normal;font-family:var(--serif-stable);font-weight:600;line-height:1;white-space:nowrap}',
    '.nvt-pl-se.on{opacity:1;transform:rotate(var(--r,0deg));transition:transform .28s cubic-bezier(.5,0,1,.6),opacity .14s}',
    '.nvt-pl-ond{position:absolute;opacity:0;width:26cqw;mix-blend-mode:multiply;transform:rotate(-12deg)}',
    '.nvt-pl-ond.on{opacity:.85;transition:opacity .12s}',
    '.nvt-pl-ab.treme{animation:nvtTreme .22s}',
    '@keyframes nvtTreme{30%{transform:translate(.25cqw,.45cqw)}70%{transform:translate(-.2cqw,-.15cqw)}}',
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
    /* telas "notas" e "baixartexto": palco do tamanho real, com o fundo e as cores do tema da página */
    '.nvt-rp{position:absolute;left:0;top:0;transform-origin:0 0;background:var(--bg);color:var(--text);overflow:hidden;font-weight:400;line-height:normal}',
    '.nvt-rp .nvt-rp-bloco{position:absolute;left:20px;top:150px;width:1010px;margin:0;padding-left:250px}',
    'html:not([data-visual="cartoes"]) .nvt-rp .block-wrap{background:transparent;border-color:transparent;box-shadow:none}',
    '.nvt-rp .tb-para-title{position:absolute;left:-247px;top:0;width:220px;margin:0}',
    '.nvt-rp .tb-paragraph{position:relative}',
    '.nvt-rp-sel{position:relative;transition:background .25s}.nvt-rp-sel.on{background:rgba(120,160,230,.38)}',
    '.nvt-rp-sel i{position:absolute;top:.2em;width:1px;height:1em}.nvt-rp-sel i[data-alvo="ini"]{left:0}.nvt-rp-sel i[data-alvo="fim"]{right:0;bottom:.2em;top:auto}',
    '.nvt-rp mark.note-mark.nv2-hot,.nvt-rp .note-mark.nv2-hot{background:rgba(200,169,126,.32)}',
    'html[data-theme="light"] .nvt-rp .note-mark.nv2-hot{background:rgba(154,117,72,.24)}',
    '.nvt-rp .note-mark{background:rgba(200,169,126,.16);border-bottom:1.5px solid var(--accent)}',
    '.nvt-rp .ctx-toolbar{position:absolute;z-index:6}',
    '.nvt-rp .nv2-bub{position:absolute;z-index:5}',
    '.nvt-rp .nv2-rail{position:absolute;left:0;top:0}',
    '.nvt-rp .nvt-rp-card{left:1066px;width:300px;opacity:0;transform:translateX(18px);transition:opacity .4s,transform .45s cubic-bezier(.22,1,.36,1)}',
    '.nvt-rp .nvt-rp-card.on{opacity:1;transform:none}',
    '.nvt-rp-bx .nvt-rp-side{position:absolute;left:0;top:0;bottom:0;width:300px;padding:40px 28px;border-right:1px solid var(--border);display:flex;flex-direction:column;gap:14px;font-family:var(--sans)}',
    '.nvt-rp-sk{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--text-mute)}.nvt-rp-side>b{font-weight:400;font-size:21px;line-height:1.35;margin-bottom:10px}',
    '.nvt-rp-ms{font-size:15px;color:var(--text-dim);padding:8px 0 8px 12px;border-left:2px solid var(--border)}.nvt-rp-ms.on{color:var(--text);border-left-color:var(--accent)}',
    '.nvt-rp-bx .side-compile-text-btn{margin-top:auto}',
    '.nvt-rp-bx .nvt-rp-txt{position:absolute;left:300px;top:0;right:0;bottom:0;opacity:.55}.nvt-rp-bx .nvt-rp-bloco{left:40px;top:90px;width:1000px;padding-left:250px}',
    '.nvt-rp .nvt-rp-tbx{position:absolute;align-items:center;padding:0;z-index:7;pointer-events:none}.nvt-rp .nvt-rp-tbx .modal{max-height:none}',
    '.nvt-rp-pdf{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:48px;background:rgba(0,0,0,.55);opacity:0;transition:opacity .4s;z-index:8}',
    '.nvt-rp-pdf img{height:600px;width:auto;max-width:none;box-shadow:0 30px 80px rgba(0,0,0,.5);transform:translateY(30px) rotate(-3deg);transition:transform .6s cubic-bezier(.22,1,.36,1)}.nvt-rp-pdf img+img{transform:translateY(30px) rotate(3deg)}',
    '.nvt-rp-ids{position:absolute;inset:0;display:grid;grid-template-columns:repeat(4,146px);justify-content:center;align-content:center;gap:40px 56px;background:rgba(0,0,0,.6);opacity:0;transition:opacity .4s;z-index:9}',
    '.nvt-rp-ids figure{margin:0;text-align:center;opacity:0;transform:translateY(24px);transition:opacity .45s calc(var(--i) * .16s),transform .6s cubic-bezier(.22,1,.36,1) calc(var(--i) * .16s)}',
    '.nvt-rp-ids img{width:146px;display:block;box-shadow:0 18px 40px rgba(0,0,0,.5)}.nvt-rp-ids figcaption{margin-top:10px;font-family:var(--sans);font-size:15px;color:#f0ece4}',
    '.nvt-rp-ids.on{opacity:1}.nvt-rp-ids.on figure{opacity:1;transform:none}',
    '.nvt-rp-pdf.on{opacity:1}.nvt-rp-pdf.on img{transform:rotate(-3deg)}.nvt-rp-pdf.on img+img{transform:rotate(3deg)}',
    /* telas de fim de ano */
    '.nvt-fa{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 0%,#16261d,#0b0c0f 70%);overflow:hidden}',
    '.nvt-fa canvas.nvt-fa-neve,.nvt-fa canvas.nvt-fa-fg{position:absolute;inset:0;width:100%;height:100%}',
    '.nvt-fa-gw{position:absolute;left:0;right:0;top:0;height:46px}.nvt-fa-gw canvas{position:absolute;left:0;top:0}',
    '.nvt-fa-c{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:.8cqw}',
    '.nvt-fa-logo{position:relative;font-family:var(--serif);font-size:3cqw;color:#f0ece4;opacity:.9}.nvt-fa-logo .fa-gorro{position:absolute;width:2.4cqw;left:-1cqw;top:-1.4cqw;transform:rotate(-20deg);opacity:1}',
    '.nvt-fa-c b{font-family:var(--serif);font-weight:500;font-size:7.5cqw;line-height:1;color:#f0ece4}.nvt-fa-c i{font-style:normal;font-size:1.5cqw;letter-spacing:.16em;text-transform:uppercase;color:rgba(240,236,228,.55)}',
    '.nvt-fa-gift{margin-top:1.4cqw;display:inline-flex;align-items:center;gap:.8cqw;padding:.7cqw 1.6cqw .7cqw 1cqw;border:1px solid rgba(200,169,126,.4);border-radius:3cqw;background:rgba(11,12,15,.55);color:#f0ece4;font:400 1.5cqw var(--sans);cursor:pointer;pointer-events:auto;position:relative;z-index:3;transition:border-color .25s,background .25s}.nvt-fa-gift:hover{border-color:#c8a97e;background:rgba(200,169,126,.12)}',
    '.nvt-fa-gift svg{width:3cqw;height:3cqw;animation:nvtGift 2.6s ease-in-out infinite;transform-origin:50% 100%}@keyframes nvtGift{0%,60%,100%{transform:none}68%{transform:rotate(-8deg)}76%{transform:rotate(8deg)}84%{transform:none}}',
    '.nvt-fa-an{background:radial-gradient(120% 90% at 50% 100%,#1b1b2b,#07080a 70%)}',
    '.nvt-fa-k{font-size:1.8cqw;letter-spacing:.3em;text-transform:uppercase;color:rgba(240,236,228,.6)}',
    '.nvt-fa-ano{font-family:var(--serif);font-weight:500;font-size:13cqw;line-height:1;color:#f0ece4;display:flex}',
    '.nvt-fa-d{display:inline-block;height:1em;overflow:hidden}.nvt-fa-d>span{display:block;transition:transform 1.1s cubic-bezier(.22,1,.36,1)}.nvt-fa-d.on>span{transform:translateY(-100%)}',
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

  // ── a estante Brasil República, com os títulos e as cores das lombadas de verdade (Biblioteca, 16/12/2026) ──
  // [título, cor, altura e largura em cqw, para começar]
  const ESTANTE = [
    ['A Abertura para o Mundo', '#846181', 27, 4.5, 1], ['Olhando para Dentro', '#d7cdab', 27, 4.5, 1], ['Modernização, Ditadura e Democracia', '#c55b0d', 27, 4.9, 1],
    ['A Formação das Almas', '#303125', 24.4, 4.1], ['A Invenção Republicana', '#c8af73', 25.2, 3.8], ['Brasil: de Getúlio a Castello', '#ccc0a2', 26.4, 4.8],
    ['O Brasil Republicano · 1', '#30397e', 25.8, 4.4], ['O Brasil Republicano · 2', '#9b1317', 25.8, 4.4], ['O Brasil Republicano · 3', '#238a83', 25.8, 4.4],
    ['Cidadania no Brasil', '#3b3a24', 23.8, 3.6], ['1964: história do regime militar', '#626754', 25.4, 4.2], ['O Teatro das Oligarquias', '#dc8c4e', 27.5, 3.6, 0, 'vis'],
    ['Relações exteriores do Brasil', '#b08f5c', 25, 4], ['Hotel Trópico', '#d11a1e', 24.2, 3.8], ['Treze', '#884f49', 26, 4.2], ['Os bestializados', '#a2a6a7', 23.8, 3.6],
    ['Forças Armadas e política no Brasil', '#d14253', 25.2, 4], ['Juca Paranhos', '#b39c5e', 28, 5], ['Comércio e canhoneiras', '#7e8d8d', 25.6, 4.4]
  ];
  const ESTANTE2 = [['Rio Branco: o Brasil no mundo', '#f3b567', 15, 4.4], ['O segundo governo Vargas', '#a0aab1', 13.6, 4], ['Barão do Rio Branco', '#a88122', 15.4, 4.8], ['Sucessos e ilusões', '#907c77', 13, 3.8], ['O voto feminino no Brasil', '#c0de89', 14.2, 3.8], ['Depois das caravelas', '#ddb69a', 14.8, 4.4], ['Relações Brasil-Paraguai', '#aa0f14', 14.4, 4.2], ['O ditador e o embaixador', '#a37f84', 15, 4.6], ['Coração civil', '#e9e4d8', 13.6, 4], ['O lugar da África', '#9aa51c', 14.6, 4.2], ['Os fuzis e as flechas', '#f25324', 15.2, 4.8], ['Ernesto Geisel', '#d6c5a4', 15.6, 5], ['Azeredo da Silveira', '#1b1b1d', 14.4, 4.6], ['Sessenta anos de política externa', '#565d57', 15, 4.6], ['Introdução à história dos partidos', '#c8cb85', 13.8, 3.8], ['Diários da Presidência · 1', '#cba341', 15.8, 5.2], ['Diários da Presidência · 2', '#8d837a', 15.8, 5.2]];
  const CAPA_VIS = 'https://kluqjqojxzpuiauuidwx.supabase.co/storage/v1/object/public/source-images/biblioteca/7-62971793.jpg';
  const clara = function(h){ const n = parseInt(h.slice(1), 16); return (n >> 16) * 0.299 + (n >> 8 & 255) * 0.587 + (n & 255) * 0.114 > 150; };
  const lombada = function(l){
    return '<div class="nvt-bi-sp' + (clara(l[1]) ? ' lt' : '') + '" style="--c:' + l[1] + ';height:' + l[2] + 'cqw;width:' + l[3] + 'cqw"' + (l[5] ? ' data-alvo="' + l[5] + '"' : '') + '><i class="nvt-bi-fita"></i><i class="nvt-bi-fx"></i>' + (l[4] ? '<i class="nvt-bi-lo"></i>' : '') + '<span class="nvt-bi-tt">' + l[0] + '</span><i class="nvt-bi-fx"></i></div>';
  };
  // onde o livro está: na estante (encaixado na lombada), de pé na frente dela ou aberto
  function pose(e, qual, anda){
    const L = $('.nvt-bi-liv', e), w = e.clientWidth / 100; if(!L) return;
    L.classList.toggle('anda', !!anda);
    if(qual === 'estante'){
      const r = e.getBoundingClientRect(), a = $('[data-alvo="vis"]', e).getBoundingClientRect(), k = r.width / (e.clientWidth || 1) || 1;
      L.style.transform = 'translate3d(' + (a.right - r.left) / k + 'px,' + (a.top - r.top) / k + 'px,0) scale(' + (a.height / k / L.offsetHeight) + ') rotateY(90deg)';
    } else if(qual === 'capa') L.style.transform = 'translate3d(' + 37 * w + 'px,' + 8.6 * w + 'px,0) scale(.88) rotateY(32deg)';
    else L.style.transform = 'translate3d(' + 50 * w + 'px,' + 5.6 * w + 'px,0) scale(1) rotateY(0deg)';
    if(!anda) void L.offsetWidth;
  }

  // ── o Plano: a semana pintada, a linha do tempo, o dia e o passaporte (dados de exemplo) ──
  const HORAS = ['8h', '10h', '12h', '14h', '16h', '18h', '20h', '22h'];
  // a ordem em que o cursor pinta: de segunda a sexta à noite, depois o sábado de manhã e à tarde
  const PINTA = [[0, 5], [0, 6], [1, 6], [1, 5], [2, 5], [2, 6], [3, 6], [3, 5], [4, 5], [4, 6], [5, 0], [5, 1], [5, 3]];
  const COR = { HB: '#c8a97e', HM: '#69b9a8', LP: '#c87e9e', PI: '#7ea9c8', GEO: '#86c88a', ECO: '#b59ad6', DIR: '#c86a6a', ING: '#7ec8c0', FC: '#8a8f98' };
  const LINHAS = [['HB', 'História do Brasil', [[2, 29]]], ['HM', 'História Mundial', [[4, 28]]], ['LP', 'Português', [[2, 27], [36, 23], [64, 20]]], ['PI', 'Política Internacional', [[35, 25]]], ['GEO', 'Geografia', [[37, 22]]], ['ECO', 'Economia', [[62, 22]]], ['DIR', 'Direito', [[63, 21]]], ['ING', 'Inglês', [[1, 83]]]];
  function gantt(){
    const HOJE = 13; let b = '', bu = '';
    LINHAS.forEach(function(l, i){
      const y = 'top:' + (8 + i * 4.5 + 1) + 'cqw;--m:' + COR[l[0]];
      const barra = function(x, w, cls, at){ return '<i class="nvt-pl-b' + cls + '" data-x="' + x + '" style="' + y + ';left:' + x + '%;width:' + w + '%;transition-delay:' + at + 'ms"></i>'; };
      l[2].forEach(function(p, k){
        const at = i * 70 + k * 220;
        if(p[0] < HOJE){ b += barra(p[0], HOJE - p[0], '', at); b += barra(HOJE, p[0] + p[1] - HOJE, ' af', at + 260); bu += '<i class="nvt-pl-bu" style="' + y + ';left:' + HOJE + '%"></i>'; }
        else b += barra(p[0], p[1], ' af', at + 260);
      });
      b += barra(88, 8.6, ' af', 620 + i * 60);
    });
    const cic = [[0, 'Ciclo 1', 'História e gramática'], [34, 'Ciclo 2', 'Mundo e território'], [61, 'Ciclo 3', 'Economia e direito'], [86.5, 'Revisão', 'geral']];
    return '<div class="nvt-pl-gt"><div class="nvt-pl-nm"><span></span>' + LINHAS.map(function(l){ return '<span>' + l[1] + '</span>'; }).join('') + '</div><div class="nvt-pl-ar">' + cic.map(function(c){ return '<div class="nvt-pl-ci" style="left:' + c[0] + '%"><b>' + c[1] + '</b>' + c[2] + '</div>'; }).join('') + b + bu + '<i class="nvt-pl-hj"></i></div></div>';
  }
  const TAREFAS = [['FC', 'Flashcards da Falcon', 'a pilha de hoje', '25 min'], ['HB', 'HB 13 · Ideias liberais e Independência', 'resolver os itens 23 a 50', '35 min'], ['HM', 'HM 09 · A América Hispânica Colonial', 'ler até o §128 e resolver os 66 itens', '1h28'], ['ING', 'Inglês · discursiva [#3/2005]', 'escrever a versão final no tempo', '55 min']];
  // [texto da etiqueta, cor, e onde ela fica na gravura: esquerda, alto e largura em %, letra em cqw]
  const ETIQ = { hb: ['História do Brasil', '#1f4468', 30, 84.5, 40, 1.15], hm: ['História Mundial', '#6b4527', 22, 89.5, 55, 1.1], c1: ['Ciclo 1', '#6b4527', 17, 70, 66, 2.8], lp: ['Português', '#f6eddb', 64, 66, 29, 1.2] };
  const selo = function(id, est){
    const q = ETIQ[id];
    const m = '-webkit-mask:url(img/plano/selo-' + id + '-r.png) 0 0/100% 100% no-repeat;mask:url(img/plano/selo-' + id + '-r.png) 0 0/100% 100% no-repeat';
    return '<span class="nvt-pl-se" data-selo="' + id + '" style="' + est + '"><img alt="" src="img/plano/selo-' + id + '.jpg" style="' + m + '"><em style="color:' + q[1] + ';left:' + q[2] + '%;top:' + q[3] + '%;width:' + q[4] + '%;font-size:' + q[5] + 'cqw">' + q[0] + '</em></span>';
  };
  const cena = function(e, n){ $$('.nvt-pl-c', e).forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-c') === String(n)); }); };
  function bate(e, el){ el.classList.add('on'); const a = $('.nvt-pl-ab', e); a.classList.remove('treme'); void a.offsetWidth; setTimeout(function(){ a.classList.add('treme'); }, 240); }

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

  // ── a barra do alto: as páginas, os grupos e os desenhos são os da barra de verdade (_tbMural) ──
  const CURTOS = [['navInicio', 'Início'], ['navConcursos', 'Loja'], ['navMinhas', 'Matérias'], ['navPlano', 'Plano'], ['navTutor', 'Tutor'], ['navNews', 'News'], ['navBiblioteca', 'Biblioteca'], ['navEdital', 'Edital'], ['navBanco', 'Banco'], ['navSimulados', 'Provas'], ['navPerformance', 'Desempenho'], ['navFlashcards', 'Flashcards'], ['navCadernos', 'Cadernos'], ['navNotes', 'Meu acervo'], ['navForum', 'Fórum'], ['navSalas', 'Salas de Estudo'], ['navReading', 'Lista de leitura'], ['navGlossario', 'Glossário']];
  const QUADRADINHOS = '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7.2" height="7.2" rx="1.6"/><rect x="13.3" y="3.5" width="7.2" height="7.2" rx="1.6"/><rect x="3.5" y="13.3" width="7.2" height="7.2" rx="1.6"/><rect x="13.3" y="13.3" width="7.2" height="7.2" rx="1.6"/></svg>';
  // leva o trilho até o fim ou até uma página (que fica no meio e acesa)
  function trilhoVai(e, id){
    const tr = $('.nvt-mb-tr', e), fi = $('.nvt-mb-fi', e), max = Math.max(0, fi.scrollWidth - tr.clientWidth), a = id && $('[data-l="' + id + '"]', e);
    const x = a ? Math.min(max, Math.max(0, a.offsetLeft - (tr.clientWidth - a.offsetWidth) / 2)) : max;
    tr.classList.toggle('rolou', x > 2); tr.classList.toggle('meio', x > 2 && x < max - 2); fi.style.transform = 'translateX(' + -x + 'px)';
    if(a) $$('.nvt-mb-fi span', e).forEach(function(l){ l.classList.toggle('on', l === a); });
  }
  function aponta(e, id){
    $$('.nvt-mb-c', e).forEach(function(c){ c.classList.toggle('on', c.getAttribute('data-alvo') === id); });
    const p = window._tbMural.paginas[id]; $('.nvt-mb-pe', e).innerHTML = p ? '<b>' + p.n + '.</b> ' + p.t : '<b>Todas as páginas, num lugar só.</b> Passe o mouse para ver o que há em cada uma.';
  }
  // ---- peças das telas "notas" e "baixartexto" (classes reais da unidade) ----
  const TRECHO = 'o Terceiro Estado, que reunia camponeses, artesãos e a burguesia';
  const NOTA = 'Terceiro Estado = quase toda a população. Ligar com 1789.';
  const SV = {
    lapis: '<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>',
    abrir: '<svg viewBox="0 0 24 24"><path d="M15 3h6v6"/><path d="M10 14L21 3"/><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    cadeado: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>',
    card: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/></svg>',
    baixa: '<svg viewBox="0 0 24 24"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>'
  };
  function inicial(){ try{ const n = (window.Auth && window.Auth.user && (window.Auth.user.name || window.Auth.user.nome)) || ''; return (n.trim()[0] || 'V').toUpperCase(); }catch(_){ return 'V'; } }
  function blocoReal(comAlvos){
    const sel = comAlvos ? '<span class="nvt-rp-sel"><i data-alvo="ini"></i>' + TRECHO + '<i data-alvo="fim"></i></span>' : TRECHO;
    return '<section class="block-wrap text-block nvt-rp-bloco"><header class="block-header"><div class="block-header-lead"><span class="block-type">Leitura</span><h3 class="block-title">1. A Estrutura do Antigo Regime</h3></div></header>'
      + '<div class="tb-body"><div class="tb-paragraph has-title"><h4 class="tb-para-title">A sociedade de ordens</h4><p>No Antigo Regime, o lugar de cada pessoa era definido pelo nascimento. O clero e a nobreza tinham privilégios garantidos em lei, como a isenção de boa parte dos impostos, enquanto ' + sel + ', sustentava a Coroa com tributos e trabalho.</p></div>'
      + '<div class="tb-paragraph"><p>Essa divisão parecia natural aos contemporâneos, mas passou a ser contestada no século XVIII. A burguesia enriquecida, sem acesso aos cargos e às honras reservados aos nobres, encontrou nos filósofos das Luzes os argumentos para questionar a ordem estabelecida.</p></div></div></section>';
  }
  const IDS = [['historia-revolucoes', 'História Mundial'], ['historia-colonia', 'História do Brasil'], ['pi', 'Política Internacional'], ['economia', 'Economia'],
    ['geografia', 'Geografia'], ['tratado', 'Direito Internacional'], ['autos', 'Direito Interno'], ['correio', 'Línguas']];
  function blocoRF(){
    return '<section class="block-wrap text-block nvt-rp-bloco"><header class="block-header"><div class="block-header-lead"><span class="block-type">Leitura</span><h3 class="block-title">2.1. A Paralisia do Absolutismo e o Colapso Financeiro</h3></div></header>'
      + '<div class="tb-body"><div class="tb-paragraph has-title"><h4 class="tb-para-title">A crise financeira</h4><p>Luís XVI herdou dívidas acumuladas em décadas de guerras, e a ajuda à independência dos Estados Unidos as tornou ainda maiores. Os ministros que propuseram cobrar impostos também do clero e da nobreza esbarraram na resistência dos privilegiados e dos Parlamentos.</p></div>'
      + '<div class="tb-paragraph"><p>Sem crédito e sem acordo com as ordens privilegiadas, a Coroa convocou os Estados Gerais, que não se reuniam desde 1614. A reunião, aberta em maio de 1789, deu início à crise que derrubaria o Antigo Regime.</p></div></div></section>';
  }
  // telas de fim de ano: os desenhos vêm de fim-de-ano.js (window.FimDeAno)
  function armaNatal(e){
    const F = window.FimDeAno, n = $('.nvt', e); if(!F || !n) return;
    const W = n.clientWidth, gw = $('.nvt-fa-gw', e), L = F.guirlanda($('canvas', gw), W, 40); F.luzes($('div', gw), L, W);
    F.neve($('.nvt-fa-neve', e), { densidade: 2600 });
  }
  function armaAno(e){
    const F = window.FimDeAno; if(F) F.fogos($('.nvt-fa-fg', e), { loop: true, rastro: .2 });
    setTimeout(function(){ const d = $('.nvt-fa-d', e); if(d) d.classList.add('on'); }, 1400);
  }
  // reduz o palco de 1400 px para a largura do quadro
  function encaixa(e){
    const n = $('.nvt', e), p = $('.nvt-rp', e); if(!n || !p) return;
    const k = n.clientWidth / 1400; p.style.transform = 'scale(' + k + ')'; p.style.height = (n.clientHeight / k) + 'px';
  }
  // posição (no palco, sem a escala) de um elemento em relação a outro
  function poe(e, el, ref, onde){
    const p = $('.nvt-rp', e), k = p.getBoundingClientRect().width / 1400, r = p.getBoundingClientRect(), a = ref.getBoundingClientRect();
    const x = (a.left - r.left) / k, y = onde === 'cima' ? (a.top - r.top) / k - 58 : (a.bottom - r.top) / k + 14;
    el.style.left = Math.max(10, Math.min(x, 1400 - 400)) + 'px'; el.style.top = y + 'px';
  }
  function publica(e){
    const s = $('.nvt-rp-sel', e), cd = $('.nvt-rp-card', e); if(!s || !cd) return;
    s.classList.remove('on'); s.classList.add('note-mark');
    const p = $('.nvt-rp', e), k = p.getBoundingClientRect().width / 1400;
    cd.style.top = ((s.getBoundingClientRect().top - p.getBoundingClientRect().top) / k - 14) + 'px'; cd.classList.add('on');
  }
  function digita(el, txt, ms){
    return new Promise(function(r){ let i = 0; const t = setInterval(function(){ if(!document.body.contains(el)){ clearInterval(t); r(); return; } el.value = txt.slice(0, ++i); if(i >= txt.length){ clearInterval(t); r(); } }, ms || 45); });
  }
  // o CSS da janela de baixar vem do próprio texto/janela.js (o mesmo da janela de verdade)
  async function tbxCss(){
    if(document.getElementById('tbxCss')) return;
    try{
      const J = await import('./texto/janela.js?v=' + (typeof TextoLayout !== 'undefined' && TextoLayout.V ? TextoLayout.V : 1));
      if(J.CSS && !document.getElementById('tbxCss')){ const s = document.createElement('style'); s.id = 'tbxCss'; s.textContent = J.CSS; document.head.appendChild(s); }
    }catch(_){ }
  }
  function marcaTbx(e, qual){ $$('.nvt-rp-tbx .tbx-card', e).forEach(function(b){ b.setAttribute('aria-checked', String(b.getAttribute('data-alvo') === qual)); }); }
  const DEMOS = {
    // Notas no texto e Baixar texto (19/12): o texto, a barra da seleção, a bolha, o cartão e a janela de baixar
    // usam as classes REAIS da unidade (ubique-reading.css, NotasV2, texto/janela.js); o palco tem o tamanho de
    // verdade (1400 px) e é reduzido para caber no quadro.
    natal: {
      html: function(){
        return '<div class="nvt-fa"><canvas class="nvt-fa-neve"></canvas><div class="nvt-fa-gw"><canvas></canvas><div></div></div>'
          + '<div class="nvt-fa-c"><span class="nvt-fa-logo">' + (window.FimDeAno ? window.FimDeAno.gorro : '') + 'Falcon</span><b>Boas festas</b><i>com carinho, da equipe da Falcon</i>'
          + '<button type="button" class="nvt-fa-gift" aria-label="Abrir o presente"><svg viewBox="0 0 40 40"><path d="M20 12 C14 4 8 4 9 9 C10 13 16 12 20 12 Z M20 12 C26 4 32 4 31 9 C30 13 24 12 20 12 Z" fill="#b3303d"/><rect x="5" y="12" width="30" height="7" rx="1" fill="#2f6b4a"/><rect x="7" y="19" width="26" height="18" rx="1" fill="#1f4a33"/><rect x="18" y="12" width="4" height="25" fill="#b3303d"/></svg>Abra o presente</button></div></div>';
      },
      passos: 1,
      roteiro: [
        function(e){ armaNatal(e); return leg(e, 1, 'Tem um presente para você aqui embaixo. E os enfeites ficam até 26/12; se preferir sem, é só desligar na engrenagem.', 8000); },
        function(){ return dorme(3000); }
      ],
      fim: function(e){ armaNatal(e); }
    },
    anonovo: {
      html: function(){ return '<div class="nvt-fa nvt-fa-an"><canvas class="nvt-fa-fg"></canvas><div class="nvt-fa-c"><span class="nvt-fa-k">Feliz</span><div class="nvt-fa-ano">202<span class="nvt-fa-d"><span>6</span><span>7</span></span></div></div></div>'; },
      passos: 1,
      roteiro: [
        function(e){
          armaAno(e);
          // abriu no quadro das Novidades: os fogos já saem na tela toda, uma vez (o botão do canto repete)
          if(!e._faFogos && e.closest && e.closest('.nv-fundo') && window.FimDeAno){ e._faFogos = true; window.FimDeAno.soltarFogos({ noQuadro: true }); }
          return leg(e, 1, 'Que 2027 seja o ano da sua aprovação.', 9000);
        },
        function(){ return dorme(2000); }
      ],
      fim: function(e){ armaAno(e); }
    },
    notas: {
      html: function(){
        return '<div class="nvt-rp" style="width:1400px">' + blocoReal(true)
          + '<div class="ctx-toolbar nvt-rp-ctx"><button type="button" class="ctx-action ctx-nota" data-alvo="nota" tabindex="-1">' + SV.lapis + '<span>Nota</span></button><span class="ctx-sep"></span>'
          + ['yellow', 'green', 'blue', 'pink'].map(function(c){ return '<button type="button" class="ctx-color" data-color="' + c + '" tabindex="-1"></button>'; }).join('') + '</div>'
          + '<div class="nv2-bub nvt-rp-bub"><span class="nv2-bub-tail"></span><div class="nv2-bub-q">' + SV.lapis + '<span>' + TRECHO + '</span><button type="button" class="nv2-more" tabindex="-1">' + SV.abrir + 'Mais opções</button><button type="button" class="nv2-x" tabindex="-1">' + SV.x + '</button></div>'
          + '<textarea class="nv2-ta" rows="2" placeholder="Escreva a sua nota…" readonly tabindex="-1"></textarea>'
          + '<div class="nv2-bub-fcp">Vira um flashcard: <b>frente</b> com o trecho, <b>verso</b> com a sua nota. Entra na sua revisão espaçada.</div>'
          + '<div class="nv2-bub-row"><span class="nv2-opt">' + SV.cadeado + 'Só você vê</span><button type="button" class="nv2-opt" data-alvo="fc" aria-pressed="false" tabindex="-1">' + SV.card + '<span>Flashcard</span></button><span class="nv2-sp"></span><button type="button" class="nv2-btn nv2-btn-p" data-alvo="pub" tabindex="-1">Publicar</button></div>'
          + '<div class="nv2-bub-hint">Ctrl/⌘ + Enter publica · Esc fecha</div></div>'
          + '<div class="nv2-rail"><div class="nv2-nc nvt-rp-card" data-alvo="card"><div class="nv2-in"><div class="nv2-h"><span class="nv2-av">' + inicial() + '</span><div class="nv2-who"><span class="nv2-nm">Você</span><time>agora</time></div></div>'
          + '<div class="nv2-b">' + NOTA + '</div><div class="nv2-fc">' + SV.card + 'Flashcard na revisão espaçada</div>'
          + '<div class="nv2-acts"><button type="button" class="nv2-lk" tabindex="-1">Responder</button><button type="button" class="nv2-lk" tabindex="-1">Editar</button><button type="button" class="nv2-lk dg" tabindex="-1">Apagar</button></div></div></div></div></div>';
      },
      passos: 4,
      roteiro: [
        function(e){ encaixa(e); return leg(e, 1, 'Como antes, selecione um trecho do texto e toque em Nota.', 1600); },
        function(e, c){ return ir(e, c, 'ini', 800); },
        function(e, c){ $('.nvt-rp-sel', e).classList.add('on'); return ir(e, c, 'fim', 700); },
        function(e){ poe(e, $('.nvt-rp-ctx', e), $('.nvt-rp-sel', e), 'cima'); $('.nvt-rp-ctx', e).classList.add('visible'); return dorme(500); },
        function(e, c){ return ir(e, c, 'nota', 700); },
        function(e, c){ return clicar(c, function(){ $('.nvt-rp-ctx', e).classList.remove('visible'); const b = $('.nvt-rp-bub', e); poe(e, b, $('.nvt-rp-sel', e), 'baixo'); b.classList.add('vis', 'open'); }); },
        function(e){ return Promise.all([leg(e, 2, 'Escreva o que quiser lembrar. A nota é sua: só você vê.', 600), digita($('.nvt-rp-bub .nv2-ta', e), NOTA, 42)]); },
        function(e, c){ return ir(e, c, 'fc', 700); },
        function(e, c){ return clicar(c, function(){ $('[data-alvo="fc"]', e).setAttribute('aria-pressed', 'true'); $('.nvt-rp-bub .nv2-bub-fcp', e).classList.add('on'); }); },
        function(e){ return leg(e, 3, 'Marque Flashcard e a nota entra na sua revisão espaçada: o trecho na frente, a nota no verso.', 2800); },
        function(e, c){ return ir(e, c, 'pub', 700); },
        function(e, c){ return clicar(c, function(){ $('.nvt-rp-bub', e).classList.remove('vis', 'open'); publica(e); }); },
        function(e){ return leg(e, 4, 'O que mudou: agora a nota fica na margem, ao lado do trecho. Passe o mouse e o trecho acende.', 1200); },
        function(e, c){ return ir(e, c, 'card', 800); },
        function(e){ $('.nvt-rp-sel', e).classList.add('nv2-hot'); $('.nvt-rp-card', e).classList.add('hot'); return dorme(2600); }
      ],
      fim: function(e){ encaixa(e); publica(e); }
    },
    baixartexto: {
      html: function(){
        const v = '?v=' + (typeof TextoLayout !== 'undefined' && TextoLayout.V ? TextoLayout.V : 1), im = function(n){ return 'texto/img/mini-' + n + '.jpg' + v; };
        return '<div class="nvt-rp nvt-rp-bx" style="width:1400px"><aside class="nvt-rp-side"><span class="nvt-rp-sk">História Mundial</span><b>A Revolução Francesa (1789-1804)</b>'
          + '<span class="nvt-rp-ms">1. Em poucas palavras</span><span class="nvt-rp-ms on">2. A Ruptura com o Antigo Regime</span>'
          + '<button class="side-compile-text-btn" type="button" data-alvo="bx" tabindex="-1"><span class="side-compile-text-icon">' + (typeof Icons !== 'undefined' && Icons.download ? Icons.download : SV.baixa) + '</span><span>Baixar texto para estudo</span></button></aside>'
          + '<div class="nvt-rp-txt">' + blocoRF() + '</div>'
          + '<div class="modal-backdrop tbx nvt-rp-tbx"><div class="modal"><header class="modal-header"><div><span class="s-label">Baixar texto para estudo</span><h2>A Revolução Francesa (1789-1804)</h2></div><button class="modal-close" type="button" tabindex="-1">×</button></header>'
          + '<div class="modal-body"><div class="tbx-cards"><button type="button" class="tbx-card" data-alvo="tem" aria-checked="true" tabindex="-1"><span class="tbx-ft"><img src="' + im('historia-revolucoes-capa') + '" alt=""><img src="' + im('historia-revolucoes-folha') + '" alt=""></span><span><b>Temático</b><small>Capa e folhas no estilo da matéria. Bom para ler na tela e para guardar.</small></span></button>'
          + '<button type="button" class="tbx-card" data-alvo="limpo" aria-checked="false" tabindex="-1"><span class="tbx-ft"><img src="' + im('limpo-colada') + '" alt=""><img src="' + im('limpo-folha') + '" alt=""></span><span><b>Limpo</b><small>Fundo branco. Gasta menos tinta para imprimir.</small></span></button></div>'
          + '<div class="tbx-pe"><p>Seus grifos, comentários e o Caderno vão junto. Na janela que abrir, escolha "Salvar como PDF".</p><button type="button" class="btn-primary" data-alvo="vai" tabindex="-1">Baixar</button></div></div></div></div>'
          + '<div class="nvt-rp-pdf"><img src="' + im('historia-revolucoes-capa') + '" alt=""><img src="' + im('historia-revolucoes-folha') + '" alt=""></div>'
          + '<div class="nvt-rp-ids">' + IDS.map(function(x, i){ return '<figure style="--i:' + i + '"><img src="' + im(x[0] + '-capa') + '" alt=""><figcaption>' + x[1] + '</figcaption></figure>'; }).join('') + '</div></div>';
      },
      passos: 4,
      roteiro: [
        async function(e){ encaixa(e); await tbxCss(); return leg(e, 1, 'No sumário da unidade, toque em Baixar texto para estudo.', 1600); },
        function(e, c){ return ir(e, c, 'bx', 900); },
        function(e, c){ return clicar(c, function(){ $('.nvt-rp-tbx', e).classList.add('active'); }); },
        function(e){ return leg(e, 2, 'Escolha o Temático, com capa e folhas no estilo da matéria, ou o Limpo, que gasta menos tinta para imprimir.', 1400); },
        function(e, c){ return ir(e, c, 'limpo', 800); },
        function(e, c){ return clicar(c, function(){ marcaTbx(e, 'limpo'); }); },
        function(){ return dorme(1300); },
        function(e, c){ return ir(e, c, 'tem', 800); },
        function(e, c){ return clicar(c, function(){ marcaTbx(e, 'tem'); }); },
        function(e, c){ return ir(e, c, 'vai', 900); },
        function(e, c){ return clicar(c, function(){ $('.nvt-rp-tbx', e).classList.remove('active'); $('.nvt-rp-pdf', e).classList.add('on'); }); },
        function(e){ return leg(e, 3, 'Sai um PDF com os seus grifos, as suas notas e o Caderno, para ler na tela, guardar ou imprimir.', 3400); },
        function(e){ $('.nvt-rp-pdf', e).classList.remove('on'); $('.nvt-rp-ids', e).classList.add('on'); return leg(e, 4, 'Cada matéria tem a sua identidade.', 4200); },
        function(){ return dorme(2200); }
      ],
      fim: function(e){ encaixa(e); tbxCss(); $('.nvt-rp-ids', e).classList.add('on'); }
    },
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
    biblioteca: {
      html: function(){
        return '<div class="nvt-bi"><div class="nvt-bi-topo"><div><span class="nvt-k">História do Brasil</span><h4>Biblioteca do CACD</h4></div><span>233 livros · 11 matérias</span></div>'
          + '<div class="nvt-bi-movel"><div class="nvt-bi-fila">' + ESTANTE.map(lombada).join('') + '</div><div class="nvt-bi-tabua">Brasil República</div><div class="nvt-bi-fila" style="height:19cqw">' + ESTANTE2.map(lombada).join('') + '</div></div>'
          + '<div class="nvt-bi-veu"></div><div class="nvt-bi-cena"><div class="nvt-bi-liv"><div class="nvt-bi-tras"></div><div class="nvt-bi-corte"></div>'
          + '<div class="nvt-bi-sp nvt-bi-lomb lt" style="--c:#dc8c4e"><i class="nvt-bi-fx"></i><span class="nvt-bi-tt">O Teatro das Oligarquias</span><i class="nvt-bi-fx"></i></div>'
          + '<div class="nvt-bi-pag nvt-bi-dir"><span class="nvt-k">Por que este livro</span><p>A expressão café com leite está em todo manual, e este livro mostra por que ela explica pouco.</p>'
          + '<span class="nvt-k" style="margin-bottom:.8cqw">Leia para estudar</span><div class="nvt-bi-tp"><b>1.6.3</b><span>O regime oligárquico: caps. 1 e 5</span></div><div class="nvt-bi-tp"><b>1.6.7</b><span>A crise dos anos 20: caps. 7 e 8</span></div><div class="nvt-bi-tp"><b>1.6.8</b><span>A Revolução de 1930: cap. 8</span></div>'
          + '<div class="nvt-bi-pr"><span class="nvt-k">Na sua prateleira</span><div><span class="nvt-bi-op">Já estudei</span><span class="nvt-bi-op" data-alvo="tenho">Tenho</span><span class="nvt-bi-op">Ainda não tenho</span></div></div></div>'
          + '<div class="nvt-bi-capa"><div class="nvt-bi-fr"><b>O Teatro das Oligarquias</b><img alt="" src="' + CAPA_VIS + '" decoding="async"></div>'
          + '<div class="nvt-bi-pag nvt-bi-esq"><span class="nvt-k">História do Brasil · Brasil República</span><span class="nvt-bi-sel">Para aprofundar</span><h4>O Teatro das Oligarquias</h4><em>Uma revisão da “política do café com leite”</em><span class="nvt-bi-au">Cláudia Viscardi<small>Fino Traço, 2019</small></span></div></div></div></div>'
          + '<div class="nvt-bi-q"><div class="nvt-bi-qt"><span class="nvt-k">CACD 2026 · item 51</span><span>História do Brasil</span></div><p>A expressão <mark>“teatro das oligarquias”</mark>, em referência à Primeira República, deve ser entendida como um período em que as elites estaduais abriram mão do protagonismo político para garantir o predomínio econômico e a ascendência social que sempre tiveram na trajetória histórica do país.</p>' + ce('be', false, 'Errado. Gabarito oficial.') + '</div></div>';
      },
      passos: 5,
      roteiro: [
        async function(e){
          leg(e, 1, 'Os livros do CACD em estantes, por matéria e módulo. O losango dourado marca por onde começar.', 0);
          await dorme(500);
          const f = $$('.nvt-bi-fila:first-child .nvt-bi-sp', e);
          for(let i = 0; i < f.length; i++){ f[i].classList.add('sobe'); if(i > 2) f[i - 3].classList.remove('sobe'); await dorme(75); }
          f.forEach(function(x){ x.classList.remove('sobe'); });
          await dorme(1300);
        },
        function(e, c){ return ir(e, c, 'vis'); },
        function(e, c){ return clicar(c, function(){ $('[data-alvo="vis"]', e).classList.add('pega'); }); },
        async function(e, c){
          leg(e, 2, 'Escolha um livro, e ele sai da estante.', 0);
          await dorme(250);
          pose(e, 'estante', false);
          $('.nvt-bi-cena', e).classList.add('on'); $('[data-alvo="vis"]', e).classList.add('fora');
          $('.nvt-bi', e).classList.add('foco'); pose(e, 'capa', true);
          c.style.left = '58%'; c.style.top = '62%';
          await dorme(2700);
        },
        function(e, c){ return clicar(c, function(){ pose(e, 'aberto', true); $('.nvt-bi-liv', e).classList.add('aberto'); c.style.left = '93%'; c.style.top = '88%'; }); },
        function(e){ return leg(e, 3, 'Dentro: por que ele vale a leitura e que capítulos abrir para cada tópico do edital.', 4600); },
        async function(e){ $('.nvt-bi-q', e).classList.add('on'); await leg(e, 4, 'O título deste livro, da professora Cláudia Viscardi, caiu na prova do CACD de 2026.', 4200); },
        function(e, c){ return ir(e, c, 'be'); },
        function(e, c){ return clicar(c, function(){ $('[data-alvo="be"]', e).classList.add('errado'); $('.nvt-bi-q', e).classList.add('resp'); }); },
        function(){ return dorme(2000); },
        function(e){ $('.nvt-bi-q', e).classList.remove('on'); leg(e, 5, 'Marque os que você tem e os que já estudou: a sua estante fica guardada.', 0); return dorme(600); },
        function(e, c){ return ir(e, c, 'tenho'); },
        function(e, c){ return clicar(c, function(){ $('[data-alvo="tenho"]', e).classList.add('on'); }); },
        async function(e, c){
          await dorme(700);
          $('.nvt-bi-liv', e).classList.remove('aberto'); pose(e, 'capa', true); c.style.left = '86%'; c.style.top = '84%';
          await dorme(1250);
          pose(e, 'estante', true); $('.nvt-bi', e).classList.remove('foco');
          await dorme(1150);
          const s = $('[data-alvo="vis"]', e); s.classList.remove('fora'); $('.nvt-bi-cena', e).classList.remove('on'); void s.offsetWidth; s.classList.remove('pega'); s.classList.add('tenho');
          await dorme(2600);
        }
      ],
      fim: function(e){ $('[data-alvo="vis"]', e).classList.add('fora'); $('.nvt-bi', e).classList.add('foco'); $('.nvt-bi-veu', e).style.opacity = '.5'; $('.nvt-bi-cena', e).classList.add('on'); pose(e, 'capa', false); }
    },
    plano: {
      html: function(){
        let g = '<span></span>' + ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map(function(d){ return '<span>' + d + '</span>'; }).join('');
        HORAS.forEach(function(h, i){ g += '<em>' + h + '</em>'; for(let d = 0; d < 7; d++) g += '<div class="nvt-pl-ce' + (d < 5 && i < 5 && i !== 2 ? ' w' : '') + '" data-alvo="h' + d + '-' + i + '"></div>'; });
        return '<div class="nvt-pl"><div class="nvt-pl-c on" data-c="1"><span class="nvt-k">Plano de estudos</span><h4>A sua semana</h4><div class="nvt-pl-sem"><div class="nvt-pl-gr">' + g + '</div>'
          + '<div class="nvt-pl-lado"><span class="nvt-pl-n"><b style="font-weight:400">0</b><i>h</i></span><small>de estudo por semana</small><span class="nvt-pl-ob">estudo</span><span class="nvt-pl-ob w">trabalho</span><span class="nvt-pl-bt" data-alvo="montar">Montar o plano</span></div></div></div>'
          + '<div class="nvt-pl-c" data-c="2"><span class="nvt-k">Cronograma</span><h4>O plano no tempo</h4>' + gantt() + '<div class="nvt-pl-av"><b>Ontem, 3 tarefas ficaram sem marcar.</b> Elas voltaram para a fila, e o plano se ajustou.</div></div>'
          + '<div class="nvt-pl-c" data-c="3"><div class="nvt-pl-hc"><div><span class="nvt-k">Seu plano</span><h4>Hoje · 3h23</h4></div><div class="nvt-pl-pg"><small><b style="font-weight:400">0</b> de 4 tarefas feitas</small><i></i></div></div>'
          + TAREFAS.map(function(t, i){ return '<div class="nvt-pl-t"><span class="nvt-pl-ck" data-alvo="t' + i + '"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span class="nvt-pl-si" style="--m:' + COR[t[0]] + '">' + t[0] + '</span><span><b>' + t[1] + '</b><small>' + t[2] + '</small></span><span>' + t[3] + '</span></div>'; }).join('') + '</div>'
          + '<div class="nvt-pl-c nvt-pl-pa" data-c="4"><div class="nvt-pl-ab"><div class="nvt-pl-fo"><div class="nvt-pl-vi"><span class="nvt-k">Visto de estudo</span><h5>Ciclo 1<br>História e gramática</h5><dl><div><dt>Temporada</dt><dd>1</dd></div><div><dt>Por semana</dt><dd>26 horas</dd></div></dl><div class="nvt-pl-mz">UBIQUE&lt;&lt;FALCON&lt;&lt;CICLO&lt;1&lt;&lt;&lt;&lt;&lt;&lt;</div></div>'
          + selo('c1', 'left:13cqw;top:27.6cqw;width:17cqw;--r:5deg') + '</div><div class="nvt-pl-fo">' + selo('hb', 'left:3.4cqw;top:3cqw;width:23cqw;--r:-5deg') + selo('hm', 'left:23.4cqw;top:15.5cqw;width:15.5cqw;--r:6deg') + selo('lp', 'left:2.4cqw;top:38cqw;width:24cqw;--r:-3deg') + '<img class="nvt-pl-ond" alt="" src="img/plano/obl-ondas.webp" style="left:9cqw;top:14cqw"></div></div></div></div>';
      },
      passos: 5,
      roteiro: [
        function(e){ return leg(e, 1, 'Pinte as horas livres da sua semana. O trabalho entra em cinza, e o plano respeita.', 1300); },
        function(e, c){ return ir(e, c, 'h0-5', 850); },
        async function(e, c){
          const n = $('.nvt-pl-n b', e), antes = c.style.transition;
          c.style.transition = 'left .17s linear,top .17s linear';
          for(let i = 0; i < PINTA.length; i++){
            const p = PINTA[i], longe = i === 10;
            if(longe) c.style.transition = 'left .5s ease,top .5s ease';
            await ir(e, c, 'h' + p[0] + '-' + p[1], longe ? 520 : 170);
            if(longe) c.style.transition = 'left .17s linear,top .17s linear';
            $('[data-alvo="h' + p[0] + '-' + p[1] + '"]', e).classList.add('e'); n.textContent = (i + 1) * 2;
          }
          c.style.transition = antes; await dorme(900);
        },
        function(e, c){ return ir(e, c, 'montar'); },
        function(e, c){ return clicar(c, function(){ cena(e, 2); c.style.left = '90%'; c.style.top = '90%'; }); },
        function(e){ $('.nvt-pl-gt', e).classList.add('on'); return leg(e, 2, 'O edital inteiro se reparte nas suas horas, em ciclos, com mais tempo para o que mais cai.', 4300); },
        function(e){ $('.nvt-pl-gt', e).classList.add('falta'); $('.nvt-pl-av', e).classList.add('on'); return leg(e, 3, 'Um dia não deu? As tarefas voltam para a fila, e o plano se ajusta. Nada recomeça do zero.', 1100); },
        function(e){
          $$('.nvt-pl-b', e).forEach(function(b){ const x = parseFloat(b.getAttribute('data-x')); b.style.transitionDelay = '0ms'; if(x >= 13 && x < 88) b.style.left = (x + 2.4) + '%'; else if(x === 88){ b.style.left = '89.6%'; } });
          return dorme(3000);
        },
        function(e){ cena(e, 3); return leg(e, 4, 'Todo dia, a lista pronta: o que ler, o que resolver e quanto tempo leva.', 1200); },
        async function(e, c){
          for(let i = 0; i < 4; i++){
            await ir(e, c, 't' + i, i ? 620 : 900);
            await clicar(c, function(){ $$('.nvt-pl-t', e)[i].classList.add('ok'); $('.nvt-pl-pg b', e).textContent = i + 1; $('.nvt-pl-pg i', e).style.setProperty('--f', (i + 1) * 25 + '%'); });
          }
          await dorme(900);
        },
        async function(e, c){
          c.style.left = '94%'; c.style.top = '94%'; cena(e, 4);
          leg(e, 5, 'E tudo fica no seu passaporte, em PDF, com o selo de cada matéria.', 0);
          await dorme(900);
          for(const id of ['hb', 'hm', 'lp', 'c1']){ bate(e, $('[data-selo="' + id + '"]', e)); await dorme(620); }
          $('.nvt-pl-ond', e).classList.add('on'); await dorme(3600);
        }
      ],
      fim: function(e){ cena(e, 2); $('.nvt-pl-gt', e).classList.add('on'); }
    },
    barra: {
      html: function(){
        const M = window._tbMural, vale = function(id){ return M.vale(id); };
        return '<div class="nvt-mb"><div class="nvt-mb-top"><span class="nvt-mb-lg">Ubique</span><div class="nvt-mb-tr"><div class="nvt-mb-fi">'
          + CURTOS.filter(function(x){ return vale(x[0]) && (x[0] !== 'navConcursos' || M.lojaNaFrente()); }).concat(M.lojaNaFrente() ? [] : [['navConcursos', 'Loja']]).map(function(x){ return '<span data-l="' + x[0] + '"' + (x[0] === 'navInicio' ? ' class="on"' : '') + '>' + x[1] + '</span>'; }).join('') + '</div></div>'
          + '<span class="nvt-mb-ib" data-alvo="seta"><svg viewBox="0 0 24 24"><path d="M9.5 6l6 6-6 6"/></svg></span><span class="nvt-mb-ib qd" data-alvo="quatro">' + QUADRADINHOS + '</span><span class="nvt-mb-av">A</span></div>'
          + '<div class="nvt-mb-pg on" data-p="1"><span class="nvt-k">Início</span><h4>Bom dia, Ana.</h4><div class="nvt-mb-ln"><div><b>Continue de onde parou</b><u></u><u style="width:62%"></u></div><div><b>Hoje</b><u></u><u style="width:48%"></u></div></div><div class="nvt-mb-ln" style="margin-top:1.8cqw;grid-template-columns:1fr 1.5fr"><div><b>Estatísticas</b><u></u><u style="width:56%"></u></div><div><b>Esta semana</b><u></u><u style="width:70%"></u></div></div></div>'
          + '<div class="nvt-mb-pg" data-p="2"><span class="nvt-k">12 para revisar hoje</span><h4>Flashcards</h4><div class="nvt-mb-fc"><span class="nvt-k">Política Internacional</span><p>Que princípio da Convenção do Clima separa as obrigações dos países?</p><span class="nvt-bt">Mostrar a resposta</span></div></div>'
          + '<div class="nvt-mb-mu"><div class="nvt-mb-co"><div class="nvt-mb-in"><div class="nvt-mb-bl' + (M.lojaNaFrente() ? '' : ' fim') + '">'
          + M.grupos().map(function(g){ const ids = g[2].filter(vale); return ids.length ? '<div class="nvt-mb-g g-' + g[0] + '" style="--n:' + ids.length + '"><small>' + g[1] + '</small>' + ids.map(function(id){ return '<div class="nvt-mb-c" data-alvo="' + id + '"><svg viewBox="0 0 24 24"><path d="' + M.paginas[id].d + '"/></svg>' + M.paginas[id].n + (id === 'navFlashcards' ? '<i>12</i>' : '') + '</div>'; }).join('') + '</div>' : ''; }).join('')
          + '</div><div class="nvt-mb-pe"></div></div></div></div></div>';
      },
      passos: 5,
      roteiro: [
        function(e){ aponta(e, ''); return leg(e, 1, 'A barra do alto tem uma ordem nova: as páginas principais vêm primeiro.', 2600); },
        function(e, c){ return ir(e, c, 'seta'); },
        function(e, c){ return clicar(c, function(){ $('[data-alvo="seta"]', e).classList.add('on'); trilhoVai(e); leg(e, 2, 'Ela rola para o lado: com as setas no computador, com o dedo no tablet.', 0); }); },
        function(){ return dorme(2600); },
        function(e, c){ $('[data-alvo="seta"]', e).classList.remove('on'); return ir(e, c, 'quatro'); },
        function(e, c){ return clicar(c, function(){ $('[data-alvo="quatro"]', e).classList.add('on'); $('.nvt-mb-mu', e).classList.add('on'); leg(e, 3, 'Os quatro quadradinhos abrem todas as páginas, separadas em grupos.', 0); }); },
        function(){ return dorme(3000); },
        async function(e, c){
          leg(e, 4, 'Passe o mouse em uma página para saber o que há nela.', 0);
          for(const id of ['navBiblioteca', 'navPerformance', 'navForum']){ await ir(e, c, id, 800); aponta(e, id); await dorme(1500); }
        },
        function(e, c){ return ir(e, c, 'navFlashcards', 800); },
        function(e){ aponta(e, 'navFlashcards'); return leg(e, 5, 'O número avisa quantos flashcards vencem hoje. Um clique, e você já está lá.', 1900); },
        function(e, c){ return clicar(c, function(){
          $('.nvt-mb-mu', e).classList.remove('on'); $('[data-alvo="quatro"]', e).classList.remove('on');
          $$('.nvt-mb-pg', e).forEach(function(p){ p.classList.toggle('on', p.getAttribute('data-p') === '2'); });
          trilhoVai(e, 'navFlashcards');
          c.style.left = '88%'; c.style.top = '84%';
        }); },
        function(){ return dorme(3400); }
      ],
      fim: function(e){ aponta(e, ''); $('[data-alvo="quatro"]', e).classList.add('on'); $('.nvt-mb-mu', e).classList.add('on'); }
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
