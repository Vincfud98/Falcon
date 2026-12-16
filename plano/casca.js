/* Falcon · Plano de estudos · a casca (12/12/2026, etapa 2): as abas, a troca de tela, as ações por data-acao, a janela, o
   painel lateral, o aviso curto e o que salva sozinho. Vem depois de base.js e antes das telas; quem chama é plano-telas.js.
   O que se guarda no banco (aluno.planos) são as respostas; as datas são recalculadas (motor.js).
   Com ctx.soLer (a Sala da diretora, no painel, e os planos de exemplo), o plano é de outra pessoa: calcula e mostra igual, e nada se grava por aqui. */
(function(){
  'use strict';
  const PE = window.PlanoPE, D = window.PlanoDados, ctx = D.ctx, esc = PE.esc, ST = PE.ST;
  PE.TELAS = {}; PE.ACOES = {}; PE.OUVE = {};

  // ── as abas e o endereço ──
  const ABAS = [['plano', 'Meu plano', '#/plano'], ['crono', 'Cronograma', '#/plano/cronograma'], ['form', 'Formulário', '#/plano/formulario']];
  function abas(){ return ABAS.map(function(x){ const on = ST.aba === x[0]; return '<button type="button" class="prov-tab' + (on ? ' is-on' : '') + '" data-acao="aba" data-v="' + x[0] + '"' + (on ? ' aria-current="page"' : '') + '>' + x[1] + '</button>'; }).join(''); }
  function endereco(){
    const b = ABAS.find(function(x){ return x[0] === ST.aba; })[2];
    return ST.aba === 'form' ? b + '/' + PE.FORM_IDS[ST.form] : b;
  }
  // a troca de aba e de passo entra no "voltar" do navegador sem redesenhar a página inteira
  function poeEndereco(){ const u = endereco(); if(location.hash !== u && location.hash.indexOf('#/plano') === 0) history.pushState(null, '', u); }
  PE.render = function(){
    const el = PE.$('#peTela');
    if(el){
      const ab = PE.$('#peAbas'); if(ab) ab.innerHTML = abas();
      el.innerHTML = '';
      (PE.TELAS[ST.aba] || PE.TELAS.plano)(el);
    }
    PE.casas();                              // o bloco do Início e a Rotina (rotina.js), se a página aberta for uma delas
    PE.gravaDepois();                        // toda mudança redesenha a tela: é aqui que nenhuma fica sem salvar (só grava se algo mudou)
  };
  PE.ir = function(aba){ ST.aba = ABAS.some(function(x){ return x[0] === aba; }) ? aba : 'plano'; poeEndereco(); if(ST.aba === 'form') PE.marcaPasso(); PE.render(); window.scrollTo(0, 0); };
  PE.ACOES.aba = function(b){ PE.ir(b.dataset.v); };
  PE.ACOES.irPasso = function(b){ PE.fecharDrawer(); PE.irForm(b.dataset.v); };
  PE.marcaPasso = function(){ G.passo = PE.FORM_IDS[ST.form]; poeEndereco(); PE.gravaDepois(); };

  // ── janela (o .modal-backdrop do app), painel lateral e aviso curto: ficam no body ──
  function no(id, cls, tag){ let e = document.getElementById(id); if(!e){ e = document.createElement(tag || 'div'); e.id = id; document.body.appendChild(e); } e.className = cls; return e; }
  const mod = no('peModal', 'modal-backdrop pe-janela'), dw = no('peDrawer', 'pe-drawer', 'aside'), tst = no('peToast', 'pe-toast pe-flutua');
  mod.innerHTML = ''; dw.innerHTML = ''; tst.setAttribute('role', 'status');
  PE.modal = function(titulo, corpo, larga){
    mod.innerHTML = '<div class="modal' + (larga ? ' pe-larga' : '') + '" role="dialog" aria-modal="true"><div class="modal-header"><div><div class="s-label">' + esc(titulo[0]) + '</div><h2 style="font-family:var(--serif);font-weight:300;font-size:1.6rem;margin:.3rem 0 0">' + esc(titulo[1]) + '</h2></div>' +
      '<button class="modal-close" data-acao="fecharModal" aria-label="Fechar">&times;</button></div><div class="modal-body">' + corpo + '</div></div>';
    mod.classList.add('active');
  };
  PE.ACOES.fecharModal = function(){ mod.classList.remove('active'); mod.innerHTML = ''; };
  PE.drawer = function(html){ dw.innerHTML = '<button class="x" data-acao="fecharDrawer" aria-label="Fechar">&times;</button>' + html; requestAnimationFrame(function(){ dw.classList.add('on'); }); };
  PE.fecharDrawer = PE.ACOES.fecharDrawer = function(){ dw.classList.remove('on'); };
  PE.fechaTudo = function(){ PE.fecharDrawer(); PE.ACOES.fecharModal(); tst.classList.remove('on'); };
  let tt = null;
  PE.toast = function(msg){ tst.textContent = msg; tst.classList.add('on'); clearTimeout(tt); tt = setTimeout(function(){ tst.classList.remove('on'); }, 4200); };

  // cabeçalho de seção no padrão do Início, e a seção que recolhe (o estado fica em ST.abrir['s:' + chave])
  PE.sec = function(titulo, dica){ return '<div class="ini-sec-h pe-sec"><span>' + esc(titulo) + '</span><i></i>' + (dica ? '<span class="ini-hint">' + esc(dica) + '</span>' : '') + '</div>'; };
  PE.secAbre = function(chave, titulo, dica, padrao){
    const k = 's:' + chave, aberto = ST.abrir[k] != null ? ST.abrir[k] : !!padrao;
    return { aberto: aberto, h: '<button class="ini-sec-h pe-sec pe-sec-abre' + (aberto ? ' on' : '') + '" data-acao="secAbre" data-v="' + esc(k) + '" aria-expanded="' + aberto + '">' +
      '<span class="pe-g-ab' + (aberto ? ' on' : '') + '"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 6 15 12 9 18"/></svg></span>' +
      '<span>' + esc(titulo) + '</span><i></i>' + (dica ? '<span class="ini-hint">' + esc(dica) + '</span>' : '') + '<span class="pe-sec-acao">' + (aberto ? 'recolher' : 'abrir') + '</span></button>' };
  };
  PE.ACOES.secAbre = function(b){ const k = b.dataset.v; ST.abrir[k] = b.getAttribute('aria-expanded') !== 'true'; const y = window.scrollY; PE.render(); window.scrollTo(0, y); };
  // dias úteis (para o prazo da diretora): pula sábado, domingo e feriados nacionais
  PE.diasUteis = function(desde, n){ let d = PE.M.D(desde), c = 0; while(c < n){ d = PE.M.soma(d, 1); if(d.getDay() !== 0 && d.getDay() !== 6 && !PE.M.feriado(d)) c++; } return PE.M.iso(d); };
  PE.uteisEntre = function(a, b){ let d = PE.M.D(a), c = 0; while(PE.M.iso(d) < b){ d = PE.M.soma(d, 1); if(d.getDay() !== 0 && d.getDay() !== 6 && !PE.M.feriado(d)) c++; } return c; };
  PE.CHECK = '<svg viewBox="0 0 24 24"><polyline points="4 12 10 18 20 6"/></svg>';

  // ── a pessoa: as respostas do banco + o que a plataforma sabe dela ──
  // o que NÃO vai nas respostas: é do perfil, do servidor ou de outra coluna
  const FORA = { nome: 1, foto: 1, pedido: 1, mudancas: 1, _epocas: 1, naoDeu: 1, extras: 1, emParte: 1, adiantadas: 1, reg: 1, ajusteDir: 1, manutencao: 1, pesoCai: 1 };
  const clona = function(x){ return x == null ? x : JSON.parse(JSON.stringify(x)); };
  function pedidoDe(p){
    if(!p) return { status: 'rascunho' };
    const aj = p.ajustes || {}, r = { status: p.situacao === 'rascunho' && aj.reaberto_em ? 'reaberto' : p.situacao, em: p.enviado_em, ate: p.liberar_em, liberadoEm: p.liberado_em, ajustes: (aj.textos || []).map(function(x){ return typeof x === 'string' ? x : x.t; }).filter(Boolean) };
    if(p.liberado_em) r.por = p.liberado_por || 'liberação automática';
    if(r.status === 'reaberto'){ r.reabertoEm = aj.reaberto_em; r.notaReab = aj.nota || ''; }
    return r;
  }
  PE.pedidoDe = pedidoDe;
  // as notas de prova que a pessoa já lançou na página Provas, no formato do formulário
  function notasDe(notas){
    const sig = {}; (D.catalogo.materias || []).forEach(function(m){ sig[String(m.nome).toLowerCase()] = m.sig; });
    return (notas || []).filter(function(n){ return PE.PROVA[n.ano]; }).map(function(n){
      const m = n.materias, linhas = {}, ok = m && PE.MODOS_NOTA.some(function(x){ return x.k === m.modo && x.mat; }) &&
        (m.linhas || []).every(function(l){ const s = sig[String(l.secao).toLowerCase()]; if(!s || linhas[s]) return false; linhas[s] = l.b != null ? { a: l.a, b: l.b } : { a: l.a }; return true; });
      return PE.normalizaProva(ok && Object.keys(linhas).length ? { ano: n.ano, modo: m.modo, linhas: linhas } : { ano: n.ano, modo: 'pct', total: n.pct != null ? Math.round(n.pct * 10) / 10 : null, linhas: {} });
    });
  }
  function numeros(n){
    const de = {}; Object.keys(D.UN_ID).forEach(function(k){ de[D.UN_ID[k]] = k; });
    const un = {}; Object.keys((n || {}).un || {}).forEach(function(id){ if(de[id]) un[de[id]] = n.un[id]; });
    PE.NUM = { un: un, tema: (n || {}).tema || {}, flash: ctx.flash() };
  }
  function monta(r){
    const a = PE.pessoaNova(), p = r.plano, conta = ctx.conta();
    numeros(r.numeros); PE.FEITO = r.feito || {};
    // os livros escritos à mão pelos alunos: os que a equipe já pôs na Bibliografia viram a obra; os outros aparecem na busca
    const etq = (r.etiquetas || []).map(function(e){ return { t: e[0], mats: e[1] || [], obra: e[2], n: e[3] || 0 }; }), limpo = PE.chaveLivro;
    PE.ADM.livrosEtiqueta = etq.filter(function(e){ return !e.obra; });
    if(p){ Object.assign(a, clona(p.respostas)); a._epocas = p.epocas && p.epocas.length ? clona(p.epocas) : null; a.mudancas = clona(p.mudancas || []); PE.juntaSobras(PE.abre24(a)); }
    // o que a diretora ajustou na Sala: o peso das matérias na semana, o modo manutenção e o peso do que cai na leitura
    const aj = (p && p.ajustes) || {}; a.ajusteDir = clona(aj.pesos || {}); a.manutencao = clona(aj.manutencao || {}); a.pesoCai = clona(aj.pesoCai || null);
    if(etq.some(function(e){ return e.obra; })) a.livros = (a.livros || []).map(function(l){ const e = l.livre && etq.find(function(x){ return x.obra && limpo(x.t) === limpo(l.livre); }); return e && PE.livroDe(e.obra) ? { id: e.obra } : l; });
    a.nome = conta.nome || ''; a.foto = conta.foto || ''; a.pedido = pedidoDe(p);
    a.naoDeu = {}; a.extras = {}; a.reg = {};
    (r.dias || []).forEach(function(d){ a.reg[d.dia] = { marcas: d.marcas || {}, foto: d.foto || null, obs: d.obs || null, registrado: !!d.registrado, fechado: !!d.fechado }; });
    PE.mexeuNoPassado();
    // o plano começa quando a pessoa começa: até ela abrir o plano liberado (ou marcar a primeira tarefa), o primeiro dia
    // acompanha a data de hoje, e nada atrasa
    if(!a.comecou && a.inicio < PE.HOJE) PE.novoComeco(a);
    if(!a.comecou && a.pedido.status === 'liberado' && a.inicio <= PE.HOJE && PE.temHoras(a)) a.comecou = PE.HOJE;
    // enquanto é rascunho, o plano acompanha também o que a pessoa tem e já fez na Falcon
    if(a.pedido.status === 'rascunho'){
      if(!a._falconEscolheu){ a.falcon = {}; PE.MATS.forEach(function(s){ if(ctx.temMateria(D.SIG_ID[s])) a.falcon[s] = true; }); }
      if(!a._bancoEscolheu) a.banco = ctx.banco();
      a.feitos = {}; Object.keys(PE.NUM.tema).forEach(function(c){ a.feitos[c] = PE.NUM.tema[c][0]; });
      if(a.flash === 'falcon' && PE.NUM.flash != null) a.cartoes = PE.NUM.flash;
      if(!a._notasLidas && !(a.provas || []).length && (r.notas || []).length){ a.provas = notasDe(r.notas); a._notasLidas = true; }
    }
    else cartoesDe(a);
    PE.PERSONAS = { eu: a }; ST.persona = 'eu'; ST.rasc = {};
    return a;
  }
  // o título sem acento nem pontuação, como no banco (aluno._plano_chave_livro)
  PE.chaveLivro = function(t){ return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
  PE.novoComeco = function(a){ a.inicio = PE.HOJE; a._epocas = null; a._vigente = null; a.fotos = {}; a.mudancas = []; };
  // o tempo dos flashcards segue a pilha da pessoa: uma média que anda um pouco por dia, e o plano só muda quando ela
  // passa para outra faixa de 5 minutos (senão as datas dançariam todo dia com a pilha)
  function cartoesDe(a){
    if(a.flash !== 'falcon' || !PE.NUM || PE.NUM.flash == null || a.cartoesEm === PE.HOJE) return;
    const fl = (PE.FEITO[PE.HOJE] || {}).fl, hoje = PE.NUM.flash + (fl ? fl[1] : 0), media = (a.cartoesMedia != null ? a.cartoesMedia : a.cartoes) * 0.8 + hoje * 0.2;
    a.cartoesMedia = Math.round(media * 10) / 10; a.cartoesEm = PE.HOJE;
    if(PE.flashTempo(Object.assign({}, a, { cartoes: Math.round(media) })).total !== PE.flashTempo(a).total) a.cartoes = Math.round(media);
  }
  PE.planoId = function(){ return G.id; };

  // ── salvar sozinho ──
  // G.base = o que está no banco, campo por campo: só vai o que mudou; e, se outro aparelho gravou antes, junta os dois
  const G = { id: null, versao: 0, passo: null, base: null, estado: 'salvo', t: null, indo: null, erros: 0 };
  const CAMPOS = ['epocas', 'mudancas', 'resumo', 'passo'];
  function respostas(){ const a = PE.A(), o = {}; Object.keys(a).forEach(function(k){ if(!FORA[k] && a[k] !== undefined) o[k] = a[k]; }); return o; }
  function resumo(){
    const a = PE.A(), P = PE.P; if(!P || !PE.temHoras(a)) return {};
    return { inicio: a.inicio, fim: P.fim, horas: PE.horasSemana(a), modo: a.planoModo, duracao: a.duracao || null, materias: a.materias || null, fases: P.fases.map(function(f){ return [f.nome, f.ini, f.fim]; }) };
  }
  PE.resumoPlano = resumo;
  function tudo(){ const a = PE.A(); return { respostas: respostas(), epocas: a._epocas || [], mudancas: a.mudancas || [], resumo: resumo(), passo: G.passo }; }
  // o banco devolve as chaves de um objeto noutra ordem: a comparação é sempre com elas em ordem (PE.canon, base.js)
  function fotoDe(t){ const r = {}; Object.keys(t.respostas).forEach(function(k){ r[k] = PE.canon(t.respostas[k]); }); const f = { respostas: r }; CAMPOS.forEach(function(c){ f[c] = PE.canon(t[c]); }); return f; }
  function chavesMudadas(f, b){ return Array.from(new Set(Object.keys(f.respostas).concat(Object.keys(b.respostas)))).filter(function(k){ return f.respostas[k] !== b.respostas[k]; }); }
  function mudou(){
    if(!G.base || ctx.soLer) return null;
    const t = tudo(), f = fotoDe(t), r = chavesMudadas(f, G.base).length > 0, c = CAMPOS.filter(function(x){ return f[x] !== G.base[x]; });
    // sem linha no banco ainda, ela nasce na primeira resposta (olhar os passos não cria nada)
    return (G.id ? r || c.length : r) ? { t: t, f: f, r: r, c: c } : null;
  }
  PE.salvoTxt = function(){ return { salvo: G.id ? 'Salvo' : 'Tudo se salva sozinho', salvando: 'Salvando…', erro: 'Ainda não salvou: confira a internet. Vou tentar de novo.' }[G.estado]; };
  function estado(e){ G.estado = e; const s = PE.$('#peSalvo'); if(s){ s.textContent = PE.salvoTxt(); s.classList.toggle('erro', e === 'erro'); } }
  PE.porSalvar = function(){ return !!(G.indo || mudou()); };
  PE.gravaDepois = function(ms){ clearTimeout(G.t); if(ctx.soLer) return; G.t = setTimeout(PE.grava, ms || 800); };
  PE.grava = function(){
    clearTimeout(G.t);
    if(G.indo) return G.indo.then(function(ok){ return ok ? PE.grava() : ok; });
    const m = mudou(); if(!m) { if(G.estado !== 'salvo') estado('salvo'); return Promise.resolve(true); }
    estado('salvando');
    const q = ctx.sb.schema('aluno').from('planos');
    const pedido = G.id ? (function(){ const c = {}; if(m.r) c.respostas = m.t.respostas; m.c.forEach(function(x){ c[x] = m.t[x]; }); return q.update(c).eq('id', G.id).eq('versao', G.versao).select('id,versao'); })()
      : q.insert({ temporada: 1, passo: m.t.passo, respostas: m.t.respostas }).select('id,versao');
    G.indo = Promise.resolve(pedido).then(function(r){
      if(r.error && r.error.code === '23505') return junta();          // outro aparelho criou o plano agora há pouco
      if(r.error) throw r.error;
      if(!r.data.length) return junta();                               // outro aparelho gravou antes
      const nova = !G.id; G.id = r.data[0].id; G.versao = r.data[0].versao; G.erros = 0;
      if(nova) m.f.epocas = m.f.mudancas = m.f.resumo = '';            // na criação só vão as respostas; o resto vai em seguida
      G.base = m.f; return true;
    }).then(function(){ G.indo = null; if(mudou()) PE.gravaDepois(150); else estado('salvo'); return true; }, function(e){
      G.indo = null; G.erros++; console.warn('[plano]', e && e.message); estado('erro');
      PE.gravaDepois(Math.min(60000, 4000 * G.erros)); return false;
    });
    return G.indo;
  };
  // dois aparelhos: fica o que cada um mudou; no mesmo campo, vale o que está nesta tela
  function junta(){
    const meu = tudo(), fm = fotoDe(meu), mudei = chavesMudadas(fm, G.base);
    return ctx.abrir().then(function(r){
      if(!r.plano) throw new Error('o plano não está mais aberto');
      const f = fotoDe({ respostas: r.plano.respostas, epocas: r.plano.epocas, mudancas: r.plano.mudancas, resumo: r.plano.resumo || {}, passo: r.plano.passo });
      mudei.forEach(function(k){ if(meu.respostas[k] === undefined) delete r.plano.respostas[k]; else r.plano.respostas[k] = meu.respostas[k]; });
      const sala = PE.canon([r.plano.situacao, r.plano.ajustes]) !== G.sala;
      G.id = r.plano.id; G.versao = r.plano.versao; G.base = f; G.sala = PE.canon([r.plano.situacao, r.plano.ajustes]);
      poe(r);
      const y = window.scrollY; PE.render(); window.scrollTo(0, y);
      PE.toast(sala ? 'A diretora pedagógica mexeu no seu plano agora há pouco. Está tudo junto: o ajuste dela e o que você mudou.' : 'O seu plano também foi mudado em outro aparelho. Juntei as duas mudanças.');
      return true;
    });
  }
  // pedir o plano: salva o que falta e manda; o prazo de 7 dias úteis é contado no servidor
  PE.pedePlano = function(){
    if(ctx.soLer){ const a = PE.A(); a.pedido = { status: 'revisao', em: PE.HOJE, ate: PE.diasUteis(PE.HOJE, 7), ajustes: (a.pedido || {}).ajustes }; PE.render(); return PE.toast('Aqui é só para ver: a tela mostra o pedido feito, mas nada foi enviado.'); }
    if(G.pedindo) return; G.pedindo = true;
    const falhou = function(e){ G.pedindo = false; if(e) console.warn('[plano]', e.message); PE.toast(e && e.code === '22023' ? e.message : 'Não consegui enviar o pedido. Confira a internet e tente de novo.'); };
    const salva = function(n){ return PE.grava().then(function(ok){ return ok && mudou() && n ? salva(n - 1) : ok; }); };
    return salva(4).then(function(ok){
      if(!ok || !G.id) return falhou();
      return ctx.sb.schema('aluno').rpc('plano_pedir', { p_plano: G.id }).then(function(r){
        if(r.error) return falhou(r.error);
        G.pedindo = false; G.versao = r.data.versao; G.sala = PE.canon([r.data.situacao, r.data.ajustes]); PE.A().pedido = pedidoDe(r.data); if(ctx.mudou) ctx.mudou();
        PE.render(); PE.toast('Pedido enviado para a diretora pedagógica.');
      });
    }).catch(falhou);
  };

  // a pessoa, o que ela marcou e ainda não foi para o banco, os dias que passaram e o que já se marca sozinho
  function poe(r){ monta(r); PE.retomaMarcas(); PE.fechaDias(); PE.recalcular(null, true); PE.autoHoje(); }

  // ── abrir: r = aluno.plano_abrir(); depois, PE.vai(onde) desenha ({ aba, passo } do endereço) ──
  PE.abre = function(r){
    const p = r.plano;
    G.id = p ? p.id : null; G.versao = p ? p.versao : 0; G.passo = p ? p.passo : null; G.sala = PE.canon(p ? [p.situacao, p.ajustes] : null);
    poe(r);
    // sem plano no banco, o ponto de partida é a pessoa nova já com o que a plataforma sabe dela
    G.base = p ? fotoDe({ respostas: p.respostas, epocas: p.epocas, mudancas: p.mudancas, resumo: p.resumo || {}, passo: p.passo }) : fotoDe(tudo());
    ST.form = Math.max(0, PE.FORM_IDS.indexOf(G.passo));              // o formulário reabre no passo em que a pessoa parou
    if(p) PE.gravaDepois(1500);
  };
  // a pessoa saiu da conta: nada mais se grava por esta tela
  PE.encerra = function(){ clearTimeout(G.t); G.base = null; PE.paraMarcas(); PE.fechaTudo(); };
  PE.vai = function(onde){
    ST.aba = onde.aba || 'plano';
    if(ST.aba === 'form'){ const i = PE.FORM_IDS.indexOf(onde.passo); if(i >= 0) ST.form = i; G.passo = PE.FORM_IDS[ST.form]; if(location.hash !== endereco()) history.replaceState(null, '', endereco()); }
    PE.fechaTudo(); PE.render();
  };
})();
