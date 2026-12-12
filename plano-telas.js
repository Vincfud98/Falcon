/* Falcon · Plano de estudos · a entrada (12/12/2026). Carregado só quando alguém abre #/plano (index.html, PlanoPorta).
   Pede ao servidor o catálogo (aluno.plano_catalogo) e o plano da pessoa (aluno.plano_abrir), prepara os dados e carrega
   as telas, nesta ordem: plano/dados, motor, base, casca, meu-plano, cronograma, formulario, ajustar.
   Expõe window.PlanoEstudos.montar(el, onde, ctx). A cara é a da maquete aprovada (v7). */
(function(){
  'use strict';
  const V = (String((document.currentScript || {}).src || '').match(/[?&]v=([\w.-]+)/) || [])[1] || '0';
  const TELAS = ['motor', 'base', 'casca', 'meu-plano', 'cronograma', 'formulario', 'ajustar'];
  let cat = null, pronto = null, ultima = 0, vez = 0;      // pronto = { quem, dia, assinatura } das telas que estão montadas
  const hoje = function(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const noPlano = function(){ return location.hash.indexOf('#/plano') === 0; };

  async function rpc(sb, nome, args){ const r = await sb.schema('aluno').rpc(nome, args); if(r.error) throw r.error; return r.data; }
  async function catalogo(sb){ const r = await rpc(sb, 'plano_catalogo', { p_assinatura: cat ? cat.assinatura : null }); if(!(r && r.igual)) cat = r; return cat; }

  // os arquivos rodam em ordem; rodar de novo refaz as telas do zero (virou o dia, trocou a conta ou mudou o catálogo)
  function script(nome){
    return new Promise(function(ok, falha){
      const s = document.createElement('script'); s.src = 'plano/' + nome + '.js?v=' + V; s.async = false; s.dataset.plano = nome;
      s.onload = function(){ ok(); }; s.onerror = function(){ s.remove(); falha(new Error('não baixou plano/' + nome + '.js')); };
      document.head.appendChild(s);
    });
  }
  async function telas(ctx){
    if(!window.PlanoDados) await script('dados');
    document.querySelectorAll('script[data-plano]').forEach(function(s){ if(s.dataset.plano !== 'dados') s.remove(); });
    window.PlanoDados.prepara(cat, ctx);
    await Promise.all(TELAS.map(script));
  }

  function casa(el){ el.className = 'pe-raiz'; el.innerHTML = '<nav class="prov-tabs pe-abas" id="peAbas" aria-label="Plano de estudos"></nav><div id="peTela"></div>'; }
  async function montar(el, onde, ctx){
    const eu = ++vez, quem = (ctx.conta() || {}).id, PE = window.PlanoPE;
    const serve = pronto && PE && pronto.quem === quem && pronto.dia === hoje();
    // já estava aberto há pouco: volta na hora, do jeito que a pessoa deixou
    if(serve && (Date.now() - ultima < 120000 || PE.porSalvar())){ casa(el); PE.vai(onde); return; }
    try{
      ctx.abrir = function(){ return rpc(ctx.sb, 'plano_abrir'); };
      const x = await Promise.all([catalogo(ctx.sb), ctx.abrir()]);
      if(eu !== vez) return;
      if(!(serve && pronto.assinatura === cat.assinatura)) await telas(ctx);
      if(eu !== vez || !el.isConnected) return;
      pronto = { quem: quem, dia: hoje(), assinatura: cat.assinatura }; ultima = Date.now();
      casa(el); window.PlanoPE.abre(x[1], onde);
    }catch(e){
      if(eu !== vez || !el.isConnected) return;
      console.warn('[plano]', e && e.message);
      el.innerHTML = '<div class="s-label">Plano de estudos · CACD</div><h1 class="s-title pe-titulo">Meu plano</h1><p class="pe-lead">Não consegui abrir o plano agora. Confira a internet e <a class="pe-link" href="#/plano" data-pe="denovo">tente de novo</a>.</p>';
      el.querySelector('[data-pe="denovo"]').addEventListener('click', function(ev){ ev.preventDefault(); el.innerHTML = '<div class="pe-abrindo">Abrindo o plano…</div>'; montar(el, onde, ctx); });
    }
  }

  // ── os ouvintes do documento: uma vez só, e só para o que é do plano ──
  const meu = function(ev, sel){ const b = ev.target && ev.target.closest ? ev.target.closest(sel) : null; return b && window.PlanoPE && b.closest('.pe-raiz,.pe-drawer,.pe-janela') ? b : null; };
  const age = function(nome, b, ev){ const PE = window.PlanoPE, f = PE.ACOES[nome]; if(f){ f(b, ev); PE.gravaDepois(); } };
  document.addEventListener('click', function(ev){
    const b = meu(ev, '[data-acao]');
    if(b){ if(window.PlanoPE.ACOES[b.dataset.acao]) ev.preventDefault(); age(b.dataset.acao, b, ev); }
    else if(ev.target && ev.target.id === 'peModal') window.PlanoPE.ACOES.fecharModal();
  });
  document.addEventListener('change', function(ev){ const b = meu(ev, '[data-muda]'); if(b) age(b.dataset.muda, b, ev); });
  // os textos longos gravam enquanto a pessoa escreve
  document.addEventListener('input', function(ev){ const b = meu(ev, '[data-escreve]'); if(b) age(b.dataset.escreve, b, ev); });
  document.addEventListener('keydown', function(ev){
    if(!window.PlanoPE || !noPlano()) return;
    if(ev.key === 'Escape') window.PlanoPE.fechaTudo();
    else if((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('[role="button"][data-acao]') && meu(ev, '[data-acao]')){ ev.preventDefault(); ev.target.click(); }
  });
  document.addEventListener('mouseup', function(ev){ const PE = window.PlanoPE; if(PE && PE.OUVE.mouseup && noPlano()) PE.OUVE.mouseup(ev); });
  document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'hidden' && window.PlanoPE && window.PlanoPE.grava && pronto) window.PlanoPE.grava(); });
  window.addEventListener('online', function(){ if(window.PlanoPE && window.PlanoPE.grava && pronto) window.PlanoPE.grava(); });
  window.addEventListener('hashchange', function(){ if(window.PlanoPE && window.PlanoPE.fechaTudo && !noPlano()){ window.PlanoPE.fechaTudo(); if(pronto) window.PlanoPE.grava(); } });
  window.addEventListener('beforeunload', function(ev){ if(pronto && window.PlanoPE && window.PlanoPE.porSalvar && window.PlanoPE.porSalvar()) ev.preventDefault(); });

  window.PlanoEstudos = { montar: montar };
})();
