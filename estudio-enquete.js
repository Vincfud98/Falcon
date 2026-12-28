/* Falcon · Estúdio · a enquete, a nuvem de palavras e os sinais da plateia (09/12/2026).
   Módulo à parte do estúdio: entra pelos Extras de estudio.js (window.__estudioExtras), logo depois do quiz.
   Quem dirige lança na aba Enquete uma ENQUETE (2 a 6 opções; "pode mudar o voto até encerrar") ou uma NUVEM DE
   PALAVRAS (até 3 palavras por pessoa; a mesma palavra com maiúscula ou acento diferente vira uma só). Responde quem
   tem o código, pelo celular (aovivo.html), e quem está na sala, sem código: o convidado com conta na aba Enquete do
   estúdio e a visita (quem entrou pelo link, estudio-visita.js) ao lado do quadro. As duas usam a mesma peça
   (window.EstudioEnquete.Respondente, abaixo). Ninguém vê o resultado até quem dirige pôr no quadro; no quadro ele
   entra na gravação, como o quiz. Uma coisa por vez: enquete aberta segura a pergunta do quiz, e pergunta do quiz
   aberta segura a enquete (o servidor confere os dois lados).
   Os SINAIS (aplauso, entendi, dúvida, mais devagar, repete, não estou ouvindo) são anônimos; só quem dirige vê a contagem do último
   minuto, numa faixa embaixo do quadro, fora da gravação. O aviso acende quando 1 em cada 5 presentes avisa que não
   está ouvindo, pede mais devagar, marca dúvida ou pede para repetir no mesmo minuto.
   O servidor é a função estudio-aovivo v1.2 (contrato: Falcon-cacd-moldes/estudio/aovivo-contrato.md). Os canais do
   tempo real são do módulo do quiz (um canal por nome no Supabase); ele repassa o que chega pelo evento
   'estudio:aovivo' e avisa a plateia pelo 'estudio:plateia' (este módulo também avisa, quando abre ou fecha a plateia).
   Na sala, o principal (quem dirige e responde a quem chega) manda a todos, convidados e visitas, a mensagem 'pla':
   { ab: plateia aberta, si: sinais ligados, cod: código, mc: código no quadro, pr: presentes, en: a enquete pública }.
   O resultado só vai junto quando está no quadro. O QR do código vai à parte ('plaqr'), uma vez por código. */
(function(){
  'use strict';
  const EF = 'estudio-aovivo';
  const ENDERECO = 'falcon.grupoubique.com.br/aovivo';
  const LETRAS = 'ABCDEF', MAX_OPS = 6, PUB_MS = 2000, MINUTO = 60000, SINAL_MS = 3000, MAX_PAL = 40;
  const svg = function(corpo, w){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.6) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + corpo + '</svg>'; };
  const IC = {
    x: svg('<path d="M7 7l10 10M17 7L7 17"/>', 2),
    mais: svg('<path d="M12 5v14M5 12h14"/>', 1.8),
    ok: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 2),
    quadro: svg('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>'),
    lancar: svg('<path d="M7 5l11 7-11 7z"/>'),
    baixar: svg('<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>', 1.8),
    aviso: svg('<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r=".6"/>'),
    aplauso: svg('<path d="M8.5 13.5V6.8a1.4 1.4 0 0 1 2.8 0v5"/><path d="M11.3 11V5.4a1.4 1.4 0 0 1 2.8 0V11"/><path d="M14.1 11V6.6a1.4 1.4 0 0 1 2.8 0v6.9a6.5 6.5 0 0 1-6.5 6.5h-.6a5.6 5.6 0 0 1-4.2-1.9l-2.6-3a1.4 1.4 0 0 1 2.1-1.9l1.9 1.9"/><path d="M19.5 4.5l1-1M20.5 8h1.4M17.5 2.5V1.2"/>'),
    entendi: svg('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16.2 9.6"/>'),
    duvida: svg('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6"/><circle cx="12" cy="16.8" r=".6"/>'),
    devagar: svg('<path d="M3 17a9 9 0 0 1 18 0"/><path d="M12 17l-4.6-4.2"/><path d="M5.7 10.4l1 .9M12 8v1.4M18.3 10.4l-1 .9"/><circle cx="12" cy="17" r="1.1"/><path d="M3 20.5h18"/>'),
    repete: svg('<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.2v4.1h4.1"/>'),
    som: svg('<path d="M4 9.5v5h3.4L12 18.5v-13L7.4 9.5z"/><path d="M15.8 9.6l4.6 4.8M20.4 9.6l-4.6 4.8"/>'),
  };
  const SINAIS = [['aplauso', 'Aplauso'], ['entendi', 'Entendi'], ['duvida', 'Dúvida'], ['devagar', 'Mais devagar'], ['repete', 'Repete'], ['som', 'Não estou ouvindo']];
  const PEDEM = { som: 'avisaram que não estão ouvindo', devagar: 'pediram mais devagar', duvida: 'marcaram dúvida', repete: 'pediram para repetir' };
  const PEDE1 = { som: 'avisou que não está ouvindo', devagar: 'pediu mais devagar', duvida: 'marcou dúvida', repete: 'pediu para repetir' };
  const NOMES_ERRO = {
    so_quem_dirige: 'só quem dirige a gravação lança a enquete.',
    sem_login: 'a sua sessão venceu. Recarregue a página.',
    evento_invalido: 'este evento não foi encontrado.',
    enquete_invalida: 'esta enquete não existe mais.',
    enquete_fechada: 'esta enquete já encerrou.',
    ja_votou: 'você já respondeu esta enquete.',
    opcao_invalida: 'escolha uma das opções.',
    palavra_invalida: 'escreva palavras com letras ou números, de até 24 letras.',
    opcoes_invalidas: 'escreva de 2 a 6 opções.',
    opcoes_repetidas: 'há opções repetidas: cada opção precisa ser diferente.',
    pergunta_invalida: 'escreva a pergunta.',
    quiz_em_pergunta: 'há uma pergunta do quiz aberta. Mostre a resposta do quiz antes de lançar a enquete.',
    plateia_fechada: 'a plateia está fechada.',
    sinais_desligados: 'quem dirige desligou os sinais.',
    sinal_cedo: 'espere um instante para mandar de novo.',
    sinal_invalido: 'este sinal não existe.',
    segredo_invalido: 'a sua entrada na plateia venceu. Tente de novo.',
    so_quem_esta_na_sala: 'só quem está na sala responde por aqui.',
    visita_invalida: 'a sua entrada na sala venceu. Recarregue a página.',
    gravacao_invalida: 'esta gravação não foi encontrada.',
    expulso: 'você foi retirado da plateia.',
    acao_desconhecida: 'a função da plateia no servidor ainda é uma versão antiga.',
    nao_publicada: 'a plateia ainda não está ligada no servidor.',
    falha: 'o servidor teve um problema. Tente de novo em instantes.',
    rede: 'o servidor não respondeu. Confira a internet e tente de novo.',
  };
  const esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  // ── o servidor ──
  function ErroEnq(codigo, detalhe){ this.codigo = codigo; this.detalhe = detalhe || ''; this.message = NOMES_ERRO[codigo] || detalhe || codigo; }
  async function chamarEF(sb, acao, corpo, aoAgora){
    let r;
    try{ r = await sb.functions.invoke(EF, { body: Object.assign({ acao: acao }, corpo || {}) }); }
    catch(e){ throw new ErroEnq('rede', e && e.message); }
    let d = r.data;
    if(r.error){
      const ctx = r.error.context;
      try{ d = ctx && typeof ctx.json === 'function' ? await ctx.json() : null; }catch(_){ d = null; }
      if(!d) throw new ErroEnq(ctx && ctx.status === 404 ? 'nao_publicada' : 'rede', r.error.message);
    }
    if(typeof d === 'string'){ try{ d = JSON.parse(d); }catch(_){ d = null; } }
    if(d && typeof d.agora === 'number' && aoAgora) aoAgora(d.agora);
    if(!d || !d.ok){ const er = new ErroEnq((d && d.erro) || 'rede', d && d.detalhe); er.dados = d || null; throw er; }
    return d;
  }
  const limparTxt = function(v, n){ return Array.from(String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, n).join('').trim(); };
  const chavePalavra = function(w){ return String(w || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); };
  function fmtCod(c){ const s = String(c || '').replace(/\D/g, ''); return s.length === 6 ? s.slice(0, 3) + ' ' + s.slice(3) : s; }
  function qrSvg(q){
    if(!q || !q.d || !(Number(q.n) > 0)) return '';
    const n = Number(q.n), m = 3, d = String(q.d).replace(/[^MmHhVvZzLl0-9 .,-]/g, '');
    return '<svg viewBox="' + (-m) + ' ' + (-m) + ' ' + (n + 2 * m) + ' ' + (n + 2 * m) + '" shape-rendering="crispEdges" role="img" aria-label="QR code que abre a plateia no celular, já com o código"><rect x="' + (-m) + '" y="' + (-m) + '" width="' + (n + 2 * m) + '" height="' + (n + 2 * m) + '" fill="#f0ece4"/><path d="' + d + '" fill="#0b0c0f"/></svg>';
  }
  // o que chega na mensagem 'pla' (de outra pessoa da sala): só o que se espera, com tamanho limitado
  function limparPla(o){
    const num = function(v){ const n = Number(v); return Number.isFinite(n) ? n : 0; };
    const c = { ab: !!o.ab, si: o.si !== false, cod: String(o.cod || '').replace(/\D/g, '').slice(0, 6), mc: !!o.mc, pr: num(o.pr), en: null };
    const e = o.en;
    if(e && typeof e === 'object' && e.id != null && (e.tipo === 'enquete' || e.tipo === 'nuvem')){
      c.en = { id: num(e.id), tipo: e.tipo, pergunta: String(e.pergunta || '').slice(0, 200), opcoes: e.tipo === 'enquete' && Array.isArray(e.opcoes) ? e.opcoes.slice(0, MAX_OPS).map(function(x){ return String(x || '').slice(0, 80); }) : null,
        muda_voto: !!e.muda_voto, estado: e.estado === 'aberta' ? 'aberta' : 'encerrada', no_quadro: !!e.no_quadro, resultado: null };
      const r = e.resultado;
      if(c.en.no_quadro && r && typeof r === 'object'){
        if(c.en.tipo === 'nuvem') c.en.resultado = { n: num(r.n), palavras: Array.isArray(r.palavras) ? r.palavras.slice(0, 200).map(function(p){ return { k: String(p && p.k || '').slice(0, 40), t: String(p && p.t || '').slice(0, 30), n: num(p && p.n) }; }) : [] };
        else c.en.resultado = { n: num(r.n), v: Array.isArray(r.v) ? r.v.slice(0, MAX_OPS).map(num) : [] };
      }
    }
    return c;
  }

  // ═══ QUEM RESPONDE DE DENTRO DA SALA (o convidado no estúdio e a visita pelo link) ═══
  // o: { sb, evento, toast(t, erro), entrada() → o que vai junto no entrar_sala ({} para quem tem conta, ou
  //      { visita: { uid, segredo } }; null se ainda não dá), onde: 'na aba Enquete' | 'ao lado do quadro',
  //      mudou(forcar) → a página redesenha o que mostra (forcar: foi a própria pessoa que agiu),
  //      entrou(d), fechou() → opcionais, para o chat (estudio-chat.js): a resposta de cada entrada na plateia, com o
  //      chat, e a plateia que fechou. Com entrou, a pessoa entra assim que a plateia abre (o chat não espera enquete). }
  // Os botões usam data-vr* (não se misturam com os de quem dirige, data-vt*).
  function Respondente(o){
    const R = { conv: null, qr: null, sinAte: {}, vivo: true, tentou: 0, falhas: 0,
      eu: { sala: null, entrando: null, enqId: null, minha: null, sel: null, pal: [], txt: '', enviando: false, mudando: false, aviso: '' } };
    const chamar = function(acao, corpo){ return chamarEF(o.sb, acao, Object.assign({ evento: o.evento }, corpo || {})); };
    const mudou = function(forcar){ try{ o.mudou(!!forcar); }catch(e){ console.error('[enquete] respondente', e); } };

    // as mensagens de quem dirige (quem chama já conferiu que veio de quem dirige)
    function receber(tipo, m){
      if(tipo === 'plaqr'){
        if(m && m.qr && Number(m.qr.n) > 0 && Number(m.qr.n) <= 200 && typeof m.qr.d === 'string' && m.qr.d.length <= 60000){
          R.qr = { cod: String(m.cod || '').replace(/\D/g, '').slice(0, 6), qr: { n: Number(m.qr.n), d: m.qr.d } };
          mudou(false);
        }
        return true;
      }
      if(tipo !== 'pla') return false;
      if(!m || typeof m !== 'object') return true;
      const antes = R.conv, novo = limparPla(m);
      if(antes && antes.ab && (!novo.ab || antes.cod !== novo.cod)){ R.eu.sala = null; if(o.fechou) o.fechou(); }   // a plateia de antes fechou
      if(novo.ab && o.entrou && !R.eu.sala && !R.eu.entrando && Date.now() - R.tentou > 5000){ R.tentou = Date.now(); setTimeout(entrarSala, 0); }
      if(antes && JSON.stringify(antes) === JSON.stringify(novo)) return true;
      R.conv = novo;
      const en = novo.en, enAntes = antes && antes.en;
      if(en && (!enAntes || String(enAntes.id) !== String(en.id))){
        Object.assign(R.eu, { enqId: en.id, minha: null, sel: null, pal: [], txt: '', enviando: false, mudando: false, aviso: '' });
        if(en.estado === 'aberta') o.toast(en.tipo === 'nuvem' ? 'Nuvem de palavras aberta: responda ' + o.onde + '.' : 'Enquete aberta: responda ' + o.onde + '.');
      }
      if(!novo.ab) R.eu.sala = null;   // a plateia fechou: a entrada de agora não vale para a próxima
      // quem está na sala entra na lista da enquete na primeira vez que ela aparece (assim sabe se já respondeu)
      if(en && (en.estado === 'aberta' || en.no_quadro) && !R.eu.sala) entrarSala();
      mudou(false);
      return true;
    }
    function entrarSala(){
      if(R.eu.sala) return Promise.resolve(R.eu.sala);
      if(R.eu.entrando) return R.eu.entrando;
      const extra = o.entrada();
      if(!extra) return Promise.resolve(null);
      R.eu.entrando = (async function(){
        try{
          const d = await chamar('entrar_sala', extra);
          R.eu.sala = d.sala; R.falhas = 0;
          if(!R.vivo) return null;
          if(o.entrou) try{ o.entrou(d); }catch(e){ console.error('[enquete] entrou', e); }
          const en = R.conv && R.conv.en;
          if(d.enquete && en && String(d.enquete.id) === String(en.id)){
            const m = d.minha_enquete;
            R.eu.enqId = en.id;
            R.eu.minha = m && (m.opcao != null || Array.isArray(m.palavras)) ? { opcao: m.opcao != null ? Number(m.opcao) : null, palavras: Array.isArray(m.palavras) ? m.palavras.map(String) : null } : null;
          }
          mudou(false);
          return R.eu.sala;
        }catch(e){
          R.eu.aviso = e.message; mudou(false);
          // o chat precisa da entrada: tenta de novo sozinho algumas vezes (4 s, 8 s, 12 s...)
          if(o.entrou && R.vivo && R.conv && R.conv.ab && R.falhas < 5) setTimeout(function(){ if(R.vivo && R.conv && R.conv.ab) entrarSala(); }, 4000 * ++R.falhas);
          return null;
        }
        finally{ R.eu.entrando = null; }
      })();
      return R.eu.entrando;
    }
    // o segredo da sala venceu (a pessoa entrou de novo noutra aba): entra outra vez e tenta de novo
    async function comSala(fn){
      let s = await entrarSala(); if(!s) return null;
      try{ return await fn(s); }
      catch(e){
        if(e.codigo !== 'segredo_invalido') throw e;
        R.eu.sala = null; s = await entrarSala(); if(!s) return null;
        return await fn(s);
      }
    }
    function porPalavra(){
      const eu = R.eu, w = limparTxt(eu.txt, 24);
      if(!w) return true;
      if(eu.pal.length >= 3){ eu.aviso = 'Já são 3 palavras. Tire uma para pôr outra.'; return false; }
      if(!chavePalavra(w)){ eu.aviso = 'Escreva a palavra com letras ou números.'; return false; }
      if(eu.pal.some(function(x){ return chavePalavra(x) === chavePalavra(w); })){ eu.aviso = 'Essa palavra já está na sua lista.'; return false; }
      eu.pal.push(w); eu.txt = ''; eu.aviso = '';
      return true;
    }
    async function votar(){
      const en = R.conv && R.conv.en, eu = R.eu;
      if(!en || en.estado !== 'aberta' || eu.enviando) return;
      const pedido = { enquete: en.id };
      if(en.tipo === 'nuvem'){
        if(limparTxt(eu.txt, 24) && !porPalavra()){ mudou(true); return; }
        if(!eu.pal.length){ eu.aviso = 'Escreva pelo menos uma palavra.'; mudou(true); return; }
        pedido.palavras = eu.pal.slice(0, 3);
      } else { if(eu.sel == null) return; pedido.opcao = eu.sel; }
      eu.enviando = true; eu.aviso = ''; mudou(true);
      const disse = { opcao: pedido.opcao != null ? pedido.opcao : null, palavras: pedido.palavras || null };
      try{
        const ok = await comSala(function(s){ return chamar('votar', Object.assign({ segredo: s.segredo }, pedido)); });
        if(ok){ eu.enqId = en.id; eu.minha = disse; eu.mudando = false; eu.txt = ''; }
      }catch(e){
        if(e.codigo === 'ja_votou'){ eu.enqId = en.id; eu.minha = eu.minha || disse; eu.mudando = false; }
        else eu.aviso = 'A resposta não saiu: ' + e.message;
      }
      eu.enviando = false; mudou(true);
    }
    async function mandarSinal(tipo){
      const c = R.conv;
      if(!c || !c.ab || !c.si || (R.sinAte[tipo] || 0) > Date.now()) return;
      R.sinAte[tipo] = Date.now() + SINAL_MS;
      mudou(true); setTimeout(function(){ mudou(false); }, SINAL_MS + 60);
      try{ await comSala(function(s){ return chamar('sinal', { segredo: s.segredo, tipo: tipo }); }); }
      catch(e){ if(e.codigo !== 'sinal_cedo'){ R.sinAte[tipo] = 0; mudou(true); o.toast('O sinal não saiu: ' + e.message, true); } }
    }

    // o que a página mostra
    const visivel = function(){ const en = R.conv && R.conv.en; return !!(en && (en.estado === 'aberta' || en.no_quadro)); };
    const sinaisOn = function(){ const c = R.conv; return !!(c && c.ab && c.si); };
    function htmlForm(){
      const c = R.conv, en = c && c.en, eu = R.eu;
      if(!en) return '<p class="dica">Quando quem dirige lançar uma enquete, ela aparece aqui.</p>';
      const nuvem = en.tipo === 'nuvem', aberta = en.estado === 'aberta';
      const minha = eu.enqId != null && String(eu.enqId) === String(en.id) ? eu.minha : null;
      const cab = '<div class="blk-t"><span class="lab">' + (nuvem ? 'Nuvem de palavras' : 'Enquete') + (aberta ? '' : ' · encerrada') + '</span></div><p class="vt-perg">' + esc(en.pergunta) + '</p>';
      const aviso = eu.aviso ? '<p class="dica vt-erro" role="alert">' + esc(eu.aviso) + '</p>' : '';
      if(aberta && (!minha || eu.mudando)){
        if(nuvem){
          const cheio = eu.pal.length >= 3, sobra = 3 - eu.pal.length;
          return cab + '<form class="vt-pal" data-vr-form="palavra" novalidate><label class="vt-sl" for="vrPalavra">Palavra</label><input class="inp" id="vrPalavra" maxlength="24" autocomplete="off" spellcheck="false" value="' + esc(eu.txt) + '" placeholder="' + (cheio ? 'Já são 3 palavras' : 'Uma palavra ou duas') + '"' + (cheio ? ' disabled' : '') + '>'
            + '<button type="submit" class="btn btn-sm" aria-label="Pôr a palavra na lista"' + (cheio ? ' disabled' : '') + '>' + IC.mais + '</button></form>'
            + '<div class="vt-chips">' + eu.pal.map(function(w, i){ return '<span class="vt-chip">' + esc(w) + '<button type="button" data-vr-tirapal="' + i + '" aria-label="Tirar ' + esc(w) + '">' + IC.x + '</button></span>'; }).join('') + '</div>'
            + '<p class="dica">Até 3 palavras. ' + (sobra === 1 ? 'Falta 1.' : sobra ? 'Faltam ' + sobra + '.' : 'Pronto: clique em Enviar.') + '</p>' + aviso
            + '<button type="button" class="btn btn-primary vt-larga" data-vr="votar"' + (eu.enviando ? ' disabled' : '') + '>' + (eu.enviando ? 'Enviando…' : 'Enviar') + '</button>';
        }
        return cab + '<div class="vt-ops" role="group" aria-label="Opções">' + (en.opcoes || []).map(function(op, i){
            return '<button type="button" class="vt-op" data-vr-opcao="' + i + '" aria-pressed="' + (eu.sel === i) + '"><span class="l" aria-hidden="true">' + LETRAS[i] + '</span><span class="t">' + esc(op) + '</span></button>';
          }).join('') + '</div>' + aviso
          + '<button type="button" class="btn btn-primary vt-larga" data-vr="votar"' + (eu.sel == null || eu.enviando ? ' disabled' : '') + '>' + (eu.enviando ? 'Enviando…' : 'Enviar') + '</button>'
          + (eu.mudando ? '<button type="button" class="mini-tog" data-vr="manter">Manter o voto</button>' : '');
      }
      let h = cab;
      if(minha){
        const disse = nuvem ? 'Você mandou: ' + (minha.palavras || []).join(', ') + '.' : minha.opcao != null && en.opcoes && en.opcoes[minha.opcao] != null ? 'Você escolheu ' + LETRAS[minha.opcao] + ': ' + en.opcoes[minha.opcao] + '.' : '';
        h += '<div class="vt-enviada">' + IC.ok + '<div><b>Resposta enviada</b>' + (disse ? '<span>' + esc(disse) + '</span>' : '') + '</div></div>';
      } else if(!aberta) h += '<p class="dica">A pergunta encerrou sem a sua resposta.</p>';
      h += aviso;
      h += '<p class="dica">' + (en.no_quadro ? 'O resultado está no quadro.' : aberta ? 'O resultado aparece no quadro quando quem dirige mostrar.' : 'Quem dirige ainda não mostrou o resultado.') + '</p>';
      if(minha && aberta && en.muda_voto && !nuvem) h += '<button type="button" class="btn btn-sm" data-vr="mudar">Mudar o voto</button>';
      return h;
    }
    function htmlSinais(){
      if(!sinaisOn()) return '';
      const t = Date.now();
      return SINAIS.map(function(x){
        const resta = (R.sinAte[x[0]] || 0) - t;
        return '<button type="button" class="sn-b" data-vr-sinal="' + x[0] + '"' + (resta > 0 ? ' disabled' : '') + '>' + IC[x[0]] + '<span>' + x[1] + '</span>'
          + (resta > 0 ? '<i class="cd" aria-hidden="true" style="animation-duration:' + SINAL_MS + 'ms;animation-delay:-' + Math.max(0, SINAL_MS - resta) + 'ms"></i>' : '') + '</button>';
      }).join('');
    }
    // o quadro de quem responde no estúdio (a visita vê o quadro em vídeo, que já traz tudo)
    function quadro(){
      const c = R.conv;
      if(!c) return { e: null, cod: '', qr: null };
      const en = c.en;
      return { e: en && en.no_quadro && en.resultado ? { id: en.id, tipo: en.tipo, pergunta: en.pergunta, opcoes: en.opcoes, estado: en.estado, res: en.resultado, pr: c.pr } : null,
        cod: c.mc && c.ab ? c.cod : '', qr: R.qr && R.qr.cod === c.cod ? R.qr.qr : null };
    }

    // cliques, campos e o Enter da palavra
    const focar = function(){ setTimeout(function(){ const el = document.getElementById('vrPalavra'); if(el) try{ el.focus(); }catch(_){} }, 30); };
    function clique(e){
      if(!R.vivo) return;
      const t = e.target; if(!t || !t.closest) return;
      const sn = t.closest('[data-vr-sinal]'); if(sn){ e.preventDefault(); if(!sn.disabled) mandarSinal(sn.dataset.vrSinal); return; }
      const op = t.closest('[data-vr-opcao]'); if(op){ e.preventDefault(); if(!R.eu.enviando){ R.eu.sel = Number(op.dataset.vrOpcao); R.eu.aviso = ''; mudou(true); } return; }
      const tp = t.closest('[data-vr-tirapal]'); if(tp){ e.preventDefault(); R.eu.pal.splice(Number(tp.dataset.vrTirapal), 1); R.eu.aviso = ''; mudou(true); focar(); return; }
      const b = t.closest('[data-vr]'); if(!b || b.disabled) return;
      const ac = b.dataset.vr;
      if(ac === 'votar') votar();
      else if(ac === 'mudar'){ R.eu.mudando = true; R.eu.sel = R.eu.minha ? R.eu.minha.opcao : null; R.eu.aviso = ''; mudou(true); }
      else if(ac === 'manter'){ R.eu.mudando = false; R.eu.aviso = ''; mudou(true); }
    }
    function digitou(e){ if(R.vivo && e.target && e.target.id === 'vrPalavra') R.eu.txt = e.target.value; }
    function enviou(e){
      if(!R.vivo) return;
      const f = e.target && e.target.closest && e.target.closest('form[data-vr-form="palavra"]'); if(!f) return;
      e.preventDefault();
      const i = document.getElementById('vrPalavra'); R.eu.txt = i ? i.value : '';
      porPalavra(); mudou(true); focar();
    }
    document.addEventListener('click', clique);
    document.addEventListener('input', digitou);
    document.addEventListener('submit', enviou);

    return {
      receber: receber, visivel: visivel, sinaisOn: sinaisOn, htmlForm: htmlForm, htmlSinais: htmlSinais, quadro: quadro,
      // para o chat: um pedido com a entrada desta pessoa (se ela venceu, entra de novo e repete)
      pedir: function(acao, corpo){ return comSala(function(s){ return chamar(acao, Object.assign({ segredo: s.segredo }, corpo || {})); }); },
      aberta: function(){ return !!(R.conv && R.conv.ab); },
      entrarSala: entrarSala,
      // a pessoa saiu da sala: esquece tudo e solta os ouvintes
      parar: function(){ R.vivo = false; R.conv = null; document.removeEventListener('click', clique); document.removeEventListener('input', digitou); document.removeEventListener('submit', enviou); },
    };
  }
  window.EstudioEnquete = { Respondente: Respondente, IC: IC, chamar: chamarEF, fmtCod: fmtCod, qrSvg: qrSvg, ENDERECO: ENDERECO };

  // ═══ O MÓDULO DO ESTÚDIO (quem dirige; e o convidado com conta, pela peça acima) ═══
  (window.__estudioExtras = window.__estudioExtras || []).push({ nome: 'enquete', iniciar: iniciar });

  function iniciar(api){
    const S = api.S, $$ = api.$$, toast = api.toast;
    const evento = S.ev && S.ev.id;
    const CHAVE = 'falcon-estudio-enquete-' + evento;
    const E = {
      pl: null,              // a plateia (o mesmo código do quiz): { codigo, canal, canal_dir, link, qr:{n,d} }
      enq: null,             // a enquete como quem dirige vê: { id, tipo, pergunta, opcoes, muda_voto, estado, no_quadro, resultado, presentes, tiradas }
      montando: false,       // "Nova pergunta": o formulário volta, a anterior fica guardada
      monta: { tipo: 'enquete', pergunta: '', opcoes: ['', ''], muda: false },
      mc: false,             // mostrar o código no quadro
      sin: { ligados: true, presentes: 0, lista: [] },   // lista: [[tipo, ms do servidor], ...] do último minuto
      offset: 0, ocupado: '', erro: '', carregou: false, carregando: false, verUlt: 0, verT: null, minhaAte: 0,
      pubT: null, pubUlt: 0, plaT: null, plaUlt: 0, painelT: null, painelPend: false, quizPerg: false, chave: '', layout: '', cams: [],
      qrMandado: '', hist: [],
      mcVa: 0,               // quando foi a última escolha de "código no quadro" (vale a mais nova, de quem dirige)
      lida: '',              // o último aviso de outra pessoa que dirige que me fez ler o servidor
      fechei: false,         // quem dirige fechou a plateia na mão nesta sessão
      plaMeu: false,         // o próximo aviso à sala é de algo que EU fiz
    };
    // o convidado com conta responde na aba Enquete e manda sinais embaixo do quadro
    const conv = Respondente({
      sb: api.sb, evento: evento, toast: toast, onde: 'na aba Enquete',
      entrada: function(){ return {}; },
      mudou: function(forcar){ abaVisivel(); pintar(); pintarSinais(); painel(forcar); },
      // o chat do convidado (estudio-chat.js) usa a mesma entrada
      entrou: function(d){ document.dispatchEvent(new CustomEvent('estudio:conv', { detail: { resp: conv, d: d } })); },
      fechou: function(){ document.dispatchEvent(new CustomEvent('estudio:conv', { detail: { resp: conv, d: null } })); },
    });
    lerLocal();

    function lerLocal(){
      try{
        const d = JSON.parse(localStorage.getItem(CHAVE) || 'null');
        if(d && typeof d === 'object'){
          if(d.monta && typeof d.monta === 'object'){
            const m = d.monta;
            E.monta.tipo = m.tipo === 'nuvem' ? 'nuvem' : 'enquete';
            E.monta.pergunta = String(m.pergunta || '').slice(0, 200);
            if(Array.isArray(m.opcoes) && m.opcoes.length >= 2) E.monta.opcoes = m.opcoes.slice(0, MAX_OPS).map(function(x){ return String(x || '').slice(0, 80); });
            E.monta.muda = !!m.muda;
          }
          E.mc = !!d.mc; E.mcVa = Number(d.mcVa) || 0;
        }
      }catch(_){}
    }
    function gravarLocal(){ try{ localStorage.setItem(CHAVE, JSON.stringify({ monta: E.monta, mc: E.mc, mcVa: E.mcVa })); }catch(_){} }
    const chamar = function(acao, corpo){ return chamarEF(api.sb, acao, corpo, function(ag){ E.offset = ag - Date.now(); }); };
    const agoraServ = function(){ return Date.now() + E.offset; };

    // ── o estado ──
    function aplicarPlateia(pl){
      // a plateia que já fechou (o servidor manda com aberta: false) não vale: o código dela não abre mais
      if(!pl || typeof pl !== 'object' || !pl.codigo || pl.aberta === false){ E.pl = null; return; }
      const antes = E.pl;
      E.pl = Object.assign({}, antes && antes.codigo === pl.codigo ? antes : {}, pl);
      if(!E.pl.qr && antes && antes.codigo === pl.codigo) E.pl.qr = antes.qr;
    }
    function aplicarEnq(d){
      const antes = E.enq;
      E.enq = d && typeof d === 'object' && d.id != null ? d : null;
      if(E.enq && (!antes || String(antes.id) !== String(E.enq.id))) E.montando = false;
      document.dispatchEvent(new CustomEvent('estudio:enquete', { detail: { aberta: !!(E.enq && E.enq.estado === 'aberta') } }));
    }
    function aplicarSinais(s){
      if(!s || typeof s !== 'object') return;
      E.sin.ligados = s.ligados !== false;
      if(s.presentes != null) E.sin.presentes = Number(s.presentes) || 0;
      if(Array.isArray(s.lista)) E.sin.lista = s.lista.filter(function(x){ return Array.isArray(x) && SINAIS.some(function(z){ return z[0] === x[0]; }); }).map(function(x){ return [String(x[0]), Number(x[1]) || 0]; });
    }
    function avisarPlateia(){ document.dispatchEvent(new CustomEvent('estudio:plateia', { detail: { de: 'enquete', plateia: E.pl } })); }
    // o chat vem junto na mesma leitura: vai para estudio-chat.js
    function avisarChat(c){ if(c) document.dispatchEvent(new CustomEvent('estudio:chat', { detail: c })); }
    const presentes = function(){ return Math.max(Number(E.enq && E.enq.presentes) || 0, E.sin.presentes || 0); };

    async function ver(){
      if(!api.dirige() || !evento || E.carregando) return;
      E.verUlt = Date.now(); E.carregando = true;
      try{
        const d = await chamar('ver', { evento: evento });
        const tinha = E.pl ? E.pl.codigo : '';
        aplicarPlateia(d.plateia); aplicarEnq(d.enquete); aplicarSinais(d.sinais);
        if((E.pl ? E.pl.codigo : '') !== tinha) avisarPlateia();
        avisarChat(d.chat);   // depois da plateia: código novo começa com o chat vazio
        E.erro = '';
      }catch(e){ E.lida = ''; if(!E.carregou) E.erro = e.message; }
      E.carregou = true; E.carregando = false;
      tudo();
    }
    function agendarVer(ms){
      if(E.verT) return;
      E.verT = setTimeout(function(){ E.verT = null; ver(); }, Math.max(ms || 0, 1500 - (Date.now() - E.verUlt)));
    }

    // ── o que o quiz conta: a plateia (ele lê o "ver" ao abrir) e o que chega pelo tempo real ──
    document.addEventListener('estudio:plateia', function(ev){
      const d = ev.detail || {};
      if(d.de === 'enquete' || !api.dirige()) return;
      aplicarPlateia(d.plateia || null);
      if('enquete' in d){ aplicarEnq(d.enquete || null); E.carregou = true; E.erro = ''; E.verUlt = Date.now(); }
      else if(!d.plateia && E.enq) agendarVer(300);   // o quiz fechou a plateia: a enquete aberta encerrou junto
      if(d.sinais) aplicarSinais(d.sinais);
      tudo();
    });
    document.addEventListener('estudio:quiz', function(ev){
      const p = !!(ev.detail && ev.detail.pergunta);
      if(p === E.quizPerg) return;
      E.quizPerg = p;
      // o botão muda na hora, sem redesenhar a aba (quem dirige pode estar escrevendo a próxima pergunta)
      const b = document.querySelector('[data-vt="lancar"]'); if(p && b) b.disabled = true;
      painelLogo();
    });
    document.addEventListener('estudio:aovivo', function(ev){
      const d = ev.detail || {};
      if(!api.dirige() || !d.ev) return;
      try{ if(d.canal === 'dir') doDir(d.ev, d.o || {}); else doPub(d.ev, d.o || {}); }catch(e){ console.error('[enquete] tempo real', e); }
    });
    function doDir(ev, o){
      if(ev === 'votou'){
        if(E.enq && String(E.enq.id) === String(o.enquete)){
          if(o.resultado && typeof o.resultado === 'object') E.enq.resultado = o.resultado;
          pintar(); painelLogo(); publicarLogo();
          if(E.enq.no_quadro) mandarPla();   // quem está na sala vê o resultado no quadro dele
        } else agendarVer(300);
      }
      else if(ev === 'sinal'){
        if(!SINAIS.some(function(x){ return x[0] === o.tipo; })) return;
        E.sin.lista.push([o.tipo, Number(o.em) || agoraServ()]);
        pintarSinais();
      }
      else if(ev === 'entrou'){
        if(!o.novo) return;
        E.sin.presentes++;
        if(E.enq) E.enq.presentes = (Number(E.enq.presentes) || 0) + 1;
        painelLogo(); pintar(); pintarSinais();
        if(E.enq && E.enq.no_quadro) mandarPla();
      }
      else if(ev === 'expulso') agendarVer(600);
    }
    function doPub(ev, o){
      if(ev === 'sinais'){ E.sin.ligados = o.ligados !== false; tudo(); return; }
      if(ev === 'fechada_plateia'){ agendarVer(250); return; }
      if(ev !== 'enquete' || Date.now() < E.minhaAte) return;   // fui eu: a resposta da função já trouxe o estado
      if(E.enq && o && String(o.id) === String(E.enq.id)){
        E.enq.estado = o.estado; E.enq.no_quadro = !!o.no_quadro;
        if(o.resultado) E.enq.resultado = o.resultado;
        tudo();
      } else agendarVer(250);   // outra pessoa que dirige lançou outra
    }

    // ── os comandos ──
    async function fazer(rotulo, fn){
      if(E.ocupado) return;
      E.ocupado = rotulo; E.minhaAte = Date.now() + 4000; painel(true);
      let fiz = false;
      try{ await fn(); fiz = true; }
      catch(e){ toast('A enquete não andou: ' + (e && e.message ? e.message : String(e)), true); if(e && (e.codigo === 'enquete_invalida' || e.codigo === 'quiz_em_pergunta')) agendarVer(0); }
      finally{ E.ocupado = ''; E.minhaAte = Date.now() + 2500; tudo(); if(fiz) mandarPla(true, true); }
    }
    function lancar(){
      const m = E.monta, pergunta = limparTxt(m.pergunta, 200);
      if(E.quizPerg){ toast('Há uma pergunta do quiz aberta. Mostre a resposta do quiz para lançar a enquete.', true); return; }
      if(!pergunta){ toast('Escreva a pergunta.', true); focar('#vtPerg'); return; }
      let opcoes = null;
      if(m.tipo === 'enquete'){
        opcoes = m.opcoes.map(function(x){ return limparTxt(x, 80); }).filter(Boolean);
        if(opcoes.length < 2){ toast('Escreva pelo menos 2 opções.', true); return; }
        const vistas = new Set();
        for(const x of opcoes){ const k = x.toLowerCase(); if(vistas.has(k)){ toast('A opção "' + x + '" está repetida.', true); return; } vistas.add(k); }
      }
      return fazer('lancar', async function(){
        const d = await chamar('enquete_criar', { evento: evento, tipo: m.tipo, pergunta: pergunta, opcoes: opcoes || undefined, muda_voto: m.tipo === 'enquete' && !!m.muda });
        const tinha = E.pl ? E.pl.codigo : '';
        aplicarPlateia(d.plateia); aplicarEnq(d.enquete);
        if((E.pl ? E.pl.codigo : '') !== tinha) avisarPlateia();
        if(S.aba !== 'enquete') api.irAba('enquete');
        toast(m.tipo === 'nuvem' ? 'Nuvem lançada: quem tem o código já pode mandar palavras.' : 'Enquete lançada: quem tem o código já pode responder.');
      });
    }
    function encerrar(){ if(E.enq) return fazer('encerrar', async function(){ aplicarEnq((await chamar('enquete_encerrar', { enquete: E.enq.id })).enquete); }); }
    function quadro(sim){ if(E.enq) return fazer('quadro', async function(){ aplicarEnq((await chamar('enquete_quadro', { enquete: E.enq.id, sim: sim })).enquete); }); }
    function tirarPalavra(k){
      if(!E.enq) return;
      const w = ((E.enq.resultado && E.enq.resultado.palavras) || []).find(function(p){ return p.k === k; });
      return fazer('tirar', async function(){
        aplicarEnq((await chamar('enquete_tirar', { enquete: E.enq.id, palavra: k })).enquete);
        toast('"' + (w ? w.t : k) + '" saiu da nuvem e não volta nesta pergunta.');
      });
    }
    function abrirPlateia(){
      return fazer('plateia', async function(){
        const d = await chamar('plateia', { evento: evento });
        aplicarPlateia(d); aplicarSinais(d.sinais); avisarPlateia(); avisarChat(d.chat);
      });
    }
    function fecharPlateia(){
      api.janela('<span class="lab">Plateia</span><h2>Fechar a plateia?</h2><p class="sub">O código ' + esc(fmtCod(E.pl && E.pl.codigo)) + ' deixa de valer: o quiz e a enquete em andamento encerram, e quem está no celular vê que a participação terminou. Para participar de novo, um código novo será criado.</p>'
        + '<div class="jan-pe"><button class="btn" type="button" data-fechar="1">Cancelar</button><button class="btn btn-danger" type="button" data-vt="fecharPlateiaSim">Fechar a plateia</button></div>');
    }
    function ligarSinais(on){
      return fazer('sinais', async function(){
        const d = await chamar('sinais', { evento: evento, ligar: on });
        E.sin.ligados = !!d.sinais;
        toast(E.sin.ligados ? 'Sinais ligados: a plateia volta a ver os botões.' : 'Sinais desligados: os botões somem dos celulares e da sala.');
      });
    }
    // o resultado no quadro vai aos celulares no máximo a cada 2 s (o último voto sempre chega)
    function publicarLogo(){
      if(!api.dirige() || !E.enq || !E.enq.no_quadro || !api.sala.souPrincipal() || E.pubT) return;
      const id = E.enq.id;
      E.pubT = setTimeout(async function(){
        E.pubT = null; E.pubUlt = Date.now(); E.minhaAte = Date.now() + 3000;
        if(!E.enq || String(E.enq.id) !== String(id) || !E.enq.no_quadro) return;
        try{ await chamar('enquete_publicar', { enquete: id }); }catch(_){}
      }, Math.max(0, PUB_MS - (Date.now() - E.pubUlt)));
    }

    // ── a sala: a enquete pública e o código vão a todos (convidados e visitas). Quem conta o andamento é o principal;
    //    quem dirige sem ser o principal manda o que ELE fez. Quem dirige lê o servidor (deOutro). ──
    function publica(e){
      if(!e) return null;
      return { id: e.id, tipo: e.tipo, pergunta: e.pergunta, opcoes: e.opcoes || null, muda_voto: !!e.muda_voto, estado: e.estado, no_quadro: !!e.no_quadro, resultado: e.no_quadro ? e.resultado || null : null };
    }
    function pacotePla(){ return { ab: !!E.pl, si: !!E.sin.ligados, cod: E.pl ? String(E.pl.codigo || '') : '', mc: !!E.mc, mcv: E.mcVa, pr: presentes(), en: publica(E.enq) }; }
    const pacoteQr = function(){ return { cod: String(E.pl.codigo || ''), qr: { n: Number(E.pl.qr.n) || 0, d: String(E.pl.qr.d || '') } }; };
    function mandarPla(imediato, meu){
      if(!api.dirige() || !api.sala.ligada() || !api.sala.dentro()) return;
      if(meu) E.plaMeu = true;
      if(!api.sala.souPrincipal() && !E.plaMeu) return;
      if(E.plaT && !imediato) return;
      clearTimeout(E.plaT);
      E.plaT = setTimeout(function(){
        E.plaT = null; E.plaUlt = Date.now(); E.plaMeu = false;
        api.sala.enviar('pla', pacotePla(), { assunto: 'pla' });
        // o QR vai à parte, uma vez por código (é grande e não muda)
        if(E.mc && E.pl && E.pl.qr && E.qrMandado !== E.pl.codigo){ E.qrMandado = E.pl.codigo; api.sala.enviar('plaqr', pacoteQr(), { assunto: 'plaqr' }); }
      }, imediato ? 0 : Math.max(0, 700 - (Date.now() - E.plaUlt)));
    }
    function receber(tipo, o, de){
      if(tipo !== 'pla' && tipo !== 'plaqr') return false;
      if(!api.sala.dirigeUid(de)) return true;
      if(!api.dirige()) conv.receber(tipo, o);
      else if(tipo === 'pla' && o && typeof o === 'object') deOutro(o);
      return true;
    }
    // ── a enquete é uma só para todos os que dirigem (27/12), como o quiz: outra pessoa que dirige mexeu nela. O que é do
    //    servidor eu leio de novo lá (e a leitura liga o tempo real); "código no quadro" vale a última escolha. Sem isto,
    //    quem já estava na sala não via a enquete lançada depois. ──
    const ondeEsta = function(ab, cod, en, si){ return [ab ? String(cod || '') : '', en ? en.id : '', en ? en.estado : '', en && en.no_quadro ? 1 : 0, si ? 1 : 0].join('|'); };
    function deOutro(o){
      const mcv = Number(o.mcv) || 0;
      if(mcv > E.mcVa || (mcv === E.mcVa && !api.sala.souPrincipal())){
        const muda = E.mc !== !!o.mc;
        E.mc = !!o.mc; E.mcVa = mcv;
        if(muda){ gravarLocal(); pintar(); painel(); if(api.sala.souPrincipal()) mandarPla(true); }
      }
      const en = o.en && typeof o.en === 'object' ? o.en : null, dela = ondeEsta(o.ab, o.cod, en, o.si !== false);
      if(dela !== ondeEsta(!!E.pl, E.pl && E.pl.codigo, E.enq, E.sin.ligados) && dela !== E.lida){ E.lida = dela; agendarVer(0); }
    }

    // ── o quadro: o resultado (quando está no quadro) e o código (quando "Mostrar o código no quadro") ──
    function vmQuadro(){
      if(!api.dirige()) return conv.quadro();
      const e = E.enq;
      return { e: e && e.no_quadro ? { id: e.id, tipo: e.tipo, pergunta: e.pergunta, opcoes: e.opcoes, estado: e.estado, res: e.resultado || {}, pr: presentes() } : null,
        cod: E.mc && E.pl ? String(E.pl.codigo || '') : '', qr: E.pl && E.pl.qr };
    }
    // onde há espaço: o resultado fica na parte livre do quadro e a câmera continua aparecendo (como na maquete);
    // se uma câmera cobre metade do quadro ou mais, o resultado vai por cima de tudo, como o quiz.
    // As câmeras vêm do estúdio (aoCena), no lugar final de cada uma, em frações do quadro.
    function faixaLivre(){
      let esq = 0, dir = 100, cobre = false;
      E.cams.forEach(function(k){
        const w = Number(k.w) || 0, h = Number(k.h) || 0, x = Number(k.x) || 0;
        if(w <= 0 || h <= 0) return;
        if(w * h >= 0.5) cobre = true;
        const l = x * 100, r = (x + w) * 100;
        if((l + r) / 2 >= 50) dir = Math.min(dir, l); else esq = Math.max(esq, r);
      });
      if(cobre || dir - esq < 45) return null;
      return { esq: Math.max(0, esq), dir: Math.min(100, dir) };
    }
    // quanto do cabeçalho do resultado fica sob a marca da aula, em cqw do quadro (o .vtq tem 4,4cqw de margem à direita)
    function reservaLogo(prog, dir){
      const lg = document.getElementById('logoAg');
      if(!lg || lg.hidden || !prog.contains(lg)) return '0px';
      const a = prog.getBoundingClientRect(), b = lg.getBoundingClientRect();
      if(!a.width || !b.width) return '0px';
      const ini = (b.left - a.left) / a.width * 100, falta = (dir - 4.4) - ini + 1.5;
      return falta > 0 ? falta.toFixed(2) + 'cqw' : '0px';
    }
    function pintar(){
      const prog = api.prog(); if(!prog) return;
      const v = vmQuadro();
      // o resultado
      let r = document.getElementById('vtRaiz');
      if(!v.e){ if(r) r.remove(); E.chave = ''; }
      else {
        if(!r){ r = document.createElement('div'); r.id = 'vtRaiz'; r.className = 'vtq-raiz'; r.setAttribute('aria-live', 'polite'); }
        if(r.parentNode !== prog){ prog.appendChild(r); E.chave = ''; }
        const fx = faixaLivre(), lay = fx ? 'l' + Math.round(fx.esq) + '-' + Math.round(fx.dir) : 'cheio';
        r.classList.toggle('cheio', !fx);
        r.style.setProperty('--vt-esq', fx ? fx.esq + '%' : '0%');
        r.style.setProperty('--vt-dir', fx ? (100 - fx.dir) + '%' : '0%');
        // a marca da aula ("Falcon · matéria", no alto à direita, acima das câmeras) fica por cima do resultado ao lado:
        // o cabeçalho do resultado guarda o espaço dela (no modo cheio o resultado cobre a marca, como o quiz)
        r.style.setProperty('--vt-logo', fx ? reservaLogo(prog, fx.dir) : '0px');
        r.classList.toggle('com-cod', !!v.cod);
        const chave = [v.e.id, v.e.tipo, v.e.estado].join('|');
        if(chave !== E.chave || lay !== E.layout || !r.firstChild){ E.chave = chave; E.layout = lay; r.innerHTML = htmlRes(v.e); requestAnimationFrame(function(){ requestAnimationFrame(function(){ atualizar(v.e, r, true); }); }); }
        else atualizar(v.e, r, false);
      }
      // o código no canto
      let c = document.getElementById('vtCod');
      if(!v.cod){ if(c) c.remove(); }
      else {
        if(!c){ c = document.createElement('div'); c.id = 'vtCod'; c.className = 'vtc'; }
        if(c.parentNode !== prog) prog.appendChild(c);
        const k = v.cod + '|' + (v.qr && v.qr.d ? 1 : 0);
        if(c.dataset.k !== k){ c.dataset.k = k; c.innerHTML = (v.qr && v.qr.d ? '<div class="vtc-qr">' + qrSvg(v.qr) + '</div>' : '') + '<div class="vtc-t"><span class="vtc-l">Responda pelo celular</span><span class="vtc-end">' + ENDERECO + '</span><span class="vtc-cod">' + esc(fmtCod(v.cod)) + '</span></div>'; }
      }
    }
    function htmlRes(e){
      const nuvem = e.tipo === 'nuvem';
      return '<div class="vtq"><div class="vtq-cab"><span class="vtq-pill">' + (nuvem ? 'Nuvem de palavras' : 'Enquete') + (e.estado === 'aberta' ? ' · ao vivo' : ' · encerrada') + '</span><span class="vtq-tot" data-vq="tot"></span></div>'
        + '<h3 class="vtq-perg t-' + tamPerg(e.pergunta) + '">' + esc(e.pergunta) + '</h3>'
        + (nuvem ? '<div class="vtq-nuvem" data-vq="nuvem"></div>'
          : '<div class="vtq-barras">' + (e.opcoes || []).map(function(op, i){
              return '<div class="vtq-bar" data-i="' + i + '"><span class="vtq-op"><b>' + LETRAS[i] + '</b>' + esc(op) + '</span><span class="vtq-pc">0%</span><i><em style="width:0%"></em></i></div>';
            }).join('') + '</div>')
        + '<span class="vtq-marca">Falcon</span></div>';
    }
    // o que muda sem redesenhar: as barras crescem e as palavras entram
    function atualizar(e, r, primeira){
      const res = e.res || {}, n = Number(res.n) || 0;
      const tot = r.querySelector('[data-vq="tot"]');
      if(tot) tot.textContent = e.pr && e.pr >= n ? n + ' de ' + e.pr + ' responderam' : n + (n === 1 ? ' resposta' : ' respostas');
      if(e.tipo === 'nuvem'){
        const box = r.querySelector('[data-vq="nuvem"]'); if(!box) return;
        const ps = (Array.isArray(res.palavras) ? res.palavras : []).slice(0, MAX_PAL);
        const mx = ps.reduce(function(a, p){ return Math.max(a, Number(p.n) || 0); }, 1);
        const quer = new Map(ps.map(function(p){ return [p.k, p]; }));
        $$('span[data-k]', box).forEach(function(el){ if(!quer.has(el.dataset.k)) el.remove(); });
        ps.forEach(function(p){
          let el = box.querySelector('span[data-k="' + CSS.escape(p.k) + '"]');
          const tam = (2.1 + 4.6 * (Number(p.n) || 0) / mx).toFixed(2) + 'cqw';
          if(!el){ el = document.createElement('span'); el.dataset.k = p.k; el.innerHTML = '<span class="t"></span><b></b>'; box.appendChild(el); if(primeira) el.style.animation = 'none'; }
          el.querySelector('.t').textContent = p.t; el.querySelector('b').textContent = Number(p.n) || 0;
          el.style.fontSize = tam;
          el.classList.toggle('lider', Number(p.n) === mx && mx > 1);
        });
        if(!ps.length && !box.querySelector('.vtq-vazio')) box.innerHTML = '<p class="vtq-vazio">As palavras aparecem aqui.</p>';
        else if(ps.length){ const vz = box.querySelector('.vtq-vazio'); if(vz) vz.remove(); }
        return;
      }
      const v = Array.isArray(res.v) ? res.v.map(function(x){ return Number(x) || 0; }) : [];
      const soma = v.reduce(function(a, b){ return a + b; }, 0), mx = v.reduce(function(a, b){ return Math.max(a, b); }, 0);
      $$('.vtq-bar', r).forEach(function(el){
        const i = Number(el.dataset.i), c = v[i] || 0, pc = soma ? Math.round(c / soma * 100) : 0;
        el.querySelector('.vtq-pc').textContent = pc + '%';
        el.querySelector('em').style.width = pc + '%';
        el.classList.toggle('lider', c > 0 && c === mx);
      });
    }
    function tamPerg(t){ const n = String(t || '').length; return n <= 70 ? 'g' : n <= 140 ? 'm' : 'p'; }

    // ── a faixa embaixo do quadro: a contagem dos sinais (quem dirige) ou os botões (convidado) ──
    function faixa(){
      let f = document.getElementById('snBar');
      if(f) return f;
      const cb = document.getElementById('centroBaixo'); if(!cb) return null;
      f = document.createElement('div'); f.id = 'snBar'; f.className = 'sn-bar';
      cb.insertBefore(f, cb.firstChild);
      return f;
    }
    function contagem(){
      const ag = agoraServ(), c = { aplauso: 0, entendi: 0, duvida: 0, devagar: 0, repete: 0, som: 0 };
      E.sin.lista = E.sin.lista.filter(function(x){ return ag - x[1] < MINUTO; });
      E.sin.lista.forEach(function(x){ if(c[x[0]] != null) c[x[0]]++; });
      return c;
    }
    let sinT = null;
    function pintarSinais(){
      const f = faixa(); if(!f) return;
      if(api.dirige()){
        if(!E.pl || !E.sin.ligados){ f.innerHTML = ''; f.className = 'sn-bar'; pararSinT(); return; }
        const c = contagem(), pr = presentes(), lim = Math.max(1, Math.ceil(pr / 5));
        let alerta = '';
        if(pr > 0) Object.keys(PEDEM).forEach(function(k){ if(c[k] >= lim && (!alerta || c[k] > c[alerta])) alerta = k; });
        const txt = alerta ? (c[alerta] === 1 ? '1 pessoa ' + PEDE1[alerta] : c[alerta] + ' pessoas ' + PEDEM[alerta]) + ' no último minuto' + (pr ? ' (de ' + pr + ' na plateia).' : '.') : '';
        f.className = 'sn-bar dir' + (alerta ? ' alerta' : '');
        f.innerHTML = '<span class="sn-t">Sinais · último minuto<em>Só você vê. Não entra na gravação.</em></span>'
          + '<span class="sn-l">' + SINAIS.map(function(x){ return '<span class="sn-c' + (c[x[0]] ? ' tem' : '') + (x[0] === alerta ? ' forte' : '') + '" title="' + x[1] + '">' + IC[x[0]] + '<span class="sn-n">' + x[1] + '</span><b>' + c[x[0]] + '</b></span>'; }).join('') + '</span>'
          + (txt ? '<span class="sn-alerta" role="status">' + IC.aviso + esc(txt) + '</span>' : '');
        // o minuto anda sozinho: a contagem cai sem precisar de sinal novo
        if(E.sin.lista.length) ligarSinT(); else pararSinT();
        return;
      }
      pararSinT();
      const bts = api.sala.dentro() ? conv.htmlSinais() : '';
      if(!bts){ f.innerHTML = ''; f.className = 'sn-bar'; return; }
      f.className = 'sn-bar conv';
      f.innerHTML = '<span class="sn-t">Mande um sinal<em>Ninguém vê quem mandou; quem dirige vê só a contagem.</em></span><span class="sn-bts">' + bts + '</span>';
    }
    function ligarSinT(){ if(!sinT) sinT = setInterval(function(){ if(api.dirige()) pintarSinais(); else pararSinT(); }, 5000); }
    function pararSinT(){ if(sinT){ clearInterval(sinT); sinT = null; } }

    // ── a aba Enquete ──
    function painelLogo(){ if(E.painelT) return; E.painelT = setTimeout(function(){ E.painelT = null; painel(); }, 400); }
    // forcar: foi a própria pessoa que agiu (redesenha mesmo com o cursor num campo). O que chega de fora espera a
    // pessoa sair do campo: não redesenha por cima de quem está escrevendo
    function painel(forcar){
      if(S.aba !== 'enquete') return;
      const a = document.activeElement;
      if(!forcar && a && a.closest && a.closest('#painel') && a.matches('input, textarea, select')){ E.painelPend = true; return; }
      E.painelPend = false;
      api.renderPainel();
    }
    document.addEventListener('focusout', function(e){ if(E.painelPend && e.target && e.target.closest && e.target.closest('#painel')) painelLogo(); });
    function tudo(){ pintar(); pintarSinais(); painel(); mandarPla(); abaVisivel(); }
    function visivel(){ return api.dirige() || conv.visivel(); }
    function abaVisivel(){
      const b = document.querySelector('#abas [data-aba="enquete"]'); if(!b) return;
      const v = visivel();
      if(b.hidden === !v) return;
      b.hidden = !v;
      if(!v && S.aba === 'enquete') api.irAba(S.sala ? 'sala' : 'antes');
    }
    const tog = function(k, on, txt, sm, des){ return '<div class="tog' + (on ? ' on' : '') + (des ? ' des' : '') + '" data-vt-tog="' + k + '" role="switch" aria-checked="' + !!on + '"' + (des ? ' aria-disabled="true"' : ' tabindex="0"') + '><span>' + txt + (sm ? '<small>' + sm + '</small>' : '') + '</span><span class="tg"></span></div>'; };
    function renderAba(el){
      if(!api.dirige()){ el.innerHTML = '<div class="vt-pn">' + conv.htmlForm() + '</div>'; return; }
      el.innerHTML = '<div class="vt-pn">' + (E.erro ? '<div class="caixa verm"><h4>A enquete não abriu</h4><p>' + esc(E.erro) + '</p><button class="mini-tog" type="button" data-vt="recarregar">Tentar de novo</button></div>' : '')
        + (E.enq && !E.montando ? abaJogo() : abaMontar()) + blocoCodigo() + blocoSinais() + blocoHist() + '</div>';
    }
    function abaMontar(){
      const m = E.monta, enq = m.tipo === 'enquete', bloq = E.quizPerg;
      return '<div class="blk-t"><span class="lab">Nova pergunta</span></div>'
        + '<p class="dica">Quem tiver o código responde pelo celular; quem está na sala responde aqui no estúdio. Ninguém vê o resultado até você pôr no quadro.</p>'
        + '<div class="seg" data-grupo="vtTipo"><button type="button" data-v="enquete"' + (enq ? ' class="on"' : '') + '>Enquete</button><button type="button" data-v="nuvem"' + (!enq ? ' class="on"' : '') + '>Nuvem de palavras</button></div>'
        + '<div class="field"><label for="vtPerg">Pergunta</label><input class="inp" id="vtPerg" maxlength="200" autocomplete="off" value="' + esc(m.pergunta) + '" placeholder="' + (enq ? 'Ex.: Qual tratado veio primeiro?' : 'Ex.: Uma palavra para o Barão do Rio Branco') + '"></div>'
        + (enq ? '<div class="field"><span class="vt-lab-f">Opções</span>' + m.opcoes.map(function(op, i){
              return '<div class="vt-op-ed"><span class="l" aria-hidden="true">' + LETRAS[i] + '</span><input class="inp" data-vt-op="' + i + '" maxlength="80" autocomplete="off" value="' + esc(op) + '" aria-label="Opção ' + LETRAS[i] + '">'
                + (m.opcoes.length > 2 ? '<button type="button" class="vt-ico" data-vt="tirarOp" data-i="' + i + '" title="Tirar a opção" aria-label="Tirar a opção ' + LETRAS[i] + '">' + IC.x + '</button>' : '') + '</div>';
            }).join('') + (m.opcoes.length < MAX_OPS ? '<button type="button" class="btn btn-sm vt-mais" data-vt="maisOp">' + IC.mais + 'Opção</button>' : '') + '</div>'
            + tog('muda', m.muda, 'Pode mudar o voto até encerrar', 'Desligado: cada pessoa vota uma vez só.')
          : '<p class="dica">Cada pessoa manda até 3 palavras. A mesma palavra escrita de jeitos diferentes (maiúscula, acento) vira uma só. Palavra ofensiva: clique no X dela e ela sai da nuvem.</p>')
        + (bloq ? '<p class="dica vt-bloq">' + IC.aviso + 'Há uma pergunta do quiz aberta. Mostre a resposta do quiz para lançar a enquete.</p>' : '')
        + (E.enq && E.enq.no_quadro ? '<p class="dica">A pergunta anterior continua no quadro até você lançar esta. <button type="button" class="mini-tog" data-vt="tirarQuadro">Tirar do quadro</button></p>' : '')
        + '<button type="button" class="btn btn-primary vt-larga" data-vt="lancar"' + (E.ocupado || bloq ? ' disabled' : '') + '>' + (E.ocupado === 'lancar' ? 'Lançando…' : IC.lancar + 'Lançar para a sala') + '</button>'
        + (E.enq && E.montando ? '<button type="button" class="mini-tog vt-volta" data-vt="voltar">Voltar para a pergunta anterior</button>' : '');
    }
    function abaJogo(){
      const e = E.enq, aberta = e.estado === 'aberta', nuvem = e.tipo === 'nuvem', r = e.resultado || {}, n = Number(r.n) || 0, pr = presentes();
      const pc = pr ? Math.min(100, Math.round(n / pr * 100)) : 0;
      let res = '';
      if(nuvem){
        const ps = Array.isArray(r.palavras) ? r.palavras : [];
        res = ps.length ? '<div class="vt-palavras">' + ps.map(function(p){ return '<span class="vt-palavra">' + esc(p.t) + '<b>' + (Number(p.n) || 0) + '</b><button type="button" class="vt-tirar" data-vt-tirar="' + esc(p.k) + '" title="Tirar da nuvem" aria-label="Tirar a palavra ' + esc(p.t) + ' da nuvem">' + IC.x + '</button></span>'; }).join('') + '</div>'
          + '<p class="dica">Palavra ofensiva? Clique no X dela: sai da nuvem e não volta nesta pergunta.</p>'
          : '<p class="dica">As palavras aparecem aqui assim que chegarem.</p>';
      } else {
        const v = Array.isArray(r.v) ? r.v.map(function(x){ return Number(x) || 0; }) : [], soma = v.reduce(function(a, b){ return a + b; }, 0), mx = v.reduce(function(a, b){ return Math.max(a, b); }, 0);
        res = '<div class="vt-res">' + (e.opcoes || []).map(function(op, i){
          const c = v[i] || 0, p = soma ? Math.round(c / soma * 100) : 0;
          return '<div class="vt-res-l' + (c && c === mx ? ' lider' : '') + '"><span class="rot"><b>' + LETRAS[i] + '</b>' + esc(op) + '</span><span class="q">' + c + ' · ' + p + '%</span><i><em style="width:' + p + '%"></em></i></div>';
        }).join('') + '</div>';
      }
      return '<div class="blk-t"><span class="lab">' + (aberta ? 'Aberta · chegando' : 'Encerrada') + '</span><span class="sub">' + (nuvem ? 'Nuvem de palavras' : 'Enquete') + (e.muda_voto ? ' · pode mudar o voto' : '') + '</span></div>'
        + '<p class="vt-perg">' + esc(e.pergunta) + '</p>'
        + '<div class="vt-conta"><span><b>' + n + '</b> de ' + pr + ' responderam</span><span>' + pc + '%</span></div><div class="vt-barra" aria-hidden="true"><i style="width:' + pc + '%"></i></div>'
        + res
        + '<div class="caixa ' + (e.no_quadro ? 'ouro' : '') + ' vt-so"><h4>' + (e.no_quadro ? 'No quadro' : 'Só você vê') + '</h4><p>' + (e.no_quadro ? 'O resultado está no quadro e entra na gravação. Os celulares também veem.' : 'Ninguém vê o resultado ainda. Ele aparece quando você puser no quadro.') + '</p></div>'
        + '<div class="vt-acoes"><button type="button" class="btn btn-sm' + (e.no_quadro ? '' : ' btn-primary') + '" data-vt="quadro"' + (E.ocupado ? ' disabled' : '') + '>' + IC.quadro + (e.no_quadro ? 'Tirar do quadro' : 'Pôr no quadro') + '</button>'
        + (aberta ? '<button type="button" class="btn btn-sm" data-vt="encerrar"' + (E.ocupado ? ' disabled' : '') + '>Encerrar</button>' : '<button type="button" class="btn btn-sm" data-vt="nova">Nova pergunta</button>') + '</div>'
        + (aberta ? '<p class="dica">Enquanto ela estiver aberta, a próxima pergunta do quiz espera.</p>' : '');
    }
    function blocoCodigo(){
      const t = '<div class="blk-t vt-sec"><span class="lab">Código da aula</span></div>';
      if(!E.pl) return t + '<p class="dica">O código aparece quando você lançar a primeira pergunta ou abrir o quiz. Quem tiver o código responde pelo celular em ' + ENDERECO + ', sem conta.</p>'
        + '<button type="button" class="btn btn-sm" data-vt="abrirPlateia"' + (E.ocupado ? ' disabled' : '') + '>Abrir a plateia agora</button>';
      return t + '<div class="caixa ouro vt-codbox"><b class="vt-cod">' + esc(fmtCod(E.pl.codigo)) + '</b><span class="sub">' + ENDERECO + '</span></div>'
        + tog('mc', E.mc, 'Mostrar o código no quadro', 'No canto do quadro, com o QR. Entra na gravação.')
        + '<button type="button" class="mini-tog vt-fecha" data-vt="fecharPlateia">Fechar a plateia</button>';
    }
    function blocoSinais(){
      const t = '<div class="blk-t vt-sec"><span class="lab">Sinais da plateia</span></div>';
      if(!E.pl) return t + '<p class="dica">Os sinais ligam junto com a plateia.</p>';
      return t + tog('sinais', E.sin.ligados, 'Sinais ligados', 'Aplauso, Entendi, Dúvida, Mais devagar e Repete. Anônimos; a contagem aparece só para você, embaixo do quadro.', !!E.ocupado);
    }
    function blocoHist(){ return '<div class="blk-t vt-sec"><span class="lab">Enquetes desta aula</span></div><button type="button" class="btn btn-sm" data-vt="hist">' + IC.baixar + 'Ver e baixar a planilha</button>'; }

    // ── a planilha: as enquetes da aula (ou de uma gravação) ──
    async function abrirHist(){
      api.janela('<span class="lab">Enquetes desta aula</span><h2>Enquetes e nuvens de palavras</h2><p class="sub">Todas as perguntas lançadas neste evento, com o resultado. A planilha abre no Excel ou no Google Planilhas.</p><div class="vt-hist" id="vtHist"><p class="dica">Carregando…</p></div>'
        + '<div class="jan-pe"><button class="btn" type="button" data-fechar="1">Fechar</button><button class="btn btn-primary" type="button" data-vt="baixar" disabled>' + IC.baixar + 'Baixar a planilha</button></div>', true);
      try{
        const d = await chamar('enquetes', { evento: evento });
        E.hist = Array.isArray(d.enquetes) ? d.enquetes : [];
        pintarHist();
      }catch(e){ const b = document.getElementById('vtHist'); if(b) b.innerHTML = '<p class="dica vt-erro">Não carregou: ' + esc(e.message) + '</p>'; }
    }
    function pintarHist(){
      const box = document.getElementById('vtHist'); if(!box) return;
      const l = E.hist || [];
      const b = document.querySelector('[data-vt="baixar"]'); if(b) b.disabled = !l.length;
      box.innerHTML = !l.length ? '<p class="dica">Nenhuma enquete lançada nesta aula ainda.</p>' : l.map(function(e, k){
        const r = e.resultado || {}, n = Number(r.n) || 0;
        const resumo = e.tipo === 'nuvem' ? ((r.palavras || []).slice(0, 6).map(function(p){ return esc(p.t) + ' (' + p.n + ')'; }).join(', ') || 'nenhuma palavra')
          : (e.opcoes || []).map(function(op, i){ return LETRAS[i] + ' ' + esc(op) + ': ' + ((r.v || [])[i] || 0); }).join(' · ');
        return '<div class="vt-hist-i"><span class="n">' + (k + 1) + '</span><div><p>' + esc(e.pergunta) + '</p><small>' + (e.tipo === 'nuvem' ? 'Nuvem de palavras' : 'Enquete') + ' · ' + hora(e.criado_em) + ' · ' + n + (n === 1 ? ' resposta' : ' respostas') + '</small><small>' + resumo + '</small></div></div>';
      }).join('');
    }
    const hora = function(ms){ const d = new Date(typeof ms === 'number' ? ms : String(ms || '')); return isNaN(d) ? '' : d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); };
    function baixarCsv(lista, nome){
      const L = [['Nº', 'Hora', 'Tipo', 'Pergunta', 'Opção ou palavra', 'Respostas', '% das respostas', 'Pessoas que responderam']];
      (lista || []).forEach(function(e, k){
        const r = e.resultado || {}, n = Number(r.n) || 0, base = [String(k + 1), hora(e.criado_em), e.tipo === 'nuvem' ? 'Nuvem de palavras' : 'Enquete', String(e.pergunta || '')];
        if(e.tipo === 'nuvem'){
          const ps = Array.isArray(r.palavras) ? r.palavras : [];
          if(!ps.length) L.push(base.concat(['', '0', '', String(n)]));
          ps.forEach(function(p){ L.push(base.concat([String(p.t || ''), String(Number(p.n) || 0), n ? String(Math.round((Number(p.n) || 0) / n * 100)) + '%' : '', String(n)])); });
        } else {
          const v = Array.isArray(r.v) ? r.v.map(function(x){ return Number(x) || 0; }) : [], soma = v.reduce(function(a, b){ return a + b; }, 0);
          (e.opcoes || []).forEach(function(op, i){ L.push(base.concat([LETRAS[i] + ') ' + op, String(v[i] || 0), soma ? Math.round((v[i] || 0) / soma * 100) + '%' : '0%', String(n)])); });
        }
      });
      salvarCsv(L, nome);
    }
    function salvarCsv(L, nome){
      // célula com ; " ou quebra vai entre aspas; começo com = + - @ ganha um apóstrofo (a planilha não roda fórmula)
      const cel = function(c){ c = String(c); if(/^[=+\-@]/.test(c)) c = "'" + c; return /[;"\n\r]/.test(c) || /^'/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; };
      const txt = '﻿' + L.map(function(l){ return l.map(cel).join(';'); }).join('\r\n');
      const url = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a'); a.href = url; a.download = nome;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
    }
    const nomeArq = function(t){ return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'aula'; };
    // a janela das gravações (estudio.js) pede as enquetes de uma gravação
    window.__estudioEnquetes = {
      codigoNoQuadro: function(){ return E.mc; },   // o chat mostra o mesmo botão "código no quadro"
      csv: salvarCsv, nomeArq: nomeArq,
      daGravacao: async function(gravacao, titulo){
        try{
          const d = await chamar('enquetes', { gravacao: gravacao });
          const l = Array.isArray(d.enquetes) ? d.enquetes : [];
          if(!l.length){ toast('Nenhuma enquete foi lançada durante esta gravação.'); return; }
          baixarCsv(l, 'enquetes-' + nomeArq(titulo || 'gravacao-' + gravacao) + '.csv');
        }catch(e){ toast('A planilha não saiu: ' + e.message, true); }
      },
    };
    function focar(sel){ setTimeout(function(){ const el = document.querySelector(sel); if(el) try{ el.focus(); }catch(_){} }, 30); }

    // ── cliques, teclas e campos de quem dirige (data-vt*) ──
    document.addEventListener('click', function(e){
      const t = e.target;
      if(!t || !t.closest || !api.dirige()) return;
      const tg = t.closest('[data-vt-tog]'); if(tg){ alternar(tg.dataset.vtTog); return; }
      const tp = t.closest('[data-vt-tirar]'); if(tp){ e.preventDefault(); if(!E.ocupado) tirarPalavra(tp.dataset.vtTirar); return; }
      const sg = t.closest('.seg[data-grupo="vtTipo"] button');
      if(sg){ E.monta.tipo = sg.dataset.v === 'nuvem' ? 'nuvem' : 'enquete'; gravarLocal(); api.renderPainel(); return; }
      const b = t.closest('[data-vt]'); if(!b || b.disabled) return;
      const ac = b.dataset.vt, i = Number(b.dataset.i);
      if(ac === 'lancar') lancar();
      else if(ac === 'encerrar') encerrar();
      else if(ac === 'quadro') quadro(!(E.enq && E.enq.no_quadro));
      else if(ac === 'tirarQuadro') quadro(false);
      else if(ac === 'nova'){ E.montando = true; api.renderPainel(); focar('#vtPerg'); }
      else if(ac === 'voltar'){ E.montando = false; api.renderPainel(); }
      else if(ac === 'maisOp' && E.monta.opcoes.length < MAX_OPS){ E.monta.opcoes.push(''); gravarLocal(); api.renderPainel(); focar('[data-vt-op="' + (E.monta.opcoes.length - 1) + '"]'); }
      else if(ac === 'tirarOp' && E.monta.opcoes.length > 2){ E.monta.opcoes.splice(i, 1); gravarLocal(); api.renderPainel(); }
      else if(ac === 'abrirPlateia') abrirPlateia();
      else if(ac === 'fecharPlateia') fecharPlateia();
      else if(ac === 'fecharPlateiaSim'){
        api.fechar();
        E.fechei = true;   // fechada na mão: a transmissão não abre outra sozinha
        fazer('plateia', async function(){ await chamar('plateia_fechar', { evento: evento }); E.pl = null; avisarPlateia(); toast('A plateia fechou: o código não vale mais.'); agendarVer(0); });
      }
      else if(ac === 'hist') abrirHist();
      else if(ac === 'baixar') baixarCsv(E.hist, 'enquetes-' + nomeArq(S.ev && (S.ev.titulo || S.ev.nome) || 'evento-' + evento) + '-' + new Date().toISOString().slice(0, 10) + '.csv');
      else if(ac === 'recarregar'){ E.erro = ''; E.carregou = false; ver(); }
    });
    document.addEventListener('keydown', function(e){
      const t = e.target;
      if(!t || !t.closest) return;
      const tg = t.closest('[data-vt-tog]');
      if(tg && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); e.stopPropagation(); alternar(tg.dataset.vtTog); }
    }, true);
    document.addEventListener('input', function(e){
      const t = e.target;
      if(t.id === 'vtPerg'){ E.monta.pergunta = t.value.slice(0, 200); gravarLocal(); }
      else if(t.dataset && t.dataset.vtOp != null){ const i = Number(t.dataset.vtOp); if(i >= 0 && i < E.monta.opcoes.length){ E.monta.opcoes[i] = t.value.slice(0, 80); gravarLocal(); } }
    });
    function alternar(k){
      if(!api.dirige()) return;
      if(k === 'muda'){ E.monta.muda = !E.monta.muda; gravarLocal(); api.renderPainel(); }
      else if(k === 'mc'){ E.mc = !E.mc; E.mcVa = agoraServ(); gravarLocal(); pintar(); mandarPla(true, true); api.renderPainel(); toast(E.mc ? 'O código aparece no canto do quadro.' : 'O código saiu do quadro.'); }
      else if(k === 'sinais' && !E.ocupado) ligarSinais(!E.sin.ligados);
    }

    // ── começar ──
    // o quiz lê o estado ao abrir e avisa (estudio:plateia); se ele não avisar em 4 s, a enquete lê sozinha
    setTimeout(function(){ if(api.dirige() && !E.carregou) ver(); }, 4000);
    // a cada 20 s, com a plateia aberta: se o tempo real caiu, o estado volta pelo servidor
    setInterval(function(){ if(api.dirige() && E.pl && document.visibilityState === 'visible' && Date.now() - E.verUlt > 19000) ver(); }, 5000);

    return {
      aba: { id: 'enquete', rotulo: 'Enquete', visivel: visivel, render: renderAba },
      receber: receber,
      // quem chega na sala (convidado ou visita) recebe a enquete e o código de quem é o principal; se quem chega também
      // dirige (pode passar a ser o principal), recebe de todos os que dirigem
      aoChegar: function(uid){
        if(!api.dirige() || /^q-/.test(String(uid || '')) || !(api.sala.souPrincipal() || api.sala.dirigeUid(uid))) return;
        if(!E.pl && !E.enq) return;
        api.sala.enviar('pla', pacotePla(), { para: [uid] });
        if(E.mc && E.pl && E.pl.qr) api.sala.enviar('plaqr', pacoteQr(), { para: [uid] });
      },
      // transmissão com gente assistindo: a plateia (e com ela o chat) abre sozinha, uma vez
      aoPlateia: function(){ if(!api.dirige() || E.pl || E.fechei || E.ocupado) return; if(E.carregou && !E.erro) abrirPlateia(); else if(!E.carregando) ver(); },
      // a aula vai acabar para todos: a participação pelo celular está aberta? e fechar a plateia (o código deixa de valer)
      plateiaAberta: function(){ return !!(api.dirige() && E.pl); },
      aoEncerrar: async function(){ if(!api.dirige() || !E.pl) return; await chamar('plateia_fechar', { evento: evento }); E.pl = null; avisarPlateia(); agendarVer(0); },
      // entrei na sala (ou voltei): mando o que sei; o quiz lê o servidor ao entrar e avisa (estudio:plateia)
      aoSala: function(st){ if(st === 'dentro' && api.dirige()){ E.qrMandado = ''; if(E.pl || E.enq) mandarPla(true); } pintarSinais(); },
      aoPessoas: function(){ if(api.dirige() && api.sala.souPrincipal()) mandarPla(); },
      aoRender: function(){ pintar(); pintarSinais(); },
      // as câmeras mudaram de lugar: o resultado procura de novo o espaço livre
      aoCena: function(cams){ E.cams = Array.isArray(cams) ? cams : []; pintar(); },
    };
  }
})();
