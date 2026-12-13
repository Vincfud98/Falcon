/* Falcon · Plano de estudos · os dados (12/12/2026, etapa 2). Traduz o catálogo da plataforma (aluno.plano_catalogo,
   SQL 223 e 224) para o formato que o cálculo e as telas leem (window.PlanoDados.*). Nada aqui é de exemplo: unidade,
   parágrafo, aula, item, discursiva, capa e professor vêm do banco. Quem chama é plano-telas.js, antes de base.js. */
(function(){
  'use strict';
  const D = window.PlanoDados = {};
  const IDIOMA = { ING: 1, ESP: 1, FRA: 1 };
  const mediana = function(l){ const v = l.slice().sort(function(x, y){ return x - y; }), n = v.length; return n ? Math.round(n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2) : 0; };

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
        return { id: u.id, n: n, t: u.t, mod: u.mod, pub: u.pub ? 1 : 0, par: u.par, q: u.q, it: u.it, pr: u.pr, 'in': u['in'], disc: u.disc || [], dIn: u.disc_ined || 0, v: u.v || [] };
      });
    });

    // ── as unidades que ainda vão sair ──
    // com tema: entram no tema, como as outras; sem tema (a ementa de História Mundial): cada uma na sua era (o módulo)
    D.PREVISTAS = []; D.HM_EMENTA = [];
    (cat.previstas || []).forEach(function(p, i){
      const id = 'pv-' + (p.id != null ? p.id : 'u' + (p.unidade || i)), base = { id: id, sig: p.sig, n: p.n || '?', t: p.t, quando: p.quando || '', it: p.it || 0, q: p.it ? Math.ceil(p.it / 4) : 0 };
      if(p.sig === 'HM' && p.mod && !p.tema) D.HM_EMENTA.push(Object.assign(base, { ementa: 'U' + p.n, era: p.mod, hmEmenta: true, macro: null, par: p.par || null, parFixo: p.par || null }));
      else if(p.tema) D.PREVISTAS.push(Object.assign(base, { macro: p.tema, par: p.par || mediana((D.UNIDADES[p.sig] || []).map(function(u){ return u.par; }).filter(Boolean)) || 60 }));
    });

    // ── matéria > módulo > capítulo, com os tópicos do edital de cada um ──
    D.ESTRUTURA = {};
    Object.keys(cat.estrutura || {}).forEach(function(s){
      D.ESTRUTURA[s] = cat.estrutura[s].map(function(m){ return { mod: m.mod, caps: m.caps.map(function(c){ return { id: c.id != null ? c.id : -m.id, t: c.t, ed: c.ed || [], fonte: c.fonte, un: (c.un || []).map(function(id){ return numDe[id]; }).filter(Boolean) }; }) }; });
    });

    // ── o que a equipe cadastra ──
    D.EQUACAO = cfg.equacao || {}; D.RITMO_PLANO = cfg.ritmo_do_plano || {};
    D.CURSOS_MERCADO = cfg.cursos || []; D.TECNICAS = cfg.tecnicas || { regras: '', regrasFonte: '', lista: [] };
    D.GUIA = cfg.guia_aprovados || null;             // sem nada no banco, vale o de 2025 (guia.js)
    D.REDACAO = cfg.redacao || { temas: [], versoes: {} }; D.TESTE_RITMO = cfg.teste_ritmo || null;
    D.BIBLIO = { obras: (cat.livros || []).map(function(l){ return { id: l[0], t: l[1], st: l[2] || '', a: l[3] || '', y: l[4] || null, m: l[5] || [], capa: l[6] || '' }; }) };

    // ── capa, professor e foto de cada matéria, como estão na plataforma ──
    D.CURSO = {}; D.CAPA_IDIOMA = {};
    Object.keys(D.SIG_ID).forEach(function(s){
      const m = mats[String(D.SIG_ID[s])] || {}, c = { capa: m.capa || '', prof: m.prof || 'Equipe Ubique', foto: m.foto || '', desc: m.desc || '', titulo: m.titulo || '' };
      if(IDIOMA[s]){ if(c.capa) D.CAPA_IDIOMA[s] = c.capa; } else D.CURSO[s] = c;
    });
    return D;
  };
})();
