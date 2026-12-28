/* Falcon · Ao vivo: o chat e as perguntas da aula (28/12/2026, SQL 266 + função estudio-aovivo v1.3).
   Uma peça só, usada em três lugares: a página do celular (aovivo.js), o Estúdio (estudio-chat.js: quem dirige e o
   convidado) e a página de quem entrou pelo link (estudio-visita.js).
   Maquete aprovada: Falcon-cacd-moldes/mockups/estudio-ideias/ideias-0612.html (parte 1).
   Quem usa a peça cuida do servidor e do tempo real; ela guarda as mensagens, desenha e devolve o que a pessoa pediu.

   FalconChat(op) → a peça. op:
     dirige: true para quem dirige (Pôr no quadro, Respondida, Virar pergunta, Apagar, X para tirar, e o modo do chat)
     via: 'celular' | 'link' | 'convidado' (de quem não dirige); celular: true na página do celular (letras e botões maiores)
     nome()                   o nome com que a mensagem aparece enquanto ainda não chegou ao servidor
     chamar(acao, corpo) → promessa de { ok, ... } ou { ok: false, erro, modo? } (nunca lança)
     avisar(texto, erro)      um aviso curto da página (toast)
     tirar({ a, de })         quem dirige clicou no X de uma pessoa ("a": "p12" celular, "s3" sala)
     vazio()                  o texto (HTML) do chat ainda sem mensagens
     mudou()                  algo mudou: contas das abas, modo, pergunta no quadro
     fim(erro)                a entrada da pessoa não vale mais (expulso, plateia_fechada, segredo_invalido)
   A peça: carregar(chat), receber(aviso do canal), voto({ id, v }), sai(ids), montar(el, 'chat' | 'perg'), soltar(),
     aVista(aba | null), abertas(), novas(), noQuadro(), modo(), digitando(), limpar(). */
(function(){
  'use strict';
  const VIA = { celular: 'pelo celular', link: 'pelo link', convidado: 'convidado', dirige: 'quem dirige' };
  const MAX_NA_TELA = 400;
  const sv = function(d, w){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.7) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  const IC = {
    enviar: sv('<path d="M12 19V5.5M6 11l6-6 6 6"/>', 1.9),
    sobe: sv('<path d="M6.5 14.5L12 9l5.5 5.5"/>', 1.9),
    x: sv('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', 1.9),
    ok: sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 1.9),
    quadro: sv('<rect x="3.5" y="4.5" width="17" height="12" rx="1.2"/><path d="M9 20h6M12 16.5V20"/>'),
    balao: sv('<path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H11l-4.5 4v-4a2 2 0 0 1-2-2z"/><path d="M10.4 8.6a1.7 1.7 0 1 1 2.3 1.6c-.5.2-.7.5-.7 1"/><circle cx="12" cy="13" r=".5"/>'),
    lixo: sv('<path d="M5 7h14M10 7V5h4v2M7 7l.8 12h8.4L17 7M10.3 10.5v5.5M13.7 10.5v5.5"/>'),
    seta: sv('<path d="M6.5 9.5L12 15l5.5-5.5"/>'),
    volta: sv('<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.2v4.1h4.1"/>'),
  };
  const esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const hora = function(ms){ const d = new Date(Number(ms) || 0); return isNaN(d) || !ms ? '' : d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); };
  const linha = function(v){ return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  const ERROS = {
    chat_cedo: 'Espere um instante antes de mandar outra.',
    chat_repetido: 'Você acabou de mandar essa mesma frase.',
    chat_cheio: 'Muita gente escrevendo agora. Tente de novo em alguns segundos.',
    calado: 'Quem dirige a aula tirou você do chat.',
    texto_invalido: 'Escreva alguma coisa antes de enviar.',
    pergunta_respondida: 'Esta pergunta já foi respondida.',
    chat_invalido: 'Esta mensagem não está mais no chat.',
    ja_e_pergunta: 'Esta mensagem já virou pergunta.',
    rede: 'Não saiu: sem conexão. Tente de novo.',
  };
  const FIM = ['expulso', 'plateia_fechada', 'segredo_invalido', 'codigo_invalido'];
  let serie = 0;

  // o que chega do servidor ou do canal é conferido antes de entrar
  function limparItem(o){
    if(!o || typeof o !== 'object' || !(Number(o.id) > 0) || (o.k !== 'msg' && o.k !== 'perg')) return null;
    const x = { id: Number(o.id), k: o.k, de: String(o.de || '').slice(0, 60), via: VIA[o.via] ? o.via : 'celular', t: String(o.t || '').slice(0, 300), em: Number(o.em) || 0, a: String(o.a || '').slice(0, 24) };
    if(x.k === 'perg'){ x.v = Math.max(0, Number(o.v) || 0); x.ok = !!o.ok; x.q = !!o.q; }
    return x;
  }

  function FalconChat(op){
    const n = ++serie;
    const C = { modo: 'aberto', msgs: new Map(), pergs: new Map(), votos: new Set(), saiu: new Set(), chegou: new Map(), eu: '', calado: false, vista: null, lida: 0, novas: 0, verResp: false, enviando: { msg: false, perg: false }, pend: [], seqP: 0, carregou: false };
    const P = { chat: criar('chat'), perg: criar('perg') };
    let avisoT = {};

    // ── as duas telas ficam prontas uma vez e só mudam por dentro: o que está sendo escrito não some ──
    function criar(aba){
      const r = document.createElement('div');
      r.className = 'fch fch-p-' + aba + (op.dirige ? ' dirige' : '') + (op.celular ? ' cel' : ''); r.dataset.fch = aba;
      const max = aba === 'chat' ? 300 : 240, id = 'fch' + n + aba;
      const form = '<form class="fch-form" novalidate><label class="fch-sl" for="' + id + '">' + (aba === 'chat' ? 'Mensagem' : 'Pergunta') + '</label>'
        + '<textarea id="' + id + '" class="fch-inp" rows="1" maxlength="' + max + '" autocomplete="off" enterkeyhint="send"></textarea>'
        + '<button type="submit" class="fch-enviar" aria-label="' + (aba === 'chat' ? 'Enviar a mensagem' : 'Enviar a pergunta') + '">' + IC.enviar + '</button></form>';
      r.innerHTML = (op.dirige && aba === 'chat' ? '<div class="fch-modo"><span id="' + id + 'm">Quem pode escrever</span><div class="fch-seg" role="group" aria-labelledby="' + id + 'm">'
            + [['aberto', 'Aberto'], ['perg', 'Só perguntas'], ['fechado', 'Fechado']].map(function(m){ return '<button type="button" data-fch-modo="' + m[0] + '" aria-pressed="false">' + m[1] + '</button>'; }).join('') + '</div></div>' : '')
        + '<div class="fch-rola"' + (aba === 'chat' ? ' role="log" aria-live="polite" aria-relevant="additions"' : '') + ' tabindex="-1"></div>'
        + (aba === 'chat' ? '<button type="button" class="fch-desce" hidden>' + IC.seta + '<span>Mensagens novas</span></button>' : '')
        + '<p class="fch-nota" hidden></p>'
        + (op.dirige && aba === 'perg' ? '' : form)
        + '<p class="fch-aviso" role="status"></p>';
      const s = { aba: aba, raiz: r, lista: r.querySelector('.fch-rola'), form: r.querySelector('.fch-form'), inp: r.querySelector('.fch-inp'), nota: r.querySelector('.fch-nota'), aviso: r.querySelector('.fch-aviso'), desce: r.querySelector('.fch-desce'), pos: null };
      r.addEventListener('click', function(e){ clique(e, s); });
      if(s.form){
        s.form.addEventListener('submit', function(e){ e.preventDefault(); enviar(s); });
        s.inp.addEventListener('keydown', function(e){
          if(e.key === 'Enter' && !e.shiftKey && !e.isComposing){ e.preventDefault(); enviar(s); }
        });
        s.inp.addEventListener('input', function(){ crescer(s); if(s.aviso.textContent) dizer(s, ''); });
        // tocar em Enviar não tira o cursor do campo: no celular, o teclado fica aberto para a próxima
        s.form.querySelector('.fch-enviar').addEventListener('mousedown', function(e){ e.preventDefault(); });
      }
      s.lista.addEventListener('scroll', function(){ if(s.raiz.isConnected && s.lista.clientHeight) s.pos = embaixo(s) ? null : s.lista.scrollTop; if(s.desce && s.pos == null) s.desce.hidden = true; }, { passive: true });
      return s;
    }
    function crescer(s){ const i = s.inp; i.style.height = 'auto'; i.style.height = Math.min(i.scrollHeight + 2, 132) + 'px'; }
    function embaixo(s){ const l = s.lista; return l.scrollHeight - l.scrollTop - l.clientHeight < 48; }
    function descer(s){ s.pos = null; s.lista.scrollTop = s.lista.scrollHeight; if(s.desce) s.desce.hidden = true; }

    // ── as mensagens ──
    const meu = function(x){ return op.dirige ? x.a === 'd' && !!x.meu : !!C.eu && x.a === C.eu; };
    const podeTirar = function(x){ return op.dirige && /^[ps]\d+$/.test(x.a); };
    // o nome, de onde a pessoa escreve e, para quem dirige, o X que tira a pessoa (aparece ao passar o mouse)
    function nomeHTML(x, cls){
      const onde = x.a.charAt(0) === 'p' ? 'da aula' : 'do chat';
      return '<b class="' + cls + (meu(x) ? ' eu' : '') + '">' + esc(x.de) + '</b><span class="fch-via' + (x.via === 'dirige' ? ' dir' : '') + '">' + VIA[x.via] + '</span>'
        + (x.q ? '<span class="fch-via dir">no quadro</span>' : '')
        + (podeTirar(x) ? '<button type="button" class="fch-tirar" data-fch-tirar="' + esc(x.a) + '" data-de="' + esc(x.de) + '" title="Tirar ' + onde + '" aria-label="Tirar ' + esc(x.de) + ' ' + onde + '">' + IC.x + '</button>' : '');
    }
    function noMsg(x){
      const d = document.createElement('div');
      d.className = 'fch-msg'; d.dataset.id = x.id;
      const virou = Array.from(C.pergs.values()).some(function(p){ return p.t === x.t && p.a === x.a; });
      d.innerHTML = '<div class="fch-de">' + nomeHTML(x, 'fch-nome') + '<span class="fch-h">' + hora(x.em) + '</span></div><p>' + esc(x.t) + '</p>'
        + (op.dirige ? '<div class="fch-acs">' + (x.via === 'dirige' || virou ? '' : '<button type="button" class="fch-ic" data-fch-fazer="virar" data-id="' + x.id + '" title="Virar pergunta" aria-label="Virar pergunta">' + IC.balao + '</button>')
          + '<button type="button" class="fch-ic perigo" data-fch-fazer="apagar" data-id="' + x.id + '" title="Apagar a mensagem" aria-label="Apagar a mensagem">' + IC.lixo + '</button></div>' : '');
      return d;
    }
    function pintarChat(tudo){
      const s = P.chat, l = s.lista, baixo = s.pos == null;
      if(tudo) l.innerHTML = '';
      const vivas = Array.from(C.msgs.values()).sort(function(a, b){ return a.id - b.id; });
      const ids = new Set(vivas.map(function(x){ return String(x.id); }));
      const nos = new Map();
      Array.from(l.children).forEach(function(el){ if(!el.dataset.id || !ids.has(el.dataset.id)) el.remove(); else nos.set(el.dataset.id, el); });
      let antes = null;   // o nó que vem depois do que está sendo posto (de baixo para cima)
      for(let i = vivas.length - 1; i >= 0; i--){
        const x = vivas[i]; let el = nos.get(String(x.id));
        if(!el){ el = noMsg(x); l.insertBefore(el, antes); if(C.carregou && !tudo && !document.hidden) el.classList.add('nova'); }
        antes = el;
      }
      C.pend.forEach(function(p){
        const el = noMsg(Object.assign({ id: 0, via: op.dirige ? 'dirige' : op.via || 'celular' }, p.x)), ac = el.querySelector('.fch-acs');
        el.dataset.id = 'p' + p.n; el.classList.add('indo'); if(ac) ac.remove(); l.appendChild(el);
      });
      if(!vivas.length && !C.pend.length){ const v = document.createElement('div'); v.className = 'fch-vazio'; v.innerHTML = (op.vazio && op.vazio()) || '<p>Ainda não há mensagens.</p>'; l.appendChild(v); }
      if(s.raiz.isConnected){ if(baixo) descer(s); else l.scrollTop = s.pos; }
    }
    // ── as perguntas: as abertas em ordem de votos (no empate, a mais antiga) e as respondidas recolhidas ──
    const lista = function(ok){ return Array.from(C.pergs.values()).filter(function(p){ return p.ok === ok; }).sort(function(a, b){ return ok ? b.id - a.id : b.v - a.v || a.id - b.id; }); };
    function pergHTML(p){
      const votei = C.votos.has(p.id), nv = p.v + (p.v === 1 ? ' voto' : ' votos');
      const voto = op.dirige || p.ok || C.calado
        ? '<span class="fch-voto fixo' + (votei ? ' meu' : '') + '" title="' + nv + '">' + IC.sobe + '<b>' + p.v + '</b><span class="fch-sl"> ' + (p.v === 1 ? 'voto' : 'votos') + '</span></span>'
        : '<button type="button" class="fch-voto" data-fch-votar="' + p.id + '" aria-pressed="' + votei + '" aria-label="' + (votei ? 'Tirar o meu voto desta pergunta' : 'Votar nesta pergunta') + ' (' + nv + ')">' + IC.sobe + '<b>' + p.v + '</b></button>';
      const b = function(fz, ic, t, extra){ return '<button type="button" class="fch-bt' + (extra || '') + '" data-fch-fazer="' + fz + '" data-id="' + p.id + '">' + ic + t + '</button>'; };
      const acs = !op.dirige ? '' : '<div class="fch-perg-acs">' + (p.ok ? b('reabrir', IC.volta, 'Reabrir') : (p.q ? b('tirar', IC.quadro, 'Tirar do quadro', ' on') : b('quadro', IC.quadro, 'Pôr no quadro')) + b('respondida', IC.ok, 'Respondida'))
        + '<button type="button" class="fch-ic perigo" data-fch-fazer="apagar" data-id="' + p.id + '" title="Apagar a pergunta" aria-label="Apagar a pergunta">' + IC.lixo + '</button></div>';
      return '<div class="fch-perg' + (p.q ? ' noq' : '') + (p.ok ? ' feita' : '') + '" data-id="' + p.id + '">' + voto + '<div><p>' + esc(p.t) + '</p><div class="fch-de">' + nomeHTML(p, 'fch-nome')
        + '</div>' + acs + '</div></div>';
    }
    let htmlPergs = null;
    function pintarPergs(){
      const l = P.perg.lista, a = lista(false), f = lista(true);
      const h = (a.length ? a.map(pergHTML).join('') : '<div class="fch-vazio"><p>' + (op.dirige ? 'Nenhuma pergunta aberta. A plateia pergunta pelo celular ou pela sala, e as mais votadas sobem.' : C.modo === 'fechado' ? 'Nenhuma pergunta aberta.' : 'Nenhuma pergunta aberta. Faça a primeira: as mais votadas sobem na lista.') + '</p></div>')
        + (f.length ? '<button type="button" class="fch-resp" data-fch-resp aria-expanded="' + C.verResp + '"><span>Respondidas (' + f.length + ')</span>' + IC.seta + '</button>' + (C.verResp ? f.map(pergHTML).join('') : '') : '');
      if(h === htmlPergs) return;
      htmlPergs = h;
      const at = document.activeElement, foco = at && l.contains(at) ? (at.dataset.fchVotar ? '[data-fch-votar="' + at.dataset.fchVotar + '"]' : at.dataset.fchFazer ? '[data-fch-fazer="' + at.dataset.fchFazer + '"][data-id="' + at.dataset.id + '"]' : at.dataset.fchResp != null ? '[data-fch-resp]' : '') : '';
      const st = l.scrollTop; l.innerHTML = h; l.scrollTop = st;
      if(foco){ const el = l.querySelector(foco); if(el) try{ el.focus({ preventScroll: true }); }catch(_){} }
    }
    // ── o que dá para escrever agora ──
    function pintarModo(){
      const m = C.modo, dir = !!op.dirige;
      P.chat.raiz.querySelectorAll('[data-fch-modo]').forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.fchModo === m)); });
      const chatOff = !dir && (C.calado || m !== 'aberto'), pergOff = !dir && (C.calado || m === 'fechado');
      P.chat.inp.disabled = chatOff; P.chat.inp.placeholder = C.calado ? 'Você não escreve mais neste chat' : chatOff ? 'Chat fechado por agora' : 'Escreva para a sala';
      P.chat.raiz.classList.toggle('off', chatOff);
      if(P.perg.inp){ P.perg.inp.disabled = pergOff; P.perg.inp.placeholder = C.calado ? 'Você não pergunta mais nesta aula' : pergOff ? 'Perguntas fechadas por agora' : 'Faça uma pergunta'; P.perg.raiz.classList.toggle('off', pergOff); }
      nota(P.chat, !dir && C.calado ? ERROS.calado : m === 'perg' ? (dir ? 'A plateia só manda perguntas agora. Você ainda escreve.' : 'Agora só perguntas: use a aba Perguntas.') : m === 'fechado' ? (dir ? 'O chat e as perguntas estão fechados para a plateia. Você ainda escreve.' : 'Quem dirige fechou o chat e as perguntas por agora.') : '');
      nota(P.perg, !dir && C.calado ? ERROS.calado : m === 'fechado' ? (dir ? 'As perguntas estão fechadas para a plateia. Para abrir, use a aba Chat.' : 'Quem dirige fechou as perguntas por agora.') : '');
      botoes();
    }
    function nota(s, t){ s.nota.textContent = t; s.nota.hidden = !t; }
    function botoes(){ [['chat', 'msg'], ['perg', 'perg']].forEach(function(x){ const s = P[x[0]]; if(s.form) s.form.querySelector('.fch-enviar').disabled = s.inp.disabled || C.enviando[x[1]]; }); }
    function dizer(s, t){ s.aviso.textContent = t || ''; clearTimeout(avisoT[s.aba]); if(t) avisoT[s.aba] = setTimeout(function(){ s.aviso.textContent = ''; }, 6000); }
    function contas(){ if(op.mudou) try{ op.mudou(); }catch(e){ console.error('[chat]', e); } }
    function contarNovas(){
      if(C.vista === 'chat'){ C.msgs.forEach(function(x){ if(x.id > C.lida) C.lida = x.id; }); C.novas = 0; return; }
      let q = 0; C.msgs.forEach(function(x){ if(x.id > C.lida && !meu(x)) q++; }); C.novas = q;
    }

    // ── o que entra ──
    function por(o){
      const x = limparItem(o); if(!x || C.saiu.has(x.id)) return null;   // uma lista atrasada não traz de volta o que já saiu
      const M = x.k === 'msg' ? C.msgs : C.pergs, antes = M.get(x.id);
      if(antes && antes.meu) x.meu = true;
      if(!antes) C.chegou.set(x.id, Date.now());
      M.set(x.id, x);
      if(x.k === 'perg'){
        if(x.q) C.pergs.forEach(function(p){ if(p.id !== x.id) p.q = false; });
        if(!antes && !op.dirige && C.eu && x.a === C.eu) C.votos.add(x.id);   // quem pergunta já conta um voto
      } else {
        const i = C.pend.findIndex(function(p){ return p.x.t === x.t && (op.dirige ? x.a === 'd' : x.a === C.eu); });
        if(i >= 0){ if(op.dirige) x.meu = true; C.pend.splice(i, 1); }
        if(C.msgs.size > MAX_NA_TELA) C.msgs.delete(Math.min.apply(null, Array.from(C.msgs.keys())));
      }
      return x;
    }
    function tirarIds(ids){ (Array.isArray(ids) ? ids : []).forEach(function(i){ i = Number(i); C.saiu.add(i); C.msgs.delete(i); C.pergs.delete(i); C.votos.delete(i); }); }
    function redesenhar(){ contarNovas(); pintarChat(); pintarPergs(); pintarModo(); contas(); }
    // a lista inteira do servidor (ao entrar, ao voltar e quando o tempo real cai): o que saiu lá sai aqui
    function carregar(c){
      if(!c || typeof c !== 'object') return;
      const ms = (Array.isArray(c.msgs) ? c.msgs : []).map(limparItem).filter(Boolean), ps = (Array.isArray(c.pergs) ? c.pergs : []).map(limparItem).filter(Boolean);
      const eu = op.dirige ? 'd' : String(c.eu || C.eu || '');
      if(!op.dirige && C.eu && eu !== C.eu) C.votos.clear();
      C.eu = eu;
      if(['aberto', 'perg', 'fechado'].indexOf(c.modo) >= 0) C.modo = c.modo;
      if('calado' in c) C.calado = !!c.calado;
      const idM = new Set(ms.map(function(x){ return x.id; })), menor = ms.length ? ms[0].id : Infinity, idP = new Set(ps.map(function(x){ return x.id; }));
      // o servidor manda as últimas 120: uma mais antiga que já estava na tela continua
      // e a que acabou de chegar pelo tempo real, enquanto esta lista vinha, também
      const agorinha = function(i){ return Date.now() - (C.chegou.get(i) || 0) < 5000; };
      Array.from(C.msgs.keys()).forEach(function(i){ if(!idM.has(i) && !agorinha(i) && (i > menor || ms.length < 120)) C.msgs.delete(i); });
      Array.from(C.pergs.keys()).forEach(function(i){ if(!idP.has(i) && !agorinha(i)) C.pergs.delete(i); });
      ms.forEach(por); ps.forEach(por);
      if(Array.isArray(c.votos)) C.votos = new Set(c.votos.map(Number));
      if(!C.carregou){ C.msgs.forEach(function(x){ if(x.id > C.lida) C.lida = x.id; }); }
      redesenhar(); C.carregou = true;
    }
    function receber(o){
      if(!o || typeof o !== 'object') return;
      if(o.k === 'item'){ const x = por(o.item); if(!x) return; const s = P.chat; if(x.k === 'msg' && s.pos != null && !meu(x) && s.desce) s.desce.hidden = false; redesenhar(); }
      else if(o.k === 'sai'){ tirarIds(o.ids); if(o.calado && o.calado === C.eu) C.calado = true; redesenhar(); }
      else if(o.k === 'votos'){ (Array.isArray(o.v) ? o.v : []).forEach(function(x){ const p = Array.isArray(x) && C.pergs.get(Number(x[0])); if(p) p.v = Math.max(0, Number(x[1]) || 0); }); pintarPergs(); contas(); }
      else if(o.k === 'modo' && ['aberto', 'perg', 'fechado'].indexOf(o.modo) >= 0){ C.modo = o.modo; dizer(P.chat, ''); dizer(P.perg, ''); redesenhar(); }
    }

    // ── o que sai ──
    function erro(s, d){
      const e = (d && d.erro) || 'rede';
      if(e === 'chat_fechado'){ if(d.modo) C.modo = d.modo; redesenhar(); return; }
      if(e === 'calado'){ C.calado = true; redesenhar(); return; }
      if(e === 'chat_invalido' && d.id) tirarIds([d.id]);
      if(FIM.indexOf(e) >= 0 && op.fim){ op.fim(e); return; }
      dizer(s, ERROS[e] || d.msg || 'Não saiu. Tente de novo.');
    }
    async function enviar(s){
      const tipo = s.aba === 'chat' ? 'msg' : 'perg', t = linha(s.inp.value);
      if(!t || s.inp.disabled || C.enviando[tipo]) return;
      let p = null;
      s.inp.value = ''; crescer(s); dizer(s, ''); C.enviando[tipo] = true; botoes();
      // a mensagem aparece na hora, mais clara até o servidor receber
      if(tipo === 'msg'){ p = { n: ++C.seqP, x: { t: t, de: op.nome ? op.nome() : 'Você', a: op.dirige ? 'd' : C.eu, em: Date.now(), k: 'msg', meu: true } }; C.pend.push(p); s.pos = null; pintarChat(); }
      const d = await op.chamar(op.dirige ? 'chat_escrever' : 'chat_enviar', op.dirige ? { texto: t } : { tipo: tipo, texto: t });
      C.enviando[tipo] = false;
      if(d && d.ok && d.item){ if(p){ const x = por(d.item); if(x) x.meu = true; } else { por(d.item); dizer(s, 'Pergunta enviada.'); } }
      if(p){ const i = C.pend.indexOf(p); if(i >= 0) C.pend.splice(i, 1); }
      redesenhar();
      if(!d || !d.ok){ if(!s.inp.value){ s.inp.value = t; crescer(s); } erro(s, d || {}); }
      else if(tipo === 'perg'){ const el = P.perg.lista.querySelector('.fch-perg[data-id="' + d.item.id + '"]'); if(el) el.scrollIntoView({ block: 'nearest' }); }
    }
    async function votar(id){
      const p = C.pergs.get(id); if(!p || p.ok || p.indo) return;
      const sim = !C.votos.has(id), era = p.v;
      p.indo = true; if(sim) C.votos.add(id); else C.votos.delete(id); p.v = Math.max(0, p.v + (sim ? 1 : -1)); pintarPergs();
      const d = await op.chamar('chat_votar', { pergunta: id, sim: sim }), q = C.pergs.get(id);
      p.indo = false; if(q) q.indo = false;
      if(d && d.ok){ if(sim) C.votos.add(id); else C.votos.delete(id); if(q) q.v = Number(d.v) || 0; }
      else { if(sim) C.votos.delete(id); else C.votos.add(id); if(q) q.v = era; erro(P.perg, Object.assign({ id: id }, d || {})); }
      pintarPergs(); contas();
    }
    async function fazer(id, oque, s, b){
      if(b){ if(b.disabled) return; b.disabled = true; }
      const d = await op.chamar('chat_item', { id: id, fazer: oque });
      if(b) b.disabled = false;
      if(!d || !d.ok){ erro(s, Object.assign({ id: id }, d || {})); redesenhar(); return; }
      if(d.sai) tirarIds(d.sai);
      if(d.item) por(d.item);
      if(oque === 'virar'){ pintarChat(true); if(op.avisar) op.avisar('A mensagem está na aba Perguntas.'); }
      redesenhar();
    }
    async function mudarModo(m){
      if(m === C.modo) return;
      const era = C.modo; C.modo = m; redesenhar();
      const d = await op.chamar('chat_modo', { modo: m });
      if(!d || !d.ok){ C.modo = era; redesenhar(); erro(P.chat, d || {}); }
    }
    function clique(e, s){
      const t = e.target.closest ? e.target : e.target.parentElement; if(!t) return;
      let b = t.closest('[data-fch-votar]'); if(b){ votar(Number(b.dataset.fchVotar)); return; }
      b = t.closest('[data-fch-fazer]'); if(b){ fazer(Number(b.dataset.id), b.dataset.fchFazer, s, b); return; }
      b = t.closest('[data-fch-modo]'); if(b){ mudarModo(b.dataset.fchModo); return; }
      b = t.closest('[data-fch-tirar]'); if(b){ if(op.tirar) op.tirar({ a: b.dataset.fchTirar, de: b.dataset.de }); return; }
      if(t.closest('[data-fch-resp]')){ C.verResp = !C.verResp; pintarPergs(); return; }
      if(t.closest('.fch-desce')) descer(s);
    }

    pintarChat(); pintarPergs(); pintarModo();
    return {
      carregar: carregar, receber: receber, sai: function(ids){ tirarIds(ids); redesenhar(); },
      voto: function(o){ const p = o && C.pergs.get(Number(o.id)); if(p){ p.v = Math.max(0, Number(o.v) || 0); pintarPergs(); contas(); } return !!p; },
      // põe a tela dentro de el (a mesma tela de sempre, com o que estava escrito e a rolagem de onde parou)
      montar: function(el, aba){
        const s = P[aba]; if(!s || !el) return;
        if(el.firstChild !== s.raiz || el.childNodes.length !== 1){ el.textContent = ''; el.appendChild(s.raiz); }
        if(s.inp) crescer(s);
        if(aba === 'chat'){ if(s.pos == null) descer(s); else s.lista.scrollTop = s.pos; }
      },
      soltar: function(){ ['chat', 'perg'].forEach(function(a){ P[a].raiz.remove(); }); },
      aVista: function(aba){ if(C.vista === aba) return; C.vista = aba; contarNovas(); contas(); },
      abertas: function(){ return lista(false).length; }, novas: function(){ return C.novas; }, modo: function(){ return C.modo; }, calado: function(){ return C.calado; },
      noQuadro: function(){ return Array.from(C.pergs.values()).find(function(p){ return p.q; }) || null; },
      digitando: function(){ const a = document.activeElement; return !!a && (a === P.chat.inp || a === P.perg.inp) && !!a.value.trim(); },
      vazio: function(){ if(!C.msgs.size) pintarChat(true); },
      limpar: function(){ C.msgs.clear(); C.pergs.clear(); C.votos.clear(); C.saiu.clear(); C.chegou.clear(); C.pend = []; C.modo = 'aberto'; C.calado = false; C.eu = ''; C.lida = 0; C.novas = 0; C.carregou = false; C.verResp = false; P.chat.pos = null; [P.chat, P.perg].forEach(function(s){ if(s.inp) s.inp.value = ''; s.aviso.textContent = ''; }); redesenhar(); },
    };
  }
  FalconChat.VIA = VIA; FalconChat.IC = IC; FalconChat.esc = esc; FalconChat.hora = hora;
  window.FalconChat = FalconChat;
})();
