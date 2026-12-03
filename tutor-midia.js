/* ═══════════════════════════════════════════════════════════════════════════════
   TUTOR · FIGURAS DA UNIDADE (02/12/2026, pedido do dono: "um aluno que estuda
   economia precisa ter ajuda no gráfico; um de história, entender como o mapa
   conversa com o tema")
   · O texto da unidade que vai ao tutor marca cada imagem e cada foto de galeria
     como [Figura N], na ordem da página (_unitTextById com opts.midia); a lista
     { k, n, b, i } vai junto (unidade_midia) e o tutor-chat v5.8 abre a figura
     que precisar com a ferramenta ver_figura, sob as regras de acesso do aluno.
     Assim a pergunta solta ("não entendi o gráfico X") também funciona.
   · O botão "Perguntar ao tutor" no canto da imagem e na imagem ampliada abre o
     tutor com a figura anexada: a imagem vai junto da pergunta.
   · Quadros interativos (blocos de HTML, pacote 2): [Quadro N] no texto; o tutor
     lê o código com ler_quadro; o botão fica no cabeçalho do quadro (ao lado de
     Expandir) e na barra do quadro em tela cheia.
   · Vídeos (pacote 3, SQL 207, tutor-chat 5.9): [Vídeo N] no texto; o tutor lê a
     transcrição (legenda do Vimeo) com ler_transcricao. O botão no cabeçalho do
     vídeo anexa o vídeo com o minuto em que o aluno parou; o tutor cita a fala
     como [Vídeo N · m:ss] e o minuto vira botão que leva o vídeo até ali.
   · Na resposta, "Abri a Figura N da unidade" marca o ponto em que o tutor a
     abriu (tutor-imagens.js, tipo "unidade").
   Aqui: o botão, o clique, os chips da figura anexada e os minutos clicáveis.
   Expõe window.TutorMidia.
   ═══════════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const emb = () => (typeof window._UBQ_LOGO_SVG === 'string' ? window._UBQ_LOGO_SVG : '');   // o símbolo do tutor (index.html)
  const ROT = { F: 'Perguntar ao tutor sobre esta imagem', Q: 'Perguntar ao tutor sobre este quadro', V: 'Perguntar ao tutor sobre este vídeo' };
  const IC_VIDEO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M10 9.2v5.6l4.8-2.8z"/></svg>';
  const IC_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';

  // minuto do vídeo: 75 -> "1:15"; 3725 -> "1:02:05"
  function fmt(s){
    s = Math.max(0, Math.floor(Number(s) || 0));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(ss).padStart(2, '0');
  }
  // "12:40" ou "1:02:05" -> segundos (ou null)
  function seg(txt){
    const p = String(txt || '').trim().split(':').map(Number);
    if(p.length < 2 || p.length > 3 || p.some(function(x){ return !Number.isInteger(x) || x < 0; })) return null;
    return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1];
  }

  // ref: { k: 'F' (imagem) | 'Q' (quadro) | 'V' (vídeo), b: id do bloco no banco, i: foto da galeria (ou nada),
  //        t: no vídeo, o segundo em que o aluno parou (ou nada) }
  function refValida(ref){
    if(!ref) return null;
    const b = Number(ref.b);
    if(!Number.isInteger(b) || b < 1) return null;
    const i = (ref.i === null || ref.i === undefined || ref.i === '') ? null : Number(ref.i);
    if(i !== null && (!Number.isInteger(i) || i < 0)) return null;
    const k = ref.k === 'Q' ? 'Q' : ref.k === 'V' ? 'V' : 'F';
    const t = (k === 'V' && ref.t != null && Number(ref.t) >= 0) ? Math.floor(Number(ref.t)) : null;
    return { k, b, i: k === 'F' ? i : null, t };
  }
  // só na página de uma unidade (o tutor abre na unidade da página)
  const naUnidade = () => /\/u\/[^?\/]+/.test(String(location.hash || ''));
  function attrs(r){
    return ' data-tm-ask data-tm-k="' + r.k + '" data-tm-b="' + r.b + '"' + (r.i !== null ? ' data-tm-i="' + r.i + '"' : '') + ' aria-label="' + ROT[r.k] + '"';
  }
  // no canto da imagem (o rótulo some no mosaico, onde a foto pode ser pequena: lá fica a dica)
  function botao(ref, o){
    const r = refValida(ref); if(!r || !naUnidade()) return '';
    const dica = (o && o.dica) ? ' data-tip="' + ROT[r.k] + '"' : '';
    return '<button type="button" class="tm-ask"' + attrs(r) + dica + '>' + emb() + '<span>Perguntar ao tutor</span></button>';
  }
  // no cabeçalho do quadro (ao lado de Expandir) e do vídeo: no Corrido fica só o símbolo, com a dica
  function botaoCabecalho(ref){
    const r = refValida(ref); if(!r || !naUnidade()) return '';
    return '<button type="button" class="icon-btn block-action-btn tm-ask-cab"' + attrs(r) + ' data-tip="' + ROT[r.k] + '">' + emb() + '<span>Perguntar ao tutor</span></button>';
  }
  // na imagem ampliada e no quadro em tela cheia
  function botaoGrande(ref){
    const r = refValida(ref); if(!r || !naUnidade()) return '';
    return '<button type="button" class="tm-ask-grande"' + attrs(r) + '>' + emb() + '<span>' + ROT[r.k] + '</span></button>';
  }

  // O player de cada vídeo (VideoTempo, index.html), um por moldura: diz o minuto e leva o vídeo a um minuto.
  const _players = new WeakMap();
  function player(sec){
    const f = sec && sec.querySelector('.vb-frame');
    if(!f || !window.VideoTempo) return null;
    if(!_players.has(f)) _players.set(f, window.VideoTempo.ligar(f));
    return _players.get(f);
  }
  // O minuto em que o aluno está no vídeo (null se ainda não tocou).
  function minutoAtual(sec){
    const p = player(sec);
    if(!p) return Promise.resolve(null);
    if(p.atualizar) p.atualizar();
    return new Promise(function(ok){ setTimeout(function(){ const t = p.tempo(); ok(t == null ? null : Math.floor(t)); }, 350); });
  }
  // Leva o vídeo ao segundo t e toca. O player do Vimeo só obedece depois de pronto (a moldura pode estar
  // carregando, porque acabou de aparecer na tela): repete até o vídeo dizer que está perto de t, por até 8 s.
  function tocarEm(sec, t){
    if(!sec) return;
    // o vídeo à vista (se já está, a página não mexe)
    const f = sec.querySelector('.vb-frame') || sec;
    try{ f.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }catch(_){ }
    const p = player(sec);
    if(!p) return;
    let n = 0;
    const tenta = function(){
      const agora = p.tempo();
      if(agora != null && Math.abs(agora - t) < 4 && n > 0) return;
      if(n++ > 16) return;
      p.ir(t);
      if(p.atualizar) p.atualizar();
      setTimeout(tenta, 500);
    };
    tenta();
  }

  // O clique vem antes do da imagem (fase de captura): não amplia; fecha a janela ampliada e abre o tutor.
  document.addEventListener('click', function(e){
    const alvo = e.target && e.target.closest ? e.target : null;
    if(!alvo) return;
    // minuto citado pelo tutor ("[Vídeo 2 · 12:40]"): leva o vídeo até ali
    const min = alvo.closest('[data-tm-min]');
    if(min){
      e.preventDefault(); e.stopPropagation();
      const n = Number(min.getAttribute('data-tm-vn')), t = Number(min.getAttribute('data-tm-t'));
      if(window.TutorIA && typeof window.TutorIA.irMinuto === 'function' && n > 0 && t >= 0) window.TutorIA.irMinuto(n, t);
      return;
    }
    const btn = alvo.closest('[data-tm-ask]');
    if(!btn) return;
    e.preventDefault(); e.stopPropagation();
    const r = refValida({ k: btn.getAttribute('data-tm-k'), b: btn.getAttribute('data-tm-b'), i: btn.hasAttribute('data-tm-i') ? btn.getAttribute('data-tm-i') : null });
    if(!r) return;
    try{ if(btn.closest('.gallery-detail') && window.GalleryDetail) window.GalleryDetail.close(); }catch(_){ }
    try{ if(btn.closest('.src-lightbox') && window.SourceModals) window.SourceModals.close(); }catch(_){ }
    // quadro em tela cheia: volta ao tamanho normal para o tutor aparecer ao lado
    const art = btn.closest('.artefact-block.is-expandido');
    if(art){ const x = art.querySelector('.artefact-barra-x'); if(x) x.click(); }
    const pedir = function(ref){ if(window.TutorIA && typeof window.TutorIA.perguntarMidia === 'function') window.TutorIA.perguntarMidia(ref); };
    // vídeo: vai junto o minuto em que o aluno parou
    if(r.k === 'V') minutoAtual(btn.closest('.video-block')).then(function(t){ r.t = t; pedir(r); });
    else pedir(r);
  }, true);

  // Os minutos que o tutor cita na resposta viram botão: "[Vídeo 2 · 12:40]" (também aceita vírgula ou travessão).
  // Roda no HTML já pronto da resposta (o padrão não tem < nem >, então não pega atributo nem marca).
  const RE_MIN = /\[V[íi]deo\s+(\d{1,3})\s*[·•,;:\u2013\u2014-]\s*(\d{1,2}:\d{2}(?::\d{2})?)\]/g;
  function minutos(html){
    return String(html == null ? '' : html).replace(RE_MIN, function(m, n, tt){
      const t = seg(tt);
      if(t == null) return m;
      return '<button type="button" class="tm-min" data-tm-min data-tm-vn="' + Number(n) + '" data-tm-t="' + t + '" data-tip="Levar o vídeo até ' + tt + '">' + IC_PLAY + '<span>Vídeo ' + Number(n) + ' · ' + tt + '</span></button>';
    });
  }

  const nomeDe = it => (it.k === 'Q' ? 'Quadro ' : it.k === 'V' ? 'Vídeo ' : 'Figura ') + it.n + ' da unidade' + (it.k === 'V' && it.t != null ? ' · parado em ' + fmt(it.t) : '');
  const semNome = k => (k === 'Q' ? 'Quadro sem título' : k === 'V' ? 'Vídeo sem título' : 'Sem legenda');
  // caixa de pergunta: a figura anexada, com o X para tirar
  function pendenteHtml(it){
    if(!it) return '';
    return (it.k === 'F' && it.url ? '<span class="tm-pend-mini"><img src="' + esc(it.url) + '" alt="" decoding="async" referrerpolicy="no-referrer"></span>'
            : it.k === 'V' ? '<span class="tm-pend-mini tm-pend-ic">' + IC_VIDEO + '</span>' : '')
      + '<span class="tutor-trecho-l">' + esc(nomeDe(it)) + '</span>'
      + '<span class="tutor-trecho-t">' + esc(it.legenda || semNome(it.k)) + '</span>'
      + '<button type="button" class="tutor-trecho-x" aria-label="Tirar da pergunta" data-tip="Tirar da pergunta">&#10005;</button>';
  }
  // bolha do aluno (ao vivo e no histórico): a figura que foi junto. a = { tipo: 'figura'|'quadro'|'video', n, legenda|nome, url, t }
  function deAnexo(a){
    if(!a || (a.tipo !== 'figura' && a.tipo !== 'quadro' && a.tipo !== 'video') || !(Number(a.n) > 0)) return null;
    const k = a.tipo === 'quadro' ? 'Q' : a.tipo === 'video' ? 'V' : 'F';
    return { k, n: Number(a.n), legenda: String(a.legenda || a.nome || ''), url: k === 'F' ? String(a.url || '') : '',
             t: (k === 'V' && a.t != null && Number(a.t) >= 0) ? Math.floor(Number(a.t)) : null };
  }
  function msgEl(anexos){
    const its = (Array.isArray(anexos) ? anexos : []).map(deAnexo).filter(Boolean);
    if(!its.length) return null;
    const frag = document.createDocumentFragment();
    its.forEach(function(it){
      const d = document.createElement('div');
      d.className = 'tutor-q-trecho tm-q';
      d.innerHTML = (it.k === 'F' && it.url ? '<button type="button" class="tm-q-mini" data-lightbox data-lightbox-src="' + esc(it.url) + '" data-lightbox-cap="' + esc('Figura ' + it.n + (it.legenda ? ' · ' + it.legenda : '')) + '" aria-label="Ampliar"><img src="' + esc(it.url) + '" alt="" decoding="async" referrerpolicy="no-referrer"></button>'
                     : it.k === 'V' ? (it.t != null ? '<button type="button" class="tm-q-mini tm-q-ic" data-tm-min data-tm-vn="' + it.n + '" data-tm-t="' + it.t + '" aria-label="Levar o vídeo até ' + fmt(it.t) + '" data-tip="Levar o vídeo até ' + fmt(it.t) + '">' + IC_VIDEO + '</button>' : '<span class="tm-q-mini tm-q-ic">' + IC_VIDEO + '</span>') : '')
        + '<div class="tm-q-c"><span>' + esc(nomeDe(it)) + '</span>' + (it.legenda ? '<em>' + esc(it.legenda) + '</em>' : '') + '</div>';
      frag.appendChild(d);
    });
    return frag;
  }
  // O histórico que volta ao tutor é só texto: sem estas notas, na pergunta seguinte ele não sabe que viu a imagem e
  // chega a dizer que descreveu "de memória" (teste de 02/12). As notas casam com a regra do tutor-chat 5.8.1.
  // Pergunta do aluno: o que ele anexou.
  function prefixoHistorico(anexos){
    const its = (Array.isArray(anexos) ? anexos : []).map(deAnexo).filter(Boolean);
    return its.map(function(it){
      if(it.k === 'V') return '[O aluno anexou o Vídeo ' + it.n + (it.legenda ? ': ' + it.legenda : '') + (it.t != null ? ', parado em ' + fmt(it.t) : '') + '. Você leu a transcrição dele nesta pergunta.]\n';
      return it.k === 'Q'
        ? '[O aluno anexou o Quadro ' + it.n + (it.legenda ? ': ' + it.legenda : '') + '. Você leu o código dele nesta pergunta.]\n'
        : '[O aluno anexou a Figura ' + it.n + (it.legenda ? ': ' + it.legenda : '') + '. Você viu a imagem nesta pergunta.]\n';
    }).join('');
  }
  // Resposta do tutor: o que ele abriu (a lista de imagens da resposta, tipo "unidade").
  function notaAbertas(lista){
    return (Array.isArray(lista) ? lista : []).filter(function(g){ return g && g.tipo === 'unidade' && g.fig && Number(g.fig.n) > 0; }).map(function(g){
      const f = g.fig, leg = String(f.legenda || '');
      if(f.k === 'V') return '[Você leu a transcrição do Vídeo ' + f.n + ' da unidade' + (leg ? ': ' + leg : '') + '.]\n';
      return f.k === 'Q'
        ? '[Você leu o Quadro ' + f.n + ' da unidade' + (leg ? ': ' + leg : '') + '.]\n'
        : '[Você abriu a Figura ' + f.n + ' da unidade' + (leg ? ': ' + leg : '') + ' e viu a imagem antes de responder.]\n';
    }).join('');
  }
  const ehAnexoMidia = a => !!deAnexo(a);

  window.TutorMidia = { botao, botaoCabecalho, botaoGrande, pendenteHtml, msgEl, prefixoHistorico, notaAbertas, ehAnexoMidia, deAnexo, minutos, tocarEm, player, fmt, IC_VIDEO };
})();
