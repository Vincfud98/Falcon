/* global module */
/* Motor do plano de estudos (maquete v3, 10/12/2026).
   A regra de ouro: o plano é uma FILA de tarefas por matéria, não uma lista de datas.
   As datas são só uma projeção: andamos pelos dias em que a pessoa estuda (a semana dela),
   pulamos feriados, datas pessoais e pausas, e encaixamos a próxima tarefa de cada matéria
   no tempo daquela matéria naquele dia. Tarefa não feita não "atrasa": continua na fila e
   tudo o que vem depois anda para a frente sozinho.
   Funciona no navegador (window.PlanoMotor) e no node (module.exports), para os testes. */
(function(raiz){
  'use strict';

  // ── datas (sempre ao meio-dia local: sem susto de horário de verão) ──
  const D = function(s){ const p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); };
  const iso = function(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const soma = function(d, n){ const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

  // Feriados nacionais (lei 662/1949 e alterações; 20/11 pela lei 14.759/2023) e os pontos
  // facultativos que quase todo mundo emenda (Carnaval, Sexta-feira Santa, Corpus Christi).
  function pascoa(a){
    const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4,
      g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3), i = (19 * b + c - e - h + 15) % 30,
      k = Math.floor(d / 4), l = d % 4, m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 22 * m) / 451),
      mes = Math.floor((i + m - 7 * n + 114) / 31), dia = ((i + m - 7 * n + 114) % 31) + 1;
    return new Date(a, mes - 1, dia, 12);
  }
  function feriados(ano){
    const p = pascoa(ano), f = {};
    const pos = function(m, d, nome){ f[iso(new Date(ano, m - 1, d, 12))] = nome; };
    pos(1, 1, 'Confraternização Universal'); pos(4, 21, 'Tiradentes'); pos(5, 1, 'Dia do Trabalho');
    pos(9, 7, 'Independência'); pos(10, 12, 'Nossa Senhora Aparecida'); pos(11, 2, 'Finados');
    pos(11, 15, 'Proclamação da República'); pos(11, 20, 'Consciência Negra'); pos(12, 25, 'Natal');
    f[iso(soma(p, -48))] = 'Carnaval'; f[iso(soma(p, -47))] = 'Carnaval';
    f[iso(soma(p, -2))] = 'Sexta-feira Santa'; f[iso(soma(p, 60))] = 'Corpus Christi';
    return f;
  }
  const _fer = {};
  function feriado(d){ const a = d.getFullYear(); if(!_fer[a]) _fer[a] = feriados(a); return _fer[a][iso(d)] || null; }

  // Por que a pessoa não estuda num dia (null = estuda). Ordem: pausa > data pessoal > feriado.
  function folga(cfg, d){
    const k = iso(d);
    const pz = (cfg.pausas || []).find(function(p){ return k >= p.de && k <= p.ate; });
    if(pz) return { tipo: 'pausa', nome: pz.motivo || 'Pausa' };
    // data sua: um dia (aniversário) ou um intervalo (viagem, cirurgia); de = ate é um dia só
    const dp = (cfg.datas || []).find(function(x){
      const de = x.de || x.d, ate = x.ate || de;
      if(x.anual){ const a = de.slice(5), b = ate.slice(5), m = k.slice(5); return a <= b ? m >= a && m <= b : m >= a || m <= b; }
      return k >= de && k <= ate;
    });
    if(dp) return { tipo: 'pessoal', nome: dp.nome };
    // v4: cfg.feriadosEstuda = os feriados em que a pessoa estuda (resposta "Em alguns")
    if(cfg.feriados !== false){ const f = feriado(d); if(f && (cfg.feriadosEstuda || []).indexOf(f) < 0) return { tipo: 'feriado', nome: f }; }
    return null;
  }

  // ── a tarefa e o tempo dela, no ritmo da pessoa ──
  // ritmo.par = parágrafos por hora estudando com notas; ritmo.item = segundos por item C/E
  // (ler, responder e conferir o comentário); ritmo.disc = minutos para uma discursiva.
  // o jeito de ler, pelo tempo a mais ou a menos que a unidade (ou o capítulo) ganhou com o peso do que cai
  const jeitoDe = function(f){ return f >= 1.15 ? 'atenta' : f <= 0.85 ? 'fluida' : ''; };
  const minLeitura = function(par, r){ return Math.max(5, Math.round(par * 60 / r.par)); };
  const minItens = function(n, r){ return Math.max(5, Math.round(n * r.item / 60)); };

  // Fila de uma matéria com unidades da Falcon (v3). Dentro da unidade: ler e tomar notas; resolver
  // as questões da unidade; e, se a unidade tem discursiva de prova, um BRAINSTORM no fim dela (listar
  // argumentos, exemplos e a estrutura, sem escrever o texto). O texto inteiro vai para a revisão do
  // ciclo (opt.discModo = 'brainstorm', o padrão) ou vem logo depois do brainstorm ('redigir').
  // opt.qAntes: só um LEMBRETE na leitura (olhar as questões antes de ler); a ordem não muda.
  // opt.fracItens: corte "só as últimas 10 provas" (fração dos itens da unidade que são dessas provas).
  // opt.macro: código do macrotema. Unidade prevista (u.prevista) entra com o tamanho cadastrado.
  // Marco = fim do módulo (dispara a revisão de fim de bloco).
  // t.texto, no brainstorm: o texto inteiro vem logo depois dele (vai na foto do dia: o texto segue a escolha daquele dia)
  function discUnidade(f, base, sig, cod, r, modo){
    f.push(Object.assign({}, base, { id: sig + ' ' + base.un + '-B' + cod, tipo: 'brainstorm', cod: cod, min: r.brain || 20, divide: false, texto: modo === 'redigir',
      txt: 'Brainstorm da discursiva ' + cod + ' de ' + sig }));
    if(modo === 'redigir') f.push(Object.assign({}, base, { id: sig + ' ' + base.un + '-D' + cod, tipo: 'discursiva', cod: cod, min: r.disc, divide: false,
      txt: 'Discursiva ' + cod + ' de ' + sig }));
  }
  // v4 (ponto 20): a unidade na ordem dela. u.v = [parágrafos, -segundos de aula, ...]. Cada trecho de
  // texto vira uma leitura (parágrafos X a Y de N) e cada aula (ou aulas seguidas) vira uma tarefa com
  // a duração real. Aula sem duração cadastrada (-1) conta a média das aulas da plataforma.
  const AULA_MEDIA_MIN = 41;
  function trechosUnidade(f, base, nome, u, r, opt){
    const sig = base.sig;
    let p = 1, nA = 0, kL = 0, kA = 0, i = 0;
    const totA = u.v.filter(function(x){ return x < 0; }).length;
    while(i < u.v.length){
      const x = u.v[i];
      if(x > 0){
        kL++;
        f.push(Object.assign({ id: nome + '-L' + (kL > 1 ? kL : ''), tipo: 'leitura', par: x, p0: p, parTot: u.par, txt: 'Ler ' + sig + ' ' + u.n + ' · ' + u.t, min: minLeitura(x, r), divide: true,
          lembrete: opt.qAntes && kL === 1 ? 'qAntes' : null }, base));
        p += x; i++;
      } else {
        const aulas = [];
        while(i < u.v.length && u.v[i] < 0){ nA++; aulas.push({ n: nA, seg: u.v[i] === -1 ? null : -u.v[i] }); i++; }
        kA++;
        const min = aulas.reduce(function(s, a){ return s + (a.seg ? a.seg / 60 : AULA_MEDIA_MIN); }, 0);
        f.push(Object.assign({ id: nome + '-A' + kA, tipo: 'aula', aulas: aulas, totAulas: totA, depoisDe: p - 1, txt: 'Aula de ' + sig + ' ' + u.n + ' · ' + u.t, min: Math.max(1, Math.round(min)), divide: true }, base));
      }
    }
  }
  function filaFalcon(sig, unidades, r, opt){
    opt = opt || {};
    const f = [];
    unidades.forEach(function(u, i){
      // a prevista da ementa tem o id da linha dela (HB p57), que não muda com o número: o que for marcado nela é dela
      const nome = sig + ' ' + (u.prevista && u.pv ? 'p' + u.pv : u.n), base = { sig: sig, un: u.n, mod: u.mod, titulo: u.t, macro: u.macro || opt.macro, prevista: !!u.prevista, extra: !!u.extra };
      if(u.pv) base.pv = u.pv;                        // e a unidade que saiu lembra a linha dela: PE traduz o que foi marcado antes
      if(u.v && u.v.some(function(x){ return x < 0; })) trechosUnidade(f, base, nome, u, r, opt);
      else if(u.par > 0) f.push(Object.assign({ id: nome + '-L', tipo: 'leitura', par: u.par, p0: 1, parTot: u.par, txt: 'Ler ' + sig + ' ' + u.n + ' · ' + u.t, min: minLeitura(u.par, r), divide: true, lembrete: opt.qAntes ? 'qAntes' : null }, base));
      const it = Math.round(u.it * (opt.fracItens != null ? opt.fracItens : 1));
      if(it > 0) f.push(Object.assign({ id: nome + '-Q', tipo: 'questoes', itens: it, q: u.q, txt: 'Resolver as questões de ' + sig + ' ' + u.n + ' (' + it + ' itens)', min: minItens(it, r), divide: true }, base));
      (u.disc || []).forEach(function(cod){ discUnidade(f, base, sig, cod, r, opt.discModo); });
      const prox = unidades[i + 1];
      if(!prox || prox.mod !== u.mod) f.push({ id: sig + '-' + u.mod + '-fim', sig: sig, un: u.n, mod: u.mod, macro: u.macro || opt.macro, tipo: 'marco', txt: 'Fim do bloco ' + u.mod, min: 0, divide: false });
    });
    return f;
  }

  // ── a equação do peso (v2): quanto cada macrotema pesa DENTRO da sua matéria ──
  // Provas no banco: 2003 a 2020 e 2022 a 2026 (não houve 2021).
  const PROVAS = ['03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '22', '23', '24', '25', '26'];
  const ULT10 = PROVAS.slice(-10), ULT5 = PROVAS.slice(-5);
  // Cobrança C = 15% parte nos itens de todas as provas + 30% parte nas últimas 10 + 35% parte nas
  // últimas 5 + 20% constância (em quantas das últimas 10 o tema apareceu). Tamanho S = 75% volume
  // de conteúdo + 25% tamanho no edital (1 + subtópicos). Peso P = metade C, metade S.
  // Todas as partes são frações da matéria (somam 1), então o peso também soma 1 na matéria.
  const COEF = { h: 0.15, r10: 0.30, r5: 0.35, f: 0.20, v: 0.75, e: 0.25, c: 0.5, s: 0.5 };
  function lerMacro(linha){
    const p = linha.split('|'), anos = {};
    (p[5] || '').split(',').filter(Boolean).forEach(function(x){ const q = x.split(':'); anos[q[0]] = +q[1]; });
    return { raiz: +p[0], c: p[1], t: p[2], nsub: +p[3], itens: +p[4], anos: anos };
  }
  // Volume (em parágrafos) de cada macrotema. "Completo" = a equipe marcou no admin que as unidades
  // da Falcon já cobrem o tema inteiro: o volume é o das unidades (publicadas, não publicadas e
  // previstas). Nos outros, o volume é uma estimativa (média geométrica de "parágrafos por item de
  // prova" e "parágrafos por subtópico do edital", medidos nos temas completos), e o que as unidades
  // ainda não cobrem vira "resto", estudado pelo material da pessoa até a unidade sair.
  function densidades(macros, unidades, completos){
    const par = {};
    (unidades || []).forEach(function(u){ if(u.macro) par[u.macro] = (par[u.macro] || 0) + u.par; });
    const ok = macros.filter(function(m){ return completos[m.c] && par[m.c]; });
    const med = function(l){ l = l.slice().sort(function(a, b){ return a - b; }); return l.length ? l[Math.floor((l.length - 1) / 2)] : null; };
    return { porItem: med(ok.filter(function(m){ return m.itens; }).map(function(m){ return par[m.c] / m.itens; })), porSub: med(ok.map(function(m){ return par[m.c] / (1 + m.nsub); })), n: ok.length };
  }
  function volumes(macros, unidades, padrao, completos){
    completos = completos || {};
    const v = {}, dm = densidades(macros, unidades, completos);
    const pi = dm.porItem || (padrao && padrao.porItem) || 3, ps = dm.porSub || (padrao && padrao.porSub) || 80;
    (unidades || []).forEach(function(u){ if(!u.macro) return; const x = v[u.macro] = v[u.macro] || { un: 0, n: 0, previstas: 0 }; x.un += u.par; x.n++; if(u.prevista) x.previstas++; });
    macros.forEach(function(m){
      const x = v[m.c] = v[m.c] || { un: 0, n: 0, previstas: 0 };
      const est = Math.max(20, Math.round(Math.sqrt(Math.max(20, pi * m.itens) * ps * (1 + m.nsub)) / 5) * 5);
      if(x.n && completos[m.c]){ x.par = x.un; x.resto = 0; x.fonte = 'unidades'; }
      else if(x.n){ x.par = Math.max(x.un, est); x.resto = x.par - x.un; x.fonte = x.resto > 0 ? 'parcial' : 'unidades'; }
      else { x.par = est; x.resto = est; x.fonte = 'estimado'; }
      x.est = est;
    });
    v._porItem = pi; v._porSub = ps;
    return v;
  }
  function pesosMacro(macros, vol, coef){
    coef = Object.assign({}, COEF, coef || {});
    const conta = function(m, lista){ return lista.reduce(function(a, y){ return a + (m.anos[y] || 0); }, 0); };
    const L = macros.map(function(m){
      return { c: m.c, t: m.t, nsub: m.nsub, itens: m.itens, n10: conta(m, ULT10), n5: conta(m, ULT5),
        f10: ULT10.filter(function(y){ return m.anos[y] > 0; }).length, vol: vol[m.c] ? vol[m.c].par : 0, fonte: vol[m.c] ? vol[m.c].fonte : '' };
    });
    const tot = function(k){ return L.reduce(function(a, x){ return a + (x[k] || 0); }, 0); };
    const T = { itens: tot('itens'), n10: tot('n10'), n5: tot('n5'), f10: tot('f10'), vol: tot('vol') }, n = L.length || 1;
    const E = L.reduce(function(a, x){ return a + 1 + x.nsub; }, 0);
    const parte = function(x, t, alt){ return t > 0 ? x / t : alt; };
    L.forEach(function(x){
      x.H = parte(x.itens, T.itens, 1 / n); x.R10 = parte(x.n10, T.n10, x.H); x.R5 = parte(x.n5, T.n5, x.R10); x.F = parte(x.f10, T.f10, x.H);
      x.C = coef.h * x.H + coef.r10 * x.R10 + coef.r5 * x.R5 + coef.f * x.F;
      x.V = parte(x.vol, T.vol, 1 / n); x.E = (1 + x.nsub) / E;
      x.S = coef.v * x.V + coef.e * x.E;
    });
    const sc = tot('C') || 1, ss = tot('S') || 1;
    L.forEach(function(x){ x.C /= sc; x.S /= ss; x.P = (coef.c * x.C + coef.s * x.S) / ((coef.c + coef.s) || 1); });
    const maxC = Math.max.apply(null, L.map(function(x){ return x.C; }));
    L.forEach(function(x){ x.Crel = maxC > 0 ? x.C / maxC : 1; });
    return L;
  }

  // Itens de prova de um macrotema: todas as provas, ou só as últimas 10 (corte de plano curto).
  // v6: ult = 'ult5' (corte novo do plano com prazo: só as últimas 5 provas), true ou 'ult10' (últimas 10), ou nada (todas)
  function itensDe(m, ult){ const l = ult === 'ult5' ? ULT5 : ult ? ULT10 : null; return l ? l.reduce(function(a, y){ return a + (m.anos[y] || 0); }, 0) : m.itens; }

  // Fila de uma matéria (v3): na ordem da ESTRUTURA CURRICULAR (matéria > módulo > unidades), não do
  // edital. o.modulos = [{ t: 'Brasil Colônia', frac: { '1.1': 1 } }, ...]: que macrotemas do edital
  // cada módulo cobre (frac < 1 = o tema se espalha por vários módulos, como os temas de História
  // Mundial pelas cinco eras). Sem o.modulos, cada macrotema vira um módulo (como na v2).
  // Em cada módulo: as unidades da Falcon (ler, resolver, brainstorm); depois, para cada tema do
  // módulo, o bloco "estudar (ou completar) pelo seu material" com PRAZO e os itens de prova do tema.
  // O prazo sai da equação: o tempo da matéria que as unidades não cobrem, na proporção do peso.
  // As discursivas de prova sem unidade viram brainstorm a cada 3 temas; o texto inteiro vai para a
  // revisão (ou logo depois do brainstorm, com o.discModo = 'redigir').
  // o = { macros, pesos, vol, unidades (com .macro e .mod), modulos, falcon, banco, material, qAntes,
  //       discs, discModo, ult10, r, totalPar }
  function filaMateria(sig, o){
    const r = o.r, f = [], P = {}, ds = (o.discs || []).slice();
    (o.pesos || []).forEach(function(x){ P[x.c] = x; });
    const comUn = function(m){ return o.falcon && o.vol[m.c] && o.vol[m.c].n > 0; };
    // Tempo de estudo da matéria (B): o total de parágrafos dela (o.totalPar, a âncora) ou a soma dos
    // volumes, no ritmo da pessoa. As unidades da Falcon que a pessoa tem entram com o tempo real; o
    // que sobra de B vai para os blocos "estudar pelo material" na proporção do peso P de cada tema.
    const totPar = o.totalPar || o.macros.reduce(function(x, m){ return x + (o.vol[m.c] ? o.vol[m.c].par : 0); }, 0);
    const B = totPar * 60 / r.par;
    // v4: cada tema ganha a parte dele de B pelo peso (T = B × P do tema); o tema sem unidade estuda T pelo
    // material, e o tema que as unidades cobrem em parte estuda pelo material a fração que falta de T.
    // Antes, os temas sem unidade dividiam a sobra de B depois das unidades: quando as unidades de um tema
    // eram maiores que a parte dele (História Mundial: a Era das Revoluções inteira), os outros temas
    // ficavam com quase nada (1h15 para 1914-1945).
    const somaP = o.macros.reduce(function(x, m){ return x + (P[m.c] ? P[m.c].P : 0); }, 0);
    const base = {};
    o.macros.forEach(function(m){
      const T = somaP > 0 ? B * (P[m.c] ? P[m.c].P : 0) / somaP : 0, v = o.vol[m.c];
      if(!comUn(m)) base[m.c] = T;
      else if(v.resto > 0) base[m.c] = T * v.resto / (v.par || 1);
    });
    const mac = {}; o.macros.forEach(function(m){ mac[m.c] = m; });
    const mods = (o.modulos && o.modulos.length) ? o.modulos : o.macros.map(function(m){ const fr = {}; fr[m.c] = 1; return { t: m.t, frac: fr, porTema: true }; });
    if(o.modulos && o.modulos.length) o.unidades = (o.unidades || []).map(function(u){
      if(mods.some(function(md){ return md.t === u.mod; })) return u;
      const md = mods.slice().sort(function(a, b){ return (b.frac[u.macro] || 0) - (a.frac[u.macro] || 0); })[0];
      return Object.assign({}, u, { mod: md.t });
    });
    const ultK = o.ult5 ? 'ult5' : o.ult10 ? 'ult10' : null;
    const fracIt = function(m){ return ultK && m && m.itens ? itensDe(m, ultK) / m.itens : 1; };
    const adiados = [], usados = {}, partes = partesBloco(mods, o.caps, mac, ultK);
    let k = 0;
    // v3: as discursivas da matéria (as que não vêm presas a uma unidade) se espalham por igual pelos
    // blocos de estudo, cada uma depois do seu bloco (antes: uma a cada 3 blocos e o resto no fim,
    // o que empilhava dezenas de discursivas no fim de Direito Internacional)
    let K = 0;
    mods.forEach(function(md){
      let j = 0; const cs = Object.keys(md.frac).filter(function(c){ return mac[c] && (mac[c].itens || (o.vol[c] && o.vol[c].par)); });
      cs.forEach(function(c){ if(md.frac[c] < 1) j += (base[c] || 0) * md.frac[c]; else K++; });
      if(cs.length && j >= 15) K++;
    });
    const N = ds.length;
    const bsBloco = function(md, c){ const n = K ? Math.floor(k * N / K) - Math.floor((k - 1) * N / K) : 0; for(let i = 0; i < n; i++) bs(md, c); };
    const bs = function(md, c){
      if(!ds.length) return;
      const cod = ds.shift(), b = { sig: sig, mod: md.t, macro: c, cod: cod, divide: false };
      f.push(Object.assign({ id: sig + '-B' + cod, tipo: 'brainstorm', texto: o.discModo === 'redigir', min: r.brain || 20, txt: 'Brainstorm da discursiva ' + cod + ' de ' + sig }, b));
      if(o.discModo === 'redigir') f.push(Object.assign({ id: sig + '-D' + cod, tipo: 'discursiva', min: r.disc, txt: 'Discursiva ' + cod + ' de ' + sig }, b));
    };
    const itensBloco = function(md, m, n, id){
      if(n > 0) f.push({ id: id || sig + '-I' + m.c, sig: sig, mod: md.t, tipo: 'itens', cod: m.c, macro: m.c, titulo: m.t, itens: n, min: minItens(n, r), divide: true,
        txt: 'Resolver ' + n + ' itens de prova de ' + m.t });
    };
    let ini0 = 0;
    mods.forEach(function(md, mi){
      const cods = Object.keys(md.frac).filter(function(c){ return mac[c] && (mac[c].itens || (o.vol[c] && o.vol[c].par)); });
      if(!cods.length) return;
      // 1. as unidades da Falcon do módulo (as que a equipe marcou como extra podem ter saído: o.unidades já vem filtrado)
      if(o.falcon){
        const uns = (o.unidades || []).filter(function(u){ return md.porTema ? u.macro === cods[0] : u.mod === md.t; })
          .map(function(u){ return Object.assign({}, u, { mod: md.t, it: Math.round(u.it * fracIt(mac[u.macro])) }); });
        filaFalcon(sig, uns, r, { qAntes: o.qAntes, discModo: o.discModo }).forEach(function(t){ if(t.tipo !== 'marco') f.push(t); });
      }
      // 2. os temas inteiros do módulo: bloco com prazo + itens de prova
      let junto = 0; const juntos = [];
      cods.forEach(function(c){
        const m = mac[c], v = o.vol[c] || { par: 0 }, fr = md.frac[c];
        if(fr < 1){ junto += (base[c] || 0) * fr; juntos.push(c); if(!usados[c]){ usados[c] = true; adiados.push(m); } return; }
        const blocoMin = base[c] > 0 ? Math.max(30, Math.round(base[c] / 15) * 15) : 0;
        if(comUn(m)){
          if(blocoMin && v.resto > 0){
            f.push({ id: sig + '-E' + c, sig: sig, mod: md.t, tipo: 'topico', parcial: true, cod: c, macro: c, titulo: m.t, min: blocoMin, divide: true,
              txt: 'Completar ' + m.t + ' (edital ' + c + '): o que as unidades ainda não cobrem' });
            itensBloco(md, m, Math.round(itensDe(m, ultK) * v.resto / v.par));
          }
        } else {
          f.push({ id: sig + '-E' + c, sig: sig, mod: md.t, tipo: 'topico', cod: c, macro: c, titulo: m.t, min: Math.max(30, blocoMin), divide: true,
            txt: 'Estudar ' + m.t + ' (edital ' + c + ')' + (o.material ? ' pelo ' + o.material : '') });
          itensBloco(md, m, itensDe(m, ultK));
        }
        k++;
        bsBloco(md, c);
      });
      // 3. os temas que se espalham por vários módulos: um bloco do módulo inteiro
      if(junto >= 15){
        const temUn = o.falcon && (o.unidades || []).some(function(u){ return u.mod === md.t; });
        f.push({ id: sig + '-EM' + (mi + 1), sig: sig, mod: md.t, tipo: 'topico', parcial: temUn, cod: juntos.join(', '), macro: juntos[0], modulo: true, titulo: md.t,
          min: Math.max(30, Math.round(junto / 15) * 15), divide: true, txt: (temUn ? 'Completar ' : 'Estudar ') + md.t + (o.material ? ' pelo ' + o.material : '') });
        k++;
        bsBloco(md, juntos[0]);
      }
      f.push({ id: sig + '-M' + (mi + 1) + '-fim', sig: sig, mod: md.t, tipo: 'marco', macro: cods[cods.length - 1], txt: 'Fim do bloco ' + md.t, min: 0, divide: false });
      // v4: revisão do fim do bloco (regra R21 do Marcílio: "reservar de 1-3 dias para revisar o material,
      // testar flashcards e resolver questões"). Dias conforme o tamanho do bloco: até 10 h, 1 dia; até
      // 25 h, 2 dias; mais, 3 dias. Um "dia" é uma sessão da matéria na semana do ciclo: o tempo certo
      // entra em montar(), quando a semana já existe (ajustaRevBloco); aqui fica 90 min por dia.
      const bm = f.slice(ini0).reduce(function(s, x){ return s + (x.tipo === 'revbloco' ? 0 : x.min || 0); }, 0);
      if(bm > 0){ const dias = bm <= 600 ? 1 : bm <= 1500 ? 2 : 3;
        f.push({ id: sig + '-RB' + (mi + 1), sig: sig, mod: md.t, tipo: 'revbloco', macro: cods[cods.length - 1], titulo: md.t, dias: dias, sessoes: dias, blocoMin: bm, min: dias * 90, divide: true,
          txt: 'Revisão do fim do bloco ' + md.t });
        // as questões de prova do bloco: as dos temas dele no edital ou, se forem mais, as que as unidades dele já trazem
        const pb = partes[md.t], pelasUn = o.falcon ? (o.unidades || []).reduce(function(x, u){ return (md.porTema ? u.macro === cods[0] : u.mod === md.t) ? x + (u.provas || 0) * fracIt(mac[u.macro]) : x; }, 0) : 0;
        pb.n = Math.round(Math.max(pb.n, pelasUn));
        if(pb.n > 0) f.push(refazBloco(f[f.length - 1], pb, r)); }
      ini0 = f.length;
    });
    // itens de prova dos temas espalhados: depois de todos os módulos, por tema do edital
    const fimMod = { t: 'Itens de prova por tema' };
    adiados.forEach(function(m){ itensBloco(fimMod, m, itensDe(m, ultK)); });
    while(ds.length) bs(mods.length ? { t: mods[mods.length - 1].t } : fimMod, null);
    return f;
  }

  // A revisão do fim do bloco termina resolvendo DE NOVO todas as questões de prova do bloco, também as que já foram
  // feitas nas unidades ou nos temas: resolver mais de uma vez faz parte da preparação (pedido do dono, 13/12/2026).
  // x = { n: quantos itens (as regras do prazo, últimas 10 ou 5 provas, já contadas), temas, parte }, de partesBloco.
  // t.refaz separa esta tarefa das questões da primeira vez.
  function refazBloco(rb, x, r){
    return { id: rb.id + '-Q', sig: rb.sig, mod: rb.mod, tipo: 'itens', refaz: true, macro: rb.macro, temas: x.temas, parte: x.parte, cod: x.temas.join(', '), titulo: rb.mod, itens: x.n, min: minItens(x.n, r), divide: true,
      txt: 'Resolver de novo todas as questões de prova de ' + rb.mod + ' (' + x.n + ' itens)' };
  }
  // Que parte de cada tema do edital (nível 1) é de cada bloco, pelos capítulos da estrutura: o tema com 3 códigos num
  // bloco e 2 em outro vale 3/5 e 2/5. Sem capítulo ligado ao tema, vale a fração de o.modulos.
  // → { módulo: { n, temas: [...], parte: [os temas que se dividem com outro bloco] } }
  function partesBloco(mods, caps, mac, ultK){
    const raiz = function(c){ return String(c).split('.').slice(0, 2).join('.'); }, conta = {}, tot = {}, out = {};
    mods.forEach(function(md){ conta[md.t] = {}; });
    (caps || []).forEach(function(c){ if(conta[c.mod]) (c.ed || []).forEach(function(x){ const k = raiz(x); if(!mac[k]) return; conta[c.mod][k] = (conta[c.mod][k] || 0) + 1; tot[k] = (tot[k] || 0) + 1; }); });
    mods.forEach(function(md){
      const x = out[md.t] = { n: 0, temas: [], parte: [] };
      Object.keys(mac).forEach(function(k){
        const fr = tot[k] ? (conta[md.t][k] || 0) / tot[k] : (md.frac || {})[k] || 0, it = itensDe(mac[k], ultK) * fr;
        if(it > 0){ x.n += it; x.temas.push(k); if(fr < 1) x.parte.push(k); }
      });
    });
    return out;
  }
  // v6 (retorno 5, D5): sem a Falcon na matéria, a fila segue a ESTRUTURA CURRICULAR da Falcon até o capítulo
  // (nunca até a unidade), e não os macrotemas do edital (o edital de HM é por tema; os capítulos, por época).
  // o.caps = [{ id, t, mod, ed: ['1.3.1', ...], fonte }], na ordem da estrutura. Cada tema do edital (nível 1)
  // se divide entre os capítulos ligados a ele, pelo número de códigos dele em cada capítulo. Tempo do capítulo
  // = B x soma(peso P do tema x fração do tema no capítulo), com B = o tempo da matéria no ritmo da pessoa (a
  // mesma âncora de filaMateria). Depois do estudo, os itens de prova do capítulo (os dos temas ligados, na
  // fração) e, espalhados por igual, os brainstorms das discursivas da matéria. No fim de cada módulo, o marco
  // e a revisão do fim do bloco, como na fila com a Falcon.
  // o = { caps, macros, pesos, vol, totalPar, discs, discModo, ult10, ult5, r, material }
  function filaEstrutura(sig, o){
    const r = o.r, f = [], P = {}, mac = {}, ds = (o.discs || []).slice();
    (o.pesos || []).forEach(function(x){ P[x.c] = x; });
    (o.macros || []).forEach(function(m){ mac[m.c] = m; });
    const raiz = function(c){ return String(c).split('.').slice(0, 2).join('.'); };
    const ultK = o.ult5 ? 'ult5' : o.ult10 ? 'ult10' : null;
    const conta = {}, tot = {};
    (o.caps || []).forEach(function(c){ conta[c.id] = {}; (c.ed || []).forEach(function(x){ const k = raiz(x); if(!mac[k]) return; conta[c.id][k] = (conta[c.id][k] || 0) + 1; tot[k] = (tot[k] || 0) + 1; }); });
    const totPar = o.totalPar || (o.macros || []).reduce(function(x, m){ return x + (o.vol && o.vol[m.c] ? o.vol[m.c].par : 0); }, 0);
    const B = totPar * 60 / r.par;
    // só os temas ligados a algum capítulo dividem o tempo (o tempo da matéria inteira vai para os capítulos)
    const somaP = (o.macros || []).reduce(function(x, m){ return x + (tot[m.c] && P[m.c] ? P[m.c].P : 0); }, 0);
    const caps = (o.caps || []).map(function(c){
      let T = 0, it = 0, princ = null, best = -1, p1 = 0, s1 = 0;
      Object.keys(conta[c.id]).forEach(function(k){
        const fr = conta[c.id][k] / tot[k], p = P[k] ? P[k].P : 0;
        T += somaP > 0 ? B * p * fr / somaP : 0;
        it += itensDe(mac[k], ultK) * fr; p1 += p * fr; s1 += (P[k] ? P[k].S : 0) * fr;
        if(p * fr > best){ best = p * fr; princ = k; }
      });
      // o tempo do capítulo já sai do peso do tema (P); comparado com o tamanho dele (S), dá o jeito de ler
      return { c: c, T: T, it: Math.round(it), macro: princ, jeito: s1 > 0 ? jeitoDe(p1 / s1) : '' };
    }).filter(function(x){ return x.T > 0 || x.it > 0; });
    const K = caps.length, N = ds.length;
    const bs = function(base){
      if(!ds.length) return;
      const cod = ds.shift(), b = Object.assign({}, base, { cod: cod, divide: false });
      f.push(Object.assign({ id: sig + '-B' + cod, tipo: 'brainstorm', texto: o.discModo === 'redigir', min: r.brain || 20, txt: 'Brainstorm da discursiva ' + cod + ' de ' + sig }, b));
      if(o.discModo === 'redigir') f.push(Object.assign({ id: sig + '-D' + cod, tipo: 'discursiva', min: r.disc, txt: 'Discursiva ' + cod + ' de ' + sig }, b));
    };
    const doMod = []; caps.forEach(function(x){ if(!doMod.some(function(m){ return m.t === x.c.mod; })) doMod.push({ t: x.c.mod }); });
    const partes = partesBloco(doMod, o.caps, mac, ultK);
    let ini0 = 0, nMod = 0, ult = null;
    caps.forEach(function(x, i){
      const c = x.c, base = { sig: sig, mod: c.mod, cap: c.id, capTitulo: c.t, macro: x.macro, ed: (c.ed || []).slice(), fonte: c.fonte };
      if(x.T > 0) f.push(Object.assign({ id: sig + '-K' + c.id, tipo: 'topico', titulo: c.t, cod: base.ed.join(', '), min: Math.max(30, Math.round(x.T / 15) * 15), divide: true,
        txt: 'Estudar no seu material' + (o.material ? ' (' + o.material + ')' : '') + ': ' + c.t }, x.jeito ? { jeito: x.jeito } : {}, base));
      if(x.it > 0) f.push(Object.assign({ id: sig + '-KI' + c.id, tipo: 'itens', titulo: c.t, cod: base.ed.join(', '), itens: x.it, min: minItens(x.it, r), divide: true,
        txt: 'Resolver ' + x.it + ' itens de prova de ' + c.t }, base));
      const n = K ? Math.floor((i + 1) * N / K) - Math.floor(i * N / K) : 0;
      for(let j = 0; j < n; j++) bs(base);
      ult = base;
      const prox = caps[i + 1];
      if(!prox || prox.c.mod !== c.mod){
        nMod++;
        f.push({ id: sig + '-KM' + nMod + '-fim', sig: sig, mod: c.mod, tipo: 'marco', macro: x.macro, txt: 'Fim do bloco ' + c.mod, min: 0, divide: false });
        const bm = f.slice(ini0).reduce(function(t, y){ return t + (y.tipo === 'revbloco' ? 0 : y.min || 0); }, 0);
        if(bm > 0){ const dias = bm <= 600 ? 1 : bm <= 1500 ? 2 : 3;
          f.push({ id: sig + '-KRB' + nMod, sig: sig, mod: c.mod, tipo: 'revbloco', macro: x.macro, titulo: c.mod, dias: dias, sessoes: dias, blocoMin: bm, min: dias * 90, divide: true,
            txt: 'Revisão do fim do bloco ' + c.mod });
          const pb = partes[c.mod]; pb.n = Math.round(pb.n);
          if(pb.n > 0) f.push(refazBloco(f[f.length - 1], pb, r)); }
        ini0 = f.length;
      }
    });
    while(ds.length && ult) bs(ult);
    return f;
  }

  // Diagnóstico (v3): no começo de cada ciclo, para quem já fez a prova, 30 a 40 itens de provas
  // passadas por tema da matéria, antes de estudar. Os itens que a pessoa já resolveu na Falcon
  // contam (feitos[c]). Ao terminar, a pessoa aperta "Atualizar o plano com os meus dados".
  function filaDiag(sig, macros, feitos, r, n){
    const f = [];
    (macros || []).forEach(function(m){
      const q = Math.max(0, Math.min(n || 35, m.itens) - ((feitos || {})[m.c] || 0));
      if(q > 0) f.push({ id: sig + '-G' + m.c, sig: sig, tipo: 'diag', cod: m.c, macro: m.c, titulo: m.t, itens: q, min: minItens(q, r), divide: true,
        txt: 'Diagnóstico de ' + m.t + ': ' + q + ' itens de provas passadas' });
    });
    if(f.length) f.push({ id: sig + '-G-fim', sig: sig, tipo: 'marco', diagFim: true, txt: 'Fim do diagnóstico de ' + sig, min: 0, divide: false });
    return f;
  }

  // Revisão entre ciclos, proporcional ao que foi estudado: cada macrotema estudado no ciclo ganha
  // uma revisão de 12% do tempo de estudo dele, multiplicada pela cobrança (de 0,6 no tema menos
  // cobrado da matéria a 1,4 no mais cobrado). Segundo Reinado, maior, revisa mais que Primeiro Reinado.
  // v3: opt.cheias = as discursivas que no estudo ficaram só no brainstorm são escritas inteiras aqui,
  // logo depois da revisão do tema delas, no tempo da prova (opt.disc minutos, sem dividir).
  function filaRevisao(sig, fila, pesos, taxa, opt){
    opt = opt || {};
    const P = {}, est = {}, ordem = [], brain = {};
    (pesos || []).forEach(function(x){ P[x.c] = x; });
    // v6: a tarefa da estrutura (sem a Falcon) revisa por capítulo (t.cap), com a cobrança do tema principal dele
    const chave = function(t){ return t.cap != null ? 'cap' + t.cap : t.macro; }, info = {};
    fila.forEach(function(t){
      const k = chave(t);
      if(t.tipo === 'brainstorm' && opt.cheias && !t.escrita && !fila.some(function(y){ return y.tipo === 'discursiva' && y.cod === t.cod; })) (brain[k || '_'] = brain[k || '_'] || []).push(t);
      if(!k || t.tipo === 'marco' || t.tipo === 'diag' || t.tipo === 'revbloco' || t.refaz) return;
      if(est[k] == null){ est[k] = 0; ordem.push(k); info[k] = { macro: t.macro, cap: t.cap, titulo: t.cap != null ? t.capTitulo : null, mod: t.mod }; } est[k] += t.min;
    });
    const f = [];
    ordem.concat(brain._ ? ['_'] : []).forEach(function(c){
      if(c !== '_'){
        const x = info[c], pm = P[x.macro] || { Crel: 1, t: x.macro }, tit = x.titulo || pm.t || c, min = Math.max(15, Math.round(est[c] * (taxa || 0.12) * (0.6 + 0.8 * pm.Crel) / 5) * 5);
        f.push(Object.assign({ id: sig + '-R' + c, sig: sig, tipo: 'revisao', macro: x.macro, titulo: tit, min: min, divide: true, txt: 'Revisar ' + tit }, x.cap != null ? { cap: x.cap, capTitulo: x.titulo, mod: x.mod } : {}));
      }
      (brain[c] || []).forEach(function(t){ f.push({ id: sig + '-RD' + t.cod, sig: sig, tipo: 'discursiva', cod: t.cod, macro: t.macro, mod: t.mod, min: opt.disc || 90, divide: false, revisao: true, txt: 'Discursiva ' + t.cod + ' de ' + sig + ' (texto inteiro)' }); });
    });
    return f;
  }
  // as discursivas que ficaram só no brainstorm e não tiveram revisão de ciclo (ciclo 3, integrado)
  function discPendentes(fila, revisadas){
    const ja = {}; (revisadas || []).forEach(function(t){ if(t.tipo === 'discursiva') ja[t.cod] = true; });
    fila.forEach(function(t){ if(t.tipo === 'discursiva') ja[t.cod] = true; });
    return fila.filter(function(t){ return t.tipo === 'brainstorm' && !t.escrita && !ja[t.cod]; });
  }

  // Reta final (ciclo 4): revisão dirigida de todos os macrotemas, do mais pesado para o mais leve,
  // com tempo proporcional ao peso; os simulados entram uma vez por semana como eventos.
  // v3: opt.discs = brainstorms cujo texto inteiro ainda não foi escrito: entram depois do tema deles.
  function filaRetaFinal(sig, pesos, minMateria, opt){
    opt = opt || {};
    const pend = (opt.discs || []).slice(), f = [];
    (pesos || []).filter(function(x){ return x.itens > 0 || x.vol > 0; }).slice().sort(function(a, b){ return b.P - a.P; }).forEach(function(x){
      f.push({ id: sig + '-F' + x.c, sig: sig, tipo: 'final', macro: x.c, titulo: x.t, min: Math.max(20, Math.round(minMateria * x.P / 5) * 5), divide: true, txt: 'Revisão final de ' + x.t });
      for(let i = pend.length - 1; i >= 0; i--) if(pend[i].macro === x.c){ const t = pend.splice(i, 1)[0]; f.push({ id: sig + '-FD' + t.cod, sig: sig, tipo: 'discursiva', cod: t.cod, macro: x.c, min: opt.disc || 90, divide: false, revisao: true, txt: 'Discursiva ' + t.cod + ' de ' + sig + ' (texto inteiro)' }); }
    });
    pend.forEach(function(t){ f.push({ id: sig + '-FD' + t.cod, sig: sig, tipo: 'discursiva', cod: t.cod, macro: t.macro, min: opt.disc || 90, divide: false, revisao: true, txt: 'Discursiva ' + t.cod + ' de ' + sig + ' (texto inteiro)' }); });
    return f;
  }

  // Fila de idioma: as discursivas de prova (resumo, versão, redação), da mais antiga para a mais
  // nova, de TODOS os anos (2025 e 2026 também: só a prova inteira fica para o simulado). Cada uma
  // em partes de até 30 min ("ler e rascunhar", "passar a limpo", "corrigir com o padrão").
  function filaIdioma(sig, discs, minPorProva){
    const f = [];
    (discs || []).forEach(function(c){
      f.push({ id: sig + '-D' + c, sig: sig, tipo: 'idioma', cod: c, txt: c, min: minPorProva || 90, divide: true });
    });
    return f;
  }

  // ── idiomas: regra do método (no máximo 2 dias seguidos sem contato com cada idioma) ──
  // A semana se repete, então a regra vale também na virada (do sábado para a segunda).
  function maiorJejum(dias){
    if(!dias.length) return 7;
    let pior = 0;
    for(let i = 0; i < dias.length; i++){ const a = dias[i], b = i + 1 < dias.length ? dias[i + 1] : dias[0] + 7; pior = Math.max(pior, b - a - 1); }
    return pior;
  }
  function escalaIdiomas(cfg){
    const ids = cfg.idiomasRodizio || [], out = {};
    escalaIdiomas.aviso = null;
    if(!ids.length) return out;
    const S = []; for(let d = 0; d < 7; d++) if((cfg.horas[d] || 0) > 0) S.push(d);
    if(!S.length) return out;
    const subs = [];
    for(let m = 1; m < (1 << S.length); m++){ const ds = S.filter(function(_, i){ return m & (1 << i); }); if(maiorJejum(ds) <= 2) subs.push(ds); }
    let opcoes;
    if(!subs.length){ opcoes = [S]; escalaIdiomas.aviso = 'Com os seus dias de estudo, cada idioma fica até ' + maiorJejum(S) + ' dias sem contato (o método pede no máximo 2). Quinze minutos de idioma em mais um dia resolvem.'; }
    else { const menor = Math.min.apply(null, subs.map(function(x){ return x.length; })); opcoes = subs.filter(function(x){ return x.length === menor; }); }
    let melhor = null, nota = Infinity;
    (function busca(i, esc){
      if(i === ids.length){
        const c = {}; esc.forEach(function(ds){ ds.forEach(function(d){ c[d] = (c[d] || 0) + 1; }); });
        const v = Object.keys(c).map(function(k){ return c[k]; });
        const n = Math.max.apply(null, v) * 100 + v.reduce(function(a, x){ return a + x * x; }, 0);
        if(n < nota){ nota = n; melhor = esc.slice(); }
        return;
      }
      opcoes.forEach(function(ds){ esc.push(ds); busca(i + 1, esc); esc.pop(); });
    })(0, []);
    melhor.forEach(function(ds, i){ ds.forEach(function(d){ (out[d] = out[d] || []).push(ids[i]); }); });
    return out;
  }

  // ── a semana-modelo v5: a semana com padrão, em blocos de cerca de 1 h (modelo do Pedro Henrique) ──
  // cfg.horas[0..6] = minutos líquidos por dia (0 = domingo). Depois dos fixos (flashcards ou evocação e a
  // revisão da semana), o resto do dia vira BLOCOS do mesmo tamanho (múltiplos de 5, perto de cfg.blocoMin,
  // nunca abaixo de 45 min quando o dia comporta); a soma do dia fecha EXATA. Idiomas também em blocos (o
  // contato diário com eles fica nos flashcards). Quantos blocos cada item tem na semana:
  //   idiomas: cfg.idiomaBlocos[sig] (pelo nível), no máximo cfg.tetoIdiomas da semana (resto maior, mínimo 1);
  //   matérias: o resto, pelo peso (resto maior, mínimo 1).
  // O PADRÃO: os dias de estudo, na ordem da semana da pessoa (cfg.semIni), se agrupam pelo número de blocos;
  // grupo de 4 dias ou mais se divide em A e B alternados (1º, 3º, 5º = A; 2º, 4º = B); cada grupo tem um
  // desenho só (as mesmas matérias nos mesmos dias, toda semana). O desenho sai de uma busca determinística
  // (gulosa e depois trocas de dois em dois) que aproxima a soma (dias x vezes) da meta de cada item, com
  // penalidades: matéria do ciclo fora da semana (grande), idioma com meta de 2 ou mais num dia só, 3 blocos
  // do mesmo item no mesmo dia, mais matérias no dia do que cfg.porDia, e (fase com texto inteiro de
  // discursiva) matéria com um bloco só no dia. Até 2 blocos seguidos do mesmo item = UMA sessão longa.
  // Ordem do dia: fixos do começo, revisão da semana, idiomas, matérias, fixos do fim.
  // Saída igual à de antes: sem[d] = [{ sig, min, fixo, idioma, revisao, parte, blocos, curso }].
  function blocosDia(R, bm){
    if(R <= 0) return [];
    const n = R < 45 ? 1 : Math.max(1, Math.min(Math.round(R / bm), Math.floor(R / 45)));
    const q = Math.floor(R / n / 5) * 5, out = [];
    for(let i = 0; i < n; i++) out.push(q);
    let resto = R - q * n, i = 0;
    while(resto >= 5){ out[i % n] += 5; resto -= 5; i++; }
    out[n - 1] += resto;
    return out;
  }
  // resto maior: reparte "total" pelos pesos, cada um com pelo menos "piso" (se couber)
  function restoMaior(pesos, total, piso){
    const ks = Object.keys(pesos), out = {};
    if(!ks.length || total <= 0){ ks.forEach(function(k){ out[k] = 0; }); return out; }
    const p0 = ks.length * piso <= total ? piso : 0;
    let livre = total - p0 * ks.length;
    const W = ks.reduce(function(a, k){ return a + pesos[k]; }, 0) || 1;
    const fr = ks.map(function(k){ const x = livre * pesos[k] / W; out[k] = p0 + Math.floor(x); return { k: k, r: x - Math.floor(x) }; });
    livre -= ks.reduce(function(a, k){ return a + out[k] - p0; }, 0);
    fr.sort(function(a, b){ return b.r - a.r || ks.indexOf(a.k) - ks.indexOf(b.k); });
    for(let i = 0; livre > 0; i = (i + 1) % fr.length){ out[fr[i].k]++; livre--; }
    return out;
  }
  function montaSemana(cfg){
    const fixos = cfg.fixos || [], bm = cfg.blocoMin || 60, s0 = cfg.semIni == null ? 1 : cfg.semIni;
    const cab = [], cauda = [], resto = [], blocos = [];
    semanaModelo.aviso = null;
    for(let d = 0; d < 7; d++){
      const tot = cfg.horas[d] || 0; cab[d] = []; cauda[d] = []; resto[d] = 0; blocos[d] = [];
      if(tot <= 0) continue;
      let r = tot;
      const fxCab = [], fxCauda = [], rev = [];
      fixos.forEach(function(fx){
        if(fx.minDia && tot < fx.minDia) return;
        if(r >= fx.min + 30){ (fx.pos === 'cauda' ? fxCauda : fxCab).push({ sig: fx.sig, min: fx.min, fixo: true, parte: fx.parte || null }); r -= fx.min; }
      });
      // revisão da semana: cfg.revSemana = { dia, min } ou { lista: [{ dia, min }] }, quando ela é em mais de um dia (pedido 31).
      // v2 (testes antigos): o tempo pintado de "revisão" na grade (cfg.revMin[d]) ou o dia inteiro (cfg.diaRevisao).
      const rs = cfg.revSemana; let rv = rs ? Math.min(r, (rs.lista || [rs]).reduce(function(t, x){ return t + (x.dia === d ? x.min : 0); }, 0)) : cfg.revMin ? Math.min(r, cfg.revMin[d] || 0) : cfg.diaRevisao === d ? r : 0;
      if(rs && rv > 0 && r - rv < 30) rv = r;      // o que sobra não dá outra sessão: a revisão fica com ele
      if(rv > 0){ rev.push({ sig: 'REV', min: rv, fixo: true, revisao: true }); r -= rv; }
      cab[d] = fxCab.concat(rev); cauda[d] = fxCauda;
      resto[d] = r; blocos[d] = blocosDia(r, bm);
    }
    // os dias de estudo na ordem da semana da pessoa
    const ordem = []; for(let i = 0; i < 7; i++){ const d = (s0 + i) % 7; if(blocos[d].length) ordem.push(d); }
    const B = ordem.reduce(function(a, d){ return a + blocos[d].length; }, 0);
    const mats = (cfg.materias || []).slice(), ids = (cfg.idiomasRodizio || []).slice();
    // metas de blocos na semana
    const meta = {};
    const querId = {}; ids.forEach(function(s){ querId[s] = (cfg.idiomaBlocos || {})[s] != null ? cfg.idiomaBlocos[s] : 3; });
    let L = ids.reduce(function(a, s){ return a + querId[s]; }, 0);
    const teto = Math.max(mats.length ? ids.length : B, Math.floor((cfg.tetoIdiomas == null ? 0.4 : cfg.tetoIdiomas) * B));
    let mId = L > teto ? restoMaior(querId, teto, 1) : Object.assign({}, querId);
    L = ids.reduce(function(a, s){ return a + mId[s]; }, 0);
    while(L > 0 && B - L < mats.length){
      const s = ids.slice().sort(function(a, b){ return mId[b] - mId[a] || ids.indexOf(b) - ids.indexOf(a); })[0];
      mId[s]--; L--;
      semanaModelo.aviso = 'A semana tem poucos blocos para todas as matérias do ciclo e os idiomas: os idiomas ficaram com menos blocos (o contato diário continua nos flashcards).';
    }
    if(!mats.length && ids.length && L < B) mId = restoMaior(querId, B, 1);
    ids.forEach(function(s){ meta[s] = mId[s]; });
    const pm = {}; mats.forEach(function(m){ pm[m.sig] = m.peso; });
    const mMat = restoMaior(pm, B - ids.reduce(function(a, s){ return a + meta[s]; }, 0), 1);
    mats.forEach(function(m){ meta[m.sig] = mMat[m.sig]; });
    const itens = mats.map(function(m){ return m.sig; }).concat(ids), ehId = {}; ids.forEach(function(s){ ehId[s] = true; });
    // os grupos de dias (pelo número de blocos); 4 dias ou mais: A e B alternados
    const porN = {}, kN = {};
    ordem.forEach(function(d){ const n = blocos[d].length; (porN[n] = porN[n] || []).push(d); });
    Object.keys(porN).forEach(function(n){ kN[n] = porN[n].length >= 4 ? 2 : 1; });
    const inteira = cfg.sessaoInteira || 0;
    let gs = [];
    // se alguma matéria do ciclo ou idioma fica de fora (semana pequena), o maior grupo se divide mais (A, B, C...)
    for(let tent = 0; tent < 8; tent++){
      gs = desenhar();
      const falta = itens.some(function(s){ return meta[s] > 0 && !gs.some(function(g){ return g.c[s] > 0; }); });
      if(!falta) break;
      const cand = Object.keys(porN).filter(function(n){ return kN[n] < porN[n].length; }).sort(function(a, b){ return porN[b].length / kN[b] - porN[a].length / kN[a]; })[0];
      if(!cand) break;
      kN[cand]++;
    }
    function desenhar(){
    const gs = [];
    ordem.forEach(function(d){
      const n = blocos[d].length, ds = porN[n]; if(!ds || ds[0] !== d) return;
      const k = kN[n], partes = [];
      for(let j = 0; j < k; j++) partes.push(ds.filter(function(_, i){ return i % k === j; }));
      partes.forEach(function(p, j){ gs.push({ n: n, dias: p, m: p.length, ab: k > 1 ? 'ABCDEFG'[j] : '', c: {} }); });
    });
    gs.forEach(function(g){
      itens.forEach(function(s){ g.c[s] = 0; });
      const pd = g.dias.map(function(d){ return Array.isArray(cfg.porDia) ? cfg.porDia[d] : cfg.porDia; }).filter(function(x){ return x > 0; });
      g.porDia = pd.length ? Math.min.apply(null, pd) : null;
      g.minBloco = Math.min.apply(null, g.dias.map(function(d){ return Math.min.apply(null, blocos[d]); }));
    });
    // a nota de um desenho (menor = melhor). Contas em vetores (a busca chama a nota milhares de vezes)
    const I = itens.length, G = gs.length, mt = itens.map(function(s){ return meta[s]; }), eh = itens.map(function(s){ return !!ehId[s]; });
    const m = gs.map(function(g){ return g.m; }), nn = gs.map(function(g){ return g.n; }), pdG = gs.map(function(g){ return g.porDia || 0; });
    const longo = inteira > 0 && gs.some(function(g){ return g.n >= 2 && 2 * g.minBloco >= inteira; }) && !gs.some(function(g){ return g.minBloco >= inteira; });
    const cabeLongo = gs.map(function(g){ return longo && 2 * g.minBloco >= inteira; });
    const C = gs.map(function(){ const a = []; for(let i = 0; i < I; i++) a.push(0); return a; });
    const nota = function(){
      let f = 0;
      for(let i = 0; i < I; i++){
        let tot = 0, dias = 0, par = false;
        for(let g = 0; g < G; g++){ const v = C[g][i]; tot += m[g] * v; if(v){ dias += m[g]; if(v >= 2 && cabeLongo[g]) par = true; } }
        f += (tot - mt[i]) * (tot - mt[i]);
        if(mt[i] > 0 && tot === 0) f += eh[i] ? 200 : 1000;
        if(eh[i] && mt[i] >= 2 && dias === 1) f += 50;
        // v5 (integração): matéria com 3 blocos ou mais na semana não fica presa a um dia só (a Ana tinha
        // a HB, a matéria mais extensa, só no domingo)
        if(!eh[i] && mt[i] >= 3 && dias === 1) f += 30;
        // fase com texto inteiro de discursiva: cada matéria precisa de uma sessão que caiba o texto (2 blocos
        // seguidos); a discursiva espera essa sessão (projetar), e o resto da semana segue normal
        if(longo && !eh[i] && mt[i] > 0 && !par) f += 40;
      }
      for(let g = 0; g < G; g++){
        let nMat = 0;
        for(let i = 0; i < I; i++){ const v = C[g][i]; if(v >= 3) f += 30 * (v - 2) * m[g]; if(!eh[i] && v) nMat++; }
        if(pdG[g] && nMat > pdG[g]) f += 20 * (nMat - pdG[g]) * m[g];
      }
      return f;
    };
    // gulosa: cada bloco livre recebe o item que mais melhora a nota
    const livre = nn.slice();
    for(let guarda = 0; guarda < 500 && I; guarda++){
      let bg = -1, bi = -1, bn = Infinity;
      for(let g = 0; g < G; g++){ if(!livre[g]) continue; for(let i = 0; i < I; i++){ C[g][i]++; const v = nota(); C[g][i]--; if(v < bn){ bn = v; bg = g; bi = i; } } }
      if(bg < 0) break;
      C[bg][bi]++; livre[bg]--;
    }
    // busca local: trocar um item por outro num grupo; trocar itens entre dois grupos; trocar dois blocos
    // de um grupo por um item só (forma a sessão longa de uma vez)
    const buscaLocal = function(atual){
      for(let it = 0; it < 60; it++){
        let melhorou = false;
        for(let g = 0; g < G; g++) for(let a = 0; a < I; a++){ if(!C[g][a]) continue; for(let b = 0; b < I; b++){
          if(a === b || !C[g][a]) continue;
          C[g][a]--; C[g][b]++; const v = nota();
          if(v < atual){ atual = v; melhorou = true; } else { C[g][a]++; C[g][b]--; }
        } }
        for(let g = 0; g < G; g++) for(let h = g + 1; h < G; h++) for(let a = 0; a < I; a++){ if(!C[g][a]) continue; for(let b = 0; b < I; b++){
          if(a === b || !C[g][a] || !C[h][b]) continue;
          C[g][a]--; C[g][b]++; C[h][b]--; C[h][a]++; const v = nota();
          if(v < atual){ atual = v; melhorou = true; } else { C[g][a]++; C[g][b]--; C[h][b]++; C[h][a]--; }
        } }
        if(!melhorou) for(let g = 0; g < G && !melhorou; g++) for(let a = 0; a < I && !melhorou; a++) for(let c = a; c < I && !melhorou; c++){
          if(!C[g][a] || !C[g][c] || (a === c && C[g][a] < 2)) continue;
          for(let b = 0; b < I && !melhorou; b++){
            if(b === a || b === c) continue;
            C[g][a]--; C[g][c]--; C[g][b] += 2; const v = nota();
            if(v < atual){ atual = v; melhorou = true; } else { C[g][a]++; C[g][c]++; C[g][b] -= 2; }
          }
        }
        if(!melhorou) break;
      }
      return atual;
    };
    // sacudidas determinísticas (busca local iterada): mexe em 2 blocos ao acaso (semente fixa) e procura de
    // novo; fica o melhor desenho. Sai do "ótimo local" sem deixar a semana diferente a cada vez
    let melhor = buscaLocal(nota()), guardado = C.map(function(x){ return x.slice(); }), sem = 12345;
    const rnd = function(k){ sem = (sem * 1103515245 + 12345) % 2147483648; return Math.floor(sem / 2147483648 * k); };
    for(let k = 0; k < 16 && I > 1 && melhor > 0; k++){
      for(let j = 0; j < 2; j++){
        const g = rnd(G), pres = []; for(let i = 0; i < I; i++) if(C[g][i]) pres.push(i);
        if(!pres.length) continue;
        const a = pres[rnd(pres.length)]; let b = rnd(I - 1); if(b >= a) b++;
        C[g][a]--; C[g][b]++;
      }
      const v = buscaLocal(nota());
      if(v < melhor){ melhor = v; guardado = C.map(function(x){ return x.slice(); }); }
      else for(let g = 0; g < G; g++) C[g] = guardado[g].slice();
    }
    gs.forEach(function(g, gi){ itens.forEach(function(s, i){ g.c[s] = guardado[gi][i]; }); });
    gs.nota = melhor;
    return gs;
    }
    // a sequência de cada dia: idiomas, depois as matérias (pela ordem do ciclo); blocos seguidos do mesmo
    // item viram uma sessão só. O curso de idioma (cfg.cursoIdioma[sig]) fica no 1º bloco da semana dele.
    const meio = []; for(let d = 0; d < 7; d++) meio[d] = [];
    const cursoFeito = {};
    ordem.forEach(function(d){
      const g = gs.find(function(x){ return x.dias.indexOf(d) >= 0; }), seq = [];
      ids.forEach(function(s){ for(let i = 0; i < g.c[s]; i++) seq.push(s); });
      mats.forEach(function(m){ for(let i = 0; i < g.c[m.sig]; i++) seq.push(m.sig); });
      const tam = blocos[d];
      seq.forEach(function(s, i){
        const curso = ehId[s] && (cfg.cursoIdioma || {})[s] && !cursoFeito[s];
        if(curso) cursoFeito[s] = true;
        const ult = meio[d][meio[d].length - 1];
        if(ult && ult.sig === s && !curso && !ult.curso) { ult.min += tam[i]; ult.blocos++; return; }
        const x = { sig: s, min: tam[i], blocos: 1 };
        if(ehId[s]){ x.fixo = true; x.idioma = true; }
        if(curso) x.curso = true;
        meio[d].push(x);
      });
    });
    const sem = [];
    for(let d = 0; d < 7; d++) sem.push(cab[d].concat(meio[d], cauda[d]));
    // cfg.arruma (pedido 31) deita as sessões de cada dia nas horas pintadas: a ordem e um acerto de minutos, com o mesmo total no dia
    if(cfg.arruma) cfg.arruma(sem, inteira).forEach(function(l, d){ sem[d] = l; });
    sem.meta = meta; sem.grupos = gs.map(function(g){ return { n: g.n, dias: g.dias, ab: g.ab, c: Object.assign({}, g.c) }; }); sem.blocos = blocos;
    return sem;
  }

  // ── a semana que a pessoa arrumou (14/12/2026) ──
  // cfg.blocosPresos = { semanas: { chave: [{ desde, blocos }] }, dias: { 'aaaa-mm-dd': [blocos] } }; um bloco = { id, d (0 = domingo),
  // sig, ini, dur, fixo, idioma, revisao, parte, curso, quem }, com ini e dur em minutos do dia. cfg.semanaChave diz de que semana se
  // trata (o ciclo 1, a revisão dele...): sem blocos guardados nessa chave, vale a semana montada acima.
  // Os blocos de um dia, na ordem do relógio, viram as sessões que o motor enche: blocos seguidos da mesma matéria são uma sessão
  // só. hs = [[ini, fim], ...] são as horas de verdade dela (dois pedaços se há um intervalo no meio)
  function sessoesDeBlocos(bl, d){
    const out = [];
    bl.filter(function(b){ return d == null || b.d === d; }).sort(function(x, y){ return x.ini - y.ini; }).forEach(function(b){
      const u = out[out.length - 1], fim = b.ini + b.dur;
      if(u && u.sig === b.sig && !!u.curso === !!b.curso && (u.parte || 0) === (b.parte || 0)){
        const h = u.hs[u.hs.length - 1];
        u.min += b.dur; if(u.blocos) u.blocos++;
        if(h[1] === b.ini) h[1] = fim; else u.hs.push([b.ini, fim]);
        return;
      }
      const s = { sig: b.sig, min: b.dur, hs: [[b.ini, fim]] };
      ['fixo', 'idioma', 'revisao', 'parte', 'curso'].forEach(function(k){ if(b[k]) s[k] = b[k]; });
      if(!b.fixo || b.idioma) s.blocos = 1;
      out.push(s);
    });
    return out;
  }
  function semanaModelo(cfg){
    const sem = montaSemana(cfg), bp = cfg.blocosPresos; sem.chave = cfg.semanaChave || null;
    if(!bp) return sem;
    const s0 = cfg.semIni == null ? 1 : cfg.semIni, cursos = cfg.cursoIdioma || {}, dela = {};
    (cfg.materias || []).forEach(function(m){ dela[m.sig] = true; });
    // a aula da semana do curso de idioma: uma por semana, no bloco em que estava; se o curso entrou depois, no 1º bloco do idioma
    const arruma = function(dias, semana){
      const tem = {};
      dias.forEach(function(l){ l.forEach(function(s){ if(s.curso){ if(cursos[s.sig]) tem[s.sig] = true; else delete s.curso; } if(!s.fixo && !dela[s.sig]) s.solta = true; }); });
      if(semana) Object.keys(cursos).forEach(function(c){ for(let i = 0; i < 7 && !tem[c]; i++){ const x = dias[(s0 + i) % 7].find(function(s){ return s.sig === c; }); if(x) tem[c] = x.curso = true; } });
      return dias;
    };
    const versoes = ((bp.semanas || {})[sem.chave] || []).map(function(v){ return { desde: v.desde, dias: arruma([0, 1, 2, 3, 4, 5, 6].map(function(d){ return sessoesDeBlocos(v.blocos, d); }), true) }; });
    const dias = bp.dias || {}, doDia = {};
    if(versoes.length) versoes[versoes.length - 1].dias.forEach(function(l, d){ sem[d] = l; });
    if(versoes.length || Object.keys(dias).length) sem.doDia = function(k){
      if(dias[k]) return doDia[k] || (doDia[k] = arruma([sessoesDeBlocos(dias[k])])[0]);
      const d = D(k).getDay(), v = versoes.filter(function(x){ return x.desde <= k; }).slice(-1)[0];
      return v ? v.dias[d] : sem[d];
    };
    return sem;
  }

  // ── projetar: encaixar as filas nos dias, a partir de "desde" ──
  // opt.feitas = { idTarefa: true } (já cumpridas); opt.parcial = { idTarefa: minutosFeitos }.
  // opt.mats = matérias principais do ciclo: a projeção termina quando elas acabam, e o tempo de
  // uma matéria que acabou vai para a do ciclo com mais trabalho pela frente (nada fica ocioso).
  // opt.bloqueios = { 'aaaa-mm-dd': ['HB'] | ['*'] }: "não deu" naquela sessão; a fila espera.
  // opt.eventos = { 'aaaa-mm-dd': {sig, txt} }: o dia inteiro vai para o evento (ex.: simulado).
  // opt.fator < 1: projeção no ritmo real (a pessoa cumpre, em média, essa fração do tempo).
  // opt.extras = { 'aaaa-mm-dd': [{ sig, min }] }: estudou a mais (até num feriado). O tempo extra
  // consome a fila daquela matéria, então o plano ENCURTA, do mesmo jeito que o "não deu" alonga.
  // a marca da pessoa na sessão: s.mk = a marca; s.feito, s.naoDeu e s.emParte (minutos) são o que as telas leem
  function poeMarca(s, mk){
    const m = (mk || {})[s.ch];
    s.mk = m && m.e ? m : null; s.feito = !!(m && m.e === 'f'); s.naoDeu = !!(m && m.e === 'n'); s.emParte = m && m.e === 'p' ? m.min : null; s.auto = !!(m && m.e && m.auto);
    s.passos = (m && m.ps) || [];
    return s;
  }
  // as horas de várias sessões numa lista só, sem emendas (o simulado ocupa o dia inteiro)
  function juntaHs(l){
    const out = [];
    [].concat.apply([], l.map(function(s){ return s.hs; })).sort(function(x, y){ return x[0] - y[0]; }).forEach(function(h){ const u = out[out.length - 1]; if(u && u[1] >= h[0]) u[1] = Math.max(u[1], h[1]); else out.push(h.slice()); });
    return out;
  }
  // as tarefas de uma sessão até os minutos que foram feitos, na ordem
  function cortaItens(its, min){
    const out = []; let resta = min;
    its.forEach(function(i){
      if(!i.min){ if(resta > 0) out.push(Object.assign({}, i)); return; }
      if(resta <= 0) return;
      const u = Math.min(i.min, resta); resta -= u;
      out.push(u === i.min ? Object.assign({}, i) : Object.assign({}, i, { min: u, ate: i.de + u, fim: false }));
    });
    return out;
  }
  const COTA = { leitura: 1, questoes: 1, itens: 1, topico: 1, diag: 1 };
  // v7: opt.adiantadas = { 'aaaa-mm-dd': ['idTarefa', ...] }: a pessoa fez antes do dia. A tarefa (ou o resto dela)
  // sai da fila naquele dia, inteira, e tudo o que vem depois anda para a frente; não volta a aparecer.
  // opt.sessoesFeitas = { idTarefa: n }: quantas sessões de uma revisão de bloco já passaram (plano que mudou no meio)
  // opt.parcialFr = { idTarefa: 0..1 }: o quanto da tarefa já foi feito, em fração (vale mesmo que o tempo dela mude);
  // opt.corte = 'aaaa-mm-dd': para depois desse dia, mesmo com fila (o trecho do plano antes de uma mudança)
  // opt.marcas = { 'aaaa-mm-dd': { chave: { e, min, sig, de, it } } }: o que a pessoa marcou nos dias que ainda não fecharam.
  //   A chave é a da sessão (a sigla do horário; repetida no dia, "HB#2"), "x|id" = estudou a mais, "a|tarefa" = adiantou.
  //   e: 'f' feito, 'p' em parte (min), 'n' não deu, 'x' a mais, 'a' adiantado. A sessão marcada fica com as tarefas que
  //   tinha quando foi marcada (it), e cada uma desconta da fila o quanto foi feito, em fração da tarefa
  function projetar(cfg, filas, semana, desde, opt){
    opt = opt || {};
    const feitas = Object.assign({}, opt.feitas || {}), parcial = opt.parcial || {}, sesF = opt.sessoesFeitas || {}, parFr = opt.parcialFr || {};
    const jaFeito = function(t){ return parFr[t.id] != null ? Math.min(t.sessoes ? Infinity : Math.max(0, t.min - 1), Math.round(parFr[t.id] * t.min)) : parcial[t.id] || 0; };
    const restam = {};
    Object.keys(filas).forEach(function(s){
      restam[s] = filas[s].filter(function(t){ return !feitas[t.id]; }).map(function(t){ const ja = jaFeito(t); return { t: t, falta: t.min > 0 ? Math.max(1, t.min - ja) : 0, feito: ja, feitoS: sesF[t.id] || 0 }; });
    });
    const principais = opt.mats || Object.keys(restam);
    const sobra = function(s){ return (restam[s] || []).reduce(function(a, x){ return a + x.falta; }, 0); };
    const acabouMat = function(s){ return !(restam[s] || []).some(function(x){ return x.t.min > 0 && x.falta > 0; }); };
    // opt.ateUma ("Em sequência"): as matérias da vez; quando uma delas acaba, o trecho acaba (entra a próxima da fila). Se
    // falta a outra da vez uma semana ou menos, o trecho espera por ela: as duas que acabam quase juntas não fazem uma etapa
    // de um dia só
    const naSemana = {}; if(opt.ateUma) semana.forEach(function(dd){ dd.forEach(function(x){ naSemana[x.sig] = (naSemana[x.sig] || 0) + x.min; }); });
    const quase = function(s){ return !acabouMat(s) && sobra(s) <= (naSemana[s] || 0); };
    const vazio = function(){ return principais.every(acabouMat) || !!opt.ateUma && opt.ateUma.some(acabouMat) && !opt.ateUma.some(quase); };
    const maxSes = function(sig){ let m = 0; semana.forEach(function(dd){ dd.forEach(function(sl){ if(sl.sig === sig){ const c = opt.fator ? Math.round(sl.min * opt.fator / 5) * 5 : sl.min; if(c > m) m = c; } }); }); return m; };
    const dias = [], quando = {};
    let d = D(desde), guarda = 0;
    // desconta da fila o que já foi feito de uma tarefa (fr = fração dela); devolve a tarefa como está na fila, se está
    const desconta = function(id, fr, sessao, tudo, k){
      const s = Object.keys(restam).find(function(q){ return restam[q].some(function(x){ return x.t.id === id; }); });
      if(!s) return null;
      const i = restam[s].findIndex(function(x){ return x.t.id === id; }), x = restam[s][i], usa = Math.round(fr * x.t.min);
      x.feito += usa; x.falta = Math.max(0, x.falta - usa); if(sessao) x.feitoS = (x.feitoS || 0) + 1;
      marca(x.t, k);
      if(tudo || x.t.min === 0 || (x.t.sessoes ? x.feitoS >= x.t.sessoes : x.falta < 2)){ feitas[id] = true; restam[s].splice(i, 1); }
      return x.t;
    };
    const limite = opt.ate ? D(opt.ate) : null, corte = opt.corte ? D(opt.corte) : null;
    // o plano vai até a última tarefa, por mais longo que seja (quem tem poucas horas passa de 6 anos por ciclo). Só para antes
    // se uma matéria não tem sessão em nenhum dia da semana e nada mais anda
    let falta0 = Infinity, parado = 0;
    while(guarda < 20000){
      guarda++;
      if(limite && d > limite) break;
      if(corte && d > corte) break;
      if(!limite && vazio()) break;
      if(!limite && guarda % 50 === 0){ const f = principais.reduce(function(t, s){ return t + sobra(s); }, 0); parado = f < falta0 ? 0 : parado + 1; falta0 = f; if(parado >= 16) break; }
      const k = iso(d), fg = folga(cfg, d), modelo = (semana.doDia ? semana.doDia(k) : semana[d.getDay()]) || [];
      const dia = { data: k, dow: d.getDay(), folga: fg, sessoes: [] };
      const bloq = (opt.bloqueios || {})[k] || [], ev = (opt.eventos || {})[k];
      const extras = (opt.extras || {})[k] || [], parte = (opt.emParte || {})[k] || {};
      const mk = (opt.marcas || {})[k] || {}, nCh = {};
      const temCh = {}, chave = function(sig){ nCh[sig] = (nCh[sig] || 0) + 1; const c = sig + (nCh[sig] > 1 ? '#' + nCh[sig] : ''); temCh[c] = true; return c; };
      if(fg && fg.tipo !== 'pausa' && cfg.fcFolga && modelo.length){
        // v4 (ponto 9): em data sua e em feriado o estudo sai, mas a revisão dos flashcards fica (sem cards
        // novos): os cards de um dia pulado se somam aos do dia seguinte
        dia.sessoes.push(poeMarca({ sig: 'FC', min: cfg.fcFolga, fixo: true, soRevisao: true, ch: chave('FC'), itens: [] }, mk));
      }
      // v5: o dia da prova (ev.sempre) aparece mesmo num dia sem estudo na grade (a prova do CACD cai no domingo)
      if(!fg && ev && (modelo.length || ev.sempre)){
        const se = poeMarca({ sig: ev.sig, min: modelo.reduce(function(a, s){ return a + s.min; }, 0), fixo: true, evento: true, ch: chave(ev.sig), itens: [] }, mk);
        if(modelo.length && modelo.every(function(s){ return s.hs; })) se.hs = juntaHs(modelo);
        dia.evento = ev; dia.sessoes.push(se);
      } else if(!fg) modelo.forEach(function(sl){
        const cap = opt.fator ? Math.max(0, Math.round(sl.min * opt.fator / 5) * 5) : sl.min;
        const ses = { sig: sl.sig, min: sl.min, fixo: !!sl.fixo, idioma: !!sl.idioma, revisao: !!sl.revisao, ch: chave(sl.sig), itens: [] };
        if(sl.parte === 2) ses.parte = 2;          // os flashcards do fim do dia
        if(sl.hs) ses.hs = sl.hs;                  // a pessoa pôs o bloco nesta hora
        const m = mk[ses.ch];
        poeMarca(ses, mk);
        if(m && (m.e === 'n' || ((m.e === 'f' || m.e === 'p') && (m.it || []).length))){
          if(sl.curso) ses.curso = true;
          if(sl.blocos) ses.blocos = sl.blocos;
          if(m.sig) ses.sig = m.sig;
          if(m.de) ses.de = m.de;
          if(m.min0) ses.min = m.min0;
          if(m.e === 'n') ses.plano = (m.it || []).slice();
          else {
            ses.plano = m.it.slice();
            cortaItens(m.it, m.e === 'p' ? m.min : Infinity).forEach(function(i){ const t2 = desconta(i.t.id, i.min / (i.t.min || 1), i.t.sessoes && i.parte, false, k); ses.itens.push(Object.assign({}, i, { t: t2 || i.t })); });
          }
          dia.sessoes.push(ses); return;
        }
        if(bloq.indexOf(sl.sig) >= 0 || bloq.indexOf('*') >= 0){ ses.naoDeu = true; dia.sessoes.push(ses); return; }
        // v5: o 1º bloco da semana do idioma com curso é a aula da semana do curso (não consome a fila)
        if(sl.curso){ ses.curso = true; ses.blocos = sl.blocos; dia.sessoes.push(ses); return; }
        if(sl.blocos) ses.blocos = sl.blocos;
        // feito em parte (decisão 3 do retorno 3): conta exatamente o que foi feito; o resto fica na fila
        let capP = cap;
        if(m && m.e === 'p') capP = Math.min(cap, m.min);
        if(parte[sl.sig] != null){ ses.emParte = parte[sl.sig]; capP = Math.min(cap, parte[sl.sig]); }
        // (sl.solta: um bloco de uma matéria que não é desta fase, guardado de antes de o plano mudar)
        if(!sl.fixo && (principais.indexOf(sl.sig) >= 0 || sl.solta) && !sobra(sl.sig)){
          const outra = principais.filter(function(s){ return sobra(s) > 0; }).sort(function(a, b){ return sobra(b) - sobra(a); })[0];
          if(outra){ ses.de = sl.sig; ses.sig = outra; }
        }
        let r = encher(ses, restam[ses.sig], capP, false, k);
        if(r.esperou && !ses.itens.length && !sl.fixo){
          // a tarefa da vez é uma discursiva que espera a sessão longa e não há nada para adiantar:
          // o tempo vai para outra matéria do ciclo; se nenhuma puder usar, vira revisão daquela
          // matéria (a discursiva nunca é cortada: na prova ela é feita de uma vez)
          const espera = restam[ses.sig][0].t;
          const outra = principais.filter(function(s){ return s !== ses.sig && podeUsar(s, cap); }).sort(function(a, b){ return sobra(b) - sobra(a); })[0];
          if(outra){ ses.de = ses.de || ses.sig; ses.sig = outra; r = encher(ses, restam[outra], cap, false, k); }
          if(!ses.itens.length){ ses.espera = espera; ses.revisaoLivre = true; }
        }
        const livre = r.livre;
        if(livre > 0 && !sl.fixo) ses.sobra = livre;
        dia.sessoes.push(ses);
      });
      ((opt.adiantadas || {})[k] || []).forEach(function(id){
        const s = Object.keys(restam).find(function(q){ return restam[q].some(function(x){ return x.t.id === id; }); });
        if(!s) return;
        const i = restam[s].findIndex(function(x){ return x.t.id === id; }), x = restam[s][i], min = x.falta;
        let ses = dia.sessoes.find(function(y){ return y.adiantou && y.sig === s; });
        if(!ses){ ses = { sig: s, min: 0, extra: true, adiantou: true, desc: '', itens: [] }; dia.sessoes.push(ses); }
        ses.itens.push({ t: x.t, min: min, de: x.feito, ate: x.t.min, fim: true, adiantou: true });
        ses.min += min; marca(x.t, k); feitas[id] = true; restam[s].splice(i, 1);
      });
      // feita num horário que saiu do dia depois (a pessoa mudou a semana hoje mesmo): o que foi feito continua contando
      Object.keys(mk).filter(function(c){ const m = mk[c]; return c[1] !== '|' && !temCh[c] && (m.e === 'f' || m.e === 'p') && (m.it || []).length; }).sort().forEach(function(c){
        const m = mk[c], ses = poeMarca({ sig: m.sig || c.split('#')[0], min: m.min0 || m.min, ch: c, itens: [], plano: m.it.slice() }, mk);
        cortaItens(m.it, m.e === 'p' ? m.min : Infinity).forEach(function(i){ const t2 = desconta(i.t.id, i.min / (i.t.min || 1), i.t.sessoes && i.parte, false, k); ses.itens.push(Object.assign({}, i, { t: t2 || i.t })); });
        dia.sessoes.push(ses);
      });
      Object.keys(mk).filter(function(c){ return c.slice(0, 2) === 'x|'; }).sort().forEach(function(c){
        const m = mk[c], ses = { sig: m.sig, min: m.min, extra: true, desc: m.desc || '', ch: c, itens: [] };
        (m.it || []).forEach(function(i){ const t2 = desconta(i.t.id, i.min / (i.t.min || 1), i.t.sessoes && i.parte, false, k); ses.itens.push(Object.assign({}, i, { t: t2 || i.t })); });
        dia.sessoes.push(ses);
      });
      Object.keys(mk).filter(function(c){ return c.slice(0, 2) === 'a|'; }).sort().forEach(function(c){
        const m = mk[c], id = c.slice(2), s = Object.keys(restam).find(function(q){ return restam[q].some(function(x){ return x.t.id === id; }); });
        const x = s ? restam[s].find(function(y){ return y.t.id === id; }) : null, g = (m.it || [])[0];
        if(!x && (!g || feitas[id])) return;
        const it = x ? { t: x.t, min: x.falta, de: x.feito, ate: x.t.min, fim: true, adiantou: true } : Object.assign({}, g, { adiantou: true });
        let ses = dia.sessoes.find(function(y){ return y.adiantou && y.sig === it.t.sig; });
        if(!ses){ ses = { sig: it.t.sig, min: 0, extra: true, adiantou: true, desc: '', ch: 'a|' + it.t.sig, itens: [] }; dia.sessoes.push(ses); }
        ses.itens.push(it); ses.min += it.min; desconta(id, 0, false, true, k); feitas[id] = true;
      });
      // o estudo a mais vem por último: ele pega o que sobrou da fila depois do que a pessoa já marcou e adiantou hoje
      extras.forEach(function(x){
        const ses = { sig: x.sig, min: x.min, extra: true, desc: x.desc || '', itens: [] };
        if(restam[x.sig]) encher(ses, restam[x.sig], x.min, false, k);
        dia.sessoes.push(ses);
      });
      dias.push(dia);
      d = soma(d, 1);
    }
    function marca(t, k){ const w = quando[t.id] = quando[t.id] || { ini: k, fim: k }; w.fim = k; }
    // uma unidade por vez (reunião de 14/12): a seguinte só começa quando a anterior acaba, com o brainstorm e o texto dela.
    // O que forma um grupo: a unidade, o capítulo, a discursiva de Português ou o tema
    function grupo(t){ return t.un ? 'u' + t.un : t.cap != null ? 'c' + t.cap : t.tipo === 'redacao' ? 'r' + t.cod : 'm' + (t.mod || '') + '|' + (t.macro || ''); }
    // a tarefa que adianta quando a primeira da fila não cabe no tempo: a próxima que se divide, do mesmo grupo (na revisão do
    // ciclo e na geral, de qualquer tema: ali tudo já foi estudado). A revisão do fim do bloco (t.sessoes) fecha a busca: ela
    // ocupa dias inteiros, na vez dela, e nada passa à frente
    function aFrente(q){
      const g = q[0].t.revisao ? null : grupo(q[0].t), j = q.findIndex(function(y, i){ return i > 0 && (y.t.sessoes || g && grupo(y.t) !== g || y.t.divide && y.t.min > 0); });
      return j > 0 && !q[j].t.sessoes && !(g && grupo(q[j].t) !== g) ? j : -1;
    }
    function podeUsar(s, cap){
      const q = restam[s] || [];
      if(!sobra(s) || !q.length) return false;
      return q[0].t.divide || q[0].falta <= cap || aFrente(q) > 0;
    }
    function encher(ses, q, cap, forca, k){   // forca = dividir até o que não se divide (reservado; hoje não usado)
      let livre = cap, esperou = false;
      while(q && q.length && livre > 0){
        const x = q[0];
        if(x.t.min === 0){ marca(x.t, k); ses.itens.push({ t: x.t, min: 0 }); feitas[x.t.id] = true; q.shift(); continue; }
        if(!x.t.divide && x.falta > livre && !forca){
          // não cabe no que sobrou: espera a próxima sessão (ou, se a semana tem sessão longa, a sessão longa); enquanto isso,
          // outra tarefa da mesma unidade usa o tempo. O texto que não cabe em nenhuma sessão da semana, ou que já foi
          // começado, se divide
          const fresca = livre >= cap, corta = x.feito > 0 || maxSes(ses.sig) < x.falta;
          if(!corta || livre < Math.min(20, cap)){
            const j = livre >= 10 ? aFrente(q) : -1;
            if(j > 0){
              const y = q[j], u2 = Math.min(livre, y.falta);
              ses.itens.push({ t: y.t, min: u2, de: y.feito, ate: y.feito + u2, fim: y.feito + u2 >= y.t.min, adiantada: true });
              y.feito += u2; y.falta -= u2; livre -= u2; marca(y.t, k);
              if(y.falta <= 0){ feitas[y.t.id] = true; q.splice(j, 1); }
              continue;
            }
            if(fresca) esperou = true;
            break;
          }
        }
        // v4: a revisão do fim do bloco ocupa SESSÕES inteiras da matéria (t.sessoes = 1 a 3 "dias" da regra
        // R21), cada uma do tamanho que a sessão tiver; só começa numa sessão nova (o resto de uma sessão
        // em que outra tarefa terminou fica de folga)
        if(x.t.sessoes){
          if(livre < cap) break;
          x.feitoS = (x.feitoS || 0) + 1;
          const fimRB = x.feitoS >= x.t.sessoes;
          ses.itens.push({ t: x.t, min: livre, de: x.feito, ate: x.feito + livre, fim: fimRB, parte: x.feitoS });
          x.feito += livre; livre = 0; marca(x.t, k);
          if(fimRB){ x.falta = 0; feitas[x.t.id] = true; q.shift(); } else x.falta = Math.max(1, x.t.min - x.feito);
          break;
        }
        // sem migalhas: não começa tarefa nova com menos de 10 min sobrando, e não deixa resto
        // menor que 10 min para a próxima sessão (para antes, e o resto vira um pedaço de verdade)
        if(x.feito === 0 && livre < 10 && livre < x.falta) break;
        // v3, arredondar para cima: leitura e listas que não cabem numa sessão se dividem em partes
        // IGUAIS por sessão (60 parágrafos, 6 h, sessões de 2 h 30 = 2,4 sessões = 3 sessões de 2 h).
        // O que sobra da sessão é folga (cabe um imprevisto; se render, a pessoa adianta).
        // A parte de cada sessão é medida pelo tamanho DELA (sessões de 55 min e de 2 h 10 na mesma semana).
        const emCota = !opt.semFolga && x.t.divide && COTA[x.t.tipo] && (x.parte || x.falta > livre);
        let cota = Infinity;
        if(emCota){ const n = Math.ceil(x.falta / Math.max(30, cap)); cota = Math.max(10, Math.ceil(x.falta / n / 5) * 5); }
        let usa = Math.min(livre, x.falta, cota);
        if(x.falta > usa && x.falta - usa < 10) usa = x.falta - 10;
        if(usa < 5 && usa < x.falta) break;
        ses.itens.push({ t: x.t, min: usa, de: x.feito, ate: x.feito + usa, fim: x.feito + usa >= x.t.min, dividida: forca && !x.t.divide, parte: emCota ? x.parte = (x.parte || 0) + 1 : null });
        x.feito += usa; x.falta -= usa; livre -= usa; marca(x.t, k);
        if(x.falta <= 0){ feitas[x.t.id] = true; q.shift(); }
        if(emCota && x.falta > 0){ if(livre > 0) ses.folga = livre; break; }   // terminou a tarefa: a sessão segue com a próxima
      }
      return { livre: livre, esperou: esperou };
    }
    // "dia X de N": N = quantas partes a tarefa teve de fato
    const nPartes = {};
    dias.forEach(function(d){ d.sessoes.forEach(function(s){ s.itens.forEach(function(i){ if(i.parte) nPartes[i.t.id] = Math.max(nPartes[i.t.id] || 0, i.parte); }); }); });
    dias.forEach(function(d){ d.sessoes.forEach(function(s){ s.itens.forEach(function(i){ if(i.parte) i.partes = nPartes[i.t.id]; }); }); });
    const parcialFim = {};
    const frFim = {}, sesFim = {}, naFila = {};
    // a tarefa pela metade que não está nesta fila (a de estudo, durante a revisão do ciclo) continua pela metade
    Object.keys(filas).forEach(function(s){ if(Array.isArray(filas[s])) filas[s].forEach(function(t){ naFila[t.id] = true; }); });
    Object.keys(parFr).forEach(function(id){ if(!naFila[id] && !feitas[id]) frFim[id] = parFr[id]; });
    Object.keys(sesF).forEach(function(id){ if(!naFila[id] && !feitas[id]) sesFim[id] = sesF[id]; });
    Object.keys(restam).forEach(function(s){ restam[s].forEach(function(x){
      if(x.feito > 0){ parcialFim[x.t.id] = x.feito; frFim[x.t.id] = x.feito / (x.t.min || 1); }
      if(x.feitoS > 0) sesFim[x.t.id] = x.feitoS;
    }); });
    return { parcialFr: frFim, sessoesFeitas: sesFim, dias: dias, quando: quando, fim: dias.length ? dias[dias.length - 1].data : desde, feitas: feitas, parcial: parcialFim, proximo: iso(d) };
  }

  // Leitura dividida vira "parágrafos X a Y": converte minutos feitos em parágrafos.
  // v5: posicaoLeitura dá as posições (1 = o primeiro parágrafo da unidade, na ordem de leitura); quem
  // escreve o texto é rot(i0, i1, tot), que troca a posição pelo § que o aluno vê na unidade (as citações
  // e os quadros não têm número). Sem rot, fica o texto antigo, por posição.
  function posicaoLeitura(item, r){
    const p0 = item.t.p0 || 1, tot = item.t.parTot || item.t.par, n = item.t.par;
    // v7: pela fração da tarefa (minutos feitos / minutos da tarefa), e não pelo ritmo: vale também quando a duração
    // do ciclo, escolhida pela pessoa, muda o tempo de cada tarefa
    const tm = item.t.min || 1;
    const pi = Math.min(n, Math.floor(item.de / tm * n + 1e-6) + 1);
    const pf = item.ate >= tm ? n : Math.max(pi, Math.min(n, Math.floor(item.ate / tm * n + 1e-6)));
    return { i0: p0 + pi - 1, i1: p0 + pf - 1, tot: tot };
  }
  function trechoLeitura(item, r, rot){
    if(item.t.tipo !== 'leitura') return '';
    const x = posicaoLeitura(item, r);
    if(rot) return rot(x.i0, x.i1, x.tot);
    return x.i0 === 1 && x.i1 >= x.tot ? 'a unidade inteira (' + x.tot + ' parágrafos)' : 'parágrafos ' + x.i0 + ' a ' + x.i1 + ' de ' + x.tot;
  }

  const API = { D: D, iso: iso, soma: soma, DIAS: DIAS, pascoa: pascoa, feriados: feriados, feriado: feriado, folga: folga,
    minLeitura: minLeitura, jeitoDe: jeitoDe, minItens: minItens, filaFalcon: filaFalcon, filaIdioma: filaIdioma,
    PROVAS: PROVAS, ULT10: ULT10, ULT5: ULT5, COEF: COEF, lerMacro: lerMacro, densidades: densidades, volumes: volumes, pesosMacro: pesosMacro,
    filaMateria: filaMateria, filaEstrutura: filaEstrutura, filaRevisao: filaRevisao, filaRetaFinal: filaRetaFinal, filaDiag: filaDiag, discPendentes: discPendentes, itensDe: itensDe,
    semanaModelo: semanaModelo, sessoesDeBlocos: sessoesDeBlocos, blocosDia: blocosDia, restoMaior: restoMaior, AULA_MEDIA_MIN: AULA_MEDIA_MIN, escalaIdiomas: escalaIdiomas, maiorJejum: maiorJejum, projetar: projetar, poeMarca: poeMarca, cortaItens: cortaItens, trechoLeitura: trechoLeitura, posicaoLeitura: posicaoLeitura };
  if(typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.PlanoMotor = API;
})(typeof window !== 'undefined' ? window : this);
