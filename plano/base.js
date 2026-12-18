/* Falcon · Plano de estudos · a base (da maquete aprovada, v7): estado, textos das tarefas e a montagem do plano.
   Os dados vêm de window.PlanoDados (dados.js); as telas leem window.PlanoPE. */
(function(){
  'use strict';
  const M = window.PlanoMotor, U = window.PlanoDados.UNIDADES, DISC = window.PlanoDados.DISC, CE = window.PlanoDados.CE_ANO;
  const PE = window.PlanoPE = { M: M };
  PE.HOJE = M.iso(new Date());                  // virou o dia com a página aberta: plano-telas.js refaz as telas

  // ── utilidades ──
  PE.$ = function(s, r){ return (r || document).querySelector(s); };
  PE.$$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  const esc = PE.esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  const dec = PE.dec = function(x, n){ return Number(x).toFixed(n == null ? 1 : n).replace('.', ','); };
  const hm = PE.hm = function(min){ min = Math.round(min); const h = Math.floor(min / 60), m = min % 60; return h ? h + 'h' + (m ? String(m).padStart(2, '0') : '') : m + ' min'; };
  const horas = PE.horas = function(min){ return Math.round(min / 60) + ' h'; };
  const MESES = PE.MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const SEMANA = PE.SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  PE.DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  PE.dataLonga = function(k){ const d = M.D(k); return SEMANA[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()]; };
  PE.dataCurta = function(k){ const d = M.D(k); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getFullYear()).slice(2); };
  PE.diaMes = function(k){ const d = M.D(k); return d.getDate() + ' ' + MESES[d.getMonth()].slice(0, 3); };
  PE.mesAno = function(k){ const d = M.D(k); return MESES[d.getMonth()] + ' de ' + d.getFullYear(); };
  PE.difDias = function(a, b){ return Math.round((M.D(b) - M.D(a)) / 864e5); };
  PE.semanas = function(n){ n = Math.max(1, Math.round(n)); return n === 1 ? '1 semana' : n + ' semanas'; };
  PE.meses = function(dias){ const m = Math.round(dias / 30.44); return m < 2 ? PE.semanas(dias / 7) : m + ' meses'; };

  // ── matérias: nome, cor (a paleta da plataforma, SubjectColors) e capa/professor reais ──
  PE.NOME = { HB: 'História do Brasil', HM: 'História Mundial', PI: 'Política Internacional', GEO: 'Geografia', ECO: 'Economia',
    DIR: 'Direito Interno', DIP: 'Direito Internacional Público', LP: 'Português · gramática', LPL: 'Português · leitura', RED: 'Português · redação',
    ING: 'Inglês', FRA: 'Francês', ESP: 'Espanhol', FC: 'Flashcards', EVO: 'Evocação', REV: 'Revisão da semana', SIM: 'Simulado' };
  PE.SIG = { LP: 'LP', LPL: 'LP', RED: 'LP' };
  PE.COR = { HB: '#c8a97e', HM: '#69b9a8', PI: '#7ea9c8', GEO: '#86c88a', ECO: '#b59ad6', DIR: '#c86a6a', DIP: '#d68a6a',
    LP: '#c87e9e', LPL: '#c87e9e', RED: '#c87e9e', ING: '#7ec8c0', FRA: '#a9b4c2', ESP: '#a9b4c2', FC: '#8a8f98', EVO: '#8a8f98', REV: '#9aa0d6', SIM: '#d6b85a' };
  PE.CURSO = window.PlanoDados.CURSO;                 // capa, professor e foto, como estão na plataforma (dados.js)
  PE.CAPA_IDIOMA = window.PlanoDados.CAPA_IDIOMA;
  PE.MATS = ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP'];

  // ── macrotemas (dados do banco) ──
  const MAC = PE.MAC = {};
  window.PlanoDados.MACRO_RAW.map(M.lerMacro).forEach(function(m){ const s = window.PlanoDados.MACRO_SIG[m.raiz]; (MAC[s] = MAC[s] || []).push(m); });
  PE.macroDe = function(c){ const s = window.PlanoDados.MACRO_SIG[+String(c).split('.')[0]]; return (MAC[s] || []).find(function(m){ return m.c === c; }); };

  // ── a estrutura curricular (conteudo.modules, lida em 10/12): matéria > módulo > unidades. Cada
  // módulo diz que temas do edital ele cobre (frac < 1 = o tema se espalha por vários módulos). A
  // ligação tema > módulo é da equipe (editável no admin); "alias" = nome curto do módulo nas unidades.
  const ERAS = ['Era das Revoluções (1640-1848)', 'Era da Expansão Industrial e Imperial (1848-1914)', 'Era do Cataclismo (1914-1945)', 'Era da Bipolaridade e da Descolonização (1945-1999)', 'Trajetórias Nacionais e Eixos de Longa Duração'];
  const faixa = function(raiz, de, ate){ const o = {}; for(let i = de; i <= ate; i++) o[raiz + '.' + i] = 1; return o; };
  PE.MODULOS = {
    HB: [{ t: 'Brasil Colônia', frac: faixa(1, 1, 1) }, { t: 'Brasil Império', frac: faixa(1, 2, 5) }, { t: 'Brasil República', frac: faixa(1, 6, 11) }],
    HM: ERAS.map(function(t, i){ const fr = {}; for(let k = 1; k <= 7; k++) fr['2.' + k] = 1 / ERAS.length; return { t: t, frac: fr, alias: i === 0 ? ['Era das Revoluções'] : [] }; }),
    PI: [{ t: 'Teoria das Relações Internacionais', frac: faixa(3, 1, 1), alias: ['Teoria das RI'] }, { t: 'Evolução da Política Externa Brasileira', frac: faixa(3, 2, 2), alias: ['Evolução da PEB'] },
      { t: 'Relações com Países e Regiões', frac: faixa(3, 3, 12) }, { t: 'O Brasil e a Agenda Internacional', frac: faixa(3, 13, 19) }],
    GEO: ['História da Geografia', 'Geografia da População', 'Geografia Econômica', 'Geografia Agrária', 'Geografia Urbana', 'Geografia Política', 'Geografia e Gestão Ambiental'].map(function(t, i){ return { t: t, frac: faixa(4, i + 1, i + 1) }; }),
    ECO: ['Microeconomia', 'Macroeconomia', 'Economia Internacional', 'História Econômica Brasileira', 'Moedas e Bancos Digitais'].map(function(t, i){ return { t: t, frac: faixa(5, i + 1, i + 1) }; }),
    DIR: [{ t: 'Noções introdutórias de Direito', frac: faixa(6, 1, 2), alias: ['Noções introdutórias'] }, { t: 'Direito Constitucional', frac: faixa(6, 3, 8) }, { t: 'Direito Administrativo', frac: faixa(6, 9, 14) }],
    DIP: [{ t: 'Fundamentos do Direito Internacional, Estado e Jurisdição', frac: faixa(7, 1, 8) }, { t: 'Fontes do Direito Internacional e Solução de Controvérsias', frac: faixa(7, 9, 10) },
      { t: 'Organizações Internacionais, Direitos Humanos e Regimes Especiais', frac: faixa(7, 11, 21) }],
    LP: [{ t: 'Gramática', frac: { '8.3': 1, '8.4': 1 } }, { t: 'Interpretação de Texto', frac: { '8.1': 1, '8.2': 1 } }]
  };
  PE.modNome = function(sig, mod){ const l = PE.MODULOS[PE.SIG[sig] || sig] || []; const m = l.find(function(x){ return x.t === mod || (x.alias || []).indexOf(mod) >= 0; }); return m ? m.t : mod; };
  // o módulo de um tema do edital (o de maior fração; nos temas espalhados, o primeiro)
  PE.modDoTema = function(c){ const s = window.PlanoDados.MACRO_SIG[+String(c).split('.')[0]], l = PE.MODULOS[s] || []; let best = null; l.forEach(function(m){ if((m.frac[c] || 0) > (best ? best.frac[c] || 0 : 0)) best = m; }); return best ? best.t : null; };

  // ── o que a equipe cadastra (conteudo.plano_config, conteudo.plano_previstas) ──
  // pesoProva: média das duas fases do CACD 2026 (edital Cebraspe IRBR_26_DIPLOMACIA); HM fica com o peso da 1ª fase.
  // completos: temas que as unidades da Falcon já cobrem por inteiro (o resto é estimado e completado pelo material).
  // previstas: unidades que ainda não saíram; quando a de verdade é publicada, ela toma o lugar. As da ementa de História
  // Mundial entram cada uma na sua era (PE.hmPrevistas), no tamanho de hmTamanho ('tamanho' = a mediana das publicadas).
  // o acréscimo de fábrica dos textos mais densos (pedido 30; ver PE.densa)
  PE.DENSAS0 = { ECO: 0.25, DIR: 0.25, DIP: 0.25 };
  const EQ = window.PlanoDados.EQUACAO, RP = window.PlanoDados.RITMO_PLANO;
  PE.ADM = {
    revProntas: [30, 90],   // "Em sequência": a revisão semanal das matérias que já terminaram, em minutos (mínimo e máximo; no meio, 4% da semana)
    coef: Object.assign({}, M.COEF, EQ.coef || {}),
    pesoProva: EQ.peso_prova || { LP: 0.1458, PI: 0.1458, HB: 0.125, ING: 0.125, GEO: 0.1146, ECO: 0.1146, DIR: 0.0458, DIP: 0.0688, HM: 0.1042, ESP: 0.0625, FRA: 0.0625 },
    pesoFase: EQ.peso_fase || { f1: {}, f2: {} },
    blocoMin: RP.bloco_min || 60,
    idiomaBlocos: RP.idioma_blocos || { basico: 4, intermediario: 3, avancado: 2, fluente: 1 },
    tetoIdiomas: RP.teto_idiomas || 0.4,
    densas: RP.densas || Object.assign({}, PE.DENSAS0),
    hmTamanho: EQ.hm_tamanho || 'tamanho',
    t2Limites: RP.t2_limites || { calma: 60, questoes: 80 },
    edital: window.PlanoDados.catalogo.config && window.PlanoDados.catalogo.config.edital_aberto || { saiu: false, ano: 2027, publicado: null, fase1: null, fase2: null },
    completos: (EQ.temas_completos || []).reduce(function(o, c){ o[c] = true; return o; }, {}),
    previstas: window.PlanoDados.PREVISTAS.slice(), hmEmenta: window.PlanoDados.HM_EMENTA,
    tags: Object.assign({}, window.PlanoDados.EXTRAS),   // 'extra' = a pessoa pode tirar ou mudar de lugar
    cursos: window.PlanoDados.CURSOS_MERCADO.map(function(c){ return Object.assign({}, c); }),
    livrosEtiqueta: [],
    videoAndrea: (window.PlanoDados.catalogo.config || {}).video_andrea || '',
    pdfTemas: [].concat((window.PlanoDados.catalogo.config || {}).pdf_temas || [])   // temas do PDF a mais, além do Passaporte (15/12)
  };
  PE.ADM.previstas = PE.ADM.previstas.concat(PE.ADM.hmEmenta.map(function(p){ return Object.assign({}, p); }));
  PE.chaveUn = function(sig, n){ return sig + ':' + n; };
  PE.ehExtra = function(sig, n){ return PE.ADM.tags[PE.chaveUn(sig, n)] === 'extra'; };

  // a posição de uma unidade na matéria: o módulo e, nele, o capítulo. A pronta sem capítulo abre o módulo; a prevista sem
  // capítulo (os estudos de caso de PI, uma cadastrada só com o tema) fecha
  function lugarNoCurso(sig){
    const est = window.PlanoDados.ESTRUTURA[sig] || [], cap = {}, mod = {};
    est.forEach(function(m, i){ const n = PE.modNome(sig, m.mod); if(mod[n] == null) mod[n] = i * 1000; m.caps.forEach(function(c, j){ cap[c.id] = i * 1000 + j + 1; }); });
    return function(u){ return u.cap != null && cap[u.cap] ? cap[u.cap] : (mod[u.mod] != null ? mod[u.mod] : 1e6) + (/^pv-/.test(u.id) ? 999 : 0); };
  }
  // as unidades de uma matéria no plano de uma pessoa: publicadas, ainda não publicadas (entram com o
  // tamanho real) e previstas pela equipe; a pessoa pode mudar de lugar ou tirar só as opcionais (extra)
  PE.unidadesDe = function(sig, a){
    const mapa = window.PlanoDados.UNID_MACRO[sig] || {};
    const prontas = (U[sig] || []).map(function(u){ return Object.assign({}, u, { mod: PE.modNome(sig, u.mod), macro: mapa[u.n], prevista: !u.pub, publicada: !!u.pub, provas: ((window.PlanoDados.AULAS_UN || {})[sig + ' ' + u.n] || { it: [0] }).it[0] }); });
    const onde = lugarNoCurso(sig), lista = window.PlanoDados.naOrdem(prontas, PE.ADM.previstas.filter(function(p){ return p.sig === sig && !p.hmEmenta; }).map(function(p){
      return Object.assign({ disc: [], pr: 0, in: 0 }, p, { mod: (p.mod && PE.modNome(sig, p.mod)) || PE.modDoTema(p.macro) || 'Previstas', prevista: true, publicada: false, provas: (p.itens || [0])[0] });
    }), onde);
    const semExtra = a && (a._cortes || []).indexOf('extra') >= 0;
    const mov = (a && a.moverExtra) || {};
    return lista.map(function(u){
      const k = PE.chaveUn(sig, u.n);
      if(PE.ehExtra(sig, u.n) && mov[k]) u = Object.assign({}, u, { macro: mov[k] === 'fora' ? null : mov[k], movida: true });
      return Object.assign(u, { extra: PE.ehExtra(sig, u.n) });
    }).filter(function(u){ return u.macro && !(semExtra && u.extra); });
  };

  // densidade padrão (parágrafos por item e por subtópico) medida nos temas completos de todas as matérias
  PE.padrao = function(){
    const ms = [], us = [];
    PE.MATS.forEach(function(s){ (MAC[s] || []).forEach(function(m){ ms.push(m); }); PE.unidadesDe(s, null).forEach(function(u){ us.push(u); }); });
    return M.densidades(ms, us, PE.ADM.completos);
  };

  // peso de cada macrotema na matéria (a equação), com o volume medido ou estimado
  function analiseBruta(sig, a, macros){
    const un = PE.unidadesDe(PE.SIG[sig] || sig, a);
    const vol = M.volumes(macros, un, PE._pad || (PE._pad = PE.padrao()), PE.ADM.completos);
    return { macros: macros, unidades: un, vol: vol, pesos: M.pesosMacro(macros, vol, PE.ADM.coef) };
  }
  // A âncora do tamanho: HB inteira, medida pelos temas que as unidades já cobrem por completo
  // (Colônia a Regência) e projetada pela parte que eles têm no peso da matéria. As outras matérias
  // ganham um total proporcional ao "peso 1ª fase" (a sua tabela do Notion; editável no admin).
  PE.ancora = function(){
    if(PE._anc) return PE._anc;
    const x = analiseBruta('HB', null, MAC.HB), comp = x.pesos.filter(function(p){ return PE.ADM.completos[p.c]; });
    const par = comp.reduce(function(t, p){ return t + x.vol[p.c].par; }, 0), pp = comp.reduce(function(t, p){ return t + p.P; }, 0);
    return (PE._anc = { par: Math.round(par / (pp || 1)), parComp: par, pComp: pp });
  };
  PE.limpaCache = function(){ PE._pad = null; PE._anc = null; };
  PE.totalPar = function(sig){ const w = PE.ADM.pesoProva; return Math.round(PE.ancora().par * (w[PE.SIG[sig] || sig] || 0) / w.HB); };
  PE.analise = function(sig, a){
    if(sig === 'LP' || sig === 'LPL'){
      const x = analiseBruta('LP', a, MAC.LP), quer = sig === 'LP' ? ['8.3', '8.4'] : ['8.1', '8.2'];
      const ps = x.pesos.filter(function(p){ return quer.indexOf(p.c) >= 0; });
      return { macros: x.macros.filter(function(m){ return quer.indexOf(m.c) >= 0; }), unidades: x.unidades, vol: x.vol, pesos: ps, pesosTodos: x.pesos,
        totalPar: Math.round(PE.totalPar('LP') * ps.reduce(function(t, p){ return t + p.P; }, 0)) };
    }
    const x = analiseBruta(sig, a, MAC[sig]);
    x.totalPar = PE.totalPar(sig);
    return x;
  };

  // ── o tempo de grade: da meia-noite à meia-noite, em meias horas (pedido 31, 16/12/2026); '.' livre, 'e' estudo, 'w'
  // trabalho ou compromisso (cinza; não é estudo). v3: o pincel "revisão" saiu; a plataforma decide a revisão. A madrugada
  // (as 12 primeiras) fica recolhida nas telas enquanto ninguém a usa
  PE.SLOTS = 48; PE.MADRUGADA = 12;
  // os planos de antes guardavam das 6h às 24h (36 meias horas): entram com a madrugada vazia, em tudo que guarda uma grade
  const VAZIA = '.'.repeat(PE.MADRUGADA), de24 = function(g){ return typeof g === 'string' && g.length === 36 ? VAZIA + g : g; };
  PE.abre24 = function(x){
    if(!x || typeof x !== 'object') return x;
    Object.keys(x).forEach(function(k){
      const v = x[k];
      if((k === 'grade' || k === 'grade0') && Array.isArray(v)) x[k] = v.map(de24);
      else if(k === 'base' && typeof v === 'string'){ const p = v.split('#'); p[0] = p[0].split('|').map(de24).join('|'); x[k] = p.join('#'); }
      else PE.abre24(v);
    });
    return x;
  };
  // as semanas arrumadas bloco a bloco antes do pedido 31 podem ter guardado as sobras de 5 a 25 minutos que o plano fazia: a sobra
  // que ninguém mexeu se junta ao bloco encostado nela (o dia continua com o mesmo tempo). Só quando a matéria tem outro bloco na semana
  PE.juntaSobras = function(a){
    const b = a.blocos, S = b && b.semanas; if(!S) return a;
    Object.keys(S).forEach(function(k){ (S[k] || []).forEach(function(v){
      const l = v.blocos || [], solto = function(x){ return !x.quem && x.dur < 30 && x.sig !== 'FC' && x.sig !== 'EVO' && x.sig !== 'REV' && l.some(function(y){ return y !== x && y.sig === x.sig; }); };
      l.filter(solto).forEach(function(x){
        if(!solto(x)) return;
        const viz = l.filter(function(y){ return y !== x && y.d === x.d && y.sig !== 'FC' && (y.ini + y.dur === x.ini || x.ini + x.dur === y.ini); }).sort(function(p, q){ return (q.sig === x.sig) - (p.sig === x.sig) || (!!p.quem) - (!!q.quem) || p.dur - q.dur; })[0]; if(!viz) return;
        viz.ini = Math.min(viz.ini, x.ini); viz.dur += x.dur; l.splice(l.indexOf(x), 1);
      });
    }); });
    return a;
  };
  PE.hora = function(i){ const m = i * 30; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  PE.gradeMin = function(gr, t){ return gr.split('').filter(function(c){ return t ? c === t : c === 'e'; }).length * 30; };
  // ── a semana que a pessoa (ou a diretora) arrumou em blocos (14/12/2026; a tela é plano/blocos.js) ──
  // a.blocos = { semanas: { chave: [{ desde, blocos }] }, dias: { 'aaaa-mm-dd': [blocos] }, horas: [7] | null, base, grade0, log }.
  // "semanas" vale dali em diante, "dias" é a exceção de um dia, "horas" são os minutos de estudo de cada dia da semana, que os
  // outros ciclos também usam. base = a semana pintada e o que mais manda no desenho dela quando os blocos foram mexidos: se a
  // pessoa pinta a semana de novo no formulário, o plano monta tudo outra vez
  PE.baseBlocos = function(a){ return a.grade.map(function(g){ return g.replace(/[^e]/g, '.'); }).join('|') + '#' + [0, 1, 2, 3, 4, 5, 6].map(function(d){ return (a.porDia || [])[d] || 0; }).join('') + '#' + (a.flash === 'nao' ? 'sem' : a.flashQuando || 'auto'); };
  PE.blocosDe = function(a){ const b = a.blocos; return b && b.base === PE.baseBlocos(a) ? b : null; };
  // os minutos de estudo de cada dia da semana (0 = domingo)
  PE.horasDia = function(a){ const b = PE.blocosDe(a); return b && b.horas ? b.horas.slice() : a.grade.map(function(gr){ return PE.gradeMin(gr); }); };
  PE.horasSemana = function(a){ return PE.horasDia(a).reduce(function(t, m){ return t + m; }, 0) / 60; };
  PE.gradeIni = function(gr){ const i = gr.search(/e/); return i < 0 ? null : PE.hora(i); };

  // ── a pessoa: uma só, a que está na conta. As respostas vêm de aluno.planos (casca.js monta e grava) ──
  PE.pessoaNova = function(){
    const vazio = '.'.repeat(PE.SLOTS);
    return { nome: '', foto: '', planoModo: 'medida', materias: null, temporadasPlano: {}, apresentacao: '',
      formacao: null, graduacao: null, trabalho: null, filhos: null, cuida: null, estudaDesde: null, idade: null, nivel: null, ponto: null, estudado: null, voltaModo: null, provas: [],
      idiomaProva: null, niveis: { ING: null, FRA: null, ESP: null, LP: null },
      inicio: PE.HOJE, semanaIni: 1, periodo: null, ciclosModo: 'ubique', ciclosMeus: [],
      feriadosModo: null, feriadosEstuda: [], questoesPrep: null, tipoMaterial: null, correcao: null, aquisicao: [], abertos: {},
      grade: [vazio, vazio, vazio, vazio, vazio, vazio, vazio], porDia: [2, 2, 2, 2, 2, 2, 2], datas: [], feriados: true,
      falcon: {}, banco: false, cursos: [], livros: [], material: 'material de apoio',
      flash: 'falcon', cartoes: 30, segCarta: 60, qAntes: false, tecnicas: {}, discModo: 'brainstorm', hoje: null,
      feitos: {}, diagRes: {}, historico: {}, modo: 'ciclos', ritmo: { par: 15, item: 90, disc: 90 }, teste: null, redacao: null,
      naoDeu: {}, extras: {}, emParte: {}, pausas: [], moverExtra: {}, pedido: { status: 'rascunho' } };
  };
  PE.PERSONAS = { eu: PE.pessoaNova() };
  // os resultados da pessoa na Falcon (aluno.plano_meus_numeros): { un: { 'HB 01': [respostas, acertos] }, tema: { '1.1': [...] }, prova: { '1.1': [...] } }
  PE.NUM = { un: {}, tema: {}, prova: {} };
  PE.temHoras = function(a){ return a.grade.some(function(gr){ return gr.indexOf('e') >= 0; }); };
  // o diagnóstico: um tema está feito quando a pessoa já respondeu, na Falcon, os itens que a tarefa pede (os de antes do plano contam)
  PE.diagFeito = function(a, t){ const x = PE.NUM.tema[t.macro]; return !!x && x[0] >= ((a.feitos || {})[t.macro] || 0) + t.itens; };
  PE.diagSoma = function(){
    const o = {};
    PE.MATS.forEach(function(s){ let n = 0, c = 0; (PE.MAC[s] || []).forEach(function(m){ const x = PE.NUM.tema[m.c]; if(x){ n += x[0]; c += x[1]; } }); if(n >= 3) o[s] = { a: c, n: n }; });
    return o;
  };
  // o mesmo, tema por tema (quem testa o que já tinha estudado: o tema fraco volta para a leitura)
  // Aqui o resultado entra matéria por matéria: cada uma que fecha o teste já pode atualizar o plano, sem esperar as dos outros ciclos
  const temasTeste = function(a, V, s){ return (PE.MAC[s] || []).filter(function(m){ return m.itens && V.tema(s, m.c) > 0; }); };
  PE.diagPorMateria = function(a, P){
    const V = PE.jaVisto(a);
    // quem fez a prova (sem marcar o que já tinha estudado) também atualiza matéria por matéria (dono, 18/12/2026: antes o
    // botão só acendia com todas as matérias feitas, e quem ainda não tinha chegado a Português ficava parado). O resultado
    // da matéria entra no peso dela (a.diagRes); a.diagMats guarda quais já entraram
    if(!V && PE.temDiag(a)){
      const F = (P || PE.P).filas || {}, dm = a.diagMats || null, o = { prontas: [], aplicadas: [], faltam: [], porPeso: true };
      Object.keys(F).forEach(function(s){
        if(s.charAt(0) === '_') return;
        const ts = (F[s] || []).filter(function(t){ return t.tipo === 'diag'; }); if(!ts.length) return;
        // o plano que já tinha usado o diagnóstico inteiro (antes desta mudança) conta como todas as matérias já usadas
        if(dm ? dm[s] : a.diagAplicado){ o.aplicadas.push(s); return; }
        o[ts.every(function(t){ return PE.diagFeito(a, t); }) ? 'prontas' : 'faltam'].push(s);
      });
      return o;
    }
    if(!V || V.como !== 'diag') return null;
    const dt = a.diagTema || {}, o = { prontas: [], aplicadas: [], faltam: [] };
    PE.MATS.forEach(function(s){
      if(!PE.noPlano0(a, s) || !V.tem(s)) return;
      const tm = temasTeste(a, V, s); if(!tm.length) return;
      if(tm.every(function(m){ return dt[m.c]; })){ o.aplicadas.push(s); return; }
      const ts = (((P || PE.P).filas || {})[s] || []).filter(function(t){ return t.tipo === 'diag'; });
      o[ts.every(function(t){ return PE.diagFeito(a, t); }) ? 'prontas' : 'faltam'].push(s);
    });
    return o;
  };
  PE.diagAplicaMaterias = function(a, sigs){
    const V = PE.jaVisto(a), dt = Object.assign({}, a.diagTema), dr = Object.assign({}, a.diagRes), soma = PE.diagSoma(a), voltam = []; if(!V) return voltam;
    sigs.forEach(function(s){ temasTeste(a, V, s).forEach(function(m){ const x = PE.NUM.tema[m.c] || [0, 0]; dt[m.c] = [x[0], x[1]]; }); if(soma[s]) dr[s] = soma[s]; });
    a.diagTema = dt; a.diagRes = dr; a.diagAplicado = PE.HOJE;
    const W = PE.jaVisto(a); sigs.forEach(function(s){ temasTeste(a, W, s).forEach(function(m){ if(W.voltou(m.c)) voltam.push(m.t); }); });
    return voltam;
  };
  // endereço que a pessoa digita (curso, capa): só http ou https; e o que vai dentro de url( ) no estilo
  PE.urlSegura = function(u){ u = String(u || '').trim(); if(!u) return ''; if(!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u; try{ const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : ''; }catch(e){ return ''; } };
  PE.cssUrl = function(u){ return String(u || '').replace(/["'()\\\s<>]/g, function(c){ return '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'); }); };
  // sem horas pintadas ainda não há plano: o convite para o formulário
  PE.semPlanoHtml = function(a, onde){
    const ja = !!(a.apresentacao || a.nivel || a.idiomaProva || (a.materias && a.materias.length) || (a.cursos || []).length);
    return '<div class="pe-page pe-vazio"><span class="s-label">Plano de estudos · CACD</span><h1 class="s-title">' + (onde === 'crono' ? 'Cronograma' : 'O meu plano') + '</h1>' +
      '<p class="pe-lead">' + (ja ? 'Falta pintar a sua semana: com as horas de estudo, o plano ganha as datas.' : 'O plano diz o que estudar em cada dia, até o fim do edital. Ele nasce das suas respostas: as horas que você tem, o que já estudou, os seus materiais e o seu ritmo.') + '</p>' +
      '<div class="pe-acts"><button class="btn-primary" data-acao="irPasso" data-v="' + (ja ? 'semana' : 'plano') + '">' + (ja ? 'Continuar o formulário' : 'Começar o formulário') + '</button></div>' +
      '<p class="pe-mini">São 11 passos. Tudo se salva sozinho: dá para parar e continuar depois, em outro aparelho.</p></div>';
  };
  // ── as notas de prova, nos 5 jeitos da página Provas ("Sua evolução nos CACDs") ──
  // Máximo e regra de cada edição: dados oficiais (DOU), ver falcon_cacd_dados_oficiais. Itens por
  // matéria: questões da edição no banco (CE_ANO) x 4 itens. Na plataforma, os itens vêm da prova cadastrada.
  PE.PROVA = { 2020: { max: 73, erro: 0.5, banca: 'IADES' }, 2022: { max: 73, erro: 0.5, banca: 'IADES' }, 2023: { max: 73, erro: 0.5, banca: 'IADES' },
    2024: { max: 65, erro: 0.5, banca: 'Cebraspe' }, 2025: { max: 240, erro: 0.5, banca: 'Cebraspe' }, 2026: { max: 240, erro: 0.25, banca: 'Cebraspe' } };
  PE.MODOS_NOTA = [{ k: 'mat_ce', rot: 'Certos e erros por matéria', mat: true }, { k: 'mat_pontos', rot: 'Pontos por matéria', mat: true },
    { k: 'mat_pct', rot: '% por matéria', mat: true }, { k: 'pontos', rot: 'Total em pontos' }, { k: 'pct', rot: 'Total em %' }];
  PE.MATS_PROVA = ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP', 'ING'];
  PE.itensProva = function(ano, sig){ const q = (CE[sig] || {})[ano]; return q ? q * 4 : 0; };
  PE.totItens = function(ano){ return PE.MATS_PROVA.reduce(function(t, s){ return t + PE.itensProva(ano, s); }, 0); };
  const num = function(x){ if(x == null || x === '') return null; const v = Number(String(x).replace(',', '.')); return isNaN(v) ? NaN : v; };
  // { vazio } | { erro } | { pct, pontos, notas: { sig: % } | null }  (mesma conta do index.html: _calcDigitada)
  PE.calcProva = function(p){
    const R = PE.PROVA[p.ano] || { max: 0, erro: 0.5 }, tot = PE.totItens(p.ano), ppi = R.max && tot ? R.max / tot : null;
    if(p.modo === 'pontos' || p.modo === 'pct'){
      const v = num(p.total); if(v == null) return { vazio: true };
      if(isNaN(v)) return { erro: 'Confira a nota.' };
      if(p.modo === 'pontos') return Math.abs(v) > R.max ? { erro: 'Vai até ' + R.max + ' pontos.' } : { pct: v / R.max * 100, pontos: v, notas: null };
      return Math.abs(v) > 100 ? { erro: 'Vai de 0 a 100%.' } : { pct: v, pontos: R.max ? v / 100 * R.max : null, notas: null };
    }
    let pts = 0, vaz = 0; const notas = {};
    for(let i = 0; i < PE.MATS_PROVA.length; i++){
      const s = PE.MATS_PROVA[i], it = PE.itensProva(p.ano, s); if(!it) continue;
      const l = (p.linhas || {})[s] || {}, a = num(l.a), b = num(l.b);
      if(a == null && b == null){ vaz++; continue; }
      let pt;
      if(p.modo === 'mat_ce'){
        const ce = a || 0, er = b || 0;
        if(ce < 0 || er < 0 || ce % 1 || er % 1) return { erro: 'Confira ' + s + ': certos e erros são números inteiros.' };
        if(ce + er > it) return { erro: 'Confira ' + s + ': certos e erros somam mais que os ' + it + ' itens.' };
        pt = ce - er * R.erro;
      } else if(p.modo === 'mat_pontos'){
        if(isNaN(a) || Math.abs(a) > it * ppi) return { erro: 'Confira ' + s + ': vai até ' + dec(it * ppi, 2) + ' pontos.' };
        pt = a / ppi;
      } else {
        if(isNaN(a) || Math.abs(a) > 100) return { erro: 'Confira ' + s + ': vai de 0 a 100%.' };
        pt = a / 100 * it;
      }
      pts += pt; notas[s] = Math.round(pt / it * 1000) / 10;
    }
    if(!Object.keys(notas).length) return { vazio: true };
    if(vaz) return { erro: 'Preencha todas as matérias, ou use o total.' };
    return { pct: pts / tot * 100, pontos: ppi ? pts * ppi : null, notas: notas };
  };
  // as provas antigas (só %) viram "% por matéria"; cada prova guarda as notas por matéria já calculadas
  PE.normalizaProva = function(p){
    if(!p.modo) p.modo = 'mat_pct';
    if(p.modo === 'mat_pct' && !p.linhas && p.notas){ p.linhas = {}; Object.keys(p.notas).forEach(function(s){ p.linhas[s] = { a: p.notas[s] }; }); }
    p.linhas = p.linhas || {};
    const r = PE.calcProva(p); p.res = r; p.notas = r.notas || {};
    return p;
  };

  // "Mostre como você estuda hoje": pincéis com as cores das matérias (o plano não copia esta grade;
  // ela mostra à diretora de onde a pessoa parte)
  PE.HOJE_PINCEL = { h: 'HB', m: 'HM', p: 'PI', g: 'GEO', c: 'ECO', d: 'DIR', i: 'DIP', l: 'LP', n: 'ING', f: 'IDI2', r: 'REV' };
  // o segundo idioma pode ser "Ainda não sei" (nsei): aí o nome e a cor vêm dos idiomas que o plano roda (PE.idiomas2)
  PE.corHoje = function(ch, a){ const s = PE.HOJE_PINCEL[ch]; return s === 'IDI2' ? PE.COR[a ? PE.idiomas2(a)[0] : 'FRA'] : PE.COR[s]; };
  PE.nomeHoje = function(ch, a){ const s = PE.HOJE_PINCEL[ch]; return s === 'IDI2' ? (a ? PE.idiomas2(a).map(function(x){ return PE.NOME[x]; }).join(' ou ') : 'Terceiro idioma') : s === 'REV' ? 'Revisão' : PE.NOME[s].split(' · ')[0]; };

  // técnicas: quem está começando recebe as do método para iniciante, pelas horas da semana
  // (regra da maquete: "comece pelo simples", Volume III, seção 2.2; a diretora pode trocar)
  PE.tecnicasPadrao = function(a){ const h = PE.horasSemana(a), t = { caderno: true, questoes: true, evocacao: true }; if(h >= 15){ t.diario = true; t.marcatexto = true; } return t; };

  PE.NIVEIS = { nunca: 'Nunca fiz a prova', semestudo: 'Fiz a prova sem estudar', primeira: 'Estudei e não passei da 1ª fase', segunda: 'Passei para a 2ª fase' };
  PE.NIVEL_IDIOMA = { nenhum: 'não sei', basico: 'básico', intermediario: 'intermediário', avancado: 'avançado', fluente: 'fluente' };
  // a etiqueta do nível, com a cor dele. O código (A1 a C2) é o do Quadro Europeu e só existe quando veio de um exercício
  PE.nivelTag = function(nivel, cefr){
    const ok = { basico: 1, intermediario: 1, avancado: 1, fluente: 1 }[nivel];
    return '<span class="pe-tag' + (ok ? ' pe-nv pe-nv-' + nivel : '') + '">' + (cefr ? '<b>' + PE.esc(cefr) + '</b> ' : '') + PE.esc(PE.NIVEL_IDIOMA[nivel] || nivel) + '</span>';
  };

  PE.cursoDe = function(a, sig){
    // o curso de fora que a pessoa marcou para a matéria (o da lista do mercado ou o que ela escreveu)
    for(let i = 0; i < (a.cursos || []).length; i++){
      const c = a.cursos[i], ref = c.ref ? PE.ADM.cursos.find(function(x){ return x.id === c.ref; }) : null;
      const mats = c.mats || (ref ? ref.mats : []);
      if(mats.indexOf(PE.SIG[sig] || sig) >= 0) return ref ? { nome: ref.curso, empresa: ref.empresa, link: c.link || '', capa: c.capa || '' } : { nome: c.livre, empresa: '', link: c.link || '', capa: c.capa || '' };
    }
    return null;
  };
  // capa de um livro da bibliografia (conteudo.sources); sem capa, o título e o autor no lugar dela
  PE.capaLivro = function(o, w){
    const h = Math.round(w * 1.5), m = 'width:' + w + 'px;height:' + h + 'px';
    if(o.capa) return '<img class="pe-capa" src="' + esc(o.capa) + '" alt="Capa de ' + esc(o.t) + '" loading="lazy" decoding="async" style="' + m + '">';
    return '<span class="pe-capa pe-capa-tipo" style="' + m + '" role="img" aria-label="' + esc(o.t) + '"><b>' + esc(o.t) + '</b><i>' + esc((o.a || '').split(',')[0]) + '</i></span>';
  };
  // o aviso no alto dos livros de cada matéria (pedido 30, 14/12/2026; texto suavizado a pedido do dono em 15/12: nada de "não precisa"), no Meu plano; o PDF usa os mesmos (pdf-textos, biblio.modulos)
  PE.LIVROS_AVISO = {
    com: 'Como você tem esta matéria na Falcon, já tem um material que cobre todo o edital, feito com base nas especificidades da prova. Estes livros são recomendados para quem tem mais tempo e/ou quer ir além.',
    sem: 'Você não tem esta matéria na Falcon. Saiba que o material da Falcon, sozinho, cobre todo o edital. Se não puder ou não quiser tê-lo, vai precisar dos livros básicos mais recomendados para a prova: em cada módulo, um livro "para começar" basta.'
  };
  // os temas do PDF do plano (pdf.js); de fábrica só o Passaporte sai, os outros o admin liga (PE.ADM.pdfTemas, 15/12/2026)
  PE.PDF_TEMAS = [
    { id: 'classico', nome: 'Falcon clássico', ideia: 'Papel claro e as fontes da plataforma: o mesmo jeito do Baixar texto para estudo.' },
    { id: 'caderno', nome: 'Caderno', ideia: 'O plano como o caderno que você vai escrever: cada linha em cima da pauta, fotos coladas com fita e bilhetes à mão.' },
    { id: 'passaporte', nome: 'Passaporte', ideia: 'Um passaporte por temporada: cada ciclo é um visto colado, cada matéria tem a página de identificação e o selo dela, cada livro é um selo, e a diretora confere na página de Observações.' }
  ];
  PE.livroDe = function(id){ return (window.PlanoDados.BIBLIO.obras || []).find(function(o){ return o.id === +id; }); };
  // ── os livros de cada módulo (etapa 7): primeiro os de começar, depois os de aprofundar ──
  PE.autores = function(o){ const l = String(o.a || '').split(', ').filter(Boolean); return l.length > 2 ? l[0] + ' e outros' : l.join(' e '); };
  PE.livroTxt = function(o){ const a = PE.autores(o); return '"' + o.t + '"' + (a ? ', de ' + a : ''); };
  PE.livrosDe = function(sig){
    const s = PE.SIG[sig] || sig, L = (window.PlanoDados.LIVROS || {})[s] || [];
    return [{ id: null, mod: 'A matéria inteira' }].concat((window.PlanoDados.ESTRUTURA || {})[s] || []).map(function(m){
      const l = L.filter(function(x){ return x.mod === m.id; });
      return { id: m.id, nome: m.mod, base: l.filter(function(x){ return x.base; }), mais: l.filter(function(x){ return !x.base; }) };
    }).filter(function(g){ return g.base.length || g.mais.length; });
  };
  // o módulo de um capítulo (módulo sem capítulos: o id é o do módulo, negativo) ou de um nome de módulo
  PE.moduloDe = function(sig, cap, nome){
    const m = ((window.PlanoDados.ESTRUTURA || {})[PE.SIG[sig] || sig] || []).find(function(x){ return cap != null ? x.caps.some(function(c){ return String(c.id) === String(cap); }) : nome != null && PE.modNome(sig, x.mod) === PE.modNome(sig, nome); });
    return m ? m.id : null;
  };
  // o livro que a tarefa indica num módulo: o primeiro de começar que cobre o módulo inteiro; sem ele, o da matéria inteira
  PE.livroDoModulo = function(sig, mod){
    const g = PE.livrosDe(sig), de = function(id){ const x = g.find(function(y){ return y.id === id; }); return x ? x.base.find(function(y){ return !y.parcial; }) : null; };
    const x = (mod != null && de(mod)) || de(null); return x ? x.o : null;
  };
  // o livro da pessoa para uma matéria ou, com mod, para um módulo dela: { o: obra, livre: nome escrito, parcial: cobre só uma parte }.
  // A lista da equipe diz onde cada obra serve: História do Brasil também está cadastrada em Economia, mas não é por ela que se
  // estuda Microeconomia. A obra que não está em lista nenhuma, e a que a pessoa escreveu, valem na matéria delas
  PE.livroDaPessoa = function(a, sig, mod){
    const sg = PE.SIG[sig] || sig, L = window.PlanoDados.LIVROS || {}, acha = [];
    (a.livros || []).forEach(function(x){
      const o = x.id ? PE.livroDe(x.id) : null, poe = function(n, parcial){ acha.push({ n: n, o: o, livre: o ? '' : x.livre || '', parcial: !!parcial }); };
      if((o ? o.m : x.mats || []).indexOf(sg) < 0) return;
      if(!o || !Object.keys(L).some(function(k){ return L[k].some(function(l){ return l.o.id === o.id; }); })){ poe(2); return; }
      (L[sg] || []).forEach(function(l){
        if(l.o.id !== o.id) return;
        if(l.mod === null){ if(!l.parcial) poe(l.base ? 1 : 3); } else if(l.mod === mod) poe(l.parcial ? 4 : 0, l.parcial);
      });
    });
    return acha.sort(function(x, y){ return x.n - y.n; })[0] || null;
  };
  PE.livroNome = function(l){ return l.o ? l.o.t + (l.o.a ? ' (' + PE.autores(l.o) + ')' : '') : l.livre; };
  // mod: o módulo da tarefa. Quem não tem curso nem livro que sirva recebe também o livro por onde começar
  PE.materialDe = function(a, sig, mod){
    const c = PE.cursoDe(a, sig); if(c) return c.nome + (c.empresa ? ' (' + c.empresa + ')' : '');
    const l = PE.livroDaPessoa(a, sig, mod), o = mod === undefined || l && !l.parcial ? null : PE.livroDoModulo(sig, mod);
    if(l) return 'livro ' + PE.livroNome(l) + (l.parcial ? ', no que ele cobre' + (o ? ', e por ' + PE.livroTxt(o) : '') : '');
    return (a.material || 'seu material') + (o ? ', ou por ' + PE.livroTxt(o) : '');
  };

  // ── estado da tela ──
  const ST = PE.ST = { persona: 'eu', papel: 'aluno', aba: 'plano', ticks: {}, diaVer: PE.HOJE, calMes: PE.HOJE.slice(0, 7), abrir: {}, sala: null, adm: 'unidades', form: 0, macroVer: 'HB' };
  PE.A = function(){ return PE.PERSONAS[ST.persona]; };

  // ── o segundo idioma (decisão 8): na prova de 2026 só um conta, Espanhol OU Francês ──
  // "Ainda não sei": a estratégia da redação decide (aprimorar o melhor ou desenvolver o pior); sem ela, os dois.
  const NIVEL_N = PE.NIVEL_N = { nenhum: 0, basico: 1, intermediario: 2, avancado: 3, fluente: 4 };
  // v5: o nível que vale (item 2): o teste de redação, quando feito, vale mais que o declarado no formulário
  PE.nivelDe = function(a, sig){
    const t = a.redacao && a.redacao.feito && (a.redacao.niveis || {})[sig];
    if(t) return { nivel: t, fonte: 'teste' };
    const d = (a.niveis || {})[sig];
    if(d) return { nivel: d, fonte: 'declarado' };
    return { nivel: sig === 'LP' ? 'intermediario' : 'basico', fonte: 'padrao' };
  };
  // v5 (item 3): 'ambos' = estudar Espanhol E Francês. O motivo é estratégico: quando o 4º idioma sai da
  // prova, historicamente ele volta, e quem já estudou os dois não atrasa a preparação (o dono, 11/12).
  // A inscrição de 2026 aceitou só um (edital, subitem 4.1.1).
  PE.idiomas2 = function(a){
    if(a.idiomaProva === 'ambos') return ['ESP', 'FRA'];
    if(a.idiomaProva === 'ESP' || a.idiomaProva === 'FRA') return [a.idiomaProva];
    const e = (a.redacao || {}).estrategia, nE = NIVEL_N[(a.niveis || {}).ESP] || 0, nF = NIVEL_N[a.niveis.FRA] || 0;
    if(e === 'melhor') return [nF > nE ? 'FRA' : 'ESP'];
    if(e === 'pior') return [nF > nE ? 'ESP' : 'FRA'];
    return ['ESP', 'FRA'];
  };
  PE.IDIOMAS = ['ING', 'ESP', 'FRA'];
  // as matérias dos ciclos: o Ciclo Ubique (recomendação do Marcílio) ou os ciclos que a pessoa montou (v4)
  // pergunta do formulário (passo 7): com correção profissional, o texto vai para a correção; sem, a autocorreção comparada
  PE.textoCorrecao = function(a){ return a.correcao === 'sim' ? 'mandar para a sua correção profissional e, quando voltar, comparar com o padrão de resposta da banca' : 'fazer a autocorreção comparada: o seu texto ao lado do padrão de resposta da banca, ponto por ponto'; };
  // ── v6 (R5-9): o plano pode ser só de algumas matérias (a.materias; null = todas) ──
  // PE.matsDoPlano(a): as matérias do plano, na ordem de PE.MATS, e depois os idiomas. Com todas: as 8 e os idiomas
  // de hoje (Inglês e o idioma da prova). Com a lista: só o que está nela (os idiomas e o Português só se escolhidos).
  // PE.noPlano0(a, s): a matéria s (LPL e RED contam como LP) está no plano?
  PE.matsDoPlano = function(a){
    if(!a || !a.materias || !a.materias.length) return PE.MATS.concat(['ING'].concat(a ? PE.idiomas2(a) : []));
    const l = a.materias.map(function(s){ return PE.SIG[s] || s; });
    return PE.MATS.filter(function(s){ return l.indexOf(s) >= 0; }).concat(PE.IDIOMAS.filter(function(s){ return l.indexOf(s) >= 0; }));
  };
  PE.noPlano0 = function(a, s){ return !a.materias || !a.materias.length || PE.matsDoPlano(a).indexOf(PE.SIG[s] || s) >= 0; };
  PE.ciclosDe = function(a){
    // ciclo sem matéria não entra no plano (o formulário avisa); se todos estiverem vazios, vale o Ciclo Ubique.
    // v6: só as matérias do plano; o ciclo que fica sem nenhuma sai
    const dentro = function(c){ return Object.assign({}, c, { mats: c.mats.filter(function(s){ return PE.noPlano0(a, s); }) }); };
    const meus = a.ciclosModo === 'meus' ? (a.ciclosMeus || []).filter(function(c){ return (c.mats || []).length; }).map(dentro).filter(function(c){ return c.mats.length; }) : [];
    if(meus.length) return meus.map(function(c, i){ return { n: i + 1, nome: c.nome || 'Ciclo ' + (i + 1), mats: c.mats.slice(), meu: true }; });
    return PE.CICLOS.filter(function(c){ return !c.final; }).map(dentro).filter(function(c){ return c.mats.length; });
  };

  // ── "Em sequência" (pedido 28, 14/12/2026): 2, 3 ou 4 matérias por vez ──
  // Uma acaba, é revisada, e a próxima da fila entra. Português e os idiomas andam em paralelo, e as que já terminaram
  // voltam toda semana numa revisão curta. a.porVez = quantas por vez (vazio = a sugestão, pelas horas da semana);
  // a.filaSeq = a ordem da fila (vazio = a do Ciclo Ubique).
  PE.porVezSug = function(a){ const h = PE.horasSemana(a); return h < 20 ? 2 : h < 30 ? 3 : 4; };
  // a sugestão que vale no plano é a das horas do formulário: arrumar os blocos da semana não muda quantas matérias andam por vez
  PE.porVez = function(a){
    const b = PE.blocosDe(a);
    return [2, 3, 4].indexOf(+a.porVez) >= 0 ? +a.porVez : PE.porVezSug(b && b.grade0 ? Object.assign({}, a, { blocos: null, grade: b.grade0 }) : a);
  };
  // o jeito de estudar em palavras
  PE.MODO_ROT = { ciclos: 'Em ciclos', sequencia: 'Em sequência', integrado: 'Integrado' };
  PE.modoEst = function(a){ return PE.MODO_ROT[a.modo] ? a.modo : 'ciclos'; };
  PE.jeitoRot = function(a, P){ const m = PE.modoEst(a); return PE.MODO_ROT[m] + (m === 'sequencia' ? ', ' + ((P && P.porVez) || PE.porVez(a)) + ' matérias por vez' : ''); };
  PE.filaSeq = function(a){
    const pad = PE.CICLOS.filter(function(c){ return !c.final; }).reduce(function(l, c){ return l.concat(c.mats); }, []).filter(function(s){ return PE.MATS.indexOf(s) >= 0 && s !== 'LP'; });
    return (a.filaSeq || []).filter(function(s, i, l){ return pad.indexOf(s) >= 0 && l.indexOf(s) === i; }).concat(pad.filter(function(s){ return (a.filaSeq || []).indexOf(s) < 0; })).filter(function(s){ return PE.noPlano0(a, s); });
  };
  // (com a revisão da semana ligada, as matérias prontas entram nela; o tempo só cresce se ele for menor que o delas)
  PE.revComProntas = function(a, rs){
    const l = (rs.lista || []).slice(), falta = PE.revProntas(a) - (rs.min || 0); if(falta <= 0) return rs;
    if(l.length) l[0] = Object.assign({}, l[0], { min: l[0].min + falta }); else l.push({ dia: rs.dia, min: falta });
    return Object.assign({}, rs, { min: rs.min + falta, lista: l });
  };
  PE.revProntas = function(a){ const L = PE.ADM.revProntas; return Math.max(L[0], Math.min(L[1], Math.round(PE.horasSemana(a) * 2.4 / 15) * 15)); };
  // as palavras de cada jeito nas telas: o plano se divide em ciclos, em etapas ou em fases
  PE.parte = function(a){
    const m = PE.modoEst(a);
    return m === 'ciclos' ? { n: 'ciclo', ns: 'ciclos', os: 'Os ciclos', do: 'do ciclo' } : m === 'sequencia' ? { n: 'etapa', ns: 'etapas', os: 'As etapas', do: 'da etapa' } : { n: 'fase', ns: 'fases', os: 'As fases', do: 'da fase' };
  };
  // quem entra e quem termina numa etapa (só as matérias da fila; Português e os idiomas andam em paralelo)
  PE.etapaInfo = function(P, f){
    const l = P.fases.filter(PE.ehEtapa), i = l.indexOf(f), da = function(x){ return x ? x.mats.filter(function(s){ return s !== 'LP' && s !== 'LPL' && s !== 'RED'; }) : []; }, meu = da(f), ant = da(l[i - 1]), prox = da(l[i + 1]);
    return { i: i, ultima: i === l.length - 1, mats: meu, entra: meu.filter(function(s){ return ant.indexOf(s) < 0; }), acaba: meu.filter(function(s){ return prox.indexOf(s) < 0; }), prontas: f.prontas || [] };
  };
  PE.nomes = function(l){ const n = l.map(function(s){ return (PE.NOME[s] || s).split(' · ')[0]; }); return n.length > 1 ? n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1] : n[0] || ''; };
  PE.ehEtapa = function(f){ return !!f && f.tipo === 'estudo' && /^Etapa \d/.test(f.nome || ''); };

  // ── as filas ──
  const MIN_IDIOMA = { nenhum: 150, basico: 120, intermediario: 90, avancado: 75, fluente: 60 };
  // fez a prova = já tem nota de algum CACD: o plano começa cada ciclo pelo diagnóstico
  PE.fezProva = function(a){ return (a.provas || []).length > 0; };
  // quem começa pelo diagnóstico: quem tem nota de prova ou já deu uma volta no edital. Quem está no meio do edital só faz
  // se pedir, e só dos temas que já estudou (PE.jaVisto, abaixo)
  PE.temDiag = function(a){ const V = PE.jaVisto(a); return V ? V.como === 'diag' : PE.fezProva(a) || a.ponto === 'volta'; };

  // ── "já estava estudando" (pedido do dono, 13/12/2026) ──
  // Quem já venceu uma parte do edital marca o que estudou, pela estrutura curricular ou pelo edital, e o plano segue dali:
  // o que está marcado não volta como leitura, aula nem questões da primeira vez; volta na revisão do ciclo, na revisão do
  // bloco (quando o bloco ficou pela metade) e em todas as questões de prova do bloco.
  // a.ponto: 'comeco' | 'meio' | 'volta'. a.estudado = { jeito: 'estrutura' | 'edital', est: { HB: ['u05', 'c57'] },
  // ed: { HB: ['1.1.1', '1.11'] }, como: 'seguir' | 'diag', t: nº da temporada }. u = unidade da Falcon, c = capítulo inteiro.
  // Quem já deu a volta inteira (a.ponto = 'volta') faz o diagnóstico de tudo e, em a.voltaModo, escolhe: reler só o que não
  // ficou (o padrão) ou estudar tudo de novo ('tudo'). O teste conta com as respostas do Banco de questões: sem ele, 'tudo'.
  PE.PONTO = { comeco: 'Estou começando agora', meio: 'Já venho estudando, mas ainda não fechei o edital', volta: 'Já estudei o edital inteiro pelo menos uma vez' };
  // pedido 30 (14/12/2026): quem já vem estudando para a prova (marcou "meio" ou "volta" no passo 3; sem essa resposta, quem
  // já estudou e fez a prova, como em PE.perfil). Só essa pessoa vê o passo "Como você estuda hoje" do formulário: quem está
  // começando não tem uma semana de estudo para mostrar e fica só com "Sua semana"
  PE.jaEstuda = function(a){ return !!a && (a.ponto ? a.ponto !== 'comeco' : a.nivel === 'primeira' || a.nivel === 'segunda'); };
  const FILHOS = {}, filhos = function(c){ if(!FILHOS._ok){ Object.keys(window.PlanoDados.EDITAL_SUB || {}).forEach(function(x){ const p = x.split('.').slice(0, -1).join('.'); (FILHOS[p] = FILHOS[p] || []).push(x); }); FILHOS._ok = true; } return FILHOS[c] || []; };
  PE.subtopicos = filhos;
  const media = function(l){ return l.length ? l.reduce(function(x, y){ return x + y; }, 0) / l.length : 0; };
  // a marca de uma unidade: a pronta, pelo número (u21); a prevista, pela linha dela na ementa (p57), que não muda quando a
  // unidade de verdade sai com outro número
  PE.chavesJa = function(sg, n){ const u = PE.unReal(sg, n), p = u ? null : PE.prevUn(sg, n); return p && p.pv ? ['p' + p.pv] : ['u' + n].concat(u && u.pv ? ['p' + u.pv] : []); };
  const marcada = function(m, sg, n){ return PE.chavesJa(sg, n).some(function(k){ return m[k]; }); };
  PE.chaveJa = function(sg, n){ return PE.chavesJa(sg, n)[0]; };
  // quanto de cada capítulo, unidade e tema do edital a pessoa já viu (0 a 1)
  PE.jaVisto = function(a){
    const volta = a.ponto === 'volta' && a.voltaModo !== 'tudo' && !!a.banco, e = volta ? { como: 'diag' } : a.estudado;
    if(!volta && (a.ponto !== 'meio' || !e || (e.t || 1) !== (a.temporadasFeitas || 0) + 1)) return null;
    const ed = e.jeito === 'edital', marca = (ed ? e.ed : e.est) || {}, cx = {}, raiz = function(c){ return c.split('.').slice(0, 2).join('.'); };
    if(!volta && !Object.keys(marca).some(function(s){ return (marca[s] || []).length; })) return null;
    const dados = function(sg){
      if(cx[sg]) return cx[sg];
      const m = {}; (marca[sg] || []).forEach(function(k){ m[k] = true; });
      const cob = function(c){ if(volta || m[c] || (c.split('.').length > 2 && m[c.split('.').slice(0, -1).join('.')])) return 1; return media(filhos(c).map(cob)); };
      const caps = PE.capsDe(sg).map(function(c){ return { c: c, fr: volta ? 1 : ed ? media(c.ed.map(cob)) : m['c' + c.id] ? 1 : media(c.todas.map(function(u){ return marcada(m, sg, u) ? 1 : 0; })) }; });
      return (cx[sg] = { m: m, cob: cob, caps: caps });
    };
    // o diagnóstico mostrou que o tema não ficou (menos de 60%, o mesmo corte da Temporada 2): ele volta a ser estudado
    const corte = (PE.ADM.t2Limites || {}).calma || 60, testa = e.como === 'diag' && !!a.banco, dt = testa ? a.diagTema || {} : {};
    const V = { como: testa ? 'diag' : 'seguir', volta: volta, jeito: ed ? 'edital' : 'estrutura',
      voltou: function(macro){ const x = dt[macro]; return !!x && x[0] >= 3 && x[1] / x[0] * 100 < corte; },
      tem: function(sg){ return volta || dados(sg).caps.some(function(x){ return x.fr > 0; }) || (ed && (marca[sg] || []).length > 0); },
      cap: function(sg, id){ const x = dados(sg).caps.find(function(y){ return String(y.c.id) === String(id); }); return x ? x.fr : 0; },
      // a unidade: marcada, ou o capítulo dela inteiro (pelo edital, todos os tópicos do capítulo)
      // a que não está em capítulo nenhum vai com o módulo dela
      un: function(sg, n, macro, mod){ const d = dados(sg), x = d.caps.find(function(y){ return y.c.todas.indexOf(n) >= 0; }); return volta || marcada(d.m, sg, n) || (x ? x.fr > 0.98 : (ed && !!macro && d.cob(macro) > 0.98) || (!!mod && media(V.mod(sg, mod)) > 0.98)); },
      mod: function(sg, mod){ return dados(sg).caps.filter(function(x){ return x.c.mod === mod; }).map(function(x){ return x.fr; }); },
      // o tema do edital. semUn: só a parte dele que as unidades da Falcon ainda não cobrem
      tema: function(sg, c, semUn){
        const d = dados(sg); if(volta) return 1; if(ed && !semUn) return d.cob(c);
        const l = []; d.caps.forEach(function(x){ if(!semUn || !x.c.todas.length) x.c.ed.forEach(function(y){ if(raiz(y) === c) l.push(ed ? d.cob(y) : x.fr); }); });
        return l.length ? media(l) : semUn ? V.tema(sg, c) : 0;
      } };
    return V;
  };
  // tira da fila o que a pessoa já estudou. O que sai fica em f._ja: as revisões do ciclo e do bloco continuam contando com ele
  function seguirDali(f, a){
    const V = PE.jaVisto(a), ja = {}, NAO = { marco: 1, revbloco: 1, diag: 1, lista: 1, redacao: 1, idioma: 1 }, ESTUDO = { leitura: 1, aula: 1, questoes: 1, topico: 1, itens: 1 };
    Object.defineProperty(f, '_ja', { value: ja, enumerable: false });
    if(!V) return;
    Object.keys(f).forEach(function(s){
      const sg = PE.SIG[s] || s; if(s === 'RED' || PE.IDIOMAS.indexOf(s) >= 0 || !V.tem(sg)) return;
      const comUn = {}, prev = {}; f[s].forEach(function(t){ if(t.un && t.macro && !t.prevista) comUn[t.macro] = true; if(t.prevista && t.ementa != null) (prev[t.mod] = prev[t.mod] || []).push(t.un); });
      // a unidade prevista da ementa (História Mundial) ainda não tem capítulo: vale o lugar dela na era
      const daEra = function(t){ const l = prev[t.mod], fr = V.mod(sg, t.mod), i = l.indexOf(t.un); return fr.length ? fr[Math.min(fr.length - 1, Math.floor((i + 0.5) * fr.length / l.length))] : 0; };
      const visto = function(t){
        if(t.macro && V.voltou(t.macro)) return 0;
        if(t.un) return t.prevista && t.ementa != null ? (daEra(t) > 0.98 ? 1 : 0) : V.un(sg, t.un, t.macro, t.mod) ? 1 : 0;
        if(t.cap != null) return V.cap(sg, t.cap);
        if(t.modulo) return media(V.mod(sg, t.mod));
        return t.macro ? V.tema(sg, t.macro, !!comUn[t.macro] && t.mod !== 'Itens de prova por tema') : 0;
      };
      const fica = [], foi = [], fim = [];
      f[s].forEach(function(t){
        const v = NAO[t.tipo] || t.refaz ? 0 : visto(t), parte = t.tipo === 'topico' || t.tipo === 'itens';
        if(v > 0.98){ foi.push(t); return; }
        const it = parte && t.itens ? Math.round(t.itens * (1 - v)) : t.itens, min = !parte || !v ? t.min : t.tipo === 'itens' ? M.minItens(it, a.ritmo) : Math.max(30, Math.round(t.min * (1 - v) / 15) * 15);
        if(parte && v > 0 && min < t.min){ foi.push(Object.assign({}, t, { id: t.id + '-ja', min: t.min - min })); if(t.tipo !== 'itens' || it > 0) fica.push(Object.assign({}, t, { min: min, resta: true }, t.itens ? { itens: it } : {})); return; }
        fica.push(t);
      });
      if(!foi.length) return;
      // o bloco que a pessoa já tinha fechado não tem de novo a revisão do fim do bloco; as questões de prova dele vão para
      // o fim da matéria, antes da revisão do ciclo
      const aberto = {}; fica.forEach(function(t){ if(ESTUDO[t.tipo] && !t.refaz) aberto[t.mod] = true; });
      const tinha = {}; foi.forEach(function(t){ tinha[t.mod] = true; });
      f[s] = fica.filter(function(t){
        if(aberto[t.mod] || !tinha[t.mod] || !(t.tipo === 'marco' && !t.diagFim || t.tipo === 'revbloco' || t.refaz)) return true;
        if(t.refaz) fim.push(Object.assign({}, t, { antes: true }));
        return false;
      }).concat(fim);
      ja[s] = foi;
    });
  }
  // por onde o plano segue, matéria por matéria (a tela, a Sala e o PDF usam as mesmas palavras)
  PE.jaLinhas = function(a){ return PE.jaResumo(a).map(function(x){ return [PE.NOME[x.sig], x.tudo ? 'já estudada inteira: o plano vai para as questões de prova e as revisões' : 'segue por ' + (/^[A-Z]{2,3} \d/.test(x.segue) ? x.segue : '"' + x.segue + '"') + (x.n ? ' (' + x.n + ' de ' + x.de + ' capítulos já estudados)' : '')]; }); };
  // uma frase para a diretora: de onde a pessoa parte
  PE.jaFrase = function(a){
    const V = PE.jaVisto(a); if(!V) return a.ponto === 'volta' ? 'Já deu uma volta no edital e quer estudar tudo de novo, com o diagnóstico antes. ' : '';
    if(V.volta) return 'Já deu uma volta no edital: faz o diagnóstico e relê só o que não ficou. ';
    const l = PE.jaResumo(a); return 'Já vinha estudando ' + l.slice(0, 4).map(function(x){ return PE.NOME[x.sig]; }).join(', ') + (l.length > 4 ? ' e mais ' + (l.length - 4) : '') + ': o plano segue de onde a pessoa parou' + (V.como === 'diag' ? ', depois de um teste do que ela já estudou' : '') + '. ';
  };
  // em palavras, por matéria: quanto já foi e por onde o plano segue. [{ sig, n, de, tudo, segue }]
  PE.jaResumo = function(a){
    const V = PE.jaVisto(a); if(!V) return [];
    return PE.MATS.filter(function(s){ return PE.noPlano0(a, s) && V.tem(s); }).map(function(s){
      const l = PE.capsDe(s).filter(function(c){ return c.ed.length; }), fr = l.map(function(c){ return V.cap(s, c.id); }), i = fr.findIndex(function(x){ return x <= 0.98; }), c = l[i];
      let segue = c ? c.t : null; const us = c && a.falcon[s] ? c.todas.filter(function(u){ return !V.un(s, u); }) : [], u = us.length && us.length < c.todas.length ? PE.unReal(s, us[0]) || PE.prevUn(s, us[0]) : null;
      if(u) segue = s + ' ' + us[0] + ' · ' + u.t;
      return { sig: s, n: fr.filter(function(x){ return x > 0.98; }).length, de: l.length, tudo: i < 0, segue: segue };
    });
  };
  // v6: os idiomas do plano (com a lista de matérias, só os escolhidos)
  PE.idiomasDoPlano = function(a, ids){ return a.materias && a.materias.length ? ids.filter(function(s){ return PE.noPlano0(a, s); }) : ids; };
  // v6 (D5): os capítulos da estrutura da Falcon de uma matéria, na ordem, com o módulo
  PE.capsDe = function(sg){
    const out = [];
    ((window.PlanoDados.ESTRUTURA || {})[sg] || []).forEach(function(m){ m.caps.forEach(function(c){ out.push({ id: c.id, t: c.t, mod: m.mod, ed: (c.ed || []).slice(), fonte: c.fonte, un: (c.un || []).slice(), pv: (c.pv || []).slice(), todas: (c.todas || c.un || []).slice() }); }); });
    return out;
  };
  // ── o peso do que cai no tempo de cada unidade (14/12/2026) ──
  // A leitura de uma unidade ganha ou perde tempo conforme o que ela cobra para o tamanho que tem, até o limite (50% de
  // fábrica); o total da matéria não muda, o tempo só troca de lugar. A cobrança usa os pesos da equação dos temas (todas as
  // provas, as últimas 10 e as últimas 5), sem a constância. Só a 1ª fase entra na conta, e só a leitura muda: aula e questão têm
  // tempo próprio. A unidade sem item de prova ligado fica com o tempo do tamanho dela. Ligado de fábrica; quem desliga ou
  // muda o limite de uma matéria é a diretora (ajustes.pesoCai). O aluno vê só o jeito de ler (PE.JEITO).
  PE.PESO_LIM = 0.5;
  PE.pesoCai = function(a, s){ const x = a.pesoCai || {}, l = (x.lim || {})[PE.SIG[s] || s]; return x.ligado === false ? 0 : l == null ? PE.PESO_LIM : l; };
  // us = [{ n, par, it: [todas, últimas 10, últimas 5] }]; devolve as mesmas, com f (quanto o tempo muda; 1 = nada) e jeito
  PE.pesoLeitura = function(us, lim){
    const c = PE.ADM.coef, K = [c.h, c.r10, c.r5], L = us.filter(function(u){ return u.par > 0 && u.it && u.it[0] > 0; });
    us.forEach(function(u){ u.f = 1; u.jeito = ''; });
    if(!(lim > 0) || L.length < 2) return us;
    const S = function(f){ return L.reduce(function(t, u){ return t + f(u); }, 0); }, tp = S(function(u){ return u.par; }), T = [0, 1, 2].map(function(j){ return S(function(u){ return u.it[j]; }) || 1; });
    L.forEach(function(u){ u.q = Math.sqrt(K.reduce(function(t, k, j){ return t + k * u.it[j] / T[j]; }, 0) / (u.par / tp)); });
    const f = function(u, k){ return Math.max(1 - lim, Math.min(1 + lim, k * u.q)); };
    let de = 0.01, ate = 50; for(let i = 0; i < 60; i++){ const k = (de + ate) / 2; if(S(function(u){ return u.par * f(u, k); }) > tp) ate = k; else de = k; }
    L.forEach(function(u){ u.f = f(u, de); u.jeito = M.jeitoDe(u.f); delete u.q; });
    return us;
  };
  // as unidades da Falcon de uma matéria, com os itens de prova de cada uma (na prevista, a estimativa do tema)
  PE.pesoUnidades = function(a, s, unidades){
    const sg = PE.SIG[s] || s;
    return PE.pesoLeitura((unidades || PE.unidadesDe(sg, a)).map(function(u){ const i = PE.itensUn(sg, u.n); return { n: u.n, t: u.t, par: u.par, prevista: !!u.prevista, it: i ? [i.provas, i.ult10, i.ult5] : null }; }), PE.pesoCai(a, s));
  };
  function pesaLeitura(f, a, an){
    Object.keys(an).forEach(function(s){
      if(!f[s]) return; const lim = PE.pesoCai(a, s);
      // sem a Falcon, o tempo do capítulo já sai do peso do tema; aqui só se tira o jeito de ler, se a diretora desligou
      if(!a.falcon[PE.SIG[s] || s]){ if(!lim) f[s] = f[s].map(function(t){ return t.jeito ? Object.assign({}, t, { jeito: '' }) : t; }); return; }
      if(!lim) return;
      const por = {}; PE.pesoUnidades(a, s, an[s].unidades).forEach(function(u){ if(u.f !== 1) por[u.n] = u; });
      f[s] = f[s].map(function(t){ const u = t.tipo === 'leitura' && por[t.un]; return u ? Object.assign({}, t, { min: Math.max(5, Math.round(t.min * u.f)) }, u.jeito ? { jeito: u.jeito } : {}) : t; });
    });
  }
  // o que o aluno lê: o jeito de ler em cada tarefa e, no primeiro dia da unidade, por quê
  PE.JEITO = {
    atenta: { nome: 'Leitura atenta', como: ' em leitura atenta, com notas no Caderno', frase: 'este assunto cai mais: leia com calma, anote e volte aos trechos difíceis' },
    fluida: { nome: 'Leitura fluida', como: ' em leitura fluida, com o essencial no Caderno', frase: 'este assunto cai menos: leia no seu embalo, com tranquilidade, e anote só o essencial' }
  };
  PE.jeitoTxt = function(it){ const j = PE.JEITO[it.t.jeito]; return !j || it.parte > 1 || (it.t.p0 || 1) > 1 ? '' : j.frase; };
  const jeitoComo = function(t){ const j = PE.JEITO[t.jeito]; return j ? j.como : ', com notas no Caderno'; };

  function filas(a){
    const r = a.ritmo, f = {}, an = {}, cortes = a._cortes || [];
    const modo = cortes.indexOf('brainstorm') >= 0 ? 'brainstorm' : a.discModo || 'brainstorm';
    const c5 = cortes.indexOf('ult5') >= 0, c10 = c5 || cortes.indexOf('ult10') >= 0, voo = cortes.indexOf('sobrevoo') >= 0;
    // v6 (R5-9): só as matérias do plano
    ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP', 'LPL'].filter(function(s){ return PE.noPlano0(a, s); }).forEach(function(s){
      const x = an[s] = PE.analise(s, a), sg = PE.SIG[s] || s;
      // o ritmo de leitura da matéria: o da pessoa, com o acréscimo dos textos mais densos (PE.ritmoMat)
      const o = { macros: x.macros, pesos: x.pesos, vol: x.vol, unidades: x.unidades, modulos: PE.MODULOS[sg], falcon: !!a.falcon[sg], banco: a.banco,
        material: PE.materialDe(a, s), qAntes: a.qAntes, discs: s === 'LP' || s === 'LPL' ? [] : (DISC[s] || []), discModo: modo, ult10: c10, ult5: c5, r: PE.ritmoMat(a, s), totalPar: x.totalPar };
      // v6 (D5): sem a Falcon na matéria, a fila vai pela estrutura curricular da Falcon, capítulo a capítulo
      const est = (window.PlanoDados.ESTRUTURA || {})[sg];
      if(!a.falcon[sg] && est && est.length) f[s] = M.filaEstrutura(s, Object.assign({}, o, { caps: PE.capsDe(sg) }));
      else f[s] = M.filaMateria(s, Object.assign({ caps: PE.capsDe(sg) }, o));
      // v6 (corte ult5): nas unidades da Falcon, os itens das últimas 5 provas são os da própria unidade (AULAS_UN)
      if(c5 && a.falcon[sg]) f[s] = f[s].map(function(t){
        if(t.tipo !== 'questoes' || !t.un) return t;
        const iu = PE.itensUn(t.sig, t.un); if(!iu) return t;
        return Object.assign({}, t, { itens: iu.ult5, ult5: true, min: iu.ult5 > 0 ? M.minItens(iu.ult5, r) : 0, txt: 'Resolver os itens das últimas 5 provas de ' + t.sig + ' ' + t.un + ' (' + iu.ult5 + ' itens)' });
      }).filter(function(t){ return t.tipo !== 'questoes' || t.itens > 0; });
      const V = PE.jaVisto(a);
      if(PE.temDiag(a) && s !== 'LPL') f[s] = M.filaDiag(s, V ? MAC[sg].filter(function(m){ return V.tema(sg, m.c) > 0; }) : MAC[sg], a.feitos, r, 35).concat(f[s]);
      // v5 (decisão 4): quem ainda não faz questões começa só pelos itens de provas anteriores da unidade
      // (menos itens: os inéditos da Ubique entram na próxima temporada)
      if(a.questoesPrep === 'nao') f[s] = f[s].map(function(t){
        if(t.tipo !== 'questoes' || !t.un) return t;
        const iu = PE.itensUn(t.sig, t.un); if(!iu) return t;
        const n = t.ult5 ? t.itens : Math.round(iu.provas * (c10 ? iu.ult10 / Math.max(1, iu.provas) : 1));
        return Object.assign({}, t, { itens: n, soProvas: true, min: n > 0 ? M.minItens(n, r) : 0, txt: 'Resolver os itens de provas anteriores de ' + t.sig + ' ' + t.un + ' (' + n + ' itens)' });
      }).filter(function(t){ return t.tipo !== 'questoes' || t.itens > 0; });
      // a discursiva ligada a mais de uma unidade se faz uma vez só: na última delas, quando a pessoa já estudou tudo o que ela pede
      const vez = {}; f[s].forEach(function(t){ if(t.cod && (t.tipo === 'brainstorm' || t.tipo === 'discursiva')) vez[t.tipo + t.cod] = t.id; });
      f[s] = f[s].filter(function(t){ return !vez[t.tipo + t.cod] || vez[t.tipo + t.cod] === t.id; });
      // v5 (item 11): matéria em modo manutenção: só questões, revisão e discursivas (sem leitura nova)
      if(PE.emManutencao(a, s)) f[s] = f[s].filter(function(t){ return PE.TIPOS_MANUTENCAO[t.tipo]; }).map(function(t){ return Object.assign({}, t, { manutencao: true }); });
    });
    // v5 (ponto 3): com a Falcon em HM, o bloco "estudar a era pelo material" vira as unidades previstas da ementa
    if(f.HM && a.falcon.HM) f.HM = PE.hmPrevistas(f.HM, a);
    pesaLeitura(f, a, an);
    // v7 (R7-10): a leitura mais rápida que o ritmo da pessoa é marca interna (t.rapida, para a Sala); a tarefa diz sempre "Ler"
    if(voo) Object.keys(f).forEach(function(s){ f[s] = f[s].map(function(t){ return t.tipo === 'leitura' || (t.tipo === 'topico' && !t.manutencao) ? Object.assign({}, t, { rapida: true }) : t; }); });
    // leitura: as provas de Português antes de 2020 (os itens de 2020 em diante já entram por tema)
    if(f.LPL) Object.keys(CE.LP).filter(function(y){ return +y < 2020; }).forEach(function(y){
      f.LPL.push({ id: 'LPL-TPS' + y, sig: 'LPL', tipo: 'lista', ano: y, n: CE.LP[y], txt: 'Português do TPS ' + y, min: Math.round(CE.LP[y] * 4 * r.item / 60) + 10, divide: true });
    });
    if(PE.noPlano0(a, 'RED')) f.RED = [];
    // v6 (1º corte do prazo): "nenhuma discursiva com o texto inteiro" vale também para as de Português: fica o brainstorm
    if(PE.noPlano0(a, 'RED') && cortes.indexOf('brainstorm') >= 0) (DISC.LP || []).forEach(function(c){
      f.RED.push({ id: 'RED-B' + c, sig: 'RED', tipo: 'brainstorm', cod: c, txt: 'Brainstorm da discursiva ' + c + ' de Português', min: r.brain || 20, divide: false });
    });
    else if(PE.noPlano0(a, 'RED')) (DISC.LP || []).forEach(function(c){
      f.RED.push({ id: 'RED-D' + c + 'a', sig: 'RED', tipo: 'redacao', parte: 1, cod: c, txt: 'Discursiva ' + c + ' de Português', min: 60, divide: false });
      f.RED.push({ id: 'RED-D' + c + 'b', sig: 'RED', tipo: 'redacao', parte: 2, cod: c, txt: 'Discursiva ' + c + ' de Português', min: 30, divide: true });   // passar a limpo e corrigir: pode ser em duas vezes
    });
    // idiomas: Inglês, o idioma da prova e qualquer idioma que a pessoa pôs nos ciclos dela
    let ids = ['ING'].concat(PE.idiomas2(a));
    if(a.ciclosModo === 'meus') (a.ciclosMeus || []).forEach(function(c){ c.mats.forEach(function(s){ if(PE.IDIOMAS.indexOf(s) >= 0 && ids.indexOf(s) < 0) ids.push(s); }); });
    ids = PE.idiomasDoPlano(a, ids);
    ids.forEach(function(s){ f[s] = M.filaIdioma(s, DISC[s], MIN_IDIOMA[PE.nivelDe(a, s).nivel] || 90); });
    // v5 (modelo do Pedro Henrique): Inglês alterna uma prova do TPS por vez (da mais nova para a mais antiga,
    // anotando o % e os tipos de erro) com as discursivas. Os TPS da maquete são os de 2020 em diante (CE_ANO)
    if(f.ING){
      const tps = Object.keys(CE.ING || {}).sort(function(x, y){ return y - x; }).map(function(y){
        return { id: 'ING-TPS' + y, sig: 'ING', tipo: 'lista', ano: y, n: CE.ING[y], txt: 'Inglês do TPS ' + y, min: Math.round(CE.ING[y] * 4 * r.item / 60) + 10, divide: true };
      });
      const disc = f.ING, mix = [];
      for(let i = 0; i < Math.max(tps.length, disc.length); i++){ if(tps[i]) mix.push(tps[i]); if(disc[i]) mix.push(disc[i]); }
      f.ING = mix;
    }
    Object.defineProperty(f, '_an', { value: an, enumerable: false });
    seguirDali(f, a);
    return f;
  }
  PE.filas = filas;

  // ── HM pela ementa (v5, ponto 3) ──
  // A mediana das 11 unidades publicadas de HM (110 parágrafos): o tamanho de cada prevista na opção B
  PE.hmMediana = function(){
    const v = (U.HM || []).filter(function(u){ return u.pub; }).map(function(u){ return u.par; }).sort(function(x, y){ return x - y; });
    return v.length ? (v.length % 2 ? v[(v.length - 1) / 2] : Math.round((v[v.length / 2 - 1] + v[v.length / 2]) / 2)) : 110;
  };
  // O bloco de cada era ("Estudar/Completar <era> pelo material") vira as unidades previstas da era, na ordem
  // da ementa. Opção A ('peso', o padrão): o tempo da era (a parte dela pelo peso) se divide entre as previstas,
  // e o total de HM não muda. Opção B ('tamanho'): cada prevista vale uma unidade média (PE.hmMediana), e o
  // total de HM cresce. Sem previstas na era, o bloco fica como está.
  PE.hmPrevistas = function(fila, a, modo){
    const r = a.ritmo, md = modo || PE.ADM.hmTamanho || 'peso', med = PE.hmMediana(), pv = PE.ADM.previstas.filter(function(p){ return p.hmEmenta; });
    const out = [];
    fila.forEach(function(t){
      const us = t.tipo === 'topico' && t.modulo ? pv.filter(function(p){ return p.era === t.mod; }) : [];
      if(!us.length){ out.push(t); return; }
      const parEra = Math.round(t.min * r.par / 60);
      us.forEach(function(p, i){
        const par = p.parFixo ? p.parFixo : md === 'tamanho' ? med : Math.max(10, Math.round(parEra * (i + 1) / us.length) - Math.round(parEra * i / us.length));
        p.par = par;
        out.push({ id: 'HM ' + p.n + '-L', sig: 'HM', un: p.n, mod: t.mod, titulo: p.t, macro: t.macro, prevista: true, ementa: p.ementa, tipo: 'leitura', par: par, p0: 1, parTot: par,
          txt: 'Ler HM ' + p.n + ' · ' + p.t, min: M.minLeitura(par, r), divide: true });
      });
    });
    return out;
  };
  // a data de fim do plano com a outra opção de tamanho (o Admin mostra as duas); não mexe no plano de agora
  PE.fimCom = function(a, opt){
    // os trechos que já passaram vão copiados: montar() completa as respostas deles, e isso não pode cair na pessoa
    const velho = PE.ADM.hmTamanho, b = Object.assign({}, a, { ritmo: Object.assign({}, a.ritmo), _epocas: copia(a._epocas) });
    if(a._ritmoTeste) b._ritmoTeste = Object.assign({}, a._ritmoTeste);
    const pars = PE.ADM.previstas.map(function(p){ return p.par; });
    PE.ADM.hmTamanho = (opt && opt.hmTamanho) || velho;
    try { return montarMeta(b).fim; } finally { PE.ADM.hmTamanho = velho; PE.limpaCache(); PE.ADM.previstas.forEach(function(p, i){ p.par = pars[i]; }); }
  };

  // flashcards: o tempo sai da pilha (1 min por cartão é o conservador), entre 20 min e 1 h.
  // v4 (resposta do dono, 11/12): a regra é não atrasar nenhum dia, mais uma FOLGA para o dia em que atrasar.
  // A folga é 20% da pilha (pelo menos 5 min): se um dia ficar para trás, a pilha do dia seguinte dobra, e
  // com 20% a mais por dia o atraso de um dia some em cerca de 5 dias sem tirar tempo das outras matérias.
  PE.flashTempo = function(a){
    if(a.flash === 'nao') return { pilha: 0, folga: 0, total: 0 };
    const pilha = Math.min(60, Math.max(20, Math.round(a.cartoes * (a.segCarta || 60) / 60 / 5) * 5)), folga = Math.max(5, Math.ceil(pilha * 0.2 / 5) * 5);
    return { pilha: pilha, folga: folga, total: pilha + folga, diasZera: Math.ceil(pilha / folga) };
  };
  PE.minFlash = function(a){ return PE.flashTempo(a).total; };
  PE.textoFolgaFC = function(a){ const x = PE.flashTempo(a); return x.total ? hm(x.pilha) + ' da pilha + ' + hm(x.folga) + ' de folga: não deixe atrasar nenhum dia; se atrasar, a folga zera um dia de atraso em ' + x.diasZera + ' dias' : ''; };
  PE.AVISO_FC = 'O flashcard funciona porque cada card volta pouco antes de você esquecer, e lembrar com esforço é o que fixa a memória. Por isso a revisão é diária: se você pular um dia, os cards não somem, eles se somam aos do dia seguinte, e os atrasados (principalmente os mais novos) ficam mais fáceis de esquecer. Um dia perdido não estraga nada, mas vários dias seguidos viram uma pilha pesada. Por isso, hoje o plano deixa só a revisão, sem cards novos.';

  // Flashcards (decisão 2): até 5 h no dia, uma vez, no começo (aquecimento com os cartões novos de
  // ontem); com 6 h ou mais, duas vezes (de manhã os que vencem hoje; no fim, 15 min com os novos
  // do dia). A pessoa pode trocar para "no fim" ou "duas vezes sempre" no Ajustar o plano.
  // Sem flashcards: 30 min de evocação (folha em branco) no começo de cada dia.
  // Revisão da semana (decisão 3): no último dia de estudo da semana; 2 h com flashcards (Caderno,
  // diário do desconhecimento, atualidades), 4 h sem (a evocação diária não substitui o cartão).
  // v4 (decisão 1, 11/12): com flashcards NÃO há revisão semanal (a revisão é diária, nos cards); fica a do
  // fim de cada bloco. Sem flashcards, a revisão da semana continua, no último dia de estudo da semana da
  // pessoa (a semana começa no dia que ela escolheu, a.semanaIni).
  // Pedido 31 (16/12): quem usa flashcards pode adicionar a revisão da semana (o "fiado pedagógico": dúvidas, pontos
  // fracos, o que ficou pendente), e todo mundo pode mudar o dia e o tempo dela. O tempo quem calcula é a plataforma; a
  // pessoa (ou a diretora) só aumenta ou diminui. a.revisao = { on, dias: [{ d, min, ini }] }, e o que está null segue o
  // plano: d = o último dia de estudo da semana, min = o recomendado, ini = o começo do dia
  PE.semIni = function(a){ return a.semanaIni == null ? 1 : a.semanaIni; };
  PE.revLigada = function(a){ return a.flash === 'nao' || !!(a.revisao && a.revisao.on); };
  // o tempo recomendado, na semana: cerca de 1/5 do tempo de conteúdo vai para a revisão (Marcílio, Técnicas de estudo). Para
  // quem usa flashcards, que já fazem todo dia a parte da memória, vale a metade: com 25 h por semana, as 2 h que a diretora usa
  // ("um par de horas", no Marcílio). Sem flashcards, o 1/5 inteiro: as 4 a 8 h da revisão semanal do método
  PE.revRecomendada = function(a){
    const h = PE.horasDia(a), tot = h.reduce(function(t, m){ return t + m; }, 0), R = PE.ADM.revisao;
    const cards = h.reduce(function(t, m, d){ return t + (m > 0 ? fixosDe(a).reduce(function(s, f){ return s + (f.minDia && m < f.minDia ? 0 : f.min); }, 0) : 0); }, 0);
    return Math.max(60, Math.min(a.flash === 'nao' ? 480 : 240, Math.floor((tot - cards) * R.parte / 100 * (a.flash === 'nao' ? 1 : R.comCards / 100) / 30) * 30));
  };
  // { dia, min, lista: [{ dia, min, real, ini, rec }], rec, ult }: min é o que cabe no dia (as horas pintadas, menos os cards);
  // real = com a sobra de menos de meia hora do dia, que não dá outra sessão e fica com a revisão (motor.js)
  PE.revSemana = function(a){
    const h = PE.horasDia(a), s0 = PE.semIni(a), fx = fixosDe(a), lista = [], rec = PE.revRecomendada(a);
    let ult = null; for(let i = 6; i >= 0 && ult == null; i--){ const d = (s0 + i) % 7; if(h[d] > 0) ult = d; }
    if(ult == null) ult = (s0 + 6) % 7;
    if(PE.revLigada(a)){
      const quer = ((a.revisao || {}).dias || []).filter(function(x){ return x.d == null || h[x.d] > 0; }), l = quer.length ? quer : [{}], auto = l.filter(function(x){ return !x.min; }).length, resta = rec - l.reduce(function(t, x){ return t + (x.min || 0); }, 0);
      l.forEach(function(x){
        const dia = x.d == null ? ult : x.d; if(lista.some(function(y){ return y.dia === dia; })) return;
        const cabe = fx.reduce(function(t, f){ return f.minDia && h[dia] < f.minDia || t < f.min + 30 ? t : t - f.min; }, h[dia]), m = Math.max(0, Math.min(cabe < 30 ? cabe : Math.floor(cabe / 15) * 15, x.min || Math.max(30, Math.round(resta / auto / 30) * 30)));
        lista.push({ dia: dia, min: m, real: m && cabe - m < 30 ? cabe : m, ini: x.ini == null ? null : x.ini, rec: !x.min });
      });
      lista.sort(function(x, y){ return (x.dia - s0 + 7) % 7 - (y.dia - s0 + 7) % 7; });
    }
    return { dia: lista.length ? lista[0].dia : ult, min: lista.reduce(function(t, x){ return t + x.min; }, 0), lista: lista, rec: rec, ult: ult };
  };
  // o porquê do tempo recomendado, numa frase (a conta fica aqui dentro)
  PE.porqueRevisao = function(a){ return 'O plano recomenda <b>' + PE.hm(PE.revRecomendada(a)) + '</b> de revisão para quem estuda ' + PE.hm(Math.round(PE.horasSemana(a) * 60)) + ' por semana' + (a.flash === 'nao' ? ' e não usa flashcards' : ' e já revisa com flashcards') + '.'; };
  // em que dias e quanto, por extenso: "quarta (2h)" ou "quarta (2h) e sábado (1h30)"
  PE.revTexto = function(a){ return lista(PE.revSemana(a).lista.map(function(x){ return PE.SEMANA[x.dia] + ' (' + PE.hm(x.real) + ')'; })); };
  // v5 (ponto 1): blocos de idioma por semana, pelo nível (o teste vale mais que o declarado). Com 'ambos'
  // (Espanhol E Francês), os dois dividem os blocos do 3º idioma, pelo nível do mais fraco, alternando: o mais
  // fraco fica com o bloco ímpar (1º, 3º...). Proposta minha; os números ficam no Admin (PE.ADM.idiomaBlocos).
  PE.idiomaBlocos = function(a){
    const T = PE.ADM.idiomaBlocos, nb = function(s){ const n = PE.nivelDe(a, s).nivel; return T[n === 'nenhum' ? 'basico' : n] || T.basico; }, out = {};
    out.ING = nb('ING');
    const l2 = PE.idiomas2(a);
    if(l2.length === 2){
      const fraco = NIVEL_N[PE.nivelDe(a, 'ESP').nivel] <= NIVEL_N[PE.nivelDe(a, 'FRA').nivel] ? 'ESP' : 'FRA', outro = fraco === 'ESP' ? 'FRA' : 'ESP';
      const n = Math.max(nb('ESP'), nb('FRA'));
      out[fraco] = Math.ceil(n / 2); out[outro] = Math.max(n >= 2 ? 1 : 0, Math.floor(n / 2));
    } else l2.forEach(function(s){ out[s] = nb(s); });
    PE.IDIOMAS.forEach(function(s){ if(out[s] == null) out[s] = nb(s); });
    return out;
  };
  // o que abre e fecha todo dia de estudo: os flashcards ou a folha em branco
  function fixosDe(a){
    const fc = PE.minFlash(a), q = a.flashQuando || 'auto', fixos = [];
    if(fc){
      if(q === 'fim') fixos.push({ sig: 'FC', min: fc, pos: 'cauda' });
      else {
        fixos.push({ sig: 'FC', min: fc, pos: 'cab', parte: 1 });
        if(q === 'duas' || q === 'auto') fixos.push({ sig: 'FC', min: 15, pos: 'cauda', parte: 2, minDia: q === 'auto' ? 360 : 0 });
      }
    } else fixos.push({ sig: 'EVO', min: 30, pos: 'cab' });
    return fixos;
  }
  function cfgBase(a){
    const nv = [a.niveis.ING, a.niveis[PE.idiomas2(a)[0]]], fixos = fixosDe(a), rv = PE.revSemana(a);
    const cursoId = {}; PE.IDIOMAS.forEach(function(s){ if(PE.cursoDe(a, s)) cursoId[s] = true; });
    return { horas: PE.horasDia(a), blocosPresos: PE.blocosDe(a), revSemana: rv, arruma: function(sem, inteira){ return PE.encaixa(a, sem, inteira); },
      feriados: a.feriadosModo ? a.feriadosModo !== 'sim' : a.feriados, feriadosEstuda: a.feriadosModo === 'alguns' ? (a.feriadosEstuda || []) : [],
      datas: a.datas, pausas: a.pausas, fixos: fixos, fcFolga: PE.flashTempo(a).pilha,
      idiomasRodizio: PE.idiomasDoPlano(a, ['ING'].concat(PE.idiomas2(a))), minIdioma: nv.indexOf('basico') >= 0 || nv.indexOf('nenhum') >= 0 ? 40 : nv[0] === 'avancado' && nv[1] === 'avancado' ? 20 : 30,
      porDia: a.porDia, minSessao: 50,
      // v5: a semana com padrão (blocos de cerca de 1 h)
      blocoMin: PE.ADM.blocoMin, idiomaBlocos: PE.idiomaBlocos(a), tetoIdiomas: PE.ADM.tetoIdiomas, semIni: PE.semIni(a), cursoIdioma: cursoId };
  }
  PE.cfgBase = cfgBase;

  // peso de cada MATÉRIA dentro do ciclo (a semana): os critérios do método, cada um com o motivo
  const FAMILIAR = { eco: ['ECO'], dir: ['DIR', 'DIP'], his: ['HB', 'HM'], ri: ['PI'], letras: ['LP', 'LPL', 'RED'] };
  // ── textos mais densos (pedido 30, 14/12/2026) ──
  // Economia e Direito (Direito Interno e Direito Internacional Público) têm textos mais complexos e densos que os de História e
  // Política Internacional, e o teste de ritmo é num texto de Política Internacional. O tempo de estudo do texto dessas
  // matérias (ler e tomar notas: unidade da Falcon, capítulo pelo material, bloco pelo edital) ganha um acréscimo: 25% de
  // fábrica (o Marcílio recomenda de 20% a 30%), que a equipe muda no painel (ritmo_do_plano.densas). Quem é da área, com a
  // graduação concluída ou em curso (Economia para ECO, Direito para DIR e DIP), não recebe o acréscimo na matéria dela, como
  // nos pesos. Aula e questões têm tempo próprio e não mudam. O aluno vê só o tempo; a conta fica na Sala da diretora.
  PE.densa = function(a, s){ const sg = PE.SIG[s] || s, x = (PE.ADM.densas || PE.DENSAS0)[sg] || 0; return x > 0 && (FAMILIAR[a.formacao] || []).indexOf(sg) < 0 ? x : 0; };
  PE.ritmoMat = function(a, s){ const x = PE.densa(a, s); return x ? Object.assign({}, a.ritmo, { par: a.ritmo.par / (1 + x) }) : a.ritmo; };
  PE.pesoManual = {};
  function pesos(a, mats){
    const ult = (a.provas || []).slice(-1)[0];
    return mats.map(function(s){
      let p = 1; const por = [];
      if(s === 'HB' || s === 'PI'){ p += 0.2; por.push('mais extensa e mais cobrada'); }
      if(s === 'ECO' && a.formacao !== 'eco'){ p += 0.2; por.push('a mais difícil para 36% dos candidatos (pesquisa ADB 2022)'); }
      if(s === 'LP' || s === 'LPL'){ p -= 0.4; por.push('sessões curtas e frequentes'); }
      if(s === 'RED'){ p -= 0.4; por.push('uma redação inteira por semana, mais ou menos'); }
      if((FAMILIAR[a.formacao] || []).indexOf(s) >= 0){ p -= 0.3; por.push(a.graduacao === 'cursando' ? 'você já tem base pela graduação, que ainda está cursando' : 'você já tem base pela graduação'); }
      const n = ult && (ult.notas || {})[PE.SIG[s] || s];
      if(n != null){ if(n < 50){ p += 0.3; por.push('você fez ' + Math.round(n) + '% no CACD ' + ult.ano); } else if(n >= 80){ p -= 0.2; por.push('você fez ' + Math.round(n) + '% no CACD ' + ult.ano); } }
      const dg = a.diagAplicado && (a.diagRes || {})[PE.SIG[s] || s];
      if(dg){ const pc = dg.a / dg.n; if(pc < 0.6){ p += 0.2; por.push('diagnóstico: ' + Math.round(pc * 100) + '% de acerto'); } else if(pc >= 0.8){ p -= 0.1; por.push('diagnóstico: ' + Math.round(pc * 100) + '% de acerto'); } }
      if(a.ajusteDir && a.ajusteDir[s]){ p += a.ajusteDir[s]; por.push('ajuste da diretora pedagógica'); }
      if(PE.pesoManual[s] != null){ p = PE.pesoManual[s]; por.length = 0; por.push('ajustado na sala da diretora'); }
      return { sig: s, peso: Math.max(0.3, Math.round(p * 10) / 10), por: por };
    });
  }
  PE.pesos = pesos;

  PE.CICLOS = [{ n: 1, nome: 'Ciclo 1', mats: ['HB', 'HM', 'LP'] }, { n: 2, nome: 'Ciclo 2', mats: ['GEO', 'PI', 'DIR', 'LPL'] },
    { n: 3, nome: 'Ciclo 3', mats: ['ECO', 'DIP', 'RED'] }, { n: 4, nome: 'Ciclo 4', mats: ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP'], final: true }];
  PE.SIMS = [{ id: 'ubq-1', txt: 'Simulado Ubique 1', inedito: true }].concat(['2026', '2025', '2024', '2023', '2022', '2020', '2019', '2018', '2017', '2016'].map(function(y){ return { id: 'cacd-' + y, ano: y, txt: 'Prova do CACD ' + y }; }));

  // v4: a revisão do fim do bloco ocupa de 1 a 3 "dias" da matéria; um dia = a sessão média da matéria
  // na semana do ciclo (no Xico, HB tem sessões de 1 h 50: 2 dias = 3 h 40)
  function ajustaRevBloco(fl, mats, sem){
    mats.forEach(function(s){
      const ses = []; sem.forEach(function(dd){ dd.forEach(function(sl){ if(sl.sig === s && !sl.fixo) ses.push(sl.min); }); });
      const med = ses.length ? Math.round(ses.reduce(function(x, m){ return x + m; }, 0) / ses.length / 5) * 5 : 90;
      (fl[s] || []).forEach(function(t){ if(t.tipo === 'revbloco') t.min = t.dias * Math.max(30, med); });
    });
  }

  // v5 (item 10): os dias de prova do edital em vigor (simulado no Admin) entram no calendário como evento:
  // 1ª fase num dia; 2ª fase nos dois fins de semana. Data estimada não entra (só aparece como "data estimada")
  PE.eventosProva = function(){
    const pv = PE.editalAtual(), ev = {};
    if(!pv) return ev;
    ev[pv.fase1] = { sig: 'CACD', txt: 'CACD ' + pv.ano + ' · 1ª fase', prova: true, sempre: true, ano: pv.ano, fase: 1 };
    const f2 = [pv.fase2[0], M.iso(M.soma(M.D(pv.fase2[0]), 1)), M.iso(M.soma(M.D(pv.fase2[1]), -1)), pv.fase2[1]];
    f2.forEach(function(k){ ev[k] = { sig: 'CACD', txt: 'CACD ' + pv.ano + ' · 2ª fase (provas escritas)', prova: true, sempre: true, ano: pv.ano, fase: 2 }; });
    return ev;
  };

  // ── montar o plano inteiro ──
  // v7 (R7-13): o plano pode mudar no meio do caminho sem reiniciar. a._epocas = [{ ate, respostas }]: até o dia
  // "ate", o plano correu com aquelas respostas (estratégia, ritmo, semana, ciclos, materiais); dali em diante
  // valem as de agora. Cada trecho é montado com as respostas dele, então um "não deu" marcado num dia antigo
  // continua valendo, e o que já foi feito não volta para a fila.
  function montar(a, fator){
    const est = PE.passado(a), antes = Object.assign({}, est.parcialFr);
    (est.fechados ? [] : a._epocas || []).forEach(function(e){
      if(!e.completa){ const f = PE.fotoRespostas(a); delete f._proprio; e.respostas = Object.assign(f, e.respostas); e.completa = true; }
      const b = Object.assign({}, a, { _epocas: null }), pm = PE.pesoManual;
      RESPOSTAS.concat(['ritmo', '_cortes', '_ritmoTeste']).forEach(function(k){ if(k in e.respostas || k !== '_ritmoTeste') b[k] = copia(e.respostas[k]); });
      if(!e.respostas.ritmo){ b.ritmo = copia(a.ritmo); const c = Object.assign({}, b, { naoDeu: {}, extras: {}, emParte: {}, adiantadas: {} }); montarMeta(c, fator); e.respostas.ritmo = copia(c.ritmo); e.respostas._cortes = copia(c._cortes); b.ritmo = c.ritmo; b._cortes = c._cortes; }
      if(e.pesoManual) PE.pesoManual = e.pesoManual;
      try { montarTrecho(b, fator, est, e.ate); } finally { PE.pesoManual = pm; }
      est.desde = M.iso(M.soma(M.D(e.ate), 1));
    });
    const plano = montarTrecho(a, fator, est, null);
    // "dia X de N" das tarefas que atravessam uma mudança
    if(est.atravessa){
      const por = {}; plano.dias.forEach(function(d){ d.sessoes.forEach(function(s){ s.itens.forEach(function(it){ if(est.atravessa[it.t.id] && !it.adiantou && !it.t.sessoes) (por[it.t.id] = por[it.t.id] || []).push(it); }); }); });
      Object.keys(por).forEach(function(id){ const l = por[id]; l.forEach(function(it, k){ it.parte = k + 1; it.partes = l.length; }); });
    }
    // a tarefa que começou num dia já fechado: "dia 2 de 3" conta os dias em que ela foi feita de verdade
    if(est.fechados){
      const por = {}; plano.dias.forEach(function(d){ if(!d.fechado) d.sessoes.forEach(function(s){ s.itens.forEach(function(it){ if(antes[it.t.id] && !it.adiantou && !it.t.sessoes) (por[it.t.id] = por[it.t.id] || []).push(it); }); }); });
      Object.keys(por).forEach(function(id){ const l = por[id], n0 = est.vezes[id] || 0; l.forEach(function(it, k){ it.parte = n0 + k + 1; it.partes = n0 + l.length; }); });
    }
    plano.desde = est.aberto;                    // o primeiro dia que ainda não fechou
    plano.fim = plano.dias.length ? plano.dias[plano.dias.length - 1].data : a.inicio;
    nomearSimulados(plano);
    return plano;
  }

  // ── as horas de cada sessão (a Rotina, a semana do Meu plano, o PDF e a agenda leem daqui) ──
  // v4 (C3): a ordem do dia segue o período em que a pessoa rende mais. Nos dias com horários em mais de um período, a
  // sessão mais densa (a matéria de conteúdo mais longa do dia) vai para o começo do período escolhido; o resto mantém a
  // ordem do plano (o "sanduíche" do Marcílio: idioma, matérias, idioma). Quem estuda de noite e passa da meia-noite rende
  // de madrugada também: sem hora de noite naquele dia, a densa vai para a madrugada.
  // Pedido 31: a ordem passou a ser decidida na semana-modelo (PE.encaixa), junto com os minutos; o dia já vem em ordem.
  const ordemBoa = function(a, l, idx){
    const mins = idx.map(function(k){ return k * 30; }); let LIM = { manha: [360, 720], tarde: [720, 1080], noite: [1080, 1440] }[a.periodo]; if(!LIM) return l;
    if(a.periodo === 'noite' && !mins.some(function(m){ return m >= 1080; })) LIM = [0, 360];
    const no = function(m){ return m >= LIM[0] && m < LIM[1]; }, antes = mins.some(no) ? mins.filter(function(m){ return m < LIM[0]; }).length * 30 : null;
    if(antes == null || mins.every(no)) return l;
    const densas = l.filter(function(s){ return !s.fixo && !s.idioma; }); if(!densas.length) return l;
    const maior = densas.slice().sort(function(x, y){ return y.min - x.min; })[0], resto = l.filter(function(s){ return s !== maior; }), out = [];
    let t = 0;
    while(resto.length && t < antes && t + resto[0].min <= antes + 15){ t += resto[0].min; out.push(resto.shift()); }
    return out.concat([maior], resto);
  };
  // ── as sessões do dia nas horas pintadas (pedido 31, 16/12/2026) ──
  // O motor reparte o dia em blocos parecidos sem olhar os intervalos. Num dia com duas janelas (antes e depois do trabalho),
  // a sessão que atravessa o intervalo podia deixar do outro lado um pedaço de 10 ou 15 minutos, que parecia uma matéria
  // repetida e quase sem tempo. Aqui as sessões do dia recebem a ordem final e, se algum pedaço ficar com menos de meia hora, um
  // acerto de minutos (de 5 em 5) para que elas acabem junto com a janela: o total do dia é o mesmo, e cada sessão muda o
  // mínimo possível. Os flashcards só mudam se não houver outro jeito, e nunca ficam com menos do que a pilha do dia pede
  const MIGALHA = 30;
  // prepara um dia: a ordem das sessões e onde estão os intervalos (corte = os minutos de estudo até cada intervalo)
  function deitaDia(a, l, d, revIni){
    const gr = a.grade[d], idx = [], jan = []; for(let k = 0; k < gr.length; k++) if(gr[k] === 'e'){ if(idx[idx.length - 1] === k - 1) jan[jan.length - 1] += 30; else jan.push(30); idx.push(k); }
    if(!l.length || !idx.length) return { l: l, corte: [] };
    const o = ordemBoa(a, l, idx).slice(), rv = o.find(function(s){ return s.sig === 'REV'; });
    if(rv && revIni != null){                     // a revisão com hora escolhida começa o mais perto que der dela
      o.splice(o.indexOf(rv), 1); const ate = idx.filter(function(k){ return k * 30 < revIni; }).length * 30; let t = 0, i = 0;
      while(i < o.length && Math.abs(t + o[i].min - ate) <= Math.abs(t - ate)) t += o[i++].min;
      o.splice(i, 0, rv);
    }
    const tot = o.reduce(function(t, s){ return t + s.min; }, 0), corte = []; let ac = 0, t = 0;
    jan.slice(0, -1).forEach(function(w){ ac += w; if(ac < tot) corte.push(ac); });
    return { l: o, tot: tot, corte: corte, ruim: o.some(function(s){ const x = t; t += s.min; return partida(corte, s, x, t) >= 1e5; }) };
  }
  // o preço dos pedaços de uma sessão que vai de x a y: proibitivo se algum tem menos de meia hora, pequeno se ela só é partida
  function partida(corte, s, x, y){
    let p = x, v = 0, n = 0; const min = Math.min(MIGALHA, s.min);
    corte.concat([y]).forEach(function(c){ if(c <= p || c > y || (c === y && !n)) return; const q = c - p; n++; p = c; v += q < min ? 1e5 * (min - q) / 5 : q < 45 ? 150 : 0; });
    return v + (n ? 300 * (n - 1) : 0);
  }
  // a melhor combinação de minutos para uma ordem, sessão por sessão. acerto[matéria] = o que ela ainda tem de ganhar ou
  // perder para fechar a semana com o tempo que o peso dela pede
  function minutosBons(o, x0, inteira, acerto, pilha){
    const N = o.length, V = [{}]; V[0][0] = { c: 0 };
    o.forEach(function(s, i){
      const fx = s.fixo && !s.idioma, rev = s.sig === 'REV', preso = fx && !rev, de = V[i], para = V[i + 1] = {}, peso = fx ? rev ? 40 : 20 : 1, alvo = s.min + (fx ? 0 : acerto[s.sig] || 0);
      const m0 = s.min < MIGALHA ? s.min : Math.max(MIGALHA, preso ? Math.min(s.min, pilha || s.min) : s.min - 45), m1 = s.min < MIGALHA ? s.min : s.min + (preso ? 25 : 45);
      Object.keys(de).forEach(function(k){
        const x = +k;
        for(let m = s.min - Math.floor((s.min - m0) / 5) * 5; m <= m1 && x + m <= x0.tot; m += 5){
          const c = de[k].c + peso * (m - alvo) * (m - alvo) + partida(x0.corte, s, x, x + m) + (inteira && !fx && s.min >= inteira && m < inteira ? 3e4 : 0);
          if(!para[x + m] || c < para[x + m].c) para[x + m] = { c: c, m: m };
        }
      });
    });
    if(!V[N][x0.tot]) return null;
    const ms = []; let y = x0.tot; for(let i = N; i > 0; i--){ const m = V[i][y].m; ms.unshift(m); y -= m; }
    return { c: V[N][x0.tot].c, o: o, l: o.map(function(s, i){ return ms[i] === s.min ? s : Object.assign({}, s, { min: ms[i] }); }) };
  }
  // trocar duas sessões vizinhas de lugar às vezes resolve sem mexer nos minutos; tirar os cards da ponta do dia custa caro
  function trocas(o){
    const fx = function(s){ return s.fixo && !s.idioma; }, out = [{ o: o, p: 0 }];
    for(let v = 0, de = 0; v < 2; v++){
      const ate = out.length;
      for(let q = de; q < ate; q++) for(let i = 0; i + 1 < o.length; i++){
        const x = out[q], y = x.o.slice(); if(y[i].sig === y[i + 1].sig) continue;
        y[i] = x.o[i + 1]; y[i + 1] = x.o[i]; if(out.some(function(z){ return z.o.every(function(s, n){ return s === y[n]; }); })) continue;
        out.push({ o: y, p: x.p + (fx(y[i]) || fx(y[i + 1]) ? i === 0 || i + 2 === o.length ? 2500 : 1000 : 400) });
      }
      de = ate;
    }
    return out;
  }
  // a semana inteira: dias iguais (as mesmas horas e as mesmas sessões) continuam iguais, e o que uma matéria ganha num dia volta
  // para as outras nos dias em que também houve acerto
  let contas = {}, nContas = 0;                   // a mesma semana é montada muitas vezes (cada projeção refaz o plano): a conta fica guardada
  PE.encaixa = function(a, sem, inteira){
    const ini = {}; PE.revSemana(a).lista.forEach(function(x){ ini[x.dia] = x.ini; });
    const base = sem.map(function(l, d){ return deitaDia(a, l, d, ini[d]); }); if(!base.some(function(x){ return x.ruim; })) return base.map(function(x){ return x.l; });
    const ch = [inteira || 0, PE.flashTempo(a).pilha].concat(base.map(function(x){ return (x.ruim ? x.corte.join('-') : '') + ':' + x.l.map(function(s){ return s.sig + s.min + (s.curso ? 'c' : ''); }).join(); })).join('|');
    let c = contas[ch];
    if(!c){ if(nContas++ > 300){ contas = {}; nContas = 1; } c = contas[ch] = acertaSemana(a, base, sem, inteira).map(function(l, d){ return l.map(function(s){ return [base[d].l.findIndex(function(y){ return y.sig === s.sig && !!y.curso === !!s.curso && y.parte === s.parte; }), s.min]; }); }); }
    return base.map(function(x, d){ return c[d].map(function(y){ const s = x.l[y[0]]; return s.min === y[1] ? s : Object.assign({}, s, { min: y[1] }); }); });
  };
  function acertaSemana(a, base, sem, inteira){
    const pilha = PE.flashTempo(a).pilha, soma = function(dias){ const o = {}; dias.forEach(function(l){ l.forEach(function(s){ if(!s.fixo || s.idioma) o[s.sig] = (o[s.sig] || 0) + s.min; }); }); return o; }, quer = soma(sem);
    // a ordem de cada dia com sobra; dias iguais aproveitam a mesma conta
    const feito = {}, ordem = base.map(function(x){
      if(!x.ruim) return x.l;
      const k = x.corte.join() + '#' + x.l.map(function(s){ return s.sig + s.min + (s.curso ? 'c' : ''); }).join(); if(feito[k]) return feito[k].map(function(i){ return x.l[i]; });
      let m = null; trocas(x.l).forEach(function(t){ const r = minutosBons(t.o, x, inteira, {}, pilha); if(r && (!m || r.c + t.p < m.c)) m = { c: r.c + t.p, o: t.o }; });
      const o = m ? m.o : x.l; feito[k] = o.map(function(s){ return x.l.indexOf(s); }); return o;
    });
    let acerto = {}, melhor = null;
    for(let volta = 0; volta < 6; volta++){
      const dias = base.map(function(x, d){ if(!x.ruim) return x.l; const r = minutosBons(ordem[d], x, inteira, acerto, pilha); return r ? r.l : x.l; }), tem = soma(dias), vezes = {}; let nota = 0, pior = 0;
      base.forEach(function(x){ if(x.ruim) x.l.forEach(function(s){ vezes[s.sig] = (vezes[s.sig] || 0) + 1; }); });
      Object.keys(quer).forEach(function(s){ const f = Math.abs(tem[s] - quer[s]); nota += f * f; pior = Math.max(pior, f / quer[s]); });
      if(!melhor || nota < melhor.nota) melhor = { nota: nota, dias: dias };
      if(pior <= 0.08) break;
      const novo = {}; Object.keys(quer).forEach(function(s){ if(vezes[s]) novo[s] = Math.max(-30, Math.min(30, (acerto[s] || 0) + (quer[s] - tem[s]) / vezes[s])); }); acerto = novo;
    }
    return melhor.dias;
  }
  // os pedaços de cada sessão no relógio, por índice: [[ini, fim], ...] em minutos do dia; null = sem hora (a mais, adiantado).
  // Se a pessoa arrumou a semana em blocos, a sessão já traz as horas dela (s.hs). Senão, as sessões se deitam nas horas
  // pintadas da grade, e a que atravessa um intervalo (o almoço) tem dois pedaços. d = { dow ou data, sessoes }
  PE.horasDe = function(a, d){
    const out = d.sessoes.map(function(){ return null; }); let ult = 0;
    if(d.sessoes.some(function(s){ return s.hs; })){
      d.sessoes.forEach(function(s, i){ if(s.hs && s.hs.length){ out[i] = s.hs; ult = Math.max(ult, s.hs[s.hs.length - 1][1]); } });
      // feita num horário que saiu do dia depois: vai para o fim
      d.sessoes.forEach(function(s, i){ if(!out[i] && !s.extra && s.min > 0 && ult < 1440){ out[i] = [[ult, Math.min(1440, ult + s.min)]]; ult = out[i][0][1]; } });
      return out;
    }
    const gr = a.grade[d.dow != null ? d.dow : M.D(d.data).getDay()], idx = [];
    for(let k = 0; k < gr.length; k++) if(gr[k] === 'e') idx.push(k);
    if(!idx.length) return out;
    let cur = 0;
    d.sessoes.forEach(function(s, i){
      const l = []; let resta = s.extra ? 0 : s.min;
      while(resta > 0){
        const c = Math.floor(cur / 30), dentro = c < idx.length, t = dentro ? idx[c] * 30 + cur % 30 : ult, u = Math.min(resta, dentro ? 30 - cur % 30 : 1440 - ult), p = l[l.length - 1];
        if(u <= 0) break;
        if(p && p[1] === t) p[1] = t + u; else l.push([t, t + u]);
        cur += u; resta -= u; ult = t + u;
      }
      if(l.length) out[i] = l;
    });
    return out;
  };
  // só o começo e o fim: { ini, fim } por índice da sessão
  PE.horarios = function(a, d){ return PE.horasDe(a, d).map(function(l){ return l ? { ini: l[0][0], fim: l[l.length - 1][1] } : null; }); };

  // ── etapa 3: os dias que já passaram ──
  // a.reg = { 'aaaa-mm-dd': { marcas, foto, obs, registrado, fechado } } (aluno.plano_dias). Quando um dia acaba, a foto
  // guarda o que estava planejado, e as marcas, o que aconteceu. Esse dia não se recalcula mais: do passado, o plano só
  // lê quanto de cada tarefa foi feito; daí para a frente, monta com as respostas de agora.
  const diaSeg = function(k){ return M.iso(M.soma(M.D(k), 1)); };
  PE.fechados = function(a){ return Object.keys(a.reg || {}).filter(function(k){ const r = a.reg[k]; return r.fechado && r.foto && k >= a.inicio && k < PE.HOJE; }).sort(); };
  PE.fechadoAte = function(a){ return PE.fechados(a).slice(-1)[0] || null; };
  // a tarefa, sem o que se refaz sozinho: é o que vai na foto e na marca
  PE.compacta = function(it){
    const t = {}, i = { t: t, min: it.min };
    Object.keys(it.t).forEach(function(k){ const v = it.t[k]; if(v != null && v !== false && v !== '' && k !== 'txt') t[k] = v; });
    if(it.t.min === 0) t.min = 0;
    if(it.t.tipo === 'marco') t.txt = it.t.txt;
    if(t.aulas) t.aulas = it.t.aulas.map(function(x){ const y = PE.aulaUn(it.t.sig, it.t.un, x.n); return Object.assign({ n: x.n, seg: x.seg }, y.titulo ? { t: y.titulo.slice(0, 120) } : {}); });
    ['de', 'ate', 'parte', 'partes'].forEach(function(k){ if(it[k]) i[k] = it[k]; });
    ['fim', 'adiantada', 'adiantou'].forEach(function(k){ if(it[k]) i[k] = 1; });
    return i;
  };
  const inteira0 = function(i){ return Object.assign({ de: 0, ate: 0, fim: false, parte: null }, i, { t: Object.assign({ txt: '' }, i.t), fim: !!i.fim, adiantada: !!i.adiantada, adiantou: !!i.adiantou }); };
  PE.itensDaMarca = function(m){ return (m && m.it || []).map(inteira0); };
  PE.fotoDoDia = function(d, fase, a, P){
    const f = { v: 1, s: [] }, x = {};
    Object.keys((P || {}).compasso || {}).forEach(function(n){ if(fase && +n <= fase.ciclo) x[n] = P.compasso[n]; });
    if(a && (a.planoModo === 'prazo' || Object.keys(x).length)) f.r = { par: a.ritmo.par, item: a.ritmo.item, disc: a.ritmo.disc, cortes: a._cortes || [], k: PE.chaveRespostas(a), x: x };
    if(fase) f.f = [fase.nome, fase.tipo, fase.ciclo || null, fase.mats || [], fase.idiomas || null, fase.min || null].concat(fase.porVez ? [fase.prontas || [], fase.porVez] : []);
    if(d.folga) f.g = d.folga;
    if(d.evento) f.e = d.evento;
    const hs = a && a.grade ? PE.horasDe(a, d) : [];   // as horas que valiam: a semana pode mudar depois, e o dia que passou não
    d.sessoes.forEach(function(s, n){
      if(s.extra) return;                        // o que foi a mais e o adiantado ficam na própria marca
      const o = { ch: s.ch, sig: s.sig, min: s.min }, its = s.plano || s.itens;
      ['fixo', 'idioma', 'revisao', 'curso', 'blocos', 'de', 'revisaoLivre', 'sobra', 'folga', 'parte', 'soRevisao', 'evento'].forEach(function(k){ if(s[k]) o[k] = s[k]; });
      if(hs[n]) o.hs = hs[n];
      if(s.espera) o.espera = { cod: s.espera.cod };
      if(its.length) o.it = its.map(PE.compacta);
      f.s.push(o);
    });
    return f;
  };
  // a foto e as marcas viram o dia que as telas mostram. Sem marca = "sem marcar": não conta como feito nem como "não deu",
  // e a tarefa volta para a fila; s.plano guarda o que estava planejado
  PE.diaFechado = function(k, r, a){
    const f = r.foto, mk = r.marcas || {}, d = { data: k, dow: M.D(k).getDay(), folga: f.g || null, fechado: true, sessoes: [] };
    // a pessoa voltou e contou depois que aqueles dias eram uma pausa (doença) ou uma data dela: sem nada marcado, o dia é folga
    const fg = a && !f.g && !Object.keys(mk).some(function(c){ return mk[c].e; }) ? M.folga({ pausas: a.pausas, datas: a.datas, feriados: false }, M.D(k)) : null;
    if(fg){ d.folga = fg; return d; }
    if(f.f && f.f[1] === 'retafinal') d.retaFinal = true;
    if(f.e) d.evento = f.e;
    (f.s || []).forEach(function(o){
      const s = M.poeMarca(Object.assign({ fixo: false, idioma: false, revisao: false }, o, { itens: [] }), mk); delete s.it;
      s.plano = (o.it || []).map(inteira0);
      if(s.feito) s.itens = s.plano.slice(); else if(s.emParte != null) s.itens = M.cortaItens(s.plano, s.emParte); else if(!s.naoDeu) s.sem = true;
      d.sessoes.push(s);
    });
    Object.keys(mk).sort().forEach(function(c){
      const m = mk[c];
      if(m.e === 'x') d.sessoes.push({ sig: m.sig, min: m.min, extra: true, feito: true, desc: m.desc || '', ch: c, itens: PE.itensDaMarca(m) });
      else if(m.e === 'a'){
        const it = PE.itensDaMarca(m)[0]; if(!it) return;
        let s = d.sessoes.find(function(y){ return y.adiantou && y.sig === it.t.sig; });
        if(!s){ s = { sig: it.t.sig, min: 0, extra: true, adiantou: true, feito: true, desc: '', ch: 'a|' + it.t.sig, itens: [] }; d.sessoes.push(s); }
        s.itens.push(Object.assign(it, { adiantou: true })); s.min += it.min;
      }
    });
    return d;
  };
  // o passado inteiro numa conta só: quanto de cada tarefa foi feito, em que dias e em que fase do plano
  function somaPassado(a){
    const est = { dias: [], fases: [], quando: {}, feitas: {}, parcialFr: {}, sessoesFeitas: {}, vezes: {}, uns: {}, caps: {}, soBrain: {}, desde: a.inicio, filas: null, falcon: null, fechados: 0 };
    PE.fechados(a).forEach(function(k){
      const r = a.reg[k], d = PE.diaFechado(k, r, a), f = r.foto.f, rf = f && f[1] === 'retafinal';
      const u = est.fases.filter(function(x){ return rf ? x.tipo === 'retafinal' && x.nome === f[0] : x.tipo !== 'retafinal'; }).slice(-1)[0];
      est.dias.push(d); est.fechados++; est.desde = diaSeg(k);
      if(f){ if(u && u.nome === f[0] && u.tipo === f[1]) u.fim = k; else est.fases.push(Object.assign({ nome: f[0], tipo: f[1], ini: k, fim: k, mats: f[3] || [] }, f[2] ? { ciclo: f[2] } : {}, f[4] ? { idiomas: f[4] } : {}, f[5] ? { min: f[5] } : {}, f[7] ? { prontas: f[6], porVez: f[7] } : {}, rf ? { pausa: true } : {})); }
      d.sessoes.forEach(function(s){ s.itens.forEach(function(it){
        const t = it.t, id = t.id, w = est.quando[id];
        if(w) w.fim = k; else est.quando[id] = { ini: k, fim: k };
        if(it.min) est.vezes[id] = (est.vezes[id] || 0) + 1;
        if(t.sessoes && it.parte) est.sessoesFeitas[id] = (est.sessoesFeitas[id] || 0) + 1;
        const fr = (est.parcialFr[id] || 0) + (t.min ? it.min / t.min : 1);
        if(it.adiantou || !t.min || (t.sessoes ? est.sessoesFeitas[id] >= t.sessoes : fr * t.min >= t.min - 2)){ est.feitas[id] = true; delete est.parcialFr[id]; } else if(!est.feitas[id]) est.parcialFr[id] = fr;
        // o que foi lido e assistido de cada unidade, pela posição no texto e pelo título da aula: se a equipe puser uma aula
        // nova na unidade, as partes mudam de número, e o que a pessoa já fez continua valendo
        if(t.un && (t.tipo === 'leitura' || t.tipo === 'aula')){ const ch = t.sig + '|' + (t.prevista && t.pv ? 'p' + t.pv : t.un), x = est.uns[ch] = est.uns[ch] || {}; x[id] = t; }
        if(t.cap != null) est.caps[t.sig] = true;
        if(t.tipo === 'brainstorm' && est.feitas[id]) est.soBrain[t.sig + t.cod] = !t.texto;
      }); });
    });
    est.aberto = est.desde;
    return est;
  }
  // a conta só se refaz quando um dia fecha ou uma marca antiga muda (PE.mexeuNoPassado)
  let guardado = null;
  PE.mexeuNoPassado = function(){ guardado = null; };
  PE.passado = function(a){
    const fg = JSON.stringify([a.pausas, a.datas]);
    if(!guardado || guardado.reg !== a.reg || guardado.ini !== a.inicio || guardado.hoje !== PE.HOJE || guardado.fg !== fg) guardado = { reg: a.reg, ini: a.inicio, hoje: PE.HOJE, fg: fg, est: somaPassado(a) };
    const e = guardado.est;
    return Object.assign({}, e, { dias: e.dias.slice(), fases: e.fases.map(function(f){ return Object.assign({}, f); }), quando: Object.assign({}, e.quando), feitas: Object.assign({}, e.feitas), parcialFr: Object.assign({}, e.parcialFr), sessoesFeitas: Object.assign({}, e.sessoesFeitas), soBrain: Object.assign({}, e.soBrain) });
  };
  // as marcas dos dias que ainda não fecharam (hoje), com as tarefas inteiras
  PE.marcasAbertas = function(a){
    const out = {}, ate = PE.fechadoAte(a);
    Object.keys(a.reg || {}).forEach(function(k){
      if(k < a.inicio || (ate && k <= ate)) return;
      const mk = a.reg[k].marcas || {}, o = {}; let n = 0;
      Object.keys(mk).forEach(function(c){ o[c] = Object.assign({}, mk[c], { it: PE.itensDaMarca(mk[c]) }); n++; });
      if(n) out[k] = o;
    });
    return out;
  };
  // o passado foi medido noutras tarefas: traduz para as da fila de agora
  function traduzPassado(a, est, fl){
    // a prevista marcada antes de sair (chave p57, a linha dela na ementa) vale para a unidade que tomou o lugar dela
    const uns = Object.assign({}, est.uns);
    Object.keys(uns).forEach(function(ch){
      const p = ch.split('|'); if(p[1][0] !== 'p') return;
      const t = (fl[p[0]] || []).find(function(y){ return !y.prevista && 'p' + y.pv === p[1]; }); if(!t) return;
      uns[p[0] + '|' + t.un] = Object.assign({}, uns[ch], uns[p[0] + '|' + t.un]); delete uns[ch];
      const q = p[0] + ' ' + p[1] + '-Q', r = p[0] + ' ' + t.un + '-Q'; if(est.feitas[q]) est.feitas[r] = true; else if(est.parcialFr[q] && !est.feitas[r]) est.parcialFr[r] = Math.min(1, est.parcialFr[q] + (est.parcialFr[r] || 0));
    });
    // a unidade mudou de partes (aula nova, parágrafo novo)
    Object.keys(uns).forEach(function(ch){
      const x = uns[ch], p = ch.split('|'), agora = (fl[p[0]] || []).filter(function(t){ return (p[1][0] === 'p' ? 'p' + t.pv === p[1] : t.un === p[1] && !(t.prevista && t.pv)) && (t.tipo === 'leitura' || t.tipo === 'aula'); });
      if(!agora.length) return;
      const por = {}; agora.forEach(function(t){ por[t.id] = t; });
      const igual = Object.keys(x).every(function(id){ const v = x[id], t = por[id]; return t && t.tipo === v.tipo && (v.tipo === 'leitura' ? (t.p0 || 1) === (v.p0 || 1) && t.par === v.par : t.aulas.length === v.aulas.length && t.aulas.every(function(y, i){ return !v.aulas[i].t || PE.aulaUn(t.sig, t.un, y.n).titulo.slice(0, 120) === v.aulas[i].t; })); });
      if(igual) return;
      let previa = 0; const lido = [], viu = {}, fr = function(id){ return est.feitas[id] ? 1 : est.parcialFr[id] || 0; };
      Object.keys(x).forEach(function(id){
        const v = x[id], f = fr(id);
        if(v.prevista && !agora[0].prevista){ lido.push([1, 1 + f * ((agora.find(function(t){ return t.parTot; }) || {}).parTot || 1e4)]); previa = Math.max(previa, f); return; }
        if(v.tipo === 'leitura') lido.push([v.p0 || 1, (v.p0 || 1) + f * v.par]);
        else { const tot = v.aulas.reduce(function(s, y){ return s + (y.seg ? y.seg / 60 : M.AULA_MEDIA_MIN); }, 0); let resta = f * tot; v.aulas.forEach(function(y){ const m = y.seg ? y.seg / 60 : M.AULA_MEDIA_MIN, g = Math.max(0, Math.min(1, resta / m)); viu[y.t || 'n' + y.n] = Math.max(viu[y.t || 'n' + y.n] || 0, g); resta -= m; }); }
      });
      Object.keys(x).forEach(function(id){ delete est.feitas[id]; delete est.parcialFr[id]; });
      agora.forEach(function(t){
        let f;
        if(t.tipo === 'leitura'){ const a0 = t.p0 || 1, b0 = a0 + t.par; f = Math.min(1, lido.reduce(function(s, l){ return s + Math.max(0, Math.min(b0, l[1]) - Math.max(a0, l[0])); }, 0) / (t.par || 1)); }
        else { let s = 0, q = 0; t.aulas.forEach(function(y){ const m = y.seg ? y.seg / 60 : M.AULA_MEDIA_MIN, tt = PE.aulaUn(t.sig, t.un, y.n).titulo.slice(0, 120); q += m; s += m * Math.max(previa, viu[tt || 'n' + y.n] || 0); }); f = q ? s / q : 0; }
        if(f * t.min >= t.min - 2) est.feitas[t.id] = true; else if(f > 0.01) est.parcialFr[t.id] = f;
      });
    });
    // a pessoa trocou de material no meio (passou a ter a Falcon numa matéria, ou deixou de ter)
    const outro = {};
    PE.MATS.forEach(function(sg){ if(a.falcon[sg] ? est.caps[sg] : Object.keys(est.uns).some(function(c){ return c.split('|')[0] === sg; })) outro[sg] = !a.falcon[sg]; });
    if(Object.keys(outro).length){ const b = Object.assign({}, a, { falcon: Object.assign({}, a.falcon, outro) }), fo = filas(b), v = {}; Object.keys(outro).forEach(function(s){ v[s] = fo[s]; }); PE.limpaCache(); traduzFeito(est, v, fl); }
  }
  // O texto inteiro de uma discursiva segue a escolha que valia no dia do brainstorm dela: quem passa a querer o texto no
  // meio do caminho não reabre as unidades que já terminou (o texto delas fica para a revisão, com os outros). E o texto que
  // a pessoa já escreveu não volta
  function segueBrainstorm(est, fl, marcas){
    const so = est.soBrain, escrita = {}, junta = function(t){ if(t.tipo === 'brainstorm' && so[t.sig + t.cod] === undefined) so[t.sig + t.cod] = !t.texto; };
    if(est.filas) Object.keys(est.filas).forEach(function(s){ est.filas[s].forEach(function(t){ if(est.feitas[t.id]) junta(t); }); });
    Object.keys(marcas).forEach(function(k){ Object.keys(marcas[k]).forEach(function(c){ const m = marcas[k][c]; if(m.e !== 'n' && m.e !== 'p') m.it.forEach(function(i){ junta(i.t); }); }); });
    Object.keys(est.feitas).forEach(function(id){ const p = id.match(/^([A-Z]+)(?: [^-]+)?-D(\[.*\])$/); if(p) escrita[p[1] + p[2]] = true; });   // só o escrito no estudo: o da revisão faz parte dela, e a semana da revisão não muda no meio
    Object.keys(fl).forEach(function(s){
      fl[s] = fl[s].filter(function(t){
        if(t.tipo === 'brainstorm' && escrita[t.sig + t.cod]) t.escrita = true;
        return t.tipo !== 'discursiva' || !so[t.sig + t.cod] || est.feitas[t.id] || est.parcialFr[t.id];
      });
    });
  }
  const copia = function(x){ return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); };
  // quem trocou de material no meio (passou a ter a Falcon numa matéria, ou deixou de ter): o capítulo estudado vale
  // pelas unidades dele, e as unidades estudadas valem pelo capítulo
  function traduzFeito(est, flA, flD){
    if(!flA) return;
    PE.MATS.forEach(function(sg){
      const A = {}, D = {}; (flA[sg] || []).forEach(function(t){ A[t.id] = t; }); (flD[sg] || []).forEach(function(t){ D[t.id] = t; });
      PE.capsDe(sg).forEach(function(c){
        if(!c.todas.length) return;
        [['K', { leitura: 1, aula: 1 }], ['KI', { questoes: 1 }]].forEach(function(x){
          const k = sg + '-' + x[0] + c.id, das = function(m){ return Object.keys(m).filter(function(id){ return c.todas.indexOf(m[id].un) >= 0 && x[1][m[id].tipo]; }); };
          if(A[k] && !D[k]){ const q = est.feitas[k] ? 1 : est.parcialFr[k] || 0, l = das(D); let resta = q * l.reduce(function(s, id){ return s + D[id].min; }, 0);
            if(q) l.forEach(function(id){ if(resta >= D[id].min - 0.5) est.feitas[id] = true; else if(resta > 0) est.parcialFr[id] = resta / D[id].min; resta -= D[id].min; }); }
          else if(D[k] && !A[k]){ const l = das(A), tot = l.reduce(function(s, id){ return s + A[id].min; }, 0), f = l.reduce(function(s, id){ return s + (est.feitas[id] ? A[id].min : (est.parcialFr[id] || 0) * A[id].min); }, 0);
            if(tot && f >= tot - 0.5) est.feitas[k] = true; else if(tot && f > 0) est.parcialFr[k] = f / tot; }
        });
      });
    });
  }
  // a duração de cada ciclo, quando a pessoa escolhe (a.cicloDur[n] = { n, u }): em dias
  PE.diasDur = function(d){ return d && +d.n > 0 ? Math.max(7, Math.round(d.u === 'semanas' ? +d.n * 7 : +d.n * 30.44)) : null; };
  // os tipos de tarefa que esticam ou encolhem com a duração do ciclo (a aula, a discursiva e a revisão do bloco têm tempo próprio)
  const ELASTICA = { leitura: 1, topico: 1, questoes: 1, itens: 1, lista: 1, diag: 1 };
  // de que semana se trata: a fase, as matérias que a definem e os idiomas. A semana que a pessoa arrumou fica guardada com esta chave
  const chaveSem = function(fase, mats, ids){ return fase + ':' + mats.join(',') + '|' + (ids || []).join(','); };
  function montarTrecho(a, fator, est, corte){
    const abre = est.desde, fl = filas(a), cfg = cfgBase(a), opt0 = { bloqueios: Object.assign({}, a.naoDeu), extras: a.extras, emParte: a.emParte || {}, adiantadas: a.adiantadas || {}, fator: fator, corte: corte, marcas: est.aberto ? PE.marcasAbertas(a) : {} };
    if(est.filas) traduzFeito(est, est.filas, fl); else if(est.fechados) traduzPassado(a, est, fl);
    segueBrainstorm(est, fl, opt0.marcas);
    if(est.filas && !corte) est.atravessa = Object.assign({}, est.parcialFr);
    est.filas = fl;
    const entrou = { feitas: est.feitas, parcialFr: est.parcialFr, sessoesFeitas: est.sessoesFeitas };
    // v5 (item 10): a reta final escolhida para a temporada (vira uma pausa dela) e volta depois da prova
    const provaEv = PE.eventosProva(), rf = PE.retaFinal(a, PE.P || null), janela = !corte && rf.ativa && rf.fim >= abre ? { de: rf.ini > abre ? rf.ini : abre, ate: rf.fim } : null;
    if(janela) cfg.pausas = (cfg.pausas || []).concat([{ de: janela.de, ate: janela.ate, motivo: 'Reta final', retaFinal: true }]);
    const comProva = function(ev){ return Object.assign({}, ev || {}, provaEv); };
    opt0.eventos = comProva();
    // os textos inteiros das discursivas que no estudo ficaram só no brainstorm (todas ou, para quem passou a querer o texto
    // no meio do caminho, as de antes): na revisão do ciclo ou, sem revisão de ciclo (ciclo 3, integrado), na reta final.
    // O corte de plano curto tira os textos.
    const cheias = (a._cortes || []).indexOf('brainstorm') < 0, revisadas = {};
    const plano = { dias: est.dias, fases: est.fases, quando: est.quando, filas: fl, semanas: [], cfg: cfg, estudo: {}, cicloNat: {} };
    const acabou = function(){ return corte && est.desde > corte; };
    const estado = function(){ return { feitas: est.feitas, parcialFr: est.parcialFr, sessoesFeitas: est.sessoesFeitas }; };
    const junta = function(p){
      plano.dias = est.dias = est.dias.concat(p.dias);
      Object.keys(p.quando).forEach(function(id){ const q = p.quando[id], v = est.quando[id]; est.quando[id] = v ? { ini: v.ini < q.ini ? v.ini : q.ini, fim: v.fim > q.fim ? v.fim : q.fim } : q; });
      est.feitas = p.feitas; est.parcialFr = p.parcialFr; est.sessoesFeitas = p.sessoesFeitas; est.desde = p.proximo;
    };
    // a fase que continua depois de uma mudança é a mesma fase (o ciclo 1 não vira dois)
    const fase = function(f, p){
      if(!p.dias.length) return null;
      const u = est.fases.filter(function(x){ return x.tipo !== 'retafinal'; }).slice(-1)[0];
      if(u && u.nome === f.nome && u.tipo === f.tipo){ u.fim = f.fim; Object.keys(f).forEach(function(k){ if(k !== 'ini') u[k] = f[k]; }); return u; }
      est.fases.push(f); return f;
    };
    const tem = function(s){ return fl[s] && fl[s].some(function(t){ return t.min > 0; }); };
    const falta = function(q, ms){ return ms.some(function(s){ return (q[s] || []).some(function(t){ return t.min > 0 && !est.feitas[t.id]; }); }); };
    // fase com texto inteiro: as sessões do dia não ficam menores que o texto (se o dia comporta)
    const inteira = function(q, mats){ let m = 0; mats.forEach(function(s){ (q[s] || []).forEach(function(t){ if(t.tipo === 'discursiva' && !t.divide && t.min > m) m = t.min; }); }); return m || null; };
    const diaLongo = cfg.horas.indexOf(Math.max.apply(null, cfg.horas));
    // o que já passou: em que ciclo o plano está. Um ciclo que já terminou não reabre: o que ficou pendente dele (uma
    // unidade que saiu depois, um "não deu" marcado agora num dia antigo) entra com as matérias do ciclo em curso
    const ult = est.fechados ? est.fases.filter(function(f){ return f.tipo !== 'retafinal'; }).slice(-1)[0] || null : null;
    const pende = function(s){ return (fl[s] || []).filter(function(t){ return t.min > 0 && !est.feitas[t.id]; }); };
    const noFinal = !!ult && ult.tipo === 'final';
    // o compasso (x) de cada ciclo com duração escolhida: o dos que já terminaram fica; o do ciclo em curso fica enquanto
    // as respostas forem as mesmas e o fim couber
    const ultF = est.fechados ? (a.reg[PE.fechadoAte(a)].foto || {}).r || {} : {}, compasso = ultF.x || {}, mesmas = ultF.k === PE.chaveRespostas(a);
    plano.compasso = {};
    const simulados = function(ini, cada, n){ const ev = {}; let d = M.D(ini); while(d.getDay() !== diaLongo) d = M.soma(d, 1); for(let i = 0; i < n; i++){ ev[M.iso(M.soma(d, cada * i))] = { sig: 'SIM', txt: 'Simulado' }; } return ev; };
    // uma etapa por vez: as matérias da vez, cada uma com a revisão dela no fim da própria fila. A etapa acaba quando uma
    // das matérias da vez acaba (estudo e revisão), e a próxima da fila entra na seguinte
    function emSequencia(){
      const fila = PE.filaSeq(a).filter(tem), pt = ['LP', 'LPL', 'RED'].filter(tem), k = plano.porVez = +a.porVez || (PE.ehEtapa(ult) && ult.porVez) || PE.porVez(a), n0 = Math.max(1, fila.length - k + 1), fr = Object.assign({}, fl); plano.revSeq = {};
      // como no último ciclo, as duas últimas da fila e a redação não têm revisão própria: logo depois delas vem a revisão geral.
      // Os textos inteiros das discursivas também ficam para a revisão geral, como no integrado (a semana não muda no meio da etapa)
      const diretas = fila.slice(-2).concat('RED');
      fila.concat(pt).forEach(function(s){
        const rv = diretas.indexOf(s) >= 0 ? [] : M.filaRevisao(s, (fl._ja[s] || []).concat(fl[s]), fl._an[s] ? fl._an[s].pesos : [], 0.12, { cheias: false, disc: a.ritmo.disc });
        revisadas[s] = plano.revSeq[s] = rv; fr[s] = fl[s].concat(rv);
      });
      // a revisão do fim do bloco ocupa sessões inteiras; o tamanho de referência delas sai da semana-tipo da fila, igual em
      // todas as etapas (a matéria atravessa mais de uma, e a conta dela não pode mudar no meio)
      const tipo = fila.slice(0, k).concat(pt.slice(0, 1)), ses = [];
      M.semanaModelo(Object.assign({}, cfg, { blocosPresos: null, materias: pesos(a, tipo) })).forEach(function(d){ d.forEach(function(x){ if(!x.fixo) ses.push(x.min); }); });
      const med = Math.max(30, ses.length ? Math.round(ses.reduce(function(x, m){ return x + m; }, 0) / ses.length / 5) * 5 : 90);
      fila.concat(pt).forEach(function(s){ fl[s].forEach(function(t){ if(t.tipo === 'revbloco') t.min = t.dias * med; }); });
      // a semana de uma etapa. Com alguma matéria pronta, ela ganha a revisão das que já terminaram (quem não usa flashcards já
      // tem a revisão da semana, e as prontas entram nela)
      const semanaDa = function(n, ms, antes){
        const rs = cfg.revSemana || {}, cfgE = Object.assign({}, cfg, { semanaChave: chaveSem('e' + n, ms.filter(function(s){ return antes.indexOf(s) < 0; }), cfg.idiomasRodizio) }, antes.length ? { revSemana: PE.revComProntas(a, rs) } : {});
        const ps = pesos(a, ms); return { cfg: cfgE, ps: ps, sem: M.semanaModelo(Object.assign({}, cfgE, { sessaoInteira: inteira(fl, ms), materias: ps })) };
      };
      est.fases.filter(PE.ehEtapa).forEach(function(f){ const w = semanaDa(f.ciclo, f.mats.filter(tem), f.prontas || []); plano.semanas.push({ nome: f.nome, ciclo: f.ciclo, mats: w.ps, sem: w.sem, idiomas: cfg.idiomasRodizio }); });
      if(noFinal) return;
      const resta = function(s){ return fr[s].some(function(t){ return t.min > 0 && !est.feitas[t.id]; }); };
      let prontas = (ult && ult.prontas || []).filter(function(s){ return fila.indexOf(s) >= 0; });
      let segue = false;   // só o primeiro trecho pode continuar uma etapa que já vinha
      for(let guarda = 0; guarda < 40 && !acabou(); guarda++){
        // a matéria que já tinha acabado e ganhou tarefa de novo (um "não deu", uma unidade nova) volta a mais, sem tirar o lugar de ninguém
        const uE = est.fases.filter(function(f){ return f.tipo !== 'retafinal'; }).slice(-1)[0], daVez = PE.ehEtapa(uE) && !segue ? fila.filter(function(s){ return uE.mats.indexOf(s) >= 0 && (uE.prontas || []).indexOf(s) < 0 && prontas.indexOf(s) < 0; }) : [];
        // uma da vez já acabou, e a etapa pode estar esperando a outra, que acaba na mesma semana (quem decide é o motor)
        const espera = daVez.some(resta) && daVez.some(function(s){ return !resta(s); }); segue = true;
        if(!espera) prontas = prontas.concat(fila.filter(function(s){ return prontas.indexOf(s) < 0 && !resta(s); }));
        const vez = espera ? daVez : fila.filter(function(s){ return prontas.indexOf(s) < 0; }).slice(0, k), volta = prontas.filter(resta);
        const ultima = !espera && fila.length - prontas.length <= k, u = est.fases.filter(function(f){ return f.tipo !== 'retafinal'; }).slice(-1)[0], ja = PE.ehEtapa(u) ? u.mats : [];
        // é a mesma etapa enquanto ninguém entra e ninguém sai no meio (na última, as matérias acabam uma a uma)
        const mesma = ja.length > 0 && vez.every(function(s){ return ja.indexOf(s) >= 0; }) && ja.every(function(s){ return fila.indexOf(s) < 0 || vez.indexOf(s) >= 0 || prontas.indexOf(s) >= 0; }), n = est.fases.reduce(function(x, f){ return Math.max(x, f.ciclo || 0); }, 0) + (mesma ? 0 : 1);
        // Português em paralelo: a gramática desde o começo, as provas antigas no 2º terço da fila e a redação no último (ou
        // antes, se a parte anterior já acabou). A parte nova entra quando uma etapa começa, nunca no meio: refeito num dia
        // qualquer da etapa, o plano tem de dar o mesmo
        const parte = pt.filter(function(s, i){ return resta(s) && (mesma && !ultima ? ja.indexOf(s) >= 0 : !vez.length || !pt.slice(0, i).some(resta) || Math.floor(i * n0 / pt.length) <= Math.min(prontas.length, n0 - 1)); });
        const mats = vez.concat(volta, parte); if(!mats.length) break;
        const nome = mesma ? u.nome : 'Etapa ' + (est.fases.filter(PE.ehEtapa).length + 1), todas = mesma ? u.mats.concat(mats.filter(function(s){ return u.mats.indexOf(s) < 0; })) : mats;
        const antes = mesma ? u.prontas || [] : prontas.slice(), w = semanaDa(n, todas, antes), cfgE = w.cfg;
        const ini = est.desde, p = M.projetar(cfgE, fr, w.sem, ini, Object.assign({}, opt0, estado(), { mats: todas }, ultima ? {} : { ateUma: vez }));
        if(!p.dias.length){ if(espera) continue; break; }
        if(mesma) plano.semanas = plano.semanas.filter(function(x){ return x.ciclo !== n; });
        plano.semanas.push({ nome: nome, ciclo: n, mats: w.ps, sem: w.sem, idiomas: cfg.idiomasRodizio });
        fase({ nome: nome, tipo: 'estudo', ciclo: n, ini: ini, fim: p.fim, mats: todas, prontas: antes, porVez: k, idiomas: cfg.idiomasRodizio }, p);
        junta(p); if(ultima) break;
      }
    }
    if(a.modo === 'integrado'){
      const mats = ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP', 'LPL', 'RED'].filter(tem);
      const ps = pesos(a, mats), sem = M.semanaModelo(Object.assign({}, cfg, { semanaChave: chaveSem('int', PE.matsDoPlano(a), cfg.idiomasRodizio), sessaoInteira: inteira(fl, mats), materias: ps }));
      ajustaRevBloco(fl, mats, sem);
      const ini = est.desde, p = M.projetar(cfg, fl, sem, ini, Object.assign({}, opt0, estado(), { mats: mats, eventos: comProva(simulados(M.iso(M.soma(M.D(a.inicio), 21)), 28, 60)) }));
      plano.semanas.push({ nome: 'Estudo integrado', mats: ps, sem: sem });
      if(!noFinal){ fase({ nome: 'Estudo integrado', tipo: 'estudo', ini: ini, fim: p.fim, mats: mats }, p); junta(p); }
    } else if(a.modo === 'sequencia')emSequencia();
    else {
      // v4: os ciclos da Ubique ou os que a pessoa montou (1 a 6, com nome e as matérias que ela quiser,
      // idiomas inclusive). Português (LP) dividido como no Ciclo Ubique: gramática e itens, depois as provas
      // antigas (LPL), depois a redação (RED), pelos ciclos em que a pessoa pôs Português.
      const cics = PE.ciclosDe(a), meus = cics.length && cics[0].meu;
      const doCiclo = cics.map(function(c){ return c.mats.filter(function(s){ return PE.IDIOMAS.indexOf(s) < 0 && s !== 'LP'; }); });
      if(meus){
        const comLP = cics.map(function(c, i){ return c.mats.indexOf('LP') >= 0 ? i : -1; }).filter(function(i){ return i >= 0; });
        ['LP', 'LPL', 'RED'].forEach(function(s, i){ if(comLP.length) doCiclo[comLP[Math.min(comLP.length - 1, Math.floor(i * comLP.length / 3))]].push(s); });
      } else cics.forEach(function(c, i){ doCiclo[i] = c.mats.slice(); });
      // a matéria que aparece em mais de um ciclo só fecha o último deles: nos anteriores ela usa o tempo
      // dela, mas não segura o ciclo (o ciclo acaba quando as matérias que acabam nele acabam)
      const ultimo = {}; doCiclo.forEach(function(ms, i){ ms.forEach(function(s){ ultimo[s] = i; }); });
      const onde = noFinal ? cics.length : ult ? cics.findIndex(function(c){ return c.n === ult.ciclo && (ult.nome === c.nome || ult.nome === 'Revisão · ' + c.nome); }) : -1, soRevisao = !!ult && ult.tipo === 'revisao';
      const atual = onde < 0 ? 0 : onde + (soRevisao ? 1 : 0);
      for(let i = 0; i < atual && atual < cics.length; i++) doCiclo[i].forEach(function(s){ if(ultimo[s] < atual && pende(s).length){ ultimo[s] = atual; if(doCiclo[atual].indexOf(s) < 0) doCiclo[atual].push(s); } });
      cics.forEach(function(c, ci){
        if(acabou()) return;
        const mats = doCiclo[ci].filter(tem);
        if(!mats.length) return;
        const fechado = ci < atual;                // o estudo deste ciclo já terminou
        let fecha = mats.filter(function(s){ return ultimo[s] === ci; });
        if(!fecha.length) fecha = mats;
        const ids = meus ? c.mats.filter(function(s){ return PE.IDIOMAS.indexOf(s) >= 0; }) : cfg.idiomasRodizio;
        const cfgC = Object.assign({}, cfg, { idiomasRodizio: ids, semanaChave: chaveSem('c' + c.n, c.mats, ids) }), ps = pesos(a, mats), comRev = ci < cics.length - 1 && (meus || c.n < 3);
        const base = {}; mats.forEach(function(s){ base[s] = fl[s]; });
        // cada tema estudado revisa na proporção do tamanho e da cobrança
        const rev = function(){ const o = { rv: {}, fr: Object.assign({}, fl), mr: [] }; mats.forEach(function(s){ const rv = M.filaRevisao(s, (fl._ja[s] || []).concat(fl[s]), fl._an[s] ? fl._an[s].pesos : [], 0.12, { cheias: cheias, disc: a.ritmo.disc }); o.rv[s] = rv; if(rv.length){ o.fr[s] = rv; o.mr.push(s); } }); return o; };
        const projRev = function(o, ini, e){
          const psR = o.mr.map(function(s){ return { sig: s, peso: Math.max(0.3, o.fr[s].reduce(function(x, t){ return x + t.min; }, 0) / 600), por: [] }; });
          const semR = M.semanaModelo(Object.assign({}, cfgC, { semanaChave: cfgC.semanaChave + '|rev', sessaoInteira: inteira(o.fr, o.mr), materias: psR }));
          const p = M.projetar(cfgC, o.fr, semR, ini, Object.assign({}, opt0, { mats: o.mr, feitas: e.feitas, parcialFr: e.parcialFr, sessoesFeitas: e.sessoesFeitas }));
          p.semana = { nome: 'Revisão · ' + c.nome, ciclo: c.n, mats: psR, sem: semR, idiomas: ids, revisao: true }; return p;
        };
        const minRev = function(o){ return o.mr.reduce(function(x, s){ return x + o.fr[s].reduce(function(y, t){ return y + t.min; }, 0); }, 0); };
        // as tarefas elásticas do ciclo multiplicadas por k
        const estica = function(k){ mats.forEach(function(s){ fl[s] = k === 1 || fecha.indexOf(s) < 0 ? base[s] : base[s].map(function(t){ return ELASTICA[t.tipo] && t.min > 0 ? Object.assign({}, t, { min: Math.max(5, Math.round(t.min * k)), rapida: t.rapida || k < 0.95 }) : t; }); }); };
        if(fechado){
          if(compasso[c.n]){ plano.compasso[c.n] = compasso[c.n]; estica(compasso[c.n]); }
          const sem = M.semanaModelo(Object.assign({}, cfgC, { sessaoInteira: inteira(fl, mats), materias: ps })); ajustaRevBloco(fl, mats, sem);
          const sc = { nome: c.nome, ciclo: c.n, mats: ps, sem: sem, idiomas: ids }; plano.semanas.push(sc);
          if(comRev){
            const o = rev(); Object.assign(revisadas, o.rv);
            if(ci === onde && soRevisao){ const ini = est.desde, pr = projRev(o, ini, est); sc.rev = pr.semana; fase({ nome: 'Revisão · ' + c.nome, tipo: 'revisao', ciclo: c.n, ini: ini, fim: pr.fim, mats: o.mr, min: minRev(o) }, pr); if(pr.dias.length) junta(pr); }
          }
          const fs = est.fases.filter(function(f){ return f.ciclo === c.n && (f.nome === c.nome || f.nome === 'Revisão · ' + c.nome); });
          if(fs.length) plano.cicloNat[c.n] = PE.difDias(fs[0].ini, fs[fs.length - 1].fim) + 1;
          return;
        }
        // o ciclo inteiro (estudo + a revisão dele) com as tarefas elásticas multiplicadas por k
        const corre = function(k){
          estica(k);
          const sem = M.semanaModelo(Object.assign({}, cfgC, { sessaoInteira: inteira(fl, mats), materias: ps }));
          ajustaRevBloco(fl, mats, sem);
          const ini = est.desde, p = M.projetar(cfgC, fl, sem, ini, Object.assign({}, opt0, estado(), { mats: fecha })), out = { sem: sem, ini: ini, p: p, fim: p.dias.length ? p.fim : null };
          if(comRev && !(corte && p.proximo > corte)){
            const o = rev();
            out.rv = o.rv; out.pr = projRev(o, p.proximo, p); out.iniR = p.proximo; out.mr = o.mr; out.minR = minRev(o);
            if(out.pr.dias.length) out.fim = out.pr.fim;
          }
          return out;
        };
        // v7 (R7-12): a duração escolhida vale do começo do ciclo ao fim da revisão dele; o tempo de cada unidade se
        // ajusta até o fim cair perto da data (até 3 dias antes)
        const velha = est.fases.find(function(f){ return f.ciclo === c.n && f.nome === c.nome; }), iniC = velha ? velha.ini : est.desde;
        let x = corre(1); const nat = x.fim;
        if(nat) plano.cicloNat[c.n] = PE.difDias(iniC, nat) + 1;
        const quer = !corte ? PE.diasDur((a.cicloDur || {})[c.n]) : null;
        if(quer && nat){
          const alvo = M.iso(M.soma(M.D(iniC), quer - 1)), resta = Math.max(3, PE.difDias(est.desde, alvo) + 1);
          let k = 1, melhor = null, lo = 0.03, hi = 12, firme = false;
          // com as mesmas respostas, o compasso do ciclo em curso fica o do último dia fechado, enquanto o fim couber
          if(compasso[c.n] && mesmas){ k = compasso[c.n]; x = corre(k); const d0 = PE.difDias(x.fim, alvo); firme = d0 >= 0 && d0 <= 10; if(firme) melhor = { k: k, d: d0 }; else { k = 1; x = corre(1); } }
          if(!firme) for(let i = 0; i < 14; i++){
            const d = PE.difDias(x.fim, alvo);
            if(d >= 0 && (!melhor || d < melhor.d)) melhor = { k: k, d: d };
            if(d >= 0 && d <= 3) break;
            if(d < 0) hi = Math.min(hi, k); else lo = Math.max(lo, k);
            let kn = k * resta / Math.max(1, PE.difDias(est.desde, x.fim) + 1);
            if(!(kn > lo && kn < hi) || Math.abs(kn - k) < 0.004) kn = hi < 12 ? (lo + hi) / 2 : Math.min(12, k * 1.5);
            if(hi - lo < 0.006) break;
            k = kn; x = corre(k);
          }
          if(!melhor || melhor.k !== k){ k = melhor ? melhor.k : lo; x = corre(k); }
          plano.compasso[c.n] = k;
        }
        plano.semanas.push(Object.assign({ nome: c.nome, ciclo: c.n, mats: ps, sem: x.sem, idiomas: ids }, x.pr ? { rev: x.pr.semana } : {}));   // rev = a semana da revisão do ciclo
        fase(Object.assign({ nome: c.nome, tipo: 'estudo', ciclo: c.n, ini: x.ini, fim: x.p.fim, mats: mats, idiomas: ids }, quer ? { escolhida: true } : {}), x.p);
        junta(x.p);
        if(x.pr){
          Object.assign(revisadas, x.rv);
          fase(Object.assign({ nome: 'Revisão · ' + c.nome, tipo: 'revisao', ciclo: c.n, ini: x.iniR, fim: x.pr.fim, mats: x.mr, min: x.minR }, quer ? { escolhida: true } : {}), x.pr);
          junta(x.pr);
        }
      });
    }
    Object.keys(fl).forEach(function(s){ if(s[0] !== '_') plano.estudo[s] = fl[s].reduce(function(x, t){ return x + t.min; }, 0); });
    if(acabou()) return plano;
    // a revisão geral (antes "Ciclo 4 · reta final"): revisão dirigida de todas as matérias e um simulado por semana
    const c4 = PE.CICLOS[3], ff = Object.assign({}, fl), mf = [];
    c4.mats.forEach(function(s){ const an = fl._an[s]; if(!an) return; const q = M.filaRetaFinal(s, an.pesos, Math.round(plano.estudo[s] * 0.06 + (s === 'LP' ? plano.estudo.LPL * 0.06 : 0)), { discs: cheias ? M.discPendentes((fl._ja[s] || []).concat(fl[s]), revisadas[s]) : [], disc: a.ritmo.disc }); if(q.length){ ff[s] = q; mf.push(s); } });
    if(noFinal) c4.mats.concat('LPL', 'RED').forEach(function(s){ const l = pende(s); if(!l.length) return; ff[s] = l.concat(mf.indexOf(s) >= 0 ? ff[s] : []); if(mf.indexOf(s) < 0) mf.push(s); });
    const psF = mf.map(function(s){ return { sig: s, peso: Math.max(0.3, ff[s].reduce(function(x, t){ return x + t.min; }, 0) / 900) }; });
    const semF = M.semanaModelo(Object.assign({}, cfg, { semanaChave: chaveSem('final', [], cfg.idiomasRodizio), sessaoInteira: inteira(ff, mf), materias: psF }));
    const iniF = est.desde, pf = M.projetar(cfg, ff, semF, iniF, Object.assign({}, opt0, estado(), { mats: mf, eventos: comProva(simulados(noFinal ? ult.ini : iniF, 7, 30)) }));
    const nF = a.modo === 'integrado' ? 2 : a.modo === 'sequencia' ? est.fases.reduce(function(x, f){ return Math.max(x, f.tipo === 'final' ? 0 : f.ciclo || 0); }, 0) + 1 : PE.ciclosDe(a).length + 1, nomeF = 'Revisão geral';   // v5: a reta final agora depende do edital (PE.retaFinal); o fim da temporada é a revisão geral
    plano.semanas.push({ nome: nomeF + ' · tudo e simulados', ciclo: nF, mats: psF, sem: semF });
    fase({ nome: nomeF, tipo: 'final', ciclo: nF, ini: iniF, fim: pf.fim, mats: mf }, pf);
    junta(pf);
    if(corte) return plano;
    // a reta final: do edital até a 2ª fase, uma prova inteira por semana no horário da prova, revisão dirigida
    // pelo peso e discursivas no tempo da prova. Os dias dela tomam o lugar da pausa da temporada.
    if(janela){
      const cfgR = Object.assign({}, cfg, { pausas: (cfg.pausas || []).filter(function(x){ return !x.retaFinal; }) }), fR = {}, mR = [];
      c4.mats.forEach(function(s){ const an = fl._an[s]; if(!an) return; const q = M.filaRetaFinal(s, an.pesos, Math.round((plano.estudo[s] || 0) * 0.08), { discs: M.discPendentes((fl._ja[s] || []).concat(fl[s]), []).slice(0, 6), disc: a.ritmo.disc });
        if(q.length){ fR[s] = q.map(function(t){ return Object.assign({}, t, { id: 'RF-' + t.id, retaFinal: true }); }); mR.push(s); } });
      const semRF = M.semanaModelo(Object.assign({}, cfgR, { semanaChave: chaveSem('rf', [], cfg.idiomasRodizio), sessaoInteira: inteira(fR, mR), materias: mR.map(function(s){ return { sig: s, peso: Math.max(0.3, fR[s].reduce(function(x, t){ return x + t.min; }, 0) / 900) }; }) }));
      const pR = M.projetar(cfgR, fR, semRF, janela.de, Object.assign({}, opt0, entrou, { mats: mR, ate: janela.ate, eventos: comProva(simulados(janela.de, 7, 20)) }));
      const porData = {}; pR.dias.forEach(function(d){ d.retaFinal = true; porData[d.data] = d; });
      plano.dias = plano.dias.map(function(d){ return porData[d.data] || d; });
      Object.assign(plano.quando, pR.quando);
      plano.semanas.push({ nome: 'Reta final · CACD ' + rf.ano, mats: mR.map(function(s){ return { sig: s, peso: 1, por: [] }; }), sem: semRF, retaFinal: true });
      const jaRF = plano.fases.find(function(f){ return f.tipo === 'retafinal' && f.nome === 'Reta final · CACD ' + rf.ano; });
      if(jaRF){ jaRF.fim = janela.ate; jaRF.mats = mR; } else plano.fases.push({ nome: 'Reta final · CACD ' + rf.ano, tipo: 'retafinal', ini: janela.de, fim: janela.ate, mats: mR, pausa: true });
      plano.fases.sort(function(x, y){ return x.ini < y.ini ? -1 : x.ini > y.ini ? 1 : 0; });
    }
    return plano;
  }

  // Cada simulado leva o nome da prova que a pessoa MENOS viu até aquele dia (os itens das provas
  // aparecem nos temas); o simulado inédito da Ubique vem primeiro. O aviso diz quanto já foi visto.
  function nomearSimulados(plano){
    const fimTema = {};
    Object.keys(plano.quando).forEach(function(id){
      const t = achaTarefa(plano, id); if(!t || !t.macro || t.refaz || ['questoes', 'itens', 'topico'].indexOf(t.tipo) < 0) return;
      const f = plano.quando[id].fim; if(!fimTema[t.macro] || f > fimTema[t.macro]) fimTema[t.macro] = f;
    });
    const usados = {};
    // nos dias que já passaram, o nome fica; só conta como visto o simulado que a pessoa fez
    const fez = function(d){ return d.sessoes.find(function(s){ return s.evento && (s.feito || s.emParte != null); }); };
    plano.dias.forEach(function(d){ if(d.fechado && d.evento && d.evento.sig === 'SIM' && fez(d)) usados[d.evento.id] = true; });
    plano.dias.forEach(function(d){
      if(d.fechado || !d.evento || d.evento.sig !== 'SIM') return;
      const m = (fez(d) || {}).mk;               // marcado hoje: continua sendo o que a pessoa fez
      if(m && m.sim){ usados[m.sim.id] = true; d.evento = m.sim; return; }
      const op = PE.SIMS.filter(function(s){ return !usados[s.id]; }).map(function(s){ return Object.assign({}, s, { visto: s.inedito ? 0 : vistoAte(s.ano, d.data, fimTema) }); });
      op.sort(function(x, y){ return (x.inedito ? -1 : 0) - (y.inedito ? -1 : 0) || x.visto - y.visto; });
      const s = op[0] || { id: 'x', txt: 'Simulado', visto: 0 };
      usados[s.id] = true; d.evento = { sig: 'SIM', id: s.id, txt: s.txt, visto: s.visto, inedito: !!s.inedito };
    });
  }
  function vistoAte(ano, data, fimTema){
    const y = ano.slice(2); let tot = 0, vis = 0;
    window.PlanoDados.MACRO_RAW.forEach(function(l){ const m = M.lerMacro(l), n = m.anos[y] || 0; tot += n; if(fimTema[m.c] && fimTema[m.c] < data) vis += n; });
    return tot ? Math.round(vis / tot * 100) : 0;
  }
  function achaTarefa(plano, id){
    if(!plano._idx){ plano._idx = {}; plano.dias.forEach(function(d){ d.sessoes.forEach(function(s){ s.itens.forEach(function(it){ plano._idx[it.t.id] = it.t; }); }); }); }
    return plano._idx[id];
  }
  PE.achaTarefa = achaTarefa;

  // adesão: fração das sessões planejadas que a pessoa cumpriu do início até ontem
  function adesao(P){
    let plan = 0, nao = 0, mudo = 0;
    P.dias.forEach(function(d){ if(d.data >= PE.HOJE) return; d.sessoes.forEach(function(s){ if(s.extra) return; plan++; if(s.naoDeu || s.sem) nao++; if(s.sem) mudo++; }); });
    // o ritmo real só se sabe de quem marca: com a maior parte dos dias sem marcar, não há projeção nem porcentagem
    P.ritmoMudo = mudo > 0 && mudo * 2 > plan;
    return plan ? (plan - nao) / plan : 1;
  }

  // ── v6 (D3, D6): o plano com prazo ──
  // A pessoa escolhe o modo do plano: com prazo definido (a.planoModo 'prazo', a.duracao { anos } ou { ateProva })
  // ou sob medida (no ritmo dela). Com prazo, o plano parte do ritmo da pessoa (do teste; sem teste, o ritmo
  // médio) e nunca desacelera abaixo dele: se cabe com folga, termina antes (meta.sobra). Se não cabe, acelera
  // até 25 parágrafos por hora e, passando disso, aplica os cortes, nesta ordem e só o necessário (D6). O 5º
  // degrau é o sobrevoo: acima de RITMO_MAX a leitura vira sobrevoo, e o plano nunca recusa o prazo.
  PE.RITMO_MEDIO = { par: 15, item: 90, disc: 90 };
  // v7 (R7-7): estes textos são da equipe (Sala e Admin). O aluno lê PE.promessaPlano.
  PE.CORTES = [['brainstorm', 'Discursivas só no plano do texto (brainstorm), sem a redação inteira.'],
    ['ult10', 'Itens de prova das últimas 10 provas (os de 2003 a 2015 não entram nesta temporada).'],
    ['extra', 'Só as unidades essenciais de cada tema (as extras não entram nesta temporada).'],
    ['ult5', 'Itens de prova das últimas 5 provas (2022 a 2026).'],
    ['sobrevoo', 'Leitura mais rápida que o ritmo da pessoa.']];
  PE.RITMO_MAX = window.PlanoDados.RITMO_PLANO.ritmo_max || 25;                                     // no painel, aba Prazo
  // trava da conta (não é um ritmo proposto): o sobrevoo nunca recusa o prazo (RETORNO-5, aprovado), então o
  // ritmo sobe o que for preciso; a trava só evita conta sem fim quando o tempo fixo da semana já não cabe
  PE.RITMO_SOBREVOO_MAX = 400;
  PE.fraseCorte = function(id){ const x = PE.CORTES.find(function(c){ return c[0] === id; }); return x ? x[1] : id; };
  // o ritmo da pessoa: o do teste (guardado em _ritmoTeste) ou, sem teste, o ritmo médio
  PE.ritmoProprio = function(a){
    if(a.teste){ if(!a._ritmoTeste) a._ritmoTeste = Object.assign({}, a.ritmo); return Object.assign({}, a._ritmoTeste); }
    return Object.assign({}, PE.RITMO_MEDIO);
  };
  // o fim alvo do prazo: o início + os anos escolhidos, ou a véspera da 1ª fase do CACD escolhido
  PE.fimAlvo = function(a){
    // v7: o prazo escolhido numa mudança de estratégia conta a partir dela (d.desde), e não do começo do plano
    const d = a.duracao || { anos: 2 }, ini = d.desde && d.desde > a.inicio ? d.desde : a.inicio;
    if(d.ateProva){
      const pv = PE.provaDe(+d.ateProva);
      if(pv && pv.fase1 > ini){ const fim = M.iso(M.soma(M.D(pv.fase1), -1)); return { fim: fim, anos: Math.round(PE.difDias(ini, fim) / 365.25 * 10) / 10, prova: pv }; }
    }
    const anos = Math.max(0.25, +d.anos || 2);
    return { fim: M.iso(M.soma(M.D(ini), Math.round(anos * 365.25))), anos: anos, prova: null };
  };
  // com as mesmas respostas, o ritmo do prazo não muda de um dia para o outro: vale o do último dia fechado, enquanto o
  // plano couber no prazo com ele (a foto do dia guarda)
  // (a grade sem nada na madrugada conta como a de antes, das 6h às 24h: a chave dos planos que já andavam é a mesma)
  PE.chaveRespostas = function(a){ const s = (assina(PE.fotoRespostas(a)) + assina(PE.pesoManual)).replace(/(["|])\.{12}(?=[.ew]{36}["|#])/g, '$1'); let h = 5381; for(let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) % 4294967296; return h.toString(36); };
  function montarMeta(a, fator){
    const rp = PE.ritmoProprio(a);
    if(a.planoModo !== 'prazo'){
      a.ritmo = rp; a._cortes = []; PE.limpaCache();
      const P0 = montar(a, fator); P0.meta = { modo: 'medida' }; return P0;
    }
    const eps = a._epocas || [], iniC = a.reg ? PE.passado(a).aberto : eps.length ? M.iso(M.soma(M.D(eps[eps.length - 1].ate), 1)) : a.inicio;   // o que já passou não se mexe: a conta é do que falta
    const alvo = PE.fimAlvo(a), dAlvo = Math.max(30, PE.difDias(iniC, alvo.fim)), MAX = PE.RITMO_MAX;
    const roda = function(cortes, ritmo){ a._cortes = cortes.slice(); a.ritmo = Object.assign({}, ritmo); PE.limpaCache(); return montar(a, fator); };
    const acelera = function(r0, P0){
      const k = PE.difDias(iniC, P0.fim) / dAlvo;
      // passou do prazo: o ritmo sobe pelo menos 1 (por 1 ou 2 dias, o arredondamento dava o mesmo ritmo, e vinha um corte à toa)
      return { par: k > 1 ? Math.max(rp.par, r0.par + 1, Math.round(r0.par * k * 1.02)) : Math.max(rp.par, Math.round(r0.par * k)), item: Math.max(30, Math.min(rp.item, Math.round(r0.item / k))), disc: r0.disc };
    };
    // ajusta o ritmo até o fim cair na última semana antes do prazo (no máximo n voltas); devolve o melhor
    const ajusta = function(cortes, P0, n){
      let P = P0, r = Object.assign({}, a.ritmo), melhor = P0.fim <= alvo.fim ? { P: P0, r: r } : null;
      for(let i = 0; i < n; i++){
        if(P.fim <= alvo.fim && (PE.difDias(P.fim, alvo.fim) <= 7 || r.par <= rp.par)) break;
        if(r.par >= PE.RITMO_SOBREVOO_MAX && P.fim > alvo.fim) break;
        r = acelera(r, P); r.par = Math.min(PE.RITMO_SOBREVOO_MAX, r.par);
        P = roda(cortes, r);
        if(P.fim <= alvo.fim && (!melhor || P.fim > melhor.P.fim)) melhor = { P: P, r: Object.assign({}, r) };
      }
      return melhor || { P: P, r: r };
    };
    const cortes = [], ultF = a.reg ? ((a.reg[PE.fechadoAte(a)] || {}).foto || {}).r : null;
    let P = null, x = null, firme = false;
    if(ultF && ultF.k === PE.chaveRespostas(a) && a.planoModo === 'prazo'){
      const r0 = { par: ultF.par, item: ultF.item, disc: ultF.disc }, c0 = (ultF.cortes || []).filter(function(c){ return c !== 'sobrevoo'; });
      P = roda(c0, r0); x = { P: P, r: r0 };
      const folga = PE.difDias(P.fim, alvo.fim);
      firme = folga >= 0 && (folga <= 14 || (r0.par <= rp.par && !c0.length));
      if(firme) c0.forEach(function(c){ cortes.push(c); });
    }
    if(!firme){ P = roda(cortes, rp); x = { P: P, r: rp }; }
    if(!firme && P.fim > alvo.fim){
      for(;;){
        x = ajusta(cortes, P, 2);
        if(x.r.par <= MAX && x.P.fim <= alvo.fim) break;
        if(cortes.length >= 4) break;
        cortes.push(PE.CORTES[cortes.length][0]);
        P = roda(cortes, rp); x = { P: P, r: rp };
        if(P.fim <= alvo.fim) break;
      }
      // a volta fina: com os cortes escolhidos, o ritmo que fecha na última semana antes do prazo
      if(x.P.fim > alvo.fim || PE.difDias(x.P.fim, alvo.fim) > 7){ a.ritmo = Object.assign({}, x.r); x = ajusta(cortes, x.P, 6); }
    }
    const sobrevoo = x.r.par > MAX;
    if(sobrevoo) cortes.push('sobrevoo');
    P = roda(cortes, x.r);
    const passa = PE.difDias(alvo.fim, P.fim);
    let aviso = null;
    if(passa > 0) aviso = 'O plano termina ' + passa + (passa === 1 ? ' dia' : ' dias') + ' depois do prazo: o tempo fixo da semana (flashcards, idiomas, revisões) pede mais. Mais horas na semana ou um prazo maior resolvem.';
    else if(sobrevoo) aviso = 'A leitura vai a ' + a.ritmo.par + ' parágrafos por hora; o ritmo da pessoa é ' + rp.par + '. Mais horas na semana ou um prazo maior dão mais tempo para cada unidade.';
    P.meta = { modo: 'prazo', anos: alvo.anos, ateProva: (a.duracao || {}).ateProva || null, fimAlvo: alvo.fim, fim: P.fim, sobra: Math.max(0, PE.difDias(P.fim, alvo.fim)),
      cortes: cortes.slice(), textoCortes: cortes.map(function(c){ return [c, PE.fraseCorte(c)]; }), ritmoProprio: rp, ritmo: Object.assign({}, a.ritmo), sobrevoo: sobrevoo, aviso: aviso };
    return P;
  }
  PE.montarMeta = montarMeta;

  // ── v7 (R7-13): mudar no meio do caminho, sem reiniciar ──
  // As respostas que mandam no desenho do plano. Quando uma delas muda com o plano em andamento, os dias que já
  // passaram ficam como estão (a._epocas) e o plano novo vale de hoje em diante.
  const RESPOSTAS = ['planoModo', 'duracao', 'cicloDur', 'modo', 'grade', 'porDia', 'semanaIni', 'ciclosModo', 'ciclosMeus', 'materias', 'falcon', 'banco', 'cursos', 'livros', 'material',
    'niveis', 'idiomaProva', 'discModo', 'questoesPrep', 'qAntes', 'flash', 'cartoes', 'segCarta', 'flashQuando', 'revisao', 'formacao', 'graduacao', 'provas', 'ponto', 'estudado', 'voltaModo', 'feitos', 'diagRes', 'diagTema', 'diagAplicado', 'ajusteDir', 'manutencao', 'pesoCai', 'moverExtra', 'teste', 'blocos', 'porVez', 'filaSeq'];
  PE.fotoRespostas = function(a){
    const f = {}; RESPOSTAS.forEach(function(k){ if(a[k] !== undefined && a[k] !== null) f[k] = copia(a[k]); });
    if(f.cursos) f.cursos.forEach(function(c){ delete c.capa; });
    if(f.blocos){ if(PE.blocosDe(a)){ delete f.blocos.log; delete f.blocos.grade0; } else delete f.blocos; }
    f._proprio = PE.ritmoProprio(a); return f;
  };
  const ontem = function(){ return M.iso(M.soma(M.D(PE.HOJE), -1)); };
  const assina = PE.canon = function(x){ return JSON.stringify(x, function(k, v){ if(!v || typeof v !== 'object' || Array.isArray(v)) return v; const o = {}; Object.keys(v).sort().forEach(function(c){ o[c] = v[c]; }); return o; }) || 'null'; };
  // guarda o que já passou com as respostas que valiam (uma vez por dia: duas mudanças no mesmo dia são a mesma virada)
  function congela(a, vig){
    if(a.reg) return false;                      // na plataforma, o que passou está guardado dia a dia (aluno.plano_dias)
    const ate = ontem(), eps = a._epocas || [], u = eps[eps.length - 1];
    if(ate < a.inicio || (u && u.ate >= ate)) return false;
    const resp = copia(vig.respostas); delete resp._proprio; resp.ritmo = copia(vig.ritmo); resp._cortes = copia(vig.cortes || []);
    if(vig.respostas._proprio && vig.respostas.teste) resp._ritmoTeste = copia(vig.respostas._proprio);
    a._epocas = eps.concat([{ ate: ate, completa: true, respostas: resp, pesoManual: copia(vig.pesoManual || {}) }]);
    return true;
  }
  const vigencia = function(a){ return { inicio: a.inicio, respostas: PE.fotoRespostas(a), ritmo: copia(a.ritmo), cortes: copia(a._cortes || []), pesoManual: copia(PE.pesoManual) }; };

  PE.recalcular = function(motivo, quieto){
    const a = PE.A(), antes = PE.P && PE.P._de === a ? { fim: PE.P.fim, fases: PE.P.fases.map(function(f){ return [f.nome, f.fim]; }) } : null;
    const vg = a._vigente;
    if(vg && vg.inicio === a.inicio && assina(vg.respostas) + assina(vg.pesoManual) !== assina(PE.fotoRespostas(a)) + assina(PE.pesoManual)) congela(a, vg);
    if(vg && vg.inicio !== a.inicio) a._epocas = null;   // começou em outro dia: é outro plano
    PE.P = montarMeta(a);
    Object.defineProperty(PE.P, '_de', { value: a, configurable: true });
    a._vigente = vigencia(a);
    PE.aviso = null;
    // foto da grade por ciclo (retorno 2, ponto 1): tirada quando o ciclo começa e guardada; mudar o
    // horário depois vale do dia da mudança em diante e não apaga a foto dos ciclos que já começaram
    a.fotos = (a.pedido || {}).status === 'rascunho' ? {} : a.fotos || {};
    if(PE.temHoras(a)) PE.P.fases.forEach(function(f){ if(f.tipo !== 'revisao' && f.ini <= PE.HOJE && !a.fotos[f.nome]) a.fotos[f.nome] = { grade: a.grade.slice(), em: f.ini }; });
    if(motivo && antes){
      // só o que ainda vem pela frente: a fase que já terminou não anda. Quando o plano passa a ter outras fases (dos ciclos
      // para a sequência, por exemplo), não há o que comparar: conta o que vem agora
      const vem = PE.P.fases.filter(function(f){ return f.fim >= PE.HOJE && f.tipo !== 'retafinal'; }), era = function(f){ return antes.fases.find(function(x){ return x[0] === f.nome; }); }, data = PE.dataCurta;
      if(vem.some(function(f){ return f.tipo === 'estudo' && !era(f); })) PE.aviso = motivo + ' Agora vem ' + vem.slice(0, 2).map(function(f){ return f.nome + ', até ' + data(f.fim); }).join('; depois, ') + '. Fim do plano: ' + (PE.P.fim !== antes.fim ? 'de ' + data(antes.fim) + ' para ' : '') + data(PE.P.fim) + '.';
      else {
        const mud = vem.map(function(f){ const o = era(f); return o && o[1] !== f.fim ? f.nome + ': de ' + data(o[1]) + ' para ' + data(f.fim) : null; }).filter(Boolean);
        PE.aviso = motivo + ' ' + (mud.length ? 'O que andou: ' + mud.slice(0, 2).join('; ') + (PE.P.fim !== antes.fim ? '. Fim do plano: ' + data(PE.P.fim) + '.' : '.') : 'Nenhuma data mudou: havia folga para absorver.');
      }
    }
    const ad = adesao(PE.P);
    PE.P.adesao = ad;
    PE.P75 = ad < 0.995 && !PE.P.ritmoMudo ? montar(a, Math.max(0.4, ad)) : PE.P;
    if(PE.render && !quieto) PE.render();
  };
  // a mudança que a pessoa faz de propósito (estratégia, ritmo, duração dos ciclos, semana, materiais): vale de hoje
  // em diante e ganha a marca no Cronograma. m = { tipo, titulo, txt, aplica }
  PE.TIT_MUDANCA = { estrategia: 'Mudança de estratégia', ritmo: 'Novo teste de ritmo', ciclos: 'Nova duração dos ciclos', semana: 'Nova semana de estudo', materiais: 'Novos materiais', estudado: 'O que você já tinha estudado' };
  const viraPrazo = function(a, dAntes, mAntes){
    if(a.planoModo === 'prazo' && a.duracao && a.inicio < PE.HOJE && (mAntes !== 'prazo' || JSON.stringify(dAntes) !== JSON.stringify(a.duracao))) a.duracao = Object.assign({}, a.duracao, { desde: PE.HOJE });
  };
  PE.mudarPlano = function(a, m, motivo){
    const antes = PE.temporadaAtual(a, PE.P), fimAntes = PE.P.fim, de = antes ? antes.estrategia : null, d0 = copia(a.duracao), m0 = a.planoModo;
    if(m.aplica) m.aplica(a);
    viraPrazo(a, d0, m0);
    PE.recalcular(motivo || null, true);
    const depois = PE.temporadaAtual(a, PE.P).estrategia, emCurso = a.inicio < PE.HOJE;
    if(emCurso){
      const rot = function(e){ return PE.rotuloEstrategia(e).split(' · ')[0].replace(/^(Com|Sob)/, function(x){ return x.toLowerCase(); }); };
      const txt = m.txt || (m.tipo === 'estrategia' && de ? 'de "' + rot(de) + '" para "' + rot(depois) + '"' : m.tipo === 'ritmo' ? 'as próximas datas seguem o seu ritmo de agora' : '');
      a.mudancas = (a.mudancas || []).filter(function(x){ return !(x.em === PE.HOJE && x.tipo === m.tipo); }).concat([{ em: PE.HOJE, tipo: m.tipo || 'estrategia', titulo: m.titulo || PE.TIT_MUDANCA[m.tipo] || PE.TIT_MUDANCA.estrategia, txt: txt, fimAntes: fimAntes, fimDepois: PE.P.fim }]);
    }
    if(PE.render) PE.render();
    return { fimAntes: fimAntes, fimDepois: PE.P.fim };
  };
  // o mesmo, sem gravar: para a tela dizer "hoje termina em X; com a mudança, em Y" antes de a pessoa confirmar
  PE.simulaMudanca = function(a, m){
    const pars = PE.ADM.previstas.map(function(p){ return p.par; }), ritmo = copia(a.ritmo), cortes = copia(a._cortes || []), b = copia(Object.assign({}, a, { _vigente: null, foto: null, reg: undefined }));
    if(a.reg) b.reg = a.reg;
    const vg = a._vigente || vigencia(a);
    try {
      if(m.aplica) m.aplica(b);
      viraPrazo(b, a.duracao, a.planoModo);
      if(assina(vg.respostas) !== assina(PE.fotoRespostas(b))) congela(b, vg);
      const P = montarMeta(b);
      return { fimAntes: PE.P.fim, fimDepois: P.fim, P: P, a: b, fases: P.fases.map(function(f){ return { nome: f.nome, ini: f.ini, fim: f.fim }; }) };
    } finally { a.ritmo = ritmo; a._cortes = cortes; PE.limpaCache(); PE.ADM.previstas.forEach(function(p, i){ p.par = pars[i]; }); }
  };
  // as marcas, da mais antiga para a mais nova (a do exemplo ganha as datas de fim na primeira vez)
  PE.mudancas = function(a){
    const l = (a.mudancas || []).slice().sort(function(x, y){ return x.em < y.em ? -1 : 1; });
    l.forEach(function(x){
      if(x.fimAntes || !PE.P || PE.P._de !== a) return;
      const ep = (a._epocas || []).filter(function(e){ return e.ate < x.em; }).slice(-1)[0];
      if(!ep) return;
      const pars = PE.ADM.previstas.map(function(p){ return p.par; });
      try { const b = Object.assign(copia(Object.assign({}, a, { _vigente: null })), { _epocas: null, duracao: undefined }, copia(ep.respostas)); x.fimAntes = montarMeta(b).fim; }
      finally { PE.limpaCache(); PE.ADM.previstas.forEach(function(p, k){ p.par = pars[k]; }); }
      x.fimDepois = PE.P.fim;
    });
    return l;
  };

  // ── v7 (R7-17): adiantar ──
  // a.adiantadas = { 'aaaa-mm-dd': [ids] }: feito naquele dia, antes do dia em que estava no plano
  PE.adiantaveis = function(a, P, opt){
    P = P || PE.P; opt = opt || {};
    const hoje = PE.HOJE, fase = P.fases.filter(function(f){ return f.ini <= hoje && f.fim >= hoje; }).slice(-1)[0] || P.fases.find(function(f){ return f.fim >= hoje; });
    if(!fase) return [];
    const daFila = {}; Object.keys(P.filas).forEach(function(s){ if(s[0] !== '_') P.filas[s].forEach(function(t){ daFila[t.id] = true; }); });
    const out = [], vis = {}, n = opt.n || 60, ja = {};
    Object.keys(a.adiantadas || {}).forEach(function(k){ (a.adiantadas[k] || []).forEach(function(id){ ja[id] = true; }); });
    Object.keys(a.reg || {}).forEach(function(k){ Object.keys(a.reg[k].marcas || {}).forEach(function(c){ if(c.slice(0, 2) === 'a|') ja[c.slice(2)] = true; }); });
    P.dias.some(function(d){
      if(d.data < hoje) return false;
      d.sessoes.forEach(function(s){
        if(s.naoDeu || s.adiantou || (opt.sig && (PE.SIG[s.sig] || s.sig) !== (PE.SIG[opt.sig] || opt.sig))) return;
        s.itens.forEach(function(it){
          const t = it.t;
          if(vis[t.id]){ if(it.min){ vis[t.id].resta += it.min; vis[t.id].partes++; vis[t.id].ate = d.data; } return; }
          if(t.tipo === 'marco' || ja[t.id] || !it.min) return;
          if(!daFila[t.id] && !(d.data <= fase.fim && (fase.tipo !== 'estudo' || PE.ehEtapa(fase)))) return;   // a revisão de um ciclo que ainda não começou não se adianta
          if(d.data === hoje && it.fim) return;   // o que é de hoje e acaba hoje se marca na própria tarefa
          const inteiro = { t: t, min: t.min, de: 0, ate: t.min, fim: true }, x = t.un && DA_UNIDADE[t.tipo] ? null : PE.textoItem(inteiro);
          const u = t.un ? PE.unReal(t.sig, t.un) : null, ls = x ? null : linhasDe(inteiro);
          out.push(vis[t.id] = { id: t.id, sig: t.sig, un: t.un || null, tipo: t.tipo, titulo: x ? x.titulo : (PE.SIG[t.sig] || t.sig) + ' ' + t.un + ' · ' + (u ? u.t : t.titulo), det: x ? x.det.split('; ')[0] : ls.map(function(l){ return l.txt; }).join('; '),
            dia: d.data, ate: d.data, partes: 1, parcial: it.de > 0 || d.data === hoje, resta: it.min });
        });
      });
      return out.length >= n;
    });
    // o que falta da tarefa depois das sessões de hoje (o resto que seria lido nos outros dias)
    P.dias.forEach(function(d){ if(d.data !== hoje) return; d.sessoes.forEach(function(s){ s.itens.forEach(function(it){ if(vis[it.t.id] && it.min) vis[it.t.id].hoje = (vis[it.t.id].hoje || 0) + it.min; }); }); });
    out.forEach(function(x){ const t = PE.achaTarefa(P, x.id); let feito = 0; P.dias.some(function(d){ if(d.data > hoje) return true; d.sessoes.forEach(function(s){ s.itens.forEach(function(it){ if(it.t.id === x.id) feito = Math.max(feito, it.ate || 0); }); }); return false; }); x.min = Math.max(1, Math.round(t.min - feito)); delete x.resta; });
    return out.filter(function(x){ return x.min > 2; });   // resto de 1 ou 2 minutos conta como tarefa acabada
  };
  // estudar a mais: o tempo entra nas próximas tarefas da matéria, na ordem do plano
  PE.itensAMais = function(a, sig, min){
    const ritmo = copia(a.ritmo), cortes = copia(a._cortes || []), b = Object.assign({}, a, { extras: {} }); b.extras[PE.HOJE] = [{ sig: sig, min: min, _novo: true }];
    try { const d = PE.diaDe(PE.HOJE, montar(b)), s = d && d.sessoes.filter(function(x){ return x.extra && !x.ch; }).slice(-1)[0]; return s ? s.itens.map(PE.compacta) : []; } finally { a.ritmo = ritmo; a._cortes = cortes; }
  };
  PE.adiantadasDe = function(a, k){
    const out = [], d = PE.P ? PE.diaDe(k) : null;
    if(d) d.sessoes.forEach(function(s){ if(s.adiantou) s.itens.forEach(function(it){ const u = it.t.un ? PE.unReal(it.t.sig, it.t.un) : null; out.push({ id: it.t.id, sig: it.t.sig, un: it.t.un || null, tipo: it.t.tipo, titulo: it.t.un && DA_UNIDADE[it.t.tipo] ? (PE.SIG[it.t.sig] || it.t.sig) + ' ' + it.t.un + ' · ' + (u ? u.t : it.t.titulo) : PE.textoItem(it).titulo, min: it.min }); }); });
    return out;
  };
  PE.adiantadasHoje = function(a){ return PE.adiantadasDe(a, PE.HOJE); };

  // ── v7 (R7-12): a duração dos ciclos ──
  PE.cicloDurOps = function(){ return [{ n: 6, u: 'semanas' }, { n: 2, u: 'meses' }, { n: 3, u: 'meses' }, { n: 4, u: 'meses' }, { n: 5, u: 'meses' }, { n: 6, u: 'meses' }, { n: 8, u: 'meses' }, { n: 10, u: 'meses' }, { n: 12, u: 'meses' }]; };
  PE.cicloDurInfo = function(a, P){
    P = P || PE.P;
    if(a.modo !== 'ciclos') return [];
    return PE.ciclosDe(a).map(function(c){
      const fs = P.fases.filter(function(f){ return f.ciclo === c.n && (f.tipo === 'estudo' || f.tipo === 'revisao'); });
      if(!fs.length) return null;
      const ini = fs[0].ini, fim = fs[fs.length - 1].fim, dias = PE.difDias(ini, fim) + 1, esc = !!PE.diasDur((a.cicloDur || {})[c.n]);
      return { n: c.n, nome: c.nome, ini: ini, fim: fim, dias: dias, escolhida: esc, escolha: esc ? a.cicloDur[c.n] : null, natural: (P.cicloNat || {})[c.n] || dias, mats: c.mats,
        apertada: esc && dias > PE.diasDur(a.cicloDur[c.n]) + 3 };   // a aula, a discursiva e a revisão têm tempo próprio: o ciclo não fica mais curto do que elas
    }).filter(Boolean);
  };

  // ── v7 (R7-7): o texto do tipo do plano para o aluno (telas, formulário e PDF). Tom: este é o melhor plano para o
  // tempo que a pessoa tem. Base: o "princípio da profundidade relativa" e a imagem do quadro (Marcílio, Planejamento
  // e Organização). Nunca fala de cortes, de ritmo em parágrafos nem do que não entra.
  PE.promessaPlano = function(a, P){
    P = P || PE.P;
    const m = P.meta || { modo: 'medida' }, ms = PE.matsDoPlano(a), mats = ms.filter(function(s){ return PE.MATS.indexOf(s) >= 0; }), tudo = mats.length === PE.MATS.length, idi = ms.filter(function(s){ return PE.IDIOMAS.indexOf(s) >= 0; });
    const c1 = P.fases.find(function(f){ return f.tipo === 'estudo' && f.fim >= PE.HOJE; }) || P.fases[0], oque = tudo ? 'o edital inteiro' : mats.map(function(s){ return PE.NOME[s]; }).join(' e ');
    const hs = PE.horasSemana(a), itens = [];
    let titulo, lead, dica = null;
    if(m.modo === 'prazo'){
      // as horas de hoje levam o plano além da data escolhida: a dica diz as duas datas e as duas saídas
      const alem = m.fimAlvo && PE.difDias(m.fimAlvo, P.fim) > 7, pv = alem && m.ateProva ? PE.provaDe(+m.ateProva) : null;
      titulo = m.ateProva ? (alem ? 'Rumo ao CACD ' : 'Até o CACD ') + m.ateProva : 'Com prazo de ' + anosTxt(m.anos);
      lead = 'Você vai estudar ' + oque + ' até ' + PE.mesAno(P.fim) + ', na profundidade que o seu tempo permite. A conta já está feita: cada matéria tem o seu lugar no calendário, e o seu trabalho é abrir o dia e fazer a tarefa.';
      itens.push({ t: tudo ? 'O edital inteiro no calendário' : 'As suas matérias no calendário', txt: (tudo ? 'As 8 matérias' + (idi.length ? ' e os idiomas' : '') : mats.map(function(s){ return PE.NOME[s]; }).join(' e ')) + ' já ' + (mats.length === 1 && !idi.length ? 'tem' : 'têm') + ' dia para começar e para terminar.' });
      dica = alem ? (pv ? 'A 1ª fase do CACD ' + m.ateProva + ' é em ' + PE.dataCurta(pv.fase1) + (pv.oficial ? '' : ' (data estimada)') : 'A data que você escolheu é ' + PE.dataCurta(m.fimAlvo)) + ', e com as horas de hoje o plano termina em ' + PE.mesAno(P.fim) + '. Para chegar antes, ponha mais horas na semana; ou escolha ' + (pv ? 'a prova seguinte' : 'uma data mais longe') + ' e estude com mais calma. As duas coisas ficam em Ajustar o plano.'
        : m.sobra >= 14 ? 'O plano termina ' + PE.semanas(m.sobra / 7) + ' antes do seu prazo: é uma folga boa para revisar o que você quiser.'
        : 'Abriu um espaço na semana? Ponha mais horas em Ajustar o plano, e cada unidade ganha mais tempo.';
    } else {
      titulo = 'Sob medida, no seu ritmo';
      lead = 'O plano anda no seu passo: ele ' + (a.teste ? 'mediu quanto tempo você leva' : 'conta o tempo que cada tema pede') + ' e distribuiu ' + oque + ' pelas suas ' + String(Math.round(hs * 10) / 10).replace('.', ',') + ' horas da semana. Você só precisa abrir o dia e fazer a tarefa.';
      dica = 'Quer marcar uma data para terminar? Escolha um prazo em Ajustar o plano, e o plano distribui tudo até lá.';
    }
    if(!PE.temHoras(a)){
      lead = m.modo === 'prazo' ? 'O plano distribui ' + oque + ' até a data que você escolher, na profundidade que o seu tempo permite. As datas de cada matéria aparecem quando você pintar a sua semana.'
        : 'O plano anda no seu passo: ele distribui ' + oque + ' pelas horas que você pintar no passo Sua semana, e mostra quando você termina.';
      titulo = m.modo === 'prazo' ? (m.ateProva ? 'Rumo ao CACD ' + m.ateProva : 'Com prazo de ' + anosTxt(m.anos)) : titulo; dica = '';
    }
    if(c1 && PE.temHoras(a)) itens.push({ t: 'A próxima chegada', txt: c1.nome + ' termina em ' + PE.mesAno(c1.fim) + (c1.mats && c1.mats.length ? ', com ' + lista(nomesCurto(c1.mats)) + '.' : '.') });
    itens.push({ t: 'Mais tempo no que mais cai', txt: 'O tempo de cada tema segue o peso dele nas provas do CACD.' });
    itens.push({ t: 'Revisão com hora marcada', txt: a.flash === 'nao' ? 'Toda semana tem um dia para revisar, com a lista do que rever, e cada bloco termina com uma revisão.' : 'Os flashcards revisam todo dia, ' + (PE.revLigada(a) ? 'a semana tem um tempo para as dúvidas e os pontos fracos, ' : '') + 'e cada bloco termina com uma revisão, com a lista do que rever.' });
    itens.push({ t: 'Camada por camada', txt: 'Estudar é como pintar um quadro: primeiro o desenho inteiro, depois as camadas de detalhe. ' + (PE.numTemporada(a) > 1 ? 'Nesta temporada você põe mais uma camada.' : 'Nesta temporada você faz o quadro inteiro' + (tudo ? '.' : ' das suas matérias.')) });
    return { titulo: titulo, lead: lead, itens: itens, dica: dica };
  };
  const lista = function(l){ return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || ''; };
  const nomesCurto = function(ms){ const o = []; ms.forEach(function(s){ const n = (PE.SIG[s] || s) === 'LP' ? 'Português' : PE.NOME[s]; if(o.indexOf(n) < 0) o.push(n); }); return o; };

  // ── as questões de prova do bloco, na revisão (13/12/2026): onde achar todas elas ──
  // Os códigos do edital que são deste bloco: os temas inteiros ('1.2 a 1.5') ou, no tema que se espalha por vários
  // blocos (História Mundial), os subtópicos ligados aos capítulos dele na estrutura.
  PE.codsBloco = function(t){
    const dele = PE.capsDe(PE.SIG[t.sig] || t.sig).filter(function(c){ return c.mod === t.mod; }), out = [];
    (t.temas || []).forEach(function(k){
      const sub = []; if((t.parte || []).indexOf(k) >= 0) dele.forEach(function(c){ c.ed.forEach(function(x){ if(x.split('.').slice(0, 2).join('.') === k && sub.indexOf(x) < 0) sub.push(x); }); });
      out.push.apply(out, sub.length ? sub : [k]);
    });
    return out;
  };
  // ['1.2', '1.3', '1.4'] → '1.2 a 1.4'
  PE.faixaCods = function(cs){
    const num = function(c){ return c.split('.').map(Number); }, l = cs.slice().sort(function(x, y){ const p = num(x), q = num(y); for(let i = 0; i < Math.max(p.length, q.length); i++){ const d = (p[i] || 0) - (q[i] || 0); if(d) return d; } return 0; }), g = [];
    l.forEach(function(c){
      const u = g[g.length - 1], p = num(c), q = u && num(u[u.length - 1]);
      if(u && p.length === q.length && p.slice(0, -1).join('.') === q.slice(0, -1).join('.') && p[p.length - 1] === q[q.length - 1] + 1) u.push(c); else g.push([c]);
    });
    return lista([].concat.apply([], g.map(function(x){ return x.length > 2 ? [x[0] + ' a ' + x[x.length - 1]] : x; })));
  };
  PE.ondeRefaz = function(a, t){
    const sg = PE.SIG[t.sig] || t.sig, cs = PE.faixaCods(PE.codsBloco(t));
    return a.banco ? 'no Banco de questões' + (cs ? ' (filtro do edital ' + cs + ')' : '') + '; na que já estiver respondida, aperte "Tentar novamente"'
      : a.falcon[sg] ? 'nas unidades do bloco (aperte "Tentar novamente") e, as outras, nos cadernos de prova, no site da banca' : 'pelos cadernos de prova, no site da banca' + (cs ? ' (edital ' + cs + ')' : '');
  };

  // ── textos das tarefas ──
  // os itens da tarefa que caem neste pedaço do dia: [primeiro, último] (o "itens 1 a 7 de 35" do texto)
  PE.faixaItens = function(it, tot){
    const t = it.t; tot = tot == null ? t.itens || 0 : tot;
    const i0 = Math.min(tot, Math.floor(it.de / (t.min || 1) * tot + 1e-6) + 1), i1 = it.ate >= t.min ? tot : Math.max(i0, Math.min(tot, Math.floor(it.ate / (t.min || 1) * tot + 1e-6)));
    return [i0, i1];
  };
  // o Banco de questões já filtrado para a tarefa (dono, 18/12/2026): o tema do edital, só itens de prova ainda não
  // respondidos, na quantidade que o plano pede para hoje. O endereço vem do app (ctx.bancoTema); fora dele, nada
  PE.bancoTema = function(cod, n){ const c = window.PlanoDados && window.PlanoDados.ctx; try{ return c && typeof c.bancoTema === 'function' ? c.bancoTema(cod, n) : null; }catch(e){ return null; } };
  PE.diaDe = function(k, plano){ return (plano || PE.P).dias.find(function(d){ return d.data === k; }); };
  PE.textoItem = function(it){
    const t = it.t, a = PE.A(), r = a.ritmo;
    let titulo = '', det = '';
    const faixa = function(tot){ const f = PE.faixaItens(it, tot), i0 = f[0], i1 = f[1]; return i0 === 1 && i1 >= tot ? (tot === 1 ? 'o único item' : 'todos os ' + tot + ' itens') : i0 === i1 ? 'item ' + i0 + ' de ' + tot : 'itens ' + i0 + ' a ' + i1 + ' de ' + tot; };
    if(t.tipo === 'leitura'){ titulo = 'Ler ' + t.sig + ' ' + t.un + ' · ' + t.titulo; det = M.trechoLeitura(it, r, PE.rotLeitura(t)) + jeitoComo(t) + (PE.ehPrevista(t) ? ' (' + PE.avisoPrevista(t) + ')' : ''); }
    else if(t.tipo === 'questoes'){ titulo = 'Questões de ' + t.sig + ' ' + t.un + ' · ' + t.titulo; det = faixa(t.itens) + (PE.ehPrevista(t) ? ' (' + PE.avisoPrevista(t) + ')' : '') + (t.soProvas ? ' de provas anteriores (os inéditos entram na próxima temporada)' : '') + '; ler o comentário de cada erro'; }
    else if(t.tipo === 'brainstorm'){ titulo = 'Brainstorm da discursiva ' + t.cod + ' de ' + (t.sig === 'RED' ? 'Português' : t.sig); det = 'em ' + hm(t.min) + ': ler o comando e listar argumentos, exemplos e a ordem do texto, sem escrever; ' + (t.texto ? 'o texto vem logo depois' : (a._cortes || []).indexOf('brainstorm') >= 0 ? 'depois, compare com o padrão de resposta da prova' : 'o texto inteiro fica para a revisão'); }
    else if(t.tipo === 'discursiva'){ titulo = 'Discursiva ' + t.cod + ' de ' + t.sig + (t.revisao ? ' · texto inteiro' : ''); det = 'sem consulta, em ' + hm(t.min) + ', o tempo da prova; depois ' + PE.textoCorrecao(a) + (t.revisao ? ', e com o seu brainstorm' : ''); }
    else if(t.tipo === 'diag'){ titulo = 'Diagnóstico · ' + t.titulo; det = faixa(t.itens) + ' de provas passadas, sem estudar antes' + (a.banco ? ', no Banco de questões (filtro do edital ' + t.cod + ')' : ', pelos cadernos de prova') + ((a.feitos || {})[t.cod] ? '; os ' + a.feitos[t.cod] + ' que você já fez na Falcon contam' : '') + '. Errar faz parte: mostra onde pôr mais tempo'; }
    else if(t.tipo === 'topico' && t.cap != null){
      // v6 (D5): sem a Falcon, o capítulo da estrutura da Falcon, no material da pessoa (o edital vai em t.ed)
      titulo = 'Estudar no seu material: ' + t.titulo;
      det = 'pelo ' + PE.materialDe(a, t.sig, PE.moduloDe(t.sig, t.cap)) + jeitoComo(t).replace(/^,?/, ',') + '; tempo do capítulo ' + hm(t.min) + ', hoje ' + hm(it.min) + (PE.jeitoTxt(it) ? '; ' + PE.jeitoTxt(it) : '');   // os tópicos do edital vão na linha "No edital" das telas e do PDF (g.ed), não aqui
    }
    else if(t.tipo === 'topico' && t.modulo){ titulo = (t.parcial ? 'Completar ' : 'Estudar ') + t.titulo; det = (t.parcial ? 'o que as unidades ainda não cobrem, ' : '') + 'pelo ' + PE.materialDe(a, t.sig, PE.moduloDe(t.sig, null, t.mod)) + '; tempo do bloco ' + hm(t.min) + ', hoje ' + hm(it.min) + ' (temas do edital ' + t.cod + ')'; }
    else if(t.tipo === 'topico'){ titulo = (t.parcial ? 'Completar ' : 'Estudar ') + t.titulo + ' (edital ' + t.cod + ')'; det = (t.parcial ? 'o que as unidades ainda não cobrem, ' : '') + 'pelo ' + PE.materialDe(a, t.sig, PE.moduloDe(t.sig, null, t.mod)) + '; tempo do bloco ' + hm(t.min) + ', hoje ' + hm(it.min); }
    else if(t.refaz){ titulo = 'Questões de prova do bloco · ' + t.titulo; det = faixa(t.itens) + ': todas as do bloco' + ((a._cortes || []).indexOf('ult5') >= 0 ? ' nas últimas 5 provas' : (a._cortes || []).indexOf('ult10') >= 0 ? ' nas últimas 10 provas' : '') + ', também as que você já resolveu, ' + PE.ondeRefaz(a, t) + '; leia o comentário de cada erro'; }
    else if(t.tipo === 'itens' && t.cap != null){ titulo = 'Itens de prova do capítulo ' + t.titulo; det = faixa(t.itens) + (a.banco ? ', no Banco de questões (filtro do edital ' + t.cod + ')' : ', pelos cadernos de prova no site da banca'); }
    else if(t.tipo === 'itens'){ titulo = 'Itens de prova de ' + t.titulo; det = faixa(t.itens) + (a.banco ? ', no Banco de questões (filtro do edital ' + t.cod + ', todos os anos)' : ', pelos cadernos de prova no site da banca'); }
    else if(t.tipo === 'lista'){ titulo = (t.sig === 'ING' ? 'Inglês' : 'Português') + ' do TPS ' + t.ano + ' (' + t.n + ' questões)'; det = (a.banco ? 'no Banco de questões, filtro "TPS ' + t.ano + '"' : 'pelo caderno da prova, no site da banca') + (t.sig === 'ING' ? '; anote o seu % e os tipos de erro, para comparar com a próxima prova' : ''); }
    else if(t.tipo === 'redacao'){ titulo = 'Discursiva ' + t.cod + ' de Português · parte ' + t.parte + ' de 2'; det = t.parte === 1 ? 'ler o enunciado, planejar e escrever à mão' : 'passar a limpo, contar as linhas e ' + PE.textoCorrecao(a); }
    else if(t.tipo === 'idioma'){
      // v5: o bloco de idioma tem cerca de 1 h; a discursiva tem 3 partes (cada uma um terço do tempo dela)
      const terco = Math.max(1, t.min / 3), p0 = Math.min(3, Math.floor(it.de / terco) + 1), p1 = Math.min(3, Math.max(p0, Math.ceil(it.ate / terco - 0.01)));
      const passos = ['ler o texto e rascunhar', 'escrever a versão final no tempo', PE.textoCorrecao(a)];
      titulo = PE.NOME[t.sig] + ' · discursiva ' + t.cod + (p0 === 1 && p1 === 3 ? ' inteira' : p0 === p1 ? ' · parte ' + p0 + ' de 3' : ' · partes ' + p0 + ' a ' + p1 + ' de 3');
      det = passos.slice(p0 - 1, p1).join('; ');
    }
    else if(t.tipo === 'aula'){
      const ns = t.aulas.map(function(x){ return x.n; }), sem = t.aulas.filter(function(x){ return !x.seg; }).length;
      titulo = (ns.length > 1 ? 'Aulas ' + ns.slice(0, -1).join(', ') + ' e ' + ns[ns.length - 1] : 'Aula ' + ns[0]) + ' de ' + t.sig + ' ' + t.un + ' · ' + t.titulo;
      det = 'assistir no lugar dela na unidade' + (t.depoisDe ? ', depois do parágrafo ' + t.depoisDe : ', antes do texto') + '; ' + hm(t.min) + (sem ? ' (' + (sem === t.aulas.length ? 'a aula ainda não tem' : sem + ' aula' + (sem > 1 ? 's' : '') + ' ainda sem') + ' duração cadastrada: conta ' + M.AULA_MEDIA_MIN + ' min, a média das aulas da plataforma)' : '');
      if(it.min < t.min) det = 'de ' + hm(it.de) + ' a ' + hm(it.ate) + ' de ' + hm(t.min) + '; ' + det.split('; ')[0];
    }
    else if(t.tipo === 'revbloco'){ titulo = 'Revisão do fim do bloco · ' + t.titulo; det = (t.sessoes > 1 ? 'sessão ' + (it.parte || 1) + ' de ' + t.sessoes + ': ' : '') + 'siga a lista, na ordem'; }
    else if(t.tipo === 'revisao'){ titulo = 'Revisar ' + t.titulo; det = 'siga a lista, na ordem'; }
    else if(t.tipo === 'final'){ titulo = 'Revisão final de ' + t.titulo; det = 'siga a lista, na ordem'; }
    else if(t.tipo === 'marco' && t.diagFim){ titulo = t.txt; det = 'com os temas desta matéria feitos, aperte "Atualizar o plano com o meu resultado" no Meu plano'; }
    else if(t.tipo === 'marco'){ titulo = t.txt; det = 'a seguir, a revisão do fim do bloco'; }
    if(it.partes > 1 && !t.sessoes) det += ' · dia ' + it.parte + ' de ' + it.partes;
    if(t.lembrete === 'qAntes' && !PE.ehPrevista(t) && (!it.parte || it.parte === 1)) det += '. Lembrete: antes de começar, passe os olhos nas questões da unidade, sem responder';
    return { titulo: titulo, det: det };
  };
  // os itens de uma sessão, para mostrar (telas antigas): v5 monta o texto a partir de itensSessaoV5 (a unidade
  // como "pai" e as linhas dela), para não haver dois jeitos de escrever a mesma tarefa
  PE.itensSessao = function(s){
    return PE.itensSessaoV5(s).map(function(g){
      if(g.tipo !== 'unidade') return { tipo: g.tipo, titulo: g.titulo, det: g.det };
      const temAula = g.linhas.some(function(l){ return l.tipo === 'aula'; });
      return { tipo: temAula ? 'aula' : (g.linhas[0] || {}).tipo || 'leitura', titulo: g.titulo, det: g.linhas.map(function(l){ return l.txt + (l.det ? ' (' + l.det + ')' : ''); }).join('; ') };
    });
  };
  PE.textoSessao = function(s, dia){
    const a = PE.A();
    const onde = a.flash === 'anki' ? ' no Anki' : a.flash === 'remnote' ? ' no RemNote' : a.flash === 'quizlet' ? ' no Quizlet' : a.flash === 'outros' ? '' : ' da Falcon';
    if(s.sig === 'FC' && s.soRevisao) return { titulo: 'Flashcards' + onde + ' · só a revisão', det: (dia && dia.folga ? dia.folga.nome + ': sem estudo hoje. ' : '') + PE.AVISO_FC };
    if(s.sig === 'FC' && s.parte === 2) return { titulo: 'Flashcards' + onde + ' · fim do dia', det: '15 min com os cartões novos de hoje: é a consolidação do que você estudou' };
    if(s.sig === 'FC') return { titulo: 'Flashcards' + onde + (s.parte === 1 ? ' · aquecimento' : ''), det: (a.flash === 'anki' ? a.cartoes + ' cartões, em média ' + a.segCarta + ' s cada' : 'a pilha de hoje (o tempo acompanha a pilha)') + (s.parte === 1 ? '; os que vencem hoje e os novos de ontem' : '') + '. ' + PE.textoFolgaFC(a) };
    if(s.curso){ const c = PE.cursoDe(a, s.sig); return { titulo: PE.NOME[s.sig] + ' · a aula da semana do curso', det: 'a aula da semana' + (c ? ' de ' + c.nome + (c.empresa ? ' (' + c.empresa + ')' : '') : '') + ' e as atividades dela' }; }
    if(s.sig === 'EVO') return { titulo: 'Evocação · folha em branco', det: 'de memória primeiro, o Caderno só para conferir', linhas: dia ? PE.roteiroDia(dia, s) : [] };
    if(s.sig === 'REV' && dia && !PE.revLigada(PE.A()) && PE.prontasEm(dia.data).length) return { titulo: 'Revisão das matérias que você já terminou', det: 'um tema de cada, em rodízio, para nenhuma ficar meses sem contato', linhas: PE.roteiroSemana(dia, s) };
    if(s.sig === 'REV') return { titulo: 'Revisão da semana', det: 'a lista desta semana, do resultado mais baixo para o mais alto: siga na ordem', linhas: dia ? PE.roteiroSemana(dia, s) : [] };
    if(s.sig === 'CACD'){ const e = dia.evento; return { titulo: e.txt, det: 'dia de prova: sem estudo' + (PE.provaDe(e.ano) && PE.provaDe(e.ano).oficial ? '' : ' (data estimada)') }; }
    if(s.sig === 'SIM'){ const e = dia.evento; return { titulo: e.txt + (e.inedito ? ' (inédito)' : ''), det: e.inedito ? 'prova inteira, no horário da prova; depois o Raio-X' : 'você já viu ' + e.visto + '% dos itens desta prova nos temas; ela serve como treino de tempo e de prova inteira' }; }
    return null;
  };
  // ══ v5 (retorno 4): a API nova. As telas, o PDF e o formulário leem daqui (CONTRATO-V5.md, F1). ══

  // ── o que a maquete leu do banco por unidade (dados-aulas.js): endereço, aulas, itens de prova e § ──
  const AUN = window.PlanoDados.AULAS_UN || {};
  PE.chaveAula = function(sig, n){ return (PE.SIG[sig] || sig) + ' ' + n; };
  PE.dadosUn = function(sig, n){ return AUN[PE.chaveAula(sig, n)] || null; };
  PE.unReal = function(sig, n){ return (U[PE.SIG[sig] || sig] || []).find(function(u){ return u.n === n; }) || null; };
  PE.urlUn = function(sig, n){ const x = PE.dadosUn(sig, n); return x && x.url ? x.url : null; };
  // itens de prova ligados à unidade: todas as provas, últimas 10, últimas 5 e os inéditos da Ubique
  // (na prevista, a estimativa: os do tema no edital que as unidades prontas não têm, divididos entre as previstas dele)
  PE.prevUn = function(sig, n){ return (window.PlanoDados.PREV_UN || {})[PE.chaveAula(sig, n)] || null; };
  PE.itensUn = function(sig, n){ const d = PE.dadosUn(sig, n), p = d ? null : PE.prevUn(sig, n), x = d || (p && p.itens ? { it: p.itens } : null); return x ? { provas: x.it[0], ult10: x.it[1], ult5: x.it[2], ineditos: x.it[3] } : null; };
  // a aula k da unidade (a mesma numeração de t.aulas[].n): título e professor, como estão no banco
  PE.aulaUn = function(sig, n, k){ const x = PE.dadosUn(sig, n), l = x && x.aulas[k - 1]; return { n: k, titulo: (l && l[0]) || '', prof: (l && l[1]) || '' }; };
  PE.nomeAula = function(sig, n, k){ const x = PE.aulaUn(sig, n, k); return (x.titulo ? '"' + x.titulo + '"' : 'a aula ' + k) + (x.prof ? ', com ' + x.prof : ''); };

  // ── § da unidade (item 7): o aluno vê o § escrito na unidade; citações e quadros não têm número ──
  // posição i (1 = o primeiro parágrafo, na ordem de leitura) → § (ou null, se não tem número)
  PE.rotPar = function(sig, n, i){
    const x = PE.dadosUn(sig, n);
    if(!x) return i;
    if(!x.parRot || x.semPar.indexOf(i) >= 0) return null;
    return i - x.semPar.filter(function(p){ return p < i; }).length;
  };
  // o último § até a posição i (para "depois do §39" quando a aula vem logo depois de uma citação)
  PE.rotAte = function(sig, n, i){ for(let k = i; k >= 1; k--){ const r = PE.rotPar(sig, n, k); if(r) return r; } return null; };
  // o trecho que se lê, já com o artigo: "os §33 a §39 de 55", "o §12 de 55", "a citação depois do §12",
  // "a unidade inteira (§1 a §55)"; unidade sem nenhum § (ESP 01, LP 01): "o texto inteiro", "a primeira metade do texto"
  PE.faixaPar = function(sig, n, i0, i1, tot){
    const x = PE.dadosUn(sig, n);
    if(!x) return i0 === 1 && i1 >= tot ? 'a unidade inteira (' + tot + ' parágrafos)' : 'os parágrafos ' + i0 + ' a ' + i1 + ' de ' + tot;
    if(!x.parRot){
      if(i0 <= 1 && i1 >= tot) return 'o texto inteiro';
      const meio = tot / 2, pc = function(i){ return Math.round(i / tot * 10) * 10; };
      if(i0 <= 1 && i1 <= Math.ceil(meio)) return i1 >= Math.floor(meio) ? 'a primeira metade do texto' : 'o começo do texto, até cerca de ' + pc(i1) + '%';
      if(i0 > Math.floor(meio) && i1 >= tot) return i0 <= Math.ceil(meio) + 1 ? 'a segunda metade do texto' : 'o fim do texto, de cerca de ' + pc(i0 - 1) + '% em diante';
      return 'o trecho de cerca de ' + pc(i0 - 1) + '% a ' + pc(i1) + '% do texto';
    }
    let a = null, b = null;
    for(let i = i0; i <= i1; i++){ const r = PE.rotPar(sig, n, i); if(r){ if(a == null) a = r; b = r; } }
    if(a == null){ const ant = PE.rotAte(sig, n, i0 - 1); return ant ? 'a citação depois do §' + ant : 'a citação do começo'; }
    if(i0 <= 1 && i1 >= tot) return 'a unidade inteira (§1 a §' + x.parRot + ')';
    return a === b ? 'o §' + a + ' de ' + x.parRot : 'os §' + a + ' a §' + b + ' de ' + x.parRot;
  };
  // a unidade que ainda vai sair: o que fazer se o dia dela chegar antes
  PE.ehPrevista = function(t){ return !!t.prevista && !PE.dadosUn(t.sig, t.un); };
  PE.avisoPrevista = function(t){
    const onde = t.macro && !t.ementa ? t.macro : '', banco = PE.A().banco;
    if(t.tipo === 'questoes') return 'a unidade ainda vai sair; se o dia chegar antes dela, resolva as questões de prova do tema ' + (banco ? 'no Banco de questões' + (onde ? ' (filtro do edital ' + onde + ')' : '') : 'nos cadernos de prova' + (onde ? ' (edital ' + onde + ')' : ''));
    const p = PE.prevUn(t.sig, t.un) || {}, mod = PE.moduloDe(t.sig, p.cap, p.mod || p.era || t.mod), a = PE.A(), o = PE.livroDoModulo(t.sig, mod);
    const tem = PE.cursoDe(a, t.sig) || PE.livroDaPessoa(a, t.sig, mod);      // quem já tem curso ou livro estuda por ele
    return 'a unidade ainda vai sair; se o dia chegar antes dela, estude o tema pelo ' + (tem ? PE.materialDe(a, t.sig, mod) : 'seu material' + (o ? ' ou por ' + PE.livroTxt(o) : '')) + (onde ? ', no edital ' + onde : '');
  };
  PE.rotLeitura = function(t){ return function(i0, i1, tot){ return PE.faixaPar(t.sig, t.un, i0, i1, tot); }; };

  // ── a tarefa com a unidade como "pai" (item 8): grupos na ordem; linhas recuadas, cada uma com o tipo ──
  const DA_UNIDADE = { leitura: 1, aula: 1, questoes: 1, brainstorm: 1, discursiva: 1 };
  function grupoUnidade(t){
    const sg = PE.SIG[t.sig] || t.sig, u = PE.unReal(t.sig, t.un), d = PE.dadosUn(t.sig, t.un);
    return { tipo: 'unidade', sig: t.sig, un: t.un, titulo: sg + ' ' + t.un + ' · ' + (u ? u.t : t.titulo), url: d ? PE.urlUn(t.sig, t.un) : null,
      publicada: !!(u && u.pub), prevista: !u, min: 0, linhas: [], chave: t.sig + '|' + t.un };
  }
  // as aulas de uma tarefa de aula que caem neste pedaço (it.de a it.ate, em minutos da tarefa)
  function aulasDoPedaco(it){
    const t = it.t, out = []; let ac = 0;
    t.aulas.forEach(function(x){
      const m = x.seg ? x.seg / 60 : M.AULA_MEDIA_MIN, a0 = ac, a1 = ac + m; ac = a1;
      const de = Math.max(a0, it.de), ate = Math.min(a1, it.ate);
      if(ate - de >= 0.5 || (m < 0.5 && it.de <= a0 && it.ate >= a1)) out.push({ n: x.n, seg: x.seg, min: m, de: de - a0, ate: ate - a0, inteira: de <= a0 + 0.5 && ate >= a1 - 0.5 });
    });
    return out;
  }
  function linhasDe(it){
    const t = it.t, a = PE.A(), r = a.ritmo, out = [];
    const dia = it.partes > 1 ? 'dia ' + it.parte + ' de ' + it.partes : '';
    if(t.tipo === 'leitura'){
      const det = [dia, t.lembrete === 'qAntes' && !PE.ehPrevista(t) && (!it.parte || it.parte === 1) ? 'antes de começar, passe os olhos nas questões da unidade, sem responder' : '',
        PE.ehPrevista(t) ? PE.avisoPrevista(t) : '', PE.jeitoTxt(it)].filter(Boolean).join('; ');
      out.push({ tipo: 'leitura', txt: 'Ler ' + M.trechoLeitura(it, r, PE.rotLeitura(t)) + jeitoComo(t), det: det, min: it.min });
    } else if(t.tipo === 'aula'){
      const lista = aulasDoPedaco(it);
      if(PE.ehPrevista(t)) out.push({ tipo: 'aula', txt: 'Assistir às aulas da unidade', det: [dia, 'cerca de ' + hm(t.min) + ', a média das aulas de ' + PE.NOME[t.sig], 'a unidade ainda vai sair'].filter(Boolean).join('; '), min: it.min });
      else lista.forEach(function(x, i){
        const onde = i === 0 && x.de < 0.5 ? (t.depoisDe ? 'depois do §' + (PE.rotAte(t.sig, t.un, t.depoisDe) || t.depoisDe) : 'antes do texto') : i > 0 ? 'logo depois' : '';
        const tempo = x.inteira ? hm(x.min) : 'de ' + hm(x.de) + ' a ' + hm(x.ate) + ' de ' + hm(x.min);
        out.push({ tipo: 'aula', txt: 'Assistir ' + PE.nomeAula(t.sig, t.un, x.n), det: [onde, tempo, x.seg ? '' : 'sem duração cadastrada: conta ' + M.AULA_MEDIA_MIN + ' min, a média das aulas'].filter(Boolean).join(' · '), min: x.ate - x.de, aula: PE.aulaUn(t.sig, t.un, x.n) });
      });
    } else if(t.tipo === 'questoes'){
      const x = PE.textoItem(it), fx = x.det.split(';')[0].replace(/ de provas anteriores.*$/, '');
      out.push({ tipo: 'questoes', txt: 'Resolver ' + (fx.indexOf('todos') === 0 ? fx : 'os ' + fx) + (t.soProvas ? ' de provas anteriores' : ''), det: [dia, 'ler o comentário de cada erro', PE.ehPrevista(t) ? PE.avisoPrevista(t) : '', t.soProvas ? 'só os itens de provas anteriores: os inéditos entram na próxima temporada' : ''].filter(Boolean).join('; '), min: it.min });
    } else {
      const x = PE.textoItem(it);
      out.push({ tipo: t.tipo, txt: x.titulo, det: x.det, min: it.min });
    }
    return out;
  }
  PE.itensSessaoV5 = function(s){
    const its = (s.itens || []).filter(function(it){ return it.t.tipo !== 'marco'; }), out = [];
    let g = null;
    its.forEach(function(it){
      const t = it.t;
      if(t.un && DA_UNIDADE[t.tipo]){
        if(!g || g.chave !== t.sig + '|' + t.un){ g = grupoUnidade(t); if(it.adiantou) g.adiantou = true; out.push(g); }
        linhasDe(it).forEach(function(l){ g.linhas.push(l); });
        g.min += it.min;
        return;
      }
      g = null;
      const x = PE.textoItem(it), fx = t.tipo === 'diag' && PE.A().banco ? PE.faixaItens(it) : null;
      out.push({ tipo: t.tipo, sig: t.sig, titulo: x.titulo, det: x.det, min: it.min, linhas: PE.roteiroItem ? PE.roteiroItem(it) : [], cap: t.cap, ed: t.ed, fonte: t.fonte, mod: t.mod, adiantou: !!it.adiantou,
        banco: fx ? PE.bancoTema(t.cod, fx[1] - fx[0] + 1) : null });
    });
    return out;
  };
  // as tarefas do dia inteiro, por sessão (a gaveta por dia do Cronograma, a Rotina, o Início)
  PE.tarefasDoDia = function(P, k){
    const d = PE.diaDe(k, P || PE.P);
    if(!d) return [];
    return d.sessoes.map(function(s){
      const fx = PE.textoSessao(s, d);
      const tipoFx = s.sig === 'FC' ? 'flash' : s.sig === 'EVO' ? 'flash' : s.sig === 'REV' ? 'revisao' : s.sig === 'SIM' || s.sig === 'CACD' ? 'questoes' : 'livre';
      return { ses: s, sig: s.sig, min: s.min, fixo: !!s.fixo, idioma: !!s.idioma, naoDeu: !!s.naoDeu, emParte: s.emParte, folga: d.folga,
        adiantou: !!s.adiantou, extra: !!s.extra,
        grupos: fx ? [{ tipo: tipoFx, sig: s.sig, titulo: fx.titulo, det: fx.det, min: s.min, linhas: fx.linhas || [] }]
          : s.revisaoLivre && !s.itens.length ? [PE.roteiroLivre(d, s)] : PE.itensSessaoV5(s) };
    });
  };

  // ══ v7 (R7-14): a revisão diz exatamente o que revisar ══
  // Método do Marcílio (Técnicas de estudo, a revisão semanal e o princípio da mínima força): 1. resolver o diário do
  // desconhecimento; 2. evocar cada tema sem olhar (o Caderno só confere e completa); 3. questões dos temas da semana,
  // começando pelo que errou; 4. ligar os temas entre si. Revisar não é aprofundar: nada de conteúdo novo. O pior
  // resultado vem primeiro. PROPOSTA minha (no Admin): até 4 temas por revisão, 20 min ou mais por tema, 1 tema antigo.
  PE.ADM.revisao = Object.assign({ maxTemas: 4, minTema: 20, antigos: 1, parte: 20, comCards: 50 }, (window.PlanoDados.catalogo.config || {}).revisao || {});
  const TEMA_TIPO = { leitura: 1, aula: 1, topico: 1, questoes: 1, itens: 1, brainstorm: 1, discursiva: 1 };
  // o tema de uma tarefa: a unidade (com a Falcon), o capítulo (sem a Falcon) ou o tema do edital
  function temaDe(t){
    const sg = PE.SIG[t.sig] || t.sig;
    if(t.refaz) return { k: sg + '|b' + t.mod, sig: sg, chave: 'b' + t.mod, curto: t.titulo, rot: sg + ' · ' + t.titulo, macro: t.macro };   // a semana em que a pessoa refez as questões do bloco
    if(t.un){ const u = PE.unReal(t.sig, t.un); return { k: sg + '|' + t.un, sig: sg, chave: t.un, curto: sg + ' ' + t.un, rot: sg + ' ' + t.un + ' · ' + (u ? u.t : t.titulo), macro: t.macro }; }
    if(t.cap != null) return { k: sg + '|c' + t.cap, sig: sg, chave: 'c' + t.cap, curto: t.capTitulo || t.titulo, rot: sg + ' · ' + (t.capTitulo || t.titulo), macro: t.macro, ed: (t.ed || []).slice() };
    if(t.macro && t.titulo) return { k: sg + '|m' + t.macro, sig: sg, chave: 'm' + t.macro, curto: t.titulo, rot: sg + ' · ' + t.titulo, macro: t.macro };
    return null;
  }
  // o resultado da pessoa num tema: na unidade, as respostas dela na unidade; no capítulo e no tema do edital, as do tema
  const hashN = function(x){ let h = 2166136261; String(x).split('').forEach(function(ch){ h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; }); return h; };
  PE.resultado = function(sg, chave, macro){ const x = /^[cm]/.test(String(chave)) ? PE.NUM.tema[macro] : PE.NUM.un[sg + ' ' + chave]; return x && x[0] >= 3 ? { n: x[0], a: x[1], pct: Math.round(x[1] / x[0] * 100) } : null; };
  PE.acertoReal = function(sg, chave, macro){ const x = PE.resultado(sg, chave, macro); return x ? x.pct : null; };
  // junta os temas de uma lista de pedaços: { t, min, itens feitos, último dia }
  function juntaTemas(peds){
    const m = {}, l = [];
    peds.forEach(function(x){
      if(!TEMA_TIPO[x.t.tipo]) return; const tm = temaDe(x.t); if(!tm) return;
      let z = m[tm.k]; if(!z){ z = m[tm.k] = Object.assign(tm, { itens: 0, min: 0, fim: null }); l.push(z); }
      z.min += x.min || 0; if(x.data && (!z.fim || x.data > z.fim)) z.fim = x.data;
      if((x.t.tipo === 'questoes' || x.t.tipo === 'itens') && x.t.min) z.itens += x.t.itens * Math.min(1, (x.min || 0) / x.t.min);
    });
    l.forEach(function(z){ z.itens = Math.round(z.itens); const r = PE.resultado(z.sig, z.chave, z.macro); if(r){ z.acerto = r.pct; z.erros = r.n - r.a; } });
    return l;
  }
  const aspas = function(x){ return /^[A-Z]{2,3} \d/.test(x.curto) ? x.curto : '"' + x.curto + '"'; };   // HB 05 vai solto; o nome de capítulo ou de tema vai entre aspas
  const piorPrimeiro = function(l){ return l.map(function(x, i){ return [x, i]; }).sort(function(x, y){ return (x[0].acerto == null ? 101 : x[0].acerto) - (y[0].acerto == null ? 101 : y[0].acerto) || x[1] - y[1]; }).map(function(x){ return x[0]; }); };
  // os pedaços estudados entre dois dias (sem o que não deu)
  function estudados(de, ate){ const out = []; PE.P.dias.forEach(function(d){ if(d.data < de || d.data > ate) return; d.sessoes.forEach(function(s){ if(s.naoDeu) return; s.itens.forEach(function(it){ if(it.min) out.push({ t: it.t, min: it.min, data: d.data }); }); }); }); return out; }
  const menos = function(k, n){ return M.iso(M.soma(M.D(k), -n)); };
  // reparte os minutos pelos passos (de 5 em 5; a soma fecha exata)
  function reparte(total, pesos){
    const u = Math.floor(total / 5), s = pesos.reduce(function(x, y){ return x + y; }, 0) || 1, b = pesos.map(function(p){ const v = u * p / s; return { v: Math.max(1, Math.floor(v)), r: v - Math.floor(v) }; });
    let f = u - b.reduce(function(x, y){ return x + y.v; }, 0);
    b.slice().sort(function(x, y){ return y.r - x.r; }).forEach(function(x){ if(f > 0){ x.v++; f--; } });
    while(f < 0){ const g = b.slice().sort(function(x, y){ return y.v - x.v; })[0]; if(g.v <= 1) break; g.v--; f++; }
    const out = b.map(function(x){ return x.v * 5; }); let d = total - out.reduce(function(x, y){ return x + y; }, 0);
    for(let i = 0; d !== 0 && i < out.length; i++){ const q = d > 0 ? d : Math.max(1 - out[i], d); out[i] += q; d -= q; }
    return out;
  }
  const COMO = 'leia só o título e feche o Caderno; explique em voz alta, como numa aula: a visão geral, os tópicos, os detalhes. Depois abra o Caderno e complete só o que faltou';
  const passosDe = function(ps, min){ const ms = reparte(min, ps.map(function(p){ return p[0]; })); return ps.map(function(p, i){ return { tipo: p[1], txt: p[2], det: p[3] || '', min: ms[i] }; }).filter(function(x){ return x.min > 0; }); };
  // o tema grande (sem unidade da Falcon, ou um capítulo) se abre nos tópicos do edital dele, para a pessoa saber o que explicar
  const _filhos = {};
  function subtemas(x){
    const S = window.PlanoDados.EDITAL_SUB || {}, cs = x.ed && x.ed.length ? x.ed.filter(function(c){ return S[c]; }) : String(x.chave)[0] === 'm' && x.macro ? (_filhos[x.macro] = _filhos[x.macro] || Object.keys(S).filter(function(c){ return c.indexOf(x.macro + '.') === 0 && c.split('.').length === x.macro.split('.').length + 1; })) : [];
    return cs.map(function(c){ return { k: x.k + c, sig: x.sig, curto: S[c].replace(/\.$/, ''), rot: x.curto + ': ' + S[c].replace(/\.$/, ''), macro: x.macro, sub: true }; });
  }
  // abre os temas que ficariam com mais de "teto" minutos de uma vez (Gramática com 95 min vira um passo por tópico)
  function abreTemas(temas, min, teto){
    const por = min / Math.max(1, temas.length), out = [];
    temas.forEach(function(x){ const s = por > teto ? subtemas(x) : []; if(s.length > 1) s.forEach(function(y, i){ out.push(Object.assign(y, i === 0 && x.acerto != null ? { acerto: x.acerto } : {})); }); else out.push(x); });
    return out;
  }
  // os passos de evocar: um tema por linha; com mais temas do que linhas, eles se juntam em grupos na ordem
  function evocar(temas, peso, n){
    const g = []; temas.forEach(function(x, i){ const k = Math.min(n, temas.length), j = Math.floor(i * k / temas.length); (g[j] = g[j] || []).push(x); });
    return g.map(function(l, i){
      const ac = l.length === 1 && l[0].acerto != null ? 'até agora, ' + l[0].acerto + '% nos itens' : '';
      return [peso * l.length / temas.length, 'evocar', 'Explicar de memória ' + (l.length === 1 ? l[0].rot : lista(l.map(aspas)) + ', um de cada vez'), (i === 0 ? COMO : 'do mesmo jeito: explicar sem olhar, conferir e completar') + (ac ? ' · ' + ac : '')];
    });
  }
  function refazer(temas, peso){
    const a = PE.A(), com = temas.filter(function(x){ return x.erros; }), onde = a.banco ? 'no Banco de questões, só as que você errou' : 'pelos cadernos de prova, só os que você marcou como erro';
    if(!com.length) return temas.length ? [[peso, 'refazer', 'Resolver 10 itens de ' + lista(temas.slice(0, 2).map(aspas)), (a.banco ? 'no Banco de questões' : 'pelos cadernos de prova') + '; leia o comentário de cada erro e anote no diário o que não ficou claro']] : [];
    com.forEach(function(x){ x.erros = Math.min(x.erros, 40); });
    return [[peso, 'refazer', 'Refazer os itens que você errou: ' + lista(com.slice(0, 4).map(function(x){ return aspas(x) + ' (' + x.erros + ')'; })), onde + '; releia o comentário antes de passar ao próximo']];
  }
  const duvidas = function(a){ return a.banco ? 'a que não se resolver em 10 min, pergunte ao tutor da Falcon' : 'a que não se resolver em 10 min, marque para perguntar no seu curso ou procurar no livro'; };
  const ligar = function(temas, peso){
    const p = []; temas.forEach(function(x){ if(!p.some(function(y){ return y.sig === x.sig; })) p.push(x); });
    const l = p.length > 1 ? p.slice(0, 3) : temas.slice(0, 2);
    return l.length > 1 ? [[peso, 'ligar', 'Ligar os temas: ' + lista(l.map(aspas)), 'escreva um parágrafo: o que um explica do outro e o que acontecia ao mesmo tempo']]
      : l.length ? [[peso, 'ligar', 'Fechar ' + aspas(l[0]) + ' em cinco linhas', 'sem olhar: a ideia central, duas datas ou conceitos e por que isso cai na prova']] : [];
  };
  // "Em sequência": as matérias que já terminaram voltam toda semana, em rodízio. Duas por semana, um tema de cada, começando
  // pelos de resultado mais baixo
  PE.prontasEm = function(k){ const f = (PE.P.fases || []).find(function(x){ return PE.ehEtapa(x) && x.ini <= k && x.fim >= k; }); return (f && f.prontas) || []; };
  function temasProntas(k){
    const pr = PE.prontasEm(k); if(!pr.length) return [];
    const sem = Math.floor(PE.difDias(PE.P.dias[0].data, k) / 7), T = piorPrimeiro(juntaTemas(estudados(PE.P.dias[0].data, menos(k, 1)))), n = Math.min(2, pr.length), out = [];
    for(let i = 0; i < n; i++){
      const j = (sem * n + i) % pr.length, l = T.filter(function(x){ return x.sig === pr[j]; });
      if(l.length) out.push(l[Math.floor((sem * n + i) / pr.length) % l.length]);
    }
    return out;
  }
  // a revisão da semana: os temas dos últimos 7 dias, o diário, os itens errados, um tema antigo e a ligação
  PE.roteiroSemana = function(dia, s){
    const a = PE.A(), R = PE.ADM.revisao, k = dia.data, min = s.min, pr = temasProntas(k);
    if(pr.length && !PE.revLigada(a)) return passosDe(evocar(pr, 60, pr.length).concat(refazer(pr, 40)), min);
    // com mais de uma revisão na semana, cada uma cuida do que veio depois da anterior
    const ant0 = PE.P.dias.filter(function(d){ return d.data < k && d.data > menos(k, 7) && d.sessoes.some(function(x){ return x.sig === 'REV' && !x.naoDeu; }); }).slice(-1)[0];
    const l = piorPrimeiro(juntaTemas(estudados(ant0 ? ant0.data : menos(k, 7), menos(k, 1)))), n = Math.max(1, Math.min(R.maxTemas, Math.floor(min * 0.45 / R.minTema)));
    if(!l.length) return passosDe([[1, 'diario', 'Diário do desconhecimento: as dúvidas em aberto', 'resolva uma por uma; ' + duvidas(a)], [2, 'evocar', 'Folha em branco do que você estudou até aqui', COMO]], min);
    const vem = l.slice(0, n), resto = l.slice(n), vistos = {}; l.forEach(function(x){ vistos[x.k] = true; });
    const velhos = R.antigos > 0 ? juntaTemas(estudados(PE.P.dias[0].data, menos(k, 21))).filter(function(x){ return !vistos[x.k] && x.fim; }) : [], sem = Math.floor(PE.difDias(PE.P.dias[0].data, k) / 7);
    const ant = pr.length ? null : velhos.length ? velhos[sem % velhos.length] : null;
    return passosDe([[12, 'diario', 'Diário do desconhecimento: as dúvidas que você anotou na semana', 'resolva uma por uma; ' + duvidas(a)]].concat(evocar(vem, 44, n), refazer(vem, 20),
      resto.length ? [[10, 'questoes', 'Questões dos outros temas da semana: ' + lista(resto.slice(0, 5).map(aspas)), 'alguns itens de cada; o que errar vai para o diário']] : [],
      ant ? [[8, 'antigo', 'Um tema mais antigo: ' + ant.rot, 'estudado há ' + PE.semanas(PE.difDias(ant.fim, k) / 7) + ': só o esqueleto, em voz alta; se travar, ponha no diário']] : [], pr.map(function(x){ return [10, 'antigo', 'Uma matéria que você já terminou: ' + x.rot, 'de memória, em voz alta, e 5 itens no fim; se travar, ponha no diário']; }), ligar(vem, 8)), min);
  };
  // a evocação do começo do dia (quem não usa flashcards): os temas do último dia de estudo
  PE.roteiroDia = function(dia, s){
    const a = PE.A(), ds = PE.P.dias, i = ds.indexOf(dia);
    for(let j = i - 1; j >= 0 && j >= i - 14; j--){
      const l = juntaTemas(estudados(ds[j].data, ds[j].data));
      if(!l.length) continue;
      const q = PE.difDias(ds[j].data, dia.data) === 1 ? 'ontem' : PE.dataCurta(ds[j].data);
      return passosDe(evocar(l.slice(0, 3), 70, Math.max(1, Math.floor(s.min * 0.7 / 8))).map(function(x){ x[2] = x[2].replace('Explicar de memória', 'Escrever de memória'); x[3] = x[3].replace('explicar sem olhar', 'escrever sem olhar'); x[3] = x[3].replace(COMO, 'o que você estudou ' + q + ', numa folha em branco, sem olhar; depois abra o Caderno e complete só o que faltou'); return x; })
        .concat([[30, 'diario', 'Diário do desconhecimento', 'anote o que você não conseguiu explicar: entra na revisão da semana']]), s.min);
    }
    let prox = null; dia.sessoes.some(function(x){ return x.itens.some(function(it){ const tm = temaDe(it.t); if(tm) prox = tm; return !!tm; }); });
    return passosDe([[1, 'evocar', prox ? 'Escrever o que você já sabe sobre ' + prox.rot : 'Escrever o que você lembra do seu último dia de estudo', 'numa folha em branco, sem consulta, antes de começar: assim o que vem depois tem onde se encaixar']], s.min);
  };
  // o tempo livre de uma matéria (a discursiva espera a sessão longa): os temas dela dos últimos 30 dias
  PE.roteiroLivre = function(dia, s){
    const sg = PE.SIG[s.sig] || s.sig, l = piorPrimeiro(juntaTemas(estudados(menos(dia.data, 30), menos(dia.data, 1)).filter(function(x){ return (PE.SIG[x.t.sig] || x.t.sig) === sg; }))).slice(0, 2);
    return { tipo: 'revisao', sig: s.sig, titulo: 'Revisão de ' + PE.NOME[s.sig], det: 'revise o que você viu por último', min: s.min,
      linhas: l.length ? passosDe(evocar(l, 60, 2).concat(refazer(l, 40)), s.min) : passosDe([[1, 'diario', 'Diário do desconhecimento de ' + PE.NOME[s.sig], 'resolva as dúvidas que você anotou']], s.min) };
  };
  // a revisão do bloco, do ciclo e a final: o roteiro da tarefa inteira, e o pedaço que cabe nesta sessão
  PE.roteiroItem = function(it){
    const t = it.t, a = PE.A(), P = PE.P, sg = PE.SIG[t.sig] || t.sig;
    if(['revbloco', 'revisao', 'final'].indexOf(t.tipo) < 0 || !P || !P.filas) return [];
    const fila = [].concat((P.filas._ja || {})[t.sig] || [], P.filas[t.sig] || [], sg === 'LP' ? ['LP', 'LPL', 'RED'].filter(function(s){ return s !== t.sig; }).reduce(function(l, s){ return l.concat(P.filas[s] || []); }, []) : []).filter(function(x){ return !x.refaz; });
    const ped = function(f){ return juntaTemas(fila.filter(f).map(function(x){ return { t: x, min: x.min }; })); };
    if(t.tipo === 'revbloco'){
      const todos = ped(function(x){ return x.mod === t.mod; }), n = t.sessoes || 1, i = Math.min(n, it.parte || 1) - 1;
      let l = todos.slice(Math.floor(i * todos.length / n), Math.floor((i + 1) * todos.length / n)); if(!l.length) l = todos.slice(-2);
      // as questões do bloco são a tarefa seguinte, com todas as de prova (t.refaz); sem questão de prova, refaz os erros aqui
      const q = (P.filas[t.sig] || []).some(function(x){ return x.refaz && x.mod === t.mod; }), pe = q ? 0.75 : 0.55;
      const ps = evocar(abreTemas(piorPrimeiro(l), it.min * pe, 35), pe * 100, Math.max(1, Math.min(PE.ADM.revisao.maxTemas, Math.floor(it.min * pe / 12)))).concat(q ? [] : refazer(piorPrimeiro(l), 30));
      if(i === n - 1) ps.push([q ? 25 : 15, 'ligar', t.titulo + ' inteiro numa folha', 'de memória: a linha do tempo ou o mapa do bloco; confira no Caderno' + (a.flash !== 'nao' ? ' e deixe os flashcards do bloco em dia' : '') + (q ? '. Depois vêm todas as questões de prova do bloco' : '')]);
      else ps.push([q ? 25 : 10, 'diario', 'Diário do desconhecimento do bloco', 'resolva as dúvidas destes temas; ' + duvidas(a)]);
      return passosDe(ps, it.min);
    }
    const temas = piorPrimeiro(ped(function(x){ return t.cap != null ? String(x.cap) === String(t.cap) : x.macro === t.macro; }));
    const l = temas.length ? temas : [{ k: t.id, sig: sg, chave: 'm' + t.macro, curto: t.titulo, rot: sg + ' · ' + t.titulo, macro: t.macro }];
    let ps;
    if(t.tipo === 'revisao'){ const ev = abreTemas(l, t.min * 0.5, 35); ps = evocar(ev, 50, Math.max(1, Math.min(Math.max(PE.ADM.revisao.maxTemas, Math.ceil(t.min * 0.5 / 35)), Math.floor(t.min * 0.5 / 10)))).concat(refazer(l, 40), t.min >= 45 ? ligar(l, 10) : []); }
    else {
      const ds = fila.filter(function(x){ return (x.tipo === 'brainstorm' || x.tipo === 'discursiva') && x.macro === t.macro && x.cod; }).map(function(x){ return x.cod; });
      ps = refazer(l, 55).concat([[25, 'evocar', 'O esqueleto de ' + t.titulo + ', de memória', 'em voz alta: a linha do tempo ou os conceitos, do começo ao fim, sem olhar']], ds.length ? [[20, 'discursiva', 'O plano do texto da discursiva ' + ds[hashN(t.id) % ds.length], 'só a tese, os argumentos e os exemplos, em tópicos; compare com o padrão de resposta']] : []);
    }
    const todo = passosDe(ps, t.min), de = it.de || 0, ate = it.ate == null ? t.min : it.ate; let ac = 0;
    if(de <= 0 && ate >= t.min) return todo;
    return todo.map(function(x){ const a0 = ac, a1 = ac += x.min, m = Math.min(a1, ate) - Math.max(a0, de); return m >= 3 ? Object.assign({}, x, { min: Math.round(m), det: (a0 < de ? 'continue de onde parou; ' : '') + x.det }) : null; }).filter(Boolean);
  };

  // ── perfil (item 12): a segunda versão dos textos é para quem já fez a prova estudando ──
  PE.perfil = function(a){ return a.ponto ? (a.ponto === 'volta' ? 'avancado' : 'iniciante') : ['primeira', 'segunda'].indexOf(a.nivel) >= 0 ? 'avancado' : 'iniciante'; };

  // ── modo manutenção (item 11): a diretora liga por matéria na Sala. Só questões, revisão e discursivas ──
  PE.emManutencao = function(a, sig){ return !!((a && a.manutencao) || {})[PE.SIG[sig] || sig]; };
  PE.TIPOS_MANUTENCAO = { questoes: 1, itens: 1, diag: 1, revisao: 1, revbloco: 1, brainstorm: 1, discursiva: 1, redacao: 1, lista: 1, marco: 1, final: 1, idioma: 1 };

  // ── as provas do CACD (item 10) ──
  // Oficiais (pesquisa/internet-candidatos.md, seção 4, com os links): 2024 edital 12/07, TPS 15/09, escritas
  // 12-13 e 19-20/10/2024; 2025 edital nº 1 de 14/05, TPS 20/07, escritas 23-24 e 30-31/08/2025; 2026 edital
  // nº 1 de 28/01/2026 (DOU 29/01), TPS 29/03/2026, escritas 25-26/04 e 02-03/05/2026 (edital consolidado da
  // Cebraspe, Anexo I: https://cdn.cebraspe.org.br/concursos/IRBR_26_DIPLOMACIA/arquivos/7FA89C5320E2811FDD1A8276DD6526120704864996EA8C6DED7A6DDB5D0987D7.pdf).
  // 2027 em diante: ESTIMADAS pela regra da diretora pedagógica (15/12/2026): 1ª fase na primeira semana de agosto (o
  // primeiro domingo), com o edital e a 2ª fase nas distâncias de 2025. Em março só no ano de eleição para presidente
  // (2030, 2034...), na mesma semana de 2026. Eleição municipal não conta: em 2024 a prova foi em setembro. A tela diz "data estimada".
  const OFICIAIS = [
    { ano: 2024, edital: '2024-07-12', fase1: '2024-09-15', fase2: ['2024-10-12', '2024-10-20'], oficial: true },
    { ano: 2025, edital: '2025-05-14', fase1: '2025-07-20', fase2: ['2025-08-23', '2025-08-31'], oficial: true },
    { ano: 2026, edital: '2026-01-29', fase1: '2026-03-29', fase2: ['2026-04-25', '2026-05-03'], oficial: true }
  ];
  const mesmaSemana = function(k26, ano){
    const d = M.D(k26), alvo = new Date(ano, d.getMonth(), d.getDate(), 12);
    let dif = (d.getDay() - alvo.getDay() + 7) % 7; if(dif > 3) dif -= 7;
    return M.iso(M.soma(alvo, dif));
  };
  PE.CACD = OFICIAIS.slice();
  const primeiroDomingo = function(ano, mes){ const d = new Date(ano, mes, 1, 12); return M.soma(d, (7 - d.getDay()) % 7); };
  PE.anoEleitoral = function(ano){ return ano % 4 === 2; };
  PE.REGRA_ESTIMADA = 'primeira semana de agosto; em ano de eleição para presidente, fim de março';
  for(let y = 2027; y <= 2045; y++){
    if(!PE.anoEleitoral(y)){
      const r = OFICIAIS[1], d1 = primeiroDomingo(y, 7), longe = function(k){ return M.iso(M.soma(d1, Math.round((M.D(k) - M.D(r.fase1)) / 864e5))); };
      PE.CACD.push({ ano: y, edital: longe(r.edital), fase1: M.iso(d1), fase2: [longe(r.fase2[0]), longe(r.fase2[1])], oficial: false });
      continue;
    }
    const b = OFICIAIS[2];
    PE.CACD.push({ ano: y, edital: mesmaSemana(b.edital, y), fase1: mesmaSemana(b.fase1, y), fase2: [mesmaSemana(b.fase2[0], y), mesmaSemana(b.fase2[1], y)], oficial: false });
  }
  // a prova de um ano, já com o edital simulado no Admin (quando "saiu", as datas dele valem e deixam de ser estimadas)
  PE.provaDe = function(ano){
    const p = PE.CACD.find(function(x){ return x.ano === ano; });
    if(!p) return null;
    const ed = PE.ADM.edital || {};
    if(ed.saiu && ed.ano === ano) return Object.assign({}, p, { edital: ed.publicado || p.edital, fase1: ed.fase1 || p.fase1, fase2: ed.fase2 || p.fase2, oficial: true, simulado: true });
    return p;
  };
  // v7 (R7-11): do futuro, só a próxima prova e a que a pessoa escolheu como alvo; nada de fila de datas estimadas
  PE.provasEntre = function(ini, fim, a){
    a = a || PE.A();
    const l = PE.CACD.map(function(p){ return PE.provaDe(p.ano); }), prox = l.find(function(p){ return p.fase2[1] >= PE.HOJE; }), alvo = a && a.planoModo === 'prazo' && a.duracao ? +a.duracao.ateProva || 0 : 0;
    return l.filter(function(p){ return p.fase1 >= ini && p.fase1 <= fim && (p.fase2[1] < PE.HOJE || p === prox || p.ano === alvo); });
  };
  // o edital em vigor (simulado no Admin): a prova que a contagem regressiva acompanha
  PE.editalAtual = function(){ const ed = PE.ADM.edital || {}; return ed.saiu ? PE.provaDe(ed.ano) : null; };

  // ── temporadas (item 9): a Temporada 1 é o plano de hoje; as outras são prévias feitas dos resultados ──
  const TIPOS_MAN_TEMPO = { questoes: 1, itens: 1, revisao: 1, revbloco: 1, final: 1 };
  function notaDe(a, sig){
    const sg = PE.SIG[sig] || sig, dg = (a.diagRes || {})[sg];
    if(dg && dg.n) return { pct: dg.a / dg.n * 100, fonte: 'diagnóstico' };
    const u = (a.provas || []).slice(-1)[0];
    if(u && u.notas && u.notas[sg] != null) return { pct: u.notas[sg], fonte: 'CACD ' + u.ano };
    if(u && u.linhas && u.linhas[sg]){ const l = u.linhas[sg], n = PE.itensProva(u.ano, sg) || (l.a + l.b); return { pct: n ? (l.a - l.b * ((PE.PROVA[u.ano] || {}).erro || 0.25)) / n * 100 : null, fonte: 'CACD ' + u.ano }; }
    return null;
  }
  // foco da próxima temporada: mais tempo onde a pessoa foi pior, menos onde foi melhor (pela média dela).
  // PROPOSTA minha: o fator vai de 0,7 a 1,3 (1 ponto percentual abaixo da média = 1% a mais de tempo)
  PE.focoTemporada = function(a, P){
    const mats = ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP'].filter(function(s){ return (P.estudo || {})[s] > 0; });
    const ns = mats.map(function(s){ return { sig: s, n: notaDe(a, s) }; }), com = ns.filter(function(x){ return x.n && x.n.pct != null; });
    const med = com.length ? com.reduce(function(t, x){ return t + x.n.pct; }, 0) / com.length : null;
    return ns.map(function(x){
      if(!x.n || x.n.pct == null || med == null) return { sig: x.sig, mais: null, fator: 1, porque: 'sem resultado ainda: segue o peso da prova' };
      const d = x.n.pct - med, fator = Math.max(0.7, Math.min(1.3, 1 - d / 100));
      return { sig: x.sig, mais: d < 0, fator: Math.round(fator * 100) / 100, porque: Math.round(x.n.pct) + '% no ' + x.n.fonte + ' (a sua média: ' + Math.round(med) + '%)' };
    });
  };
  // duração de uma temporada de manutenção: as questões, revisões e discursivas da Temporada 1 (as
  // discursivas com o texto inteiro), no tempo de estudo de matéria da semana da pessoa
  PE.minManutencao = function(a, P){
    let min = 0;
    Object.keys(P.filas || {}).forEach(function(s){
      if(s[0] === '_' || PE.IDIOMAS.indexOf(s) >= 0) return;
      (P.filas[s] || []).forEach(function(t){ if(TIPOS_MAN_TEMPO[t.tipo]) min += t.min || 0; else if(t.tipo === 'brainstorm' || t.tipo === 'discursiva') min += t.tipo === 'brainstorm' ? (a.ritmo.disc || 90) : 0; else if(t.tipo === 'redacao') min += t.min || 0; });
    });
    return min;
  };
  PE.minMateriaSemana = function(P){
    const sem = (P.semanas[0] || {}).sem || [];
    return sem.reduce(function(t, d){ return t + d.reduce(function(x, s){ return x + (s.fixo ? 0 : s.min); }, 0); }, 0);
  };
  // ── v6 (D6, R5-5..7): cada temporada com a sua estratégia ──
  // estrategia = { modo: 'prazo'|'medida', anos, falcon, foco: 'tudo'|'resultados' }. A Temporada 1 é o plano de
  // hoje (o modo e o prazo do formulário). Nas prévias, o aluno escolhe (a.temporadasPlano[n]); sem escolha, a
  // prévia é a de hoje: sob medida, aprofundando pelos resultados (a manutenção, com mais tempo onde foi pior).
  PE.ESTRATEGIAS = {
    modos: [{ v: 'prazo', rot: 'Com prazo definido' }, { v: 'medida', rot: 'Sob medida' }],
    prazos: [{ v: 0.5, rot: '6 meses' }, { v: 1, rot: '1 ano' }, { v: 1.5, rot: '1 ano e meio' }, { v: 2, rot: '2 anos' }, { v: 3, rot: '3 anos' }],
    focos: [{ v: 'tudo', rot: 'O edital inteiro de novo' }, { v: 'resultados', rot: 'Aprofundar pelos resultados' }],
    falcon: [{ v: true, rot: 'Com a Falcon' }, { v: false, rot: 'Sem a Falcon' }]
  };
  const anosTxt = function(x){ x = +x; if(x < 1) return Math.round(x * 12) + ' meses'; return x === 1 ? '1 ano' : String(Math.round(x * 10) / 10).replace('.', ',') + ' anos'; };
  // a Falcon nas matérias do plano: 'com' (todas), 'sem' (nenhuma) ou 'parte'
  PE.falconDoPlano = function(a){
    const ms = PE.matsDoPlano(a).filter(function(s){ return PE.MATS.indexOf(s) >= 0; }), com = ms.filter(function(s){ return a.falcon[s]; }).length;
    return com === ms.length ? 'com' : com === 0 ? 'sem' : 'parte';
  };
  PE.rotuloEstrategia = function(e){
    const m = e.modo === 'prazo' ? (e.ateProva ? 'Com prazo até a prova de ' + e.ateProva : 'Com prazo de ' + anosTxt(e.anos || 1)) : 'Sob medida';
    const f = e.foco === 'resultados' ? 'aprofundar pelos resultados' : e.falcon === 'parte' ? 'com a Falcon em parte' : e.falcon ? 'com a Falcon' : 'sem a Falcon';
    return m + ' · ' + f;
  };
  // a duração de uma prévia "sob medida, com a Falcon, o edital inteiro": a conta num clone, com a Falcon em todas
  // as matérias do plano e no ritmo da pessoa (como PE.fimCom); não mexe no plano de agora
  function diasCloneFalcon(a, ini){
    const fal = {}; PE.MATS.forEach(function(s){ fal[s] = true; });
    const b = Object.assign({}, a, { planoModo: 'medida', falcon: fal, banco: true, inicio: ini, reg: null, naoDeu: {}, extras: {}, emParte: {}, adiantadas: {}, cicloDur: {}, _epocas: null, pausas: [], datas: [], moverExtra: {}, feitos: {}, ritmo: PE.ritmoProprio(a), _cortes: [] });
    const velho = { r: a.ritmo, c: a._cortes }, pars = PE.ADM.previstas.map(function(p){ return p.par; });
    try { PE.limpaCache(); const P = montar(b); return PE.difDias(ini, P.fim) + 1; }
    finally { a.ritmo = velho.r; a._cortes = velho.c; PE.limpaCache(); PE.ADM.previstas.forEach(function(p, i){ p.par = pars[i]; }); }
  }
  // v7 (R7-6, R7-8): uma temporada por vez. PE.temporadas devolve as que já terminaram (a.temporadasAnteriores) e a de
  // agora. A próxima só se monta quando esta acabar, com os resultados dela (PE.proximaTemporada, na tela do fim).
  PE.numTemporada = function(a){ return (a.temporadasAnteriores || []).length + 1; };
  PE.temporadas = function(a, P){
    P = P || PE.P;
    const nomes = a.temporadaNomes || {}, mt = P.meta || { modo: 'medida' }, fal = PE.falconDoPlano(a), n = PE.numTemporada(a);
    const e1 = { modo: mt.modo === 'prazo' ? 'prazo' : 'medida', anos: mt.modo === 'prazo' ? mt.anos : null, falcon: fal === 'parte' ? 'parte' : fal === 'com', foco: 'tudo' };
    if(mt.ateProva) e1.ateProva = mt.ateProva;
    return (a.temporadasAnteriores || []).map(function(x){ return Object.assign({ tipo: 'feita', fases: [], provas: PE.provasEntre(x.ini, x.fim, a), dias: PE.difDias(x.ini, x.fim) + 1 }, x, { nome: nomes[x.n] || x.nome }); })
      .concat([{ n: n, nome: nomes[n] || 'Temporada ' + n, ini: a.inicio, fim: P.fim, tipo: 'plano', fases: P.fases, provas: PE.provasEntre(a.inicio, P.fim, a), estrategia: e1, rotulo: PE.rotuloEstrategia(e1) }]);
  };
  PE.temporadaAtual = function(a, P){ return PE.temporadas(a, P).slice(-1)[0]; };
  // a próxima, só para a tela do fim da temporada: a estratégia que a pessoa escolher (a.temporadasPlano[n])
  PE.proximaTemporada = function(a, P){
    P = P || PE.P;
    const n = PE.numTemporada(a) + 1, esc = (a.temporadasPlano || {})[n], temF = PE.falconDoPlano(a) === 'com';
    const e = Object.assign({ modo: 'medida', falcon: temF, foco: esc ? 'tudo' : 'resultados' }, esc || {}), ini = M.iso(M.soma(M.D(P.fim), 1));
    let dias, txt;
    if(e.modo === 'prazo'){
      dias = Math.max(30, Math.round((+e.anos || 1) * 365.25));
      txt = e.foco === 'resultados' ? 'Cada unidade volta do jeito que os seus resultados pedem: ler com calma, reler tranquilo e fazer as questões, ou só as questões.' : 'O edital inteiro de novo, com mais uma camada de detalhe, no prazo que você escolher.';
    } else if(e.falcon && e.foco === 'tudo'){ dias = diasCloneFalcon(a, ini); txt = 'Sob medida, com a Falcon em todas as matérias do plano e no seu ritmo: ' + PE.meses(dias) + '.'; }
    else { dias = Math.max(7, Math.round(PE.minManutencao(a, P) / Math.max(60, PE.minMateriaSemana(P)) * 7)); txt = 'Questões, revisão e discursivas de todas as matérias, com mais tempo onde os seus resultados pedirem.'; }
    return { n: n, nome: (a.temporadaNomes || {})[n] || 'Temporada ' + n, ini: ini, fim: M.iso(M.soma(M.D(ini), dias - 1)), dias: dias, foco: PE.focoTemporada(a, P), estrategia: e, rotulo: PE.rotuloEstrategia(e), escolhida: !!esc, txt: txt };
  };
  // a coleção: um passaporte por temporada. O número é só um rótulo da pessoa (as iniciais e a temporada)
  PE.passaportes = function(a, P){
    P = P || PE.P;
    const ini = a.nome.split(' ').map(function(x){ return x[0]; }).join('').toUpperCase().slice(0, 2);
    return PE.temporadas(a, P).map(function(t){
      let res = t.resumo;
      if(!res){
        const un = {}, cap = {}; let it = 0;
        P.dias.forEach(function(d){ if(d.data >= PE.HOJE) return; d.sessoes.forEach(function(s){ if(s.naoDeu) return; s.itens.forEach(function(i){
          if(i.t.tipo === 'leitura' && i.fim) un[i.t.sig + i.t.un] = 1; if(i.t.tipo === 'topico' && i.fim) cap[i.t.id] = 1;
          if((i.t.tipo === 'questoes' || i.t.tipo === 'itens' || i.t.tipo === 'diag') && !i.t.refaz && i.t.min) it += i.t.itens * (i.min / i.t.min); }); }); });
        res = { unidades: Object.keys(un).length, capitulos: Object.keys(cap).length, itens: Math.round(it) };
      }
      return { n: t.n, numero: ini + String(t.n).padStart(3, '0') + String(+t.ini.slice(0, 4) % 100).padStart(2, '0') + t.ini.slice(5, 7), nome: t.nome, ini: t.ini, fim: t.fim, estado: t.tipo === 'feita' ? 'encerrado' : 'aberto', rotulo: t.rotulo, resumo: res, exemplo: !!t.exemplo };
    });
  };

  // ── v6 (R5-5..7): o Período de estudo, pela estrutura da Falcon ──
  // PE.periodos(a, P) → { HB: [{ mod, cap, capId, ini, fim, dias, ed, fonte, unidades }] }: cada capítulo com a primeira e
  // a última data de estudo dele no plano. Com a Falcon, o capítulo junta as tarefas das unidades dele (e, no
  // capítulo sem unidade, as do material pelos temas do edital ligados a ele); as previstas de HM vão numa linha
  // do módulo (o capítulo delas ainda não se sabe). Sem a Falcon, as tarefas já vêm com o capítulo (t.cap).
  const TIPOS_PERIODO = { leitura: 1, aula: 1, questoes: 1, topico: 1, itens: 1, brainstorm: 1, discursiva: 1 };
  PE.periodos = function(a, P){
    P = P || PE.P;
    const out = {}, raiz = function(c){ return String(c).split('.').slice(0, 2).join('.'); };
    PE.MATS.filter(function(s){ return PE.noPlano0(a, s); }).forEach(function(sg){
      const caps = PE.capsDe(sg); if(!caps.length) return;
      const fs = sg === 'LP' ? ['LP', 'LPL', 'RED'] : [sg], ts = [];
      fs.forEach(function(s){ ((P.filas || {})[s] || []).forEach(function(t){ const q = P.quando[t.id]; if(q && TIPOS_PERIODO[t.tipo]) ts.push({ t: t, q: q }); }); });
      const span = function(l){
        if(!l.length) return { ini: null, fim: null, dias: 0 };
        const ini = l.reduce(function(x, y){ return y.q.ini < x ? y.q.ini : x; }, '9999'), fim = l.reduce(function(x, y){ return y.q.fim > x ? y.q.fim : x; }, '0000');
        return { ini: ini, fim: fim, dias: PE.difDias(ini, fim) + 1 };
      };
      const comF = !!a.falcon[sg], rows = [], V = PE.jaVisto(a);
      // v7 (R7-15): com a Falcon, as unidades do capítulo, cada uma com as datas dela
      const unsDe = function(us){ return us.map(function(n){ const l = ts.filter(function(x){ return x.t.un === n; }), u = PE.unReal(sg, n), pv = u ? null : PE.prevUn(sg, n); return Object.assign({ un: n, titulo: u ? u.t : pv ? pv.t : (l[0] ? l[0].t.titulo : ''), publicada: !!(u && u.pub) }, span(l), !l.length && V && V.un(sg, n) ? { ja: true } : {}); }).filter(function(x){ return x.ini || x.ja; }); };
      caps.forEach(function(c){
        let l, pelo = null;
        if(sg === 'LP' && !c.ed.length) l = ts.filter(function(x){ return x.t.sig === 'RED'; });   // o capítulo da Redação: as discursivas de Português
        else if(!comF) l = ts.filter(function(x){ return String(x.t.cap) === String(c.id); });
        else if(c.todas.length) l = ts.filter(function(x){ return x.t.un && c.todas.indexOf(x.t.un) >= 0; });
        else {
          // capítulo sem unidade da Falcon: o estudo pelo material dos temas do edital ligados a ele (o bloco do tema
          // é um só, então os capítulos do mesmo tema mostram o mesmo período); de preferência no mesmo módulo
          const rs = c.ed.map(raiz), doTema = ts.filter(function(x){ return !x.t.un && !x.t.refaz && x.t.macro && rs.indexOf(raiz(x.t.macro)) >= 0 && (x.t.tipo === 'topico' || x.t.tipo === 'itens'); });
          l = doTema.filter(function(x){ return x.t.mod === c.mod; }); if(!l.length) l = doTema;
          if(l.length) pelo = 'material';
        }
        // o que a pessoa já tinha estudado antes do plano não tem data: volta nas revisões
        const ja = !!V && V.cap(sg, c.id) > 0.98 && !l.some(function(x){ return c.todas.indexOf(x.t.un) >= 0 || x.t.cap != null || (V.voltou(x.t.macro) && x.t.macro); }); if(ja) l = [];
        rows.push(Object.assign({ ja: ja, mod: c.mod, cap: c.t, capId: c.id, ed: c.ed.slice(), fonte: c.fonte, unidades: comF && c.todas.length ? c.todas.slice() : null, uns: comF ? unsDe(c.todas) : [], pelo: pelo }, span(l)));
      });
      // com a Falcon, a unidade que não está em nenhum capítulo (as previstas da ementa de HM, por era) vai numa
      // linha do módulo, depois dos capítulos dele
      if(comF){
        const doCap = {}; caps.forEach(function(c){ c.todas.forEach(function(u){ doCap[u] = true; }); });
        const soltas = ts.filter(function(x){ return x.t.un && !doCap[x.t.un]; }), mods = [];
        soltas.forEach(function(x){ if(mods.indexOf(x.t.mod) < 0) mods.push(x.t.mod); });
        mods.forEach(function(md){
          const l = soltas.filter(function(x){ return x.t.mod === md; }), uns = []; l.forEach(function(x){ if(uns.indexOf(x.t.un) < 0) uns.push(x.t.un); });
          const row = Object.assign({ mod: md, cap: null, capId: null, ed: [], fonte: l.every(function(x){ return x.t.prevista; }) ? 'previstas' : 'unidades', unidades: uns, uns: unsDe(uns), previstas: true }, span(l));
          let k = -1; rows.forEach(function(r, i){ if(r.mod === md) k = i; });
          if(k < 0) rows.push(row); else rows.splice(k + 1, 0, row);
        });
        // o capítulo sem unidade e sem data, num módulo que tem a linha das previstas, já está nela
        out[sg] = rows.filter(function(r){ return r.ini || r.ja || r.previstas || (r.unidades || []).length || mods.indexOf(r.mod) < 0; });
        return;
      }
      out[sg] = rows;
    });
    return out;
  };

  // o módulo inteiro, com as datas dos capítulos juntas: do primeiro dia do primeiro ao último dia do último (um capítulo
  // pode começar antes de o anterior acabar, então os dias do módulo não são a soma dos dias dos capítulos)
  PE.periodoModulos = function(linhas){
    const out = [];
    (linhas || []).forEach(function(r){
      let m = out.find(function(x){ return x.mod === r.mod; }); if(!m) out.push(m = { mod: r.mod, ini: null, fim: null, dias: 0, linhas: [] });
      m.linhas.push(r);
      if(r.ini){ if(!m.ini || r.ini < m.ini) m.ini = r.ini; if(!m.fim || r.fim > m.fim) m.fim = r.fim; }
    });
    out.forEach(function(m){ m.dias = m.ini ? PE.difDias(m.ini, m.fim) + 1 : 0; });
    return out;
  };

  // ── v6 (D6): a Temporada 2 "aprofundar pelos resultados", unidade por unidade ──
  // Cada unidade (ou capítulo, sem a Falcon) num de 3 modos, pelo acerto: abaixo de t2Limites.calma (60%), ler com
  // calma; até t2Limites.questoes (80%), reler tranquilo e fazer as questões; acima, só as questões. Sem
  // resultado ainda (menos de 3 itens resolvidos), reler tranquilo.
  const MODO_PROF = { calma: 'Ler com calma de novo, com notas no Caderno, e fazer as questões', tranquilo: 'Reler tranquilo e fazer as questões', questoes: 'Só as questões da unidade' };
  PE.profundidade = function(a, P){
    P = P || PE.P;
    const lim = PE.ADM.t2Limites || { calma: 60, questoes: 80 }, out = [], vistos = {};
    PE.MATS.filter(function(s){ return PE.noPlano0(a, s); }).forEach(function(sg){
      const acertoEm = function(chave, macro){ return PE.acertoReal(sg, chave, macro); };
      const modo = function(x){ return x == null ? 'tranquilo' : x < lim.calma ? 'calma' : x < lim.questoes ? 'tranquilo' : 'questoes'; };
      ((P.filas || {})[sg] || []).forEach(function(t){
        if(a.falcon[sg]){
          if(t.tipo !== 'leitura' || !t.un || vistos[sg + t.un]) return;
          vistos[sg + t.un] = true;
          const ac = acertoEm(t.un, t.macro), m = modo(ac), u = PE.unReal(sg, t.un);
          out.push({ sig: sg, un: t.un, titulo: u ? u.t : t.titulo, acerto: ac, modo: m, txt: MODO_PROF[m] });
        } else {
          if(t.tipo !== 'topico' || t.cap == null || vistos[sg + 'c' + t.cap]) return;
          vistos[sg + 'c' + t.cap] = true;
          const ac = acertoEm('c' + t.cap, t.macro), m = modo(ac);
          out.push({ sig: sg, un: null, cap: t.cap, titulo: t.titulo, acerto: ac, modo: m, txt: MODO_PROF[m].replace('da unidade', 'do capítulo').replace('Reler tranquilo', 'Reler tranquilo no seu material').replace('Ler com calma de novo', 'Estudar com calma de novo no seu material') });
        }
      });
    });
    return out;
  };

  // ── reta final (item 10): quando o edital sai. Só para quem já terminou uma passada pelo edital ──
  PE.retaFinal = function(a, P){
    P = P || PE.P;
    const pv = PE.editalAtual(), feitas = a.temporadasFeitas || 0, escolha = a.retaFinal || null;
    if(!pv) return { edital: false, podeEntrar: false, escolha: escolha, porque: 'O edital ainda não saiu. Quando sair, a data da prova entra no seu calendário e aparece a contagem regressiva.' };
    const ini = PE.HOJE > pv.edital ? PE.HOJE : pv.edital, fim = pv.fase2[1], dias = PE.difDias(PE.HOJE, pv.fase1);
    const fase = P && PE.faseDe ? PE.faseDe(P, PE.HOJE) : null;   // a primeira montagem pergunta antes de haver plano: só o texto usa a fase
    const pode = feitas >= 1;
    return { edital: true, prova: pv, ano: pv.ano, podeEntrar: pode, escolha: escolha, ativa: pode && escolha === 'sim', ini: ini, fim: fim, dias: dias,
      porque: pode ? 'Você já terminou ' + (feitas === 1 ? 'uma passada' : feitas + ' passadas') + ' pelo edital: pode entrar na reta final, se quiser.'
        : 'Você está na primeira passada pelo edital' + (fase ? ' (' + fase.nome + ')' : '') + ': o plano segue. A reta final entra a partir da segunda passada, quando você já viu tudo uma vez.',
      oQueMuda: ['Uma prova inteira por semana, no horário da prova: treino de conteúdo e de corpo ("sangue nos olhos").', 'Revisão dirigida pelo peso de cada tema na prova.', 'Discursivas no tempo da prova, com a correção.', 'O plano da temporada para nesse período e volta depois da prova, de onde parou.'] };
  };

  // ── Hora de revisar: as unidades estudadas há mais tempo em que a pessoa já tem resultado (o plano sabe quando cada uma acabou) ──
  PE.horaRevisar = function(a, P){
    P = P || PE.P;
    const fim = {};
    Object.keys(P.quando || {}).forEach(function(id){
      const t = PE.achaTarefa(P, id); if(!t || !t.un || t.tipo !== 'leitura') return;
      const k = t.sig + ' ' + t.un, f = P.quando[id].fim;
      if(f < PE.HOJE && (!fim[k] || f > fim[k].f)) fim[k] = { t: t, f: f };
    });
    return Object.keys(fim).map(function(k){
      const x = fim[k], d = PE.difDias(x.f, PE.HOJE), u = PE.unReal(x.t.sig, x.t.un), ac = PE.acertoReal(PE.SIG[x.t.sig] || x.t.sig, x.t.un, x.t.macro);
      return { sig: x.t.sig, un: x.t.un, titulo: u ? u.t : x.t.titulo, diasDesde: d, acerto: ac, porque: 'estudada há ' + d + (d === 1 ? ' dia' : ' dias') + '; ' + ac + '% nos itens da unidade. Revisar antes de esquecer fixa mais do que reler depois' };
    }).filter(function(x){ return x.diasDesde >= 7 && x.acerto != null; }).sort(function(x, y){ return y.diasDesde - x.diasDesde; }).slice(0, 3);
  };
  // Rendimento por hora: pede a nota de duas provas e as horas estudadas entre elas; sem isso, o cartão não aparece
  PE.rendimento = function(){ return []; };

  // ícones por tipo de tarefa (registro da ficha, Rotina, cronograma): traço fino, como os ícones da Falcon
  const sv = function(d){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  PE.ICO_TIPO = {
    leitura: sv('<path d="M3 5.5C5.5 4 8.5 4 12 6c3.5-2 6.5-2 9-.5V19c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5z"/><path d="M12 6v13.5"/>'),
    aula: sv('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5v5l4.5-2.5z"/>'),
    questoes: sv('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 12.5l2.5 2.5L16 9.5"/>'),
    discursiva: sv('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
    brainstorm: sv('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'),
    flash: sv('<rect x="3" y="7" width="14" height="12" rx="2"/><path d="M7 4h12a2 2 0 0 1 2 2v10"/>'),
    revisao: sv('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>'),
    idioma: sv('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>'),
    nd: sv('<circle cx="12" cy="12" r="9"/><path d="M8.5 8.5l7 7"/>'),
    livre: sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    // v7: os passos da revisão
    diario: sv('<path d="M6 3h11a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="M5 18a2 2 0 0 1 2-2h12"/><path d="M10.4 8.1a1.9 1.9 0 1 1 2.5 1.8c-.6.2-.9.6-.9 1.2M12 13v.1"/>'),
    evocar: sv('<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'),
    refazer: sv('<path d="M4 9a8 8 0 0 1 14-2.5L20 9"/><path d="M20 4v5h-5"/><path d="M8 14.5l2.6 2.6L16 12"/>'),
    antigo: sv('<path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.5"/><path d="M4 4v4.5h4.5M12 8v4.5l3 1.8"/>'),
    ligar: sv('<circle cx="6" cy="7" r="2.6"/><circle cx="18" cy="7" r="2.6"/><circle cx="12" cy="18" r="2.6"/><path d="M8.6 7h6.8M7.3 9.3l3.4 6.4M16.7 9.3l-3.4 6.4"/>')
  };
  ['itens', 'diag', 'lista'].forEach(function(k){ PE.ICO_TIPO[k] = PE.ICO_TIPO.questoes; });
  PE.ICO_TIPO.topico = PE.ICO_TIPO.leitura; PE.ICO_TIPO.redacao = PE.ICO_TIPO.discursiva;
  ['revbloco', 'final'].forEach(function(k){ PE.ICO_TIPO[k] = PE.ICO_TIPO.revisao; });
  PE.ROT_TIPO = { leitura: 'leitura', aula: 'aula', questoes: 'questões', itens: 'itens de prova', diag: 'diagnóstico', lista: 'prova antiga', discursiva: 'discursiva', redacao: 'discursiva', brainstorm: 'brainstorm', topico: 'estudo pelo material', diario: 'dúvidas', evocar: 'de memória', refazer: 'itens errados', antigo: 'tema antigo', ligar: 'ligação', revbloco: 'revisão do bloco', revisao: 'revisão', final: 'revisão final', idioma: 'idioma', nd: 'não deu', livre: 'tempo livre', flash: 'flashcards' };
  // v4 (C1): vídeo do Vimeo como no bloco de aula da unidade (learning-blocks-render.js, _lbEmbedVideo)
  PE.vimeoIframe = function(url, titulo){
    const m = String(url || '').match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([0-9a-f]+))?/), h = String(url || '').match(/[?&]h=([0-9a-f]+)/);
    if(!m) return '';
    const src = 'https://player.vimeo.com/video/' + m[1] + ((m[2] || (h && h[1])) ? '?h=' + (m[2] || h[1]) : '');
    return '<div class="pe-video"><iframe src="' + esc(src) + '" title="' + esc(titulo || 'Vídeo') + '" allow="autoplay; fullscreen; picture-in-picture; encrypted-media; accelerometer; gyroscope" allowfullscreen loading="lazy"></iframe></div>';
  };
  // ── acompanhamento pedagógico (retorno 2): o link da agenda da Andrea, para quem tem plano ──
  PE.AGENDA = 'https://ubique-agendamento.web.app';
  PE.botaoAgenda = function(peq){
    return '<a class="btn-ghost' + (peq ? ' pe-sm' : '') + '" href="' + PE.AGENDA + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M8.5 14.5l2.3 2.3 4.7-4.6"/></svg>Agendar acompanhamento com Andrea Marinho</a>';
  };
})();
