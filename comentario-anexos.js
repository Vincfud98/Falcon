/* ═══════════════════════════════════════════════════════════════════════════════
   ANEXOS NOS COMENTÁRIOS (04/12/2026, pedido do dono: "o professor poder mandar
   referências... deve aparecer para o aluno baixar o arquivo. mas só o professor e
   admin podem fazer isso")
   · Quem anexa: professor com conta ativa e a equipe (admin). O banco confere
     (SQL 213: balde privado "comentarios-anexos", regras do balde e o gatilho
     aluno._comentario_anexos); a tela só esconde o clipe de quem não pode.
   · O que aceita: PDF, imagem (JPG, PNG, WebP, GIF), Word (.docx), PowerPoint
     (.pptx) e Excel (.xlsx); até 25 MB cada; até 5 por comentário.
   · Onde fica: metadata.anexos do comentário = [{ caminho, nome, mime, tamanho }];
     o arquivo mora em <id da conta>/<hora>-<nome> no balde. O tipo e o tamanho
     gravados vêm do arquivo guardado (o gatilho reescreve).
   · Quem baixa: quem está logado (link assinado, com o nome original do arquivo).
     Imagem aparece em miniatura; o resto num cartão com o tipo e o tamanho.
   · Apagar o comentário apaga os arquivos dele (Store.deleteComment, index.html).
   Usado pelo bloco de comentários (index.html) e pela Sala dos professores ›
   Menções (admin.html). Também os links clicáveis do texto (linkificar). Expõe window.ComentarioAnexos.
   ═══════════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  const BALDE = 'comentarios-anexos';
  const MAX = 5;
  const LIMITE = 25 * 1024 * 1024;
  // o tipo vem da extensão (o navegador às vezes não diz o tipo de .docx/.xlsx); a lista é a mesma do balde (SQL 213)
  const TIPOS = {
    pdf: 'application/pdf',
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  };
  const ACEITA = Object.keys(TIPOS).map(function(e){ return '.' + e; }).join(',');
  const ACEITOS_TXT = 'PDF, imagem (JPG, PNG, WebP, GIF), Word (.docx), PowerPoint (.pptx) e Excel (.xlsx)';
  const IC_CLIPE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>';
  const IC_BAIXAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><polyline points="7 10 12 15 17 10"/><path d="M4 19h16"/></svg>';

  const esc = function(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); };
  const extDe = function(nome){ const m = /\.([a-z0-9]+)$/i.exec(String(nome || '')); return m ? m[1].toLowerCase() : ''; };
  const mimeDe = function(file){ return TIPOS[extDe(file && file.name)] || ''; };
  function tamanhoTxt(n){
    n = Number(n) || 0;
    if(n < 1024) return n + ' B';
    if(n < 1024 * 1024) return Math.round(n / 1024) + ' KB';
    return (n / 1048576).toFixed(n < 10 * 1048576 ? 1 : 0).replace('.', ',') + ' MB';
  }
  // rótulo curto do tipo, no quadradinho do cartão
  function rotuloTipo(mime, nome){
    const m = String(mime || '');
    if(m === 'application/pdf') return 'PDF';
    if(m.indexOf('wordprocessingml') >= 0) return 'DOC';
    if(m.indexOf('presentationml') >= 0) return 'PPT';
    if(m.indexOf('spreadsheetml') >= 0) return 'XLS';
    if(m.indexOf('image/') === 0) return 'IMG';
    return (extDe(nome) || 'ARQ').slice(0, 4).toUpperCase();
  }
  function aviso(msg, tipo){ if(typeof window.ueToast === 'function') window.ueToast(msg, tipo || 'error'); else alert(msg); }

  async function minhaSessao(){
    try{ const r = await window._sb.auth.getSession(); return (r && r.data && r.data.session) || null; }catch(_){ return null; }
  }

  // Confere um arquivo antes de enviar. Devolve a mensagem do problema, ou '' se está bom.
  function checar(file){
    if(!file) return 'Arquivo inválido.';
    if(!mimeDe(file)) return '"' + file.name + '" não pode ir: aceito ' + ACEITOS_TXT + '.';
    if(!file.size) return '"' + file.name + '" está vazio.';
    if(file.size > LIMITE) return '"' + file.name + '" passa de 25 MB.';
    return '';
  }
  function nomeLimpo(nome){
    const e = extDe(nome);
    const base = String(nome || 'arquivo').replace(/\.[^.]+$/, '').toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'arquivo';
    return base + (e ? '.' + e : '');
  }
  async function apagar(caminhos){
    const lista = (caminhos || []).filter(Boolean);
    if(!lista.length || !window._sb) return;
    try{
      const r = await window._sb.storage.from(BALDE).remove(lista);
      if(r && r.error) console.warn('[anexos do comentário: apagar]', r.error.message);
    }catch(e){ console.warn('[anexos do comentário: apagar]', e); }
  }
  // Envia os arquivos escolhidos, um de cada vez. Se um falha, os que já subiram são apagados.
  // Devolve { anexos: [{ caminho, nome, mime, tamanho }] } ou { error }.
  async function enviar(files, aoAvisar){
    const lista = Array.from(files || []);
    if(!lista.length) return { anexos: [] };
    if(lista.length > MAX) return { error: 'No máximo ' + MAX + ' arquivos por comentário.' };
    for(const f of lista){ const p = checar(f); if(p) return { error: p }; }
    const s = await minhaSessao();
    const uid = s && s.user && s.user.id;
    if(!uid) return { error: 'Sem sessão ativa. Entre de novo.' };
    const up = window.EnvioArquivo || window.DownloadsSync;
    if(!up || typeof up.enviar !== 'function') return { error: 'O envio de arquivos não carregou. Recarregue a página.' };
    const feitos = [];
    for(let i = 0; i < lista.length; i++){
      const file = lista[i], tipo = mimeDe(file);
      const f = file.type === tipo ? file : new File([file], file.name, { type: tipo });
      const sorte = Math.random().toString(36).slice(2, 7);
      const caminho = uid + '/' + Date.now() + '-' + sorte + '-' + nomeLimpo(file.name);
      const pre = lista.length > 1 ? 'Enviando ' + (i + 1) + ' de ' + lista.length : 'Enviando o anexo';
      if(typeof aoAvisar === 'function') aoAvisar(pre + '…');
      const r = await up.enviar(f, { bucket: BALDE, path: caminho,
        onProgress: function(p){ if(typeof aoAvisar === 'function') aoAvisar(pre + ' · ' + p + '%'); } });
      if(!r || r.error){
        await apagar(feitos.map(function(a){ return a.caminho; }));
        return { error: '"' + file.name + '" não subiu: ' + ((r && r.error) || 'erro no envio') };
      }
      feitos.push({ caminho: caminho, nome: String(file.name || 'arquivo').slice(0, 200), mime: tipo, tamanho: file.size });
    }
    return { anexos: feitos };
  }

  // Os anexos de um comentário, já limpos (o que veio do banco)
  function deComentario(meta){
    const a = meta && Array.isArray(meta.anexos) ? meta.anexos : (Array.isArray(meta) ? meta : []);
    return a.filter(function(x){ return x && typeof x.caminho === 'string' && x.caminho; })
            .map(function(x){ return { caminho: x.caminho, nome: String(x.nome || x.caminho.replace(/^.*\//, '')), mime: String(x.mime || ''), tamanho: Number(x.tamanho) || 0 }; });
  }

  // Os cartões dos anexos embaixo do texto do comentário
  function html(anexos){
    const a = deComentario(anexos);
    if(!a.length) return '';
    return '<div class="ca-lista">' + a.map(function(x){
      const img = x.mime.indexOf('image/') === 0;
      const desc = rotuloTipo(x.mime, x.nome) + (x.tamanho ? ' · ' + tamanhoTxt(x.tamanho) : '');
      return '<button type="button" class="ca-item' + (img ? ' ca-e-img' : '') + '" data-ca-baixar="' + esc(x.caminho) + '" data-ca-nome="' + esc(x.nome) + '" title="Baixar ' + esc(x.nome) + '">'
        + '<span class="ca-tipo">' + (img ? '<img data-ca-mini="' + esc(x.caminho) + '" alt="" hidden>' : '') + '<span class="ca-tipo-txt">' + esc(rotuloTipo(x.mime, x.nome)) + '</span></span>'
        + '<span class="ca-info"><strong>' + esc(x.nome) + '</strong><span>' + esc(desc) + '</span></span>'
        + '<span class="ca-baixar">' + IC_BAIXAR + '<span>Baixar</span></span>'
        + '</button>';
    }).join('') + '</div>';
  }

  // Miniaturas das imagens: link assinado, guardado por 50 min (o link vale 1 h)
  const _minis = new Map();
  function linkMini(caminho){
    const c = _minis.get(caminho);
    if(c && c.ate > Date.now()) return c.p;
    const p = window._sb.storage.from(BALDE).createSignedUrl(caminho, 3600)
      .then(function(r){ return (r && !r.error && r.data && r.data.signedUrl) || ''; })
      .catch(function(){ return ''; });
    _minis.set(caminho, { p: p, ate: Date.now() + 50 * 60 * 1000 });
    p.then(function(u){ if(!u) _minis.delete(caminho); });
    return p;
  }
  async function montar(root){
    if(!root || !root.querySelectorAll || !window._sb) return;
    const imgs = root.querySelectorAll('img[data-ca-mini]:not([src])');
    if(!imgs.length) return;
    const s = await minhaSessao();
    if(!s) return;   // visitante: fica o rótulo IMG
    imgs.forEach(function(img){
      linkMini(img.getAttribute('data-ca-mini')).then(function(u){
        if(!u || !img.isConnected) return;
        img.onload = function(){ img.hidden = false; const b = img.closest('.ca-item'); if(b) b.classList.add('ca-com-mini'); };
        img.src = u;
      });
    });
  }

  // Baixar: link assinado com o nome original (o navegador baixa em vez de abrir)
  async function baixar(caminho, nome){
    const s = await minhaSessao();
    if(!s){ aviso('Entre na sua conta para baixar o arquivo.', 'warn'); return; }
    try{
      const r = await window._sb.storage.from(BALDE).createSignedUrl(caminho, 600, { download: nome || true });
      if(r.error || !r.data || !r.data.signedUrl){ aviso('Não consegui baixar o arquivo agora. Tente de novo em instantes.'); return; }
      const a = document.createElement('a');
      a.href = r.data.signedUrl; a.rel = 'noopener'; a.style.display = 'none';
      document.body.appendChild(a); a.click(); a.remove();
    }catch(e){ console.warn('[anexo: baixar]', e); aviso('Não consegui baixar o arquivo agora. Tente de novo em instantes.'); }
  }
  if(typeof document !== 'undefined' && !document._caBaixarLigado){
    document._caBaixarLigado = true;
    document.addEventListener('click', function(e){
      const b = e.target.closest && e.target.closest('[data-ca-baixar]');
      if(!b) return;
      e.preventDefault();
      baixar(b.getAttribute('data-ca-baixar'), b.getAttribute('data-ca-nome') || '');
    });
  }

  // ── Links clicáveis no texto do comentário (pedido do dono, 04/12) ──
  // http://, https:// e www. viram link que abre em outra aba. A pontuação do fim ("veja https://x.org.")
  // fica fora do link; o parêntese do próprio endereço fica. trechoHtml escapa (e trata) o texto entre os links.
  const RE_LINK = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
  function linkificar(texto, trechoHtml){
    const t = String(texto == null ? '' : texto);
    const resto = typeof trechoHtml === 'function' ? trechoHtml : esc;
    let out = '', ult = 0, m;
    RE_LINK.lastIndex = 0;
    while((m = RE_LINK.exec(t)) !== null){
      let url = m[0];
      while(url.length && /[.,;:!?)\]}»”’]$/.test(url)){
        const c = url.slice(-1);
        if(c === ')' && (url.split('(').length - 1) >= (url.split(')').length - 1)) break;
        url = url.slice(0, -1);
      }
      if(url.length < 8) continue;
      const href = /^www\./i.test(url) ? 'https://' + url : url;
      out += resto(t.slice(ult, m.index))
        + '<a class="cmt-link" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(url) + '</a>';
      ult = m.index + url.length;
    }
    return out + resto(t.slice(ult));
  }

  // ── Escolher os arquivos (o clipe na caixa de escrever) ──
  // botaoHtml() vai no rodapé da caixa; escolhidosHtml() logo acima do rodapé; ligarCompositor(caixa) liga os dois.
  function botaoHtml(){
    return '<button type="button" class="ca-clipe" data-ca-clipe title="Anexar arquivo: ' + esc(ACEITOS_TXT) + '; até 25 MB cada, até ' + MAX + ' por comentário">'
      + IC_CLIPE + '<span>Anexar</span></button>'
      + '<input type="file" class="ca-input" multiple hidden accept="' + ACEITA + '">';
  }
  function escolhidosHtml(){ return '<div class="ca-escolhidos" hidden></div>'; }
  function pintarEscolhidos(caixa){
    const el = caixa.querySelector('.ca-escolhidos'); if(!el) return;
    const arq = caixa._caArq || [];
    el.hidden = !arq.length;
    el.innerHTML = arq.map(function(f, i){
      return '<span class="ca-chip"><span class="ca-chip-tipo">' + esc(rotuloTipo(mimeDe(f), f.name)) + '</span>'
        + '<span class="ca-chip-nome">' + esc(f.name) + '</span><span class="ca-chip-tam">' + esc(tamanhoTxt(f.size)) + '</span>'
        + '<button type="button" class="ca-chip-tirar" data-ca-tirar="' + i + '" title="Tirar este arquivo" aria-label="Tirar ' + esc(f.name) + '">×</button></span>';
    }).join('');
  }
  function ligarCompositor(caixa){
    if(!caixa || caixa._caLigado) return;
    caixa._caLigado = true;
    caixa._caArq = [];
    caixa.addEventListener('click', function(e){
      if(e.target.closest('[data-ca-clipe]')){
        e.preventDefault();
        const inp = caixa.querySelector('.ca-input'); if(inp) inp.click();
        return;
      }
      const t = e.target.closest('[data-ca-tirar]');
      if(t){
        e.preventDefault();
        caixa._caArq.splice(Number(t.getAttribute('data-ca-tirar')), 1);
        pintarEscolhidos(caixa);
      }
    });
    caixa.addEventListener('change', function(e){
      if(!e.target.matches || !e.target.matches('.ca-input')) return;
      const novos = Array.from(e.target.files || []);
      e.target.value = '';
      for(const f of novos){
        const p = checar(f);
        if(p){ aviso(p); continue; }
        if(caixa._caArq.length >= MAX){ aviso('No máximo ' + MAX + ' arquivos por comentário.'); break; }
        if(caixa._caArq.some(function(x){ return x.name === f.name && x.size === f.size; })) continue;
        caixa._caArq.push(f);
      }
      pintarEscolhidos(caixa);
    });
  }
  function escolhidos(caixa){ return (caixa && caixa._caArq) ? caixa._caArq.slice() : []; }
  function limpar(caixa){ if(caixa){ caixa._caArq = []; pintarEscolhidos(caixa); } }
  // devolve os arquivos escolhidos a uma caixa redesenhada (a lista da Sala redesenha quando chega aviso novo)
  function repor(caixa, arquivos){ if(caixa){ caixa._caArq = (arquivos || []).slice(0, MAX); pintarEscolhidos(caixa); } }

  window.ComentarioAnexos = {
    BALDE: BALDE, MAX: MAX, ACEITA: ACEITA,
    checar: checar, enviar: enviar, apagar: apagar, deComentario: deComentario,
    html: html, montar: montar, baixar: baixar, linkificar: linkificar,
    botaoHtml: botaoHtml, escolhidosHtml: escolhidosHtml, ligarCompositor: ligarCompositor, escolhidos: escolhidos, limpar: limpar, repor: repor
  };
})();
