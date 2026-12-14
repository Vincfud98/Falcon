/* Falcon · Plano de estudos · a entrada (12/12/2026). Carregado só por quem abre #/plano ou tem um plano pedido (index.html,
   PlanoPorta). Pede ao servidor o catálogo (aluno.plano_catalogo) e o plano da pessoa (aluno.plano_abrir), prepara os
   dados e carrega as telas, nesta ordem: plano/dados, motor, base, casca, marcas, guia, meu-plano, cronograma, formulario,
   ajustar, rotina, blocos. Expõe window.PlanoEstudos: montar(el, onde, ctx) desenha a página; baixar(sb, quem) adianta a rede;
   garante(ctx) deixa o plano pronto para o Início e a Rotina; casas(ctx) enche o que a página aberta tiver dele;
   mais(nomes) baixa o que só entra no clique (o PDF);
   com ctx.exemplo (só a equipe, plano/exemplos.js) o plano é o de uma pessoa inventada, e nada se grava;
   equipe(ctx) carrega o mesmo cálculo e as mesmas telas no painel (plano-equipe.js), mais a Sala da diretora.
   A cara é a da maquete aprovada (v7). */
(function(){
  'use strict';
  const V = (String((document.currentScript || {}).src || '').match(/[?&]v=([\w.-]+)/) || [])[1] || '0';
  const TELAS = ['motor', 'base', 'casca', 'marcas', 'guia', 'meu-plano', 'cronograma', 'formulario', 'ajustar', 'rotina', 'blocos'];
  const DA_EQUIPE = ['exemplos', 'sala', 'peso', 'painel'];
  const VALE = 120000;                                     // o que foi pedido ao servidor vale por 2 minutos
  let cat = null, pronto = null, ultima = 0, vez = 0;      // pronto = { quem, dia, assinatura } das telas que estão montadas
  let rede = null, indo = null, porta = null;              // porta = o último ctx (para a virada do dia)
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
  // o que só se baixa no clique (o PDF). Roda de novo se as telas foram refeitas
  function aMais(nomes){ return Promise.all(nomes.map(script)); }
  async function telas(ctx, mais){
    if(!window.PlanoDados) await script('dados');
    document.querySelectorAll('script[data-plano]').forEach(function(s){ if(s.dataset.plano !== 'dados') s.remove(); });
    window.PlanoDados.prepara(cat, ctx);
    await Promise.all(TELAS.concat(mais || []).map(script));
  }

  // só rede, sem precisar das matérias na memória: roda junto com a carga do app
  function baixar(sb, quem){
    if(rede && rede.quem === quem && Date.now() - rede.em < VALE) return rede.p;
    ['dados'].concat(TELAS).forEach(function(n){
      if(document.querySelector('[data-plano-pre="' + n + '"]')) return;
      const l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = 'plano/' + n + '.js?v=' + V; l.dataset.planoPre = n; document.head.appendChild(l);
    });
    const x = rede = { quem: quem, em: Date.now(), p: Promise.all([catalogo(sb), String(quem).indexOf('exemplo:') === 0 ? null : rpc(sb, 'plano_abrir')]) };
    x.p.catch(function(){ if(rede === x) rede = null; });
    return x.p;
  }
  const deQuem = function(ctx){ return (ctx.conta() || {}).id; };
  const serve = function(ctx){ return !!(pronto && window.PlanoPE && pronto.quem === deQuem(ctx) && pronto.dia === hoje()); };
  // ainda vale o que está na memória, sem perguntar ao servidor (o plano de exemplo só existe nela)
  const fresco = function(ctx){ return !!ctx.exemplo || Date.now() - ultima < VALE || porMandar(); };
  const porMandar = function(){ const PE = window.PlanoPE; return PE.porSalvar() || PE.faltaMarcar() > 0; };
  // o plano da pessoa, pronto na memória. O que está na tela e ainda não foi salvo nunca é trocado pelo do servidor
  function garante(ctx){
    const quem = deQuem(ctx); porta = ctx;
    if(serve(ctx) && fresco(ctx)){ window.PlanoPE.atualiza(); return Promise.resolve(window.PlanoPE); }
    if(indo && indo.quem === quem) return indo.p;
    const x = indo = { quem: quem, p: (async function(){
      ctx.abrir = function(){ return rpc(ctx.sb, 'plano_abrir'); };
      const b = await baixar(ctx.sb, quem); rede = null;
      if(deQuem(ctx) !== quem) throw new Error('a conta mudou');
      if(!(serve(ctx) && pronto.assinatura === b[0].assinatura)) await telas(ctx, ctx.exemplo ? ['exemplos'] : null);
      pronto = { quem: quem, dia: hoje(), assinatura: b[0].assinatura }; ultima = Date.now();
      let r = b[1];
      if(ctx.exemplo){ r = window.PlanoPE.EXEMPLOS.abre(ctx.exemplo); ctx.conta = function(){ return r.conta; }; ctx.flash = function(){ return r.flash; }; }
      window.PlanoPE.abre(r);
      return window.PlanoPE;
    })() };
    const fim = function(){ if(indo === x) indo = null; }; x.p.then(fim, fim);
    return x.p;
  }

  function casa(el){ el.className = 'pe-raiz'; el.innerHTML = '<nav class="prov-tabs pe-abas" id="peAbas" aria-label="Plano de estudos"></nav><div id="peTela"></div>'; }
  async function montar(el, onde, ctx){
    const eu = ++vez;
    // já estava aberto há pouco: volta na hora, do jeito que a pessoa deixou
    if(serve(ctx) && fresco(ctx)){ porta = ctx; casa(el); window.PlanoPE.vai(onde); window.PlanoPE.atualiza(); return; }
    try{
      const PE = await garante(ctx);
      if(eu !== vez || !el.isConnected) return;
      casa(el); PE.vai(onde);
    }catch(e){
      if(eu !== vez || !el.isConnected) return;
      console.warn('[plano]', e && e.message);
      el.innerHTML = '<div class="s-label">Plano de estudos · CACD</div><h1 class="s-title pe-titulo">Meu plano</h1><p class="pe-lead">Não consegui abrir o plano agora. Confira a internet e <a class="pe-link" href="#/plano" data-pe="denovo">tente de novo</a>.</p>';
      el.querySelector('[data-pe="denovo"]').addEventListener('click', function(ev){ ev.preventDefault(); el.innerHTML = '<div class="pe-abrindo">Abrindo o plano…</div>'; montar(el, onde, ctx); });
    }
  }
  // o Início e a Rotina: enche as casas com o que já está pronto (sem esperar) e confere o servidor em segundo plano.
  // Devolve se o plano está na tela
  function casas(ctx){
    if(!serve(ctx)) return false;
    porta = ctx; window.PlanoPE.casas();
    if(fresco(ctx)) window.PlanoPE.atualiza();
    else garante(ctx).then(function(PE){ PE.casas(); }, function(e){ console.warn('[plano]', e && e.message); });
    return window.PlanoPE.noDiaADia();
  }
  // a Sala da diretora e o painel (admin.html): nada disto é da pessoa que está na tela, então nenhum dos ouvintes de baixo
  // que salvam ou conferem o dia age (pronto fica vazio). Só recarrega se o catálogo mudou ou se o dia virou. doZero = depois de
  // desfazer: o banco volta a ser igual ao da última leitura (a mesma assinatura), mas a memória já levou a mudança
  let eq = null;
  async function equipe(ctx, doZero){
    if(doZero){ cat = null; eq = null; }
    await catalogo(ctx.sb);
    if(!(eq && window.PlanoPE && eq.assinatura === cat.assinatura && eq.dia === hoje())){ const a = cat.assinatura; await telas(ctx, DA_EQUIPE); eq = { assinatura: a, dia: hoje() }; }
    return window.PlanoPE;
  }
  function sair(){ if(window.PlanoPE && window.PlanoPE.encerra) window.PlanoPE.encerra(); pronto = null; rede = null; indo = null; porta = null; vez++; }

  // ── os ouvintes do documento: uma vez só, e só para o que é do plano ──
  const meu = function(ev, sel){ const b = ev.target && ev.target.closest ? ev.target.closest(sel) : null; return b && window.PlanoPE && b.closest('.pe-raiz,.pe-drawer,.pe-janela') ? b : null; };
  const age = function(nome, b, ev){ const PE = window.PlanoPE, f = PE.ACOES[nome]; if(f){ f(b, ev); PE.gravaDepois(); } };
  document.addEventListener('click', function(ev){
    const b = meu(ev, '[data-acao]');
    if(b){ if(window.PlanoPE.ACOES[b.dataset.acao]) ev.preventDefault(); age(b.dataset.acao, b, ev); }
    else if(ev.target && ev.target.id === 'peModal') window.PlanoPE.ACOES.fecharModal();
    else ouve('toque', ev);
  });
  // a semana em blocos (plano/blocos.js): puxar a borda, arrastar, criar
  const ouve = function(nome, ev){ const PE = window.PlanoPE; return !!(PE && PE.OUVE && PE.OUVE[nome] && PE.OUVE[nome](ev)); };
  ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(function(t){ document.addEventListener(t, function(ev){ ouve(t, ev); }); });
  document.addEventListener('change', function(ev){ const b = meu(ev, '[data-muda]'); if(b) age(b.dataset.muda, b, ev); });
  // os textos longos gravam enquanto a pessoa escreve
  document.addEventListener('input', function(ev){ const b = meu(ev, '[data-escreve]'); if(b) age(b.dataset.escreve, b, ev); });
  document.addEventListener('keydown', function(ev){
    if(!window.PlanoPE || ouve('tecla', ev)) return;
    if(ev.key === 'Escape'){ if(noPlano() || document.querySelector('#peModal.active,.pe-drawer.on')) window.PlanoPE.fechaTudo(); }
    else if((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('[role="button"][data-acao]') && meu(ev, '[data-acao]')){ ev.preventDefault(); ev.target.click(); }
    else if(eq && ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing && ev.target.id === 'chatIn'){ ev.preventDefault(); window.PlanoPE.ACOES.chatEnvia(); }
  });
  document.addEventListener('mouseup', function(ev){ const PE = window.PlanoPE; if(PE && PE.OUVE.mouseup && (noPlano() || eq)) PE.OUVE.mouseup(ev); });
  const naTela = function(){ return noPlano() || !!document.querySelector('#iniPlano,#rtPlanoDia'); };
  // virou o dia com a página aberta: fecha ontem e mostra o dia novo
  let dia0 = hoje();
  function conferDia(){
    if(hoje() === dia0) return; dia0 = hoje();
    if(!pronto || !porta || !window.PlanoPE) return;
    const PE = window.PlanoPE, onde = { aba: PE.ST.aba }, vai = function(){
      if(!porta) return;
      garante(porta).then(function(P2){ P2.fechaTudo(); const el = document.getElementById('peTela'); if(el && noPlano()) P2.vai(onde); else P2.casas(); }, function(e){ dia0 = ''; console.warn('[plano]', e && e.message); });
    };
    Promise.all([PE.grava(), PE.enviaMarcas()]).then(vai, vai);
  }
  document.addEventListener('visibilitychange', function(){
    const PE = window.PlanoPE; if(!PE || !PE.grava || !pronto) return;
    if(document.visibilityState === 'hidden'){ PE.grava(); PE.enviaMarcas(); return; }
    conferDia(); if(pronto.dia === hoje() && naTela()) PE.atualiza();
  });
  setInterval(function(){ if(!pronto || document.visibilityState !== 'visible') return; conferDia(); if(pronto && pronto.dia === hoje() && document.getElementById('iniPlanoCal')) window.PlanoPE.pintaCalendario(); }, 60000);
  window.addEventListener('online', function(){ if(window.PlanoPE && window.PlanoPE.grava && pronto){ window.PlanoPE.grava(); window.PlanoPE.enviaMarcas(); } });
  // a pessoa saiu de uma unidade, resolveu questões ou mexeu nas sessões: o que se marca sozinho se confere
  document.addEventListener('ubq:study-changed', function(ev){ if(pronto && window.PlanoPE && pronto.dia === hoje() && !((ev.detail || {}).origem === 'plano')) window.PlanoPE.atualiza(true); });
  window.addEventListener('hashchange', function(){ if(window.PlanoPE && window.PlanoPE.fechaTudo && !noPlano()){ window.PlanoPE.fechaTudo(); if(pronto) window.PlanoPE.grava(); } });
  // fora da página do plano ninguém é segurado ao sair: as marcações ficam guardadas no aparelho e vão na próxima visita
  window.addEventListener('beforeunload', function(ev){ if(noPlano() && pronto && window.PlanoPE && window.PlanoPE.porSalvar && window.PlanoPE.porSalvar()) ev.preventDefault(); });

  window.PlanoEstudos = { versao: V, mais: aMais, montar: montar, baixar: baixar, garante: garante, casas: casas, sair: sair, equipe: equipe, pronto: function(quem){ return !!(pronto && window.PlanoPE && pronto.quem === quem && pronto.dia === hoje()); } };
})();
