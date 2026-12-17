/* Falcon · Plano de estudos · a Sala da diretora pedagógica (12/12/2026, etapa 4). Só no painel (admin.html): vem depois das
   telas do aluno, carregada por plano-telas.js (equipe) a pedido de plano-equipe.js. O molde é o da Sala dos professores:
   Início, Planos, Salas dos professores e Estatísticas. Cada pedido mostra, ao pé da letra, tudo o que o aluno preencheu e o
   plano gerado, com o ajuste, o modo manutenção, Liberar, Reabrir o formulário e "Ver como o aluno vê".
   O plano é o mesmo cálculo do aluno (D.ctx.soLer: nada se grava por casca.js). O que a Sala muda vai por ctx.sala (SQL 226:
   aluno.plano_sala_ajustar, _liberar, _reabrir), com a versão que ela leu: se o aluno mexeu no meio, a ficha recarrega.
   A conversa (S.chat) tem dois caminhos: os botões prontos aplicam na hora, por regras; o que a equipe escreve vai à função
   conversa-sala-plano, que responde e sugere. O efeito de cada sugestão é calculado aqui (PE.simulaMudanca), e ela só vale com
   o clique em "Aplicar". A conversa de um plano de verdade fica em aluno.plano_conversas (SQL 235); o aluno não lê. */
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
      a.pedido = { status: p.situacao === 'rascunho' ? 'reaberto' : p.situacao, em: p.enviado_em, ate: p.liberar_em, reabertoEm: p.reaberto_em, liberadoEm: p.liberado_em, por: p.liberado_em ? p.liberado_por || AUTO : null }; a.mudou = p.mudou || null;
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
      mostraFim(); return;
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
      S.conta = r.conta; S.versao = r.plano.versao; PE.abre(r); S.aberto = id; PE.render(); antigas(id); return true;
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
      (regs.length ? '<ul class="sl-fila">' + regs.map(function(r){ return '<li><div class="sl-fila-txt"><strong>' + esc(primeiro(r.nome)) + ' · ' + PE.dataCurta(r.dia) + '</strong><span style="white-space:normal;font-family:var(--serif);font-style:italic;font-size:.86rem;color:var(--text-dim)">' + esc(r.obs) + '</span></div><button class="btn-ghost pe-sm" data-acao="abrePedido" data-v="' + r.plano + '">Ver</button></li>'; }).join('') + '</ul>' : '<p class="sl-vazio">Nada registrado ainda.</p>') + '</div>';
    // quem mudou a semana em blocos nos últimos 14 dias (SQL 240)
    const mud = L.filter(function(x){ return x.a.mudou; }).sort(function(x, y){ return x.a.mudou.em < y.a.mudou.em ? 1 : -1; }).slice(0, 8);
    if(mud.length) h += '<div class="sl-cartao"><div class="sl-cartao-h"><div class="perf-chart-title">Mudaram a semana</div><span class="sl-nota">nos últimos 14 dias; a mudança já vale</span></div><ul class="sl-fila">' +
      mud.map(function(x){ return '<li><div class="sl-fila-txt"><strong>' + esc(primeiro(x.a.nome)) + ' · ' + PE.dataCurta(x.a.mudou.em) + '</strong><span style="white-space:normal">' + esc(x.a.mudou.txt) + '</span></div><button class="btn-ghost pe-sm" data-acao="abrePedido" data-v="' + x.k + '">Ver</button></li>'; }).join('') + '</ul></div>';
    h += '</div>';
    h += '<p class="sl-nota" style="margin-top:2rem">O pedido que passa de 7 dias úteis se libera sozinho, de madrugada (feriados nacionais não contam), e o aluno recebe o aviso no sino e por e-mail. Todo aluno com plano tem o botão "Agendar acompanhamento com Andrea Marinho".</p>';
    return h;
  }
  // ── Planos: a lista de pedidos ──
  function planos(){
    const L = gente();
    return '<div class="sl-sec-h"><h2>Pedidos de plano</h2><p class="sl-nota">clique para ver tudo o que o aluno preencheu</p></div>' + (L.length ? '<div class="pe-tabwrap"><table class="pe-tab"><thead><tr><th>Aluno</th><th>Pedido em</th><th>Prazo</th><th>Situação</th><th>Plano</th><th>Fim do plano</th><th></th></tr></thead><tbody>' +
      L.map(function(x){
        const a = x.a, p = a.pedido, z = prazo(p), st = SIT[p.status] || SIT.revisao;
        return '<tr class="clic" data-acao="abrePedido" data-v="' + x.k + '"><td>' + esc(a.nome) + '<div class="pe-mini">' + esc(a.sub) + (a.mudou ? ' · mudou a semana em ' + PE.dataCurta(a.mudou.em) : '') + '</div></td><td>' + (p.em ? PE.dataCurta(p.em) : '—') + '</td>' +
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
      ['Em ciclos', L.filter(function(a){ return a.modo === 'ciclos'; }).length + ' de ' + L.length, L.filter(function(a){ return a.modo === 'sequencia'; }).length + ' em sequência; o resto, integrado']
    ].map(function(c){ return '<div class="perf-summary-card"><span class="perf-summary-label">' + c[0] + '</span><span class="perf-summary-value">' + c[1] + '</span><span class="perf-summary-sub">' + c[2] + '</span></div>'; }).join('') + '</section>';
    h += '<div class="sl-grade-2 sl-sec">' + barras('Técnicas escolhidas', 'quantos alunos usam', cont(function(a){ return Object.keys(a.tecnicas || {}).filter(function(x){ return a.tecnicas[x]; }).map(nomeT); })) +
      barras('Flashcards', 'onde', cont(function(a){ return [a.flash === 'nao' ? 'não usa' : PE.NOME_FLASH[a.flash || 'falcon']]; })) + '</div>';
    h += '<div class="sl-grade-2 sl-sec">' + barras('Cursos de fora', 'a concorrência', cont(function(a){ return limpa((a.cursos || []).map(cursoN)); })) +
      barras('Livros mais lidos', 'da bibliografia e etiquetas', cont(function(a){ return limpa((a.livros || []).map(livroN)); })) + '</div>';
    const R = PE.FORM_ROT;
    h += '<div class="sl-grade-2 sl-sec">' + barras('Como conseguem os livros', 'quantos alunos', cont(function(a){ return (a.aquisicao || []).map(function(k){ return R.aquisicao[k] || k; }); })) +
      barras('Questões durante a preparação', 'o que responderam', cont(function(a){ return a.questoesPrep ? [R.questoesPrep[a.questoesPrep]] : []; })) + '</div>';
    h += '<div class="sl-grade-2 sl-sec">' + barras('Terceiro idioma', 'o que escolheram', cont(function(a){ return a.idiomaProva ? [R.idiomaProva[a.idiomaProva] || a.idiomaProva] : []; })) +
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
    // pedido 30: o acréscimo dos textos mais densos (Economia e Direito), matéria por matéria
    const den = cont.filter(function(s){ return (PE.ADM.densas || {})[s] > 0; });
    if(den.length) linhas.push(['Textos mais densos', den.map(function(s){ const x = PE.densa(a, s); return '<b>' + s + '</b> ' + (x ? '+' + Math.round(x * 100) + '% no tempo de estudo do texto' : 'sem acréscimo: é a área da formação da pessoa'); }).join('<br>')]);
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
    // pedido 30: "Como você estuda hoje" só existe para quem já vem estudando; a numeração é a que a pessoa vê
    const vis = PE.FORM_PASSOS(a), num = function(id){ return String(Math.max(0, vis.indexOf(PE.FORM_IDS.indexOf(id))) + 1).padStart(2, '0'); };
    const tit = function(id){ const x = PE.FORM_TITULOS.find(function(t){ return t.id === id; }); return x ? x.titulo : id; };
    h += passo(num('plano'), esc(tit('plano')), planoHtml(a, true) + aberto('plano'));
    // anotação da reunião (graduado ou graduando): a diretora vê junto do texto
    h += passo(num('texto'), esc(tit('texto')), dl([['Formação', a.formacao ? esc((FORM[a.formacao] || 'outra') + (a.graduacao ? ', ' + PE.GRADUACAO[a.graduacao] : '')) : '<span class="pe-mute">não respondeu</span>'], a.trabalho ? ['Trabalho', esc(TRAB[a.trabalho] || a.trabalho)] : null, PE.familiaTxt(a) ? ['Família', PE.familiaTxt(a)] : null, a.metaAnos ? ['Quer passar em', dec(a.metaAnos, a.metaAnos % 1 ? 1 : 0) + (a.metaAnos === 1 ? ' ano' : ' anos')] : null]) + (a.apresentacao ? '<p class="pe-vb-txt">' + esc(a.apresentacao).replace(/\n/g, '<br>') + '</p>' : '<p class="pe-mini">Não escreveu o texto.</p>') + (a._auto ? '<p class="pe-mini">O aluno usou "Preencher o formulário automaticamente" e revisou antes de mandar.</p>' : '') + aberto('texto'));
    h += passo(num('historia'), esc(tit('historia')), '<p class="pe-mini" style="margin:0 0 .8rem">' + esc(PE.NIVEIS[a.nivel] || 'Não respondeu') + (a.estudaDesde ? ' · estuda desde ' + esc(PE.GUIA.desdeTxt(a)) : '') + '</p>' + (a.ponto ? dl([['No edital', esc(PE.PONTO[a.ponto]) + (a.ponto === 'volta' ? PE.jaVisto(a) ? ': relê só o que o diagnóstico mostrar que não ficou' : ': estuda tudo de novo' : '')]].concat(a.ponto === 'meio' ? PE.jaLinhas(a).map(function(x){ return [esc(x[0]), esc(x[1])]; }) : [])) : '') + (a.nivel === 'nunca' ? '' : (a.provas || []).map(provaHtml).join('') || '<p class="pe-mini">Sem notas.</p>') + aberto('historia'));
    h += passo(num('semana'), esc(tit('semana')), dl([['Quando vai começar', dia(a.inicio)], ['A semana começa', esc(PE.SEMANA[PE.semIni(a)])], ['Rende mais', rot('periodo', a.periodo)]]) +
      gradeMini(a.grade, false, a) + '<p class="pe-mini" style="margin:.6rem 0 0">' + hm(PE.horasSemana(a) * 60) + ' de estudo por semana: ' + PE.ordemSemana(a).map(function(d){ const g = a.grade[d]; return PE.gradeMin(g) ? PE.DIAS[d] + ' ' + hm(PE.gradeMin(g)) : null; }).filter(Boolean).join(', ') + '. Cinza: trabalho e compromisso.</p>' + aberto('semana'));
    const hj = a.hoje;
    if(PE.jaEstuda(a)) h += passo(num('hoje'), esc(tit('hoje')), (hj && hj.grade.some(function(g){ return /[^.]/.test(g); }) ? gradeMini(hj.grade, true, a) : '<p class="pe-mini">Não pintou a semana de hoje (é opcional).</p>') + aberto('hoje'));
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
    const cic = a.modo === 'sequencia' ? ['A fila das matérias', '<ol class="pe-vb-ciclos">' + PE.filaSeq(a).map(function(x){ return '<li>' + esc(PE.NOME[x]) + '</li>'; }).join('') + '</ol>'] : a.modo !== 'ciclos' ? null : a.ciclosModo === 'meus' ? ['Os ciclos dele', '<ol class="pe-vb-ciclos">' + (a.ciclosMeus || []).map(function(c){ return '<li><b>' + esc(c.nome) + '</b>: ' + esc(c.mats.join(', ') || 'sem matéria') + '</li>'; }).join('') + '</ol>'] : ['Ciclos', esc(ROT.ciclosModo.ubique)];
    const durC = a.modo === 'ciclos' && PE.cicloDurInfo && PE.P ? PE.cicloDurInfo(a, PE.P) : [];
    const durR = durC.length ? ['Duração dos ciclos', '<ol class="pe-vb-ciclos">' + durC.map(function(x){ const d = (a.cicloDur || {})[x.n]; return '<li>' + esc(x.nome) + ': ' + (x.escolhida && d ? '<b>' + d.n + ' ' + (d.n === 1 ? { semanas: 'semana', meses: 'mês' }[d.u] : d.u) + '</b> <span class="pe-mini">(escolha da pessoa' + (x.natural ? '; a do plano seria cerca de ' + PE.meses(x.natural) : '') + (x.apertada ? '; o ciclo precisa de pelo menos ' + PE.meses(x.dias) + ', e o plano usa esse tempo' : '') + ')</span>' : 'a do plano <span class="pe-mini">(cerca de ' + PE.meses(x.natural || x.dias) + ')</span>') + '</li>'; }).join('') + '</ol>'] : null;
    h += passo(num('jeito'), esc(tit('jeito')), dl([['Jeito', esc(PE.jeitoRot(a, PE.P)) + (a.modo === 'sequencia' && !a.porVez ? ' <span class="pe-mini">(sugestão do plano)</span>' : '')], cic, durR,
      ['Flashcards', a.flash === 'nao' ? 'Não uso' : esc(PE.NOME_FLASH[a.flash]) + (a.flash !== 'falcon' ? ', ' + a.cartoes + ' cartões por dia, ' + a.segCarta + ' s cada' : '')],
      a.flash === 'nao' ? null : ['Quando a revisão por flashcards acontece', rot('flashQuando', a.flashQuando || 'auto')],
      ['Revisão da semana', PE.revLigada(a) ? esc(PE.revTexto(a)) : 'Sem revisão extra'],
      ['Discursivas', (a.discModo || 'brainstorm') === 'redigir' ? 'Brainstorm e texto inteiro' : 'Só o brainstorm agora'], ['Correção profissional', rot('correcao', a.correcao)], ['Faz questões durante a preparação?', rot('questoesPrep', a.questoesPrep)], ['Questões antes de ler', a.qAntes ? 'Quero o lembrete' : 'Sem lembrete'],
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
    red = dl([['Terceiro idioma', rot('idiomaProva', a.idiomaProva)], a.idiomaProva === 'nsei' ? ['Estratégia', r && r.estrategia ? esc(PE.ESTRAT_IDIOMA[r.estrategia]) : '<span class="pe-mute">não escolheu</span>'] : null,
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
      '<div class="sl-topo-acoes">' + (p.status === 'reaberto' ? '<span class="pe-tag ex">formulário reaberto</span>' : '<button class="btn-ghost pe-sm" data-acao="reabrir">Reabrir o formulário</button>') + '<button class="btn-ghost pe-sm" data-acao="comoAluno">Ver como o aluno vê</button><button class="btn-ghost pe-sm" data-acao="pdf">Baixar em PDF</button></div></header>';
    h += p.status === 'revisao' ? '<div class="pe-aviso at"><div><b>Liberação automática em ' + PE.dataCurta(p.ate) + '</b> (' + uteis(PE.uteisEntre(PE.HOJE, p.ate)) + '), se ninguém liberar antes. O aluno já vê o plano.</div></div>'
      : p.status === 'reaberto' ? '<div class="pe-aviso"><div><b>Formulário reaberto em ' + PE.dataCurta(p.reabertoEm) + '.</b> O aluno recebeu o formulário já preenchido, com a nota: "' + esc(p.notaReab) + '". Quando mandar de novo, o pedido volta para cá com prazo novo.</div></div>'
      : '<div class="pe-aviso"><div><b>Liberado em ' + PE.dataCurta(p.liberadoEm) + '</b> ' + (p.por === AUTO ? 'automaticamente.' : 'por ' + esc(p.por) + '.') + ' Ajustes feitos aqui continuam valendo e o aluno recebe uma nota.</div></div>';
    h += '<div class="pe-sala"><div>';
    h += '<div class="sl-sec-h" style="margin-top:0"><h2>O que o aluno preencheu</h2><p class="sl-nota">ao pé da letra, na ordem do formulário</p></div>' + verbatim(a);
    h += '<div class="sl-sec-h sl-sec"><h2>O plano gerado</h2><p class="sl-nota">fim: ' + PE.mesAno(P.fim) + '</p></div><div class="sl-cartao"><ul class="pe-lista" style="margin-top:0">' +
      P.fases.map(function(f){ return '<li><span class="sg">' + PE.dataCurta(f.ini) + '</span><span class="pe-grow">' + esc(f.nome) + (f.tipo === 'estudo' ? ' · ' + f.mats.join(', ') : '') + '</span><span class="m">' + PE.semanas(PE.difDias(f.ini, f.fim) / 7) + '</span></li>'; }).join('') + '</ul>';
    const at = PE.faseDe(P, PE.HOJE), sem = P.semanas.find(function(s){ return at && s.ciclo === at.ciclo; }) || P.semanas[0];
    h += (sem ? '<div class="pe-rot" style="margin-top:1.2rem">Peso das matérias na semana do ciclo atual</div><ul class="pe-lista" style="margin-top:0">' +
      sem.mats.map(function(m){ return '<li><span class="sg" style="--c:' + PE.COR[m.sig] + '">' + m.sig + '</span><span class="pe-grow">' + dec(m.peso) + (m.por.length ? ' <span class="pe-mini">· ' + esc(m.por.join('; ')) + '</span>' : '') + '</span></li>'; }).join('') + '</ul>' : '') + '</div>';
    // como a pessoa está indo e o peso do que cai (plano/peso.js): só a equipe vê
    h += PE.relatorioHtml(a, P) + PE.pesoHtml(a);
    // a semana em blocos (plano/blocos.js): a mesma do aluno. O que a diretora muda aqui fica gravado e ele recebe o aviso com a nota
    if(PE.temHoras(a)) h += '<div class="sl-sec-h sl-sec"><h2>A semana de ' + esc(primeiro(a.nome)) + '</h2><p class="sl-nota">' + hm(PE.horasSemana(a) * 60) + ' de estudo; cada mudança mostra as consequências antes de salvar</p></div><div class="sl-cartao pe-sala-sem">' + PE.BLOCOS.html() + '</div>';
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
      .concat([a.qAntes ? 'Desligue o lembrete de questões antes' : 'Ligue o lembrete de questões antes', a.modo === 'ciclos' ? 'Mude para sequência' : 'Mude para ciclos', a.modo === 'integrado' ? 'Mude para sequência' : 'Mude para integrado']).concat(a.modo === 'sequencia' ? [2, 3, 4].filter(function(n){ return n !== vezHoje(a) && n < PE.filaSeq(a).length; }).map(function(n){ return n + ' matérias por vez'; }) : []).filter(Boolean);
    const pensa = !!S.pensa[k], par = S.indo || pensa ? ' disabled' : '';
    h += '</div><aside class="pe-chat"><div class="pe-chat-h"><span class="s-label">Ajustar o plano</span><div class="pe-mini" style="margin-top:.3rem">Converse sobre o plano ou peça uma mudança. Cada sugestão mostra o efeito nas datas e a nota para o aluno, e só vale com o clique em Aplicar. Os botões aqui embaixo aplicam na hora.</div></div>' +
      '<div class="pe-chat-b" id="chatB" aria-live="polite">' + chat.map(function(m, i){ return msgHtml(m, i, chat, a); }).join('') + (pensa ? '<div class="pe-msg ia pe-msg-espera">Lendo a ficha e o plano…</div>' : '') + '</div>' +
      '<div class="pe-chat-f"><div class="pe-ops">' + sug.map(function(x){ return '<button class="pe-op" data-acao="chatSug" data-v="' + esc(x) + '"' + par + '>' + esc(x) + '</button>'; }).join('') + '</div>' +
      '<div class="pe-row pe-chat-row"><textarea class="pe-in pe-grow" id="chatIn" rows="2" data-escreve="chatRasc" aria-label="Mensagem sobre o plano" placeholder="Ex.: como faço Economia acabar antes?" maxlength="1500">' + esc(S.rasc[k] || '') + '</textarea><button class="btn-ghost pe-sm" data-acao="chatEnvia"' + par + '>Enviar</button></div>' +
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
  PE.gravaSala = grava; PE.salaGravando = function(){ return S.indo; };      // a semana em blocos (blocos.js)
  const pesosDe = function(a){ const o = {}; Object.keys(a.ajusteDir || {}).forEach(function(s){ if(a.ajusteDir[s]) o[s] = a.ajusteDir[s]; }); return o; };
  const manDe = function(a){ const o = {}; Object.keys(a.manutencao || {}).forEach(function(s){ if(a.manutencao[s]) o[s] = true; }); return o; };

  // ── modo manutenção (v5): para a matéria que o aluno já domina. Fica só com questões, revisão e
  // discursivas; saem leitura, aula e estudo pelo material (o motor: PE.emManutencao). O plano se refaz ──
  function manutencaoHtml(a){
    const m = a.manutencao || {}, est = (PE.P && PE.P.estudo) || null;
    const mats = PE.MATS.filter(function(s){ return !est || est[s] > 0 || m[s]; }), lig = mats.filter(function(s){ return m[s]; });
    return '<div class="sl-sec-h sl-sec"><h2>Modo manutenção</h2><p class="sl-nota">por matéria; o plano se refaz na hora</p></div><div class="sl-cartao pe-man">' +
      '<p class="pe-man-txt">Para a matéria que ' + esc(primeiro(a.nome)) + ' já domina: ela fica só com <b>questões</b> (itens de prova e das unidades), <b>revisão</b> e <b>discursivas</b>. Saem a leitura, as aulas e o estudo pelo material, e o plano se refaz sem essas tarefas. O aluno vê o selo "manutenção" na matéria, com o porquê.</p>' +
      '<div class="pe-man-lista">' + mats.map(function(s){ return '<label class="toggle"><input type="checkbox" data-muda="manutencao" data-v="' + s + '"' + (m[s] ? ' checked' : '') + (S.indo ? ' disabled' : '') + '><span class="toggle-track"><span class="toggle-thumb"></span></span><span><b class="pe-man-sig" style="--c:' + (PE.COR[s] || 'var(--text)') + '">' + s + '</b> ' + esc(PE.NOME[s].split(' · ')[0]) + '</span></label>'; }).join('') + '</div>' +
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
    const f1 = P.fases.find(function(f){ return f.fim >= PE.HOJE; }) || P.fases[0];
    return 'São ' + hm(PE.horasSemana(a) * 60) + ' por semana, ' + PE.jeitoRot(a, P).toLowerCase() + '; ' + (PE.ehEtapa(f1) ? 'a ' + f1.nome.toLowerCase() : f1 === P.fases[0] ? 'o primeiro bloco' : f1.nome) + ' vai até ' + PE.dataCurta(f1.fim) + ' e o plano fecha em ' + PE.mesAno(P.fim) + '. ' +
      (PE.FORM_MODO(a) === 'prazo' ? PE.FORM_PRAZO_TXT(a) + (P.meta && P.meta.sobrevoo ? ': o plano lê mais rápido que o ritmo da pessoa; vale conversar sobre mais horas na semana ou uma data mais longe. ' : P.meta && ajustesDe(P.meta).length ? ': com ' + ajustesDe(P.meta).length + (ajustesDe(P.meta).length === 1 ? ' ajuste' : ' ajustes') + ' do prazo. ' : ': o plano completo cabe no prazo. ')
        : a.metaAnos && PE.difDias(a.inicio, P.fim) > a.metaAnos * 365.25 ? 'O aluno escreveu que quer passar em ' + a.metaAnos + ' anos e o plano sob medida passa disso: vale conversar sobre um plano com prazo. ' : '') +
      (a.materias ? 'O plano é só de ' + a.materias.join(', ') + '. ' : '') + (PE.fezProva(a) ? 'Já fez a prova' + (PE.temDiag(a) && !PE.jaVisto(a) ? ': o plano começa pelo diagnóstico de cada matéria. ' : '. ') : '') + PE.jaFrase(a);
  }
  const MAT_NOMES = { 'economia': 'ECO', 'eco': 'ECO', 'história do brasil': 'HB', 'historia do brasil': 'HB', 'hb': 'HB', 'história mundial': 'HM', 'historia mundial': 'HM', 'hm': 'HM', 'política internacional': 'PI', 'politica internacional': 'PI', 'pi': 'PI', 'geografia': 'GEO', 'geo': 'GEO', 'direito interno': 'DIR', 'dir': 'DIR', 'dip': 'DIP', 'direito internacional': 'DIP', 'português': 'LP', 'portugues': 'LP', 'lp': 'LP' };
  const NOMES = Object.keys(MAT_NOMES).sort(function(x, y){ return y.length - x.length; });
  const palavra = function(t, n){ return new RegExp('(^|[^a-zà-ú])' + n + '($|[^a-zà-ú])').test(t); };
  const mat = function(s){ return s === 'LP' ? 'Português (gramática)' : s === 'LPL' ? 'Português (leitura)' : s === 'RED' ? 'Português (redação)' : PE.NOME[s].split(' · ')[0]; };

  // quantas matérias por vez o plano usa hoje, no estudo em sequência
  const vezHoje = function(a){ return PE.P && PE.P.porVez || PE.porVez(a); };
  // um ajuste: { tempo: { ECO: 0.2 }, manutencao: { GEO: true }, jeito: 'ciclos' | 'sequencia' | 'integrado', por_vez: 3, questoes_antes: true }; só o que veio muda
  function poe(b, s){
    const troca = function(campo, d, v){ b[campo] = Object.assign({}, b[campo]); Object.keys(d).forEach(function(k){ if(d[k]) b[campo][k] = v || d[k]; else delete b[campo][k]; }); };
    if(s.tempo) troca('ajusteDir', s.tempo);
    if(s.manutencao) troca('manutencao', s.manutencao, true);
    if(s.jeito) b.modo = s.jeito;
    if(s.por_vez || s.jeito === 'sequencia') b.porVez = s.por_vez || b.porVez || PE.porVezSug(b);
    if(s.questoes_antes != null) b.qAntes = s.questoes_antes;
  }
  // o ajuste muda alguma coisa no plano de agora?
  function muda(a, s){
    const t = s.tempo || {}, m = s.manutencao || {};
    return Object.keys(t).some(function(k){ return t[k] !== ((a.ajusteDir || {})[k] || 0); }) || Object.keys(m).some(function(k){ return m[k] !== !!(a.manutencao || {})[k]; }) ||
      !!s.jeito && s.jeito !== PE.modoEst(a) || !!s.por_vez && (s.jeito || PE.modoEst(a)) === 'sequencia' && s.por_vez !== vezHoje(a) || s.questoes_antes != null && s.questoes_antes !== !!a.qAntes;
  }
  const tem = function(o){ return !!o && Object.keys(o).length > 0; };
  const soNota = function(s){ return !tem(s.tempo) && !tem(s.manutencao) && !s.jeito && !s.por_vez && s.questoes_antes == null; };
  // põe o ajuste no plano da tela e devolve o que vai para o banco
  function aplica(s, nota){
    const a = PE.A(), m = { nota: nota };
    // o plano em andamento não reinicia: a mudança de jeito vale a partir de hoje e fica marcada no Cronograma
    if(s.jeito || s.por_vez){
      const de = PE.modoEst(a), k0 = vezHoje(a), NM = { ciclos: 'ciclos', sequencia: 'sequência', integrado: 'integrado' };
      const desenha = PE.render; PE.render = function(){};
      try { PE.mudarPlano(a, { tipo: 'ciclos', titulo: s.jeito && s.jeito !== de ? 'Do estudo ' + (de === 'integrado' ? '' : 'em ') + NM[de] + ' para ' + ({ ciclos: 'os ciclos', sequencia: 'o estudo em sequência', integrado: 'o integrado' })[s.jeito] : 'De ' + k0 + ' para ' + s.por_vez + ' matérias por vez', txt: 'ajuste da diretora pedagógica', aplica: function(b){ poe(b, s); } }); } finally { PE.render = desenha; }
      const u = (a.mudancas || []).slice(-1)[0]; if(u && u.em === PE.HOJE && u.tipo === 'ciclos' && a.inicio < PE.HOJE) m.mudanca = u;
    } else if(!soNota(s)){ poe(a, s); PE.recalcular(null, true); }
    if(s.tempo) m.pesos = pesosDe(a);
    if(s.manutencao) m.manutencao = manDe(a);
    if(s.jeito || s.por_vez || s.questoes_antes != null) m.respostas = Object.assign({}, s.jeito ? { modo: s.jeito } : {}, a.modo === 'sequencia' && (s.jeito || s.por_vez) ? { porVez: a.porVez } : {}, s.questoes_antes != null ? { qAntes: s.questoes_antes } : {});
    return m;
  }

  // ── os botões prontos: cada um é um pedido simples, entendido por regras, e vale na hora ──
  function entende(txt, a){
    const t = txt.toLowerCase(), n = NOMES.find(function(x){ return palavra(t, x); }), sig = n ? MAT_NOMES[n] : null, nome = sig && PE.NOME[sig].split(' · ')[0];
    if(/integrad/.test(t)) return { s: { jeito: 'integrado' }, nota: 'O plano mudou para o estudo integrado.' };
    if(/sequ[êe]ncia/.test(t)){ const k = PE.porVezSug(a); return { s: { jeito: 'sequencia', por_vez: k }, nota: 'O plano passou a andar em sequência: ' + k + ' matérias por vez. Quando uma termina, a próxima da fila entra.' }; }
    if(/^[234] mat/.test(t)) return { s: { por_vez: +t[0] }, nota: 'O seu plano passou a ter ' + t[0] + ' matérias por vez.' };
    if(/ciclo/.test(t)) return { s: { jeito: 'ciclos' }, nota: 'O plano mudou para ciclos.' };
    if(/quest(ões|oes) antes/.test(t)){ const liga = !/deslig/.test(t); return { s: { questoes_antes: liga }, nota: 'Lembrete de questões antes de ler: ' + (liga ? 'ligado' : 'desligado') + '.' }; }
    if(sig && /manuten/.test(t)){ const liga = !/tire/.test(t), x = {}; x[sig] = liga; return { s: { manutencao: x }, nota: nome + (liga ? ' em modo manutenção: só questões, revisão e discursivas.' : ' voltou ao estudo completo.') }; }
    const mais = !/menos/.test(t), q = {}; q[sig] = mais ? 'um_pouco_mais' : 'um_pouco_menos';
    const x = acerta(a, { quanto: q });
    return x ? { s: x, nota: nome + (mais ? ' ganhou tempo na semana.' : ' perdeu um pouco de tempo na semana.') } : { ja: semFolga(mais, nome, sig, a) };
  }
  // a semana que alguém arrumou em blocos fica como está: o peso só decide a semana que o plano monta
  const naMao = function(a, sig){ const s = PE.P.semanas.find(function(x){ return PE.BLOCOS.mexida(a, x) && x.sem.some(function(d){ return d.some(function(q){ return q.sig === sig; }); }); }), u = s && PE.BLOCOS.ultima(a); return s ? { nome: s.nome, por: !u ? '' : (u.quem === 'diretora' ? ' pela equipe' : ' por ' + primeiro(a.nome)) + ', em ' + PE.dataCurta(u.em).slice(0, 5) } : null; };
  const semFolga = function(mais, nome, sig, a){
    const m = naMao(a, sig);
    if(m) return 'A semana de "' + esc(m.nome) + '" foi arrumada bloco a bloco' + esc(m.por) + ', e este ajuste não mexe nela. Para dar ' + (mais ? 'mais' : 'menos') + ' tempo a ' + esc(nome) + ', puxe a borda do bloco em "A semana de ' + esc(primeiro(a.nome)) + '". Nada foi gravado.';
    return 'A semana não muda: com as horas de hoje, ' + (mais ? 'não cabe mais um bloco de ' : 'não dá para tirar um bloco de ') + esc(nome) + '. Nada foi gravado.';
  };
  // A semana é feita de blocos de cerca de 1 hora, e o desenho dela tem limites (dias iguais, idiomas, sessão da discursiva):
  // um ajuste no peso pode não mudar nada. A conta das horas com um ajuste fica guardada enquanto o plano é o mesmo
  function horasCom(a, s){
    if(soNota(s)) return medeMats(PE.P).h;
    const k = ST.sala + '|' + S.versao, c = S.medida && S.medida.k === k ? S.medida : S.medida = { k: k, v: {} }, n = JSON.stringify([s.tempo, s.manutencao, s.jeito, s.por_vez]);
    return c.v[n] || (c.v[n] = medeMats(PE.simulaMudanca(a, { aplica: function(b){ poe(b, s); } }).P).h);
  }
  // s.quanto = { ECO: 'um_pouco_mais' }: acha o primeiro valor (em passos de 0,2, até 1 para cada lado) que de fato dá ou tira
  // tempo da matéria; "bem" pede uns dois blocos. Quem perde vem antes, para abrir o espaço de quem ganha. Devolve o ajuste
  // com s.tempo = { ECO: 0.4 }, ou nulo se a semana não muda
  function acerta(a, s){
    if(!s.quanto) return s;
    const o = { manutencao: s.manutencao, jeito: s.jeito, por_vez: s.por_vez, questoes_antes: s.questoes_antes }, tempo = {};
    const com = function(k, v){ const x = Object.assign({}, o, { tempo: Object.assign({}, tempo) }); if(k) x.tempo[k] = v; return x; };
    const mais = function(k){ return /mais/.test(s.quanto[k]); };
    Object.keys(s.quanto).sort(function(x, y){ return mais(x) - mais(y); }).forEach(function(k){
      const q = s.quanto[k], at = (a.ajusteDir || {})[k] || 0; if(q === 'sem_ajuste'){ if(at) tempo[k] = 0; return; }
      const d = mais(k) ? 1 : -1, quer = /^bem/.test(q) ? 100 : 5, h0 = horasCom(a, com())[k] || 0; let ganho = 0;
      for(let n = 1; n <= 10 && ganho < quer; n++){
        const v = Math.round((at + d * n * 0.2) * 10) / 10; if(Math.abs(v) > 1) break;
        const g = d * ((horasCom(a, com(k, v))[k] || 0) - h0); if(g >= 5 && g > ganho){ ganho = g; tempo[k] = v; }
      }
    });
    if(Object.keys(tempo).length) o.tempo = tempo;
    return soNota(o) ? null : o;
  }
  // as matérias que aceitam ajuste de tempo, por fase: as do ciclo ou, no integrado, todas (idiomas e revisão têm lugar fixo)
  function matsTempo(P){ const L = [], foi = {}; P.semanas.forEach(function(s){ const n = s.mats.map(function(m){ return m.sig; }).filter(function(k){ return !foi[k] && PE.MATS.concat('LPL', 'RED').indexOf(k) >= 0; }); n.forEach(function(k){ foi[k] = 1; }); if(n.length) L.push(n); }); return L; }
  // onde cabe mexer: o que cada matéria ganha ou perde por semana com um ajuste de meio caminho. Cada ciclo tem a sua semana:
  // uma conta serve para uma matéria de cada ciclo
  async function ondeCabe(a, aqui){
    const h0 = medeMats(PE.P).h, sobe = [], desce = [], fixa = [], at = a.ajusteDir || {}, porFase = matsTempo(PE.P).map(function(l){ return l.filter(function(k){ return h0[k] && !PE.emManutencao(a, k); }); });
    const voltas = a.modo === 'ciclos' ? Array.from({ length: Math.max.apply(null, porFase.map(function(l){ return l.length; }).concat(0)) }, function(_, i){ return porFase.map(function(l){ return l[i]; }).filter(Boolean); }) : porFase.flat().map(function(k){ return [k]; });
    for(const ks of voltas) for(const v of [0.6, -0.6]) await S.local(function(){
      if(!aqui()) return; const t = {}; ks.forEach(function(k){ t[k] = Math.max(-1, Math.min(1, Math.round(((at[k] || 0) + v) * 10) / 10)); });
      const h = horasCom(a, { tempo: t }); ks.forEach(function(k){ const g = (h[k] || 0) - h0[k]; if(g * v >= 3) (v > 0 ? sobe : desce).push(mat(k) + ' (' + hm(Math.abs(g)) + ')'); else if(v > 0) fixa.push(mat(k)); });
    });
    return 'Com as horas de hoje, cabe dar mais tempo a: ' + (sobe.join(', ') || 'nenhuma matéria') + '. Não cabe mais um bloco de: ' + (fixa.join(', ') || 'nenhuma') + '. Dá para tirar tempo de: ' + (desce.join(', ') || 'nenhuma matéria') + '. (Entre parênteses, quanto muda por semana.)';
  }
  const andou = function(de, para){ return PE.dataCurta(de) + ' → ' + PE.dataCurta(para); };
  // grava o ajuste e conta o que andou (ef = o efeito calculado antes de aplicar). Devolve se gravou
  function faz(s, nota, ef){
    const k = ST.sala, a = PE.A(), y = window.scrollY, m = aplica(s, nota);
    const resp = soNota(s) ? 'Nota enviada. ' + esc(primeiro(a.nome)) + ' lê no alto do plano.'
      : 'Feito.' + (ef ? ' ' + esc(nota) + ' ' + ef.join('. ') + '.' : '') + (s.jeito || s.por_vez ? ' Vale a partir de hoje, e o que já foi estudado fica.' : '') + ' O aluno vai ver a nota no plano' + (m.mudanca ? ' e a marca no Cronograma' : '') + '.';
    ST.manNota = null;
    const p = grava(m).then(function(ok){ if(ok){ S.chat[k].push({ ia: 1, t: resp }); PE.render(); window.scrollTo(0, y); foca(); } return ok; });
    window.scrollTo(0, y); return p;
  }
  PE.SALA = { acerta: acerta, efeitoDe: efeitoDe, faz: faz, semFolga: semFolga, medeMats: medeMats, mat: mat, primeiro: primeiro };      // o relatório (peso.js)
  PE.ACOES.chatSug = function(b){
    const a = PE.A(), chat = S.chat[ST.sala]; if(S.indo || !chat) return;
    escreve = false; chat.push({ t: esc(b.dataset.v) });
    const x = entende(b.dataset.v, a); if(x.ja){ chat.push({ ia: 1, t: x.ja }); PE.render(); return; }
    faz(x.s, x.nota, efeitoDe(a, x.s));
  };

  // ── o efeito de uma sugestão, antes de aplicar: a conta é do motor, não da resposta ──
  // as horas por semana de cada matéria (na primeira fase em que ela aparece) e o último dia de leitura, aula ou estudo dela
  function medeMats(P){
    const h = {}, f = {};
    P.semanas.forEach(function(s){ const x = {}; s.sem.forEach(function(d){ d.forEach(function(q){ x[q.sig] = (x[q.sig] || 0) + q.min; }); }); Object.keys(x).forEach(function(k){ if(h[k] == null) h[k] = x[k]; }); });
    P.dias.forEach(function(d){ d.sessoes.forEach(function(s){ s.itens.forEach(function(i){ if(!PE.TIPOS_MANUTENCAO[i.t.tipo]) f[i.t.sig] = d.data; }); }); });
    return { h: h, f: f };
  }
  function efeitoDe(a, s){
    if(soNota(s)) return [];
    const x = PE.simulaMudanca(a, { aplica: function(b){ poe(b, s); } }), P0 = PE.P, P1 = x.P, A = medeMats(P0), B = medeMats(P1), L = [];
    const alvo = Object.keys(Object.assign({}, s.tempo, s.manutencao)), d = function(k){ return A.f[k] && B.f[k] ? PE.difDias(A.f[k], B.f[k]) : 0; };
    alvo.forEach(function(k){
      const c = [], man = (s.manutencao || {})[k];
      if(man != null) c.push(man ? 'fica com questões, revisão e discursivas' : 'volta a ter leitura, aulas e estudo pelo material');
      if(A.h[k] && B.h[k] && Math.abs(A.h[k] - B.h[k]) >= 5) c.push('de ' + hm(A.h[k]) + ' para ' + hm(B.h[k]) + ' por semana');
      if(d(k) && !man) c.push('o estudo termina em ' + andou(A.f[k], B.f[k]));
      if(c.length) L.push('<b>' + esc(mat(k)) + '</b>: ' + c.join('; '));
    });
    // o que se cede em troca: as duas matérias que mais atrasam
    if(alvo.length){
      const perde = Object.keys(B.f).filter(function(k){ return alvo.indexOf(k) < 0 && d(k) >= 7; }).sort(function(p, q){ return d(q) - d(p); }).slice(0, 2);
      if(perde.length) L.push('Em troca, ' + perde.map(function(k){ return esc(mat(k)) + ' termina ' + (d(k) < 60 ? d(k) + ' dias' : PE.meses(d(k))) + ' depois'; }).join(' e '));
    }
    if(s.jeito || s.por_vez) L.push(P1.fases.filter(function(f){ return f.fim >= PE.HOJE; }).slice(0, PE.ehEtapa(P1.fases[P1.fases.length - 2]) ? 8 : 4).map(function(f){ return '<b>' + esc(f.nome) + '</b> até ' + PE.dataCurta(f.fim); }).join('; '));
    else P1.fases.filter(function(f){ return f.tipo !== 'final'; }).forEach(function(f){ const o = P0.fases.find(function(z){ return z.nome === f.nome; }); if(o && o.fim !== f.fim && L.length < 5) L.push('<b>' + esc(f.nome) + '</b>: fim em ' + andou(o.fim, f.fim)); });
    L.push(P0.fim !== P1.fim ? 'Fim do plano: ' + andou(P0.fim, P1.fim) : L.length ? 'O fim do plano continua em ' + PE.dataCurta(P0.fim) : 'Nenhuma data muda');
    return L;
  }

  // ── a conversa livre ──
  const semHtml = function(h){ return new DOMParser().parseFromString(String(h), 'text/html').body.textContent; };
  const paras = function(t){ return String(t).split(/\n+/).filter(Boolean).map(function(x){ return '<p>' + esc(x) + '</p>'; }).join(''); };
  // só as sugestões da última resposta que trouxe alguma continuam abertas: as de antes ficam como registro
  const ultimaSug = function(chat){ for(let i = chat.length - 1; i >= 0; i--) if(chat[i].sug) return i; return -1; };
  function msgHtml(m, i, chat, a){
    let h = '<div class="pe-msg ' + (m.ia ? 'ia' : 'eu') + '">' + (m.quem ? '<span class="pe-msg-q">' + esc(m.quem) + '</span>' : '') + m.t + '</div>';
    if(!m.sug) return h;
    const viva = !m.antiga && i === ultimaSug(chat);
    if(!viva) return h + '<div class="pe-sug-reg">' + m.sug.map(function(x){ return esc(x.titulo) + (x.feita ? ' <span class="pe-tag ok">aplicada</span>' : ''); }).join('<br>') + '</div>';
    return h + m.sug.map(function(x, j){
      const v = i + '.' + j, n = esc(primeiro(a.nome)), par = S.indo || S.pensa[ST.sala] ? ' disabled' : '';
      if(x.feita) return '<div class="pe-sug feita"><div class="pe-sug-h"><b>' + esc(x.titulo) + '</b><span class="pe-tag ok">' + (x.reabrir || soNota(x.s) ? 'enviada' : 'aplicada') + '</span></div></div>';
      if(x.reabrir) return '<div class="pe-sug"><div class="pe-sug-h"><b>' + esc(x.titulo) + '</b></div><p class="pe-sug-ef">' + n + ' recebe o formulário de volta, já preenchido, com a nota, e o pedido volta para cá depois.</p>' +
        '<label class="pe-mini" for="sug' + v + '">Nota para ' + n + '</label><textarea class="pe-in" id="sug' + v + '" rows="4" maxlength="1000" data-escreve="sugNota" data-v="' + v + '">' + esc(x.nota) + '</textarea><div class="pe-acts"><button class="btn-ghost pe-sm" data-acao="sugReabre" data-v="' + v + '"' + par + '>Reabrir com esta nota</button></div></div>';
      // o plano mudou desde a conta (outra sugestão aplicada, por exemplo): refaz
      const so = !x.preso && soNota(x.s), vale = so || !x.preso && muda(a, x.s);
      if(vale && x.versao !== S.versao){ x.ef = efeitoDe(a, x.s); x.versao = S.versao; }
      return '<div class="pe-sug"><div class="pe-sug-h"><b>' + esc(x.titulo) + '</b></div>' + (!vale ? '<p class="pe-sug-ef">' + (x.preso || 'O plano já está assim.') + '</p>' :
        (so ? '' : '<ul class="pe-sug-ef">' + x.ef.map(function(l){ return '<li>' + l + '</li>'; }).join('') + '</ul>') +
        '<label class="pe-mini" for="sug' + v + '">Nota para ' + n + '</label><textarea class="pe-in" id="sug' + v + '" rows="3" maxlength="800" data-escreve="sugNota" data-v="' + v + '">' + esc(x.nota) + '</textarea>' +
        '<div class="pe-acts"><button class="btn-primary pe-sm" data-acao="sugAplica" data-v="' + v + '"' + par + '>' + (so ? 'Mandar a nota' : 'Aplicar') + '</button></div>') + '</div>';
    }).join('');
  }
  const acha = function(v){ const p = String(v).split('.'), m = (S.chat[ST.sala] || [])[+p[0]]; return m && m.sug && m.sug[+p[1]]; };
  PE.ACOES.sugNota = function(el){ const x = acha(el.dataset.v); if(x) x.nota = el.value; };
  PE.ACOES.sugAplica = function(b){
    const x = acha(b.dataset.v); if(!x || x.feita || S.indo) return;
    const nota = x.nota.trim(); if(!nota){ PE.toast('Escreva a nota: é por ela que o aluno sabe o que mudou.'); const c = PE.$('[data-escreve="sugNota"][data-v="' + b.dataset.v + '"]'); if(c) c.focus(); return; }
    escreve = false; faz(x.s, nota).then(function(ok){ if(ok){ x.feita = true; PE.render(); } });
  };
  PE.ACOES.sugReabre = function(b){ const x = acha(b.dataset.v); if(!x) return; PE.ACOES.reabrir(); PE.$('#reabNota').value = x.nota; };

  // o texto de um trecho da ficha, sem desenho, sem os textos dos exercícios e sem a correção deles
  function emTexto(html){
    const d = new DOMParser().parseFromString(html.replace(/<br>/g, '\n'), 'text/html');
    d.querySelectorAll('.pe-foto,details,.pe-vb-red .pe-vb-txt').forEach(function(e){ e.remove(); });
    d.querySelectorAll('dt').forEach(function(e){ e.append(': '); }); d.querySelectorAll('span,th,td,b').forEach(function(e){ e.append(' '); });
    d.querySelectorAll('dd,li,p,h3,tr,div,section').forEach(function(e){ e.append('\n'); });
    return d.body.textContent.replace(/[ \t]+/g, ' ').replace(/ +([,.;:)])/g, '$1').replace(/\s*\n\s*/g, '\n').trim();
  }
  // a ficha e o plano de agora, em texto: é o que a resposta tem para se basear. Vai só o primeiro nome
  function contextoDe(a, P){
    const m = medeMats(P), L = ['Aluno: ' + primeiro(a.nome) + '. Hoje: ' + PE.dataCurta(PE.HOJE) + '. Situação do pedido: ' + (SIT[a.pedido.status] || SIT.revisao)[0] + '.', '', 'A FICHA', emTexto(verbatim(a)),
      'Trabalho e compromissos na semana: ' + (PE.ordemSemana(a).map(function(d){ const n = PE.gradeMin(a.grade[d], 'w'); return n ? PE.DIAS[d] + ' ' + hm(n) : null; }).filter(Boolean).join(', ') || 'nenhum pintado') + '.', '',
      'O PLANO DE HOJE', semHtml(resumoIA(a, P)), emTexto(planoHtml(a, false)), 'Fases:'];
    P.fases.forEach(function(f){ L.push('- ' + f.nome + ': de ' + PE.dataCurta(f.ini) + ' a ' + PE.dataCurta(f.fim) + (f.tipo === 'estudo' ? ' (' + f.mats.map(mat).join(', ') + ')' : '')); });
    P.semanas.forEach(function(s){
      const x = {}; s.sem.forEach(function(d){ d.forEach(function(q){ x[q.sig] = (x[q.sig] || 0) + q.min; }); });
      const mao = PE.BLOCOS.mexida(a, s) ? naMao(a, (s.mats[0] || {}).sig) : null;
      L.push('Semana de "' + s.nome + '"' + (mao ? ' (arrumada bloco a bloco' + mao.por + ': o ajuste de tempo não muda esta semana; para mudar, a diretora puxa os blocos na própria Sala)' : '') + ':'); s.mats.forEach(function(q){ L.push('- ' + mat(q.sig) + ' [' + q.sig + ']: ' + (x[q.sig] ? hm(x[q.sig]) + ' por semana' : 'sem sessão fixa') + ', peso ' + dec(q.peso) + ((q.por || []).length ? ' (' + q.por.join('; ') + ')' : '')); });
      const fixo = Object.keys(x).filter(function(q){ return !s.mats.some(function(z){ return z.sig === q; }); }); if(fixo.length) L.push('- lugar fixo: ' + fixo.map(function(q){ return (PE.NOME[q] || q) + ' ' + hm(x[q]); }).join(', '));
    });
    L.push('Último dia de leitura, aula ou estudo de cada matéria: ' + todasMats(a).filter(function(s){ return m.f[s]; }).map(function(s){ return mat(s) + ' ' + PE.dataCurta(m.f[s]) ; }).join('; ') + '.');
    const p = pesosDe(a), g = Object.keys(manDe(a));
    L.push('Ajustes da equipe em vigor: ' + (Object.keys(p).map(function(s){ return mat(s) + ' ' + (p[s] > 0 ? '+' : '') + dec(p[s]); }).join('; ') || 'nenhum') + '. Em modo manutenção: ' + (g.map(mat).join(', ') || 'nenhuma') + '. Estudo: ' + PE.jeitoRot(a, P).toLowerCase() + (a.modo === 'sequencia' ? ' (fila: ' + PE.filaSeq(a).map(mat).join(', ') + ')' : '') + '. Sugestão do sistema para "em sequência", pelas horas da semana: ' + PE.porVezSug(a) + ' matérias por vez. Lembrete de questões antes de ler: ' + (a.qAntes ? 'ligado' : 'desligado') + '.');
    const n = S.notas().slice(-6); if(n.length) L.push('Notas que o aluno já recebeu: ' + n.map(function(x){ return (x.em ? PE.dataCurta(x.em) + ': ' : '') + x.t; }).join(' | '));
    return L.join('\n').slice(0, 28000);
  }
  // o que já foi dito, com as sugestões e o efeito que a tela calculou
  const ditas = function(chat){ return chat.slice(-16).map(function(m){
    const s = (m.sug || []).map(function(x){ return '"' + x.titulo + '"' + (x.preso ? ' (' + x.preso + ')' : x.ef && x.ef.length ? ' (efeito calculado: ' + x.ef.map(semHtml).join('; ') + ')' : '') + (x.feita ? ' [aplicada]' : ' [não aplicada]'); });
    return { de: m.ia ? 'resposta' : 'equipe', texto: (m.txt || semHtml(m.t)) + (s.length ? '\n[Sugestões mostradas: ' + s.join(' | ') + ']' : '') };
  }); };
  function deSugestoes(r){
    const L = (r.sugestoes || []).map(function(x){ return { titulo: x.titulo, nota: x.nota || '', s: { quanto: x.tempo, manutencao: x.manutencao && Object.keys(x.manutencao).reduce(function(o, k){ o[PE.SIG[k] || k] = x.manutencao[k]; return o; }, {}), jeito: x.jeito, por_vez: x.por_vez, questoes_antes: x.questoes_antes } }; });
    if(r.reabrir) L.push({ titulo: 'Reabrir o formulário', reabrir: true, nota: r.reabrir });
    return L.length ? L : null;
  }
  function conversa(txt){
    const k = ST.sala, a = PE.A(), chat = S.chat[k]; if(S.indo || S.pensa[k] || !chat) return;
    const aqui = function(){ return ST.sala === k && S.aberto === k && ST.aba === 'sala' && PE.A() === a; };
    const corpo = { contexto: contextoDe(a, PE.P), mats: matsTempo(PE.P).flat(), conversa: ditas(chat), mensagem: txt }, y = window.scrollY, minha = { t: paras(txt), txt: txt };
    if(S.exemplo(k)) corpo.exemplo = true; else corpo.plano_id = k;
    chat.push(minha); S.pensa[k] = true; S.rasc[k] = ''; PE.render(); window.scrollTo(0, y); foca();
    ondeCabe(a, aqui).then(function(l){ corpo.contexto += '\n' + l; return S.pergunta(corpo); }).then(async function(r){
      const sug = r.error ? null : deSugestoes(r);
      // o ajuste de cada sugestão, uma por vez, para a tela não parar
      for(const x of sug || []) if(x.s && x.s.quanto && aqui()) await S.local(function(){
        const y = aqui() ? acerta(a, x.s) : x.s; if(y){ x.s = y; return; }
        const q = Object.keys(x.s.quanto)[0]; x.preso = x.s.quanto[q] === 'sem_ajuste' ? 'O plano já está assim.' : semFolga(/mais/.test(x.s.quanto[q]), mat(q), q, a).replace(' Nada foi gravado.', '');
      });
      S.pensa[k] = false;
      if(r.error){ chat.splice(chat.indexOf(minha), 1); if(!S.rasc[k]) S.rasc[k] = txt; chat.push({ ia: 1, t: esc(r.mensagem) }); }
      else chat.push({ ia: 1, t: paras(r.resposta), txt: r.resposta, sug: sug });
      if(!aqui()) return;
      const y2 = window.scrollY; PE.render(); window.scrollTo(0, y2); foca();
    });
  }
  // a conversa dos outros dias, uma vez por pedido; se não vier, a Sala segue sem ela
  function antigas(id){
    if(S.exemplo(id) || S.lidas[id]) return; S.lidas[id] = true;
    S.conversas(id).then(function(l){
      if(!l.length || !S.chat[id]) return;
      const v = l.map(function(x){
        const dia = PE.dataCurta(PE.M.iso(new Date(x.criado_em)));
        if(x.de === 'equipe') return { t: paras(x.texto), txt: x.texto, quem: (x.por_nome ? primeiro(x.por_nome) + ', ' : '') + dia };
        return { ia: 1, t: paras(x.texto), txt: x.texto, antiga: true, sug: x.sugestoes ? x.sugestoes.map(function(q){ return { titulo: q.titulo }; }) : null };
      });
      S.chat[id].splice(1, 0, ...v); if(ST.sala === id && S.aberto === id) PE.render();
    }, function(e){ S.lidas[id] = false; console.warn('[sala] conversa', e && e.message); });
  }
  // a conversa rola até a última resposta, com o começo dela à vista
  function mostraFim(){
    const c = PE.$('#chatB'); if(!c) return;
    const u = PE.$$('.pe-msg', c).pop(); c.scrollTop = c.scrollHeight;
    if(u){ const d = u.getBoundingClientRect().top - c.getBoundingClientRect().top; if(d < 8) c.scrollTop += d - 8; }
  }
  // quem escreve continua no campo depois da resposta (o Enter envia, com Shift muda de linha: plano-telas.js)
  let escreve = false;
  function foca(){ const i = PE.$('#chatIn'); if(i && escreve){ i.focus({ preventScroll: true }); i.setSelectionRange(i.value.length, i.value.length); } }
  PE.ACOES.chatRasc = function(el){ if(ST.sala) S.rasc[ST.sala] = el.value; };
  PE.ACOES.chatEnvia = function(){ const i = PE.$('#chatIn'), t = i && i.value.trim(); if(t){ escreve = true; conversa(t); } };

  // ── "Ver como o aluno vê": as três telas dele, com uma faixa. Nada do que se mexer aqui fica gravado ──
  PE.ACOES.comoAluno = function(){ S.modo('aluno', PE.A().nome); PE.ir('plano'); };
  PE.ACOES.voltaFicha = function(){ PE.fechaTudo(); S.modo('sala'); ST.aba = 'sala'; ST.rasc = {}; PE.render(); window.scrollTo(0, 0); abre(ST.sala, true); };
  const naoAqui = function(){ PE.toast('Aqui é só para ver. No plano do aluno, este botão funciona.'); };
  PE.ACOES.pedir = naoAqui; PE.ACOES.mentor = naoAqui;
  PE.abrePedido = abre; PE.planoHtml = planoHtml; PE.AJUSTES = AJUSTES;      // a aba Prazo do painel mostra a mesma conta
})();
