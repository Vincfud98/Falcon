/* Falcon · Plano de estudos · o plano no Início e na Rotina (12/12/2026, etapa 3; da maquete aprovada, v7). No Início: o bloco
   "Hoje", antes do "Continue de onde parou", o calendário do dia e a semana. Na Rotina: as sessões do plano dentro do
   calendário que já existe, o dia em manhã, tarde e noite, e o histórico. As páginas são do app: aqui só se enchem as
   "casas" que elas deixam (#iniPlano, #iniPlanoLado, #iniPlanoNums, #rtPlanoDia). */
(function(){
  'use strict';
  const PE = window.PlanoPE, D = window.PlanoDados, M = PE.M, esc = PE.esc, ST = PE.ST, hm = PE.hm;
  const hhmm = PE.hhmm = function(m){ return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(Math.round(m) % 60).padStart(2, '0'); };
  const maiusc = function(x){ return x.charAt(0).toUpperCase() + x.slice(1); };
  const minDia = function(d){ return d ? d.sessoes.reduce(function(t, s){ return t + (s.naoDeu ? 0 : s.min); }, 0) : 0; };
  // o plano pedido (ou liberado) aparece no dia a dia; o rascunho fica só na página dele
  PE.noDiaADia = function(){ const a = PE.A && PE.A(); return !!(a && PE.P && PE.valendo(a) && PE.temHoras(a)); };

  // ── as horas de cada sessão ──
  // v4 (C3): a ordem do dia segue o período em que a pessoa rende mais. Nos dias com horários em mais de um período, a
  // sessão mais densa (a matéria de conteúdo mais longa do dia) vai para o começo do período escolhido; o resto mantém a
  // ordem do plano (o "sanduíche" do Marcílio: idioma, matérias, idioma).
  PE.ordemDoDia = function(a, d, idx){
    const todas = d.sessoes.map(function(_, i){ return i; });
    const LIM = { manha: [0, 720], tarde: [720, 1080], noite: [1080, 1440] }[a.periodo];
    if(!LIM || !idx.length) return todas;
    const mins = idx.map(function(k){ return 360 + k * 30; });
    const noPer = mins.filter(function(m){ return m >= LIM[0] && m < LIM[1]; }).length;
    if(!noPer || noPer === mins.length) return todas;
    const antes = mins.filter(function(m){ return m < LIM[0]; }).length * 30;
    const densas = todas.filter(function(i){ const s = d.sessoes[i]; return !s.fixo && !s.idioma && !s.extra && !s.evento && !s.naoDeu; });
    if(!densas.length) return todas;
    const maior = densas.slice().sort(function(x, y){ return d.sessoes[y].min - d.sessoes[x].min; })[0];
    const resto = todas.filter(function(i){ return i !== maior; }), out = [];
    let t = 0;
    while(resto.length && t < antes && t + d.sessoes[resto[0]].min <= antes + 15){ t += d.sessoes[resto[0]].min; out.push(resto.shift()); }
    return out.concat([maior], resto);
  };
  // as sessões nas horas pintadas da grade: { ini, fim } (minutos do dia) por índice da sessão
  PE.horarios = function(a, d){
    const gr = a.grade[M.D(d.data).getDay()], idx = [], out = [];
    for(let k = 0; k < gr.length; k++) if(gr[k] === 'e') idx.push(k);
    let cur = 0;
    PE.ordemDoDia(a, d, idx).forEach(function(i){
      const s = d.sessoes[i];
      if(s.extra || !idx.length || s.min <= 0){ out[i] = null; return; }
      const k = idx[Math.min(idx.length - 1, Math.floor(cur / 30))], ini = 360 + k * 30 + cur % 30;
      // a sessão pode atravessar um buraco da grade (almoço): o fim é o fim do último meio-hora usado
      const kf = idx[Math.min(idx.length - 1, Math.floor((cur + s.min - 1) / 30))], fim = 360 + kf * 30 + ((cur + s.min - 1) % 30) + 1;
      cur += s.min;
      out[i] = { ini: ini, fim: fim };
    });
    return out;
  };
  // o título e o resumo de uma sessão numa linha (o bloco do calendário e a agenda .ics)
  const resumoSessao = function(s, d, gs){
    const g0 = gs[0]; if(!g0) return { titulo: PE.NOME[s.sig] || s.sig, so: PE.NOME[s.sig] || s.sig, det: s.revisaoLivre ? 'revisão livre' : '' };
    return { titulo: g0.titulo + (gs.length > 1 ? ' (+' + (gs.length - 1) + ')' : ''), so: g0.titulo, det: (g0.linhas || []).length ? g0.linhas.map(function(l){ return l.txt; }).join(' · ') : gs.map(function(g){ return g.det; }).filter(Boolean).join(' · ') };
  };
  const gruposOu = function(s, d){ const gs = PE.gruposDe(s, d); return gs.length ? gs : [{ tipo: 'livre', titulo: PE.NOME[s.sig] || s.sig, det: s.revisaoLivre ? 'revisão livre' : 'tempo livre da matéria', linhas: [] }]; };

  // ════════ o Início ════════
  function hojeHtml(a, P){
    const hoje = PE.diaDe(PE.HOJE), tot = minDia(hoje);
    let h = PE.editalHtml(a, P);
    h += '<div class="pe-hoje"><div class="pe-hoje-h"><span class="s-label">Seu plano</span><h3>Hoje' + (tot ? ' · ' + hm(tot) : '') + '</h3><span class="ini-hint" style="margin-left:auto">' + esc(PE.faseDe(P, PE.HOJE).nome) + '</span></div>';
    h += PE.ontemHtml();
    if(PE.aviso) h += '<div class="pe-aviso" style="margin:.4rem 0 .6rem"><div>' + esc(PE.aviso) + '</div></div>';
    h += PE.diagAviso(a, P);
    if(a.pedido.status === 'revisao') h += '<p class="pe-mini pe-perfil">A diretora está revisando o seu plano. Se quiser, já pode começar: o que você marcar aqui conta.</p>';
    else if(PE.ehAvancado(a)) h += '<p class="pe-mini pe-perfil">Segunda passada: primeiro o diagnóstico de cada tema, sem estudar antes; depois, a revisão vai para onde você errou.</p>';
    else if(PE.jaVisto(a)) h += '<p class="pe-mini pe-perfil">O plano segue de onde você estava: o que você já tinha estudado volta nas revisões.</p>';
    if(a.inicio > PE.HOJE) h += '<div class="pe-aviso" style="margin:.4rem 0 .6rem"><div><b>Seu plano começa ' + PE.dataLonga(a.inicio).toLowerCase() + '</b>, a data que você escolheu. Até lá, nada atrasa: o primeiro dia é o seu primeiro dia de estudo, não o dia em que o plano ficou pronto.</div></div>';
    else if(!hoje || !hoje.sessoes.length) h += '<p class="pe-lead" style="margin:.4rem 0">' + (hoje && hoje.folga ? esc(hoje.folga.nome) + '. Bom descanso.' : P.fim < PE.HOJE ? 'Você chegou ao fim deste plano.' : 'Hoje é livre na sua grade.') + '</p>';
    if(hoje && hoje.sessoes.length) h += hoje.sessoes.map(function(s, i){ return PE.linhaTarefa(PE.HOJE, s, i, hoje, { marcar: true }); }).join('');
    h += '<div class="pe-hoje-f">' + (PE.podeMarcar(a) ? '<button class="btn-ghost pe-sm" data-acao="adiantar">Adiantar tarefas</button><button class="btn-ghost pe-sm" data-acao="aMais">Estudei a mais</button>' : '') +
      '<a class="pe-link" data-acao="irRotina">Ver na Rotina</a><a class="pe-link" href="#/plano">Abrir o plano</a><span class="pe-mini" style="margin-left:auto">Marcou aqui, marcou na Rotina.</span></div></div>';
    return h;
  }
  // os minutos feitos num dia: a sessão inteira, ou só a parte que foi feita
  function minFeitos(d){
    return d.sessoes.reduce(function(t, s, i){ const e = PE.estadoDe(s, d.data, i); return t + (e === 'f' ? s.min : e === 'p' ? s.emParte : 0); }, 0);
  }
  function numerosHtml(a, P){
    // a mesma conta de "Esta semana" e da Rotina: tudo o que foi feito, com a revisão, a evocação e os flashcards
    const tot = P.dias.reduce(function(t, d){ return d.data > PE.HOJE ? t : t + minFeitos(d); }, 0);
    return '<div class="ini-stat-li"><span class="k">Horas no plano até hoje</span><span class="v">' + (tot < 600 ? hm(tot) : Math.round(tot / 60) + 'h') + '</span></div>' +
      (P.dias[0] && P.dias[0].data < PE.HOJE && !P.ritmoMudo ? '<div class="ini-stat-li"><span class="k">Sessões cumpridas</span><span class="v">' + Math.round(P.adesao * 100) + '%</span></div>' : '');
  }
  // os 7 dias da semana de agora: o que o plano pede e o que foi cumprido
  function semanaCard(a){
    const d0 = M.D(PE.HOJE), prim = M.soma(d0, -((d0.getDay() - PE.semIni(a) + 7) % 7));
    let h = '<div class="ini-card"><div class="ini-card-h">Esta semana<span class="ini-hint">no plano</span></div><div class="ini-stat-list">';
    for(let i = 0; i < 7; i++){
      const k = M.iso(M.soma(prim, i)), d = k < a.inicio ? null : PE.diaDe(k), est = d ? d.sessoes.map(function(s, j){ return PE.estadoDe(s, k, j); }) : [], tem = function(e){ return est.indexOf(e) >= 0; };
      const feitos = d ? minFeitos(d) : 0, nd = k < PE.HOJE && tem('n');
      const txt = !d || !d.sessoes.length ? (d && d.folga ? d.folga.nome : k < a.inicio ? 'antes do plano' : 'livre')
        : k < PE.HOJE ? (feitos ? hm(feitos) + ' · ' + (nd ? 'parte adiada' : tem('s') ? 'parte sem marcar' : tem('p') ? 'em parte' : 'feito') : nd ? 'não deu' : 'sem marcar')
        : hm(minDia(d)) + (k === PE.HOJE ? ' · hoje' : '');
      h += '<div class="ini-stat-li"><span class="k">' + PE.DIAS[M.D(k).getDay()] + ' ' + M.D(k).getDate() + '</span><span class="v pe-sem-v" style="color:' + (k === PE.HOJE ? 'var(--accent)' : nd ? 'var(--red)' : 'var(--text-dim)') + '">' + esc(txt) + '</span></div>';
    }
    return h + '</div></div>';
  }

  // ── calendário do dia (C4): as horas no eixo, as sessões nas horas pintadas, a linha da hora atual e a troca para o mês.
  // Fica no Início, antes do "Continue de onde parou" (anotação da reunião).
  function calendarioHtml(a, P){
    const vis = ST.calIni || 'dia', k = ST.calDiaIni || PE.HOJE, dt = M.D(k);
    const h = '<div class="ini-sec-h"><span>Seu dia</span><i></i><span class="ini-hint">' + (vis === 'dia' ? 'nas horas que você pintou' : 'o mês do plano') + '</span></div>' +
      '<div class="pe-cal"><div class="pe-cal-h"><button class="rt-nav-btn" data-acao="calPasso" data-v="-1" type="button" aria-label="' + (vis === 'dia' ? 'dia anterior' : 'mês anterior') + '">&#8249;</button>' +
      '<b>' + (vis === 'dia' ? (k === PE.HOJE ? 'Hoje, ' : '') + PE.dataLonga(k) : PE.MESES[dt.getMonth()] + ' de ' + dt.getFullYear()) + '</b>' +
      '<button class="rt-nav-btn" data-acao="calPasso" data-v="1" type="button" aria-label="' + (vis === 'dia' ? 'dia seguinte' : 'mês seguinte') + '">&#8250;</button>' +
      (k !== PE.HOJE ? '<a class="pe-link" data-acao="calHoje">voltar para hoje</a>' : '') +
      '<div class="seg" style="margin-left:auto"><button type="button" class="seg-btn' + (vis === 'dia' ? ' is-active' : '') + '" data-acao="calVis" data-v="dia">Dia</button><button type="button" class="seg-btn' + (vis === 'mes' ? ' is-active' : '') + '" data-acao="calVis" data-v="mes">Mês</button></div></div>';
    return h + (vis === 'dia' ? calDia(a, PE.diaDe(k), k) : calMes(a, k)) + '</div>';
  }
  // as linhas de uma sessão para o bloco do calendário: a 2ª tarefa em diante ganha o nome dela como cabeçalho
  function passosCal(gs){
    const out = [];
    gs.forEach(function(g, i){
      if(i) out.push({ txt: g.titulo, cab: true });
      if((g.linhas || []).length) g.linhas.forEach(function(l){ out.push({ txt: l.txt, min: l.min }); });
      else if(g.det) out.push({ txt: g.det, min: g.min });
    });
    return out;
  }
  function calDia(a, d, k){
    const gr = a.grade[M.D(k).getDay()], usados = [];
    for(let i = 0; i < gr.length; i++) if(gr[i] === 'e' || gr[i] === 'w') usados.push(i);
    const pv0 = PE.provaDoDia(k), prova = pv0 ? '<div class="pe-cal-prova"><span class="pe-tag">prova</span><b>' + esc(pv0.txt) + '</b></div>' : '';
    if(!usados.length || !d || (!d.sessoes.length && !d.folga)) return prova + '<p class="pe-mini pe-cal-vazio">' + (d && d.folga ? esc(d.folga.nome) : k < a.inicio ? 'Antes do começo do seu plano.' : k > PE.P.fim ? 'Depois do fim do seu plano.' : 'Dia livre na sua grade.') + '</p>';
    // o eixo é comprimido: as horas de estudo têm a altura real; um trecho sem estudo de 1h30 ou mais (trabalho, almoço,
    // intervalo) vira uma faixa fina com o horário escrito. v5 (ponto 12): 1,6 px por minuto (15 min = 24 px, uma linha)
    const s0 = usados[0], s1 = usados[usados.length - 1] + 1, PX = 1.6, FAIXA = 30, trechos = [];
    let i = s0;
    while(i < s1){
      const e = gr[i] === 'e'; let j = i; while(j < s1 && (gr[j] === 'e') === e) j++;
      trechos.push({ ini: 360 + i * 30, fim: 360 + j * 30, estudo: e, comp: !e && j - i >= 3, w: gr.slice(i, j).indexOf('w') >= 0 });
      i = j;
    }
    let acc = 0; trechos.forEach(function(x){ x.y = acc; x.h = x.comp ? FAIXA : (x.fim - x.ini) * PX; acc += x.h; });
    const y = function(min){
      for(let n = 0; n < trechos.length; n++){ const x = trechos[n]; if(min <= x.fim || n === trechos.length - 1) return Math.round(x.y + Math.max(0, Math.min(1, (min - x.ini) / (x.fim - x.ini))) * x.h); }
      return acc;
    };
    const ag = new Date(), agora = k === PE.HOJE ? ag.getHours() * 60 + ag.getMinutes() : -1;
    let h = prova + '<div class="pe-cal-dia" style="height:' + Math.round(acc) + 'px">';
    trechos.forEach(function(x){
      // a linha de agora não corta a faixa comprimida: a própria faixa diz "agora"
      const dentro = x.comp && agora >= x.ini && agora < x.fim;
      if(dentro) x.agora = true;
      if(x.comp) h += '<div class="pe-cal-w' + (dentro ? ' agora' : '') + '" style="top:' + Math.round(x.y) + 'px;height:' + FAIXA + 'px"><span>' + hhmm(x.ini) + ' – ' + hhmm(x.fim) + ' · ' + (dentro ? 'agora, ' + hhmm(agora) + ' · ' : '') + (x.w ? 'trabalho e compromissos' : 'sem estudo') + '</span></div>';
      else {
        if(!x.estudo) h += '<div class="pe-cal-w leve" style="top:' + Math.round(x.y) + 'px;height:' + Math.round(x.h) + 'px"></div>';
        for(let m = Math.ceil(x.ini / 60) * 60; m <= x.fim; m += 60) h += '<span class="pe-cal-hr" style="top:' + y(m) + 'px">' + hhmm(m) + '</span><i class="pe-cal-ln" style="top:' + y(m) + 'px"></i>';
        if(x.ini % 60) h += '<span class="pe-cal-hr" style="top:' + y(x.ini) + 'px">' + hhmm(x.ini) + '</span>';
      }
    });
    if(d.folga && !d.sessoes.some(function(s){ return !s.fixo; })) h += '<div class="pe-cal-folga">' + esc(d.folga.nome) + (d.sessoes.length ? ': só a revisão dos flashcards' : '') + '</div>';
    const hs = PE.horarios(a, d);
    let rolar = null, prox = null;
    d.sessoes.forEach(function(s, n){
      const x = hs[n]; if(!x) return;
      // v5: o título é a unidade (o pai); embaixo, as linhas (ler, assistir, resolver)
      const gs = PE.gruposDe(s, d), tx = resumoSessao(s, d, gs), feito = PE.estadoDe(s, k, n) === 'f', alto = y(x.fim) - y(x.ini);
      if(agora >= 0 && agora >= x.ini && agora < x.fim) rolar = y(x.ini);
      if(agora >= 0 && x.ini > agora && (prox == null || y(x.ini) < prox)) prox = y(x.ini);
      // v7 (R7-14): o bloco se preenche com as linhas da sessão (os passos da revisão, o ler/assistir/resolver), cada uma
      // com a altura do tempo dela; só quando todas cabem. Senão, o resumo em duas linhas
      const ls = passosCal(gs), cabe = !s.naoDeu && ls.length > 1 && ls.length * 19 <= alto - 34, corrido = x.fim - x.ini === s.min;
      let t0 = x.ini;
      const det = cabe ? '<span class="pe-cal-ps">' + ls.map(function(l){ const q = l.cab || !corrido ? '' : hhmm(Math.round(t0)); t0 += l.min || 0; return '<span class="' + (l.cab ? 'cab' : '') + '" style="flex-grow:' + Math.max(1, Math.round(l.min || 1)) + '">' + (q ? '<i>' + q + '</i>' : '') + '<em>' + esc(l.txt) + '</em>' + (l.min ? '<u>' + hm(Math.round(l.min)) + '</u>' : '') + '</span>'; }).join('') + '</span>'
        : alto >= 44 && tx.det && !s.naoDeu ? '<small>' + esc(tx.det) + '</small>' : '';
      h += '<div class="pe-cal-b' + (cabe ? ' cheio' : '') + (feito ? ' feito' : '') + (s.naoDeu ? ' nd' + (k < PE.HOJE ? ' passou' : '') : '') + (alto < 44 ? ' curto' : '') + '" style="top:' + y(x.ini) + 'px;height:' + Math.max(12, alto - 2) + 'px;--c:' + (PE.COR[s.sig] || 'var(--accent)') + '">' +
        PE.bolinha(s.sig) + '<span class="pe-grow"><b>' + esc(s.naoDeu ? PE.nomeCurto(s.sig) + ' · Não deu' : cabe ? tx.so : tx.titulo) + '</b>' + det + '</span><span class="pe-cal-t">' + hhmm(x.ini) + ' – ' + hhmm(x.fim) + '</span></div>';
    });
    if(agora >= 360 + s0 * 30 && agora <= 360 + s1 * 30 && !trechos.some(function(x){ return x.agora; })) h += '<div class="pe-cal-agora" style="top:' + y(agora) + 'px"><span>' + hhmm(agora) + '</span></div>';
    // rolagem interna (ponto 12): abre na sessão de agora; se não há uma agora, na próxima; à noite, no fim
    const alvo = rolar != null ? rolar : prox != null ? prox : agora > 360 + s1 * 30 ? acc : 0;
    return '<div class="pe-cal-rola" data-k="' + k + '" data-y="' + Math.max(0, Math.round(alvo) - 24) + '">' + h + '</div></div>';
  }
  function calMes(a, k){
    const d0 = M.D(k), ano = d0.getFullYear(), mes = d0.getMonth(), s0 = PE.semIni(a);
    const prim = new Date(ano, mes, 1, 12), nDias = new Date(ano, mes + 1, 0).getDate(), off = (prim.getDay() - s0 + 7) % 7;
    let h = '<div class="pe-cal-mes">' + [0, 1, 2, 3, 4, 5, 6].map(function(i){ return '<span class="wd">' + PE.DIAS[(s0 + i) % 7].slice(0, 3) + '</span>'; }).join('');
    for(let i = 0; i < off; i++) h += '<span class="c fora"></span>';
    for(let dia = 1; dia <= nDias; dia++){
      const kk = M.iso(new Date(ano, mes, dia, 12)), dd = kk < a.inicio ? null : PE.diaDe(kk), sig = [];
      (dd ? dd.sessoes : []).forEach(function(s){ if(!s.fixo && sig.indexOf(s.sig) < 0) sig.push(s.sig); });
      const pv = PE.provaDoDia(kk);
      h += '<button type="button" class="c' + (kk === PE.HOJE ? ' hoje' : '') + (kk < a.inicio ? ' antes' : '') + (pv ? ' prova' : '') + '" data-acao="calVerDia" data-v="' + kk + '"><i>' + dia + '</i>' +
        (pv ? '<small class="pe-cal-pv">' + esc(provaCurta(pv)) + '</small>' : dd && dd.folga ? '<small>' + esc(dd.folga.nome) + '</small>' : '<span class="pts">' + sig.slice(0, 4).map(function(s){ return '<em style="--c:' + (PE.COR[s] || 'var(--accent)') + '" title="' + esc(PE.NOME[s] || s) + '"></em>'; }).join('') + '</span>') + '</button>';
    }
    return h + '</div><p class="pe-mini" style="margin:.6rem 0 0">A semana começa ' + (s0 === 0 ? 'no domingo' : s0 === 6 ? 'no sábado' : 'na ' + PE.DIAS[s0].toLowerCase()) + ', como você escolheu. Clique num dia para ver as horas.</p>';
  }
  const provaCurta = function(pv){ return pv.txt.replace(' (provas escritas)', '').replace(' (TPS)', ''); };
  PE.ACOES.calVis = function(b){ ST.calIni = b.dataset.v; casaCal(); };
  PE.ACOES.calHoje = function(){ ST.calDiaIni = null; casaCal(); };
  PE.ACOES.calVerDia = function(b){ ST.calDiaIni = b.dataset.v; ST.calIni = 'dia'; casaCal(); };
  PE.ACOES.calPasso = function(b){
    const k = ST.calDiaIni || PE.HOJE, n = +b.dataset.v, d = M.D(k);
    ST.calDiaIni = (ST.calIni || 'dia') === 'dia' ? M.iso(M.soma(d, n)) : M.iso(new Date(d.getFullYear(), d.getMonth() + n, 1, 12));
    if(ST.calDiaIni === PE.HOJE) ST.calDiaIni = null;
    casaCal();
  };
  // a hora de agora anda sozinha (plano-telas.js chama de minuto em minuto, com o Início na tela)
  const casaCal = PE.pintaCalendario = function(){
    const el = document.getElementById('iniPlanoCal'); if(!el || !PE.noDiaADia()) return;
    const antes = el.querySelector('.pe-cal-rola'), k = antes && antes.clientHeight ? antes.dataset.k : null, y = antes ? antes.scrollTop : 0;
    el.innerHTML = calendarioHtml(PE.A(), PE.P);
    const ro = el.querySelector('.pe-cal-rola'); if(!ro) return;
    const rola = function(){ ro.scrollTop = k === ro.dataset.k ? y : Math.max(0, +ro.dataset.y || 0); };
    if(ro.clientHeight) rola(); else requestAnimationFrame(rola);      // na montagem da página ela ainda não tem altura: rola antes da pintura
  };

  // ════════ a Rotina ════════
  PE.diaVer = function(){ return ST.diaVer || PE.HOJE; };
  // a diária (retorno 2, ponto 2): as sessões nas horas pintadas da grade, por período, com a caixinha de feito, as pausas
  // e o registro do dia (o automático, do que foi marcado, mais a observação da pessoa)
  const PAUSA = '<div class="pe-pausa"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 4h10l-1 16H8z"/><path d="M7.5 9h9"/></svg>Pausa de 5 min: água, levantar, alongar</div>';
  const NOMES = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite', adiantou: 'Adiantado', extra: 'A mais' };
  function diariaHtml(a, dv, k){
    const ehHoje = k === PE.HOJE, passou = k < PE.HOJE, reg = PE.regDe(k), pode = PE.podeMarcar(a) && k >= a.inicio, tot = minDia(dv);
    let h = '<div class="ini-card pe-diaria"><div class="ini-card-h">' + maiusc(PE.dataLonga(k)) + '<span class="ini-hint">' + (tot ? hm(tot) + ' no plano' : '') + '</span></div>';
    if(!dv || !dv.sessoes.length){
      h += '<p class="pe-mini">' + (dv && dv.folga ? esc(dv.folga.nome) : k < a.inicio ? 'Antes do começo do seu plano.' : k > PE.P.fim ? 'Depois do fim do seu plano.' : 'Nada planejado: dia livre na sua grade.') + '</p>';
    } else {
      if(dv.folga) h += '<p class="pe-mini">' + esc(dv.folga.nome) + (dv.sessoes.some(function(s){ return s.extra; }) ? ': você estudou a mais neste dia' : ': só a revisão dos flashcards') + '.</p>';
      const hs = PE.horarios(a, dv), per = { manha: [], tarde: [], noite: [], adiantou: [], extra: [] }, lista = [];
      dv.sessoes.forEach(function(s, i){ const x = hs[i], o = { s: s, i: i, x: x }; lista.push(o); (x ? per[x.ini < 720 ? 'manha' : x.ini < 1080 ? 'tarde' : 'noite'] : s.adiantou ? per.adiantou : per.extra).push(o); });
      ['manha', 'tarde', 'noite'].forEach(function(pk){ per[pk].sort(function(x, y){ return x.x.ini - y.x.ini; }); });
      lista.sort(function(x, y){ return (x.x ? x.x.ini : 9999) - (y.x ? y.x.ini : 9999); });
      // pausa de 5 min (água, levantar) entre duas sessões coladas; nas sessões longas, também no meio
      lista.forEach(function(o, j){ const q = lista[j + 1]; o.pausaDepois = !!(o.x && q && q.x && q.x.ini <= o.x.fim + 5); o.pausasDentro = Math.floor((o.s.min - 1) / 50); });
      Object.keys(NOMES).forEach(function(pk){
        const L = per[pk]; if(!L.length) return;
        h += '<div class="pe-per"><span class="pe-per-n">' + NOMES[pk] + '</span><div>';
        L.forEach(function(o){
          const s = o.s, v = k + '|' + o.i, e = PE.estadoDe(s, k, o.i), feito = e === 'f', au = PE.autoDe(s, k, o.i), auto = s.auto || !!(au && au.completo), marca = pode && !s.extra && !s.naoDeu && s.emParte == null;
          const gs = gruposOu(s, dv), passos = ehHoje && marca ? PE.passosDe(k, o.i, gs, s) : null, volta = pode && k <= PE.HOJE ? ' ' + PE.desfazer(v) : '';
          const ck = s.extra ? '<span class="ck on fixo">' + PE.CHECK + '</span>' : feito && auto ? '<span class="ck on fixo" title="marcado sozinho">' + PE.CHECK + '</span>' : marca && k <= PE.HOJE ? PE.caixinha(v, feito) : '<span class="ck' + (feito ? ' on' : '') + ' fixo">' + (feito ? PE.CHECK : '') + '</span>';
          const corpo = s.naoDeu ? '<div class="tt">' + esc(PE.nomeCurto(s.sig) + ' · Não deu') + '</div><div class="dt">A tarefa continua na fila.' + volta + '</div>' : (s.adiantou ? PE.tagAdiantou(s, k, true) : '') + PE.gruposHtml(gs, { semBol: true, passos: passos }) +
            (s.emParte != null ? '<div class="pe-st parte">Feito em parte: ' + hm(s.emParte) + ' de ' + hm(s.min) + '. O resto voltou para a fila.' + volta + '</div>' : '') +
            (s.extra && !s.adiantou ? PE.extraHtml(s, k) : '') +
            (e === 's' ? '<div class="pe-st">Sem marcar: a tarefa voltou para a fila.</div>' : '') +
            (ehHoje && marca ? PE.autoStatus(s, k, o.i) + PE.tudoHojeHtml(s, o.i) : '') + (pode ? PE.jaFizHtml(s, k) : '') +
            (marca && !feito && k <= PE.HOJE && PE.actsTarefa(s, v) ? '<div class="pe-dl-acts">' + PE.actsTarefa(s, v) + '</div>' : '') +
            (o.pausasDentro && !s.naoDeu && !passou ? '<div class="dt pe-mute">' + (o.pausasDentro === 1 ? 'com uma pausa de 5 min no meio' : 'com uma pausa de 5 min a cada 50 min') + '</div>' : '');
          h += '<div class="pe-dl' + (feito ? ' feito' : '') + (s.emParte != null ? ' parte' : '') + (s.naoDeu ? ' adiado' + (passou ? ' nd' : '') : '') + '">' + ck + '<span class="hr">' + (o.x ? hhmm(o.x.ini) + '<small>' + hhmm(o.x.fim) + '</small>' : s.adiantou ? 'feito' : 'extra') + '</span><span class="pe-dot" style="--c:' + (PE.COR[s.sig] || '#888') + '"></span>' +
            '<div class="pe-grow">' + corpo + '</div><span class="mn">' + hm(s.min) + '</span></div>';
          if(o.pausaDepois && !passou) h += PAUSA;
        });
        h += '</div></div>';
      });
    }
    if(reg && reg.registrado) h += '<div class="pe-reg-dia"><span class="pe-rot">Registro do dia</span><p>' + esc(PE.resumoDia(dv, k)) + '</p>' + (reg.obs ? '<p class="pe-obs">' + esc(reg.obs) + '</p>' : '') + '</div>';
    else if(reg && reg.obs) h += '<div class="pe-reg-dia"><span class="pe-rot">Observação</span><p class="pe-obs">' + esc(reg.obs) + '</p></div>';
    if(pode){
      const podeReg = k <= PE.HOJE && dv && dv.sessoes.length;
      h += '<div class="pe-acts">' + (podeReg ? '<button class="' + (reg && reg.registrado ? 'btn-ghost' : 'btn-primary') + ' pe-sm" data-acao="regDia" data-v="' + k + '">' + (reg && reg.registrado ? 'Mudar a observação' : 'Registrar o dia') + '</button>' : '') +
        '<button class="btn-ghost pe-sm" data-acao="adiantar">Adiantar tarefas</button><button class="btn-ghost pe-sm" data-acao="aMais" data-v="' + k + '">Registrar estudo a mais</button><a class="pe-link" data-acao="linhaDoTempo" data-v="' + k + '">linha do tempo do dia</a></div>';
    }
    return h + '</div>';
  }
  function historicoHtml(a){
    const ks = Object.keys(a.reg || {}).filter(function(k){ const r = a.reg[k]; return k >= a.inicio && k <= PE.HOJE && (r.registrado || r.obs); }).sort().reverse().slice(0, 8);
    if(!ks.length) return '';
    return '<div class="ini-card" style="margin-top:1.2rem"><div class="ini-card-h">Histórico<span class="ini-hint">o que ficou registrado</span></div><ul class="pe-lista pe-reg">' + ks.map(function(k){
      const r = a.reg[k];
      return '<li><span class="sg">' + PE.dataCurta(k) + '</span><span class="pe-grow">' + esc(PE.resumoDia(PE.diaDe(k), k)) + (r.obs ? '<span class="pe-obs">' + esc(r.obs) + '</span>' : '') + '</span><a class="m pe-link" data-acao="verDia" data-v="' + k + '">ver o dia</a></li>';
    }).join('') + '</ul></div>';
  }
  // o texto da página da Rotina da maquete, dentro do cartão do calendário
  PE.rotinaTexto = 'Cada sessão do plano entra aqui como um item <b>planejado</b>, na hora em que a sua grade começa. Marcar como feito aqui marca no plano. Fez antes do dia? Abra o dia e marque <b>já fiz</b>, ou use <b>Adiantar tarefas</b>: não aparece de novo, e o plano encurta. O ".ics" leva tudo para o Google Agenda.';
  // o que o calendário da Rotina mostra do plano num dia: as etiquetas, a classe da casa e os minutos que o plano já conta
  PE.rotinaDia = function(k){
    const a = PE.A(), d = k < a.inicio ? null : PE.diaDe(k), pv = PE.provaDoDia(k), conta = {}, r = a.reg[k];
    if(r) Object.keys(r.marcas || {}).forEach(function(c){ const m = r.marcas[c]; if(m.b && m.tg) conta[m.b] = (conta[m.b] || 0) + m.tg; });
    const nd = k < PE.HOJE && d && d.sessoes.some(function(s){ return s.naoDeu; });
    const ch = [], chip = function(cls, t, st){ return '<span class="rt-chip ' + cls + '"' + (st ? ' style="' + st + '"' : '') + '>' + t + '</span>'; };
    if(pv) ch.push(chip('pe-chip-prova', esc(provaCurta(pv))));
    if(d && !d.sessoes.length && d.folga) ch.push(chip('rt-chip-plano', esc(d.folga.nome), 'border-style:dotted'));
    (d ? d.sessoes : []).forEach(function(s, i){
      if(s.sig === 'FC') return;
      const e = PE.estadoDe(s, k, i), longo = { REV: 'Revisão', SIM: 'Simulado', EVO: 'Evocação' }[s.sig];
      const rot = (longo ? '<span class="pe-chip-h">' + longo + '</span><span class="pe-chip-c">' + s.sig + '</span>' : s.sig === 'LPL' || s.sig === 'RED' ? 'LP' : s.sig) + '<span class="pe-chip-h"> · ' + hm(e === 'p' ? s.emParte : s.min) + '</span>';
      ch.push(e === 'n' ? chip('rt-chip-plano perdida' + (k < PE.HOJE ? ' pe-nd' : ''), rot + (k < PE.HOJE ? '<span class="pe-chip-h"> · não deu</span>' : ''))
        : e === 'f' || e === 'p' ? chip('rt-chip-ok', '<span class="pe-chip-h">&#10003; </span>' + rot + (e === 'p' ? '<span class="pe-chip-h"> em parte</span>' : ''))
        : e === 's' ? chip('rt-chip-plano perdida', rot) : k === PE.HOJE ? chip('rt-chip-hoje', rot, 'border-left-color:' + (PE.COR[s.sig] || 'var(--accent)')) : chip('rt-chip-plano', rot));
    });
    return { chips: ch, cls: (k === PE.diaVer() ? ' pe-sel' : '') + (nd ? ' pe-nd' : '') + (pv ? ' pe-pv' : ''), conta: conta };
  };
  const ROT = '#/performance?aba=rotina', naRotina = function(){ return !!document.getElementById('rtPlanoDia'); };
  const rolaAte = function(id){ const el = document.getElementById(id); if(el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  PE.verDia = function(k){ ST.diaVer = k; PE.casas(); };
  PE.ACOES.verDia = function(b){
    ST.diaVer = b.dataset.v; PE.fecharDrawer(); PE.ACOES.fecharModal();
    if(naRotina()){ PE.casas(); rolaAte('rtPlanoDia'); } else { PE.rolarRotina = 'rtPlanoDia'; location.hash = ROT; }
  };
  PE.ACOES.irRotina = function(){ ST.diaVer = null; if(naRotina()){ PE.casas(); rolaAte('rtCalCard'); } else { PE.rolarRotina = 'rtCalCard'; location.hash = ROT; } };
  PE.ACOES.linhaDoTempo = function(b){ if(window.RotinaTab && window.RotinaTab.abrirDia) window.RotinaTab.abrirDia(b.dataset.v); };

  // a agenda (.ics): as sessões que ainda vêm, nas horas da grade. Cada uma tem um código fixo: exportar de novo atualiza
  PE.agenda = function(){
    const a = PE.A(), agora = new Date(), out = [], id = PE.planoId();
    if(!PE.noDiaADia()) return out;
    PE.P.dias.forEach(function(d){
      if(d.data < PE.HOJE || d.data < a.inicio) return;
      const hs = PE.horarios(a, d), dt = M.D(d.data), em = function(m){ return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), Math.floor(m / 60), m % 60); };
      d.sessoes.forEach(function(s, i){
        const x = hs[i]; if(!x || PE.estadoDe(s, d.data, i) || em(x.fim) <= agora) return;
        const t = resumoSessao(s, d, PE.gruposDe(s, d));
        out.push({ uid: 'plano-' + id + '-' + d.data + '-' + s.ch, ini: em(x.ini), fim: em(x.fim), titulo: t.titulo, det: t.det });
      });
    });
    return out;
  };

  // ════════ as casas: o que a página aberta tiver do plano se enche aqui ════════
  PE.casas = function(){
    const sim = PE.noDiaADia(), a = PE.A(), P = PE.P, $ = function(id){ return document.getElementById(id); };
    const bl = $('iniPlano');
    if(bl){
      if(!sim){ bl.innerHTML = ''; } else {
        if(!$('iniPlanoHoje') || !bl.contains($('iniPlanoHoje'))) bl.innerHTML = '<div id="iniPlanoHoje"></div><div id="iniPlanoCal"></div>';
        $('iniPlanoHoje').innerHTML = hojeHtml(a, P); casaCal();
      }
      bl.hidden = !sim;
    }
    const la = $('iniPlanoLado'); if(la){ la.innerHTML = sim ? semanaCard(a) + PE.revisarHtml(a, P) + PE.rendimentoHtml(a) : ''; la.hidden = !sim; }
    const se = $('iniPlanoSelo'), so = sim && PE.seloMaterias(a); if(se) se.innerHTML = so ? ' <span class="pe-tag pe-selo-mat">' + esc(so) + '</span>' : '';
    const nu = $('iniPlanoNums'); if(nu){ nu.innerHTML = sim ? numerosHtml(a, P) : ''; nu.hidden = !sim; }
    const rt = $('rtPlanoDia');
    if(rt){
      const k = PE.diaVer(); rt.innerHTML = sim ? diariaHtml(a, PE.diaDe(k), k) + historicoHtml(a) : ''; rt.hidden = !sim;
      document.dispatchEvent(new CustomEvent('ubq:plano'));      // o calendário da Rotina se repinta (RotinaTab)
    }
  };
})();
