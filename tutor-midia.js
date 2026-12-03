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
   · Na resposta, "Abri a Figura N da unidade" marca o ponto em que o tutor a
     abriu (tutor-imagens.js, tipo "unidade").
   Aqui: o botão, o clique e os chips da figura anexada. Expõe window.TutorMidia.
   ═══════════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const emb = () => (typeof window._UBQ_LOGO_SVG === 'string' ? window._UBQ_LOGO_SVG : '');   // o símbolo do tutor (index.html)
  const ROT = { F: 'Perguntar ao tutor sobre esta imagem', Q: 'Perguntar ao tutor sobre este quadro' };

  // ref: { k: 'F' (imagem) | 'Q' (quadro), b: id do bloco no banco, i: foto da galeria (ou nada) }
  function refValida(ref){
    if(!ref) return null;
    const b = Number(ref.b);
    if(!Number.isInteger(b) || b < 1) return null;
    const i = (ref.i === null || ref.i === undefined || ref.i === '') ? null : Number(ref.i);
    if(i !== null && (!Number.isInteger(i) || i < 0)) return null;
    return { k: ref.k === 'Q' ? 'Q' : 'F', b, i };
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
  // no cabeçalho do quadro (ao lado de Expandir): no Corrido fica só o símbolo, com a dica
  function botaoCabecalho(ref){
    const r = refValida(ref); if(!r || !naUnidade()) return '';
    return '<button type="button" class="icon-btn block-action-btn tm-ask-cab"' + attrs(r) + ' data-tip="' + ROT[r.k] + '">' + emb() + '<span>Perguntar ao tutor</span></button>';
  }
  // na imagem ampliada e no quadro em tela cheia
  function botaoGrande(ref){
    const r = refValida(ref); if(!r || !naUnidade()) return '';
    return '<button type="button" class="tm-ask-grande"' + attrs(r) + '>' + emb() + '<span>' + ROT[r.k] + '</span></button>';
  }

  // O clique vem antes do da imagem (fase de captura): não amplia; fecha a janela ampliada e abre o tutor.
  document.addEventListener('click', function(e){
    const btn = e.target && e.target.closest ? e.target.closest('[data-tm-ask]') : null;
    if(!btn) return;
    e.preventDefault(); e.stopPropagation();
    const r = refValida({ k: btn.getAttribute('data-tm-k'), b: btn.getAttribute('data-tm-b'), i: btn.hasAttribute('data-tm-i') ? btn.getAttribute('data-tm-i') : null });
    if(!r) return;
    try{ if(btn.closest('.gallery-detail') && window.GalleryDetail) window.GalleryDetail.close(); }catch(_){ }
    try{ if(btn.closest('.src-lightbox') && window.SourceModals) window.SourceModals.close(); }catch(_){ }
    // quadro em tela cheia: volta ao tamanho normal para o tutor aparecer ao lado
    const art = btn.closest('.artefact-block.is-expandido');
    if(art){ const x = art.querySelector('.artefact-barra-x'); if(x) x.click(); }
    if(window.TutorIA && typeof window.TutorIA.perguntarMidia === 'function') window.TutorIA.perguntarMidia(r);
  }, true);

  const nomeDe = it => (it.k === 'Q' ? 'Quadro ' : 'Figura ') + it.n + ' da unidade';
  // caixa de pergunta: a figura anexada, com o X para tirar
  function pendenteHtml(it){
    if(!it) return '';
    return (it.k === 'F' && it.url ? '<span class="tm-pend-mini"><img src="' + esc(it.url) + '" alt="" decoding="async" referrerpolicy="no-referrer"></span>' : '')
      + '<span class="tutor-trecho-l">' + esc(nomeDe(it)) + '</span>'
      + '<span class="tutor-trecho-t">' + esc(it.legenda || (it.k === 'Q' ? 'Quadro sem título' : 'Sem legenda')) + '</span>'
      + '<button type="button" class="tutor-trecho-x" aria-label="Tirar da pergunta" data-tip="Tirar da pergunta">&#10005;</button>';
  }
  // bolha do aluno (ao vivo e no histórico): a figura que foi junto. a = { tipo: 'figura'|'quadro', n, legenda|nome, url }
  function deAnexo(a){
    if(!a || (a.tipo !== 'figura' && a.tipo !== 'quadro') || !(Number(a.n) > 0)) return null;
    return { k: a.tipo === 'quadro' ? 'Q' : 'F', n: Number(a.n), legenda: String(a.legenda || a.nome || ''), url: a.tipo === 'figura' ? String(a.url || '') : '' };
  }
  function msgEl(anexos){
    const its = (Array.isArray(anexos) ? anexos : []).map(deAnexo).filter(Boolean);
    if(!its.length) return null;
    const frag = document.createDocumentFragment();
    its.forEach(function(it){
      const d = document.createElement('div');
      d.className = 'tutor-q-trecho tm-q';
      d.innerHTML = (it.k === 'F' && it.url ? '<button type="button" class="tm-q-mini" data-lightbox data-lightbox-src="' + esc(it.url) + '" data-lightbox-cap="' + esc('Figura ' + it.n + (it.legenda ? ' · ' + it.legenda : '')) + '" aria-label="Ampliar"><img src="' + esc(it.url) + '" alt="" decoding="async" referrerpolicy="no-referrer"></button>' : '')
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
      return it.k === 'Q'
        ? '[O aluno anexou o Quadro ' + it.n + (it.legenda ? ': ' + it.legenda : '') + '. Você leu o código dele nesta pergunta.]\n'
        : '[O aluno anexou a Figura ' + it.n + (it.legenda ? ': ' + it.legenda : '') + '. Você viu a imagem nesta pergunta.]\n';
    }).join('');
  }
  // Resposta do tutor: o que ele abriu (a lista de imagens da resposta, tipo "unidade").
  function notaAbertas(lista){
    return (Array.isArray(lista) ? lista : []).filter(function(g){ return g && g.tipo === 'unidade' && g.fig && Number(g.fig.n) > 0; }).map(function(g){
      const f = g.fig, leg = String(f.legenda || '');
      return f.k === 'Q'
        ? '[Você leu o Quadro ' + f.n + ' da unidade' + (leg ? ': ' + leg : '') + '.]\n'
        : '[Você abriu a Figura ' + f.n + ' da unidade' + (leg ? ': ' + leg : '') + ' e viu a imagem antes de responder.]\n';
    }).join('');
  }
  const ehAnexoMidia = a => !!deAnexo(a);

  window.TutorMidia = { botao, botaoCabecalho, botaoGrande, pendenteHtml, msgEl, prefixoHistorico, notaAbertas, ehAnexoMidia, deAnexo };
})();
