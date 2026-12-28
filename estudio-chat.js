/* Falcon · Estúdio: o chat e as perguntas da aula (28/12/2026, SQL 266 + função estudio-aovivo v1.3).
   Duas abas na coluna da direita, Chat e Perguntas, para quem dirige e para o convidado; a visita pelo link usa a mesma
   peça numa gaveta (EstudioChat.Sala, em estudio-visita.js). O desenho das mensagens e das perguntas é o de
   chat-aovivo.js, o mesmo do celular. Maquete aprovada: mockups/estudio-ideias/ideias-0612.html (parte 1).
   Quem dirige: escolhe Aberto, Só perguntas ou Fechado; tira uma pessoa pelo X; apaga; transforma mensagem em pergunta;
   põe a pergunta no quadro (entra na gravação, com o apelido) e marca como respondida. O chat não entra na gravação,
   mas fica guardado com a aula (e sai na planilha, da aula ou de uma gravação).
   O tempo real de quem dirige vem pelo quiz (ele abre os canais da plateia e repassa em "estudio:aovivo"); a lista inteira
   vem no "ver" do quiz ou da enquete ("estudio:chat"). O convidado e a visita abrem o canal público da aula. */
(function(){
  'use strict';
  const esc = window.FalconChat ? window.FalconChat.esc : String;
  const PUB_MS = 3000;   // os votos vão aos celulares no máximo a cada 3 s
  // o erro que o servidor devolveu vira { ok: false, erro, modo, msg } (a peça do chat não espera exceção)
  function emDados(p){ return p.then(function(d){ return d || { ok: false, erro: 'segredo_invalido', msg: 'A sua entrada na plateia venceu. Tente de novo.' }; }, function(e){ return Object.assign({}, e && e.dados, { ok: false, erro: (e && e.codigo) || 'rede', msg: 'Não saiu: ' + ((e && e.message) || 'tente de novo.') }); }); }

  // ═══ QUEM ESTÁ NA SALA SEM DIRIGIR (o convidado no estúdio e a visita pelo link) ═══
  // o: { sb, via: 'convidado' | 'link', celular (letras e botões maiores), nome(), mudou() }. entrou(resp, d) a cada entrada na plateia; fechou() quando ela fecha.
  function Sala(o){
    const Z = { resp: null, canal: null, canalNome: '', ok: false, on: false, lendo: false, vigia: null };
    const chat = window.FalconChat({
      via: o.via, celular: !!o.celular, nome: o.nome, mudou: o.mudou,
      chamar: function(acao, corpo){ return Z.resp ? emDados(Z.resp.pedir(acao, corpo)) : Promise.resolve({ ok: false, erro: 'plateia_fechada', msg: 'A plateia está fechada.' }); },
      vazio: function(){ return '<p>Escreva para a sala ou use a aba Perguntas. Quem está no celular também lê.</p><p>O chat fica guardado com a aula.</p>'; },
    });
    async function reler(){
      if(!Z.on || Z.lendo || !Z.resp) return;
      Z.lendo = true;
      const d = await emDados(Z.resp.pedir('chat_estado', {}));
      Z.lendo = false;
      if(Z.on && d.ok && d.chat) chat.carregar(d.chat);
    }
    function ouvir(canal){
      if(Z.canalNome === canal && Z.canal) return;
      soltar();
      if(!canal || !o.sb || typeof o.sb.channel !== 'function') return;
      Z.canalNome = canal;
      const c = Z.canal = o.sb.channel('aovivo:' + canal, { config: { private: true } });
      c.on('broadcast', { event: 'chat' }, function(m){ try{ if(Z.canal === c) chat.receber((m && m.payload) || {}); }catch(e){ console.error('[chat] sala', e); } })
        .subscribe(function(st){ if(Z.canal !== c) return; const era = Z.ok; Z.ok = st === 'SUBSCRIBED'; if(Z.ok && !era) reler(); });   // o que passou enquanto o canal ligava
    }
    function soltar(){ const c = Z.canal; Z.canal = null; Z.canalNome = ''; Z.ok = false; if(c) try{ o.sb.removeChannel(c); }catch(_){} }
    function fechou(){ if(!Z.on) return; Z.on = false; clearInterval(Z.vigia); soltar(); chat.limpar(); if(o.mudou) o.mudou(); }
    return {
      peca: chat, ativo: function(){ return Z.on; },
      entrou: function(resp, d){
        if(!d || !d.chat) return;   // o servidor ainda sem o chat
        Z.resp = resp; Z.on = true;
        chat.carregar(d.chat); ouvir(d.chat.canal);
        // se o tempo real cair, a lista volta pelo servidor a cada 10 s
        clearInterval(Z.vigia); Z.vigia = setInterval(function(){ if(!Z.ok && document.visibilityState === 'visible') reler(); }, 10000);
        if(o.mudou) o.mudou();
      },
      fechou: fechou, parar: fechou,
    };
  }

  // a pergunta que está no quadro, desenhada dentro dele (entra na gravação)
  function desenharNoQuadro(prog, p){
    let q = document.getElementById('chQ');
    if(!prog) return;
    if(!p){ if(q) q.remove(); return; }
    if(!q){ q = document.createElement('div'); q.id = 'chQ'; q.className = 'fchq'; q.setAttribute('aria-live', 'polite'); }
    if(q.parentNode !== prog) prog.appendChild(q);
    const k = p.id + '|' + p.de + '|' + p.t;
    if(q.dataset.k === k) return;
    q.dataset.k = k;
    q.innerHTML = '<div><small>Pergunta de ' + esc(p.de) + '</small><p' + (p.t.length > 130 ? ' class="longa"' : '') + '>' + esc(p.t) + '</p></div>';
  }
  const rotulo = function(nome, n, titulo){ return nome + (n ? '<span class="badge" title="' + esc(titulo) + '">' + (n > 99 ? '99+' : n) + '</span>' : ''); };

  window.EstudioChat = { Sala: Sala, rotulo: rotulo };

  // ═══ O MÓDULO DO ESTÚDIO: as duas abas dividem o mesmo estado ═══
  let unico = null;
  const estado = function(api){ return unico || (unico = criar(api)); };
  (window.__estudioExtras = window.__estudioExtras || []).push(
    { nome: 'chat', iniciar: function(api){ return estado(api).modulo('chat', 'Chat'); } },
    { nome: 'perguntas', iniciar: function(api){ return estado(api).modulo('perg', 'Perguntas'); } });

  function criar(api){
    const S = api.S, evento = S.ev && S.ev.id, toast = api.toast, esc = api.esc;
    const N = { pl: null, ocupado: false, pubT: null, pubUlt: 0, itens: [], chaveAb: '', era: false };
    const enq = function(){ return window.EstudioEnquete; };
    const chamar = function(acao, corpo){ return enq().chamar(api.sb, acao, Object.assign({ evento: evento }, corpo || {})); };
    const meuNome = function(){ return S.nomeTxt || S.profNome || 'Você'; };
    const dir = window.FalconChat({
      dirige: true, nome: meuNome, avisar: toast, tirar: pedirTirar, mudou: mudou,
      chamar: function(acao, corpo){ return emDados(chamar(acao, corpo)); },
      vazio: function(){ return '<p>Ainda não há mensagens. Escreve aqui quem está na sala e quem entra pelo celular com o código da aula.</p>'; },
    });
    const sala = Sala({ sb: api.sb, via: 'convidado', nome: meuNome, mudou: mudou });
    const peca = function(){ return api.dirige() ? dir : sala.peca; };
    const ligado = function(){ return api.dirige() ? !!N.pl : sala.ativo(); };

    // ── o que chega ──
    document.addEventListener('estudio:plateia', function(ev){
      const d = ev.detail || {}; if(d.de === 'chat' || !api.dirige()) return;
      plateia(d.plateia);
    });
    function plateia(pl){
      const antes = N.pl ? N.pl.codigo : '';
      N.pl = pl && pl.codigo && pl.aberta !== false ? pl : null;
      const agora = N.pl ? N.pl.codigo : '';
      if(antes && antes !== agora) dir.limpar();   // a plateia de antes fechou: outra começa com o chat vazio
      if(antes !== agora) mudou(); 
    }
    document.addEventListener('estudio:chat', function(ev){ if(api.dirige() && ev.detail){ vista(); dir.carregar(ev.detail); } });
    document.addEventListener('estudio:conv', function(ev){
      const d = ev.detail || {}; if(api.dirige()) return;
      vista();
      if(d.d) sala.entrou(d.resp, d.d); else sala.fechou();
    });
    document.addEventListener('estudio:aovivo', function(ev){
      const d = ev.detail || {}; if(!api.dirige()) return;
      if(d.canal === 'pub' && d.ev === 'chat'){ vista(); dir.receber(d.o || {}); }
      else if(d.canal === 'dir' && d.ev === 'chat_voto'){ if(dir.voto(d.o || {})) publicarLogo(); }
    });
    // os votos aparecem para quem dirige na hora; aos celulares vão juntos, pelo computador do principal
    function publicarLogo(){
      if(N.pubT || !api.sala.souPrincipal()) return;
      N.pubT = setTimeout(function(){ N.pubT = null; N.pubUlt = Date.now(); if(N.pl) chamar('chat_publicar').catch(function(){}); }, Math.max(400, PUB_MS - (Date.now() - N.pubUlt)));
    }

    // ── as abas ──
    function vista(){ const p = peca(), b = document.querySelector('#abas button.on'), a = b && !b.hidden && b.offsetParent ? b.dataset.aba : ''; p.aVista(!document.hidden && (a === 'chat' || a === 'perg') ? a : null); }
    function mudou(){
      const on = ligado(), p = peca(), k = [on, on ? p.novas() : 0, on ? p.abertas() : 0, api.dirige()].join('|');
      desenharNoQuadro(api.prog(), on ? p.noQuadro() : null);
      if(k === N.chaveAb) return;
      pintarRotulos();
      if(N.era !== on){ N.era = on; api.renderPainel(); }   // abriu ou fechou: as abas do convidado aparecem, a de quem dirige muda
    }
    function pintarRotulos(){
      const on = ligado(), p = peca(), nv = on ? p.novas() : 0, ab = on ? p.abertas() : 0;
      N.chaveAb = [on, nv, ab, api.dirige()].join('|');
      const bc = document.querySelector('#abas [data-aba="chat"]'), bp = document.querySelector('#abas [data-aba="perg"]');
      if(bc) bc.innerHTML = rotulo('Chat', nv, nv === 1 ? 'mensagem nova' : 'mensagens novas');
      if(bp) bp.innerHTML = rotulo('Perguntas', ab, ab === 1 ? 'pergunta aberta' : 'perguntas abertas');
      // com a coluna recolhida, o trilho mostra as mensagens novas (o outro número dele é o de quem pediu para subir)
      let t = document.getElementById('trilhoChat'); const ao = document.getElementById('trilhoDirN');
      if(!t && ao){ t = document.createElement('b'); t.id = 'trilhoChat'; t.className = 'badge'; ao.after(t); }
      if(t){ t.hidden = !nv; t.textContent = nv > 99 ? '99+' : String(nv); t.title = 'Mensagens novas no chat'; }
    }
    // a caixa da aba fica a mesma entre um desenho e outro: o campo não perde o cursor
    const caixa = document.createElement('div'); caixa.className = 'ch-aba';
    caixa.innerHTML = '<div class="ch-topo"></div><div class="ch-vaga"></div>';
    function render(el, aba){
      if(!ligado()){
        el.innerHTML = '<div class="caixa ouro ch-abrir"><h4>' + (aba === 'chat' ? 'O chat da aula' : 'As perguntas da aula') + '</h4><p>'
          + (aba === 'chat' ? 'Quem está na sala e quem entra pelo celular com o código da aula conversam aqui.' : 'Quem assiste manda perguntas e vota nas dos outros: as mais votadas sobem. Você põe uma no quadro e ela entra na gravação, com o apelido de quem perguntou.')
          + '</p><p>O chat não entra na gravação, mas fica guardado com a aula.</p><button class="btn btn-primary" type="button" data-ch="abrir"' + (N.ocupado ? ' disabled' : '') + '>' + (N.ocupado ? 'Abrindo…' : 'Abrir o chat') + '</button></div>'
          + (api.dirige() ? '<button class="mini-tog" type="button" data-ch="hist">Ver e baixar o chat desta aula</button>' : '');
        return;
      }
      if(el.firstChild !== caixa || el.childNodes.length !== 1){ el.textContent = ''; el.appendChild(caixa); }
      const topo = caixa.firstChild, h = api.dirige() && aba === 'chat' ? topoHTML() : '';
      if(topo._h !== h){ topo._h = h; topo.innerHTML = h; }
      topo.hidden = !h;
      peca().montar(caixa.lastChild, aba);
      vista();
    }
    function topoHTML(){
      const mc = !!(window.__estudioEnquetes && window.__estudioEnquetes.codigoNoQuadro());
      return '<span class="ch-cod" title="Código da aula: quem entra em ' + esc(enq().ENDERECO) + ' escreve aqui">' + esc(enq().fmtCod(N.pl.codigo)) + '</span>'
        + '<button class="mini-tog' + (mc ? ' on' : '') + '" type="button" data-vt-tog="mc" aria-pressed="' + mc + '" title="O código e o QR aparecem no canto do quadro e entram na gravação">Código no quadro</button>'
        + '<button class="ch-baixar" type="button" data-ch="hist" title="Ver e baixar o chat desta aula" aria-label="Ver e baixar o chat desta aula">' + enq().IC.baixar + '</button>';
    }

    // ── os comandos ──
    async function abrir(){
      if(N.ocupado) return;
      N.ocupado = true; api.renderPainel();
      try{
        const d = await chamar('plateia');
        N.ocupado = false;
        plateia(d); if(d.chat) dir.carregar(d.chat);
        document.dispatchEvent(new CustomEvent('estudio:plateia', { detail: { de: 'chat', plateia: d, sinais: d.sinais } }));
        toast('O chat abriu. Quem está fora da sala entra com o código ' + enq().fmtCod(d.codigo) + '.');
      }catch(e){ N.ocupado = false; toast('O chat não abriu: ' + (e.message || e), true); }
      api.renderPainel();
    }
    function pedirTirar(x){
      const cel = x.a.charAt(0) === 'p';
      N.tira = x;
      api.janela('<span class="lab">Chat</span><h2>Tirar "' + esc(x.de) + '" ' + (cel ? 'da aula' : 'do chat') + '?</h2><p class="sub">O que a pessoa escreveu some do chat e das perguntas. '
        + (cel ? 'O apelido sai também do quiz, ela vê um aviso no celular, e o mesmo celular não volta nesta aula.' : 'Ela não escreve mais no chat desta aula, mas continua na sala: para tirá-la da sala, use a aba Sala.')
        + '</p><div class="jan-pe"><button class="btn" type="button" data-fechar="1">Cancelar</button><button class="btn btn-danger" type="button" data-ch="tirarSim">' + (cel ? 'Tirar da aula' : 'Tirar do chat') + '</button></div>');
      const b = document.querySelector('[data-ch="tirarSim"]'); if(b) b.focus();
    }
    async function tirar(){
      const x = N.tira; api.fechar(); if(!x) return;
      N.tira = null;
      const id = Number(x.a.slice(1)), cel = x.a.charAt(0) === 'p';
      try{
        const d = await chamar(cel ? 'expulsar' : 'chat_calar', cel ? { pessoa: id } : { sala: id });
        dir.sai(d.sai || []);
        toast('"' + x.de + '" saiu ' + (cel ? 'da aula.' : 'do chat.'));
      }catch(e){ toast('Não saiu: ' + (e.message || e), true); }
    }

    // ── ver e baixar ──
    const hora = window.FalconChat.hora, VIA = window.FalconChat.VIA;
    async function abrirHist(){
      api.janela('<span class="lab">Chat desta aula</span><h2>Chat e perguntas</h2><p class="sub">Tudo o que foi escrito neste evento. O que você apagou e o que escreveu quem foi tirado não aparecem. A planilha abre no Excel ou no Google Planilhas.</p><div class="vt-hist ch-hist" id="chHist"><p class="dica">Carregando…</p></div>'
        + '<div class="jan-pe"><button class="btn" type="button" data-fechar="1">Fechar</button><button class="btn btn-primary" type="button" data-ch="baixar" disabled>' + enq().IC.baixar + 'Baixar a planilha</button></div>', true);
      try{
        const d = await chamar('chat_baixar'), l = N.itens = Array.isArray(d.itens) ? d.itens : [];
        const box = document.getElementById('chHist'); if(!box) return;
        const b = document.querySelector('[data-ch="baixar"]'); if(b) b.disabled = !l.length;
        const np = l.filter(function(x){ return x.k === 'perg'; }).length, nm = l.length - np;
        box.innerHTML = !l.length ? '<p class="dica">Ninguém escreveu nesta aula ainda.</p>'
          : '<p class="dica">' + nm + (nm === 1 ? ' mensagem' : ' mensagens') + ' e ' + np + (np === 1 ? ' pergunta' : ' perguntas') + '.</p>' + l.map(function(x){
            return '<div class="ch-hist-i"><span class="fch-h">' + hora(x.em) + '</span><div><b>' + esc(x.de) + '</b> <small>' + (VIA[x.via] || '') + (x.k === 'perg' ? ' · pergunta · ' + x.v + (x.v === 1 ? ' voto' : ' votos') + (x.ok ? ' · respondida' : '') : '') + '</small><p>' + esc(x.t) + '</p></div></div>';
          }).join('');
      }catch(e){ const b = document.getElementById('chHist'); if(b) b.innerHTML = '<p class="dica vt-erro">Não carregou: ' + esc(e.message || e) + '</p>'; }
    }
    function planilha(l, nome){
      const L = [['Nº', 'Data', 'Hora', 'Tipo', 'Nome', 'De onde', 'Texto', 'Votos', 'Situação', 'Foi ao quadro']];
      l.forEach(function(x, i){
        const p = x.k === 'perg', d = new Date(Number(x.em));
        L.push([i + 1, d.toLocaleDateString('pt-BR'), hora(x.em), p ? 'Pergunta' : 'Mensagem', x.de, VIA[x.via] || '', x.t, p ? x.v : '', p ? (x.ok ? 'Respondida' : 'Aberta') : '', p ? (x.quadro_em ? 'Sim, às ' + hora(x.quadro_em) : 'Não') : '']);
      });
      window.__estudioEnquetes.csv(L, nome);
    }
    const arq = function(t){ return window.__estudioEnquetes.nomeArq(t); };
    // a janela das gravações (estudio.js) pede o chat de uma gravação
    window.__estudioChat = {
      daGravacao: async function(gravacao, titulo){
        try{
          const d = await enq().chamar(api.sb, 'chat_baixar', { gravacao: gravacao }), l = Array.isArray(d.itens) ? d.itens : [];
          if(!l.length){ toast('Ninguém escreveu no chat durante esta gravação.'); return; }
          planilha(l, 'chat-' + arq(titulo || 'gravacao-' + gravacao) + '.csv');
        }catch(e){ toast('A planilha não saiu: ' + (e.message || e), true); }
      },
    };
    document.addEventListener('click', function(e){
      const b = e.target && e.target.closest && e.target.closest('[data-ch]'); if(!b || b.disabled || !api.dirige()) return;
      const ac = b.dataset.ch;
      if(ac === 'abrir') abrir();
      else if(ac === 'tirarSim') tirar();
      else if(ac === 'hist') abrirHist();
      else if(ac === 'baixar') planilha(N.itens, 'chat-' + arq((S.ev && (S.ev.titulo || S.ev.nome)) || 'evento-' + evento) + '-' + new Date().toISOString().slice(0, 10) + '.csv');
    });
    document.addEventListener('visibilitychange', vista);
    // a coluna recolheu ou abriu: o chat deixou de estar à vista, ou voltou
    const pn = document.getElementById('painel'); if(pn && window.ResizeObserver) new ResizeObserver(vista).observe(pn);
    window.addEventListener('pagehide', function(){ sala.parar(); });

    return {
      modulo: function(id, rot){
        return {
          aba: { id: id, rotulo: rot, visivel: function(){ return api.dirige() || sala.ativo(); }, render: function(el){ render(el, id); } },
          aoRender: id !== 'chat' ? undefined : function(){
            if(api.dirige() && sala.ativo()) sala.parar();   // o convidado virou gerente: quem ouve o canal agora é o quiz
            desenharNoQuadro(api.prog(), ligado() ? peca().noQuadro() : null); pintarRotulos(); vista();
          },
        };
      },
    };
  }
})();
