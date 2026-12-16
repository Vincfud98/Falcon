/* Falcon · Plano de estudos · o Formulário (da maquete aprovada, v7): 11 passos, que se salvam sozinhos (casca.js). Com o plano em
   andamento, as mudanças grandes ficam num rascunho até a pessoa confirmar. O texto do passo 2 pode
   preencher os outros passos (PE.ACOES.autoLer), e os exercícios do passo 10 são corrigidos pelo critério do edital. */
(function(){
  'use strict';
  const PE = window.PlanoPE, M = PE.M, esc = PE.esc, ST = PE.ST, hm = PE.hm, dec = PE.dec;
  // v6 (retorno 5): o passo 1 é "O seu plano": com prazo definido ou sob medida, e para quais matérias
  const PASSOS = [
    ['O seu plano', 'prazo e matérias'], ['Conte sobre você', 'do seu jeito'], ['Sua história no CACD', 'fase e notas'], ['Sua semana', 'quando começa e as horas'],
    ['Como você estuda hoje', 'opcional'], ['Datas suas', 'o que você já sabe'], ['Seus materiais', 'Falcon, cursos e livros'],
    ['Como você estuda', 'ciclos, técnicas e flashcards'], ['Teste de ritmo', 'quanto tempo você leva'], ['Idiomas e redação', 'o idioma, o nível e os exercícios'], ['Pedir o plano', 'confira tudo e peça']
  ];
  const IDS = PE.FORM_IDS = ['plano', 'texto', 'historia', 'semana', 'hoje', 'datas', 'materiais', 'jeito', 'ritmo', 'redacao', 'pedido'];
  // os títulos dos passos, na ordem e com as mesmas palavras da tela (o PDF e a Sala citam por eles)
  PE.FORM_TITULOS = IDS.map(function(id, i){ return { id: id, titulo: PASSOS[i][0] }; });
  // os passos que a pessoa vê, pelo índice em IDS (pedido 30: "Como você estuda hoje" só para quem já vem estudando)
  const visivel = function(a, i){ return IDS[i] !== 'hoje' || PE.jaEstuda(a); };
  const passosDe = PE.FORM_PASSOS = function(a){ return IDS.map(function(id, i){ return i; }).filter(function(i){ return visivel(a, i); }); };
  PE.irForm = function(id){ ST.form = Math.max(0, IDS.indexOf(id)); PE.ir('form'); };
  const TODAS = ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP', 'ING', 'ESP', 'FRA'];
  const curto = function(s){ return PE.NOME[s].split(' · ')[0]; };

  // ── v7 (R7-13): com o plano em andamento, a mudança que deixa marca vira um RASCUNHO ──
  // A() é a pessoa com o rascunho por cima: as respostas grandes (GRANDES) ficam numa cópia até a pessoa confirmar; as
  // outras vão direto. Assim, experimentar um botão não mexe no plano nem enche o Cronograma de marcas.
  const emAndamento = PE.FORM_ANDANDO = function(a){ const p = a.pedido || {}; return (p.status === 'liberado' || p.status === 'revisao' || p.status === 'reaberto') && a.inicio < PE.HOJE; };
  const CAMPOS = { estrategia: ['planoModo', 'duracao', 'materias'], ritmo: ['teste', '_ritmoTeste', 'ritmo', '_testeGuardado'], ciclos: ['modo', 'ciclosModo', 'ciclosMeus', 'cicloDur', 'porVez', 'filaSeq'], semana: ['grade', 'porDia'], materiais: ['falcon'], estudado: ['ponto', 'estudado', 'voltaModo'] };
  const TIPOS = Object.keys(CAMPOS), GRANDES = [].concat.apply(['_materiasGuardadas'], TIPOS.map(function(t){ return CAMPOS[t]; }));
  const clona = function(x){ return x == null ? x : JSON.parse(JSON.stringify(x)); };
  function novoRascunho(a){
    const r = {}; GRANDES.forEach(function(k){ r[k] = clona(a[k]); });
    const tem = function(k){ return typeof k === 'string' && GRANDES.indexOf(k) >= 0; };
    return { r: r, muda: [], sim: null, px: new Proxy(a, {
      get: function(t, k){ return tem(k) ? r[k] : t[k]; },
      set: function(t, k, v){ if(tem(k)) r[k] = v; else t[k] = v; return true; },
      has: function(t, k){ return tem(k) || k in t; },
      ownKeys: function(t){ return Array.from(new Set(Reflect.ownKeys(t).concat(GRANDES))); },
      getOwnPropertyDescriptor: function(t, k){ return tem(k) ? { value: r[k], writable: true, enumerable: true, configurable: true } : Reflect.getOwnPropertyDescriptor(t, k); }
    }) };
  }
  const rasc = function(){ return emAndamento(PE.A()) ? (ST.rasc || {})[ST.persona] || null : null; };
  function A(){
    const a = PE.A(); if(!emAndamento(a)) return a;
    const R = ST.rasc = ST.rasc || {};
    return (R[ST.persona] = R[ST.persona] || novoRascunho(a)).px;
  }
  // o que importa de cada tipo de resposta (voltar ao que era apaga a mudança)
  function retrato(t, o){
    if(t === 'estrategia'){ const pz = modoDe(o) === 'prazo', d = o.duracao || {}; return [modoDe(o), pz ? d.ateProva || d.anos || null : null, o.materias || null]; }
    if(t === 'ritmo'){ const r = ritmoDela(o); return [!!o.teste, r.par, r.item]; }
    if(t === 'ciclos'){ const c = o.modo === 'ciclos', meus = c && o.ciclosModo === 'meus'; return [o.modo, c ? o.ciclosModo || 'ubique' : null, meus ? o.ciclosMeus : null, c ? durLimpa(o) : null].concat(o.modo === 'sequencia' ? [o.porVez || PE.porVez(o), PE.filaSeq(o)] : []); }
    if(t === 'estudado'){ const V = PE.jaVisto(o), e = o.estudado || {}; return [PE.temDiag(o), V ? V.volta ? 'volta' : [V.jeito, V.jeito === 'edital' ? e.ed : e.est] : null]; }
    if(t === 'semana') return [o.grade.map(function(g){ return g.replace(/[^e]/g, '.'); }), o.porDia];
    return PE.MATS.map(function(s){ return !!o.falcon[s]; });
  }
  const durLimpa = function(o){ return PE.ciclosDe(o).map(function(c){ const d = (o.cicloDur || {})[c.n]; return d && d.n ? [c.n, d.n, d.u] : null; }).filter(Boolean); };
  const valores = function(R){ const v = {}; R.muda.forEach(function(t){ CAMPOS[t].forEach(function(k){ v[k] = clona(R.r[k]); }); }); return v; };
  const aplicador = function(v){ return function(x){ Object.keys(v).forEach(function(k){ x[k] = clona(v[k]); }); }; };
  function confereRascunho(){
    const a = PE.A(), R = rasc(); if(!R) return;
    R.muda = TIPOS.filter(function(t){ return JSON.stringify(retrato(t, a)) !== JSON.stringify(retrato(t, t === 'estudado' ? R.px : R.r)); });
    if(R.muda.indexOf('semana') < 0) a.grade = clona(R.r.grade);   // só o trabalho (cinza) mudou: não mexe no plano, vale na hora
    // "no meio do edital" sem nada marcado ainda (ou "começando") não mexe no plano: a resposta fica guardada na hora
    if(R.muda.indexOf('estudado') < 0) CAMPOS.estudado.forEach(function(c){ a[c] = clona(R.r[c]); });
    R.sim = null;
    if(R.muda.length && PE.simulaMudanca) R.sim = PE.simulaMudanca(a, { tipo: R.muda[0], aplica: aplicador(valores(R)) });
  }
  // o plano que a tela mostra: com mudança por confirmar, o simulado
  const pendente = function(){ const R = rasc(); return R && R.muda.length ? R : null; };
  const PP = function(){ const R = pendente(); return R ? R.sim && R.sim.P : PE.P; };
  const PA = function(){ const R = pendente(); return R && R.sim ? R.sim.a : PE.A(); };
  const fimMostra = function(){ const R = pendente(); return (R && R.sim && R.sim.fimDepois) || PE.P.fim; };
  const fimTxt = function(){ return PE.temHoras(PA()) ? PE.mesAno(fimMostra()) : '—'; };
  const matsTxt = function(o){ return o.materias ? 'só ' + o.materias.join(', ') : 'todas as matérias'; };
  const nomeCiclos = function(o){ return o.modo === 'sequencia' ? 'o estudo em sequência, com ' + PE.porVez(o) + ' matérias por vez' : o.modo !== 'ciclos' ? 'estudo integrado' : (o.ciclosModo === 'meus' ? 'os seus ciclos' : 'o Ciclo Ubique') + (durLimpa(o).length ? ', com ' + durLimpa(o).map(function(d){ return 'o ciclo ' + d[0] + ' em ' + durTxt({ n: d[1], u: d[2] }); }).join(' e ') : ''); };
  // a mudança em palavras: vai para a faixa do formulário, para o Cronograma e para o PDF
  function oQueMuda(a, R){
    const r = R.r;
    return R.muda.map(function(t){
      if(t === 'estrategia'){
        const p0 = PE.FORM_PRAZO_TXT(a), p1 = PE.FORM_PRAZO_TXT(r), m0 = matsTxt(a), m1 = matsTxt(r);
        return [p0 !== p1 ? 'De "' + p0 + '" para "' + p1 + '".' : '', m0 !== m1 ? 'Matérias: de ' + m0 + ' para ' + m1 + '.' : ''].filter(Boolean).join(' ');
      }
      if(t === 'estudado'){ const l = PE.jaResumo(R.px); if(r.ponto === 'volta') return 'Você já deu uma volta no edital: cada matéria começa pelo diagnóstico' + (PE.jaVisto(R.px) ? ', e só volta para a leitura o tema que não ficou.' : ' e é estudada inteira de novo.'); return l.length ? (PE.temDiag(R.px) ? 'Um diagnóstico do que você já estudou; depois, o plano segue: ' : 'O plano segue de onde você está: ') + PE.jaLinhas(R.px).slice(0, 3).map(function(x){ return x[0] + ' ' + x[1]; }).join('; ') + (l.length > 3 ? '; e mais ' + (l.length - 3) : '') + '.' : 'O plano volta a contar com o edital inteiro.'; }
      if(t === 'ritmo') return r.teste ? 'Uma unidade de tamanho médio passa de cerca de ' + hm(tempoUnidade(ritmoDela(a)).tudo) + ' para cerca de ' + hm(tempoUnidade(ritmoDela(r)).tudo) + '.' : 'Sem o teste: o plano usa um ritmo médio.';
      if(t === 'ciclos'){
        const base = function(o){ return [o.modo, o.modo === 'ciclos' ? o.ciclosModo || 'ubique' : o.modo === 'sequencia' ? PE.porVez(o) : null]; }, d0 = a.cicloDur || {}, d1 = r.cicloDur || {}, cs = PE.ciclosDe(R.px);
        if(JSON.stringify(base(a)) !== JSON.stringify(base(r))) return 'De ' + nomeCiclos(a) + ' para ' + nomeCiclos(r) + '.';
        if(r.modo === 'sequencia') return 'A fila das matérias passa a ser ' + PE.filaSeq(r).join(', ') + '.';
        const dv = cs.filter(function(c){ return JSON.stringify(d0[c.n] || null) !== JSON.stringify(d1[c.n] || null); }).map(function(c){ return 'o ciclo ' + c.n + (d1[c.n] ? ' passa a durar ' + durTxt(d1[c.n]) : ' volta à duração do plano'); }).join(', e ');
        const divs = a.ciclosModo === 'meus' && JSON.stringify(a.ciclosMeus) !== JSON.stringify(r.ciclosMeus) ? 'Os seus ciclos têm uma nova montagem.' : '';
        return [divs, dv ? dv.charAt(0).toUpperCase() + dv.slice(1) + '.' : ''].filter(Boolean).join(' ');
      }
      if(t === 'semana'){
        const h0 = hm(PE.horasSemana(a) * 60), h1 = hm(PE.horasSemana(r) * 60), md = [0, 1, 2, 3, 4, 5, 6].filter(function(d){ return (a.porDia[d] || 0) !== (r.porDia[d] || 0); });
        const outros = [0, 1, 2, 3, 4, 5, 6].some(function(d){ return a.grade[d].replace(/[^e]/g, '.') !== r.grade[d].replace(/[^e]/g, '.'); });
        return [h0 !== h1 ? 'De ' + h0 + ' para ' + h1 + ' de estudo por semana.' : outros ? 'Os horários de estudo da semana mudaram (' + h1 + ' por semana).' : '',
          md.length ? 'Matérias por dia: ' + PE.ordemSemana(a).filter(function(d){ return md.indexOf(d) >= 0; }).map(function(d){ return PE.SEMANA[d] + ', de ' + (a.porDia[d] || 0) + ' para ' + (r.porDia[d] || 0); }).join('; ') + '.' : ''].filter(Boolean).join(' ');
      }
      const ent = PE.MATS.filter(function(s){ return r.falcon[s] && !a.falcon[s]; }), sai = PE.MATS.filter(function(s){ return !r.falcon[s] && a.falcon[s]; });
      return [ent.length ? 'Com a Falcon agora: ' + ent.join(', ') + '.' : '', sai.length ? 'Pelo seu material agora: ' + sai.join(', ') + '.' : ''].filter(Boolean).join(' ');
    }).filter(Boolean).join(' ');
  }
  function faixaMuda(){
    const R = pendente(), a = PE.A(); if(!R) return '';
    const s = R.sim, igual = s && PE.mesAno(s.fimAntes) === PE.mesAno(s.fimDepois);
    return '<div class="pe-muda" role="status"><div class="pe-muda-t"><span class="s-label">Mudança por confirmar</span><b>' + esc(oQueMuda(a, R)) + '</b>' +
      '<p>' + (s ? igual ? 'O plano continua terminando em <b>' + PE.mesAno(s.fimDepois) + '</b>. ' : 'Hoje o plano termina em <b>' + PE.mesAno(s.fimAntes) + '</b>; com a mudança, em <b>' + PE.mesAno(s.fimDepois) + '</b>. ' : '') +
      (R.muda[0] === 'ritmo' ? 'O que você já fez fica; as próximas datas seguem ' + (R.r.teste ? 'o seu ritmo de agora.' : 'o ritmo médio.') : 'Nada reinicia: o que você já fez fica e conta, e a mudança vale a partir de hoje.') + '</p></div>' +
      '<div class="pe-muda-a"><button class="btn-primary btn-sm" data-acao="mudaOk">Confirmar a mudança</button><button class="btn-ghost btn-sm" data-acao="mudaNao">Desfazer</button></div></div>';
  }
  PE.ACOES.mudaOk = function(){
    const R = pendente(), a = PE.A(); if(!R) return;
    const motivo = oQueMuda(a, R), tipo = R.muda[0], ap = aplicador(valores(R)), antes = PE.P.fim;
    delete ST.rasc[ST.persona];
    if(PE.mudarPlano) PE.mudarPlano(a, { tipo: tipo, titulo: (PE.TIT_MUDANCA || {})[tipo], txt: motivo, aplica: ap }, motivo);
    else { ap(a); PE.recalcular(motivo, true); }
    const y = window.scrollY; PE.render(); window.scrollTo(0, y);
    PE.toast('Mudança confirmada. ' + (PE.mesAno(antes) === PE.mesAno(PE.P.fim) ? 'O plano continua terminando em ' + PE.mesAno(PE.P.fim) : 'O plano agora termina em ' + PE.mesAno(PE.P.fim)) + '. A marca está no Cronograma.');
  };
  PE.ACOES.mudaNao = function(){
    delete ST.rasc[ST.persona]; if(ST.rt && ST.rt.fase === 'fim') ST.rt = null;
    const y = window.scrollY; PE.render(); window.scrollTo(0, y); PE.toast('Desfeito: o plano está como antes.');
  };

  // os rótulos de cada escolha, iguais aos da tela: a Sala da diretora mostra a resposta com as mesmas palavras
  const ROT = PE.FORM_ROT = {
    periodo: { manha: 'De manhã', tarde: 'À tarde', noite: 'À noite', varia: 'Varia de dia para dia' },
    questoesPrep: { objetivas: 'Faço questões objetivas (Certo ou Errado)', discursivas: 'Faço discursivas', ambas: 'Faço questões objetivas (Certo ou Errado) e discursivas', poucas: 'Fiz poucas questões durante a preparação', nao: 'Não faço questões durante a preparação' },
    feriadosModo: { sim: 'Sim', alguns: 'Em alguns', nao: 'Não' },
    correcao: { sim: 'Sim, tenho correção profissional', nao: 'Não tenho' },
    aquisicao: { fisico: 'Livro físico, comprado', pdf: 'PDF', kindle: 'Kindle ou outro leitor digital', biblioteca: 'Biblioteca', sebo: 'Sebo (livro usado)' },
    idiomaProva: { ESP: 'Espanhol', FRA: 'Francês', ambos: 'Os dois', nsei: 'Ainda não sei' },
    nivelIdioma: { basico: 'Básico', intermediario: 'Intermediário', avancado: 'Avançado', fluente: 'Fluente' },
    flashQuando: { auto: 'Deixar a plataforma escolher', cab: 'No começo do dia', fim: 'Depois de estudar', duas: 'Duas vezes' },
    ciclosModo: { ubique: 'Ciclo Ubique · recomendação do diplomata Marcílio Falcão', meus: 'Montar meus ciclos' }
  };

  // o campo aberto de cada passo, com exemplos tirados das perguntas do formulário original (PERGUNTAS-FORMULARIO.md)
  const ABERTOS = PE.ABERTOS = {
    plano: { ex: ['Por que esse prazo (uma prova que quero fazer, um momento da vida)', 'As matérias que já domino, e por quê', 'O que espero do plano'] },
    texto: { t: 'O que mais preocupa você hoje como candidato?', ex: ['Tenho dúvida se consigo passar algum dia', 'Meu nível de idiomas está abaixo dos outros candidatos', 'Tenho dificuldade de cumprir uma rotina', 'Acho que não sei estudar, ou que poderia estudar melhor', 'O volume do edital me assusta', 'Meus pontos fortes e o que me ajuda a estudar', 'Um trabalho meu que ajuda em alguma matéria'] },
    historia: { ex: ['Como foi a prova: o que deu certo e o que não deu', 'Os temas em que sei que tenho lacunas (já me avaliei por questões ou simulados?)', 'Se rendo mais nas objetivas ou nas discursivas, e por quê'] },
    semana: { ex: ['O que, na minha vida hoje, atrapalha os estudos', 'Os dias que costumam variar', 'Como fica a semana quando o trabalho aperta'] },
    hoje: { ex: ['O que eu faço durante e depois de uma leitura', 'Se faço resumos, mapas mentais ou fichamentos', 'Como eu me organizo hoje: metas de leitura, ciclos, atualidades, revisões e questões', 'Se prefiro estudar lendo ou com aula'] },
    datas: { ex: ['Épocas do ano em que tenho menos tempo', 'Uma mudança que vem por aí (casa, trabalho, família)'] },
    materiais: { ex: ['Um curso que sinto falta de fazer logo, e para qual matéria', 'Cursos que comecei e não terminei', 'Livros que já li'] },
    jeito: { ex: ['Técnicas que eu gostaria de conhecer melhor', 'Como faço as revisões hoje', 'Por que prefiro estudar em ciclos ou tudo junto'] },
    ritmo: { ex: ['As matérias em que tenho mais facilidade, e por quê', 'As matérias em que tenho mais dificuldade, e por quê', 'Como me senti no teste'] },
    redacao: { ex: ['Como está cada idioma estrangeiro meu', 'Como costumo estudar os idiomas'] },
    pedido: { t: 'Quer contar mais alguma coisa à diretora?', ex: ['O que quero tratar no acompanhamento (planejamento, livros, organização, técnicas, questões, escrita)', 'Horários bons para as conversas de acompanhamento', 'Outro assunto que acho importante'] }
  };
  ABERTOS.rotulo = function(id){ return ABERTOS[id].t || 'Quer contar mais alguma coisa sobre isso?'; };
  function aberto(a, id){
    const x = ABERTOS[id], v = (a.abertos || {})[id] || '';
    return '<section class="pe-fbloco pe-aberto"><h3>' + esc(ABERTOS.rotulo(id)) + '</h3>' +
      '<p class="pe-mini">Opcional. O plano considera este texto junto com o que você marcou, e a diretora pedagógica lê do jeito que você escreveu. Os botões são exemplos do que costuma ajudar.</p>' +
      '<div class="pe-ops pe-aberto-ex">' + x.ex.map(function(e){ return '<button class="pe-chip" data-acao="abertoDica" data-v="' + id + '|' + esc(e) + '">' + esc(e) + '</button>'; }).join('') + '</div>' +
      '<textarea class="pe-in pe-aberto-txt" id="ab-' + id + '" data-muda="aberto" data-v="' + id + '" rows="3" data-escreve="aberto" placeholder="Escreva aqui, se quiser">' + esc(v) + '</textarea></section>';
  }
  PE.ACOES.aberto = function(b){ const a = PE.A(); a.abertos = a.abertos || {}; if(b.value.trim()) a.abertos[b.dataset.v] = b.value; else delete a.abertos[b.dataset.v]; };
  PE.ACOES.abertoDica = function(b){
    const p = b.dataset.v.split('|'), t = PE.$('#ab-' + p[0]); if(!t) return;
    t.value = t.value.replace(/\s*$/, '') + (t.value.trim() ? '\n' : '') + p[1] + ': '; t.focus(); PE.ACOES.aberto(t);
  };

  PE.TELAS.form = function(el){
    const R0 = rasc(); if(R0 && !R0.muda.length) delete ST.rasc[ST.persona];   // rascunho sem mudança: começa limpo, do plano de agora
    const a = A(), andando = emAndamento(PE.A());
    // o passo que sumiu (a pessoa marcou que está começando) dá lugar ao seguinte
    if(!visivel(a, ST.form)){ ST.form = Math.min(IDS.length - 1, ST.form + 1); PE.marcaPasso(); }
    const n = ST.form, vis = passosDe(a), pos = vis.indexOf(n);
    const ped = a.pedido || {};
    let h = '<div class="pe-page"><div class="s-label">Plano de estudos</div><div class="pe-form-cab"><h1 class="s-title">Formulário</h1><span class="pe-salvo" id="peSalvo" role="status">' + PE.salvoTxt() + '</span></div>' +
      (ped.status === 'reaberto' ? '<div class="pe-aviso at" style="margin-bottom:1.4rem"><div><b>A diretora pedagógica reabriu o seu formulário' + (ped.reabertoEm ? ' em ' + PE.dataCurta(ped.reabertoEm) : '') + '.</b>' + (ped.notaReab ? ' Nota da Andrea: "' + esc(ped.notaReab) + '"' : '') + ' Está tudo preenchido como você deixou: mude o que precisar e peça de novo no último passo.</div></div>' : '') +
      (andando && ped.status !== 'reaberto' ? '<p class="pe-mini pe-andando">O seu plano já está em andamento. Mude a resposta que quiser: <b>nada reinicia</b>. O que você já fez fica, e a mudança vale a partir de hoje.</p>' : '') +
      '<div class="pe-form"><nav class="pe-passos">' +
      vis.map(function(i, k){ const p = PASSOS[i]; return '<button class="pe-passo' + (i === n ? ' on' : k < pos ? ' ok' : '') + '" data-acao="passo" data-v="' + i + '"><i>' + (k < pos ? PE.CHECK : k + 1) + '</i><span>' + p[0] + '<small>' + p[1] + '</small></span></button>'; }).join('') +
      '</nav><div class="pe-fcard">' + ETAPA[IDS[n]](a) + aberto(a, IDS[n]) + faixaMuda() +
      '<div class="pe-fnav">' + (pos > 0 ? '<button class="btn-ghost" data-acao="passo" data-v="' + vis[pos - 1] + '">Voltar</button>' : '<span></span>') +
      '<span class="pe-mini">' + (andando ? 'Dá para mudar qualquer resposta: o plano segue de onde você está.' : 'Dá para voltar a qualquer passo: o plano se refaz sozinho.') + '</span>' +
      (pos < vis.length - 1 ? '<button class="btn-primary" data-acao="passo" data-v="' + vis[pos + 1] + '">Continuar</button>' : '<span></span>') + '</div></div></div></div>';
    el.innerHTML = h;
    if(IDS[n] === 'semana') ligaGrade('grade', 'grade');
    if(IDS[n] === 'hoje') ligaGrade('gradeHoje', 'hoje');
    if(IDS[n] === 'datas') ligaCal();
    if(IDS[n] === 'historia') ligaJa();
    if(IDS[n] === 'redacao') ligaContador();
    if(IDS[n] === 'ritmo') ligaLeitura();
  };
  PE.ACOES.passo = function(b){ ST.form = +b.dataset.v; PE.marcaPasso(); PE.render(); window.scrollTo(0, 0); };
  const cab = function(t, txt){ const vis = passosDe(A()); return '<span class="s-label">Passo ' + (vis.indexOf(ST.form) + 1) + ' de ' + vis.length + '</span><h2>' + t + '</h2>' + (txt ? '<p class="pe-lead">' + txt + '</p>' : ''); };
  const op = function(acao, v, on, txt, sub){ return '<button class="pe-op' + (on ? ' on' : '') + '" data-acao="' + acao + '" data-v="' + v + '" aria-pressed="' + !!on + '">' + txt + (sub ? '<small>' + sub + '</small>' : '') + '</button>'; };
  const bloco = function(titulo, dica, corpo){ return '<section class="pe-fbloco"><h3>' + titulo + '</h3>' + (dica ? '<p class="pe-mini" style="margin:-.2rem 0 .8rem">' + dica + '</p>' : '') + corpo + '</section>'; };
  const caixa = function(acao, v, on, txt){ return '<label class="pe-caixa"><input type="checkbox" data-muda="' + acao + '" data-v="' + v + '"' + (on ? ' checked' : '') + '><span>' + txt + '</span></label>'; };
  const SVG_BUSCA = '<svg class="input-group-icon" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
  const SVG_SETA = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 6 15 12 9 18"/></svg>';
  const SVG_LINK = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-1px"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
  const ETAPA = {};
  const refaz = function(){ confereRascunho(); PE.recalcular(null, true); const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  // o nível que vale em cada idioma e de onde veio: o exercício (teste) ganha do declarado (F1: PE.nivelDe;
  // enquanto não existe, a mesma regra aqui)
  const NV_ROT = function(n){ return (PE.NIVEL_IDIOMA || {})[n] || { fluente: 'fluente', nenhum: 'não sei' }[n] || n; };
  const nivelDe = function(a, sig){
    if(PE.nivelDe) return PE.nivelDe(a, sig);
    const t = a.redacao && a.redacao.niveis && a.redacao.niveis[sig];
    if(t) return { nivel: t, fonte: 'teste' };
    const d = a.niveis && a.niveis[sig];
    return d && d !== 'nenhum' ? { nivel: d, fonte: 'declarado' } : { nivel: 'basico', fonte: 'padrao' };
  };
  PE.FORM_NIVEL = nivelDe;

  // ── v6 · 0. O seu plano (retorno 5, D3/D4): com prazo definido (o plano clássico, primeiro) ou sob medida, e para
  // quais matérias ──
  const ANOS_PRAZO = [1, 1.5, 2, 3];
  const anosTxt = function(x){ x = +x; return x === 1 ? '1 ano' : x === 1.5 ? '1 ano e meio' : x === 0.5 ? '6 meses' : x % 1 ? dec(x, 1) + ' anos' : x + ' anos'; };
  // o modo do plano (F1: a.planoModo); nas pessoas antigas, sem o campo: com duração e sem teste = com prazo
  const modoDe = PE.FORM_MODO = function(a){ return a.planoModo || (a.duracao && !a.teste ? 'prazo' : 'medida'); };
  // as matérias do plano (F1: PE.matsDoPlano); sem ela, a lista escolhida ou todas
  // o ritmo da pessoa (do teste, ou o médio sem ele). Com prazo, o motor acelera a.ritmo para caber: aqui vale o dela
  const ritmoDela = function(a){ return PE.ritmoProprio ? PE.ritmoProprio(a) : (a._ritmoTeste || a.ritmo); };
  const matsPlano = function(a){ return PE.matsDoPlano ? PE.matsDoPlano(a) : (a.materias || TODAS); };
  const matsConteudo = function(a){ const ms = matsPlano(a); return PE.MATS.filter(function(s){ return ms.indexOf(s) >= 0; }); };
  // o prazo em palavras: "2 anos" ou "até a 1ª fase do CACD 2028 (26/03/2028, data estimada)"
  PE.FORM_PRAZO_TXT = function(a){
    if(modoDe(a) !== 'prazo') return 'Sob medida, no seu ritmo';
    const d = a.duracao || { anos: 2 };
    if(d.ateProva){ const pv = PE.provaDe ? PE.provaDe(+d.ateProva) : null; return 'Com prazo definido: até a 1ª fase do CACD ' + d.ateProva + (pv ? ' (' + PE.dataCurta(pv.fase1) + (pv.oficial ? '' : ', data estimada') + ')' : ''); }
    return 'Com prazo definido: ' + anosTxt(d.anos || 2);
  };
  // ── v7 (R7-7): o resultado em palavras, sem a mecânica. O texto do tipo de plano é um só: PE.promessaPlano (F1) ──
  function promessaHtml(a, semNum){
    const P = PP(), p = P ? PE.promessaPlano(PA(), P) : null;
    // aqui a pessoa está no formulário: a dica aponta o passo (nas outras telas, ela manda para Ajustar o plano)
    // quando as horas de hoje levam o plano além da data escolhida, a dica diz as duas datas e as duas saídas
    const mt = (P && P.meta) || {}, alem = modoDe(a) === 'prazo' && mt.fimAlvo && PE.difDias(mt.fimAlvo, P.fim) > 7, pv = alem && mt.ateProva && PE.provaDe ? PE.provaDe(+mt.ateProva) : null;
    const dica = !PE.temHoras(a) ? null : alem ? (pv ? 'A 1ª fase do CACD ' + mt.ateProva + ' é em ' + PE.dataCurta(pv.fase1) + (pv.oficial ? '' : ' (data estimada)') : 'A data que você escolheu é ' + PE.dataCurta(mt.fimAlvo)) + ', e com as horas de hoje o plano termina em ' + PE.mesAno(P.fim) + '. Para chegar antes, ponha mais horas no passo Sua semana; ou escolha ' + (pv ? 'a prova seguinte' : 'uma data mais longe') + ' e estude com mais calma.'
      : modoDe(a) !== 'prazo' ? null : p && p.dica && p.dica.indexOf('Ajustar o plano') < 0 ? p.dica : 'Quer mais tempo para cada tema? Ponha mais horas no passo Sua semana ou escolha uma data mais longe.';
    const k = [['O plano termina em', fimTxt(), !PE.temHoras(a) ? 'aparece quando você pintar a sua semana' : modoDe(a) !== 'prazo' ? 'no seu ritmo' : alem ? 'com as horas de hoje' : 'na data que você escolheu'], ['Horas por semana', PE.temHoras(a) ? hm(PE.horasSemana(a) * 60) : '—', 'as do passo Sua semana']];
    return '<div class="pe-prom">' + (p ? '<h4>' + esc(p.titulo) + '</h4><p class="pe-prom-lead">' + esc(p.lead) + '</p>' +
        ((p.itens || []).length ? '<ul>' + p.itens.map(function(i){ return '<li><b>' + esc(i.t) + '</b><span>' + esc(i.txt) + '</span></li>'; }).join('') + '</ul>' : '') +
        (dica ? '<p class="pe-prom-dica">' + esc(dica) + '</p>' : '')
      : '<h4>' + esc(PE.FORM_PRAZO_TXT(a)) + '</h4><p class="pe-prom-lead">O edital inteiro das matérias que você escolheu, na profundidade que o seu tempo permite.</p>') +
      (semNum ? '' : '<dl class="pe-prom-k">' + k.map(function(x){ return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd><span>' + x[2] + '</span></div>'; }).join('') + '</dl>') + '</div>';
  }
  // por onde a pessoa estuda cada matéria: pela Falcon (unidades) ou pelo material dela (capítulos). Aparece aqui e em Seus materiais
  PE.FORM_PROFUNDIDADE = function(a){
    const ms = matsConteudo(a), com = ms.filter(function(s){ return a.falcon[s]; }), sem = ms.filter(function(s){ return !a.falcon[s]; });
    const card = function(tit, l, txt){ return l.length ? '<div class="pe-cv-c"><b>' + tit + '</b><span class="pe-cv-mats">' + l.map(function(s){ return '<span class="pe-chip" style="--cor:' + (PE.COR[s] || 'var(--accent)') + '" title="' + esc(PE.NOME[s]) + '">' + s + '</span>'; }).join('') + '</span><p>' + txt + '</p></div>' : ''; };
    return '<div class="pe-cv">' + card('Com a Falcon', com, 'Unidade por unidade: o texto, as aulas no lugar delas e as questões, tudo na mesma página.') +
      card('No seu material', sem, 'Capítulo por capítulo, na ordem da Falcon, no curso ou no livro que você escolher. Cada capítulo mostra o tópico do edital ligado a ele.') + '</div>' +
      (PE.idiomas2 && matsPlano(a).some(function(s){ return PE.IDIOMAS.indexOf(s) >= 0; }) ? '<p class="pe-mini" style="margin:.7rem 0 0">Os idiomas vão em blocos de cerca de 1 hora, espalhados na semana.</p>' : '');
  };
  ETAPA.plano = function(a){
    const md = modoDe(a), d = a.duracao || {}, ms = a.materias, andando = emAndamento(PE.A()), R = pendente();
    let h = cab('O seu plano', 'Duas perguntas: até quando vai este plano e para quais matérias. ' + (andando ? 'Se a sua vida mudou, mude aqui: o plano segue de onde você está.' : 'Dá para mudar depois, a qualquer hora.'));
    // 1. o modo: com prazo definido vem primeiro (é o plano clássico)
    let corpo = '<div class="pe-duas pe-modo">' + op('planoModo', 'prazo', md === 'prazo', 'Com prazo definido', 'Você escolhe a data e o plano distribui o edital inteiro até ela. Bom para quem tem uma prova em vista ou gosta de uma data no horizonte.') +
      op('planoModo', 'medida', md === 'medida', 'Sob medida', 'O plano segue o tempo que você leva em cada tema e mostra quando você termina. Bom para quem quer que o estudo dê a data.') + '</div>';
    if(md === 'prazo'){
      const outra = !d.ateProva && d.anos && ANOS_PRAZO.indexOf(+d.anos) < 0, de = R && R.muda.indexOf('estrategia') >= 0 ? PE.HOJE : d.desde || a.inicio, ano0 = +String(de).slice(0, 4);
      const provas = (PE.CACD || []).filter(function(x){ const pv = PE.provaDe ? PE.provaDe(x.ano) : x; return pv && PE.difDias(de, pv.fase1) >= 90 && x.ano <= ano0 + 4; }).map(function(x){ return PE.provaDe ? PE.provaDe(x.ano) : x; });
      corpo += '<div class="field pe-prazo-esc"><label class="label">Até quando</label><div class="pe-ops">' +
        ANOS_PRAZO.map(function(x){ return op('prazoAnos', x, !d.ateProva && +d.anos === x, anosTxt(x)); }).join('') +
        '<span class="pe-op' + (outra ? ' on' : '') + ' pe-op-campo">Outra: <input class="pe-in pe-num" type="number" min="0.5" step="0.5" value="' + (outra ? d.anos : '') + '" data-muda="prazoOutra" aria-label="Outra duração, em anos"> anos</span>' +
        '<span class="pe-op' + (d.ateProva ? ' on' : '') + ' pe-op-campo">Até a prova de <select class="pe-in pe-prazo-sel" data-muda="prazoProva" aria-label="Até a prova de qual ano"><option value="">escolha</option>' +
        provas.map(function(pv){ return '<option value="' + pv.ano + '"' + (+d.ateProva === pv.ano ? ' selected' : '') + '>' + pv.ano + ' · 1ª fase em ' + PE.dataCurta(pv.fase1) + (pv.oficial ? '' : ' (estimada)') + '</option>'; }).join('') + '</select></span></div>' +
        '<span class="field-help">O prazo conta a partir de ' + (de === PE.HOJE ? 'hoje' : PE.dataCurta(de)) + '. Até o edital sair, a data da prova é estimada (' + PE.REGRA_ESTIMADA + ').</span></div>';
    }
    corpo += promessaHtml(a);
    h += bloco('Como você quer o plano?', 'Os dois jeitos passam pelo edital inteiro das matérias que você escolher. O que muda é quem marca o passo: a data ou o seu ritmo.', corpo);
    // 2. as matérias
    let mc = '<div class="pe-duas">' + op('matsModo', 'todas', !ms, 'Todas as do CACD', 'as 8 matérias, Português e os idiomas') + op('matsModo', 'algumas', !!ms, 'Só algumas', 'por exemplo, só História do Brasil e História Mundial') + '</div>';
    if(ms) mc += '<div class="pe-ops pe-mats-esc" style="margin-top:.9rem">' + TODAS.map(function(s){ return '<button class="pe-chip' + (ms.indexOf(s) >= 0 ? ' on' : '') + '" data-acao="matPlano" data-v="' + s + '" aria-pressed="' + (ms.indexOf(s) >= 0) + '">' + esc(curto(s)) + '</button>'; }).join('') + '</div>' +
      '<p class="pe-efeito"><b>No seu plano:</b> ' + esc(ms.map(curto).join(', ')) + ', com todo o seu tempo de estudo. As telas, o Cronograma e o PDF mostram só essas matérias' + (ms.some(function(s){ return PE.IDIOMAS.indexOf(s) >= 0; }) ? '' : '; sem idioma escolhido, a semana não tem blocos de idioma') + '.</p>';
    h += bloco('Para quais matérias é o plano?', '', mc);
    // 3. por onde estuda cada matéria
    h += bloco('Por onde você estuda cada matéria', 'Sai do que você tem na Falcon e dos cursos e livros que indicar no passo Seus materiais.', PE.FORM_PROFUNDIDADE(a) + '<div class="pe-acts" style="margin-top:.8rem"><button class="btn-ghost btn-sm" data-acao="passo" data-v="' + IDS.indexOf('materiais') + '">Marcar o que você tem</button></div>');
    return h;
  };
  PE.ACOES.planoModo = function(b){ const a = A(); a.planoModo = b.dataset.v; if(a.planoModo === 'prazo' && !a.duracao) a.duracao = { anos: ANOS_PRAZO.indexOf(+a.metaAnos) >= 0 ? +a.metaAnos : 2 }; refaz(); };
  PE.ACOES.prazoAnos = function(b){ const a = A(); a.planoModo = 'prazo'; a.duracao = { anos: +b.dataset.v }; refaz(); };
  PE.ACOES.prazoOutra = function(b){ const v = +String(b.value).replace(',', '.'); if(!v) return; const a = A(); a.planoModo = 'prazo'; a.duracao = { anos: Math.max(0.5, Math.min(10, Math.round(v * 2) / 2)) }; refaz(); };
  PE.ACOES.prazoProva = function(b){ if(!b.value) return; const a = A(); a.planoModo = 'prazo'; a.duracao = { ateProva: +b.value }; refaz(); };
  PE.ACOES.matsModo = function(b){
    const a = A();
    if(b.dataset.v === 'todas'){ if(a.materias) a._materiasGuardadas = a.materias; a.materias = null; }
    else a.materias = (a._materiasGuardadas || ['HB', 'HM']).slice();
    refaz();
  };
  PE.ACOES.matPlano = function(b){
    const a = A(), s = b.dataset.v, l = (a.materias || []).slice(), i = l.indexOf(s);
    if(i >= 0){ if(l.length === 1){ PE.toast('O plano precisa de pelo menos uma matéria.'); return; } l.splice(i, 1); } else l.push(s);
    a.materias = TODAS.filter(function(x){ return l.indexOf(x) >= 0; }); refaz();
  };

  // ── 1. texto livre ──
  ETAPA.texto = function(a){
    const ex = ['Tenho filhos?', 'Cuido da casa?', 'Sou casado(a)?', 'Já li o edital?', 'Meu tempo livre', 'Minha formação', 'Já me formei?', 'Meu trabalho', 'O que eu quero'];
    const pode = !emAndamento(PE.A()) && !ctxP().soLer;
    let h = cab('Conte sobre você, do seu jeito', 'Escreva como se estivesse conversando com a sua mentora. ' + (pode ? 'A plataforma lê o texto e preenche os próximos passos; depois você confere cada um antes de pedir o plano.' : 'A diretora pedagógica lê este texto do jeito que você escreveu.') + ' Os botões abaixo são lembretes do que costuma ajudar.');
    h += '<div class="pe-ops" style="margin-bottom:.7rem">' + ex.map(function(x){ return '<button class="pe-chip" data-acao="dica" data-v="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>';
    h += '<textarea class="pe-in" id="txtLivre" data-muda="txtLivre" data-escreve="txtLivre" style="min-height:220px">' + esc(a.apresentacao) + '</textarea>' + (pode ? autoHtml(a) : '');
    // o que só existe neste passo; o resto do que a pessoa contou vai para os passos seguintes
    const esc2 = function(campo, o){ return '<div class="pe-ops">' + Object.keys(o).map(function(k){ return op('sobre', campo + '|' + k, String(a[campo]) === k, o[k]); }).join('') + '</div>'; };
    h += bloco('Sobre você', 'O plano usa a formação e a meta; a diretora pedagógica lê o resto. Pode deixar em branco o que não quiser contar.',
      '<div class="field"><label class="label">Sua formação</label>' + esc2('formacao', FORMACAO) + '</div>' +
      '<div class="field" style="margin-top:1rem"><label class="label">A graduação</label>' + esc2('graduacao', { concluida: 'Já concluí', cursando: 'Estou cursando' }) + '</div>' +
      '<div class="field" style="margin-top:1rem"><label class="label">Trabalho</label>' + esc2('trabalho', { integral: 'Tempo integral', meio: 'Meio período', nao: 'Não trabalho' }) + '</div>' +
      '<div class="field" style="margin-top:1rem"><label class="label">Filhos</label>' + esc2('filhos', { nao: 'Não', sim: 'Sim' }) + '</div>' +
      '<div class="field" style="margin-top:1rem"><label class="label">Cuida de alguém da família?</label>' + esc2('cuida', { nao: 'Não', sim: 'Sim' }) + '</div>' +
      '<div class="field" style="margin-top:1rem"><label class="label" for="metaAnos">Em quantos anos você gostaria de passar?</label><input class="pe-in pe-num" id="metaAnos" type="number" min="0.5" max="15" step="0.5" style="max-width:110px" value="' + (a.metaAnos || '') + '" data-muda="metaAnos"><span class="field-help">Opcional. É a sua vontade, não um compromisso.</span></div>');
    return h;
  };
  PE.familiaTxt = function(a){ return [a.filhos === 'sim' ? 'tem filhos' : '', a.cuida === 'sim' ? 'cuida de alguém da família' : ''].filter(Boolean).join(' e '); };
  // anotação da reunião: graduado ou graduando
  PE.GRADUACAO = { concluida: 'graduação concluída', cursando: 'graduação em curso' };
  const NOME_FLASH = PE.NOME_FLASH = { falcon: 'na Falcon', anki: 'no Anki', remnote: 'no RemNote', quizlet: 'no Quizlet', outros: 'em outro aplicativo', nao: 'não usa' };
  PE.ACOES.dica = function(b){ const t = PE.$('#txtLivre'); t.value = t.value.replace(/\s*$/, '') + '\n' + b.dataset.v.replace('?', ':') + ' '; t.focus(); A().apresentacao = t.value; };
  PE.ACOES.txtLivre = function(b){ A().apresentacao = b.value; };
  PE.ACOES.sobre = function(b){ const p = b.dataset.v.split('|'), a = A(); a[p[0]] = a[p[0]] === p[1] ? null : p[1]; refaz(); };
  PE.ACOES.metaAnos = function(b){ const v = +String(b.value).replace(',', '.'); A().metaAnos = v ? Math.max(0.5, Math.min(15, Math.round(v * 2) / 2)) : null; refaz(); };

  // ── o preenchimento automático (Andrea, maquete v7; no ar em 13/12/2026) ──
  // A função preencher-formulario-plano lê o texto e devolve só o que a pessoa disse. Aqui, cada resposta entra no campo que
  // está em branco; o que a pessoa já marcou à mão fica. a.auto guarda o que veio do texto: com ele a tela mostra a lista,
  // "Desfazer" tira só isso, e um texto novo substitui o que o anterior tinha posto (nunca o que a pessoa mudou depois).
  const canon = function(x){ return JSON.stringify(x == null ? null : x, function(k, v){ return v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce(function(o, y){ o[y] = v[y]; return o; }, {}) : v; }); };
  const SEM = { flash: 'falcon', modo: 'ciclos' };   // os campos que já nascem com uma resposta
  const gradeVazia = function(){ return Array(7).fill('.'.repeat(PE.SLOTS)); };
  const autoLe = function(a, k){ return k.indexOf('niveis.') === 0 ? (a.niveis || {})[k.slice(7)] : k === 'prazo' ? (a.planoModo === 'prazo' ? a.duracao : null) : a[k]; };
  const autoVago = function(a, k){ const v = autoLe(a, k); return k === 'grade' ? !/[^.]/.test((v || []).join('')) : v == null || v === (SEM[k] || ''); };
  function autoPoe(a, k, v){
    if(k.indexOf('niveis.') === 0){ a.niveis = Object.assign({}, a.niveis); a.niveis[k.slice(7)] = v; }
    else if(k === 'prazo'){ a.planoModo = v ? 'prazo' : 'medida'; a.duracao = v; }
    else a[k] = v;
    if(k === 'ponto' && v === 'meio' && !a.estudado) a.estudado = jaNovo(a);
  }
  // como cada resposta aparece na lista
  const AUTO = {
    formacao: ['Formação', function(v){ return FORMACAO[v]; }], graduacao: ['Graduação', function(v){ return { concluida: 'concluída', cursando: 'em curso' }[v]; }], trabalho: ['Trabalho', function(v){ return TRABALHO[v]; }],
    filhos: ['Filhos', simNao], cuida: ['Cuida de alguém da família', simNao], metaAnos: ['Quer passar em', function(v){ return anosTxt(v); }],
    prazo: ['Plano', function(v){ return 'até a prova de ' + v.ateProva; }], materias: ['Matérias', function(v){ return v.map(curto).join(', '); }],
    ponto: ['No edital', function(v){ return { comeco: 'começando agora', meio: 'já estuda, ainda sem fechar', volta: 'já estudou inteiro' }[v]; }], nivel: ['No CACD', function(v){ return PE.NIVEIS[v]; }],
    estudaDesde: ['Estuda desde', function(v){ return v.length === 4 ? v : PE.mesAno(v + '-01'); }], idade: ['Idade', function(v){ return v.n + ' anos'; }],
    grade: ['Sua semana', function(v){ const e = v.reduce(function(t, g){ return t + PE.gradeMin(g); }, 0), w = v.reduce(function(t, g){ return t + PE.gradeMin(g, 'w'); }, 0); return [e ? hm(e) + ' de estudo' : '', w ? hm(w) + ' de trabalho' : ''].filter(Boolean).join(' e '); }],
    periodo: ['Rende mais', function(v){ return ROT.periodo[v].toLowerCase(); }], questoesPrep: ['Questões', function(v){ return { objetivas: 'objetivas', discursivas: 'discursivas', ambas: 'objetivas e discursivas', poucas: 'poucas', nao: 'não faz' }[v]; }],
    feriadosModo: ['Estuda nos feriados', simNao], flash: ['Flashcards', function(v){ return NOME_FLASH[v]; }], modo: ['Jeito', function(v){ return v === 'integrado' ? 'todas as matérias na semana' : v === 'sequencia' ? 'em sequência' : 'em ciclos'; }],
    correcao: ['Correção profissional', simNao], idiomaProva: ['Terceiro idioma', function(v){ return ROT.idiomaProva[v].toLowerCase(); }],
    provas: ['Provas', function(v){ return v.map(function(p){ return 'CACD ' + p.ano; }).join(', '); }], datas: ['Datas', function(v){ return v.map(function(d){ return d.nome + ' (' + PE.dataCurta(d.de) + (d.ate !== d.de ? ' a ' + PE.dataCurta(d.ate) : '') + ')'; }).join(', '); }],
    cursos: ['Cursos', function(v){ return v.map(function(c){ const r = c.ref ? refC(c.ref) : null; return r ? r.empresa + ' · ' + (c.mats || r.mats).map(curto).join(', ') : c.livre; }).join('; '); }],
    livros: ['Livros', function(v){ return v.map(function(l){ const o = l.id ? PE.livroDe(l.id) : null; return o ? o.t : l.livre; }).join('; '); }]
  };
  function simNao(v){ return v === 'sim' ? 'sim' : 'não'; }
  const autoNome = function(k){ return k.indexOf('niveis.') === 0 ? [NOME_L[k.slice(7)].charAt(0).toUpperCase() + NOME_L[k.slice(7)].slice(1), function(v){ return ROT.nivelIdioma[v].toLowerCase(); }] : AUTO[k]; };
  // o que veio do texto e continua como veio
  function autoItens(a){
    const x = a.auto || {}, l = [];
    Object.keys(x.c || {}).forEach(function(k){ if(canon(autoLe(a, k)) === canon(x.c[k])) l.push({ k: k, v: x.c[k] }); });
    Object.keys(x.add || {}).forEach(function(k){ const tem = (a[k] || []).map(canon), v = x.add[k].filter(function(i){ return tem.indexOf(canon(i)) >= 0; }); if(v.length) l.push({ k: k, v: v, lista: true }); });
    const ordem = Object.keys(AUTO); return l.sort(function(p, q){ return (ordem.indexOf(p.k) + 99) % 99 - (ordem.indexOf(q.k) + 99) % 99; });
  }
  function autoDesfaz(a){
    autoItens(a).forEach(function(i){
      if(i.lista){ const fora = i.v.map(canon); a[i.k] = a[i.k].filter(function(x){ return fora.indexOf(canon(x)) < 0; }); }
      else autoPoe(a, i.k, i.k === 'grade' ? gradeVazia() : SEM[i.k] || null);
    });
    a.auto = null;
  }
  const semAcento = function(s){ return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
  const dentroDe = function(frase, t){ return !!t && (' ' + frase + ' ').indexOf(' ' + t + ' ') >= 0; };
  // o curso que a pessoa citou entra como ela escreveu, com as matérias que ela disse (pedido 30: não há mais lista de cursos)
  const cursoDoTexto = function(c){ return { livre: c.nome, mats: c.mats.slice() }; };
  // o livro do banco de bibliografia: o título inteiro no que ela escreveu (com o autor, quando há dois iguais), ou o autor que só tem um
  function achaLivro(l){
    const n = semAcento(l.nome), T = window.PlanoDados.BIBLIO.obras, daMat = function(o){ return o.m.some(function(s){ return l.mats.indexOf(s) >= 0; }); };
    const autor = function(o){ return String(o.a || '').split(/;|,| e /).map(semAcento).filter(function(x){ return x.length > 3; }).some(function(x){ return dentroDe(n, x) || x.split(' ').length > 1 && dentroDe(n, x.split(' ').slice(-1)[0]); }); };
    const tit = T.filter(function(o){ const t = semAcento(o.t); return t.length > 5 && dentroDe(n, t) && (autor(o) || t.split(' ').length > 3); }).sort(function(x, y){ return (autor(y) ? 1 : 0) - (autor(x) ? 1 : 0) || y.t.length - x.t.length; })[0];
    const so = tit ? [] : T.filter(function(o){ return daMat(o) && autor(o); }), o = tit || (so.length === 1 ? so[0] : null);
    return o ? { id: String(o.id) } : { livre: l.nome, mats: l.mats.slice() };
  }
  // a semana: o trabalho primeiro, o estudo por cima; a hora de estudo que foi suposta não entra em cima do trabalho
  function autoGrade(hs){
    const g = gradeVazia().map(function(x){ return x.split(''); }), slot = function(t){ return (+t.slice(0, 2) * 60 + +t.slice(3)) / 30; };
    const pinta = function(h, c){ h.dias.forEach(function(d){ for(let i = Math.max(0, slot(h.de)); i < Math.min(PE.SLOTS, slot(h.ate)); i++) if(!(c === 'e' && h.suposto && g[d][i] === 'w')) g[d][i] = c; }); };
    hs.filter(function(h){ return h.tipo === 'trabalho'; }).forEach(function(h){ pinta(h, 'w'); }); hs.filter(function(h){ return h.tipo !== 'trabalho'; }).forEach(function(h){ pinta(h, 'e'); });
    return g.map(function(x){ return x.join(''); });
  }
  const preenche = PE.FORM_PREENCHE = function(a, d){
    autoDesfaz(a);
    const r = d.respostas || {}, c = {}, add = {}, ficou = [];
    const val = function(k, v){ if(v == null || canon(autoLe(a, k)) === canon(v)) return; if(!autoVago(a, k)){ const n = autoNome(k); ficou.push(n[0] + ' (o texto diz: ' + n[1](v) + ')'); return; } autoPoe(a, k, v); c[k] = v; };
    const lista = function(k, l, igual){ const at = a[k] || [], nv = (l || []).filter(function(x, i){ return !at.some(function(y){ return igual(x, y); }) && l.findIndex(function(y){ return igual(x, y); }) === i; }); if(nv.length){ a[k] = at.concat(nv); add[k] = JSON.parse(JSON.stringify(nv)); } };
    val('materias', r.materias);
    if(r.provaAlvo && PE.provaDe){ const pv = (PE.CACD || []).some(function(x){ return x.ano === r.provaAlvo; }) ? PE.provaDe(r.provaAlvo) : null; if(pv && PE.difDias(PE.HOJE, pv.fase1) >= 90) val('prazo', { ateProva: r.provaAlvo }); }
    ['formacao', 'graduacao', 'trabalho', 'filhos', 'cuida', 'metaAnos', 'ponto', 'estudaDesde', 'periodo', 'questoesPrep', 'feriadosModo', 'flash', 'modo', 'correcao', 'idiomaProva'].forEach(function(k){ val(k, r[k]); });
    if(r.idade) val('idade', { n: r.idade, em: PE.HOJE });
    Object.keys(r.niveis || {}).forEach(function(s){ val('niveis.' + s, r.niveis[s]); });
    if(r.nivel === 'nunca' && (a.provas || []).length) ficou.push('Sua história no CACD (o texto diz: ' + PE.NIVEIS.nunca.toLowerCase() + ')'); else val('nivel', r.nivel);
    if(a.nivel !== 'nunca'){ lista('provas', (r.provas || []).filter(function(y){ return PE.PROVA[y]; }).map(function(y){ return PE.normalizaProva({ ano: y, modo: 'mat_ce', linhas: {} }); }), function(x, y){ return +x.ano === +y.ano; }); (a.provas || []).sort(function(x, z){ return x.ano - z.ano; }); }
    if(r.horas){ const g = autoGrade(r.horas); if(/[^.]/.test(g.join(''))) val('grade', g); }
    lista('datas', (r.datas || []).map(function(x){ return { de: x.de, ate: x.ate, nome: x.nome, anual: !!x.anual }; }), function(x, y){ return x.de === y.de && x.ate === y.ate; });
    lista('cursos', (r.cursos || []).map(cursoDoTexto), function(x, y){ const n = function(c){ const q = c.ref ? refC(c.ref) : null; return semAcento(q ? q.curso : c.livre); }; return n(x) === n(y); });
    lista('livros', (r.livros || []).map(achaLivro), function(x, y){ return x.id ? String(x.id) === String(y.id) : semAcento(x.livre) === semAcento(y.livre); });
    a.auto = { c: JSON.parse(JSON.stringify(c)), add: add, ficou: ficou, conferir: (d.conferir || []).slice(0, 3), restam: d.restam == null ? null : d.restam };
    return Object.keys(c).length + Object.keys(add).length;
  };
  function autoHtml(a){
    const x = a.auto, l = x ? autoItens(a) : [], acabou = x && x.restam === 0;
    let h = '<div class="pe-acts">' + (acabou ? '' : '<button class="' + (l.length ? 'btn-secondary' : 'btn-primary') + '" data-acao="autoLer"' + (ST.autoIndo ? ' disabled' : '') + '>' + (l.length ? 'Preencher de novo' : 'Preencher o formulário automaticamente') + '</button>') +
      '<span class="pe-mini" style="align-self:center">' + (acabou ? 'O preenchimento automático deste plano já foi usado 5 vezes. Daqui em diante, mude as respostas direto nos passos.' : l.length ? 'Mudou o texto? O que veio dele se atualiza; o que você marcou fica.' : 'Nada é enviado agora: você revisa tudo e só no último passo pede o plano.') + '</span></div>';
    if(ST.autoIndo) return h + '<p class="pe-mini pe-red-indo" role="status"><i class="pe-gira" aria-hidden="true"></i>Lendo o seu texto. Leva uns 15 segundos.</p>';
    if(ST.autoErro) h += '<p class="pe-mini pe-red-erro" role="alert">' + esc(ST.autoErro) + '</p>';
    if(!x || !l.length && !(x.conferir || []).length) return h;
    return h + '<div class="pe-ia"><span class="pe-rot">O que a plataforma entendeu</span><div class="pe-preenche">' + l.map(function(i){ const n = autoNome(i.k); return '<span>' + n[0] + ': <b>' + esc(n[1](i.v)) + '</b></span>'; }).join('') + '</div>' +
      ((x.conferir || []).length ? '<div class="pe-ia-conf"><b>Confira</b><ul>' + x.conferir.map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' : '') +
      ((x.ficou || []).length ? '<p class="pe-mini">Ficou como você já tinha marcado: ' + esc(x.ficou.join('; ')) + '.</p>' : '') +
      '<p class="pe-mini">Já está nos próximos passos. O que o texto não conta fica em branco para você completar. A diretora pedagógica também lê este texto, do jeito que você escreveu.' + (l.length ? ' <a class="pe-link" data-acao="autoDesfaz">Desfazer o preenchimento</a>' : '') + '</p></div>';
  }
  const naTelaDoTexto = function(){ return ST.aba === 'form' && IDS[ST.form] === 'texto'; };
  PE.ACOES.autoDesfaz = function(){ autoDesfaz(A()); refaz(); PE.gravaDepois(); PE.toast('O que tinha vindo do texto saiu dos passos. O que você marcou ficou.'); };
  PE.ACOES.autoLer = async function(){
    const c = ctxP(), t = PE.$('#txtLivre'); if(ST.autoIndo || c.soLer || emAndamento(PE.A())) return;
    if(t) A().apresentacao = t.value;
    const texto = String(A().apresentacao || '').trim(), mostra = function(){ if(naTelaDoTexto()){ const y = window.scrollY; PE.render(); window.scrollTo(0, y); } };
    if(texto.length < 40){ PE.toast('Conte um pouco mais sobre você antes de preencher.'); if(t) t.focus(); return; }
    const falha = function(m){ ST.autoIndo = false; ST.autoErro = m || 'Não consegui ler o seu texto agora. Ele está guardado: tente de novo daqui a pouco, ou preencha os passos normalmente.'; mostra(); if(!naTelaDoTexto()) PE.toast(ST.autoErro); };
    ST.autoErro = null; ST.autoIndo = true; mostra();
    try {
      for(let n = 0; n < 4; n++){ if(!(await PE.grava())) return falha('Não consegui salvar o seu texto. Confira a internet e tente de novo.'); if(!PE.porSalvar()) break; }
      const id = PE.planoId && PE.planoId(); if(!id) return falha();
      const r = await c.sb.functions.invoke('preencher-formulario-plano', { body: { plano_id: id, texto: texto } });
      let d = r.data; if(r.error && r.error.context && r.error.context.json) d = await r.error.context.json().catch(function(){ return null; });
      if(!d || !d.respostas) return falha(d && d.mensagem);
      ST.autoIndo = false; const n = preenche(A(), d);
      if(naTelaDoTexto()) refaz(); else { PE.recalcular(null, true); PE.render(); }
      PE.gravaDepois(); PE.toast(n ? 'Os próximos passos já têm o que você contou. Confira cada um.' : 'O texto não trouxe respostas para os próximos passos. Conte mais um pouco ou preencha direto em cada um.');
    } catch(e){ console.warn('[plano] preenchimento', e && e.message); falha(); }
  };

  // ── onde a pessoa está no edital (pedido do dono, 13/12/2026): começando, no meio ou já deu uma volta ──
  // No meio: ela marca o que já estudou, pela estrutura curricular ou pelo edital, e o plano segue dali (PE.jaVisto, em base.js).
  // A árvore da tela: o grupo (módulo ou tema do edital) › o capítulo › a unidade. k = as marcas que a linha liga e desliga.
  const jaCaps = function(s){ return PE.capsDe(s).filter(function(c){ return c.ed.length; }); };
  function jaArvore(a, s){
    if(a.estudado.jeito === 'edital') return (window.PlanoDados.EDITAL[s] || []).map(function(m){
      const subs = PE.subtopicos(m.c);
      return { id: m.c, t: m.t, cod: m.c, l: subs.length ? subs.map(function(c){ return { id: c, t: window.PlanoDados.EDITAL_SUB[c].replace(/\.$/, ''), cod: c, k: [c] }; }) : [], k: subs.length ? null : [m.c] };
    });
    const g = [];
    jaCaps(s).forEach(function(c){
      let m = g[g.length - 1]; if(!m || m.id !== c.mod) g.push(m = { id: c.mod, t: c.mod, l: [] });
      // com a Falcon, o capítulo abre nas unidades dele; sem ela, para no capítulo
      const us = a.falcon[s] ? c.todas : [];
      m.l.push({ id: 'c' + c.id, t: c.t, k: us.length ? null : ['c' + c.id], cap: c, l: us.map(function(n){ const u = PE.unReal(s, n), p = u ? null : PE.prevUn(s, n), k = PE.chaveJa(s, n); return { id: k, t: u ? u.t : p ? p.t : '', cod: s + ' ' + n, k: [k], prev: !u }; }) });
    });
    return g;
  }
  const jaFolhas = function(n){ return n.k ? [n] : [].concat.apply([], (n.l || []).map(jaFolhas)); };
  const jaMarcas = function(a, s){ const e = a.estudado, o = (e.jeito === 'edital' ? e.ed : e.est) || {}; return o[s] || []; };
  // grava as marcas de uma matéria. A folha "capítulo inteiro" (c57) e as unidades dele não convivem: vale a mais fina que a tela mostra
  function jaGrava(a, s, folhas){
    const e = clona(a.estudado), c = e.jeito === 'edital' ? 'ed' : 'est'; e[c] = Object.assign({}, e[c]); if(folhas.length) e[c][s] = folhas; else delete e[c][s];
    e.t = (a.temporadasFeitas || 0) + 1; a.estudado = e;
  }
  // o que está marcado, nas folhas que a tela mostra agora (quem tirou a Falcon da matéria vê capítulos; quem pôs, unidades)
  function jaLigadas(a, s){
    const m = jaMarcas(a, s), V = {}; m.forEach(function(k){ V[k] = true; });
    if(a.estudado.jeito !== 'edital') jaCaps(s).forEach(function(c){
      c.todas.forEach(function(u){ if(V['c' + c.id] || PE.chavesJa(s, u).some(function(k){ return V[k]; })) V[PE.chaveJa(s, u)] = true; });
      if(c.todas.length && c.todas.every(function(u){ return V[PE.chaveJa(s, u)]; })) V['c' + c.id] = true;
    });
    return V;
  }
  function jaNovo(a){
    const est = {}, D0 = window.PlanoDados, ctx = D0.ctx || {}; let n = 0;
    // as unidades que a pessoa já concluiu na Falcon vêm marcadas
    if(ctx.concluida) matsConteudo(a).forEach(function(s){ if(a.falcon[s]) jaCaps(s).forEach(function(c){ c.un.forEach(function(u){ if(D0.UN_ID[s + ' ' + u] && ctx.concluida(D0.UN_ID[s + ' ' + u])){ (est[s] = est[s] || []).push('u' + u); n++; } }); }); });
    return { jeito: 'estrutura', est: est, ed: {}, como: 'seguir', t: (a.temporadasFeitas || 0) + 1, vindas: n };
  }
  PE.ACOES.ponto = function(b){ const a = A(); a.ponto = a.ponto === b.dataset.v ? null : b.dataset.v; if(a.ponto === 'meio' && !a.estudado) a.estudado = jaNovo(a); refaz(); };
  PE.ACOES.voltaModo = function(b){ A().voltaModo = b.dataset.v === 'tudo' ? 'tudo' : null; refaz(); };
  PE.ACOES.jaJeito = function(b){
    const a = A(), e = clona(a.estudado), novo = b.dataset.v; if(e.jeito === novo) return;
    // a primeira troca leva as marcas para o outro jeito
    const V = PE.jaVisto(a), de = novo === 'edital' ? 'ed' : 'est';
    if(V && !Object.keys(e[de] || {}).length){
      const o = {};
      matsConteudo(a).forEach(function(s){
        const l = [];
        if(novo === 'edital'){ jaCaps(s).forEach(function(c){ if(V.cap(s, c.id) > 0.98) c.ed.forEach(function(x){ const f = PE.subtopicos(x); if(x.split('.').length === 2 && f.length) return; if(l.indexOf(x) < 0) l.push(x); }); });
          (window.PlanoDados.EDITAL[s] || []).forEach(function(m){ if(V.tema(s, m.c) > 0.98) (PE.subtopicos(m.c).length ? PE.subtopicos(m.c) : [m.c]).forEach(function(x){ if(l.indexOf(x) < 0) l.push(x); }); }); }
        else jaCaps(s).forEach(function(c){ if(V.cap(s, c.id) > 0.98){ if(c.todas.length) c.todas.forEach(function(u){ l.push(PE.chaveJa(s, u)); }); else l.push('c' + c.id); } });
        if(l.length) o[s] = l;
      });
      e[de] = o;
    }
    e.jeito = novo; a.estudado = e; refaz();
  };
  PE.ACOES.jaSig = function(b){ ST.jaSig = b.dataset.v; refaz(); };
  PE.ACOES.jaAbre = function(b){ ST.jaAberto = ST.jaAberto || {}; ST.jaAberto[b.dataset.v] = b.getAttribute('aria-expanded') !== 'true'; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  PE.ACOES.jaComo = function(b){ const a = A(); a.estudado = Object.assign(clona(a.estudado), { como: b.dataset.v }); refaz(); };
  const jaTodas = function(a, s){ return [].concat.apply([], jaArvore(a, s).map(jaFolhas)).map(function(n){ return n.k[0]; }); };
  PE.ACOES.jaMarca = function(b){
    const a = A(), p = b.dataset.v.split('|'), s = p[0], ks = p[1].split(','), V = jaLigadas(a, s);
    jaGrava(a, s, jaTodas(a, s).filter(function(k){ return ks.indexOf(k) >= 0 ? b.checked : V[k]; })); refaz();
  };
  // "estudei até aqui": marca esta linha e tudo o que vem antes dela na matéria
  PE.ACOES.jaAte = function(b){
    const a = A(), p = b.dataset.v.split('|'), s = p[0], t = jaTodas(a, s), V = jaLigadas(a, s), i = t.indexOf(p[1]);
    jaGrava(a, s, t.filter(function(k, j){ return j <= i || V[k]; })); refaz();
  };
  PE.ACOES.jaTudo = function(b){ const a = A(), p = b.dataset.v.split('|'); jaGrava(a, p[0], p[1] === '1' ? jaTodas(a, p[0]) : []); refaz(); };
  function jaHtml(a){
    const ms = matsConteudo(a).filter(function(s){ return jaTodas(a, s).length; }), s = ms.indexOf(ST.jaSig) >= 0 ? ST.jaSig : ms[0], ed = a.estudado.jeito === 'edital'; if(!s) return '';
    const conta = function(x){ const V = jaLigadas(a, x), t = jaTodas(a, x); return [t.filter(function(k){ return V[k]; }).length, t.length]; };
    let h = '<div class="pe-row pe-ja-top"><div class="seg">' + [['estrutura', 'Pela estrutura curricular'], ['edital', 'Pelo edital']].map(function(x){ return '<button class="seg-btn' + ((ed ? 'edital' : 'estrutura') === x[0] ? ' is-active' : '') + '" data-acao="jaJeito" data-v="' + x[0] + '" aria-pressed="' + ((ed ? 'edital' : 'estrutura') === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      (a.estudado.vindas && !ed ? '<span class="pe-mini">' + (a.estudado.vindas === 1 ? 'A unidade que você concluiu na Falcon já veio marcada.' : 'As ' + a.estudado.vindas + ' unidades que você concluiu na Falcon já vieram marcadas.') + '</span>' : '') + '</div>';
    h += '<div class="pe-ja-m" role="tablist" aria-label="Matéria">' + ms.map(function(x){ const n = conta(x); return '<button class="pe-chip' + (x === s ? ' on' : '') + '" role="tab" aria-selected="' + (x === s) + '" data-acao="jaSig" data-v="' + x + '"><span class="sw" style="background:' + PE.COR[x] + '"></span>' + esc(curto(x)) + (n[0] ? ' <b>' + (n[0] === n[1] ? 'inteira' : n[0] + ' de ' + n[1]) + '</b>' : '') + '</button>'; }).join('') + '</div>';
    const V = jaLigadas(a, s), n = conta(s);
    h += '<div class="pe-ja"><div class="pe-ja-cab"><span>' + esc(PE.NOME[s]) + '</span>' + (n[0] < n[1] ? '<a class="pe-link" data-acao="jaTudo" data-v="' + s + '|1">estudei a matéria inteira</a>' : '') + (n[0] ? '<a class="pe-link" data-acao="jaTudo" data-v="' + s + '|0">limpar</a>' : '') + '</div>';
    const linha = function(no, nivel, pai){
      const f = jaFolhas(no).map(function(x){ return x.k[0]; }), lig = f.filter(function(k){ return V[k]; }).length, fs = no.l || [], ch = s + ':' + no.id;
      const ab = fs.length && (nivel === 0 && !ed ? true : (ST.jaAberto || {})[ch] != null ? ST.jaAberto[ch] : lig > 0 && lig < f.length);
      const rec = fs.length && !(nivel === 0 && !ed);
      let r = '<div class="pe-ja-l n' + nivel + (lig === f.length ? ' foi' : '') + '"><label class="pe-caixa"><input type="checkbox" data-muda="jaMarca" data-v="' + s + '|' + f.join(',') + '"' + (lig === f.length ? ' checked' : '') + (lig > 0 && lig < f.length ? ' data-meio="1"' : '') + '><span>' + (no.cod ? '<i>' + esc(no.cod) + '</i>' : '') + esc(no.t) + (no.prev ? ' <em class="pe-mini">ainda vai sair</em>' : '') + '</span></label>' +
        (rec ? '<button class="pe-ja-ab" data-acao="jaAbre" data-v="' + esc(ch) + '" aria-expanded="' + !!ab + '"><span class="pe-g-ab' + (ab ? ' on' : '') + '"><svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 6 15 12 9 18"/></svg></span>' + (ed ? fs.length + (fs.length === 1 ? ' tópico' : ' tópicos') : fs.length + (fs.length === 1 ? ' unidade' : ' unidades')) + '</button>' : '') +
        (nivel === 0 && !ed ? '' : '<button class="pe-ja-ate pe-link" data-acao="jaAte" data-v="' + s + '|' + f[f.length - 1] + '">estudei até aqui</button>') + '</div>';
      if(ab) r += fs.map(function(x){ return linha(x, nivel + 1); }).join('');
      return r;
    };
    h += jaArvore(a, s).map(function(x){ return linha(x, 0); }).join('') + '</div>';
    if(ed){ const V2 = PE.jaVisto(a), meio = V2 && a.falcon[s] ? jaCaps(s).filter(function(c){ const f = V2.cap(s, c.id); return c.todas.length && f > 0 && f <= 0.98; }) : [];
      if(meio.length) h += '<p class="pe-mini" style="margin:.6rem 0 0">' + (meio.length === 1 ? 'Em "' + esc(meio[0].t) + '", falta marcar algum tópico: as unidades desse capítulo ficam no plano.' : 'Em ' + meio.length + ' capítulos, falta marcar algum tópico: as unidades deles ficam no plano.') + ' Para marcar unidade por unidade, use "Pela estrutura curricular".</p>'; }
    return h;
  }
  function pontoHtml(a){
    let h = bloco('Onde você está no edital', 'Quem já começou não precisa começar de novo: o plano segue de onde você está.', '<div class="pe-ops">' + Object.keys(PE.PONTO).map(function(k){ return op('ponto', k, a.ponto === k, PE.PONTO[k]); }).join('') + '</div>');
    const corte = (PE.ADM.t2Limites || {}).calma || 60;
    if(a.ponto === 'volta'){
      if(!a.banco) return h + '<p class="pe-mini">Cada matéria começa por um diagnóstico, até 35 itens de prova de cada tema, e depois é estudada inteira. Quer tirar da leitura o que você já domina? Escolha "' + PE.PONTO.meio + '" e marque esses temas.</p>';
      return h + bloco('Como você quer esta volta', 'Nos dois jeitos, cada matéria começa por um diagnóstico: até 35 itens de prova de cada tema, sem estudar antes.', '<div class="pe-ops">' + op('voltaModo', 'fraco', a.voltaModo !== 'tudo', 'Reler só o que não ficou', 'o tema em que eu acertar menos de ' + corte + '% volta para a leitura') + op('voltaModo', 'tudo', a.voltaModo === 'tudo', 'Estudar tudo de novo', 'o edital inteiro, com mais tempo onde eu errar') + '</div>' +
        '<p class="pe-mini" style="margin:.9rem 0 0">' + (a.voltaModo === 'tudo' ? 'Todas as unidades e capítulos voltam para o plano.' : 'Os outros temas ficam na revisão, nas discursivas e em todas as questões de prova de cada bloco. A data do fim ainda muda: depois do diagnóstico, cada tema que voltar para a leitura soma o tempo dele.') + '</p>');
    }
    if(a.ponto !== 'meio' || !a.estudado) return h;
    h += bloco('O que você já estudou', (a.estudado.jeito === 'edital' ? 'Marque o tema ou o tópico do edital.' : 'Marque a matéria, o capítulo ou a unidade.') + ' Se foi na ordem, clique em "estudei até aqui" na última coisa que você terminou.', jaHtml(a));
    const testa = PE.temDiag(a), l = PE.jaLinhas(a), outras = matsConteudo(a).length - l.length;
    if(!l.length) return h + '<p class="pe-mini">Nada marcado ainda: o plano começa do começo em todas as matérias.</p>';
    h += bloco(a.banco ? 'Como você quer seguir' : 'Como o plano segue', '', (a.banco ? '<div class="pe-ops" style="margin:0 0 .9rem">' + op('jaComo', 'seguir', !testa, 'Seguir de onde parei', 'o que já estudei volta só nas revisões') + op('jaComo', 'diag', testa, 'Testar antes o que já estudei', 'um diagnóstico só dos temas marcados') + '</div>' : '') +
      '<p class="pe-mini" style="margin:0">' + (testa ? 'As matérias marcadas começam por até 35 itens de prova de cada tema que você já estudou. O tema em que você acertar menos de ' + corte + '% volta para a leitura; os outros voltam só' : 'O que você marcou não volta como leitura: volta') +
      ' na revisão do ciclo e em todas as questões de prova do bloco, que o plano põe no fim da matéria.</p>');
    return h + '<div class="pe-ja-segue"><span class="pe-rot">O plano segue daqui</span><dl class="pe-ck-dl">' + l.map(function(x){ return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + (outras > 0 ? '<dt>' + (outras === 1 ? 'A outra matéria' : 'As outras ' + outras) + '</dt><dd>do começo</dd>' : '') + '</dl></div>';
  }
  function ligaJa(){ PE.$$('.pe-ja input[data-meio]').forEach(function(x){ x.indeterminate = true; }); }

  // ── 2. história e notas (os 5 jeitos da página Provas) ──
  ETAPA.historia = function(a){
    let h = cab('Sua história no CACD', 'Hoje o concurso tem duas fases: a objetiva (antigo TPS) e a discursiva.');
    h += pontoHtml(a);
    h += bloco('Até onde você já chegou na prova', '', '<div class="pe-ops">' + Object.keys(PE.NIVEIS).map(function(k){ return op('nivel', k, a.nivel === k, PE.NIVEIS[k]); }).join('') + '</div>');
    h += bloco('Desde quando você estuda para o CACD', 'Opcional. É a sua linha do tempo em "Você entre os aprovados", no Meu plano e no PDF.', '<div class="pe-ga-id" style="margin-top:0">' + PE.GUIA.desdeHtml(a) + '</div>');
    if(!a.nivel) return h;
    if(a.nivel === 'nunca') return h + '<p class="pe-mini" style="margin-top:1rem">' + (PE.temDiag(a) ? '' : 'Sem prova feita, o plano começa cada tema pelo estudo, sem diagnóstico. ') + 'Quando você fizer a sua primeira prova, lance as notas aqui.</p>';
    let notas = '';
    (a.provas || []).forEach(function(p, i){ notas += cartaoProva(p, i); });
    if(!(a.provas || []).length) notas += '<p class="pe-mini">Nenhuma prova ainda.</p>';
    const anos = Object.keys(PE.PROVA).sort().reverse().filter(function(y){ return !a.provas.some(function(p){ return String(p.ano) === y; }); });
    notas += anos.length ? '<div class="pe-acts"><select class="pe-in" style="width:auto" id="anoProva">' + anos.map(function(y){ return '<option>' + y + '</option>'; }).join('') + '</select><button class="btn-secondary btn-sm" data-acao="poeProva">Adicionar as notas de uma prova</button></div>' : '';
    h += bloco('Suas notas no TPS', 'Digite do jeito que está no seu resultado oficial: por matéria (certos e erros, pontos ou %) ou só o total. É a mesma conta da página Provas ("Sua evolução nos CACDs"); quem já lançou lá vê tudo preenchido. A nota por matéria mexe no peso dela no plano; só o total não diz qual matéria pesar.', notas);
    if((a.provas || []).length && !a.ponto) h += '<p class="pe-mini">Fez a prova? Então o seu plano começa cada ciclo pelo diagnóstico: 35 itens de prova de cada tema, menos os que você já fez na Falcon. No fim, um botão atualiza o plano com os seus acertos.</p>';
    return h;
  };
  function cartaoProva(p, i){
    const R = PE.PROVA[p.ano], modo = PE.MODOS_NOTA.find(function(m){ return m.k === p.modo; }), r = PE.calcProva(p);
    let h = '<div class="pe-prova"><div class="pe-prova-h"><b>CACD ' + p.ano + '</b><span class="pe-mini">' + R.banca + ' · ' + R.max + ' pontos · cada erro tira ' + (R.erro === 0.5 ? 'meio acerto' : 'um quarto de acerto') + '</span>' +
      '<a class="pe-link" style="margin-left:auto" data-acao="tiraProva" data-v="' + i + '">Remover</a></div>';
    h += '<div class="seg pe-seg-modo">' + PE.MODOS_NOTA.map(function(m){ return '<button class="seg-btn' + (m.k === p.modo ? ' is-active' : '') + '" data-acao="modoNota" data-v="' + i + '|' + m.k + '">' + m.rot + '</button>'; }).join('') + '</div>';
    if(modo.mat){
      const mats = PE.MATS_PROVA.filter(function(s){ return PE.itensProva(p.ano, s); });
      h += '<div class="pe-tabwrap"><table class="pe-tab pe-tab-notas"><thead><tr><th>Matéria</th><th class="n">Itens</th>' + (p.modo === 'mat_ce' ? '<th class="n">Certos</th><th class="n">Erros</th>' : '<th class="n">' + (p.modo === 'mat_pontos' ? 'Pontos' : '%') + '</th>') + '<th class="n">Nota</th></tr></thead><tbody>' +
        mats.map(function(s){
          const l = (p.linhas || {})[s] || {}, it = PE.itensProva(p.ano, s), nt = (p.notas || {})[s];
          const inp = function(k, w){ return '<input class="pe-in pe-num" style="width:' + w + 'px" inputmode="decimal" value="' + esc(l[k] == null ? '' : String(l[k]).replace('.', ',')) + '" data-muda="nota" data-v="' + i + '|' + s + '|' + k + '">'; };
          return '<tr><td>' + esc(PE.NOME[s]) + '</td><td class="n pe-mute">' + it + '</td>' + (p.modo === 'mat_ce' ? '<td class="n">' + inp('a', 56) + '</td><td class="n">' + inp('b', 56) + '</td>' : '<td class="n">' + inp('a', 72) + '</td>') +
            '<td class="n">' + (nt != null ? dec(nt, 1) + '%' : '<span class="pe-mute">—</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    } else {
      h += '<div class="field" style="max-width:260px;margin-top:.8rem"><label class="label">' + (p.modo === 'pontos' ? 'Total em pontos (de ' + R.max + ')' : 'Total em %') + '</label><input class="pe-in" inputmode="decimal" value="' + esc(p.total == null ? '' : String(p.total).replace('.', ',')) + '" data-muda="notaTot" data-v="' + i + '"></div>';
    }
    h += '<div class="pe-prova-r">' + (r.erro ? '<span class="pe-erro">' + esc(r.erro) + '</span>' : r.vazio ? '<span class="pe-mini">Sem nota ainda.</span>' :
      '<span>Nota: <b>' + dec(r.pct, 1) + '%</b>' + (r.pontos != null ? ' · ' + dec(r.pontos, 2) + ' de ' + R.max + ' pontos' : '') + '</span>' + (r.notas ? '' : '<span class="pe-mini">Só o total: o peso das matérias fica pelo padrão.</span>')) + '</div></div>';
    return h;
  }
  // "Nunca fiz a prova": as notas saem do plano (sem diagnóstico); ficam guardadas se a pessoa voltar atrás
  PE.ACOES.nivel = function(b){
    const a = A(), v = b.dataset.v;
    if(v === 'nunca' && (a.provas || []).length){ a._provasGuardadas = a.provas; a.provas = []; }
    else if(v !== 'nunca' && !(a.provas || []).length && a._provasGuardadas){ a.provas = a._provasGuardadas; a._provasGuardadas = null; }
    a.nivel = v; refaz();
  };
  const refazProva = function(i){ const p = A().provas[i]; PE.normalizaProva(p); refaz(); };
  PE.ACOES.modoNota = function(b){
    const v = b.dataset.v.split('|'), p = A().provas[+v[0]], r = PE.calcProva(p), novo = v[1], R = PE.PROVA[p.ano];
    // trocar o jeito aproveita o que dá (como na página Provas): o total, ou a % de cada matéria
    if(novo === 'pct' && r.pct != null) p.total = Math.round(r.pct * 10) / 10;
    else if(novo === 'pontos' && r.pct != null) p.total = Math.round(r.pct / 100 * R.max * 100) / 100;
    else if(novo === 'mat_pct' && r.notas){ p.linhas = {}; Object.keys(r.notas).forEach(function(s){ p.linhas[s] = { a: r.notas[s] }; }); }
    else if(novo !== p.modo && (novo.indexOf('mat_') === 0)) p.linhas = {};
    p.modo = novo; refazProva(+v[0]);
  };
  PE.ACOES.nota = function(b){ const v = b.dataset.v.split('|'), p = A().provas[+v[0]]; p.linhas = p.linhas || {}; p.linhas[v[1]] = p.linhas[v[1]] || {}; p.linhas[v[1]][v[2]] = b.value.trim() === '' ? null : b.value.trim(); refazProva(+v[0]); };
  PE.ACOES.notaTot = function(b){ const p = A().provas[+b.dataset.v]; p.total = b.value.trim() === '' ? null : b.value.trim(); refazProva(+b.dataset.v); };
  PE.ACOES.poeProva = function(){ const a = A(), y = +PE.$('#anoProva').value; a.provas.push(PE.normalizaProva({ ano: y, modo: 'mat_ce', linhas: {} })); a.provas.sort(function(x, z){ return x.ano - z.ano; }); PE.render(); };
  PE.ACOES.tiraProva = function(b){ A().provas.splice(+b.dataset.v, 1); refaz(); };

  // ── 3. a semana: quando começa, a grade (estudo e trabalho; horas vazias recolhidas) e o período ──
  // A grade é a semana-modelo: o calendário da Rotina é montado a partir dela. Dia sem nada pintado
  // de estudo = dia sem estudo (é assim que se marca a folga fixa). As colunas seguem o dia em que a
  // semana da pessoa começa.
  const PINCEIS = [['e', 'Estudo', 'color-mix(in srgb,var(--accent) 45%,transparent)'], ['w', 'Trabalho ou compromisso', 'var(--pe-cinza)'], ['.', 'Apagar', 'transparent']];
  function faixa(grades){
    let i0 = PE.SLOTS, i1 = -1;
    grades.forEach(function(g){ for(let i = 0; i < PE.SLOTS; i++) if(g[i] !== '.'){ if(i < i0) i0 = i; if(i > i1) i1 = i; } });
    if(i1 < 0) return [PE.MADRUGADA, PE.SLOTS - 1];
    return [Math.max(i0 < PE.MADRUGADA ? 0 : PE.MADRUGADA, i0 - (i0 % 2) - 2), Math.min(PE.SLOTS - 1, i1 + (i1 % 2 ? 0 : 1) + 2)];
  }
  // quem ainda está preenchendo vê o dia inteiro; com o plano pedido, só as horas usadas
  const gradeInteira = function(){ return ST.gradeToda == null ? PE.A().pedido.status === 'rascunho' : ST.gradeToda; };
  function gradeHtml(id, grades, ordem, cor, rodape){
    const toda = gradeInteira(), usaM = grades.some(function(g){ return /[^.]/.test(g.slice(0, PE.MADRUGADA)); }), mad = usaM || !!ST.madrugada, f = toda ? [mad ? 0 : PE.MADRUGADA, PE.SLOTS - 1] : faixa(grades);
    let h = '<div class="pe-grade" id="' + id + '"><div class="hd" style="border-left:0"></div>' + ordem.map(function(d){ const m = PE.gradeMin(grades[d]); return '<div class="hd">' + PE.DIAS[d] + '<b>' + (m ? hm(m) : 'folga') + '</b></div>'; }).join('');
    // a madrugada (0h às 6h) fica recolhida até alguém precisar dela; pintada, aparece sozinha
    if(toda && !mad) h += '<div class="hr pe-recolhe"></div><button type="button" class="pe-recolhe-txt pe-madruga" style="grid-column:2/-1" data-acao="madrugada">00:00 a 06:00 · <u>estuda de madrugada? Mostrar essas horas</u></button>';
    if(!toda && f[0] > 0) h += '<div class="hr pe-recolhe"></div><div class="pe-recolhe-txt" style="grid-column:2/-1">' + PE.hora(0) + ' a ' + PE.hora(f[0]) + ' sem nada pintado</div>';
    for(let i = f[0]; i <= f[1]; i++){
      h += '<div class="hr">' + (i % 2 ? '' : PE.hora(i)) + '</div>' + ordem.map(function(d){ const c = grades[d][i]; return '<div class="cel' + (i % 2 ? '' : ' h') + (c !== '.' ? ' ' + c : '') + '" data-d="' + d + '" data-i="' + i + '"' + (cor && c !== '.' ? ' style="background:' + cor(c) + '"' : '') + '></div>'; }).join('');
    }
    if(!toda && f[1] < PE.SLOTS - 1) h += '<div class="hr pe-recolhe"></div><div class="pe-recolhe-txt" style="grid-column:2/-1">' + PE.hora(f[1] + 1) + ' a 24:00 sem nada pintado</div>';
    return h + (rodape || '') + '</div><div class="pe-row" style="margin-top:.5rem"><button class="btn-ghost pe-sm" data-acao="gradeToda">' + (toda ? 'Mostrar só as horas usadas' : 'Mostrar o dia inteiro') + '</button>' + (toda && mad && !usaM ? '<button class="btn-ghost pe-sm" data-acao="madrugada">Recolher a madrugada</button>' : '') + '<span class="pe-mini">' + (toda ? '' : 'Para pintar uma hora que está recolhida, mostre o dia inteiro. ') + '<span class="pe-so-toque">Toque para pintar meia hora; segure e arraste para pintar várias.</span></span></div>' +
      (mad && f[0] === 0 ? '<p class="pe-mini" style="margin:.4rem 0 0">Depois da meia-noite já é o dia seguinte: quem estuda de segunda à noite até 1h pinta a segunda das 22h às 24h e a terça da meia-noite à 1h.</p>' : '');
  }
  PE.ACOES.madrugada = function(){ ST.madrugada = !ST.madrugada; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  PE.ACOES.gradeToda = function(){ ST.gradeToda = !gradeInteira(); const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  // o padrão do começo: o próximo dia de estudo da grade, a partir de amanhã (hoje já está pela metade)
  const proximoDia = PE.proximoDiaEstudo = function(a){
    const d0 = M.D(PE.HOJE);
    for(let k = 1; k <= 14; k++){
      const d = M.soma(d0, k);
      if(PE.gradeMin(a.grade[d.getDay()]) > 0 && !(a.feriadosModo !== 'sim' && M.feriado(d))) return M.iso(d);
    }
    return M.iso(M.soma(d0, 1));
  };
  const diaLongo = function(k){ return PE.SEMANA[M.D(k).getDay()] + ', ' + PE.dataCurta(k); };
  ETAPA.semana = function(a){
    if(!a.inicio) a.inicio = proximoDia(a);
    const ordem = PE.ordemSemana(a), prox = proximoDia(a);
    let h = cab('Sua semana', 'Primeiro, quando você começa. Depois, pinte as meias horas em que você pode estudar. Se quiser, pinte também o trabalho e os compromissos fixos, em cinza: eles não contam como estudo, mas ajudam a diretora a entender a sua semana. Esta é a sua semana-modelo: o calendário do plano é montado a partir dela.');
    h += '<div class="pe-duas pe-quando"><div class="field"><label class="label" for="inInicio">Quando você vai começar?</label><input class="pe-in" type="date" id="inInicio" min="' + PE.HOJE + '" value="' + esc(a.inicio) + '" data-muda="inicio"' + (emAndamento(PE.A()) ? ' disabled' : '') + '>' +
      '<span class="field-help">' + diaLongo(a.inicio) + '. ' + (emAndamento(PE.A()) ? 'O seu plano começou nesse dia e já está em andamento: o que mudar aqui vale a partir de hoje.' : a.inicio < PE.HOJE ? 'O seu plano começa nesse dia.' : 'O padrão é o seu próximo dia de estudo (' + diaLongo(prox) + '): começar hoje faz você perder o primeiro dia, que já está pela metade.') +
      (a.inicio !== prox && a.inicio >= PE.HOJE ? ' <a class="pe-link" data-acao="inicioProx">Usar o próximo dia de estudo</a>' : '') + '</span></div>' +
      '<div class="field"><label class="label">Em que dia começa a sua semana?</label><div class="seg pe-seg-dias">' + [1, 2, 3, 4, 5, 6, 0].map(function(d){ return '<button class="seg-btn' + (ordem[0] === d ? ' is-active' : '') + '" data-acao="semanaIni" data-v="' + d + '" aria-pressed="' + (ordem[0] === d) + '">' + PE.DIAS[d] + '</button>'; }).join('') + '</div>' +
      '<span class="field-help">Não precisa ser segunda. A sua semana de estudo, as metas da semana e a revisão da semana seguem esse dia.</span></div></div>';
    const w = a.grade.reduce(function(t, g){ return t + PE.gradeMin(g, 'w'); }, 0), rv = PE.revSemana(a);
    h += '<div class="pe-pinceis"><span class="pe-rot" style="margin:0 .4rem 0 0">Pincel</span><div class="seg">' +
      PINCEIS.map(function(p){ return '<button class="seg-btn' + ((ST.pincel || 'e') === p[0] ? ' is-active' : '') + '" data-acao="pincel" data-v="' + p[0] + '"><span class="sw" style="background:' + p[2] + ';border:1px solid var(--border-strong)"></span>' + p[1] + '</button>'; }).join('') + '</div>' +
      '<span class="pe-mini" style="margin-left:auto">Estudo <b>' + hm(PE.horasSemana(a) * 60) + '</b> por semana' + (w ? ' · trabalho e compromissos ' + hm(w) : '') + '' + (PE.temHoras(a) ? ' · fim do plano: ' + PE.mesAno(fimMostra()) : '') + '</span></div>';
    h += gradeHtml('grade', a.grade, ordem, null, '<div class="hr" style="height:auto;line-height:1.2;padding-top:.5rem;white-space:normal">mat. por dia</div>' + ordem.map(function(d){ return '<div class="pd"><button data-acao="porDia" data-v="' + d + '|-1" aria-label="Menos uma matéria">−</button> <b>' + (a.porDia[d] || 0) + '</b> <button data-acao="porDia" data-v="' + d + '|1" aria-label="Mais uma matéria">+</button></div>'; }).join(''));
    h += '<div class="pe-nota-grade"><p><b>Folga:</b> dia sem estudo pintado é dia de folga. É assim que você marca o descanso de toda semana; as datas especiais ficam no passo Datas suas.</p>' +
      '<p><b>Revisão:</b> você não precisa pintar. ' + (rv.min ? 'A revisão da semana fica ' + (rv.lista.length > 1 ? 'em ' : 'toda semana, ') + esc(PE.revTexto(a)) + ', dentro das horas pintadas.' : 'Com flashcards, a revisão é todo dia, nos cartões, e já entra dentro das horas pintadas.') + ' No passo ' + esc(PASSOS[IDS.indexOf('jeito')][0]) + ', você ' + (PE.revLigada(a) ? 'muda o dia e o tempo dela' : 'pode adicionar uma revisão no fim da semana') + '.' +
      ' Para todo mundo, no fim de cada bloco de matéria, o plano reserva de 1 a 3 dias para revisar e testar os flashcards, e depois o tempo de resolver todas as questões de prova do bloco, também as que você já fez.</p>' +
      '<p><b>Pinte só o tempo líquido</b>, sem as pausas longas. O idioma também entra dentro dessas horas; o resto vai para as matérias do ciclo.</p></div>';
    const pr = a.periodo || 'varia';
    h += bloco('Em que período você rende mais?', 'O plano põe nesse período o que mais se parece com a prova: questões e discursivas no tempo da prova. A leitura fica para as outras horas.',
      '<div class="pe-ops">' + Object.keys(ROT.periodo).map(function(k){ return op('periodo', k, pr === k, ROT.periodo[k]); }).join('') + '</div>');
    return h;
  };
  PE.ACOES.inicio = function(b){ const a = A(); a.inicio = b.value && b.value >= PE.HOJE ? b.value : proximoDia(a); a._inicioEscolheu = !!b.value && b.value >= PE.HOJE; refaz(); };
  PE.ACOES.inicioProx = function(){ const a = A(); a.inicio = proximoDia(a); a._inicioEscolheu = false; refaz(); };
  PE.ACOES.semanaIni = function(b){ A().semanaIni = +b.dataset.v; refaz(); };
  PE.ACOES.periodo = function(b){ A().periodo = b.dataset.v; refaz(); };
  PE.ACOES.pincel = function(b){ ST.pincel = b.dataset.v; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  PE.ACOES.pincelHoje = function(b){ ST.pincelHoje = b.dataset.v; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  PE.ACOES.porDia = function(b){ const p = b.dataset.v.split('|'), a = A(), d = +p[0]; a.porDia[d] = Math.max(0, Math.min(4, (a.porDia[d] || 0) + (+p[1]))); refaz(); };
  let pinta = null;
  PE.OUVE.mouseup = function(){ if(!pinta) return; const qual = pinta; pinta = null; if(qual === 'grade') refaz(); else { const y = window.scrollY; PE.render(); window.scrollTo(0, y); } };
  function ligaGrade(id, qual){
    const g = PE.$('#' + id); if(!g) return;
    const marca = function(c){
      const a = A(), d = +c.dataset.d, i = +c.dataset.i, p = qual === 'grade' ? ST.pincel || 'e' : ST.pincelHoje || 'h';
      const alvo = qual === 'grade' ? a.grade : (a.hoje = a.hoje || { grade: Array(7).fill('.'.repeat(PE.SLOTS)) }).grade;
      const gr = alvo[d].split(''); gr[i] = p; alvo[d] = gr.join('');
      c.className = 'cel' + (i % 2 ? '' : ' h') + (p !== '.' ? ' ' + p : '');
      c.style.background = qual === 'hoje' && p !== '.' ? PE.corHoje(p, a) : '';
    };
    let ult = null;
    const ate = function(c){
      const d = c.dataset.d, i = +c.dataset.i, de = ult && ult.d === d ? ult.i : i;
      for(let k = Math.min(de, i); k <= Math.max(de, i); k++){ const x = k === i ? c : g.querySelector('.cel[data-d="' + d + '"][data-i="' + k + '"]'); if(x) marca(x); }
      ult = { d: d, i: i };
    };
    g.addEventListener('mousedown', function(ev){ const c = ev.target.closest('.cel'); if(!c) return; pinta = qual; ult = null; ate(c); ev.preventDefault(); });
    g.addEventListener('mouseover', function(ev){ if(pinta !== qual) return; const c = ev.target.closest('.cel'); if(c) ate(c); });
    // no celular: tocar pinta meia hora; segurar e arrastar pinta várias; deslizar rápido rola a página
    let tq = null;
    const celEm = function(t){ const e = document.elementFromPoint(t.clientX, t.clientY), c = e && e.closest('.cel'); return c && g.contains(c) ? c : null; };
    g.addEventListener('touchstart', function(ev){
      const c = ev.target.closest('.cel'); if(!c || ev.touches.length > 1){ if(tq) clearTimeout(tq.h); tq = null; return; }
      const t = ev.touches[0], x = tq = { c: c, x: t.clientX, y: t.clientY, on: false };
      x.h = setTimeout(function(){ if(tq === x){ x.on = true; ult = null; ate(c); } }, 230);
    }, { passive: true });
    g.addEventListener('touchmove', function(ev){
      if(!tq) return; const t = ev.touches[0];
      if(!tq.on){ if(Math.abs(t.clientX - tq.x) + Math.abs(t.clientY - tq.y) > 9){ clearTimeout(tq.h); tq = null; } return; }
      ev.preventDefault(); const c = celEm(t); if(c) ate(c);
    }, { passive: false });
    const solta = function(ev){
      if(!tq) return; const x = tq; tq = null; clearTimeout(x.h);
      if(ev.cancelable) ev.preventDefault();          // sem o clique de mouse que o celular simula depois do toque
      if(!x.on && ev.type === 'touchcancel') return;
      if(!x.on) marca(x.c);
      if(qual === 'grade') refaz(); else PE.render();
    };
    g.addEventListener('touchend', solta); g.addEventListener('touchcancel', solta);
  }

  // ── 4. como você estuda hoje (opcional): só para a diretora ver de onde a pessoa parte ──
  ETAPA.hoje = function(a){
    const x = a.hoje || { grade: Array(7).fill('.'.repeat(PE.SLOTS)) };
    let h = cab('Mostre como você estuda hoje (opcional)', 'Pinte a sua semana de hoje com a cor de cada matéria, e a revisão, se você faz. O plano não copia esta grade: ela mostra à diretora pedagógica de onde você parte, para comparar com o plano novo.');
    const ch = Object.keys(PE.HOJE_PINCEL);
    h += '<div class="pe-pinceis"><span class="pe-rot" style="margin:0 .4rem 0 0">Pincel</span><div class="pe-ops">' + ch.concat(['.']).map(function(c){
      const on = (ST.pincelHoje || 'h') === c;
      return '<button class="pe-chip' + (on ? ' on' : '') + '" data-acao="pincelHoje" data-v="' + c + '"><span class="sw" style="background:' + (c === '.' ? 'transparent' : PE.corHoje(c, a)) + ';border:1px solid var(--border-strong)"></span>' + (c === '.' ? 'Apagar' : esc(PE.nomeHoje(c, a))) + '</button>';
    }).join('') + '</div></div>';
    h += gradeHtml('gradeHoje', x.grade, PE.ordemSemana(a), function(c){ return PE.corHoje(c, a); });
    const tot = {}; x.grade.forEach(function(g){ g.split('').forEach(function(c){ if(c !== '.') tot[c] = (tot[c] || 0) + 30; }); });
    if(Object.keys(tot).length) h += '<div class="pe-preenche" style="margin-top:.8rem">' + Object.keys(tot).map(function(c){ return '<span><i class="pe-bola" style="background:' + PE.corHoje(c, a) + '"></i>' + esc(PE.nomeHoje(c, a)) + ': <b>' + hm(tot[c]) + '</b></span>'; }).join('') + '</div>';
    return h;
  };
  // o que a resposta muda no plano (decisão do dono, 11/12: quem não faz questões começa pelos itens de provas
  // anteriores, que são menos). As médias são das 58 unidades com itens contados (dados-aulas.js, AULAS_UN.it).
  const mediaItens = function(){
    const L = Object.keys(window.PlanoDados.AULAS_UN || {}).map(function(k){ return window.PlanoDados.AULAS_UN[k].it; }).filter(Boolean);
    if(!L.length) return null;
    const m = function(f){ return Math.round(L.reduce(function(t, it){ return t + f(it); }, 0) / L.length); };
    return { prova: m(function(it){ return it[0]; }), todos: m(function(it){ return it[0] + it[3]; }), n: L.length };
  };
  function efeitoQuestoes(a){
    const md = mediaItens(), nao = a.questoesPrep === 'nao';
    const num = md ? (nao ? ' Em média, ' + md.prova + ' itens por unidade, em vez de ' + md.todos + '.' : ' Em média, ' + md.todos + ' itens por unidade.') : '';
    return '<p class="pe-efeito"><b>No seu plano:</b> ' + (nao ? 'o bloco de questões de cada unidade fica só com os itens de provas anteriores; os inéditos entram na próxima temporada.' :
      a.questoesPrep ? 'cada unidade termina com todos os itens: os de provas anteriores e os inéditos.' : 'com "Não faço questões", cada unidade fica só com os itens de provas anteriores; nas outras respostas, com todos os itens (provas anteriores e inéditos).') + num + '</p>';
  }
  PE.efeitoQuestoes = efeitoQuestoes;
  PE.ACOES.questoesPrep = function(b){
    const a = A(), v = b.dataset.v, q = a.questoesPrep;
    let obj = q === 'objetivas' || q === 'ambas', disc = q === 'discursivas' || q === 'ambas';
    if(v === 'objetivas') obj = !obj; else if(v === 'discursivas') disc = !disc; else { a.questoesPrep = v; refaz(); return; }
    a.questoesPrep = obj && disc ? 'ambas' : obj ? 'objetivas' : disc ? 'discursivas' : null;
    refaz();
  };

  // ── 5. datas suas e feriados ──
  // os feriados nacionais na próxima vez que cada um cai, a partir de 'ref' (o começo do plano ou hoje), na ordem
  // do calendário; o Carnaval tem 2 dias
  PE.listaFeriados = function(ref){
    const a0 = M.D(ref).getFullYear(), por = {};
    [a0, a0 + 1].forEach(function(ano){
      const f = M.feriados(ano), aqui = {};
      Object.keys(f).sort().forEach(function(k){ if(k >= ref) (aqui[f[k]] = aqui[f[k]] || []).push(k); });
      Object.keys(aqui).forEach(function(n){ if(!por[n]) por[n] = aqui[n]; });
    });
    return Object.keys(por).map(function(n){ return { nome: n, dias: por[n] }; }).sort(function(x, y){ return x.dias[0] < y.dias[0] ? -1 : 1; });
  };
  ETAPA.datas = function(a){
    const c = ST.cal2 = ST.cal2 || { mes: PE.HOJE.slice(0, 7), a: null, b: null };
    let h = cab('Datas suas', 'A vida não é só estudo e trabalho: ela é imprevisível, e as pausas também fazem parte de um plano que funciona. Marque aqui as datas que você já sabe que não pode estudar: uma viagem, uma cirurgia, um casamento, um aniversário. Dá para pôr datas novas depois, com o plano pronto: ele se refaz.');
    h += '<p class="pe-mini" style="margin:-.6rem 0 1rem">Clique no primeiro dia e depois no último; para um dia só, clique duas vezes no mesmo dia. A folga de toda semana não entra aqui: ela já está na sua semana (o dia que você não pintou).</p>';
    h += '<div class="pe-cal2" id="cal2">' + [0, 1].map(function(k){ return mesHtml(a, c, k); }).join('') + '</div>';
    h += '<div class="pe-tres" style="align-items:end;margin-top:1rem"><div class="field"><label class="label" for="dtNome">Nome</label><input class="pe-in" id="dtNome" placeholder="ex.: Viagem a Recife"></div>' +
      '<div class="field"><label class="label">Período</label><div class="pe-in" style="color:var(--text-dim)">' + (c.a ? PE.dataCurta(c.a) + (c.b && c.b !== c.a ? ' a ' + PE.dataCurta(c.b) : ' (um dia)') : 'escolha no calendário') + '</div></div>' +
      '<div class="field"><label class="pe-caixa"><input type="checkbox" id="dtAnual"><span>repete todo ano</span></label><button class="btn-primary btn-sm" style="margin-top:.5rem" data-acao="poeData">Adicionar a data</button></div></div>';
    h += bloco('As suas datas', '', a.datas.length ? '<ul class="pe-lista">' + a.datas.map(function(d, i){ return '<li><span class="sg">' + (d.anual ? 'todo ano' : '') + '</span><span class="pe-grow">' + esc(d.nome) + ' · ' + PE.dataCurta(d.de) + (d.ate !== d.de ? ' a ' + PE.dataCurta(d.ate) : '') + '</span><a class="pe-link" data-acao="tiraData" data-v="' + i + '">Remover</a></li>'; }).join('') + '</ul>' : '<p class="pe-mini">Nenhuma.</p>');
    const fm = a.feriadosModo || (a.feriados === false ? 'sim' : 'nao'), ref = a.inicio && a.inicio > PE.HOJE ? a.inicio : PE.HOJE;
    // ponto 15: uma lista suspensa com Sim / Em alguns / Não (pedido do dono); "Em alguns" abre os feriados para marcar
    let fer = '<select class="pe-in pe-fer-dd" aria-label="Estuda nos feriados nacionais?" data-muda="ferModo">' + ['sim', 'alguns', 'nao'].map(function(k){ return '<option value="' + k + '"' + (fm === k ? ' selected' : '') + '>' + ROT.feriadosModo[k] + '</option>'; }).join('') + '</select>';
    if(fm === 'alguns'){
      const est = a.feriadosEstuda || [];
      fer += '<p class="pe-mini" style="margin:1rem 0 .6rem">Marque os feriados em que você <b>estuda</b>. Nos outros, o plano não põe estudo. As datas são as da próxima vez que cada feriado cai; nos outros anos, vale a mesma escolha.</p><div class="pe-fer">' +
        PE.listaFeriados(ref).map(function(f){ return '<label class="pe-caixa"><input type="checkbox" data-muda="ferEstuda" data-v="' + esc(f.nome) + '"' + (est.indexOf(f.nome) >= 0 ? ' checked' : '') + '><span>' + esc(f.nome) + ' <span class="pe-mini">· ' + f.dias.map(PE.dataCurta).join(' e ') + '</span></span></label>'; }).join('') + '</div>';
    }
    h += bloco('Estuda nos feriados nacionais (Carnaval, Sexta-feira Santa e Corpus Christi incluídos)?', '', fer);
    return h;
  };
  function mesHtml(a, c, k){
    const p = c.mes.split('-'), d1 = new Date(+p[0], +p[1] - 1 + k, 1, 12), ano = d1.getFullYear(), mes = d1.getMonth(), n = new Date(ano, mes + 1, 0).getDate();
    let h = '<div class="mes"><h5>' + (k === 0 ? '<button data-acao="calMes" data-v="-1" aria-label="Mês anterior">‹</button>' : '<span></span>') + PE.MESES[mes].charAt(0).toUpperCase() + PE.MESES[mes].slice(1) + ' de ' + ano + (k === 1 ? '<button data-acao="calMes" data-v="1" aria-label="Próximo mês">›</button>' : '<span></span>') + '</h5><div class="gr">' +
      PE.DIAS.map(function(x){ return '<span class="wd">' + x.slice(0, 1) + '</span>'; }).join('');
    for(let i = 0; i < d1.getDay(); i++) h += '<span class="d fora"></span>';
    for(let dd = 1; dd <= n; dd++){
      const key = M.iso(new Date(ano, mes, dd, 12)), tem = M.folga({ datas: a.datas, feriados: false }, M.D(key));
      const cls = (M.feriado(M.D(key)) ? ' fer' : '') + (tem ? ' tem' : '') + (key === c.a ? ' a' : '') + (key === c.b ? ' b' : '') + (c.a && c.b && key >= c.a && key <= c.b && c.a !== c.b ? ' in' : '');
      h += '<span class="d' + cls + '" data-k="' + key + '" title="' + esc(M.feriado(M.D(key)) || (tem ? tem.nome : '')) + '">' + dd + '</span>';
    }
    return h + '</div></div>';
  }
  // redesenha sem perder a rolagem nem o que está digitado e ainda não foi gravado
  const manter = function(ids){
    const v = ids.map(function(i){ const e = PE.$('#' + i); return e ? (e.type === 'checkbox' ? e.checked : e.value) : null; }), y = window.scrollY;
    PE.render(); window.scrollTo(0, y);
    ids.forEach(function(i, k){ const e = PE.$('#' + i); if(e && v[k] != null){ if(e.type === 'checkbox') e.checked = v[k]; else e.value = v[k]; } });
  };
  function ligaCal(){
    const el = PE.$('#cal2'); if(!el) return;
    el.addEventListener('click', function(ev){
      const d = ev.target.closest('.d[data-k]'); if(!d) return;
      const c = ST.cal2, k = d.dataset.k;
      if(!c.a || c.b){ c.a = k; c.b = null; } else if(k < c.a){ c.a = k; } else c.b = k;
      manter(['dtNome', 'dtAnual']);
    });
    el.addEventListener('mouseover', function(ev){
      const d = ev.target.closest('.d[data-k]'), c = ST.cal2; if(!d || !c.a || c.b) return;
      PE.$$('.d[data-k]', el).forEach(function(x){ x.classList.toggle('in', x.dataset.k > c.a && x.dataset.k <= d.dataset.k); });
    });
  }
  PE.ACOES.calMes = function(b){ const p = ST.cal2.mes.split('-'), d = new Date(+p[0], +p[1] - 1 + (+b.dataset.v), 1, 12); ST.cal2.mes = M.iso(d).slice(0, 7); manter(['dtNome', 'dtAnual']); };
  PE.ACOES.poeData = function(){
    const c = ST.cal2, a = A(), nome = (PE.$('#dtNome').value || '').trim() || 'Data sua';
    if(!c.a){ PE.toast('Escolha o dia (ou o primeiro e o último) no calendário.'); return; }
    a.datas.push({ de: c.a, ate: c.b || c.a, nome: nome, anual: PE.$('#dtAnual').checked });
    ST.cal2 = { mes: c.mes, a: null, b: null };
    PE.recalcular('Data nova: ' + nome + '.', true); PE.render();
    PE.toast(PE.aviso || 'Data registrada.');
  };
  PE.ACOES.tiraData = function(b){ const a = A(); const x = a.datas.splice(+b.dataset.v, 1)[0]; PE.recalcular('Você tirou a data "' + x.nome + '".', true); PE.render(); };
  PE.ACOES.ferModo = function(b){ const a = A(); a.feriadosModo = b.value || b.dataset.v; a.feriadosEstuda = a.feriadosEstuda || []; refaz(); };
  PE.ACOES.ferEstuda = function(b){
    const a = A(), l = a.feriadosEstuda = (a.feriadosEstuda || []).slice(), i = l.indexOf(b.dataset.v);
    if(b.checked && i < 0) l.push(b.dataset.v); else if(!b.checked && i >= 0) l.splice(i, 1);
    PE.recalcular(null, true);
  };

  // ── 6. materiais: Falcon, cursos de fora e livros da bibliografia ──
  // Pedido 30 (14/12/2026): sem a lista de cursos do mercado nem nome de professor (a equipe não quer fazer propaganda de
  // outros cursos). A pessoa escreve o curso dela; os que vieram da lista antiga (c.ref) continuam com o nome que tinham.
  const refC = function(id){ return PE.ADM.cursos.find(function(x){ return x.id === id; }); };
  const matsDe = function(c){ const r = c.ref ? refC(c.ref) : null; return c.mats || (r ? r.mats : []); };
  // o cartão do curso que a pessoa marcou: nome no plano, o link dela (atalho) e a capa
  function cartaoCurso(a, c, i){
    // o curso escrito pela pessoa mostra todas as matérias (antes, a desmarcada sumia do cartão e não voltava); o da lista antiga, as dele
    const r = c.ref ? refC(c.ref) : null, base = r ? r.mats : TODAS, usa = matsDe(c), ed = ST.cursoEdita === i, nome = c.nome || (r ? r.curso : c.livre);
    let h = '<li class="pe-meu"><span class="pe-meu-capa' + (c.capa ? ' tem' : '') + '"' + (c.capa ? ' style="background-image:url(' + PE.cssUrl(c.capa) + ')"' : '') + '>' + (c.capa ? '' : esc((r ? r.empresa : nome).slice(0, 2))) + '</span><div class="pe-grow">' +
      '<b>' + esc(nome) + '</b> <span class="pe-mini">· ' + esc(r ? r.empresa : 'escrito por você') + '</span>' +
      (base.length ? '<div class="pe-ops pe-ops-mini">' + base.map(function(s){ return '<button class="pe-chip' + (usa.indexOf(s) >= 0 ? ' on' : '') + '" data-acao="cursoMat" data-v="' + i + '|' + s + '">' + s + '</button>'; }).join('') + '<span class="pe-mini">as matérias em que você usa o curso</span></div>'
        : '<div class="pe-mini">Sem aulas: não conta como curso de nenhuma matéria. Fica no seu plano como ferramenta.</div>') +
      (c.link && !ed ? '<div class="pe-mini">' + SVG_LINK + ' seu atalho: ' + esc(c.link) + '</div>' : '');
    if(ed) h += '<div class="pe-meu-ed"><div class="field"><label class="label">Nome no seu plano</label><input class="pe-in" value="' + esc(nome) + '" data-muda="cursoCampo" data-v="' + i + '|nome"></div>' +
      '<div class="field"><label class="label">Seu atalho para o curso</label><input class="pe-in" value="' + esc(c.link || '') + '" placeholder="Cole o link da sua área de aluno" data-muda="cursoCampo" data-v="' + i + '|link"><span class="field-help">É o seu link: o cartão do curso no seu plano abre direto ali.</span></div>' +
      '<div class="field"><span class="label">Capa</span><div class="pe-capa-ed">' + (c.capa ? '<span class="pe-capa-prev" style="background-image:url(' + PE.cssUrl(c.capa) + ')" role="img" aria-label="A capa do seu curso"></span>' : '') +
      '<label class="btn-ghost btn-sm">' + (c.capa ? 'Trocar a imagem' : 'Escolher uma imagem') + '<input type="file" accept="image/*" data-muda="cursoCapa" data-v="' + i + '"></label>' + (c.capa ? '<a class="pe-link" data-acao="cursoSemCapa" data-v="' + i + '">Tirar</a>' : '') + '</div>' +
      '<span class="field-help">Uma foto ou um print da capa do seu curso. Ela aparece no Meu plano, na ficha da matéria e no PDF do seu plano.</span></div></div>';
    return h + '</div><div class="pe-meu-acts"><a class="pe-link" data-acao="cursoEdita" data-v="' + i + '">' + (ed ? 'Pronto' : 'Editar o cartão') + '</a><a class="pe-link" data-acao="tiraCurso" data-v="' + i + '">Remover</a></div></li>';
  }
  ETAPA.materiais = function(a){
    let h = cab('Seus materiais', 'O que você tem da Falcon entra com as unidades. O resto entra pela estrutura da Falcon, capítulo por capítulo, e você estuda pelo curso ou pelo livro que indicar aqui.');
    h += bloco('Na Falcon', 'Já vem marcado o que você tem. Desmarque a matéria que você prefere estudar por outro material.', '<div class="pe-ops">' + PE.MATS.map(function(s){ return op('falcon', s, !!a.falcon[s], curto(s)); }).join('') + op('banco', '1', !!a.banco, 'Banco de questões', 'todas as provas, por tema') + '</div>');
    h += bloco('Por onde você estuda cada matéria', 'Marque a Falcon acima e veja a matéria mudar de lugar.', PE.FORM_PROFUNDIDADE(a));
    // cursos: a pessoa escreve o dela (nome, matérias e, se quiser, o atalho); o cartão do curso aceita nome, atalho e capa
    let cu = (a.cursos || []).length ? '<ul class="pe-lista pe-meus">' + a.cursos.map(function(c, i){ return cartaoCurso(a, c, i); }).join('') + '</ul>' : '<p class="pe-mini">Nenhum curso de fora.</p>';
    cu += '<div class="pe-livre"><span class="pe-rot">' + ((a.cursos || []).length ? 'Mais um curso' : 'Escreva o seu curso') + '</span><div class="pe-duas"><input class="pe-in" id="cursoLivre" placeholder="Nome do curso e de quem dá"><input class="pe-in" id="cursoLink" placeholder="Seu atalho para o curso (opcional)"></div>' +
      '<div class="pe-ops pe-ops-mini" style="margin-top:.6rem">' + TODAS.map(function(s){ return '<button class="pe-chip' + ((ST.matsLivre || []).indexOf(s) >= 0 ? ' on' : '') + '" data-acao="matLivre" data-v="' + s + '">' + s + '</button>'; }).join('') + '</div>' +
      '<div class="pe-acts" style="margin-top:.6rem"><button class="btn-secondary btn-sm" data-acao="poeLivre">Adicionar o curso</button></div></div>';
    h += bloco('Cursos de fora', 'Escreva o nome do curso e marque as matérias em que você o usa. Ele entra no seu plano, na ficha de cada matéria e no PDF.', cu);
    // livros
    let lv = (a.livros || []).length ? '<ul class="pe-livros">' + a.livros.map(function(l, i){
      const o = l.id ? PE.livroDe(l.id) : null;
      return '<li>' + (o ? PE.capaLivro(o, 44) : '<span class="pe-capa pe-capa-vazia" style="width:44px;height:66px"></span>') + '<div class="pe-grow"><b>' + esc(o ? o.t : l.livre) + '</b>' +
        '<div class="pe-mini">' + (o ? esc(o.a) + (o.y ? ', ' + o.y : '') + ' · ' + o.m.join(' · ') : 'escrito por você · ' + (l.mats || []).join(' · ')) + '</div></div><a class="pe-link" data-acao="tiraLivro" data-v="' + i + '">Remover</a></li>';
    }).join('') + '</ul>' : '<p class="pe-mini">Nenhum livro ainda.</p>';
    const ql = (ST.buscaLivro || '').toLowerCase().trim();
    const tem = function(id){ return (a.livros || []).some(function(l){ return String(l.id) === String(id); }); };
    const livros = ql.length >= 2 ? window.PlanoDados.BIBLIO.obras.filter(function(o){ return (o.t + ' ' + o.st + ' ' + o.a + ' ' + o.m.join(' ')).toLowerCase().indexOf(ql) >= 0; }).slice(0, 12) : [];
    const etq = ql.length >= 2 ? PE.ADM.livrosEtiqueta.filter(function(e){ return e.t.toLowerCase().indexOf(ql) >= 0; }) : [];
    lv += '<div class="pe-busca"><div class="input-group">' + SVG_BUSCA + '<input class="input" id="buscaLivro" data-muda="buscaLivro" value="' + esc(ST.buscaLivro || '') + '" placeholder="Procure no banco de bibliografia: título, autor ou matéria (ex.: Boris Fausto, Caio Prado, GEO)"></div>' +
      (ql.length >= 2 ? '<ul class="pe-livros pe-achados">' + livros.map(function(o){
        return '<li>' + PE.capaLivro(o, 44) + '<div class="pe-grow"><b>' + esc(o.t) + '</b>' + (o.st ? '<div class="pe-mini">' + esc(o.st) + '</div>' : '') + '<div class="pe-mini">' + esc(o.a) + (o.y ? ', ' + o.y : '') + ' · ' + o.m.join(' · ') + '</div></div>' +
          (tem(o.id) ? '<span class="pe-tag ok">Adicionado</span>' : '<button class="btn-secondary btn-sm" data-acao="poeLivro" data-v="' + o.id + '">Adicionar</button>') + '</li>';
      }).join('') + etq.map(function(e){ return '<li><span class="pe-capa pe-capa-vazia" style="width:44px;height:66px"></span><div class="pe-grow"><b>' + esc(e.t) + '</b><div class="pe-mini">etiqueta de ' + e.n + (e.n === 1 ? ' aluno' : ' alunos') + ' · ' + e.mats.join(' · ') + '</div></div><button class="btn-secondary btn-sm" data-acao="poeEtiqueta" data-v="' + esc(e.t) + '">Adicionar</button></li>'; }).join('') +
        (livros.length || etq.length ? '' : '<li><span class="pe-mini">Nenhum livro com esse nome no banco. Escreva o seu abaixo.</span></li>') + '</ul>' :
        '<p class="pe-mini" style="margin-top:.5rem">As ' + window.PlanoDados.BIBLIO.obras.length + ' obras do banco de bibliografia da Falcon. As que ainda não têm capa aparecem com o título e o autor no lugar da capa. Digite pelo menos duas letras.</p>') + '</div>';
    lv += '<div class="pe-livre"><span class="pe-rot">Não está no banco? Escreva o livro</span><input class="pe-in" id="livroLivre" placeholder="Título e autor"><div class="pe-ops pe-ops-mini" style="margin-top:.6rem">' +
      TODAS.map(function(s){ return '<button class="pe-chip' + ((ST.matsLivro || []).indexOf(s) >= 0 ? ' on' : '') + '" data-acao="matLivro" data-v="' + s + '">' + s + '</button>'; }).join('') + '</div>' +
      '<div class="pe-acts" style="margin-top:.6rem"><button class="btn-secondary btn-sm" data-acao="poeLivroLivre">Adicionar o livro</button></div></div>';
    h += bloco('Livros', 'Para a matéria que não tem curso, o plano indica o livro que você escolher.', lv);
    // v5: sai "Você estuda mais por" (manuais ou bibliografia): não mudava o plano; o tempo de leitura vem do teste de ritmo
    const aq = a.aquisicao || [];
    h += bloco('Como você pretende conseguir os livros?', 'Marque todos os jeitos que valem para você. O PDF do plano sugere a bibliografia que você consegue ter à mão, e a diretora pedagógica leva isso em conta.',
      '<div class="pe-fer">' + Object.keys(ROT.aquisicao).map(function(k){ return caixa('aquisicao', k, aq.indexOf(k) >= 0, ROT.aquisicao[k]); }).join('') + '</div>');
    h += bloco('Para o que não tem curso nem livro, você estuda por', '', '<input class="pe-in" data-muda="material" value="' + esc(a.material) + '">');
    return h;
  };
  const foco = function(id){ const i = PE.$('#' + id); if(i){ i.focus(); i.setSelectionRange(i.value.length, i.value.length); } };
  PE.ACOES.falcon = function(b){ const a = A(); a.falcon = Object.assign({}, a.falcon); a.falcon[b.dataset.v] = !a.falcon[b.dataset.v]; PE.A()._falconEscolheu = true; refaz(); };
  PE.ACOES.banco = function(){ const a = A(); a.banco = !a.banco; a._bancoEscolheu = true; refaz(); };
  PE.ACOES.buscaLivro = function(b){ ST.buscaLivro = b.value; const y = window.scrollY; PE.render(); window.scrollTo(0, y); foco('buscaLivro'); };
  PE.ACOES.cursoMat = function(b){
    const v = b.dataset.v.split('|'), c = A().cursos[+v[0]];
    const l = matsDe(c).slice(), i = l.indexOf(v[1]); if(i >= 0) l.splice(i, 1); else l.push(v[1]);
    if(!l.length){ PE.toast('O curso fica com pelo menos uma matéria. Para tirar o curso, use Remover.'); return; }
    c.mats = TODAS.filter(function(s){ return l.indexOf(s) >= 0; }); refaz();
  };
  PE.ACOES.cursoEdita = function(b){ ST.cursoEdita = ST.cursoEdita === +b.dataset.v ? null : +b.dataset.v; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  PE.ACOES.cursoCampo = function(b){
    const v = b.dataset.v.split('|'), c = A().cursos[+v[0]], t = b.value.trim(), r = c.ref ? refC(c.ref) : null;
    if(v[1] === 'nome'){ if(c.ref){ c.nome = t && t !== r.curso ? t : undefined; } else c.livre = t || c.livre; } else c[v[1]] = v[1] === 'link' ? PE.urlSegura(t) : t;
    const y = window.scrollY; PE.render(); window.scrollTo(0, y);
  };
  // a capa vem do computador: a imagem é reduzida (600 px de largura, como as capas dos cursos da Falcon) e fica no plano
  PE.ACOES.cursoCapa = function(b){
    const f = b.files && b.files[0], c = A().cursos[+b.dataset.v]; if(!f || !c) return;
    const fr = new FileReader();
    fr.onload = function(){
      const im = new Image();
      im.onload = function(){
        const k = Math.min(1, 440 / im.width), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); c.capa = cv.toDataURL('image/jpeg', 0.74);
        const y = window.scrollY; PE.render(); window.scrollTo(0, y); PE.toast('Capa salva. Ela aparece na ficha da matéria e no PDF.');
      };
      im.onerror = function(){ PE.toast('Não deu para abrir essa imagem. Tente um arquivo JPG ou PNG.'); };
      im.src = fr.result;
    };
    fr.readAsDataURL(f);
  };
  PE.ACOES.cursoSemCapa = function(b){ const c = A().cursos[+b.dataset.v]; delete c.capa; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  const alterna = function(chave){ return function(b){ const l = ST[chave] = ST[chave] || [], i = l.indexOf(b.dataset.v); if(i >= 0) l.splice(i, 1); else l.push(b.dataset.v); b.classList.toggle('on'); }; };
  PE.ACOES.matLivre = alterna('matsLivre');
  PE.ACOES.matLivro = alterna('matsLivro');
  PE.ACOES.poeLivre = function(){ const n = PE.$('#cursoLivre').value.trim(); if(!n || !(ST.matsLivre || []).length){ PE.toast('Escreva o nome e marque as matérias do curso.'); return; } A().cursos.push({ livre: n, mats: ST.matsLivre.slice(), link: PE.urlSegura(PE.$('#cursoLink').value) }); ST.matsLivre = []; refaz(); };
  PE.ACOES.tiraCurso = function(b){ A().cursos.splice(+b.dataset.v, 1); ST.cursoEdita = null; refaz(); };
  PE.ACOES.poeLivro = function(b){ const a = A(); a.livros = a.livros || []; if(!a.livros.some(function(l){ return String(l.id) === b.dataset.v; })) a.livros.push({ id: b.dataset.v }); refaz(); };
  PE.ACOES.poeEtiqueta = function(b){ const a = A(), e = PE.ADM.livrosEtiqueta.find(function(x){ return x.t === b.dataset.v; }); a.livros = a.livros || []; a.livros.push({ livre: e.t, mats: e.mats.slice() }); e.n++; refaz(); };
  PE.ACOES.poeLivroLivre = function(){
    const n = PE.$('#livroLivre').value.trim(); if(!n || !(ST.matsLivro || []).length){ PE.toast('Escreva o título e marque as matérias do livro.'); return; }
    const a = A(); a.livros = a.livros || []; a.livros.push({ livre: n, mats: ST.matsLivro.slice() });
    ST.matsLivro = []; refaz(); PE.toast('Livro adicionado.');
  };
  PE.ACOES.tiraLivro = function(b){ A().livros.splice(+b.dataset.v, 1); refaz(); };
  PE.ACOES.material = function(b){ A().material = b.value; PE.recalcular(null, true); };
  PE.ACOES.aquisicao = function(b){ const a = A(), l = a.aquisicao = (a.aquisicao || []).slice(), i = l.indexOf(b.dataset.v); if(b.checked && i < 0) l.push(b.dataset.v); else if(!b.checked && i >= 0) l.splice(i, 1); };

  // ── 7. como você estuda: ciclos (Ubique ou os seus), flashcards, discursivas, questões antes e técnicas ──
  const SIG_CICLO = { LPL: 'leitura', RED: 'redação' };
  const nomeCiclo = function(s){ return SIG_CICLO[s] || curto(s); };
  ETAPA.jeito = function(a){
    let h = cab('Como você estuda');
    const ub = PE.CICLOS.filter(function(c){ return !c.final; });
    const txtUb = ub.map(function(c){ return 'ciclo ' + c.n + ' com ' + c.mats.map(nomeCiclo).join(', '); }).join('; ') + '; e a reta final. Português, inglês e o seu terceiro idioma em todos';
    let ci = '<div class="pe-tres">' + op('modo', 'ciclos', a.modo === 'ciclos', 'Em ciclos', 'um grupo de matérias por vez, com a revisão do grupo no fim') + op('modo', 'sequencia', a.modo === 'sequencia', 'Em sequência', '2, 3 ou 4 matérias por vez: uma termina, e a próxima da fila entra') + op('modo', 'integrado', a.modo === 'integrado', 'Integrado', 'todas as matérias na mesma semana, com um simulado a cada 4 semanas, e a reta final no fim') + '</div>';
    if(a.modo === 'ciclos'){
      const cm = a.ciclosModo || 'ubique';
      ci += '<div class="pe-duas" style="margin-top:.8rem">' + op('ciclosModo', 'ubique', cm === 'ubique', ROT.ciclosModo.ubique, txtUb) + op('ciclosModo', 'meus', cm === 'meus', ROT.ciclosModo.meus, 'de 1 a 6 ciclos, cada um com o nome e as matérias que você quiser, idiomas inclusive') + '</div>';
      ci += cm === 'meus' ? editorCiclos(a) : ciclosUbique(a);
    }
    if(a.modo === 'sequencia') ci += '<div class="pe-ciclos-meus">' + PE.seqEditor({ a: a, porVez: PE.porVez(a), fila: PE.filaSeq(a), ac: 'sq' }) + (PE.temHoras(a) ? '<p class="pe-efeito"><b>No seu plano:</b> com ' + PE.porVez(a) + ' matérias por vez, o plano termina em ' + PE.mesAno(fimMostra()) + '.</p>' : '<p class="pe-efeito"><b>No seu plano:</b> as datas aparecem quando você pintar a sua semana.</p>') + '</div>';
    h += bloco('Ciclos, sequência ou tudo junto', '', ci);
    // flashcards
    let fc = '<div class="pe-ops">' + ['falcon', 'anki', 'remnote', 'quizlet', 'outros', 'nao'].map(function(k){ return op('flash', k, a.flash === k, k === 'nao' ? 'Não uso' : NOME_FLASH[k].charAt(0).toUpperCase() + NOME_FLASH[k].slice(1)); }).join('') + '</div>';
    if(a.flash !== 'nao'){
      // o aviso aprovado; no passo das técnicas, a última frase fala da constância (ponto 9 do retorno 3)
      fc += '<div class="pe-aviso" style="margin-top:.9rem"><div>' + esc(PE.AVISO_FC.replace(/\s*Por isso, hoje o plano deixa só a revisão, sem cards novos\.\s*$/, ' É por isso que ela é eficaz, e é por isso que pede constância.')) + '</div></div>';
      if(a.flash !== 'falcon') fc += '<div class="pe-duas" style="margin-top:.8rem"><div class="field"><label class="label">Cartões por dia, em média</label><input class="pe-in" type="number" min="0" value="' + a.cartoes + '" data-muda="cartoes"></div><div class="field"><label class="label">Segundos por cartão, em média</label><input class="pe-in" type="number" min="5" value="' + a.segCarta + '" data-muda="segCarta"></div></div>' +
        '<p class="pe-aviso at" style="margin-top:.8rem"><span>O plano não enxerga o aplicativo de fora: se a pilha mudar muito, atualize aqui.</span></p>';
      fc += '<p class="pe-mini" style="margin-top:.6rem">No seu dia: ' + esc(PE.textoFolgaFC(a)) + '.' + (a.flash === 'falcon' ? ' A pilha segue os seus cartões na Falcon (1 min por cartão, conservador).' + (PE.NUM.flash != null ? ' Hoje: ' + PE.NUM.flash + (PE.NUM.flash === 1 ? ' cartão.' : ' cartões.') : '') : '') + '</p>';
      const q = a.flashQuando || 'auto';
      fc += '<div class="field" style="margin-top:1rem"><label class="label">Quando a revisão por flashcards acontece no seu dia?</label><div class="pe-ops">' +
        op('flashQ', 'auto', q === 'auto', ROT.flashQuando.auto, 'até 5 h no dia: uma vez, no começo; com 6 h ou mais: também 15 min no fim') +
        op('flashQ', 'cab', q === 'cab', ROT.flashQuando.cab, 'os que vencem hoje e os novos de ontem') + op('flashQ', 'fim', q === 'fim', ROT.flashQuando.fim, 'no fim do dia') + op('flashQ', 'duas', q === 'duas', ROT.flashQuando.duas, 'no começo e 15 min no fim, todo dia') + '</div>' +
        '<span class="field-help">Nenhum estudo compara manhã, noite ou duas vezes. Escolha a hora em que você consegue fazer todo dia.</span></div>';
    } else fc += '<p class="pe-mini" style="margin-top:.6rem">Sem flashcards, o plano põe 30 min de folha em branco (evocação) no começo de cada dia e uma revisão da semana. No fim de cada bloco de matéria, todo mundo tem de 1 a 3 dias de revisão e, em seguida, todas as questões de prova do bloco.</p>';
    h += bloco('Flashcards', '', fc);
    h += bloco(a.flash === 'nao' ? 'Revisão da semana' : 'Revisão extra', '', PE.revisaoHtml(a, 'form'));
    // discursivas, correção e questões antes
    const dm = a.discModo || 'brainstorm', co = a.correcao;
    h += bloco('Discursivas no estudo', 'No fim de cada unidade com discursiva de prova.', '<div class="pe-duas">' +
      op('discModo', 'brainstorm', dm === 'brainstorm', 'Só o brainstorm agora (recomendado)', '20 min: ler o comando e listar argumentos e exemplos; o texto inteiro, no tempo da prova, fica para a revisão') +
      op('discModo', 'redigir', dm === 'redigir', 'Brainstorm e texto inteiro', 'o texto inteiro, no tempo da prova, logo depois do brainstorm') + '</div>' +
      '<div class="field" style="margin-top:1rem"><label class="label">Você tem correção profissional das suas discursivas?</label><div class="pe-ops">' + op('correcao', 'sim', co === 'sim', ROT.correcao.sim) + op('correcao', 'nao', co === 'nao', ROT.correcao.nao) + '</div>' +
      '<span class="field-help">Sem correção, o plano põe a autocorreção comparada: você compara o seu texto com o padrão de resposta da banca, ponto por ponto.</span></div>');
    // ponto 14, com as palavras do dono (pedido 30: veio do passo "Como você estuda hoje", que quem está começando não vê; a resposta
    // muda o plano de todos): as duas primeiras podem ir juntas (eram caixas na v3); as duas últimas são sozinhas
    const q = a.questoesPrep, obj = q === 'objetivas' || q === 'ambas', disc = q === 'discursivas' || q === 'ambas';
    h += bloco('Você faz questões durante a preparação?', 'Pode marcar as duas primeiras juntas. A resposta muda o bloco de questões no fim de cada unidade, e a diretora vê o que você marcou.',
      '<div class="pe-ops">' + op('questoesPrep', 'objetivas', obj, ROT.questoesPrep.objetivas) + op('questoesPrep', 'discursivas', disc, ROT.questoesPrep.discursivas) +
      op('questoesPrep', 'poucas', q === 'poucas', ROT.questoesPrep.poucas) + op('questoesPrep', 'nao', q === 'nao', ROT.questoesPrep.nao) + '</div>' + efeitoQuestoes(a));
    h += bloco('Questões antes de ler', 'A ordem da unidade não muda: é só um lembrete na tarefa de leitura.', '<div class="pe-ops">' + op('qAntesF', '1', a.qAntes, 'Quero o lembrete', 'passar os olhos nas questões antes de ler') + op('qAntesF', '0', !a.qAntes, 'Sem lembrete') + '</div>');
    // técnicas
    const T = window.PlanoDados.TECNICAS, novato = a.nivel === 'nunca', pad = novato ? PE.tecnicasPadrao(a) : null;
    if(novato && !a._tecEscolheu) a.tecnicas = Object.assign({}, pad, a.tecnicas.pomodoro ? { pomodoro: true } : {});
    let tc = (novato ? '<div class="pe-aviso" style="margin-bottom:1rem"><div><b>Você está começando: a plataforma já escolheu por você,</b> pelas horas da sua semana (' + hm(PE.horasSemana(a) * 60) + '). Pode trocar agora ou depois, em Ajustar o plano.</div></div>' : '') +
      '<p class="pe-mini" style="margin:0 0 .8rem">' + esc(T.regras) + (T.regrasFonte ? ' <span class="pe-fonte">(' + esc(T.regrasFonte) + ')</span>' : '') + '</p>';
    const grupos = []; T.lista.forEach(function(t){ if(grupos.indexOf(t.grupo) < 0) grupos.push(t.grupo); });
    tc += grupos.map(function(g){
      return '<div class="pe-tec-g"><span class="pe-rot">' + esc(g) + '</span>' + T.lista.filter(function(t){ return t.grupo === g; }).map(function(t){
        const usa = !!a.tecnicas[t.id], aberta = ST.tecAberta === t.id;
        return '<div class="pe-tec' + (usa ? ' usa' : '') + (aberta ? ' aberta' : '') + '"><div class="pe-tec-h"><button class="pe-tec-nome" data-acao="tecAbre" data-v="' + t.id + '" aria-expanded="' + aberta + '">' + SVG_SETA + esc(t.nome) + (t.fora ? ' <span class="chip chip-warn">fora do método</span>' : '') + '</button>' +
          '<button class="pe-tec-usa" data-acao="tecnica" data-v="' + t.id + '" aria-pressed="' + usa + '">' + (usa ? PE.CHECK + ' Uso' : 'Usar') + '</button></div>' +
          (aberta ? '<div class="pe-tec-b"><p>' + esc(t.oque) + '</p><p><b>Quando:</b> ' + esc(t.quando) + '</p><div class="pe-duas"><div><span class="pe-rot pe-verde">Vantagens</span><ul>' + t.vant.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
            '<div><span class="pe-rot pe-ambar">Desvantagens</span><ul>' + t.desv.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></div>' + (t.fonte ? '<p class="pe-fonte">Fonte: ' + esc(t.fonte) + '</p>' : '') + '</div>' : '') + '</div>';
      }).join('') + '</div>';
    }).join('');
    h += bloco('Técnicas', 'Clique no nome para ver como funciona, com vantagens e desvantagens. Marque as que você usa.', tc);
    return h;
  };
  // os ciclos da pessoa: de 1 a 6, cada um com nome e as matérias que ela quiser (pode tirar e pôr idiomas)
  function editorCiclos(a){
    const L = a.ciclosMeus, info = infoCiclos(a);
    let np = 0;
    let h = '<div class="pe-ciclos-meus"><div class="pe-row"><span class="pe-rot" style="margin:0">Quantos ciclos</span><div class="seg">' + [1, 2, 3, 4, 5, 6].map(function(n){ return '<button class="seg-btn' + (L.length === n ? ' is-active' : '') + '" data-acao="ciclosN" data-v="' + n + '" aria-pressed="' + (L.length === n) + '">' + n + '</button>'; }).join('') + '</div>' +
      '<span class="pe-mini">Depois dos seus ciclos vem a reta final, com tudo.</span></div>';
    h += L.map(function(c, i){
      const x = c.mats.some(function(s){ return PE.noPlano0(a, s); }) ? info[np++] : null;
      return '<div class="pe-ciclo-meu"><div class="field"><label class="label" for="cn' + i + '">Nome do ciclo ' + (i + 1) + '</label><input class="pe-in" id="cn' + i + '" value="' + esc(c.nome) + '" placeholder="ex.: Ciclo ' + (i + 1) + ' · Matérias históricas" data-muda="cicloNome" data-v="' + i + '"></div>' +
        '<div class="pe-ops pe-ops-mini">' + TODAS.map(function(s){ return '<button class="pe-chip' + (c.mats.indexOf(s) >= 0 ? ' on' : '') + '" data-acao="cicloMat" data-v="' + i + '|' + s + '" aria-pressed="' + (c.mats.indexOf(s) >= 0) + '" title="' + esc(PE.NOME[s]) + '">' + s + '</button>'; }).join('') + '</div>' +
        (c.mats.length ? '' : '<p class="pe-mini pe-ambar" style="margin:.4rem 0 0">Escolha pelo menos uma matéria para este ciclo valer.</p>') + (x ? duracaoHtml(a, x) : '') + '</div>';
    }).join('') + somaCiclos(a, info);
    const id2 = PE.idiomas2(a), fora = TODAS.filter(function(s){ return (['ESP', 'FRA'].indexOf(s) < 0 || id2.indexOf(s) >= 0) && !L.some(function(c){ return c.mats.indexOf(s) >= 0; }); });
    if(fora.length) h += '<p class="pe-mini" style="margin:.6rem 0 0">Fora de todos os seus ciclos: <b>' + fora.map(curto).join(', ') + '</b>. Essas matérias só aparecem na reta final.</p>';
    return h + '<p class="pe-mini" style="margin:.4rem 0 0">Os ciclos são seus: tire e ponha matérias à vontade, idiomas inclusive. Começou como uma cópia do Ciclo Ubique, para poupar cliques; se preferir, <a class="pe-link" data-acao="ciclosZero">comece do zero</a>. O nome de cada ciclo aparece no Meu plano, no Cronograma e no PDF.</p></div>';
  }
  // ── v7 (R7-12): a duração de cada ciclo: a do plano, ou a que a pessoa quiser, em semanas ou meses ──
  const durTxt = function(d){ return d.n + ' ' + (d.n === 1 ? { semanas: 'semana', meses: 'mês' }[d.u] : d.u); };
  // os ciclos com as datas do plano que a tela mostra (o simulado, quando há mudança por confirmar)
  function infoCiclos(a){
    const P = PP(), v = P && PE.temHoras(PA()) ? PE.cicloDurInfo(PA(), P) : [];
    return PE.ciclosDe(a).map(function(c){ return Object.assign({ n: c.n, nome: c.nome, mats: c.mats }, v.find(function(x){ return x.n === c.n; }) || {}); });
  }
  function duracaoHtml(a, x){
    const d = (a.cicloDur || {})[x.n], vale = d && d.n ? d : null, u = vale ? vale.u : (ST.durU || {})[x.n] || 'meses', nat = x.natural;
    return '<div class="pe-cd"><span class="label">Duração</span><div class="pe-ops">' + op('cicloDurPlano', x.n, !vale, 'A do plano', nat ? 'cerca de ' + PE.meses(nat) : 'o tempo que as matérias pedem') +
      '<span class="pe-op pe-op-campo' + (vale ? ' on' : '') + '">A que eu quiser: <input class="pe-in pe-num" type="number" min="1" max="60" step="1" value="' + (vale ? vale.n : '') + '" data-muda="cicloDurN" data-v="' + x.n + '" aria-label="Duração do ' + esc(x.nome) + '">' +
      '<select class="pe-in" data-muda="cicloDurU" data-v="' + x.n + '" aria-label="Semanas ou meses"><option value="semanas"' + (u === 'semanas' ? ' selected' : '') + '>semanas</option><option value="meses"' + (u === 'meses' ? ' selected' : '') + '>meses</option></select></span></div>' +
      (x.ini && x.fim ? '<span class="field-help">De ' + PE.dataCurta(x.ini) + ' a ' + PE.dataCurta(x.fim) + ', com a revisão do ciclo.' + (x.apertada ? ' Com as aulas, as discursivas e as revisões, este ciclo precisa de pelo menos ' + PE.meses(x.dias) + ': o plano usa esse tempo.' : '') + '</span>' : '') + '</div>';
  }
  function somaCiclos(a, info){
    if(!PE.temHoras(a)) return '<p class="pe-efeito"><b>No seu plano:</b> as datas de cada ciclo aparecem quando você pintar a sua semana.</p>';
    const P = PP(), fim = fimMostra(), tem = durLimpa(a).length, alvo = modoDe(a) === 'prazo' && P && P.meta ? P.meta.fimAlvo : null;
    return '<p class="pe-efeito"><b>No seu plano:</b> ' + (tem ? 'com as durações que você escolheu, o plano termina em ' + PE.mesAno(fim) : 'cada ciclo dura o tempo que as matérias dele pedem, e o plano termina em ' + PE.mesAno(fim)) +
      (alvo && fim > alvo ? '. O prazo que você escolheu vai até ' + PE.dataCurta(alvo) + ': se preferir essa data, encurte um ciclo ou deixe "a do plano"' : '') + '. O plano ajusta as tarefas de cada ciclo à duração escolhida.</p>';
  }
  // os ciclos da Ubique, com a duração de cada um
  function ciclosUbique(a){
    const info = infoCiclos(a); if(!info.length) return '';
    return '<div class="pe-ciclos-meus">' + info.map(function(x){ return '<div class="pe-ciclo-meu"><div class="pe-cd-h"><b>' + esc(x.nome) + '</b><span class="pe-mini">' + esc((x.mats || []).map(nomeCiclo).join(', ')) + '</span></div>' + duracaoHtml(a, x) + '</div>'; }).join('') + somaCiclos(a, info) + '</div>';
  }
  const poeDur = function(n, d){ const a = A(), o = Object.assign({}, a.cicloDur); if(d) o[n] = d; else delete o[n]; a.cicloDur = o; refaz(); };
  PE.ACOES.cicloDurPlano = function(b){ poeDur(b.dataset.v, null); };
  PE.ACOES.cicloDurN = function(b){ const n = b.dataset.v, v = Math.round(+b.value || 0), d = (A().cicloDur || {})[n]; poeDur(n, v > 0 ? { n: Math.min(60, v), u: d ? d.u : (ST.durU || {})[n] || 'meses' } : null); };
  PE.ACOES.cicloDurU = function(b){ const n = b.dataset.v, d = (A().cicloDur || {})[n]; ST.durU = ST.durU || {}; ST.durU[n] = b.value; if(d && d.n) poeDur(n, { n: d.n, u: b.value }); };
  PE.ACOES.modo = function(b){ A().modo = b.dataset.v; refaz(); };
  PE.ACOES.sqVez = function(b){ A().porVez = +b.dataset.v; refaz(); };
  PE.ACOES.sqSobe = function(b){ const a = A(); a.filaSeq = PE.seqMove(PE.filaSeq(a), b.dataset.v, -1); refaz(); };
  PE.ACOES.sqDesce = function(b){ const a = A(); a.filaSeq = PE.seqMove(PE.filaSeq(a), b.dataset.v, 1); refaz(); };
  PE.ACOES.ciclosModo = function(b){
    const a = A(); if((a.ciclosModo || 'ubique') === b.dataset.v) return;
    a.ciclosModo = b.dataset.v; a.cicloDur = {};   // a duração é de cada ciclo: outra montagem começa pela do plano
    if(a.ciclosModo === 'meus' && !(a.ciclosMeus || []).length){
      const id2 = PE.idiomas2(a);
      a.ciclosMeus = PE.CICLOS.filter(function(c){ return !c.final; }).map(function(c){ const m = c.mats.filter(function(s){ return TODAS.indexOf(s) >= 0; }); ['LP', 'ING'].concat(id2).forEach(function(s){ if(m.indexOf(s) < 0) m.push(s); }); return { nome: 'Ciclo ' + c.n, mats: m }; });
    }
    refaz();
  };
  PE.ACOES.ciclosZero = function(){ const a = A(); a.ciclosMeus = [{ nome: 'Ciclo 1', mats: [] }]; a.cicloDur = {}; refaz(); };
  PE.ACOES.ciclosN = function(b){ const a = A(), n = +b.dataset.v, L = a.ciclosMeus; while(L.length < n) L.push({ nome: 'Ciclo ' + (L.length + 1), mats: [] }); L.length = n; const d = Object.assign({}, a.cicloDur); Object.keys(d).forEach(function(k){ if(+k > n) delete d[k]; }); a.cicloDur = d; refaz(); };
  PE.ACOES.cicloNome = function(b){ const c = A().ciclosMeus[+b.dataset.v]; c.nome = b.value.trim() || 'Ciclo ' + (+b.dataset.v + 1); refaz(); };
  PE.ACOES.cicloMat = function(b){ const v = b.dataset.v.split('|'), c = A().ciclosMeus[+v[0]], i = c.mats.indexOf(v[1]); if(i >= 0) c.mats.splice(i, 1); else c.mats.push(v[1]); refaz(); };
  PE.ACOES.flash = function(b){ A().flash = b.dataset.v; refaz(); };
  PE.ACOES.flashQ = function(b){ A().flashQuando = b.dataset.v; refaz(); };
  // ── a revisão da semana (pedido 31): quem usa flashcards escolhe se quer, e todo mundo pode mudar o dia e o tempo. O tempo quem
  // recomenda é o plano, pelas horas de estudo; a pessoa só aumenta ou diminui. A mesma pergunta em Ajustar o plano (ajustar.js) ──
  const limpaRev = function(a){ const rv = PE.revSemana(a); return rv.lista.map(function(x){ return { d: x.dia === rv.ult ? null : x.dia, min: x.rec ? null : x.min, ini: x.ini }; }); };
  PE.revisaoHtml = function(a, onde){
    const sem = a.flash === 'nao', liga = PE.revLigada(a), rv = PE.revSemana(a), h = PE.horasDia(a), est = PE.ordemSemana(a).filter(function(d){ return h[d] > 0; }), bt = function(ac, i, v, t, rot, des){ return '<button type="button" class="btn-ghost pe-sm" data-acao="' + ac + '" data-o="' + onde + '" data-v="' + i + '|' + v + '" aria-label="' + rot + '"' + (des ? ' disabled' : '') + '>' + t + '</button>'; }, lk = function(ac, i, t){ return '<a class="pe-link" role="button" tabindex="0" data-acao="' + ac + '" data-o="' + onde + '" data-v="' + i + '">' + t + '</a>'; };
    let x = sem ? '<p class="pe-mini" style="margin:0">Sem flashcards, toda semana tem um tempo para tirar dúvidas, rever os pontos fracos e pôr em dia o que ficou pendente.</p>'
      : '<label class="toggle pe-rv-liga"><input type="checkbox" data-muda="rvLiga" data-o="' + onde + '"' + (liga ? ' checked' : '') + '><span class="toggle-track"><span class="toggle-thumb"></span></span><span><b>Adicionar revisão extra?</b><small>No fim da semana, um tempo para o fiado pedagógico: tirar dúvidas, rever os pontos fracos e pôr em dia o que ficou pendente.</small></span></label>';
    if(!PE.temHoras(a)) return x + '<p class="pe-mini" style="margin-top:.8rem">O plano recomenda o tempo quando você pintar a sua semana.</p>';
    if(liga) x += '<div class="pe-rv">' + rv.lista.map(function(r, i){
      const livres = est.filter(function(d){ return d === r.dia || !rv.lista.some(function(y){ return y.dia === d; }); });
      return '<div class="pe-rv-l"><select class="pe-in" data-muda="rvDia" data-o="' + onde + '" data-v="' + i + '" aria-label="Dia da revisão">' + livres.map(function(d){ return '<option value="' + d + '"' + (d === r.dia ? ' selected' : '') + '>' + PE.SEMANA[d].charAt(0).toUpperCase() + PE.SEMANA[d].slice(1) + (d === rv.ult ? ' (último dia)' : '') + '</option>'; }).join('') + '</select>' +
        '<span class="pe-rv-t">' + bt('rvTempo', i, -30, '−', 'Meia hora a menos', r.min <= 30) + '<b>' + PE.hm(r.min) + '</b>' + bt('rvTempo', i, 30, '+', 'Meia hora a mais') + '</span>' +
        '<span class="pe-rv-r">' + (r.rec ? '<span class="pe-tag ok">recomendado</span>' : lk('rvRec', i, 'voltar ao recomendado')) + (rv.lista.length > 1 ? lk('rvTira', i, 'tirar') : '') + '</span></div>';
    }).join('') + (rv.lista.length < est.length ? '<div class="pe-rv-mais">' + lk('rvMais', 0, 'dividir em mais um dia') + '</div>' : '') + '</div>';
    x += '<p class="pe-mini" style="margin-top:.8rem">' + PE.porqueRevisao(a) + (liga ? ' Você pode aumentar ou diminuir.' : '') + '</p>';
    // a semana de agora foi arrumada bloco a bloco: ela fica como está, e a revisão entra nela pela janela do bloco novo
    const s = PE.P && PE.P._de === PE.A() && PE.temHoras(PE.A()) ? PE.BLOCOS.semanaDe(PE.P, PE.HOJE < PE.A().inicio ? PE.A().inicio : PE.HOJE) : null;
    if(s && PE.BLOCOS.mexida(PE.A(), s)) x += '<div class="pe-aviso" style="margin-top:.8rem"><div>Você arrumou a semana de agora bloco a bloco, e ela fica como está. O que escolher aqui vale para as próximas fases do plano. Para pôr uma revisão já nesta semana, use <a class="pe-link pe-rv-bl" role="button" tabindex="0" data-acao="rvBloco">Novo bloco</a>.</div></div>';
    else if(liga) x += '<p class="pe-efeito"><b>No seu plano:</b> a revisão fica ' + 'toda semana: ' + esc(PE.revTexto(a)) + '. Ela entra dentro das horas que você pintou, no lugar de um pouco do tempo das matérias.</p>';
    return x;
  };
  // onde: 'form' (o rascunho do formulário) ou 'aj' (a gaveta Ajustar o plano, que grava na hora e continua aberta)
  function mexeRev(b, f){
    const onde = b.dataset.o, a = onde === 'form' ? A() : PE.A(), l = limpaRev(a), i = parseInt(b.dataset.v, 10) || 0, antes = JSON.stringify(PE.revSemana(a).lista);
    const liga = f(l, i, a); a.revisao = { on: liga == null ? PE.revLigada(a) : liga, dias: l };
    if(b.dataset.acao === 'rvTempo' && JSON.stringify(PE.revSemana(a).lista) === antes){ a.revisao.dias = limpaRev(a); PE.toast('Nesse dia não cabe mais: pinte mais horas nele ou divida a revisão em dois dias.'); }
    if(onde === 'form') refaz(); else PE.ajusteNaHora();
  }
  PE.ACOES.rvLiga = function(b){ mexeRev(b, function(l){ if(b.checked && !l.length) l.push({ d: null, min: null, ini: null }); return b.checked; }); };
  PE.ACOES.rvDia = function(b){ mexeRev(b, function(l, i){ l[i].d = +b.value; l[i].ini = null; }); };
  PE.ACOES.rvTempo = function(b){ mexeRev(b, function(l, i, a){ l[i].min = Math.max(30, PE.revSemana(a).lista[i].min + (+b.dataset.v.split('|')[1])); }); };
  PE.ACOES.rvRec = function(b){ mexeRev(b, function(l, i){ l[i].min = null; }); };
  PE.ACOES.rvTira = function(b){ mexeRev(b, function(l, i){ l.splice(i, 1); }); };
  PE.ACOES.rvMais = function(b){
    mexeRev(b, function(l, i, a){ const h = PE.horasDia(a), tem = l.map(function(x){ return x.d == null ? PE.revSemana(a).ult : x.d; }), d = PE.ordemSemana(a).filter(function(x){ return h[x] > 0 && tem.indexOf(x) < 0; }).sort(function(x, y){ return h[y] - h[x]; })[0]; if(d != null) l.push({ d: d, min: null, ini: null }); });
  };
  PE.ACOES.rvBloco = function(){ PE.fecharDrawer(); PE.ir('plano'); PE.ACOES.blNovo({ dataset: { sig: 'REV' } }); };
  PE.ACOES.discModo = function(b){ A().discModo = b.dataset.v; refaz(); };
  PE.ACOES.correcao = function(b){ A().correcao = b.dataset.v; refaz(); };
  PE.ACOES.cartoes = function(b){ A().cartoes = Math.max(0, +b.value || 0); refaz(); };
  PE.ACOES.segCarta = function(b){ A().segCarta = Math.max(5, +b.value || 60); refaz(); };
  PE.ACOES.qAntesF = function(b){ A().qAntes = b.dataset.v === '1'; refaz(); };
  PE.ACOES.tecnica = function(b){ const a = A(), t = a.tecnicas; t[b.dataset.v] = !t[b.dataset.v]; a._tecEscolheu = true; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  PE.ACOES.tecAbre = function(b){ ST.tecAberta = ST.tecAberta === b.dataset.v ? null : b.dataset.v; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };

  // ── 8. teste de ritmo (um trecho de unidade de verdade, com a aula no lugar quando o trecho tem aula), ou a duração escolhida ──
  // v5: o trecho é a PI 06, seção 2 (§25 a §36), que não tem aula; tudo o que fala da aula só aparece quando há aula
  const TESTE = function(){ return window.PlanoDados.TESTE_RITMO; };
  const parsTeste = function(){ return [].concat.apply([], TESTE().blocos.filter(function(b){ return b.tipo === 'texto'; }).map(function(b){ return b.pars; })); };
  const aulaSeg = function(){ return TESTE().blocos.reduce(function(t, b){ return t + (b.tipo === 'aula' ? b.seg : 0); }, 0); };
  const minSeg = function(s){ const m = Math.floor(s / 60), r = Math.round(s % 60); return m + ' min' + (r ? ' ' + r + ' s' : ''); };
  // o tempo médio de preparação dos aprovados (Guia dos Aprovados mais recente), para pôr os pés no chão sem assustar
  const tempoMedio = function(){
    const g = PE.GUIA.frases(), y = PE.GUIA.ano();
    return '<div class="pe-aviso pe-media"><div><b>Em média, ' + esc(g.media) + '.</b> Segundo o ' + esc(g.mediaPg) + ', quem passou no CACD ' + y + ' levou, em média, ' + esc(g.media) + ' desde que começou a estudar do zero. ' +
      'Quem já chega com os idiomas ou já tem familiaridade com as matérias costuma encurtar esse tempo; e quem começa do zero tem a vantagem de não ter vícios de estudo para desfazer. ' +
      'O seu plano não é uma corrida contra esse número: ele mostra o seu caminho, no seu ritmo, e se ajusta a cada passo. <span class="pe-fonte">O guia é feito pela turma de aprovados, a partir de questionários; não é dado oficial da banca.</span></div></div>';
  };
  // v7: o ritmo em linguagem de gente: quanto leva uma unidade de tamanho médio (a mediana de parágrafos e a média de
  // itens das unidades publicadas), em vez de parágrafos por hora
  let UNM = null;
  const unMedia = function(){
    if(UNM) return UNM;
    const l = [].concat.apply([], Object.keys(window.PlanoDados.UNIDADES).map(function(s){ return window.PlanoDados.UNIDADES[s].filter(function(u){ return u.pub && u.par; }).map(function(u){ return u.par; }); })).sort(function(x, y){ return x - y; }), it = mediaItens();
    return (UNM = { par: l.length ? l[Math.floor(l.length / 2)] : 60, it: it ? it.todos : 48 });
  };
  function tempoUnidade(r){ const u = unMedia(), q = function(m){ return Math.max(5, Math.round(m / 5) * 5); }, l = q(u.par / r.par * 60), i = q(u.it * r.item / 60); return { leitura: l, itens: i, tudo: l + i }; }
  const unidadeTxt = function(a){ const t = tempoUnidade(ritmoDela(a)); return hm(t.leitura) + ' de leitura e ' + hm(t.itens) + ' de questões'; };
  ETAPA.ritmo = function(a){
    const T = TESTE(), st = ST.rt = ST.rt && ST.rt.p === ST.persona ? ST.rt : { p: ST.persona, fase: 'inicio', resp: {}, marc: {}, notas: {} }, np = parsTeste().length, av = aulaSeg(), andando = emAndamento(PE.A()), un = unMedia();
    let h = cab('Teste de ritmo', (andando && a.teste ? 'O seu ritmo muda com o tempo de estudo. Refaça o teste quando quiser: o que você já fez fica, e as próximas datas seguem o seu ritmo de agora. ' : 'Com o seu ritmo de verdade, as datas do plano são as suas. ') +
      'O teste é um trecho da ' + esc(T.unidade) + ': ' + np + ' parágrafos' + (av ? ' e uma aula' : '') + ', estudados como você estuda, e depois ' + T.itens.length + ' itens de prova sobre eles. Reserve cerca de 1 hora.');
    // sem o teste, vale o ritmo médio
    const pula = !a.teste && (ST.rtQuer || {})[ST.persona] !== 'teste';
    if(st.fase === 'inicio' || st.fase === 'fim') h += '<div class="pe-duas" style="margin-bottom:1.2rem">' + op('rtModo', 'teste', !pula, a.teste ? 'Usar o meu teste' : 'Fazer o teste', 'as datas saem do seu ritmo') + op('rtModo', 'pula', pula, a.teste ? 'Usar um ritmo médio' : 'Pular o teste', 'dá para fazer o teste depois, a qualquer hora') + '</div>';
    if(pula && st.fase === 'inicio') return h + semTeste(a);
    if(st.fase === 'inicio'){
      h += '<div class="pe-aviso at"><div><b>É para estudar de verdade.</b> Leia, grife e anote como numa sessão normal de estudo, no seu ritmo, sem correr. Quanto mais parecido com o seu dia a dia, melhor o plano acerta as suas datas.</div></div>';
      h += '<div class="pe-kpis">' + [['Leitura', np + ' parágrafos'], av ? ['Aula', minSeg(av) + ', conta sozinha'] : ['Trecho', esc(T.unidade.split(' · ')[0]) + ', seção ' + esc(String(T.secao).split('.')[0])], ['Itens', T.itens.length + ', Certo ou Errado'], ['Uma unidade, hoje', hm(tempoUnidade(ritmoDela(a)).tudo)]].map(function(x){ return '<div class="pe-kpi"><div class="k">' + x[0] + '</div><div class="v" style="font-size:1.3rem">' + x[1] + '</div></div>'; }).join('') + '</div>' +
        (a.teste ? '<p class="pe-mini" style="margin:.7rem 0 0">Pelo seu último teste, uma unidade de tamanho médio (' + un.par + ' parágrafos e ' + un.it + ' itens) leva cerca de ' + unidadeTxt(a) + '.</p>' : '') +
        '<div class="pe-acts"><button class="btn-primary" data-acao="rtComeca">' + (a.teste ? 'Refazer o teste' : 'Começar a estudar') + '</button></div>';
    } else if(st.fase === 'ler'){
      h += '<div class="pe-rt-barra"><span class="pe-relogio" id="relogio">00:00</span><span class="pe-mini">Estude como numa sessão normal: selecione um trecho para grifar ou anotar.' + (av ? ' A aula não precisa ser assistida agora; a duração dela entra sozinha.' : '') + '</span><button class="btn-primary pe-sm" data-acao="rtLeu">Terminei de estudar</button></div>';
      h += unidadeHtml(T, st);
    } else if(st.fase === 'itens'){
      h += '<div class="pe-rt-barra"><span class="pe-relogio" id="relogio">00:00</span><span class="pe-mini">Estudo: ' + minSeg(st.seg) + '. Agora os itens, sem voltar ao texto.</span></div>' +
        T.itens.map(function(x, i){ return '<div class="pe-item"><span class="cod">' + esc(x[0]) + '</span><p>' + esc(x[2]) + '</p><div class="seg"><button class="seg-btn' + (st.resp[i] === true ? ' is-active' : '') + '" data-acao="rtResp" data-v="' + i + '|1">Certo</button><button class="seg-btn' + (st.resp[i] === false ? ' is-active' : '') + '" data-acao="rtResp" data-v="' + i + '|0">Errado</button></div></div>'; }).join('') +
        '<div class="pe-acts"><button class="btn-primary" data-acao="rtFim">Ver o resultado</button></div>';
    } else if(a.teste){
      const t = a.teste, vs = t.videoSeg || 0, tu = tempoUnidade(ritmoDela(a));
      h += '<div class="pe-kpis" style="margin-top:0">' + [['Uma unidade de tamanho médio', hm(tu.tudo), hm(tu.leitura) + ' de leitura e ' + hm(tu.itens) + ' de questões'], ['O plano termina em', fimTxt(), modoDe(a) === 'prazo' ? 'com prazo definido' : 'no seu ritmo'], ['Itens do teste', t.acertos + ' de ' + T.itens.length, 'certos'], ['Sessão', minSeg(t.seg), vs ? 'estudo de ' + minSeg(t.seg - vs) + ' + aula de ' + minSeg(vs) : 'o tempo do seu estudo']].map(function(x){ return '<div class="pe-kpi"><div class="k">' + x[0] + '</div><div class="v" style="font-size:1.4rem">' + x[1] + '</div><div class="s">' + x[2] + '</div></div>'; }).join('') + '</div>' +
        '<p class="pe-efeito"><b>No seu plano:</b> uma unidade de tamanho médio (' + un.par + ' parágrafos e ' + un.it + ' itens) leva cerca de ' + unidadeTxt(a) + '. ' + (pendente() ? 'O que você já fez fica; as próximas datas seguem o seu ritmo de agora.' : 'As datas do plano seguem o seu ritmo.') + ' Cada aula conta com a duração real dela, no lugar dela dentro da unidade.</p>' +
        '<div style="margin-top:1rem">' + T.itens.map(function(x, i){ const ok = st.resp[i] === x[1]; return '<div class="pe-item"><span class="cod">' + esc(x[0]) + ' · gabarito ' + (x[1] ? 'Certo' : 'Errado') + ' · você ' + (st.resp[i] == null ? 'não respondeu' : ok ? 'acertou' : 'errou') + '</span></div>'; }).join('') + '</div>' + tempoMedio() +
        '<div class="pe-acts"><button class="btn-ghost" data-acao="rtDeNovo">Fazer de novo</button></div>';
    } else h += semTeste(a);
    return h;
  };
  // o trecho, com o mesmo visual do bloco de leitura da unidade; o grifo e a nota ficam guardados enquanto a tela vive
  function unidadeHtml(T, st){
    let h = '<div class="pe-rt-un" id="rtUn"><div class="pe-rt-un-cab"><span class="s-label">' + esc(T.unidade) + '</span><h3 class="tb-section-title">' + esc(T.secao) + '</h3></div>';
    T.blocos.forEach(function(b){
      if(b.tipo === 'aula') h += '<div class="pe-rt-aula"><div class="pe-rt-aula-tela"><svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><span>' + minSeg(b.seg) + '</span></div>' +
        '<div class="pe-rt-aula-txt"><span class="s-label">Aula</span><b>' + esc(b.titulo) + '</b><p>' + esc(b.resumo) + '</p><span class="pe-mini">Não precisa assistir agora: os ' + minSeg(b.seg) + ' da aula entram sozinhos no seu tempo.</span></div></div>';
      else h += '<div class="text-block pe-rt-texto"><div class="tb-body">' + b.pars.map(function(p){
        const nota = st.notas[p[0]];
        return '<div class="tb-paragraph has-title" data-p="' + p[0] + '"><h4 class="tb-para-title">' + esc(p[1]) + '</h4><p class="pe-rt-p">' + (st.marc[p[0]] || esc(p[2])) + ' <span class="pe-rt-n">§' + p[0] + '</span></p>' +
          (nota != null ? '<div class="pe-rt-nota"><span class="pe-rot">Sua nota no §' + p[0] + '</span><textarea class="pe-in" rows="2" data-muda="rtNota" data-v="' + p[0] + '" placeholder="Escreva a sua nota">' + esc(nota) + '</textarea></div>' : '') + '</div>';
      }).join('') + '</div></div>';
    });
    // a barra que aparece na seleção é a mesma da unidade (.ctx-toolbar do index.html da plataforma)
    const NOME_COR = { yellow: 'amarelo', green: 'verde', blue: 'azul', orange: 'laranja', pink: 'rosa' };
    return h + '</div><div class="ctx-toolbar pe-rt-tool" id="rtTool" role="toolbar" aria-label="Grifar ou anotar">' +
      Object.keys(NOME_COR).map(function(c){ return '<button class="ctx-color" data-color="' + c + '" data-cor="' + c + '" aria-label="Grifar de ' + NOME_COR[c] + '" title="Grifar de ' + NOME_COR[c] + '"></button>'; }).join('') +
      '<span class="ctx-sep"></span><button class="ctx-action" data-cor="nota" aria-label="Anotar" title="Anotar"><svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>' +
      '<button class="ctx-action" data-cor="tira" aria-label="Tirar o grifo" title="Tirar o grifo"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>';
  }
  // grifar e anotar: a seleção dentro de um parágrafo vira <mark class="hl-mark">, como na página da unidade
  let selec = null;
  function ligaLeitura(){
    const un = PE.$('#rtUn'), tool = PE.$('#rtTool'); if(!un || !tool) return;
    const mostra = function(){
      const s = window.getSelection(); if(!s || s.isCollapsed || !s.rangeCount){ tool.classList.remove('visible'); return; }
      const r = s.getRangeAt(0), p = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer.closest('.pe-rt-p') : r.commonAncestorContainer.parentElement.closest('.pe-rt-p');
      if(!p || !un.contains(p)){ tool.classList.remove('visible'); return; }
      selec = { r: r.cloneRange(), p: p };
      const b = r.getBoundingClientRect();
      tool.style.top = Math.max(8, b.top - 46) + 'px'; tool.style.left = Math.max(8, Math.min(window.innerWidth - 220, b.left + b.width / 2 - 100)) + 'px';
      tool.classList.add('visible');
    };
    un.addEventListener('mouseup', function(){ setTimeout(mostra, 0); });
    un.addEventListener('touchend', function(){ setTimeout(mostra, 250); });
    tool.addEventListener('mousedown', function(ev){ ev.preventDefault(); });
    tool.addEventListener('click', function(ev){
      const b = ev.target.closest('[data-cor]'); if(!b || !selec) return;
      const cor = b.dataset.cor, p = selec.p, n = p.closest('[data-p]').dataset.p;
      if(cor === 'nota'){ if(ST.rt.notas[n] == null) ST.rt.notas[n] = ''; }
      else if(cor === 'tira'){ PE.$$('mark.hl-mark', p).forEach(function(m){ if(selec.r.intersectsNode(m)){ m.replaceWith.apply(m, Array.prototype.slice.call(m.childNodes)); } }); p.normalize(); }
      else { const m = document.createElement('mark'); m.className = 'hl-mark'; m.dataset.hlColor = cor; m.appendChild(selec.r.extractContents()); selec.r.insertNode(m); }
      const num = p.querySelector('.pe-rt-n'); if(num) num.remove();
      ST.rt.marc[n] = p.innerHTML.trim();
      window.getSelection().removeAllRanges(); tool.classList.remove('visible'); selec = null;
      if(cor === 'nota'){ const y = window.scrollY, t0 = ST.rt.t0; PE.render(); ST.rt.t0 = t0; relogio(); window.scrollTo(0, y); const t = PE.$('[data-muda="rtNota"][data-v="' + n + '"]'); if(t) t.focus(); }
      else if(!p.querySelector('.pe-rt-n')) p.insertAdjacentHTML('beforeend', ' <span class="pe-rt-n">§' + n + '</span>');
    });
  }
  PE.ACOES.rtNota = function(b){ ST.rt.notas[b.dataset.v] = b.value; };
  // sem o teste, o ritmo médio; o resultado em linguagem de gente, como no teste
  function semTeste(a){
    const un = unMedia();
    return '<div class="pe-aviso"><div><b>O plano começa por um ritmo médio:</b> uma unidade de tamanho médio (' + un.par + ' parágrafos e ' + un.it + ' itens) em cerca de ' + unidadeTxt(a) + '. Quando você fizer o teste, as datas passam a seguir o seu ritmo, e o que já tiver feito fica.</div></div>' +
      (PE.P && PE.temHoras(a) ? '<p class="pe-efeito"><b>No seu plano:</b> ' + (modoDe(a) === 'prazo' ? 'com o prazo que você escolheu' : 'sob medida') + ', o plano termina em ' + PE.mesAno(fimMostra()) + '.</p>' : '') + tempoMedio();
  }
  // pular o teste: a.teste fica guardado e o ritmo vira o médio; voltar ao teste devolve o teste e o ritmo dele.
  // O modo do plano (com prazo ou sob medida) não muda aqui: é do passo O seu plano
  PE.ACOES.rtModo = function(b){
    const a = A(); ST.rtQuer = ST.rtQuer || {}; ST.rtQuer[ST.persona] = b.dataset.v;
    if(b.dataset.v === 'pula'){
      if(a.teste){ a._testeGuardado = a.teste; a._ritmoTeste = a._ritmoTeste || Object.assign({}, a.ritmo); a.teste = null; }
      a.ritmo = Object.assign({}, PE.RITMO_MEDIO || { par: 15, item: 90, disc: 90 }); ST.rt = null;
    } else {
      a.teste = a._testeGuardado || a.teste;
      if(a.teste && a._ritmoTeste) a.ritmo = Object.assign({}, a._ritmoTeste);
    }
    refaz();
  };
  let relT = null;
  function relogio(){ clearInterval(relT); relT = setInterval(function(){ const r = PE.$('#relogio'); if(!r){ clearInterval(relT); return; } const s = Math.floor((Date.now() - ST.rt.t0) / 1000); r.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }, 500); }
  PE.ACOES.rtComeca = function(){ ST.rt.fase = 'ler'; ST.rt.t0 = Date.now(); PE.render(); window.scrollTo(0, 0); relogio(); };
  PE.ACOES.rtLeu = function(){ ST.rt.seg = Math.max(60, (Date.now() - ST.rt.t0) / 1000); ST.rt.fase = 'itens'; ST.rt.t0 = Date.now(); PE.render(); window.scrollTo(0, 0); relogio(); };
  PE.ACOES.rtResp = function(b){ const p = b.dataset.v.split('|'); ST.rt.resp[+p[0]] = p[1] === '1'; const y = window.scrollY; const t0 = ST.rt.t0; PE.render(); ST.rt.t0 = t0; relogio(); window.scrollTo(0, y); };
  PE.ACOES.rtFim = function(){ fecha(Math.max(10, (Date.now() - ST.rt.t0) / 1000)); };
  PE.ACOES.rtDeNovo = function(){ ST.rt = null; PE.render(); };
  // o ritmo de leitura é só do texto: a aula entra pela duração real (teste.videoSeg), não pelo relógio
  function fecha(segItens){
    clearInterval(relT);
    const T = TESTE(), st = ST.rt, a = A(), np = parsTeste().length, vs = aulaSeg();
    st.acertos = T.itens.filter(function(x, i){ return st.resp[i] === x[1]; }).length;
    a.ritmo = { par: Math.max(6, Math.min(40, Math.round(np / (st.seg / 3600)))), item: Math.max(30, Math.min(180, Math.round(segItens / T.itens.length))), disc: a.ritmo.disc };
    a._ritmoTeste = Object.assign({}, a.ritmo);
    a.teste = { par: np, seg: Math.round(st.seg + vs), acertos: st.acertos, videoSeg: vs }; a._testeGuardado = null;
    st.fase = 'fim';
    refaz(); window.scrollTo(0, 0);
  }

  // ── 9. idiomas e redação (v5): o terceiro idioma (pedido 30: não "idioma adicional", que parecia opcional) e o nível primeiro; depois os exercícios, um por vez ──
  // Os temas e os textos são de provas reais (dados-redacao.js); a correção usa o padrão de resposta.
  const BANDEIRA = {
    BR: '<svg viewBox="0 0 28 20" width="28" height="20" aria-hidden="true"><rect width="28" height="20" rx="2" fill="#2e8b57"/><path d="M14 3 25 10 14 17 3 10z" fill="#e8c547"/><circle cx="14" cy="10" r="4.2" fill="#2b4a8b"/></svg>',
    EN: '<svg viewBox="0 0 28 20" width="28" height="20" aria-hidden="true"><rect width="28" height="20" rx="2" fill="#2b3f7a"/><path d="M0 0 28 20M28 0 0 20" stroke="#fff" stroke-width="4"/><path d="M0 0 28 20M28 0 0 20" stroke="#b33" stroke-width="1.6"/><path d="M14 0v20M0 10h28" stroke="#fff" stroke-width="6"/><path d="M14 0v20M0 10h28" stroke="#b33" stroke-width="3.2"/></svg>',
    ES: '<svg viewBox="0 0 28 20" width="28" height="20" aria-hidden="true"><rect width="28" height="20" rx="2" fill="#b8312f"/><rect y="5" width="28" height="10" fill="#e8c547"/></svg>',
    FR: '<svg viewBox="0 0 28 20" width="28" height="20" aria-hidden="true"><rect width="28" height="20" rx="2" fill="#fff"/><rect width="9.33" height="20" fill="#2b4a8b"/><rect x="18.67" width="9.33" height="20" fill="#b8312f"/></svg>'
  };
  const contaPal = function(t){ return (String(t || '').trim().match(/\S+/g) || []).length; };
  PE.BANDEIRA = BANDEIRA; PE.contaPal = contaPal;
  PE.redExercicios = function(a){ return exercicios(a); };
  // v5: os idiomas adicionais que entram nos exercícios: o escolhido; com "Os dois" ou "Ainda não sei", os dois
  const adicionais = function(a){ const ip = a.idiomaProva; return ip === 'ESP' || ip === 'FRA' ? [ip] : ['ESP', 'FRA']; };
  const NOME_L = { LP: 'Português', ING: 'Inglês', ESP: 'Espanhol', FRA: 'Francês' };
  const BAND_L = { LP: 'BR', ING: 'EN', ESP: 'ES', FRA: 'FR' };
  function exercicios(a){
    const R = window.PlanoDados.REDACAO;
    const L = [
      { k: 'LP', t: 'Redação em português', band: 'BR', cmd: R.temas[0].cmd, tema: R.temas[0].frase, lim: R.temas[0].limite },
      { k: 'ING', t: 'Redação em inglês', band: 'EN', cmd: R.temas[1].cmd, tema: R.temas[1].frase, lim: R.temas[1].limite },
      { k: 'V_ING', t: 'Versão para o inglês', band: 'EN', cmd: R.versoes.ING.cmd, pt: R.versoes.ING.pt, padrao: R.versoes.ING.padrao, fonte: R.versoes.ING.fonte, prova: R.versoes.ING.prova }
    ];
    adicionais(a).forEach(function(l2){
      L.push({ k: 'V_' + l2, t: 'Versão para o ' + (l2 === 'FRA' ? 'francês' : 'espanhol'), band: BAND_L[l2], cmd: R.versoes[l2].cmd, pt: R.versoes.PT_ESP_FRA.pt, padrao: R.versoes[l2].padrao, fonte: R.versoes.PT_ESP_FRA.fonte, prova: R.versoes[l2].prova, nota: R.versoes[l2].nota });
    });
    return L.map(function(e, i){ e.n = String(i + 1).padStart(2, '0'); return e; });
  }
  // a correção do edital de 2026 (Cebraspe, edital nº 1 consolidado, item 6.2 e Anexo IV; os números estão em
  // ../pesquisa/idiomas-correcao-edital-2026.md, com os links). As siglas são as da banca; o exercício daqui é mais
  // curto que a prova, então a nota usa as mesmas partes e a mesma conta, sem o desconto por linha.
  const CRIT = {
    LP: { prova: 'Português, 2ª fase', parte: 'a redação', max: 70, partes: [['A', 'apresentação, legibilidade, estilo e coerência', 10], ['B', 'argumentação', 10], ['C', 'análise e reflexão', 25]], cgpl: ['CGPL', 25],
      outra: 'A outra parte da prova é um resumo de até 30 linhas, 30 pontos: CSC (síntese e concisão) até 15 + CGPL 15 − 0,5 × NE.', linhas: 'Na prova, a redação tem de 65 a 70 linhas, e cada linha abaixo de 65 tira 1,00 ponto.' },
    ING: { prova: 'Inglês, 2ª fase', parte: 'a redação', max: 70, partes: [['A3', 'apresentação, legibilidade, estilo e coerência', 10], ['B3', 'argumentação', 10], ['C3', 'análise e reflexão', 25]], cgpl: ['CGPL3', 25],
      outra: 'A outra parte da prova é a versão, 30 pontos (o exercício 03).', linhas: 'Na prova, a redação tem de 65 a 70 linhas, e cada linha abaixo de 65 tira 1,00 ponto.' },
    V_ING: { prova: 'Inglês, 2ª fase', parte: 'a versão', max: 30, partes: [['Fidelidade', 'ao texto em português', 15]], cgpl: ['CGPL4', 15], omissoes: true,
      outra: 'A outra parte da prova é a redação, 70 pontos (o exercício 02). Em 2026, a versão de inglês foi anulada porque o comando dizia "resumo", e os 30 pontos foram dados a todos.' },
    V_L2: { prova: '2ª fase', parte: 'a versão', max: 50, partes: [['Fidelidade', 'ao texto em português', 25]], cgpl: ['CGPL', 25], omissoes: true,
      outra: 'A outra metade da prova é um resumo, em até 60 linhas, de um texto na mesma língua: 50 pontos, CSC (síntese e concisão) até 25 + CGPL 25 − 0,5 × NE.' }
  };
  const critDe = function(e){ return CRIT[e.k] || CRIT.V_L2; };
  // como a banca corrige esta parte (aparece antes de escrever, para a pessoa saber o que conta)
  function criterioHtml(e, a){
    const c = critDe(e), lng = e.k.indexOf('V_') === 0 && e.k !== 'V_ING' ? NOME_L[e.k.slice(2)] + ', 2ª fase' : c.prova;
    return '<details class="pe-crit"><summary>Como a banca corrige ' + c.parte + ' (' + esc(lng) + ', ' + c.max + ' pontos)</summary>' +
      '<p>' + c.partes.map(function(p){ return '<b>' + p[0] + '</b> (' + p[1] + ') até ' + p[2]; }).join(' + ') + ' + <b>' + c.cgpl[0] + '</b> (correção gramatical e propriedade da língua) = ' + c.cgpl[1] + ' − 0,5 × <b>NE</b> (número de erros)' +
      (c.omissoes ? ' − <b>omissões</b> (tipo 1, palavra ou trecho pequeno que não prejudica a compreensão: −0,50; tipo 2, período ou trecho que prejudica: −1,00)' : '') + '. A ' + c.cgpl[0] + ' não fica abaixo de zero.</p>' +
      (c.linhas ? '<p>' + c.linhas + '</p>' : '') + '<p>' + esc(c.outra) + '</p><p>Nota zero: fuga ao tema, texto em branco, ' + c.cgpl[0] + ' zerada ou marca que identifique você.</p>' +
      '<span class="pe-fonte">Edital do CACD 2026 (Cebraspe), item 6.2 e Anexo IV.</span></details>';
  }
  // ── a correção dos exercícios (etapa da IA, 13/12): a função corrigir-idioma-discursiva marca os erros e faz a conta do
  // edital. A nota fica em a.redacao.notas (uma por exercício em cada plano: quem confere é o banco, SQL 234) e o nível de
  // cada língua, em a.redacao.niveis, que vale no lugar do declarado (PE.nivelDe). Nota e nível são coisas separadas (pedido 23):
  // a nota é a conta do edital; o nível é o Quadro Europeu (A1 a C2), e em português, a régua da própria 2ª fase
  const pts = function(x){ return String(Math.round((+x || 0) * 100) / 100).replace('.', ','); };
  const notaDe = PE.redNota = function(a, k){ const n = ((a.redacao || {}).notas || {})[k]; return n && n.cgpl && n.partes ? n : null; };
  const linguaDoEx = function(k){ return k.replace('V_', ''); };
  // com dois exercícios da mesma língua (a redação e a versão de inglês), vale a média na escala europeia; se ela cai entre
  // dois níveis, vale o de baixo. Sem a leitura do nível (ela pode falhar sozinha), segue o que a pessoa marcou
  const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'], DO_CEFR = { A1: 'basico', A2: 'basico', B1: 'intermediario', B2: 'intermediario', C1: 'avancado', C2: 'fluente' };
  function nivelDosExercicios(r, lg){
    const nv = Object.keys(r.notas).filter(function(x){ return linguaDoEx(x) === lg; }).map(function(x){ return r.notas[x].nv; }).filter(Boolean);
    if(!nv.length) return null;
    const eu = nv.filter(function(x){ return x.cefr; }); if(!eu.length) return { nivel: nv[0].nivel, cefr: '' };
    const c = CEFR[Math.floor(eu.reduce(function(s, x){ return s + CEFR.indexOf(x.cefr); }, 0) / eu.length)];
    return { nivel: DO_CEFR[c], cefr: c };
  }
  function guardaNota(a, k, res, texto){
    const r = a.redacao, lg = linguaDoEx(k), n = Object.assign({}, res.idioma, { texto: undefined, resumo: res.summary || '', fortes: res.pontos_fortes || [], em: PE.HOJE });
    r.notas = Object.assign({}, r.notas); r.notas[k] = n;
    if(texto) r.textos[k] = texto;
    const nv = nivelDosExercicios(r, lg);
    if(nv){ r.niveis = Object.assign({}, r.niveis); r.niveis[lg] = nv.nivel; r.cefr = Object.assign({}, r.cefr); r.cefr[lg] = nv.cefr; }
    r.feito = true;
  }
  const ctxP = function(){ return window.PlanoDados.ctx || {}; };
  const tira = function(qual, k){ if(ST[qual]) delete ST[qual][k]; };
  const poe = function(qual, k, v){ ST[qual] = ST[qual] || {}; ST[qual][k] = v; };
  // chegou nota: o nível muda o tempo de idioma, então o plano se refaz; a tela só se redesenha neste passo
  function chegou(){ if(ST.aba === 'form' && IDS[ST.form] === 'redacao') refaz(); else { PE.recalcular(null, true); if(PE.render) PE.render(); } PE.gravaDepois(); }
  const VIVA = 4 * 60000;                                  // no banco, uma correção parada há 4 minutos não vale mais
  // o que o servidor já corrigiu e não chegou a esta tela (a página foi fechada no meio, ou foi em outro aparelho)
  function buscaCorrecoes(a, sempre){
    const c = ctxP(), id = PE.planoId && PE.planoId(), falta = exercicios(a).some(function(e){ return !notaDe(a, e.k) && contaPal((a.redacao.textos || {})[e.k]) >= 30; });
    if(c.soLer || !c.sb || !id || (!sempre && (ST.redBuscou || !falta))) return Promise.resolve(false);
    ST.redBuscou = true;
    return Promise.resolve(c.sb.schema('aluno').from('plano_ia').select('chave,situacao,texto,resultado,inicio').eq('plano_id', id).eq('acao', 'redacao')).then(function(r){
      if(r.error) throw r.error;
      const x = A(); let veio = 0, espera = 0;
      (r.data || []).forEach(function(l){
        if(l.situacao === 'pronta' && l.resultado && l.resultado.idioma){ tira('redIndo', l.chave); tira('redErro', l.chave); if(!notaDe(x, l.chave)){ guardaNota(x, l.chave, l.resultado, l.texto); veio++; } }
        else if(l.situacao === 'andamento' && Date.now() - Date.parse(l.inicio) < VIVA){ poe('redIndo', l.chave, 1); espera++; }
        else tira('redIndo', l.chave);
      });
      if(espera) setTimeout(function(){ buscaCorrecoes(A(), true); }, 8000);
      if(veio) chegou(); else if(espera) PE.render();
      return veio > 0 || espera > 0;
    }).catch(function(e){ console.warn('[plano] correções', e && e.message); return false; });
  }
  const FALHOU = 'Não consegui corrigir agora. O seu texto está guardado: tente de novo daqui a pouco.';
  async function corrige(k, texto){
    const c = ctxP(), erro = function(m){ tira('redIndo', k); poe('redErro', k, m || FALHOU); PE.render(); };
    tira('redErro', k); poe('redIndo', k, 1); const y = window.scrollY; PE.render(); window.scrollTo(0, y);
    try {
      // o texto e o plano precisam estar salvos antes: a correção pertence a este plano
      for(let n = 0; n < 4; n++){ if(!(await PE.grava())) return erro('Não consegui salvar o seu texto. Confira a internet e tente de novo.'); if(!PE.porSalvar()) break; }
      const id = PE.planoId(); if(!id) return erro();
      const r = await c.sb.functions.invoke('corrigir-idioma-discursiva', { body: { contexto: 'plano', plano_id: id, exercicio: k, essay_text: texto } });
      let d = r.data; if(r.error && r.error.context && r.error.context.json) d = await r.error.context.json().catch(function(){ return null; });
      if(d && d.idioma){ tira('redIndo', k); guardaNota(A(), k, d, texto); chegou(); PE.toast('A correção do exercício ficou pronta.'); return; }
      // já corrigido, em andamento, ou a resposta não é da função (a conexão caiu no meio): o banco sabe. Sem nada lá, o erro
      const dela = d && d.mensagem;
      if(!dela || d.error === 'ja_corrigido' || d.error === 'em_andamento'){ if(await buscaCorrecoes(A(), true)) return; }
      erro(dela);
    } catch(e){ console.warn('[plano] correção', e && e.message); erro(); }
  }
  // de onde vem o nível: os três aspectos do Quadro Europeu, cada um com a evidência do texto; em português, a régua da prova
  function nivelHtml(n){
    const v = n.nv; if(!v) return '';
    return '<div class="ci-sec pe-nota-sec"><p class="ci-rot">O nível que o texto mostra</p>' + (v.cefr
      ? '<ul class="pe-nv-asp">' + v.aspectos.map(function(x){ return '<li>' + PE.nivelTag(DO_CEFR[x.cefr], x.cefr) + '<div><b>' + esc(x.rot.charAt(0).toUpperCase() + x.rot.slice(1)) + '</b><span>' + esc(x.porque) + '</span></div></li>'; }).join('') + '</ul>' +
        '<p class="pe-mini">O nível do texto é a média dos três. A nota conta os erros, como a banca; o nível olha o que você já consegue fazer na língua. Por isso os dois podem não andar juntos. É uma estimativa, tirada de um texto só. <span class="pe-fonte">Quadro Europeu Comum de Referência para as Línguas, Conselho da Europa, volume complementar de 2020.</span></p>'
      : '<p class="pe-mini">O Quadro Europeu (A1 a C2) é para língua estrangeira. Em português, o nível sai da nota, comparada com a 2ª fase: ' + REGUA_LP + '. É uma estimativa, tirada de um texto só. <span class="pe-fonte">' + FONTE_LP + '</span></p>') + '</div>';
  }
  const REGUA_LP = 'básico até 59 de 100, intermediário de 60 a 85, avançado de 86 a 95 e fluente acima disso';
  const FONTE_LP = '60 é a média que o edital exige na 2ª fase. 86 e 95,75 vêm das notas de Português do CACD 2025 (Cebraspe, edital nº 10, 339 pessoas): três em cada quatro tiraram 86 ou mais, e 95,75 é a média das 50 maiores notas da fase.';
  // o que é cada nível, para quem marca sem fazer o exercício
  const O_QUE = [['basico', 'A1 e A2', 'Você escreve frases simples e curtas sobre coisas do dia a dia, com expressões que já decorou.'],
    ['intermediario', 'B1 e B2', 'No B1, você escreve um texto seguido sobre assuntos que conhece. No B2, já argumenta com clareza sobre temas gerais, embora com erros e algumas voltas.'],
    ['avancado', 'C1', 'Você diz com clareza tudo o que quer em textos acadêmicos e profissionais, com vocabulário amplo e poucos erros.'],
    ['fluente', 'C2', 'Você escreve com precisão e naturalidade sobre qualquer assunto e escolhe a palavra pela nuance.']];
  function oQueEhCadaNivel(){
    return '<details class="pe-crit pe-nv-oq"><summary>O que é cada nível</summary><ul class="pe-nv-asp">' + O_QUE.map(function(x){ return '<li>' + PE.nivelTag(x[0]) + '<div><b>' + x[1] + '</b><span>' + x[2] + '</span></div></li>'; }).join('') + '</ul>' +
      '<p>Em inglês, espanhol e francês, a régua é o <b>Quadro Europeu Comum de Referência</b>, o mesmo do DELF, do DELE e dos exames de Cambridge. <span class="pe-fonte">Conselho da Europa, volume complementar de 2020; os textos acima são um resumo nosso.</span></p>' +
      '<p>Em <b>português</b>, que é a sua língua, a régua é a 2ª fase do CACD: ' + REGUA_LP + '. <span class="pe-fonte">' + FONTE_LP + '</span></p></details>';
  }
  // a nota, parte por parte, como no edital; embaixo, o que cada erro foi
  function notaHtml(e, n){
    const c = critDe(e), g = n.cgpl, CI = window.CorrecaoIdioma;
    const conta = (CI ? CI.contaNE(g) : 'NE = ' + g.ne + ' (−' + pts(g.desconto_erros) + ')') + (c.omissoes ? '; omissões: ' + g.o1 + ' do tipo 1 e ' + g.o2 + ' do tipo 2' + (g.desconto_omissoes ? ' (−' + pts(g.desconto_omissoes) + ')' : '') : '');
    return '<div class="pe-nota-ed"><div class="pe-nota-ed-h"><span class="pe-rot" style="margin:0">Nota pelo critério do edital</span><b>' + pts(n.total) + ' <small>de ' + pts(n.max) + '</small></b>' + (n.nv ? PE.nivelTag(n.nv.nivel, n.nv.cefr) : '') + '</div>' +
      (n.resumo ? '<p class="pe-nota-res">' + esc(n.resumo) + '</p>' : '') +
      '<div class="pe-tabwrap"><table class="pe-tab pe-nota-tab"><thead><tr><th>Parte</th><th>O que conta</th><th class="n">Máximo</th><th class="n">Nota</th></tr></thead><tbody>' +
      n.partes.map(function(p){ return '<tr><td><b>' + esc(p.sig) + '</b></td><td class="dim">' + esc(p.rot) + (p.comentario ? '<span class="pe-nota-com">' + esc(p.comentario) + '</span>' : '') + '</td><td class="n dim">' + pts(p.max) + '</td><td class="n">' + pts(p.nota) + '</td></tr>'; }).join('') +
      '<tr><td><b>' + esc(g.sig) + '</b></td><td class="dim">' + pts(g.max) + ' − 0,5 × NE' + (c.omissoes ? ' − omissões' : '') + '<span class="pe-nota-conta">' + conta + '</span></td><td class="n dim">' + pts(g.max) + '</td><td class="n">' + pts(g.nota) + '</td></tr>' +
      '</tbody><tfoot><tr><td colspan="2">Total</td><td class="n">' + pts(n.max) + '</td><td class="n"><b>' + pts(n.total) + '</b></td></tr></tfoot></table></div>' +
      (CI ? '<div class="pe-nota-regra">' + CI.regra(n) + '</div>' : '') + (c.linhas ? '<p class="pe-mini" style="margin:.4rem 0 0">O exercício é mais curto que a prova: a nota usa as mesmas partes e a mesma conta, sem o desconto por linha.</p>' : '') +
      nivelHtml(n) +
      (n.fortes && n.fortes.length ? '<div class="ci-sec pe-nota-sec"><p class="ci-rot">O que já está bom</p><ul class="pe-nota-ok">' + n.fortes.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '') +
      (CI ? '<div class="pe-nota-sec">' + CI.listas(n) + '</div>' : '') + '</div>';
  }
  PE.redNotaHtml = notaHtml;
  ETAPA.redacao = function(a){
    const r = a.redacao = a.redacao || { feito: false, niveis: {}, textos: {} };
    r.textos = r.textos || {}; r.niveis = r.niveis || {};
    buscaCorrecoes(a);
    let h = cab('Idiomas e redação', 'Primeiro, o seu terceiro idioma e o seu nível em cada língua. Depois, se quiser, exercícios curtos com temas e textos de provas reais: a nota sai pelo critério do edital, e o nível do exercício vale no lugar do que você marcou. O nível muda o tempo de idioma no plano; a diretora pedagógica vê tudo.');
    return h + blocoIdioma(a) + blocoNivel(a) + blocoExercicios(a);
  };
  PE.ESTRAT_IDIOMA = { melhor: 'Aprimorar o que já sabe melhor', pior: 'Desenvolver o que sabe menos', ambos: 'Os dois idiomas, por enquanto' };
  // ponto 1 e 10 (11/12, noite): a escolha vem primeiro. "Os dois" é uma precaução estratégica (o dono)
  function blocoIdioma(a){
    const ip = a.idiomaProva, r = a.redacao;
    const SUB = { ESP: 'só o espanhol', FRA: 'só o francês', ambos: 'espanhol e francês', nsei: 'faça os dois exercícios e compare' };
    let corpo = '<div class="pe-ops">' + ['ESP', 'FRA', 'ambos', 'nsei'].map(function(k){ return op('idiomaProva', k, ip === k, ROT.idiomaProva[k], SUB[k]); }).join('') + '</div>';
    if(ip === 'ESP' || ip === 'FRA') corpo += '<p class="pe-efeito"><b>No seu plano:</b> todo o tempo do terceiro idioma vai para o ' + PE.NOME[ip].toLowerCase() + '. Se mudar de ideia, é só voltar aqui.</p>';
    else if(ip === 'ambos') corpo += '<div class="pe-aviso" style="margin-top:.9rem"><div><b>Por que estudar os dois.</b> É uma precaução estratégica. Historicamente, quando o quarto idioma sai da prova, ele volta com o tempo; quem já estudou os dois não precisa atrasar a preparação para recuperar o que voltou. Em 2026, a inscrição aceitou um só, Espanhol ou Francês (edital, subitem 4.1.1).</div></div>' +
      '<p class="pe-efeito"><b>No seu plano:</b> os dois dividem os blocos do terceiro idioma, alternando, pelo nível do mais fraco. Cada um anda mais devagar do que andaria sozinho.</p>';
    else if(ip === 'nsei') corpo += '<p class="pe-efeito"><b>No seu plano:</b> até você decidir, ' + (r && r.estrategia ? 'vale a estratégia "' + esc(PE.ESTRAT_IDIOMA[r.estrategia].toLowerCase()) + '"' : 'o tempo do terceiro idioma se divide entre os dois') + '. Os exercícios abaixo trazem as versões dos dois idiomas; no fim, as duas lado a lado ajudam a decidir.</p>';
    return bloco('Qual será o seu terceiro idioma?', 'Além do português e do inglês, a prova cobra um terceiro idioma, e ele é obrigatório: espanhol ou francês.', corpo);
  }
  // o "Meu nível" (ponto 10): para quem não faz os exercícios; com o exercício feito, vale o do exercício
  function blocoNivel(a){
    const NIV = ['basico', 'intermediario', 'avancado', 'fluente'], CEFR_DE = { basico: 'A1 A2', intermediario: 'B1 B2', avancado: 'C1', fluente: 'C2' };
    const linhas = ['LP', 'ING', 'ESP', 'FRA'].map(function(s){
      const d = (a.niveis || {})[s], v = nivelDe(a, s), usa = s === 'LP' || s === 'ING' || PE.idiomas2(a).indexOf(s) >= 0;
      const fonte = v.fonte === 'teste' ? '<span class="pe-niv-ex">vale o exercício ' + PE.nivelTag(v.nivel, ((a.redacao || {}).cefr || {})[s]) + '</span>' : v.fonte === 'declarado' && d !== 'nenhum' ? '<span class="pe-mini">vale o que você marcou</span>' : '<span class="pe-mini">sem resposta: o plano usa ' + esc(NV_ROT(v.nivel === 'nenhum' ? 'basico' : v.nivel)) + '</span>';
      return '<div class="pe-niv' + (usa ? '' : ' fora') + '"><span class="pe-niv-nome">' + BANDEIRA[BAND_L[s]] + '<b>' + NOME_L[s] + '</b>' + (usa ? '' : '<small>fora do seu plano</small>') + '</span>' +
        '<div class="seg">' + NIV.map(function(n){ return '<button class="seg-btn pe-nv-b pe-nv-' + n + (d === n ? ' is-active' : '') + '" data-acao="nivelDecl" data-v="' + s + '|' + n + '">' + ROT.nivelIdioma[n] + (s === 'LP' ? '' : ' <small>' + CEFR_DE[n] + '</small>') + '</button>'; }).join('') + '</div>' + fonte + '</div>';
    }).join('');
    return bloco('Meu nível', 'Para quem não faz os exercícios. Se você fizer o exercício de uma língua, vale o nível do exercício, como aparece em cada língua; o que você marcou fica guardado para a diretora ver.', '<div class="pe-nivs">' + linhas + '</div>' + oQueEhCadaNivel());
  }
  PE.ACOES.nivelDecl = function(b){
    const p = b.dataset.v.split('|'), a = A();
    a.niveis = Object.assign({}, a.niveis); a.niveis[p[0]] = a.niveis[p[0]] === p[1] ? null : p[1];
    refaz();
  };
  function blocoExercicios(a){
    const r = a.redacao, ex = exercicios(a), cmp = a.idiomaProva === 'nsei', nt = ex.length + (cmp ? 1 : 0), i = Math.min(ST.redIdx || 0, nt - 1), atual = ex[i];
    const feito = function(e){ return !!notaDe(a, e.k); };
    let h = '<section class="pe-fbloco"><h3>Exercícios (opcional)</h3><p class="pe-mini" style="margin:-.2rem 0 .8rem">Um de cada vez, com temas e textos de provas reais. Pode pular e voltar depois.</p>';
    h += '<nav class="pe-red-passos pe-red-passos5">' + ex.map(function(e, k){ return '<button class="pe-red-p' + (k === i ? ' on' : '') + (feito(e) ? ' ok' : '') + '" data-acao="redIdx" data-v="' + k + '">' + BANDEIRA[e.band] + '<span><small>' + e.n + '</small>' + esc(e.t) + '</span></button>'; }).join('') +
      (cmp ? '<button class="pe-red-p' + (i === ex.length ? ' on' : '') + (r.estrategia ? ' ok' : '') + '" data-acao="redIdx" data-v="' + ex.length + '">' + BANDEIRA.ES + BANDEIRA.FR + '<span><small>' + String(ex.length + 1).padStart(2, '0') + '</small>Comparar e decidir</span></button>' : '') + '</nav>';
    if(cmp && i === ex.length) return h + comparacao(a, ex) + '</section>';
    h += '<div class="pe-red"><div class="pe-red-cab">' + BANDEIRA[atual.band] + '<div><span class="pe-rot" style="margin:0">' + atual.n + ' · ' + esc(atual.t) + '</span>' + (atual.prova ? '<span class="pe-mini">' + esc(atual.prova) + '</span>' : '') + '</div></div>';
    if(atual.tema) h += '<p class="pe-red-cmd">' + esc(atual.cmd) + '</p><blockquote class="pe-red-tema">' + esc(atual.tema) + '</blockquote>';
    else h += '<p class="pe-red-cmd">' + esc(atual.cmd) + '</p><div class="pe-red-orig">' + atual.pt.map(function(p){ return '<p>' + esc(p) + '</p>'; }).join('') + '<span class="pe-fonte">Texto da prova. Fonte citada na prova: ' + esc(atual.fonte) + '</span></div>';
    h += criterioHtml(atual, a);
    const txt = r.textos[atual.k] || '', n = contaPal(txt), alvo = atual.lim || contaPal(atual.pt.join(' '));
    const nota = notaDe(a, atual.k), indo = !nota && !!(ST.redIndo || {})[atual.k], erro = !nota && !indo && (ST.redErro || {})[atual.k];
    h += '<textarea class="pe-in pe-red-txt" id="redTxt" data-k="' + atual.k + '" data-lim="' + (atual.lim || 0) + '" data-alvo="' + alvo + '" placeholder="Escreva aqui"' + (nota || indo ? ' readonly' : '') + '>' + esc(txt) + '</textarea>' +
      '<div class="pe-red-rod"><span class="pe-red-conta' + (atual.lim && n > atual.lim ? ' passou' : '') + '" id="redConta">' + n + (atual.lim ? ' de ' + atual.lim + ' palavras' : ' palavras (o texto da prova tem ' + alvo + ')') + '</span>' +
      (nota ? '<span class="pe-mini">Corrigido em ' + PE.dataCurta(nota.em) + '</span>' : '<button class="btn-primary btn-sm" data-acao="redCorrige" data-v="' + atual.k + '"' + (indo ? ' disabled' : '') + '>' + (indo ? 'Corrigindo' : 'Corrigir') + '</button>') + '</div>';
    if(indo) h += '<p class="pe-mini pe-red-indo" role="status"><i class="pe-gira" aria-hidden="true"></i>A correção leva cerca de um minuto. Pode seguir para outro exercício ou outro passo: a nota aparece aqui.</p>';
    else if(erro) h += '<p class="pe-mini pe-red-erro" role="alert">' + esc(erro) + '</p>';
    else if(!nota) h += '<p class="pe-mini" style="margin:.5rem 0 0">Cada exercício é corrigido uma vez: releia antes de mandar. A correção não gasta os seus Falcoins.</p>';
    if(nota) h += notaHtml(atual, nota);
    if(atual.padrao && nota) h += '<details class="pe-red-pad"><summary>Ver o padrão de resposta da banca</summary>' + atual.padrao.map(function(p){ return '<p>' + esc(p) + '</p>'; }).join('') + (atual.nota ? '<span class="pe-fonte">' + esc(atual.nota) + '</span>' : '') + '</details>';
    h += '</div><div class="pe-acts" style="justify-content:flex-end"><button class="btn-ghost" data-acao="redIdx" data-v="' + (i + 1 < nt ? i + 1 : 0) + '">' + (i + 1 < nt ? 'Pular este exercício' : 'Voltar ao primeiro') + '</button></div>';
    return h + '</section>';
  }
  // "Ainda não sei": as duas versões lado a lado, com a nota de cada uma, e a estratégia enquanto não decide
  function comparacao(a, ex){
    const r = a.redacao, idx = {}, col = {};
    ex.forEach(function(e, k){ if(e.k === 'V_ESP' || e.k === 'V_FRA') idx[e.k.slice(2)] = k; });
    let h = '<div class="pe-red"><div class="pe-red-cab">' + BANDEIRA.ES + BANDEIRA.FR + '<div><span class="pe-rot" style="margin:0">Espanhol e francês, lado a lado</span><span class="pe-mini">A mesma versão de prova, nos dois idiomas, com a nota pelo critério do edital.</span></div></div><div class="pe-cmp">';
    ['ESP', 'FRA'].forEach(function(s){
      const n = notaDe(a, 'V_' + s), v = nivelDe(a, s);
      if(n) col[s] = n;
      h += '<div class="pe-cmp-col"><div class="pe-cmp-h">' + BANDEIRA[BAND_L[s]] + '<b>' + NOME_L[s] + '</b></div>' +
        (n ? '<div class="pe-cmp-nota"><b>' + pts(n.total) + '</b> de ' + pts(n.max) + '</div>' + (n.nv ? PE.nivelTag(n.nv.nivel, n.nv.cefr) : '') +
          '<dl class="pe-cmp-dl"><dt>Fidelidade</dt><dd>' + pts(n.partes[0].nota) + ' de ' + pts(n.partes[0].max) + '</dd><dt>' + esc(n.cgpl.sig) + '</dt><dd>' + pts(n.cgpl.nota) + ' de ' + pts(n.cgpl.max) + '</dd><dt>NE</dt><dd>' + n.cgpl.ne + (n.cgpl.ne === 1 ? ' erro' : ' erros') + (n.cgpl.np ? ' e ' + n.cgpl.np + (n.cgpl.np === 1 ? ' provável' : ' prováveis') : '') + '</dd><dt>Omissões</dt><dd>' + n.cgpl.o1 + ' do tipo 1, ' + n.cgpl.o2 + ' do tipo 2</dd></dl>' +
          '<button class="btn-ghost btn-sm" data-acao="redIdx" data-v="' + idx[s] + '">Ver a correção</button>'
          : '<p class="pe-mini">Você ainda não fez a versão para o ' + NOME_L[s].toLowerCase() + '. Nível que vale hoje: ' + PE.nivelTag(v.nivel) + (v.fonte === 'declarado' ? ' (o que você marcou)' : v.fonte === 'padrao' ? ' (padrão)' : '') + '.</p><button class="btn-secondary btn-sm" data-acao="redIdx" data-v="' + idx[s] + '">Fazer a versão</button>') + '</div>';
    });
    h += '</div>';
    if(col.ESP && col.FRA){
      const d = col.ESP.total - col.FRA.total;
      h += '<p class="pe-efeito"><b>' + (d === 0 ? 'Empate na versão.' : 'Na versão, você foi melhor em ' + (d > 0 ? 'espanhol' : 'francês') + '.') + '</b> ' + (d === 0 ? 'A estratégia abaixo desempata.' : 'A diferença é de ' + pts(Math.abs(d)) + (Math.abs(d) === 1 ? ' ponto' : ' pontos') + ' em ' + pts(col.ESP.max) + '. Um exercício só não decide sozinho: converse com a diretora no acompanhamento.') + '</p>';
    }
    const NV = PE.NIVEL_N || { nenhum: 0, basico: 1, intermediario: 2, avancado: 3, fluente: 4 };
    const melhor = (NV[nivelDe(a, 'FRA').nivel] || 0) > (NV[nivelDe(a, 'ESP').nivel] || 0) ? 'FRA' : 'ESP', pior = melhor === 'FRA' ? 'ESP' : 'FRA', e = r.estrategia;
    const OPC = [
      ['melhor', 'Aprimorar o que você já sabe melhor', 'Hoje é o ' + PE.NOME[melhor].toLowerCase() + ': o plano põe nele o tempo do terceiro idioma.',
        ['O tempo rende mais: você parte de um nível mais alto.', 'Menos risco perto da prova.'], ['Se o seu melhor idioma ainda for básico, o teto pode ficar baixo.', 'O outro idioma fica parado.']],
      ['pior', 'Desenvolver o que você sabe menos', 'Hoje é o ' + PE.NOME[pior].toLowerCase() + ': o plano põe nele o tempo do terceiro idioma.',
        ['Faz sentido quando o idioma que você sabe menos tem mais a ver com a sua carreira ou com a sua facilidade.', 'Você sai do concurso com mais um idioma.'], ['Começa de mais baixo: precisa de mais tempo para chegar ao nível da prova.', 'Risco maior se a prova chegar antes do esperado.']],
      ['ambos', 'Os dois, por enquanto', 'O plano divide os blocos do terceiro idioma entre os dois até você decidir.',
        ['Você adia a escolha até ver qual rende mais.', 'Se o quarto idioma voltar à prova, você já estudou os dois.'], ['Divide o tempo: cada idioma anda mais devagar.']]
    ];
    h += '<h4 class="pe-cmp-t">Enquanto não decide</h4><p class="pe-mini" style="margin:0 0 .6rem">Escolha uma estratégia: ela organiza o tempo do terceiro idioma no plano até você decidir.</p>';
    h += '<div class="pe-estr">' + OPC.map(function(o){ return '<button class="pe-estr-op' + (e === o[0] ? ' on' : '') + '" data-acao="estrategia" data-v="' + o[0] + '"><b>' + o[1] + '</b><span class="pe-mini">' + o[2] + '</span>' +
      '<span class="pe-rot pe-verde">Vantagens</span><ul>' + o[3].map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ul><span class="pe-rot pe-ambar">Desvantagens</span><ul>' + o[4].map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ul></button>'; }).join('') + '</div>';
    return h + '<p class="pe-mini" style="margin-top:.8rem">Decidiu? Volte ao alto deste passo e marque Espanhol, Francês ou Os dois.</p></div>';
  }
  function ligaContador(){
    const t = PE.$('#redTxt'); if(!t) return;
    t.addEventListener('input', function(){
      const a = A(), n = contaPal(t.value), lim = +t.dataset.lim, c = PE.$('#redConta');
      a.redacao.textos[t.dataset.k] = t.value; PE.gravaDepois();
      c.textContent = n + (lim ? ' de ' + lim + ' palavras' : ' palavras (o texto da prova tem ' + t.dataset.alvo + ')');
      c.classList.toggle('passou', !!lim && n > lim);
    });
  }
  PE.ACOES.redIdx = function(b){ ST.redIdx = +b.dataset.v; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  // manda o exercício para a correção. O texto sai da caixa; enquanto corrige, ele fica travado
  PE.ACOES.redCorrige = function(b){
    const a = A(), r = a.redacao, k = b.dataset.v, t = PE.$('#redTxt');
    if(t && t.dataset.k === k) r.textos[k] = t.value;
    const texto = String(r.textos[k] || '').trim();
    if((ST.redIndo || {})[k] || notaDe(a, k)) return;
    if(contaPal(texto) < 30){ PE.toast('Escreva pelo menos algumas linhas antes de corrigir.'); return; }
    if(ctxP().soLer){ PE.toast('Aqui é só para ver: o texto não vai para a correção.'); return; }
    return corrige(k, texto);
  };
  PE.ACOES.idiomaProva = function(b){ A().idiomaProva = b.dataset.v; ST.redIdx = 0; refaz(); };
  PE.ACOES.estrategia = function(b){ const a = A(); a.redacao.estrategia = b.dataset.v; refaz(); PE.toast('Estratégia registrada. A diretora vê a sua escolha.'); };

  // ── 10. pedido: o resumo tipo checkout (ponto 11), cada passo com "Alterar" ──
  const FORMACAO = { bio: 'Biologia', eco: 'Economia', ri: 'Relações Internacionais', dir: 'Direito', his: 'História', letras: 'Letras', outra: 'Outra' };
  const TRABALHO = { integral: 'tempo integral', meio: 'meio período', nao: 'não trabalha' };
  const nada = '<span class="pe-mute">não respondeu</span>';
  const corta = function(t, n){ t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n).replace(/\s\S*$/, '') + '…' : t; };
  function resumoPassos(a){
    const r = a.redacao || {}, ab = a.abertos || {};
    const nomeCurso = function(c){ const x = c.ref ? PE.ADM.cursos.find(function(y){ return y.id === c.ref; }) : null; return c.nome || (x ? x.empresa + (x.tipo === 'combo' ? '' : ' · ' + x.curso) : c.livre); };
    const nomeLivro = function(l){ const o = l.id ? PE.livroDe(l.id) : null; return o ? o.t : l.livre; };
    const dias = PE.ordemSemana(a).filter(function(d){ return PE.gradeMin(a.grade[d]) > 0; });
    const hj = a.hoje && a.hoje.grade ? a.hoje.grade.reduce(function(t, g){ return t + g.split('').filter(function(c){ return c !== '.'; }).length * 30; }, 0) : 0;
    const tecs = Object.keys(a.tecnicas || {}).filter(function(x){ return a.tecnicas[x]; }).map(function(id){ const t = window.PlanoDados.TECNICAS.lista.find(function(x){ return x.id === id; }); return t ? t.nome : id; });
    const cic = a.modo === 'sequencia' ? PE.jeitoRot(a) + ': ' + PE.filaSeq(a).join(', ') : a.modo !== 'ciclos' ? 'Integrado' : a.ciclosModo === 'meus' ? 'Em ciclos, os seus: ' + PE.ciclosDe(a).map(function(c){ return c.nome; }).join('; ') : 'Em ciclos (Ciclo Ubique)';
    const ex = exercicios(a), feitos = ex.filter(function(e){ return !!notaDe(a, e.k); });
    const niv = ['LP', 'ING'].concat(PE.idiomas2(a)).map(function(s){ const v = nivelDe(a, s); return NOME_L[s] + ' ' + PE.nivelTag(v.nivel, v.fonte === 'teste' ? ((a.redacao || {}).cefr || {})[s] : '') + ' <span class="pe-mini">(' + (v.fonte === 'teste' ? 'exercício' : v.fonte === 'declarado' ? 'você marcou' : 'padrão') + ')</span>'; }).join('; ');
    const ms = a.materias, conteudo = matsConteudo(a), com = conteudo.filter(function(s){ return a.falcon[s]; }), sem = conteudo.filter(function(s){ return !a.falcon[s]; });
    const prof = [com.length ? '<b>' + esc(com.join(', ')) + '</b>: com a Falcon, unidade por unidade' : null,
      sem.length ? '<b>' + esc(sem.join(', ')) + '</b>: no seu material, capítulo por capítulo' : null].filter(Boolean).join('<br>');
    const durs = a.modo === 'ciclos' ? infoCiclos(a).filter(function(x){ const d = (a.cicloDur || {})[x.n]; return d && d.n; }).map(function(x){ return x.nome + ': ' + durTxt(a.cicloDur[x.n]); }) : [];
    const P = [
      [['Tipo de plano', esc(PE.FORM_PRAZO_TXT(a))], ['Termina em', fimTxt()],
        ['Matérias', ms ? esc(ms.map(curto).join(', ')) : 'todas as do CACD'], ['Por onde estuda', prof || nada]],
      [['Formação', a.formacao ? esc(FORMACAO[a.formacao] + (a.graduacao ? ', ' + PE.GRADUACAO[a.graduacao] : '')) : nada], ['Trabalho', a.trabalho ? esc(TRABALHO[a.trabalho]) : nada], PE.familiaTxt(a) ? ['Família', PE.familiaTxt(a)] : null, a.metaAnos ? ['Quer passar em', dec(a.metaAnos, a.metaAnos % 1 ? 1 : 0) + (a.metaAnos === 1 ? ' ano' : ' anos')] : null, ['Seu texto', a.apresentacao ? '"' + esc(corta(a.apresentacao, 170)) + '"' : nada]],
      [['No edital', a.ponto ? esc(PE.PONTO[a.ponto]) : nada]].concat(a.ponto === 'meio' ? [['Já estudou', PE.jaLinhas(a).map(function(x){ return '<b>' + esc(x[0]) + '</b>: ' + esc(x[1]); }).join('<br>') || 'nada marcado'], PE.jaVisto(a) ? ['Como quer seguir', PE.temDiag(a) ? 'testando antes o que já estudou' : 'de onde parou'] : null] : a.ponto === 'volta' ? [['Como quer esta volta', PE.jaVisto(a) ? 'com o diagnóstico, relendo só o que não ficou' : 'com o diagnóstico, estudando tudo de novo']] : [], [['Na prova', a.nivel ? esc(PE.NIVEIS[a.nivel]) : nada], a.estudaDesde ? ['Estuda desde', esc(PE.GUIA.desdeTxt(a))] : null, a.nivel === 'nunca' ? null : ['Notas no TPS', (a.provas || []).length ? a.provas.map(function(p){ const x = PE.calcProva(p); return 'CACD ' + p.ano + ': ' + (x && !x.vazio && !x.erro ? dec(x.pct, 1) + '%' : 'sem nota'); }).join('; ') : nada]]),
      [['Começa', diaLongo(a.inicio)], ['A semana começa', esc(PE.SEMANA[PE.semIni(a)])], ['Horas de estudo', hm(PE.horasSemana(a) * 60) + ' por semana, em ' + dias.length + ' dias'], ['Rende mais', a.periodo ? esc(ROT.periodo[a.periodo]) : nada]],
      [['Semana de hoje', hj ? hm(hj) + ' pintadas' : '<span class="pe-mute">não pintou (é opcional)</span>']],
      [['Datas suas', (a.datas || []).length ? esc(a.datas.map(function(d){ return d.nome + ' (' + PE.dataCurta(d.de) + ')'; }).join('; ')) : 'nenhuma'], ['Feriados nacionais', a.feriadosModo ? esc(ROT.feriadosModo[a.feriadosModo]) + (a.feriadosModo === 'alguns' ? ': estuda em ' + esc((a.feriadosEstuda || []).join(', ') || 'nenhum') : '') : nada]],
      [['Na Falcon', PE.MATS.filter(function(s){ return a.falcon[s]; }).join(', ') || 'nenhuma matéria'], ['Banco de questões', a.banco ? 'sim' : 'não'], ['Cursos de fora', (a.cursos || []).length ? esc(a.cursos.map(nomeCurso).join('; ')) : 'nenhum'],
        ['Livros', (a.livros || []).length ? esc(a.livros.map(nomeLivro).join('; ')) : 'nenhum'], ['Como consegue os livros', (a.aquisicao || []).length ? esc(a.aquisicao.map(function(k){ return ROT.aquisicao[k] || k; }).join('; ')) : nada], ['Para o resto', esc(a.material || '')]],
      [['Jeito', esc(cic)], durs.length ? ['Duração escolhida', esc(durs.join('; '))] : null, ['Flashcards', a.flash === 'nao' ? 'não usa' : esc(NOME_FLASH[a.flash]) + (a.flash !== 'falcon' ? ', ' + a.cartoes + ' cartões por dia' : '')], ['Revisão da semana', PE.revLigada(a) ? esc(PE.revTexto(a)) : 'sem revisão extra'], ['Discursivas', (a.discModo || 'brainstorm') === 'redigir' ? 'brainstorm e texto inteiro' : 'só o brainstorm agora'],
        ['Correção profissional', a.correcao ? esc(ROT.correcao[a.correcao]) : nada], ['Questões', a.questoesPrep ? esc(ROT.questoesPrep[a.questoesPrep]) + (a.questoesPrep === 'nao' ? ' <span class="pe-mini">(nas unidades, só os itens de provas anteriores)</span>' : '') : nada], ['Questões antes de ler', a.qAntes ? 'quer o lembrete' : 'sem lembrete'], ['Técnicas', tecs.length ? esc(tecs.join(', ')) : 'nenhuma']],
      [['Teste de ritmo', a.teste ? 'feito, com ' + a.teste.acertos + ' de ' + TESTE().itens.length + ' itens certos' : 'pulou por enquanto: dá para fazer a qualquer hora'], ['Uma unidade média', 'cerca de ' + unidadeTxt(a)]],
      [['Terceiro idioma', (a.idiomaProva ? esc(ROT.idiomaProva[a.idiomaProva]) : nada) + (a.idiomaProva === 'nsei' ? (r.estrategia ? '; estratégia: ' + esc(PE.ESTRAT_IDIOMA[r.estrategia].toLowerCase()) : '; sem estratégia') : '')], ['Nível', niv], ['Exercícios', feitos.length ? esc(feitos.map(function(e){ const n = notaDe(a, e.k); return e.t + ': ' + pts(n.total) + ' de ' + pts(n.max); }).join('; ')) : 'nenhum (é opcional)']]
    ];
    const vis = passosDe(a);
    return P.map(function(campos, i){
      if(vis.indexOf(i) < 0) return '';
      return '<section class="pe-ck-card"><header><span class="pe-ck-n">' + (vis.indexOf(i) + 1) + '</span><h3>' + esc(PASSOS[i][0]) + '</h3><button class="btn-ghost pe-sm" data-acao="passo" data-v="' + i + '">Alterar</button></header>' +
        '<dl class="pe-ck-dl">' + campos.filter(Boolean).map(function(x){ return '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('') + '</dl>' +
        (ab[IDS[i]] ? '<p class="pe-ck-ab"><span class="pe-rot">Você escreveu</span>"' + esc(corta(ab[IDS[i]], 160)) + '"</p>' : '') + '</section>';
    }).join('');
  }
  ETAPA.pedido = function(a){
    const ped = a.pedido, andando = emAndamento(PE.A());
    const reab = andando && ped.status === 'reaberto';
    let h = cab(reab ? 'Confira tudo e peça de novo' : andando ? 'As suas respostas' : 'Confira tudo e peça o plano', reab ? 'Tudo o que você preencheu, passo a passo. Clique em "Alterar" para mudar o que precisar. O plano segue de onde você está, e o pedido volta para a diretora pedagógica, Andrea Marinho.' : andando ? 'Tudo o que você preencheu, passo a passo. Mudou alguma coisa na sua vida? Clique em "Alterar": o plano segue de onde você está, e a mudança vale a partir de hoje.' :
      'Tudo o que você preencheu, passo a passo. Para mudar alguma coisa, clique em "Alterar": você volta ao passo e o plano se refaz sozinho. A diretora pedagógica, Andrea Marinho, recebe tudo isto, ao pé da letra, e o plano gerado; ajusta o que precisar e libera. Se ela não liberar em 7 dias úteis, o plano é liberado sozinho.');
    h += '<div class="pe-kpis pe-ck-kpis">' + [[andando ? 'Começou' : 'Começa', PE.dataCurta(a.inicio), PE.SEMANA[M.D(a.inicio).getDay()]], ['Por semana', PE.temHoras(a) ? hm(PE.horasSemana(a) * 60) : '—', 'de estudo'],
      ['Matérias', a.materias ? String(a.materias.length) : 'todas', a.materias ? esc(a.materias.join(', ')) : 'as do CACD'], ['Termina em', fimTxt(), modoDe(a) === 'prazo' ? 'com prazo definido' : 'sob medida']].map(function(x){ return '<div class="pe-kpi"><div class="k">' + x[0] + '</div><div class="v" style="font-size:1.3rem">' + x[1] + '</div><div class="s">' + x[2] + '</div></div>'; }).join('') + '</div>';
    h += promessaHtml(a, true) + '<div class="pe-ck">' + resumoPassos(a) + '</div>';
    if(ped.status === 'revisao') h += '<div class="pe-aviso at" style="margin-top:1.2rem"><div><b>Pedido em ' + PE.dataCurta(ped.em) + ', com a diretora.</b> Liberação até ' + PE.dataCurta(ped.ate || PE.diasUteis(ped.em, 7)) + ' (7 dias úteis). Você já vê o plano em Meu plano.</div></div>';
    else if(ped.status === 'reaberto') h += '<div class="pe-aviso at" style="margin-top:1.2rem"><div><b>A diretora reabriu o seu formulário' + (ped.reabertoEm ? ' em ' + PE.dataCurta(ped.reabertoEm) : '') + '.</b> Está tudo preenchido como você deixou: confira os passos e peça de novo.</div></div>';
    else if(ped.status === 'liberado') h += '<div class="pe-aviso" style="margin-top:1.2rem"><div><b>Plano liberado em ' + PE.dataCurta(ped.liberadoEm) + '</b> ' + (ped.por === 'liberação automática' ? '(automático: 7 dias úteis sem revisão).' : 'por ' + esc(ped.por) + '.') + ' Quer a opinião da diretora sobre uma mudança? Peça uma revisão: o plano continua valendo enquanto ela olha.</div></div>';
    if(!PE.temHoras(a)) h += '<div class="pe-aviso at" style="margin-top:1.2rem"><div><b>Falta pintar a sua semana.</b> Sem as horas de estudo, o plano não tem datas. <a class="pe-link" data-acao="irPasso" data-v="semana">Pintar agora</a></div></div>';
    h += '<div class="pe-acts"><button class="btn-primary"' + (ped.status === 'revisao' || !PE.temHoras(a) ? ' disabled' : '') + ' data-acao="pedir">' + (ped.status === 'revisao' ? 'Já pedido' : ped.status === 'liberado' ? 'Pedir uma revisão à diretora' : reab ? 'Pedir de novo' : 'Pedir o plano') + '</button><button class="btn-ghost" data-acao="aba" data-v="plano">Ver o meu plano</button></div>';
    return h;
  };
  PE.ACOES.pedir = function(){
    if(PE.A().pedido.status === 'revisao' || !PE.temHoras(PE.A())) return;
    if(pendente()) PE.ACOES.mudaOk();   // pediu com uma mudança na tela: ela entra no pedido
    PE.pedePlano();
  };
})();
