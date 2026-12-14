/* Falcon · Plano de estudos · Cronograma (da maquete aprovada, v7) (retorno 2, ponto 5): Gantt pela estrutura curricular (fase › matéria ›
   módulo › unidade ou bloco), com setas finas que saem do fim de uma barra e chegam na borda
   esquerda da seguinte, sem entrar em caixa nenhuma. O edital aparece no clique. Cada tarefa abre
   em dias (arredondados para cima), com o trecho de cada dia. */
(function(){
  'use strict';
  const PE = window.PlanoPE, M = PE.M, esc = PE.esc, ST = PE.ST, hm = PE.hm;

  function feitoPorTarefa(P){
    const f = {};
    P.dias.forEach(function(d){
      if(d.data > PE.HOJE) return;
      d.sessoes.forEach(function(s, i){
        if(d.data === PE.HOJE && !PE.FEZ[PE.estadoDe(s, d.data, i)]) return;   // dos dias que passaram, s.itens já é só o que foi feito
        s.itens.forEach(function(it){ f[it.t.id] = (f[it.t.id] || 0) + it.min; });
      });
    });
    return f;
  }
  PE.feitoPorTarefa = feitoPorTarefa;
  // os dias de cada tarefa: [{ data, it, ses }] (a tarefa aberta em dias)
  PE.diasDaTarefa = function(P, id){
    const out = [];
    P.dias.forEach(function(d){ d.sessoes.forEach(function(s){ s.itens.forEach(function(it){ if(it.t.id === id) out.push({ data: d.data, it: it, ses: s }); }); }); });
    return out;
  };
  // capinha da unidade (a capa real, quando a unidade tem; senão a da matéria)
  // a capa da unidade na plataforma; sem ela, a da matéria
  PE.capaUnidade = function(sig, n){ const sg = PE.SIG[sig] || sig; return esc(window.PlanoDados.CAPA_UN[sg + ' ' + n] || (PE.CURSO[sg] || {}).capa || window.PlanoDados.CAPA_IDIOMA[sg] || ''); };

  const NOME_SEM_MOD = { LPL: 'Leitura: provas antigas', RED: 'Discursivas de Português' };
  const modDe = function(t, s){ return t.tipo === 'revisao' ? 'Revisão da matéria' : t.tipo === 'diag' || (t.tipo === 'marco' && t.diagFim) ? 'Diagnóstico' : t.tipo === 'idioma' ? 'Discursivas das provas antigas' : t.mod || NOME_SEM_MOD[s] || 'Outras tarefas'; };
  // a unidade ou o bloco de uma tarefa (as linhas de baixo do Gantt)
  function grupoDe(t){
    if(t.un) return { k: 'u:' + t.un, label: t.sig + ' ' + t.un + ' · ' + (t.titulo || ''), un: t.un };
    if(t.tipo === 'revbloco') return { k: 'rb:' + t.id, label: 'Revisão do fim do bloco (' + t.dias + (t.dias > 1 ? ' dias' : ' dia') + ')', rb: true };
    if(t.tipo === 'idioma') return { k: 'd:' + t.id, label: 'Discursiva ' + t.cod };
    if(t.tipo === 'diag') return { k: 'g:diag', label: 'Diagnóstico por tema' };
    // as discursivas que não são de uma unidade vêm depois do tema (ou capítulo) delas: uma linha por tema, na vez dele
    if(t.tipo === 'brainstorm' || t.tipo === 'discursiva'){ const tm = t.capTitulo || (PE.macroDe(t.macro) || {}).t; return { k: 'b:' + (t.mod || '') + '|' + (t.cap != null ? 'c' + t.cap : t.macro || ''), label: 'Discursivas: brainstorm' + (t.texto || t.tipo === 'discursiva' ? ' e texto' : '') + (tm ? ' · ' + tm : '') }; }
    if(t.tipo === 'topico') return { k: 'e:' + t.id, label: (t.parcial ? 'Completar ' : 'Estudar ') + t.titulo + ' pelo material' };
    if(t.refaz) return { k: 'rq:' + t.id, label: 'Todas as questões de prova do bloco (' + t.itens + (t.itens === 1 ? ' item)' : ' itens)'), rb: true };
    if(t.tipo === 'itens') return { k: 'i:' + t.id, label: 'Itens de prova · ' + t.titulo };
    // a lista do TPS é de Português (LPL) ou de Inglês (ING): o nome vem da própria tarefa (v6.1: Inglês saía "Português")
    if(t.tipo === 'lista') return { k: 'l:' + t.id, label: t.txt };
    if(t.tipo === 'redacao') return { k: 'r:' + t.cod, label: 'Discursiva ' + t.cod };
    return { k: 't:' + t.id, label: t.txt || t.id };
  }
  // Uma unidade por vez (reunião de 14/12): a barra de uma unidade, e a de um módulo, é a vez dela na fila. O que caiu fora da
  // vez (um texto escrito semanas depois, a tarefa adiantada, a que voltou de um "não deu") não estica a barra por cima das
  // outras: fica em o.fora e vira uma marca pequena na mesma linha. A vez de cada uma é a sequência, na ordem da fila, que
  // soma mais minutos. o.tudo = do primeiro ao último dia, com as marcas
  function naVez(P, s, objs){
    if(!P._ordem){
      const l = {}; P.dias.forEach(function(d){ d.sessoes.forEach(function(se){ se.itens.forEach(function(it){ if(it.min > 0) (l[it.t.sig] = l[it.t.sig] || []).push({ id: it.t.id, data: d.data, min: it.min }); }); }); });
      Object.defineProperty(P, '_ordem', { value: l, configurable: true });
    }
    const dono = {}, seq = []; objs.forEach(function(o, r){ o.fora = []; o.tarefas.forEach(function(t){ dono[t.id] = r; }); });
    // dentro do mesmo dia vale a ordem da fila, e o dia se divide (a0 a a1, de 0 a 1): uma acaba e a outra começa nele
    const dia = {}; (P._ordem[s] || []).forEach(function(e){ if(dono[e.id] != null) (dia[e.data] = dia[e.data] || []).push(Object.assign({}, e)); });
    const ordem = [].concat.apply([], Object.keys(dia).sort().map(function(k){
      const l = dia[k].sort(function(x, y){ return dono[x.id] - dono[y.id]; }), tot = l.reduce(function(t, e){ return t + e.min; }, 0); let v = 0;
      l.forEach(function(e){ e.a0 = v / tot; e.a1 = (v += e.min) / tot; }); return l;
    }));
    ordem.forEach(function(e){
      const r = dono[e.id], u = seq[seq.length - 1];
      if(u && u.r === r){ u.fim = e.data; u.a1 = e.a1; u.min += e.min; if(u.ids.indexOf(e.id) < 0) u.ids.push(e.id); } else seq.push({ r: r, ini: e.data, fim: e.data, a0: e.a0, a1: e.a1, min: e.min, ids: [e.id] });
    });
    const melhor = objs.map(function(){ return { v: 0, i: -1 }; }); let topo = { v: 0, i: -1 };
    seq.forEach(function(e, i){
      let m = { v: 0, i: -1 }; for(let r = 0; r <= e.r; r++) if(melhor[r].v > m.v) m = melhor[r];
      e.antes = m.i; melhor[e.r] = { v: m.v + e.min, i: i }; if(melhor[e.r].v > topo.v) topo = melhor[e.r];
    });
    for(let i = topo.i; i >= 0; i = seq[i].antes) seq[i].vez = true;
    // a que não aparece na sequência (feita toda fora da vez) tem por barra o trecho maior dela
    const tem = {}, maior = {}; seq.forEach(function(e){ if(e.vez) tem[e.r] = true; });
    seq.forEach(function(e){ if(!tem[e.r] && (!maior[e.r] || e.min > maior[e.r].min)) maior[e.r] = e; });
    seq.forEach(function(e){
      const o = objs[e.r]; if(tem[e.r] ? !e.vez : maior[e.r] !== e){ o.fora.push(e); return; }
      o.solta = !tem[e.r];
      if(!o.v0){ o.v0 = e.ini; o.p0 = e.a0; } o.v1 = e.fim; o.p1 = e.a1;
    });
    objs.forEach(function(o){ if(o.v0){ o.ini = o.v0; o.fim = o.v1; } delete o.v0; delete o.v1; });
  }
  function estrutura(P, s, f){
    const mods = [], porM = {};
    (P.filas[s] || []).concat((P.revSeq || {})[s] || []).forEach(function(t){
      if(!P.quando[t.id] || t.tipo === 'marco' || !t.min) return;
      // só o que acontece dentro da fase (idiomas e matérias que voltam em outro ciclo aparecem em cada um)
      if(f && (P.quando[t.id].ini > f.fim || P.quando[t.id].fim < f.ini)) return;
      const mn = modDe(t, s);
      let m = porM[mn]; if(!m){ m = porM[mn] = { t: mn, tarefas: [], grupos: [], porG: {} }; mods.push(m); }
      m.tarefas.push(t);
      const g0 = grupoDe(t); let g = m.porG[g0.k]; if(!g){ g = m.porG[g0.k] = Object.assign(g0, { tarefas: [] }); m.grupos.push(g); }
      g.tarefas.push(t);
    });
    const span = function(o){ o.ini = o.tarefas.reduce(function(x, t){ return P.quando[t.id].ini < x ? P.quando[t.id].ini : x; }, '9999'); o.fim = o.tarefas.reduce(function(x, t){ return P.quando[t.id].fim > x ? P.quando[t.id].fim : x; }, '0000'); o.tudo = { ini: o.ini, fim: o.fim }; o.min = o.tarefas.reduce(function(x, t){ return x + t.min; }, 0); };
    mods.forEach(function(m){ span(m); m.grupos.forEach(span); });
    naVez(P, s, mods); naVez(P, s, [].concat.apply([], mods.map(function(m){ return m.grupos; })));
    return mods;
  }
  PE.estruturaMateria = estrutura;

  const ZOOMS = [1, 2, 4, 8, 16];
  // v6 (D7, retorno 5): o filtro do Gantt. "Tudo" é o padrão (o Gantt de sempre); uma temporada ou um ciclo
  // encolhem o eixo para as datas deles; uma matéria deixa só as linhas dela, do primeiro ao último dia dela.
  // as linhas de matéria de uma fase; num plano de algumas matérias (R5-9), só as do plano
  const linhasFase = function(f){ const a = PE.A(); return (f.mats || []).concat((f.idiomas || []).filter(function(s){ return (f.mats || []).indexOf(s) < 0; })).filter(function(s){ return !PE.noPlano || PE.noPlano(a, s); }); };
  PE.filtroGanttOpcoes = function(a, P, temps){
    const ciclos = [], mats = [];
    P.fases.forEach(function(f, fi){
      if(f.tipo !== 'revisao') ciclos.push({ v: String(fi), rot: f.nome });
      if(f.tipo === 'estudo') linhasFase(f).forEach(function(s){ if(mats.indexOf(s) < 0 && estrutura(P, s, f).length) mats.push(s); });
    });
    const ordem = ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP', 'LPL', 'RED', 'ING', 'ESP', 'FRA'];
    mats.sort(function(x, y){ return ordem.indexOf(x) - ordem.indexOf(y); });
    return {
      temp: temps.map(function(tp){ return { v: String(tp.n), rot: tp.nome + (tp.tipo === 'feita' ? ' · concluída' : '') }; }),
      ciclo: ciclos,
      mat: mats.map(function(s){ return { v: s, rot: PE.NOME[s] }; })
    };
  };
  PE.filtroGantt = function(a, P, temps){
    // v7 (R7-8): a linha do tempo é a desta temporada, do começo dela ao fim do plano
    const F = ST.gFiltro || { tipo: 'tudo' }, tudo = { tipo: 'tudo', ini: a.inicio, fim: P.fim };
    if(F.tipo === 'temp'){
      const tp = temps.find(function(x){ return String(x.n) === String(F.v); });
      return tp ? { tipo: 'temp', v: String(tp.n), ini: tp.ini, fim: tp.fim, feita: tp.tipo === 'feita', rot: tp.nome + (tp.tipo === 'feita' ? ' (concluída)' : '') } : tudo;
    }
    if(F.tipo === 'ciclo'){
      const fi = +F.v, f = P.fases[fi]; if(!f) return tudo;
      const rev = P.fases[fi + 1] && P.fases[fi + 1].tipo === 'revisao' ? P.fases[fi + 1] : null;
      return { tipo: 'ciclo', v: String(fi), ini: f.ini, fim: rev ? rev.fim : f.fim, rot: f.nome + (rev ? ' e a revisão dele' : '') };
    }
    if(F.tipo === 'mat'){
      let ini = '9999', fim = '0000';
      P.fases.forEach(function(f){ if(f.tipo !== 'estudo' || linhasFase(f).indexOf(F.v) < 0) return; estrutura(P, F.v, f).forEach(function(m){ if(m.tudo.ini < ini) ini = m.tudo.ini; if(m.tudo.fim > fim) fim = m.tudo.fim; }); });
      return ini <= fim ? { tipo: 'mat', v: F.v, ini: ini, fim: fim, rot: PE.NOME[F.v] } : tudo;
    }
    return tudo;
  };
  function filtroHtml(a, P, temps, FL){
    const O = PE.filtroGanttOpcoes(a, P, temps), T = { tudo: 'Tudo', temp: 'Uma temporada', ciclo: a.modo === 'sequencia' ? 'Uma etapa' : 'Um ciclo', mat: 'Uma matéria' };
    const seg = '<div class="seg pe-g-f-seg">' + Object.keys(T).map(function(k){ return '<button class="seg-btn' + (FL.tipo === k ? ' is-active' : '') + '" data-acao="gFiltro" data-v="' + k + '">' + T[k] + '</button>'; }).join('') + '</div>';
    const lista = FL.tipo !== 'tudo' ? '<select class="pe-in pe-g-f-sel" data-muda="gFiltroV" aria-label="' + T[FL.tipo] + '">' + O[FL.tipo].map(function(o){ return '<option value="' + esc(o.v) + '"' + (o.v === FL.v ? ' selected' : '') + '>' + esc(o.rot) + '</option>'; }).join('') + '</select>' : '';
    // no celular, uma lista de escolha só, com tudo dentro
    const grupo = function(k, rot){ return '<optgroup label="' + rot + '">' + O[k].map(function(o){ const v = k + ':' + o.v; return '<option value="' + esc(v) + '"' + (FL.tipo === k && FL.v === o.v ? ' selected' : '') + '>' + esc(o.rot) + '</option>'; }).join('') + '</optgroup>'; };
    const cel = '<select class="pe-in pe-g-f-cel" data-muda="gFiltroCel" aria-label="Mostrar no Gantt"><option value="tudo"' + (FL.tipo === 'tudo' ? ' selected' : '') + '>Tudo (o plano inteiro)</option>' + grupo('temp', 'Temporadas') + grupo('ciclo', a.modo === 'sequencia' ? 'Etapas' : 'Ciclos') + grupo('mat', 'Matérias') + '</select>';
    const nota = FL.tipo === 'tudo' ? '<span class="pe-mini">o plano inteiro, de ' + PE.dataCurta(FL.ini) + ' a ' + PE.dataCurta(FL.fim) + '</span>'
      : '<span class="pe-mini pe-g-f-nota">Mostrando <b>' + esc(FL.rot) + '</b>: ' + PE.dataCurta(FL.ini) + ' a ' + PE.dataCurta(FL.fim) + ' · <a class="pe-link" data-acao="gFiltro" data-v="tudo">Mostrar tudo</a></span>';
    return '<div class="pe-g-filtro"><span class="pe-rot">Mostrar</span>' + seg + lista + cel + nota + '</div>';
  }
  PE.ACOES.gFiltro = function(b){
    const k = b.dataset.v, a = PE.A(), P = PE.P, temps = PE.temporadasDe(a, P);
    if(k === 'tudo') ST.gFiltro = { tipo: 'tudo' };
    else if(k === 'temp') ST.gFiltro = { tipo: 'temp', v: String(PE.temporadaAtual(a, P).n) };
    else {
      const O = PE.filtroGanttOpcoes(a, P, temps)[k], atual = PE.faseDe(P, PE.HOJE), fiA = P.fases.indexOf(atual);
      let v = O.length ? O[0].v : null;
      if(k === 'ciclo' && fiA >= 0){ let fi = fiA; if(P.fases[fi].tipo === 'revisao' && fi > 0) fi--; v = String(fi); }
      if(k === 'mat' && atual && atual.mats && atual.mats.length && O.some(function(o){ return o.v === atual.mats[0]; })) v = atual.mats[0];
      if(v == null) return;
      ST.gFiltro = { tipo: k, v: v };
    }
    ST.gZoom = 1; ST.gCentro = null;
    const y = window.scrollY; PE.render(); window.scrollTo(0, y);
  };
  PE.ACOES.gFiltroV = function(b){ ST.gFiltro = { tipo: (ST.gFiltro || {}).tipo || 'tudo', v: b.value }; ST.gZoom = 1; ST.gCentro = null; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  PE.ACOES.gFiltroCel = function(b){ const v = b.value, i = v.indexOf(':'); ST.gFiltro = i < 0 ? { tipo: 'tudo' } : { tipo: v.slice(0, i), v: v.slice(i + 1) }; ST.gZoom = 1; ST.gCentro = null; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };

  PE.TELAS.crono = function(el){
    const a = PE.A(), P = ST.ritmoReal ? PE.P75 : PE.P, fe = feitoPorTarefa(PE.P), atual = PE.faseDe(PE.P, PE.HOJE), Z = ST.gZoom || 1;
    // v7 (R7-8): as temporadas que existem (as concluídas e a de agora); a linha do tempo acaba no fim do plano
    const temps = PE.temporadasDe(a, P), tAtual = temps[temps.length - 1];
    // v6 (D7): o filtro decide o intervalo do eixo (FL.ini a FL.fim) e as linhas
    const FL = PE.filtroGantt(a, P, temps), dentro = function(i, f){ return i <= FL.fim && f >= FL.ini; };
    const t0 = M.D(FL.ini).getTime(), t1 = M.D(FL.fim).getTime() + 864e5, span = t1 - t0;
    const x = function(k){ return Math.max(0, Math.min(100, (M.D(k).getTime() - t0) / span * 100)); };
    const w = function(i, f){ return Math.max(0.25 / Z, x(M.iso(M.soma(M.D(f), 1))) - x(i)); };
    // a barra de uma unidade ou de um módulo, com a parte do dia em que começa e em que acaba
    const xp = function(k, p){ const a0 = x(k); return a0 + (x(M.iso(M.soma(M.D(k), 1))) - a0) * p; }, poe = function(r){ const e = xp(r.ini, r.p0 || 0); return 'left:' + e + '%;width:' + Math.max(0.25 / Z, xp(r.fim, r.p1 == null ? 1 : r.p1) - e) + '%'; };
    const pct = function(ts){ const tot = ts.reduce(function(q, t){ return q + t.min; }, 0); return ts.reduce(function(r, t){ return r + Math.min(t.min, fe[t.id] || 0); }, 0) / (tot || 1); };
    // as mudanças do plano (R7-13) e as provas do CACD (R7-11: só a próxima e a escolhida como alvo), cada uma na sua linha
    const mudas = (PE.mudancas(a) || []).filter(function(m){ return m.em >= FL.ini && m.em <= FL.fim; }), provas = PE.provasEntre(FL.ini, FL.fim);
    PE._mudas = mudas;
    const rows = [{ tipo: 'temp' }].concat(mudas.length ? [{ tipo: 'mud' }] : [], provas.length ? [{ tipo: 'prova' }] : []);
    P.fases.forEach(function(f, fi){
      // v6 (D7): só as fases dentro do filtro; na matéria, só as fases em que ela aparece
      if(!dentro(f.ini, f.fim) || FL.feita) return;
      if(FL.tipo === 'mat' && (f.tipo !== 'estudo' || linhasFase(f).indexOf(FL.v) < 0 || !estrutura(P, FL.v, f).length)) return;
      rows.push({ tipo: 'fase', fi: fi, rev: f.tipo === 'revisao', label: f.nome /* v5: "Revisão geral" e "Reta final · CACD AAAA" já se explicam pelo nome */, ini: f.ini, fim: f.fim });
      if(f.tipo !== 'estudo') return;
      // as matérias do ciclo e, em linhas próprias, os idiomas, que correm em todos os ciclos (ponto 11)
      const linhas = linhasFase(f).filter(function(s){ return FL.tipo !== 'mat' || s === FL.v; });
      linhas.forEach(function(s){
        const mods = estrutura(P, s, f); if(!mods.length) return;
        const ts = [].concat.apply([], mods.map(function(m){ return m.tarefas; }));
        const ini = mods.reduce(function(q, m){ return m.tudo.ini < q ? m.tudo.ini : q; }, '9999'), fim = mods.reduce(function(q, m){ return m.tudo.fim > q ? m.tudo.fim : q; }, '0000');
        const chave = 'm:' + fi + ':' + s, aberto = ST.abrir[chave] != null ? ST.abrir[chave] : f === atual && f.mats.indexOf(s) >= 0;
        rows.push({ tipo: 'mat', fi: fi, sig: s, idioma: f.mats.indexOf(s) < 0, man: PE.manutencaoDe(a, s), label: PE.NOME[s] + (f.mats.indexOf(s) < 0 ? ' · todo dia' : ''), ini: ini, fim: fim, pct: pct(ts), chave: chave, aberto: aberto, horas: ts.reduce(function(q, t){ return q + t.min; }, 0), n: mods.length });
        if(!aberto) return;
        mods.forEach(function(m, mi){
          const ch = 'o:' + fi + ':' + s + '|' + m.t, ab = !!ST.abrir[ch];
          rows.push({ tipo: 'mod', rb: m.t === 'Revisão da matéria', fi: fi, sig: s, label: m.t, ini: m.ini, fim: m.fim, p0: m.p0, p1: m.p1, fora: m.fora, pct: pct(m.tarefas), seta: fi + ':' + s, chave: ch, aberto: ab, horas: m.min, n: m.grupos.length });
          if(!ab) return;
          m.grupos.forEach(function(g){ rows.push({ tipo: 'un', fi: fi, sig: s, label: g.label, un: g.un, rb: !!g.rb, ini: g.ini, fim: g.fim, p0: g.p0, p1: g.p1, fora: g.fora, pct: pct(g.tarefas), seta: fi + ':' + s + '|' + mi, horas: g.min, ids: g.tarefas.map(function(t){ return t.id; }).join(',') }); });
        });
      });
    });
    PE._linhas = rows;
    // v5 (ponto 7): o rótulo é o semestre ("2027.1", "2027.2"), com o semestre sombreado um sim, outro não;
    // as linhas finas são os meses, com a inicial (ou o nome curto, no zoom) na segunda linha da escala
    // a largura real da linha do tempo, em px (a coluna dos nomes tem 300 px; 160 no celular): os rótulos cabem ou encolhem
    const pxPct = Math.max(150, ((el.clientWidth || 1100) - (window.innerWidth <= 760 ? 160 : 300)) * Z) / 100, pxAno = pxPct * 100 / (span / 864e5 / 365);
    const meses = Math.round(span / 864e5 / 30), mNome = pxAno / 12 >= 26 ? 3 : pxAno / 12 >= 9 ? 1 : 0;
    let esc_ = '', mm = '', faixas = '', d = M.D(FL.ini); d.setDate(1);
    for(let i = 0; i < 400 && d.getTime() < t1; i++){
      const k = M.iso(d), m = d.getMonth(), prox = new Date(d.getFullYear(), m + 1, 1, 12), xi = x(k), xf = x(M.iso(prox));
      if(xf > xi){
        faixas += '<i class="pe-g-ml' + (m % 6 === 0 ? ' sem' : '') + '" style="left:' + xi + '%"></i>';
        mm += '<span style="left:' + xi + '%;width:' + (xf - xi) + '%" title="' + PE.MESES[m] + ' de ' + d.getFullYear() + '">' + (mNome ? PE.MESES[m].slice(0, mNome) : '') + '</span>';
      }
      if(m % 6 === 0 || i === 0){
        const fimS = new Date(d.getFullYear(), m - m % 6 + 6, 1, 12), xs = x(M.iso(fimS)), sem = d.getFullYear() + '.' + (m < 6 ? 1 : 2);
        if(xs > xi){
          if(m < 6) faixas += '<b class="pe-g-sf" style="left:' + xi + '%;width:' + (xs - xi) + '%"></b>';
          // um semestre cortado no começo (o plano começa no meio dele) só leva o nome se couber (~10 px por 1%)
          // sem espaço para o semestre (celular, plano longo), fica o ano em janeiro; se nem isso, um ano sim, outro não
          const semPx = (xs - xi) * pxPct, ano = d.getFullYear(), rot = semPx >= 44 ? sem : m === 0 && (pxAno >= 30 || ano % 2 === 0) ? String(ano) : '';
          esc_ += '<span style="left:' + xi + '%;width:' + (semPx >= 44 || m !== 0 ? xs - xi : Math.min(100 - xi, (xs - xi) * (pxAno >= 30 ? 2 : 4))) + '%" title="' + (m < 6 ? '1º semestre de ' : '2º semestre de ') + ano + '">' + rot + '</span>';
        }
      }
      d = prox;
    }
    const SETA = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 6 15 12 9 18"/></svg>';
    const ZI = function(p){ return '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>' + p + '</svg>'; };
    let h = '<div class="pe-page"><div class="s-label">Cronograma</div><h1 class="s-title" style="margin:.3rem 0 .4rem">O plano no tempo</h1>' +
      '<p class="pe-lead">Pela estrutura do curso: matéria, módulo e unidade. A parte cheia de cada barra é o que você já fez. O que não deu só empurra os blocos seguintes, e o que você estuda a mais puxa tudo para antes. <b>Clique numa barra</b> para abrir a gaveta com o que tem dentro; a <b>setinha</b> à esquerda abre e fecha as linhas. Use o zoom para ver as passagens de perto.</p>' +
      '<div class="pe-row" style="margin-bottom:1rem;flex-wrap:wrap"><div class="seg"><button class="seg-btn' + (ST.ritmoReal ? '' : ' is-active') + '" data-acao="ritmo" data-v="0">Como planejado</button><button class="seg-btn' + (ST.ritmoReal ? ' is-active' : '') + '" data-acao="ritmo" data-v="1">No seu ritmo real</button></div>' +
      '<span class="pe-mini">' + (ST.ritmoReal && PE.P.ritmoMudo ? 'O seu ritmo aparece quando você marcar os dias que passaram. Fim do plano: ' + PE.mesAno(PE.P.fim) + '.' : ST.ritmoReal ? 'Projeção com ' + Math.round(PE.P.adesao * 100) + '% das sessões cumpridas, a média até ontem: fim em ' + PE.mesAno(PE.P75.fim) + '.' : 'Fim do plano: ' + PE.mesAno(PE.P.fim) + '.') + '</span>' +
      '<div class="unit-actions pe-g-zoom"><button class="icon-btn" data-acao="gZoom" data-v="-1"' + (Z === 1 ? ' disabled' : '') + ' aria-label="afastar">' + ZI('<path d="M8 11h6"/>') + 'Afastar</button>' +
      '<button class="icon-btn" data-acao="gZoom" data-v="1"' + (Z === ZOOMS[ZOOMS.length - 1] ? ' disabled' : '') + ' aria-label="aproximar">' + ZI('<path d="M8 11h6M11 8v6"/>') + 'Aproximar</button>' +
      '<button class="icon-btn' + (Z === 1 ? ' on' : '') + '" data-acao="gZoom" data-v="0">Ver tudo</button><span class="pe-mini">' + (Z === 1 ? (FL.tipo === 'tudo' ? 'o plano inteiro' : 'o filtro inteiro') : Z + 'x · arraste para os lados') + '</span></div></div>';
    h += filtroHtml(a, P, temps, FL);
    h += '<div class="pe-gantt" id="gScroll" style="--z:' + Z + '"><div class="pe-g-in"><div class="pe-g-top"><div class="l">Fase · matéria · módulo · unidade</div><div class="pe-g-esc"><div class="pe-g-sem">' + esc_ + '</div><div class="pe-g-mm">' + mm + '</div></div></div><div class="pe-g-corpo" id="gCorpo"><div class="pe-g-meses">' + faixas + '</div>';
    // as provas do CACD (linhas verticais) e, com o edital publicado e a partir da 2ª passada, a faixa da reta final
    const rf = PE.retaFinal ? PE.retaFinal(a, P) : {}, podeReta = function(pv){ return !!(rf.podeEntrar && rf.prova && rf.prova.ano === pv.ano); };
    const naLinha = function(k){ return 'left:calc(var(--pe-g-l) + (100% - var(--pe-g-l)) * ' + (x(k) / 100) + ')'; }, retaIni = function(pv){ const r = M.iso(M.soma(M.D(pv.fase1), -91)); return r < FL.ini ? FL.ini : r; };
    let verticais = '', temReta = false;
    provas.forEach(function(pv){
      if(podeReta(pv)){ temReta = true; verticais += '<b class="pe-g-reta" style="' + naLinha(retaIni(pv)) + ';width:calc((100% - var(--pe-g-l)) * ' + ((x(pv.fase1) - x(retaIni(pv))) / 100) + ')" title="Reta final do CACD ' + pv.ano + ' (3 meses antes da 1ª fase)"></b>'; }
      verticais += '<div class="pe-g-pv" style="' + naLinha(pv.fase1) + '"></div>' + (pv.fase2[0] <= FL.fim ? '<div class="pe-g-pv f2" style="' + naLinha(pv.fase2[0]) + '"></div>' : '');
    });
    mudas.forEach(function(m){ verticais += '<div class="pe-g-md" style="' + naLinha(m.em) + '"></div>'; });
    // o feito (verde) e o "não deu" (vermelho) de cada dia que passou, por matéria; hoje nunca fica vermelho
    const diaMat = {};
    PE.P.dias.forEach(function(dd){
      if(dd.data >= PE.HOJE) return;
      dd.sessoes.forEach(function(se){ if(se.fixo || se.extra) return; const o = diaMat[se.sig] = diaMat[se.sig] || {}; if(se.naoDeu) o[dd.data] = 'nd'; else if(!se.sem && !o[dd.data]) o[dd.data] = 'ok'; });
    });
    const marcas = function(sig, ini, fim){
      const o = diaMat[sig] || {}; let q = '';
      Object.keys(o).forEach(function(k){ if(k >= ini && k <= fim) q += '<i class="pe-g-dm ' + o[k] + '" style="left:' + x(k) + '%"' + (o[k] === 'nd' ? ' title="' + esc('Não deu: ' + PE.diaRot(k)) + '"' : '') + '></i>'; });
      return q;
    };
    let temFora = false; const porId = {}; rows.forEach(function(r){ if((r.fora || []).length && !porId[r.sig]){ const l = porId[r.sig] = {}; (PE.P.filas[r.sig] || []).concat((PE.P.revSeq || {})[r.sig] || []).forEach(function(t){ l[t.id] = t; }); } });
    rows.forEach(function(r, i){
      const cor = r.sig ? PE.COR[r.sig] : 'var(--accent)';
      if(r.tipo === 'temp'){
        const tot = [], ndT = [];
        Object.keys(PE.P.filas || {}).forEach(function(sg){ if(sg[0] !== '_') (PE.P.filas[sg] || []).forEach(function(t){ if(P.quando[t.id] && t.tipo !== 'marco') tot.push(t); }); });
        if(!FL.feita) PE.P.dias.forEach(function(dd){ if(dd.data < PE.HOJE && dd.sessoes.some(function(se){ return se.naoDeu; })) ndT.push(dd.data); });
        // v7: só as temporadas que estão na linha do tempo; as concluídas aparecem no filtro "Uma temporada" e nos passaportes
        h += '<div class="pe-g-lin temp"><div class="l"><span class="t">Temporada</span></div><div class="pe-g-tl">' + temps.filter(function(tp){ return FL.tipo === 'temp' ? String(tp.n) === FL.v : tp === tAtual; }).map(function(tp){
          const feita = tp.tipo === 'feita', rot = PE.estrategiaRot(tp);
          // o nome começa depois das linhas de hoje e das mudanças que caem no começo da barra (nenhuma linha corta o texto)
          const pos = [PE.HOJE].concat(mudas.map(function(m){ return m.em; })).map(function(k){ return pxPct * (x(k) - x(tp.ini)); }).filter(function(v){ return v > 0 && v < 170; }), pad = pos.length ? Math.round(Math.max.apply(null, pos)) + 4 : 0;
          return '<div class="pe-g-bar pe-g-temp" data-acao="gTemp" data-v="' + tp.n + '" style="left:' + x(tp.ini) + '%;width:' + w(tp.ini, tp.fim) + '%" title="' + esc(tp.nome + (rot ? ' · ' + rot : '') + ': ' + PE.dataCurta(tp.ini) + ' a ' + PE.dataCurta(tp.fim) + ' · clique para abrir') + '">' +
            '<i style="width:' + (feita ? 100 : Math.round(pct(tot) * 100)) + '%"></i><span class="nm"' + (pad ? ' style="margin-left:' + pad + 'px"' : '') + '>' + esc(tp.nome + (feita ? ' · concluída' : '') + (rot && pxPct * w(tp.ini, tp.fim) > 150 + rot.length * 6 ? ' · ' + rot : '')) + '</span>' +
            '<button class="pe-lapis" data-acao="tempNome" data-v="' + tp.n + '" title="mudar o nome da temporada" aria-label="mudar o nome da temporada">' + PE.LAPIS + '</button></div>';
        }).join('') + ndT.filter(function(k){ return k >= FL.ini && k <= FL.fim; }).map(function(k){ return '<i class="pe-g-dm nd temp" style="left:' + x(k) + '%" title="' + esc('Não deu: ' + PE.diaRot(k)) + '"></i>'; }).join('') + '</div></div>';
        return;
      }
      // v7 (R7-13): a marca de cada mudança: a etiqueta abre a explicação
      if(r.tipo === 'mud'){
        h += '<div class="pe-g-lin mud"><div class="l"><span class="t">Mudanças no plano</span></div><div class="pe-g-tl">' + mudas.map(function(m, mi){
          return '<button class="pe-g-rt mud" style="left:' + x(m.em) + '%" data-x="' + x(m.em) + '" data-acao="gMud" data-v="' + mi + '" title="clique para ver o que mudou">' + esc(m.titulo) + ' · ' + PE.dataCurta(m.em).slice(0, 5) + (m.exemplo ? '<span class="ex"> (exemplo)</span>' : '') + '</button>';
        }).join('') + '</div></div>';
        return;
      }
      // v7 (R7-11): nenhum rótulo em cima do outro: arrumaRotulos() mede cada um e põe em linhas diferentes o que se cruza
      if(r.tipo === 'prova'){
        h += '<div class="pe-g-lin prova"><div class="l"><span class="t">' + (provas.length > 1 ? 'Provas do CACD' : 'Próximo CACD') + '</span></div><div class="pe-g-tl">' + provas.map(function(pv){
          return (podeReta(pv) ? '<span class="pe-g-rt reta" style="left:' + x(retaIni(pv)) + '%" data-x="' + x(retaIni(pv)) + '" title="Reta final do CACD ' + pv.ano + ': os 3 meses antes da 1ª fase">' + (rf.ativa ? 'reta final · você escolheu' : 'reta final · se você quiser') + '</span>' : '') +
            '<span class="pe-g-rt prova" style="left:' + x(pv.fase1) + '%" data-x="' + x(pv.fase1) + '" title="' + esc('CACD ' + pv.ano + ' · 1ª fase em ' + PE.dataCurta(pv.fase1) + '; 2ª fase de ' + PE.dataCurta(pv.fase2[0]) + ' a ' + PE.dataCurta(pv.fase2[1]) + (pv.oficial ? '' : ' · data estimada pelo calendário de 2026')) + '"><b>CACD ' + pv.ano + ' · 1ª fase</b><small>' + PE.dataCurta(pv.fase1) + (pv.oficial ? '' : ' · data estimada') + '</small></span>';
        }).join('') + '</div></div>';
        return;
      }
      const abre = r.tipo === 'mat' || r.tipo === 'mod' ? ' data-acao="gAbre" data-v="' + esc(r.chave) + '"' : '';
      const seta = '<span class="pe-g-ab' + (r.aberto ? ' on' : '') + '">' + SETA + '</span>';
      const lab = r.tipo === 'mat' ? seta + '<span class="pe-dot" style="--c:' + cor + '"></span><span class="t">' + esc(r.label) + '</span>' + (r.man ? '<span class="pe-tag at pe-manut" title="' + esc('Manutenção: ' + r.man.porque) + '">manutenção</span>' : '') + '<span class="pe-mini" style="margin-left:auto">' + Math.round(r.horas / 60) + ' h</span>'
        : r.tipo === 'mod' ? seta + '<span class="t">' + esc(r.label) + '</span><span class="pe-mini" style="margin-left:auto">' + Math.round(r.horas / 60) + ' h</span>'
        : r.tipo === 'un' ? (r.un ? '<img class="pe-g-cv" src="' + PE.capaUnidade(r.sig, r.un) + '" alt="" loading="lazy">' : r.rb ? '<span class="pe-g-cv rb">' + PE.ICO_TIPO.revbloco + '</span>' : '<span class="pe-g-cv vazio"></span>') + '<span class="t">' + esc(r.label) + '</span><span class="pe-mini" style="margin-left:auto">' + hm(r.horas) + '</span>' : '<span class="t">' + esc(r.label) + '</span>';
      const lAcao = r.tipo === 'mat' || r.tipo === 'mod' ? abre : ' data-acao="gBarra" data-v="' + i + '"';
      h += '<div class="pe-g-lin ' + r.tipo + (r.rev ? ' rev' : '') + (r.rb ? ' rb' : '') + (r.idioma ? ' idi' : '') + '"><div class="l"' + lAcao + ' title="' + esc(r.label) + '">' + lab + '</div><div class="pe-g-tl">' +
        '<div class="pe-g-bar" data-i="' + i + '"' + (r.seta ? ' data-seta="' + esc(r.seta) + '"' : '') + ' data-acao="gBarra" data-v="' + i + '" style="--c:' + cor + ';' + poe(r) + '" title="' + esc(r.label + ': ' + PE.dataCurta(r.ini) + ' a ' + PE.dataCurta(r.fim) + ' · clique para abrir') + '">' +
        (r.pct ? '<i style="width:' + Math.round(r.pct * 100) + '%"></i>' : '') + '</div>' + (r.fora || []).map(function(e){ temFora = true;
          return '<i class="pe-g-fora' + (e.ini > PE.HOJE ? ' vem' : '') + '" data-acao="gBarra" data-v="' + i + '" style="--c:' + cor + ';left:' + x(e.ini) + '%;width:' + w(e.ini, e.fim) + '%" title="' + esc(r.label + ', fora da vez: ' + PE.dataCurta(e.ini) + (e.fim > e.ini ? ' a ' + PE.dataCurta(e.fim) : '') + ' · ' + e.ids.map(function(id){ return nomeTarefa(porId[r.sig][id]); }).join(', ')) + '"></i>'; }).join('') + (r.tipo === 'mat' ? marcas(r.sig, r.ini, r.fim) : '') + '</div></div>';
    });
    h += verticais;
    if(PE.HOJE >= a.inicio && PE.HOJE <= P.fim && PE.HOJE >= FL.ini && PE.HOJE <= FL.fim) h += '<div class="pe-g-hoje' + (x(PE.HOJE) > 90 ? ' esq' : '') + '" style="' + naLinha(PE.HOJE) + '"></div>';
    h += '<svg class="pe-g-setas" id="gSetas"></svg></div></div></div>';
    h += '<div class="pe-g-leg"><span><i style="background:var(--accent)"></i>feito</span><span><i style="background:var(--accent-lo)"></i>a fazer</span><span><i style="border-style:dashed;background:repeating-linear-gradient(135deg,var(--accent-lo) 0 4px,transparent 4px 8px)"></i>revisão (do bloco e ' + (a.modo === 'sequencia' ? 'da matéria' : 'do ciclo') + ')</span>' +
      '<span><i class="pe-g-lg-dm"></i>dia feito</span><span><i class="pe-g-lg-dm nd"></i>dia em que não deu</span>' + (temFora ? '<span title="Uma tarefa da unidade feita antes ou depois da vez dela: o texto de uma discursiva, algo que você adiantou ou que voltou para a fila"><i class="pe-g-lg-fora"></i>tarefa fora da vez</span>' : '') + (provas.length ? '<span><i class="pe-g-lg-pv"></i>prova do CACD</span>' : '') + (temReta ? '<span><i class="pe-g-lg-reta"></i>reta final (se você quiser)</span>' : '') + (mudas.length ? '<span><i class="pe-g-lg-md"></i>mudança no plano</span>' : '') +
      '<span><svg width="26" height="10" style="vertical-align:middle;margin-right:.4rem"><path d="M1,5 H22" stroke="currentColor" stroke-width="1" fill="none"/><path d="M20,2 L24,5 L20,8" fill="currentColor"/></svg>ordem dentro da matéria</span><span>flashcards e a revisão da semana correm todos os dias e não aparecem aqui</span></div></div>';
    el.innerHTML = h;
    arrumaRotulos();
    if(document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(function(){ if(ST.aba === 'crono') arrumaRotulos(); });
    // zoom: a mesma data continua no meio da tela; ao aproximar a primeira vez, o meio é hoje
    const sc = PE.$('#gScroll');
    if(sc && Z > 1){
      const L = parseFloat(getComputedStyle(sc).getPropertyValue('--pe-g-l')) || 300, larg = sc.scrollWidth - L, vis = sc.clientWidth - L;
      const alvo = ST.gCentro != null ? ST.gCentro : x(PE.HOJE >= a.inicio ? PE.HOJE : a.inicio) / 100;
      sc.scrollLeft = Math.max(0, alvo * larg - vis / 2);
    }
    if(sc) sc.onscroll = function(){ const L = parseFloat(getComputedStyle(sc).getPropertyValue('--pe-g-l')) || 300, larg = sc.scrollWidth - L, vis = sc.clientWidth - L; ST.gCentro = (sc.scrollLeft + vis / 2) / larg; };
    requestAnimationFrame(setas);
  };
  // v7 (R7-11): os rótulos das provas, da reta final e das mudanças nunca se sobrepõem. Mede cada um; o que passa da
  // borda direita vira para a esquerda da linha; o que cruza com outro desce para a linha de baixo, e a linha cresce
  function arrumaRotulos(){
    PE.$$('.pe-g-lin.prova .pe-g-tl, .pe-g-lin.mud .pe-g-tl').forEach(function(tl){
      const W = tl.clientWidth, linhas = [];
      // no celular, a etiqueta que não tem lugar nem para a direita nem para a esquerda fica mais curta
      PE.$$('.pe-g-rt', tl).forEach(function(e){
        const x = +e.dataset.x / 100 * W, falta = function(){ return x + e.offsetWidth > W && x - e.offsetWidth < 0; };
        e.classList.remove('curto', 'corta'); e.style.maxWidth = '';
        if(falta()) e.classList.add('curto');
        if(falta()){ e.classList.add('corta'); e.style.maxWidth = Math.floor(W - x) + 'px'; }
      });
      const rs = PE.$$('.pe-g-rt', tl).map(function(e){ return { e: e, x: +e.dataset.x / 100 * W, w: e.offsetWidth, h: e.offsetHeight }; }).sort(function(p, q){ return p.x - q.x; });
      let alt = 0;
      rs.forEach(function(o){
        const esq = o.x + o.w > W && o.x - o.w >= 0, a = esq ? o.x - o.w : o.x, b = a + o.w;
        o.e.classList.toggle('esq', esq);
        let n = 0; while((linhas[n] || []).some(function(z){ return a < z[1] + 8 && b > z[0] - 8; })) n++;
        (linhas[n] = linhas[n] || []).push([a, b]); o.n = n; alt = Math.max(alt, o.h);
      });
      rs.forEach(function(o){ o.e.style.top = (4 + o.n * (alt + 4)) + 'px'; });
      if(rs.length) tl.parentNode.style.minHeight = (8 + linhas.length * (alt + 4) - 4) + 'px';
    });
  }
  // a explicação de uma mudança (R7-13)
  PE.ACOES.gMud = function(b){
    const m = (PE._mudas || [])[+b.dataset.v]; if(!m) return;
    PE.drawer('<span class="s-label">Cronograma · mudança no plano</span><h3>' + esc(m.titulo) + '</h3><p class="pe-mini" style="margin:0">' + PE.dataLonga(m.em) + ' de ' + m.em.slice(0, 4) + (m.exemplo ? ' · (exemplo)' : '') + '</p>' +
      (m.txt ? '<p class="pe-lead" style="margin-top:1rem">' + esc(m.txt.charAt(0).toUpperCase() + m.txt.slice(1) + (/[.!?]$/.test(m.txt) ? '' : '.')) + '</p>' : '') +
      '<dl class="pe-resumo" style="margin-top:1rem"><dt>Antes, o plano terminava em</dt><dd>' + PE.mesAno(m.fimAntes) + '</dd><dt>Com a mudança</dt><dd>' + PE.mesAno(m.fimDepois) + '</dd></dl>' +
      '<p class="pe-mini" style="margin-top:1rem">O plano seguiu de onde você estava: o que veio antes da mudança continua feito e conta.</p>' +
      '<div class="pe-acts" style="margin-top:1rem"><button class="btn-ghost pe-sm" data-acao="ajustes" data-v="estrategia">Ajustar o plano</button></div>');
  };
  PE.ACOES.gZoom = function(b){
    const v = +b.dataset.v, Z = ST.gZoom || 1, i = ZOOMS.indexOf(Z);
    ST.gZoom = v === 0 ? 1 : ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, i + v))];
    if(ST.gZoom === 1) ST.gCentro = null;
    const y = window.scrollY; PE.render(); window.scrollTo(0, y);
  };
  // a barra abre a gaveta do nível dela: fase, matéria, módulo ou unidade (ponto 11)
  PE.ACOES.gBarra = function(b){
    const r = PE._linhas[+b.dataset.v]; if(!r) return;
    if(r.tipo === 'fase') PE.detalheFase(r.fi);
    else if(r.tipo === 'mat') PE.detalheMatG(r.sig, r.fi);
    else if(r.tipo === 'temp' || r.tipo === 'prova') return;
    else if(r.tipo === 'mod') PE.detalheModG(r.sig, r.fi, r.label);
    else PE.detalheGrupo(r.sig, r.ids.split(','), r);
  };
  const faseDeI = function(fi){ return PE.P.fases[fi]; };
  const barrinha = function(p){ return '<span class="pe-g-mini"><i style="width:' + Math.round(p * 100) + '%"></i></span>'; };
  const pctDe = function(ts){ const fe = feitoPorTarefa(PE.P), tot = ts.reduce(function(q, t){ return q + t.min; }, 0); return ts.reduce(function(r, t){ return r + Math.min(t.min, fe[t.id] || 0); }, 0) / (tot || 1); };
  PE.detalheFase = function(fi){
    const P = PE.P, f = faseDeI(fi);
    let h = '<span class="s-label">Cronograma · ' + esc(f.tipo === 'revisao' ? 'revisão do ciclo' : f.tipo === 'final' ? 'revisão geral' : f.tipo === 'retafinal' ? 'reta final, por escolha' : PE.ehEtapa(f) ? 'etapa' : 'ciclo') + '</span><h3>' + esc(f.nome) + '</h3><p class="pe-mini" style="margin:0">' + PE.dataCurta(f.ini) + ' a ' + PE.dataCurta(f.fim) + ' · ' + PE.meses(Math.round((M.D(f.fim) - M.D(f.ini)) / 864e5) + 1) + '</p>';
    if(f.tipo === 'retafinal'){ const rf = PE.retaFinal ? PE.retaFinal(PE.A(), P) || {} : {};
      h += '<p class="pe-lead" style="margin-top:1rem">Você escolheu entrar na reta final. O que muda:</p>' +
        ((rf.oQueMuda || []).length ? '<ul class="pe-muda">' + rf.oQueMuda.map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : ''); }
    if(f.tipo === 'revisao') h += '<p class="pe-lead" style="margin-top:1rem">Revisão do que o ciclo estudou: reconstruir de memória cada tema, conferir no Caderno e refazer os itens errados. ' + (f.mats || []).map(function(s){ return PE.NOME[s].split(' · ')[0]; }).join(', ') + '.</p>';
    if(PE.ehEtapa(f)){ const E = PE.etapaInfo(P, f), v = function(l, um, n){ return l.length > 1 ? n : um; };
      h += '<p class="pe-lead" style="margin-top:1rem">' + (E.i === 0 ? 'A fila começa por ' + esc(PE.nomes(E.entra)) + '. ' : E.entra.length ? v(E.entra, 'Entra ', 'Entram ') + esc(PE.nomes(E.entra)) + '. ' : '') + (E.acaba.length ? (E.acaba.length > 1 && E.acaba.length === E.mats.length ? 'Todas terminam nela' : v(E.acaba, 'Termina ', 'Terminam ') + esc(PE.nomes(E.acaba))) + (E.ultima ? ', e vem a revisão geral. ' : ', com a revisão no fim. ') : '') + (E.prontas.length ? v(E.prontas, 'Já terminou e volta toda semana: ', 'Já terminaram e voltam toda semana: ') + esc(PE.nomes(E.prontas)) + '.' : '') + '</p>'; }
    const linhas = (f.mats || []).concat((f.idiomas || []).filter(function(s){ return (f.mats || []).indexOf(s) < 0; }));
    if(f.tipo === 'estudo') h += '<div class="pe-rot" style="margin-top:1.2rem">Matérias (clique para abrir)</div><ul class="pe-lista pe-g-dl">' + linhas.map(function(s){
      const mods = estrutura(P, s, f), ts = [].concat.apply([], mods.map(function(m){ return m.tarefas; })), min = ts.reduce(function(q, t){ return q + t.min; }, 0);
      if(!ts.length) return '';
      return '<li data-acao="gMatAbre" data-v="' + s + '|' + fi + '">' + PE.bolinha(s) + '<span class="pe-grow">' + esc(PE.NOME[s]) + ((f.mats || []).indexOf(s) < 0 ? ' <span class="pe-mini">· todo dia</span>' : '') + '</span>' + barrinha(pctDe(ts)) + '<span class="m">' + Math.round(min / 60) + ' h</span></li>';
    }).join('') + '</ul>';
    PE.drawer(h);
  };
  PE.ACOES.gMatAbre = function(b){ const p = b.dataset.v.split('|'); PE.detalheMatG(p[0], +p[1]); };
  PE.detalheMatG = function(sig, fi){
    const P = PE.P, f = faseDeI(fi), mods = estrutura(P, sig, f), ts = [].concat.apply([], mods.map(function(m){ return m.tarefas; }));
    let h = '<span class="s-label">' + esc(f.nome) + '</span><div class="pe-dw-un">' + PE.bolinha(sig) + '<div><h3>' + esc(PE.NOME[sig]) + '</h3><p class="pe-mini" style="margin:0">' + (ts.length ? PE.dataCurta(mods[0].ini) + ' a ' + PE.dataCurta(mods[mods.length - 1].fim) + ' · ' : '') + Math.round(ts.reduce(function(q, t){ return q + t.min; }, 0) / 60) + (PE.ehEtapa(f) ? ' h na etapa · ' : ' h no ciclo · ') + Math.round(pctDe(ts) * 100) + '% feito</p></div></div>';
    h += '<div class="pe-rot" style="margin-top:1.2rem">Módulos, na ordem (clique para abrir)</div><ul class="pe-lista pe-g-dl">' + mods.map(function(m){
      const rb = m.grupos.filter(function(g){ return g.rb; })[0];
      return '<li data-acao="gModAbre" data-v="' + sig + '|' + fi + '|' + esc(m.t) + '"><span class="pe-grow"><b>' + esc(m.t) + '</b><span class="pe-mini" style="display:block">' + PE.dataCurta(m.ini) + ' a ' + PE.dataCurta(m.fim) + ' · ' + (function(n){ return n ? n + (n > 1 ? ' unidades' : ' unidade') : 'pelo seu material (a unidade da Falcon ainda não saiu)'; })(m.grupos.filter(function(g){ return g.un; }).length) + (rb ? ' · revisão do bloco no fim (' + rb.tarefas[0].dias + (rb.tarefas[0].dias > 1 ? ' dias)' : ' dia)') : '') + '</span></span>' + barrinha(pctDe(m.tarefas)) + '<span class="m">' + Math.round(m.min / 60) + ' h</span></li>';
    }).join('') + '</ul>';
    PE.drawer(h);
  };
  PE.ACOES.gModAbre = function(b){ const p = b.dataset.v.split('|'); PE.detalheModG(p[0], +p[1], p.slice(2).join('|')); };
  PE.detalheModG = function(sig, fi, nome){
    const P = PE.P, f = faseDeI(fi), m = estrutura(P, sig, f).find(function(x){ return x.t === nome; }); if(!m) return;
    PE._gMod = { sig: sig, fi: fi, m: m };
    let h = '<span class="s-label">' + esc(PE.NOME[sig]) + ' · ' + esc(f.nome) + '</span><h3>' + esc(m.t) + '</h3><p class="pe-mini" style="margin:0">' + PE.dataCurta(m.ini) + ' a ' + PE.dataCurta(m.fim) + ' · ' + hm(m.min) + ' no plano · ' + Math.round(pctDe(m.tarefas) * 100) + '% feito</p>';
    h += '<div class="pe-rot" style="margin-top:1.2rem">Unidades e tarefas, na ordem (clique para abrir)</div><ul class="pe-lista pe-uns pe-g-dl">' + m.grupos.map(function(g, gi){
      return '<li data-acao="gUnAbre" data-v="' + gi + '">' + (g.un ? '<img src="' + PE.capaUnidade(sig, g.un) + '" alt="" loading="lazy">' : g.rb ? '<span class="pe-g-cv rb">' + PE.ICO_TIPO.revbloco + '</span>' : '') + '<span class="pe-grow">' + esc(g.label) + '<span class="pe-mini" style="display:block">' + PE.dataCurta(g.ini) + ' a ' + PE.dataCurta(g.fim) + '</span></span>' + barrinha(pctDe(g.tarefas)) + '<span class="m">' + hm(g.min) + '</span></li>';
    }).join('') + '</ul>';
    PE.drawer(h);
  };
  PE.ACOES.gUnAbre = function(b){ const o = PE._gMod, g = o && o.m.grupos[+b.dataset.v]; if(g) PE.detalheGrupo(o.sig, g.tarefas.map(function(t){ return t.id; }), { un: g.un, label: g.label, ini: g.ini, fim: g.fim, horas: g.min }); };

  // Setas finas: saem do fim de uma barra e chegam na borda esquerda da seguinte (mesma matéria, mesmo
  // nível). Quando a seguinte começa antes do fim da anterior (blocos que se sobrepõem), a seta desce
  // pela divisa entre as linhas e entra pela esquerda: nunca atravessa uma caixa.
  function setas(){
    const svg = PE.$('#gSetas'), corpo = PE.$('#gCorpo'); if(!svg || !corpo) return;
    const R = corpo.getBoundingClientRect();
    svg.setAttribute('width', R.width); svg.setAttribute('height', R.height);
    let p = '<defs><marker id="ponta" viewBox="0 0 6 6" refX="6" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0.6 L6,3 L0,5.4 z" class="pe-g-ponta"/></marker></defs>';
    const barras = PE.$$('.pe-g-bar[data-seta]', corpo);
    for(let i = 1; i < barras.length; i++){
      if(barras[i].dataset.seta !== barras[i - 1].dataset.seta) continue;
      const A = barras[i - 1], B = barras[i];
      const a = A.getBoundingClientRect(), b = B.getBoundingClientRect(), tl = B.parentNode.getBoundingClientRect();
      const x1 = a.right - R.left, y1 = a.top + a.height / 2 - R.top, x2 = b.left - R.left, y2 = b.top + b.height / 2 - R.top;
      const xl = tl.left - R.left + 2;
      let d;
      if(x2 - x1 >= 10){
        const xv = x1 + 5;
        d = 'M' + x1 + ',' + y1 + ' H' + xv + ' V' + y2 + ' H' + (x2 - 1);
      } else {
        // a seguinte começa antes: desce pela divisa logo abaixo da barra de cima e entra pela esquerda
        const yg = A.closest('.pe-g-lin').getBoundingClientRect().bottom - R.top;
        const xe = Math.max(xl, x2 - 7);
        d = 'M' + x1 + ',' + y1 + ' H' + (x1 + 5) + ' V' + yg + ' H' + xe + ' V' + y2 + ' H' + (x2 - 1);
      }
      p += '<path d="' + d + '" marker-end="url(#ponta)"/>';
    }
    svg.innerHTML = p;
  }
  window.addEventListener('resize', function(){ if(ST.aba === 'crono'){ arrumaRotulos(); setas(); } });
  PE.ACOES.gAbre = function(b){ const k = b.dataset.v, r = (PE._linhas || []).find(function(x){ return x.chave === k; }); ST.abrir[k] = !(r && r.aberto); const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  PE.ACOES.ritmo = function(b){ ST.ritmoReal = b.dataset.v === '1'; PE.render(); };

  // uma tarefa aberta em dias: cada dia com o trecho (parágrafos, itens, tempo do bloco) e a folga
  PE.tarefaEmDias = function(P, t){
    const ds = PE.diasDaTarefa(P, t.id);
    if(!ds.length) return '';
    return '<ol class="pe-tdias">' + ds.map(function(x){
      const tx = PE.textoItem(x.it);
      return '<li><span class="dt">' + PE.dataCurta(x.data) + '</span><span class="pe-grow">' + esc(tx.det.replace(/ · dia \d+ de \d+/, '')) + '</span><span class="m">' + hm(x.it.min) + (x.ses.folga && x.it.parte ? ' · folga ' + hm(x.ses.folga) : '') + '</span></li>';
    }).join('') + '</ol>';
  };
  const nomeTarefa = function(t){
    const faixa = t.tipo === 'leitura' && t.parTot && (t.p0 > 1 || t.par < t.parTot) ? ' · parágrafos ' + (t.p0 || 1) + ' a ' + ((t.p0 || 1) + t.par - 1) : '';
    return t.tipo === 'leitura' ? 'Ler ' + t.sig + ' ' + t.un + faixa + (t.prevista ? ' (prevista)' : '') : t.tipo === 'questoes' ? 'Questões de ' + t.sig + ' ' + t.un :
      t.tipo === 'aula' ? (t.aulas.length > 1 ? 'Aulas ' + t.aulas.map(function(x){ return x.n; }).join(', ') : 'Aula ' + t.aulas[0].n) + ' de ' + t.sig + ' ' + t.un + ', no lugar dela na unidade' :
      t.tipo === 'revbloco' ? 'Revisão do fim do bloco: Caderno e flashcards (' + t.dias + (t.dias > 1 ? ' sessões)' : ' sessão)') : t.tipo === 'idioma' ? 'Discursiva ' + t.cod + ' (ler, escrever, corrigir)' :
      t.refaz ? 'Todas as questões de prova do bloco, também as já resolvidas (' + t.itens + (t.itens === 1 ? ' item)' : ' itens)') :
      t.tipo === 'topico' ? (t.parcial ? 'Completar pelo material' : 'Estudar pelo material') + ' · prazo ' + hm(t.min) : t.tipo === 'itens' ? t.itens + ' itens de prova' :
      t.tipo === 'brainstorm' ? 'Brainstorm da discursiva ' + t.cod : t.tipo === 'discursiva' ? 'Discursiva ' + t.cod + ' (texto inteiro)' : t.tipo === 'diag' ? 'Diagnóstico · ' + t.titulo + ' (' + t.itens + ' itens)' :
      t.txt;
  };
  // detalhe de uma unidade ou bloco (v5, ponto 6): a gaveta é organizada POR DIA. Cada dia é um título
  // ("qua, 02/12") e embaixo o que fazer nele, com a unidade como pai (o mesmo formato do Início e da Rotina)
  PE.detalheGrupo = function(sig, ids, r){
    const P = PE.P, a = PE.A(), set = {}, ts = (P.filas[sig] || []).filter(function(t){ return ids.indexOf(t.id) >= 0; });
    ids.forEach(function(id){ set[id] = 1; });
    const u = r.un ? PE.unidadesDe(sig, a).find(function(x){ return x.n === r.un; }) : null;
    let h = '<span class="s-label">' + esc(PE.NOME[sig]) + (ts[0] && ts[0].mod ? ' · ' + esc(ts[0].mod) : '') + '</span>';
    h += '<div class="pe-dw-un">' + (r.un ? '<img src="' + PE.capaUnidade(sig, r.un) + '" alt="" loading="lazy">' : '') + '<div><h3>' + esc(u ? u.t : r.label) + '</h3><p class="pe-mini" style="margin:0">' + PE.dataCurta(r.ini) + ' a ' + PE.dataCurta(r.fim) + ' · ' + hm(r.horas) + ' no plano' + (u && u.prevista ? ' · unidade prevista' : '') + PE.manutTag(a, sig) + '</p>' +
      (r.un && PE.urlUn ? '<div style="margin-top:.5rem">' + PE.botaoUnidade({ url: PE.urlUn(sig, r.un), publicada: !!(PE.unReal && PE.unReal(sig, r.un) && PE.unReal(sig, r.un).pub), prevista: u && u.prevista }) + '</div>' : '') + '</div></div>';
    const dias = [];
    P.dias.forEach(function(d){
      const ses = [];
      d.sessoes.forEach(function(s, i){
        const its = PE.comoPlanejada(s).itens.filter(function(it){ return set[it.t.id]; });
        if(its.length) ses.push({ s: Object.assign({}, s, { itens: its, min: its.reduce(function(q, it){ return q + it.min; }, 0) }), e: PE.estadoDe(s, d.data, i) });
      });
      if(ses.length) dias.push({ d: d, ses: ses });
    });
    h += '<div class="pe-rot" style="margin-top:1.2rem">Dia a dia</div>';
    h += dias.length ? '<div class="pe-gdias">' + dias.map(function(x){
      const k = x.d.data, min = x.ses.reduce(function(q, o){ return q + o.s.min; }, 0), passou = k < PE.HOJE, tem = function(e){ return passou && x.ses.some(function(o){ return o.e === e; }); }, nd = tem('n'), fez = tem('f') || tem('p');
      const st = k === PE.HOJE ? 'hoje' : !passou ? '' : nd ? 'não deu' : tem('p') ? 'feito em parte' : fez ? 'feito' : 'sem marcar';
      return '<div class="pe-gdia' + (nd ? ' nd' : fez ? ' ok' : k === PE.HOJE ? ' hoje' : '') + '"><div class="pe-gdia-h"><b>' + PE.diaRot(k) + '</b><span class="m">' + hm(min) + (st ? ' · ' + st : '') + '</span></div>' +
        x.ses.map(function(o){ return PE.gruposHtml(PE.gruposDe(o.s, x.d), {}); }).join('') + '</div>';
    }).join('') + '</div>' : '<p class="pe-mini">Leitura complementar: sem dias marcados no seu plano.</p>';
    const cods = []; ts.forEach(function(t){ (String(t.cod && t.tipo !== 'brainstorm' && t.tipo !== 'discursiva' ? t.cod : t.macro || '').split(', ')).forEach(function(c){ if(c && PE.macroDe(c) && cods.indexOf(c) < 0) cods.push(c); }); });
    if(cods.length) h += '<div class="pe-rot" style="margin-top:1.2rem">No edital</div><ul class="pe-lista">' + cods.map(function(c){ const m = PE.macroDe(c); return '<li><span class="sg">' + c + '</span><span class="pe-grow">' + esc(m.t) + (m.nsub ? ' <span class="pe-mini">· ' + m.nsub + ' subtópicos</span>' : '') + '</span><a class="m pe-link" data-acao="abrirTema" data-v="' + sig + '|' + c + '">por que esse tempo</a></li>'; }).join('') + '</ul>';
    PE._grupoAberto = { sig: sig, ids: ids, r: r };
    PE.drawer(h);
  };
  PE.ACOES.tarAbre = function(b){ ST.tarFechada = ST.tarFechada || {}; ST.tarFechada[b.dataset.v] = !ST.tarFechada[b.dataset.v]; const g = PE._grupoAberto; if(g) PE.detalheGrupo(g.sig, g.ids, g.r); };

  // a temporada: nome (lápis), datas, estratégia, o feito e o "não deu"; na concluída, o resumo do passaporte dela
  PE.ACOES.gTemp = function(b){
    const a = PE.A(), P = PE.P, tp = PE.temporadasDe(a, P).find(function(x){ return x.n === +b.dataset.v; }); if(!tp) return;
    const feita = tp.tipo === 'feita', pvs = tp.provas || [], rotE = PE.estrategiaRot(tp);
    let h = '<span class="s-label">Cronograma · temporada ' + tp.n + (feita ? ' · concluída' : '') + '</span><h3 class="pe-row pe-nl-alvo" data-temp="' + tp.n + '" style="gap:.5rem">' + esc(tp.nome) + '<button class="pe-lapis" data-acao="tempNome" data-v="' + tp.n + '" title="mudar o nome" aria-label="mudar o nome da temporada">' + PE.LAPIS + '</button></h3>' +
      '<p class="pe-mini" style="margin:0">' + PE.dataCurta(tp.ini) + ' a ' + PE.dataCurta(tp.fim) + ' · ' + PE.meses(PE.difDias(tp.ini, tp.fim) + 1) + (tp.exemplo ? ' · (exemplo)' : '') + '</p>';
    if(rotE) h += '<p class="pe-g-est"><span class="pe-rot">Estratégia</span>' + esc(rotE) + '</p>';
    if(feita){
      const c = PE.contaPassaporte(tp.resumo);
      h += (c.length ? '<div class="pe-rot" style="margin-top:1rem">O que ficou no passaporte</div><ul class="pe-lista">' + c.map(function(t){ return '<li><span class="pe-grow">' + esc(t) + '</span></li>'; }).join('') + '</ul>' : '');
    } else {
      let ok = 0, nd = 0, sm = 0;
      P.dias.forEach(function(d){ if(d.data >= PE.HOJE) return; d.sessoes.forEach(function(s){ if(s.fixo || s.extra) return; if(s.naoDeu) nd++; else if(s.sem) sm++; else ok++; }); });
      h += '<dl class="pe-resumo" style="margin-top:1rem"><dt>Sessões feitas</dt><dd>' + ok + '</dd><dt>Não deu</dt><dd' + (nd ? ' style="color:var(--red)"' : '') + '>' + nd + (nd ? ' (as tarefas voltaram para a fila e o plano andou)' : '') + '</dd>' + (sm ? '<dt>Sem marcar</dt><dd>' + sm + '</dd>' : '') + '<dt>Fases</dt><dd>' + P.fases.map(function(f){ return esc(f.nome); }).join(' · ') + '</dd></dl>';
    }
    if(pvs.length) h += '<div class="pe-rot" style="margin-top:1rem">' + (pvs.length > 1 ? 'Provas nesta temporada' : 'O CACD nesta temporada') + '</div><ul class="pe-lista">' + pvs.map(function(pv){ return '<li><span class="sg">CACD ' + pv.ano + '</span><span class="pe-grow">1ª fase ' + PE.dataCurta(pv.fase1) + ' · 2ª fase ' + PE.dataCurta(pv.fase2[0]) + ' a ' + PE.dataCurta(pv.fase2[1]) + '</span><span class="m">' + (pv.oficial ? 'data oficial' : 'data estimada') + '</span></li>'; }).join('') + '</ul>';
    PE.drawer(h);
  };

  // detalhe de um tema do edital: unidades (com a capinha), tarefas, a equação e as datas
  PE.detalheTema = function(sig, c){
    const adm = ST.aba === 'admin' || ST.aba === 'sala', P = PE.P, fe = feitoPorTarefa(P), an = P.filas._an[sig], ps = an ? an.pesos.find(function(x){ return x.c === c; }) : null, m = PE.macroDe(c);
    const ts = (P.filas[sig] || []).filter(function(t){ return (t.macro || '_') === c && t.tipo !== 'marco' && !t.refaz; });
    const st = function(t){ const q = P.quando[t.id], f = Math.min(t.min, fe[t.id] || 0); return f >= t.min ? 'feito' : f > 0 ? 'em andamento' : q ? PE.dataCurta(q.ini) : 'complementar'; };
    const uns = []; ts.forEach(function(t){ if(t.un && uns.indexOf(t.un) < 0) uns.push(t.un); });
    let h = '<span class="s-label">' + esc(PE.NOME[sig]) + (m ? ' · edital ' + c : '') + '</span><h3>' + esc(m ? m.t : 'Tarefas sem tema') + '</h3>';
    if(ts.length && P.quando[ts[0].id]) h += '<p class="pe-mini">' + PE.dataCurta(P.quando[ts[0].id].ini) + ' a ' + PE.dataCurta(P.quando[ts[ts.length - 1].id] ? P.quando[ts[ts.length - 1].id].fim : P.quando[ts[0].id].fim) + ' · ' + hm(ts.reduce(function(x, t){ return x + t.min; }, 0)) + ' no plano</p>';
    if(uns.length) h += '<div class="pe-rot" style="margin-top:1.2rem">Unidades da Falcon</div><ul class="pe-lista pe-uns">' + uns.map(function(n){
      const u = PE.unidadesDe(sig, PE.A()).find(function(x){ return x.n === n; }) || { t: '' };
      return '<li><img src="' + PE.capaUnidade(sig, n) + '" alt="" loading="lazy"><span class="sg">' + sig + ' ' + n + '</span><span class="pe-grow">' + esc(u.t) + (u.prevista ? ' <span class="pe-tag ex">prevista</span>' : '') + '</span>' + (PE.urlUn(PE.SIG[sig] || sig, n) ? '<a class="m pe-link" href="' + esc(PE.urlUn(PE.SIG[sig] || sig, n)) + '" target="_blank" rel="noopener">abrir</a>' : '<span class="m pe-mini">ainda não publicada</span>') + '</li>';
    }).join('') + '</ul>';
    if(m) h += '<div class="pe-rot" style="margin-top:1.2rem">No edital</div><p class="pe-mini" style="margin:0">' + c + ' ' + esc(m.t) + (m.nsub ? ', com ' + m.nsub + ' subtópicos' : ', sem subtópicos') + '. <a class="pe-link" data-acao="abrirMateria" data-v="' + sig + '">ver na página do Edital</a></p>';
    h += '<div class="pe-rot" style="margin-top:1.2rem">Tarefas, na ordem</div><ul class="pe-lista">' + ts.map(function(t){ return '<li><span class="sg">' + hm(t.min) + '</span><span>' + esc(nomeTarefa(t)) + '</span><span class="m">' + st(t) + '</span></li>'; }).join('') + '</ul>';
    if(ps) h += '<div class="pe-rot" style="margin-top:1.2rem">Por que esse tempo</div><dl class="pe-resumo"><dt>Itens de prova</dt><dd>' + ps.itens + ' em todas as provas; ' + ps.n10 + ' nas últimas 10; ' + ps.n5 + ' nas últimas 5; caiu em ' + ps.f10 + ' das últimas 10</dd>' +
      // ponto 6 do retorno 3: o aluno não vê o tamanho nem a conta; a equipe (Sala e Admin) vê
      (adm ? '<dt>Tamanho</dt><dd>' + an.vol[c].par + ' parágrafos (' + (an.vol[c].fonte === 'unidades' ? 'as unidades da Falcon' : an.vol[c].fonte === 'parcial' ? 'unidades + estimativa do que falta' : 'estimativa') + ')</dd>' : '') +
      '<dt>Peso na matéria</dt><dd>' + PE.dec(ps.P * 100) + '%' + (adm ? ' (cobrança ' + PE.dec(ps.C * 100) + '%, tamanho ' + PE.dec(ps.S * 100) + '%)' : '') + '</dd></dl>';
    PE.drawer(h);
  };
})();
