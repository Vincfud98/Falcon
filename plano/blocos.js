/* Falcon · Plano de estudos · a semana que a pessoa arruma em blocos (da maquete aprovada em 14/12/2026).
   Puxar a borda muda a duração, arrastar muda a hora ou o dia, clicar numa hora vazia cria um bloco; nada muda antes da janela
   que mostra as consequências. É a mesma semana no Meu plano, na Rotina e na Sala da diretora, e o PDF e a agenda leem dela.
   O que se guarda é a.blocos (o formato está em base.js, PE.baseBlocos); quem enche as horas com as tarefas é o motor.
   Vem depois de rotina.js. Os ouvintes do mouse são os de plano-telas.js (PE.OUVE). */
(function(){
  'use strict';
  const PE = window.PlanoPE, M = PE.M, esc = PE.esc, hm = PE.hm, ST = PE.ST, B = PE.BLOCOS = {}, cop = function(x){ return JSON.parse(JSON.stringify(x)); };
  const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const CURTO = { HB: 'Hist. do Brasil', HM: 'Hist. Mundial', PI: 'Pol. Internacional', DIR: 'Direito Interno', DIP: 'DIP', LP: 'Port. gramática', LPL: 'Port. leitura', RED: 'Port. redação', FC: 'Flashcards', REV: 'Revisão da semana' };
  const SIGLA = { LP: 'LP gram', LPL: 'LP leit', RED: 'LP red', FC: 'Cards', SIM: 'Sim' };      // na coluna estreita
  const PASSO = 15, MINBL = 15, PISO = 30, DIA0 = 0, DIA1 = 1440;
  const rel = B.rel = function(m){ return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.round(m % 60)).padStart(2, '0'); };
  const nome = B.nome = function(s){ return s === 'FC' ? 'Flashcards' : s === 'REV' ? 'Revisão da semana' : PE.NOME[s] || s; };
  const lista = function(l){ return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || ''; };
  const art = function(d){ return d === 0 || d === 6 ? 'o' : 'a'; };              // o sábado, a segunda
  const soma = function(l){ return l.reduce(function(t, b){ return t + b.dur; }, 0); };
  B.grupo = function(s){ return ['ESP', 'FRA'].indexOf(s) >= 0 ? 'L3' : ['ING', 'LP', 'LPL', 'RED'].indexOf(s) >= 0 ? 'IDI' : ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP'].indexOf(s) >= 0 ? 'SUB' : null; };

  // ════════ as contas ════════
  // um dia do plano em blocos: cada pedaço de sessão no relógio (PE.horasDe) é um bloco
  const deDia = function(a, d, dow, sessoes){
    const out = [];
    PE.horasDe(a, Object.assign({ dow: dow }, d, { sessoes: sessoes })).forEach(function(l, n){
      const s = sessoes[n];
      (l || []).forEach(function(h, p){ const b = { id: dow + '-' + n + '-' + p, d: dow, sig: s.sig, ini: h[0], dur: h[1] - h[0] }; ['fixo', 'idioma', 'revisao', 'parte', 'curso'].forEach(function(k){ if(s[k]) b[k] = s[k]; }); out.push(b); });
    });
    return out.sort(function(x, y){ return x.ini - y.ini; });
  };
  // a semana-modelo do motor em blocos
  B.deSem = function(sem, a){ return [].concat.apply([], [0, 1, 2, 3, 4, 5, 6].map(function(d){ return deDia(a, null, d, sem[d] || []); })); };
  // de que semana é um dia: a do ciclo, a da revisão dele, a da revisão geral ou a da reta final
  B.semanaDe = function(P, k){
    const f = PE.faseDe(P, k), d = PE.diaDe(k, P), rf = d && d.retaFinal ? P.semanas.find(function(s){ return s.retaFinal; }) : null;
    const s = rf || P.semanas.find(function(x){ return x.ciclo === f.ciclo && !x.retaFinal; }) || P.semanas[0];
    return f.tipo === 'revisao' && !rf && s.rev ? s.rev : s;
  };
  const guardado = function(a){ return PE.blocosDe(a) || { semanas: {}, dias: {}, horas: null, log: (a.blocos || {}).log || [] }; };
  // quem vai mexer: os blocos guardados ou, na primeira vez (ou se a semana foi pintada de novo no formulário), uma folha nova
  const paraMexer = function(a){
    if(!PE.blocosDe(a)) a.blocos = { semanas: {}, dias: {}, horas: null, base: PE.baseBlocos(a), grade0: a.grade.slice(), log: (a.blocos || {}).log || [] };
    return a.blocos;
  };
  // os blocos da semana que vale no dia k
  B.doModelo = function(a, P, k){
    const s = B.semanaDe(P, k), v = guardado(a).semanas[s.sem.chave], x = v && v.filter(function(y){ return y.desde <= k; }).slice(-1)[0];
    return x ? x.blocos : B.deSem(s.sem, a);
  };
  B.doDia = function(a, P, k){ const x = guardado(a).dias[k], d = M.D(k).getDay(); return x || B.doModelo(a, P, k).filter(function(b){ return b.d === d; }); };
  const noDia = function(l, d){ return l.filter(function(b){ return b.d === d; }).sort(function(x, y){ return x.ini - y.ini; }); };
  // trabalho e compromissos de um dia da semana, em minutos
  B.trabalho = function(a, d){
    const g = a.grade[d], out = []; let i = 0;
    while(i < g.length){ if(g[i] !== 'w'){ i++; continue; } let j = i; while(j < g.length && g[j] === 'w') j++; out.push({ ini: DIA0 + i * 30, fim: DIA0 + j * 30 }); i = j; }
    return out;
  };
  // abre espaço no dia: o bloco mexido fica onde a pessoa pôs; os de baixo descem, os de cima sobem, só o que for preciso
  function abreEspaco(l, alvo, puxouCima, r){
    const o = noDia(l, alvo.d).filter(function(b){ return b !== alvo; });
    if(!puxouCima){ o.forEach(function(b){ if(b.ini < alvo.ini && b.ini + b.dur > alvo.ini) alvo.ini = b.ini + b.dur; }); }
    let c = alvo.ini + alvo.dur;
    o.filter(function(b){ return b.ini >= alvo.ini; }).forEach(function(b){ if(b.ini < c){ r.empurrados.push({ b: b, de: b.ini }); b.ini = c; } c = b.ini + b.dur; });
    let t = alvo.ini;
    o.filter(function(b){ return b.ini < alvo.ini; }).reverse().forEach(function(b){ if(b.ini + b.dur > t){ r.empurrados.push({ b: b, de: b.ini }); b.ini = t - b.dur; } t = b.ini; });
    noDia(l, alvo.d).forEach(function(b){ if(b.ini < DIA0 || b.ini + b.dur > DIA1) r.naoCabe = alvo.d; });
  }
  // a caixa "manter o tempo disponível": quem cede (ou ganha) é do mesmo grupo; primeiro no mesmo dia, depois no resto da semana
  // (a revisão da semana tira o tempo das matérias de conteúdo; se não houver nenhuma, das outras. Nenhuma matéria tira dela)
  B.vizinhas = function(l, sig, d){
    const g = sig === 'REV' ? l.some(function(b){ return B.grupo(b.sig) === 'SUB'; }) ? 'SUB' : '*' : B.grupo(sig);
    return g ? l.filter(function(b){ const x = B.grupo(b.sig); return b.sig !== sig && (g === '*' ? !!x : x === g) && (d == null || b.d === d); }) : [];
  };
  function redistribui(l, sig, deltas, so, r){
    // n > 0: o bloco b cede n minutos, e os colados depois dele sobem. n < 0: ele ganha. No mesmo dia, o ganho ocupa primeiro o
    // espaço que o bloco mexido deixou logo abaixo dele (x.livre): a fila sobe até b, e b cresce para cima
    const tira = function(b, n, x){
      r.troca[b.sig] = (r.troca[b.sig] || 0) - n;
      if(n > 0){ b.dur -= n; puxa(l, b, n, x && x.alvo); return; }
      const m = -n, fila = [];
      if(x && x.livre >= m){ let f = x.fim; noDia(l, b.d).some(function(y){ if(y === x.alvo || y.ini !== f) return false; fila.push(y); f += y.dur; return y === b; }); }
      if(fila.indexOf(b) >= 0){ fila.forEach(function(y){ y.ini -= m; }); b.dur += m; x.fim -= m; x.livre -= m; }
      else { b.dur += m; if(r.abrir.indexOf(b) < 0) r.abrir.push(b); }
    };
    const peso = function(s){ return soma(l.filter(function(b){ return b.sig === s; })); };
    let sobra = 0;
    Object.keys(deltas).forEach(function(d){
      let falta = deltas[d].n; const alvo = deltas[d].alvo, sinal = falta > 0 ? 1 : -1;
      const cand = function(){ return B.vizinhas(l, sig, +d).filter(function(b){ return sinal < 0 || b.dur - 5 >= PISO; }).sort(function(x, y){ return (alvo ? (y.ini > alvo.ini) - (x.ini > alvo.ini) : 0) || y.dur - x.dur; }); };
      let g = 0;
      while(falta !== 0 && g++ < 60){ const b = cand()[0]; if(!b) break; const n = sinal * Math.min(Math.abs(falta), PASSO, sinal > 0 ? b.dur - PISO : PASSO); tira(b, n, deltas[d]); falta -= n; }
      sobra += falta;
    });
    let g = 0; const sinal = sobra > 0 ? 1 : -1;
    while(sobra !== 0 && !so && g++ < 200){
      const b = B.vizinhas(l, sig).filter(function(x){ return sinal < 0 || x.dur - 5 >= PISO; }).sort(function(x, y){ return peso(y.sig) - peso(x.sig) || y.dur - x.dur; })[0];
      if(!b) break;
      const n = sinal * Math.min(Math.abs(sobra), PASSO, sinal > 0 ? b.dur - PISO : PASSO); tira(b, n, null); sobra -= n;
    }
    r.faltou = sobra;
  }
  // o bloco encolheu: os que vinham colados depois dele sobem (o que a pessoa mexeu fica onde ela pôs)
  function puxa(l, b, n, fixo){ let fim = b.ini + b.dur + n; noDia(l, b.d).some(function(x){ if(x === fixo && x.ini === fim) return true; if(x.ini === fim && x !== b){ fim = x.ini + x.dur; x.ini -= n; } return false; }); }

  // os blocos iguais ao mexido, noutros dias da semana (a mesma matéria, na mesma hora e com a mesma duração)
  B.iguais = function(l, b){ return b ? l.filter(function(x){ return x.id !== b.id && x.sig === b.sig && x.d !== b.d && x.ini === b.ini && x.dur === b.dur; }) : []; };

  // op = { tipo: 'mudar' | 'novo' | 'tirar', data, dataNova, id, antes, bloco: { sig, ini, dur }, vale: 'sempre' | 'dia' | 'iguais', manter, cima, quem }
  // o bloco novo pode repetir em vários dias da semana: dias = [1, 3, 5] (vazio = só o de dataNova)
  function mexe(l, op, r){
    const dn = M.D(op.dataNova || op.data).getDay(), alvos = [], deltas = {}, conta = function(d, n, b, fim, livre){ deltas[d] = { n: n, alvo: b, fim: fim, livre: livre || 0 }; };
    let alvo = l.find(function(b){ return b.id === op.id; });
    if(op.tipo === 'tirar'){
      const fora = op.vale === 'iguais' ? B.iguais(l, alvo).concat([alvo]) : [alvo];
      fora.filter(Boolean).forEach(function(b){ l.splice(l.indexOf(b), 1); conta(b.d, -b.dur, b, b.ini + b.dur, b.dur); });
    } else if(op.tipo === 'novo'){
      B.diasDoNovo(op).forEach(function(d, i){
        const b = { id: op.id + (i ? '-' + d : ''), d: d, sig: op.bloco.sig, ini: op.bloco.ini, dur: op.bloco.dur, quem: op.quem };
        if(B.grupo(b.sig) === 'L3' || b.sig === 'ING'){ b.fixo = true; b.idioma = true; }
        if(b.sig === 'REV'){ b.fixo = true; b.revisao = true; }
        l.push(b); alvos.push(b); conta(d, b.dur, b); if(!i) alvo = b;
      });
    } else if(alvo){
      const irmaos = op.vale === 'iguais' ? B.iguais(l, alvo) : [], di = op.bloco.ini - alvo.ini, dd = op.bloco.dur - alvo.dur;
      const livre = function(f, b){ return Math.max(0, f - b.ini - b.dur); };
      irmaos.forEach(function(b){ const f = b.ini + b.dur; b.ini += di; b.dur += dd; b.quem = op.quem; alvos.push(b); if(dd) conta(b.d, dd, b, f, livre(f, b)); });
      const f = alvo.ini + alvo.dur, aqui = alvo.d === dn;
      alvo.d = dn; alvo.ini = op.bloco.ini; alvo.dur = op.bloco.dur; alvo.quem = op.quem; alvos.push(alvo); if(dd) conta(dn, dd, alvo, f, aqui ? livre(f, alvo) : 0);
    }
    if(op.manter && Object.keys(deltas).some(function(d){ return deltas[d].n; })) redistribui(l, op.bloco ? op.bloco.sig : op.antes.sig, deltas, op.vale === 'dia', r);
    alvos.forEach(function(b){ abreEspaco(l, b, op.cima, r); });
    r.abrir.forEach(function(b){ abreEspaco(l, b, false, r); });
    if(op.tipo !== 'tirar' && alvo) r.fica = alvo.ini;
  }
  // os dias da semana do bloco novo, com o dia dele na frente
  B.diasDoNovo = function(op){ const dn = M.D(op.dataNova || op.data).getDay(), l = op.vale === 'dia' ? [] : op.dias || []; return l.length ? l.slice().sort(function(x, y){ return (y === dn) - (x === dn) || x - y; }) : [dn]; };
  // a revisão da semana é uma resposta da pessoa, e não da fase: o bloco posto, mudado ou tirado aqui vale também na revisão do
  // ciclo e nos ciclos seguintes (pedido 31). Quem não usa flashcards sempre tem a dela: tirar o bloco vale só para esta semana-modelo
  function guardaRevisao(a, g, final){
    if(!('rev0' in g)) g.rev0 = a.revisao || null;
    const dias = PE.ordemSemana(a).map(function(d){ const l = noDia(final, d).filter(function(b){ return b.sig === 'REV'; }); return l.length ? { d: d, min: soma(l), ini: l[0].ini } : null; }).filter(Boolean);
    if(dias.length) a.revisao = { on: true, dias: dias }; else if(a.flash !== 'nao') a.revisao = { on: false, dias: [] };
  }
  B.inicioSemana = function(a, k){ const d = M.D(k); return M.iso(M.soma(d, -((d.getDay() - PE.semIni(a) + 7) % 7))); };
  // aplica a mudança em a.blocos (e nas horas e na grade da pessoa, quando ela é para sempre). P = o plano de agora, só para ler
  B.aplicar = function(a, P, op){
    const g = paraMexer(a), r = { empurrados: [], abrir: [], troca: {}, faltou: 0, naoCabe: null, conflitos: [] }, dn = op.dataNova || op.data;
    const dows = [M.D(op.data).getDay(), M.D(dn).getDay()].filter(function(x, i, l){ return l.indexOf(x) === i; });
    let final;
    if(op.vale === 'dia'){
      const l = cop(B.doDia(a, P, op.data)); if(dn !== op.data) cop(B.doDia(a, P, dn)).forEach(function(b){ l.push(b); });
      mexe(l, op, r); final = l;
      [op.data, dn].forEach(function(k){ const d = M.D(k).getDay(); g.dias[k] = l.filter(function(b){ return b.d === d; }); });
    } else {
      const ch = B.semanaDe(P, op.data).sem.chave, v = g.semanas[ch] = g.semanas[ch] || [{ desde: '0000-00-00', blocos: B.deSem(B.semanaDe(P, op.data).sem, a) }];
      let desde = B.inicioSemana(a, op.data); if(desde < PE.HOJE) desde = PE.HOJE;
      let i = v.length - 1; while(i > 0 && v[i].desde > desde) i--;
      if(v[i].desde !== desde){ v.splice(i + 1, 0, { desde: desde, blocos: cop(v[i].blocos) }); i++; }
      for(let j = i; j < v.length; j++){ const q = j === i ? r : { empurrados: [], abrir: [], troca: {}, naoCabe: null }; mexe(v[j].blocos, op, q); if(q.naoCabe != null) r.naoCabe = q.naoCabe; }
      [op.data, dn].concat(op.tipo === 'novo' ? B.diasDoNovo(op).map(function(d){ return M.iso(M.soma(M.D(B.inicioSemana(a, op.data)), (d - PE.semIni(a) + 7) % 7)); }) : []).forEach(function(k){ delete g.dias[k]; });
      final = v[v.length - 1].blocos;
    }
    // o bloco que entrou no trabalho ou num compromisso
    const tocados = op.vale === 'dia' ? dows : [0, 1, 2, 3, 4, 5, 6];
    tocados.forEach(function(d){ B.trabalho(a, d).forEach(function(w){ noDia(final, d).forEach(function(b){ const de = Math.max(b.ini, w.ini), ate = Math.min(b.ini + b.dur, w.fim); if(ate > de) r.conflitos.push({ d: d, sig: b.sig, de: de, ate: ate, w: w }); }); }); });
    if(op.vale !== 'dia'){
      g.horas = [0, 1, 2, 3, 4, 5, 6].map(function(d){ return soma(noDia(final, d)); });
      a.grade = a.grade.map(function(gr, d){
        const bl = noDia(final, d), min = function(k, b){ const t = DIA0 + k * 30; return Math.max(0, Math.min(t + 30, b.ini + b.dur) - Math.max(t, b.ini)); };
        const g2 = gr.split('').map(function(c, k){ return bl.reduce(function(s, b){ return s + min(k, b); }, 0) >= 15 ? 'e' : c === 'e' ? '.' : c; });
        bl.forEach(function(b){ const k = Math.floor((b.ini - DIA0) / 30); if(!g2.some(function(c, q){ return c === 'e' && min(q, b); })) g2[k] = 'e'; });   // um bloco curtinho no meio de duas meias horas
        return g2.join('');
      });
      g.base = PE.baseBlocos(a);                   // a grade mudou por aqui, e não no formulário
      if((op.bloco || op.antes).sig === 'REV') guardaRevisao(a, g, final);
    }
    limpa(a, g); return r;
  };
  // na plataforma, o dia que passou está guardado com as horas dele: as exceções e as versões vencidas não servem mais
  function limpa(a, g){
    g.log = g.log.slice(-20); if(!a.reg) return;
    Object.keys(g.dias).forEach(function(k){ if(k < PE.HOJE) delete g.dias[k]; });
    Object.keys(g.semanas).forEach(function(c){ const v = g.semanas[c]; while(v.length > 1 && v[1].desde <= PE.HOJE) v.shift(); });
  }
  const copia = function(a){ return Object.assign({}, a, { blocos: a.blocos ? cop(a.blocos) : undefined, grade: a.grade.slice() }); };
  // o que muda com ela, sem gravar: as horas (na conta dos blocos) e as datas (o plano inteiro refeito pelo motor)
  B.efeito = function(a, op, semDatas){
    const P = PE.P, dia = op.vale === 'dia', k = op.data, dn = op.dataNova || k, uniq = [k, dn].filter(function(x, i, l){ return l.indexOf(x) === i; });
    const antes = dia ? [].concat.apply([], uniq.map(function(x){ return B.doDia(a, P, x); })) : B.doModelo(a, P, k);
    const b = copia(a), r = B.aplicar(b, P, op);
    const depois = dia ? [].concat.apply([], uniq.map(function(x){ return b.blocos.dias[x]; })) : B.doModelo(b, P, dn >= PE.HOJE && dn > k ? dn : k);
    const por = function(l){ const o = {}; l.forEach(function(x){ o[x.sig] = (o[x.sig] || 0) + x.dur; }); return o; };
    const e = { r: r, antes: antes, depois: depois, totA: soma(antes), totD: soma(depois), porA: por(antes), porD: por(depois) };
    const S = [0, 1, 2, 3, 4, 5, 6], jejum = function(l, s){ const ds = S.map(function(x){ return (PE.semIni(a) + x) % 7; }).map(function(x, i){ return l.some(function(y){ return y.sig === s && y.d === x; }) ? i : -1; }).filter(function(x){ return x >= 0; }); return ds.length ? M.maiorJejum(ds) : 7; };
    if(!dia) e.jejum = PE.IDIOMAS.filter(function(s){ return e.porA[s]; }).map(function(s){ return { sig: s, a: jejum(antes, s), d: jejum(depois, s) }; }).filter(function(x){ return x.d > 2 && x.d > x.a; });
    e.semBloco = dia ? [] : Object.keys(e.porA).filter(function(s){ return !e.porD[s] && B.grupo(s); });
    if(semDatas || r.naoCabe != null || e.semBloco.length) return e;
    const s = PE.simulaMudanca(a, { aplica: function(x){ B.aplicar(x, P, op); } }), t = trecho(P, k), t2 = trecho(s.P, k);
    e.cicloNome = t.nome; e.cicloA = t.final ? null : t.fim; e.cicloD = t2 && t2.nome === t.nome ? t2.fim : null; if(!e.cicloD) e.cicloA = null;
    e.fimA = P.fim; e.fimD = s.fimDepois;
    return e;
  };
  // a etapa do plano em que o dia está: o ciclo com a revisão dele, o estudo integrado, a revisão geral
  function trecho(P, k){
    const f = PE.faseDe(P, k), l = P.fases.filter(function(x){ return x.tipo !== 'retafinal' && (f.ciclo ? x.ciclo === f.ciclo : x === f); }), u = l[l.length - 1] || f;
    return { nome: (l[0] || f).nome.replace('Revisão · ', ''), ini: (l[0] || f).ini, fim: u.fim, final: f.tipo === 'final' || f.tipo === 'retafinal', ciclo: f.ciclo && f.tipo !== 'final' };
  }
  // os dias da semana por extenso, na ordem da semana da pessoa: "de segunda a sexta", "quarta e sábado"
  const porExtenso = function(ds){
    const or = PE.ordemSemana(PE.A()), l = or.filter(function(d){ return ds.indexOf(d) >= 0; }), seg = l.length > 2 && or.indexOf(l[l.length - 1]) - or.indexOf(l[0]) === l.length - 1;
    return l.length === 7 ? 'todos os dias' : seg ? 'de ' + SEMANA[l[0]] + ' a ' + SEMANA[l[l.length - 1]] : lista(l.map(function(d){ return SEMANA[d]; }));
  };
  B.frase = function(op){
    const d0 = M.D(op.data).getDay(), d1 = op.tipo === 'novo' ? B.diasDoNovo(op)[0] : M.D(op.dataNova || op.data).getDay(), q = op.vale === 'dia' ? 'só em ' + PE.dataCurta(op.data).slice(0, 5) : op.vale === 'iguais' ? 'nos dias iguais, toda semana' : 'toda semana';
    if(op.tipo === 'novo'){ const ds = B.diasDoNovo(op); return nome(op.bloco.sig) + ': bloco novo de ' + hm(op.bloco.dur) + ', ' + (op.vale === 'dia' ? q : ds.length > 1 ? porExtenso(ds) + ', toda semana' : (art(d1) === 'a' ? 'toda ' : 'todo ') + SEMANA[d1]) + ', às ' + rel(op.bloco.ini); }
    if(op.tipo === 'tirar') return nome(op.antes.sig) + ' de ' + SEMANA[d0] + ': bloco tirado, ' + q;
    const p = [];
    if(op.antes.dur !== op.bloco.dur) p.push('de ' + hm(op.antes.dur) + ' para ' + hm(op.bloco.dur));
    if(d0 !== d1) p.push('foi para ' + SEMANA[d1] + ', ' + rel(op.bloco.ini)); else if(op.antes.ini !== op.bloco.ini) p.push('das ' + rel(op.antes.ini) + ' para as ' + rel(op.bloco.ini));
    return nome(op.antes.sig) + ' de ' + SEMANA[d0] + ': ' + p.join(', ') + ', ' + q;
  };

  // ════════ a tela ════════
  const V = B.V = { a: null, sem0: null, dia: null, inteiro: false, celular: false, quem: 'aluno', rasc: null, aberto: false, pilha: [], efeito: null };
  const H = 22, PX = H / 30;
  const ICO = {
    volta: '<svg viewBox="0 0 24 24"><path d="M4 9h11a5 5 0 0 1 0 10H9"/><path d="M8 5 4 9l4 4"/></svg>',
    refaz: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/></svg>',
    pino: '<svg viewBox="0 0 24 24"><path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/></svg>'
  };
  // o primeiro dia que ainda se mexe: hoje ou, se o plano ainda não começou, o começo dele
  const deQuando = function(a){ return a.inicio > PE.HOJE ? a.inicio : PE.HOJE; };
  function prepara(a){
    const q = ST.aba === 'sala' ? 'diretora' : 'aluno';
    if(V.a !== a || V.quem !== q){ V.a = a; V.quem = q; V.sem0 = null; V.rasc = null; V.aberto = false; V.pilha = []; V.inteiro = false; }
    V.celular = window.innerWidth <= 640;
    if(!V.sem0 || V.dia < deQuando(a)){ V.dia = deQuando(a); V.sem0 = B.inicioSemana(a, V.dia); }
  }
  const mudou = function(a){ const b = PE.blocosDe(a); return !!(b && (b.horas || Object.keys(b.semanas).length || Object.keys(b.dias).length)); };
  // esta semana (do ciclo, da revisão) foi arrumada à mão? E a última mudança que ficou valendo, com quem e quando
  B.mexida = function(a, s){ const b = PE.blocosDe(a); return !!(b && s && b.semanas[s.sem.chave]); };
  B.ultima = function(a){ return ((a.blocos || {}).log || []).filter(function(x){ return !x.dia; }).slice(-1)[0] || null; };
  // o que a tela mostra: a semana como está ou, com uma mudança por confirmar, como ela fica
  const mostra = function(a){ if(!V.rasc) return a; const b = copia(a); B.aplicar(b, PE.P, V.rasc); return b; };
  // o dia que não se mexe mostra o que está no plano dele: o que passou, a folga, o dia do simulado
  const preso = function(a, k){ const d = PE.diaDe(k); return k < deQuando(a) || k > PE.P.fim || !!(d && (d.folga || d.evento)); };
  const naTela = function(a, x, k){ const d = PE.diaDe(k); return preso(a, k) ? d ? deDia(a, d, M.D(k).getDay(), d.sessoes.filter(function(s){ return !s.extra; })) : [] : B.doDia(x, PE.P, k).slice().sort(function(p, q){ return p.ini - q.ini; }); };
  const datas = function(a, todas){ const o = []; for(let i = 0; i < 7; i++) o.push(M.iso(M.soma(M.D(V.sem0), i))); return V.celular && !todas ? o.filter(function(k){ return k === V.dia; }) : o; };
  function janela(a){
    if(arr && arr.J) return arr.J;                 // com o mouse apertado, a janela de horas não anda
    if(V.inteiro) return [0, PE.SLOTS];
    let i0 = PE.SLOTS, i1 = 0;
    a.grade.forEach(function(g){ const f = g.search(/[ew]/); if(f < 0) return; i0 = Math.min(i0, f); i1 = Math.max(i1, g.lastIndexOf('e') + 1, g.lastIndexOf('w') + 1); });
    datas(a, true).forEach(function(k){ naTela(a, a, k).forEach(function(b){ i0 = Math.min(i0, Math.floor((b.ini - DIA0) / 30)); i1 = Math.max(i1, Math.ceil((b.ini + b.dur - DIA0) / 30)); }); });
    const ras = V.rasc && V.rasc.bloco; if(ras){ i0 = Math.min(i0, Math.floor((ras.ini - DIA0) / 30)); i1 = Math.max(i1, Math.ceil((ras.ini + ras.dur - DIA0) / 30)); }
    if(i1 <= i0) return [PE.MADRUGADA + 4, PE.MADRUGADA + 30];
    i0 = Math.max(i0 < PE.MADRUGADA ? 0 : PE.MADRUGADA, i0 - 2); i1 = Math.min(PE.SLOTS, i1 + 6); return [i0 - i0 % 2, i1 + i1 % 2];
  }
  function colunas(a){
    const x = mostra(a), J = janela(a), i0 = J[0], i1 = J[1], op = V.rasc, exs = guardado(a).dias;
    return datas(a).map(function(k){
      const d = M.D(k).getDay(), passou = preso(a, k), dia = PE.diaDe(k), fg = dia && dia.folga, ev = dia && dia.evento, bl = naTela(a, x, k), exc = !!exs[k];
      let h = '<div class="hd' + (k === PE.HOJE ? ' pe-bl-hoje' : '') + '">' + PE.DIAS[d] + ' ' + M.D(k).getDate() + '<b>' + (fg ? esc(fg.nome) : ev ? esc(ev.txt) : bl.length ? hm(soma(bl)) : 'livre') + '</b></div>';
      let c = '<div class="col pe-bl-col' + (passou ? ' passou' + (k >= PE.HOJE ? ' vem' : '') : '') + '" data-k="' + k + '" style="height:' + (i1 - i0) * H + 'px">';
      for(let i = i0; i < i1; i++) c += '<div class="lin' + (i % 2 ? '' : ' h') + '" style="height:' + H + 'px;box-sizing:border-box"></div>';
      B.trabalho({ grade: a.grade }, d).forEach(function(w){ const t = Math.max(w.ini, DIA0 + i0 * 30), f = Math.min(w.fim, DIA0 + i1 * 30); if(f > t) c += '<div class="pe-blk w" style="top:' + ((t - DIA0 - i0 * 30) * PX + 1) + 'px;height:' + ((f - t) * PX - 2) + 'px"><b>Trabalho</b></div>'; });
      bl.forEach(function(b){
        const top = (b.ini - DIA0 - i0 * 30) * PX, alt = Math.max(9, b.dur * PX - 2), curto = alt < 19, ras = op && (op.id === b.id || op.tipo === 'novo' && b.id.indexOf(op.id + '-') === 0) && (op.vale !== 'dia' || k === (op.dataNova || op.data)), so = exc && b.quem && !passou;
        const tit = nome(b.sig) + ' · ' + rel(b.ini) + ' a ' + rel(b.ini + b.dur) + ' (' + hm(b.dur) + ')' + (b.quem ? b.quem === 'diretora' ? '. Ajustado pela diretora pedagógica' : '. Bloco que você mudou' : '') + (so ? ', só neste dia' : '');
        c += '<div class="pe-blk pe-bl' + (b.sig === 'REV' ? ' rev' : '') + (curto ? ' curto' : '') + (ras ? ' ras' : '') + (so ? ' so' : '') + '" data-id="' + esc(b.id) + '" data-k="' + k + '"' + (passou ? '' : ' tabindex="0" role="button"') + ' style="--c:' + (PE.COR[b.sig] || '#888') + ';top:' + (top + 1) + 'px;height:' + alt + 'px" title="' + esc(tit) + '">' +
          (passou ? '' : '<i class="pe-alca c"></i>') + '<b><span class="pe-bl-lg">' + esc(CURTO[b.sig] || nome(b.sig)) + '</span><span class="pe-bl-sg">' + esc(SIGLA[b.sig] || b.sig) + '</span></b>' + (alt > 33 ? '<span>' + (alt > 43 || V.celular ? '<span class="pe-bl-hr">' + rel(b.ini) + ' – ' + rel(b.ini + b.dur) + ' · </span>' : '') + hm(b.dur) + '</span>' : '') +
          (b.quem && !ras ? '<em class="pe-bl-pino' + (b.quem === 'diretora' ? ' dir' : '') + '">' + ICO.pino + '</em>' : '') + (passou ? '' : '<i class="pe-alca b"></i>') + '</div>';
      });
      return { h: h, c: c + '</div>' };
    });
  }
  function gradeHtml(a){
    const J = janela(a), C = colunas(a); let hr = '<div>';
    for(let i = J[0]; i < J[1]; i++) hr += '<div class="hr" style="height:' + H + 'px;box-sizing:border-box;' + (i % 2 ? 'border-top-color:transparent' : '') + '">' + (i % 2 ? '' : PE.hora(i)) + '</div>';
    return '<div class="pe-bl-vao"><div class="pe-semana pe-bl-sem' + (V.celular ? ' um' : '') + '" id="blGrade"><div class="hd"></div>' + C.map(function(x){ return x.h; }).join('') + hr + '</div>' + C.map(function(x){ return x.c; }).join('') + '</div></div>';
  }
  const dm = function(k){ return M.D(k).getDate() + ' de ' + PE.MESES[M.D(k).getMonth()]; };
  const comMouse = function(){ return !(window.matchMedia && window.matchMedia('(pointer:coarse)').matches); };
  // a última semana do plano em que se anda com as setas: até o fim da fase de agora
  const ultimaSem = function(a){ const f = PE.faseDe(PE.P, deQuando(a)); return B.inicioSemana(a, f.fim); };
  // o recado de quem mexeu, por 30 dias: o aluno vê o que a diretora mudou; a diretora, o que o aluno mudou
  function recado(a){
    const dir = V.quem === 'diretora', de = M.iso(M.soma(M.D(PE.HOJE), -30)), l = ((a.blocos || {}).log || []).filter(function(x){ return x.em >= de && (x.quem === 'diretora') !== dir; });
    return l.length ? '<div class="pe-aviso pe-bl-nov"><div><b>' + (dir ? esc(a.nome.split(' ')[0]) + ' mudou a semana' : 'A diretora pedagógica ajustou a sua semana') + '</b>' + l.slice(-4).reverse().map(function(x){ return '<p>' + esc(PE.dataCurta(x.em).slice(0, 5)) + ' · ' + esc(x.txt) + '.' + (x.nota ? ' <i>“' + esc(x.nota) + '”</i>' : '') + '</p>'; }).join('') + '</div></div>' : '';
  }
  // a semana inteira: os recados, as setas, os dias e a barra da mudança por confirmar. O título da seção é de cada tela
  B.html = function(){
    const a = PE.A(); prepara(a);
    const fimS = M.iso(M.soma(M.D(V.sem0), 6)), s0 = B.inicioSemana(a, deQuando(a)), coarse = V.celular || !comMouse();
    let h = recado(a);
    h += '<div class="pe-cal-h pe-bl-h"><button class="rt-nav-btn" data-acao="blSem" data-v="-1" type="button" aria-label="semana anterior"' + (V.sem0 <= s0 ? ' disabled' : '') + '>&#8249;</button><b>' + dm(V.sem0) + ' a ' + dm(fimS) + '</b>' +
      '<button class="rt-nav-btn" data-acao="blSem" data-v="1" type="button" aria-label="semana seguinte"' + (V.sem0 >= ultimaSem(a) ? ' disabled' : '') + '>&#8250;</button>' + (V.sem0 !== s0 ? '<a class="pe-link" data-acao="blHoje">' + (a.inicio > PE.HOJE ? 'voltar para a primeira semana' : 'voltar para esta semana') + '</a>' : '') +
      '<span class="pe-bl-acts"><button class="btn-primary pe-sm" data-acao="blNovo" type="button">Novo bloco</button><button class="icon-btn" data-acao="blDesfaz" type="button"' + (V.pilha.length ? '' : ' disabled') + '>' + ICO.volta + 'Desfazer</button><button class="icon-btn" data-acao="blOriginal" type="button"' + (mudou(a) ? '' : ' disabled') + '>' + ICO.refaz + 'Voltar à semana que o plano montou</button></span></div>';
    if(V.celular) h += '<div class="seg pe-seg-dias pe-bl-dias">' + [0, 1, 2, 3, 4, 5, 6].map(function(i){ const k = M.iso(M.soma(M.D(V.sem0), i)); return '<button type="button" class="seg-btn' + (k === V.dia ? ' is-active' : '') + '" data-acao="blDia" data-v="' + k + '">' + PE.DIAS[M.D(k).getDay()] + '</button>'; }).join('') + '</div>';
    h += '<div id="blCaixa">' + gradeHtml(a) + '</div>';
    if(V.rasc && !V.aberto) h += '<div class="pe-bl-barra"><span><b>Mudança por confirmar.</b> ' + esc(B.frase(V.rasc)) + '</span><button class="btn-primary pe-sm" data-acao="blRever" type="button">Rever e salvar</button><button class="btn-ghost pe-sm" data-acao="blDescarta" type="button">Descartar</button></div>';
    h += '<p class="pe-mini" style="margin-top:.7rem">' + (coarse ? 'Toque num bloco para mudar a hora ou a duração; toque numa hora vazia para criar um.' : 'Puxe a borda de um bloco para mudar a duração, arraste para mudar a hora ou o dia, clique numa hora vazia para criar um.') + ' Nada muda antes de você confirmar. <a class="pe-link" data-acao="blInteiro" role="button" tabindex="0">' + (V.inteiro ? 'mostrar só ' + (V.quem === 'diretora' ? 'o dia do aluno' : 'o meu dia') : 'mostrar as 24 horas do dia') + '</a></p>';
    return h;
  };
  const redesenha = function(){ const c = document.getElementById('blCaixa'); if(c) c.innerHTML = gradeHtml(PE.A()); };
  const tudo = function(){ const y = window.scrollY; PE.render(); window.scrollTo(0, y); };

  PE.ACOES.blSem = function(b){ const n = +b.dataset.v * 7; V.sem0 = M.iso(M.soma(M.D(V.sem0), n)); V.dia = M.iso(M.soma(M.D(V.dia), n)); const k = deQuando(PE.A()); if(V.dia < k) V.dia = k; V.rasc = null; tudo(); };
  PE.ACOES.blHoje = function(){ V.sem0 = null; V.rasc = null; tudo(); };
  PE.ACOES.blDia = function(b){ V.dia = b.dataset.v; tudo(); };
  PE.ACOES.blInteiro = function(){ V.inteiro = !V.inteiro; tudo(); };
  // ── guardar: o aluno salva como tudo no plano dele; a diretora grava na Sala (PE.gravaSala, sala.js) ──
  const foto = function(a){ return JSON.stringify({ b: a.blocos || null, g: a.grade, m: a.mudancas || [], r: a.revisao || null }); };
  const semDesenho = function(f){ const r = PE.render; PE.render = function(){}; try { return f(); } finally { PE.render = r; } };
  const daSemana = function(a){ return (a.mudancas || []).find(function(x){ return x.em === PE.HOJE && x.tipo === 'semana'; }); };
  // a troca vale de hoje em diante e, com o plano andando, deixa uma marca só por dia no Cronograma (menos a de um dia só)
  function poe(a, f, txt, soUmDia){
    V.pilha.push(foto(a)); const ja = daSemana(a), m0 = a.mudancas;
    semDesenho(function(){ PE.mudarPlano(a, { tipo: 'semana', txt: txt, aplica: f }); });
    if(soUmDia) a.mudancas = m0; else { const x = daSemana(a); if(x && ja && x !== ja) x.fimAntes = ja.fimAntes; }
  }
  function grava(msg){
    const a = PE.A(), y = window.scrollY, fica = function(){ window.scrollTo(0, y); };
    V.rasc = null; V.aberto = false;
    if(V.quem !== 'diretora'){ tudo(); PE.gravaDepois(); PE.toast(window.PlanoDados.ctx.soLer ? 'Aqui é só para ver: nada fica gravado.' : msg); return; }
    const p = V.pilha;
    PE.gravaSala(Object.assign({ blocos: a.blocos || null, grade: a.grade, mudanca_semana: daSemana(a) || null }, a.revisao === undefined ? {} : { respostas: { revisao: a.revisao } })).then(function(ok){ if(ok){ V.pilha = p; PE.render(); fica(); PE.toast(msg); } });
    fica();
  }
  PE.ACOES.blDesfaz = function(){
    const a = PE.A(); if(!V.pilha.length || ocupada()) return;
    const x = JSON.parse(V.pilha.pop()); if(x.b) a.blocos = x.b; else delete a.blocos; a.grade = x.g; a.mudancas = x.m; a.revisao = x.r;
    PE.limpaCache(); PE.recalcular(null, true); grava('Desfeito. A semana voltou a ser a de antes.');
  };
  // volta à semana do motor, nas horas que a pessoa tinha pintado (o trabalho fica como está hoje)
  PE.ACOES.blOriginal = function(){
    const a = PE.A(), b = PE.blocosDe(a); if(!b || ocupada()) return;
    const g0 = b.grade0 || a.grade, fr = 'a semana voltou a ser a que o plano montou';
    poe(a, function(x){
      x.grade = x.grade.map(function(g, d){ return g.split('').map(function(c, k){ const o = (g0[d] || '')[k] || '.'; return o === 'e' ? 'e' : c === 'e' ? o : c; }).join(''); });
      if('rev0' in b) x.revisao = b.rev0;
      x.blocos = { semanas: {}, dias: {}, horas: null, base: PE.baseBlocos(x), grade0: x.grade.slice(), log: b.log.concat([anota({ txt: maiusc(fr) })]).slice(-20) };
    }, fr);
    grava('A semana voltou a ser a que o plano montou. Se não era isso, use Desfazer.');
  };
  const anota = function(x){ return Object.assign({ em: PE.HOJE, h: Date.now(), quem: V.quem }, x); };
  const ocupada = function(){ return V.quem === 'diretora' && PE.salaGravando && PE.salaGravando(); };

  // ── puxar, arrastar e criar com o mouse ──
  let arr = null, ponteiro = '';
  const emPasso = function(m){ return Math.round(m / PASSO) * PASSO; }, lim = function(x, a, b){ return Math.max(a, Math.min(b, x)); };
  function minutoEm(col, y){ const J = janela(PE.A()), r = col.getBoundingClientRect(); return DIA0 + J[0] * 30 + (y - r.top) / PX; }
  const livre = function(col){ return !!col && !col.classList.contains('passou') && !ocupada(); };
  // a semana que se mexe é a de uma fase: o bloco não passa para um dia em que já vale a semana da fase seguinte
  const mesma = function(k, q){ return B.semanaDe(PE.P, k).sem.chave === B.semanaDe(PE.P, q).sem.chave; };
  function colunaEm(x, y){ const c = Array.from(document.querySelectorAll('#blGrade .pe-bl-col')); return c.find(function(e){ const r = e.getBoundingClientRect(); return x >= r.left && x < r.right; }) || null; }
  const acha = function(k, id){ const a = PE.A(), l = V.rasc ? B.doDia(mostra(a), PE.P, k) : B.doDia(a, PE.P, k); return l.find(function(b){ return b.id === id; }); };
  // a mudança em curso. Puxar de novo um bloco que ainda não foi salvo continua a mesma mudança, com o mesmo "antes"
  function comeca(k, id){
    const b = acha(k, id); if(!b) return null;
    if(V.rasc && (V.rasc.id === id || V.rasc.tipo === 'novo' && id.indexOf(V.rasc.id + '-') === 0) && V.rasc.tipo !== 'tirar') return V.rasc;
    const o = B.doDia(PE.A(), PE.P, k).find(function(x){ return x.id === id; }); if(!o) return null;
    return { tipo: 'mudar', data: k, dataNova: k, id: id, antes: cop(o), bloco: { sig: o.sig, ini: o.ini, dur: o.dur }, vale: 'sempre', manter: false, quem: V.quem, nota: '' };
  }
  PE.OUVE.pointerdown = function(ev){
    ponteiro = ev.pointerType;
    if(ev.button || ponteiro !== 'mouse' || !ev.target.closest) return;
    const col = ev.target.closest('#blGrade .pe-bl-col'); if(!livre(col)) return;
    const el = ev.target.closest('.pe-bl'), k = col.dataset.k, J = janela(PE.A());
    if(el){
      const op = comeca(k, el.dataset.id); if(!op) return;
      const alca = ev.target.classList.contains('pe-alca') ? ev.target.classList.contains('c') ? 'c' : 'b' : null;
      arr = { modo: alca || 'm', op: cop(op), m0: minutoEm(col, ev.clientY), b0: cop(op.bloco), k0: op.dataNova || op.data, J: J, x: ev.clientX, y: ev.clientY, mexeu: false, ras0: V.rasc };
    } else {
      const m = Math.floor(minutoEm(col, ev.clientY) / 30) * 30;
      arr = { modo: 'n', k: k, ini: m, J: J, x: ev.clientX, y: ev.clientY, mexeu: false, ras0: V.rasc };
    }
    ev.preventDefault();
  };
  PE.OUVE.pointermove = function(ev){
    if(!arr) return;
    if(!arr.mexeu && Math.abs(ev.clientX - arr.x) + Math.abs(ev.clientY - arr.y) < 4) return;
    arr.mexeu = true; document.body.classList.add(arr.modo === 'm' ? 'pe-bl-move' : 'pe-bl-puxa');
    const col0 = arr.modo === 'm' ? colunaEm(ev.clientX, ev.clientY) : document.querySelector('#blGrade .pe-bl-col[data-k="' + (arr.modo === 'n' ? arr.k : arr.k0) + '"]'); if(!col0) return;
    const m = minutoEm(col0, ev.clientY);
    let op;
    if(arr.modo === 'n') op = novo(arr.k, arr.ini, lim(emPasso(m) - arr.ini, 30, DIA1 - arr.ini));
    else {
      op = Object.assign({}, arr.op, { bloco: Object.assign({}, arr.b0), cima: arr.modo === 'c' });
      const fim = arr.b0.ini + arr.b0.dur;
      if(arr.modo === 'b') op.bloco.dur = lim(emPasso(fim + m - arr.m0), arr.b0.ini + MINBL, DIA1) - arr.b0.ini;
      else if(arr.modo === 'c'){ op.bloco.ini = lim(emPasso(arr.b0.ini + m - arr.m0), DIA0, fim - MINBL); op.bloco.dur = fim - op.bloco.ini; }
      else { if(!(op.dias || []).length && livre(col0) && mesma(op.data, col0.dataset.k)) op.dataNova = col0.dataset.k; op.bloco.ini = Math.abs(m - arr.m0) < 8 ? arr.b0.ini : lim(emPasso(arr.b0.ini + m - arr.m0), DIA0, DIA1 - arr.b0.dur); }
    }
    const s = JSON.stringify([op.dataNova, op.bloco]); if(s === arr.ult) return; arr.ult = s;
    V.rasc = Object.assign(op, { vale: 'dia', manter: false }); redesenha(); dica(ev, op);
  };
  PE.OUVE.pointerup = function(){
    if(!arr) return; const x = arr; arr = null; document.body.classList.remove('pe-bl-move', 'pe-bl-puxa'); dica(null);
    if(!x.mexeu){
      if(x.modo === 'n'){ V.rasc = novo(x.k, x.ini, 60); return abreJanela(); }
      V.rasc = Object.assign(x.op, { vale: x.ras0 ? x.op.vale : 'sempre' }); return abreJanela();
    }
    const op = V.rasc; if(!op) return;
    op.vale = 'sempre'; if(op.tipo === 'novo') op.tempoMeu = true;   // quem puxou escolheu o tempo
    if(op.tipo === 'mudar' && op.data === op.dataNova && op.bloco.ini === op.antes.ini && op.bloco.dur === op.antes.dur){ V.rasc = null; return tudo(); }
    abreJanela();
  };
  PE.OUVE.pointercancel = function(){ if(!arr) return; V.rasc = arr.ras0; arr = null; document.body.classList.remove('pe-bl-move', 'pe-bl-puxa'); dica(null); tudo(); };
  // no celular e no tablet (e no teclado): tocar abre a janela
  PE.OUVE.toque = function(ev){
    if(!ev.target.closest || !ponteiro || ponteiro === 'mouse') return;
    const col = ev.target.closest('#blGrade .pe-bl-col'); if(!livre(col)) return;
    const el = ev.target.closest('.pe-bl');
    V.rasc = el ? comeca(col.dataset.k, el.dataset.id) : novo(col.dataset.k, Math.floor(minutoEm(col, ev.clientY) / 30) * 30, 60); if(V.rasc) abreJanela();
  };
  PE.OUVE.tecla = function(ev){
    // Esc fecha a janela e guarda a mudança por confirmar (nada se perde sem a pessoa pedir)
    if(ev.key === 'Escape'){ if(arr){ PE.OUVE.pointercancel(); return true; } if(V.aberto){ PE.ACOES.blContinua(); return true; } return false; }
    const el = ev.target.closest && ev.target.closest('#blGrade .pe-bl'); if(!el || (ev.key !== 'Enter' && ev.key !== ' ')) return false;
    const col = el.closest('.pe-bl-col'); if(!livre(col)) return false;
    ev.preventDefault(); V.rasc = comeca(col.dataset.k, el.dataset.id); if(V.rasc) abreJanela(); return true;
  };
  function novo(k, ini, dur){
    const a = PE.A(), bl = B.doDia(a, PE.P, k).slice().sort(function(x, y){ return x.ini - y.ini; }), w = B.trabalho(a, M.D(k).getDay()).map(function(x){ return { ini: x.ini }; }), prox = bl.concat(w).filter(function(b){ return b.ini > ini; }).sort(function(x, y){ return x.ini - y.ini; })[0];
    if(prox && dur === 60) dur = Math.max(MINBL, Math.min(60, prox.ini - ini));
    const sg = B.opcoesSig(a, k);
    return { tipo: 'novo', data: k, dataNova: k, id: 'n' + Date.now().toString(36), antes: null, bloco: { sig: sg[0] || 'HB', ini: ini, dur: Math.min(dur, DIA1 - ini) }, vale: 'sempre', manter: false, quem: V.quem, nota: '', dur0: dur };
  }
  function dica(ev, op){
    let e = document.getElementById('blDica');
    if(!ev){ if(e) e.remove(); return; }
    if(!e){ e = document.createElement('div'); e.id = 'blDica'; e.className = 'pe-bl-dica pe-flutua'; document.body.appendChild(e); }
    const d = op.antes ? op.bloco.dur - op.antes.dur : 0;
    e.innerHTML = '<b>' + esc(nome(op.bloco.sig)) + '</b>' + rel(op.bloco.ini) + ' – ' + rel(op.bloco.ini + op.bloco.dur) + ' · ' + hm(op.bloco.dur) + (d ? ' <i>(' + (d > 0 ? '+' : '−') + hm(Math.abs(d)) + ')</i>' : '');
    e.style.left = Math.min(window.innerWidth - 210, ev.clientX + 16) + 'px'; e.style.top = (ev.clientY + 14) + 'px';
  }

  // ── a janela de confirmação ──
  let conta = 0;
  function abreJanela(){ V.aberto = true; V.efeito = null; tudo(); desenhaJanela(true); calcula(); }
  function calcula(){
    const vez = ++conta, a = PE.A(), op = V.rasc; V.efeito = op.tipo === 'mudar' && igual(op) ? null : B.efeito(a, op, true);
    if(V.efeito && V.efeito.r.fica != null && V.efeito.r.naoCabe == null) op.bloco.ini = V.efeito.r.fica;
    desenhaJanela();
    if(!V.efeito || V.efeito.r.naoCabe != null || V.efeito.semBloco.length) return;
    setTimeout(function(){ if(vez !== conta || !V.rasc) return; V.efeito = B.efeito(a, op); desenhaJanela(); }, 30);
  }
  const igual = function(op){ return op.data === op.dataNova && op.bloco.ini === op.antes.ini && op.bloco.dur === op.antes.dur; };
  const refresca = function(){ redesenha(); calcula(); };
  const quando = function(op){
    const a = PE.A(), d = M.D(op.data).getDay(), l = B.iguais(B.doModelo(a, PE.P, op.data), op.antes), mesmoDia = op.data === op.dataNova, d1 = M.D(op.dataNova).getDay();
    const toda = (art(d1) === 'a' ? 'Toda ' : 'Todo ') + SEMANA[d1];
    const out = [['sempre', toda, 'daqui para a frente' + (V.sem0 > PE.HOJE ? ', a partir desta semana' : '')], ['dia', 'Só ' + (art(d1) === 'a' ? 'nesta ' : 'neste ') + SEMANA[d1] + ', ' + PE.dataCurta(op.dataNova).slice(0, 5), 'a semana padrão não muda']];
    if(op.tipo !== 'novo' && mesmoDia && l.length) {
      const or = PE.ordemSemana(a), ds = or.filter(function(x){ return x === d || l.some(function(b){ return b.d === x; }); }), seg = ds.length > 2 && or.indexOf(ds[ds.length - 1]) - or.indexOf(ds[0]) === ds.length - 1;
      out.push(['iguais', seg ? 'De ' + SEMANA[ds[0]] + ' a ' + SEMANA[ds[ds.length - 1]] : maiusc(lista(ds.map(function(x){ return SEMANA[x]; }))), 'os ' + ds.length + ' blocos iguais, toda semana']);
    }
    return out;
  };
  const maiusc = function(t){ return t.charAt(0).toUpperCase() + t.slice(1); };
  function desenhaJanela(nova){
    const a = PE.A(), op = V.rasc, e = V.efeito, b = op.bloco, an = op.antes, ti = op.tipo === 'novo' ? 'Novo bloco' : op.tipo === 'tirar' ? 'Tirar o bloco de ' + nome(an.sig) : nome(an.sig), sig = op.tipo === 'tirar' ? an.sig : b.sig, dSem = function(k){ return maiusc(SEMANA[M.D(k).getDay()]); };
    let h = '<div class="pe-bl-jan" style="--c:' + (PE.COR[sig] || '#888') + '">';
    if(op.tipo === 'novo') h += oQueE(a, op);
    // o antes e o depois
    const lin = function(c, x, k){ return '<div class="' + c + '"><span>' + dSem(k) + '</span><span>' + rel(x.ini) + ' – ' + rel(x.ini + x.dur) + '</span><b>' + hm(x.dur) + '</b></div>'; };
    const muda = op.tipo === 'novo' || op.tipo === 'tirar' || !igual(op);
    if(op.tipo === 'novo') h += horaHtml(a, op, dSem) + repeteHtml(a, op);
    else h += '<div class="pe-bl-ad">' + (an && muda ? lin('antes', an, op.data) : '') + (op.tipo === 'tirar' ? '' : lin('depois', b, op.dataNova)) + '</div>';
    if(op.tipo === 'mudar') h += '<div class="pe-bl-ctl"><div><span class="pe-rot">Duração</span><div class="pe-bl-st"><button type="button" class="btn-ghost pe-sm" data-acao="blDur" data-v="-15" aria-label="15 minutos a menos"' + (b.dur <= MINBL ? ' disabled' : '') + '>− 15 min</button><button type="button" class="btn-ghost pe-sm" data-acao="blDur" data-v="15" aria-label="15 minutos a mais">+ 15 min</button></div></div>' +
      '<div><span class="pe-rot">Começo</span><div class="pe-bl-st"><button type="button" class="btn-ghost pe-sm" data-acao="blIni" data-v="-15">Mais cedo</button><button type="button" class="btn-ghost pe-sm" data-acao="blIni" data-v="15">Mais tarde</button></div></div>' +
      '<div><span class="pe-rot">Dia</span><select class="pe-in" data-muda="blDiaNovo" aria-label="Dia da semana">' + [0, 1, 2, 3, 4, 5, 6].map(function(i){ const k = M.iso(M.soma(M.D(V.sem0), i)); return k !== op.data && (preso(a, k) || !mesma(op.data, k)) ? '' : '<option value="' + k + '"' + (k === op.dataNova ? ' selected' : '') + '>' + dSem(k) + '</option>'; }).join('') + '</select></div></div>';
    if(!muda) return fim(h + '<p class="pe-mini">Mude a duração, o começo ou o dia. Antes de salvar, a janela mostra o que muda no plano.</p>', false);
    if(sig === 'REV' && op.tipo === 'mudar') h += recomendaHtml(a, op);
    if(op.tipo !== 'novo') h += '<div class="pe-campo"><span class="pe-rot">Vale para</span><div class="pe-ops pe-bl-vale">' + quando(op).map(function(x){ return '<button type="button" class="pe-op' + (op.vale === x[0] ? ' on' : '') + '" data-acao="blVale" data-v="' + x[0] + '" aria-pressed="' + (op.vale === x[0]) + '">' + esc(x[1]) + '<small>' + esc(x[2]) + '</small></button>'; }).join('') + '</div></div>';
    if(op.vale !== 'dia') h += sig === 'REV' ? revVale(a, op) : ateQuando(op.data);
    // a caixa: só aparece quando o tempo muda e há com quem trocar
    const base = op.vale === 'dia' ? B.doDia(a, PE.P, op.dataNova) : B.doModelo(a, PE.P, op.data), viz = B.vizinhas(base, sig, op.vale === 'dia' ? M.D(op.dataNova).getDay() : null), delta = op.tipo === 'novo' ? b.dur : op.tipo === 'tirar' ? -an.dur : b.dur - an.dur;
    const vezes = op.tipo === 'novo' ? B.diasDoNovo(op).length : op.vale === 'iguais' ? B.iguais(B.doModelo(a, PE.P, op.data), an).length + 1 : 1, dt = hm(Math.abs(delta) * vezes), G = B.grupo(sig), outras = viz.map(function(x){ return x.sig; }).filter(function(x, i, l){ return l.indexOf(x) === i; });
    if(delta && viz.length) h += '<label class="pe-caixa pe-bl-cx"><input type="checkbox" data-muda="blManter"' + (op.manter ? ' checked' : '') + '><span>Manter o tempo disponível e só redistribuir<span class="pe-mini">' +
      'Marcada: o tempo (' + dt + ') ' + (delta > 0 ? 'sai de ' : 'vai para ') + esc(lista(outras.map(nome))) + ', e ' + (op.vale === 'dia' ? 'o dia' : 'a semana') + ' continua com as mesmas horas. Desmarcada: ' + (V.quem === 'diretora' ? 'o aluno' : 'você') + ' passa a estudar ' + dt + (delta > 0 ? ' a mais' : ' a menos') + (op.vale === 'dia' ? ' nesse dia' : ' por semana') + '.</span></span></label>';
    else if(delta && G) h += '<p class="pe-mini">' + (op.vale === 'dia' ? 'Neste dia não há outra matéria do mesmo grupo para trocar tempo: só ' + esc(nome(sig)) + ' muda.' : G === 'L3' ? esc(nome(sig)) + ' é o único 3º idioma do seu plano: só ele muda, e nada sai das outras matérias.' : 'Nesta semana não há outra matéria do mesmo grupo para trocar tempo: só ' + esc(nome(sig)) + ' muda.') + '</p>';
    h += '<div class="pe-bl-ef"><span class="pe-rot">O que muda</span>' + efeitoHtml(a, op, e) + '</div>';
    if(V.quem === 'diretora') h += '<div class="pe-campo"><label class="pe-rot" for="blNota">Nota para o aluno</label><textarea class="pe-in" id="blNota" maxlength="600" data-escreve="blNota" rows="2" style="min-height:64px" placeholder="Por que você mudou (aparece no plano dele)">' + esc(op.nota || '') + '</textarea></div>';
    return fim(h, !e || e.r.naoCabe != null || e.semBloco.length > 0);
    function fim(x, trava){
      x += '<div class="pe-acts pe-bl-pe">' + (muda ? '<button type="button" class="btn-primary pe-sm" data-acao="blSalva"' + (trava ? ' disabled' : '') + '>Salvar</button>' : '') + '<button type="button" class="btn-ghost pe-sm" data-acao="blContinua">' + (muda ? 'Continuar editando' : 'Fechar') + '</button>' + (muda ? '<button type="button" class="btn-ghost pe-sm" data-acao="blDescarta">Descartar</button>' : '') + (op.tipo === 'mudar' ? '<a class="pe-link pe-bl-tira" data-acao="blTira" role="button" tabindex="0">tirar este bloco</a>' : '') + '</div></div>';
      const c = !nova && document.querySelector('#peModal.active .modal-body');
      if(c){ const tx = document.activeElement && document.activeElement.id === 'blNota'; if(!tx) { const y = c.scrollTop; c.innerHTML = x; c.scrollTop = y; } const t = document.querySelector('#peModal .modal-header h2'); if(t) t.textContent = ti; }
      else PE.modal([V.quem === 'diretora' ? 'A semana de ' + a.nome.split(' ')[0] : 'A sua semana', ti], x);
    }
  }
  // ── o bloco novo (pedido 31): o que é, a hora, se repete ──
  function oQueE(a, op){
    const s0 = op.bloco.sig;
    return '<div class="pe-campo"><span class="pe-rot">O que é</span><div class="pe-ops">' + ['REV'].concat(B.opcoesSig(a, op.data)).map(function(s){ return '<button type="button" class="pe-op' + (s === s0 ? ' on' : '') + '" data-acao="blSig" data-v="' + s + '" aria-pressed="' + (s === s0) + '">' + esc(CURTO[s] || nome(s)) + '</button>'; }).join('') + '</div>' +
      (s0 === 'REV' ? '<p class="pe-mini">Um tempo para tirar dúvidas, rever os pontos fracos e pôr em dia o que ficou pendente. O plano monta a lista do que rever, do resultado mais baixo para o mais alto.</p>' : '') + '</div>';
  }
  function horaHtml(a, op, dSem){
    const b = op.bloco, fim = b.ini + b.dur, op1 = function(v, at, t){ return '<option value="' + v + '"' + (v === at ? ' selected' : '') + '>' + t + '</option>'; }, l = [], f = [];
    for(let m = DIA0; m < DIA1; m += PASSO) l.push(m); if(l.indexOf(b.ini) < 0) l.push(b.ini);
    for(let m = b.ini + MINBL; m <= DIA1; m += PASSO) f.push(m); if(f.indexOf(fim) < 0) f.push(fim); if(f.indexOf(DIA1) < 0) f.push(DIA1);
    const cresce = function(x, y){ return x - y; }, varios = op.vale !== 'dia' && !!(op.dias || []).length;
    return '<div class="pe-campo pe-bl-hora"><div><label class="pe-rot" for="blDiaN">Dia</label><select class="pe-in" id="blDiaN" data-muda="blDiaNovo"' + (varios ? ' disabled' : '') + '>' + (varios ? '<option>' + maiusc(porExtenso(op.dias)) + '</option>' : [0, 1, 2, 3, 4, 5, 6].map(function(i){ const k = M.iso(M.soma(M.D(V.sem0), i)); return k !== op.data && (preso(a, k) || !mesma(op.data, k)) ? '' : '<option value="' + k + '"' + (k === op.dataNova ? ' selected' : '') + '>' + dSem(k) + ', ' + PE.dataCurta(k).slice(0, 5) + '</option>'; }).join('')) + '</select></div>' +
      '<div><label class="pe-rot" for="blDe">Das</label><select class="pe-in" id="blDe" data-muda="blDe">' + l.sort(cresce).map(function(m){ return op1(m, b.ini, rel(m)); }).join('') + '</select></div>' +
      '<div><label class="pe-rot" for="blAte">Às</label><select class="pe-in" id="blAte" data-muda="blAte">' + f.sort(cresce).map(function(m){ return op1(m, fim, rel(m) + ' (' + hm(m - b.ini) + ')'); }).join('') + '</select></div></div>' + (b.sig === 'REV' ? recomendaHtml(a, op) : '');
  }
  // o tempo que a plataforma recomenda para a revisão, na conta das horas de estudo da pessoa; dá para aumentar ou diminuir
  const quantos = function(op){ return op.tipo === 'novo' ? B.diasDoNovo(op).length : 1; };
  // a revisão que a semana já tem, fora este bloco: o recomendado é o da semana inteira
  const outraRevisao = function(a, op){ return op.vale === 'dia' ? 0 : soma(B.doModelo(a, PE.P, op.data).filter(function(b){ return b.sig === 'REV' && b.id !== op.id; })); };
  const recBloco = function(a, op){ return Math.min(Math.max(30, Math.round((PE.revRecomendada(a) - outraRevisao(a, op)) / quantos(op) / 30) * 30), DIA1 - op.bloco.ini); };
  const tempoDela = function(op){ const o = op.bloco; if(!op.tempoMeu) o.dur = Math.min(o.sig === 'REV' ? recBloco(PE.A(), op) : op.dur0 || 60, DIA1 - o.ini); };
  function recomendaHtml(a, op){
    const b = op.bloco, dur = recBloco(a, op), n = quantos(op), outra = outraRevisao(a, op);
    return '<p class="pe-mini">' + PE.porqueRevisao(a) + (outra ? ' A semana já tem ' + hm(outra) + '.' : '') + (n > 1 ? ' Nos ' + n + ' dias, ' + hm(dur) + ' em cada um.' : '') + (b.dur === dur ? '' : ' <a class="pe-link" data-acao="blRec" role="button" tabindex="0">Usar ' + hm(dur) + '</a>') + '</p>';
  }
  const diasDeEstudo = function(a){ const h = PE.horasDia(a); return PE.ordemSemana(a).filter(function(d){ return h[d] > 0; }); };
  function repeteHtml(a, op){
    const d1 = M.D(op.dataNova).getDay(), toda = (art(d1) === 'a' ? 'Toda ' : 'Todo ') + SEMANA[d1], est = diasDeEstudo(a), r = op.vale === 'dia' ? 'dia' : op.rep || 'sempre';
    const o = [['dia', 'Não repete', 'só ' + (art(d1) === 'a' ? 'nesta ' : 'neste ') + SEMANA[d1] + ', ' + PE.dataCurta(op.dataNova).slice(0, 5)], ['sempre', toda, 'daqui para a frente' + (V.sem0 > PE.HOJE ? ', a partir desta semana' : '')], ['estudo', 'Todos os dias de estudo', porExtenso(est)], ['dias', 'Escolher os dias', 'por exemplo, quarta e sábado']];
    return '<div class="pe-campo"><span class="pe-rot">Repete</span><div class="pe-ops pe-bl-vale pe-bl-rep">' + o.filter(function(x){ return x[0] !== 'estudo' || est.length > 1; }).map(function(x){ return '<button type="button" class="pe-op' + (r === x[0] ? ' on' : '') + '" data-acao="blRep" data-v="' + x[0] + '" aria-pressed="' + (r === x[0]) + '">' + esc(x[1]) + '<small>' + esc(x[2]) + '</small></button>'; }).join('') + '</div>' +
      (r === 'dias' ? '<div class="seg pe-seg-dias pe-bl-dias pe-bl-quais">' + PE.ordemSemana(a).map(function(d){ const on = B.diasDoNovo(op).indexOf(d) >= 0; return '<button type="button" class="seg-btn' + (on ? ' is-active' : '') + '" data-acao="blQual" data-v="' + d + '" aria-pressed="' + on + '">' + PE.DIAS[d] + '</button>'; }).join('') + '</div>' : '') + '</div>';
  }
  const revVale = function(a, op){ return op.tipo === 'tirar' && a.flash === 'nao' ? ateQuando(op.data) : '<p class="pe-mini">' + (op.tipo === 'tirar' ? 'A revisão sai também dos próximos ciclos. Para voltar com ela, use Novo bloco.' : 'A revisão continua assim também nos próximos ciclos.') + '</p>'; };
  const seq = function(){ return PE.modoEst(PE.A()) === 'sequencia'; };
  // até quando vale: cada fase tem a sua semana (na revisão do ciclo e no ciclo seguinte mudam as matérias)
  function ateQuando(k){
    const f = PE.faseDe(PE.P, k), t = trecho(PE.P, k), hs = ' com as ' + (V.quem === 'diretora' ? '' : 'suas ') + 'horas novas.</p>'; if(!t.ciclo) return '';
    if(PE.ehEtapa(f)) return '<p class="pe-mini">Esta semana vale até o fim da ' + esc(t.nome.toLowerCase()) + '. Depois entra a próxima matéria da fila, e o plano monta a semana de novo,' + hs;
    const rev = f.tipo === 'estudo' && PE.P.fases.some(function(x){ return x.tipo === 'revisao' && x.ciclo === f.ciclo; }), n = esc(t.nome.split(' · ')[0].toLowerCase());
    return '<p class="pe-mini">Esta semana vale até o fim ' + (rev ? 'do estudo do ' + n + '. Na revisão dele e no ciclo seguinte, o plano monta a semana de novo,' : f.tipo === 'revisao' ? 'da revisão do ' + n + '. Depois mudam as matérias, e o plano monta a semana de novo,' : 'do ' + n + '. Depois mudam as matérias, e o plano monta a semana de novo,') + hs;
  }
  B.opcoesSig = function(a, k){ const s = B.semanaDe(PE.P, k); return (s.mats || []).map(function(m){ return m.sig; }).concat(s.idiomas || PE.idiomasDoPlano(a, ['ING'].concat(PE.idiomas2(a)))).filter(function(x, i, l){ return l.indexOf(x) === i; }); };
  const dif = function(x, y){ const n = PE.difDias(x, y); if(!n) return 'a data não muda'; const q = Math.abs(n), t = q < 60 ? q + (q === 1 ? ' dia' : ' dias') : PE.meses(q); return t + (n < 0 ? ' antes' : ' depois'); };
  function efeitoHtml(a, op, e){
    if(!e) return '<p class="pe-mini">Calculando…</p>';
    const r = e.r, li = function(k, x, y, s, cls){ return '<li' + (cls ? ' class="' + cls + '"' : '') + '><span class="pe-grow">' + k + '</span>' + (x === y ? '<b>' + esc(y) + '</b>' : '<s>' + esc(x) + '</s><b>' + esc(y) + '</b>') + (s ? '<small>' + esc(s) + '</small>' : '') + '</li>'; }, dia = op.vale === 'dia';
    const pt = function(s){ return '<span class="pe-dot" style="--c:' + (PE.COR[s] || '#888') + '"></span>' + esc(nome(s)); };
    let h = '<ul class="pe-lista pe-bl-l">' + li(dia ? 'Estudo ' + (op.data !== op.dataNova ? 'nos dois dias' : 'neste dia') : 'Estudo na semana', hm(e.totA), hm(e.totD), e.totA === e.totD ? 'não muda' : hm(Math.abs(e.totD - e.totA)) + (e.totD > e.totA ? ' a mais' : ' a menos'));
    Object.keys(e.porD).concat(Object.keys(e.porA)).filter(function(s, i, l){ return l.indexOf(s) === i && (e.porA[s] || 0) !== (e.porD[s] || 0); }).sort(function(x){ return x === (op.bloco || op.antes).sig ? -1 : 1; }).forEach(function(s){ h += li(pt(s), e.porA[s] ? hm(e.porA[s]) : '0', e.porD[s] ? hm(e.porD[s]) : '0', dia ? 'neste dia' : 'por semana'); });
    if(e.fimD){ if(e.cicloA) h += li('Fim d' + (/^(revis|reta|etapa)/i.test(e.cicloNome) ? 'a ' : 'o ') + esc(e.cicloNome.split(' · ')[0].toLowerCase()), PE.dataCurta(e.cicloA), PE.dataCurta(e.cicloD), dif(e.cicloA, e.cicloD)); h += li('Fim do plano', PE.dataCurta(e.fimA), PE.dataCurta(e.fimD), dif(e.fimA, e.fimD)); }
    else if(r.naoCabe == null && !e.semBloco.length) h += '<li class="esp"><span class="pe-grow">Fim ' + PE.parte(PE.A()).do + ' e do plano</span><small>calculando…</small></li><li class="esp"><span class="pe-grow">&nbsp;</span></li>';
    h += '</ul>';
    const emp = r.empurrados.filter(function(x, i, l){ return x.b.ini !== x.de && l.findIndex(function(y){ return y.b === x.b; }) === i; });
    if(emp.length && r.naoCabe == null) h += '<p class="pe-mini">Para caber, ' + esc(lista(emp.slice(0, 4).map(function(x){ return (CURTO[x.b.sig] || nome(x.b.sig)) + ' de ' + SEMANA[x.b.d] + ' passa para ' + rel(x.b.ini) + ' – ' + rel(x.b.ini + x.b.dur); }))) + '.</p>';
    if(r.faltou && op.manter) h += '<p class="pe-mini">As outras matérias do grupo já estão no mínimo de 30 min por bloco: ' + hm(Math.abs(r.faltou)) + ' entram como tempo a mais.</p>';
    const avs = [];
    const cf = r.conflitos.filter(function(x, i, l){ return l.findIndex(function(y){ return y.d === x.d && y.w.ini === x.w.ini; }) === i; });
    cf.slice(0, 3).forEach(function(x){ avs.push('<b>Entra no horário do trabalho.</b> ' + maiusc(SEMANA[x.d]) + ', o trabalho vai das ' + rel(x.w.ini) + ' às ' + rel(x.w.fim) + ', e o estudo pega das ' + rel(x.de) + ' às ' + rel(x.ate) + '. ' + (dia ? 'Se salvar, vale só para esse dia.' : 'Se salvar, esse pedaço passa a ser de estudo.')); });
    (e.jejum || []).forEach(function(x){ avs.push('<b>' + esc(nome(x.sig)) + ' fica ' + x.d + ' dias seguidos sem aparecer.</b> O método pede no máximo 2.'); });
    if(r.naoCabe != null) avs.push('<b>Não cabe n' + art(r.naoCabe) + ' ' + SEMANA[r.naoCabe] + '.</b> Os blocos desse dia ficariam antes da meia-noite de um dia ou depois da do outro. Diminua este bloco ou mude de dia.');
    let reorg = false;
    e.semBloco.forEach(function(s){ reorg = true; avs.push('<b>' + esc(nome(s)) + ' ficaria sem nenhum horário na semana.</b> Sem horário, ela só andaria depois que as outras terminassem. Deixe pelo menos um bloco ou ' + (seq() ? 'escolha menos matérias por vez.' : 'reorganize os ciclos, com menos matérias por vez.') + ''); });
    if(e.fimD && !dia){ const at = e.cicloA ? PE.difDias(e.cicloA, e.cicloD) : 0, at2 = PE.difDias(e.fimA, e.fimD); if(at > 45 || at2 > 60){ reorg = true; avs.push('<b>A semana ficou curta para ' + (seq() ? 'esta etapa' : 'este ciclo') + '.</b> ' + (at > 45 ? (seq() ? 'Ela' : 'Ele') + ' termina ' + dif(e.cicloA, e.cicloD) + '. ' : 'O plano termina ' + dif(e.fimA, e.fimD) + '. ') + 'Dá para salvar assim, ou ' + (seq() ? 'escolher' : 'reorganizar os ciclos, com') + ' menos matérias por vez.'); } }
    if(avs.length) h += '<div class="pe-aviso at pe-bl-av"><div>' + avs.map(function(x){ return '<p>' + x + '</p>'; }).join('') + (reorg ? '<button type="button" class="btn-ghost pe-sm" data-acao="blCiclos">' + (seq() ? 'Mudar a fila' : 'Reorganizar os ciclos') + '</button>' : '') + '</div></div>';
    return h;
  }
  PE.ACOES.blDur = function(b){ const o = V.rasc.bloco; o.dur = Math.max(MINBL, Math.min(DIA1 - o.ini, o.dur + +b.dataset.v)); V.rasc.cima = false; refresca(); };
  PE.ACOES.blIni = function(b){ const o = V.rasc.bloco; o.ini = Math.max(DIA0, Math.min(DIA1 - o.dur, o.ini + +b.dataset.v)); V.rasc.cima = +b.dataset.v < 0; refresca(); };
  // a revisão entra com o tempo recomendado; a matéria, com 1 h. Depois que a pessoa escolhe a hora, o tempo é o dela
  PE.ACOES.blSig = function(b){ const op = V.rasc, o = op.bloco; o.sig = b.dataset.v; op.manter = false; sugere(op); refresca(); };
  PE.ACOES.blRec = function(){ V.rasc.tempoMeu = false; V.rasc.bloco.dur = recBloco(PE.A(), V.rasc); V.rasc.cima = false; refresca(); };
  PE.ACOES.blDe = function(b){ if(!V.rasc) return; const o = V.rasc.bloco; V.rasc.livre = false; o.ini = +b.value; o.dur = Math.max(MINBL, Math.min(o.dur, DIA1 - o.ini)); V.rasc.cima = false; refresca(); };
  PE.ACOES.blAte = function(b){ if(!V.rasc) return; const o = V.rasc.bloco; o.dur = Math.max(MINBL, +b.value - o.ini); V.rasc.tempoMeu = true; V.rasc.livre = false; V.rasc.cima = false; refresca(); };
  PE.ACOES.blRep = function(b){
    const op = V.rasc, v = b.dataset.v, d = M.D(op.dataNova).getDay(); op.vale = v === 'dia' ? 'dia' : 'sempre'; op.rep = v;
    op.dias = v === 'estudo' ? diasDeEstudo(PE.A()) : v === 'dias' ? op.dias && op.dias.length ? op.dias : [d] : null; sugere(op); refresca();
  };
  PE.ACOES.blQual = function(b){ const op = V.rasc, d = +b.dataset.v, l = op.dias || [], i = l.indexOf(d); if(i < 0) op.dias = l.concat([d]); else if(l.length > 1) op.dias = l.filter(function(x){ return x !== d; }); sugere(op); refresca(); };
  // o botão: a matéria vai para a primeira hora livre, a partir de hoje; a revisão, para o fim da semana (o último dia de estudo em
  // que ela cabe, de preferência terminando até as 22h). op.livre = a pessoa ainda não escolheu a hora: mudou a matéria, o dia ou a repetição, a hora livre é outra
  PE.ACOES.blNovo = function(b){
    const a = PE.A(); if(ocupada()) return;
    const ds = datas(a).filter(function(k){ return !preso(a, k); }), quer = b && b.dataset && b.dataset.d ? ds.find(function(k){ return M.D(k).getDay() === +b.dataset.d; }) : null;
    if(!ds.length){ PE.toast('Nesta semana não há dia livre para mexer. Escolha outra semana nas setas.'); return; }
    const rev = !PE.revLigada(a) || !!(b && b.dataset && b.dataset.sig === 'REV'), dur = rev ? PE.revRecomendada(a) : 60, h = PE.horasDia(a), est = function(k){ return h[M.D(k).getDay()] > 0; };
    const l = quer ? [quer] : rev ? ds.filter(est).reverse().concat(ds.filter(function(k){ return !est(k); })) : ds, cabe = function(ate){ return l.find(function(x){ const v = vaga(a, [x], dur); return v != null && v + dur <= ate; }); }, k = cabe(22 * 60) || cabe(DIA1) || l[0], op = novo(k, 0, dur);
    if(rev) op.bloco.sig = 'REV'; op.dur0 = 60; op.livre = true; sugere(op); V.rasc = op; abreJanela();
  };
  // a hora sugerida: logo depois do último bloco ou do trabalho, se couber; senão, no vão mais tarde em que cabe. Sem vão para o
  // tempo inteiro, o maior que houver (o recomendado continua à mão no link)
  function sugere(op){
    if(!op.livre){ tempoDela(op); return; }
    const a = PE.A(), o = op.bloco, ks = op.vale !== 'dia' && (op.dias || []).length ? datas(a).filter(function(k){ return op.dias.indexOf(M.D(k).getDay()) >= 0 && !preso(a, k); }) : [op.dataNova]; o.ini = DIA0; tempoDela(op);
    for(let l = ks; l; l = l.length > 1 ? [op.dataNova] : null) for(let m = o.dur; m >= 30; m -= 30){ const v = vaga(a, l, m); if(v != null){ o.ini = v; o.dur = m; return; } }
    o.ini = Math.max(DIA0, DIA1 - o.dur);
  }
  function vaga(a, ks, dur){
    const oc = [], emCima = function(m){ return Math.ceil(m / PASSO) * PASSO; }; ks.forEach(function(k){ B.doDia(a, PE.P, k).forEach(function(b){ oc.push([b.ini, b.ini + b.dur]); }); B.trabalho(a, M.D(k).getDay()).forEach(function(w){ oc.push([w.ini, w.fim]); }); });
    const serve = function(m){ return m + dur <= DIA1 && !oc.some(function(x){ return x[0] < m + dur && x[1] > m; }); }, l = oc.map(function(x){ return emCima(x[1]); }).concat(oc.length ? [] : [Math.min(19 * 60, DIA1 - dur)]).filter(function(m){ return m >= 360 && serve(m); });
    return l.length ? Math.max.apply(null, l) : null;
  }
  PE.ACOES.blVale = function(b){ V.rasc.vale = b.dataset.v; refresca(); };
  PE.ACOES.blTira = function(){ const op = V.rasc; V.rasc = { tipo: 'tirar', data: op.data, dataNova: op.data, id: op.id, antes: op.antes, vale: 'sempre', manter: false, quem: V.quem, nota: op.nota }; refresca(); };
  PE.ACOES.blContinua = function(){ V.aberto = false; conta++; if(V.rasc && V.rasc.tipo === 'mudar' && igual(V.rasc)) V.rasc = null; fechaSo(); tudo(); };
  PE.ACOES.blDescarta = function(){ V.aberto = false; conta++; V.rasc = null; fechaSo(); tudo(); };
  PE.ACOES.blRever = function(){ abreJanela(); };
  PE.ACOES.blCiclos = function(){ V.aberto = false; conta++; V.rasc = null; fechaSo(); tudo(); if(V.quem === 'diretora') PE.toast('Para mudar ' + (seq() ? 'a fila' : 'os ciclos') + ', use a conversa ao lado ou reabra o formulário para o aluno.'); else PE.ACOES.ajustes({ dataset: { v: 'ciclos' } }); };
  PE.ACOES.blSalva = function(){
    const a = PE.A(), op = V.rasc, P = PE.P; if(!op || ocupada()) return; conta++;
    const fr = B.frase(op), dia = op.vale === 'dia', ja = daSemana(a), antes = ja && ja.txt ? ja.txt.split('; ') : [];
    poe(a, function(x){ B.aplicar(x, P, op); x.blocos.log = x.blocos.log.concat([anota(Object.assign({ txt: fr }, dia ? { dia: op.dataNova || op.data } : {}, op.nota && op.nota.trim() ? { nota: op.nota.trim().slice(0, 600) } : {}))]).slice(-20); },
      antes.concat([fr]).slice(-3).join('; '), dia);
    fechaSo();
    grava(V.quem === 'diretora' ? 'Salvo. O aluno vê a mudança com a sua nota.' : 'Salvo. O plano se refez com a sua semana' + (dia || PE.A().pedido.status === 'rascunho' ? '.' : ', e a diretora pedagógica fica sabendo.'));
  };
  const fechaSo = PE.ACOES.fecharModal;
  // fechar no X ou fora da janela = continuar editando (nada se perde sem a pessoa pedir)
  PE.ACOES.fecharModal = function(){ if(V.aberto) return PE.ACOES.blContinua(); fechaSo(); };
  // a página mudou (outra tela, outro endereço): a mudança por confirmar não vai junto
  const fechaTudo = PE.fechaTudo;
  PE.fechaTudo = function(){ if(V.aberto || V.rasc){ V.aberto = false; V.rasc = null; conta++; } fechaTudo(); };
  PE.ACOES.blManter = function(b){ if(!V.rasc) return; V.rasc.manter = b.checked; refresca(); };
  PE.ACOES.blDiaNovo = function(b){ if(!V.rasc) return; V.rasc.dataNova = b.value; if(V.celular) V.dia = b.value; if(V.rasc.livre) sugere(V.rasc); refresca(); };
  PE.ACOES.blNota = function(b){ if(V.rasc) V.rasc.nota = b.value; };
})();
