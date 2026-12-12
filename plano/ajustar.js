/* Falcon · Plano de estudos · o painel "Ajustar o plano" (da maquete aprovada, v7).
   Tudo o que a pessoa pode mudar depois, sem refazer o formulário. */
(function(){
  'use strict';
  const PE = window.PlanoPE, M = PE.M, esc = PE.esc, ST = PE.ST, hm = PE.hm, dec = PE.dec;

  // ── v7 (R7-12, R7-13): mudar de estratégia e a duração dos ciclos. As escolhas ficam num rascunho (ST.aj) até a
  // pessoa confirmar: ela vê antes onde o plano termina hoje e onde passa a terminar. Nada reinicia ──
  const copia = function(x){ return x == null ? x : JSON.parse(JSON.stringify(x)); };
  const modoDe = function(a){ return a.planoModo || (a.duracao && !a.teste ? 'prazo' : 'medida'); };
  const anosTxt = function(x){ const o = PE.ESTRATEGIAS.prazos.find(function(p){ return +p.v === +x; }); return o ? o.rot : dec(+x, 1) + ' anos'; };
  const rascunho = function(a){ return ST.aj || (ST.aj = { modo: modoDe(a), duracao: copia(a.duracao) || null, jeito: a.modo, ciclos: copia(a.cicloDur) || {} }); };
  const mesmo = function(x, y){ return JSON.stringify(x || null) === JSON.stringify(y || null); };
  const limpos = function(c){ const o = {}; Object.keys(c || {}).sort().forEach(function(k){ if(c[k]) o[k] = c[k]; }); return o; };
  const muda = function(a){
    const r = rascunho(a);
    return { estrategia: r.modo !== modoDe(a) || (r.modo === 'prazo' && !mesmo(Object.assign({}, r.duracao, { desde: 0 }), Object.assign({}, a.duracao, { desde: 0 }))), ciclos: r.jeito !== a.modo || !mesmo(limpos(r.ciclos), limpos(a.cicloDur)) };
  };
  // os campos que o rascunho muda no plano (em cima do plano de verdade ou da cópia da simulação)
  const aplica = function(r, m){
    return function(x){
      if(m.estrategia){ x.planoModo = r.modo; if(r.modo === 'prazo') x.duracao = copia(r.duracao); }
      if(m.ciclos){ x.modo = r.jeito; x.cicloDur = limpos(r.ciclos); }
    };
  };
  const durTxt = function(o){ return !o ? 'a do plano' : o.u === 'semanas' ? PE.semanas(o.n) : o.n === 1 ? '1 mês' : o.n + ' meses'; };
  const provasAlvo = function(){ const a0 = +PE.HOJE.slice(0, 4); return (PE.CACD || []).map(function(p){ return PE.provaDe(p.ano); }).filter(function(p){ return PE.difDias(PE.HOJE, p.fase1) >= 90 && p.ano <= a0 + 4; }); };
  function blocoEstrategia(a){
    const r = rascunho(a), d = r.duracao || {}, pz = r.modo === 'prazo', op = function(ac, v, on, t){ return '<button class="pe-op' + (on ? ' on' : '') + '" data-acao="' + ac + '" data-v="' + v + '" aria-pressed="' + !!on + '">' + t + '</button>'; };
    return '<section class="pe-aj-b" id="aj-estrategia"><h4>Mudar de estratégia</h4><p class="pe-mini">Hoje: ' + esc(PE.modoRot(a, PE.P)) + '. A vida mudou? O plano muda junto. Nada reinicia: o que você já fez conta, e a mudança vale a partir de <b>hoje</b>.</p>' +
      '<div class="pe-ops">' + op('ajEst', 'prazo', pz, 'Com prazo definido') + op('ajEst', 'medida', !pz, 'Sob medida, no seu ritmo') + '</div>' +
      (pz ? '<span class="pe-mini pe-aj-r">Quanto tempo, a partir de hoje</span><div class="pe-ops">' + PE.ESTRATEGIAS.prazos.map(function(o){ return op('ajAnos', o.v, !d.ateProva && +d.anos === +o.v, esc(o.rot)); }).join('') + '</div>' +
        '<label class="pe-mini pe-aj-r" for="ajProva">ou até a prova de</label><select class="pe-in pe-g-f-sel" id="ajProva" data-muda="ajProva"><option value="">escolha o ano</option>' + provasAlvo().map(function(p){ return '<option value="' + p.ano + '"' + (+d.ateProva === p.ano ? ' selected' : '') + '>CACD ' + p.ano + ' · 1ª fase em ' + PE.dataCurta(p.fase1) + (p.oficial ? '' : ' (data estimada)') + '</option>'; }).join('') + '</select>'
        : '<p class="pe-mini pe-aj-r">O plano segue o tempo que você leva em cada tema e mostra quando você termina.</p>') + '</section>';
  }
  function blocoCiclos(a){
    const r = rascunho(a), op = function(v, t){ return '<button class="pe-op' + (r.jeito === v ? ' on' : '') + '" data-acao="ajJeito" data-v="' + v + '" aria-pressed="' + (r.jeito === v) + '">' + t + '</button>'; };
    const dur = durTxt, l = PE.cicloDurInfo(a, PE.P) || [];
    let h = '<section class="pe-aj-b" id="aj-ciclos"><h4>Os ciclos</h4><div class="pe-ops">' + op('ciclos', 'Em ciclos') + op('integrado', 'Integrado') + '</div>' +
      '<p class="pe-mini pe-aj-r">' + (r.jeito === 'ciclos' ? 'Um grupo de matérias por vez. Cada ciclo dura o que o conteúdo dele pede; se você preferir outra duração, escolha aqui, e o plano distribui as horas para ela.' : 'Todas as matérias na mesma semana, do começo ao fim do plano.') + '</p>';
    if(r.jeito === 'ciclos' && l.length) h += '<ul class="pe-aj-cs">' + l.map(function(c){
      const e = r.ciclos[c.n], v = e ? e.n + '|' + e.u : '', ops = PE.cicloDurOps();
      if(e && !ops.some(function(o){ return o.n === e.n && o.u === e.u; })) ops.push(e);
      return '<li><span class="pe-grow"><b>' + esc(c.nome) + '</b><span class="pe-mini">' + PE.dataCurta(c.ini) + ' a ' + PE.dataCurta(c.fim) + '</span></span><select class="pe-in" data-muda="ajCiclo" data-n="' + c.n + '" aria-label="Duração do ' + esc(c.nome) + '"' + (c.fim < PE.HOJE ? ' disabled' : '') + '><option value="">a do plano (' + PE.meses(c.natural) + ')</option>' +
        ops.map(function(o){ return '<option value="' + o.n + '|' + o.u + '"' + (v === o.n + '|' + o.u ? ' selected' : '') + '>' + dur(o) + '</option>'; }).join('') + '</select></li>';
    }).join('') + '</ul>';
    return h + '</section>';
  }
  // o antes e o depois, com um botão só
  function blocoConfirma(a){
    const m = muda(a); if(!m.estrategia && !m.ciclos) return '';
    const r = rascunho(a), s = PE.simulaMudanca(a, { aplica: aplica(r, m) }), d = PE.difDias(s.fimAntes, s.fimDepois);
    // a aula, a discursiva e a revisão têm tempo próprio: se a duração pedida for menor que o delas, o ciclo fica com o tempo delas
    const pede = m.ciclos && s.a ? (PE.cicloDurInfo(s.a, s.P) || []).filter(function(c){ return c.apertada && c.fim >= PE.HOJE; }) : [];
    return '<div class="pe-aj-ok"><p>Hoje o plano termina em <b>' + PE.dataCurta(s.fimAntes) + '</b>; com a mudança, em <b>' + PE.dataCurta(s.fimDepois) + '</b>' + (d !== 0 ? '.' : m.estrategia && r.modo === 'prazo' ? ': no seu ritmo, você já termina antes desse prazo.' : ' (a data não muda).') + '</p>' +
      (m.ciclos && s.fases && r.jeito === 'ciclos' ? '<p class="pe-mini">' + (PE.ciclosDe(a) || []).map(function(c){ const fs = s.fases.filter(function(f){ return f.nome === c.nome || f.nome === 'Revisão · ' + c.nome; }); return fs.length && fs[fs.length - 1].fim >= PE.HOJE ? esc(c.nome) + ': até ' + PE.dataCurta(fs[fs.length - 1].fim) : ''; }).filter(Boolean).join(' · ') + '</p>' : '') +
      pede.map(function(c){ return '<p class="pe-mini">' + esc(c.nome) + ': as aulas, as discursivas e a revisão dele pedem pelo menos ' + PE.meses(c.dias) + ', e é esse o tempo que o plano usa.</p>'; }).join('') +
      '<p class="pe-mini">Nada reinicia: o que você já fez conta, e a mudança vale a partir de hoje. Ela fica marcada no seu Cronograma.</p>' +
      '<div class="pe-acts"><button class="btn-primary pe-sm" data-acao="ajConfirma">Confirmar a mudança</button><button class="btn-ghost pe-sm" data-acao="ajDesfaz">Deixar como está</button></div></div>';
  }
  // redesenha o painel sem perder o lugar da rolagem
  const deNovo = function(){ const el = document.querySelector('.pe-drawer'), y = el ? el.scrollTop : 0; PE.ACOES.ajustes(); if(el) el.scrollTop = y; };
  PE.ACOES.ajEst = function(b){ const a = PE.A(), r = rascunho(a); r.modo = b.dataset.v; if(r.modo === 'prazo' && !r.duracao) r.duracao = { anos: 2 }; deNovo(); };
  PE.ACOES.ajAnos = function(b){ rascunho(PE.A()).duracao = { anos: +b.dataset.v }; deNovo(); };
  PE.ACOES.ajProva = function(b){ if(!b.value) return; rascunho(PE.A()).duracao = { ateProva: +b.value }; deNovo(); };
  PE.ACOES.ajJeito = function(b){ rascunho(PE.A()).jeito = b.dataset.v; deNovo(); };
  PE.ACOES.ajCiclo = function(b){ const r = rascunho(PE.A()), p = b.value.split('|'); if(b.value) r.ciclos[b.dataset.n] = { n: +p[0], u: p[1] }; else delete r.ciclos[b.dataset.n]; deNovo(); };
  PE.ACOES.ajDesfaz = function(){ ST.aj = null; deNovo(); };
  PE.ACOES.ajConfirma = function(){
    const a = PE.A(), m = muda(a), r = rascunho(a), motivo = m.estrategia ? 'Estratégia nova: ' + (r.modo === 'prazo' ? (r.duracao.ateProva ? 'até a prova de ' + r.duracao.ateProva : 'com prazo de ' + anosTxt(r.duracao.anos)) : 'sob medida, no seu ritmo') + '.' : r.jeito !== a.modo ? (r.jeito === 'ciclos' ? 'O plano passou para ciclos.' : 'O plano passou para estudo integrado.') : 'A duração dos ciclos mudou.';
    ST.aj = null;
    const txt = !m.estrategia && r.jeito !== a.modo ? (r.jeito === 'ciclos' ? 'de todas as matérias juntas para um grupo por vez, em ciclos' : 'de ciclos para todas as matérias na mesma semana')
      : !m.estrategia ? (PE.ciclosDe(a) || []).filter(function(c){ return !mesmo(r.ciclos[c.n], (a.cicloDur || {})[c.n]); }).map(function(c){ return c.nome + ': de "' + durTxt((a.cicloDur || {})[c.n]) + '" para "' + durTxt(r.ciclos[c.n]) + '"'; }).join('; ') : undefined;
    PE.mudarPlano(a, { tipo: m.estrategia ? 'estrategia' : 'ciclos', titulo: !m.estrategia && r.jeito !== a.modo ? 'Novo jeito de estudar' : undefined, txt: txt, aplica: aplica(r, m) }, motivo);
    PE.fecharDrawer(); window.scrollTo(0, 0);
  };

  // ── Ajustar o plano: tudo o que a pessoa pode mudar depois, sem refazer o formulário ──
  // data-v (opcional): 'estrategia' ou 'ciclos' abrem no bloco; 'anos:N' já traz o prazo de N anos no rascunho
  PE.ACOES.ajustes = function(b){
    const a = PE.A(), q = a.flashQuando || 'auto', T = window.PlanoDados.TECNICAS, alvo = b && b.dataset ? b.dataset.v || '' : '';
    if(b) ST.aj = null;
    if(/^anos:/.test(alvo)){ const r = rascunho(a); r.modo = 'prazo'; r.duracao = { anos: +alvo.slice(5) || 2 }; }
    const op = function(acao, v, on, txt){ return '<button class="pe-op' + (on ? ' on' : '') + '" data-acao="' + acao + '" data-v="' + v + '">' + txt + '</button>'; };
    let h = '<span class="s-label">Meu plano</span><h3>Ajustar o plano</h3><p class="pe-mini">Cada mudança refaz o plano e mostra o que andou.</p>' + blocoEstrategia(a) + blocoCiclos(a) + blocoConfirma(a) +
      '<section class="pe-aj-b"><h4>Refazer o teste de ritmo</h4><p class="pe-mini">O seu ritmo muda com o tempo. Refaça o teste quando quiser: as próximas datas seguem o ritmo novo, e o que você já fez continua contando.</p><div class="pe-acts" style="margin-top:.6rem"><button class="btn-ghost pe-sm" data-acao="ajForm" data-v="ritmo">Refazer o teste de ritmo</button></div></section>';
    // v5: o nome da temporada (o mesmo do lápis no Cronograma e no Meu plano)
    const tp = PE.temporadaAtual(a, PE.P);
    h += '<div class="pe-rot" style="margin-top:1.3rem">Nome da temporada</div><p class="pe-mini" style="margin:0 0 .4rem">A temporada ' + tp.n + ' vai de ' + PE.dataCurta(tp.ini) + ' a ' + PE.dataCurta(tp.fim) + '. Dê o nome que quiser (ex.: Nivelamento, Primeira volta).</p>' +
      '<div class="pe-row" style="gap:.5rem"><input class="pe-in" id="ajTemp" maxlength="40" value="' + esc((a.temporadaNomes || {})[tp.n] || '') + '" placeholder="Temporada ' + tp.n + '"><button class="btn-ghost pe-sm" data-acao="ajTempNome" data-v="' + tp.n + '">Salvar o nome</button></div>';
    h += '<div class="pe-rot" style="margin-top:1.3rem">Uma data sua</div><div class="pe-duas"><div><span class="pe-mini">de</span><input class="pe-in" type="date" id="ajDe" value="' + PE.HOJE + '"></div><div><span class="pe-mini">até (igual = um dia)</span><input class="pe-in" type="date" id="ajAte" value="' + PE.HOJE + '"></div></div>' +
      '<input class="pe-in" id="ajNome" placeholder="Nome (ex.: Cirurgia)" style="margin-top:.5rem"><label class="pe-mini" style="display:block;margin-top:.4rem"><input type="checkbox" id="ajAnual"> repete todo ano</label>' +
      '<div class="pe-acts" style="margin-top:.5rem"><button class="btn-ghost pe-sm" data-acao="ajData">Pôr a data</button><a class="pe-link" data-acao="ajForm" data-v="datas">ver todas no calendário</a></div>';
    h += '<div class="pe-rot" style="margin-top:1.3rem">Uma pausa</div><p class="pe-mini" style="margin:0 0 .4rem">Doença, mudança, prova da faculdade: o plano para e recomeça depois, do ponto em que estava.</p><div class="pe-duas"><input class="pe-in" type="date" id="pzDe" value="' + PE.HOJE + '"><input class="pe-in" type="date" id="pzAte" value="' + M.iso(M.soma(M.D(PE.HOJE), 6)) + '"></div>' +
      '<div class="pe-acts" style="margin-top:.5rem"><button class="btn-ghost pe-sm" data-acao="ajPausa">Pausar</button></div>' +
      ((a.pausas || []).length ? '<ul class="pe-lista">' + a.pausas.map(function(p, i){ return '<li><span class="pe-grow">Pausa ' + PE.dataCurta(p.de) + ' a ' + PE.dataCurta(p.ate) + '</span><a class="pe-link" data-acao="ajTiraPausa" data-v="' + i + '">tirar</a></li>'; }).join('') + '</ul>' : '');
    h += '<div class="pe-rot" style="margin-top:1.3rem">Jeito de estudar</div>' +
      '<label class="pe-caixa"><input type="checkbox" data-acao="ajQ"' + (a.qAntes ? ' checked' : '') + '><span>Lembrete de passar os olhos nas questões antes de ler<span class="pe-mini" style="display:block">a ordem da unidade não muda</span></span></label>';
    if(a.flash !== 'nao'){
      h += '<div class="pe-rot" style="margin-top:1.3rem">Flashcards ' + esc(PE.NOME_FLASH[a.flash] || '') + '</div>';
      if(a.flash !== 'falcon') h += '<div class="pe-duas"><div><span class="pe-mini">cartões por dia</span><input class="pe-in" type="number" min="0" id="ajCart" value="' + a.cartoes + '"></div><div><span class="pe-mini">segundos por cartão</span><input class="pe-in" type="number" min="5" id="ajSeg" value="' + a.segCarta + '"></div></div>' +
        '<div class="pe-acts" style="margin-top:.5rem"><button class="btn-ghost pe-sm" data-acao="ajFlash">Atualizar</button></div>';
      else h += '<p class="pe-mini" style="margin:0">O tempo segue a sua pilha do dia: hoje ' + a.cartoes + ' cartões, ' + PE.minFlash(a) + ' min.</p>';
      h += '<span class="pe-mini" style="display:block;margin-top:.7rem">Quando a revisão por flashcards acontece no seu dia</span><div class="pe-ops" style="margin-top:.3rem">' + op('ajFlashQ', 'auto', q === 'auto', 'A plataforma escolhe') + op('ajFlashQ', 'cab', q === 'cab', 'No começo') + op('ajFlashQ', 'fim', q === 'fim', 'Depois de estudar') + op('ajFlashQ', 'duas', q === 'duas', 'Duas vezes') + '</div>';
    }
    // técnicas: trocar aqui abre o convite para conversar com a diretora (retorno 2, ponto 3)
    h += '<div class="pe-rot" style="margin-top:1.3rem">Técnicas que você usa</div><div class="pe-ops">' + T.lista.filter(function(t){ return !t.fora; }).map(function(t){ return op('ajTec', t.id, !!a.tecnicas[t.id], esc(t.nome)); }).join('') + '</div>';
    if(ST.ajTecMudou) h += '<div class="pe-aviso" style="margin-top:.8rem"><div><b>Quer falar com a diretora pedagógica para relatar sua experiência e possível mudança de estratégia?</b><div class="pe-acts" style="margin-top:.6rem">' + PE.botaoAgenda(true) + '</div></div></div>';
    h += '<div class="pe-rot" style="margin-top:1.3rem">Mais</div><div class="pe-acts" style="margin-top:0;flex-wrap:wrap"><button class="btn-ghost pe-sm" data-acao="ajForm" data-v="semana">Mudar a grade da semana</button><button class="btn-ghost pe-sm" data-acao="ajForm" data-v="materiais">Mudar materiais e cursos</button></div>' +
      '<p class="pe-mini" style="margin-top:1rem">Mudou muita coisa (de fase, de emprego)? Peça um plano novo no formulário: ele volta para a diretora.</p>';
    PE.drawer(h);
    const el = document.querySelector('.pe-drawer'), sec = alvo === 'ciclos' ? document.getElementById('aj-ciclos') : null;
    if(b && el) el.scrollTop = sec ? Math.max(0, sec.offsetTop - 20) : 0;
  };
  const refaz = function(msg){ PE.fecharDrawer(); PE.recalcular(msg); window.scrollTo(0, 0); };
  PE.ACOES.ajData = function(){
    const a = PE.A(), de = PE.$('#ajDe').value, ate = PE.$('#ajAte').value || de, nome = PE.$('#ajNome').value.trim() || 'Data sua';
    if(!de || ate < de){ PE.toast('Confira as datas: o fim não pode vir antes do começo.'); return; }
    a.datas.push({ de: de, ate: ate, nome: nome, anual: PE.$('#ajAnual').checked });
    refaz('Data nova: ' + nome + '.');
  };
  PE.ACOES.ajPausa = function(){
    const a = PE.A(), de = PE.$('#pzDe').value, ate = PE.$('#pzAte').value;
    if(!de || !ate || ate < de){ PE.toast('Confira as datas da pausa.'); return; }
    a.pausas = (a.pausas || []).concat([{ de: de, ate: ate, motivo: 'Pausa' }]);
    refaz('Pausa de ' + PE.dataCurta(de) + ' a ' + PE.dataCurta(ate) + '.');
  };
  PE.ACOES.ajTiraPausa = function(b){ PE.A().pausas.splice(+b.dataset.v, 1); refaz('Pausa tirada.'); };
  PE.ACOES.ajQ = function(){ const a = PE.A(); a.qAntes = !a.qAntes; refaz(a.qAntes ? 'Lembrete de questões antes de ler: ligado.' : 'Lembrete de questões antes de ler: desligado.'); };
  PE.ACOES.ajFlash = function(){
    const a = PE.A(); a.cartoes = Math.max(0, +(PE.$('#ajCart') || {}).value || 0); const sg = PE.$('#ajSeg'); if(sg) a.segCarta = Math.max(5, +sg.value || 60);
    refaz('Flashcards: ' + PE.minFlash(a) + ' min por dia.');
  };
  PE.ACOES.ajFlashQ = function(b){ const a = PE.A(); if((a.flashQuando || 'auto') === b.dataset.v) return; a.flashQuando = b.dataset.v; refaz('Flashcards: ' + b.textContent.toLowerCase() + '.'); };
  PE.ACOES.ajTec = function(b){ const a = PE.A(); a.tecnicas[b.dataset.v] = !a.tecnicas[b.dataset.v]; a._tecEscolheu = true; ST.ajTecMudou = true; deNovo(); };
  PE.ACOES.ajTempNome = function(b){ const a = PE.A(), n = +b.dataset.v; PE.nomeTemporada(a, n, PE.$('#ajTemp').value); PE.render(); deNovo(); PE.toast('A temporada ' + n + ' agora se chama "' + ((a.temporadaNomes || {})[n] || 'Temporada ' + n) + '".'); };
  PE.ACOES.ajForm = function(b){ PE.fecharDrawer(); PE.irForm(b.dataset.v); };
})();
