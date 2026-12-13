/* Falcon · Plano de estudos · os dados (12/12/2026, etapa 2). Traduz o catálogo da plataforma (aluno.plano_catalogo,
   SQL 223 e 224) para o formato que o cálculo e as telas leem (window.PlanoDados.*). Nada aqui é de exemplo: unidade,
   parágrafo, aula, item, discursiva, capa e professor vêm do banco. Quem chama é plano-telas.js, antes de base.js. */
(function(){
  'use strict';
  const D = window.PlanoDados = {};
  const IDIOMA = { ING: 1, ESP: 1, FRA: 1 };
  const mediana = function(l){ const v = l.slice().sort(function(x, y){ return x - y; }), n = v.length; return n ? Math.round(n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2) : 0; };

  // a ordem do curso: as unidades prontas na ordem da plataforma e cada prevista no lugar que a ementa dá a ela. onde(u): a
  // posição do capítulo na matéria (sem ela, tudo é um capítulo só)
  D.naOrdem = function(prontas, previstas, onde){
    const pos = onde || function(){ return 0; }, out = [], p = previstas.map(function(x){ return { x: x, c: pos(x) }; }).sort(function(a, b){ return a.c - b.c || a.x.ordem - b.x.ordem; }); let i = 0;
    prontas.forEach(function(u){ const c = pos(u); while(i < p.length && (p[i].c < c || (p[i].c === c && u.ordem != null && p[i].x.ordem < u.ordem))) out.push(p[i++].x); out.push(u); });
    return out.concat(p.slice(i).map(function(y){ return y.x; }));
  };

  // ctx (do app): materias = { id da matéria: { titulo, capa, prof, foto, desc } }; unidade(id) = { href, capa } ou null
  D.prepara = function(cat, ctx){
    const cfg = cat.config || {}, mats = (ctx && ctx.materias) || {};
    D.catalogo = cat; D.ctx = ctx || {};
    D.SIG_ID = {}; D.MACRO_SIG = {};
    (cat.materias || []).forEach(function(m){ D.SIG_ID[m.sig] = m.id; if(!IDIOMA[m.sig]) D.MACRO_SIG[+m.raiz] = m.sig; });

    // ── os temas do edital (nível 1) e os subtópicos ──
    // o edital termina alguns títulos com ponto final ("Povo."); numa frase do plano ele sobra. "etc." fica
    const semPonto = function(t){ return String(t == null ? '' : t).replace(/([a-zà-ú]{4,}|\))\s*\.\s*$/, '$1'); };
    const temas = (cat.temas || []).filter(function(t){ return D.MACRO_SIG[t.raiz]; }).map(function(t){ return Object.assign({}, t, { t: semPonto(t.t) }); });
    D.MACRO_RAW = temas.map(function(t){ return [t.raiz, t.c, String(t.t).replace(/\|/g, '/'), t.nsub, t.itens, Object.keys(t.anos || {}).sort().map(function(a){ return a + ':' + t.anos[a]; }).join(',')].join('|'); });
    D.EDITAL = {}; temas.forEach(function(t){ (D.EDITAL[t.sig] = D.EDITAL[t.sig] || []).push({ c: t.c, n: t.nsub, t: t.t }); });
    D.EDITAL_SUB = {}; Object.keys(cat.subtopicos || {}).forEach(function(c){ D.EDITAL_SUB[c] = semPonto(cat.subtopicos[c]); });
    D.CE_ANO = {}; Object.keys(cat.ce_ano || {}).forEach(function(s){ D.CE_ANO[s] = cat.ce_ano[s]; });
    // as discursivas de prova que entram além das que já estão nas unidades: só nas matérias que a equipe escolheu
    // (conteudo.plano_config, equacao.discursivas_todas). Como na maquete aprovada: DIP, Português e os idiomas
    const todas = (cfg.equacao || {}).discursivas_todas || ['DIP', 'LP', 'ING', 'ESP', 'FRA'];
    D.DISC = {}; Object.keys(cat.disc || {}).forEach(function(s){ if(todas.indexOf(s) >= 0) D.DISC[s] = cat.disc[s].map(function(x){ return x[0]; }); });
    ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP', 'ING', 'ESP', 'FRA'].forEach(function(s){ D.CE_ANO[s] = D.CE_ANO[s] || {}; D.DISC[s] = D.DISC[s] || []; });

    // ── as unidades com texto ou aula ──
    D.UNIDADES = {}; D.UNID_MACRO = {}; D.AULAS_UN = {}; D.EXTRAS = {}; D.CAPA_UN = {}; D.UN_ID = {};
    const numDe = {};   // id da unidade > número que o plano usa (dentro da matéria)
    Object.keys(cat.unidades || {}).forEach(function(s){
      const usados = {};
      D.UNID_MACRO[s] = {};
      D.UNIDADES[s] = cat.unidades[s].map(function(u){
        let n = String(u.n || '').trim() || '?'; if(usados[n]){ let k = 2; while(usados[n + '.' + k]) k++; n = n + '.' + k; } usados[n] = 1;
        const ch = s + ' ' + n, app = D.ctx.unidade ? D.ctx.unidade(u.id) : null;
        numDe[u.id] = n; D.UN_ID[ch] = u.id;
        if(u.tema) D.UNID_MACRO[s][n] = u.tema;
        if(u.extra) D.EXTRAS[s + ':' + n] = 'extra';
        if(app && app.capa) D.CAPA_UN[ch] = app.capa;
        // numeração repetida ou trocada na unidade: o § calculado não bateria com o escrito; a tarefa fala do texto
        // ("a primeira metade do texto"), como nas unidades sem §, até a equipe corrigir o número
        const semRot = !u.par_num || u.num_irregular;
        D.AULAS_UN[ch] = { id: u.id, url: u.pub && app ? app.href : null, aulas: (u.aulas || []).map(function(x){ return [x[0] || '', x[1] || '', x[2]]; }), it: u.itens || [0, 0, 0, 0],
          semPar: semRot ? [] : u.sem_num || [], parRot: semRot ? 0 : u.par_num };
        return { id: u.id, n: n, t: u.t, mod: u.mod, pub: u.pub ? 1 : 0, par: u.par, q: u.q, it: u.it, pr: u.pr, 'in': u['in'], disc: u.disc || [], dIn: u.disc_ined || 0, v: u.v || [],
          cap: u.cap != null ? u.cap : null, pv: u.pv || null, ordem: u.ordem != null ? u.ordem : null };   // pv e ordem: a linha dela na ementa
      });
    });

    // ── as unidades que ainda vão sair (a ementa, conteudo.plano_previstas) ──
    // Cada uma entra no capítulo, no tema e na ordem dela, com o tamanho previsto, e sai sozinha quando a unidade de verdade
    // ganha texto ou aula. O que a ementa não diz se mede nas unidades prontas da mesma matéria:
    //   parágrafos: o § da ementa conta só os numerados; nas prontas, citações e trechos sem número também levam tempo;
    //   questões: a mediana das prontas; aulas: só na matéria em que 4 de cada 5 unidades publicadas já têm a delas.
    // Sem tema do edital (a ementa de História Mundial): cada uma na sua era (o módulo), em PE.hmPrevistas.
    const anos = {}; (cat.temas || []).forEach(function(t){ Object.keys(t.anos || {}).forEach(function(a){ anos[a] = 1; }); });
    const provas = Object.keys(anos).sort(), noTema = function(t, l){ return l.reduce(function(s, a){ return s + ((t.anos || {})[a] || 0); }, 0); };
    D.PREVISTAS = []; D.HM_EMENTA = []; D.PREV_UN = {}; D.MEDIDA = {};
    Object.keys(cat.unidades || {}).forEach(function(s){
      const us = cat.unidades[s], num = us.filter(function(u){ return u.par_num > 0; }), pub = us.filter(function(u){ return u.pub; });
      const aulas = pub.map(function(u){ return (u.v || []).reduce(function(t, x){ return x < -1 ? t - x : t; }, 0) / 60; }).filter(Boolean), soma = function(k){ return num.reduce(function(t, u){ return t + u[k]; }, 0); };
      D.MEDIDA[s] = { fator: num.length ? soma('par') / soma('par_num') : 1, par: mediana(us.map(function(u){ return u.par; }).filter(Boolean)), it: mediana(us.map(function(u){ return u.it; }).filter(Boolean)),
        aulas: pub.length > 2 && aulas.length / pub.length >= 0.8 ? mediana(aulas) : 0 };
    });
    const doTema = {};                                // as previstas de cada tema, para dividir entre elas os itens de prova que as prontas não têm
    const ocupado = {}; Object.keys(D.UNIDADES).forEach(function(s){ ocupado[s] = {}; D.UNIDADES[s].forEach(function(u){ ocupado[s][u.n] = 1; }); });
    const prev = (cat.previstas || []).slice(), livre = function(s){ const o = ocupado[s] = ocupado[s] || {}; let k = 1; while(o[String(k).padStart(2, '0')]) k++; return String(k).padStart(2, '0'); };
    // o número que outra unidade já tomou (a ordem de publicação não é a da ementa): a prevista fica com o que sobrou
    const semN = prev.filter(function(p){ const o = ocupado[p.sig] = ocupado[p.sig] || {}; if(!p.n || o[p.n]) return true; o[p.n] = 1; return false; }), novoN = new Map();
    semN.forEach(function(p){ const n = livre(p.sig); ocupado[p.sig][n] = 1; novoN.set(p, n); });
    prev.forEach(function(p, i){
      const m = D.MEDIDA[p.sig] || { fator: 1, par: 0, it: 0, aulas: 0 }, id = 'pv-' + (p.id != null ? p.id : 'u' + (p.unidade || i)), n = novoN.get(p) || p.n;
      const base = { id: id, pv: p.id != null ? p.id : null, sig: p.sig, n: n, t: p.t, quando: p.quando || '', mod: p.mod || null, cap: p.cap != null ? p.cap : null, ordem: p.ordem != null ? p.ordem : 1e6 };
      if(p.sig === 'HM' && p.mod && !p.tema){ D.HM_EMENTA.push(Object.assign(base, { ementa: 'U' + p.n, era: p.mod, hmEmenta: true, macro: null, it: p.it || 0, q: p.it ? Math.ceil(p.it / 4) : 0, par: p.par || null, parFixo: p.par || null })); return; }
      if(!p.tema) return;
      const par = p.par ? Math.round(p.par * m.fator) : m.par || 60, it = p.it != null ? p.it : m.it, aulas = p.aulas_min != null ? p.aulas_min : m.aulas;
      const x = Object.assign(base, { macro: p.tema, par: par, parEmenta: p.par || null, it: it, q: it ? Math.ceil(it / 4) : 0 }, aulas ? { aulasMin: aulas, v: [-Math.round(aulas * 60), par] } : {});
      D.PREVISTAS.push(x); D.PREV_UN[p.sig + ' ' + n] = x; (doTema[p.tema] = doTema[p.tema] || []).push(x);
    });
    (cat.temas || []).forEach(function(t){
      const l = doTema[t.c]; if(!l) return;
      const tot = l.reduce(function(s, x){ return s + x.par; }, 0), tem = [0, 0, 0]; (cat.unidades[t.sig] || []).forEach(function(u){ if(u.tema === t.c) for(let k = 0; k < 3; k++) tem[k] += (u.itens || [])[k] || 0; });
      const falta = [noTema(t, provas), noTema(t, provas.slice(-10)), noTema(t, provas.slice(-5))].map(function(v, k){ return Math.max(0, v - tem[k]); });
      l.forEach(function(x){ const f = falta.map(function(v){ return Math.min(x.it, Math.round(v * x.par / tot)); }); x.itens = [f[0], Math.min(f[0], f[1]), Math.min(f[0], f[1], f[2]), x.it - f[0]]; });
    });

    // ── matéria > módulo > capítulo, com os tópicos do edital de cada um ──
    D.ESTRUTURA = {};
    Object.keys(cat.estrutura || {}).forEach(function(s){
      // un: as unidades prontas do capítulo; pv: as previstas; todas: as duas, na ordem do curso
      D.ESTRUTURA[s] = cat.estrutura[s].map(function(m){ return { id: m.id, mod: m.mod, caps: m.caps.map(function(c){
        const un = (c.un || []).map(function(id){ return numDe[id]; }).filter(Boolean), pv = D.PREVISTAS.filter(function(p){ return p.sig === s && p.cap != null && p.cap === c.id; });
        return { id: c.id != null ? c.id : -m.id, t: c.t, ed: c.ed || [], fonte: c.fonte, un: un, pv: pv.map(function(p){ return p.n; }),
          todas: D.naOrdem(un.map(function(n){ return D.UNIDADES[s].find(function(u){ return u.n === n; }); }), pv).map(function(u){ return u.n; }) };
      }) }; });
    });

    // ── o que a equipe cadastra ──
    D.EQUACAO = cfg.equacao || {}; D.RITMO_PLANO = cfg.ritmo_do_plano || {};
    D.CURSOS_MERCADO = cfg.cursos || []; D.TECNICAS = cfg.tecnicas || { regras: '', regrasFonte: '', lista: [] };
    D.GUIA = cfg.guia_aprovados || null;             // sem nada no banco, vale o de 2025 (guia.js)
    D.REDACAO = cfg.redacao || { temas: [], versoes: {} }; D.TESTE_RITMO = cfg.teste_ritmo || null;
    D.BIBLIO = { obras: (cat.livros || []).map(function(l){ return { id: l[0], t: String(l[1]).replace(/\s*:\s*$/, ''), st: l[2] || '', a: l[3] || '', y: l[4] || null, m: l[5] || [], capa: l[6] || '' }; }) };
    // os livros de cada módulo, na ordem da equipe (conteudo.plano_livros). mod nulo = a matéria inteira; parcial = cobre só uma parte do módulo
    const obra = {}; D.BIBLIO.obras.forEach(function(o){ obra[o.id] = o; });
    D.LIVROS = {}; (cat.livros_plano || []).forEach(function(l){ if(obra[l[2]]) (D.LIVROS[l[0]] = D.LIVROS[l[0]] || []).push({ mod: l[1], o: obra[l[2]], base: !!l[3], nota: l[4] || '', parcial: !!l[5] }); });

    // ── capa, professor e foto de cada matéria, como estão na plataforma ──
    D.CURSO = {}; D.CAPA_IDIOMA = {};
    Object.keys(D.SIG_ID).forEach(function(s){
      const m = mats[String(D.SIG_ID[s])] || {}, c = { capa: m.capa || '', prof: m.prof || 'Equipe Ubique', foto: m.foto || '', desc: m.desc || '', titulo: m.titulo || '' };
      if(IDIOMA[s]){ if(c.capa) D.CAPA_IDIOMA[s] = c.capa; } else D.CURSO[s] = c;
    });
    return D;
  };
})();
