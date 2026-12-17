/* Falcon · Admin · a Sala da diretora pedagógica e o painel do plano de estudos (12/12/2026, etapa 4, SQL 226).
   Abre no admin.html: Pedagógico › Sala da diretora e Plano de estudos › O que a equipe define. O cálculo e as telas são os
   mesmos do aluno (plano-telas.js e plano/*.js), mais plano/sala.js e plano/painel.js; aqui ficam a rede e a casa delas.
   Quem entra: superadmins e admins de todo o Pedagógico; quem confere é o banco (aluno._plano_so_a_sala e as regras das
   tabelas). Expõe window.PlanoEquipe: abrir(el, tela, aba, app) e contar(). app = o que só o painel sabe (admin.html). */
(function(){
  'use strict';
  const V = (String((document.currentScript || {}).src || '').match(/[?&]v=([\w.-]+)/) || [])[1] || '0';
  const ANDREA = { nome: 'Andrea Marinho', cargo: 'Diretora pedagógica · Ubique CACD', foto: 'img/andrea-marinho.jpg' };
  let app = null, ctx = null, vez = 0, casa = null, arquivos = null;
  const sb = function(){ return window._sb; };
  async function aluno(nome, args){ const r = await sb().schema('aluno').rpc(nome, args); if(r.error) throw r.error; return r.data; }
  const tab = function(t){ return sb().schema('conteudo').from(t); };
  const ok = async function(q){ const r = await q; if(r.error) throw r.error; return r.data; };
  const esc = function(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };

  function carregar(){
    if(arquivos) return arquivos;
    const pega = function(tag, attrs){ return new Promise(function(sim, nao){ const el = document.createElement(tag); Object.assign(el, attrs); el.onload = function(){ sim(); }; el.onerror = function(){ el.remove(); nao(new Error('não baixou ' + (attrs.src || attrs.href))); }; document.head.appendChild(el); }); };
    arquivos = Promise.all([pega('link', { rel: 'stylesheet', href: 'plano-equipe.css?v=' + V }), pega('script', { src: 'plano-telas.js?v=' + V }),
      pega('link', { rel: 'stylesheet', href: 'correcao-idioma.css?v=3' }), pega('script', { src: 'correcao-idioma.js?v=4' })]).catch(function(e){ arquivos = null; throw e; });
    return arquivos;
  }

  // ── o plano do aluno em PDF, baixado pela equipe (plano/pdf.js; 17/12/2026, pedido da Andrea) ──
  // faz aqui o papel que o CompileLicenca faz no app, com outra licença: o arquivo pode ir para o aluno, então sai como "cópia da
  // equipe", sem o CPF nem o e-mail de quem baixou. Quem baixou fica no código (compile-token grava a conta e o plano)
  const ARQUIVO = {
    exigeCpf: function(){ return true; },
    abrirJanela: function(oQue){
      const w = window.open('', '_blank');
      if(!w){ window.PlanoPE.toast('O navegador bloqueou a janela d' + oQue + '. Permita janelas (pop-ups) deste site e clique de novo.'); return null; }
      w.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Preparando ' + oQue + '</title></head><body style="margin:0;font:300 15px/1.6 Arial,sans-serif;color:#666;background:#fff"><p style="padding:64px 24px;text-align:center">Preparando ' + oQue + ' para imprimir…</p></body></html>');
      return w;
    },
    // sem resposta do servidor não há código, e sem código o arquivo não sai (pdf.js avisa)
    async identidade(tipo, ref, conteudo){
      try{
        const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(conteudo)), soma = Array.from(new Uint8Array(h)).map(function(b){ return b.toString(16).padStart(2, '0'); }).join('');
        const r = await Promise.race([sb().functions.invoke('compile-token', { body: { kind: tipo, ref: ref, content_hash: soma } }), new Promise(function(_, nao){ setTimeout(function(){ nao(new Error('demorou')); }, 8000); })]);
        return r.data && r.data.ok && r.data.code ? { ok: true, code: r.data.code, issuedAt: r.data.issued_at } : null;
      }catch(e){ console.warn('[sala] código do arquivo', e && e.message); return null; }
    },
    montar: function(ident){
      const em = new Date(ident.issuedAt || Date.now()).toLocaleDateString('pt-BR');
      return { linha: 'Grupo Ubique  ·  cópia da equipe  ·  emitida em ' + em + '  ·  Verificação ' + ident.code, forense: 'cópia da equipe | codigo=' + ident.code + ' | emitido-em=' + (ident.issuedAt || ''), metaTags: '<meta name="x-codigo" content="' + esc(ident.code) + '">' };
    },
    // escreve o documento na janela e imprime quando as letras e as imagens chegarem (ou no fim da espera)
    imprimir: function(w, html, espera){
      if(!w || w.closed) return false;
      const doc = w.document; doc.open(); doc.write(html); doc.close();
      const chegou = function(alvo, evs){ return new Promise(function(r){ evs.forEach(function(ev){ alvo.addEventListener(ev, r, { once: true }); }); }); };
      const pronto = (doc.readyState === 'complete' ? Promise.resolve() : chegou(w, ['load']))
        .then(function(){ return Promise.all(Array.from(doc.images, function(im){ return im.complete ? null : chegou(im, ['load', 'error']); })); })
        .then(function(){ return doc.fonts ? doc.fonts.ready : null; });
      let foi = false;
      const vai = function(){ if(foi || w.closed) return; foi = true; setTimeout(function(){ if(w.closed) return; if(w.__ajustar) w.__ajustar(); w.focus(); w.print(); }, 120); };
      pronto.then(vai, vai); setTimeout(vai, espera);
      return true;
    },
    fechar: function(w){ if(w && !w.closed) w.close(); }
  };

  // ── a Sala: o que as telas pedem (plano/sala.js) ──
  const S = {
    lista: [], registros: [], visita: false, sou: false, diretora: ANDREA, chat: {}, profs: null, erroProfs: '', erro: '', aberto: null, versao: 0, conta: null, indo: false, pensa: {}, rasc: {}, lidas: {}, ajustes: {}, em: 0,
    async carrega(){
      const r = await aluno('plano_sala_lista'); S.lista = r.planos || []; S.registros = r.registros || []; S.visita = !!r.visita; S.sou = !!r.sou; S.em = Date.now(); conta(S.lista); return r;
    },
    // confere a lista de novo, sem esperar, e só redesenha se a pessoa continua numa tela de lista
    atualiza(sempre){
      if(!sempre && Date.now() - S.em < 15000) return profs();
      profs();
      return S.carrega().then(function(){ const PE = window.PlanoPE; if(PE && casa && casa.tela === 'sala' && PE.ST.aba === 'sala' && !PE.ST.sala) PE.render(); }, function(e){ console.warn('[sala]', e && e.message); });
    },
    // os planos de exemplo (plano/exemplos.js) não existem no banco: o que se faz com eles fica na memória da página
    exemplo(id){ const E = window.PlanoPE && window.PlanoPE.EXEMPLOS; return E && E.eh(id) ? E : null; },
    local(f){ return new Promise(function(sim, nao){ setTimeout(function(){ try{ sim(f()); }catch(e){ nao(e); } }, 30); }); },          // a tela de espera aparece antes da conta
    abrir(id){ const E = S.exemplo(id); return (E ? S.local(function(){ return E.abre(id); }) : aluno('plano_sala_abrir', { p_plano: id })).then(function(r){ S.guarda(r.plano); return r; }); },
    guarda(p){ S.ajustes = (p && p.ajustes) || {}; },
    notas(){ return (S.ajustes.textos || []).map(function(x){ return typeof x === 'string' ? { t: x } : x; }); },
    ajustar(id, versao, muda){ const E = S.exemplo(id); return E ? S.local(function(){ return E.ajustar(id, muda); }) : aluno('plano_sala_ajustar', { p_plano: id, p_versao: versao, p_muda: muda }); },
    liberar(id, nota){ const E = S.exemplo(id); return E ? S.local(function(){ return E.liberar(id, nota); }) : aluno('plano_sala_liberar', { p_plano: id, p_nota: nota }); },
    reabrir(id, nota){ const E = S.exemplo(id); return E ? S.local(function(){ return E.reabrir(id, nota); }) : aluno('plano_sala_reabrir', { p_plano: id, p_nota: nota }); },
    // a conversa: a resposta vem da função conversa-sala-plano; { error, mensagem } quando não deu
    async pergunta(corpo){
      const falha = { error: 'falha', mensagem: 'Não consegui responder agora. A sua mensagem voltou para o campo: confira a internet e tente de novo.' };
      try {
        const r = await sb().functions.invoke('conversa-sala-plano', { body: corpo });
        if(!r.error) return r.data && (r.data.error || r.data.resposta) ? r.data : falha;
        const j = r.error.context && r.error.context.json ? await r.error.context.json().catch(function(){ return null; }) : null; console.warn('[sala] conversa', (j && j.detalhe) || r.error.message);
        return j && j.mensagem ? { error: j.error || 'falha', mensagem: j.mensagem } : falha;
      } catch(e){ console.warn('[sala] conversa', e && e.message); return falha; }
    },
    conversas(id){ return ok(sb().schema('aluno').from('plano_conversas').select('de,por_nome,texto,sugestoes,criado_em').eq('plano_id', id).order('id', { ascending: false }).limit(60)).then(function(l){ return (l || []).reverse(); }); },
    // os e-mails da fila saem agora; se não der, a tarefa diária manda
    emails(){ try{ sb().functions.invoke('plano-avisos', { body: {} }).then(function(r){ if(r && r.error) console.warn('[sala] e-mail', r.error.message); }, function(){}); }catch(_){ } },
    visitar(id){ app.visitar(id); },
    arquivo: ARQUIVO,
    // "Ver como o aluno vê": a faixa e as três abas dele; de volta, só a Sala
    modo(m, nome){
      if(!casa) return; const f = casa.el.querySelector('#peFaixa'), a = casa.el.querySelector('#peAbas');
      a.hidden = m !== 'aluno'; f.hidden = m !== 'aluno';
      f.innerHTML = m === 'aluno' ? '<div class="pe-aviso pe-sala-visita"><div><b>Você está vendo o plano como ' + esc(nome) + ' vê.</b> Nada do que mexer aqui fica gravado.</div><button class="btn-ghost pe-sm" data-acao="voltaFicha">Voltar à ficha</button></div>' : '';
    }
  };
  function profs(){
    if(S.profs) return Promise.resolve();
    return aluno('equipe_professores').then(function(l){ S.profs = (l || []).map(function(p){ return Object.assign({}, p, { foto: p.foto ? app.imagem(p.foto) : '' }); }); S.erroProfs = ''; }, function(e){ S.erroProfs = 'Não consegui carregar os professores. Confira a internet e abra a aba de novo.'; console.warn('[sala]', e && e.message); })
      .then(function(){ const PE = window.PlanoPE; if(PE && casa && casa.tela === 'sala' && PE.ST.aba === 'sala' && !PE.ST.sala && PE.ST.salaAba === 'profs') PE.render(); });
  }

  // ── o painel: as tabelas que a equipe edita (plano/painel.js) ──
  const B = {
    cfg: {}, em: {}, etiquetas: [], ementa: [], estante: [], quem: null, aberto: null, ultimo: null, fila: Promise.resolve(),
    async carrega(){
      const r = await Promise.all([ok(tab('plano_config').select('chave,valor,atualizado_em')), ok(tab('plano_etiquetas').select('id,titulo,materias,usos,source_id,oculta').order('id').limit(1000)), S.carrega(),
        ok(tab('plano_previstas').select('id,subject_id,module_id,capitulo_id,numero,titulo,tema,paragrafos,itens,aulas_min,quando,ordem,unit_id,numero_certo').order('ordem').order('id').limit(1000)),
        ok(tab('plano_livros').select('id,subject_id,module_id,source_id,papel,ordem,origem,nota,obs,parcial,aprovado').order('ordem').order('id').limit(1000))]);
      B.cfg = {}; B.em = {}; r[0].forEach(function(x){ B.cfg[x.chave] = x.valor; B.em[x.chave] = x.atualizado_em; }); B.etiquetas = r[1]; B.ementa = r[3]; B.estante = r[4];
    },
    // uma gravação por vez, e só por cima da versão que esta tela leu. valor nulo = a chave volta a não existir
    salva(chave, valor){
      const vai = async function(){
        const q = tab('plano_config'), em = B.em[chave]; let l;
        if(valor == null) l = em ? await ok(q.delete().eq('chave', chave).eq('atualizado_em', em).select('chave')) : [{}];
        else if(em) l = await ok(q.update({ valor: valor }).eq('chave', chave).eq('atualizado_em', em).select('chave,atualizado_em'));
        else l = await ok(q.insert({ chave: chave, valor: valor, nota: 'Escrita pelo painel do plano (aba da equipe).' }).select('chave,atualizado_em')).catch(function(e){ if(e.code === '23505') return []; throw e; });
        if(!l.length){ const e = new Error('mudou no meio'); e.velho = true; throw e; }
        if(valor == null){ delete B.cfg[chave]; delete B.em[chave]; } else { B.cfg[chave] = valor; B.em[chave] = l[0].atualizado_em; }
      };
      const p = B.fila.then(vai, vai); B.fila = p.catch(function(){}); return p;
    },
    poePrevista(p){ return ok(tab('plano_previstas').insert(p).select('id')); },
    async mudaPrevista(id, m){ const l = await ok(tab('plano_previstas').update(m).eq('id', id).select('id')); if(!l.length) throw new Error('não achei a prevista'); },
    async tiraPrevista(id){ const l = await ok(tab('plano_previstas').delete().eq('id', id).select('id')); if(!l.length) throw new Error('não achei a prevista'); },
    // os livros de cada módulo: ids = um ou vários de uma vez (aprovar a lista)
    poeLivro(m){ return ok(tab('plano_livros').insert(m).select('id')); },
    async mudaLivro(ids, m){ ids = [].concat(ids); const l = await ok(tab('plano_livros').update(m).in('id', ids).select('id')); if(l.length !== ids.length) throw new Error('não achei o livro na lista'); },
    async tiraLivro(id){ const l = await ok(tab('plano_livros').delete().eq('id', id).select('id')); if(!l.length) throw new Error('não achei o livro na lista'); },
    async etiqueta(id, m){ const l = await ok(tab('plano_etiquetas').update(m).eq('id', id).select('id')); if(!l.length) throw new Error('não achei a etiqueta'); },
    // id negativo = o módulo inteiro (módulo sem capítulos)
    estrutura(id, topicos){ return ok(tab('plano_estrutura_edital').upsert({ alvo: id < 0 ? 'modulo' : 'capitulo', alvo_id: Math.abs(id), topicos: topicos, confirmado: true }, { onConflict: 'alvo,alvo_id' }).select('alvo_id')); },
    novaObra(e, feito){ app.novaObra(e.titulo, e.materias || [], feito); },
    // lê tudo de novo e refaz a tela aberta (as regras podem ter mudado em qualquer parte do cálculo)
    refaz(){ return casa ? abrir(casa.el, casa.tela, casa.aba, app, true) : Promise.resolve(); }
  };

  function contexto(){
    ctx = {
      sb: sb(), soLer: true, sala: S, painel: B, materias: app.materias(), unidade: app.unidade,
      conta: function(){ return S.conta || { nome: '', foto: '' }; },
      temMateria: function(){ return true; }, banco: function(){ return false; }, flash: function(){ return null; },
      abreMateria: function(id){ window.open('index.html#/course?c=' + encodeURIComponent(app.curso(id)), '_blank', 'noopener'); }
    };
    return ctx;
  }
  // a quantidade de pedidos esperando, no menu (o painel mostra; antes de a Sala abrir, vem de um pedido pequeno)
  const conta = function(lista){ app.contagem(lista.filter(function(p){ return p.situacao === 'revisao'; }).length); };
  function contar(poe){ return sb().schema('aluno').from('planos').select('id', { count: 'exact', head: true }).eq('situacao', 'revisao').then(function(r){ if(!r.error) poe(r.count || 0); }, function(){}); }

  // tela = 'sala' ou 'painel'; aba = a do painel. fica = a pessoa já estava aqui: a tela antiga espera a nova
  async function abrir(el, tela, aba, ap, fica){
    if(!el) return; app = ap; const eu = ++vez, y = window.scrollY, velha = casa;
    if(velha && velha.el !== el) velha.el.innerHTML = '';                       // uma casa só: as telas têm ids
    const PE0 = window.PlanoPE, naFicha = fica && tela === 'sala' && PE0 && PE0.ST.sala ? PE0.ST.sala : null;      // pelo menu, a Sala abre na lista
    if(window.PlanoPE && window.PlanoPE.fechaTudo) window.PlanoPE.fechaTudo();
    casa = { el: el, tela: tela, aba: aba };
    if(!fica || !el.querySelector('#peTela')){ el.className = 'pe-raiz pe-equipe'; el.innerHTML = '<div class="pe-abrindo">Abrindo…</div>'; }
    try{
      await Promise.all([carregar(), tela === 'painel' ? B.carrega() : S.carrega()]);
      if(eu !== vez) return;
      const PE = await window.PlanoEstudos.equipe(contexto(), fica);
      if(eu !== vez) return;
      window.PlanoDados.ctx = Object.assign(window.PlanoDados.ctx, { sala: S, painel: B });
      el.className = 'pe-raiz pe-equipe'; el.innerHTML = '<div id="peFaixa" hidden></div><nav class="prov-tabs pe-abas" id="peAbas" aria-label="O plano do aluno" hidden></nav><div id="peTela"></div>';
      PE.ST.aba = tela; PE.ST.adm = aba; S.aberto = null; PE.largaEdital();
      if(tela === 'sala'){ PE.ST.sala = null; profs(); if(naFicha) PE.abrePedido(naFicha); else PE.render(); }
      else {
        // o "Efeito em" continua na mesma pessoa de uma aba para a outra
        B.aberto = null; if(B.quem && !S.exemplo(B.quem) && !S.lista.some(function(p){ return p.id === B.quem; })) B.quem = null;
        PE.render(); if(B.quem) PE.ACOES.admQuem({ value: B.quem });
      }
      window.scrollTo(0, fica ? y : 0);
    }catch(e){
      if(eu !== vez) return; console.warn('[plano da equipe]', e && e.message);
      const m = (e && e.message) || '', falta = /plano_(sala|etiquetas)/.test(m) && /exist|schema cache|not find/i.test(m);
      el.innerHTML = '<p class="pe-lead">' + (falta ? 'Falta rodar o SQL 226 no banco.' : e && e.code === '42501' ? 'Esta tela é da diretora pedagógica, dos superadmins e dos admins de todo o Pedagógico.' : 'Não consegui abrir agora. Confira a internet e abra de novo.') + '</p>';
    }
  }
  // um link do app dentro da tela do aluno abre o app numa aba nova (o painel é outra página)
  document.addEventListener('click', function(ev){
    const a = ev.target && ev.target.closest ? ev.target.closest('.pe-equipe a[href^="#/"],.pe-drawer a[href^="#/"]') : null;
    if(a && !a.dataset.acao){ ev.preventDefault(); window.open('index.html' + a.getAttribute('href'), '_blank', 'noopener'); }
  });
  window.PlanoEquipe = { abrir: abrir, contar: contar, fechar: function(){ vez++; if(casa){ casa.el.innerHTML = ''; casa = null; } } };
})();
