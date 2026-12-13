/* Falcon · Plano de estudos · a Sala da diretora pedagógica (12/12/2026, etapa 4). Só no painel (admin.html): vem depois das
   telas do aluno, carregada por plano-telas.js (equipe) a pedido de plano-equipe.js. O molde é o da Sala dos professores:
   Início, Planos, Salas dos professores e Estatísticas. Cada pedido mostra, ao pé da letra, tudo o que o aluno preencheu e o
   plano gerado, com o ajuste, o modo manutenção, Liberar, Reabrir o formulário e "Ver como o aluno vê".
   O plano é o mesmo cálculo do aluno (D.ctx.soLer: nada se grava por casca.js). O que a Sala muda vai por ctx.sala (SQL 226:
   aluno.plano_sala_ajustar, _liberar, _reabrir), com a versão que ela leu: se o aluno mexeu no meio, a ficha recarrega.
   A conversa do ajuste funciona por regras (sem IA): entende os pedidos da lista e diz quando não entendeu. */
(function(){
  'use strict';
  const PE = window.PlanoPE, D = window.PlanoDados, S = D.ctx.sala, esc = PE.esc, ST = PE.ST, hm = PE.hm, dec = PE.dec;
  const ABAS = [['inicio', 'Início'], ['planos', 'Planos'], ['profs', 'Salas dos professores'], ['estat', 'Estatísticas'], ['exemplos', 'Exemplos']];
  const SIT = { revisao: ['para revisar', 'at'], reaberto: ['formulário reaberto', 'ex'], liberado: ['liberado', 'ok'] };
  const FORM = { bio: 'Biologia', eco: 'Economia', ri: 'Relações Internacionais', dir: 'Direito', his: 'História', letras: 'Letras' }, TRAB = { integral: 'tempo integral', meio: 'meio período', nao: 'não trabalha' };
  const primeiro = function(n){ return String(n || '').trim().split(/\s+/)[0] || 'O aluno'; };
  const AUTO = 'liberação automática';

  // ── quem aparece na lista (aluno.plano_sala_lista), no formato que as telas leem ──
  function sub(a, horas){
    return [a.formacao ? (FORM[a.formacao] || 'outra formação') + (a.graduacao === 'cursando' ? ' (cursando)' : '') : '', a.nivel ? PE.NIVEIS[a.nivel] : '', horas ? hm(Math.round(horas * 60)) + ' por semana' : ''].filter(Boolean).join(' · ');
  }
  function gente(){
    return (S.lista || []).map(function(p){
      const a = Object.assign({ provas: [], cursos: [], livros: [], tecnicas: {}, falcon: {}, aquisicao: [] }, p.r, { nome: p.nome, foto: p.foto, horas: +(p.resumo || {}).horas || 0, fim: (p.resumo || {}).fim || null, manutencao: p.manutencao || {} });
      a.pedido = { status: p.situacao === 'rascunho' ? 'reaberto' : p.situacao, em: p.enviado_em, ate: p.liberar_em, reabertoEm: p.reaberto_em, liberadoEm: p.liberado_em, por: p.liberado_em ? p.liberado_por || AUTO : null };
      a.sub = sub(a, a.horas);
      return { k: p.id, a: a };
    });
  }
  const foto = function(a, px){ return '<span class="sl-foto"' + (px ? ' style="width:' + px + 'px;height:' + px + 'px;font-size:' + (px / 38).toFixed(2) + 'rem"' : '') + '>' + (a.foto ? '<img src="' + esc(a.foto) + '" alt="">' : esc(String(a.nome || '?').split(/\s+/).map(function(w){ return w[0]; }).slice(0, 2).join(''))) + '</span>'; };
  const prazo = function(p){ const f = p.ate ? PE.uteisEntre(PE.HOJE, p.ate) : 0; return { falta: f, quente: f <= 2 }; };
  const uteis = function(n){ return n === 1 ? '1 dia útil' : n + ' dias úteis'; };

  PE.TELAS.sala = function(el){
    const ab = ST.salaAba || 'inicio', di = S.diretora;
    let h = '<div class="sl-pagina">';
    if(ST.sala){
      el.innerHTML = h + (S.aberto === ST.sala ? detalhe(ST.sala) : '<a class="pe-link" data-acao="voltaSala">‹ ' + (S.exemplo(ST.sala) ? 'Todos os exemplos' : 'Todos os pedidos') + '</a><div class="pe-abrindo">' + esc(S.erro || 'Abrindo o pedido…') + '</div>') + '</div>';
      const cb = PE.$('#chatB'); if(cb) cb.scrollTop = cb.scrollHeight; return;
    }
    const hr = new Date().getHours(), saud = hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite';
    h += S.sou ? '' : '<div class="pe-aviso pe-sala-visita"><div><b>Você está na Sala da diretora pedagógica, ' + esc(di.nome) + '.</b> Superadmins e admins pedagógicos entram aqui. O que você ajustar, liberar ou reabrir vale de verdade e fica com o seu nome.</div></div>';
    h += '<header class="sl-topo"><div class="sl-ola"><span class="sl-foto">' + (di.foto ? '<img src="' + esc(di.foto) + '" alt="">' : esc(primeiro(di.nome)[0])) + '</span><div class="sl-topo-txt"><span class="s-label">Sala da diretora pedagógica</span><h1>' + (S.sou ? saud + ', <em>' + esc(primeiro(di.nome)) + '</em>' : esc(di.nome)) + '</h1>' +
      '<p class="sl-topo-sub">' + esc(di.cargo) + '. Aqui chegam os pedidos de plano, com tudo o que cada aluno preencheu, e daqui você visita as salas dos professores.</p></div></div>' +
      '<div class="sl-topo-acoes"><a class="btn-ghost pe-sm" href="' + PE.AGENDA + '" target="_blank" rel="noopener">Abrir a agenda de acompanhamento</a></div></header>';
    h += '<div class="seg" style="margin-bottom:1.6rem">' + ABAS.map(function(t){ return '<button class="seg-btn' + (ab === t[0] ? ' is-active' : '') + '" data-acao="salaAba" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
    h += ({ inicio: inicio, planos: planos, profs: profs, estat: estat, exemplos: exemplos })[ab]();
    el.innerHTML = h + '</div>';
  };
  // trocar de aba confere a lista de novo, sem esperar: o que estava na tela fica até a resposta chegar
  PE.ACOES.salaAba = function(b){ ST.salaAba = b.dataset.v; ST.sala = null; PE.render(); S.atualiza(); };
  PE.ACOES.abrePedido = function(b){ abre(b.dataset.v); };
  PE.ACOES.voltaSala = function(){ ST.sala = null; S.aberto = null; PE.render(); window.scrollTo(0, 0); S.atualiza(); };
  // abre (ou reabre) um pedido: o plano da pessoa entra no cálculo no lugar do anterior
  function abre(id, fica){
    if(!fica){ ST.sala = id; S.aberto = null; S.erro = ''; ST.salaAba = S.exemplo(id) ? 'exemplos' : 'planos'; ST.manNota = null; PE.render(); window.scrollTo(0, 0); }
    return S.abrir(id).then(function(r){
      if(ST.sala !== id) return false;
      S.conta = r.conta; S.versao = r.plano.versao; PE.abre(r); S.aberto = id; PE.render(); return true;
    }, function(e){
      console.warn('[sala]', e && e.message);
      if(ST.sala !== id) return false;
      if(fica) PE.toast('Não consegui recarregar o pedido. Confira a internet.');
      else { S.erro = e && e.code === 'P0002' ? 'Este pedido não está mais na lista.' : 'Não consegui abrir o pedido. Confira a internet e tente de novo.'; PE.render(); }
      return false;
    });
  }

  // ── Início: números, a fila do que vence e o que os alunos registraram ──
  function inicio(){
    const L = gente(), de = function(s){ return L.filter(function(x){ return x.a.pedido.status === s; }); };
    const rev = de('revisao'), reab = de('reaberto'), lib = de('liberado'), auto = lib.filter(function(x){ return x.a.pedido.por === AUTO; });
    const card = function(k, v, s, quente){ return '<div class="perf-summary-card' + (quente ? ' is-due' : '') + '"><span class="perf-summary-label">' + k + '</span><span class="perf-summary-value">' + v + '</span><span class="perf-summary-sub">' + s + '</span></div>'; };
    let h = '<section class="perf-summary sl-nums">' + card('Para revisar', rev.length, 'pedidos esperando você', rev.length > 0) + card('Formulário reaberto', reab.length, reab.length === 1 ? 'o aluno está corrigindo' : 'os alunos estão corrigindo') +
      card('Liberados', lib.length, auto.length ? auto.length + ' sozinho' + (auto.length > 1 ? 's' : '') + ', em 7 dias úteis' : 'nenhum sozinho') + card('Alunos com plano', L.length, 'que já pediram a revisão') + '</section>';
    // fila
    const fila = rev.concat(reab).map(function(x){
      const p = x.a.pedido, z = prazo(p);
      return '<li>' + foto(x.a, 34) + '<div class="sl-fila-txt"><strong>' + esc(x.a.nome) + '</strong><span>' + esc(x.a.sub) + '</span></div>' +
        (p.status === 'revisao' ? '<span class="sl-chip' + (z.quente ? ' is-quente' : '') + '">' + (z.falta > 0 ? 'até ' + PE.dataCurta(p.ate) : 'vence hoje') + '</span>' : '<span class="sl-chip">reaberto em ' + PE.dataCurta(p.reabertoEm || PE.HOJE) + '</span>') +
        '<button class="btn-ghost pe-sm" data-acao="abrePedido" data-v="' + x.k + '">Abrir</button></li>';
    });
    h += '<div class="sl-grade-3 sl-sec"><div class="sl-cartao"><div class="sl-cartao-h"><div class="perf-chart-title">Para revisar</div><span class="sl-nota">por prazo; libera sozinho em 7 dias úteis</span></div>' +
      (fila.length ? '<ul class="sl-fila">' + fila.join('') + '</ul>' : '<p class="sl-vazio">Nenhum pedido esperando.</p>') + '</div>';
    // o que os alunos registraram
    const regs = S.registros || [];
    h += '<div class="sl-cartao"><div class="sl-cartao-h"><div class="perf-chart-title">O que os alunos registraram</div><span class="sl-nota">"Registrar o dia", na Rotina</span></div>' +
      (regs.length ? '<ul class="sl-fila">' + regs.map(function(r){ return '<li><div class="sl-fila-txt"><strong>' + esc(primeiro(r.nome)) + ' · ' + PE.dataCurta(r.dia) + '</strong><span style="white-space:normal;font-family:var(--serif);font-style:italic;font-size:.86rem;color:var(--text-dim)">' + esc(r.obs) + '</span></div><button class="btn-ghost pe-sm" data-acao="abrePedido" data-v="' + r.plano + '">Ver</button></li>'; }).join('') + '</ul>' : '<p class="sl-vazio">Nada registrado ainda.</p>') + '</div></div>';
    h += '<p class="sl-nota" style="margin-top:2rem">O pedido que passa de 7 dias úteis se libera sozinho, de madrugada (feriados nacionais não contam), e o aluno recebe o aviso no sino e por e-mail. Todo aluno com plano tem o botão "Agendar acompanhamento com Andrea Marinho".</p>';
    return h;
  }
  // ── Planos: a lista de pedidos ──
  function planos(){
    const L = gente();
    return '<div class="sl-sec-h"><h2>Pedidos de plano</h2><p class="sl-nota">clique para ver tudo o que o aluno preencheu</p></div>' + (L.length ? '<div class="pe-tabwrap"><table class="pe-tab"><thead><tr><th>Aluno</th><th>Pedido em</th><th>Prazo</th><th>Situação</th><th>Plano</th><th>Fim do plano</th><th></th></tr></thead><tbody>' +
      L.map(function(x){
        const a = x.a, p = a.pedido, z = prazo(p), st = SIT[p.status] || SIT.revisao;
        return '<tr class="clic" data-acao="abrePedido" data-v="' + x.k + '"><td>' + esc(a.nome) + '<div class="pe-mini">' + esc(a.sub) + '</div></td><td>' + (p.em ? PE.dataCurta(p.em) : '—') + '</td>' +
          '<td>' + (p.status === 'revisao' ? '<span class="pe-prazo">' + (z.falta > 0 ? uteis(z.falta) + ' (até ' + PE.dataCurta(p.ate) + ')' : 'vence hoje') + '</span>' : '<span class="pe-mini">—</span>') + '</td>' +
          '<td><span class="pe-tag ' + st[1] + '">' + (p.status === 'liberado' && p.por === AUTO ? 'liberado sozinho' : st[0]) + '</span></td><td>' + esc(PE.FORM_PRAZO_TXT(a).replace('Com prazo definido: ', 'Prazo: ')) + (a.materias ? '<div class="pe-mini">só ' + esc(a.materias.join(', ')) + '</div>' : '') + '</td><td>' + (a.fim ? PE.mesAno(a.fim) : '—') + '</td><td><a class="pe-link" role="button" tabindex="0" data-acao="abrePedido" data-v="' + x.k + '">abrir</a></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="sl-cartao"><p class="sl-vazio">Nenhum pedido ainda. Quando um aluno pedir o plano, ele aparece aqui, com tudo o que preencheu.</p></div>');
  }
  // ── Exemplos: pessoas inventadas, cada uma com uma realidade, para mostrar o plano numa reunião (plano/exemplos.js) ──
  const appDe = function(k, txt, cls){ return '<a class="' + cls + '" href="index.html#/plano?exemplo=' + k + '" target="_blank" rel="noopener">' + esc(txt) + '</a>'; };
  function exemplos(){
    return '<div class="sl-sec-h"><h2>Planos de exemplo</h2><p class="sl-nota">pessoas inventadas, para mostrar o plano sem abrir o de um aluno</p></div>' +
      '<p class="sl-nota pe-exs-txt">A ficha é a que a diretora vê: o formulário ao pé da letra, o plano gerado, a conversa de ajuste e a liberação. "Ver no app" abre a plataforma numa aba nova com o plano daquela pessoa no Início, em Meu plano, na Rotina e no PDF. Pode mexer à vontade: nada fica gravado, ninguém recebe aviso, e os exemplos não entram na lista de pedidos nem nas estatísticas.</p>' +
      '<div class="pe-profs pe-exs">' + PE.EXEMPLOS.lista.map(function(x){
        return '<div class="sl-cartao pe-prof pe-exc"><div class="pe-prof-h">' + foto({ nome: x.nome }, 52) + '<div><b>' + esc(x.nome) + '</b><span class="pe-mini">' + esc(x.sub) + '</span></div></div>' +
          '<ul class="pe-exc-l">' + x.real.map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
          '<div class="pe-acts"><button class="btn-ghost pe-sm" data-acao="abrePedido" data-v="' + x.id + '">Abrir a ficha</button>' + appDe(x.k, 'Ver no app', 'btn-ghost pe-sm') + '</div></div>';
      }).join('') + '</div>';
  }
  // ── Salas dos professores: visita só de leitura (a mesma do Pedagógico › Sala dos professores) ──
  function profs(){
    const L = S.profs, G = gente();
    const tit = '<div class="sl-sec-h"><h2>Salas dos professores</h2><p class="sl-nota">visita só de leitura: você vê dúvidas, alunos e estatísticas, sem responder nem mudar nada</p></div>';
    if(!L) return tit + '<div class="pe-abrindo">' + esc(S.erroProfs || 'Carregando…') + '</div>';
    const sig = {}; (D.catalogo.materias || []).forEach(function(m){ sig[m.sig] = 1; });
    return tit + '<div class="pe-profs">' + L.filter(function(p){ return (p.materias || []).length || (p.modulos || []).length; }).map(function(p){
      const mats = (p.materias || []).map(function(m){ return PE.SIG[m] || m; }), daqui = mats.filter(function(m){ return sig[m]; });
      const alunos = G.filter(function(x){ return daqui.some(function(m){ return x.a.falcon[m]; }); }).length;
      const nomes = mats.map(function(m){ return (PE.NOME[m] || m).split(' · ')[0]; }).concat(p.modulos || []);
      const duv = p.esperando ? p.esperando + (p.esperando === 1 ? ' dúvida esperando' : ' dúvidas esperando') + (p.atrasadas ? ', ' + p.atrasadas + ' fora do prazo' : '') + '.' : '';
      return '<div class="sl-cartao pe-prof"><div class="pe-prof-h">' + foto({ nome: p.nome, foto: p.foto }, 52) + '<div><b>' + esc(p.nome) + '</b><span class="pe-mini">' + esc(nomes.join(', ')) + '</span></div></div>' +
        '<p class="sl-nota" style="margin:.8rem 0 1rem">' + (daqui.length && G.length ? (alunos === 1 ? '1 aluno com plano tem ' : alunos + ' alunos com plano têm ') + (daqui.length > 1 ? 'essas matérias' : 'essa matéria') + ' na Falcon. ' : '') + esc(duv) + '</p>' +
        (S.visita ? '<button class="btn-ghost pe-sm" data-acao="visitaSala" data-v="' + esc(p.id) + '">Visitar a sala</button>' : '') + '</div>';
    }).join('') + '</div>' + (S.visita ? '' : '<p class="sl-nota" style="margin-top:1.4rem">A visita às salas é só para superadmins.</p>');
  }
  PE.ACOES.visitaSala = function(b){ S.visitar(b.dataset.v); };
  // ── Estatísticas: o que os alunos escolhem ──
  function estat(){
    const L = gente().map(function(x){ return x.a; });
    let h = '<div class="sl-sec-h"><h2>Estatísticas</h2><p class="sl-nota">todos os planos pedidos' + (L.length ? ': ' + L.length : '') + '</p></div>';
    if(!L.length) return h + '<div class="sl-cartao"><p class="sl-vazio">Os números aparecem com o primeiro pedido de plano.</p></div>';
    const cont = function(f){ const c = {}; L.forEach(function(a){ f(a).forEach(function(x){ c[x] = (c[x] || 0) + 1; }); }); return Object.keys(c).map(function(x){ return [x, c[x]]; }).sort(function(p, q){ return q[1] - p[1]; }); };
    const barras = function(t, sb, lista){ const mx = Math.max.apply(null, lista.map(function(x){ return x[1]; }).concat([1])); return '<div class="sl-cartao"><div class="sl-cartao-h"><div class="perf-chart-title">' + t + '</div><span class="sl-nota">' + sb + '</span></div>' +
      (lista.length ? '<ul class="pe-barras">' + lista.slice(0, 8).map(function(x){ return '<li><span class="pe-grow">' + esc(x[0]) + '</span><i><em style="width:' + Math.round(x[1] / mx * 100) + '%"></em></i><b>' + x[1] + '</b></li>'; }).join('') + '</ul>' : '<p class="sl-vazio">Nada ainda.</p>') + '</div>'; };
    const T = D.TECNICAS.lista, nomeT = function(id){ const t = T.find(function(x){ return x.id === id; }); return t ? t.nome : id; };
    const cursoN = function(c){ const r = c.ref ? PE.ADM.cursos.find(function(x){ return x.id === c.ref; }) : null; return r ? r.empresa + (r.tipo === 'combo' ? '' : ' · ' + r.curso) : c.livre; };
    const livroN = function(l){ const o = l.id ? PE.livroDe(l.id) : null; return o ? o.t : l.livre ? l.livre + ' (etiqueta)' : null; };
    const limpa = function(l){ return Array.from(new Set(l.filter(Boolean))); }, horas = L.filter(function(a){ return a.horas > 0; });
    h += '<section class="perf-summary sl-nums">' + [
      ['Horas por semana', horas.length ? hm(Math.round(horas.reduce(function(t, a){ return t + a.horas; }, 0) / horas.length * 60)) : '—', 'média do que pintaram'],
      ['Fizeram o teste de ritmo', L.filter(function(a){ return a.teste; }).length + ' de ' + L.length, 'os outros usam o ritmo médio'],
      ['Com prazo definido', L.filter(function(a){ return PE.FORM_MODO(a) === 'prazo'; }).length + ' de ' + L.length, 'o resto, sob medida'],
      ['Só algumas matérias', L.filter(function(a){ return a.materias; }).length + ' de ' + L.length, 'planos de uma parte do edital'],
      ['Já fizeram a prova', L.filter(function(a){ return PE.fezProva(a); }).length + ' de ' + L.length, L.filter(function(a){ return PE.temDiag(a); }).length + ' começam pelo diagnóstico'],
      ['Já vinham estudando', L.filter(function(a){ return a.ponto === 'meio' || a.ponto === 'volta'; }).length + ' de ' + L.length, 'o plano segue de onde estavam'],
      ['Em ciclos', L.filter(function(a){ return a.modo === 'ciclos'; }).length + ' de ' + L.length, 'o resto, integrado']
    ].map(function(c){ return '<div class="perf-summary-card"><span class="perf-summary-label">' + c[0] + '</span><span class="perf-summary-value">' + c[1] + '</span><span class="perf-summary-sub">' + c[2] + '</span></div>'; }).join('') + '</section>';
    h += '<div class="sl-grade-2 sl-sec">' + barras('Técnicas escolhidas', 'quantos alunos usam', cont(function(a){ return Object.keys(a.tecnicas || {}).filter(function(x){ return a.tecnicas[x]; }).map(nomeT); })) +
      barras('Flashcards', 'onde', cont(function(a){ return [a.flash === 'nao' ? 'não usa' : PE.NOME_FLASH[a.flash || 'falcon']]; })) + '</div>';
    h += '<div class="sl-grade-2 sl-sec">' + barras('Cursos de fora', 'a concorrência', cont(function(a){ return limpa((a.cursos || []).map(cursoN)); })) +
      barras('Livros mais lidos', 'da bibliografia e etiquetas', cont(function(a){ return limpa((a.livros || []).map(livroN)); })) + '</div>';
    const R = PE.FORM_ROT;
    h += '<div class="sl-grade-2 sl-sec">' + barras('Como conseguem os livros', 'quantos alunos', cont(function(a){ return (a.aquisicao || []).map(function(k){ return R.aquisicao[k] || k; }); })) +
      barras('Questões durante a preparação', 'o que responderam', cont(function(a){ return a.questoesPrep ? [R.questoesPrep[a.questoesPrep]] : []; })) + '</div>';
    h += '<div class="sl-grade-2 sl-sec">' + barras('Idioma adicional', 'o que escolheram', cont(function(a){ return a.idiomaProva ? [R.idiomaProva[a.idiomaProva] || a.idiomaProva] : []; })) +
      barras('Matérias em manutenção', 'ligadas na Sala', cont(function(a){ return Object.keys(a.manutencao || {}).filter(function(s){ return a.manutencao[s]; }).map(function(s){ return PE.NOME[s].split(' · ')[0]; }); })) + '</div>';
    return h;
  }

  // ── a ficha do pedido: tudo o que o aluno preencheu, ao pé da letra, e o plano ──
  const passo = function(n, t, corpo){ return '<section class="pe-vb"><div class="pe-vb-h"><span class="pe-vb-n">' + n + '</span><h3>' + t + '</h3></div>' + corpo + '</section>'; };
  const dl = function(pares){ return '<dl class="pe-resumo">' + pares.filter(Boolean).map(function(x){ return '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('') + '</dl>'; };
  function provaHtml(p){
    const m = PE.MODOS_NOTA.find(function(x){ return x.k === p.modo; }) || PE.MODOS_NOTA[0], r = PE.calcProva(p), R = PE.PROVA[p.ano] || {};
    let h = '<div class="pe-prova"><div class="pe-prova-h"><b>CACD ' + p.ano + '</b><span class="pe-mini">' + esc(R.banca || '') + ' · digitado como "' + esc(m.rot) + '"</span></div>';
    if(m.mat){
      const col = p.modo === 'mat_ce' ? ['Certos', 'Erros'] : p.modo === 'mat_pontos' ? ['Pontos'] : ['%'];
      h += '<div class="pe-tabwrap"><table class="pe-tab pe-tab-notas"><thead><tr><th>Matéria</th><th class="n">Itens</th>' + col.map(function(c){ return '<th class="n">' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
        PE.MATS_PROVA.filter(function(s){ return PE.itensProva(p.ano, s); }).map(function(s){ const l = (p.linhas || {})[s] || {}; return '<tr><td>' + esc(PE.NOME[s] || s) + '</td><td class="n dim">' + PE.itensProva(p.ano, s) + '</td><td class="n">' + esc(l.a == null || l.a === '' ? '—' : String(l.a)) + '</td>' + (col.length > 1 ? '<td class="n">' + esc(l.b == null || l.b === '' ? '—' : String(l.b)) + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>';
    } else h += '<p class="pe-mini" style="margin:0">O aluno digitou: <b>' + esc(String(p.total)) + (p.modo === 'pct' ? '%' : ' pontos') + '</b></p>';
    if(r && !r.vazio && !r.erro) h += '<div class="pe-prova-r"><span>Total: <b>' + (r.pontos != null ? dec(r.pontos, 2) + ' de ' + R.max + ' pontos' : '') + '</b></span><span>' + dec(r.pct, 1) + '%</span></div>';
    return h + '</div>';
  }
  function gradeMini(g, cor, a){
    let i0 = PE.SLOTS, i1 = 0; g.forEach(function(gr){ const f = gr.search(/[^.]/); if(f < 0) return; i0 = Math.min(i0, f); i1 = Math.max(i1, gr.replace(/\.+$/, '').length); });
    if(i1 <= i0) return '<p class="pe-mini">Não pintou.</p>';
    const ordem = a ? PE.ordemSemana(a) : [1, 2, 3, 4, 5, 6, 0];
    return '<div class="pe-foto" style="max-width:520px"><span></span>' + ordem.map(function(d){ return '<span class="hd">' + PE.DIAS[d].slice(0, 3) + '</span>'; }).join('') +
      Array.from({ length: i1 - i0 }, function(_, k){ const i = i0 + k; return '<span class="hr">' + (i % 2 ? '' : PE.hora(i)) + '</span>' + ordem.map(function(d){ const c = g[d][i]; return cor ? '<i' + (c !== '.' ? ' style="background:' + (PE.corHoje(c, a) || 'var(--accent)') + '"' : '') + '></i>' : '<i class="' + (c === 'e' || c === 'r' ? 'e' : c === 'w' ? 'w' : '') + '"></i>'; }).join(''); }).join('') + '</div>';
  }
  // os ajustes que o motor faz quando o prazo é curto, na ordem; nomes e explicações só para a equipe (o aluno não vê)
  const AJUSTES = [
    ['brainstorm', 'discursivas só no brainstorm', 'A pessoa lista argumentos e exemplos de cada discursiva; o texto inteiro fica para outra temporada.'],
    ['ult10', 'itens das últimas 10 provas', 'Entram os itens de 2016 a 2026; os mais antigos ficam para outra temporada.'],
    ['extra', 'sem as unidades extras', 'Entram só as unidades pétreas.'],
    ['ult5', 'itens das últimas 5 provas', 'Entram os itens de 2022 a 2026.'],
    ['sobrevoo', 'leitura mais rápida que o ritmo da pessoa', 'O texto inteiro continua no plano, com menos tempo por unidade do que a pessoa leva hoje.']
  ];
  const ajustesDe = function(mt){ return AJUSTES.filter(function(c){ return c[0] === 'sobrevoo' ? mt.sobrevoo : (mt.cortes || []).indexOf(c[0]) >= 0; }); };
  const parH = function(r){ return r.par + ' parágrafos por hora'; };
  const todasMats = function(a){ return PE.matsDoPlano ? PE.matsDoPlano(a) : a.materias || PE.MATS; };
  function planoHtml(a, curto){
    const P = PE.P, mt = P && P.meta, md = PE.FORM_MODO(a), ms = a.materias, d = a.duracao || {};
    const todas = todasMats(a), cont = PE.MATS.filter(function(s){ return todas.indexOf(s) >= 0; });
    const com = cont.filter(function(s){ return a.falcon[s]; }), sem = cont.filter(function(s){ return !a.falcon[s]; });
    const linhas = [['Tipo de plano', esc(PE.FORM_PRAZO_TXT(a)) + (md === 'prazo' && d.desde ? ' <span class="pe-mini">(conta a partir de ' + PE.dataCurta(d.desde) + ', quando a pessoa mudou)</span>' : '')], ['Matérias', ms ? esc(ms.join(', ')) + ' <span class="pe-tag ex">só algumas</span>' : 'todas as do CACD'],
      ['Com a Falcon', com.length ? esc(com.join(', ')) + ' <span class="pe-mini">· unidade por unidade</span>' : '<span class="pe-mute">nenhuma</span>'],
      ['Sem a Falcon', sem.length ? esc(sem.join(', ')) + ' <span class="pe-mini">· pela estrutura da Falcon até os capítulos, no material escolhido</span>' : '<span class="pe-mute">nenhuma</span>']];
    if(curto) return dl(linhas);
    if(md === 'prazo' && mt && mt.modo !== 'medida'){
      const aj = ajustesDe(mt), rp = mt.ritmoProprio || a.ritmo, rt = mt.ritmo || a.ritmo;
      linhas.push(['Fim do plano', PE.dataCurta(P.fim) + (mt.fimAlvo ? ' <span class="pe-mini">(prazo: ' + PE.dataCurta(mt.fimAlvo) + ')</span>' : '')]);
      linhas.push(['Ritmo de leitura', rt.par > rp.par ? 'no plano, ' + parH(rt) + '; o da pessoa, ' + parH(rp) : 'o da pessoa: ' + parH(rp)]);
      linhas.push(['Ajustes do prazo', aj.length ? '<ol class="pe-ajustes">' + aj.map(function(c){ return '<li><b>' + esc(c[1]) + '</b><span class="pe-mini">' + esc(c[2]) + '</span></li>'; }).join('') + '</ol>' : 'nenhum: com as horas da pessoa, o plano completo cabe no prazo']);
      const vezes = rp.par ? rt.par / rp.par : 1;
      if(mt.sobrevoo) linhas.push(['Para conversar', (vezes >= 2 ? 'o prazo pede cerca de ' + Math.round(vezes) + ' vezes o ritmo da pessoa: vale ligar para combinar ' : 'vale combinar com a pessoa ') + 'mais horas na semana ou uma data mais longe, para cada ' + (com.length ? 'unidade' : 'capítulo') + ' ter mais tempo']);
    } else linhas.push(['Ritmo de leitura', 'o da pessoa: ' + parH(PE.ritmoProprio ? PE.ritmoProprio(a) : a.ritmo) + (a.teste ? ' (teste de ritmo)' : ' (médio, sem o teste)')], ['Fim do plano', PE.dataCurta(P.fim)]);
    return dl(linhas);
  }
  // ── v7 (R7-13): as mudanças de plano da pessoa: quando, o que mudou e o fim antes e depois ──
  function mudancasHtml(a){
    const L = PE.mudancas ? PE.mudancas(a) : [];
    return '<div class="sl-sec-h sl-sec"><h2>Mudanças de plano</h2><p class="sl-nota">valem do dia em diante</p></div>' +
      (L.length ? '<div class="pe-tabwrap"><table class="pe-tab pe-mud"><thead><tr><th>Data</th><th>O que mudou</th><th>Fim antes</th><th>Fim depois</th></tr></thead><tbody>' +
        L.map(function(m){ return '<tr><td>' + PE.dataCurta(m.em) + '</td><td><b>' + esc(m.titulo) + '</b>' + (m.txt ? '<span class="pe-mini">' + esc(m.txt) + '</span>' : '') + '</td><td>' + (m.fimAntes ? PE.dataCurta(m.fimAntes) : '—') + '</td><td>' + (m.fimDepois ? PE.dataCurta(m.fimDepois) : '—') + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : '<div class="sl-cartao"><p class="pe-mini" style="margin:0">Nenhuma até agora. Quando ' + esc(primeiro(a.nome)) + ' mudar o tipo de plano, o prazo, o ritmo, os ciclos ou a semana, a mudança aparece aqui e no Cronograma da pessoa.</p></div>');
  }
  function verbatim(a){
    const ROT = PE.FORM_ROT, ab = a.abertos || {}, rot = function(campo, v){ return v == null || v === '' ? '<span class="pe-mute">não respondeu</span>' : esc(ROT[campo][v] || v); };
    // o campo aberto de cada passo, como o aluno escreveu
    const aberto = function(id){ return ab[id] ? '<div class="pe-vb-ab"><span class="pe-rot">' + esc(PE.ABERTOS.rotulo(id)) + '</span><div class="pe-vb-txt">' + esc(ab[id]).replace(/\n/g, '<br>') + '</div></div>' : ''; };
    const dia = function(k){ return k ? PE.SEMANA[PE.M.D(k).getDay()] + ', ' + PE.dataCurta(k) : '<span class="pe-mute">não respondeu</span>'; };
    let h = '';
    // v6: o passo 1 é "O seu plano" (modo, prazo, matérias e profundidade); a ficha numera os passos pela ordem do formulário
    const num = function(id){ return String(Math.max(0, PE.FORM_IDS.indexOf(id)) + 1).padStart(2, '0'); };
    const tit = function(id){ const x = PE.FORM_TITULOS.find(function(t){ return t.id === id; }); return x ? x.titulo : id; };
    h += passo(num('plano'), esc(tit('plano')), planoHtml(a, true) + aberto('plano'));
    // anotação da reunião (graduado ou graduando): a diretora vê junto do texto
    h += passo(num('texto'), esc(tit('texto')), dl([['Formação', a.formacao ? esc((FORM[a.formacao] || 'outra') + (a.graduacao ? ', ' + PE.GRADUACAO[a.graduacao] : '')) : '<span class="pe-mute">não respondeu</span>'], a.trabalho ? ['Trabalho', esc(TRAB[a.trabalho] || a.trabalho)] : null, PE.familiaTxt(a) ? ['Família', PE.familiaTxt(a)] : null, a.metaAnos ? ['Quer passar em', dec(a.metaAnos, a.metaAnos % 1 ? 1 : 0) + (a.metaAnos === 1 ? ' ano' : ' anos')] : null]) + (a.apresentacao ? '<p class="pe-vb-txt">' + esc(a.apresentacao).replace(/\n/g, '<br>') + '</p>' : '<p class="pe-mini">Não escreveu o texto.</p>') + (a._auto ? '<p class="pe-mini">O aluno usou "Preencher o formulário automaticamente" e revisou antes de mandar.</p>' : '') + aberto('texto'));
    h += passo(num('historia'), esc(tit('historia')), '<p class="pe-mini" style="margin:0 0 .8rem">' + esc(PE.NIVEIS[a.nivel] || 'Não respondeu') + (a.estudaDesde ? ' · estuda desde ' + esc(PE.GUIA.desdeTxt(a)) : '') + '</p>' + (a.ponto ? dl([['No edital', esc(PE.PONTO[a.ponto]) + (a.ponto === 'volta' ? PE.jaVisto(a) ? ': relê só o que o diagnóstico mostrar que não ficou' : ': estuda tudo de novo' : '')]].concat(a.ponto === 'meio' ? PE.jaLinhas(a).map(function(x){ return [esc(x[0]), esc(x[1])]; }) : [])) : '') + (a.nivel === 'nunca' ? '' : (a.provas || []).map(provaHtml).join('') || '<p class="pe-mini">Sem notas.</p>') + aberto('historia'));
    h += passo(num('semana'), esc(tit('semana')), dl([['Quando vai começar', dia(a.inicio)], ['A semana começa', esc(PE.SEMANA[PE.semIni(a)])], ['Rende mais', rot('periodo', a.periodo)]]) +
      gradeMini(a.grade, false, a) + '<p class="pe-mini" style="margin:.6rem 0 0">' + hm(PE.horasSemana(a) * 60) + ' de estudo por semana: ' + PE.ordemSemana(a).map(function(d){ const g = a.grade[d]; return PE.gradeMin(g) ? PE.DIAS[d] + ' ' + hm(PE.gradeMin(g)) : null; }).filter(Boolean).join(', ') + '. Cinza: trabalho e compromisso.</p>' + aberto('semana'));
    const hj = a.hoje;
    h += passo(num('hoje'), esc(tit('hoje')), (hj && hj.grade.some(function(g){ return /[^.]/.test(g); }) ? gradeMini(hj.grade, true, a) : '<p class="pe-mini">Não pintou a semana de hoje (é opcional).</p>') +
      dl([['Faz questões durante a preparação?', rot('questoesPrep', a.questoesPrep)]]) + aberto('hoje'));
    const fm = a.feriadosModo;
    h += passo(num('datas'), esc(tit('datas')), ((a.datas || []).length ? '<ul class="pe-lista">' + a.datas.map(function(d){ return '<li><span class="sg">' + PE.dataCurta(d.de) + '</span><span class="pe-grow">' + esc(d.nome) + (d.ate !== d.de ? ' (até ' + PE.dataCurta(d.ate) + ')' : '') + (d.anual ? ' · todo ano' : '') + '</span></li>'; }).join('') + '</ul>' : '<p class="pe-mini">Nenhuma data.</p>') +
      dl([['Estuda nos feriados nacionais?', rot('feriadosModo', fm)], fm === 'alguns' ? ['Feriados em que estuda', (a.feriadosEstuda || []).length ? esc(a.feriadosEstuda.join(', ')) : 'nenhum marcado'] : null]) + aberto('datas'));
    const refC = function(c){ return c.ref ? PE.ADM.cursos.find(function(x){ return x.id === c.ref; }) : null; };
    const cursos = (a.cursos || []).map(function(c){
      const r = refC(c), usa = c.mats || (r ? r.mats : []);
      return '<li>' + (c.capa ? '<span class="pe-meu-capa tem" style="background-image:url(' + PE.cssUrl(c.capa) + ')" role="img" aria-label="Capa do curso"></span>' : '') + '<span class="pe-grow">' + esc(r ? r.empresa + ' · ' + r.curso : c.livre) + (r ? '' : ' <span class="pe-tag ex">fora da lista</span>') + (c.nome ? ' <span class="pe-mini">· no plano dele: "' + esc(c.nome) + '"</span>' : '') +
        (c.link ? '<span class="pe-mini" style="display:block">atalho do aluno: ' + esc(c.link) + '</span>' : '') + (c.capa ? '<span class="pe-mini" style="display:block">com a capa que o aluno pôs</span>' : '') + '</span>' +
        '<span class="m">' + esc(usa.join(', ')) + (r && c.mats && c.mats.length < r.mats.length ? ' <span class="pe-mini">(de ' + r.mats.length + ')</span>' : '') + '</span></li>';
    }).join('');
    const livros = (a.livros || []).map(function(l){ const o = l.id ? PE.livroDe(l.id) : null; return '<li>' + (o ? PE.capaLivro(o, 26) : '<span class="pe-capa pe-capa-vazia" style="width:26px;height:38px"></span>') + '<span class="pe-grow">' + esc(o ? o.t : l.livre) + (o ? ' <span class="pe-mini">· ' + esc(o.a || '') + '</span>' : ' <span class="pe-tag ex">etiqueta</span>') + '</span><span class="pe-mini">' + esc((o ? o.m : l.mats || []).join(', ')) + '</span></li>'; }).join('');
    h += passo(num('materiais'), esc(tit('materiais')), dl([['Falcon', PE.MATS.filter(function(s){ return a.falcon[s]; }).join(', ') || 'nenhuma matéria'], ['Banco de questões', a.banco ? 'sim' : 'não'],
      ['Como consegue os livros', (a.aquisicao || []).length ? esc(a.aquisicao.map(function(k){ return ROT.aquisicao[k] || k; }).join('; ')) : '<span class="pe-mute">não respondeu</span>'], ['Para o resto', esc(a.material || '')]]) +
      (cursos ? '<span class="pe-rot" style="display:block;margin-top:.9rem">Cursos de fora</span><ul class="pe-lista">' + cursos + '</ul>' : '') + (livros ? '<span class="pe-rot" style="display:block;margin-top:.9rem">Livros</span><ul class="pe-livros">' + livros + '</ul>' : '') + aberto('materiais'));
    const tecs = Object.keys(a.tecnicas || {}).filter(function(x){ return a.tecnicas[x]; }).map(function(id){ const t = D.TECNICAS.lista.find(function(x){ return x.id === id; }); return t ? t.nome : id; });
    const cic = a.modo !== 'ciclos' ? null : a.ciclosModo === 'meus' ? ['Os ciclos dele', '<ol class="pe-vb-ciclos">' + (a.ciclosMeus || []).map(function(c){ return '<li><b>' + esc(c.nome) + '</b>: ' + esc(c.mats.join(', ') || 'sem matéria') + '</li>'; }).join('') + '</ol>'] : ['Ciclos', esc(ROT.ciclosModo.ubique)];
    const durC = a.modo === 'ciclos' && PE.cicloDurInfo && PE.P ? PE.cicloDurInfo(a, PE.P) : [];
    const durR = durC.length ? ['Duração dos ciclos', '<ol class="pe-vb-ciclos">' + durC.map(function(x){ const d = (a.cicloDur || {})[x.n]; return '<li>' + esc(x.nome) + ': ' + (x.escolhida && d ? '<b>' + d.n + ' ' + (d.n === 1 ? { semanas: 'semana', meses: 'mês' }[d.u] : d.u) + '</b> <span class="pe-mini">(escolha da pessoa' + (x.natural ? '; a do plano seria cerca de ' + PE.meses(x.natural) : '') + (x.apertada ? '; o ciclo precisa de pelo menos ' + PE.meses(x.dias) + ', e o plano usa esse tempo' : '') + ')</span>' : 'a do plano <span class="pe-mini">(cerca de ' + PE.meses(x.natural || x.dias) + ')</span>') + '</li>'; }).join('') + '</ol>'] : null;
    h += passo(num('jeito'), esc(tit('jeito')), dl([['Jeito', a.modo === 'ciclos' ? 'Em ciclos' : 'Integrado'], cic, durR,
      ['Flashcards', a.flash === 'nao' ? 'Não uso' : esc(PE.NOME_FLASH[a.flash]) + (a.flash !== 'falcon' ? ', ' + a.cartoes + ' cartões por dia, ' + a.segCarta + ' s cada' : '')],
      a.flash === 'nao' ? null : ['Quando a revisão por flashcards acontece', rot('flashQuando', a.flashQuando || 'auto')],
      ['Discursivas', (a.discModo || 'brainstorm') === 'redigir' ? 'Brainstorm e texto inteiro' : 'Só o brainstorm agora'], ['Correção profissional', rot('correcao', a.correcao)], ['Questões antes de ler', a.qAntes ? 'Quero o lembrete' : 'Sem lembrete'],
      ['Técnicas', tecs.length ? esc(tecs.join(', ')) + (a.nivel === 'nunca' && !a._tecEscolheu ? ' <span class="pe-mini">(escolhidas pela plataforma)</span>' : '') : 'nenhuma']]) + aberto('jeito'));
    const P = PE.P, t = a.teste, vs = t ? t.videoSeg || 0 : 0;
    h += passo(num('ritmo'), esc(tit('ritmo')), (t ? dl([['Sessão', Math.round(t.seg / 60) + ' min' + (vs ? ' (estudo de ' + Math.round((t.seg - vs) / 60) + ' min + aula de ' + Math.round(vs / 60) + ' min)' : '')], ['Leitura', (t.par || 10) + ' parágrafos; ' + (PE.ritmoProprio ? PE.ritmoProprio(a) : a.ritmo).par + ' por hora (a aula não entra nesta conta)'], ['Itens', t.acertos + ' de 10 certos; ' + (PE.ritmoProprio ? PE.ritmoProprio(a) : a.ritmo).item + ' s por item']])
      : dl([['Teste de ritmo', 'pulou; o plano usa o ritmo médio: ' + (PE.RITMO_MEDIO || { par: 15 }).par + ' parágrafos por hora']])) + aberto('ritmo'));
    const r = a.redacao;
    let red = '';
    if(!r) red = '<p class="pe-mini">Não fez os exercícios.</p>';
    else red = PE.redExercicios(a).map(function(e){ const tx = (r.textos || {})[e.k], nota = PE.redNota(a, e.k), nv = nota && nota.nv ? PE.nivelTag(nota.nv.nivel, nota.nv.cefr) : '';
      return '<div class="pe-vb-red"><div class="pe-red-cab">' + (PE.BANDEIRA[e.band] || '') + '<div><b>' + e.n + ' · ' + esc(e.t) + '</b><span class="pe-mini" style="display:block">' + (tx ? PE.contaPal(tx) + ' palavras' : 'sem texto') + (nota ? ' · nota ' + dec(nota.total, 1) + ' de ' + nota.max : '') + '</span></div>' + nv + '</div>' + (tx ? '<div class="pe-vb-txt">' + esc(tx).replace(/\n/g, '<br>') + '</div>' : '') +
        (nota ? '<details class="pe-vb-cor"><summary>Ver a correção</summary>' + PE.redNotaHtml(e, nota) + '</details>' : '') + '</div>'; }).join('');
    const nivel = function(s){ const v = PE.FORM_NIVEL(a, s), d = (a.niveis || {})[s]; return PE.nivelTag(v.nivel, v.fonte === 'teste' && r && r.cefr ? r.cefr[s] : '') + ' <span class="pe-mini">(' + (v.fonte === 'teste' ? 'exercício' + (d && d !== v.nivel ? '; marcou ' + esc(PE.NIVEL_IDIOMA[d] || d) : '') : v.fonte === 'declarado' ? 'marcou no formulário' : 'não respondeu: padrão') + ')</span>'; };
    red = dl([['Idioma adicional', rot('idiomaProva', a.idiomaProva)], a.idiomaProva === 'nsei' ? ['Estratégia', r && r.estrategia ? esc(PE.ESTRAT_IDIOMA[r.estrategia]) : '<span class="pe-mute">não escolheu</span>'] : null,
      ['Português', nivel('LP')], ['Inglês', nivel('ING')]].concat(PE.idiomas2(a).map(function(s){ return [PE.NOME[s], nivel(s)]; }))) + red;
    h += passo(num('redacao'), esc(tit('redacao')), red + aberto('redacao'));
    h += passo(num('pedido'), esc(tit('pedido')), aberto('pedido') || '<p class="pe-mini">Não escreveu nada a mais.</p>');
    return h;
  }

  function detalhe(k){
    const a = PE.A(), P = PE.P, p = a.pedido, ex = S.exemplo(k), chat = S.chat[k] = S.chat[k] || [{ ia: 1, t: 'Este é o plano de ' + esc(primeiro(a.nome)) + '. ' + esc(resumoIA(a, P)) + ' O que você quer mudar?' }];
    let h = '<div style="margin-bottom:1rem"><a class="pe-link" role="button" tabindex="0" data-acao="voltaSala">‹ ' + (ex ? 'Todos os exemplos' : 'Todos os pedidos') + '</a></div>';
    if(ex) h += '<div class="pe-aviso pe-sala-visita"><div><b>Plano de exemplo.</b> ' + esc(primeiro(a.nome)) + ' é uma pessoa inventada: o que você ajustar, liberar ou reabrir aqui fica só na tela e some ao recarregar. Ninguém recebe aviso.</div>' + appDe(k.replace('exemplo:', ''), 'Ver no app', 'btn-ghost pe-sm') + '</div>';
    h += '<header class="sl-topo"><div class="sl-topo-txt"><span class="s-label">Pedido de ' + PE.dataCurta(p.em) + '</span><h1>' + esc(a.nome) + '</h1><p class="sl-topo-sub">' + esc(sub(a, PE.horasSemana(a))) + '</p></div>' +
      '<div class="sl-topo-acoes">' + (p.status === 'reaberto' ? '<span class="pe-tag ex">formulário reaberto</span>' : '<button class="btn-ghost pe-sm" data-acao="reabrir">Reabrir o formulário</button>') + '<button class="btn-ghost pe-sm" data-acao="comoAluno">Ver como o aluno vê</button><button class="btn-ghost pe-sm" data-acao="pdf">Prévia do PDF</button></div></header>';
    h += p.status === 'revisao' ? '<div class="pe-aviso at"><div><b>Liberação automática em ' + PE.dataCurta(p.ate) + '</b> (' + uteis(PE.uteisEntre(PE.HOJE, p.ate)) + '), se ninguém liberar antes. O aluno já vê o plano.</div></div>'
      : p.status === 'reaberto' ? '<div class="pe-aviso"><div><b>Formulário reaberto em ' + PE.dataCurta(p.reabertoEm) + '.</b> O aluno recebeu o formulário já preenchido, com a nota: "' + esc(p.notaReab) + '". Quando mandar de novo, o pedido volta para cá com prazo novo.</div></div>'
      : '<div class="pe-aviso"><div><b>Liberado em ' + PE.dataCurta(p.liberadoEm) + '</b> ' + (p.por === AUTO ? 'automaticamente.' : 'por ' + esc(p.por) + '.') + ' Ajustes feitos aqui continuam valendo e o aluno recebe uma nota.</div></div>';
    h += '<div class="pe-sala"><div>';
    h += '<div class="sl-sec-h" style="margin-top:0"><h2>O que o aluno preencheu</h2><p class="sl-nota">ao pé da letra, na ordem do formulário</p></div>' + verbatim(a);
    h += '<div class="sl-sec-h sl-sec"><h2>O plano gerado</h2><p class="sl-nota">fim: ' + PE.mesAno(P.fim) + '</p></div><div class="sl-cartao"><ul class="pe-lista" style="margin-top:0">' +
      P.fases.map(function(f){ return '<li><span class="sg">' + PE.dataCurta(f.ini) + '</span><span class="pe-grow">' + esc(f.nome) + (f.tipo === 'estudo' ? ' · ' + f.mats.join(', ') : '') + '</span><span class="m">' + PE.semanas(PE.difDias(f.ini, f.fim) / 7) + '</span></li>'; }).join('') + '</ul>';
    const at = PE.faseDe(P, PE.HOJE), sem = P.semanas.find(function(s){ return at && s.ciclo === at.ciclo; }) || P.semanas[0];
    h += (sem ? '<div class="pe-rot" style="margin-top:1.2rem">Peso das matérias na semana do ciclo atual</div><ul class="pe-lista" style="margin-top:0">' +
      sem.mats.map(function(m){ return '<li><span class="sg" style="color:' + PE.COR[m.sig] + '">' + m.sig + '</span><span class="pe-grow">' + dec(m.peso) + (m.por.length ? ' <span class="pe-mini">· ' + esc(m.por.join('; ')) + '</span>' : '') + '</span></li>'; }).join('') + '</ul>' : '') + '</div>';
    // v7: o tipo de plano (a conta técnica), as temporadas que existem (as terminadas e a atual, sem prévia) e as mudanças
    const temps = PE.temporadas(a, P).filter(function(t){ return t.tipo !== 'previa'; });
    h += '<div class="sl-sec-h sl-sec"><h2>O tipo de plano e as temporadas</h2><p class="sl-nota">a conta do prazo fica com a equipe</p></div><div class="sl-cartao">' + planoHtml(a, false) +
      (temps.length ? '<div class="pe-rot" style="margin-top:1.2rem">Temporadas</div><ul class="pe-lista pe-temps-sala" style="margin-top:0">' + temps.map(function(t){
        const atual = t.tipo === 'plano', r = t.resumo;
        return '<li><span class="sg">T' + t.n + '</span><span class="pe-grow">' + esc(t.nome) + (t.rotulo ? ' · <b>' + esc(t.rotulo) + '</b>' : '') + ' <span class="pe-tag' + (atual ? ' ok' : '') + '">' + (atual ? 'atual' : 'terminada') + '</span>' +
          '<span class="pe-mini" style="display:block">' + PE.dataCurta(t.ini) + ' a ' + PE.dataCurta(t.fim) + (r && typeof r === 'object' ? ' · ' + [r.unidades ? r.unidades + ' unidades' : '', r.capitulos ? r.capitulos + ' capítulos' : '', r.itens ? r.itens + ' itens' : ''].filter(Boolean).join(', ') : r ? ' · ' + esc(r) : '') + '</span></span></li>'; }).join('') + '</ul>' : '') + '</div>';
    h += mudancasHtml(a) + notasHtml(a) + manutencaoHtml(a);
    const ms = todasMats(a), man = a.manutencao || {}, tem = function(s){ return ms.indexOf(s) >= 0; };
    const sug = (tem('ECO') ? ['Dê mais peso a Economia', tem('HM') ? 'Menos peso a História Mundial' : null, man.ECO ? 'Tire Economia da manutenção' : 'Ponha Economia em manutenção'] : [tem('HM') ? 'Dê mais peso a História Mundial' : null, tem('HB') ? 'Menos peso a História do Brasil' : null])
      .concat([a.qAntes ? 'Desligue o lembrete de questões antes' : 'Ligue o lembrete de questões antes', a.modo === 'ciclos' ? 'Mude para integrado' : 'Mude para ciclos']).filter(Boolean);
    h += '</div><aside class="pe-chat"><div class="pe-chat-h"><span class="s-label">Ajustar o plano</span><div class="pe-mini" style="margin-top:.3rem">Peça em português; a resposta mostra o que mudou nas datas. Cada ajuste vira uma nota para o aluno.</div></div>' +
      '<div class="pe-chat-b" id="chatB" aria-live="polite">' + chat.map(function(m){ return '<div class="pe-msg ' + (m.ia ? 'ia' : 'eu') + '">' + m.t + '</div>'; }).join('') + '</div>' +
      '<div class="pe-chat-f"><div class="pe-ops">' + sug.map(function(x){ return '<button class="pe-op" data-acao="chatSug" data-v="' + esc(x) + '"' + (S.indo ? ' disabled' : '') + '>' + esc(x) + '</button>'; }).join('') + '</div>' +
      '<div class="pe-row"><input class="pe-in pe-grow" id="chatIn" aria-label="Pedido de ajuste" placeholder="Ex.: dê mais peso a DIP" maxlength="300"><button class="btn-ghost pe-sm" data-acao="chatEnvia"' + (S.indo ? ' disabled' : '') + '>Enviar</button></div>' +
      '<div class="pe-acts" style="margin-top:.9rem">' + (p.status === 'liberado' ? '<span class="pe-tag ok">liberado</span>' : '<button class="btn-primary" data-acao="liberar"' + (S.indo ? ' disabled' : '') + '>Liberar para o aluno</button>') + '</div></div></aside></div>';
    return h;
  }
  // as notas que o aluno recebeu, com quem escreveu e quando
  function notasHtml(a){
    const L = S.notas().slice().reverse(); if(!L.length) return '';
    return '<div class="sl-sec-h sl-sec"><h2>Notas para ' + esc(primeiro(a.nome)) + '</h2><p class="sl-nota">o aluno lê no alto do plano dele</p></div><div class="sl-cartao"><ul class="pe-lista" style="margin-top:0">' +
      L.map(function(n){ return '<li><span class="sg">' + (n.em ? PE.dataCurta(n.em) : '') + '</span><span class="pe-grow">' + esc(n.t) + (n.por ? '<span class="pe-mini" style="display:block">' + esc(n.por) + '</span>' : '') + '</span></li>'; }).join('') + '</ul></div>';
  }

  // ── gravar um ajuste: uma coisa por vez, com a versão que a Sala leu ──
  // muda = { pesos, manutencao, respostas, mudanca, nota }; devolve se gravou. Se não gravou, a ficha volta ao que está no banco
  function grava(muda){
    const id = ST.sala; S.indo = true; PE.render();
    return S.ajustar(id, S.versao, Object.assign({ resumo: PE.resumoPlano() }, muda)).then(function(r){
      S.indo = false;
      if(r.conflito){
        S.chat[id] = (S.chat[id] || []).concat([{ ia: 1, t: esc(primeiro(PE.A().nome)) + ' mexeu no plano agora há pouco, e este ajuste não foi gravado. Já trouxe o plano de agora: confira e peça de novo.' }]);
        return abre(id, true).then(function(){ return false; });
      }
      S.versao = r.versao; S.guarda(r); if(ST.sala === id && S.aberto === id) PE.A().pedido = PE.pedidoDe(r);
      PE.render(); return true;
    }, function(e){
      S.indo = false; console.warn('[sala]', e && e.message);
      S.chat[id] = (S.chat[id] || []).concat([{ ia: 1, t: 'Este ajuste não foi gravado' + (e && e.code === '22023' ? ': ' + esc(e.message) : '. Confira a internet e tente de novo.') + ' O plano continua como estava.' }]);
      return abre(id, true).then(function(){ return false; });
    });
  }
  const pesosDe = function(a){ const o = {}; Object.keys(a.ajusteDir || {}).forEach(function(s){ if(a.ajusteDir[s]) o[s] = a.ajusteDir[s]; }); return o; };
  const manDe = function(a){ const o = {}; Object.keys(a.manutencao || {}).forEach(function(s){ if(a.manutencao[s]) o[s] = true; }); return o; };

  // ── modo manutenção (v5): para a matéria que o aluno já domina. Fica só com questões, revisão e
  // discursivas; saem leitura, aula e estudo pelo material (o motor: PE.emManutencao). O plano se refaz ──
  function manutencaoHtml(a){
    const m = a.manutencao || {}, est = (PE.P && PE.P.estudo) || null;
    const mats = PE.MATS.filter(function(s){ return !est || est[s] > 0 || m[s]; }), lig = mats.filter(function(s){ return m[s]; });
    return '<div class="sl-sec-h sl-sec"><h2>Modo manutenção</h2><p class="sl-nota">por matéria; o plano se refaz na hora</p></div><div class="sl-cartao pe-man">' +
      '<p class="pe-man-txt">Para a matéria que ' + esc(primeiro(a.nome)) + ' já domina: ela fica só com <b>questões</b> (itens de prova e das unidades), <b>revisão</b> e <b>discursivas</b>. Saem a leitura, as aulas e o estudo pelo material, e o plano se refaz sem essas tarefas. O aluno vê o selo "manutenção" na matéria, com o porquê.</p>' +
      '<div class="pe-man-lista">' + mats.map(function(s){ return '<label class="toggle"><input type="checkbox" data-muda="manutencao" data-v="' + s + '"' + (m[s] ? ' checked' : '') + (S.indo ? ' disabled' : '') + '><span class="toggle-track"><span class="toggle-thumb"></span></span><span><b class="pe-man-sig" style="color:' + (PE.COR[s] || 'inherit') + '">' + s + '</b> ' + esc(PE.NOME[s].split(' · ')[0]) + '</span></label>'; }).join('') + '</div>' +
      (ST.manNota ? '<p class="pe-efeito">' + ST.manNota + '</p>' : lig.length ? '<p class="pe-efeito">Em manutenção: <b>' + lig.map(function(s){ return esc(PE.NOME[s].split(' · ')[0]); }).join(', ') + '</b>.</p>' : '') + '</div>';
  }
  PE.ACOES.manutencao = function(b){
    if(S.indo) return;
    const a = PE.A(), s = b.dataset.v, liga = b.checked, fimA = PE.P.fim, y = window.scrollY;
    a.manutencao = Object.assign({}, a.manutencao); if(liga) a.manutencao[s] = true; else delete a.manutencao[s];
    PE.recalcular(null, true);
    const nota = PE.NOME[s].split(' · ')[0] + (liga ? ' em modo manutenção: só questões, revisão e discursivas.' : ' voltou ao estudo completo.');
    const txt = '<b>' + esc(nota) + '</b> Fim do plano: ' + (fimA !== PE.P.fim ? PE.dataCurta(fimA) + ' → ' + PE.dataCurta(PE.P.fim) + '.' : PE.dataCurta(fimA) + ', sem mudança.');
    ST.manNota = null;
    grava({ manutencao: manDe(a), nota: nota }).then(function(ok){ if(ok){ ST.manNota = txt; PE.render(); PE.toast(nota + ' O aluno recebe uma nota.'); } window.scrollTo(0, y); });
    window.scrollTo(0, y);
  };

  // ── reabrir o formulário ──
  PE.ACOES.reabrir = function(){
    PE.modal(['Sala da diretora', 'Reabrir o formulário'], '<p class="pe-lead">' + esc(primeiro(PE.A().nome)) + ' recebe o formulário de volta, já preenchido, com a sua nota no alto. Quando mandar de novo, o pedido volta para esta sala com prazo novo de 7 dias úteis.</p>' +
      '<div class="pe-campo"><label for="reabNota">Nota para o aluno</label><textarea class="pe-in" id="reabNota" rows="3" maxlength="1000" placeholder="Ex.: Pode rever a sua semana? Com o estágio, acho que as tardes de terça e quinta não vão dar."></textarea></div>' +
      '<div class="pe-acts"><button class="btn-primary" data-acao="reabrirOk">Reabrir</button><button class="btn-ghost" data-acao="fecharModal">Cancelar</button></div>');
    PE.$('#reabNota').focus();
  };
  // a resposta do banco (aluno._plano_json) entra na ficha; a lista se confere depois
  function recebe(r, msg){ S.indo = false; S.versao = r.versao; S.guarda(r); PE.A().pedido = PE.pedidoDe(r); PE.ACOES.fecharModal(); PE.render(); if(S.exemplo(ST.sala)) return PE.toast(msg.split('. ')[0] + '. É um exemplo: ninguém recebe aviso.'); PE.toast(msg); S.emails(); S.atualiza(true); }
  function falhou(e){
    S.indo = false; console.warn('[sala]', e && e.message);
    const x = PE.$('#peModal .pe-acts'); if(x) PE.$$('button', x).forEach(function(b){ b.disabled = false; });
    PE.toast(e && (e.code === '22023' || e.code === 'P0002') ? e.message : 'Não gravou. Confira a internet e tente de novo.');
  }
  const trava = function(b){ S.indo = true; PE.$$('button', b.closest('.pe-acts')).forEach(function(x){ x.disabled = true; }); };
  PE.ACOES.reabrirOk = function(b){
    const n = PE.$('#reabNota').value.trim(); if(S.indo) return;
    if(!n){ PE.toast('Escreva a nota: é por ela que o aluno sabe o que rever.'); PE.$('#reabNota').focus(); return; }
    trava(b); S.reabrir(ST.sala, n).then(function(r){ recebe(r, 'Formulário reaberto. O aluno recebe o aviso no sino e por e-mail.'); }, falhou);
  };
  // ── liberar: com uma nota, se a diretora quiser ──
  PE.ACOES.liberar = function(){
    const a = PE.A(), n = primeiro(a.nome);
    PE.modal(['Sala da diretora', 'Liberar para o aluno'], '<p class="pe-lead">' + esc(n) + ' recebe o aviso no sino e por e-mail, com o plano como está agora (até ' + PE.mesAno(PE.P.fim) + '). Depois de liberar, você ainda pode ajustar.' + (a.pedido.status === 'reaberto' ? ' O formulário está reaberto: liberar agora encerra a reabertura.' : '') + '</p>' +
      '<div class="pe-campo"><label for="libNota">Nota para o aluno (opcional)</label><textarea class="pe-in" id="libNota" rows="3" maxlength="800" placeholder="Ex.: Comecei com mais Economia, como conversamos. Vamos rever em fevereiro."></textarea></div>' +
      '<div class="pe-acts"><button class="btn-primary" data-acao="liberarOk">Liberar</button><button class="btn-ghost" data-acao="fecharModal">Cancelar</button></div>');
    PE.$('#libNota').focus();
  };
  PE.ACOES.liberarOk = function(b){ if(S.indo) return; const n = PE.$('#libNota').value.trim(); trava(b); S.liberar(ST.sala, n || null).then(function(r){ recebe(r, 'Plano liberado. O aluno recebe o aviso no sino e por e-mail.'); }, falhou); };

  // ── a conversa do ajuste ──
  function resumoIA(a, P){
    const f1 = P.fases[0];
    return 'São ' + hm(PE.horasSemana(a) * 60) + ' por semana, ' + (a.modo === 'ciclos' ? 'em ciclos' : 'integrado') + '; o primeiro bloco vai até ' + PE.dataCurta(f1.fim) + ' e o plano fecha em ' + PE.mesAno(P.fim) + '. ' +
      (PE.FORM_MODO(a) === 'prazo' ? PE.FORM_PRAZO_TXT(a) + (P.meta && P.meta.sobrevoo ? ': o plano lê mais rápido que o ritmo da pessoa; vale conversar sobre mais horas na semana ou uma data mais longe. ' : P.meta && ajustesDe(P.meta).length ? ': com ' + ajustesDe(P.meta).length + (ajustesDe(P.meta).length === 1 ? ' ajuste' : ' ajustes') + ' do prazo. ' : ': o plano completo cabe no prazo. ')
        : a.metaAnos && PE.difDias(a.inicio, P.fim) > a.metaAnos * 365.25 ? 'O aluno escreveu que quer passar em ' + a.metaAnos + ' anos e o plano sob medida passa disso: vale conversar sobre um plano com prazo. ' : '') +
      (a.materias ? 'O plano é só de ' + a.materias.join(', ') + '. ' : '') + (PE.fezProva(a) ? 'Já fez a prova' + (PE.temDiag(a) && !PE.jaVisto(a) ? ': o plano começa pelo diagnóstico de cada matéria. ' : '. ') : '') + PE.jaFrase(a);
  }
  const MAT_NOMES = { 'economia': 'ECO', 'eco': 'ECO', 'história do brasil': 'HB', 'historia do brasil': 'HB', 'hb': 'HB', 'história mundial': 'HM', 'historia mundial': 'HM', 'hm': 'HM', 'política internacional': 'PI', 'politica internacional': 'PI', 'pi': 'PI', 'geografia': 'GEO', 'geo': 'GEO', 'direito interno': 'DIR', 'dir': 'DIR', 'dip': 'DIP', 'direito internacional': 'DIP', 'português': 'LP', 'portugues': 'LP', 'lp': 'LP' };
  const NOMES = Object.keys(MAT_NOMES).sort(function(x, y){ return y.length - x.length; });
  const palavra = function(t, n){ return new RegExp('(^|[^a-zà-ú])' + n + '($|[^a-zà-ú])').test(t); };
  function entende(txt, a){
    const t = txt.toLowerCase(), n = NOMES.find(function(x){ return palavra(t, x); }), sig = n ? MAT_NOMES[n] : null, nome = sig && PE.NOME[sig].split(' · ')[0];
    if(/integrad/.test(t) && a.modo === 'ciclos') return { muda: 'integrado', titulo: 'Do estudo em ciclos para o integrado', nota: 'O plano mudou para o estudo integrado.' };
    if(/ciclo/.test(t) && a.modo !== 'ciclos') return { muda: 'ciclos', titulo: 'Do estudo integrado para os ciclos', nota: 'O plano mudou para ciclos.' };
    if(/integrad|ciclo/.test(t)) return { ja: 'O plano já está ' + (a.modo === 'ciclos' ? 'em ciclos' : 'integrado') + '.' };
    if(/quest(ões|oes) antes/.test(t)){ const liga = /deslig|tire|tirar|sem /.test(t) ? false : /ligue|ligar|ponha|coloque/.test(t) ? true : !a.qAntes; return liga === !!a.qAntes ? { ja: 'O lembrete já está ' + (liga ? 'ligado' : 'desligado') + '.' } : { f: function(){ a.qAntes = liga; return { respostas: { qAntes: liga } }; }, nota: 'Lembrete de questões antes de ler: ' + (liga ? 'ligado' : 'desligado') + '.' }; }
    if(sig && todasMats(a).indexOf(sig) < 0) return { ja: esc(nome) + ' não está neste plano: ' + esc(primeiro(a.nome)) + ' escolheu só algumas matérias.' };
    if(sig && /manuten/.test(t)){
      const liga = /tire|tirar|saia|desligue/.test(t) ? false : /ponha|p[oô]r|ligue|coloque/.test(t) ? true : !(a.manutencao || {})[sig];
      if(liga === !!(a.manutencao || {})[sig]) return { ja: esc(nome) + (liga ? ' já está em manutenção.' : ' não está em manutenção.') };
      return { f: function(){ a.manutencao = Object.assign({}, a.manutencao); if(liga) a.manutencao[sig] = true; else delete a.manutencao[sig]; return { manutencao: manDe(a) }; }, nota: nome + (liga ? ' em modo manutenção: só questões, revisão e discursivas.' : ' voltou ao estudo completo.') };
    }
    // cada pedido soma ou tira 0,2 do peso da matéria na semana, no máximo 1 para cada lado
    const peso = function(d){
      const v = Math.round(((a.ajusteDir || {})[sig] || 0) * 10 + d * 2) / 10;
      if(Math.abs(v) > 1) return { ja: esc(nome) + ' já está no limite do ajuste (1 ponto de peso ' + (d > 0 ? 'a mais' : 'a menos') + ').' };
      return { f: function(){ a.ajusteDir = Object.assign({}, a.ajusteDir); if(v) a.ajusteDir[sig] = v; else delete a.ajusteDir[sig]; return { pesos: pesosDe(a) }; }, nota: nome + (d > 0 ? ' ganhou peso na semana.' : ' perdeu um pouco de peso na semana.') };
    };
    if(sig && /menos|diminu|baix|reduz/.test(t)) return peso(-1);
    if(sig && /mais|aument|sub[ai]/.test(t)) return peso(1);
    return null;
  }
  function conversa(txt){
    const k = ST.sala, a = PE.A(), chat = S.chat[k]; if(S.indo || !chat) return;
    chat.push({ t: esc(txt) });
    const x = entende(txt, a);
    if(!x || x.ja){ chat.push({ ia: 1, t: x ? x.ja : 'Não entendi este pedido. Por enquanto eu faço estes: "mais peso a DIP", "menos peso a HM", "ponha GEO em manutenção", "mude para integrado" e "ligue o lembrete de questões antes".' }); PE.render(); return; }
    const antes = PE.P.fases.map(function(f){ return [f.nome, f.fim]; }), fimA = PE.P.fim, muda = { nota: x.nota }, y = window.scrollY;
    // o plano em andamento não reinicia: a mudança de jeito vale a partir de hoje e fica marcada no Cronograma
    if(x.muda){
      const n0 = (a.mudancas || []).length, desenha = PE.render; PE.render = function(){};
      try { PE.mudarPlano(a, { tipo: 'ciclos', titulo: x.titulo, txt: 'ajuste da diretora pedagógica', aplica: function(p){ p.modo = x.muda; } }); } finally { PE.render = desenha; }
      muda.respostas = { modo: x.muda };
      const m = (a.mudancas || []).slice(-1)[0]; if(m && m.em === PE.HOJE && m.tipo === 'ciclos' && a.inicio < PE.HOJE && (a.mudancas.length >= n0)) muda.mudanca = m;
    } else { Object.assign(muda, x.f()); PE.recalcular(null, true); }
    const fim = fimA !== PE.P.fim ? 'Fim do plano: ' + PE.dataCurta(fimA) + ' → ' + PE.dataCurta(PE.P.fim) : '';
    const mud = x.muda ? [] : PE.P.fases.map(function(f){ const o = antes.find(function(z){ return z[0] === f.nome; }); return o && o[1] !== f.fim ? '<b>' + esc(f.nome) + '</b>: ' + PE.dataCurta(o[1]) + ' → ' + PE.dataCurta(f.fim) : null; }).filter(Boolean);
    const resp = x.muda ? 'Feito. ' + esc(x.nota) + ' Vale a partir de hoje, e o que já foi estudado fica. ' + (fim ? fim + '.' : 'O fim do plano continua em ' + PE.dataCurta(PE.P.fim) + '.') + ' O aluno vai ver a nota no plano' + (muda.mudanca ? ' e a marca no Cronograma' : '') + '.'
      : 'Feito. ' + esc(x.nota) + ' ' + (mud.length ? 'O que andou: ' + mud.slice(0, 3).join('; ') + (fim ? '. ' + fim : '') + '.' : 'Nenhuma data mudou.') + ' O aluno vai ver a nota no plano.';
    ST.manNota = null;
    grava(muda).then(function(ok){ if(!ok) return; chat.push({ ia: 1, t: resp }); PE.render(); window.scrollTo(0, y); foca(); });
    window.scrollTo(0, y);
  }
  // quem escreve o pedido continua no campo depois da resposta (o Enter também envia: plano-telas.js)
  let escreve = false;
  function foca(){ const i = PE.$('#chatIn'); if(i && escreve) i.focus({ preventScroll: true }); }
  PE.ACOES.chatSug = function(b){ escreve = false; conversa(b.dataset.v); };
  PE.ACOES.chatEnvia = function(){ const i = PE.$('#chatIn'); if(i && i.value.trim()){ const t = i.value.trim(); i.value = ''; escreve = true; conversa(t); foca(); } };

  // ── "Ver como o aluno vê": as três telas dele, com uma faixa. Nada do que se mexer aqui fica gravado ──
  PE.ACOES.comoAluno = function(){ S.modo('aluno', PE.A().nome); PE.ir('plano'); };
  PE.ACOES.voltaFicha = function(){ PE.fechaTudo(); S.modo('sala'); ST.aba = 'sala'; ST.rasc = {}; PE.render(); window.scrollTo(0, 0); abre(ST.sala, true); };
  const naoAqui = function(){ PE.toast('Aqui é só para ver. No plano do aluno, este botão funciona.'); };
  PE.ACOES.pedir = naoAqui; PE.ACOES.mentor = naoAqui;
  PE.abrePedido = abre; PE.planoHtml = planoHtml; PE.AJUSTES = AJUSTES;      // a aba Prazo do painel mostra a mesma conta
})();
