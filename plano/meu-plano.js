/* Falcon · Plano de estudos · "Meu plano" (da maquete aprovada, v7): a página do plano no formato do Notion do dono (ciclos em sanfona com a
   foto da grade, a semana em horas, galeria de matérias, a ficha de cada matéria, pesos e horas),
   mais o diagnóstico, a equação por tema, o plano vivo, as próximas duas semanas e as dicas. */
(function(){
  'use strict';
  const PE = window.PlanoPE, M = PE.M, esc = PE.esc, ST = PE.ST, hm = PE.hm, dec = PE.dec;

  // ── contas que várias telas usam ──
  PE.faseDe = function(P, k){ return P.fases.find(function(f){ return k >= f.ini && k <= f.fim; }) || P.fases.find(function(f){ return f.ini > k; }) || P.fases[P.fases.length - 1]; };
  const FEZ = PE.FEZ = { f: 1, p: 1 };
  PE.feitoAte = function(P, k){
    // minutos cumpridos por matéria até o dia k (exclusive), mais o que foi marcado hoje
    const f = {};
    P.dias.forEach(function(d){
      if(d.data > k) return;
      d.sessoes.forEach(function(s, i){
        if(d.data === PE.HOJE && !FEZ[PE.estadoDe(s, d.data, i)]) return;   // dos dias que passaram, s.itens já é só o que foi feito
        s.itens.forEach(function(it){ f[it.t.sig] = (f[it.t.sig] || 0) + it.min; });
      });
    });
    return f;
  };
  PE.ULTNOTA = function(a, s){ const u = (a.provas || []).slice(-1)[0]; return u ? (u.notas || {})[PE.SIG[s] || s] : null; };
  PE.matsPlano = function(P){ return ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP', 'LPL', 'RED', 'ING', 'FRA', 'ESP'].filter(function(s){ return P.estudo[s] > 0; }); };

  // cartão de matéria: a MESMA marcação do catálogo da plataforma
  const IC = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>';
  PE.cardFalcon = function(sig, pct, horasPlano){
    const c = PE.CURSO[sig], un = (window.PlanoDados.UNIDADES[sig] || []).filter(function(u){ return u.pub; });
    const it = un.reduce(function(t, u){ return t + u.it; }, 0);
    return '<a class="catalog-card" data-acao="abrirMateria" data-v="' + sig + '"><div class="catalog-card-cover" style="background-image:url(' + PE.cssUrl(c.capa) + ')">' +
      '<div class="cprog"><div class="cprog-fill" style="width:' + pct + '%"></div><span class="cprog-label">' + pct + '% do plano</span></div>' +
      '<div class="catalog-card-tier catalog-tier-full">Acesso completo</div>' +
      '<button class="catalog-card-avatar catalog-card-avatar-btn" title="' + esc(c.prof) + '" type="button">' + (c.foto ? '<img src="' + esc(c.foto) + '" alt="">' : '<span style="font-family:var(--serif);font-size:1.3rem;color:var(--accent)">?</span>') + '</button>' +
      '<div class="catalog-card-cover-title"><h3>' + esc(PE.NOME[sig].split(' · ')[0]) + '</h3><div class="ccc-sub"></div></div></div>' +
      '<div class="catalog-card-body tem-foto"><p class="catalog-card-desc">' + esc(c.desc) + '</p><div class="catalog-card-coordinator">' + esc(c.prof) + '</div>' +
      '<div class="catalog-card-stats"><span class="catalog-card-stat">' + IC + '<strong>' + un.length + '</strong> unidades</span><span class="catalog-card-stat">' + IC + '<strong>' + it + '</strong> itens</span>' +
      '<span class="catalog-card-stat">' + IC + '<strong>' + Math.round(horasPlano) + ' h</strong> no plano</span></div></div>' +
      '<div class="catalog-card-footer"><span class="catalog-card-cta">Acessar curso</span></div></a>';
  };
  PE.cardFora = function(c, mats, idx){
    return '<div class="catalog-card pe-fora"><div class="catalog-card-cover"' + (c.capa ? ' style="background-image:url(' + esc(c.capa) + ')"' : '') + '>' +
      '<div class="catalog-card-tier">Curso de fora</div><div class="catalog-card-cover-title"><h3>' + esc(c.nome) + '</h3><div class="ccc-sub">' + esc(c.empresa || '') + '</div></div></div>' +
      '<div class="catalog-card-body"><p class="catalog-card-desc">O plano dá o prazo de cada tema; você estuda pelo curso.</p>' +
      '<div class="pe-mats-fora">' + mats.map(function(s){ return PE.NOME[s].split(' · ')[0]; }).join(' · ') + '</div></div>' +
      '<div class="pe-fora-acts"><a data-acao="foraLink" data-v="' + idx + '">' + (c.link ? 'Abrir o curso' : 'Pôr o link do curso') + '</a><a data-acao="foraEditar" data-v="' + idx + '">Trocar nome e capa</a></div></div>';
  };

  // a ordem dos dias da semana, a partir do dia em que a semana da pessoa começa
  PE.ordemSemana = function(a){ const s0 = PE.semIni(a); return [0, 1, 2, 3, 4, 5, 6].map(function(i){ return (s0 + i) % 7; }); };
  // a semana em horas (colunas = dias, a partir do dia em que a semana da pessoa começa; os blocos seguem a grade pintada)
  // nomes curtos para caber na coluna do dia (o nome inteiro fica no "title")
  const CURTO = { HB: 'Hist. do Brasil', HM: 'Hist. Mundial', PI: 'Pol. Internacional', DIR: 'Direito Interno', DIP: 'DIP', LP: 'Port. gramática', LPL: 'Port. leitura', RED: 'Port. redação' };
  PE.semanaHtml = function(sem, a, H){
    H = H || 22;
    // cada pedaço de sessão nas horas em que ele cai (a mesma conta da Rotina e da agenda)
    const ordem = PE.ordemSemana(a), bl = [0, 1, 2, 3, 4, 5, 6].map(function(d){ return PE.BLOCOS.deSem([0, 1, 2, 3, 4, 5, 6].map(function(x){ return x === d ? sem[d] : null; }), a); });
    let i0 = PE.SLOTS, i1 = 0;
    a.grade.forEach(function(gr){ const f = gr.indexOf('e'); if(f < 0) return; i0 = Math.min(i0, f); i1 = Math.max(i1, gr.lastIndexOf('e') + 1); });
    bl.forEach(function(l){ l.forEach(function(b){ i0 = Math.min(i0, Math.floor(b.ini / 30)); i1 = Math.max(i1, Math.ceil((b.ini + b.dur) / 30)); }); });
    if(i1 <= i0) return '<p class="pe-mini">Pinte a sua grade no formulário.</p>';
    i0 -= i0 % 2; i1 += i1 % 2;
    let h = '<div class="pe-semana"><div class="hd"></div>' + ordem.map(function(d){ const t = bl[d].reduce(function(x, b){ return x + b.dur; }, 0); return '<div class="hd">' + PE.DIAS[d] + '<b>' + (t ? hm(t) : 'livre') + '</b></div>'; }).join('');
    h += '<div>';
    for(let i = i0; i < i1; i++) h += '<div class="hr" style="height:' + H + 'px;box-sizing:border-box;' + (i % 2 ? 'border-top-color:transparent' : '') + '">' + (i % 2 ? '' : PE.hora(i)) + '</div>';
    h += '</div>';
    ordem.forEach(function(d){
      const gr = a.grade[d];
      h += '<div class="col">';
      for(let i = i0; i < i1; i++) h += '<div class="lin' + (i % 2 ? '' : ' h') + '" style="height:' + H + 'px;box-sizing:border-box"></div>';
      // trabalho e compromisso: faixas cinza, só dentro da janela mostrada
      for(let i = i0; i < i1; i++){
        if(gr[i] !== 'w' || gr[i - 1] === 'w' && i > i0) continue;
        let j = i; while(j < i1 && gr[j] === 'w') j++;
        h += '<div class="pe-blk w" style="top:' + ((i - i0) * H + 1) + 'px;height:' + ((j - i) * H - 2) + 'px"><b>Trabalho</b></div>';
      }
      bl[d].forEach(function(b){
        // a altura é a do tempo de verdade: uma sessão de 15 min ocupa meia linha e não cobre a seguinte
        const top = (b.ini / 30 - i0) * H, alt = Math.max(6, b.dur / 30 * H - 2), curto = alt < 18;
        const nome = b.sig === 'REV' ? 'Revisão da semana' : b.sig === 'FC' ? 'Flashcards' : CURTO[b.sig] || PE.NOME[b.sig] || b.sig;
        h += '<div class="pe-blk' + (b.sig === 'REV' ? ' rev' : '') + (curto ? ' curto' : '') + '" style="--c:' + (PE.COR[b.sig] || '#888') + ';top:' + (top + 1) + 'px;height:' + alt + 'px" title="' + esc((PE.NOME[b.sig] || nome) + ' · ' + PE.BLOCOS.rel(b.ini) + ' a ' + PE.BLOCOS.rel(b.ini + b.dur) + ' (' + hm(b.dur) + ')') + '">' +
          '<b>' + esc(nome) + '</b>' + (alt > 30 ? '<span>' + hm(b.dur) + '</span>' : '') + '</div>';
      });
      h += '</div>';
    });
    return h + '</div>';
  };

  // a sigla dentro de uma bolinha na cor da matéria (retorno 3, ponto 8). Na plataforma, a cor é a que o aluno
  // escolheu para a matéria (a mesma de Conexões).
  PE.tinta = function(hex){
    const m = String(hex).match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i); if(!m) return '#0d0e12';
    const l = [m[1], m[2], m[3]].map(function(x){ const c = parseInt(x, 16) / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] > 0.18 ? '#0d0e12' : '#f4efe6';
  };
  PE.bolinha = function(sig){
    const c = PE.COR[sig] || '#8a8a8a', s = sig === 'LPL' || sig === 'RED' ? 'LP' : sig === 'SIM' ? 'SIM' : sig;
    return '<span class="pe-bol" style="--c:' + c + ';color:' + PE.tinta(c) + '" title="' + esc(PE.NOME[sig] || sig) + '">' + esc(s) + '</span>';
  };

  // uma tarefa (linha) e um dia inteiro (bloco), no plano e no Início
  PE.linhaTarefa = function(k, s, i, dia, opt){
    opt = opt || {};
    const pode = !!opt.marcar && PE.podeMarcar(PE.A()), ehHoje = k === PE.HOJE, e = PE.estadoDe(s, k, i), au = ehHoje && pode ? PE.autoDe(s, k, i) : null, feito = e === 'f', v = k + '|' + i;
    const sg = PE.bolinha(s.sig), ep = s.emParte != null ? s.emParte : null, marca = ehHoje && pode && ep == null && !s.naoDeu;
    const ck = !ehHoje || !pode || ep != null ? '<span></span>' : s.extra || (feito && (s.auto || (au && au.completo))) ? '<span class="ck on fixo"' + (s.extra ? '' : ' title="marcado sozinho"') + '>' + PE.CHECK + '</span>' : PE.caixinha(v, feito);
    // v5 (ponto 3): "não deu" em vermelho só olhando para trás; o dia de hoje nunca fica vermelho
    const cls = 'pe-tar' + (feito ? ' feito' : '') + (ep != null ? ' parte' : '') + (s.naoDeu ? ' adiado' + (k < PE.HOJE ? ' nd' : '') : '') + (s.extra ? ' extra' : ''), volta = pode && ehHoje ? ' ' + PE.desfazer(v) : '';
    if(s.naoDeu) return '<div class="' + cls + '"><span></span>' + sg + '<div><div class="tt">' + esc((PE.NOME[s.sig] || s.sig).split(' · ')[0]) + ' · Não deu</div><div class="dt">A tarefa continua na fila, e o resto do plano andou sozinho.' + volta + '</div></div><div class="mn">' + hm(s.min) + '</div></div>';
    // v7 (R7-14): a sessão fixa com passos (a revisão da semana, a folha em branco) mostra os passos, como as outras tarefas
    const fx = PE.textoSessao(s, dia), gs = PE.gruposDe(s, dia), passos = marca ? PE.passosDe(k, i, gs, s) : null;
    let corpo;
    if(fx && !gs.some(function(g){ return (g.linhas || []).length; })) corpo = '<div class="tt">' + esc(fx.titulo) + '</div><div class="dt">' + esc(fx.det) + '</div>';
    else if(fx) corpo = PE.gruposHtml(gs, { semBol: true, passos: passos });
    else if(!s.itens.length) corpo = '<div class="tt">' + esc(PE.NOME[s.sig] || s.sig) + (s.revisaoLivre ? ': revisão livre' : '') + '</div><div class="dt">' + (s.espera ? 'a discursiva ' + esc(s.espera.cod) + ' espera a sessão mais longa da semana; use o tempo para refazer itens errados da matéria' : 'tempo livre da matéria') + '</div>';
    else {
      // v5 (pontos 2, 6 e 8): a unidade é o pai; leitura, aulas (com título e professor) e questões, recuadas
      const marcos = s.itens.filter(function(it){ return it.t.tipo === 'marco'; });
      corpo = (s.adiantou ? PE.tagAdiantou(s, k) : '') + PE.gruposHtml(gs, { semBol: true, passos: passos }) +
        (marcos.length ? '<ul class="sub">' + marcos.map(function(it){ return '<li>' + esc(it.t.txt) + '</li>'; }).join('') + '</ul>' : '');
      if(s.de) corpo += '<div class="dt" style="color:var(--text-mute)">no tempo de ' + esc(PE.NOME[s.de] || s.de) + ', que já fechou o ciclo</div>';
    }
    if(ep != null) corpo += '<div class="pe-st parte">Feito em parte: ' + hm(ep) + ' de ' + hm(s.min) + '. O resto voltou para a fila.' + volta + '</div>';
    else if(s.extra && !s.adiantou) corpo += PE.extraHtml(s, k);
    if(marca) corpo += PE.autoStatus(s, k, i);
    if(marca && !s.extra) corpo += PE.tudoHojeHtml(s, i);
    if(pode && k > PE.HOJE) corpo += PE.jaFizHtml(s, k);
    const acts = marca && !s.extra && !feito ? PE.actsTarefa(s, v) : '';
    return '<div class="' + cls + '">' + ck + sg + '<div>' + corpo + '</div><div class="mn">' + hm(s.min) + acts + '</div></div>';
  };
  // as peças que o Início, a Rotina e o Meu plano usam iguais
  PE.caixinha = function(v, on){ return '<span class="ck' + (on ? ' on' : '') + '" data-acao="tick" data-v="' + v + '" role="button" tabindex="0" aria-pressed="' + !!on + '" aria-label="' + (on ? 'feito; clique para desmarcar' : 'marcar como feito') + '" title="' + (on ? 'feito' : 'marcar como feito') + '">' + PE.CHECK + '</span>'; };
  PE.desfazer = function(v){ return '<a class="pe-link" data-acao="desmarca" data-v="' + v + '">desfazer</a>'; };
  PE.actsTarefa = function(s, v){ return s.fixo ? '' : '<a data-acao="emParte" data-v="' + v + '">feito em parte</a><a data-acao="naoDeu" data-v="' + v + '">não deu</a>'; };
  PE.extraHtml = function(s, k){ return (s.desc ? '<div class="dt pe-extra-desc">' + esc(s.desc) + '</div>' : '') + (s.ch && PE.podeMarcar(PE.A()) ? '<div class="pe-adt"><a class="pe-link" data-acao="tiraExtra" data-v="' + k + '|' + esc(s.ch) + '">tirar este registro</a></div>' : ''); };
  PE.blocoDia = function(d, opt){
    const ehHoje = d.data === PE.HOJE, dt = M.D(d.data);
    const tot = d.sessoes.reduce(function(t, s){ return t + (s.naoDeu ? 0 : s.min); }, 0);
    let h = '<div class="pe-dia' + (ehHoje ? ' hoje' : '') + '"><div class="q"><span class="w">' + (ehHoje ? 'hoje' : PE.DIAS[dt.getDay()]) + '</span><span class="d">' + dt.getDate() + '</span>' +
      '<span class="t">' + PE.MESES[dt.getMonth()].slice(0, 3) + (tot ? ' · ' + hm(tot) : '') + '</span></div><div>';
    // ponto 9: sem o "(data sua)"; o nome da data já diz o que é
    if(!d.sessoes.length) h += '<div class="folga">' + (d.folga ? esc(d.folga.nome) : 'Dia livre na sua grade') + '</div>';
    else h += (d.folga && d.sessoes.some(function(s){ return s.extra; }) ? '<div class="pe-mini" style="margin-bottom:.3rem">' + esc(d.folga.nome) + ': você estudou a mais neste dia</div>' : '') + d.sessoes.map(function(s, i){ return PE.linhaTarefa(d.data, s, i, d, opt); }).join('');
    return h + '</div></div>';
  };

  // ── a página ──
  // ícones do cabeçalho (os botões são o .icon-btn da página da unidade, com ícone: retorno 3, ponto 1)
  const ICO = {
    pdf: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>',
    ajustar: '<svg viewBox="0 0 24 24"><path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/></svg>',
    mentor: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    agenda: '<svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    adiantar: '<svg viewBox="0 0 24 24"><path d="M5 5l7 7-7 7M13 5l7 7-7 7"/></svg>'
  };
  // a capa do dia (ponto 1): a matéria da primeira sessão de estudo do dia; em dia de folga, a do ciclo

  // v7 (R7-4): a capa do curso da Falcon só para quem tem a matéria na Falcon; com outro curso, a capa que a pessoa
  // pôs nele; sem nenhuma, uma capa neutra (as linhas do mapa)
  const capaHeroi = function(a, P){
    const de = function(s){
      const k = PE.SIG[s] || s; if(!PE.CURSO[k]) return null;
      if(a.falcon[k]) return { url: PE.CURSO[k].capa, rot: PE.NOME[s] };
      const c = PE.cursoDe(a, s); return c && c.capa ? { url: c.capa, rot: c.nome, outra: true } : null;
    };
    const d = PE.diaDe(PE.HOJE, P), hoje = d ? d.sessoes.filter(function(s){ return !s.fixo && !s.naoDeu && !s.evento; }).map(function(s){ return s.sig; }) : [];
    return hoje.concat(PE.faseDe(P, PE.HOJE).mats || [], PE.MATS).filter(function(s){ return PE.noPlano(a, s); }).map(de).find(Boolean) || { url: '', rot: '' };
  };

  PE.TELAS.plano = function(el){
    const a = PE.A(), P = PE.P, f = PE.faseDe(P, PE.HOJE), sem = PE.BLOCOS.semanaDe(P, PE.HOJE);
    const capa = capaHeroi(a, P);
    const hs = PE.horasSemana(a), feito = PE.feitoAte(P, PE.HOJE);
    const ped = a.pedido, liberado = ped.status === 'liberado', rasc = ped.status === 'rascunho';
    // sem nenhuma hora pintada ainda não há plano: a página convida para o formulário
    if(!PE.temHoras(a)){ el.innerHTML = PE.semPlanoHtml(a); return; }
    let h = '<div class="unit-hero unit-capa pe-capa-plano' + (capa.url ? (capa.outra ? ' pe-capa-outra' : '') : ' pe-capa-neutra') + '"><div class="unit-capa-img"' + (capa.url ? ' style="background-image:url(' + esc(capa.url) + ')"' : '') + '></div><div class="unit-capa-over"></div>' +
      '<div class="unit-capa-topo"><div class="unit-capa-crumb"><a href="#/inicio">Início</a><span class="bc-sep">/</span><b>Meu plano</b></div><div class="unit-capa-num">' + (PE.ehEtapa(f) ? 'E' + f.nome.replace(/\D/g, '') : f.ciclo ? 'C' + f.ciclo : '∞') + '</div></div>' +
      '<div class="unit-capa-base"><span class="s-label">Plano de estudos · CACD</span><h1 class="s-title">' + (a.nome ? 'O plano de ' + esc(a.nome.split(' ')[0]) : 'O meu plano') + '</h1>' +
      '<div class="unit-capa-fichas">' + [
        (a.inicio > PE.HOJE ? 'começa em ' : 'começou em ') + PE.dataCurta(a.inicio), 'agora: ' + f.nome, hm(hs * 60) + ' por semana', 'fim do plano: ' + PE.mesAno(P.fim), a.modo === 'ciclos' ? (a.ciclosModo === 'meus' ? 'ciclos montados por você' : 'Ciclo Ubique') : a.modo === 'sequencia' ? PE.jeitoRot(a, P).toLowerCase() : 'estudo integrado',
        PE.modoRot(a, P)
      ].concat(PE.seloMaterias(a) ? [PE.seloMaterias(a)] : []).map(function(x){ return '<span class="unit-capa-ficha">' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<div class="pe-status"><span class="pe-dot"' + (liberado ? '' : ' style="--c:var(--amber)"') + '></span>' + (liberado ? 'Revisado e liberado ' + (ped.por === 'liberação automática' ? 'automaticamente (7 dias úteis sem revisão)' : 'por ' + esc(ped.por)) + ' em ' + PE.dataCurta(ped.liberadoEm) : rasc ? 'Rascunho: confira as respostas e peça o plano no último passo do formulário. <a class="pe-link" data-acao="irPasso" data-v="pedido">Ir para o último passo</a>' : ped.status === 'reaberto' ? 'A diretora pedagógica, Andrea Marinho, reabriu o seu formulário. <a class="pe-link" data-acao="irPasso" data-v="pedido">Ver o que ela escreveu</a>' : 'Com a diretora pedagógica, Andrea Marinho: liberação até ' + PE.dataCurta(ped.ate || PE.diasUteis(ped.em, 7)) + '. Você já pode ver como ele está ficando.') + '</div>' +
      '<div class="unit-capa-acoes"><div class="unit-actions">' +
        '<button class="icon-btn" data-acao="pdf">' + ICO.pdf + 'Baixar em PDF</button>' +
        '<button class="icon-btn" data-acao="ajustes">' + ICO.ajustar + 'Ajustar o plano</button>' +
        '<button class="icon-btn" data-acao="mentor">' + ICO.mentor + 'Falar com o mentor</button>' +
        '<a class="icon-btn" href="' + PE.AGENDA + '" target="_blank" rel="noopener">' + ICO.agenda + 'Agendar acompanhamento com Andrea Marinho</a>' +
      '</div>' + (capa.rot ? '<span class="unit-capa-lado">capa de hoje: ' + esc(capa.rot) + '</span>' : '') + '</div></div></div>';
    h += '<div class="pe-page" style="margin-top:2rem">';
    // v7 (R7-8): uma temporada por vez. A próxima só aparece no fim desta
    if(PE.HOJE > P.fim){ el.innerHTML = h + PE.fimTemporadaHtml(a, P) + '</div>'; return; }
    if(PE.aviso) h += '<div class="pe-aviso"><div><b>O plano se refez.</b> ' + esc(PE.aviso) + '</div></div>';
    if(ped.ajustes && ped.ajustes.length) h += '<div class="pe-aviso"><div><b>Nota da diretora pedagógica:</b> ' + ped.ajustes.slice(-5).map(esc).join(' ') + '</div></div>';
    h += boasVindasHtml(a, P);
    h += diagHtml(a, P);
    h += PE.planoCardHtml(a, P);
    const totMin = Object.keys(P.estudo).reduce(function(t, s){ return t + P.estudo[s]; }, 0);
    // v7 (R7-7): o tempo que a pessoa escreveu vira um convite: o plano com prazo definido cabe no tempo que ela escolher
    if(a.metaAnos && (P.meta || {}).modo !== 'prazo' && PE.difDias(a.inicio, P.fim) > a.metaAnos * 365 + 30){
      h += '<div class="pe-aviso pe-convite"><div><b>Você escreveu que quer passar em uns ' + a.metaAnos + ' anos.</b> O plano com prazo definido organiza o edital inteiro nesse tempo, na profundidade que ele permitir. Dá para mudar quando quiser: o que você já fez conta, e nada reinicia.' +
        '<div class="pe-acts" style="margin-top:.7rem"><button class="btn-ghost pe-sm" data-acao="ajustes" data-v="anos:' + a.metaAnos + '">Ver o plano em ' + a.metaAnos + ' anos</button></div></div></div>';
    }
    // números
    const hoje = PE.diaDe(PE.HOJE), minHoje = hoje ? hoje.sessoes.reduce(function(t, s){ return t + (s.naoDeu ? 0 : s.min); }, 0) : 0;
    const c1 = P.fases.find(function(x){ return x.tipo === 'estudo' && x.fim >= PE.HOJE; }) || P.fases.find(function(x){ return x.tipo === 'estudo'; });
    h += '<div class="pe-kpis">' +
      kpi('Hoje', minHoje ? hm(minHoje) : a.inicio > PE.HOJE ? 'ainda não' : 'folga', a.inicio > PE.HOJE ? 'começa em ' + PE.dataCurta(a.inicio) : hoje && hoje.folga ? hoje.folga.nome + (minHoje ? ': só os flashcards' : '') : (hoje ? hoje.sessoes.filter(function(s){ return !s.fixo; }).map(function(s){ return PE.SIG[s.sig] || s.sig; }).filter(function(x, i, l){ return l.indexOf(x) === i; }).join(', ') : '')) +
      kpi('Por semana', hm(hs * 60), PE.blocosDe(a) && PE.blocosDe(a).horas ? 'na semana que você arrumou' : 'pintado por você na grade') +
      kpi(a.modo === 'ciclos' ? 'Fim do ' + c1.nome.split(' · ')[0].toLowerCase() : PE.ehEtapa(c1) ? 'Fim da ' + c1.nome.toLowerCase() : 'Fim da 1ª volta', PE.dataCurta(c1.fim), PE.semanas(PE.difDias(c1.ini, c1.fim) / 7)) +
      kpi('Fim do plano', PE.mesAno(P.fim), P.ritmoMudo ? 'marque o que fizer, e ele se ajusta' : P.adesao < 0.995 ? 'no seu ritmo real (' + Math.round(P.adesao * 100) + '% cumprido): ' + PE.mesAno(PE.P75.fim) : 'com tudo cumprido até aqui') +
      kpi('Já feito', hm(Object.keys(feito).reduce(function(t, s){ return t + feito[s]; }, 0)), 'de ' + Math.round(totMin / 60) + ' h de estudo no plano') + '</div>';
    // Hora de revisar e Rendimento por hora: só aparecem com os resultados da pessoa
    const rv = PE.revisarHtml(a, P), rd = PE.rendimentoHtml(a);
    if(rv || rd) h += PE.sec('Revisar e render', 'o que pede revisão e onde a hora rende mais') + '<div class="pe-duas pe-rv-duas">' + rv + rd + '</div>';
    // v7 (R7-9): a ordem vai do maior para o menor: os passaportes (as temporadas), os ciclos desta temporada, a semana
    // do ciclo de agora, as matérias, o Período de estudo e, logo depois, a ficha de cada matéria
    h += PE.passaportesHtml(a, P);
    // ciclos: os cartões como no Notion, dentro da temporada (a sanfona fica na temporada: retorno 3, ponto 2)
    h += PE.sec(PE.parte(a).os, a.modo === 'sequencia' ? 'uma matéria termina, é revisada, e a próxima da fila entra' : 'as matérias e as datas de cada um');
    h += ciclosHtml(a, P);
    // a semana
    h += PE.sec('A sua semana · ' + sem.nome, 'a mesma na Rotina, no PDF e na agenda');
    if(P.semanas.length > 1) h += '<div class="seg" style="margin-bottom:.9rem;flex-wrap:wrap">' + semanasDe(P, sem).map(function(s, i){ return '<button class="seg-btn' + (s === semEscolhida(P, sem) ? ' is-active' : '') + '" data-acao="verSemana" data-v="' + i + '">' + esc(s.nome) + '</button>'; }).join('') + '</div>';
    h += semEscolhida(P, sem) === sem ? PE.BLOCOS.html() : PE.semanaHtml(semEscolhida(P, sem).sem, a);
    h += '<p class="pe-mini" style="margin-top:.6rem">' + PE.textoSemana(a, semEscolhida(P, sem)) + '</p>';
    // galeria
    h += PE.sec('Suas matérias', 'Falcon e cursos de fora');
    h += galeriaHtml(a, P, feito);
    // o Período de estudo, capítulo a capítulo, com as datas (a ideia do plano da Andrea)
    const per = PE.secAbre('periodo', 'Período de estudo', 'cada matéria no tempo: módulo, capítulo e unidade, com as datas', true);
    h += per.h; if(per.aberto) h += '<div class="pe-sec-corpo">' + PE.periodoHtml(a, P) + '</div>';
    // daqui para baixo, as seções recolhem (retorno 3, ponto 2: "senão leva espaço vertical demais")
    const secs = [
      ['ficha', 'A ficha de cada matéria', 'a linha do tempo: módulos, etapas e o registro de cada dia', function(){ return fichaHtml(a, P); }],
      ['pesos', 'Pesos e horas', 'peso na prova de 2026, sua nota e as horas que o plano dá', function(){ return pesosHtml(a, P, sem); }],
      ['tempo', 'Por que cada tema tem esse tempo', 'pela estrutura do curso: módulo e unidade', function(){
        const noP = ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP', 'LPL'].filter(function(s){ return PE.noPlano(a, s); });
        const sg = noP.indexOf(ST.macroVer) >= 0 ? ST.macroVer : noP[0] || 'HB';
        return ST.tempoModo === 'edital' ? '<p class="pe-mini" style="margin:0 0 .7rem"><a class="pe-link" data-acao="tempoModo" data-v="estrutura">voltar para a estrutura do curso</a></p>' + PE.equacaoHtml(a, P, sg) : PE.estruturaHtml(a, P, sg);
      }],
      ['vivo', 'Unidades novas e unidades opcionais', 'o plano vivo', function(){ return vivoHtml(a); }],
      ['duas', 'As próximas duas semanas', 'tarefa por tarefa', function(){ const ate = M.iso(M.soma(M.D(PE.HOJE), 13)); return '<div class="pe-dias">' + P.dias.filter(function(d){ return d.data >= PE.HOJE && d.data <= ate; }).map(function(d){ return PE.blocoDia(d, {}); }).join('') + '</div>'; }],
      ['aprovados', 'Você entre os aprovados', 'o ' + PE.GUIA.nome(), function(){ return PE.GUIA.html(a, P); }, true],
      ['dicas', 'Dicas do plano', 'técnicas de estudo', function(){ return dicasHtml(a); }]
    ];
    secs.forEach(function(x){ const s = PE.secAbre(x[0], x[1], x[2], x[4]); h += s.h; if(s.aberto) h += '<div class="pe-sec-corpo">' + x[3]() + '</div>'; });
    h += '</div>';
    el.innerHTML = h;
  };
  // o texto embaixo da semana: flashcards (com a folga), idiomas, revisão, período em que rende mais. A semana que alguém
  // arrumou em blocos não segue mais essas regras, e o texto diz isso
  PE.textoSemana = function(a, s){
    if(s && PE.BLOCOS.mexida(a, s)) return 'Esta semana foi arrumada bloco a bloco: o plano põe as tarefas de cada matéria nos horários dela. ' + (PE.P.semanas.length > 1 ? 'As outras fases continuam com a semana que o plano monta, nas suas horas. ' : '') + 'O cinza é trabalho e compromisso.';
    const rv = PE.revSemana(a), fq = a.flashQuando || 'auto', ft = PE.flashTempo(a);
    const PER = { manha: 'de manhã', tarde: 'à tarde', noite: 'à noite' };
    return (a.flash === 'nao' ? '30 min de folha em branco no começo de cada dia. ' :
        'Flashcards todo dia (' + hm(ft.pilha) + ' da pilha + ' + hm(ft.folga) + ' de folga, ' + (fq === 'fim' ? 'depois de estudar' : fq === 'duas' ? 'no começo e 15 min no fim' : fq === 'cab' ? 'no começo do dia' : 'no começo do dia e, nos dias de 6 h ou mais, também 15 min no fim') + '), inclusive nas suas datas e nos feriados em que você não estuda: nesses dias, só a revisão. ') +
      'Idiomas em todos os dias de estudo (nenhum fica mais de 2 dias sem aparecer) e as matérias no meio. ' +
      (rv.min ? 'A revisão da semana fica em ' + PE.revTexto(a) + '. ' : 'Com flashcards, a revisão é diária, nos cards, e no fim de cada bloco entram de 1 a 3 sessões de revisão e todas as questões de prova do bloco. ' + (a.modo === 'sequencia' ? 'Quando uma matéria da fila termina, a semana ganha ' + hm(PE.revProntas(a)) + ' para rever as que já acabaram. ' : '')) +
      (PER[a.periodo] ? 'Nos dias com dois horários, a matéria mais densa fica ' + PER[a.periodo] + ', quando você disse que rende mais. ' : '') +
      'O cinza é trabalho e compromisso: o plano não usa essas horas.';
  };

  // boas-vindas (C1): o vídeo da Andrea (Vimeo, como a aula da unidade) e o texto que parte do que a pessoa contou
  function boasVindasHtml(a, P){
    const k = 's:boas', aberto = ST.abrir[k] != null ? ST.abrir[k] : true, nome = a.nome.split(' ')[0], temVid = !!PE.ADM.videoAndrea;
    if(!aberto) return '<button class="pe-boas-fechada" data-acao="secAbre" data-v="' + k + '" aria-expanded="false"><span class="pe-boas-play">' + ICO.play + '</span><span><b>Boas-vindas</b> · ' + (temVid ? 'o vídeo da Andrea e ' : '') + 'como o seu plano foi feito</span><span class="pe-sec-acao">abrir</span></button>';
    const comF = PE.MATS.filter(function(s){ return a.falcon[s] && PE.noPlano(a, s); }), semF = ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP'].filter(function(s){ return !a.falcon[s] && PE.noPlano(a, s); });
    const lista = function(ss){ const n = ss.map(function(s){ return PE.NOME[s].split(' · ')[0]; }); return n.length > 1 ? n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1] : n[0] || ''; };
    const vid = temVid ? '<div class="pe-boas-v">' + PE.vimeoIframe(PE.ADM.videoAndrea, 'Boas-vindas da Andrea Marinho') + '</div>' : '';
    const acel = [];
    if(a.niveis.ING === 'avancado') acel.push('já lê bem em inglês');
    const fam = { eco: 'Economia', dir: 'Direito', his: 'História', ri: 'Política Internacional', letras: 'Português' }[a.formacao];
    if(fam) acel.push('a graduação já te deu base em ' + fam);
    if(PE.fezProva(a)) acel.push('já conhece a prova por dentro');
    const ped = a.pedido;
    let t = '<p>' + (nome ? esc(nome) + ', este' : 'Este') + ' plano foi montado com o que você contou no formulário, a partir do método do diplomata Marcílio Falcão, e ' + (ped.status === 'liberado' && ped.por !== 'liberação automática' ? 'revisado pela diretora pedagógica, Andrea Marinho.' : 'passa pela revisão da diretora pedagógica, Andrea Marinho.') + '</p>';
    const avc = PE.ehAvancado(a);
    const jv = PE.jaVisto(a);
    if(jv && !jv.volta) t += '<p>Você não começa do zero: o plano segue de onde você está. ' + PE.jaLinhas(a).slice(0, 4).map(function(x){ return 'Em ' + esc(x[0]) + ', ' + esc(x[1]); }).join('; ') + (PE.jaLinhas(a).length > 4 ? '; e assim nas outras que você marcou' : '') + '. ' + (jv.como === 'diag' ? 'Antes, um teste rápido do que você já estudou mostra o que precisa voltar para a leitura.' : 'O que você já estudou volta nas revisões e nas questões de prova de cada bloco.') + '</p>';
    if(avc) t += '<p>Como você já passou pelo edital, o plano não manda começar lendo as unidades. Ele começa pelo diagnóstico de cada tema: itens de provas passadas, sem estudar antes. Onde você acerta, o plano revisa (o Caderno, os flashcards e os itens); onde você erra, ele põe mais tempo.</p>';
    t += '<p>' + (comF.length ? 'Em ' + esc(lista(comF)) + (avc ? ', a base da revisão são as unidades da Falcon, com as aulas no lugar delas. ' : ', você estuda pelas unidades da Falcon: o tempo de cada unidade é a leitura no seu ritmo mais a duração real das aulas, na ordem em que aparecem. ') : '') +
      (semF.length ? 'Em ' + esc(lista(semF)) + ', o plano segue os capítulos da estrutura curricular da Falcon: cada capítulo tem um prazo para você estudar pelo ' + esc(a.material || 'seu material') + ((a.cursos || []).length ? ' e pelos cursos que você marcou' : '') + ', na proporção do que os temas do edital ligados a ele caem na prova.' : '') + '</p>';
    t += '<p>Com ' + hm(PE.horasSemana(a) * 60) + ' por semana, ' + (a.modo === 'ciclos' ? 'em ' + PE.ciclosDe(a).length + (PE.ciclosDe(a).length === 1 ? ' ciclo' : ' ciclos') : a.modo === 'sequencia' ? 'em sequência, com ' + (P.porVez || PE.porVez(a)) + ' matérias por vez' : 'com todas as matérias juntas') + ', o plano fecha em ' + PE.mesAno(P.fim) + '. ' +
      'Para situar a caminhada: segundo o ' + esc(PE.GUIA.frases().mediaPg) + ', quem passou levou em média ' + esc(PE.GUIA.frases().media) + ', contando quem começou do zero. Cada pessoa tem o seu tempo, e este plano é feito para o seu. <a class="pe-link" data-acao="guiaVer">Veja onde você está entre os aprovados</a>. ' +
      (acel.length ? 'Você já sai na frente: ' + acel.join(' e ') + '. ' : 'Quem já lê bem em inglês ou traz base da graduação costuma andar mais rápido. ') +
      (avc ? 'Agora o que decide é a constância e o tempo posto nos temas que mais custaram pontos. O plano se refaz sempre que a vida muda.</p>' : jv ? 'O que decide agora é a constância, e o plano se refaz sempre que a vida muda.</p>' : 'E quem começa do zero tem uma vantagem: não tem vícios de estudo para desfazer. O que decide é a constância, e o plano se refaz sempre que a vida muda.</p>');
    t += '<p class="pe-mini">Como usar: esta página mostra o plano por dentro, e o <b>Cronograma</b>, o caminho inteiro no tempo. Dúvida, fale com o mentor; para conversar com a Andrea, use o agendamento.</p>';
    return '<div class="pe-boas' + (temVid ? '' : ' so-texto') + '">' + vid + '<div class="pe-boas-t"><div class="pe-row"><span class="card-label">Boas-vindas</span><button class="pe-sec-acao pe-link" data-acao="secAbre" data-v="' + k + '" aria-expanded="true">recolher</button></div><h3 class="card-title">' + (temVid ? 'O seu plano, explicado pela Andrea' : 'Como o seu plano foi feito') + '</h3>' + t + '</div></div>';
  }
  function kpi(k, v, s){ return '<div class="pe-kpi"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) + '</div><div class="s">' + esc(s || '') + '</div></div>'; }
  // as semanas para ver: a de cada ciclo; na revisão de um ciclo, a de agora é a dela
  const semanasDe = function(P, sem){ return P.semanas.map(function(s){ return s.rev === sem ? sem : s; }); };
  function semEscolhida(P, padrao){ const l = semanasDe(P, padrao); return ST.semanaIdx != null && l[ST.semanaIdx] ? l[ST.semanaIdx] : padrao; }
  PE.ACOES.verSemana = function(b){ const y = window.scrollY; ST.semanaIdx = +b.dataset.v; PE.render(); window.scrollTo(0, y); };

  // os ciclos (retorno 3, ponto 2): os cartões voltam a ser como no Notion, lado a lado e sem recolher;
  // a sanfona fica na temporada (os ciclos todos dentro). A foto da grade sai do cartão: fica numa
  // fileira de miniaturas embaixo, e cada uma abre a grade grande.
  function ciclosHtml(a, P){
    const grupos = [];
    P.fases.forEach(function(f){
      if(f.tipo === 'revisao'){ const g = grupos[grupos.length - 1]; if(g) g.rev = f; return; }
      grupos.push({ f: f, rev: null });
    });
    const TIT = { 1: 'História e gramática', 2: 'Mundo, território e leitura', 3: 'Economia, direito e redação' };
    const meus = a.ciclosModo === 'meus' && a.modo === 'ciclos';
    const ini = P.fases[0].ini, fim = P.fim, tot = PE.difDias(ini, fim) || 1;
    const pct = PE.HOJE <= ini ? 0 : PE.HOJE >= fim ? 100 : Math.round(PE.difDias(ini, PE.HOJE) / tot * 100);
    const k = 's:temporada', aberto = ST.abrir[k] != null ? ST.abrir[k] : true;
    // v5: a temporada tem nome (o lápis muda; também no Ajustar o plano). O cabeçalho é um div para o lápis caber dentro.
    const t1 = PE.temporadaAtual(a, P);
    let h = '<div class="pe-temp atual' + (aberto ? ' aberto' : '') + '"><div class="pe-temp-h" role="button" tabindex="0" data-acao="secAbre" data-v="' + k + '" aria-expanded="' + aberto + '">' +
      '<span class="pe-g-ab' + (aberto ? ' on' : '') + '"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 6 15 12 9 18"/></svg></span>' +
      '<span class="n">Temporada ' + t1.n + '</span><span class="t pe-nl-alvo">' + esc(t1.nome) + '<button class="pe-lapis" data-acao="tempNome" data-v="' + t1.n + '" title="mudar o nome da temporada" aria-label="mudar o nome da temporada">' + PE.LAPIS + '</button><span class="pe-temp-sub">' + (PE.estrategiaRot(t1) ? esc(PE.estrategiaRot(t1)) + ' · ' : '') + ini.slice(0, 4) + ' a ' + fim.slice(0, 4) + ' · ' + (function(n){ return n + ' ' + (n === 1 ? PE.parte(a).n : PE.parte(a).ns); })(a.modo === 'sequencia' ? P.fases.filter(PE.ehEtapa).length : grupos.length) + '</span></span><span class="dt">' + PE.dataCurta(ini) + ' a ' + PE.dataCurta(fim) + ' · ' + PE.meses(tot) + '</span>' +
      '<span class="pe-barra"><i style="width:' + pct + '%"></i></span><span class="st on">' + pct + '%</span></div>';
    if(!aberto) return h + '</div>';
    h += '<div class="pe-temp-b pe-temp-b-ciclos"><div class="pe-ciclos" style="--n:' + Math.min(4, grupos.length) + '">' + grupos.map(function(g){
      const f = g.f, E = PE.ehEtapa(f) ? PE.etapaInfo(P, f) : null, fimC = g.rev ? g.rev.fim : f.fim, agora = PE.HOJE >= f.ini && PE.HOJE <= fimC, feitoC = PE.HOJE > fimC;
      // v5 (F1): a última fase é a "Revisão geral"; a "Reta final · CACD AAAA" é outra fase, só de quem escolheu entrar nela
      const rf = f.tipo === 'retafinal', partes = f.nome.split(' · '), rot = E || f.tipo === 'final' || rf ? partes[0] : f.ciclo ? 'Ciclo ' + f.ciclo : 'Estudo integrado';
      const tit = E ? (E.i === 0 ? 'As primeiras da fila' : E.entra.length ? (E.entra.length > 1 ? 'Entram ' : 'Entra ') + PE.nomes(E.entra) : 'A fila continua') : rf ? partes[1] + ' · você escolheu' : partes[1] || (f.tipo === 'final' ? 'Simulados e revisão de tudo' : f.ciclo && !meus ? TIT[f.ciclo] : f.ciclo ? '' : 'Todas as matérias juntas');
      const ids = f.idiomas || ['ING'].concat(PE.idiomas2(a)), muda = rf && PE.retaFinal ? (PE.retaFinal(a, P) || {}).oQueMuda || [] : [];
      const itens = rf ? muda.map(function(t){ return ['SIM', t, '']; })
        : f.tipo === 'final' ? [['SIM', 'Um simulado por semana', ''], ['REV', 'Revisão final, tema a tema', ''], ['ING', 'Idiomas todo dia', '']]
        : f.mats.map(function(s){ return [s, s === 'LP' ? 'Português · gramática' : s === 'LPL' ? 'Português · leitura' : s === 'RED' ? 'Português · redação' : PE.NOME[s], E && E.mats.indexOf(s) >= 0 && E.entra.indexOf(s) < 0 ? (E.acaba.indexOf(s) >= 0 ? 'termina' : 'continua') : E && E.mats.indexOf(s) < 0 ? 'em paralelo' : Math.round((P.estudo[s] || 0) / 60) + ' h']; })
          .concat(ids.map(function(s){ return [s, PE.NOME[s], 'todo dia']; }));
      return '<div class="pe-ciclo' + (agora ? ' atual' : '') + '"><div class="pe-ciclo-cab"><span class="card-label">' + esc(rot) + (agora ? ' · agora' : feitoC ? ' · feito' : '') + '</span>' + (tit ? '<h4 class="card-title">' + esc(tit) + '</h4>' : '') + '</div>' +
        '<ul>' + itens.map(function(x){ return '<li><span class="pe-dot" style="--c:' + (PE.COR[x[0]] || 'var(--accent)') + '"></span><span>' + esc(x[1]) + PE.manutTag(a, x[0]) + '</span><span>' + esc(x[2]) + '</span></li>'; }).join('') + '</ul>' +
        (g.rev ? '<p class="rv">Depois, ' + PE.semanas(PE.difDias(g.rev.ini, g.rev.fim) / 7) + ' de revisão do ciclo (' + Math.round(g.rev.min / 60) + ' h).</p>' : E && E.prontas.length ? '<p class="rv">Volta' + (E.prontas.length > 1 ? 'm' : '') + ' toda semana, na revisão: ' + esc(PE.nomes(E.prontas)) + '.</p>' : E && E.i === 0 && E.acaba.length ? '<p class="rv">' + esc(PE.nomes(E.acaba)) + (E.acaba.length > 1 ? ' terminam' : ' termina') + ' primeiro.</p>' : f.tipo === 'final' ? '<p class="rv">Primeiro o simulado inédito da Ubique; depois as provas que você menos viu.</p>' : '') +
        '<div class="pe-ciclo-dur"><b>' + PE.meses(PE.difDias(f.ini, fimC) + 1) + '</b><span>' + PE.dataCurta(f.ini) + ' → ' + PE.dataCurta(fimC) + '</span>' +
          (f.ciclo && a.modo === 'ciclos' ? '<span class="pe-ciclo-esc">' + (f.escolhida ? 'duração escolhida por você · ' : '') + '<a class="pe-link" data-acao="ajustes" data-v="ciclos">mudar a duração</a></span>' : '') + '</div></div>';
    }).join('') + '</div>';
    // a fileira das fotos da grade
    h += '<div class="pe-fotos"><span class="pe-rot">A grade de cada ' + (a.modo === 'sequencia' ? 'etapa' : 'ciclo') + '</span><div class="pe-fotos-l">' + grupos.map(function(g, i){
      const foto = (a.fotos || {})[g.f.nome];
      return '<button class="pe-foto-mini" data-acao="verFoto" data-v="' + i + '"' + (foto ? '' : ' disabled') + '>' + (foto ? fotoHtml(foto.grade) : '<span class="pe-foto-vazia"></span>') +
        '<span class="pe-mini">' + esc(g.f.nome.split(' · ')[0]) + (foto ? ' · ' + hm(foto.grade.reduce(function(t, gr){ return t + PE.gradeMin(gr); }, 0)) + ' por semana' : ' · a foto sai quando ' + (a.modo === 'sequencia' ? 'a etapa' : 'o ciclo') + ' começar') + '</span></button>';
    }).join('') + '</div></div>';
    return h + '</div></div>';
  }
  PE.ACOES.verFoto = function(b){
    const a = PE.A(), grupos = PE.P.fases.filter(function(f){ return f.tipo !== 'revisao'; }), f = grupos[+b.dataset.v], foto = f && (a.fotos || {})[f.nome];
    if(!foto) return;
    PE.modal(['Meu plano', 'A grade · ' + f.nome], '<div class="pe-foto-grande">' + fotoHtml(foto.grade) + '</div><p class="pe-mini" style="margin-top:.8rem">Foto tirada em ' + PE.dataCurta(foto.em) + ', quando o ciclo começou: ' + hm(foto.grade.reduce(function(t, gr){ return t + PE.gradeMin(gr); }, 0)) + ' por semana. Se você mudar o horário, a mudança vale dali em diante e esta foto fica guardada.</p>');
  };
  // miniatura da grade (só a pintura: estudo e trabalho), para a foto de cada ciclo
  function fotoHtml(grade){
    let i0 = PE.SLOTS, i1 = 0;
    grade.forEach(function(gr){ const f = gr.search(/[erw]/); if(f < 0) return; i0 = Math.min(i0, f); i1 = Math.max(i1, Math.max(gr.lastIndexOf('e'), gr.lastIndexOf('r'), gr.lastIndexOf('w')) + 1); });
    if(i1 <= i0) return '';
    const ordem = PE.ordemSemana(PE.A());
    return '<div class="pe-foto"><span></span>' + ordem.map(function(d){ return '<span class="hd">' + PE.DIAS[d].slice(0, 3) + '</span>'; }).join('') +
      Array.from({ length: i1 - i0 }, function(_, k){ const i = i0 + k; return '<span class="hr">' + (i % 2 ? '' : PE.hora(i)) + '</span>' + ordem.map(function(d){ const c = grade[d][i]; return '<i class="' + (c === 'e' || c === 'r' ? 'e' : c === 'w' ? 'w' : '') + '"></i>'; }).join(''); }).join('') + '</div>';
  }

  // diagnóstico (retorno 2, ponto 13): as primeiras tarefas de quem já fez prova; no fim, os acertos refazem os pesos
  function diagHtml(a, P){
    if(!PE.temDiag(a)) return '';
    const pm = PE.diagPorMateria(a, P), ts = [];
    Object.keys(P.filas).forEach(function(s){ if(s.charAt(0) !== '_') (P.filas[s] || []).forEach(function(t){ if(t.tipo === 'diag') ts.push(t); }); });
    if(!ts.length && !(pm && pm.prontas.length)) return '';
    const ok = ts.filter(function(t){ return PE.diagFeito(a, t); }).length, itens = ts.reduce(function(x, t){ return x + t.itens; }, 0), pronto = ok === ts.length;
    const mats = []; ts.forEach(function(t){ if(mats.indexOf(t.sig) < 0) mats.push(t.sig); });
    const res = PE.diagSoma(a, ts);
    let h = '<div class="ini-card pe-diag"><div class="ini-card-h">Diagnóstico<span class="ini-hint">' + ok + ' de ' + ts.length + ' temas feitos</span></div>' +
      '<p class="pe-lead" style="margin:0 0 .7rem;font-size:.86rem">As primeiras tarefas de cada matéria: ' + itens + ' itens de provas passadas, até 35 por tema, sem estudar antes. ' + (a.banco ? 'As questões que você já respondeu na Falcon contam e não se repetem. ' : '') + 'O resultado mostra onde você já está bem e onde o plano deve pôr mais tempo.</p>' +
      // cada matéria diz quantos temas já fez; o % é de acerto, não de quanto falta (a turma lia "GEO · 100%" como "GEO terminada")
      '<div class="pe-diag-m">' + mats.map(function(s){
        const r = res[PE.SIG[s] || s], doS = ts.filter(function(t){ return t.sig === s; }), okS = doS.filter(function(t){ return PE.diagFeito(a, t); }).length;
        return '<span class="pe-chip"><span class="sw" style="background:' + PE.COR[s] + '"></span>' + s + ' · ' + okS + ' de ' + doS.length + (doS.length === 1 ? ' tema' : ' temas') + (r ? ' · ' + Math.round(r.a / r.n * 100) + '% de acerto' : '') + '</span>';
      }).join('') + '</div>';
    if(pm) return h + diagMaterias(a, pm) + '</div>';
    if(a.diagAplicado) h += '<p class="pe-mini" style="margin:.8rem 0 0">Plano atualizado com os seus acertos em ' + PE.dataCurta(a.diagAplicado) + '. Os pesos das matérias já usam o diagnóstico.</p>';
    else h += '<div class="pe-acts" style="margin-top:.9rem"><button class="btn-primary pe-sm" data-acao="diagAplica"' + (pronto ? '' : ' disabled') + '>Atualizar o plano com os meus dados</button>' + (pronto ? '' : '<span class="pe-mini" style="align-self:center">O botão acende quando todos os temas estiverem feitos. Contam as questões que você responde no Banco e nas unidades.</span>') + '</div>';
    return h + '</div>';
  }
  // quem já tinha estudado testa o que estudou: cada matéria que fecha o teste atualiza o plano (o tema fraco volta para a leitura)
  const emLista = function(n){ return n.length > 1 ? n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1] : n[0] || ''; };
  const nomesMat = function(l){ return emLista(l.map(function(s){ return PE.NOME[s]; })); };
  function diagMaterias(a, pm){
    const c = (PE.ADM.t2Limites || {}).calma || 60;
    return (pm.prontas.length ? '<div class="pe-acts" style="margin-top:.9rem"><button class="btn-primary pe-sm" data-acao="diagMaterias">Atualizar o plano com o meu resultado</button><span class="pe-mini" style="align-self:center">Teste pronto em ' + esc(nomesMat(pm.prontas)) + '.</span></div>' : '') +
      '<p class="pe-mini" style="margin:.8rem 0 0">' + (pm.aplicadas.length ? 'O resultado de ' + esc(nomesMat(pm.aplicadas)) + ' já está no plano. ' : '') + (pm.faltam.length ? (pm.porPeso
        ? 'Quando você terminar os temas de uma matéria, o botão aparece para ela, sem esperar as outras: os seus acertos entram no peso que a matéria tem no plano. Contam as questões que você responde no Banco e nas unidades.'
        : 'Quando você terminar os temas de uma matéria, o botão aparece: o tema com menos de ' + c + '% de acerto volta para a leitura, e os outros ficam na revisão.') : '') + '</p>';
  }
  // o aviso na Rotina, no dia em que o teste de uma matéria fica pronto
  PE.diagAviso = function(a, P){
    const pm = PE.diagPorMateria(a, P); if(!pm || !pm.prontas.length) return '';
    return '<div class="pe-aviso at" style="margin:.4rem 0 .6rem"><div><b>O teste de ' + esc(nomesMat(pm.prontas)) + ' está pronto.</b> O plano pode usar o resultado agora. <a class="pe-link" data-acao="diagMaterias">Atualizar o plano</a></div></div>';
  };
  PE.ACOES.diagMaterias = function(){
    const a = PE.A(), pm = PE.diagPorMateria(a, PE.P); if(!pm || !pm.prontas.length) return;
    if(pm.porPeso){
      // quem fez a prova: o acerto da matéria entra no peso dela; as outras continuam esperando o próprio diagnóstico
      const soma = PE.diagSoma(a), dr = Object.assign({}, a.diagRes), dm = Object.assign({}, a.diagMats);
      pm.prontas.forEach(function(s){ const sg = PE.SIG[s] || s; if(soma[sg]) dr[sg] = soma[sg]; dm[s] = PE.HOJE; });
      a.diagRes = dr; a.diagMats = dm; a.diagAplicado = PE.HOJE;
      PE.recalcular('O plano usou o seu diagnóstico de ' + nomesMat(pm.prontas) + ': o peso ' + (pm.prontas.length > 1 ? 'dessas matérias' : 'da matéria') + ' agora leva em conta os seus acertos.'); window.scrollTo(0, 0);
      return;
    }
    const v = PE.diagAplicaMaterias(a, pm.prontas), n = v.length;
    PE.recalcular('O plano usou o seu teste de ' + nomesMat(pm.prontas) + (n ? ': ' + (n === 1 ? 'volta para a leitura ' + v[0] : 'voltam para a leitura ' + (n > 4 ? n + ' temas, entre eles ' + emLista(v.slice(0, 3)) : emLista(v))) : ': você foi bem em todos os temas, e eles ficam só na revisão') + '.'); window.scrollTo(0, 0);
  };
  PE.ACOES.diagAplica = function(){
    const a = PE.A();
    a.diagRes = PE.diagSoma(a); a.diagAplicado = PE.HOJE; PE.recalcular('Os pesos das matérias agora usam os seus acertos no diagnóstico.'); window.scrollTo(0, 0); };

  // os livros da matéria (etapa 7): os da matéria inteira e os do módulo de agora; o resto abre com um clique
  function livrosFicha(a, P, s){
    const G = PE.livrosDe(s); if(!G.length) return '';
    const sg = PE.SIG[s] || s, per = (PE.periodos(a, P) || {})[sg] || [], r = per.find(function(x){ return x.ini && x.fim >= PE.HOJE; }), agora = r && r.capId != null ? PE.moduloDe(s, r.capId) : null;
    const k = 'fl:' + sg, tudo = !!ST.abrir[k], perto = G.filter(function(g){ return g.id === null || g.id === agora; }), ver = tudo || !perto.length ? G : perto;
    const tem = function(o){ return (a.livros || []).some(function(l){ return +l.id === o.id; }); };
    const linha = function(x, rot){ return '<li>' + PE.capaLivro(x.o, 34) + '<div class="pe-grow"><b>' + esc(x.o.t) + '</b><div class="pe-mini">' + esc([PE.autores(x.o), x.o.y, x.nota].filter(Boolean).join(' · ')) + '</div></div>' + (tem(x.o) ? '<span class="pe-tag at">você tem</span>' : '') + '<span class="pe-tag' + (rot ? ' ok' : '') + '">' + (rot ? 'para começar' : 'para aprofundar') + '</span></li>'; };
    // pedido 30 (14/12/2026): quem tem a matéria na Falcon já tem material que cobre o edital (livros para ir além); quem não tem fica sabendo que a Falcon cobre o edital
    return '<span class="pe-rot">Livros</span><p class="pe-mini" style="margin:.2rem 0 0">' + esc(PE.LIVROS_AVISO[a.falcon[sg] ? 'com' : 'sem']) + '</p>' +
      ver.map(function(g){ return '<div class="pe-fl"><h4>' + esc(g.nome) + (g.id !== null && g.id === agora ? ' <span class="pe-mini">o módulo de agora</span>' : '') + '</h4><ul class="pe-livros">' + g.base.map(function(x){ return linha(x, 1); }).join('') + g.mais.map(function(x){ return linha(x, 0); }).join('') + '</ul></div>'; }).join('') +
      (perto.length && perto.length < G.length ? '<p style="margin:.7rem 0 1rem"><a class="pe-link" role="button" tabindex="0" data-acao="livrosTudo" data-v="' + k + '">' + (tudo ? 'mostrar só o módulo de agora' : 'mostrar os livros de todos os módulos') + '</a></p>' : '');
  }
  PE.ACOES.livrosTudo = function(b){ ST.abrir[b.dataset.v] = !ST.abrir[b.dataset.v]; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };

  // a ficha de cada matéria (retorno 2, ponto 1; como a "Ficha Política Internacional" do dono)
  function fichaHtml(a, P){
    const mats = ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP', 'LPL', 'RED'].filter(function(s){ return (P.filas[s] || []).some(function(t){ return P.quando[t.id]; }); });
    if(!mats.length) return '';
    const s = mats.indexOf(ST.fichaVer) >= 0 ? ST.fichaVer : (mats.find(function(x){ return (PE.faseDe(P, PE.HOJE).mats || []).indexOf(x) >= 0; }) || mats[0]);
    const fe = PE.feitoPorTarefa(P), mods = PE.estruturaMateria(P, s), datas = {};
    P.dias.forEach(function(d){ d.sessoes.forEach(function(se){ se.itens.forEach(function(it){ if(it.t.sig === s) (datas[it.t.id] = datas[it.t.id] || {})[d.data] = 1; }); }); });
    const diasDe = function(ts){ const u = {}; ts.forEach(function(t){ Object.keys(datas[t.id] || {}).forEach(function(k){ u[k] = 1; }); }); return Object.keys(u).length; };
    const pctDe = function(ts){ const tot = ts.reduce(function(q, t){ return q + t.min; }, 0); return Math.round(ts.reduce(function(q, t){ return q + Math.min(t.min, fe[t.id] || 0); }, 0) / (tot || 1) * 100); };
    let h = '<div class="seg" style="margin-bottom:.9rem;flex-wrap:wrap">' + mats.map(function(x){ return '<button class="seg-btn' + (x === s ? ' is-active' : '') + '" data-acao="fichaVer" data-v="' + x + '">' + (x === 'LP' ? 'LP gramática' : x === 'LPL' ? 'LP leitura' : x === 'RED' ? 'LP redação' : x) + '</button>'; }).join('') + '</div>';
    h += '<div class="pe-ficha"><div class="pe-ficha-h"><span class="pe-dot" style="--c:' + PE.COR[s] + '"></span><b>Ficha · ' + esc(PE.NOME[s]) + '</b>' + PE.manutTag(a, s) + '</div>' + PE.fichaCursoHtml(a, s, mods);
    const man = PE.manutencaoDe(a, s);
    if(man) h += '<p class="pe-mini pe-manut-txt">Em manutenção: ' + esc(man.porque) + '. Enquanto durar, esta matéria só tem questões, revisão e discursivas; leitura nova não entra.</p>';
    // cronograma
    h += '<span class="pe-rot">Cronograma</span><div class="pe-tabwrap"><table class="pe-tab"><thead><tr><th>Conteúdo</th><th>Início</th><th>Fim</th><th class="n">Dias de estudo</th><th class="n">Horas</th><th class="n">Feito</th></tr></thead><tbody>' +
      mods.map(function(m){ const pc = pctDe(m.tarefas); return '<tr><td>' + esc(m.t) + '</td><td>' + PE.dataCurta(m.ini) + '</td><td>' + PE.dataCurta(m.fim) + '</td><td class="n">' + diasDe(m.tarefas) + '</td><td class="n">' + dec(m.min / 60, 0) + ' h</td><td class="n' + (pc >= 100 ? ' pe-verde' : '') + '">' + pc + '%</td></tr>'; }).join('') + '</tbody></table></div>';
    // etapas
    const fila = P.filas[s] || [], et = [['leitura', 'Leitura das unidades'], ['aula', 'Aulas das unidades'], ['questoes', 'Questões das unidades'], ['topico', 'Blocos pelo material'], ['itens', 'Itens de prova por tema'], ['brainstorm', 'Discursivas: brainstorm'], ['discursiva', 'Discursivas: texto inteiro'], ['diag', 'Diagnóstico'], ['lista', 'Provas antigas'], ['redacao', 'Discursivas de Português'], ['revbloco', 'Revisões de fim de bloco'], ['refaz', 'Questões de prova dos blocos, de novo']];
    const ets = et.map(function(e){ const ts = fila.filter(function(t){ return (t.refaz ? 'refaz' : t.tipo) === e[0] && P.quando[t.id]; }); return ts.length ? { n: e[1], tot: ts.length, ok: ts.filter(function(t){ return (fe[t.id] || 0) >= t.min; }).length } : null; }).filter(Boolean);
    const revs = P.fases.filter(function(f){ return f.tipo === 'revisao' && (f.mats || []).indexOf(s) >= 0; });
    h += '<span class="pe-rot">Etapas</span><div class="pe-etapas">' + ets.map(function(e){ return '<div class="pe-etapa"><b>' + e.ok + '<small> / ' + e.tot + '</small></b><span>' + esc(e.n) + '</span><i><em style="width:' + Math.round(e.ok / e.tot * 100) + '%"></em></i></div>'; }).join('') +
      (P.revSeq && P.revSeq[s] || []).filter(function(t){ return P.quando[t.id]; }).slice(0, 1).map(function(t){ const l = P.revSeq[s].filter(function(x){ return P.quando[x.id]; }), de = l.reduce(function(q, x){ return P.quando[x.id].ini < q ? P.quando[x.id].ini : q; }, '9999'), ate = l.reduce(function(q, x){ return P.quando[x.id].fim > q ? P.quando[x.id].fim : q; }, '0'); return '<div class="pe-etapa"><b style="font-size:1rem">' + PE.dataCurta(de) + '</b><span>Revisão da matéria, até ' + PE.dataCurta(ate) + '</span><i><em style="width:' + (PE.HOJE > ate ? 100 : 0) + '%"></em></i></div>'; }).join('') +
      revs.map(function(f){ return '<div class="pe-etapa"><b style="font-size:1rem">' + PE.dataCurta(f.ini) + '</b><span>' + esc(f.nome) + '</span><i><em style="width:' + (PE.HOJE > f.fim ? 100 : 0) + '%"></em></i></div>'; }).join('') + '</div>';
    h += livrosFicha(a, P, s);
    // registro (retorno 3, ponto 4): linha do tempo, a data à esquerda e cada tarefa numa linha, com o ícone
    // do tipo; a observação do dia embaixo, em itálico. "Velocidade" saiu (ponto 3).
    const reg = [];
    P.dias.forEach(function(d){
      if(d.data > PE.HOJE) return;
      const linhas = [];
      d.sessoes.forEach(function(se, i){
        if(se.sig !== s) return;
        const e = PE.estadoDe(se, d.data, i); if(!e || e === 's') return;   // por fazer, ou passou sem marcar
        if(se.naoDeu){ linhas.push({ tipo: 'nd', titulo: 'Não deu', det: 'a tarefa foi para a sessão seguinte', min: 0 }); return; }
        const its = se.itens.filter(function(it){ return it.t.tipo !== 'marco'; });
        if(!its.length) linhas.push({ tipo: 'livre', titulo: 'Tempo livre da matéria', det: '', min: se.min });
        // v5: a unidade como pai, como no Início e na Rotina
        else linhas.push({ grupos: PE.gruposDe(se, d), min: se.min, desc: se.extra && se.desc });
      });
      if(linhas.length) reg.push({ data: d.data, linhas: linhas, obs: (PE.regDe(d.data) || {}).obs });
    });
    h += '<span class="pe-rot">Registro</span>' + (reg.length ? '<ol class="pe-tl">' + reg.slice(-6).reverse().map(function(r){
      const dd = M.D(r.data);
      return '<li><div class="pe-tl-d"><b>' + PE.dataCurta(r.data).slice(0, 5) + '</b><span>' + PE.DIAS[dd.getDay()].slice(0, 3).toLowerCase() + '</span></div><div class="pe-tl-c">' +
        r.linhas.map(function(l){ if(l.grupos) return '<div class="pe-tl-g">' + PE.gruposHtml(l.grupos, { semBol: true }) + (l.desc ? '<div class="dt pe-extra-desc">' + esc(l.desc) + '</div>' : '') + '</div>'; return '<div class="pe-tl-l' + (l.tipo === 'nd' ? ' nd' : '') + '"><span class="pe-tl-i" title="' + esc(PE.ROT_TIPO[l.tipo] || '') + '">' + (PE.ICO_TIPO[l.tipo] || PE.ICO_TIPO.leitura) + '</span><span class="pe-grow"><b>' + esc(l.titulo) + '</b>' + (l.det ? '<small>' + esc(l.det) + '</small>' : '') + '</span><span class="m">' + (l.min ? hm(l.min) : '') + '</span></div>'; }).join('') +
        (r.obs ? '<p class="pe-tl-obs">' + esc(r.obs) + '</p>' : '') + '</div></li>';
    }).join('') + '</ol>'
      : '<p class="pe-mini" style="margin:.3rem 0 0">Ainda nada: o registro começa ' + (PE.ehAvancado(a) ? 'no diagnóstico desta matéria' : 'no primeiro dia desta matéria') + ' (' + (mods[0] ? PE.dataCurta(mods[0].ini) : '') + '). Ele se preenche sozinho com o que o plano já cumpriu.</p>');
    return h + '</div>';
  }
  PE.ACOES.fichaVer = function(b){ ST.fichaVer = b.dataset.v; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };

  function galeriaHtml(a, P, feito){
    const cards = [];
    PE.MATS.filter(function(s){ return PE.noPlano(a, s); }).forEach(function(s){
      const horasS = (P.estudo[s] || 0) + (s === 'LP' ? (P.estudo.LPL || 0) + (P.estudo.RED || 0) : 0);
      if(a.falcon[s]){ const ft = (feito[s] || 0) + (s === 'LP' ? (feito.LPL || 0) + (feito.RED || 0) : 0); cards.push(PE.cardFalcon(s, Math.min(100, Math.round(ft / (horasS || 1) * 100)), horasS / 60)); }
    });
    (a.cursos || []).forEach(function(c, i){
      const ref = c.ref ? PE.ADM.cursos.find(function(x){ return x.id === c.ref; }) : null;
      const info = ref ? { nome: c.nome || ref.curso, empresa: ref.empresa, link: c.link, capa: c.capa } : { nome: c.livre, empresa: '', link: c.link, capa: c.capa };
      const ms = (c.mats || (ref ? ref.mats : [])).filter(function(s){ return PE.noPlano(a, s); });
      if(!ms.length && (c.mats || (ref ? ref.mats : [])).length) return;
      cards.push(PE.cardFora(info, ms, i));
    });
    if(!cards.length) return '<p class="pe-mini">Nenhuma matéria marcada no formulário.</p>';
    return '<div class="catalog-grid pe-galeria">' + cards.join('') + '</div>';
  }
  // v6 (R5-4): o link, o nome e a capa do curso se editam no próprio cartão e gravam no
  // plano da pessoa, no banco.
  const foraCampos = function(c, so){
    const l = [{ k: 'link', rot: 'Link do curso', valor: c.link || '', ph: 'https://…', tipo: 'url' }];
    if(so === 'link') return l;
    return [{ k: 'nome', rot: 'Nome do curso no seu plano', valor: c.nome || c.livre || ((c.ref && PE.ADM.cursos.find(function(x){ return x.id === c.ref; })) || {}).curso || '', ph: 'ex.: Extensivo de História', max: 60 }].concat(l, [{ k: 'capa', rot: 'Capa: endereço de uma imagem (vazio = sem capa)', valor: c.capa || '', ph: 'https://…/capa.jpg', tipo: 'url' }]);
  };
  const foraGrava = function(c){ return function(v){
    if(v.link != null) c.link = PE.urlSegura(v.link);
    if(v.nome != null){ const n = v.nome.trim(); if(n){ if(c.ref) c.nome = n; else c.livre = n; } }
    if(v.capa != null) c.capa = PE.urlSegura(v.capa);
    PE.toast('Curso atualizado no seu plano.');
  }; };
  PE.ACOES.foraLink = function(b){
    const c = PE.A().cursos[+b.dataset.v];
    if(c.link){ window.open(PE.urlSegura(c.link), '_blank', 'noopener'); return; }
    PE.editarNoLugar(b.closest('.pe-fora-acts'), { campos: foraCampos(c, 'link'), gravar: foraGrava(c) });
  };
  PE.ACOES.foraEditar = function(b){
    const c = PE.A().cursos[+b.dataset.v];
    PE.editarNoLugar(b.closest('.pe-fora-acts'), { campos: foraCampos(c), gravar: foraGrava(c) });
  };
  PE.ACOES.abrirMateria = function(b){ PE.fechaTudo(); window.PlanoDados.ctx.abreMateria(window.PlanoDados.SIG_ID[PE.SIG[b.dataset.v] || b.dataset.v]); };

  function pesosHtml(a, P, sem){
    // v4 (ponto 5 e decisão 2): pesos de 2026 nas duas fases; o tempo segue a média
    const w = PE.ADM.pesoProva, F = PE.ADM.pesoFase, linhas = ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP', 'ING'].concat(PE.idiomas2(a)).filter(function(s){ return PE.noPlano(a, s); });
    const fase = function(x, s){ const base = s === 'DIR' || s === 'DIP' ? x.DIR * (s === 'DIP' ? 0.6 : 0.4) : x[s]; return base || 0; };
    const semDe = function(s){ const x = P.semanas.find(function(z){ return z.mats.some(function(m){ return m.sig === s || (s === 'LP' && (m.sig === 'LPL' || m.sig === 'RED')); }); }); return x ? x.sem.reduce(function(t, d){ return t + d.filter(function(y){ return y.sig === s || (s === 'LP' && (y.sig === 'LPL' || y.sig === 'RED')); }).reduce(function(u, y){ return u + y.min; }, 0); }, 0) : 0; };
    let tH = 0, tW = 0;
    const rows = linhas.map(function(s){
      const hrs = (P.estudo[s] || 0) + (s === 'LP' ? (P.estudo.LPL || 0) + (P.estudo.RED || 0) : 0);
      const nota = PE.ULTNOTA(a, s), meta = nota != null && nota >= 80 ? 90 : 80;
      const ganho = nota != null ? Math.max(0, meta - nota) * w[s] : null;   // pontos percentuais da nota final
      const ph = ganho != null && hrs ? ganho / (hrs / 60) * 10 : null;
      tH += hrs; tW += w[s];
      const semMin = PE.IDIOMAS.indexOf(s) >= 0 ? sem.sem.reduce(function(t, d){ return t + d.filter(function(y){ return y.sig === s; }).reduce(function(u, y){ return u + y.min; }, 0); }, 0) : semDe(s);
      return { s: s, w: w[s], f1: fase(F.f1, s), f2: fase(F.f2, s), nota: nota, meta: meta, hrs: hrs, sem: semMin, ph: ph };
    });
    const maxPh = Math.max.apply(null, rows.map(function(r){ return r.ph || 0; }));
    let h = '<div class="pe-tabwrap"><table class="pe-tab"><thead><tr><th>Matéria</th><th class="n">1ª fase 2026</th><th class="n">2ª fase 2026</th><th class="n">No plano</th><th class="n">Sua última nota</th><th class="n">Meta</th><th class="n">Horas no plano</th><th class="n">Por semana, no ciclo dela</th><th>Nota por hora</th></tr></thead><tbody>' +
      rows.map(function(r){
        return '<tr><td><span class="pe-row"><span class="pe-dot" style="--c:' + PE.COR[r.s] + '"></span>' + esc(r.s === 'LP' ? 'Português' : PE.NOME[r.s]) + PE.manutTag(a, r.s) + '</span></td><td class="n">' + (r.f1 ? dec(r.f1 * 100) + '%' : '<span class="dim">não cai</span>') + '</td><td class="n">' + (r.f2 ? dec(r.f2 * 100) + '%' : '<span class="dim">não tem</span>') + '</td><td class="n"><b>' + dec(r.w * 100) + '%</b></td>' +
          '<td class="n">' + (r.nota != null ? r.nota + '%' : '<span class="dim">—</span>') + '</td><td class="n">' + r.meta + '%</td><td class="n">' + Math.round(r.hrs / 60) + ' h</td><td class="n">' + (r.sem ? hm(r.sem) : '—') + '</td>' +
          '<td>' + (r.ph != null ? '<span class="pe-mb" style="width:' + Math.max(4, Math.round(r.ph / (maxPh || 1) * 90)) + 'px;--c:' + PE.COR[r.s] + '"></span> <span class="pe-num" style="font-size:.74rem;color:var(--text-dim)">+' + dec(r.ph, 2) + ' a cada 10 h</span>' : '<span class="pe-mini">depois do 1º simulado</span>') + '</td></tr>';
      }).join('') +
      '<tr class="tot"><td>Total</td><td></td><td></td><td class="n">' + dec(tW * 100, 0) + '%</td><td></td><td></td><td class="n">' + Math.round(tH / 60) + ' h</td><td class="n">' + hm(PE.horasSemana(a) * 60) + '</td><td></td></tr></tbody></table></div>';
    h += '<div class="pe-row" style="margin-top:.9rem;align-items:flex-start"><p class="pe-mini pe-grow" style="margin:0">Pesos de 2026, pelo <a href="https://cdn.cebraspe.org.br/concursos/IRBR_26_DIPLOMACIA/arquivos/7FA89C5320E2811FDD1A8276DD6526120704864996EA8C6DED7A6DDB5D0987D7.pdf" target="_blank" rel="noopener">edital da Cebraspe</a>: na 1ª fase, a parte de cada matéria nos 240 itens do TPS; na 2ª, oito provas de 100 pontos (12,5% cada; História Mundial não tem prova, e só um dos dois idiomas conta, Espanhol ou Francês). O tempo do plano segue a média das duas: o TPS decide quem passa e a 2ª fase decide a classificação final. Direito e DIP são uma matéria só na prova; o DIP fica com 60%, porque 21 dos 35 temas do programa são de direito internacional. Nota por hora: quantos pontos da nota final cada 10 horas de estudo podem render, pela distância entre a sua última nota e a meta, vezes o peso da matéria. É uma estimativa para conversar, não uma ordem.</p>' +
      '<button class="btn-ghost pe-sm" data-acao="mentor">Falar com o mentor sobre isso</button></div>';
    return h;
  }

  // a equação por tema (também usada no PDF e na sala da diretora)
  PE.equacaoHtml = function(a, P, sig, adm){
    adm = !!adm;
    const ops = ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP', 'LPL'].filter(function(s){ return PE.noPlano(a, s) || s === sig; });
    const an = P.filas._an[sig], fila = P.filas[sig] || [], rev = M.filaRevisao(sig, fila, an.pesos);
    const minDe = function(c){ return fila.filter(function(t){ return t.macro === c && t.tipo !== 'discursiva' && !t.refaz; }).reduce(function(x, t){ return x + t.min; }, 0); };
    const revDe = function(c){ const r = rev.find(function(t){ return t.macro === c; }); return r ? r.min : 0; };
    const k = PE.ADM.coef, maxP = Math.max.apply(null, an.pesos.map(function(x){ return x.P; }));
    let h = '<div class="seg" style="margin-bottom:.9rem;flex-wrap:wrap">' + ops.map(function(s){ return '<button class="seg-btn' + (s === sig ? ' is-active' : '') + '" data-acao="verMacro" data-v="' + s + '">' + (s === 'LP' ? 'LP gramática' : s === 'LPL' ? 'LP leitura' : s) + '</button>'; }).join('') + '</div>';
    if(adm) h += '<p class="pe-lead">Cada tema ganha um <b>peso</b> dentro da matéria: metade é a <b>cobrança</b> (' + Math.round(k.h * 100) + '% a parte dele nos itens de todas as provas, ' + Math.round(k.r10 * 100) + '% nas últimas 10, ' + Math.round(k.r5 * 100) + '% nas últimas 5 e ' + Math.round(k.f * 100) + '% a constância: em quantas das últimas 10 ele caiu) e metade é o <b>tamanho</b> (' + Math.round(k.v * 100) + '% o volume do conteúdo e ' + Math.round(k.e * 100) + '% o tamanho no edital). ' +
      'O total de horas da matéria vem do peso dela na 1ª fase; as unidades da Falcon entram com o tempo real de leitura e o resto se divide pelos pesos. A revisão entre ciclos segue a cobrança.</p>';
    h += '<div class="pe-tabwrap"><table class="pe-tab"><thead><tr><th>Tema do edital</th><th class="n">Itens (todas)</th><th class="n">Últimas 10</th><th class="n">Últimas 5</th><th class="n">Constância</th>' + (adm ? '<th class="n">Tamanho</th>' : '') + '<th class="n">Cobrança</th>' + (adm ? '<th class="n">Tamanho</th>' : '') + '<th>Peso</th><th class="n">Horas no plano</th><th class="n">Revisão</th></tr></thead><tbody>' +
      an.pesos.map(function(x){
        const v = an.vol[x.c], fonte = v.fonte === 'unidades' ? 'unidades' : v.fonte === 'parcial' ? 'unidades + estimativa' : 'estimado';
        return '<tr class="clic" data-acao="abrirTema" data-v="' + sig + '|' + x.c + '"><td><span class="pe-sig" style="--c:var(--text-mute)">' + x.c + '</span> ' + esc(x.t) + '</td><td class="n">' + x.itens + '</td><td class="n">' + x.n10 + '</td><td class="n">' + x.n5 + '</td><td class="n">' + x.f10 + '/10</td>' +
          (adm ? '<td class="n" title="' + fonte + '">' + v.par + ' §<span class="pe-mini"> ' + (fonte === 'estimado' ? 'est.' : fonte === 'unidades' ? 'real' : 'parc.') + '</span></td>' : '') + '<td class="n">' + dec(x.C * 100) + '%</td>' + (adm ? '<td class="n">' + dec(x.S * 100) + '%</td>' : '') +
          '<td><span class="pe-mb" style="width:' + Math.max(3, Math.round(x.P / (maxP || 1) * 70)) + 'px;--c:' + (PE.COR[sig] || 'var(--accent)') + '"></span> <span class="pe-num" style="font-size:.74rem">' + dec(x.P * 100) + '%</span></td>' +
          '<td class="n">' + dec(minDe(x.c) / 60) + ' h</td><td class="n">' + (revDe(x.c) ? hm(revDe(x.c)) : '—') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="pe-mini" style="margin-top:.6rem">' + (adm ? '§ = parágrafos. "real": as unidades da Falcon cobrem o tema inteiro. "parc.": há unidades, mas o tema é maior e o resto entra como bloco "Completar". "est.": sem unidade ainda; o tamanho é estimado pelos itens de prova e pelo edital, e a equipe pode corrigir no painel. Últimas 10 provas: 2016 a 2020 e 2022 a 2026; últimas 5: 2022 a 2026. ' : 'Itens: quantas vezes o tema caiu nas provas (todas, as últimas 10 e as últimas 5). Constância: em quantas das últimas 10 provas ele apareceu. Cobrança e peso: a parte do tema dentro da matéria. ') + 'Clique num tema para ver o que tem dentro.</p>';
    return h;
  };
  PE.ACOES.verMacro = function(b){ ST.macroVer = b.dataset.v; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  PE.ACOES.abrirTema = function(b){ const p = b.dataset.v.split('|'); PE.detalheTema(p[0], p[1]); };

  function vivoHtml(a){
    const mats = PE.MATS.filter(function(s){ return a.falcon[s] && PE.noPlano(a, s); });
    if(!mats.length) return '<p class="pe-lead">Você não tem matérias da Falcon no plano, então nada muda sozinho aqui. Cada capítulo da estrutura da Falcon tem prazo, e você estuda pelo seu material.</p>';
    const prev = [], extras = [];
    mats.forEach(function(s){
      PE.unidadesDe(s, null).concat(s === 'HM' ? PE.ADM.previstas.filter(function(p){ return p.hmEmenta; }) : []).forEach(function(u){ if(u.prevista || u.hmEmenta) prev.push(Object.assign({}, u, { sig: s })); });
      (window.PlanoDados.UNIDADES[s] || []).concat(PE.ADM.previstas.filter(function(p){ return p.sig === s; })).forEach(function(u){ if(PE.ehExtra(s, u.n)) extras.push(Object.assign({ sig: s }, u)); });
    });
    const linha = function(u){ return '<li><span class="sg">' + u.sig + ' ' + u.n + '</span><span>' + esc(u.t) + '</span><span class="m">' + (u.quando ? 'prevista ' + esc(u.quando) : 'em produção') + '</span></li>'; };
    // por matéria, recolhidas quando são muitas (a ementa inteira de uma matéria passa de 50 unidades)
    const doGrupo = function(s){
      const l = prev.filter(function(u){ return u.sig === s; }), k = 'pv:' + s, ab = ST.abrir[k] != null ? ST.abrir[k] : prev.length <= 12; if(!l.length) return '';
      return '<div class="pe-pv-mat"><button class="pe-pest-ab" data-acao="perAbre" data-v="' + k + '" aria-expanded="' + ab + '"><span class="pe-g-ab' + (ab ? ' on' : '') + '"><svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 6 15 12 9 18"/></svg></span>' + PE.bolinha(s) + '<span class="n">' + esc(PE.NOME[s]) + '</span></button><span class="pe-mini">' + l.length + (l.length === 1 ? ' unidade' : ' unidades') + '</span></div>' + (ab ? '<ul class="pe-lista">' + l.map(linha).join('') + '</ul>' : '');
    };
    let h = '<div class="pe-duas"><div class="ini-card"><div class="ini-card-h">Unidades que ainda vão sair<span class="ini-hint">entram sozinhas</span></div>' +
      '<p class="pe-mini" style="margin:0 0 .5rem">' + (prev.length ? 'Já estão no plano com o tamanho previsto. Quando a unidade de verdade sair, ela toma o lugar, com os parágrafos, as aulas e as questões reais, e as datas se ajustam.' : 'Todas as unidades das suas matérias da Falcon já saíram.') + '</p>' + mats.map(doGrupo).join('') + '</div>';
    h += '<div class="ini-card"><div class="ini-card-h">Unidades que você pode mover ou tirar</div><p class="pe-mini" style="margin:0 0 .5rem">Estas são opcionais. Escolha perto de qual tema elas entram, ou tire do seu plano.</p><ul class="pe-lista">' +
      extras.map(function(u){
        const k = PE.chaveUn(u.sig, u.n), mv = (a.moverExtra || {})[k], fora = mv === 'fora', onde = fora ? null : mv || (window.PlanoDados.UNID_MACRO[u.sig] || {})[u.n] || u.macro;
        return '<li style="flex-wrap:wrap"><span class="sg">' + u.sig + ' ' + u.n + '</span><span class="pe-grow">' + esc(u.t) + '</span>' +
          '<select class="pe-in" style="width:auto;padding:.3rem 1.8rem .3rem .5rem;font-size:.72rem" data-muda="moverExtra" data-v="' + k + '"' + (fora ? ' disabled' : '') + '>' +
          PE.MAC[u.sig].map(function(m){ return '<option value="' + m.c + '"' + (m.c === onde ? ' selected' : '') + '>perto de ' + esc(m.t) + '</option>'; }).join('') + '</select>' +
          '<a class="pe-link" data-acao="tirarExtra" data-v="' + k + '">' + (fora ? 'pôr de volta' : 'tirar do plano') + '</a></li>';
      }).join('') + '</ul></div></div>';
    return h;
  }
  PE.ACOES.moverExtra = function(b){ const a = PE.A(); a.moverExtra = a.moverExtra || {}; a.moverExtra[b.dataset.v] = b.value; PE.recalcular('Você mudou uma unidade de lugar.'); };
  PE.ACOES.tirarExtra = function(b){ const a = PE.A(), k = b.dataset.v; a.moverExtra = a.moverExtra || {}; if(a.moverExtra[k] === 'fora') delete a.moverExtra[k]; else a.moverExtra[k] = 'fora'; PE.recalcular(a.moverExtra[k] === 'fora' ? 'Você tirou uma unidade opcional.' : 'A unidade voltou para o plano.'); };

  function dicasHtml(a){
    const d = [
      ['Questões antes de ler', a.qAntes ? 'Lembrete ligado: na tarefa de leitura de cada unidade aparece "passe os olhos nas questões antes de começar, sem responder". A ordem da unidade não muda. Ver as perguntas antes ajuda a ler procurando as respostas (efeito do teste prévio).' : 'Lembrete desligado. Se ligar, a tarefa de leitura de cada unidade lembra de passar os olhos nas questões antes de ler, sem responder. A ordem da unidade não muda.', a.qAntes ? 'Desligar o lembrete' : 'Ligar o lembrete', 'qAntes'],
      ['Contra o sono', 'Bateu o sono no meio da leitura? Levante e suba um lance de escadas dez vezes, depois volte para o mesmo parágrafo.', '', ''],
      ['Flashcards', a.flash === 'anki' ? 'Você usa o Anki: o plano reserva ' + PE.minFlash(a) + ' min por dia (' + a.cartoes + ' cartões a ' + a.segCarta + ' s). Se a pilha crescer, atualize nos ajustes.' : a.flash === 'falcon' ? 'O tempo dos flashcards segue a sua pilha do dia (1 min por cartão, entre 20 min e 1 h). Hoje: ' + PE.minFlash(a) + ' min.' : 'Você não usa flashcards. Se começar, o tempo entra sozinho no fim do dia.', '', ''],
      // v4: com flashcards não há revisão da semana (decisão 1 do retorno 3), a não ser que a pessoa adicione (pedido 31); fica a do fim do bloco
      !PE.revLigada(a) ? ['Revisão do fim do bloco', 'No fim de cada bloco, o plano reserva de 1 a 3 sessões, conforme o tamanho dele, para revisar o Caderno e testar os flashcards do bloco: primeiro escreva de memória, só depois confira. Em seguida vêm todas as questões de prova do bloco, também as que você já resolveu. Resolver de novo é o que fixa.', '', '']
        : ['Revisão da semana', 'Primeiro escreva de memória o que estudou; só depois abra o Caderno para conferir. O esforço de lembrar é o que fixa. No fim de cada bloco, o plano ainda reserva de 1 a 3 sessões para revisar o bloco inteiro e, em seguida, todas as questões de prova dele, também as que você já resolveu.', '', ''],
      // anotação da reunião (caminho do iniciante): a diferença entre método e técnica, como nos documentos do Marcílio
      ['Método e técnica', 'O método é o caminho inteiro do estudo, e ele fica: estudar o tema, organizar no Caderno, revisar, testar com questões e voltar em camadas. As técnicas são as ferramentas de cada etapa (o caderno, os flashcards, a folha em branco, o pomodoro), e podem mudar. Comece pelas simples e não use todas ao mesmo tempo. Se uma não servir para você, troque em "Ajustar o plano".', '', '']
    ];
    return '<div class="pe-duas">' + d.map(function(x){ return '<div class="ini-card"><div class="ini-card-h">' + esc(x[0]) + '</div><p class="pe-lead" style="margin:0;font-size:.84rem">' + esc(x[1]) + '</p>' + (x[2] ? '<div class="pe-acts" style="margin-top:.8rem"><button class="btn-ghost pe-sm" data-acao="' + x[3] + '">' + x[2] + '</button></div>' : '') + '</div>'; }).join('') + '</div>';
  }
  PE.ACOES.qAntes = function(){ const a = PE.A(); a.qAntes = !a.qAntes; PE.recalcular(a.qAntes ? 'Lembrete de questões antes de ler: ligado.' : 'Lembrete de questões antes de ler: desligado.'); };

  PE.ACOES.mentor = function(){ location.hash = '#/suporte'; };
})();

/* Maquete v5 (retorno 4) · o que as telas do aluno usam juntas: a tarefa com a unidade como pai, o selo de
   manutenção, os textos do avançado, o nome da temporada, "Hora de revisar", "Rendimento por hora", a tabela
   pela estrutura curricular e o edital (contagem regressiva, dica do dia e a escolha da reta final). */
(function(){
  'use strict';
  const PE = window.PlanoPE, M = PE.M, esc = PE.esc, ST = PE.ST, hm = PE.hm, dec = PE.dec;

  // ── a tarefa com a unidade como pai (pontos 2, 6 e 8): os grupos vêm de PE.itensSessaoV5 (F1) ──
  const ABRIR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
  PE.botaoUnidade = function(g){
    if(g.publicada && g.url) return '<a class="pe-abrir-un" href="' + esc(g.url) + '" target="_blank" rel="noopener" title="abre a unidade numa aba nova">' + ABRIR + 'Abrir a unidade</a>';
    return '<span class="pe-abrir-un off" aria-disabled="true" title="' + (g.prevista ? 'a unidade ainda vai sair' : 'a unidade ainda não foi publicada na Falcon') + '">ainda não publicada</span>';
  };
  // grupos da sessão. v7 (R7-14): as sessões fixas (revisão da semana, folha em branco) vêm da F1 com os passos
  // a sessão que não foi feita (não deu, ou passou sem marcar) mostra o que estava planejado
  PE.gruposDe = function(s, dia){
    s = PE.comoPlanejada(s);
    const fx = PE.textoSessao(s, dia);
    if(!fx) return PE.itensSessaoV5(s);
    const i = dia && dia.sessoes ? dia.sessoes.indexOf(s) : -1, o = i >= 0 ? PE.tarefasDoDia(PE.P, dia.data)[i] : null;
    if(o && o.ses === s) return o.grupos;
    return [{ tipo: s.sig === 'FC' || s.sig === 'EVO' ? 'flash' : s.sig === 'REV' ? 'revisao' : s.sig === 'SIM' ? 'questoes' : 'livre', sig: s.sig, titulo: fx.titulo, det: fx.det, min: s.min, linhas: [] }];
  };
  // opt.semBol: a bolinha da matéria já está na linha de fora (Meu plano, Início); opt.min: mostra o tempo de cada linha;
  // opt.passos (PE.passosDe): no dia de hoje, cada passo da revisão com a sua caixinha
  PE.gruposHtml = function(gs, opt){
    opt = opt || {};
    let np = 0;
    const ico = function(t){ return '<span class="pe-it-i" title="' + esc(PE.ROT_TIPO[t] || '') + '">' + (PE.ICO_TIPO[t] || PE.ICO_TIPO.leitura) + '</span>'; };
    const linha = function(l, passo){
      const n = passo ? np++ : 0, ok = passo && PE.passoFeito(opt.passos, n);
      return '<li' + (passo ? ' class="passo' + (ok ? ' ok' : '') + '"' : '') + '>' + (passo ? '<span class="ck' + (ok ? ' on' : '') + '" data-acao="passoTarefa" data-v="' + opt.passos.k + '|' + opt.passos.i + '|' + n + '" role="button" tabindex="0" aria-pressed="' + ok + '" aria-label="marcar este passo como feito" title="marcar este passo como feito">' + PE.CHECK + '</span>' : '') + ico(l.tipo) +
        '<span class="pe-grow">' + esc(l.txt) + (l.det ? '<small>' + esc(l.det) + '</small>' : '') + '</span>' + (opt.min !== false && l.min ? '<span class="m">' + hm(Math.round(l.min)) + '</span>' : '') + '</li>';
    };
    return gs.map(function(g, j){
      const ls = g.linhas || [], un = g.tipo === 'unidade';
      const lista = ls.length ? '<ul class="pe-un-l">' + ls.map(function(l){ return linha(l, !un && !!opt.passos); }).join('') + '</ul>' : '';
      if(un) return '<div class="pe-un' + (j ? ' segue' : '') + '"><div class="pe-un-h">' + (opt.semBol ? '' : PE.bolinha(g.sig)) + '<b>' + esc(g.titulo) + '</b>' + PE.botaoUnidade(g) + '</div>' + lista + '</div>';
      return '<div class="pe-it' + (j ? ' segue' : '') + (ls.length ? ' com-passos' : '') + '">' + ico(g.tipo) + '<div><div class="tt">' + esc(g.titulo) + '</div>' + (g.det ? '<div class="dt">' + esc(g.det) + '</div>' : '') + PE.edLinha(g) + lista +
        (g.banco ? '<div style="margin-top:.45rem"><a class="pe-abrir-un" href="' + esc(g.banco) + '" target="_blank" rel="noopener" title="abre o Banco de questões numa aba nova, já com o tema, só os itens de prova que você ainda não respondeu e a quantidade de hoje">' + ABRIR + 'Abrir no Banco</a></div>' : '') + '</div></div>';
    }).join('');
  };
  // ════════ v6 (retorno 5): o plano com prazo, as temporadas com estratégia e o Período de estudo ════════
  // as matérias do plano (R5-9): a F1 dá PE.matsDoPlano; sem ela, todas
  PE.noPlano = function(a, s){
    if(PE.noPlano0) return PE.noPlano0(a, s);
    if(!a.materias || !a.materias.length) return true;
    const l = PE.matsDoPlano ? PE.matsDoPlano(a) : a.materias, sg = PE.SIG[s] || s;
    return l.indexOf(s) >= 0 || l.indexOf(sg) >= 0 || ((s === 'LPL' || s === 'RED') && l.indexOf('LP') >= 0);
  };
  const nomeCurto = function(s){ return (PE.NOME[s] || s).split(' · ')[0]; };
  const listaE = function(l){ return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || ''; };
  // o selo "Plano de HB e HM" (só quando a pessoa escolheu algumas matérias)
  PE.seloMaterias = function(a){
    if(!a.materias || !a.materias.length) return '';
    const l = a.materias.filter(function(s){ return ['LPL', 'RED'].indexOf(s) < 0; });
    return 'Plano de ' + listaE(l.map(function(s){ return PE.SIG[s] || s; }));
  };
  const anosRot = function(x){ if(x == null) return ''; if(x < 1) return Math.round(x * 12) + ' meses'; return (x === 1 ? '1 ano' : dec(x, 1).replace(',0', '') + ' anos'); };
  // o nome do plano pelas duas respostas (D3/D4)
  const modoDo = function(a, P){ const m = (P && P.meta) || {}; return m.modo || (PE.FORM_MODO ? PE.FORM_MODO(a) : a.planoModo) || 'medida'; };
  PE.modoRot = function(a, P){
    if(PE.FORM_PRAZO_TXT) return modoDo(a, P) === 'prazo' ? PE.FORM_PRAZO_TXT(a) : 'Sob medida, no seu ritmo';
    const m = (P && P.meta) || {}, modo = modoDo(a, P);
    if(modo !== 'prazo') return 'sob medida';
    const d = a.duracao || {};
    return d.ateProva ? 'com prazo: até a prova de ' + d.ateProva : 'com prazo de ' + anosRot(m.anos || d.anos || 2);
  };
  // ── v7 (R7-7): o cartão do plano. O texto vem inteiro de PE.promessaPlano (F1), no tom do Marcílio: todo o
  //    edital, na profundidade que o tempo permitir. Nenhuma conta do motor aparece para o aluno ──
  PE.planoCardHtml = function(a, P){
    const p = PE.promessaPlano(a, P), selo = PE.seloMaterias(a) ? '<span class="pe-tag">' + esc(PE.seloMaterias(a)) + '</span>' : '';
    return '<div class="ini-card pe-pc"><div class="pe-pc-h"><span class="card-label">O seu plano</span>' + selo + '<a class="pe-link pe-pc-muda" data-acao="ajustes" data-v="estrategia">mudar de estratégia</a></div>' +
      '<h3 class="pe-pc-t">' + esc(p.titulo) + '</h3><p class="pe-pc-l">' + esc(p.lead) + '</p>' +
      ((p.itens || []).length ? '<div class="pe-pc-it">' + p.itens.map(function(x){ return '<div><b>' + esc(x.t) + '</b><p>' + esc(x.txt) + '</p></div>'; }).join('') + '</div>' : '') +
      (p.dica ? '<p class="pe-pc-dica">' + esc(p.dica) + '</p>' : '') + '</div>';
  };

  // ── v7 (R7-6): os passaportes. Um por temporada: o de agora, aberto; os terminados, encerrados (o canto furado,
  //    como num passaporte vencido). A coleção só mostra o que existe ──
  const EMBLEMA = (document.querySelector('.tb-brand-logo svg, .tb-brand svg') || {}).outerHTML || '';
  PE.capinhaPassaporte = function(x){
    const enc = x.estado === 'encerrado';
    return '<span class="pe-psp' + (enc ? ' enc' : '') + '" aria-hidden="true"><span class="pe-psp-in"><i>Passaporte</i><span class="pe-psp-e">' + EMBLEMA + '</span><b>Temporada ' + x.n + '</b><small>' + esc(x.numero || '') + '</small></span>' + (enc ? '<em>encerrado</em>' : '') + '</span>';
  };
  const contaResumo = function(r){
    r = r || {};
    return [[r.unidades, 'unidade', 'unidades'], [r.capitulos, 'capítulo', 'capítulos'], [r.itens, 'item de prova', 'itens de prova']].filter(function(x){ return x[0]; })
      .map(function(x){ return Number(x[0]).toLocaleString('pt-BR') + ' ' + (x[0] === 1 ? x[1] : x[2]); });
  };
  PE.contaPassaporte = contaResumo;
  PE.passaportesHtml = function(a, P){
    const l = PE.passaportes(a, P); if(!l.length) return '';
    const enc = l.filter(function(x){ return x.estado === 'encerrado'; }).length;
    return PE.sec('Os seus passaportes', enc ? (enc === 1 ? '1 encerrado' : enc + ' encerrados') + ' e 1 aberto' : 'um por temporada') + '<div class="pe-psps">' + l.slice().reverse().map(function(x){
      const ab = x.estado !== 'encerrado', c = contaResumo(x.resumo);
      return '<div class="pe-psp-l' + (ab ? ' aberto' : '') + '">' + PE.capinhaPassaporte(x) + '<div class="pe-psp-t"><span class="card-label">' + (ab ? 'Aberto' : 'Encerrado em ' + PE.dataCurta(x.fim)) + (x.exemplo ? ' · (exemplo)' : '') + '</span>' +
        '<h4>' + esc(x.nome) + '</h4>' + (x.rotulo ? '<p class="pe-psp-r">' + esc(x.rotulo) + '</p>' : '') + '<p class="pe-mini">' + PE.dataCurta(x.ini) + ' a ' + PE.dataCurta(x.fim) + '</p>' +
        (ab ? '<p class="pe-mini">' + (c.length ? 'Já tem ' + esc(listaE(c)) + '. ' : '') + 'Tudo o que você estudar nesta temporada fica registrado nele. Quando ela terminar, ele é carimbado e entra na sua coleção.</p><a class="pe-link" data-acao="pdfPassaporte">abrir o passaporte em PDF</a>'
            : (c.length ? '<p class="pe-mini">' + esc(listaE(c)) + ' nesta temporada.</p>' : '')) + '</div></div>';
    }).join('') + '</div>';
  };

  // ── o plano em PDF (plano/pdf.js): os arquivos só se baixam no clique ──
  PE.ACOES.pdf = function(b){
    if(PE.PDF) return PE.PDF.abre();
    if(b && b.disabled != null) b.disabled = true;
    const solta = function(){ if(b && b.disabled != null) b.disabled = false; };
    return window.PlanoEstudos.mais(['pdf-textos', 'pdf']).then(function(){ solta(); PE.PDF_V = window.PlanoEstudos.versao; PE.PDF.abre(); }, function(e){ solta(); console.warn('[plano]', e && e.message); PE.toast('Não consegui abrir o PDF agora. Confira a internet e tente de novo.'); });
  };
  PE.ACOES.pdfPassaporte = function(b){ ST.pdfTema = 'passaporte'; PE.ACOES.pdf(b); };

  // ── v7 (R7-8): o fim da temporada. Só aqui a pessoa monta a próxima ──
  const estRot = function(tp){ return (tp && (tp.rotulo || (tp.estrategia && PE.rotuloEstrategia(tp.estrategia)))) || ''; };
  PE.estrategiaRot = estRot;
  function seletorEstrategia(a, tp){
    const E = PE.ESTRATEGIAS, e = tp.estrategia || {};
    const op = function(campo, v, rot, on){ return '<button class="pe-op' + (on ? ' on' : '') + '" data-acao="tempEst" data-v="' + tp.n + '|' + campo + '|' + esc(String(v)) + '">' + esc(rot) + '</button>'; };
    const l = function(rot, ops){ return '<div class="pe-est-l"><span class="pe-mini">' + rot + '</span><div class="pe-ops">' + ops + '</div></div>'; };
    return '<div class="pe-est"><span class="pe-rot">A estratégia da Temporada ' + tp.n + ' · ' + (tp.escolhida ? 'a sua escolha' : 'a Falcon sugere, você escolhe') + '</span>' +
      l('Tempo', E.modos.map(function(o){ return op('modo', o.v, o.rot, e.modo === o.v); }).join('')) +
      (e.modo === 'prazo' ? l('Quanto', E.prazos.map(function(o){ return op('anos', o.v, o.rot, +e.anos === +o.v); }).join('')) : '') +
      l('O quê', E.focos.map(function(o){ return op('foco', o.v, o.rot, e.foco === o.v); }).join('')) +
      (PE.falconDoPlano(a) === 'com' ? '' : l('Falcon', op('falcon', 1, 'Com a Falcon', !!e.falcon) + op('falcon', 0, 'Com o meu material', !e.falcon))) + '</div>';
  }
  PE.ACOES.tempEst = function(b){
    const a = PE.A(), p = b.dataset.v.split('|'), n = +p[0], campo = p[1], x = PE.proximaTemporada(a, PE.P);
    const e = Object.assign({}, x.estrategia, (a.temporadasPlano || {})[n]), v = p.slice(2).join('|');
    e[campo] = campo === 'anos' ? +v : campo === 'falcon' ? v === '1' : v;
    if(e.modo === 'prazo' && !e.anos) e.anos = 1;
    a.temporadasPlano = Object.assign({}, a.temporadasPlano); a.temporadasPlano[n] = e;
    const y = window.scrollY; PE.render(); window.scrollTo(0, y);
  };
  PE.fimTemporadaHtml = function(a, P){
    const t = PE.temporadaAtual(a, P), px = PE.proximaTemporada(a, P), nome = a.nome.split(' ')[0], ps = PE.passaportes(a, P), pp = ps.find(function(x){ return x.n === t.n; });
    const feito = [['unidades', 'unidade', 'unidades'], ['capitulos', 'capítulo', 'capítulos'], ['itens', 'item de prova', 'itens de prova']], tot = PE.totaisPlano(a, P);
    const ms = PE.seloMaterias(a) ? listaE(PE.matsDoPlano(a).filter(function(s){ return PE.MATS.indexOf(s) >= 0; }).map(nomeCurto)) : 'o edital inteiro';
    let h = '';
    h += '<div class="pe-fimt"><div class="pe-fimt-c">' + PE.capinhaPassaporte(Object.assign({}, pp || { n: t.n, numero: '' }, { estado: 'encerrado' })) + '</div><div><span class="card-label">Temporada ' + t.n + ' concluída</span>' +
      '<h2>' + esc(nome) + ', você estudou ' + esc(ms) + '.</h2>' +
      '<p class="pe-lead">O passaporte da ' + esc(t.nome) + ' está carimbado e entrou na sua coleção. O esboço do quadro está pronto: a próxima temporada é a camada seguinte, com mais detalhe onde os seus resultados pedirem.</p>' +
      '<div class="pe-kpis pe-fimt-k">' + feito.filter(function(x){ return tot[x[0]]; }).map(function(x){ return '<div class="pe-kpi"><div class="k">' + (tot[x[0]] === 1 ? x[1] : x[2]) + '</div><div class="v">' + Number(tot[x[0]]).toLocaleString('pt-BR') + '</div><div class="s">nesta temporada</div></div>'; }).join('') +
      '<div class="pe-kpi"><div class="k">de estudo</div><div class="v">' + Math.round(tot.min / 60).toLocaleString('pt-BR') + ' h</div><div class="s">' + PE.dataCurta(t.ini) + ' a ' + PE.dataCurta(t.fim) + '</div></div></div></div></div>';
    h += PE.sec('Monte a Temporada ' + px.n, 'do seu jeito: dá para mudar depois') + '<div class="ini-card pe-prox-card"><div class="pe-prox-b"><div>' + seletorEstrategia(a, px) + '</div><div class="pe-prox-r"><span class="pe-rot">Como fica</span><h4>' + esc(estRot(px)) + '</h4>' +
      '<p class="pe-mini">' + PE.dataCurta(px.ini) + ' a ' + PE.dataCurta(px.fim) + ' · ' + PE.meses(px.dias || PE.difDias(px.ini, px.fim) + 1) + '</p>' + (px.txt ? '<p class="pe-mini">' + esc(px.txt) + '</p>' : '') +
      '<div class="pe-acts" style="margin-top:.9rem"><button class="btn-primary" data-acao="proxOk" data-v="' + px.n + '">Montar a Temporada ' + px.n + '</button></div></div></div>' +
      ((px.estrategia || {}).foco === 'resultados' ? PE.profundidadeHtml(a, P) : '') + '</div>';
    return h;
  };
  PE.ACOES.proxOk = function(b){ if(PE.novaTemporada) PE.novaTemporada(+b.dataset.v); };
  // tudo o que a temporada tem, para a tela do fim: unidades, capítulos (sem a Falcon), itens e minutos
  PE.totaisPlano = function(a, P){
    const un = {}, cap = {}; let itens = 0, min = 0;
    Object.keys(P.filas || {}).forEach(function(s){
      if(s[0] === '_') return;
      (P.filas[s] || []).forEach(function(t){
        if(!P.quando[t.id]) return;
        if(t.un) un[s + t.un] = 1; else if(t.cap != null) cap[s + t.cap] = 1;
        if(t.itens && !t.refaz) itens += t.itens;   // as da revisão do bloco são as mesmas questões, de novo
        min += t.min || 0;
      });
    });
    return { unidades: Object.keys(un).length, capitulos: Object.keys(cap).length, itens: itens, min: min };
  };
  // cada unidade (ou capítulo) num de 3 modos, pelos resultados (D6); só na tela do fim da temporada
  PE.profundidadeHtml = function(a, P){
    const L = PE.ADM.t2Limites || { calma: 60, questoes: 80 };
    const MODO_UN = { calma: ['Ler com calma', 'acerto abaixo de ' + L.calma + '%'], tranquilo: ['Reler e fazer as questões', 'de ' + L.calma + '% a ' + L.questoes + '%'], questoes: ['Só as questões', L.questoes + '% ou mais'] };
    const l = PE.profundidade(a, P) || [];
    if(!l.length) return '';
    const ex = l.some(function(x){ return x.exemplo; }), lim = ST.profTodas ? 9999 : 8;
    // sem a Falcon, a lista vem por capítulo da estrutura (un: null), não por unidade
    const temUn = l.some(function(x){ return x.un; }), temCap = l.some(function(x){ return !x.un; }), nome = temCap && !temUn ? ['capítulo', 'capítulos'] : ['unidade', 'unidades'];
    return '<div class="pe-prof"><span class="pe-rot">Cada ' + (temUn && temCap ? 'unidade (ou capítulo, onde você não tem a Falcon)' : nome[0]) + ', pelos seus resultados' + (ex ? ' (exemplo)' : '') + '</span><div class="pe-prof-g">' + Object.keys(MODO_UN).map(function(k){
      const us = l.filter(function(x){ return x.modo === k; });
      return '<div class="pe-prof-c ' + k + '"><div class="pe-prof-h"><b>' + MODO_UN[k][0] + '</b><span class="pe-mini">' + MODO_UN[k][1] + ' · ' + us.length + ' ' + (temUn && temCap ? '' : us.length === 1 ? nome[0] : nome[1]) + '</span></div>' +
        (us.length ? '<ul>' + us.slice(0, lim).map(function(x){ return '<li title="' + esc(x.txt || '') + '">' + PE.bolinha(x.sig) + '<span class="pe-grow">' + esc((PE.SIG[x.sig] || x.sig) + (x.un ? ' ' + x.un : '') + ' · ' + (x.titulo || '')) + '</span><span class="m">' + (x.acerto != null ? x.acerto + '%' : '') + '</span></li>'; }).join('') +
          (us.length > lim ? '<li class="pe-mini">e mais ' + (us.length - lim) + '</li>' : '') + '</ul>' : '<p class="pe-mini">nenhuma</p>') + '</div>';
    }).join('') + '</div>' + (l.length > 24 ? '<p style="margin:.6rem 0 0"><a class="pe-link" data-acao="profTodas">' + (ST.profTodas ? 'mostrar menos' : 'ver todas as ' + l.length) + '</a></p>' : '') + (ex ? '<p class="pe-mini">Os acertos são exemplo: no fim da temporada, a Falcon usa os seus resultados de verdade (questões, simulados e provas).</p>' : '') + '</div>';
  };
  PE.ACOES.profTodas = function(){ ST.profTodas = !ST.profTodas; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };

  // ── v7 (R7-17): adiantar. A tarefa feita antes do dia entra em hoje, e o resto do plano vem para antes ──
  // o que o plano ganhou com isso: compara o fim de antes com o de depois (o do plano; senão, o do ciclo de agora; senão,
  // o da matéria); quando nenhuma data chega a andar, diz quanto a pessoa está à frente
  PE.adiantaE = function(a, ids, msg){
    const fim0 = PE.P.fim, f0 = PE.faseDe(PE.P, PE.HOJE), n0 = f0 && f0.nome, ff0 = f0 && f0.fim;
    const ts = ids.map(function(id){ return PE.achaTarefa(PE.P, id); }).filter(Boolean), sg = ts.length && PE.MATS.indexOf(PE.SIG[ts[0].sig] || ts[0].sig) >= 0 && ts.every(function(t){ return t.sig === ts[0].sig; }) ? ts[0].sig : null;   // o idioma não tem fim de ciclo
    const fimMat = function(){ return sg ? (PE.P.filas[sg] || []).reduce(function(m, t){ const q = PE.P.quando[t.id]; return q && q.fim > m && (!ff0 || q.fim <= ff0) ? q.fim : m; }, '') : ''; }, m0 = fimMat();
    const ja = {}; PE.adiantadasHoje(a).forEach(function(x){ ja[x.id] = 1; });
    PE.adiantar(a, ids);
    PE.recalcular(msg, true);
    const d = PE.difDias(PE.P.fim, fim0), f1 = PE.P.fases.find(function(f){ return f.nome === n0; }), dc = f1 ? PE.difDias(f1.fim, ff0) : 0, dias = function(n){ return n === 1 ? '1 dia' : n + ' dias'; };
    const dm = m0 && fimMat() ? PE.difDias(fimMat(), m0) : 0, min = PE.adiantadasHoje(a).reduce(function(t, x){ return t + (ja[x.id] ? 0 : x.min); }, 0);
    PE.aviso = msg + ' ' + (d > 0 ? 'O plano ficou ' + dias(d) + ' mais curto: agora termina em ' + PE.dataCurta(PE.P.fim) + '.'
      : dc > 0 ? 'O ' + n0 + ' agora termina ' + dias(dc) + ' antes, em ' + PE.dataCurta(f1.fim) + '.'
      : dm > 0 ? nomeT({ sig: sg }) + ((PE.P.filas[sg] || []).some(function(t){ const q = PE.P.quando[t.id]; return q && ff0 && q.ini > ff0; }) ? ', neste ciclo,' : '') + ' agora termina ' + dias(dm) + ' antes, em ' + PE.dataCurta(fimMat()) + '.'
      : 'Você está ' + hm(Math.max(1, Math.round(min))) + ' à frente: o que vinha depois já veio para antes.');
    const y = window.scrollY; PE.render(); window.scrollTo(0, y);
    PE.toast(PE.aviso);
  };
  const TIPO_AD = { marco: 1 };
  const idsDe = function(s, falta){ const l = []; (s.itens || []).forEach(function(it){ if(TIPO_AD[it.t.tipo] || (falta && !(it.ate < it.t.min - 0.5)) || l.indexOf(it.t.id) >= 0) return; l.push(it.t.id); }); return l; };
  const nomeT = function(s){ return (PE.NOME[s.sig] || s.sig).split(' · ')[0]; };
  // a tarefa de hoje que segue em outros dias ("dia 1 de 3"): o atalho para quem terminou tudo hoje
  PE.tudoHojeHtml = function(s, i){
    const ids = idsDe(s, true); if(s.fixo || s.extra || s.naoDeu || !ids.length) return '';
    return '<div class="pe-tudo"><span>' + (ids.length > 1 ? 'Estas tarefas seguem' : 'Esta tarefa segue') + ' nos próximos dias.</span><a data-acao="tudoHoje" data-v="' + esc(ids.join(',')) + '" data-i="' + i + '">terminei tudo hoje</a></div>';
  };
  PE.ACOES.tudoHoje = function(b){
    const s = PE.diaDe(PE.HOJE).sessoes[+b.dataset.i], m = {}; if(!s) return;
    if(!s.feito){ m[s.ch] = PE.marcaDe(s, 'f'); PE.marca(PE.HOJE, m); PE.recalcular(null, true); }
    PE.adiantaE(PE.A(), b.dataset.v.split(','), 'Você terminou hoje a tarefa inteira de ' + nomeT(s) + '.');
  };
  // num dia que ainda não chegou: "já fiz"
  PE.jaFizHtml = function(s, k){
    const ids = idsDe(s); if(s.fixo || s.extra || s.naoDeu || k <= PE.HOJE || !ids.length) return '';
    const partes = s.itens.some(function(it){ return it.partes > 1; });
    return '<div class="pe-tudo"><a data-acao="jaFiz" data-v="' + esc(ids.join(',')) + '" data-s="' + esc(s.sig) + '" data-k="' + k + '"' + (partes ? ' title="conta a tarefa inteira, com os outros dias dela"' : '') + '>já fiz</a></div>';
  };
  PE.ACOES.jaFiz = function(b){ PE.adiantaE(PE.A(), b.dataset.v.split(','), 'Você adiantou ' + nomeT({ sig: b.dataset.s }) + ', que estava em ' + PE.dataCurta(b.dataset.k).slice(0, 5) + '.'); };
  // no dia de hoje, o que foi adiantado aparece marcado e com "desfazer"
  PE.tagAdiantou = function(s, k, semTag){
    const ids = idsDe(s);
    return '<div class="pe-adt">' + (semTag ? '' : '<span class="pe-tag">Adiantado</span>') + (k === PE.HOJE ? '<a class="pe-link" data-acao="desfazAdiantar" data-v="' + esc(ids.join(',')) + '">desfazer</a>' : '') + '</div>';
  };
  PE.ACOES.desfazAdiantar = function(b){
    const a = PE.A(); b.dataset.v.split(',').forEach(function(id){ PE.desfazAdiantar(a, id); });
    const y = window.scrollY; PE.recalcular('A tarefa voltou para o dia dela.'); window.scrollTo(0, y);
  };
  // a janela "Adiantar": as próximas tarefas, na ordem do plano
  PE.ACOES.adiantar = function(){ ST.ad = { sig: '', ids: [], n: 12 }; janelaAdiantar(); };
  // a unidade com aulas vem em várias partes (ler, assistir, ler): na janela, as partes do mesmo dia são uma linha só
  function agrupaAd(l){
    const out = [], de = {};
    l.forEach(function(t){
      const k = t.un ? t.dia + '|' + t.sig + '|' + t.un : t.id, g = de[k];
      if(!g){ out.push(de[k] = Object.assign({}, t, { ids: [t.id], dets: [t.det] })); return; }
      g.ids.push(t.id); g.dets.push(t.det); g.min += t.min; g.parcial = g.parcial || t.parcial; g.partes = Math.max(g.partes, t.partes);
    });
    out.forEach(function(g){ g.id = g.ids.join(','); g.det = g.dets.length > 3 ? g.dets.slice(0, 2).join('; ') + '; e mais ' + (g.dets.length - 2) + ' partes da unidade' : g.dets.join('; '); });
    return out;
  }
  function janelaAdiantar(){
    const a = PE.A(), P = PE.P, A = ST.ad, todas = agrupaAd(PE.adiantaveis(a, P, {})), l = A.sig ? agrupaAd(PE.adiantaveis(a, P, { sig: A.sig })) : todas;
    const mats = []; todas.forEach(function(t){ if(mats.indexOf(t.sig) < 0) mats.push(t.sig); });
    ST.ad.todas = todas.concat(l);
    let dia = null;
    const h = '<p class="pe-lead">Sobrou tempo e você estudou algo que estava marcado para outro dia? Marque aqui: entra como feito hoje, não aparece de novo, e o resto do plano vem para antes.</p>' +
      '<div class="pe-ad-f"><label class="pe-mini" for="adMat">Matéria</label><select class="pe-in pe-g-f-sel" id="adMat" data-muda="adMat"><option value="">todas</option>' + mats.map(function(s){ return '<option value="' + s + '"' + (A.sig === s ? ' selected' : '') + '>' + esc(PE.NOME[s] || s) + '</option>'; }).join('') + '</select></div>' +
      (l.length ? '<div class="pe-ad-l">' + l.slice(0, A.n).map(function(t){
        const cab = t.dia !== dia ? '<div class="pe-ad-d">' + (t.dia === PE.HOJE ? 'hoje' : PE.diaRot(t.dia)) + '</div>' : ''; dia = t.dia;
        return cab + '<label class="pe-ad-t"><input type="checkbox" data-muda="adMarca" data-v="' + esc(t.id) + '"' + (A.ids.indexOf(t.id) >= 0 ? ' checked' : '') + '>' + PE.bolinha(t.sig) + '<span class="pe-grow"><b>' + esc(t.titulo) + '</b>' + (t.det ? '<small>' + esc(t.det) + '</small>' : '') +
          (t.partes > 1 || t.parcial ? '<small class="p">' + (t.parcial ? 'o que falta dela' : 'a tarefa inteira, que ocuparia ' + t.partes + ' dias') + '</small>' : '') + '</span><span class="m">' + hm(Math.round(t.min)) + '</span></label>';
      }).join('') + '</div>' + (l.length > A.n ? '<p style="margin:.6rem 0 0"><a class="pe-link" data-acao="adMais">mostrar mais tarefas</a></p>' : '') : '<p class="pe-mini">Nenhuma tarefa para adiantar nesta matéria.</p>') +
      '<div class="pe-ad-p"><span id="adTot">' + adTotal() + '</span><button class="btn-primary" id="adOk" data-acao="adiantarOk"' + (A.ids.length ? '' : ' disabled') + '>Marcar como feito hoje</button><button class="btn-ghost" data-acao="fecharModal">Cancelar</button></div>';
    const corpo = PE.$('#peModal .modal-body'), y = corpo && corpo.querySelector('.pe-ad-l') ? corpo.querySelector('.pe-ad-l').scrollTop : 0;
    PE.modal(['Plano', 'Adiantar tarefas'], h, true);
    const nl = PE.$('#peModal .pe-ad-l'); if(nl) nl.scrollTop = y;
  }
  const adTotal = function(){
    const A = ST.ad, min = A.ids.reduce(function(t, id){ const x = A.todas.find(function(y){ return y.id === id; }); return t + (x ? x.min : 0); }, 0);
    return A.ids.length ? '<b>' + (A.ids.length === 1 ? '1 tarefa' : A.ids.length + ' tarefas') + '</b> · ' + hm(Math.round(min)) : 'Nenhuma tarefa marcada';
  };
  PE.ACOES.adMat = function(b){ ST.ad.sig = b.value; ST.ad.n = 12; janelaAdiantar(); };
  PE.ACOES.adMais = function(){ ST.ad.n += 20; janelaAdiantar(); };
  PE.ACOES.adMarca = function(b){
    const A = ST.ad, id = b.dataset.v; A.ids = A.ids.filter(function(x){ return x !== id; }); if(b.checked) A.ids.push(id);
    PE.$('#adTot').innerHTML = adTotal(); PE.$('#adOk').disabled = !A.ids.length;
  };
  PE.ACOES.adiantarOk = function(){
    const A = ST.ad; if(!A || !A.ids.length) return;
    const n = A.ids.length, min = A.ids.reduce(function(t, id){ const x = A.todas.find(function(y){ return y.id === id; }); return t + (x ? x.min : 0); }, 0);
    PE.ACOES.fecharModal();
    PE.adiantaE(PE.A(), A.ids.join(',').split(','), 'Você adiantou ' + (n === 1 ? '1 tarefa' : n + ' tarefas') + ' (' + hm(Math.round(min)) + ').');
  };

  // ── v7 (R7-4): na ficha, o curso que a pessoa TEM: com a Falcon, a capa e quem ensina; com outro curso, o nome dele
  //    e só a capa que ela pôs; com livro, o livro ──
  PE.fichaCursoHtml = function(a, s, mods){
    const sg = PE.SIG[s] || s, nU = mods.reduce(function(t, m){ return t + m.grupos.filter(function(g){ return g.un; }).length; }, 0), nM = mods.filter(function(m){ return m.t !== 'Diagnóstico' && m.t !== 'Outras tarefas'; }).length;
    const caixa = function(img, rot, t, sub, det){ return '<div class="pe-fc">' + img + '<div><span class="pe-rot">' + rot + '</span><b>' + esc(t) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + (det ? '<small>' + esc(det) + '</small>' : '') + '</div></div>'; };
    const foto = function(u){ return '<span class="pe-fc-i" style="background-image:url(' + esc(u) + ')"></span>'; };
    const sem = '<span class="pe-fc-i pe-fc-s" style="--c:' + (PE.COR[s] || 'var(--accent)') + '">' + esc(sg) + '</span>', div = nM ? nM + (nM === 1 ? ' módulo' : ' módulos') + (nU ? ' · ' + nU + (nU === 1 ? ' unidade' : ' unidades') : '') : '';
    if(a.falcon[sg]){ const c = PE.CURSO[sg]; return caixa(foto(c.capa), 'O seu curso · Falcon', PE.NOME[sg], 'com ' + c.prof, div); }
    const c = PE.cursoDe(a, s);
    if(c) return caixa(c.capa ? foto(c.capa) : sem, 'O seu curso', c.nome, c.empresa, 'o plano vai módulo a módulo, até o capítulo');
    const li = PE.livroDaPessoa(a, s), o = li && li.o;
    if(li) return caixa(o ? PE.capaLivro(o, 44) : sem, 'O seu livro', o ? o.t : li.livre, o ? o.a : '', 'o plano vai módulo a módulo, até o capítulo');
    return caixa(sem, 'O seu material', a.material || 'O seu material', '', 'o plano vai módulo a módulo, até o capítulo');
  };

  // ── o Período de estudo (R5-5..7): cada matéria pela estrutura da Falcon, capítulo a capítulo ──
  const edTit = function(c){
    if(String(c).split('.').length > 2) return (window.PlanoDados.EDITAL_SUB || {})[c] || '';
    const m = PE.macroDe ? PE.macroDe(c) : null; if(m) return m.t;
    const s = window.PlanoDados.MACRO_SIG ? window.PlanoDados.MACRO_SIG[+String(c).split('.')[0]] : null, l = ((window.PlanoDados.EDITAL || {})[s] || []).find(function(x){ return x.c === c; });
    return l ? l.t : '';
  };
  const curta = function(t, n){ t = String(t || '').replace(/\.$/, ''); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; };
  PE.edRotulo = function(c, n){ const t = edTit(c); return c + (t ? ' ' + curta(t, n || 60) : ''); };
  // a linha "No edital" de uma tarefa por capítulo (quem não tem a Falcon)
  PE.edLinha = function(g){
    const ed = g.ed || (g.t && g.t.ed); if(!ed || !ed.length) return '';
    const cap = g.cap != null && PE.capsDe ? PE.capsDe(g.sig).find(function(c){ return String(c.id) === String(g.cap); }) : null;
    if(cap && !g.fonte) g = Object.assign({ fonte: cap.fonte }, g);
    return '<div class="pe-it-ed"><span>No edital:</span> ' + ed.slice(0, 4).map(function(c){ return '<span class="pe-ed-c">' + esc(PE.edRotulo(c, 44)) + '</span>'; }).join('') + (ed.length > 4 ? '<span class="pe-mini">e mais ' + (ed.length - 4) + '</span>' : '') + '</div>';
  };
  // v7 (R7-15): o módulo com as datas e os dias dele; os capítulos; e, com a Falcon, as unidades em linhas próprias,
  // que abrem e fecham por capítulo (o de agora já vem aberto). Sem a Falcon, para no capítulo.
  PE.periodoHtml = function(a, P){
    const per = PE.periodos(a, P) || {}, ordem = ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP'], mats = ordem.filter(function(s){ return (per[s] || []).length; });
    if(!mats.length) return '<p class="pe-mini">O Período de estudo aparece quando o plano tiver as datas de cada capítulo.</p>';
    const agora = (PE.faseDe(P, PE.HOJE).mats || []).map(function(s){ return PE.SIG[s] || s; }).find(function(s){ return mats.indexOf(s) >= 0; });
    const sg = mats.indexOf(ST.perVer) >= 0 ? ST.perVer : agora || mats[0], l = per[sg], comF = !!a.falcon[sg], sigla = PE.SIG[sg] || sg;
    const ch = function(r, i){ return 'per:' + sg + ':' + (r.capId != null ? r.capId : 'x' + i); };
    const hoje = l.findIndex(function(r){ return r.ini && r.ini <= PE.HOJE && r.fim >= PE.HOJE && (r.uns || []).length; }), prim = hoje >= 0 ? hoje : l.findIndex(function(r){ return r.ini && r.fim >= PE.HOJE && (r.uns || []).length; });
    const aberto = function(r, i){ const v = ST.abrir[ch(r, i)]; return (r.uns || []).length > 0 && (v != null ? v : i === prim); };
    const quando = function(o){ return '<b>' + PE.dataCurta(o.ini) + ' a ' + PE.dataCurta(o.fim) + '</b><small>' + o.dias + (o.dias === 1 ? ' dia' : ' dias') + '</small>'; };
    const comU = l.filter(function(r){ return (r.uns || []).length; }), todas = comU.length > 0 && l.every(function(r, i){ return !(r.uns || []).length || aberto(r, i); });
    let h = '<p class="pe-mini" style="margin:0 0 .8rem">' + (comF ? 'Cada matéria pela estrutura da Falcon: o módulo, os capítulos dele e as unidades de cada capítulo, com as datas.' : 'Cada matéria pela estrutura da Falcon: o módulo e os capítulos dele, que você estuda no seu material no período marcado.') + ' Ao lado, os tópicos do edital que o capítulo cobre.</p>' +
      '<div class="pe-row pe-pest-top"><div class="seg pe-pest-seg">' + mats.map(function(s){ return '<button class="seg-btn' + (s === sg ? ' is-active' : '') + '" data-acao="perVer" data-v="' + s + '">' + esc(PE.SIG[s] || s) + '</button>'; }).join('') + '</div>' +
      (comU.length ? '<a class="pe-link" data-acao="perTodas" data-v="' + (todas ? '0' : '1') + '">' + (todas ? 'recolher as unidades' : 'mostrar todas as unidades') + '</a>' : '') + '</div>';
    h += '<div class="pe-pest"><div class="pe-pest-cab"><span>Módulo, capítulo' + (comF ? ' e unidade' : '') + '</span><span>Período de estudo</span><span>No edital</span></div>';
    PE.periodoModulos(l).forEach(function(m){
      const nC = m.linhas.filter(function(r){ return !r.previstas; }).length, nU = m.linhas.reduce(function(t, r){ return t + (r.uns || []).length; }, 0);
      h += '<div class="pe-pest-mod"><span class="c">' + PE.bolinha(sg) + '<b>' + esc(m.mod || PE.NOME[sg]) + '</b></span><span class="d">' + (m.ini ? quando(m) : '') + '</span><span class="e pe-mini">' + [nC ? nC + (nC === 1 ? ' capítulo' : ' capítulos') : '', nU ? nU + (nU === 1 ? ' unidade' : ' unidades') : ''].filter(Boolean).join(' · ') + '</span></div>';
      m.linhas.forEach(function(r){
        const i = l.indexOf(r), ab = aberto(r, i), us = r.uns || [], semData = !r.ini, nomeC = r.previstas ? 'Unidades que ainda vão sair' : r.cap || r.mod || '';
        h += '<div class="pe-pest-l' + (semData ? ' fora' : '') + (r.ini && r.ini <= PE.HOJE && r.fim >= PE.HOJE ? ' agora' : '') + (ab ? ' aberto' : '') + '"><span class="c"><span>' + esc(nomeC) + '</span>' +
          (us.length ? '<button class="pe-pest-ab" data-acao="perAbre" data-v="' + esc(ch(r, i)) + '" aria-expanded="' + ab + '"><span class="pe-g-ab' + (ab ? ' on' : '') + '"><svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 6 15 12 9 18"/></svg></span>' + us.length + (us.length === 1 ? ' unidade' : ' unidades') + '</button>' : '') + '</span>' +
          '<span class="d">' + (semData ? '<span class="pe-mini">' + (r.ja ? 'você já tinha estudado' : r.previstas ? 'quando saírem' : 'leitura complementar') + '</span>' : quando(r)) + '</span>' +
          '<span class="e">' + ((r.ed || []).length ? r.ed.map(function(c){ return '<span class="pe-ed-c" title="' + esc(c + ' ' + edTit(c)) + '">' + esc(PE.edRotulo(c, 52)) + '</span>'; }).join('') : '<span class="pe-mini">' + (r.previstas ? 'o tópico entra quando a unidade sair' : 'sem tópico do edital') + '</span>') +
          '</span></div>';   // v7: a ligação "proposta" só se vê no Admin
        if(ab) us.forEach(function(u){
          h += '<div class="pe-pest-u' + (u.ini && u.ini <= PE.HOJE && u.fim >= PE.HOJE ? ' agora' : '') + '"><span class="c"><i>' + esc(sigla + ' ' + u.un) + '</i><span>' + esc(u.titulo) + '</span></span><span class="d">' + (u.ini ? quando(u) : '<span class="pe-mini">' + (u.ja ? 'você já tinha estudado' : u.publicada ? 'leitura complementar' : 'quando sair') + '</span>') + '</span>' +
            '<span class="e">' + PE.botaoUnidade({ url: PE.urlUn(sg, u.un), publicada: u.publicada, prevista: !PE.unReal(sg, u.un) }) + '</span></div>';
        });
      });
    });
    return h + '</div><p class="pe-mini" style="margin-top:.7rem">As datas vão do primeiro ao último dia em que cada parte aparece no plano; as matérias ' + PE.parte(PE.A()).do + ' dividem a semana, então os períodos podem se cruzar.</p>';
  };
  PE.ACOES.perAbre = function(b){ ST.abrir[b.dataset.v] = b.getAttribute('aria-expanded') !== 'true'; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  PE.ACOES.perTodas = function(b){ PE.$$('.pe-pest-ab').forEach(function(x){ ST.abrir[x.dataset.v] = b.dataset.v === '1'; }); const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  PE.ACOES.perVer = function(b){ ST.perVer = b.dataset.v; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  // "qua, 02/12"
  PE.diaRot = function(k){ return PE.DIAS[M.D(k).getDay()] + ', ' + PE.dataCurta(k).slice(0, 5); };

  // ── modo manutenção (ponto 11 do contrato F3): o selo na matéria, com o porquê que a diretora escreveu ──
  PE.manutencaoDe = function(a, sig){
    if(!PE.emManutencao || !PE.emManutencao(a, sig)) return null;
    const v = (a.manutencao || {})[PE.SIG[sig] || sig];
    return { porque: typeof v === 'string' ? v : (v && (v.porque || v.motivo || v.txt)) || 'a diretora pedagógica pôs esta matéria em manutenção, para você não esquecer o que já sabe' };   // a Sala (F3) grava true; o texto vem daqui
  };
  PE.manutTag = function(a, sig){
    const m = PE.manutencaoDe(a, sig);
    return m ? ' <span class="pe-tag at pe-manut" title="' + esc('Manutenção: ' + m.porque + '. Só questões, revisão e discursivas; leitura nova não entra.') + '">manutenção</span>' : '';
  };
  PE.ehAvancado = function(a){ return PE.perfil ? PE.perfil(a) === 'avancado' : a.nivel === 'segunda'; };

  // ── o nome da temporada (lápis no Cronograma e no Meu plano; campo no Ajustar o plano) ──
  PE.temporadasDe = function(a, P){ return PE.temporadas(a, P); };
  PE.LAPIS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
  PE.nomeTemporada = function(a, n, nome){
    nome = String(nome || '').trim().slice(0, 40);
    a.temporadaNomes = Object.assign({}, a.temporadaNomes);
    if(nome) a.temporadaNomes[n] = nome; else delete a.temporadaNomes[n];
  };
  // v6 (R5-4): o nome da temporada se edita no lugar: o lápis troca o nome por um campo (Enter grava, Esc desiste).
  // No Gantt, o lápis da barra abre a gaveta da temporada já com o campo aberto (a barra é estreita demais).
  PE.ACOES.tempNome = function(b){
    const a = PE.A(), n = +b.dataset.v;
    if(b.closest('.pe-g-bar')){ PE.ACOES.gTemp(b); const h3 = document.querySelector('.pe-drawer h3[data-temp]'); if(h3) PE.editarTemp(h3, n, a); return; }
    PE.editarTemp(b.closest('.pe-nl-alvo') || b.parentNode, n, a);
  };
  PE.editarTemp = function(alvo, n, a){
    a = a || PE.A();
    PE.editarNoLugar(alvo, { campos: [{ k: 'v', rot: 'Nome da temporada ' + n, valor: (a.temporadaNomes || {})[n] || '', ph: 'Temporada ' + n + ' (ex.: Nivelamento)', max: 40 }],
      gravar: function(v){
        const naGaveta = !!alvo.closest('.pe-drawer');
        PE.nomeTemporada(a, n, v.v);
        PE.toast('A temporada ' + n + ' agora se chama "' + ((a.temporadaNomes || {})[n] || 'Temporada ' + n) + '".');
        if(naGaveta && PE.ACOES.gTemp) setTimeout(function(){ PE.ACOES.gTemp({ dataset: { v: String(n) } }); }, 0);
      } });
  };

  // ── v6 (R5-4): editar no próprio lugar. O conteúdo de `alvo` vira um ou mais campos com Gravar e Desistir;
  //    Enter grava, Esc desiste. ──
  let NL = null;
  PE.editarNoLugar = function(alvo, o){
    if(!alvo) return;
    PE.fecharNoLugar();
    NL = { alvo: alvo, html: alvo.innerHTML, o: o };
    alvo.classList.add('pe-nl-on');
    const cs = o.campos, um = cs.length === 1;
    alvo.innerHTML = '<span class="pe-nl' + (um ? ' um' : '') + '" data-acao="nlNada">' + cs.map(function(c){
      return '<span class="pe-nl-c">' + (um ? '' : '<span class="pe-nl-rot">' + esc(c.rot) + '</span>') +
        '<input class="pe-in pe-nl-in" data-k="' + c.k + '" type="' + (c.tipo || 'text') + '" value="' + esc(c.valor || '') + '" placeholder="' + esc(c.ph || '') + '"' + (c.max ? ' maxlength="' + c.max + '"' : '') + ' aria-label="' + esc(c.rot) + '"></span>';
    }).join('') + '<span class="pe-nl-b"><button class="btn-primary pe-sm" type="button" data-acao="nlGravar">Gravar</button><button class="btn-ghost pe-sm" type="button" data-acao="nlDesistir">Desistir</button>' +
      '<span class="pe-mini">Enter grava · Esc desiste</span></span></span>';
    PE.$$('.pe-nl-in', alvo).forEach(function(inp){
      inp.addEventListener('keydown', function(ev){
        if(ev.key === 'Enter'){ ev.preventDefault(); ev.stopPropagation(); PE.ACOES.nlGravar(); }
        else if(ev.key === 'Escape'){ ev.preventDefault(); ev.stopPropagation(); PE.fecharNoLugar(); }
      });
    });
    const f = alvo.querySelector('.pe-nl-in'); if(f){ f.focus(); f.select(); }
  };
  PE.fecharNoLugar = function(){
    if(!NL) return;
    if(NL.alvo.isConnected){ NL.alvo.innerHTML = NL.html; NL.alvo.classList.remove('pe-nl-on'); }
    NL = null;
  };
  PE.ACOES.nlNada = function(){};
  PE.ACOES.nlDesistir = function(){ PE.fecharNoLugar(); };
  PE.ACOES.nlGravar = function(){
    if(!NL) return;
    const v = {}, o = NL.o;
    PE.$$('.pe-nl-in', NL.alvo).forEach(function(inp){ v[inp.dataset.k] = inp.value; });
    NL = null;
    o.gravar(v);
    const y = window.scrollY; PE.render(); window.scrollTo(0, y);
  };

  // ── Hora de revisar e Rendimento por hora (ponto 13 do retorno 4): exemplos da F1, texto suave ──
  PE.revisarHtml = function(a, P){
    const l = PE.horaRevisar ? PE.horaRevisar(a, P) : [];
    if(!l.length) return '';
    const ex = l.some(function(x){ return x.exemplo; });
    return '<div class="ini-card pe-revisar"><div class="ini-card-h">Hora de revisar<span class="ini-hint">' + (ex ? '(exemplo)' : 'sem pressa') + '</span></div>' +
      '<ul class="pe-lista pe-rv-l">' + l.map(function(x){
        const url = PE.urlUn ? PE.urlUn(x.sig, x.un) : null;
        return '<li>' + PE.bolinha(x.sig) + '<span class="pe-grow"><b>' + esc((PE.SIG[x.sig] || x.sig) + ' ' + x.un + ' · ' + x.titulo) + '</b><small>' + esc(x.porque) + '</small></span>' +
          (url ? '<a class="pe-link m" href="' + esc(url) + '" target="_blank" rel="noopener">revisar</a>' : '') + '</li>';
      }).join('') + '</ul><p class="pe-mini" style="margin:.6rem 0 0">Uma revisão curta agora (o Caderno, ' + (a.flash === 'nao' ? 'a folha em branco' : 'os flashcards') + ' e os itens da unidade) segura o que você estudou. Escolha uma quando der: o plano não muda por isso.</p></div>';
  };
  PE.rendimentoHtml = function(a){
    const l = PE.rendimento ? PE.rendimento(a) : [];
    if(!l.length) return '';
    const mx = Math.max.apply(null, l.map(function(x){ return x.pontos10h; })), ex = l.some(function(x){ return x.exemplo; });
    return '<div class="ini-card pe-rend"><div class="ini-card-h">Rendimento por hora<span class="ini-hint">' + (ex ? '(exemplo)' : 'pelos seus resultados') + '</span></div>' +
      '<ul class="pe-lista pe-rd-l">' + l.map(function(x){
        return '<li><span class="pe-dot" style="--c:' + (PE.COR[x.sig] || 'var(--accent)') + '"></span><span class="pe-grow">' + esc(PE.NOME[x.sig] || x.sig) + '<span class="pe-rd-b"><i style="width:' + Math.round(x.pontos10h / (mx || 1) * 100) + '%;--c:' + (PE.COR[x.sig] || 'var(--accent)') + '"></i></span></span><span class="m">+' + dec(x.pontos10h) + ' a cada 10 h</span></li>';
      }).join('') + '</ul><p class="pe-mini" style="margin:.6rem 0 0">' + esc(l[0].txt) + '</p>' +
      '<p class="pe-mini" style="margin:.4rem 0 0;color:var(--text-mute)">Pontos da nota a cada 10 h de estudo, pelos seus simulados e provas. É uma pista para conversar com o mentor, não uma ordem.</p></div>';
  };

  // ── "Por que cada tema tem esse tempo" (ponto 4): pela estrutura curricular, com os temas em pílulas ──
  PE.estruturaHtml = function(a, P, sig){
    const ops = ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP', 'LPL'].filter(function(s){ return PE.noPlano(a, s) || s === sig; });
    let h = '<div class="pe-row" style="margin-bottom:.9rem;flex-wrap:wrap;align-items:center"><div class="seg" style="flex-wrap:wrap">' + ops.map(function(s){ return '<button class="seg-btn' + (s === sig ? ' is-active' : '') + '" data-acao="verMacro" data-v="' + s + '">' + (s === 'LP' ? 'LP gramática' : s === 'LPL' ? 'LP leitura' : s) + '</button>'; }).join('') + '</div>' +
      '<a class="pe-link" style="margin-left:auto" data-acao="tempoModo" data-v="edital">ver por tema do edital</a></div>';
    const mods = PE.estruturaMateria(P, sig), uns = PE.unidadesDe(PE.SIG[sig] || sig, a);
    if(!mods.length) return h + '<p class="pe-mini">Esta matéria não tem tempo no seu plano.</p>';
    const temas = function(ts){
      const cs = [];
      ts.forEach(function(t){ String(t.cod && t.tipo !== 'brainstorm' && t.tipo !== 'discursiva' ? t.cod : t.macro || '').split(', ').forEach(function(c){ if(c && PE.macroDe(c) && cs.indexOf(c) < 0) cs.push(c); }); });
      return cs.map(function(c){ const m = PE.macroDe(c); return '<button class="pe-pill" data-acao="abrirTema" data-v="' + sig + '|' + c + '" title="' + esc(c + ' ' + m.t) + '"><b>' + c + '</b>' + esc(m.t) + '</button>'; }).join('');
    };
    const itensDe = function(g){ return g.un && PE.unReal(sig, g.un) ? PE.itensUn(sig, g.un) : null; };   // só o que está na plataforma: na prevista, um traço
    const num = function(v){ return v == null ? '<span class="dim">—</span>' : v; };
    let tot = 0;
    h += '<div class="pe-tabwrap"><table class="pe-tab pe-estrut"><thead><tr><th>Módulo e unidade</th><th class="n">Horas no plano</th><th class="n">Itens: todas as provas</th><th class="n">Últimas 10</th><th class="n">Últimas 5</th></tr></thead><tbody>' +
      mods.map(function(m){
        const its = m.grupos.map(itensDe).filter(Boolean), soma = function(k){ return its.length ? its.reduce(function(q, x){ return q + (x[k] || 0); }, 0) : null; };
        tot += m.min;
        return '<tr class="mod"><td><b>' + esc(m.t) + '</b><span class="pe-mini"> · ' + PE.dataCurta(m.ini) + ' a ' + PE.dataCurta(m.fim) + '</span></td><td class="n">' + dec(m.min / 60, 0) + ' h</td><td class="n">' + num(soma('provas')) + '</td><td class="n">' + num(soma('ult10')) + '</td><td class="n">' + num(soma('ult5')) + '</td></tr>' +
          m.grupos.map(function(g){
            // "prevista": a equipe ainda vai escrever; "ainda não publicada": já existe na Falcon, falta publicar
            const u = g.un ? uns.find(function(x){ return x.n === g.un; }) : null, it = itensDe(g), real = g.un && PE.unReal ? PE.unReal(sig, g.un) : null;
            const tag = !g.un ? '' : real ? (real.pub ? '' : ' <span class="pe-tag ex">ainda não publicada</span>') : (!u || u.prevista ? ' <span class="pe-tag ex">prevista</span>' : '');
            return '<tr class="un"><td><div class="pe-estr-t">' + (g.un ? '<img src="' + PE.capaUnidade(sig, g.un) + '" alt="" loading="lazy">' : '<span class="pe-g-cv vazio"></span>') + '<span>' + esc(g.label) + tag + '</span></div>' +
              '<div class="pe-pills">' + temas(g.tarefas) + '</div></td><td class="n">' + hm(g.min) + '</td><td class="n">' + num(it && it.provas) + '</td><td class="n">' + num(it && it.ult10) + '</td><td class="n">' + num(it && it.ult5) + '</td></tr>';
          }).join('');
      }).join('') + '<tr class="tot"><td>Total da matéria</td><td class="n">' + dec(tot / 60, 0) + ' h</td><td></td><td></td><td></td></tr></tbody></table></div>';
    h += '<p class="pe-mini" style="margin-top:.6rem">A ordem é a do curso: módulo e, dentro dele, cada unidade (as previstas entram com o tamanho previsto e trocam de lugar com a de verdade quando ela sair). Itens: quantos itens de provas passadas estão nas questões da unidade, na Falcon: de todas as provas, das últimas 10 e das últimas 5. As pílulas são os temas do edital que a unidade cobre; clique numa para ver por que o tema tem esse tempo.</p>';
    return h;
  };
  PE.ACOES.tempoModo = function(b){ ST.tempoModo = b.dataset.v; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };

  // ── o edital saiu (ponto 10): contagem regressiva, a dica da reta final do dia e a escolha ──
  // As dicas saem das regras do método do Marcílio, levantadas em ../pesquisa (artigos-marcilio.md = A,
  // metodo-marcilio-docs.md = D). Cada uma traz a regra de origem; nada aqui é invenção.
  PE.DICAS_RETA = [
    'Na reta final não entra conteúdo novo: o tempo vai para revisar o que você já produziu e resolver itens.',                                  // A R63 (TT3 p.19); D R75
    'Faça a prova inteira no fim de semana, no mesmo horário em que a prova vai ser aplicada.',                                               // D R68 (D4 4.10, L.1049-1053)
    'Quando o tempo da prova estiver sob controle, simule com cerca de 90% do tempo oficial.',                                               // D R68 (D1 4.6, L.800; D4 7.4, L.1617)
    'Acorde no horário em que vai acordar no dia da prova. Ajustar só dois dias antes não funciona.',                                         // D R86 (D1 4.6, L.828; D4 7.3, L.1464)
    'Ajuste também as refeições ao horário da prova, junto com o sono.',                                                                     // A R64 (TT3 p.19); A R3 (ESP p.3)
    'Treine passar as respostas para a folha dentro do tempo do simulado: isso também gasta minutos.',                                         // A R64 (TT3 p.19: transcrição para o cartão de respostas); A R8
    'Escreva à mão: letra legível e a mão acostumada a escrever por horas contam nas provas escritas.',                                       // A R64 (escrita à mão e caligrafia); A R8
    'Depois de cada simulado, liste os temas que mais derrubaram você: os 20% que mais atrapalham merecem a semana seguinte.',               // D R75 (D1 4.6: Pareto, "os 20% dos temas que mais atrapalham")
    'A semana da reta final tem três passos: simular, diagnosticar os erros e atacar os temas fracos.',                                        // D R75 (D4, "Simular -> Diagnosticar -> Atacar")
    'Antes do TPS, a prioridade é a objetiva; passada a 1ª fase, as discursivas e os simulados escritos.',                                     // D R77 (D4 7.5, L.1773)
    'Mesmo com o foco na objetiva, não deixe a escrita parar.',                                                                              // D R77 (D1 4.6, L.806: "não pode deixar a peteca cair")
    'Decida no simulado, e não no dia da prova, quando deixar um item em branco.',                                                            // A R8 (decidir deixar item em branco); D R75 (estratégia de chutes)
    'Na 1ª fase, julgar um item é um jogo dos sete erros: treine achar o detalhe que torna o item errado.',                                    // A R4 (ESP p.3: "jogo dos sete erros")
    'Nas discursivas, junte as matérias: encontre as pontes entre elas, ou forme as suas.',                                                  // A R65 (TT4 p.32: "Encontre as pontes. Melhor: forme-as.")
    'Compare cada discursiva com o Guia de Estudos da prova: ele mostra o que a banca esperava.',                                            // A R64 (discursivas comparadas aos Guias de Estudos)
    'Faça os treinos de escrita de manhã.',                                                                                                  // A R64 (TT3 p.19: "escrever de manhã")
    'Simule nos parâmetros exatos da prova: o tempo, a extensão e a tensão. A concentração de horas seguidas também se treina.',            // A R64 (simulados nos parâmetros exatos); A R8 (concentração de 3-4 h)
    'Proteja o sono: é dormindo que a memória se consolida.',                                                                                // A R36 (TT4 p.8, p.10)
    'Nas vésperas, reduza o volume de estudo e deixe tudo o mais parecido possível com o dia da prova.',                                      // A R3 (ESP p.3)
    'As provas anteriores são o treino desta fase: foi para isso que elas ficaram guardadas.'                                                // A R41 (TT3 p.23: "Guarde-as para sua reta final real")
  ];
  PE.dicaDoDia = function(k){ const d = M.D(k), j = Math.round((d - new Date(d.getFullYear(), 0, 1, 12)) / 864e5); return PE.DICAS_RETA[j % PE.DICAS_RETA.length]; };
  PE.provaDoDia = function(k){
    const pv = PE.editalAtual ? PE.editalAtual() : null; if(!pv) return null;
    if(k === pv.fase1) return { pv: pv, txt: 'CACD ' + pv.ano + ' · 1ª fase' };
    if(pv.fase2.indexOf(k) >= 0 || (k > pv.fase2[0] && k < pv.fase2[1] && (M.D(k).getDay() === 0 || M.D(k).getDay() === 6))) return { pv: pv, txt: 'CACD ' + pv.ano + ' · 2ª fase (provas escritas)' };
    return null;
  };
  PE.editalHtml = function(a, P){
    const rf = PE.retaFinal ? PE.retaFinal(a, P) : null;
    if(!rf || !rf.edital) return '';
    const pv = rf.prova, f1 = PE.difDias(PE.HOJE, pv.fase1), f2 = PE.difDias(PE.HOJE, pv.fase2[0]);
    const alvo = f1 >= 0 ? { n: f1, fase: '1ª fase', data: pv.fase1 } : f2 >= 0 ? { n: f2, fase: '2ª fase', data: pv.fase2[0] } : null;
    if(!alvo) return '';
    let h = '<div class="pe-edital"><div class="pe-conta"><span class="pe-conta-n">' + alvo.n + '</span><div><span class="s-label">Edital do CACD ' + pv.ano + ' publicado</span>' +
      '<h3>' + (alvo.n === 0 ? 'Hoje é a ' + alvo.fase + ' do CACD ' + pv.ano : 'Falta' + (alvo.n > 1 ? 'm ' + alvo.n + ' dias' : ' 1 dia') + ' para a ' + alvo.fase + ' do CACD ' + pv.ano) + '</h3>' +
      '<p class="pe-mini" style="margin:0">' + PE.dataLonga(alvo.data) + (alvo.fase === '1ª fase' ? ' · as provas escritas: ' + PE.dataCurta(pv.fase2[0]) + ' a ' + PE.dataCurta(pv.fase2[1]) : '') + '. As datas já estão no seu calendário.</p></div></div>';
    h += '<div class="pe-dica-dia"><span class="pe-rot">Dica da reta final · hoje</span><p>' + esc(PE.dicaDoDia(PE.HOJE)) + '</p><span class="pe-mini">do método do Marcílio Falcão</span></div>';
    const muda = '<ul class="pe-muda">' + (rf.oQueMuda || []).map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    if(rf.ativa) h += '<div class="pe-reta on"><b>Você está no modo reta final.</b><p class="pe-mini">' + esc(rf.porque) + '</p>' + muda + '<div class="pe-acts"><a class="pe-link" data-acao="retaFinal" data-v="nao">sair do modo reta final</a></div></div>';
    else if(rf.podeEntrar) h += '<div class="pe-reta"><b>' + (rf.escolha === 'nao' ? 'Você escolheu seguir o plano.' : 'Você pode entrar no modo reta final, se quiser.') + '</b><p class="pe-mini">' + esc(rf.porque) + ' O que muda:</p>' + muda +
      '<div class="pe-acts"><button class="btn-primary pe-sm" data-acao="retaFinal" data-v="sim">Entrar no modo reta final</button>' + (rf.escolha === 'nao' ? '' : '<button class="btn-ghost pe-sm" data-acao="retaFinal" data-v="nao">Seguir o plano</button>') + '</div></div>';
    else h += '<div class="pe-reta segue"><b>O seu plano segue como está.</b><p class="pe-mini">' + esc(rf.porque) + ' Faça a prova por experiência: ela mostra como a banca cobra, e o resultado ajusta a sua próxima temporada.</p></div>';   // D R78 (D1 4.6, L.714-720)
    return h + '</div>';
  };
  PE.ACOES.retaFinal = function(b){
    const a = PE.A(); a.retaFinal = b.dataset.v;
    PE.recalcular(b.dataset.v === 'sim' ? 'Modo reta final ligado: uma prova inteira por semana até a prova.' : 'Você segue o plano da temporada.');
  };
})();
