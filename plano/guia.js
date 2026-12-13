/* Falcon · Plano de estudos · o Guia dos Aprovados (13/12/2026, etapa 6). Os números do guia moram aqui, num lugar só: o
   formulário, o Meu plano, o PDF e o painel leem daqui. A equipe cadastra uma ficha por ano no painel (aba Guia dos
   Aprovados, conteudo.plano_config, chave guia_aprovados) e escolhe qual vale; sem nada no banco, vale o de 2025.
   Não é dado oficial: é o questionário que cada turma de aprovados responde. Três cuidados (decididos com o dono): nunca
   desanimar (a marca "você" some quando não há ninguém na mesma situação; filhos e família, sem porcentagem); orientação
   sexual e identidade de gênero não entram; estado civil, origem, mestrado, terapia e recursos, só como retrato da turma. */
(function(){
  'use strict';
  const PE = window.PlanoPE, D = window.PlanoDados, M = PE.M, esc = PE.esc, dec = PE.dec, hm = PE.hm;
  const clona = function(x){ return JSON.parse(JSON.stringify(x)); };

  // ── o guia de 2025 (49 respostas, p. 13 a 17) e as médias das turmas anteriores ──
  const GUIA_2025 = {
    respostas: 49, paginas: '13-17', paginaMedia: '17', media: 6,
    horas: { h40: 27.1, h35: 25, h30: 12.5, h25: 10.4, h20: 10.4, h15: 4.2, h0: 2.1, nc: 8.3 },
    trabalho: { nao: 38.8, parte: 38.8, tudo: 22.5 }, carga: { flex: 36.7, oito: 26.5 },
    filhos: { sim: 2 }, familia: { sim: 8 },
    discursivas: { d1: 6, d2: 15, d3: 14, d4: 9, d5: 4, d6: 1 },
    ING: { avancado: 75.5, intermediario: 20.4, basico: 4.1, nenhum: 0 }, FRA: { avancado: 20.4, intermediario: 34.7, basico: 26.5, nenhum: 18.4 }, ESP: { avancado: 28.6, intermediario: 26.5, basico: 32.7, nenhum: 12.2 },
    graduacao: [['Direito', 20], ['Relações Internacionais', 14], ['Economia', 5], ['Jornalismo', 4], ['Ciências Sociais', 3], ['Letras', 2], ['Medicina', 2], ['Administração', 1], ['Artes Cênicas', 1], ['Engenharia', 1], ['Filosofia', 1], ['História', 1]],
    idade: 31.5, idades: [['23', 1], ['24', 1], ['25', 2], ['26', 2], ['27', 3], ['28', 5], ['29', 3], ['30', 4], ['31', 7], ['32', 5], ['33', 3], ['34', 1], ['35', 2], ['36', 1], ['37', 2], ['38', 1], ['39', 3], ['40', 2], ['43', 1]],
    civil: [['solteiros', 29], ['casados ou em união estável', 16], ['divorciados', 2], ['preferiram não responder', 2]],
    origem: [['SP', 10], ['BA', 6], ['PR', 5], ['MG', 5], ['DF', 5], ['RJ', 5], ['GO', 2], ['MS', 2], ['PA', 2], ['MT', 1], ['ES', 1], ['RS', 1], ['CE', 1], ['AM', 1], ['SE', 1], ['RN', 1]],
    mestrado: [['Ciência Política, Relações Internacionais e Defesa', 8], ['Direito', 6], ['Ciências Sociais e Humanidades', 6], ['Gestão, Economia e Saúde', 4]], exterior: 19,
    terapia: { parte: 51.1, tudo: 8.5 },
    recursos: [['com o apoio da família', 42.9], ['com o próprio trabalho', 28.6], ['com reservas', 20.2], ['com a Bolsa-Prêmio de Vocação para a Diplomacia', 8.3]],
    mitos: ['que é preciso estudar 8 horas líquidas por dia', 'que é preciso "zerar" o edital', 'que é melhor esperar para começar as discursivas', 'que é preciso ler todos os livros da bibliografia', 'que a aprovação é uma fila: chega a sua vez se você esperar'],
    virada: 'foram os flashcards e a revisão sistemática, espaçada'
  };
  const PADRAO = { usado: 2025, anos: {
    2014: { media: 3 }, 2015: { media: 3.4 }, 2016: { media: 4.2, ate: 4.6 }, 2017: { media: 5, cerca: true },
    2018: { media: 3.5, ate: 5.3, nota: 'quem não trabalhou levou 3,5 anos e quem trabalhou, 5,3' }, 2025: GUIA_2025 } };

  // ── os campos da ficha: o painel desenha o formulário e a conferência por esta lista ──
  // tipo: pct = porcentagens que somam 100; pessoas = quantas pessoas; linhas e linhasPct = nome e número, quantas precisar
  const CAMPOS = [
    { k: 'horas', t: 'Horas líquidas por semana', tipo: 'pct', obr: true, usa: 'a faixa da pessoa marcada no gráfico, no Meu plano e no PDF', l: [['h40', 'Mais de 40 h'], ['h35', '35 a 40 h'], ['h30', '30 a 35 h'], ['h25', '25 a 30 h'], ['h20', '20 a 25 h'], ['h15', '15 a 20 h'], ['h0', 'Menos de 15 h'], ['nc', 'Não contavam']] },
    { k: 'trabalho', t: 'Trabalhou durante a preparação', tipo: 'pct', obr: true, usa: 'quem trabalha vê quantos também trabalhavam', l: [['nao', 'Não trabalhou'], ['parte', 'Trabalhou em parte dela'], ['tudo', 'Trabalhou o tempo todo']] },
    { k: 'discursivas', t: 'Quantas vezes fez as discursivas', tipo: 'pessoas', usa: 'quantos fizeram mais de uma vez', l: [['d1', '1 vez'], ['d2', '2 vezes'], ['d3', '3 vezes'], ['d4', '4 vezes'], ['d5', '5 vezes'], ['d6', '6 vezes'], ['d7', '7 ou mais']] },
    { k: 'ING', t: 'Inglês antes de começar', tipo: 'pct', usa: 'o nível da pessoa marcado', l: [['avancado', 'Avançado'], ['intermediario', 'Intermediário'], ['basico', 'Básico'], ['nenhum', 'Sem conhecimento']] },
    { k: 'ESP', t: 'Espanhol antes de começar', tipo: 'pct', usa: 'o nível da pessoa marcado', l: [['avancado', 'Avançado'], ['intermediario', 'Intermediário'], ['basico', 'Básico'], ['nenhum', 'Sem conhecimento']] },
    { k: 'FRA', t: 'Francês antes de começar', tipo: 'pct', usa: 'o nível da pessoa marcado', l: [['avancado', 'Avançado'], ['intermediario', 'Intermediário'], ['basico', 'Básico'], ['nenhum', 'Sem conhecimento']] },
    { k: 'graduacao', t: 'Graduação', tipo: 'linhas', rot: 'Curso', livre: true, usa: 'quantos vieram da mesma área da pessoa' },
    { k: 'idades', t: 'Idade', tipo: 'linhas', rot: 'Idade', num: true, usa: 'a faixa da pessoa, se ela quiser dizer a idade' },
    { k: 'filhos', t: 'Tem filhos', tipo: 'pessoas', livre: true, usa: 'só para quem tem filhos, sem número nenhum na tela', l: [['sim', 'Têm filhos']] },
    { k: 'familia', t: 'Cuidou de familiares durante a preparação', tipo: 'pessoas', livre: true, usa: 'só para quem cuida da família, sem número nenhum na tela', l: [['sim', 'Cuidaram de alguém']] },
    { k: 'civil', t: 'Estado civil', tipo: 'linhas', rot: 'Situação, no plural', usa: 'retrato da turma' },
    { k: 'origem', t: 'Estado de origem', tipo: 'linhas', rot: 'UF', usa: 'retrato da turma' },
    { k: 'mestrado', t: 'Mestrado', tipo: 'linhas', rot: 'Área', livre: true, usa: 'retrato da turma' },
    { k: 'carga', t: 'Carga horária de quem trabalhou', tipo: 'pct', livre: true, usa: 'retrato da turma', l: [['flex', 'Flexível, até 7 h por dia'], ['oito', '8 h por dia ou mais']] },
    { k: 'terapia', t: 'Fez terapia durante a preparação', tipo: 'pct', livre: true, usa: 'retrato da turma', l: [['parte', 'Sim, em parte dela'], ['tudo', 'Sim, durante toda a preparação']] },
    { k: 'recursos', t: 'Como se mantiveram', tipo: 'linhasPct', rot: 'Como (ex.: com o apoio da família)', usa: 'retrato da turma' }
  ];

  // ── o que vale agora ──
  const cfg = function(){ const g = D.GUIA; return g && g.anos && g.anos[g.usado] ? g : PADRAO; };
  const num = function(x){ return typeof x === 'number' && isFinite(x) ? x : null; };
  const G = PE.GUIA = {
    padrao: function(){ return clona(PADRAO); }, config: cfg, campos: CAMPOS, ver: null,                    // ver = a ficha que o painel está mostrando na prévia
    ano: function(){ return G.ver || cfg().usado; },
    ficha: function(){ // as linhas sem nome ou sem número ficam fora
      const c = G.verCfg || cfg(), f = Object.assign({}, c.anos[G.ano()]);
      CAMPOS.forEach(function(x){ if(!x.l && Array.isArray(f[x.k])) f[x.k] = f[x.k].filter(function(l){ return l && l[0] && +l[1] > 0; }); }); return f;
    }
  };
  const anosTodos = function(){ const c = G.verCfg || cfg(), u = G.ano(); return Object.keys(c.anos).map(Number).filter(function(y){ return y <= u && num(c.anos[y].media); }).sort().map(function(y){ return Object.assign({ ano: y }, c.anos[y]); }); };
  const N_EXT = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
  const curto = function(x){ return dec(x, 1).replace(/,0$/, ''); };
  const anosTxt = function(x){ return curto(x) + (x === 1 ? ' ano' : ' anos'); };
  const pc = function(x){ return curto(x) + '%'; };
  const mediaTxt = function(f){ return (f.cerca ? 'cerca de ' : '') + (f.ate ? curto(f.media) + ' a ' + anosTxt(f.ate) : anosTxt(f.media)); };
  const n = function(x, um, muitos){ return x + ' ' + (x === 1 ? um : muitos); };
  const soma = function(o){ return Object.keys(o || {}).reduce(function(t, k){ return t + (num(o[k]) || 0); }, 0); };
  const lista = function(l){ return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || ''; };
  G.nome = function(){ return 'Guia dos Aprovados ' + G.ano(); };
  G.fonte = function(){ const f = G.ficha(); return G.nome() + (f.paginas ? ', p. ' + f.paginas : ''); };
  G.mediaDe = mediaTxt;
  // as médias de cada turma até a do guia em uso (as oito últimas)
  G.serie = function(){ return anosTodos().slice(-8); };

  // ── os textos que citavam o guia (formulário, boas-vindas e PDF) ──
  G.frases = function(){
    const f = G.ficha(), y = G.ano(), m = mediaTxt(f), ext = !f.ate && !f.cerca && N_EXT[f.media] && f.media > 1 ? N_EXT[f.media] + ' anos' : m;
    const pg = f.paginaMedia ? ' (p. ' + f.paginaMedia + ')' : '', sr = G.serie(), ult = sr.slice(0, -1).map(function(x){ return x.ate || x.media; }), sobe = ult.length > 1 && Math.max.apply(null, ult) < (f.ate || f.media);
    const t = f.trabalho || {}, te = f.terapia || {}, dv = f.discursivas ? soma(f.discursivas) : 0, mais = dv ? (dv - (f.discursivas.d1 || 0)) / dv : 0, notas = sr.filter(function(x){ return x.nota; });
    return {
      media: m, mediaPg: G.nome() + pg,
      abre: 'Vale começar com os pés no chão. Segundo o ' + G.nome() + ', feito pela turma aprovada no CACD ' + y + ' a partir de um questionário, a preparação levou, em média, ' + ext + '.' + (sobe ? ' E essa média vem crescendo nos guias das turmas anteriores.' : ''),
      serieNota: 'Médias declaradas nos Guias dos Aprovados de cada turma.' + notas.map(function(x){ return ' Em ' + x.ano + ', ' + x.nota + '.'; }).join(''),
      calma: 'Antes de assustar, leia o número do jeito certo. ' + ext.charAt(0).toUpperCase() + ext.slice(1) + ' é a média de quem começou do zero, somando tudo: as voltas no edital, as provas feitas por experiência, as pausas da vida.',
      horasTitulo: 'As horas de estudo dos aprovados de ' + y + ', por semana', horasNota: 'Horas líquidas por semana. Fonte: ' + G.fonte() + '.',
      trabalho: num(t.nao) != null ? 'E dá para trabalhar e passar: ' + pc(t.nao) + ' dos aprovados de ' + y + ' não trabalharam durante a preparação, ' + pc(t.tudo || 0) + ' trabalharam o tempo todo e ' + pc(t.parte || 0) + ' trabalharam em parte dela.' +
        (te.parte || te.tudo ? ' Também segundo o guia, ' + pc((te.parte || 0) + (te.tudo || 0)) + ' fizeram terapia na preparação.' : '') : '',
      mitos: (f.mitos || []).filter(Boolean), virada: f.virada || '',
      naoPassei: 'Faz parte: segundo o ' + G.nome() + ', ' + (!dv ? 'muitos dos aprovados passaram' : mais >= 0.85 ? 'quase todos os aprovados passaram' : mais > 0.5 ? 'a maior parte dos aprovados passou' : 'muitos dos aprovados passaram') + ' pela 2ª fase mais de uma vez.'
    };
  };

  // ── onde a pessoa está em cada gráfico ──
  G.faixaHoras = function(h){ return h > 40 ? 'h40' : h >= 35 ? 'h35' : h >= 30 ? 'h30' : h >= 25 ? 'h25' : h >= 20 ? 'h20' : h >= 15 ? 'h15' : 'h0'; };
  G.linhasHoras = function(){ const f = G.ficha().horas || {}; return CAMPOS[0].l.filter(function(x){ return num(f[x[0]]) != null; }).map(function(x){ return { k: x[0], t: x[1], v: f[x[0]], txt: pc(f[x[0]]) }; }); };
  const AREA = { eco: /econom|econôm/i, dir: /direito/i, ri: /rela[cç][oõ]es internacionais/i, his: /hist[oó]ria/i, letras: /^letras/i, bio: /biolog/i };
  const IDIOMAS = [['ING', 'Inglês'], ['ESP', 'Espanhol'], ['FRA', 'Francês']], NV = [['avancado', 'avançado'], ['intermediario', 'intermediário'], ['basico', 'básico'], ['nenhum', 'sem conhecimento']];
  G.idadeDe = function(a){ const x = a.idade; return x && x.n ? x.n + Math.max(0, Math.floor(PE.difDias(x.em, PE.HOJE) / 365.25)) : null; };
  const dura = function(dias){ const m = Math.max(1, Math.round(dias / 30.44)), y = Math.floor(m / 12), r = m % 12; return [y ? anosTxt(y) : '', r ? n(r, 'mês', 'meses') : ''].filter(Boolean).join(' e '); };

  // o que a seção mostra, sem HTML: cada item = { k, t, barras: [{ t, v, txt, sua }], frase, nota }. Sem pessoa, só a turma
  G.itens = function(a, P){
    const f = G.ficha(), y = G.ano(), R = num(f.respostas) || 0, out = [];
    if(f.horas){
      const h = a && PE.temHoras(a) ? PE.horasSemana(a) : null, k = h != null ? G.faixaHoras(h) : null, l = G.linhasHoras(), eu = l.find(function(x){ return x.k === k && x.v > 0; });
      out.push({ k: 'horas', t: 'As horas por semana', dica: 'horas líquidas', barras: l.map(function(x){ return { t: x.t, v: x.v, txt: x.txt, sua: x === eu }; }),
        frase: eu ? 'Você planeja ' + hm(h * 60) + ' por semana. ' + (eu.v >= 10 ? pc(eu.v) + ' dos aprovados de ' + y + ' estudavam nessa faixa.' : 'Há aprovados de ' + y + ' que estudavam nessa faixa.') : '' });
    }
    const tp = G.tempo(a, P); if(tp) out.push(tp);
    if(f.trabalho){
      const t = f.trabalho, w = a && a.trabalho, com = (t.parte || 0) + (t.tudo || 0), fr = [];
      if((w === 'integral' || w === 'meio') && com > 0) fr.push(Math.round(com) + '% de quem passou trabalhou durante a preparação, como você.');
      else if(w === 'nao' && t.nao > 0) fr.push(Math.round(t.nao) + '% de quem passou não trabalhou durante a preparação, como você agora.');
      const fl = a && a.filhos === 'sim' && soma(f.filhos) > 0, cd = a && a.cuida === 'sim' && soma(f.familia) > 0;
      if(fl || cd) fr.push('Entre os aprovados de ' + y + ' há quem ' + lista([fl ? 'tenha filhos' : '', cd ? 'cuidou da família enquanto estudava' : ''].filter(Boolean)).replace(' e cuidou', ' e quem cuidou') + '.');
      out.push({ k: 'trabalho', t: 'O trabalho', dica: 'durante a preparação', barras: CAMPOS[1].l.filter(function(x){ return num(t[x[0]]) != null; }).map(function(x){ return { t: x[1], v: t[x[0]], txt: pc(t[x[0]]), sua: t[x[0]] > 0 && (x[0] === 'nao' ? w === 'nao' : w === 'integral' || w === 'meio') }; }), frase: fr.join(' ') });
    }
    if(f.discursivas && soma(f.discursivas)){
      const v = f.discursivas, tot = soma(v), mais = tot - (v.d1 || 0), l = CAMPOS[2].l.filter(function(x){ return num(v[x[0]]) > 0; }), ja = a && a.nivel === 'segunda';
      out.push({ k: 'discursivas', t: 'Quantas vezes fizeram as discursivas', dica: 'a 2ª fase', barras: l.map(function(x){ return { t: x[1], v: v[x[0]], txt: n(v[x[0]], 'pessoa', 'pessoas') }; }),
        frase: mais ? (ja ? 'Você já chegou à 2ª fase. ' : '') + mais + ' das ' + tot + ' pessoas fizeram as discursivas mais de uma vez: voltar à 2ª fase faz parte do caminho.' : '' });
    }
    const ids = IDIOMAS.filter(function(x){ return f[x[0]] && soma(f[x[0]]) > 0; });
    if(ids.length){
      const L = ids.map(function(x){
        const v = f[x[0]], r = a && PE.nivelDe ? PE.nivelDe(a, x[0]) : null, meu = r && r.fonte !== 'padrao' ? (r.nivel === 'fluente' ? 'avancado' : r.nivel) : null;
        return { t: x[1], partes: NV.filter(function(z){ return v[z[0]] > 0; }).map(function(z){ return { t: z[1], k: z[0], v: v[z[0]], txt: pc(v[z[0]]), sua: z[0] === meu }; }) };
      }), meus = L.filter(function(x){ return x.partes.some(function(p){ return p.sua; }); });
      out.push({ k: 'idiomas', t: 'Os idiomas antes de começar', dica: 'o nível de cada um', linhas: L,
        frase: meus.length ? 'O seu nível de hoje está marcado' + (meus.length < L.length ? ' em ' + lista(meus.map(function(x){ return x.t.toLowerCase(); })) : '') + '. ' + (L.some(function(x){ return x.partes.some(function(p){ return p.k === 'nenhum'; }); }) ? 'Teve gente que começou um idioma do zero e passou.' : '') : '' });
    }
    if((f.graduacao || []).length){
      const g = f.graduacao.filter(function(x){ return x[1] > 0; }).sort(function(p, q){ return q[1] - p[1]; }), re = a && AREA[a.formacao], eu = re && g.find(function(x){ return re.test(x[0]); });
      let cab = g.slice(0, 5); if(eu && cab.indexOf(eu) < 0) cab = cab.slice(0, 4).concat([eu]);
      const resto = g.filter(function(x){ return cab.indexOf(x) < 0; });
      out.push({ k: 'graduacao', t: 'A graduação', dica: 'de onde cada um veio', barras: cab.map(function(x){ return { t: x[0], v: x[1], txt: n(x[1], 'pessoa', 'pessoas'), sua: x === eu }; }),
        frase: eu ? (eu[1] > 1 ? eu[1] + ' das ' + R + ' pessoas vieram ' : 'Há aprovado de ' + y + ' que veio ') + { eco: 'de Economia', dir: 'do Direito', ri: 'de Relações Internacionais', his: 'de História', letras: 'de Letras', bio: 'de Biologia' }[a.formacao] + ', como você.' : '',
        nota: (resto.length ? 'Também: ' + resto.map(function(x){ return x[0]; }).join(', ') + '.' : '') + (g.reduce(function(t, x){ return t + x[1]; }, 0) > R ? ' Há quem tenha mais de uma graduação.' : '') });
    }
    if(num(f.idade) || (f.idades || []).length){
      // faixas de três anos, da idade mais nova em diante
      const l = (f.idades || []).map(function(x){ return [+x[0], +x[1]]; }).filter(function(x){ return x[0] > 0 && x[1] > 0; }).sort(function(p, q){ return p[0] - q[0]; }), i = a ? G.idadeDe(a) : null, fx = [];
      if(l.length) for(let d = l[0][0]; d <= l[l.length - 1][0]; d += 3) fx.push({ de: d, v: l.reduce(function(t, x){ return t + (x[0] >= d && x[0] < d + 3 ? x[1] : 0); }, 0) });
      const eu = i && fx.find(function(x){ return i >= x.de && i < x.de + 3 && x.v > 0; }), md = num(f.idade) ? 'A média foi de ' + anosTxt(f.idade) + '.' : '';
      out.push({ k: 'idade', t: 'A idade', dica: 'no ano da aprovação', barras: fx.filter(function(x){ return x.v; }).map(function(x){ return { t: x.de + ' a ' + (x.de + 2) + ' anos', v: x.v, txt: n(x.v, 'pessoa', 'pessoas'), sua: x === eu }; }),
        frase: eu ? md + ' ' + (eu.v > 1 ? eu.v + ' das ' + R + ' pessoas tinham' : 'Há quem tivesse') + ' entre ' + eu.de + ' e ' + (eu.de + 2) + ' anos, como você.' : '', nota: eu ? '' : md });
    }
    return out;
  };
  // a linha do tempo da pessoa ao lado da média de cada turma. Conta de quando ela começou a estudar; sem essa resposta, só entra
  // quem nunca fez a prova (o começo é o do plano). Quem já passou da média não vê comparação nenhuma
  G.tempo = function(a, P){
    const f = G.ficha(), y = G.ano(), sr = G.serie(); if(!num(f.media)) return null;
    const barras = sr.map(function(x){ return { t: 'Turma de ' + x.ano, v: x.ate || x.media, v0: x.ate ? x.media : null, txt: mediaTxt(x) }; }), o = { k: 'tempo', t: 'O tempo de preparação', dica: 'a média de cada turma', barras: barras, frase: '', nota: 'A média soma tudo: as voltas no edital, as provas por experiência e as pausas.' };
    if(!a || !P || !PE.temHoras(a) || !(a.estudaDesde || a.nivel === 'nunca')) return o;
    const desde = a.estudaDesde ? (a.estudaDesde + '-01').slice(0, 7) + '-01' : a.inicio, so = a.estudaDesde && a.estudaDesde.length === 4, dif = (so ? 'cerca de ' : '') + dura(PE.difDias(desde, P.fim) + 1), hoje = PE.HOJE < desde ? desde : PE.HOJE, tot = PE.difDias(desde, P.fim) / 365.25;
    if(tot <= 0 || tot > (f.ate || f.media)) return o;
    const ate = PE.difDias(desde, hoje) / 365.25;
    barras.push({ t: 'Você', v: tot, v0: ate > 0.02 ? ate : null, txt: dura(PE.difDias(desde, P.fim) + 1), sua: true });
    o.frase = (a.estudaDesde ? 'Você estuda desde ' + (so ? a.estudaDesde : PE.mesAno(desde)) + '. ' : 'O seu plano ' + (a.inicio > PE.HOJE ? 'começa' : 'começou') + ' em ' + PE.mesAno(desde) + '. ') + 'Esta temporada termina em ' + PE.mesAno(P.fim) + ', ' + dif + ' depois do seu começo; a média da turma de ' + y + ' foi de ' + mediaTxt(f) + '.';
    return o;
  };
  // o retrato da turma: só números de todo mundo, nada que se pergunte à pessoa
  G.retrato = function(){
    const f = G.ficha(), out = [], pes = function(l){ return l.map(function(x){ return x[1] + ' ' + x[0]; }).join(', '); };
    if((f.civil || []).length) out.push(['Estado civil', pes(f.civil)]);
    if((f.origem || []).length){ const o = f.origem.slice().sort(function(p, q){ return q[1] - p[1]; }), g = o.filter(function(x){ return x[1] > 1; }), um = o.filter(function(x){ return x[1] === 1; }); out.push(['De onde vieram', g.map(function(x){ return x[0] + ' (' + x[1] + ')'; }).concat(um.map(function(x){ return x[0]; })).join(', ')]); }
    if((f.mestrado || []).length) out.push(['Mestrado', f.mestrado.map(function(x){ return x[0] + ' (' + x[1] + ')'; }).join('; ')]);
    if(num(f.exterior)) out.push(['Estudo no exterior', f.exterior + (f.respostas ? ' das ' + f.respostas + ' pessoas' : ' pessoas') + ' fizeram intercâmbio ou estágio fora do Brasil']);
    if((f.recursos || []).length) out.push(['Como se mantiveram', f.recursos.map(function(x){ return x[0] + ', ' + pc(x[1]); }).join('; ')]);
    const c = f.carga || {}; if(c.flex || c.oito) out.push(['Quem trabalhou', [c.flex ? pc(c.flex) + ' com carga flexível, até 7 h por dia' : '', c.oito ? pc(c.oito) + ' com 8 h por dia ou mais' : ''].filter(Boolean).join('; ')]);
    const t = f.terapia || {}; if(t.parte || t.tudo) out.push(['Terapia', [t.parte ? pc(t.parte) + ' fizeram em parte da preparação' : '', t.tudo ? pc(t.tudo) + ' durante toda ela' : ''].filter(Boolean).join('; ')]);
    return out;
  };

  // ── a conferência da ficha, antes de "usar este guia" ──
  G.confere = function(f){
    const falta = [], avisos = [], R = num(f.respostas);
    if(!R) falta.push('quantas pessoas responderam'); if(!num(f.media)) falta.push('a média de anos de preparação');
    CAMPOS.forEach(function(c){
      const v = f[c.k], s = Array.isArray(v) ? v.reduce(function(t, x){ return t + (num(+x[1]) || 0); }, 0) : soma(v), tem = s > 0;
      if(c.obr && !tem) falta.push(c.t.toLowerCase());
      if(!tem || c.livre) return;
      if(c.tipo === 'pct' || c.tipo === 'linhasPct'){ if(Math.abs(s - 100) > 1.5) avisos.push(c.t + ': as porcentagens somam ' + pc(s) + ', e não 100%'); }
      else if(R && s > R) avisos.push(c.t + ': ' + s + ' pessoas, e só ' + R + ' responderam');
    });
    return { falta: falta, avisos: avisos };
  };

  // ── a seção "Você entre os aprovados" (Meu plano e a prévia do painel). a = null: só a turma ──
  const maior = function(l){ return Math.max.apply(null, l.map(function(x){ return x.v; }).concat([0.01])); };
  const voce = '<span class="pe-ga-v">você</span>';
  function barras(x){
    const mx = maior(x.barras), larg = function(v){ return Math.max(1, Math.round(v / mx * 1000) / 10) + '%'; };
    return '<ul class="pe-ga' + (x.k === 'tempo' ? ' tempo' : '') + '">' + x.barras.map(function(b){
      return '<li' + (b.sua ? ' class="sua"' : '') + '><span class="t">' + esc(b.t) + '</span><span class="b"><i style="width:' + larg(b.v) + '"></i>' + (b.v0 ? '<i class="ja" style="width:' + larg(b.v0) + '"></i>' : '') + '</span><span class="n">' + esc(b.txt) + '</span>' + (b.sua && x.k !== 'tempo' ? voce : '<span></span>') + '</li>';
    }).join('') + '</ul>';
  }
  const idiomas = function(x){
    return '<ul class="pe-gi">' + x.linhas.map(function(l){
      return '<li><span class="t">' + esc(l.t) + '</span><span class="b">' + l.partes.map(function(p){ return '<i class="' + p.k + (p.sua ? ' sua' : '') + '" style="flex:' + p.v + ' 1 0" title="' + esc(p.t + ': ' + p.txt) + '"></i>'; }).join('') + '</span>' +
        '<span class="l">' + l.partes.map(function(p){ return '<span class="' + p.k + (p.sua ? ' sua' : '') + '"><i></i>' + esc(p.t) + ' ' + p.txt + (p.sua ? voce : '') + '</span>'; }).join('') + '</span></li>';
    }).join('') + '</ul>';
  };
  G.html = function(a, P, opt){
    const f = G.ficha(), y = G.ano(), so = (opt || {}).previa, its = G.itens(a, P), ret = G.retrato(), soLer = !!D.ctx.soLer, i = a ? G.idadeDe(a) : null;
    const alem = { // o que a pessoa pode dizer ali mesmo, para se ver no gráfico
      tempo: a && !so ? '<div class="pe-ga-id"><span>Desde quando você estuda</span>' + G.desdeHtml(a) + '<span>Opcional. Vale também o que você estudou antes deste plano.</span></div>' : '',
      idade: a && !so ? '<label class="pe-ga-id"><span>A sua idade</span><input class="pe-in pe-num" type="number" min="16" max="99" inputmode="numeric" value="' + (i || '') + '" data-muda="guiaIdade"' + (soLer ? ' disabled' : '') + '><span>Opcional. Só aparece aqui, para você se ver no gráfico.</span></label>' : ''
    };
    return '<p class="pe-lead pe-ga-lead">' + (f.respostas ? f.respostas + ' pessoas aprovadas no CACD ' + y + ' responderam ao Guia dos Aprovados. ' : '') + 'É o retrato que a própria turma fez, e não um dado oficial da banca. ' + (a ? 'Onde a sua situação aparece no guia, ela está marcada.' : '') + '</p>' +
      '<div class="pe-ga-grade">' + its.map(function(x){
        return '<div class="ini-card pe-ga-c"><div class="ini-card-h">' + esc(x.t) + '<span class="ini-hint">' + esc(x.dica || '') + '</span></div>' + (x.linhas ? idiomas(x) : barras(x)) +
          (x.frase ? '<p class="pe-ga-f">' + esc(x.frase) + '</p>' : '') + (x.nota ? '<p class="pe-mini">' + esc(x.nota) + '</p>' : '') + (alem[x.k] || '') + '</div>';
      }).join('') + (ret.length ? '<div class="ini-card pe-ga-c pe-ga-r' + (its.length % 2 ? '' : ' cheia') + '"><div class="ini-card-h">O retrato da turma<span class="ini-hint">' + (f.respostas ? f.respostas + ' pessoas' : '') + '</span></div><dl class="pe-ck-dl">' + ret.map(function(r){ return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl></div>' : '') + '</div>' +
      '<p class="pe-mini pe-ga-fonte">Fonte: ' + esc(G.fonte()) + '. Cada pessoa tem o seu caminho: o gráfico mostra que o seu cabe entre os de quem passou.</p>';
  };
  // desde quando a pessoa estuda: 'AAAA' ou 'AAAA-MM'. A mesma pergunta aqui e no passo 3 do formulário
  G.desdeHtml = function(a){
    const v = a.estudaDesde || '', y = v.slice(0, 4), m = v.slice(5, 7), h = +PE.HOJE.slice(0, 4), ms = +PE.HOJE.slice(5, 7), dis = D.ctx.soLer ? ' disabled' : ''; let oy = '', om = '';
    for(let x = h; x >= h - 20; x--) oy += '<option' + (String(x) === y ? ' selected' : '') + '>' + x + '</option>';
    for(let k = 1; k <= (+y === h ? ms : 12); k++){ const z = (k < 10 ? '0' : '') + k; om += '<option value="' + z + '"' + (z === m ? ' selected' : '') + '>' + PE.mesAno('2026-' + z + '-01').split(' ')[0] + '</option>'; }
    return '<select class="pe-in pe-ga-s" data-muda="estudaDesde" data-v="a" aria-label="Ano"' + dis + '><option value="">ano</option>' + oy + '</select><select class="pe-in pe-ga-s" data-muda="estudaDesde" data-v="m" aria-label="Mês"' + (y ? dis : ' disabled') + '><option value="">mês</option>' + om + '</select>';
  };
  G.desdeTxt = function(a){ const v = a.estudaDesde; return !v ? '' : v.length === 4 ? v : PE.mesAno(v + '-01'); };
  PE.ACOES.estudaDesde = function(b){
    const a = PE.A(), v = a.estudaDesde || ''; let y = v.slice(0, 4), m = v.slice(5, 7); if(b.dataset.v === 'a') y = b.value; else m = b.value;
    if(y === PE.HOJE.slice(0, 4) && m > PE.HOJE.slice(5, 7)) m = ''; a.estudaDesde = y ? y + (m ? '-' + m : '') : null; const t = window.scrollY; PE.render(); window.scrollTo(0, t);
  };
  PE.ACOES.guiaIdade = function(b){ const a = PE.A(), v = Math.round(+b.value || 0); a.idade = v >= 16 && v <= 99 ? { n: v, em: PE.HOJE } : null; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  PE.ACOES.guiaVer = function(){ PE.ST.abrir['s:aprovados'] = true; PE.render(); const s = PE.$('[data-v="s:aprovados"]'); if(s) s.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
})();
