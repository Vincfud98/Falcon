/* Falcon · Estúdio: LEGENDAS AO VIVO e o CADERNO DA AULA (08/12/2026; SQL 219, funções estudio-ingresso v1.5 e
   estudio-legenda v1.0). Plano: Falcon-cacd-moldes/mockups/estudio-legendas/plano-legendas-ao-vivo.md.
   Como funciona:
   - Quem dirige liga as legendas do evento (aba Transcrição). A sala da Cloudflare passa a transcrever quem fala com o
     microfone ligado (dono, gerência e convidados; a equipe nunca). Para isso cada um entra de novo na sala (o estúdio
     faz sozinho, em poucos segundos), porque o "ingresso" de quem fala muda.
   - Cada computador recebe a transcrição da sala (estudio-rede.js, evento "fala") e mostra o RASCUNHO em cinza, na
     legenda e no caderno. Só aparece quem está no palco.
   - O computador principal de quem dirige pede a correção de cada fala terminada (função estudio-legenda: o Haiku com o
     glossário dos verbetes da matéria) e manda a versão corrigida para a sala (mensagem "lg"). Se a correção demorar
     mais de 4 s, manda o rascunho; se a correção chegar depois, manda de novo, por cima.
   - A legenda fica FORA do recorte da gravação (não entra no vídeo); cada pessoa liga ou desliga na própria tela.
   - Quem chega atrasado vê o caderno das últimas 12 horas (função estudio-legenda, ação "caderno").
   A mesma "vista" (a legenda e o caderno) serve à página de quem entrou pelo link (estudio-visita.js), por
   window.EstudioLegendas.Vista. Mensagens da sala: "lg" (uma fala corrigida) e "lgcfg" (ligou ou desligou). */
(function(){
  'use strict';
  const GUARDA_LEG = 'falcon-estudio-legenda';    // "Legenda na minha tela", por navegador
  const ESPERA_IA = 4000;                         // passou disso, a sala recebe o rascunho
  const SEM_CORRECAO = 9000;                      // ninguém corrigiu: o rascunho fica como está, sem os pontinhos
  const SOME = 6500;                              // a legenda some depois de um tempo sem fala nova
  const HORAS = 12;                               // quem chega vê o caderno das últimas 12 horas
  const MESMO_BLOCO = 120000;                     // a mesma pessoa falando de novo em até 2 min: o mesmo bloco
  const TRANSCRITOS = ['dono', 'gerente', 'convidado'];
  const IDIOMAS = [['pt-BR', 'Português'], ['en-US', 'Inglês'], ['es', 'Espanhol'], ['fr', 'Francês'], ['multi', 'Vários (detecta sozinho)']];
  const IC_CC = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10.5 10.2a2.2 2.2 0 1 0 0 3.6M17 10.2a2.2 2.2 0 1 0 0 3.6"/></svg>';
  const IC_DESCE = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
  const IC_BAIXA = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>';

  const esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const hora = function(ms){ const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const limpa = function(t){ return String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); };
  function lerLegOn(){ try{ return localStorage.getItem(GUARDA_LEG) !== '0'; }catch(_){ return true; } }
  // a resposta de uma função: o corpo, mesmo quando ela devolve erro
  async function resposta(r){
    let d = r && r.data;
    if(r && r.error){ try{ d = await r.error.context.json(); }catch(_){ d = null; } }
    return d || { ok: false, erro: 'falha' };
  }

  // ═══ a vista: a legenda no quadro e o caderno ═══
  // op: { noPalco(uid) → sim/não, nome(uid, nomeNaSala) → como a pessoa aparece, titulo() → o nome da aula, anuncio(texto) }
  function Vista(op){
    const V = { itens: [], porK: new Map(), porId: new Map(), legOn: lerLegOn(), seguir: true, novas: 0, autoTop: 0, topo: null, atual: null, someT: null, bloco: null, legEl: null };
    // o caderno é um pedaço de tela só (montado uma vez): a aba o põe e tira sem perder a rolagem
    const raiz = document.createElement('div'); raiz.className = 'lg-cad-raiz';
    raiz.innerHTML = '<div class="lg-cad-cab"><span class="lab">Caderno da aula</span><small class="lg-conta"></small></div>'
      + '<div class="lg-cad-wrap"><div class="lg-cad" role="log" aria-label="Transcrição da aula, do começo até agora"><p class="dica lg-vazio">Quando alguém no palco falar, a fala aparece aqui, com o nome de quem falou.</p></div>'
      + '<button type="button" class="lg-volta" hidden>' + IC_DESCE + 'Voltar ao vivo<b></b></button></div>'
      + '<div class="lg-cad-pe"><span class="lg-rasc-ex">cinza: ainda corrigindo</span><span>·</span><span class="lg-ok-ex">branco: corrigido</span></div>';
    const lista = raiz.querySelector('.lg-cad'), volta = raiz.querySelector('.lg-volta');
    const distFim = function(){ return lista.scrollHeight - lista.scrollTop - lista.clientHeight; };
    function descer(){ if(V.seguir && raiz.isConnected){ lista.scrollTop = lista.scrollHeight; V.autoTop = lista.scrollTop; } }
    function mostrarVolta(){
      volta.hidden = V.seguir;
      volta.querySelector('b').textContent = V.novas ? (V.novas === 1 ? ' · 1 fala nova' : ' · ' + V.novas + ' falas novas') : '';
    }
    // rolar para cima (acima de onde o caderno se pôs sozinho) para de descer; voltar ao fim, à mão ou pelo botão, volta a seguir
    lista.addEventListener('scroll', function(){
      if(raiz.isConnected) V.topo = lista.scrollTop;
      if(distFim() <= 4){ if(!V.seguir){ V.seguir = true; V.novas = 0; } }
      else if(lista.scrollTop < V.autoTop - 2) V.seguir = false;
      mostrarVolta();
    });
    volta.addEventListener('click', function(){ V.seguir = true; V.novas = 0; lista.scrollTop = lista.scrollHeight; V.autoTop = lista.scrollTop; mostrarVolta(); });
    function contar(){
      const n = V.itens.length;
      raiz.querySelector('.lg-conta').textContent = n === 1 ? '1 fala' : n + ' falas';
      const vz = raiz.querySelector('.lg-vazio'); if(vz) vz.hidden = n > 0;
    }

    // ── uma fala no caderno: o bloco com o nome (cobre, serifado) e as frases (texto, sem serifa) ──
    function pintarItem(it){
      if(!it.el) return;
      it.el.className = 'lg-fr' + (it.rasc ? ' rasc' : '') + (it.recem ? ' recem' : '');
      it.el.textContent = it.texto;
      if(it.corr){ const c = document.createElement('span'); c.className = 'lg-corr'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = 'corrigindo<i></i><i></i><i></i>'; it.el.appendChild(c); }
    }
    function anexar(it){
      let b = V.bloco;
      if(!b || b.uid !== it.uid || it.ini - b.ultimo > MESMO_BLOCO){
        const d = document.createElement('div'); d.className = 'lg-fala';
        d.innerHTML = '<div class="lg-fala-cab"><span class="lg-quem"></span><span class="lg-min" title="Hora da fala"></span></div><p></p>';
        d.querySelector('.lg-quem').textContent = it.nome + ':';
        d.querySelector('.lg-min').textContent = hora(it.ini);
        lista.appendChild(d);
        b = V.bloco = { uid: it.uid, p: d.querySelector('p'), ultimo: it.ini };
        if(!V.seguir){ V.novas++; mostrarVolta(); }
      }
      if(b.p.childNodes.length) b.p.appendChild(document.createTextNode(' '));
      it.el = document.createElement('span');
      pintarItem(it);
      b.p.appendChild(it.el);
      b.ultimo = Math.max(b.ultimo, it.ini);
    }
    function refazer(){
      Array.from(lista.querySelectorAll('.lg-fala')).forEach(function(x){ x.remove(); });
      V.bloco = null;
      const seguia = V.seguir; V.seguir = true;
      V.itens.forEach(anexar);
      V.seguir = seguia;
      contar(); descer();
    }
    // em ordem de hora: o normal é chegar no fim; o que chega fora de ordem (o caderno de quem chegou atrasado) refaz tudo
    function inserir(it){
      const ult = V.itens[V.itens.length - 1];
      V.itens.push(it);
      V.porK.set(it.k, it);
      if(it.id) V.porId.set(it.id, it);
      if(!ult || it.ini >= ult.ini){ anexar(it); contar(); descer(); }
      else { V.itens.sort(function(a, b){ return a.ini - b.ini; }); refazer(); }
    }

    // ── a legenda no quadro: a fala mais recente, no máximo 2 linhas (o fim do que foi dito) ──
    function pintarLegenda(){
      const el = V.legEl; if(!el) return;
      const it = V.atual;
      if(!V.legOn || !it || !it.texto){ el.hidden = true; return; }
      el.innerHTML = '<div><span class="lg-leg-q">' + esc(it.nome) + ':</span><span class="' + (it.rasc ? 'rasc' : 'ok') + '">' + esc(it.texto) + '</span></div>';
      el.hidden = false;
    }
    function mostrar(it){
      V.atual = it;
      pintarLegenda();
      clearTimeout(V.someT);
      V.someT = setTimeout(function(){ if(V.atual === it){ V.atual = null; pintarLegenda(); } }, SOME);
    }

    // ── o rascunho, da transcrição da sala (cada computador recebe a sua) ──
    function fala(f){
      if(!f || !f.uid || !op.noPalco(f.uid)) return null;   // fora do palco: não aparece
      const texto = limpa(f.texto); if(!texto) return null;
      const k = 'r' + (f.id || (f.uid + ':' + f.inicio));
      let it = V.porK.get(k);
      if(!it){
        it = { k: k, id: null, origem: 'r', uid: f.uid, nome: op.nome(f.uid, f.nome), ini: Number(f.inicio) || Date.now(), texto: texto, rasc: true, corr: false };
        inserir(it);
      } else if(it.rasc && !it.id){
        it.texto = texto; pintarItem(it); descer();
      }
      if(!f.parcial && it.rasc && !it.id && !it.esperando){
        it.esperando = true; it.corr = true; pintarItem(it);
        // ninguém corrigiu (quem dirige saiu, a função caiu): o rascunho fica, sem os pontinhos
        setTimeout(function(){ if(it.corr){ it.corr = false; it.rasc = false; pintarItem(it); if(V.atual === it) pintarLegenda(); } }, SEM_CORRECAO);
      }
      mostrar(it);
      return it;
    }
    // ── a fala corrigida (mensagem "lg" de quem dirige, ou a minha correção) ──
    function pendenteDe(uid){ return V.itens.find(function(x){ return x.uid === uid && x.origem === 'r' && !x.id; }) || null; }
    function final(o){
      if(!o || typeof o.t !== 'string' || !o.uid) return;
      const texto = limpa(o.t).slice(0, 4000); if(!texto) return;
      const id = Number(o.id) > 0 ? Number(o.id) : null;
      let it = (id && V.porId.get(id)) || (o.k && V.porK.get(String(o.k))) || pendenteDe(String(o.uid));
      const nova = !it;
      if(nova){
        it = { k: String(o.k || ('d' + (id || Date.now()))), id: null, origem: 'd', uid: String(o.uid), nome: limpa(o.nome).slice(0, 80) || op.nome(String(o.uid)), ini: Number(o.ini) || Date.now(), texto: texto, rasc: false, corr: false };
        inserir(it);
      }
      it.texto = texto;
      it.rasc = o.s === 'rascunho';
      it.corr = false;
      if(id && !it.id){ it.id = id; V.porId.set(id, it); }
      if(o.k && !V.porK.has(String(o.k))) V.porK.set(String(o.k), it);
      it.recem = o.s === 'corrigida';
      if(!nova) pintarItem(it);
      if(it.recem) setTimeout(function(){ it.recem = false; pintarItem(it); }, 2400);
      descer();
      if(V.atual === it || nova || !V.atual) mostrar(it);
      if(!it.rasc && op.anuncio) op.anuncio(it.nome + ': ' + it.texto);
    }
    // ── o que já foi dito antes de eu chegar ──
    function historico(falas){
      let mudou = false;
      (falas || []).forEach(function(r){
        const id = Number(r.id); if(!(id > 0) || V.porId.has(id)) return;
        const it = { k: 'd' + id, id: id, origem: 'd', uid: String(r.quem || ''), nome: limpa(r.nome).slice(0, 80) || 'Alguém', ini: Date.parse(r.inicio) || Date.now(), texto: limpa(r.texto), rasc: false, corr: false };
        if(!it.texto) return;
        V.itens.push(it); V.porK.set(it.k, it); V.porId.set(id, it); mudou = true;
      });
      if(mudou){ V.itens.sort(function(a, b){ return a.ini - b.ini; }); refazer(); }
    }
    function ultimoId(){ let m = 0; V.porId.forEach(function(_, id){ if(id > m) m = id; }); return m; }
    // ── as últimas falas corrigidas (o contexto para a próxima correção) ──
    function ultimas(n){ return V.itens.filter(function(x){ return !x.rasc && x.texto; }).slice(-n).map(function(x){ return x.texto; }); }
    // ── baixar o caderno inteiro (texto simples) ──
    function baixar(){
      if(!V.itens.length) return false;
      const linhas = ['Caderno da aula · ' + (op.titulo() || 'Estúdio da Falcon'), 'Baixado em ' + new Date().toLocaleString('pt-BR'), ''];
      let uid = null, ultimo = 0, buf = [];
      const fechaBloco = function(){ if(buf.length){ linhas.push(buf.join(' ')); linhas.push(''); buf = []; } };
      V.itens.forEach(function(it){
        if(it.uid !== uid || it.ini - ultimo > MESMO_BLOCO){ fechaBloco(); linhas.push('[' + hora(it.ini) + '] ' + it.nome + ':'); uid = it.uid; }
        buf.push(it.texto); ultimo = it.ini;
      });
      fechaBloco();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([linhas.join('\n')], { type: 'text/plain;charset=utf-8' }));
      const d = new Date();
      a.download = 'caderno-da-aula-' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '.txt';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
      return true;
    }
    return {
      raiz: raiz,
      // o lugar da legenda (um elemento .lg-leg): a página decide onde fica
      legenda: function(el){ V.legEl = el; pintarLegenda(); },
      legOn: function(){ return V.legOn; },
      ligarLeg: function(on){ V.legOn = !!on; try{ localStorage.setItem(GUARDA_LEG, on ? '1' : '0'); }catch(_){} pintarLegenda(); },
      // a aba ou a gaveta puseram o caderno na tela: volta à rolagem de antes (ou ao fim, se estava seguindo)
      mostrado: function(){ if(V.seguir) descer(); else if(V.topo != null) lista.scrollTop = V.topo; },
      fala: fala, final: final, historico: historico, ultimoId: ultimoId, ultimas: ultimas, baixar: baixar,
      quantas: function(){ return V.itens.length; },
      apagarLegenda: function(){ V.atual = null; pintarLegenda(); },
    };
  }
  // o caderno pela função (quem está no evento, com a conta; quem entrou pelo link, com o código e a entrada)
  async function buscarCaderno(sb, corpo){
    const r = await sb.functions.invoke('estudio-legenda', { body: Object.assign({ acao: 'caderno', apos: new Date(Date.now() - HORAS * 3600000).toISOString() }, corpo) });
    return resposta(r);
  }
  window.EstudioLegendas = { Vista: Vista, buscarCaderno: buscarCaderno, resposta: resposta, IC_CC: IC_CC, IC_BAIXA: IC_BAIXA };

  // ═══ o módulo do estúdio (estudio.js, pelos Extras) ═══
  (window.__estudioExtras = window.__estudioExtras || []).push({ nome: 'legendas', iniciar: function(api){
    const S = api.S;
    const ligadas = function(){ return !!(S.ev && S.ev.legendas); };
    const meuPapel = function(){ return (S.sala && S.sala.papel) || 'dono'; };
    const nome = function(uid, n){ const i = api.sala.identidade(uid); return (i && i.nome) || n || 'Alguém'; };
    const vista = Vista({
      noPalco: function(uid){ return api.sala.ligada() ? api.sala.noPalco().indexOf(uid) >= 0 : uid === S.uid; },
      nome: nome,
      titulo: function(){ return (S.ev && S.ev.titulo) || ''; },
    });
    const M = { corrigidas: new Set(), carregando: false, mudando: false };

    // ── a legenda fica fora do recorte da gravação: sobre o quadro quando a captura é só do quadro; embaixo quando é
    //    um recorte da tela (o que ficar por cima do quadro entraria no vídeo) ──
    function posicionar(){
      const mold = api.moldura(); if(!mold) return;
      let el = document.getElementById('lgLeg');
      if(!el){ el = document.createElement('div'); el.id = 'lgLeg'; el.className = 'lg-leg'; el.setAttribute('aria-hidden', 'true'); el.hidden = true; }
      const sobre = api.capturaModo() === 'elemento';
      const pai = sobre ? mold : mold.parentNode;
      el.classList.toggle('embaixo', !sobre);
      if(el.parentNode !== pai){ if(sobre) pai.appendChild(el); else pai.insertBefore(el, mold.nextSibling); }
      vista.legenda(el);
    }

    // ── o caderno de quem chega ──
    async function carregar(){
      if(M.carregando || !ligadas() || !S.ev) return;
      M.carregando = true;
      try{
        let desde = vista.ultimoId(), mais = true, voltas = 0;
        while(mais && voltas < 10){
          const d = await buscarCaderno(api.sb, { evento: S.ev.id, desde: desde });
          if(!d.ok){ if(d.erro !== 'sem_acesso') console.warn('[legendas] caderno', d.erro, d.detalhe || ''); break; }
          vista.historico(d.falas);
          desde = vista.ultimoId(); mais = !!d.mais; voltas++;
        }
      }catch(e){ console.warn('[legendas] caderno', e && e.message); }
      finally{ M.carregando = false; }
    }

    // ── a correção: só o computador principal de quem dirige, uma vez por fala ──
    function unidadeTxt(){ const u = S.unidade; return u ? ((u.numero ? 'Unidade ' + u.numero + ' · ' : '') + (u.titulo || '')) : (S.ev && S.ev.titulo) || ''; }
    function mandar(o){ vista.final(o); api.sala.enviar('lg', o); }
    function corrigir(f, it){
      if(M.corrigidas.has(it.k)) return;
      M.corrigidas.add(it.k);
      const fim = Number(f.chegou) || Date.now();
      const inicio = Math.min(Number(f.inicio) || fim, fim);
      const base = { k: it.k, uid: it.uid, nome: it.nome, ini: inicio };
      const corpo = {
        acao: 'corrigir', evento: S.ev.id, quem: it.uid, nome: it.nome, inicio: inicio, fim: fim, rascunho: it.texto,
        antes: vista.ultimas(3), unidade: unidadeTxt(), secao: api.secaoAtual(),
        palco: (api.sala.ligada() ? api.sala.noPalco() : [S.uid]).map(function(u){ return nome(u); }),
      };
      let mandouRascunho = false;
      const t = setTimeout(function(){ mandouRascunho = true; mandar(Object.assign({ t: it.texto, s: 'rascunho' }, base)); }, ESPERA_IA);
      api.sb.functions.invoke('estudio-legenda', { body: corpo }).then(resposta).then(function(d){
        clearTimeout(t);
        if(d && d.ok) mandar(Object.assign({ id: d.id, t: d.texto, s: d.situacao }, base));
        else {
          if(d && d.erro && d.erro !== 'legendas_desligadas') console.warn('[legendas] correção', d.erro, d.detalhe || '');
          if(!mandouRascunho) mandar(Object.assign({ t: it.texto, s: 'rascunho' }, base));
        }
      }).catch(function(e){
        clearTimeout(t);
        console.warn('[legendas] correção', e && e.message);
        if(!mandouRascunho) mandar(Object.assign({ t: it.texto, s: 'rascunho' }, base));
      });
    }

    // ── ligar e desligar (quem dirige) ──
    async function mudar(on, idioma){
      if(M.mudando || !api.dirige()) return;
      const sala = api.sala.ligada();
      if(api.gravando()){
        if(!sala){ api.toast('Pare a gravação para ' + (on ? 'ligar' : 'desligar') + ' as legendas.', true); api.renderPainel(); return; }
        const ok = await new Promise(function(res){
          api.janela('<span class="lab">Legendas ao vivo</span><h2>' + (on ? 'Ligar' : 'Desligar') + ' no meio da gravação?</h2>'
            + '<p>Para a legenda ' + (on ? 'começar' : 'parar') + ', quem fala entra de novo na sala. Por alguns segundos, as câmeras dos convidados somem do quadro e isso entra na gravação.</p>'
            + '<p class="dica">O melhor é ' + (on ? 'ligar' : 'desligar') + ' antes de gravar ou numa pausa.</p>'
            + '<div class="jan-pe"><button class="btn" type="button" id="lgNao">Agora não</button><button class="btn btn-primary" type="button" id="lgSim">' + (on ? 'Ligar' : 'Desligar') + ' mesmo assim</button></div>', false, function(){ res(false); });
          const sim = document.getElementById('lgSim'), nao = document.getElementById('lgNao');
          if(sim) sim.addEventListener('click', function(){ res(true); api.fechar(); });
          if(nao) nao.addEventListener('click', function(){ api.fechar(); });
        });
        if(!ok){ api.renderPainel(); return; }
      }
      M.mudando = true; api.renderPainel();
      const antes = ligadas();
      let d;
      try{ d = await resposta(await api.sb.functions.invoke('estudio-ingresso', { body: { acao: 'legendas', evento: S.ev.id, ligar: on, idioma: idioma || (S.ev && S.ev.legendas_idioma) || 'pt-BR' } })); }
      catch(e){ d = { ok: false, erro: 'falha', detalhe: e && e.message }; }
      M.mudando = false;
      if(!d.ok){
        const msg = d.erro === 'nao_configurado' ? 'a sala da Cloudflare ainda não está ligada.' : d.erro === 'so_quem_dirige' ? 'só quem dirige liga as legendas.' : d.erro === 'cloudflare' ? 'a Cloudflare não aceitou agora (' + (d.detalhe || 'sem detalhe') + ').' : d.erro === 'acao_desconhecida' ? 'falta publicar a função estudio-ingresso 1.5.' : (d.detalhe || d.erro || 'falha');
        api.toast('Não mudou: ' + msg, true); api.renderPainel(); return;
      }
      const mudouIdioma = !!S.ev.legendas_idioma && S.ev.legendas_idioma !== d.idioma;
      S.ev.legendas = !!d.legendas; S.ev.legendas_idioma = d.idioma;
      if(!sala){
        // sozinho (sem sala de vídeo): a transcrição precisa da sala; o estúdio abre de novo, já com ela
        if(d.legendas){ api.toast('Legendas ligadas. O estúdio abre de novo, já com a sala de vídeo que faz a transcrição.'); setTimeout(function(){ location.reload(); }, 1800); }
        api.renderPainel(); return;
      }
      if(d.legendas !== antes || (d.legendas && mudouIdioma)){
        api.sala.enviar('lgcfg', { on: !!d.legendas, idioma: d.idioma });
        api.sala.voltaLogo();   // quem fala vai sair e voltar: sem "saiu da sala" e "entrou na sala"
        if(TRANSCRITOS.indexOf(meuPapel()) >= 0) setTimeout(function(){ api.sala.reentrar(); }, 700);
        api.toast(d.legendas ? 'Legendas ligadas' + (d.termos ? ', com ' + d.termos + ' termos da matéria' : '') + '. Quem fala entra de novo na sala, em alguns segundos, e a legenda começa.' : 'Legendas desligadas. Quem fala entra de novo na sala, em alguns segundos.');
      }
      if(d.legendas) carregar();
      else vista.apagarLegenda();
      api.renderPainel();
    }

    // ── a aba Transcrição ──
    function renderAba(el){
      el.innerHTML = '';
      const aba = document.createElement('div'); aba.className = 'lg-aba';
      let h = '';
      if(api.dirige()){
        const on = ligadas(), idioma = (S.ev && S.ev.legendas_idioma) || 'pt-BR';
        h += '<div class="caixa lg-dir"><div class="tog' + (on ? ' on' : '') + '" role="switch" tabindex="0" aria-checked="' + on + '" id="lgTog"><span>Legendas ao vivo' + (M.mudando ? ' · mudando…' : '')
          + '<small>' + (on ? 'Ligadas: a sala transcreve quem fala no palco e a IA corrige cada frase com os verbetes da matéria. Fora do vídeo gravado.' : 'Desligadas. Ligue antes de gravar: quem fala entra de novo na sala por alguns segundos.') + '</small></span><span class="tg"></span></div>'
          + '<div class="lg-idioma"><label for="lgIdioma">Idioma da fala</label><select class="inp mini-sel" id="lgIdioma"' + (M.mudando ? ' disabled' : '') + '>'
          + IDIOMAS.map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === idioma ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div>'
          + (on ? '<p class="dica">Custa por pessoa falando: cerca de US$ 0,55 por hora na Cloudflare e US$ 0,21 por hora de correção.</p>' : '') + '</div>';
      }
      if(ligadas()){
        h += '<div class="lg-barra"><div class="tog' + (vista.legOn() ? ' on' : '') + '" role="switch" tabindex="0" aria-checked="' + vista.legOn() + '" id="lgMinha"><span><span class="lg-tit">' + IC_CC + 'Legenda na minha tela</span><small>Só para você. O caderno continua enchendo.</small></span><span class="tg"></span></div>'
          + (api.dirige() ? '<button class="mini-tog" type="button" id="lgBaixar" title="Baixar o caderno inteiro (texto simples)">' + IC_BAIXA + 'Baixar</button>' : '') + '</div>';
      } else if(!api.dirige()){
        h += '<p class="dica">As legendas desta aula estão desligadas.</p>';
      }
      aba.innerHTML = h;
      el.appendChild(aba);
      if(ligadas()){ aba.appendChild(vista.raiz); vista.mostrado(); }
      const tg = aba.querySelector('#lgTog');
      if(tg){
        const vai = function(){ if(!M.mudando) mudar(!ligadas(), aba.querySelector('#lgIdioma').value); };
        tg.addEventListener('click', vai);
        tg.addEventListener('keydown', function(e){ if(e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); vai(); } });
      }
      const sel = aba.querySelector('#lgIdioma');
      if(sel) sel.addEventListener('change', function(){ if(ligadas()) mudar(true, sel.value); else S.ev.legendas_idioma = sel.value; });
      const mi = aba.querySelector('#lgMinha');
      if(mi){
        const troca = function(){ vista.ligarLeg(!vista.legOn()); mi.classList.toggle('on', vista.legOn()); mi.setAttribute('aria-checked', String(vista.legOn())); };
        mi.addEventListener('click', troca);
        mi.addEventListener('keydown', function(e){ if(e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); troca(); } });
      }
      const bx = aba.querySelector('#lgBaixar');
      if(bx) bx.addEventListener('click', function(){ if(!vista.baixar()) api.toast('O caderno ainda está vazio.'); });
    }

    posicionar();
    return {
      aba: { id: 'transcricao', rotulo: 'Transcrição', visivel: function(){ return ligadas() || api.dirige(); }, render: renderAba },
      fala: function(f){
        if(!ligadas()) return;
        const it = vista.fala(f);
        if(it && !f.parcial && api.dirige() && api.sala.souPrincipal()) corrigir(f, it);
      },
      receber: function(tipo, o, de){
        if(tipo === 'lg'){ if(api.sala.dirigeUid(de)) vista.final(o); return true; }
        if(tipo === 'lgcfg'){
          if(!api.sala.dirigeUid(de) || !o || !S.ev) return true;
          const antes = ligadas(), mudouIdioma = S.ev.legendas_idioma !== o.idioma;
          S.ev.legendas = !!o.on; if(typeof o.idioma === 'string') S.ev.legendas_idioma = o.idioma;
          if(S.ev.legendas !== antes || (S.ev.legendas && mudouIdioma)){
            if(!o.so_voce) api.sala.voltaLogo();   // quem fala vai sair e voltar: sem "saiu da sala" e "entrou na sala"
            if(TRANSCRITOS.indexOf(meuPapel()) >= 0) setTimeout(function(){ api.sala.reentrar(); }, 400 + Math.random() * 1200);
          }
          if(S.ev.legendas !== antes) api.toast(S.ev.legendas ? 'Quem dirige ligou as legendas desta aula: aba Transcrição.' : 'Quem dirige desligou as legendas desta aula.');
          if(S.ev.legendas) carregar(); else vista.apagarLegenda();
          api.renderPainel();
          return true;
        }
        return false;
      },
      // quem acabou de entrar pode ter pego o ingresso antes de uma troca (ex.: esperou na sala de espera enquanto
      // quem dirige desligava): o principal de quem dirige manda o estado de agora só para essa pessoa
      aoChegar: function(uid){ if(S.ev && api.dirige() && api.sala.souPrincipal()) api.sala.enviar('lgcfg', { on: ligadas(), idioma: S.ev.legendas_idioma || 'pt-BR', so_voce: true }, { para: [uid] }); },
      aoSala: function(st){ if(st === 'dentro' && ligadas()) carregar(); },
      aoRender: posicionar,
    };
  } });
})();
