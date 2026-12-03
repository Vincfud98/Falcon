/* ═══════════════════════════════════════════════════════════════════════════════
   TRANSCRIÇÃO EMBAIXO DO VÍDEO (02/12/2026, tutor vê a unidade inteira, pacote 4;
   decisão do dono: "sim, grátis, depois dos 3")
   · A legenda que o Vimeo faz do áudio fica guardada com os minutos
     (conteudo.video_transcricoes, SQL 207; a equipe busca no painel, aba
     Transcrições). O app lê pela função conteudo.transcricao_do_bloco, que só
     devolve para quem pode ver o vídeo.
   · Embaixo do vídeo: a aba "Transcrição" (recolhida). Aberta: busca
     na fala do professor, os trechos com o minuto (clique leva o vídeo até ali),
     o trecho que está tocando aceso (Acompanhar o vídeo) e, em cada trecho, o
     símbolo do tutor para perguntar sobre ele.
   · Vídeo sem transcrição guardada: nada aparece.
   · Os trechos juntam as linhas da legenda em pedaços de ~25 a 50 s, terminando
     em fim de frase (a mesma conta do tutor-chat 5.9, para os minutos baterem).
   · 03/12 (pedido do dono: "a transcrição ir avançando junto do vídeo"):
     dentro do trecho aceso, a frase que o professor está falando agora fica
     acesa (cada linha da legenda, 3 a 5 s); clicar numa frase leva o vídeo até ela.
   · 04/12 (maquete v3 aprovada, "abas discretas"): sai o quadro grande, o link
     em itálico "Ler a transcrição" e o vídeo grudado no alto. Fica a aba fina
     "Transcrição · N min" embaixo do vídeo, sempre recolhida ao abrir a página;
     aberta, Acompanhar e Procurar na linha da aba e a lista curta rolando por
     dentro. Os comentários embaixo não mudam.
   Expõe window.VideoTranscricao = { html, montar, paragrafos }.
   ═══════════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const semAcento = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const fmt = s => (window.TutorMidia ? window.TutorMidia.fmt(s) : String(Math.floor(s / 60)) + ':' + String(Math.floor(s % 60)).padStart(2, '0'));
  const IC_SETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
  const IC_BUSCA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';

  // uma leitura por vídeo na sessão
  const _cache = new Map();
  function ler(id){
    if(!_cache.has(id)){
      const p = (window._sb ? window._sb.schema('conteudo').rpc('transcricao_do_bloco', { p_bloco: Number(id) }) : Promise.resolve({ data: null }))
        .then(function(r){ return (r && !r.error && r.data && Array.isArray(r.data.trechos) && r.data.trechos.length) ? r.data : null; })
        .catch(function(){ return null; });
      _cache.set(id, p);
    }
    return _cache.get(id);
  }

  // linhas da legenda [início, fim, texto] -> trechos { ini, fim, t }
  function paragrafos(tr){
    const out = [];
    let cur = null;
    (Array.isArray(tr) ? tr : []).forEach(function(x){
      if(!Array.isArray(x) || x.length < 3) return;
      const ini = Number(x[0]) || 0, fim = Number(x[1]) || ini, txt = String(x[2] || '').trim();
      if(!txt) return;
      if(!cur) cur = { ini: ini, fim: fim, t: txt, l: [[ini, txt]] };
      else { cur.t += ' ' + txt; cur.fim = fim; cur.l.push([ini, txt]); }
      const dur = cur.fim - cur.ini;
      if((dur >= 25 && /[.?!…]["”')]?$/.test(cur.t)) || dur >= 50){ out.push(cur); cur = null; }
    });
    if(cur) out.push(cur);
    return out;
  }

  function html(block, ctx){
    if(!ctx || !ctx.unitId || ctx.suppressActions || !block || !/^\d+$/.test(String(block.id))) return '';
    if(!/vimeo\.com/i.test(String(block.url || block.video_url || ''))) return '';
    return '<div class="vb-trans" data-vt-bloco="' + esc(block.id) + '" hidden></div>';
  }

  function montar(stageEl, block){
    const id = String(block && block.id || '').replace(/"/g, '');
    const box = stageEl && block ? stageEl.querySelector('.vb-trans[data-vt-bloco="' + id + '"]') : null;
    if(!box || box.__vt) return;
    box.__vt = true;
    ler(String(block.id)).then(function(d){
      if(!d || !box.isConnected) return;
      pintar(box, block, d);
    });
  }

  // a frase dentro do trecho: cada linha da legenda vira um pedaço clicável (data-vt-a = segundo em que começa)
  function frases(p, pal){
    return p.l.map(function(l){
      return '<span class="vb-trans-l" data-vt-a="' + l[0] + '">' + (pal && pal.length ? acender(l[1], pal) : esc(l[1])) + '</span>';
    }).join(' ');
  }

  // 04/12 (maquete v3, "abas discretas"): a aba fina embaixo do vídeo, SEMPRE recolhida quando a página abre (nada
  // guardado entre visitas). Aberta: Acompanhar e Procurar na linha da aba e a lista curta, rolando por dentro.
  function pintar(box, block, d){
    const ps = paragrafos(d.trechos);
    if(!ps.length) return;
    const min = d.duracao_seg ? Math.max(1, Math.round(d.duracao_seg / 60)) + ' min' : '';
    const comTutor = !!(window.TutorMidia && window.TutorIA && /\/u\/[^?\/]+/.test(String(location.hash || '')));
    const emb = typeof window._UBQ_LOGO_SVG === 'string' ? window._UBQ_LOGO_SVG : '';
    const idLista = 'vt-lista-' + esc(block.id);
    box.innerHTML =
      '<div class="vb-trans-abas">'
      +   '<button type="button" class="vb-trans-aba" aria-expanded="false" aria-controls="' + idLista + '">Transcrição' + (min ? ' <span>· ' + esc(min) + '</span>' : '') + IC_SETA + '</button>'
      +   '<span class="vb-trans-esp"></span>'
      +   '<span class="vb-trans-ctl" hidden>'
      +     '<label class="vb-trans-seguir" title="A lista anda junto com o vídeo"><input type="checkbox" checked><span class="vb-trans-trk" aria-hidden="true"></span>Acompanhar</label>'
      +     '<button type="button" class="vb-trans-icb" aria-pressed="false" aria-label="Procurar na transcrição" title="Procurar">' + IC_BUSCA + '</button>'
      +   '</span>'
      + '</div>'
      + '<div class="vb-trans-corpo" id="' + idLista + '" hidden>'
      +   '<div class="vb-trans-ferr" hidden>'
      +     '<label class="vb-trans-busca">' + IC_BUSCA + '<input type="search" placeholder="Procurar na fala do professor" aria-label="Procurar na transcrição"></label>'
      +     '<span class="vb-trans-n" aria-live="polite"></span>'
      +   '</div>'
      +   '<div class="vb-trans-lista" tabindex="0">'
      +     ps.map(function(p, i){
              return '<p class="vb-trans-p" data-vt-i="' + i + '">'
                + '<button type="button" class="vb-trans-t" data-vt-t="' + p.ini + '" aria-label="Levar o vídeo até ' + fmt(p.ini) + '">' + fmt(p.ini) + '</button>'
                + '<span class="vb-trans-x">' + frases(p) + '</span>'
                + (comTutor ? '<button type="button" class="vb-trans-tutor" data-vt-tutor="' + Math.floor(p.ini) + '" data-tip="Perguntar ao tutor sobre este trecho" aria-label="Perguntar ao tutor sobre este trecho">' + emb + '</button>' : '')
                + '</p>';
            }).join('')
      +   '</div>'
      +   '<p class="vb-trans-aviso">' + (d.origem === 'vimeo_enviada' ? 'Legenda enviada ao Vimeo.' : 'Feita automaticamente a partir do áudio: nomes e números podem sair com erro.') + '</p>'
      + '</div>';
    box.hidden = false;

    const sec = box.closest('.video-block');
    const aba = box.querySelector('.vb-trans-aba');
    const ctl = box.querySelector('.vb-trans-ctl');
    const corpo = box.querySelector('.vb-trans-corpo');
    const ferr = box.querySelector('.vb-trans-ferr');
    const procurar = box.querySelector('.vb-trans-icb');
    const lista = box.querySelector('.vb-trans-lista');
    const busca = box.querySelector('.vb-trans-busca input');
    const nEl = box.querySelector('.vb-trans-n');
    const seguir = box.querySelector('.vb-trans-seguir input');
    const pEls = Array.prototype.slice.call(lista.querySelectorAll('.vb-trans-p'));
    const textos = ps.map(function(p){ return semAcento(p.t); });
    let timer = null, agora = -1, mexeu = 0, falaEl = null;

    function player(){ return sec ? (window.TutorMidia ? window.TutorMidia.player(sec) : (window.VideoTempo ? window.VideoTempo.ligar(sec.querySelector('.vb-frame')) : null)) : null; }
    // o trecho e a frase que estão tocando; com "Acompanhar", a lista rola sozinha (só a lista, nunca a página)
    function passo(rolar){
      if(!box.isConnected){ clearInterval(timer); timer = null; return; }
      const pl = player(); const t = pl ? pl.tempo() : null;
      if(t == null) return;
      let i = -1;
      for(let k = 0; k < ps.length; k++){ if(ps[k].ini <= t + 0.3) i = k; else break; }
      let fala = null;
      if(i >= 0 && pEls[i]){
        const ls = pEls[i].querySelectorAll('.vb-trans-l');
        for(let k = 0; k < ls.length; k++){ if(Number(ls[k].getAttribute('data-vt-a')) <= t + 0.2) fala = ls[k]; else break; }
      }
      if(fala !== falaEl){
        if(falaEl) falaEl.classList.remove('is-fala');
        falaEl = fala;
        if(falaEl) falaEl.classList.add('is-fala');
      }
      if(i !== agora){
        if(agora >= 0 && pEls[agora]) pEls[agora].classList.remove('is-agora');
        agora = i;
        if(pEls[i]) pEls[i].classList.add('is-agora');
        else return;
      } else if(!rolar) return;
      const el = pEls[i];
      if(el && seguir.checked && Date.now() - mexeu > 4000 && !el.hidden){
        const alvo = el.offsetTop - lista.offsetTop - lista.clientHeight / 3;
        lista.scrollTo({ top: Math.max(0, alvo), behavior: rolar ? 'auto' : 'smooth' });
      }
    }
    function acompanhar(){
      if(timer){ clearInterval(timer); timer = null; }
      if(corpo.hidden) return;
      passo(true);
      timer = setInterval(function(){ passo(false); }, 400);
    }

    function abrirBusca(sim){
      ferr.hidden = !sim;
      procurar.setAttribute('aria-pressed', sim ? 'true' : 'false');
      if(sim){ try{ busca.focus(); }catch(_){ } }
      else if(busca.value){ busca.value = ''; filtrar(); }
    }
    function abrir(sim){
      corpo.hidden = !sim;
      ctl.hidden = !sim;
      aba.setAttribute('aria-expanded', sim ? 'true' : 'false');
      if(!sim) abrirBusca(false);
      acompanhar();
      // a lista inteira à vista, sem pular a página: só rola se ela abriu abaixo da tela
      if(sim){ try{ box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }catch(_){ } }
    }
    aba.addEventListener('click', function(){ abrir(corpo.hidden); });
    procurar.addEventListener('click', function(){ abrirBusca(ferr.hidden); });
    seguir.addEventListener('change', function(){ if(seguir.checked){ mexeu = 0; passo(true); } });
    lista.addEventListener('wheel', function(){ mexeu = Date.now(); }, { passive: true });
    lista.addEventListener('touchmove', function(){ mexeu = Date.now(); }, { passive: true });

    // busca: mostra só os trechos com todas as palavras (sem acento, sem maiúscula) e acende as palavras
    function filtrar(){
      const q = semAcento(busca.value).trim();
      const pal = q.split(/\s+/).filter(function(w){ return w.length >= 2; });
      let n = 0;
      pEls.forEach(function(el, i){
        const x = el.querySelector('.vb-trans-x');
        const ok = !pal.length || pal.every(function(w){ return textos[i].indexOf(w) >= 0; });
        el.hidden = !ok;
        if(ok) n++;
        x.innerHTML = frases(ps[i], ok ? pal : null);
      });
      nEl.textContent = pal.length ? (n === 1 ? '1 trecho' : n + ' trechos') : '';
      falaEl = null;   // a lista foi redesenhada: a frase acesa volta no próximo passo
      mexeu = pal.length ? Date.now() + 600000 : 0;   // buscando: a lista não corre sozinha
      if(!pal.length) passo(true);
    }
    let tBusca = null;
    busca.addEventListener('input', function(){ clearTimeout(tBusca); tBusca = setTimeout(filtrar, 180); });
    busca.addEventListener('keydown', function(e){ if(e.key === 'Escape'){ e.preventDefault(); abrirBusca(false); try{ procurar.focus(); }catch(_){ } } });

    lista.addEventListener('click', function(e){
      const tb = e.target.closest('[data-vt-t]');
      if(tb){
        const t = Number(tb.getAttribute('data-vt-t')) || 0;   // o segundo exato (com décimo), para cair dentro do trecho
        if(window.TutorMidia) window.TutorMidia.tocarEm(sec, t);
        else { const pl = player(); if(pl) pl.ir(t); }
        return;
      }
      // clicar numa frase leva o vídeo até ela (se o aluno não estiver selecionando o texto para copiar)
      const fr = e.target.closest('.vb-trans-l');
      if(fr){
        const sel = window.getSelection ? window.getSelection() : null;
        if(sel && !sel.isCollapsed) return;
        const t = Number(fr.getAttribute('data-vt-a')) || 0;   // o segundo exato da frase (arredondar para baixo caía na anterior)
        if(window.TutorMidia) window.TutorMidia.tocarEm(sec, t);
        else { const pl = player(); if(pl) pl.ir(t); }
        return;
      }
      const tt = e.target.closest('[data-vt-tutor]');
      if(tt && window.TutorIA && typeof window.TutorIA.perguntarMidia === 'function'){
        window.TutorIA.perguntarMidia({ k: 'V', b: Number(block.id), i: null, t: Number(tt.getAttribute('data-vt-tutor')) || 0 });
      }
    });
  }

  // as palavras da busca acesas no trecho (a comparação é sem acento; o texto mostrado fica como está)
  function acender(txt, pal){
    const base = semAcento(txt);
    const marca = new Array(txt.length).fill(false);
    pal.forEach(function(w){
      let i = base.indexOf(w);
      while(i >= 0){ for(let k = i; k < i + w.length && k < marca.length; k++) marca[k] = true; i = base.indexOf(w, i + w.length); }
    });
    let out = '', dentro = false;
    for(let k = 0; k < txt.length; k++){
      if(marca[k] && !dentro){ out += '<mark>'; dentro = true; }
      if(!marca[k] && dentro){ out += '</mark>'; dentro = false; }
      out += esc(txt[k]);
    }
    return out + (dentro ? '</mark>' : '');
  }

  window.VideoTranscricao = { html: html, montar: montar, paragrafos: paragrafos };
})();
