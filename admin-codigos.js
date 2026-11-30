/* Falcon · Admin · Códigos especiais (SQL 183), 30/11/2026. Maquete aprovada pelo dono (pedido do Marcílio).
   Comercial › Catálogo › Códigos: a lista (com usos e validade), os modelos prontos, a ficha do código (efeitos que
   se somam, regras, dono, link e QR code, prévia do que o aluno vê) e a estatística de cada código (do clique no
   link até a compra; ao vivo minuto a minuto; teste de oferta lado a lado; quem usou).
   Grava direto em vendas.codigos (regra: área Comercial); os números vêm de vendas.adm_codigos_numeros e
   vendas.adm_codigo_estatistica. O resgate é só no servidor (aluno.resgatar_codigo).
   Script comum (sem módulo), carregado no fim do admin.html. Expõe window.CodigosAdmin.abrir(el). */
(function(){
  'use strict';

  var CSS = [
    '.cx{color:var(--text);font-family:var(--sans);font-weight:300;min-width:0}',
    '.cx *,.cx *::before,.cx *::after{box-sizing:border-box}',
    '.cx p{margin:0}',
    '.cx svg{stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}',
    '.cx .cx-intro{font-weight:200;font-size:.86rem;line-height:1.7;color:var(--text-dim);max-width:820px;margin:-.4rem 0 1.2rem}',
    '.cx .cx-barra{display:flex;gap:.7rem;align-items:center;flex-wrap:wrap;margin-bottom:.9rem}',
    '.cx .cx-busca{flex:1 1 260px;min-width:0;background:transparent;border:1px solid rgba(200,169,126,.2);border-radius:2px;padding:.6rem .85rem;font-family:var(--sans);font-weight:300;font-size:.88rem;color:var(--text)}',
    '.cx .cx-busca:focus{outline:none;border-color:var(--accent)}',
    '.cx .seg{display:inline-flex;flex-wrap:wrap;padding:3px;gap:2px;border:1px solid var(--accent-border-soft);border-radius:var(--radius);background:var(--bg-elev)}',
    '.cx .seg-btn.is-active{background:var(--accent);color:var(--bg)}',
    '.cx .seg-btn:hover:not(.is-active){color:var(--accent)}',
    '.cx table.cx-tab{width:100%;border-collapse:collapse}',
    '.cx .cx-tab th,.cx .cx-tab td{padding:.7rem .85rem;text-align:left;border-bottom:1px solid rgba(200,169,126,.08);font-size:.84rem;vertical-align:top}',
    '.cx .cx-tab th{font-weight:300;font-size:.62rem;letter-spacing:.15em;text-transform:uppercase;color:var(--text-mute);background:rgba(200,169,126,.03);white-space:nowrap}',
    '.cx .cx-tab tbody tr{cursor:pointer}',
    '.cx .cx-tab tbody tr:hover{background:rgba(200,169,126,.025)}',
    '.cx .cx-tab tr.is-off{opacity:.55}',
    '.cx .cx-tab-rolo{overflow-x:auto}',
    '.cx .cp-desc{display:block;font-size:.74rem;color:var(--text-mute);margin-top:.15rem;line-height:1.45}',
    '.cx .cx-chip{display:inline-block;margin:0 .3rem .3rem 0;padding:.18rem .5rem;border:1px solid var(--accent-border-soft);border-radius:2px;font-size:.7rem;color:var(--text-dim);background:var(--accent-xlo);line-height:1.4}',
    '.cx .cx-chip.is-forte{color:var(--accent);border-color:var(--accent-border)}',
    '.cx .cx-chip.is-a{color:#6b8ec5;border-color:rgba(107,142,197,.35)}',
    '.cx .cx-chip.is-b{color:var(--amber);border-color:rgba(209,154,82,.35)}',
    '.cx .cx-st{display:block;font-family:var(--mono);font-size:.62rem;letter-spacing:.1em;text-transform:uppercase;margin-bottom:.15rem}',
    '.cx .cx-st.ativo{color:#7ea875}.cx .cx-st.agendado{color:#6b8ec5}.cx .cx-st.rascunho,.cx .cx-st.encerrado{color:#8a8577}.cx .cx-st.pausado,.cx .cx-st.esgotado{color:#c77272}',
    '.cx .cx-quando{font-size:.74rem;color:var(--text-mute);white-space:nowrap}',
    '.cx .cx-usos{font-family:var(--mono);font-size:.8rem;white-space:nowrap}',
    '.cx .cx-usos-bar{display:block;width:80px;height:4px;border-radius:2px;background:var(--accent-xlo);margin-top:.35rem;overflow:hidden}',
    '.cx .cx-usos-bar span{display:block;height:100%;background:var(--accent)}',
    '.cx .cx-acoes{white-space:nowrap;text-align:right}',
    '.cx .cx-acao{background:transparent;border:1px solid rgba(200,169,126,.15);color:var(--text-dim);padding:.3rem .6rem;margin-left:.2rem;font-family:var(--sans);font-weight:300;font-size:.7rem;border-radius:2px;cursor:pointer}',
    '.cx .cx-acao:hover{border-color:var(--accent);color:var(--accent)}',
    '.cx .cx-acao.is-verde{color:#7ea875;border-color:rgba(126,168,117,.25)}',
    '.cx .cx-acao.is-perigo:hover{color:#c77272;border-color:rgba(199,114,114,.4)}',
    '.cx .cx-vazio{text-align:center;padding:2.6rem 1.5rem;border:1px dashed var(--accent-border-soft);border-radius:var(--radius-lg);color:var(--text-dim);font-size:.88rem;line-height:1.7}',
    '.cx .cx-vazio b{display:block;font-family:var(--serif);font-weight:400;font-size:1.2rem;color:var(--text);margin-bottom:.3rem}',
    '.cx .cx-titulo{display:flex;align-items:baseline;gap:.8rem;flex-wrap:wrap;margin-bottom:1rem}',
    '.cx .cx-titulo h3{font-family:var(--serif);font-weight:300;font-size:1.7rem;margin:0;color:var(--text)}',
    '.cx .cx-titulo .cx-sub{font-size:.8rem;color:var(--text-mute)}',
    '.cx .cx-voltar{background:none;border:0;color:var(--accent);cursor:pointer;font-family:var(--sans);font-size:.7rem;letter-spacing:.14em;text-transform:uppercase;padding:0;margin-bottom:.8rem}',
    // modelos
    '.cx .cx-modelos{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:.7rem}',
    '.cx .cx-modelo{display:flex;flex-direction:column;gap:.35rem;text-align:left;padding:1rem;border:1px solid var(--accent-border-soft);border-radius:var(--radius-lg);background:var(--bg-elev);color:var(--text);cursor:pointer;font-family:var(--sans);font-weight:300}',
    '.cx .cx-modelo:hover:not(:disabled){border-color:var(--accent)}',
    '.cx .cx-modelo:disabled{opacity:.5;cursor:not-allowed}',
    '.cx .cx-modelo-ic{width:32px;height:32px;border-radius:var(--radius);display:grid;place-items:center;background:var(--accent-xlo);color:var(--accent)}',
    '.cx .cx-modelo-ic svg{width:17px;height:17px}',
    '.cx .cx-modelo-t{font-family:var(--serif);font-weight:400;font-size:1.05rem}',
    '.cx .cx-modelo-d{font-size:.78rem;line-height:1.55;color:var(--text-dim)}',
    // ficha
    '.cx .cx-form{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:1.4rem;align-items:start}',
    '.cx .cx-caixa{border:1px solid var(--accent-border-soft);border-radius:var(--radius-lg);padding:1.1rem 1.15rem;margin-bottom:1rem;background:var(--bg-elev)}',
    '.cx .cx-caixa-t{font-family:var(--sans);font-weight:300;font-size:.62rem;letter-spacing:.22em;text-transform:uppercase;color:var(--accent);margin-bottom:.8rem}',
    '.cx .cx-linha{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.8rem}',
    '.cx .field{margin-bottom:.9rem}',
    '.cx .field-help{display:block;font-size:.72rem;line-height:1.5;color:var(--text-mute);margin-top:.35rem}',
    '.cx .cx-input-cod{font-family:var(--mono) !important;letter-spacing:.06em;text-transform:uppercase}',
    '.cx .cx-efeito{border:1px solid var(--accent-border-soft);border-radius:var(--radius);margin-bottom:.55rem;background:var(--bg-card)}',
    '.cx .cx-efeito.is-on{border-color:var(--accent-border)}',
    '.cx .cx-efeito-topo{display:flex;align-items:center;gap:.7rem;padding:.65rem .8rem;flex-wrap:wrap}',
    '.cx .cx-efeito-topo small{margin-left:auto;font-size:.72rem;color:var(--text-mute)}',
    '.cx .cx-efeito-corpo{display:none;padding:.2rem .8rem .8rem}',
    '.cx .cx-efeito.is-on .cx-efeito-corpo{display:block}',
    '.cx .cx-un-topo{display:flex;gap:.5rem;flex-wrap:wrap;align-items:flex-end;margin-bottom:.5rem}',
    '.cx .cx-un-topo .field{margin:0;flex:1 1 200px}',
    '.cx .cx-un-lista{max-height:300px;overflow-y:auto;border:1px solid var(--accent-border-soft);border-radius:var(--radius);padding:.3rem;display:flex;flex-direction:column}',
    '.cx .cx-un-lista .check{width:100%}',
    '.cx .cx-un-num{font-family:var(--mono);font-size:.7rem;color:var(--text-mute);margin-right:.45rem}',
    '.cx .cx-un-rasc{font-family:var(--mono);font-size:.58rem;letter-spacing:.1em;text-transform:uppercase;color:var(--amber);margin-left:.4rem}',
    '.cx .cx-un-grupo{font-size:.62rem;letter-spacing:.16em;text-transform:uppercase;color:var(--text-mute);padding:.55rem .55rem .2rem}',
    '.cx .cx-escolhidas{margin-top:.55rem}',
    '.cx .cx-escolhidas .cx-chip button{background:none;border:0;color:inherit;cursor:pointer;margin-left:.3rem;padding:0;font-size:.8rem;line-height:1}',
    '.cx .cx-mats{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:.1rem;max-height:220px;overflow-y:auto;border:1px solid var(--accent-border-soft);border-radius:var(--radius);padding:.3rem}',
    '.cx .cx-var-abas{display:flex;gap:.4rem;margin-bottom:.7rem;flex-wrap:wrap}',
    '.cx .cx-lado{position:sticky;top:1rem}',
    '.cx .cx-link{display:flex;align-items:center;gap:.5rem;padding:.55rem .7rem;border:1px solid var(--accent-border-soft);border-radius:var(--radius);background:var(--accent-xlo);font-family:var(--mono);font-size:.72rem;color:var(--accent);word-break:break-all}',
    '.cx .cx-link button{margin-left:auto;flex:none}',
    '.cx .cx-qr{display:flex;align-items:center;gap:.9rem;margin-top:.8rem}',
    '.cx .cx-qr-img{width:118px;height:118px;flex:none;border:1px solid var(--accent-border-soft);border-radius:var(--radius);background:#fff;display:grid;place-items:center;overflow:hidden}',
    '.cx .cx-qr-img svg{width:100%;height:100%;stroke:none}',
    '.cx .cx-qr p{font-size:.74rem;line-height:1.55;color:var(--text-dim)}',
    '.cx .cx-qr-bts{display:flex;gap:.35rem;margin-top:.45rem;flex-wrap:wrap}',
    '.cx .cx-previa{border:1px solid var(--accent-border);border-radius:var(--radius-lg);background:var(--bg-card);padding:1.2rem 1.1rem;text-align:center;display:flex;flex-direction:column;align-items:center;gap:.5rem}',
    '.cx .cx-previa-marca{font-family:var(--serif);font-size:.95rem;letter-spacing:.32em;text-transform:uppercase;color:var(--accent)}',
    '.cx .cx-previa h4{font-family:var(--serif);font-weight:300;font-size:1.45rem;line-height:1.15;margin:0;color:var(--text)}',
    '.cx .cx-previa h4 em{color:var(--accent);font-style:italic}',
    '.cx .cx-ganhos{list-style:none;display:flex;flex-direction:column;gap:.4rem;width:100%;margin:.2rem 0;padding:0;text-align:left}',
    '.cx .cx-ganhos li{display:flex;gap:.55rem;align-items:flex-start;font-size:.82rem;line-height:1.5;padding:.5rem .65rem;border:1px solid var(--accent-border-soft);border-radius:var(--radius);background:var(--accent-xlo)}',
    '.cx .cx-ganhos svg{width:14px;height:14px;margin-top:.2rem;color:var(--accent)}',
    '.cx .cx-ganhos small{display:block;font-size:.7rem;color:var(--text-mute)}',
    '.cx .cx-previa-pe{font-size:.68rem;color:var(--text-mute)}',
    '.cx .cx-rodape{display:flex;gap:.6rem;flex-wrap:wrap;justify-content:flex-end;padding-top:1rem;border-top:1px solid var(--accent-border-soft);margin-top:.4rem}',
    '.cx .cx-erro{color:#c77272;font-size:.8rem;line-height:1.5;margin-top:.5rem}',
    // estatística
    '.cx .cx-kpis{display:flex;gap:.7rem;flex-wrap:wrap;margin-bottom:1rem}',
    '.cx .af-kpi-s{font-size:.68rem;color:var(--text-mute)}',
    '.cx .af-kpi.ouro .af-kpi-v{color:var(--accent)}',
    '.cx .cx-funil{display:flex;flex-direction:column;gap:.45rem}',
    '.cx .cx-funil-l{display:grid;grid-template-columns:170px minmax(0,1fr) 120px;gap:.8rem;align-items:center;font-size:.82rem}',
    '.cx .cx-funil-n{color:var(--text-dim)}',
    '.cx .cx-funil-b{height:12px;border-radius:6px;background:var(--accent-xlo);overflow:hidden}',
    '.cx .cx-funil-b span{display:block;height:100%;border-radius:6px;background:var(--accent)}',
    '.cx .cx-funil-v{font-family:var(--mono);font-size:.78rem;text-align:right;white-space:nowrap}',
    '.cx .cx-funil-v em{font-style:normal;color:var(--text-mute);font-size:.7rem;margin-left:.3rem}',
    '.cx .cx-graf svg{width:100%;height:auto;display:block;stroke-width:1.5}',
    '.cx .cx-graf .eixo{font-family:var(--mono);font-size:9px;fill:var(--text-mute);stroke:none}',
    '.cx .cx-leg{display:flex;gap:1rem;flex-wrap:wrap;font-size:.74rem;color:var(--text-dim);margin-top:.5rem}',
    '.cx .cx-leg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:.35rem;vertical-align:-1px}',
    '.cx .cx-dupla{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:1rem}',
    '.cx .cx-vivo{display:flex;align-items:center;gap:1.4rem;flex-wrap:wrap}',
    '.cx .cx-vivo-n{font-family:var(--serif);font-size:3.2rem;line-height:1;color:var(--accent);font-variant-numeric:tabular-nums}',
    '.cx .cx-vivo-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#c77272;margin-right:.4rem;animation:cxpulsa 1.4s ease-in-out infinite}',
    '@keyframes cxpulsa{0%,100%{opacity:1}50%{opacity:.25}}',
    '.cx .cx-ab{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}',
    '.cx .cx-ab-col{border:1px solid var(--accent-border-soft);border-radius:var(--radius-lg);background:var(--bg-card);padding:1rem 1.1rem;display:flex;flex-direction:column;gap:.6rem}',
    '.cx .cx-ab-col.is-lider{border-color:var(--green-border)}',
    '.cx .cx-ab-t{font-family:var(--serif);font-size:1.1rem}',
    '.cx .cx-ab-conv{font-family:var(--serif);font-size:2.2rem;line-height:1}',
    '.cx .cx-ab-col.is-lider .cx-ab-conv{color:var(--green)}',
    '.cx .cx-ab-mini{display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem}',
    '.cx .cx-ab-mini div{display:flex;flex-direction:column;font-size:.62rem;letter-spacing:.06em;text-transform:uppercase;color:var(--text-mute)}',
    '.cx .cx-ab-mini b{font-family:var(--mono);font-size:.9rem;font-weight:500;color:var(--text);letter-spacing:0;text-transform:none}',
    '.cx .cx-sim{color:var(--green)}.cx .cx-nao{color:var(--text-mute)}',
    '@media (max-width:1000px){.cx .cx-form,.cx .cx-dupla{grid-template-columns:minmax(0,1fr)}.cx .cx-lado{position:static}}',
    '@media (max-width:640px){.cx .cx-linha,.cx .cx-ab{grid-template-columns:minmax(0,1fr)}.cx .cx-funil-l{grid-template-columns:110px minmax(0,1fr) 90px;gap:.5rem;font-size:.74rem}}'
  ].join('\n');

  var IC = {
    livro: '<svg viewBox="0 0 24 24"><path d="M2 4h7a3 3 0 013 3v13a2 2 0 00-2-2H2z"/><path d="M22 4h-7a3 3 0 00-3 3v13a2 2 0 012-2h8z"/></svg>',
    presente: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v9H5v-9"/><path d="M7.5 8a2.5 2.5 0 010-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 010 5"/></svg>',
    prof: '<svg viewBox="0 0 24 24"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>',
    qr: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v1M14 20h1M17 17h4v4h-4"/></svg>',
    ab: '<svg viewBox="0 0 24 24"><path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>',
    volta: '<svg viewBox="0 0 24 24"><polyline points="1 4 1 10 7 10"/><path d="M3.5 15a9 9 0 102.1-9.4L1 10"/></svg>',
    convite: '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>',
    afiliado: '<svg viewBox="0 0 24 24"><path d="M10 13a5 5 0 007.5.5l3-3a5 5 0 00-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 00-7.5-.5l-3 3a5 5 0 007 7l1.7-1.7"/></svg>',
    zero: '<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    ok: '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>'
  };
  var CHECK_SVG = '<span class="check-box"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></span>';

  // Modelos prontos: só preenchem a ficha; tudo pode ser mudado depois.
  var MODELOS = [
    { id: 'degustacao', ic: 'livro', t: 'Degustação 5 unidades', d: 'As 5 primeiras unidades de uma matéria (ou as que você escolher) por 30 dias.',
      f: { efeitos: { unidades: true }, primeiras: 5, duracao_tipo: 'dias', duracao_valor: 30 } },
    { id: 'presente', ic: 'presente', t: 'Presente 5 Falcoins', d: '5 Falcoins na carteira de quem resgata. Para agradecer, premiar, animar.',
      f: { efeitos: { falcoins: 5 }, duracao_tipo: 'sempre' } },
    { id: 'professor', ic: 'prof', t: 'Cortesia de professor 30 dias', d: 'A matéria do professor inteira por 30 dias para a turma dele.',
      f: { efeitos: { materia: true }, duracao_tipo: 'dias', duracao_valor: 30, dono_tipo: 'professor' } },
    { id: 'aovivo', ic: 'qr', t: 'QR da aula ao vivo', d: 'Uma unidade especial por 48 horas. O QR vai no slide; o contador sobe durante a aula.',
      f: { efeitos: { unidades: true }, duracao_tipo: 'horas', duracao_valor: 48 } },
    { id: 'teste', ic: 'ab', t: 'Teste de oferta', d: 'Dois presentes diferentes, sorteados ou à escolha, para ver qual leva mais gente a comprar.',
      f: { teste: true, modo: 'sorteio', duracao_tipo: 'dias', duracao_valor: 30 } },
    { id: 'volta', ic: 'volta', t: 'Resgate de quem sumiu', d: '7 dias de uma matéria à escolha para quem já tinha conta e parou de estudar.',
      f: { efeitos: { materiaEscolha: true }, duracao_tipo: 'dias', duracao_valor: 7, publico: 'existentes' } },
    { id: 'afiliado', ic: 'afiliado', t: 'Afiliado', d: 'Código com desconto e presente, ligado a um afiliado. O desconto usa um cupom de Cupons.',
      f: { efeitos: { desconto: true, unidades: true }, duracao_tipo: 'dias', duracao_valor: 30, dono_tipo: 'afiliado' } },
    { id: 'convite', ic: 'convite', t: 'Convite de aluno', d: 'Cada aluno ganha o próprio código. Quem entra ganha o presente; quem convidou ganha Falcoins.',
      f: { efeitos: { falcoins: 5 }, duracao_tipo: 'sempre', publico: 'novas', premios: { conta: 10, compra: 30, limite: 10 } } }
  ];
  var MODELO_NOME = { livre: 'Do zero' };
  MODELOS.forEach(function(m){ MODELO_NOME[m.id] = m.t; });

  var S = { el: null, vista: 'lista', lista: [], numeros: {}, filtro: 'todos', busca: '', cat: null, catP: null, cupons: [],
            f: null, erro: '', salvando: false, est: null, estId: null, timer: null, carregando: false };

  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function sb(){ return window._sb; }
  function toast(m, t){ try{ if(window.ueToast) window.ueToast(m, t || 'success'); }catch(_){ } }
  function num(n){ return Number(n || 0).toLocaleString('pt-BR'); }
  function brl(v){ return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
  function pct(a, b){ return b ? (a / b * 100).toFixed(1).replace('.', ',') + '%' : '—'; }
  function dataBR(iso){ var d = new Date(iso); return isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
  function dataHoraBR(iso){ var d = new Date(iso); return isNaN(d.getTime()) ? '' : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }); }
  function paraLocal(iso){ if(!iso) return ''; var d = new Date(iso); if(isNaN(d.getTime())) return ''; var z = function(n){ return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes()); }
  function deLocal(v){ if(!v) return null; var d = new Date(v); return isNaN(d.getTime()) ? null : d.toISOString(); }
  function linkDe(c){ return location.origin + '/#/c/' + encodeURIComponent(c || ''); }

  // ── catálogo: matérias e unidades (paginado: o Supabase devolve no máximo 1000 linhas por pedido) ──
  function todas(tabela, colunas, ordem){
    var out = [];
    function pagina(i){
      var q = sb().schema('conteudo').from(tabela).select(colunas).range(i, i + 999);
      (ordem || []).forEach(function(o){ q = q.order(o); });
      return q.then(function(r){
        if(r.error) throw r.error;
        out = out.concat(r.data || []);
        return (r.data || []).length === 1000 ? pagina(i + 1000) : out;
      });
    }
    return pagina(0);
  }
  function carregarCatalogo(){
    if(S.catP) return S.catP;
    S.catP = Promise.all([
      todas('subjects', 'id,subject,sigla,position,status', ['position', 'id']),
      todas('modules', 'id,subject_id,position', ['position', 'id']),
      todas('course_chapters', 'id,module_id,position', ['position', 'id']),
      todas('units', 'id,title,number,module_id,course_chapter_id,position,status', ['position', 'id']),
      sb().schema('catalogo').from('products').select('subject_id,kind,active').then(function(r){ return r.data || []; }),
      sb().schema('catalogo').from('coupons').select('id,code,description,discount_type,discount_value,active').order('id', { ascending: false }).then(function(r){ return r.data || []; })
    ]).then(function(rs){
      var subs = rs[0], mods = rs[1], chs = rs[2], uns = rs[3], prods = rs[4];
      var modBy = {}, chBy = {};
      mods.forEach(function(m){ modBy[m.id] = m; });
      chs.forEach(function(c){ chBy[c.id] = c; });
      var porMat = {};
      uns.forEach(function(u){
        var ch = u.course_chapter_id != null ? chBy[u.course_chapter_id] : null;
        var m = ch ? modBy[ch.module_id] : (u.module_id != null ? modBy[u.module_id] : null);
        if(!m || m.subject_id == null) return;
        u._mat = m.subject_id;
        u._ord = [m.position != null ? m.position : 1e6, m.id, ch ? (ch.position != null ? ch.position : 1e6) : -1, ch ? ch.id : -1, u.position != null ? u.position : 1e6, u.id];
        (porMat[m.subject_id] = porMat[m.subject_id] || []).push(u);
      });
      Object.keys(porMat).forEach(function(k){
        porMat[k].sort(function(a, b){ for(var i = 0; i < 6; i++){ if(a._ord[i] !== b._ord[i]) return a._ord[i] - b._ord[i]; } return 0; });
      });
      var curso = {}, banco = {};
      prods.forEach(function(p){ if(p.subject_id == null) return; if(p.kind === 'question_bank') banco[p.subject_id] = true; else if(p.kind !== 'ubitokens') curso[p.subject_id] = true; });
      var unById = {};
      uns.forEach(function(u){ unById[u.id] = u; });
      S.cupons = rs[5];
      S.cat = {
        materias: subs.filter(function(s){ return porMat[s.id] || curso[s.id] || banco[s.id]; }),
        nomeMat: subs.reduce(function(o, s){ o[s.id] = s.subject; return o; }, {}),
        porMat: porMat, unById: unById, curso: curso, banco: banco
      };
      return S.cat;
    });
    S.catP.catch(function(e){ S.catP = null; console.warn('[códigos catálogo]', e); });
    return S.catP;
  }

  // ── lista ──
  function carregarLista(){
    S.carregando = true;
    return Promise.all([
      sb().schema('vendas').from('codigos').select('*').order('criado_em', { ascending: false }),
      sb().schema('vendas').rpc('adm_codigos_numeros')
    ]).then(function(rs){
      S.carregando = false;
      if(rs[0].error){ S.erroLista = /does not exist|não existe|relation/i.test(rs[0].error.message || '') ? 'A tabela dos códigos ainda não existe: rode o SQL 183 no Supabase.' : rs[0].error.message; S.lista = []; }
      else { S.erroLista = ''; S.lista = rs[0].data || []; }
      S.numeros = (!rs[1].error && rs[1].data) || {};
      var cnt = document.getElementById('count-codigos'); if(cnt) cnt.textContent = S.lista.length || '';
    }, function(e){ S.carregando = false; S.erroLista = String(e && e.message || e); });
  }
  function estado(c){
    var n = (S.numeros[String(c.id)] || {}).usos || 0, agora = Date.now();
    if(c.status === 'rascunho') return 'rascunho';
    if(c.status === 'pausado') return 'pausado';
    if(c.termina_em && new Date(c.termina_em).getTime() <= agora) return 'encerrado';
    if(c.duracao_tipo === 'data' && c.duracao_ate && new Date(c.duracao_ate).getTime() <= agora) return 'encerrado';
    if(c.limite_total && n >= c.limite_total) return 'esgotado';
    if(c.comeca_em && new Date(c.comeca_em).getTime() > agora) return 'agendado';
    return 'ativo';
  }
  function duracaoTxt(c){
    if(c.duracao_tipo === 'dias') return c.duracao_valor + (c.duracao_valor === 1 ? ' dia' : ' dias');
    if(c.duracao_tipo === 'horas') return c.duracao_valor + (c.duracao_valor === 1 ? ' hora' : ' horas');
    if(c.duracao_tipo === 'data') return 'até ' + dataBR(c.duracao_ate);
    return 'para sempre';
  }
  // frases curtas dos efeitos (lista e prévia)
  function frases(efeitos){
    var cat = S.cat || { nomeMat: {}, unById: {} };
    var out = [];
    (efeitos || []).forEach(function(e){
      if(e.tipo === 'unidades'){
        var ids = e.unidades || []; if(!ids.length) return;
        var mats = {}; ids.forEach(function(id){ var u = cat.unById[id]; if(u) mats[u._mat] = 1; });
        var ks = Object.keys(mats);
        out.push(ids.length === 1 ? 'Unidade: ' + ((cat.unById[ids[0]] || {}).title || ('#' + ids[0]))
          : ids.length + ' unidades' + (ks.length === 1 && cat.nomeMat[ks[0]] ? ' de ' + cat.nomeMat[ks[0]] : ' escolhidas'));
      } else if(e.tipo === 'materia'){
        out.push(e.materia != null ? (cat.nomeMat[e.materia] || 'Matéria ' + e.materia) + ' inteira' : 'Uma matéria inteira, à escolha');
      } else if(e.tipo === 'banco'){
        out.push(e.todas ? 'Banco de questões de todas as matérias' : ((e.materias || []).length === 1 ? 'Banco de questões de ' + (cat.nomeMat[e.materias[0]] || '') : 'Banco de questões de ' + (e.materias || []).length + ' matérias'));
      } else if(e.tipo === 'falcoins'){
        out.push(e.quantidade + (Number(e.quantidade) === 1 ? ' Falcoin' : ' Falcoins'));
      } else if(e.tipo === 'desconto'){
        var cp = (S.cupons || []).find(function(x){ return String(x.id) === String(e.cupom_id); });
        out.push(cp ? (cp.discount_type === 'percent' ? Number(cp.discount_value).toLocaleString('pt-BR') + '% de desconto' : brl(cp.discount_value) + ' de desconto') + ' (' + cp.code + ')' : 'Desconto (cupom)');
      }
    });
    return out;
  }
  function htmlLista(){
    var lin = S.lista.filter(function(c){
      var st = estado(c), teste = (c.variantes || []).length > 1;
      if(S.filtro === 'ativos' && !(st === 'ativo' || st === 'agendado')) return false;
      if(S.filtro === 'rascunhos' && st !== 'rascunho') return false;
      if(S.filtro === 'testes' && !teste) return false;
      if(S.filtro === 'encerrados' && !(st === 'encerrado' || st === 'esgotado' || st === 'pausado')) return false;
      if(S.busca && (c.codigo + ' ' + (c.descricao || '') + ' ' + (c.dono_nome || '') + ' ' + (MODELO_NOME[c.modelo] || '')).toLowerCase().indexOf(S.busca) < 0) return false;
      return true;
    });
    var FILTROS = [['todos', 'Todos'], ['ativos', 'Ativos'], ['rascunhos', 'Rascunhos'], ['testes', 'Testes'], ['encerrados', 'Encerrados']];
    var h = '<p class="cx-intro">Cada código libera uma ou mais coisas (unidades, uma matéria por um tempo, o banco de questões, Falcoins, desconto) e tem as suas regras e a sua estatística. O aluno resgata pelo link (ou QR) ou digitando em Minha conta › Códigos. Clique numa linha para ver os números.</p>'
      + '<div class="cx-barra"><input class="cx-busca" type="text" placeholder="buscar por código, descrição ou dono…" value="' + esc(S.busca) + '" data-cx-busca>'
      + '<div class="seg">' + FILTROS.map(function(f){ return '<button type="button" class="seg-btn' + (S.filtro === f[0] ? ' is-active' : '') + '" data-cx-filtro="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>'
      + '<button class="btn" type="button" data-cx-novo style="margin-left:auto">+ Novo código</button></div>';
    if(S.erroLista) return h + '<div class="cx-vazio"><b>Não consegui ler os códigos</b>' + esc(S.erroLista) + '</div>';
    if(S.carregando && !S.lista.length) return h + '<div class="loading">Carregando</div>';
    if(!S.lista.length) return h + '<div class="cx-vazio"><b>Nenhum código ainda</b>Clique em "Novo código" e comece por um dos modelos prontos.</div>';
    if(!lin.length) return h + '<div class="cx-vazio">Nenhum código com esse filtro.</div>';
    return h + '<div class="cx-tab-rolo"><table class="cx-tab"><thead><tr><th>Código</th><th>Modelo</th><th>O que libera</th><th>Usos</th><th>Validade</th><th>Dono</th><th></th></tr></thead><tbody>'
      + lin.map(function(c){
        var st = estado(c), nn = S.numeros[String(c.id)] || {}, usos = nn.usos || 0;
        var vs = c.variantes || [];
        var chips = vs.length > 1
          ? vs.map(function(v, i){ return '<span class="cx-chip ' + (i ? 'is-b' : 'is-a') + '">' + (i ? 'B' : 'A') + ': ' + esc(frases(v.efeitos).join(' + ') || '—') + '</span>'; }).join('')
          : frases((vs[0] || {}).efeitos).map(function(t){ return '<span class="cx-chip is-forte">' + esc(t) + '</span>'; }).join('');
        chips += '<span class="cx-chip">' + esc(duracaoTxt(c)) + '</span>';
        if(c.modelo === 'convite') chips += '<span class="cx-chip">quem convida: ' + num(c.premio_conta || 0) + ' + ' + num(c.premio_compra || 0) + ' Falcoins</span>'
          + (nn.convites != null ? '<span class="cx-chip">' + num(nn.convites) + (nn.convites === 1 ? ' aluno com código' : ' alunos com código') + '</span>' : '');
        var quando = st === 'agendado' ? 'começa ' + dataBR(c.comeca_em) : (c.termina_em ? (st === 'encerrado' ? 'encerrou ' : 'até ') + dataBR(c.termina_em) : 'sem validade');
        return '<tr data-cx-linha="' + c.id + '"' + (st === 'encerrado' || st === 'esgotado' ? ' class="is-off"' : '') + '>'
          + '<td><span class="cp-code">' + esc(c.codigo) + '</span>' + (c.descricao ? '<span class="cp-desc">' + esc(c.descricao) + '</span>' : '') + '</td>'
          + '<td style="white-space:nowrap">' + esc(MODELO_NOME[c.modelo] || c.modelo) + '</td>'
          + '<td style="min-width:220px">' + chips + '</td>'
          + '<td><span class="cx-usos">' + num(usos) + (c.limite_total ? ' / ' + num(c.limite_total) : '') + '</span>'
          + (c.limite_total ? '<span class="cx-usos-bar"><span style="width:' + Math.min(100, usos / c.limite_total * 100) + '%"></span></span>' : '')
          + '<span class="cp-desc">' + num(nn.cliques || 0) + ' abriram o link</span></td>'
          + '<td><span class="cx-st ' + st + '">' + st + '</span><span class="cx-quando">' + esc(quando) + '</span></td>'
          + '<td style="font-size:.78rem;color:var(--text-dim)">' + esc(({ campanha: 'Campanha', professor: 'Professor', afiliado: 'Afiliado' })[c.dono_tipo] || '') + (c.dono_nome ? '<span class="cp-desc">' + esc(c.dono_nome) + '</span>' : '') + '</td>'
          + '<td class="cx-acoes">'
          + (c.status === 'ativo' ? '<button class="cx-acao is-verde" type="button" data-cx-status="pausado" data-id="' + c.id + '" title="Pausar">ativo</button>'
                                  : '<button class="cx-acao" type="button" data-cx-status="ativo" data-id="' + c.id + '" title="Ativar">' + (c.status === 'rascunho' ? 'ativar' : 'pausado') + '</button>')
          + '<button class="cx-acao" type="button" data-cx-copiar="' + esc(c.codigo) + '" title="Copiar o link">link</button>'
          + '<button class="cx-acao" type="button" data-cx-editar="' + c.id + '">editar</button>'
          + (!usos && c.status !== 'ativo' ? '<button class="cx-acao is-perigo" type="button" data-cx-apagar="' + c.id + '">excluir</button>' : '')
          + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  // ── ficha (novo / editar) ──
  function efVazio(){ return { unidades: { on: false, ids: [], mat: null, busca: '', n: 5 }, materia: { on: false, materia: null, escolha: false, opcoes: [] },
                               banco: { on: false, todas: true, materias: [] }, falcoins: { on: false, quantidade: 5 }, desconto: { on: false, cupom_id: null } }; }
  function fichaNova(modelo){
    var f = { id: null, codigo: '', descricao: '', modelo: modelo ? modelo.id : 'livre', teste: false, modo: 'sorteio', vi: 0,
              variantes: [{ nome: '', ef: efVazio() }], comeca_em: '', termina_em: '', duracao_tipo: 'dias', duracao_valor: 30, duracao_ate: '',
              limite_total: '', publico: 'todas', dono_tipo: 'campanha', dono_nome: '', status: 'rascunho',
              premio_conta: '', premio_compra: '', premio_limite_mes: '', dono_user_id: null, dono_conta: null, dono_email: '' };
    var m = modelo && modelo.f;
    if(m && m.premios){ f.premio_conta = m.premios.conta; f.premio_compra = m.premios.compra; f.premio_limite_mes = m.premios.limite; }
    if(m){
      ['duracao_tipo', 'duracao_valor', 'publico', 'dono_tipo'].forEach(function(k){ if(m[k] !== undefined) f[k] = m[k]; });
      if(m.teste){ f.teste = true; f.modo = m.modo || 'sorteio'; f.variantes = [{ nome: 'A', ef: efVazio() }, { nome: 'B', ef: efVazio() }]; }
      var e = m.efeitos || {}, ef = f.variantes[0].ef;
      if(e.unidades){ ef.unidades.on = true; ef.unidades.n = m.primeiras || 5; }
      if(e.materia) ef.materia.on = true;
      if(e.materiaEscolha){ ef.materia.on = true; ef.materia.escolha = true; }
      if(e.falcoins){ ef.falcoins.on = true; ef.falcoins.quantidade = e.falcoins; }
      if(e.desconto) ef.desconto.on = true;
    }
    return f;
  }
  function fichaDe(c){
    var f = fichaNova(null);
    f.id = c.id; f.codigo = c.codigo; f.descricao = c.descricao || ''; f.modelo = c.modelo || 'livre';
    f.teste = (c.variantes || []).length > 1; f.modo = c.modo_variante || 'sorteio';
    f.variantes = (c.variantes && c.variantes.length ? c.variantes : [{ nome: '', efeitos: [] }]).map(function(v){
      var ef = efVazio();
      (v.efeitos || []).forEach(function(e){
        if(e.tipo === 'unidades'){ ef.unidades.on = true; ef.unidades.ids = (e.unidades || []).map(Number); }
        else if(e.tipo === 'materia'){ ef.materia.on = true; if(e.materia != null) ef.materia.materia = Number(e.materia); else { ef.materia.escolha = true; ef.materia.opcoes = (e.opcoes || []).map(Number); } }
        else if(e.tipo === 'banco'){ ef.banco.on = true; ef.banco.todas = !!e.todas; ef.banco.materias = (e.materias || []).map(Number); }
        else if(e.tipo === 'falcoins'){ ef.falcoins.on = true; ef.falcoins.quantidade = Number(e.quantidade) || 0; }
        else if(e.tipo === 'desconto'){ ef.desconto.on = true; ef.desconto.cupom_id = e.cupom_id != null ? Number(e.cupom_id) : null; }
      });
      return { nome: v.nome || '', ef: ef };
    });
    f.comeca_em = paraLocal(c.comeca_em); f.termina_em = paraLocal(c.termina_em);
    f.duracao_tipo = c.duracao_tipo; f.duracao_valor = c.duracao_valor || 30; f.duracao_ate = paraLocal(c.duracao_ate);
    f.limite_total = c.limite_total || ''; f.publico = c.publico; f.dono_tipo = c.dono_tipo; f.dono_nome = c.dono_nome || ''; f.status = c.status;
    f.premio_conta = c.premio_conta != null ? c.premio_conta : ''; f.premio_compra = c.premio_compra != null ? c.premio_compra : '';
    f.premio_limite_mes = c.premio_limite_mes != null ? c.premio_limite_mes : ''; f.dono_user_id = c.dono_user_id || null;
    return f;
  }
  function efeitosDe(ef){
    var out = [];
    if(ef.unidades.on && ef.unidades.ids.length) out.push({ tipo: 'unidades', unidades: ef.unidades.ids.slice() });
    if(ef.materia.on){
      if(ef.materia.escolha){ if(ef.materia.opcoes.length) out.push({ tipo: 'materia', materia: null, opcoes: ef.materia.opcoes.slice() }); }
      else if(ef.materia.materia != null) out.push({ tipo: 'materia', materia: ef.materia.materia });
    }
    if(ef.banco.on){ if(ef.banco.todas) out.push({ tipo: 'banco', todas: true }); else if(ef.banco.materias.length) out.push({ tipo: 'banco', materias: ef.banco.materias.slice() }); }
    if(ef.falcoins.on && Number(ef.falcoins.quantidade) > 0) out.push({ tipo: 'falcoins', quantidade: Math.floor(Number(ef.falcoins.quantidade)) });
    if(ef.desconto.on && ef.desconto.cupom_id != null) out.push({ tipo: 'desconto', cupom_id: ef.desconto.cupom_id });
    return out;
  }
  function validar(f){
    var cod = String(f.codigo || '').trim().toUpperCase();
    if(!/^[A-Z0-9][A-Z0-9-]{2,39}$/.test(cod)) return 'O código precisa ter de 3 a 40 caracteres: letras, números e hífen (sem espaço nem acento).';
    for(var i = 0; i < f.variantes.length; i++){
      var ef = f.variantes[i].ef, rot = f.teste ? 'O presente ' + (i ? 'B' : 'A') : 'O código';
      if(!efeitosDe(ef).length) return rot + ' ainda não libera nada: ligue pelo menos um efeito e preencha.';
      if(ef.unidades.on && !ef.unidades.ids.length) return rot + ': marque as unidades (ou desligue "Unidades").';
      if(ef.materia.on && ef.materia.escolha && !ef.materia.opcoes.length) return rot + ': marque as matérias que o aluno pode escolher.';
      if(ef.materia.on && !ef.materia.escolha && ef.materia.materia == null) return rot + ': escolha a matéria.';
      if(ef.banco.on && !ef.banco.todas && !ef.banco.materias.length) return rot + ': marque as matérias do banco de questões.';
      if(ef.desconto.on && ef.desconto.cupom_id == null) return rot + ': escolha o cupom do desconto.';
      if(f.teste && f.modo === 'sorteio' && ef.materia.on && ef.materia.escolha) return 'No sorteio o aluno não escolhe nada: troque "matéria à escolha" por uma matéria fixa, ou use "Código com escolha".';
    }
    if((f.duracao_tipo === 'dias' || f.duracao_tipo === 'horas') && !(Number(f.duracao_valor) >= 1)) return 'Diga por quantos ' + f.duracao_tipo + ' vale o que o código libera.';
    if(f.duracao_tipo === 'data'){ var da = deLocal(f.duracao_ate); if(!da) return 'Escolha a data em que o acesso termina.'; if(new Date(da).getTime() <= Date.now()) return 'A data em que o acesso termina já passou.'; }
    if(f.comeca_em && f.termina_em && new Date(deLocal(f.termina_em)) <= new Date(deLocal(f.comeca_em))) return 'O fim da validade do código precisa vir depois do começo.';
    if(f.limite_total !== '' && !(Number(f.limite_total) >= 1)) return 'O limite de usos precisa ser um número a partir de 1 (ou vazio, sem limite).';
    if(f.modelo === 'convite'){
      var pc = Number(f.premio_conta || 0), pp = Number(f.premio_compra || 0), pl = Number(f.premio_limite_mes || 0);
      if(!(pc >= 0 && pc <= 1000) || !(pp >= 0 && pp <= 1000)) return 'Os prêmios de quem convida vão de 0 a 1000 Falcoins.';
      if(!(pl >= 1 && pl <= 1000)) return 'O limite de prêmios por mês vai de 1 a 1000.';
      if(f.teste) return 'O convite de aluno não tem teste de oferta: desligue "Dois presentes".';
    }
    if(f.dono_tipo !== 'campanha' && f.dono_email.trim() && !f.dono_user_id) return 'Clique em "Ligar" para achar a conta do dono pelo e-mail (ou apague o e-mail).';
    return '';
  }
  function linhaDe(f, status){
    return {
      codigo: String(f.codigo).trim().toUpperCase(),
      descricao: f.descricao.trim() || null,
      modelo: f.modelo || 'livre',
      variantes: f.variantes.map(function(v, i){ return { nome: f.teste ? (v.nome.trim() || (i ? 'B' : 'A')) : '', efeitos: efeitosDe(v.ef) }; }),
      modo_variante: f.teste ? f.modo : null,
      comeca_em: deLocal(f.comeca_em), termina_em: deLocal(f.termina_em),
      duracao_tipo: f.duracao_tipo,
      duracao_valor: (f.duracao_tipo === 'dias' || f.duracao_tipo === 'horas') ? Math.floor(Number(f.duracao_valor)) : null,
      duracao_ate: f.duracao_tipo === 'data' ? deLocal(f.duracao_ate) : null,
      limite_total: f.limite_total === '' ? null : Math.floor(Number(f.limite_total)),
      publico: f.modelo === 'convite' ? 'novas' : f.publico, dono_tipo: f.dono_tipo, dono_nome: f.dono_nome.trim() || null,
      dono_user_id: f.dono_tipo === 'campanha' ? null : (f.dono_user_id || null),
      premio_conta: f.modelo === 'convite' ? Math.floor(Number(f.premio_conta) || 0) : null,
      premio_compra: f.modelo === 'convite' ? Math.floor(Number(f.premio_compra) || 0) : null,
      premio_limite_mes: f.modelo === 'convite' ? Math.max(1, Math.floor(Number(f.premio_limite_mes) || 10)) : null,
      status: status
    };
  }
  function salvar(status){
    var f = S.f; if(!f || S.salvando) return;
    S.erro = validar(f);
    if(S.erro){ pintarErro(); return; }
    S.salvando = true; pintarRodape();
    var linha = linhaDe(f, status);
    var q = f.id ? sb().schema('vendas').from('codigos').update(linha).eq('id', f.id).select().single()
                 : sb().schema('vendas').from('codigos').insert(linha).select().single();
    q.then(function(r){
      S.salvando = false;
      if(r.error){
        var m = r.error.message || '';
        S.erro = /codigos_um_convite_ativo/.test(m) ? 'Já existe um convite de aluno ativo. Pause o outro antes de ativar este.'
          : /convite de um aluno/.test(m) ? 'Este código já é o convite de um aluno. Escolha outro.'
          : r.error.code === '23505' || /codigos_codigo_unico|duplicate/i.test(m) ? 'Já existe um código com esse nome. Escolha outro.'
          : /row-level|permission|42501/i.test(m) ? 'Sua conta não tem a área Comercial para criar códigos.'
          : 'Não salvei: ' + m;
        pintarErro(); pintarRodape(); return;
      }
      toast(status === 'ativo' ? 'Código salvo e ativo. O link já funciona.' : 'Código salvo como rascunho.');
      S.f = fichaDe(r.data); S.erro = '';
      carregarLista().then(function(){ pintar(); });
    }, function(e){ S.salvando = false; S.erro = 'Não salvei: ' + (e && e.message || e); pintarErro(); pintarRodape(); });
  }

  function htmlModelos(){
    return '<button class="cx-voltar" type="button" data-cx-voltar>← Códigos</button>'
      + '<div class="cx-titulo"><h3>Novo código</h3><span class="cx-sub">Comece por um modelo pronto. Tudo pode ser mudado na ficha.</span></div>'
      + '<div class="cx-modelos">' + MODELOS.map(function(m){
        return '<button class="cx-modelo" type="button" data-cx-modelo="' + m.id + '"' + (m.off ? ' disabled' : '') + '><span class="cx-modelo-ic">' + IC[m.ic] + '</span><span class="cx-modelo-t">' + esc(m.t) + '</span><span class="cx-modelo-d">' + esc(m.d) + '</span></button>';
      }).join('')
      + '<button class="cx-modelo" type="button" data-cx-modelo="livre"><span class="cx-modelo-ic">' + IC.zero + '</span><span class="cx-modelo-t">Começar do zero</span><span class="cx-modelo-d">A ficha vazia: você liga os efeitos que quiser.</span></button>'
      + '</div>';
  }
  function opcoesMaterias(sel, vazio){
    var cat = S.cat; if(!cat) return '';
    return (vazio ? '<option value="">' + esc(vazio) + '</option>' : '') + cat.materias.map(function(s){
      return '<option value="' + s.id + '"' + (String(sel) === String(s.id) ? ' selected' : '') + '>' + esc(s.subject) + (s.sigla ? ' (' + esc(s.sigla) + ')' : '') + '</option>';
    }).join('');
  }
  function checkMat(id, nome, marcado, attr){
    return '<label class="check"><input type="checkbox" ' + attr + '="' + id + '"' + (marcado ? ' checked' : '') + '>' + CHECK_SVG + '<span>' + esc(nome) + '</span></label>';
  }
  function htmlUnLista(ef){
    var cat = S.cat; if(!cat) return '<div class="loading">Carregando as unidades</div>';
    if(ef.unidades.mat == null) return '<p class="field-help" style="padding:.5rem">Escolha a matéria para ver as unidades.</p>';
    var lista = cat.porMat[ef.unidades.mat] || [];
    var b = (ef.unidades.busca || '').toLowerCase().trim();
    var sel = {}; ef.unidades.ids.forEach(function(id){ sel[id] = 1; });
    var vis = lista.filter(function(u){ return !b || ((u.number || '') + ' ' + (u.title || '')).toLowerCase().indexOf(b) >= 0; });
    if(!vis.length) return '<p class="field-help" style="padding:.5rem">Nenhuma unidade com essa busca.</p>';
    return vis.map(function(u){
      return '<label class="check"><input type="checkbox" data-cx-un="' + u.id + '"' + (sel[u.id] ? ' checked' : '') + '>' + CHECK_SVG
        + '<span>' + (u.number ? '<span class="cx-un-num">' + esc(u.number) + '</span>' : '') + esc(u.title || ('Unidade ' + u.id))
        + (u.status && u.status !== 'published' ? '<span class="cx-un-rasc">' + esc(u.status === 'draft' ? 'rascunho' : u.status === 'scheduled' ? 'agendada' : u.status) + '</span>' : '') + '</span></label>';
    }).join('');
  }
  function htmlEscolhidas(ef){
    var cat = S.cat || { unById: {} };
    if(!ef.unidades.ids.length) return '';
    return ef.unidades.ids.map(function(id){
      var u = cat.unById[id];
      return '<span class="cx-chip is-forte">' + esc(u ? ((u.number ? u.number + ' · ' : '') + u.title) : ('#' + id)) + '<button type="button" data-cx-un-tira="' + id + '" title="Tirar" aria-label="Tirar">×</button></span>';
    }).join('');
  }
  function htmlEfeitos(){
    var f = S.f, v = f.variantes[f.vi], ef = v.ef, cat = S.cat;
    function caixa(id, on, titulo, sub, corpo){
      return '<div class="cx-efeito' + (on ? ' is-on' : '') + '"><div class="cx-efeito-topo"><label class="toggle"><input type="checkbox" data-cx-ef="' + id + '"' + (on ? ' checked' : '') + '><span class="toggle-track"><span class="toggle-thumb"></span></span><span>' + titulo + '</span></label><small>' + sub + '</small></div><div class="cx-efeito-corpo">' + corpo + '</div></div>';
    }
    var h = '';
    if(f.teste){
      h += '<div class="cx-var-abas">' + f.variantes.map(function(x, i){ return '<button type="button" class="btn btn-sm ' + (i === f.vi ? '' : 'btn-ghost') + '" data-cx-vi="' + i + '">Presente ' + (i ? 'B' : 'A') + '</button>'; }).join('') + '</div>'
        + '<div class="field"><label>Nome do presente ' + (f.vi ? 'B' : 'A') + '</label><input type="text" maxlength="60" value="' + esc(v.nome) + '" data-cx-campo="vnome" placeholder="' + (f.vi ? 'B' : 'A') + '"><span class="field-help">Só a equipe vê; aparece na estatística do teste.' + (f.modo === 'escolha' ? ' No código com escolha, o aluno vê os efeitos de cada um.' : '') + '</span></div>';
    }
    // unidades
    var unSub = ef.unidades.ids.length ? ef.unidades.ids.length + (ef.unidades.ids.length === 1 ? ' marcada' : ' marcadas') : 'escolha uma por uma, ou as primeiras de uma matéria';
    h += caixa('unidades', ef.unidades.on, 'Unidades', unSub,
      '<div class="cx-un-topo"><div class="field"><label>Matéria</label><select data-cx-campo="unmat">' + opcoesMaterias(ef.unidades.mat, 'Escolha a matéria') + '</select></div>'
      + '<div class="field" style="flex:0 0 90px"><label>Primeiras</label><input type="number" min="1" max="200" value="' + esc(ef.unidades.n) + '" data-cx-campo="unn"></div>'
      + '<button class="btn btn-ghost btn-sm" type="button" data-cx-primeiras' + (ef.unidades.mat == null ? ' disabled' : '') + '>Marcar as primeiras</button></div>'
      + '<input class="cx-busca" type="text" placeholder="buscar unidade nesta matéria" value="' + esc(ef.unidades.busca) + '" data-cx-campo="unbusca" style="width:100%;margin-bottom:.5rem">'
      + '<div class="cx-un-lista" data-cx-unlista>' + htmlUnLista(ef) + '</div>'
      + '<div class="cx-escolhidas" data-cx-escolhidas>' + htmlEscolhidas(ef) + '</div>'
      + '<span class="field-help">A unidade especial (uma aula extra, uma revisão) entra aqui do mesmo jeito. As marcadas podem ser de matérias diferentes. Unidade em rascunho só abre quando for publicada.</span>');
    // matéria inteira
    var matCorpo = '<div class="field"><label>Matéria</label><select data-cx-campo="matsel"><option value="">Escolha a matéria</option><option value="escolha"' + (ef.materia.escolha ? ' selected' : '') + '>À escolha do aluno</option>'
      + (cat ? cat.materias.filter(function(s){ return cat.curso[s.id]; }).map(function(s){ return '<option value="' + s.id + '"' + (!ef.materia.escolha && String(ef.materia.materia) === String(s.id) ? ' selected' : '') + '>' + esc(s.subject) + '</option>'; }).join('') : '')
      + '</select><span class="field-help">Vira uma matrícula de cortesia com fim (aparece em Matrículas com "[CÓDIGO]"). Não dá a cortesia mensal de Falcoins.</span></div>';
    if(ef.materia.escolha && cat){
      matCorpo += '<label style="display:block;font-size:.6rem;letter-spacing:.22em;text-transform:uppercase;color:var(--accent);margin-bottom:.4rem">Matérias que o aluno pode escolher</label><div class="cx-mats">'
        + cat.materias.filter(function(s){ return cat.curso[s.id]; }).map(function(s){ return checkMat(s.id, s.subject, ef.materia.opcoes.indexOf(Number(s.id)) >= 0, 'data-cx-matop'); }).join('') + '</div>';
    }
    h += caixa('materia', ef.materia.on, 'Matéria inteira', 'matrícula de cortesia com prazo', matCorpo);
    // banco
    var bancoCorpo = '<div class="seg" style="margin-bottom:.6rem"><button type="button" class="seg-btn' + (ef.banco.todas ? ' is-active' : '') + '" data-cx-banco="todas">Todas as matérias</button><button type="button" class="seg-btn' + (!ef.banco.todas ? ' is-active' : '') + '" data-cx-banco="algumas">Escolher matérias</button></div>';
    if(!ef.banco.todas && cat){
      bancoCorpo += '<div class="cx-mats">' + cat.materias.filter(function(s){ return cat.banco[s.id]; }).map(function(s){ return checkMat(s.id, s.subject, ef.banco.materias.indexOf(Number(s.id)) >= 0, 'data-cx-bancomat'); }).join('') + '</div>';
    }
    bancoCorpo += '<span class="field-help">Questões sem limite, provas, discursivas e desempenho da matéria. Quem já tem a matéria inteira não ganha matrícula nova.</span>';
    h += caixa('banco', ef.banco.on, 'Banco de questões (Falcon Pro)', 'função especial com prazo', bancoCorpo);
    // falcoins
    h += caixa('falcoins', ef.falcoins.on, 'Falcoins', 'na carteira, na hora',
      '<div class="field" style="max-width:180px"><label>Quantos</label><input type="number" min="1" max="99999" value="' + esc(ef.falcoins.quantidade) + '" data-cx-campo="falc"></div><span class="field-help">São os créditos do tutor e das ferramentas de IA. Não vencem.</span>');
    // desconto
    h += caixa('desconto', ef.desconto.on, 'Desconto na compra', 'usa um cupom que já existe',
      '<div class="field"><label>Cupom</label><select data-cx-campo="cupom"><option value="">Escolha o cupom</option>'
      + (S.cupons || []).map(function(c){ return '<option value="' + c.id + '"' + (String(ef.desconto.cupom_id) === String(c.id) ? ' selected' : '') + '>' + esc(c.code) + ' · ' + (c.discount_type === 'percent' ? Number(c.discount_value).toLocaleString('pt-BR') + '%' : brl(c.discount_value)) + (c.active ? '' : ' (inativo)') + '</option>'; }).join('')
      + '</select><span class="field-help">O carrinho de quem resgatou aplica o cupom sozinho. As regras do cupom (validade, limite, 1ª compra) continuam valendo. Os cupons ficam na aba Cupons.</span></div>');
    return h;
  }
  function htmlRegras(){
    var f = S.f;
    var dur = [['dias', 'Dias depois do resgate'], ['horas', 'Horas depois do resgate'], ['data', 'Até uma data'], ['sempre', 'Para sempre']];
    var pub = [['todas', 'As duas'], ['novas', 'Contas novas'], ['existentes', 'Contas que já existem']];
    var don = [['campanha', 'Campanha'], ['professor', 'Professor'], ['afiliado', 'Afiliado']];
    function seg(nome, lista, val){ return '<div class="seg">' + lista.map(function(o){ return '<button type="button" class="seg-btn' + (val === o[0] ? ' is-active' : '') + '" data-cx-seg="' + nome + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
    return '<div class="cx-linha"><div class="field"><label>O código vale de</label><input type="datetime-local" value="' + esc(f.comeca_em) + '" data-cx-campo="ini"><span class="field-help">Vazio = a partir de agora.</span></div>'
      + '<div class="field"><label>até</label><input type="datetime-local" value="' + esc(f.termina_em) + '" data-cx-campo="fim"><span class="field-help">Expiração do código: depois disso ninguém mais resgata. Vazio = sem fim.</span></div></div>'
      + '<div class="field"><label>Quanto tempo dura o que ele libera</label>' + seg('dur', dur, f.duracao_tipo)
      + ((f.duracao_tipo === 'dias' || f.duracao_tipo === 'horas') ? '<div style="max-width:160px;margin-top:.55rem"><input type="number" min="1" max="3650" value="' + esc(f.duracao_valor) + '" data-cx-campo="durv"></div>' : '')
      + (f.duracao_tipo === 'data' ? '<div style="max-width:260px;margin-top:.55rem"><input type="datetime-local" value="' + esc(f.duracao_ate) + '" data-cx-campo="dura"></div>' : '')
      + '<span class="field-help">Expiração do benefício. Quem resgata no dia 20 com "30 dias" fica com o acesso até o dia 19 do mês seguinte, mesmo que o código já tenha expirado. Falcoins não vencem.</span></div>'
      + '<div class="cx-linha"><div class="field"><label>Limite total de usos</label><input type="number" min="1" value="' + esc(f.limite_total) + '" data-cx-campo="lim" placeholder="sem limite"></div>'
      + (f.modelo === 'convite'
        ? '<div class="field"><label>Quem pode usar</label><p class="field-help" style="margin:0">Só contas novas (criadas há até 7 dias): o convite é para quem está chegando.</p></div></div>'
        : '<div class="field"><label>Quem pode usar</label>' + seg('pub', pub, f.publico) + '<span class="field-help">Conta nova = criada há até 7 dias.</span></div></div>')
      + '<p class="field-help" style="margin:-.3rem 0 .9rem">Uma vez por pessoa: o servidor confere a conta e o CPF da ficha.' + (f.modelo === 'convite' ? ' Quem já entrou por um convite não entra por outro.' : '') + '</p>'
      + (f.modelo === 'convite' ? htmlPremios() : '<div class="field"><label>Teste de oferta</label><label class="toggle"><input type="checkbox" data-cx-teste' + (f.teste ? ' checked' : '') + '><span class="toggle-track"><span class="toggle-thumb"></span></span><span>Dois presentes no mesmo código</span></label>'
      + (f.teste ? '<div style="margin-top:.6rem">' + seg('modo', [['sorteio', 'Sorteio (às cegas)'], ['escolha', 'O aluno escolhe']], f.modo) + '</div><span class="field-help">' + (f.modo === 'sorteio' ? 'Cada pessoa cai num presente, metade para cada lado, e só descobre qual ao resgatar.' : 'O aluno vê os dois e escolhe um. A estatística mostra quem escolheu qual.') + '</span>' : '')
      + '</div>')
      + '<div class="field"><label>De quem é o código</label>' + seg('dono', don, f.dono_tipo)
      + (f.dono_tipo !== 'campanha'
        ? '<input type="text" maxlength="80" value="' + esc(f.dono_nome) + '" data-cx-campo="donon" placeholder="' + (f.dono_tipo === 'professor' ? 'Nome do professor' : 'Nome do afiliado') + '" style="margin-top:.55rem">'
          + '<div style="display:flex;gap:.5rem;margin-top:.55rem"><input type="email" value="' + esc(f.dono_email) + '" data-cx-campo="donoemail" placeholder="E-mail da conta dele na Falcon (opcional)"><button class="btn btn-ghost btn-sm" type="button" data-cx-dono-ligar>Ligar</button></div>'
          + '<span class="field-help" data-cx-dono-info>' + (f.dono_user_id ? (f.dono_conta ? 'Ligado à conta de ' + esc(f.dono_conta.nome || f.dono_conta.email) + ' (' + esc(f.dono_conta.email) + '). ' : 'Ligado a uma conta. ') + 'Ele vê só os números deste código em Minha conta › Códigos. <a href="#" data-cx-dono-tira>desligar</a>' : 'Ligado à conta, ele vê os números deste código (cliques, cadastros, compras, receita) em Minha conta › Códigos, sem nenhum dado de aluno.') + '</span>'
        : '')
      + '<span class="field-help">Comissão de afiliado: a definir.</span></div>';
  }
  function htmlPremios(){
    var f = S.f;
    return '<div class="field"><label>Prêmio de quem convida (Falcoins)</label><div class="cx-linha">'
      + '<div><input type="number" min="0" max="1000" value="' + esc(f.premio_conta) + '" data-cx-campo="pconta"><span class="field-help">quando o convidado cria a conta e confirma o e-mail</span></div>'
      + '<div><input type="number" min="0" max="1000" value="' + esc(f.premio_compra) + '" data-cx-campo="pcompra"><span class="field-help">quando o convidado compra uma matéria em até 30 dias</span></div></div>'
      + '<div style="max-width:220px;margin-top:.55rem"><input type="number" min="1" max="1000" value="' + esc(f.premio_limite_mes) + '" data-cx-campo="plim"><span class="field-help">prêmios de conta nova por aluno, por mês (contra contas falsas)</span></div>'
      + '<span class="field-help">Cada aluno ganha o próprio código (ex.: MARINA-7K2) na primeira vez que abre Minha conta › Códigos, e vê só os números. Um convite ativo por vez. Este código geral também funciona, sem prêmio para ninguém.</span></div>';
  }
  function htmlLado(){
    var f = S.f, cod = String(f.codigo || '').trim().toUpperCase() || 'SEU-CODIGO';
    var vs = f.variantes.map(function(v){ return frases(efeitosDe(v.ef)); });
    var dur = duracaoTxt({ duracao_tipo: f.duracao_tipo, duracao_valor: Number(f.duracao_valor) || 0, duracao_ate: deLocal(f.duracao_ate) });
    var sub = function(t){ return /Falcoin/.test(t) ? 'na sua carteira, na hora' : /desconto/.test(t) ? 'aplicado sozinho no carrinho' : (f.duracao_tipo === 'sempre' ? 'sem prazo para acabar' : (f.duracao_tipo === 'data' ? dur : 'por ' + dur)); };
    var lis = function(l){ return '<ul class="cx-ganhos">' + (l.length ? l : ['Nenhum efeito ligado']).map(function(t){ return '<li>' + IC.ok + '<span>' + esc(t) + '<small>' + esc(l.length ? sub(t) : 'ligue pelo menos um') + '</small></span></li>'; }).join('') + '</ul>'; };
    var corpo = f.teste && f.modo === 'sorteio' ? '<p class="cx-previa-pe" style="font-size:.8rem">O presente aparece assim que a pessoa resgatar (sorteio).</p>'
      : f.teste ? '<p class="cx-previa-pe">Escolha um:</p>' + vs.map(function(l, i){ return '<div style="width:100%"><span class="cx-chip ' + (i ? 'is-b' : 'is-a') + '">' + (i ? 'B' : 'A') + '</span>' + lis(l) + '</div>'; }).join('')
      : lis(vs[0]);
    return '<div class="cx-caixa"><div class="cx-caixa-t">Link e QR code</div>'
      + '<div class="cx-link"><span>' + esc(linkDe(cod)) + '</span><button class="cx-acao" type="button" data-cx-copiar="' + esc(cod) + '">copiar</button></div>'
      + '<div class="cx-qr"><span class="cx-qr-img" data-cx-qr></span><div><p>Para slide de aula, cartaz ou post. O QR leva ao mesmo link. O link só funciona com o código salvo e ativo.</p>'
      + '<div class="cx-qr-bts"><button class="cx-acao" type="button" data-cx-qrbaixa="png">baixar PNG</button><button class="cx-acao" type="button" data-cx-qrbaixa="svg">baixar SVG</button></div></div></div></div>'
      + '<div class="cx-caixa"><div class="cx-caixa-t">Prévia: o que o aluno vê</div><div class="cx-previa"><span class="cx-previa-marca">Falcon</span><h4>Você ganhou <em>um presente</em></h4>' + corpo
      + '<span class="cx-previa-pe">Código ' + esc(cod) + (f.termina_em ? ' · resgate até ' + esc(dataBR(deLocal(f.termina_em))) : '') + ' · uma vez por pessoa</span></div></div>';
  }
  function htmlForm(){
    var f = S.f;
    return '<button class="cx-voltar" type="button" data-cx-voltar>← Códigos</button>'
      + '<div class="cx-titulo"><h3>' + (f.id ? 'Editar ' + esc(f.codigo) : 'Novo código') + '</h3><span class="cx-sub">Modelo: ' + esc(MODELO_NOME[f.modelo] || f.modelo) + (f.id ? ' · ' + esc(f.status) : '') + '</span>'
      + (f.id ? '<button class="btn btn-ghost btn-sm" type="button" data-cx-est="' + f.id + '" style="margin-left:auto">Ver estatística</button>' : '') + '</div>'
      + '<div class="cx-form"><div>'
      + '<div class="cx-caixa"><div class="cx-linha"><div class="field"><label>Código</label><input class="cx-input-cod" type="text" maxlength="40" value="' + esc(f.codigo) + '" data-cx-campo="codigo" placeholder="DEGUSTA-HB" autocomplete="off" spellcheck="false"><span class="field-help">É o que vai no link e o que o aluno digita. Letras, números e hífen.' + (f.id ? ' Trocar o código muda o link: o QR antigo para de funcionar.' : '') + '</span></div>'
      + '<div class="field"><label>Descrição interna</label><input type="text" maxlength="160" value="' + esc(f.descricao) + '" data-cx-campo="desc" placeholder="Campanha de dezembro, Instagram"><span class="field-help">Só a equipe vê.</span></div></div></div>'
      + '<div class="cx-caixa"><div class="cx-caixa-t">O que o código libera</div><div data-cx-efeitos>' + htmlEfeitos() + '</div></div>'
      + '<div class="cx-caixa"><div class="cx-caixa-t">Regras</div><div data-cx-regras>' + htmlRegras() + '</div></div>'
      + '<div data-cx-erro></div><div class="cx-rodape" data-cx-rodape></div>'
      + '</div><div class="cx-lado" data-cx-lado>' + htmlLado() + '</div></div>';
  }
  function pintarErro(){ var el = S.el && S.el.querySelector('[data-cx-erro]'); if(el) el.innerHTML = S.erro ? '<p class="cx-erro">' + esc(S.erro) + '</p>' : ''; }
  function pintarRodape(){
    var el = S.el && S.el.querySelector('[data-cx-rodape]'); if(!el) return;
    var f = S.f, d = S.salvando ? ' disabled' : '';
    el.innerHTML = '<button class="btn btn-ghost" type="button" data-cx-voltar>Cancelar</button>'
      + (f.status === 'ativo'
        ? '<button class="btn btn-ghost" type="button" data-cx-salvar="pausado"' + d + '>Salvar e pausar</button><button class="btn" type="button" data-cx-salvar="ativo"' + d + '>' + (S.salvando ? 'Salvando…' : 'Salvar') + '</button>'
        : '<button class="btn btn-ghost" type="button" data-cx-salvar="' + (f.status === 'pausado' ? 'pausado' : 'rascunho') + '"' + d + '>' + (f.status === 'pausado' ? 'Salvar pausado' : 'Salvar como rascunho') + '</button><button class="btn" type="button" data-cx-salvar="ativo"' + d + '>' + (S.salvando ? 'Salvando…' : 'Salvar e ativar') + '</button>');
  }
  function pintarEfeitos(){ var el = S.el && S.el.querySelector('[data-cx-efeitos]'); if(el) el.innerHTML = htmlEfeitos(); pintarLado(); }
  function pintarRegras(){ var el = S.el && S.el.querySelector('[data-cx-regras]'); if(el) el.innerHTML = htmlRegras(); pintarLado(); }
  var _ladoT = null;
  function pintarLado(){
    clearTimeout(_ladoT);
    _ladoT = setTimeout(function(){ var el = S.el && S.el.querySelector('[data-cx-lado]'); if(el){ el.innerHTML = htmlLado(); pintarQR(); } }, 120);
  }

  // ── QR code (biblioteca qrcode-generator, carregada só quando precisa) ──
  var _qrP = null;
  function qrLib(){
    if(window.qrcode) return Promise.resolve(window.qrcode);
    if(_qrP) return _qrP;
    _qrP = new Promise(function(ok, falha){
      var s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
      s.onload = function(){ window.qrcode ? ok(window.qrcode) : falha(new Error('qrcode')); };
      s.onerror = function(){ _qrP = null; falha(new Error('Não carreguei o gerador de QR.')); };
      document.head.appendChild(s);
    });
    return _qrP;
  }
  function qrDe(url){ var q = window.qrcode(0, 'M'); q.addData(url); q.make(); return q; }
  function pintarQR(){
    var box = S.el && S.el.querySelector('[data-cx-qr]'); if(!box || !S.f) return;
    var cod = String(S.f.codigo || '').trim().toUpperCase();
    if(!/^[A-Z0-9][A-Z0-9-]{2,39}$/.test(cod)){ box.innerHTML = ''; return; }
    qrLib().then(function(){ box.innerHTML = qrDe(linkDe(cod)).createSvgTag(4, 2); }, function(){ box.innerHTML = '<span style="font-size:.7rem;color:#555;padding:.4rem;text-align:center">QR indisponível agora</span>'; });
  }
  function baixarQR(tipo){
    var cod = String(S.f && S.f.codigo || '').trim().toUpperCase();
    if(!/^[A-Z0-9][A-Z0-9-]{2,39}$/.test(cod)){ toast('Escreva o código primeiro.', 'error'); return; }
    qrLib().then(function(){
      var q = qrDe(linkDe(cod)), nome = 'qr-' + cod.toLowerCase();
      if(tipo === 'svg'){
        var blob = new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + q.createSvgTag(12, 4)], { type: 'image/svg+xml' });
        baixar(URL.createObjectURL(blob), nome + '.svg'); return;
      }
      var n = q.getModuleCount(), cel = 16, marg = 4, lado = (n + marg * 2) * cel;
      var cv = document.createElement('canvas'); cv.width = lado; cv.height = lado;
      var cx = cv.getContext('2d'); cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, lado, lado); cx.fillStyle = '#13151a';
      for(var r = 0; r < n; r++){ for(var c = 0; c < n; c++){ if(q.isDark(r, c)) cx.fillRect((c + marg) * cel, (r + marg) * cel, cel, cel); } }
      cv.toBlob(function(b){ baixar(URL.createObjectURL(b), nome + '.png'); }, 'image/png');
    }, function(e){ toast(e.message, 'error'); });
  }
  function baixar(url, nome){ var a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 4000); }
  function copiar(cod){
    var t = linkDe(cod);
    (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t) : Promise.reject()).then(function(){ toast('Link copiado: ' + t); }, function(){ window.prompt('Copie o link:', t); });
  }

  // ── estatística ──
  function abrirEst(id){
    S.vista = 'est'; S.estId = Number(id); S.est = null; pintar();
    carregarEst();
  }
  function carregarEst(){
    var id = S.estId;
    sb().schema('vendas').rpc('adm_codigo_estatistica', { p_id: id }).then(function(r){
      if(S.vista !== 'est' || S.estId !== id) return;
      S.est = r.error ? { erro: r.error.message } : (r.data || { erro: 'Código não encontrado.' });
      pintar();
      vigiarVivo();
    });
  }
  function vigiarVivo(){
    clearInterval(S.timer); S.timer = null;
    var c = S.lista.find(function(x){ return x.id === S.estId; });
    var vivo = S.est && !S.est.erro && ((c && c.modelo === 'aovivo') || (S.est.por_minuto || []).length);
    if(!vivo) return;
    S.timer = setInterval(function(){
      if(S.vista !== 'est' || !S.el || !document.body.contains(S.el)){ clearInterval(S.timer); S.timer = null; return; }
      if(document.visibilityState === 'visible') carregarEst();
    }, 20000);
  }
  function grafDias(dias){
    if(!dias || !dias.length) return '<p class="field-help">Sem movimento ainda.</p>';
    var W = 640, H = 170, pe = 22, n = dias.length;
    var max = Math.max(1, Math.max.apply(null, dias.map(function(d){ return Math.max(d.cliques, d.resgates, d.compras); })));
    var bw = Math.max(1, (W - 20) / n - 1), y = function(v){ return H - pe - v / max * (H - pe - 8); };
    var barras = dias.map(function(d, i){ var x = 10 + i * (W - 20) / n;
      return '<rect x="' + x.toFixed(1) + '" y="' + y(d.resgates).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (H - pe - y(d.resgates)).toFixed(1) + '" fill="var(--accent)" opacity=".75" stroke="none"><title>' + dataBR(d.dia + 'T12:00:00') + ': ' + d.resgates + ' resgates, ' + d.cliques + ' abriram, ' + d.compras + ' compras</title></rect>'; }).join('');
    var linha = dias.map(function(d, i){ return (i ? 'L' : 'M') + (10 + i * (W - 20) / n + bw / 2).toFixed(1) + ' ' + y(d.cliques).toFixed(1); }).join(' ');
    var pontos = dias.map(function(d, i){ return d.compras ? '<circle cx="' + (10 + i * (W - 20) / n + bw / 2).toFixed(1) + '" cy="' + y(d.compras).toFixed(1) + '" r="3.2" fill="var(--green)" stroke="none"/>' : ''; }).join('');
    var marcas = [0, Math.floor(n / 2), n - 1].filter(function(v, i, a){ return a.indexOf(v) === i; }).map(function(i){
      var x = 10 + i * (W - 20) / n + bw / 2; return '<text class="eixo" x="' + x.toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + dataBR(dias[i].dia + 'T12:00:00').slice(0, 5) + '</text>'; }).join('');
    return '<div class="cx-graf"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Resgates, aberturas do link e compras por dia">'
      + '<line x1="10" y1="' + (H - pe) + '" x2="' + (W - 10) + '" y2="' + (H - pe) + '" stroke="var(--accent-border-soft)"/>' + barras
      + '<path d="' + linha + '" stroke="#6b8ec5" stroke-width="1.6" fill="none"/>' + pontos + marcas
      + '<text class="eixo" x="10" y="10">máx. ' + max + '</text></svg></div>'
      + '<div class="cx-leg"><span><i style="background:var(--accent)"></i>resgates</span><span><i style="background:#6b8ec5"></i>abriram o link</span><span><i style="background:var(--green)"></i>compras</span></div>';
  }
  function grafMinutos(pm){
    var W = 640, H = 90, agora = Date.now(), ini = agora - 180 * 60000;
    var max = Math.max(1, Math.max.apply(null, (pm || []).map(function(p){ return p.cliques + p.resgates; }).concat([1])));
    var barras = (pm || []).map(function(p){ var t = new Date(p.min).getTime(), x = 10 + (t - ini) / (180 * 60000) * (W - 20), v = p.cliques + p.resgates, h = v / max * (H - 18);
      return '<rect x="' + x.toFixed(1) + '" y="' + (H - 12 - h).toFixed(1) + '" width="3" height="' + h.toFixed(1) + '" fill="var(--accent)" stroke="none"><title>' + new Date(p.min).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ': ' + p.cliques + ' abriram, ' + p.resgates + ' resgataram</title></rect>'; }).join('');
    return '<div class="cx-graf"><svg viewBox="0 0 ' + W + ' ' + H + '"><line x1="10" y1="' + (H - 12) + '" x2="' + (W - 10) + '" y2="' + (H - 12) + '" stroke="var(--accent-border-soft)"/>' + barras
      + '<text class="eixo" x="10" y="' + (H - 1) + '">há 3 h</text><text class="eixo" x="' + (W - 10) + '" y="' + (H - 1) + '" text-anchor="end">agora</text></svg></div>';
  }
  function htmlEst(){
    var c = S.lista.find(function(x){ return x.id === S.estId; }) || {};
    var h = '<button class="cx-voltar" type="button" data-cx-voltar>← Códigos</button>'
      + '<div class="cx-titulo"><h3><span class="cp-code" style="font-size:1.4rem">' + esc(c.codigo || '') + '</span></h3><span class="cx-sub">' + esc(c.descricao || MODELO_NOME[c.modelo] || '') + '</span>'
      + '<button class="btn btn-ghost btn-sm" type="button" data-cx-recarregar style="margin-left:auto">Atualizar</button><button class="btn btn-ghost btn-sm" type="button" data-cx-editar="' + S.estId + '">Editar</button></div>';
    var e = S.est;
    if(!e) return h + '<div class="loading">Carregando os números</div>';
    if(e.erro) return h + '<div class="cx-vazio"><b>Não consegui ler os números</b>' + esc(/adm_codigo_estatistica|does not exist/i.test(e.erro) ? 'Rode o SQL 183 no Supabase.' : e.erro) + '</div>';
    var fn = e.funil || {}, base = Math.max(fn.cliques || 0, fn.resgates || 0) || 1;
    var K = [[num(fn.cliques), 'abriram o link', 'pessoas diferentes', ''], [num(fn.resgates), 'resgataram', fn.cliques ? pct(fn.resgates, fn.cliques) + ' de quem abriu' : '', ''],
             [num(fn.contas_novas), 'contas novas', pct(fn.contas_novas, fn.resgates) + ' dos resgates', ''], [num(fn.ativos7), 'estudaram em 7 dias', pct(fn.ativos7, fn.resgates), ''],
             [num(fn.compras), 'compraram', pct(fn.compras, fn.resgates) + ' dos resgates', 'ok'], [brl(fn.receita), 'receita', 'compras em até 30 dias', 'ouro']];
    h += '<div class="cx-kpis">' + K.map(function(k){ return '<div class="af-kpi ' + k[3] + '"><span class="af-kpi-v">' + k[0] + '</span><span class="af-kpi-l">' + k[1] + '</span>' + (k[2] ? '<span class="af-kpi-s">' + esc(k[2]) + '</span>' : '') + '</div>'; }).join('') + '</div>';
    // ao vivo
    var vivo = c.modelo === 'aovivo' || (e.por_minuto || []).length;
    if(vivo){
      var tot3h = (e.por_minuto || []).reduce(function(a, p){ return a + p.cliques; }, 0);
      h += '<div class="cx-caixa"><div class="cx-caixa-t"><span class="cx-vivo-dot"></span>Ao vivo · últimas 3 horas · atualiza sozinho a cada 20 s</div>'
        + '<div class="cx-vivo"><div><span class="cx-vivo-n">' + num(tot3h) + '</span><p class="field-help" style="margin-top:.2rem">abriram o link nas últimas 3 horas</p></div>'
        + '<div class="cx-kpis" style="margin:0"><div class="af-kpi"><span class="af-kpi-v">' + num((e.ultimos10 || {}).cliques) + '</span><span class="af-kpi-l">abriram nos últimos 10 min</span></div>'
        + '<div class="af-kpi"><span class="af-kpi-v">' + num((e.ultimos10 || {}).resgates) + '</span><span class="af-kpi-l">resgataram nos últimos 10 min</span></div></div></div>'
        + grafMinutos(e.por_minuto) + '</div>';
    }
    // funil + gráfico
    var F = [['abriram o link', fn.cliques], ['resgataram', fn.resgates], ['contas novas', fn.contas_novas], ['estudaram em 7 dias', fn.ativos7], ['estudaram do 8º ao 30º dia', fn.ativos30], ['compraram', fn.compras]];
    h += '<div class="cx-dupla"><div class="cx-caixa"><div class="cx-caixa-t">Resgates e compras por dia</div>' + grafDias(e.por_dia) + '</div>'
      + '<div class="cx-caixa"><div class="cx-caixa-t">Do link à compra</div><div class="cx-funil">' + F.map(function(x){ var v = Number(x[1] || 0);
        return '<div class="cx-funil-l"><span class="cx-funil-n">' + x[0] + '</span><span class="cx-funil-b"><span style="width:' + Math.max(1.5, v / base * 100) + '%"></span></span><span class="cx-funil-v">' + num(v) + (x[0] !== 'abriram o link' ? '<em>' + pct(v, base) + '</em>' : '') + '</span></div>'; }).join('')
      + '</div><p class="field-help" style="margin-top:.7rem">Compra conta para o código se acontecer em até 30 dias depois do resgate. "Abriram o link" conta aparelhos diferentes; quem digita o código em Minha conta não passa pelo link.</p></div></div>';
    // teste de oferta
    var vs = e.variantes || [];
    if(vs.length > 1){
      var conv = vs.map(function(v){ return v.resgates ? v.compras / v.resgates : 0; });
      var lider = conv[0] === conv[1] ? -1 : (conv[0] > conv[1] ? 0 : 1);
      h += '<div class="cx-caixa"><div class="cx-caixa-t">Teste de oferta · ' + (c.modo_variante === 'escolha' ? 'o aluno escolhe' : 'sorteio') + '</div><div class="cx-ab">' + vs.map(function(v, i){
        return '<div class="cx-ab-col' + (i === lider ? ' is-lider' : '') + '"><span class="cx-ab-t"><span class="cx-chip ' + (i ? 'is-b' : 'is-a') + '">' + (i ? 'B' : 'A') + '</span>' + esc(v.nome || '') + '</span>'
          + '<span class="field-help" style="margin:0">' + esc(frases(((c.variantes || [])[i] || {}).efeitos).join(' + ')) + '</span>'
          + '<span class="cx-ab-conv">' + pct(v.compras, v.resgates) + '</span><span class="field-help" style="margin:0">dos que pegaram este presente compraram</span>'
          + '<div class="cx-ab-mini"><div>resgates<b>' + num(v.resgates) + '</b></div><div>estudaram 7 d<b>' + num(v.ativos7) + '</b></div><div>receita<b>' + brl(v.receita) + '</b></div></div></div>';
      }).join('') + '</div>' + (Math.min(vs[0].resgates, vs[1].resgates) < 30 ? '<p class="field-help" style="margin-top:.6rem">Com menos de 30 pessoas em cada lado, a diferença ainda pode ser sorte.</p>' : '') + '</div>';
    }
    // convite de aluno: quem mais trouxe gente
    if(e.convidantes){
      var CV = e.convidantes;
      h += '<div class="cx-caixa"><div class="cx-caixa-t">Quem mais convidou · ' + num(e.convites_criados || 0) + ' alunos já têm o próprio código</div>'
        + (!CV.length ? '<p class="field-help">Ninguém entrou por convite ainda.</p>'
          : '<div class="cx-tab-rolo"><table class="cx-tab"><thead><tr><th>Aluno</th><th>Código</th><th>Entraram</th><th>Compraram</th><th>Falcoins ganhos</th></tr></thead><tbody>'
            + CV.slice(0, 100).map(function(x){ return '<tr style="cursor:default"><td>' + esc(x.nome || '—') + '<span class="cp-desc">' + esc(x.email || '') + '</span></td><td><span class="cp-code" style="font-size:.8rem">' + esc(x.codigo || '') + '</span></td><td>' + num(x.entraram) + '</td><td>' + num(x.compraram) + '</td><td>' + num(x.falcoins) + '</td></tr>'; }).join('')
            + '</tbody></table></div>')
        + '</div>';
    }
    // quem usou
    var P = e.pessoas || [];
    h += '<div class="cx-caixa"><div class="cx-caixa-t" style="display:flex;align-items:center;gap:.6rem">Quem usou <span style="color:var(--text-mute);letter-spacing:.1em">' + num(P.length) + (P.length >= 1000 ? ' (as últimas 1000)' : '') + '</span>'
      + (P.length ? '<button class="cx-acao" type="button" data-cx-planilha style="margin-left:auto">planilha</button>' : '') + '</div>';
    if(!P.length) h += '<p class="field-help">Ninguém resgatou ainda.</p>';
    else {
      var nomeMat = (S.cat && S.cat.nomeMat) || {};
      h += '<div class="cx-tab-rolo"><table class="cx-tab"><thead><tr><th>Pessoa</th><th>Resgatou</th><th>Conta</th>' + (vs.length > 1 ? '<th>Presente</th>' : '') + '<th>Estudou em 7 dias</th><th>Comprou</th></tr></thead><tbody>'
        + P.slice(0, 300).map(function(p){
          return '<tr style="cursor:default"><td>' + esc(p.nome || '—') + '<span class="cp-desc">' + esc(p.email || '') + '</span></td><td style="white-space:nowrap">' + esc(dataHoraBR(p.em)) + '</td>'
            + '<td>' + (p.conta_nova ? 'nova' : 'antiga') + '</td>'
            + (vs.length > 1 ? '<td><span class="cx-chip ' + (p.variante ? 'is-b' : 'is-a') + '">' + (p.variante ? 'B' : 'A') + '</span>' + (p.materia ? esc(nomeMat[p.materia] || '') : '') + '</td>' : '')
            + '<td class="' + (p.ativo7 ? 'cx-sim' : 'cx-nao') + '">' + (p.ativo7 ? 'sim' : 'não') + '</td>'
            + '<td class="' + (p.pedidos ? 'cx-sim' : 'cx-nao') + '">' + (p.pedidos ? brl(p.receita) : 'não') + '</td></tr>';
        }).join('') + '</tbody></table></div>' + (P.length > 300 ? '<p class="field-help" style="margin-top:.5rem">A tabela mostra 300; a planilha traz todas.</p>' : '');
    }
    return h + '</div>';
  }
  function planilha(){
    var c = S.lista.find(function(x){ return x.id === S.estId; }) || {}, P = (S.est && S.est.pessoas) || [], vs = (S.est && S.est.variantes) || [];
    var nomeMat = (S.cat && S.cat.nomeMat) || {};
    var linhas = P.map(function(p){
      var o = { Pessoa: p.nome || '', 'E-mail': p.email || '', Resgatou: dataHoraBR(p.em), Conta: p.conta_nova ? 'nova' : 'antiga' };
      if(vs.length > 1) o.Presente = p.variante ? 'B' : 'A';
      if(p.materia) o['Matéria escolhida'] = nomeMat[p.materia] || p.materia;
      o['Estudou em 7 dias'] = p.ativo7 ? 'sim' : 'não'; o['Estudou do 8º ao 30º dia'] = p.ativo30 ? 'sim' : 'não';
      o['Compras em 30 dias'] = p.pedidos || 0; o['Receita (R$)'] = Number(p.receita || 0);
      return o;
    });
    if(window.XLSX){
      var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(linhas), 'Quem usou');
      XLSX.writeFile(wb, 'codigo-' + String(c.codigo || 'x').toLowerCase() + '.xlsx');
    } else toast('A planilha não carregou; recarregue a página.', 'error');
  }

  // ── mudar de status pela lista; apagar ──
  function mudarStatus(id, st){
    sb().schema('vendas').from('codigos').update({ status: st }).eq('id', id).then(function(r){
      if(r.error){ toast('Não mudei: ' + r.error.message, 'error'); return; }
      toast(st === 'ativo' ? 'Código ativo.' : 'Código pausado: ninguém resgata até ativar de novo.');
      carregarLista().then(pintar);
    });
  }
  function apagar(id){
    var c = S.lista.find(function(x){ return x.id === Number(id); }); if(!c) return;
    if(!window.confirm('Excluir o código ' + c.codigo + '? Ninguém resgatou ainda. Não dá para desfazer.')) return;
    sb().schema('vendas').from('codigos').delete().eq('id', id).then(function(r){
      if(r.error){ toast(/foreign key|violates/i.test(r.error.message) ? 'Alguém já resgatou este código: pause em vez de excluir.' : 'Não excluí: ' + r.error.message, 'error'); return; }
      toast('Código excluído.'); carregarLista().then(pintar);
    });
  }

  // ── pintura e eventos ──
  function pintar(){
    if(!S.el) return;
    if(S.vista !== 'est'){ clearInterval(S.timer); S.timer = null; }
    var h = S.vista === 'modelos' ? htmlModelos() : S.vista === 'form' ? htmlForm() : S.vista === 'est' ? htmlEst() : htmlLista();
    S.el.innerHTML = '<div class="cx">' + h + '</div>';
    if(S.vista === 'form'){ pintarErro(); pintarRodape(); pintarQR(); }
  }
  // conta do dono (professor ou afiliado): achada pelo e-mail; ele vê só os números do código
  function ligarDono(){
    var f = S.f, em = String(f.dono_email || '').trim().toLowerCase();
    var info = S.el.querySelector('[data-cx-dono-info]');
    if(!/^[^\s@]+@[^\s@]+$/.test(em)){ if(info) info.textContent = 'Escreva o e-mail da conta dele.'; return; }
    sb().schema('crm').from('app_users').select('id, full_name, email').eq('email', em).maybeSingle().then(function(r){
      if(r.error || !r.data){ if(info) info.textContent = 'Não achei conta com este e-mail. A pessoa precisa ter conta na Falcon.'; return; }
      f.dono_user_id = r.data.id; f.dono_conta = { id: r.data.id, nome: r.data.full_name, email: r.data.email };
      if(!f.dono_nome.trim() && r.data.full_name) f.dono_nome = r.data.full_name;
      pintarRegras();
    });
  }
  function carregarDono(f){
    if(!f || !f.dono_user_id || f.dono_conta) return;
    sb().schema('crm').from('app_users').select('id, full_name, email').eq('id', f.dono_user_id).maybeSingle().then(function(r){
      if(r.data && S.f === f){ f.dono_conta = { id: r.data.id, nome: r.data.full_name, email: r.data.email }; f.dono_email = r.data.email || ''; pintarRegras(); }
    });
  }
  // a lista de unidades abre na matéria das unidades já marcadas
  function ajustarMat(f){
    if(!f || !S.cat) return;
    f.variantes.forEach(function(v){ var u = v.ef.unidades; if(u.mat == null && u.ids.length && S.cat.unById[u.ids[0]]) u.mat = S.cat.unById[u.ids[0]]._mat; });
  }
  function abrirForm(f){
    S.f = f; S.erro = ''; S.vista = 'form'; ajustarMat(f); pintar(); carregarDono(f);
    if(!S.cat) carregarCatalogo().then(function(){ if(S.vista === 'form' && S.f === f){ ajustarMat(f); pintarEfeitos(); } });
  }
  function ef(){ return S.f.variantes[S.f.vi].ef; }
  function ligar(el){
    el.addEventListener('click', function(e){
      var t = e.target, b;
      if((b = t.closest('[data-cx-filtro]'))){ S.filtro = b.getAttribute('data-cx-filtro'); pintar(); return; }
      if(t.closest('[data-cx-novo]')){ S.vista = 'modelos'; pintar(); carregarCatalogo(); return; }
      if(t.closest('[data-cx-voltar]')){ S.vista = 'lista'; S.f = null; pintar(); carregarLista().then(function(){ if(S.vista === 'lista') pintar(); }); return; }
      if((b = t.closest('[data-cx-modelo]'))){ var id = b.getAttribute('data-cx-modelo'); abrirForm(fichaNova(MODELOS.find(function(m){ return m.id === id; }) || null)); return; }
      if((b = t.closest('[data-cx-status]'))){ e.stopPropagation(); mudarStatus(Number(b.getAttribute('data-id')), b.getAttribute('data-cx-status')); return; }
      if((b = t.closest('[data-cx-copiar]'))){ e.stopPropagation(); copiar(b.getAttribute('data-cx-copiar')); return; }
      if((b = t.closest('[data-cx-apagar]'))){ e.stopPropagation(); apagar(b.getAttribute('data-cx-apagar')); return; }
      if((b = t.closest('[data-cx-editar]'))){ e.stopPropagation(); var c = S.lista.find(function(x){ return x.id === Number(b.getAttribute('data-cx-editar')); }); if(c) abrirForm(fichaDe(c)); return; }
      if((b = t.closest('[data-cx-est]'))){ abrirEst(b.getAttribute('data-cx-est')); return; }
      if((b = t.closest('[data-cx-linha]'))){ carregarCatalogo().then(function(){ if(S.vista === 'est') pintar(); }); abrirEst(b.getAttribute('data-cx-linha')); return; }
      if(t.closest('[data-cx-recarregar]')){ carregarEst(); return; }
      if(t.closest('[data-cx-planilha]')){ planilha(); return; }
      if((b = t.closest('[data-cx-qrbaixa]'))){ baixarQR(b.getAttribute('data-cx-qrbaixa')); return; }
      if(!S.f) return;
      if((b = t.closest('[data-cx-salvar]'))){ salvar(b.getAttribute('data-cx-salvar')); return; }
      if((b = t.closest('[data-cx-vi]'))){ S.f.vi = Number(b.getAttribute('data-cx-vi')); pintarEfeitos(); return; }
      if((b = t.closest('[data-cx-seg]'))){
        var nome = b.getAttribute('data-cx-seg'), v = b.getAttribute('data-v');
        if(nome === 'dur') S.f.duracao_tipo = v; else if(nome === 'pub') S.f.publico = v; else if(nome === 'dono') S.f.dono_tipo = v; else if(nome === 'modo') S.f.modo = v;
        pintarRegras(); return;
      }
      if(t.closest('[data-cx-dono-ligar]')){ ligarDono(); return; }
      if(t.closest('[data-cx-dono-tira]')){ e.preventDefault(); S.f.dono_user_id = null; S.f.dono_conta = null; S.f.dono_email = ''; pintarRegras(); return; }
      if((b = t.closest('[data-cx-banco]'))){ ef().banco.todas = b.getAttribute('data-cx-banco') === 'todas'; pintarEfeitos(); return; }
      if(t.closest('[data-cx-primeiras]')){
        var u = ef().unidades, lista = (S.cat && S.cat.porMat[u.mat]) || [];
        var n = Math.max(1, Math.min(200, Number(u.n) || 5));
        var pub = lista.filter(function(x){ return !x.status || x.status === 'published'; });
        var novas = (pub.length >= n ? pub : lista).slice(0, n).map(function(x){ return x.id; });
        u.ids = u.ids.filter(function(id){ return ((S.cat.unById[id] || {})._mat) !== u.mat; }).concat(novas);
        pintarEfeitos(); return;
      }
      if((b = t.closest('[data-cx-un-tira]'))){ var tid = Number(b.getAttribute('data-cx-un-tira')); ef().unidades.ids = ef().unidades.ids.filter(function(x){ return x !== tid; }); pintarEfeitos(); return; }
    });
    el.addEventListener('change', function(e){
      var t = e.target; if(!S.f && !t.matches('[data-cx-busca]')) return;
      if(t.matches('[data-cx-ef]')){ ef()[t.getAttribute('data-cx-ef')].on = t.checked; pintarEfeitos(); return; }
      if(t.matches('[data-cx-teste]')){
        S.f.teste = t.checked;
        if(t.checked && S.f.variantes.length < 2){ S.f.variantes[0].nome = S.f.variantes[0].nome || 'A'; S.f.variantes.push({ nome: 'B', ef: efVazio() }); }
        if(!t.checked){ S.f.variantes = [S.f.variantes[0]]; S.f.vi = 0; }
        pintarRegras(); pintarEfeitos(); return;
      }
      if(t.matches('[data-cx-un]')){ var id = Number(t.getAttribute('data-cx-un')), u = ef().unidades; u.ids = t.checked ? u.ids.concat([id]).filter(function(x, i, a){ return a.indexOf(x) === i; }) : u.ids.filter(function(x){ return x !== id; });
        var ch = S.el.querySelector('[data-cx-escolhidas]'); if(ch) ch.innerHTML = htmlEscolhidas(u);
        var sm = t.closest('.cx-efeito').querySelector('.cx-efeito-topo small'); if(sm) sm.textContent = u.ids.length ? u.ids.length + (u.ids.length === 1 ? ' marcada' : ' marcadas') : 'escolha uma por uma, ou as primeiras de uma matéria';
        pintarLado(); return; }
      if(t.matches('[data-cx-matop]')){ var mo = Number(t.getAttribute('data-cx-matop')), m = ef().materia; m.opcoes = t.checked ? m.opcoes.concat([mo]) : m.opcoes.filter(function(x){ return x !== mo; }); pintarLado(); return; }
      if(t.matches('[data-cx-bancomat]')){ var bm = Number(t.getAttribute('data-cx-bancomat')), bb = ef().banco; bb.materias = t.checked ? bb.materias.concat([bm]) : bb.materias.filter(function(x){ return x !== bm; }); pintarLado(); return; }
      var campo = t.getAttribute('data-cx-campo');
      if(campo === 'unmat'){ ef().unidades.mat = t.value ? Number(t.value) : null; ef().unidades.busca = ''; pintarEfeitos(); return; }
      if(campo === 'matsel'){ var mm = ef().materia; if(t.value === 'escolha'){ mm.escolha = true; mm.materia = null; } else { mm.escolha = false; mm.materia = t.value ? Number(t.value) : null; } pintarEfeitos(); return; }
      if(campo === 'cupom'){ ef().desconto.cupom_id = t.value ? Number(t.value) : null; pintarLado(); return; }
    });
    el.addEventListener('input', function(e){
      var t = e.target;
      if(t.matches('[data-cx-busca]')){ S.busca = t.value.toLowerCase().trim(); var pos = t.selectionStart; pintar(); var nb = S.el.querySelector('[data-cx-busca]'); if(nb){ nb.focus(); try{ nb.setSelectionRange(pos, pos); }catch(_){ } } return; }
      if(!S.f) return;
      var campo = t.getAttribute('data-cx-campo'), f = S.f;
      if(campo === 'codigo'){ var p = t.selectionStart; t.value = t.value.toUpperCase().replace(/\s+/g, '-').replace(/[^A-Z0-9-]/g, ''); try{ t.setSelectionRange(p, p); }catch(_){ } f.codigo = t.value; pintarLado(); return; }
      if(campo === 'desc'){ f.descricao = t.value; return; }
      if(campo === 'vnome'){ f.variantes[f.vi].nome = t.value; return; }
      if(campo === 'unn'){ ef().unidades.n = t.value; return; }
      if(campo === 'unbusca'){ ef().unidades.busca = t.value; var ul = S.el.querySelector('[data-cx-unlista]'); if(ul) ul.innerHTML = htmlUnLista(ef()); return; }
      if(campo === 'falc'){ ef().falcoins.quantidade = t.value; pintarLado(); return; }
      if(campo === 'ini'){ f.comeca_em = t.value; return; }
      if(campo === 'fim'){ f.termina_em = t.value; pintarLado(); return; }
      if(campo === 'durv'){ f.duracao_valor = t.value; pintarLado(); return; }
      if(campo === 'dura'){ f.duracao_ate = t.value; pintarLado(); return; }
      if(campo === 'lim'){ f.limite_total = t.value; return; }
      if(campo === 'donon'){ f.dono_nome = t.value; return; }
      if(campo === 'donoemail'){ f.dono_email = t.value; if(f.dono_conta && t.value.trim().toLowerCase() !== String(f.dono_conta.email || '').toLowerCase()){ f.dono_user_id = null; f.dono_conta = null; } return; }
      if(campo === 'pconta'){ f.premio_conta = t.value; return; }
      if(campo === 'pcompra'){ f.premio_compra = t.value; return; }
      if(campo === 'plim'){ f.premio_limite_mes = t.value; return; }
    });
  }

  function abrir(el){
    if(!el) return;
    if(!document.getElementById('cx-css')){ var st = document.createElement('style'); st.id = 'cx-css'; st.textContent = CSS; document.head.appendChild(st); }
    if(S.el !== el){ S.el = el; ligar(el); }
    if(S.vista === 'est' || S.vista === 'form' || S.vista === 'modelos'){ pintar(); return; }   // voltou à aba: continua onde estava
    S.vista = 'lista'; pintar();
    carregarCatalogo().then(function(){ if(S.vista === 'lista') pintar(); });
    carregarLista().then(function(){ if(S.vista === 'lista') pintar(); });
  }

  window.CodigosAdmin = { abrir: abrir };
})();
