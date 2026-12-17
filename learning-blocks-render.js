/* ════════════════════════════════════════════════════════════════════
   UBIQUE LEARNING BLOCKS — STUDENT-SIDE RENDERERS
   Compartilhado entre index.html (visualização do aluno) e admin.html
   (pré-visualização ao vivo no Editor de Unidade).

   Exporta `window.LearningBlocks` com:
     - render(block)              → HTML do card completo
     - renderBody(block)          → HTML apenas do corpo (sem header/card)
     - label                      → mapa { type: rótulo PT-BR }
     - parseList(raw)             → coage para Array (aceita string JSON ou array)
     - embedVideo(url)            → HTML para player de vídeo (YT/Vimeo/file)
     - renderSlideCarousel(items, blockId, slideRender) → carrossel

   Estilo visual: SOMENTE classes do `ubique-saas-components.html`
   (`sec`, `card`, `card-label`, `card-title`, `card-body`, `s-label`,
   `s-body`, `s-subtitle`, `btn`, `btn-ghost`, `btn-sm`, `field`,
   `field-input`, `cards-grid`, `sub-h`, `sub-h-text`, `sub-h-rule`)
   + tokens via `style="..."` (`var(--accent)`, `var(--bg-elev)`, etc).

   O handler de clique do carrossel é instalado UMA ÚNICA VEZ na carga.
   ════════════════════════════════════════════════════════════════════ */
(function(global){
  'use strict';

  /* ─────────── helpers de escape (independentes de Util) ─────────── */
  function escHtml(s){
    return String(s==null?'':s)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;');
  }
  function attrHtml(s){ return escHtml(s); }

  /* ─────────── mapa de rótulos PT-BR por tipo ─────────── */
  const LearningBlockTypeLabel = {
    text:'Leitura', video:'Vídeo', quiz:'Quiz', essay:'Discursiva',
    discussion:'Discussão', keypoints:'Pontos-chave', flashcards:'Flashcards',
    references:'Obras & fontes', integrated:'Conteúdo integrado',
    biography:'Biografias', citations:'Citações', timeline:'Linha do tempo',
    tables:'Tabelas', glossary:'Glossário', gallery:'Galeria',
    quote:'Citação', image:'Imagem', statistics:'Estatísticas',
    artefact:'Artefato', lang_exercise:'Atividade de idioma'
  };
  // Bloco de texto na variante gramática (explicação de gramática das matérias de
  // idioma). No admin a variante mora em content; no aluno, o bloco já vem com o
  // content espalhado no nível de cima.
  function ehGramatica(block){
    if(!block || block.type !== 'text') return false;
    const v = (block.content && block.content.variante != null) ? block.content.variante : block.variante;
    return v === 'gramatica';
  }
  function rotuloDoBloco(block){
    if(ehGramatica(block)) return 'Gramática';
    return LearningBlockTypeLabel[block.type] || block.type;
  }

  /* ─────────── parsers / utilitários ─────────── */
  function _lbParseList(raw){
    if(Array.isArray(raw)) return raw;
    if(typeof raw === 'string'){
      try{ const v = JSON.parse(raw); return Array.isArray(v) ? v : []; }catch(_){ return []; }
    }
    return [];
  }

  // ─────────────────────────────────────────────────────────────────────
  // Y3 — Parser de "origem" de questão (LB Questões Objetivas)
  //
  // Aceita variantes do código:
  //   [#15-2/2023]   → grupo 15, posição 2 (na frota), ano 2023
  //   #15-2/2023     → idem, sem colchetes
  //   [#150/2025]    → questão 150 do ano 2025 (sem agrupamento)
  //   #150/2025      → idem
  //   [cacd:#15-2/2023] → idem com prefixo de concurso (default: CACD)
  //   [ubique:#1/2025]  → questão Ubique (sem tag "CACD …")
  //
  // Retorna { exam, year, group, position, raw, hasGroup } ou null se não bater.
  //   exam     — 'CACD' por padrão; pode vir minúsculo no prefixo (ubique, pf, etc.)
  //   year     — number (ex.: 2023)
  //   group    — number | null  (15 se tinha "15-", null se não tinha)
  //   position — number  (posição da questão na sequência)
  //   raw      — string original (preservada pra reprovação)
  //   hasGroup — boolean conveniência
  //
  // NÃO LANÇA erro — retorna null pra qualquer entrada inválida.
  // ─────────────────────────────────────────────────────────────────────
  // ── Normalizador do código de origem ───────────────────────────────────
  // Forma canônica: "[#G-N/AAAA]" (item N do grupo G), "[#N/AAAA]" (questão
  // avulsa ou item de grupo-faixa), "[#A-B/AAAA]" (grupo-faixa), com prefixo
  // opcional de concurso "[oab:#3-1/2019]" (CACD não leva prefixo).
  // Aceita as variações que apareceram no banco e nos JSONs:
  //   separador grupo–item: "-" "." "•" "·" "–" "—" "_"     ([#9.4/2005], [#9•4|2005])
  //   separador do ano:     "/" "|" "\"                       ([#9-4|2005])
  //   colchetes, "#" e espaços opcionais; zeros à esquerda somem ("#09" → "#9").
  // O que não tem esse formato volta INTACTO (aparado) — nunca se perde dado;
  // quem chama decide o que fazer com o não reconhecido.
  function _lbNormalizeOrigin(raw){
    if(raw == null) return '';
    const s = String(raw).trim();
    if(!s) return '';
    const m = s.match(/^\[?\s*(?:([A-Za-z]+)\s*:\s*)?#?\s*(\d+)(?:\s*[-.\u2022\u00b7\u2013\u2014_]\s*(\d+))?\s*[\/|\\]\s*(\d{4})\s*\]?$/);
    if(!m) return s;
    const exam = m[1] ? m[1].toLowerCase() : '';
    return '[' + (exam && exam !== 'cacd' ? exam + ':' : '') + '#' + parseInt(m[2], 10) + (m[3] ? '-' + parseInt(m[3], 10) : '') + '/' + m[4] + ']';
  }
  function _lbParseQuestionOrigin(input){
    if(input == null) return null;
    const s = _lbNormalizeOrigin(input);   // variações antigas (#9.4, |2005) entram como canônicas
    if(!s) return null;
    // Regex: [exam:]?#?G?-N/YYYY com colchetes opcionais
    //  Grupos:
    //   1 = prefixo de concurso (opcional)
    //   2 = número do grupo (opcional)
    //   3 = número da questão
    //   4 = ano (4 dígitos)
    const m = s.match(/^\s*\[?\s*(?:([A-Za-z]+)\s*:\s*)?#?\s*(?:(\d+)\s*-\s*)?(\d+)\s*\/\s*(\d{4})\s*\]?\s*$/);
    if(!m) return null;
    const rawExam = m[1] ? String(m[1]) : '';
    const exam = rawExam ? rawExam.toUpperCase() : 'CACD';
    const group = m[2] ? parseInt(m[2], 10) : null;
    const position = parseInt(m[3], 10);
    const year = parseInt(m[4], 10);
    if(isNaN(position) || isNaN(year)) return null;
    return {
      exam: exam,
      year: year,
      group: group,
      position: position,
      raw: s,
      hasGroup: group != null
    };
  }

  // Gera a tag automática a partir do origin parseado.
  //   { exam:'CACD', year:2023 } → 'CACD 2023'
  //   { exam:'UBIQUE', year:2025 } → 'Ubique'
  //   null / sem year → null (sem tag automática)
  function _lbOriginToTag(parsed){
    if(!parsed || !parsed.exam) return null;
    if(parsed.exam === 'UBIQUE') return 'Ubique';
    if(!parsed.year) return parsed.exam;
    return parsed.exam + ' ' + parsed.year;
  }

  // Deriva o "origin do grupo" a partir do origin de uma questão.
  //   '#15-2/2023' → '#15/2023'  (mesmo grupo, sem a posição)
  //   '#150/2025'  → null         (questão avulsa — não tem grupo)
  // Útil pra auto-agrupar na importação JSON: questões com mesmo
  // groupOrigin caem no mesmo grupo.
  function _lbDeriveGroupOrigin(parsed){
    if(!parsed || !parsed.hasGroup) return null;
    const examPrefix = (parsed.exam && parsed.exam !== 'CACD')
      ? (parsed.exam.toLowerCase() + ':')
      : '';
    return '[' + examPrefix + '#' + parsed.group + '/' + parsed.year + ']';
  }

  // ─────────────────────────────────────────────────────────────────────
  // Y3 — Banco de Questões (Fase G): id canônico
  //
  // Cada questão tem um ID único no banco (UbiqueStore.questions). Esse
  // id é determinístico a partir do origin (pra questões de provas
  // anteriores) ou aleatório (pra Ubique).
  //
  //   '[#14-1/2014]'      → 'cacd-14-1-2014'
  //   '[#150/2025]'       → 'cacd-150-2025'
  //   '[pf:#10-3/2024]'   → 'pf-10-3-2024'
  //   '[ubique:#1/2025]'  → 'ubique-1-2025'
  //   ubique sem origin   → 'ubique-<rand 8 chars>'
  //
  // Função pura — não toca no store, só calcula a string.
  // ─────────────────────────────────────────────────────────────────────
  function _lbQuestionBankIdFromOrigin(origin){
    if(!origin) return null;
    const parsed = _lbParseQuestionOrigin(origin);
    if(!parsed) return null;
    const exam = (parsed.exam || 'CACD').toLowerCase();
    const groupPart = parsed.hasGroup ? (parsed.group + '-') : '';
    return exam + '-' + groupPart + parsed.position + '-' + parsed.year;
  }

  // Gera id aleatório pra questão Ubique sem origin manual
  function _lbGenerateUbiqueQuestionId(){
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let s = '';
    for(let i = 0; i < 10; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return 'ubique-' + s;
  }

  // ─────────────────────────────────────────────────────────────────────
  // Y3 Fase E — Sanitização HTML rica (DOM-based, com whitelist explícita)
  //
  // Pra textareas das questões objetivas / discursivas (texto de referência,
  // enunciado, gabarito comentado, alternativas) e para qualquer outro
  // conteúdo de origem editorial. Aceita formatação rica:
  //   - INLINE: b, strong, i, em, u, s, code, kbd, sub, sup, small, mark, abbr,
  //             q, br, span, a (com href validado)
  //   - BLOCO:  p, div, section, article, ul, ol, li, dl, dt, dd, blockquote,
  //             pre, h1-h6, hr, figure, figcaption, table+filhos, time
  //   - MÍDIA:  img (com src validado, aceita data:image/...)
  //
  // BLOQUEIA: script, style, iframe, object, embed, link, meta, base, form,
  // input, button, select, textarea — tudo que pode injetar JS ou capturar
  // dados. Event handlers (onclick/onerror/...) são removidos.
  // Protocolos perigosos (javascript:, vbscript:, data: exceto data:image/
  // em <img src>) são neutralizados.
  // Links externos ganham rel="noopener nofollow" e target="_blank" auto.
  //
  // Implementação via DOMParser → walker recursivo → reserializa innerHTML.
  // Muito mais robusta que regex (não dá pra escapar com tricks tipo
  // <scr<script>ipt> ou inline events com whitespace creative).
  //
  // Fallback Node/SSR: se DOMParser não existir, faz regex bruto como antes.
  // ─────────────────────────────────────────────────────────────────────

  // Tags permitidas (lowercase)
  const _LB_SAN_TAGS = (function(){
    const list = [
      // inline
      'b','strong','i','em','u','s','strike','del','ins',
      'code','kbd','samp','var','sub','sup','small','mark','abbr','q','cite',
      'br','span','a','time',
      // bloco
      'p','div','section','article','header','footer','aside','main',
      'ul','ol','li','dl','dt','dd',
      'blockquote','pre',
      'h1','h2','h3','h4','h5','h6',
      'hr',
      'figure','figcaption',
      // mídia
      'img',
      // tabela
      'table','thead','tbody','tfoot','tr','td','th','caption','colgroup','col'
    ];
    const s = {};
    for(let i = 0; i < list.length; i++) s[list[i]] = true;
    return s;
  })();

  // Atributos permitidos globalmente (qualquer tag)
  const _LB_SAN_GLOBAL_ATTRS = (function(){
    const list = ['class','title','lang','dir','id','data-id'];
    const s = {};
    for(let i = 0; i < list.length; i++) s[list[i]] = true;
    return s;
  })();

  // Atributos permitidos por tag específica
  const _LB_SAN_TAG_ATTRS = {
    'a':       ['href','target','rel','name'],
    'img':     ['src','alt','width','height','loading','referrerpolicy'],
    'td':      ['colspan','rowspan','align','valign','headers'],
    'th':      ['colspan','rowspan','align','valign','scope','headers'],
    'tr':      ['align','valign'],
    'col':     ['span','align','width'],
    'colgroup':['span','align','width'],
    'table':   ['border','cellpadding','cellspacing','summary'],
    'time':    ['datetime'],
    'abbr':    ['title'],
    'ol':      ['start','reversed','type'],
    'q':       ['cite'],
    'blockquote': ['cite']
  };

  // Valida URL — retorna a URL limpa ou null
  function _lbSanUrl(raw, allowDataImage){
    if(raw == null) return null;
    const u = String(raw).trim();
    if(!u) return null;
    // Anchor interno
    if(/^#/.test(u)) return u;
    // Relativos (path/?query)
    if(/^\/[^/]/.test(u) || /^\.{1,2}\//.test(u)) return u;
    // Protocolos seguros
    if(/^(https?:|mailto:|tel:|ftp:)/i.test(u)) return u;
    // data:image/ — só permitido em <img src>
    if(allowDataImage && /^data:image\/(png|jpe?g|gif|webp|svg\+xml|bmp);/i.test(u)) return u;
    return null;
  }

  // Walker recursivo. Recebe um Element, devolve a string HTML sanitizada.
  function _lbSanWalk(el, doc){
    const children = Array.from(el.childNodes);
    children.forEach(function(child){
      if(child.nodeType === 3){ /* text node */ return; }
      if(child.nodeType !== 1){ /* comment / CDATA — remove */ child.remove(); return; }

      const tag = child.tagName.toLowerCase();
      if(!_LB_SAN_TAGS[tag]){
        // Tag não permitida — substitui pelo conteúdo de texto (preserva textos
        // legítimos quando admin colou algo com tag estranha por engano)
        const txt = doc.createTextNode(child.textContent || '');
        el.replaceChild(txt, child);
        return;
      }

      // Limpa atributos não permitidos
      const attrs = Array.from(child.attributes);
      attrs.forEach(function(attr){
        const name = attr.name.toLowerCase();
        // Event handlers — sempre fora
        if(name.indexOf('on') === 0){ child.removeAttribute(attr.name); return; }
        // 'style' — bloqueado (pode conter url(javascript:…))
        if(name === 'style'){ child.removeAttribute(attr.name); return; }
        const isAllowed = _LB_SAN_GLOBAL_ATTRS[name]
                       || (_LB_SAN_TAG_ATTRS[tag] && _LB_SAN_TAG_ATTRS[tag].indexOf(name) >= 0);
        if(!isAllowed){ child.removeAttribute(attr.name); return; }
        // Sanitiza href e src
        if(name === 'href' || name === 'src'){
          const allowData = (tag === 'img' && name === 'src');
          const clean = _lbSanUrl(attr.value, allowData);
          if(clean == null) child.removeAttribute(attr.name);
          else child.setAttribute(name, clean);
        }
      });

      // <a> externo → adiciona target="_blank" rel="noopener nofollow"
      if(tag === 'a' && child.hasAttribute('href')){
        const href = child.getAttribute('href');
        if(/^https?:/i.test(href)){
          if(!child.hasAttribute('target')) child.setAttribute('target', '_blank');
          child.setAttribute('rel', 'noopener nofollow');
        }
      }
      // <img> sem alt → adiciona alt vazio (boa prática)
      if(tag === 'img' && !child.hasAttribute('alt')){
        child.setAttribute('alt', '');
      }

      // Recurse
      _lbSanWalk(child, doc);
    });
  }

  // ── Tag aberta que "vaza" ──────────────────────────────────────────────
  // Cada parágrafo do bloco de texto é um campo separado, mas na hora de
  // pintar eles são COLADOS numa string só. O parser do navegador, ao achar
  // um <b> (ou <strong>, <i>…) sem fechamento num parágrafo, REABRE essa tag
  // em todos os elementos seguintes (regra dos "active formatting elements"
  // do HTML) — o negrito de um parágrafo vazava pra todos os outros, e a tag
  // culpada não aparecia em lugar nenhum dos parágrafos afetados.
  // Solução na raiz: cada trecho é interpretado ISOLADO (template) antes de
  // ser concatenado — a tag aberta fecha dentro do próprio parágrafo, e um
  // fechamento sobrando (</b> sem abertura) é descartado. Sem DOM (Node/SSR)
  // devolve o texto intacto.
  function _lbBalanceHTML(html){
    const s = (html == null) ? '' : String(html);
    if(!s || s.indexOf('<') === -1) return s;
    if(typeof document === 'undefined' || !document.createElement) return s;
    try{
      const tpl = document.createElement('template');
      tpl.innerHTML = s;
      return tpl.innerHTML;
    }catch(_e){ return s; }
  }
  // Aviso pro editor: quais tags inline ficaram sem par neste trecho.
  // Devolve [] quando está tudo fechado. Conta abertura × fechamento por tag
  // (b, strong, i, em, u, s, mark, span, a, sub, sup, code, small).
  const _LB_INLINE_PAR = ['b','strong','i','em','u','s','mark','span','a','sub','sup','code','small'];
  function _lbUnbalancedTags(html){
    const s = (html == null) ? '' : String(html);
    if(!s || s.indexOf('<') === -1) return [];
    const out = [];
    _LB_INLINE_PAR.forEach(function(tag){
      const abre = (s.match(new RegExp('<' + tag + '(?=[\\s>/])', 'gi')) || []).length
        - (s.match(new RegExp('<' + tag + '(?=[\\s/>])[^>]*/>', 'gi')) || []).length;   // auto-fechada (<b/>) não conta; <br/> não é <b>
      const fecha = (s.match(new RegExp('</' + tag + '\\s*>', 'gi')) || []).length;
      if(abre !== fecha) out.push({ tag: tag, abre: abre, fecha: fecha });
    });
    return out;
  }

  // Sanitizador rich (com fallback regex pra SSR)
  function _lbSanitizeRichHTML(html){
    if(!html) return '';
    const s = String(html);
    if(typeof DOMParser === 'undefined'){
      // Fallback regex (SSR/Node) — menos seguro mas funcional
      let r = s;
      r = r.replace(/<\s*(script|style|iframe|object|embed|form|input|button|select|textarea|link|meta|base)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
      r = r.replace(/<\s*(script|style|iframe|object|embed|form|input|button|select|textarea|link|meta|base)[^>]*\/?>/gi, '');
      r = r.replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, '');
      r = r.replace(/\son[a-z]+\s*=\s*'[^']*'/gi, '');
      r = r.replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '');
      r = r.replace(/\sstyle\s*=\s*"[^"]*"/gi, '');
      r = r.replace(/\sstyle\s*=\s*'[^']*'/gi, '');
      r = r.replace(/(href|src)\s*=\s*"javascript:[^"]*"/gi, '$1="#"');
      r = r.replace(/(href|src)\s*=\s*'javascript:[^']*'/gi, "$1='#'");
      r = r.replace(/(href|src)\s*=\s*"data:(?!image\/)[^"]*"/gi, '$1="#"');
      r = r.replace(/(href|src)\s*=\s*'data:(?!image\/)[^']*'/gi, "$1='#'");
      return r;
    }
    try{
      const doc = new DOMParser().parseFromString('<div id="lb-san-root">' + s + '</div>', 'text/html');
      const root = doc.getElementById('lb-san-root');
      if(!root) return '';
      _lbSanWalk(root, doc);
      return root.innerHTML;
    }catch(_e){
      return '';
    }
  }

  // Variante INLINE (mais restrita) — pra tooltips e cartões de fragmento.
  // Whitelist: só tags inline (não-bloco), sem img/table.
  const _LB_SAN_INLINE_TAGS = {
    'b':1,'strong':1,'i':1,'em':1,'u':1,'s':1,'code':1,'kbd':1,'sub':1,'sup':1,
    'small':1,'mark':1,'abbr':1,'q':1,'cite':1,'br':1,'span':1,'a':1,'time':1,'samp':1,'var':1
  };
  function _lbSanitizeInlineHTML(html){
    if(!html) return '';
    if(typeof DOMParser === 'undefined') return _lbSanitizeRichHTML(html);
    const s = String(html);
    try{
      const doc = new DOMParser().parseFromString('<div id="lb-san-root">' + s + '</div>', 'text/html');
      const root = doc.getElementById('lb-san-root');
      if(!root) return '';
      // Walker idêntico mas com tags whitelist menor
      (function walkInline(el){
        const children = Array.from(el.childNodes);
        children.forEach(function(child){
          if(child.nodeType === 3) return;
          if(child.nodeType !== 1){ child.remove(); return; }
          const tag = child.tagName.toLowerCase();
          if(!_LB_SAN_INLINE_TAGS[tag]){
            const txt = doc.createTextNode(child.textContent || '');
            el.replaceChild(txt, child);
            return;
          }
          // Reaproveita atributos do walker rich (mesmas regras)
          const attrs = Array.from(child.attributes);
          attrs.forEach(function(attr){
            const name = attr.name.toLowerCase();
            if(name.indexOf('on') === 0){ child.removeAttribute(attr.name); return; }
            if(name === 'style'){ child.removeAttribute(attr.name); return; }
            const isAllowed = _LB_SAN_GLOBAL_ATTRS[name]
                           || (_LB_SAN_TAG_ATTRS[tag] && _LB_SAN_TAG_ATTRS[tag].indexOf(name) >= 0);
            if(!isAllowed){ child.removeAttribute(attr.name); return; }
            if(name === 'href' || name === 'src'){
              const clean = _lbSanUrl(attr.value, false);
              if(clean == null) child.removeAttribute(attr.name);
              else child.setAttribute(name, clean);
            }
          });
          if(tag === 'a' && child.hasAttribute('href')){
            const href = child.getAttribute('href');
            if(/^https?:/i.test(href)){
              if(!child.hasAttribute('target')) child.setAttribute('target', '_blank');
              child.setAttribute('rel', 'noopener nofollow');
            }
          }
          walkInline(child);
        });
      })(root);
      return root.innerHTML;
    }catch(_e){
      return '';
    }
  }

  // Detecta o tipo de fonte de vídeo a partir de uma string que pode ser:
  // - HTML <iframe …> cru (cole&cola)
  // - URL do YouTube (watch, youtu.be, embed, shorts)
  // - URL do Vimeo
  // - URL do Google Drive (file/d/ID/view ou similar)
  // - URL do Loom
  // - URL direta de MP4/WebM/Ogg
  // - Qualquer outro link http(s) → tenta usar como iframe
  // Retorna { kind, embed? , url?, html? } ou null se vazio.
  function _lbDetectVideo(input){
    if(!input) return null;
    const s = String(input).trim();
    if(!s) return null;

    // 1) <iframe> cru → extrai o src (ou usa o HTML inteiro como fallback)
    if(/<iframe[\s\S]*<\/iframe>/i.test(s) || /^<iframe[\s\S]*\/?>$/i.test(s)){
      const m = s.match(/src=["']([^"']+)["']/i);
      if(m) return { kind:'iframe', embed: m[1] };
      return { kind:'iframe-raw', html: s };
    }

    // 2) YouTube
    const ytPatterns = [
      /youtube\.com\/watch\?(?:[^"'\s&]*&)*v=([\w-]{6,})/,
      /youtu\.be\/([\w-]{6,})/,
      /youtube\.com\/embed\/([\w-]{6,})/,
      /youtube\.com\/shorts\/([\w-]{6,})/,
      /youtube-nocookie\.com\/embed\/([\w-]{6,})/
    ];
    for(let i = 0; i < ytPatterns.length; i++){
      const m = s.match(ytPatterns[i]);
      if(m) return { kind:'youtube', embed: 'https://www.youtube.com/embed/' + m[1] };
    }

    // 3) Vimeo
    const vm = s.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if(vm) return { kind:'vimeo', embed: 'https://player.vimeo.com/video/' + vm[1] };

    // 4) Google Drive — preview embedável
    const gd = s.match(/drive\.google\.com\/file\/d\/([^/?#]+)/);
    if(gd) return { kind:'gdrive', embed: 'https://drive.google.com/file/d/' + gd[1] + '/preview' };

    // 5) Loom
    const lm = s.match(/loom\.com\/(?:share|embed)\/([^?/#]+)/);
    if(lm) return { kind:'loom', embed: 'https://www.loom.com/embed/' + lm[1] };

    // 6) MP4/WebM/Ogg direto
    if(/\.(mp4|webm|ogv|ogg|m4v|mov)(\?.*)?$/i.test(s)){
      return { kind:'video', url: s };
    }

    // 7) URL genérica — tenta usar como iframe direto
    if(/^https?:\/\//i.test(s)){
      return { kind:'iframe', embed: s };
    }

    return null;
  }

  // Renderiza o player a partir do detect (ou fallback "Sem vídeo")
  function _lbEmbedVideo(input){
    const info = _lbDetectVideo(input);
    if(!info){
      return '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--text-mute);font-family:var(--mono);font-size:.8rem">Sem vídeo</div>';
    }
    if(info.kind === 'video'){
      return '<video controls preload="metadata" playsinline src="' + attrHtml(info.url) + '" style="width:100%;height:100%;background:#000"></video>';
    }
    if(info.kind === 'iframe-raw'){
      return info.html;
    }
    const allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media; accelerometer; gyroscope';
    return '<iframe src="' + attrHtml(info.embed) + '" style="width:100%;height:100%;border:0" allow="' + allow + '" allowfullscreen loading="lazy"></iframe>';
  }

  // ─────────── Google Drive: link público → URL utilizável ───────────
  // Extrai o ID de um link do Drive nos formatos:
  //   …/file/d/ID/…  ·  …?id=ID  ·  …/open?id=ID  ·  …/d/ID
  function _lbDriveId(input){
    if(!input) return null;
    const s = String(input).trim();
    // Só link do Google (drive.google.com, docs.google.com, drive.usercontent.google.com). Imagem embutida
    // (data:image/...;base64) tem "/d/" no meio do texto e virava um falso link do Drive: a capa sumia
    // (capas dos concursos na Loja, 12/11/2026).
    if(!/^(?:https?:\/\/)?(?:[\w-]+\.)*google\.com\//i.test(s)) return null;
    let m = s.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);          if(m) return m[1];
    m = s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);                   if(m) return m[1];
    m = s.match(/\/d\/([a-zA-Z0-9_-]{10,})/);                     if(m) return m[1];
    return null;
  }
  // Link do Drive → URL de IMAGEM direta (thumbnail escalável). Outros links
  // (ou vazio) passam direto. Use no SRC/background de capas e imagens.
  function _lbDriveImageUrl(input){
    const id = _lbDriveId(input);
    if(!id) return input || '';
    return 'https://drive.google.com/thumbnail?id=' + id + '&sz=w1920';
  }
  // Link do Drive → URL de MÍDIA tocável (áudio/vídeo direto). Outros links
  // (ou vazio) passam direto. Use no src de <audio>/new Audio().
  // NÃO usar drive.google.com/uc?export=download: com User-Agent de navegador o
  // Google responde 403 (HTML) — dá "erro" no player. O endpoint usercontent
  // devolve o binário direto com CORS liberado (access-control-allow-origin:*)
  // e Accept-Ranges (permite arrastar a linha do tempo). confirm=t evita a
  // página de aviso de vírus em arquivos grandes.
  function _lbDriveMediaUrl(input){
    const id = _lbDriveId(input);
    if(!id) return input || '';
    return 'https://drive.usercontent.google.com/download?id=' + id + '&export=download&confirm=t';
  }

  /* ─────────── carrossel reutilizável ─────────── */
  function renderSlideCarousel(items, blockId, slideRender){
    if(!items || !items.length) return '<p class="s-body" style="font-style:italic;color:var(--text-mute)">Sem itens.</p>';
    const slides = items.map(function(it, i){
      return '<div data-slide="' + i + '" style="display:' + (i===0?'block':'none') + '">' + slideRender(it, i) + '</div>';
    }).join('');
    return '<div data-carousel="' + attrHtml(blockId) + '" data-idx="0" data-total="' + items.length + '">' +
      '<div data-slides>' + slides + '</div>' +
      '<div style="display:flex;align-items:center;justify-content:center;gap:1rem;margin-top:1.2rem;padding-top:1rem;border-top:1px solid var(--accent-border-soft)">' +
        '<button class="btn btn-ghost btn-sm" data-prev>◀ anterior</button>' +
        '<span class="s-subtitle" style="font-size:.7rem;font-family:var(--mono)"><span data-pos>1</span> / ' + items.length + '</span>' +
        '<button class="btn btn-ghost btn-sm" data-next>próximo ▶</button>' +
      '</div>' +
    '</div>';
  }

  /* ─────────── corpo do bloco (sem header/card) ─────────── */
  function renderLearningBlockBody(block){
    const e = escHtml;
    const c = block.content || {};
    switch(block.type){
      case 'text': {
        // Schema rico (do mock original): paragraphs[] com fragments,
        // descrições, títulos que viram anchors.
        // MESMO markup que o aluno vê (Blocks.text / renderParagraphs no
        // index.html): .text-block > .tb-body > .tb-paragraph, subtítulo
        // .tb-section-title, título .tb-para-title. A tipografia vem de
        // ubique-reading.css, compartilhado — o preview do admin é fiel por
        // construção. Fragments: só o sublinhado + tooltip simples.
        // Variante gramática (matérias de idioma): classe is-gramatica, largura toda.
        const clsTexto = 'text-block' + (ehGramatica(block) ? ' is-gramatica' : '');
        if(Array.isArray(c.paragraphs) && c.paragraphs.length){
          const body = c.paragraphs.map(function(p){
            if(!p) return '';
            if(p.kind === 'subtitle'){
              const st = p.title || '';
              return st ? '<h3 class="tb-section-title" data-paragraph-id="' + attrHtml(p.id || '') + '">' + e(st) + '</h3>' : '';
            }
            // isolado ANTES de concatenar (ver _lbBalanceHTML)
            let html = _lbBalanceHTML(p.content || '');
            (p.fragments || []).forEach(function(f){
              if(!f || !f.text) return;
              const def = e(f.definition || '');
              const pattern = new RegExp('(' + f.text.replace(/[.*+?^${}()|[\\]\\\\]/g,'\\\\$&') + ')(?![^<]*>)','i');
              html = html.replace(pattern, '<span class="frag-term" title="' + def + '">$1</span>');
            });
            const titleHtml = p.title ? '<h4 class="tb-para-title">' + e(p.title) + '</h4>' : '';
            const descHtml = (p.title && p.description) ? '<div class="tb-para-desc">' + e(p.description) + '</div>' : '';
            return '<div class="tb-paragraph' + (p.title ? ' has-title' : '') + '" data-paragraph-id="' + attrHtml(p.id || '') + '">' + titleHtml + descHtml + html + '</div>';
          }).join('');
          return '<div class="' + clsTexto + '"><div class="tb-body">' + body + '</div></div>';
        }
        // Fallback: schema simples {html}
        return '<div class="' + clsTexto + '"><div class="tb-body">' +
          (c.html || '<p style="color:var(--text-mute);font-style:italic">Sem conteúdo.</p>') + '</div></div>';
      }
      case 'video': {
        // Schema canônico (Y3): c.url (URL ou <iframe>) + c.presenter + c.description + c.transcription_url
        // Legacy: c.video_url, c.transcript_url, c.videoFormat, c.duration — convertidos automaticamente.
        const rawUrl   = c.url || c.video_url || '';
        const transUrl = c.transcription_url || c.transcript_url || '';
        const player   = _lbEmbedVideo(rawUrl);

        const titleHtml = block.title ? '<h4 style="font-family:var(--serif);font-size:1.1rem;color:var(--text);margin:0 0 .4rem">' + e(block.title) + '</h4>' : '';
        const descHtml  = c.description
          ? '<div style="font-family:var(--sans);font-size:.85rem;color:var(--text-dim);line-height:1.65">' + c.description + '</div>'
          : '<p style="color:var(--text-mute);font-style:italic;font-size:.78rem;margin:0">Sem descrição.</p>';
        // Professores do catálogo (content.presenters[] = snapshots) → foto + nome
        // clicável (abre a bio). Fallback: c.presenter (texto livre legado).
        const presList = Array.isArray(c.presenters) ? c.presenters : [];
        let presenter = '';
        if(presList.length){
          presenter = '<div style="margin-top:.7rem;font-family:var(--mono);font-size:.65rem;letter-spacing:.06em;color:var(--text-mute);text-transform:uppercase">apresentado por</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:.7rem;margin-top:.45rem">' +
            presList.map(function(pr){
              const nm = (pr && pr.name) || '';
              const ph = (pr && pr.photo) || '';
              const photoHtml = ph
                ? '<span style="width:34px;height:34px;border-radius:50%;background:url(\'' + attrHtml(_lbDriveImageUrl(ph)) + '\') center/cover;flex-shrink:0;display:inline-block"></span>'
                : '<span style="width:34px;height:34px;border-radius:50%;background:var(--accent-lo);flex-shrink:0;display:inline-block"></span>';
              return '<button type="button" class="lb-presenter" ' +
                'data-prof-id="' + attrHtml((pr && pr.id != null) ? pr.id : '') + '" data-prof-name="' + attrHtml(nm) + '" data-prof-role="' + attrHtml((pr && pr.role) || '') + '" data-prof-photo="' + attrHtml(ph) + '" data-prof-quote="' + attrHtml((pr && pr.quote) || '') + '" data-prof-bio="' + attrHtml((pr && pr.bio) || '') + '" ' +
                'style="display:inline-flex;align-items:center;gap:.5rem;background:none;border:none;padding:0;cursor:pointer;font-family:inherit;text-align:left">' +
                photoHtml +
                '<span style="font-family:var(--serif);font-style:italic;font-size:.9rem;color:var(--text);text-decoration:underline;text-decoration-color:var(--accent-border)">' + e(nm) + '</span>' +
              '</button>';
            }).join('') +
            '</div>';
        } else if(c.presenter){
          presenter = '<div style="margin-top:.7rem;font-family:var(--mono);font-size:.65rem;letter-spacing:.06em;color:var(--text-mute);text-transform:uppercase">apresentado por</div>' +
            '<div style="font-family:var(--serif);font-style:italic;font-size:.9rem;color:var(--text)">' + e(c.presenter) + '</div>';
        }
        const transHtml = transUrl
          ? '<a href="' + attrHtml(transUrl) + '" target="_blank" rel="noopener" download style="display:inline-flex;align-items:center;gap:.4rem;margin-top:.7rem;font-family:var(--serif);font-style:italic;color:var(--accent);text-decoration:none;font-size:.82rem">⬇ Baixar transcrição</a>'
          : '';

        const blockTags = Array.isArray(block.tags) ? block.tags : [];
        const tagsHtml = blockTags.length
          ? '<div style="display:flex;gap:.3rem;flex-wrap:wrap;margin-top:1rem;padding-top:.6rem;border-top:1px solid var(--accent-border-soft)">' +
              blockTags.map(function(t){
                return '<span style="font-family:var(--mono);font-size:.6rem;padding:.15rem .55rem;border-radius:999px;background:var(--accent-lo);color:var(--accent);border:1px solid var(--accent-border);letter-spacing:.04em">' + e(t) + '</span>';
              }).join('') +
            '</div>'
          : '';
        const quadro = '<div style="position:relative;aspect-ratio:16/9;background:var(--bg-elev);border:1px solid var(--accent-border-soft);border-radius:var(--radius);overflow:hidden">' + player + '</div>';
        // Arrumação "Em destaque" (c.layout = 'destaque', 13/11/2026): vídeo grande; embaixo, título, a linha do
        // professor (foto, nome e cargo) e a descrição — como o aluno vê (index.html, .vb-destaque).
        if(c.layout === 'destaque'){
          let profLinha = '';
          if(presList.length){
            profLinha = '<div style="display:flex;flex-wrap:wrap;gap:.6rem 1.4rem;padding-bottom:.9rem;margin-bottom:.9rem;border-bottom:1px solid var(--accent-border-soft)">' +
              presList.map(function(pr){
                const nm = (pr && pr.name) || '';
                const ph = (pr && pr.photo) || '';
                const fotoHtml = ph
                  ? '<span style="width:40px;height:40px;border-radius:50%;background:url(\'' + attrHtml(_lbDriveImageUrl(ph)) + '\') center/cover;flex-shrink:0;display:inline-block"></span>'
                  : '<span style="width:40px;height:40px;border-radius:50%;background:var(--accent-lo);border:1px solid var(--accent-border);flex-shrink:0;display:inline-block"></span>';
                const cargo = ((pr && pr.role) || '').trim();
                return '<button type="button" class="lb-presenter" ' +
                  'data-prof-id="' + attrHtml((pr && pr.id != null) ? pr.id : '') + '" data-prof-name="' + attrHtml(nm) + '" data-prof-role="' + attrHtml(cargo) + '" data-prof-photo="' + attrHtml(ph) + '" data-prof-quote="' + attrHtml((pr && pr.quote) || '') + '" data-prof-bio="' + attrHtml((pr && pr.bio) || '') + '" ' +
                  'style="display:inline-flex;align-items:center;gap:.65rem;background:none;border:none;padding:0;cursor:pointer;font-family:inherit;text-align:left">' +
                  fotoHtml +
                  '<span style="display:flex;flex-direction:column;gap:.12rem"><span style="font-family:var(--serif);font-style:italic;font-size:1rem;color:var(--text);text-decoration:underline;text-decoration-color:var(--accent-border)">' + e(nm) + '</span>' +
                  (cargo ? '<span style="font-family:var(--sans);font-size:.52rem;letter-spacing:.2em;text-transform:uppercase;color:var(--text-mute)">' + e(cargo) + '</span>' : '') + '</span>' +
                '</button>';
              }).join('') + '</div>';
          } else if(c.presenter){
            profLinha = '<div style="padding-bottom:.9rem;margin-bottom:.9rem;border-bottom:1px solid var(--accent-border-soft);font-family:var(--serif);font-style:italic;font-size:1rem;color:var(--text)">' + e(c.presenter) + '</div>';
          }
          const tituloGrande = block.title ? '<h4 style="font-family:var(--serif);font-size:1.45rem;line-height:1.2;color:var(--text);margin:0 0 .7rem">' + e(block.title) + '</h4>' : '';
          return '<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:1.1rem">' + quadro +
            '<div style="max-width:46rem">' + tituloGrande + profLinha + descHtml + transHtml + '</div>' +
          '</div>' + tagsHtml;
        }
        return '<div style="display:grid;grid-template-columns:1.1fr 1fr;gap:1.5rem;align-items:start">' +
          quadro +
          '<div>' + titleHtml + descHtml + presenter + transHtml + '</div>' +
        '</div>' + tagsHtml;
      }
      case 'quiz': {
        // Tipo LEGADO — substituído por objective_questions
        return '<p class="s-body" style="color:var(--text-mute);font-style:italic;margin:0">⚠ Tipo legado: este bloco foi reformulado como <strong>Questões objetivas</strong>. Apague e crie um novo do tipo "Questões objetivas".</p>';
      }
      case 'objective_questions': {
        // Schema Y3: c.groups[].questions[] + c.ungrouped[]
        const groups = Array.isArray(c.groups) ? c.groups : [];
        const ungrouped = Array.isArray(c.ungrouped) ? c.ungrouped : [];
        if(!groups.length && !ungrouped.length){
          return '<p class="s-body" style="font-style:italic;color:var(--text-mute);margin:0">Nenhum grupo nem questão avulsa. Use "+ Grupo" ou "+ Questão avulsa" no editor.</p>';
        }
        const sanitize = _lbSanitizeRichHTML;

        function _renderRefBlock(refText, refImg){
          if(!refText && !refImg) return '';
          let html = '<div style="padding:.7rem .9rem;border-left:2px solid var(--accent);background:var(--bg-elev);border-radius:0 var(--radius) var(--radius) 0;margin-bottom:.6rem">';
          if(refText) html += '<div style="font-family:var(--serif);font-size:.92rem;line-height:1.7;color:var(--text-dim)">' + sanitize(refText) + '</div>';
          if(refImg) html += '<img src="' + attrHtml(refImg) + '" alt="" style="max-width:100%;margin-top:.5rem;border-radius:var(--radius)">';
          html += '</div>';
          return html;
        }

        function _renderQuestion(q, ctxLabel){
          const tags = Array.isArray(q.tags) ? q.tags : [];
          // Y3: badge automática baseada em source_type
          let originBadge = '';
          if(q.source_type === 'ubique'){
            originBadge = '<span style="font-family:var(--mono);font-size:.6rem;padding:.1rem .45rem;border-radius:999px;background:var(--bg-elev);color:var(--text-mute);border:1px solid var(--accent-border-soft);font-style:italic" title="Questão Ubique (sem ID de prova)">Ubique</span>';
          } else {
            const parsedOrigin = _lbParseQuestionOrigin(q.origin);
            const autoTag = _lbOriginToTag(parsedOrigin);
            if(autoTag){
              originBadge = '<span style="font-family:var(--mono);font-size:.6rem;padding:.1rem .45rem;border-radius:999px;background:var(--accent-lo);color:var(--accent);border:1px solid var(--accent-border)" title="' + attrHtml(q.origin || '') + '">' + e(autoTag) + '</span>';
            } else if(q.reference){
              originBadge = '<span style="font-family:var(--mono);font-size:.6rem;padding:.1rem .45rem;border-radius:999px;background:var(--accent-lo);color:var(--accent);border:1px solid var(--accent-border)">' + e(q.reference) + '</span>';
            }
          }
          const tagsHTML = originBadge +
            tags.map(function(t){ return '<span style="font-family:var(--mono);font-size:.6rem;padding:.1rem .45rem;border-radius:999px;background:var(--bg-elev);border:1px solid var(--accent-border-soft);color:var(--text-mute)">' + e(t) + '</span>'; }).join('');

          let body = '';
          if(q.type === 'multiple_choice'){
            const opts = Array.isArray(q.options) ? q.options : [];
            body = '<div style="display:flex;flex-direction:column;gap:.3rem;margin-top:.5rem">' +
              opts.map(function(o){
                const mark = o.correct ? '<span style="color:#4caf50;font-weight:600">✓</span>' : '<span style="color:var(--text-mute)">·</span>';
                return '<div style="display:grid;grid-template-columns:auto 28px 1fr;gap:.4rem;align-items:start;padding:.35rem .55rem;background:var(--bg-elev);border-radius:var(--radius);border:1px solid ' + (o.correct ? '#4caf50' : 'var(--accent-border-soft)') + '">' +
                  mark +
                  '<span style="font-family:var(--mono);color:var(--accent);font-weight:600">' + e(o.label||'') + '</span>' +
                  '<span style="font-family:var(--sans);font-size:.85rem;color:var(--text)">' + sanitize(String(o.text||'')) + '</span>' +
                '</div>';
              }).join('') +
            '</div>';
          } else {
            const correctTxt = q.correct === true ? 'Certo' : (q.correct === false ? 'Errado' : '?');
            const correctColor = q.correct === true ? '#4caf50' : '#e57373';
            body = '<div style="display:flex;gap:.5rem;margin-top:.5rem">' +
              '<div style="flex:1;padding:.4rem .7rem;background:var(--bg-elev);border-radius:var(--radius);border:1px solid var(--accent-border-soft);text-align:center;font-family:var(--mono);font-size:.85rem;color:var(--text-mute)">C — Certo</div>' +
              '<div style="flex:1;padding:.4rem .7rem;background:var(--bg-elev);border-radius:var(--radius);border:1px solid var(--accent-border-soft);text-align:center;font-family:var(--mono);font-size:.85rem;color:var(--text-mute)">E — Errado</div>' +
            '</div>' +
            '<div style="margin-top:.3rem;font-family:var(--mono);font-size:.7rem;color:' + correctColor + '"><strong>Gabarito:</strong> ' + correctTxt + '</div>';
          }
          const refIndividual = _renderRefBlock(q.reference_text, q.reference_image);
          const comment = q.comment
            ? '<div style="margin-top:.5rem;padding:.45rem .7rem;background:var(--bg-elev);border-left:3px solid var(--accent);border-radius:0 var(--radius) var(--radius) 0">' +
                '<span style="font-family:var(--mono);font-size:.6rem;letter-spacing:.1em;color:var(--accent);text-transform:uppercase">Gabarito comentado</span>' +
                '<div style="font-family:var(--serif);font-size:.85rem;color:var(--text-dim);margin-top:.2rem;line-height:1.6">' + sanitize(String(q.comment)) + '</div>' +
              '</div>'
            : '';
          const ctxBadge = ctxLabel ? '<span style="font-family:var(--mono);font-size:.55rem;padding:.1rem .35rem;border-radius:2px;background:var(--bg);color:var(--text-mute);border:1px solid var(--accent-border-soft);margin-right:.3rem">' + e(ctxLabel) + '</span>' : '';
          return '<article style="background:var(--bg-card);border:1px solid var(--accent-border-soft);border-radius:var(--radius);padding:.8rem 1rem;margin-bottom:.55rem">' +
            (tagsHTML ? '<div style="display:flex;gap:.3rem;flex-wrap:wrap;align-items:center;margin-bottom:.5rem">' + ctxBadge + tagsHTML + '</div>' : (ctxBadge ? '<div style="margin-bottom:.5rem">' + ctxBadge + '</div>' : '')) +
            refIndividual +
            '<div style="font-family:var(--serif);font-size:.95rem;line-height:1.65;color:var(--text)">' + sanitize(String(q.statement || '')) + '</div>' +
            body + comment +
          '</article>';
        }

        const groupsHTML = groups.map(function(g, gi){
          // Q3 — grupo que referencia o banco real: resolve para o shape do
          // preview (enunciado/referência + questions[] cru). O resolver é
          // fornecido pelo app (admin: resolveBankGroupRaw via caches questoes).
          if(g && g.bank_question_id && typeof global.resolveBankGroupRaw === 'function'){
            const rg = global.resolveBankGroupRaw(g.bank_question_id, g.bank_item_ids, g.bank_item_comments);
            if(rg){
              g = Object.assign({}, g, {
                title:           g.title || rg.title || '',
                origin:          rg.origin || g.origin || '',
                reference_text:  rg.reference_text || '',
                reference_image: rg.reference_image || '',
                questions:       Array.isArray(rg.questions) ? rg.questions : []
              });
            }
          }
          const qs = Array.isArray(g.questions) ? g.questions : [];
          const parsedGOrigin = _lbParseQuestionOrigin(g.origin);
          const autoGTag = _lbOriginToTag(parsedGOrigin);
          const gTagBadge = autoGTag
            ? '<span style="font-family:var(--mono);font-size:.62rem;padding:.15rem .55rem;border-radius:999px;background:var(--accent);color:var(--bg);font-weight:500;letter-spacing:.04em;margin-left:.4rem" title="' + attrHtml(g.origin || '') + '">' + e(autoGTag) + '</span>'
            : '';
          const head =
            '<div style="border-bottom:1px solid var(--accent-border-soft);padding-bottom:.45rem;margin-bottom:.7rem;display:flex;align-items:center;gap:.3rem;flex-wrap:wrap">' +
              '<h4 style="font-family:var(--serif);color:var(--accent);font-size:1.1rem;margin:0">' + e(g.title || ('Grupo ' + (gi + 1))) + '</h4>' +
              gTagBadge +
              (g.description ? '<p style="font-size:.78rem;color:var(--text-mute);margin:.3rem 0 0;width:100%">' + e(g.description) + '</p>' : '') +
            '</div>';
          return '<section>' + head + _renderRefBlock(g.reference_text, g.reference_image) +
            qs.map(function(q){ return _renderQuestion(q, null); }).join('') +
            (qs.length === 0 ? '<p class="s-body" style="font-style:italic;color:var(--text-mute);font-size:.75rem;margin:0">Sem questões neste grupo.</p>' : '') +
          '</section>';
        }).join('');

        const ungroupedHTML = ungrouped.length
          ? '<section>' +
              '<div style="padding-bottom:.4rem;margin-bottom:.5rem;border-bottom:1px dashed var(--accent-border-soft)">' +
                '<span style="font-family:var(--mono);font-size:.62rem;letter-spacing:.08em;color:var(--text-mute);text-transform:uppercase">Avulsas</span>' +
              '</div>' +
              ungrouped.map(function(q){ return _renderQuestion(q, null); }).join('') +
            '</section>'
          : '';

        return '<div style="display:flex;flex-direction:column;gap:1.2rem">' + groupsHTML + ungroupedHTML + '</div>';
      }
      case 'essay': {
        // Y3 Fase M — preview admin do bloco de discursivas
        // Resolve refs { bank_id } no EssayBank; sanitiza TODO HTML
        // (statement, references.body, criteria.description/modelAnswer,
        // officialAnswer, modelAnswers.body).
        const sanitize = _lbSanitizeRichHTML;
        const items = Array.isArray(c.items) ? c.items : [];
        if(!items.length){
          if(c.prompt){
            return '<blockquote style="border-left:3px solid var(--accent);padding:.4rem 1rem;font-family:var(--serif);font-style:italic;color:var(--text);margin:0 0 1rem;font-size:1rem;line-height:1.6">' +
              sanitize(String(c.prompt)) + '</blockquote>' +
              '<textarea class="field-input" rows="6" placeholder="Sua resposta..." style="width:100%"></textarea>';
          }
          return '<p class="s-body" style="font-style:italic;color:var(--text-mute);margin:0">Nenhuma discursiva. Use "+ Discursiva" no editor.</p>';
        }

        function _resolveItem(rawItem){
          if(rawItem && rawItem.bank_id && global.EssayBank){
            return global.EssayBank.getById(rawItem.bank_id) || rawItem;
          }
          // S1.1 — bank_question_id: lê do _QBank do aluno (questoes.questions
          // + essay_criteria + essay_answer_models + questionRefTexts +
          // referenceTexts) e monta o shape do renderer. Espelho do
          // _resolveEssayItem do index.html — bugs 2/3/4 fix.
          if(rawItem && rawItem.bank_question_id){
            // No admin, a discursiva vem dos caches do editor (global.resolveBankEssayRaw, no mesmo formato
            // do _QBank); sem isso o preview procurava no _QBank, que só existe no app do aluno, e a
            // discursiva do banco aparecia vazia (09/10/2026). No app do aluno segue o _QBank.
            const bank = (typeof global.resolveBankEssayRaw === 'function' && global.resolveBankEssayRaw(rawItem.bank_question_id)) ||
                         (global && global._QBank) || {};
            const q = (bank.questions || []).find(function(x){ return String(x.id) === String(rawItem.bank_question_id); });
            if(!q) return rawItem;
            const crits = (bank.essayCriteria || [])
              .filter(function(c){ return String(c.question_id) === String(q.id); })
              .sort(function(a,b){ return (a.ordem||0)-(b.ordem||0); })
              .map(function(c){ return { label: c.criterio || '', maxScore: c.peso, description: c.descricao || '', modelAnswer: c.resposta_esperada || '' }; });
            const models = (bank.essayAnswerModels || [])
              .filter(function(m){ return String(m.question_id) === String(q.id); })
              .sort(function(a,b){ return (a.ordem||0)-(b.ordem||0); })
              .map(function(m){ return { title: m.title || '', author: m.author || '', grade: m.grade || '', description: m.description || '', body: m.modelo || '' }; });
            // Bug 3 fix — references do banco
            const refsFromBank = (bank.questionRefTexts || [])
              .filter(function(l){ return String(l.question_id) === String(q.id); })
              .sort(function(a, b){ return (a.ordem || 0) - (b.ordem || 0); })
              .map(function(l){
                const rt = (bank.referenceTexts || []).find(function(r){ return String(r.id) === String(l.reference_text_id); });
                if(!rt) return null;
                return {
                  label: rt.label || '',
                  title: rt.title || '',
                  body:  rt.text  || rt.body || rt.conteudo || '',
                  image: rt.image || rt.image_url || ''
                };
              })
              .filter(Boolean);
            return {
              id: q.id,
              // Bug 2 fix — statement (enunciado/grupo) e command (comando da questão) separados
              statement: q.command ? (q.enunciado || '') : '',
              command:   q.command || q.enunciado || '',
              // Bug 4 fix — imagem da questão
              image_url: q.image_url || '',
              maxLines: q.max_lines || null,
              maxLength: q.max_lines || 3000,
              source_type: q.origin ? 'past_exam' : 'ubique',
              origin: q.origin || '',
              officialAnswer: q.official_answer || '',
              show_criteria:        q.show_criteria        !== false,
              show_official_answer: q.show_official_answer !== false,
              show_model_answers:   q.show_model_answers   !== false,
              criteria: crits,
              modelAnswers: models,
              // Bug 3 fix — banco vence
              references: refsFromBank.length ? refsFromBank : (rawItem.references || []),
              tags: q.tags || [],
            };
          }
          return rawItem;
        }

        return items.map(function(rawIt, i){
          const it = _resolveItem(rawIt) || {};
          const tags = Array.isArray(it.tags) ? it.tags : [];

          // Badge de origem (auto-derivada do origin OU "Ubique")
          let originBadge = '';
          if(it.source_type === 'ubique'){
            originBadge = '<span style="font-family:var(--mono);font-size:.6rem;padding:.1rem .45rem;border-radius:999px;background:var(--bg-elev);color:var(--text-mute);border:1px solid var(--accent-border-soft);font-style:italic">Ubique</span>';
          } else {
            const parsedOrigin = _lbParseQuestionOrigin(it.origin);
            const autoTag = _lbOriginToTag(parsedOrigin);
            if(autoTag){
              originBadge = '<span style="font-family:var(--mono);font-size:.6rem;padding:.1rem .45rem;border-radius:999px;background:var(--accent-lo);color:var(--accent);border:1px solid var(--accent-border)" title="' + attrHtml(it.origin || '') + '">' + e(autoTag) + '</span>';
            } else if(it.reference){
              originBadge = '<span style="font-family:var(--mono);font-size:.6rem;padding:.1rem .45rem;border-radius:999px;background:var(--accent-lo);color:var(--accent);border:1px solid var(--accent-border)">' + e(it.reference) + '</span>';
            }
          }
          const tagsHTML = (originBadge || tags.length)
            ? '<div style="display:flex;gap:.3rem;flex-wrap:wrap;margin-bottom:.55rem">' +
                originBadge +
                tags.map(function(t){ return '<span style="font-family:var(--mono);font-size:.6rem;padding:.1rem .45rem;border-radius:999px;background:var(--bg-elev);color:var(--text-mute);border:1px solid var(--accent-border-soft)">' + e(t) + '</span>'; }).join('') +
              '</div>'
            : '';

          // Textos de referência (ANTES do enunciado) — HTML sanitizado
          const refs = Array.isArray(it.references) ? it.references : [];
          const refsHTML = refs.length
            ? '<div style="display:flex;flex-direction:column;gap:.5rem;margin-bottom:.8rem">' +
                refs.map(function(r){
                  return '<div style="padding:.6rem .8rem;background:var(--bg-elev);border-left:2px solid var(--accent);border-radius:0 var(--radius) var(--radius) 0">' +
                    (r.label  ? '<div style="font-family:var(--mono);font-size:.6rem;color:var(--accent);letter-spacing:.08em;text-transform:uppercase;margin-bottom:.2rem">' + e(r.label) + '</div>' : '') +
                    (r.title  ? '<div style="font-family:var(--serif);font-size:.85rem;color:var(--text);margin-bottom:.25rem">' + e(r.title) + '</div>' : '') +
                    (r.body   ? '<div style="font-family:var(--serif);font-size:.82rem;line-height:1.65;color:var(--text-dim);font-style:italic">' + sanitize(String(r.body)) + '</div>' : '') +
                    (r.image  ? '<img src="' + attrHtml(r.image) + '" alt="" style="max-width:140px;margin-top:.4rem;border-radius:var(--radius)">' : '') +
                  '</div>';
                }).join('') +
              '</div>'
            : '';

          // Bug 2 fix — statement (Enunciado/Comando do grupo) e command
          // (Comando da questão) renderizados separados.
          const statementBlockHTML = it.statement
            ? '<div style="font-family:var(--serif);font-style:italic;color:var(--text-dim);font-size:.85rem;line-height:1.55;margin:0 0 .8rem;padding-left:.7rem;border-left:2px solid var(--accent-border-soft)">' + sanitize(String(it.statement)) + '</div>'
            : '';
          // Bug 4 fix — Imagem da questão (q.image_url).
          const questionImageHTML = it.image_url
            ? '<div style="margin:0 0 1rem;display:flex;justify-content:center"><img src="' + attrHtml(it.image_url) + '" alt="" style="max-width:100%;max-height:300px;border-radius:var(--radius);border:1px solid var(--accent-border-soft)"></div>'
            : '';
          // Enunciado/Comando principal em HTML (sanitizado).
          const statementHTML = sanitize(String(it.command || it.statement || ''));

          // Extensão em linhas (campo novo) — fallback pra maxLength legado
          const linesText = it.maxLines || it.maxLength;
          const linesHint = linesText
            ? '<span style="font-family:var(--mono);font-size:.65rem;color:var(--text-mute);margin-left:auto">Extensão: até ' + e(linesText) + ' linhas</span>'
            : '';

          // GABARITO — 3 abas conforme visibilidade.
          // Pacote C — Rótulos adaptativos por source_type:
          // - Ubique: sem aba "Padrão" (não existe pra Ubique) +
          //           "Melhor resposta" no lugar de "Resposta Modelo".
          // - CACD/past_exam: comportamento idêntico ao anterior.
          const criteria = Array.isArray(it.criteria) ? it.criteria : [];
          const isUbique = it.source_type === 'ubique';
          const showCrit = it.show_criteria !== false && criteria.length > 0;
          const showOfficial = !isUbique
                            && it.show_official_answer !== false
                            && !!it.officialAnswer; // sem fallback pro modelAnswer (duplicava)
          const showModels = it.show_model_answers !== false && Array.isArray(it.modelAnswers) && it.modelAnswers.length > 0;
          const anyGab = showCrit || showOfficial || showModels;

          const modelTabLabel = isUbique
            ? ((it.modelAnswers && it.modelAnswers.length > 1) ? 'Melhores respostas' : 'Melhor resposta')
            : ((it.modelAnswers && it.modelAnswers.length > 1) ? 'Respostas-modelo' : 'Resposta-modelo');
          const modelItemFallback = isUbique ? 'Melhor resposta' : 'Modelo';

          let gabaritoHTML = '';
          if(anyGab){
            const tabs = [];
            if(showCrit) tabs.push({ key: 'criteria', label: 'Critérios de correção' });
            if(showOfficial) tabs.push({ key: 'official', label: 'Padrão de Resposta' });
            if(showModels) tabs.push({ key: 'models', label: modelTabLabel });

            const tabsBar = '<div style="display:flex;gap:.3rem;flex-wrap:wrap;margin-bottom:.6rem;border-bottom:1px solid var(--accent-border-soft);padding-bottom:.4rem">' +
              tabs.map(function(t, ti){
                return '<span style="padding:.25rem .55rem;border-radius:2px;font-family:var(--mono);font-size:.6rem;letter-spacing:.06em;text-transform:uppercase;' +
                  (ti === 0 ? 'background:var(--accent-lo);color:var(--accent);border:1px solid var(--accent-border)' : 'border:1px solid var(--accent-border-soft);color:var(--text-mute)') +
                  '">' + e(t.label) + '</span>';
              }).join('') +
            '</div>';

            // Conteúdo SÓ da primeira aba (preview é estático — sem clique)
            let firstPaneHTML = '';
            const firstKey = tabs[0] && tabs[0].key;
            if(firstKey === 'criteria'){
              firstPaneHTML = criteria.map(function(cr){
                return '<div style="padding:.5rem .7rem;background:var(--bg-elev);border-left:2px solid var(--accent);margin-bottom:.4rem;border-radius:0 var(--radius) var(--radius) 0">' +
                  '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:.25rem">' +
                    '<strong style="font-family:var(--sans);font-size:.78rem;color:var(--accent);letter-spacing:.04em;text-transform:uppercase">' + e(cr.label||'') + '</strong>' +
                    (cr.maxScore ? '<span style="font-family:var(--mono);font-size:.7rem;color:var(--text-mute)">' + e(cr.maxScore) + ' pts</span>' : '') +
                  '</div>' +
                  (cr.description ? '<div style="font-family:var(--serif);font-size:.82rem;color:var(--text);line-height:1.6">' + sanitize(String(cr.description)) + '</div>' : '') +
                  (cr.modelAnswer ? '<div style="margin-top:.4rem;padding-top:.4rem;border-top:1px dashed var(--accent-border-soft);font-family:var(--serif);font-size:.78rem;color:var(--text-dim);font-style:italic;line-height:1.6">' + sanitize(String(cr.modelAnswer)) + '</div>' : '') +
                '</div>';
              }).join('');
            } else if(firstKey === 'official'){
              // Só chega aqui se !isUbique (showOfficial é false em Ubique).
              const officialText = it.officialAnswer || '';
              firstPaneHTML = '<div style="padding:.5rem .7rem;background:var(--bg-elev);border-left:2px solid var(--accent);border-radius:0 var(--radius) var(--radius) 0;font-family:var(--serif);font-size:.85rem;color:var(--text);line-height:1.65">' + sanitize(String(officialText)) + '</div>';
            } else if(firstKey === 'models'){
              firstPaneHTML = it.modelAnswers.map(function(m, mi){
                const titleFallback = it.modelAnswers.length > 1
                  ? (modelItemFallback + ' ' + String.fromCharCode(65 + mi))
                  : modelItemFallback;
                return '<div style="padding:.5rem .7rem;background:var(--bg-elev);border-left:2px solid var(--accent);margin-bottom:.4rem;border-radius:0 var(--radius) var(--radius) 0">' +
                  '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:.25rem">' +
                    '<strong style="font-family:var(--sans);font-size:.78rem;color:var(--accent)">' + e(m.title || titleFallback) + '</strong>' +
                    (m.score ? '<span style="font-family:var(--mono);font-size:.7rem;color:var(--text-mute)">' + e(m.score) + '</span>' : '') +
                  '</div>' +
                  (m.author ? '<div style="font-family:var(--mono);font-size:.7rem;color:var(--text-mute);margin-bottom:.3rem;font-style:italic">' + e(m.author) + '</div>' : '') +
                  (m.body ? '<div style="font-family:var(--serif);font-size:.82rem;color:var(--text);line-height:1.65">' + sanitize(String(m.body)) + '</div>' : '') +
                '</div>';
              }).join('');
            }

            gabaritoHTML = '<details style="margin-top:.7rem;border-top:1px solid var(--accent-border-soft);padding-top:.55rem">' +
                '<summary style="cursor:pointer;font-family:var(--mono);font-size:.7rem;letter-spacing:.05em;color:var(--accent);text-transform:uppercase">Gabarito (' + tabs.length + ' aba' + (tabs.length > 1 ? 's' : '') + ')</summary>' +
                '<div style="margin-top:.5rem">' + tabsBar + firstPaneHTML + '</div>' +
              '</details>';
          }

          // Bug 2/3/4 fix — ordem visual no preview do admin:
          // tagsHTML → statementBlockHTML (Enunciado/grupo) → questionImageHTML
          //  → refsHTML (textos de referência) → statementHTML (Comando da questão)
          return '<article style="background:var(--bg-card);border:1px solid var(--accent-border-soft);border-radius:var(--radius-lg);padding:1rem 1.2rem;margin-bottom:.8rem">' +
            tagsHTML +
            statementBlockHTML +
            questionImageHTML +
            refsHTML +
            '<div style="font-family:var(--serif);font-size:.95rem;color:var(--text);line-height:1.65;margin:0 0 .8rem;padding:.5rem .9rem;border-left:3px solid var(--accent);background:var(--bg-elev);border-radius:0 var(--radius) var(--radius) 0">' +
              statementHTML +
            '</div>' +
            // Preview do admin serve para conferir o CONTEÚDO (pedido do dono, 09/10/2026): sem caixa de
            // resposta nem botão de correção, que aqui não fazem nada. Fica a extensão em linhas.
            (linesHint ? '<div style="margin-top:.2rem;display:flex;gap:.5rem;align-items:center;flex-wrap:wrap">' + linesHint + '</div>' : '') +
            gabaritoHTML +
          '</article>';
        }).join('');
      }
      case 'discussion': {
        return '<p class="s-body" style="margin-bottom:1rem">' + e(c.prompt || 'Compartilhe sua reflexão sobre esta unidade.') + '</p>' +
          '<textarea class="field-input" rows="3" placeholder="Compartilhe seu comentário..." style="width:100%"></textarea>' +
          '<div style="margin-top:.6rem;display:flex;justify-content:space-between;align-items:center;gap:1rem">' +
            '<span class="s-subtitle" style="color:var(--text-mute);font-style:italic;font-size:.78rem">Seja o primeiro a comentar.</span>' +
            '<button class="btn btn-sm">Publicar</button>' +
          '</div>';
      }
      case 'keypoints': {
        const points = _lbParseList(c.items || c.points);
        if(!points.length) return '<p class="s-body" style="font-style:italic;color:var(--text-mute)">Sem pontos cadastrados.</p>';
        // content.layout: 'grid' (cartões lado a lado, padrão) | 'list' (um por linha)
        const lista = c.layout === 'list';
        return '<div class="cards-grid" style="grid-template-columns:' + (lista ? 'minmax(0,1fr)' : 'repeat(auto-fit,minmax(240px,1fr))') + ';gap:' + (lista ? '.75rem' : '1rem') + '">' +
          points.map(function(p, i){
            var bodyText = p.body || p.description || '';
            return '<article class="card" style="padding:' + (lista ? '1.3rem 1.6rem' : '1.2rem 1.3rem') + '">' +
              '<span style="font-family:var(--mono);font-size:.7rem;color:var(--text-mute);letter-spacing:.1em">' + String(i+1).padStart(2,'0') + '</span>' +
              (p.label ? '<span class="card-label" style="margin-top:.3rem;display:block">' + e(p.label) + '</span>' : '') +
              '<h4 class="card-title" style="font-size:1.1rem;margin-top:.4rem">' + e(p.title || '') + '</h4>' +
              (bodyText ? '<div class="card-body" style="font-size:.85rem;margin-top:.4rem">' + bodyText + '</div>' : '') +
            '</article>';
          }).join('') +
        '</div>';
      }
      case 'flashcards': {
        const cards = _lbParseList(c.concepts || c.cards);
        if(!cards.length) return '<p class="s-body" style="font-style:italic;color:var(--text-mute)">Sem flashcards.</p>';
        return '<div class="cards-grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1rem">' +
          cards.map(function(card, i){
            var front = card.term || card.front || '';
            var back = card.description || card.back || '';
            return '<article class="card" style="padding:1rem 1.1rem">' +
              '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.6rem">' +
                '<div style="padding:.7rem;background:var(--bg-elev);border-radius:var(--radius)">' +
                  '<span class="s-label" style="font-size:.65rem;color:var(--accent)">FRENTE</span>' +
                  '<p class="card-body" style="margin-top:.3rem;font-size:.9rem">' + e(front) + '</p>' +
                '</div>' +
                '<div style="padding:.7rem;background:var(--accent-xlo);border-radius:var(--radius)">' +
                  '<span class="s-label" style="font-size:.65rem;color:var(--accent)">VERSO</span>' +
                  '<p class="card-body" style="margin-top:.3rem;font-size:.9rem">' + e(back) + '</p>' +
                '</div>' +
              '</div>' +
              '<div style="display:flex;gap:.4rem;margin-top:.7rem">' +
                '<button class="btn btn-ghost btn-sm">revisar</button>' +
                '<button class="btn btn-ghost btn-sm">dominei</button>' +
              '</div>' +
            '</article>';
          }).join('') +
        '</div>';
      }
      case 'references': {
        const items = _lbParseList(c.items);
        if(!items.length) return '<p class="s-body" style="font-style:italic;color:var(--text-mute)">Sem obras.</p>';
        const kindLabel = {
          livro:'LIVRO', book:'LIVRO', artigo:'ARTIGO', article:'ARTIGO',
          tese:'TESE', thesis:'TESE', dissertacao:'DISSERTAÇÃO',
          relatorio:'RELATÓRIO', site:'SITE', web:'SITE',
          'fonte-web':'FONTE WEB', documento:'DOCUMENTO', document:'DOCUMENTO',
          outro:'OBRA'
        };
        function buildCitation(it){
          if(it.citation && String(it.citation).trim()) return it.citation;
          var author = (it.author || '').trim();
          var title = (it.title || '').trim();
          var publisher = (it.publisher || '').trim();
          var year = (it.year || '').toString().trim();
          var url = (it.url || '').trim();
          var kind = String(it.kind || '').toLowerCase();
          if(!title && !author) return '';
          var authorPart = '';
          if(author){
            var tokens = author.split(/\s+/);
            if(tokens.length >= 2 && !author.includes(';') && !author.includes(',')){
              authorPart = tokens[tokens.length-1].toUpperCase() + ', ' + tokens.slice(0,-1).join(' ');
            } else {
              authorPart = author;
            }
          }
          var parts = [];
          if(authorPart) parts.push(e(authorPart) + '.');
          if(title) parts.push('<em>' + e(title) + '</em>.');
          var tail = [];
          if(publisher) tail.push(e(publisher));
          if(year) tail.push(e(year));
          if(tail.length) parts.push(tail.join(', ') + '.');
          if((kind === 'site' || kind === 'web' || kind === 'fonte-web') && url){
            parts.push('Disponível em: ' + e(url) + '.');
          }
          return parts.join(' ');
        }
        return '<div class="cards-grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1rem">' +
          items.map(function(it){
            var label = kindLabel[it.kind] || (it.kind ? String(it.kind).toUpperCase() : 'OBRA');
            var coverUrl = it.image || it.cover_url || '';
            var cover = coverUrl
              ? '<div style="aspect-ratio:2/3;background-image:url(\'' + attrHtml(coverUrl) + '\');background-size:cover;background-position:center;border-radius:var(--radius);margin-bottom:.7rem"></div>'
              : '<div style="aspect-ratio:2/3;background:linear-gradient(135deg,var(--accent-lo),var(--accent-xlo));border-radius:var(--radius);margin-bottom:.7rem;display:flex;align-items:center;justify-content:center;font-family:var(--serif);color:var(--accent);font-size:1.4rem">' + e((it.title||'?')[0]) + '</div>';
            var kindLow = String(it.kind || '').toLowerCase();
            var linkBtn = ((kindLow === 'site' || kindLow === 'web' || kindLow === 'fonte-web') && it.url)
              ? '<a class="btn btn-ghost btn-sm" href="' + attrHtml(it.url) + '" target="_blank" rel="noopener" style="margin-top:.5rem">abrir →</a>'
              : '';
            var metaChips = '';
            if(it.year || it.publisher){
              metaChips = '<div style="display:flex;gap:.3rem;flex-wrap:wrap;margin-top:.3rem">' +
                (it.year ? '<span style="font-family:var(--mono);font-size:.6rem;padding:.1rem .4rem;border:1px solid var(--border);border-radius:2px;color:var(--text-mute);text-transform:uppercase">' + e(it.year) + '</span>' : '') +
                (it.publisher ? '<span style="font-family:var(--mono);font-size:.6rem;padding:.1rem .4rem;border:1px solid var(--border);border-radius:2px;color:var(--text-mute);text-transform:uppercase">' + e(it.publisher) + '</span>' : '') +
              '</div>';
            }
            var citation = buildCitation(it);
            return '<article class="card" style="padding:1rem">' +
              cover +
              '<span class="card-label">' + e(label) + '</span>' +
              '<h4 class="card-title" style="font-family:var(--serif);font-size:1rem;margin-top:.3rem">' + e(it.title || '') + '</h4>' +
              (it.author ? '<p style="font-style:italic;font-size:.78rem;color:var(--text-dim);margin-top:.2rem">' + e(it.author) + '</p>' : '') +
              metaChips +
              (citation ? '<p class="card-body" style="font-size:.75rem;margin-top:.45rem;color:var(--text-dim)">' + citation + '</p>' : '') +
              (it.description ? '<p class="card-body" style="font-size:.8rem;margin-top:.4rem">' + e(it.description) + '</p>' : '') +
              linkBtn +
            '</article>';
          }).join('') +
        '</div>';
      }
      case 'integrated': {
        return '<div style="font-family:var(--serif);line-height:1.8;font-size:1rem;color:var(--text);max-width:760px">' +
          (c.html || '<p style="color:var(--text-mute);font-style:italic">Sem conteúdo.</p>') + '</div>';
      }
      case 'biography': {
        const people = _lbParseList(c.items || c.people);
        if(!people.length){
          return '<p class="s-body" style="font-style:italic;color:var(--text-mute)">Sem personagens.</p>';
        }
        return renderSlideCarousel(people, block.id, function(p){
          var imageUrl = p.portrait || p.image_url || '';
          var photo = imageUrl
            ? '<div style="width:180px;height:240px;border-radius:3px;background-image:url(\'' + attrHtml(imageUrl) + '\');background-size:cover;background-position:center;flex-shrink:0;border:1px solid var(--border);box-shadow:0 6px 18px rgba(0,0,0,.35)"></div>'
            : '<div style="width:180px;height:240px;border-radius:3px;background:linear-gradient(135deg,var(--accent-lo),var(--accent-xlo));display:flex;align-items:center;justify-content:center;font-family:var(--serif);color:var(--accent);font-size:2.4rem;flex-shrink:0;border:1px solid var(--border)">' + e(((p.name||'?').split(/\s+/).map(function(s){return s[0];}).slice(0,2).join('')).toUpperCase()) + '</div>';
          var rolesRaw = p.role || p.roles;
          var roles = Array.isArray(rolesRaw) ? rolesRaw : (typeof rolesRaw === 'string' ? rolesRaw.split(/[,;·•]/).map(function(r){return r.trim();}).filter(Boolean) : []);
          var roleChips = roles.map(function(r){
            return '<span style="display:inline-block;padding:.2rem .7rem;font-size:.55rem;letter-spacing:.18em;text-transform:uppercase;border:1px solid var(--accent-border-soft);border-radius:12px;color:var(--text-dim);background:rgba(200,169,126,.04)">' + e(r) + '</span>';
          }).join(' ');
          var quote = p.summary || p.quote || '';
          var desc = p.body || p.description || '';
          return '<div style="display:grid;grid-template-columns:auto 1fr;gap:1.6rem;align-items:start">' +
            photo +
            '<div>' +
              '<span style="font-family:var(--sans);font-weight:300;font-size:.55rem;letter-spacing:.3em;text-transform:uppercase;color:var(--accent)">Personagem</span>' +
              '<h4 style="font-family:var(--serif);font-size:1.5rem;color:var(--text);margin:.3rem 0 .2rem;font-weight:400">' + e(p.name||'') + '</h4>' +
              (p.dates ? '<span style="font-family:var(--serif);font-style:italic;font-size:.85rem;color:var(--accent);display:block">' + e(p.dates) + '</span>' : '') +
              (roleChips ? '<div style="margin-top:.7rem;display:flex;flex-wrap:wrap;gap:.35rem">' + roleChips + '</div>' : '') +
              (quote ? '<blockquote style="border-left:3px solid var(--accent);padding:.4rem 1rem;font-family:var(--serif);font-style:italic;color:var(--text-dim);margin:.9rem 0 0;font-size:.92rem;line-height:1.55">' + e(quote) + '</blockquote>' : '') +
              (desc ? '<div class="card-body" style="margin-top:.8rem;line-height:1.7;color:var(--text-dim);white-space:pre-line">' + desc + '</div>' : '') +
            '</div>' +
          '</div>';
        });
      }
      case 'citations': {
        const quotes = _lbParseList(c.items || c.quotes);
        if(!quotes.length){
          return '<p class="s-body" style="font-style:italic;color:var(--text-mute)">Sem citações.</p>';
        }
        return renderSlideCarousel(quotes, block.id, function(q){
          var portraitUrl = q.portrait || q.photo_url || '';
          var bg = portraitUrl
            ? 'background-image:url(\'' + attrHtml(portraitUrl) + '\');background-size:cover;background-position:center'
            : 'background:linear-gradient(135deg,var(--accent-lo),var(--bg-elev))';
          var meta = [q.author, q.source, (q.year || q.date)].filter(Boolean).map(e).join(' · ');
          var comment = q.body || q.comment || '';
          return '<div style="position:relative;border-radius:var(--radius-lg);overflow:hidden;min-height:300px;padding:2.2rem 2.4rem;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' +
            '<div style="position:absolute;inset:0;' + bg + ';filter:blur(20px) brightness(.35);transform:scale(1.15)"></div>' +
            (portraitUrl ? '<div style="position:relative;z-index:1;width:96px;height:96px;border-radius:50%;background:url(\'' + attrHtml(portraitUrl) + '\') center/cover;border:2px solid rgba(255,255,255,.15);margin-bottom:1.2rem;box-shadow:0 6px 18px rgba(0,0,0,.4)"></div>' : '') +
            '<div style="position:relative;z-index:1;color:#fff;max-width:680px">' +
              '<div style="font-family:var(--serif);font-size:1.3rem;font-style:italic;line-height:1.6">"' + e(q.text||'') + '"</div>' +
              (meta ? '<div style="margin-top:1rem;font-family:var(--mono);font-size:.75rem;letter-spacing:.05em;opacity:.85">— ' + meta + '</div>' : '') +
            '</div>' +
          '</div>' +
          (comment ? '<p class="s-body" style="margin-top:.8rem;color:var(--text-mute);font-size:.82rem;font-style:italic">' + e(comment) + '</p>' : '');
        });
      }
      case 'timeline': {
        // Schema canônico do admin: items[] (cronologias), cada uma com entries[].
        // Schema legado: events[] flat. Aceita ambos.
        var items = _lbParseList(c.items);
        if(!items.length){
          var legacyEvents = _lbParseList(c.events);
          if(legacyEvents.length){
            items = [{ title: '', entries: legacyEvents }];
          }
        }
        if(!items.length){
          return '<p class="s-body" style="font-style:italic;color:var(--text-mute)">Sem cronologias.</p>';
        }
        return renderSlideCarousel(items, block.id, function(it){
          var entries = _lbParseList(it.entries);
          var groupTitle = it.title
            ? '<h4 style="font-family:var(--serif);font-size:1.2rem;color:var(--text);margin:0 0 1rem">' + e(it.title) + '</h4>'
            : '';
          var rows = entries.map(function(ev){
            var imgUrl = ev.image || ev.image_url || '';
            var imgHtml = imgUrl
              ? '<div style="width:200px;height:140px;flex-shrink:0;background-image:url(\'' + attrHtml(imgUrl) + '\');background-size:cover;background-position:center;border-radius:3px;border:1px solid var(--border)"></div>'
              : '';
            var body = ev.body || ev.description || '';
            return '<div style="display:flex;gap:1rem;align-items:flex-start;padding:.8rem 1rem;background:var(--bg-elev);border:1px solid var(--accent-border-soft);border-left:3px solid var(--accent);border-radius:3px;margin-bottom:.6rem">' +
              '<div style="flex:1;min-width:0">' +
                '<div style="display:flex;gap:.6rem;align-items:baseline;flex-wrap:wrap">' +
                  '<span style="font-family:var(--mono);font-size:.72rem;color:var(--accent);letter-spacing:.06em;font-weight:500">' + e(ev.year||'') + '</span>' +
                  '<span style="font-family:var(--serif);font-size:1rem;color:var(--text)">' + e(ev.title||'') + '</span>' +
                '</div>' +
                (body ? '<p style="font-family:var(--sans);font-size:.82rem;line-height:1.55;color:var(--text-dim);margin-top:.4rem">' + e(body) + '</p>' : '') +
              '</div>' +
              imgHtml +
            '</div>';
          }).join('');
          return groupTitle + (rows || '<p class="s-body" style="font-style:italic;color:var(--text-mute);font-size:.78rem">Sem eventos.</p>');
        });
      }
      case 'tables': {
        const tables = _lbParseList(c.items || c.tables);
        const sanitize = _lbSanitizeRichHTML;
        function _cellMeta(cell){
          if(cell && typeof cell === 'object'){
            return {
              rowspan: Math.max(1, parseInt(cell.rowspan) || 1),
              colspan: Math.max(1, parseInt(cell.colspan) || 1),
              hidden:  !!cell.hidden
            };
          }
          return { rowspan:1, colspan:1, hidden:false };
        }
        function _cellHtml(cell){
          if(cell == null) return '';
          if(typeof cell === 'string') return sanitize(cell);
          return sanitize(cell.html || '');
        }
        return renderSlideCarousel(tables, block.id, function(tbl){
          const cols = Array.isArray(tbl.columns) ? tbl.columns : [];
          const rows = Array.isArray(tbl.rows) ? tbl.rows : [];
          return (tbl.title ? '<h4 style="font-family:var(--serif);font-size:1.2rem;color:var(--text);margin:0 0 .8rem">' + e(tbl.title) + '</h4>' : '') +
            '<div style="overflow:auto;border:1px solid var(--accent-border-soft);border-radius:var(--radius)">' +
              '<table style="width:100%;border-collapse:collapse;font-size:.9rem">' +
                '<thead><tr style="background:var(--bg-elev)">' +
                  cols.map(function(col){ return '<th style="text-align:left;padding:.7rem 1rem;font-family:var(--mono);font-size:.72rem;letter-spacing:.05em;color:var(--text-dim);border-bottom:1px solid var(--accent-border-soft)">' + sanitize(col) + '</th>'; }).join('') +
                '</tr></thead>' +
                '<tbody>' +
                  rows.map(function(row){
                    const cells = Array.isArray(row) ? row : [];
                    const tds = cells.map(function(cell){
                      const m = _cellMeta(cell);
                      if(m.hidden) return '';
                      const spans = (m.rowspan > 1 ? ' rowspan="' + m.rowspan + '"' : '') +
                                    (m.colspan > 1 ? ' colspan="' + m.colspan + '"' : '');
                      return '<td' + spans + ' style="padding:.6rem 1rem;border-bottom:1px solid var(--accent-border-soft);color:var(--text);vertical-align:top">' + _cellHtml(cell) + '</td>';
                    }).join('');
                    return '<tr onmouseover="this.style.background=\'var(--bg-elev)\'" onmouseout="this.style.background=\'\'">' + tds + '</tr>';
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
            (tbl.notes ? '<div style="margin-top:.6rem;font-family:var(--serif);font-style:italic;font-size:.78rem;color:var(--text-mute);line-height:1.55">' + sanitize(tbl.notes) + '</div>' : '');
        });
      }
      case 'glossary': {
        // Admin salva em content.items; legacy mock usava content.entries.
        // Y3 Fase Q: items podem ser bank refs { bank_id, image? } — resolve.
        const entries = _lbParseList(c.items || c.entries);
        const sanitize = _lbSanitizeRichHTML;
        function _resolveGl(en){
          if(en && en.bank_id && typeof window !== 'undefined' && window.UbiqueStore && window.UbiqueStore.glossary_terms){
            const bank = window.UbiqueStore.glossary_terms.get(en.bank_id);
            if(bank){
              // definição etiquetada com ESTA unidade vem primeiro (ver index: _glossDefsOrdenadas)
              const defsB = Array.isArray(bank.definitions) ? bank.definitions : [];
              const uid = block && block.unit_id != null ? String(block.unit_id) : null;
              const desta = uid ? defsB.filter(function(d){ return d && d.unit_id != null && String(d.unit_id) === uid; }) : [];
              return {
                term: bank.term || '',
                definitions: desta.length ? desta.concat(defsB.filter(function(d){ return desta.indexOf(d) < 0; })) : defsB,
                callout: bank.callout || '',
                // Imagem: prioridade per-bloco; cai pra bank.image_url
                image: (en.image || '').toString().trim() || bank.image_url || '',
                body: '',
                __bank: true
              };
            }
          }
          return {
            term: en.term || '',
            definitions: en.definition ? [{ html: en.definition, examples: [] }] : [],
            body: en.body || en.paragraph || '',
            image: en.image || en.image_url || '',
            callout: ''
          };
        }
        return renderSlideCarousel(entries, block.id, function(en){
          const r = _resolveGl(en);
          const cols = r.image ? 'grid-template-columns:1fr auto' : 'grid-template-columns:1fr';
          const defsHtml = (r.definitions||[]).map(function(d, i){
            const examples = (Array.isArray(d.examples) ? d.examples : []).filter(Boolean);
            const exHtml = examples.length
              ? '<ul style="list-style:none;margin:.4rem 0 0;padding:0 0 0 1rem;font-style:normal">' +
                  examples.map(function(ex){ return '<li style="font-size:.8rem;color:var(--text-mute);padding:.1rem 0;position:relative"><span style="position:absolute;left:-.9rem;color:var(--accent);opacity:.7">›</span> ' + sanitize(ex) + '</li>'; }).join('') +
                '</ul>'
              : '';
            const num = r.definitions.length > 1
              ? '<span style="font-family:var(--mono);color:var(--accent);font-weight:500;margin-right:.4rem">' + (i+1) + '.</span> '
              : '';
            const chip = (d && d.unit_id != null)
              ? ' <span style="display:inline-block;font-family:var(--mono);font-style:normal;font-size:.6rem;color:var(--accent);background:var(--accent-lo);border:1px solid var(--accent-border-soft);border-radius:999px;padding:.05rem .45rem;margin-left:.4rem;vertical-align:middle;white-space:nowrap" title="Definição adicionada nesta unidade">' + e(d.unit_label || ('Unidade #' + d.unit_id)) + '</span>'
              : '';
            return '<div style="font-style:italic;color:var(--text-dim);margin-top:.4rem;font-size:.95rem;line-height:1.6">' + num + sanitize(d.html||'') + chip + exHtml + '</div>';
          }).join('');
          return '<div style="display:grid;' + cols + ';gap:1.5rem;align-items:start">' +
            '<div>' +
              '<h4 style="font-family:var(--serif);font-size:1.6rem;color:var(--text);margin:0">' + sanitize(r.term||'') + '</h4>' +
              defsHtml +
              (r.body ? '<div class="card-body" style="margin-top:.7rem;line-height:1.7">' + sanitize(r.body) + '</div>' : '') +
              (r.callout ? '<aside style="margin-top:.8rem;padding:.6rem .85rem;border-left:3px solid var(--accent);background:var(--bg-elev);border-radius:0 var(--radius) var(--radius) 0;font-size:.8rem;color:var(--text-mute);line-height:1.55">' + sanitize(r.callout) + '</aside>' : '') +
            '</div>' +
            (r.image ? '<div style="width:200px;aspect-ratio:1;background-image:url(\'' + attrHtml(r.image) + '\');background-size:cover;background-position:center;border-radius:var(--radius-lg)"></div>' : '') +
          '</div>';
        });
      }
      case 'gallery': {
        const images = _lbParseList(c.images);
        if(!images.length) return '<p class="s-body" style="font-style:italic;color:var(--text-mute)">Sem imagens.</p>';
        return '<div class="cards-grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:.8rem">' +
          images.map(function(img){
            return '<button type="button" style="position:relative;aspect-ratio:1;background-image:url(\'' + attrHtml(_lbDriveImageUrl(img.url||'')) + '\');background-size:cover;background-position:center;border:1px solid var(--accent-border-soft);border-radius:var(--radius);overflow:hidden;cursor:pointer;padding:0" onmouseover="this.querySelector(\'[data-overlay]\').style.opacity=1" onmouseout="this.querySelector(\'[data-overlay]\').style.opacity=0">' +
              '<div data-overlay style="position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.85),transparent 50%);display:flex;align-items:flex-end;padding:.7rem;opacity:0;transition:opacity .2s;text-align:left">' +
                '<div style="color:#fff">' +
                  (img.title ? '<div style="font-family:var(--serif);font-size:.9rem">' + e(img.title) + '</div>' : '') +
                  (img.caption ? '<div style="font-size:.72rem;opacity:.85;margin-top:.2rem">' + e(img.caption) + '</div>' : '') +
                '</div>' +
              '</div>' +
            '</button>';
          }).join('') +
        '</div>';
      }
      case 'quote': {
        const meta = [c.author, c.source].filter(Boolean).map(e).join(' · ');
        return '<blockquote style="border-left:3px solid var(--accent);padding:.6rem 1.2rem;font-family:var(--serif);font-style:italic;color:var(--text);margin:0;font-size:1.15rem;line-height:1.6">' +
          '"' + e(c.text || '') + '"' +
          (meta ? '<footer style="margin-top:.7rem;font-family:var(--mono);font-size:.72rem;letter-spacing:.05em;color:var(--text-mute);font-style:normal">— ' + meta + '</footer>' : '') +
        '</blockquote>';
      }
      case 'image': {
        const sanitize = _lbSanitizeRichHTML;
        const altText = (c.caption || '').toString().replace(/<[^>]*>/g, '').slice(0, 200);
        // Tamanho escolhido no painel (content.tamanho): o mesmo limite de altura da unidade do aluno.
        const altMax = c.tamanho === 'p' ? 260 : (c.tamanho === 'g' ? 560 : 380);
        return '<figure style="margin:0;text-align:center;max-width:680px">' +
          '<img src="' + attrHtml(_lbDriveImageUrl(c.url||'')) + '" alt="' + attrHtml(altText) + '" style="max-width:100%;max-height:' + altMax + 'px;border-radius:var(--radius-lg)">' +
          (c.caption ? '<figcaption style="margin-top:.6rem;font-family:var(--serif);font-style:italic;font-size:.85rem;color:var(--text-mute);line-height:1.65">' + sanitize(c.caption) + '</figcaption>' : '') +
        '</figure>';
      }
      case 'artefact': {
        // Preview do admin: iframe sandboxed com altura FIXA (mesma do aluno).
        // Scroll interno se passar da altura — nunca auto-resize (que
        // causava loop com vh/vw do Gemini Canvas).
        const html = c.html || '';
        const initH = parseInt(c.initialHeight, 10);
        const ih = (initH > 0 ? initH : 720);
        const cap = c.caption || '';
        if(!html || !String(html).trim()){
          return '<p class="s-body" style="color:var(--text-mute);font-style:italic">Cole o código HTML do artefato no campo acima.</p>';
        }
        let wrapped;
        if(typeof window !== 'undefined' && typeof window._wrapArtefactHtml === 'function'){
          wrapped = window._wrapArtefactHtml(html);
        } else {
          wrapped = /<\/body\s*>/i.test(html)
            ? html
            : '<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>';
        }
        const srcdoc = String(wrapped)
          .replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
        const sanitize = _lbSanitizeRichHTML;
        return '<div class="artefact-block">' +
          '<div class="artefact-frame" style="border:1px solid var(--border);border-radius:4px;overflow:hidden;background:var(--bg-card);height:' + ih + 'px">' +
            '<iframe class="artefact-iframe" srcdoc="' + srcdoc + '" ' +
              'loading="lazy" referrerpolicy="no-referrer" ' +
              'sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals allow-downloads" ' +
              'style="width:100%;height:100%;border:0;display:block;background:transparent" ' +
              'title="Artefato interativo (preview)"></iframe>' +
          '</div>' +
          (cap ? '<figcaption class="artefact-caption" style="margin:.7rem 0 0;font-family:var(--serif);font-weight:300;font-style:italic;font-size:.85rem;color:var(--text-mute);line-height:1.65">' + sanitize(cap) + '</figcaption>' : '') +
        '</div>';
      }
      case 'statistics': {
        // Reusa o renderer do aluno (window.renderStatsChart) — mesmo SVG
        // que sai pro estudante aparece na pré-visualização do admin.
        const charts = Array.isArray(c.charts) ? c.charts : [];
        if(!charts.length){
          return '<p class="s-body" style="color:var(--text-mute);font-style:italic">Sem gráficos.</p>';
        }
        if(typeof window !== 'undefined' && typeof window.renderStatsChart === 'function'){
          return '<div class="statistics-block"><div class="stats-charts">' +
            charts.map(window.renderStatsChart).join('') +
          '</div></div>';
        }
        // Fallback (sem renderStatsChart disponível): só lista títulos
        return '<ul style="margin:0;padding-left:1rem;font-family:var(--sans);font-size:.85rem;color:var(--text-dim)">' +
          charts.map(function(ch){ return '<li>' + e(ch.title || '(sem título)') + ' <span style="opacity:.6">[' + e(ch.type || '?') + ']</span></li>'; }).join('') +
        '</ul>';
      }
      // ───────── ATIVIDADE DE IDIOMA (fase A1, 2026-10-03) ─────────
      // Preview do admin: os itens como o aluno os vê, mais o gabarito em cinza.
      // A tela do aluno (Blocks.lang_exercise no index) tem a interação; aqui é só leitura.
      case 'lang_exercise': {
        const L = _laLang;
        const mod = c.modalidade || 'lacunas';
        const itens = _lbParseList(c.itens);
        const rot = { lacunas: 'Lacunas', ordenar: 'Ordenar frase', certo_errado: 'Certo ou errado', traducao: (c.direcao === 'para_idioma' ? 'Versão' : 'Tradução'), corrigir: 'Corrigir frases', parafrase: 'Paráfrase', abertas: 'Questões abertas' };
        // o texto da atividade vem antes do enunciado, como na prova
        const cab = '<div class="la-pv-cab"><span class="la-pv-mod">' + e(rot[mod] || mod) + '</span></div>'
          + L.textoHtml(c.texto)
          + (c.enunciado ? '<p class="la-pv-enun">' + e(c.enunciado) + '</p>' : '');
        const corpo = itens.map(function(it, i){
          if(!it) return '';
          const n = '<span class="la-pv-n">' + (i + 1) + '.</span> ';
          if(mod === 'lacunas'){
            const segs = L.lacunas(it.texto || '');
            const html = segs.map(function(sg){ return sg.gap ? '<span class="la-pv-gap">' + e(sg.aceitas[0] || '') + '</span>' : e(sg.texto); }).join('');
            return '<div class="la-pv-item">' + n + html + (it.explicacao ? '<div class="la-pv-key">' + e(it.explicacao) + '</div>' : '') + '</div>';
          }
          if(mod === 'ordenar'){
            const pal = L.embaralhar(L.palavras(it.frase || ''), String(it.id || i));
            return '<div class="la-pv-item">' + n + pal.map(function(w){ return '<span class="la-pv-chip">' + e(w) + '</span>'; }).join(' ') + '<div class="la-pv-key">Ordem certa: ' + e(it.frase || '') + '</div></div>';
          }
          if(mod === 'certo_errado'){
            return '<div class="la-pv-item">' + n + _laLang.afirmacaoHtml(it.afirmacao) + '<div class="la-pv-key">Gabarito: ' + (it.gabarito === 'E' ? 'Errado' : 'Certo') + (it.explicacao ? ' · ' + e(it.explicacao) : '') + '</div></div>';
          }
          const enun = it.trecho || it.frase || it.pergunta || '';
          return '<div class="la-pv-item">' + n + e(enun) + (it.instrucao ? ' <em class="la-pv-instr">' + e(it.instrucao) + '</em>' : '') +
            '<div class="la-pv-caixa">Resposta do aluno</div>' + (it.modelo ? '<div class="la-pv-key">Referência: ' + e(it.modelo) + '</div>' : '') + '</div>';
        }).join('');
        const vazio = itens.length ? '' : '<p class="s-body" style="color:var(--text-mute);font-style:italic">Nenhum exercício ainda. Use "+ Exercício" ou "Colar vários".</p>';
        return '<div class="la-pv">' + cab + corpo + vazio + '</div>';
      }

      default:
        return '<p class="s-body" style="color:var(--text-mute);font-style:italic">Tipo de bloco não suportado: ' + e(block.type) + '</p>';
    }
  }

  /* ─────────── STATISTICS — gráficos SVG (pizza, barras, linha) ───────────
     Compartilhado entre o aluno e o admin (preview). Sem dependências
     externas; tudo via SVG inline + tokens do design system. */
  const STATS_PALETTE = ['#c39364','#5db8a3','#8fa4d6','#d6a565','#a07cbf','#7ab98f','#d68a8a','#b9b0ff'];
  function _statsColor(i){ return STATS_PALETTE[i % STATS_PALETTE.length]; }
  function _statsNum(v){ const n = parseFloat(v); return isFinite(n) ? n : 0; }
  function _statsEscAttr(s){ return String(s||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function _statsEscTxt(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  function _statsRenderPie(slices){
    const data = (slices || []).map(function(sl, i){
      return { label: sl.label || '', value: Math.max(0, _statsNum(sl.value)), color: sl.color || _statsColor(i) };
    }).filter(function(d){ return d.value > 0; });
    const total = data.reduce(function(s, d){ return s + d.value; }, 0);
    if(total <= 0) return '<div class="stats-empty">Sem dados</div>';
    const size = 240, cx = size/2, cy = size/2, r = 105;
    let start = -Math.PI/2;
    const arcs = data.map(function(d){
      const frac = d.value / total;
      const angle = frac * Math.PI * 2;
      const pct = Math.round(frac*100);
      const tipLab = _statsEscAttr(d.label);
      const tipVal = _statsEscAttr(d.value + ' (' + pct + '%)');
      if(data.length === 1){
        return '<circle class="stats-slice" data-tip-lab="' + tipLab + '" data-tip-val="' + tipVal + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + _statsEscAttr(d.color) + '" stroke="var(--bg-card,#0e0f12)" stroke-width="2"></circle>';
      }
      const end = start + angle;
      const x1 = cx + r * Math.cos(start);
      const y1 = cy + r * Math.sin(start);
      const x2 = cx + r * Math.cos(end);
      const y2 = cy + r * Math.sin(end);
      const large = angle > Math.PI ? 1 : 0;
      const path = 'M' + cx + ',' + cy + ' L' + x1.toFixed(2) + ',' + y1.toFixed(2) +
                   ' A' + r + ',' + r + ' 0 ' + large + ' 1 ' + x2.toFixed(2) + ',' + y2.toFixed(2) + ' Z';
      start = end;
      return '<path class="stats-slice" data-tip-lab="' + tipLab + '" data-tip-val="' + tipVal + '" d="' + path + '" fill="' + _statsEscAttr(d.color) + '" stroke="var(--bg-card,#0e0f12)" stroke-width="2"></path>';
    }).join('');
    const legend = data.map(function(d){
      const pct = Math.round((d.value / total) * 100);
      return '<li><span class="stats-leg-sw" style="background:' + _statsEscAttr(d.color) + '"></span><span class="stats-leg-lab">' + _statsEscTxt(d.label) + '</span><span class="stats-leg-val">' + pct + '%</span></li>';
    }).join('');
    return '<svg viewBox="0 0 ' + size + ' ' + size + '" class="stats-svg stats-pie" role="img" aria-label="Gráfico de pizza">' + arcs + '</svg>' +
      '<ul class="stats-legend">' + legend + '</ul>';
  }

  function _statsRenderBar(xLabels, series, orientation){
    const isH = orientation === 'horizontal';
    const labels = xLabels || [];
    const ss = (series || []).map(function(s, i){
      return { label: s.label || '', color: s.color || _statsColor(i), values: (s.values || []).map(_statsNum) };
    });
    const allVals = ss.reduce(function(acc, s){ return acc.concat(s.values); }, []);
    const maxV = Math.max.apply(null, [0].concat(allVals));
    if(maxV <= 0 || labels.length === 0 || ss.length === 0) return '<div class="stats-empty">Sem dados</div>';

    if(!isH){
      const width = 420, height = 260;
      const pad = { left:36, right:14, top:14, bottom:38 };
      const cw = width - pad.left - pad.right;
      const ch = height - pad.top - pad.bottom;
      const colW = cw / labels.length;
      const nS = ss.length;
      const groupW = colW * 0.72;
      const barW = groupW / nS;
      const gap = (colW - groupW) / 2;
      const ticks = 4;

      const bars = ss.map(function(s, sIdx){
        return s.values.map(function(v, cIdx){
          const val = Math.max(0, v);
          const h = (val / maxV) * ch;
          const x = pad.left + cIdx * colW + gap + sIdx * barW;
          const y = pad.top + (ch - h);
          const tipLab = _statsEscAttr(s.label + ' · ' + labels[cIdx]);
          const tipVal = _statsEscAttr(String(val));
          return '<rect class="stats-bar-rect" data-tip-lab="' + tipLab + '" data-tip-val="' + tipVal + '" x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + (barW * 0.92).toFixed(2) + '" height="' + h.toFixed(2) + '" fill="' + _statsEscAttr(s.color) + '" rx="2"></rect>';
        }).join('');
      }).join('');

      const grid = []; for(let i=0;i<=ticks;i++){
        const y = pad.top + ch - (i/ticks) * ch;
        const v = maxV * i / ticks;
        const lbl = v >= 100 ? v.toFixed(0) : v.toFixed(v % 1 === 0 ? 0 : 1);
        grid.push('<line x1="' + pad.left + '" y1="' + y.toFixed(2) + '" x2="' + (width - pad.right) + '" y2="' + y.toFixed(2) + '" class="stats-grid"/>' +
                  '<text x="' + (pad.left - 6) + '" y="' + (y + 3).toFixed(2) + '" class="stats-axis-y" text-anchor="end">' + _statsEscTxt(lbl) + '</text>');
      }
      const xAxis = labels.map(function(lab, i){
        const x = pad.left + i * colW + colW/2;
        return '<text x="' + x.toFixed(2) + '" y="' + (height - pad.bottom + 18) + '" class="stats-axis-x" text-anchor="middle">' + _statsEscTxt(lab) + '</text>';
      }).join('');

      return '<svg viewBox="0 0 ' + width + ' ' + height + '" class="stats-svg stats-bar stats-bar-v" role="img">' +
        grid.join('') +
        '<line x1="' + pad.left + '" y1="' + pad.top + '" x2="' + pad.left + '" y2="' + (height - pad.bottom) + '" class="stats-axis"/>' +
        '<line x1="' + pad.left + '" y1="' + (height - pad.bottom) + '" x2="' + (width - pad.right) + '" y2="' + (height - pad.bottom) + '" class="stats-axis"/>' +
        bars + xAxis +
      '</svg>' + _statsRenderSeriesLegend(ss);
    } else {
      const width = 420, height = Math.max(220, 40 + labels.length * 38);
      const pad = { left:90, right:18, top:14, bottom:30 };
      const cw = width - pad.left - pad.right;
      const chH = height - pad.top - pad.bottom;
      const rowH = chH / labels.length;
      const nS = ss.length;
      const groupH = rowH * 0.7;
      const barH = groupH / nS;
      const gap = (rowH - groupH) / 2;
      const ticks = 4;

      const grid = []; for(let i=1;i<=ticks;i++){
        const x = pad.left + (i/ticks) * cw;
        const v = maxV * i / ticks;
        const lbl = v >= 100 ? v.toFixed(0) : v.toFixed(v % 1 === 0 ? 0 : 1);
        grid.push('<line x1="' + x.toFixed(2) + '" y1="' + pad.top + '" x2="' + x.toFixed(2) + '" y2="' + (height - pad.bottom) + '" class="stats-grid"/>' +
                  '<text x="' + x.toFixed(2) + '" y="' + (height - pad.bottom + 16) + '" class="stats-axis-x" text-anchor="middle">' + _statsEscTxt(lbl) + '</text>');
      }
      const bars = ss.map(function(s, sIdx){
        return s.values.map(function(v, rIdx){
          const val = Math.max(0, v);
          const w = (val / maxV) * cw;
          const y = pad.top + rIdx * rowH + gap + sIdx * barH;
          const tipLab = _statsEscAttr(s.label + ' · ' + labels[rIdx]);
          const tipVal = _statsEscAttr(String(val));
          return '<rect class="stats-bar-rect" data-tip-lab="' + tipLab + '" data-tip-val="' + tipVal + '" x="' + pad.left + '" y="' + y.toFixed(2) + '" width="' + w.toFixed(2) + '" height="' + (barH * 0.92).toFixed(2) + '" fill="' + _statsEscAttr(s.color) + '" rx="2"></rect>';
        }).join('');
      }).join('');
      const yAxis = labels.map(function(lab, i){
        const y = pad.top + i * rowH + rowH/2 + 4;
        return '<text x="' + (pad.left - 8) + '" y="' + y.toFixed(2) + '" class="stats-axis-y" text-anchor="end">' + _statsEscTxt(lab) + '</text>';
      }).join('');

      return '<svg viewBox="0 0 ' + width + ' ' + height + '" class="stats-svg stats-bar stats-bar-h" role="img">' +
        grid.join('') +
        '<line x1="' + pad.left + '" y1="' + pad.top + '" x2="' + pad.left + '" y2="' + (height - pad.bottom) + '" class="stats-axis"/>' +
        '<line x1="' + pad.left + '" y1="' + (height - pad.bottom) + '" x2="' + (width - pad.right) + '" y2="' + (height - pad.bottom) + '" class="stats-axis"/>' +
        bars + yAxis +
      '</svg>' + _statsRenderSeriesLegend(ss);
    }
  }

  function _statsRenderLine(xLabels, series, fill){
    const labels = xLabels || [];
    const ss = (series || []).map(function(s, i){
      return { label: s.label || '', color: s.color || _statsColor(i), values: (s.values || []).map(_statsNum) };
    });
    const allVals = ss.reduce(function(acc, s){ return acc.concat(s.values); }, []);
    const maxV = Math.max.apply(null, [0].concat(allVals));
    if(maxV <= 0 || labels.length === 0 || ss.length === 0) return '<div class="stats-empty">Sem dados</div>';

    const width = 420, height = 260;
    const pad = { left:36, right:14, top:14, bottom:38 };
    const cw = width - pad.left - pad.right;
    const ch = height - pad.top - pad.bottom;
    const n = labels.length;
    const stepX = n > 1 ? cw / (n - 1) : 0;
    const ticks = 4;

    function point(cIdx, val){
      const x = pad.left + (n > 1 ? cIdx * stepX : cw/2);
      const y = pad.top + ch - (val / maxV) * ch;
      return [x, y];
    }

    const grid = []; for(let i=0;i<=ticks;i++){
      const y = pad.top + ch - (i/ticks) * ch;
      const v = maxV * i / ticks;
      const lbl = v >= 100 ? v.toFixed(0) : v.toFixed(v % 1 === 0 ? 0 : 1);
      grid.push('<line x1="' + pad.left + '" y1="' + y.toFixed(2) + '" x2="' + (width - pad.right) + '" y2="' + y.toFixed(2) + '" class="stats-grid"/>' +
                '<text x="' + (pad.left - 6) + '" y="' + (y + 3).toFixed(2) + '" class="stats-axis-y" text-anchor="end">' + _statsEscTxt(lbl) + '</text>');
    }
    const layers = ss.map(function(s){
      const pts = s.values.map(function(v, cIdx){ return point(cIdx, Math.max(0, v)); });
      const lineD = pts.map(function(p, i){ return (i === 0 ? 'M' : 'L') + p[0].toFixed(2) + ',' + p[1].toFixed(2); }).join(' ');
      let area = '';
      if(fill && pts.length > 0){
        const baseY = pad.top + ch;
        const first = pts[0], last = pts[pts.length - 1];
        const areaD = 'M' + first[0].toFixed(2) + ',' + baseY.toFixed(2) +
                      ' ' + pts.map(function(p, i){ return (i === 0 ? 'L' : 'L') + p[0].toFixed(2) + ',' + p[1].toFixed(2); }).join(' ') +
                      ' L' + last[0].toFixed(2) + ',' + baseY.toFixed(2) + ' Z';
        area = '<path d="' + areaD + '" fill="' + _statsEscAttr(s.color) + '" fill-opacity=".18"/>';
      }
      const dots = pts.map(function(p, i){
        const tipLab = _statsEscAttr(s.label + ' · ' + labels[i]);
        const tipVal = _statsEscAttr(String(s.values[i]));
        return '<circle class="stats-line-dot" data-tip-lab="' + tipLab + '" data-tip-val="' + tipVal + '" cx="' + p[0].toFixed(2) + '" cy="' + p[1].toFixed(2) + '" r="3.5" fill="' + _statsEscAttr(s.color) + '" stroke="var(--bg-card,#0e0f12)" stroke-width="1.5"></circle>';
      }).join('');
      return area + '<path class="stats-line-path" d="' + lineD + '" fill="none" stroke="' + _statsEscAttr(s.color) + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' + dots;
    }).join('');

    const xAxis = labels.map(function(lab, i){
      const x = pad.left + (n > 1 ? i * stepX : cw/2);
      return '<text x="' + x.toFixed(2) + '" y="' + (height - pad.bottom + 18) + '" class="stats-axis-x" text-anchor="middle">' + _statsEscTxt(lab) + '</text>';
    }).join('');

    return '<svg viewBox="0 0 ' + width + ' ' + height + '" class="stats-svg stats-line" role="img">' +
      grid.join('') +
      '<line x1="' + pad.left + '" y1="' + pad.top + '" x2="' + pad.left + '" y2="' + (height - pad.bottom) + '" class="stats-axis"/>' +
      '<line x1="' + pad.left + '" y1="' + (height - pad.bottom) + '" x2="' + (width - pad.right) + '" y2="' + (height - pad.bottom) + '" class="stats-axis"/>' +
      layers + xAxis +
    '</svg>' + _statsRenderSeriesLegend(ss);
  }

  function _statsRenderSeriesLegend(ss){
    if(!ss || ss.length === 0) return '';
    return '<ul class="stats-legend stats-legend-series">' + ss.map(function(s){
      return '<li><span class="stats-leg-sw" style="background:' + _statsEscAttr(s.color) + '"></span><span class="stats-leg-lab">' + _statsEscTxt(s.label) + '</span></li>';
    }).join('') + '</ul>';
  }

  // Renderiza um chart inteiro. O SVG já vem com a legenda concatenada
  // (do _statsRenderPie/Bar/Line). Pra controlar a posição da legenda
  // em cada layout (no centered ela fica ENTRE gráfico e descrição),
  // separamos svg "puro" e a legenda HTML antes de remontar.
  function _statsSplitSvgAndLegend(svgWithLegend){
    // procura a primeira tag <ul ... class="stats-legend"...> — toda
    // legenda renderizada termina o SVG e vem o <ul>. Se não acha, retorna
    // svg só.
    const m = svgWithLegend.match(/^([\s\S]*?<\/svg>)([\s\S]*)$/);
    if(!m) return { svg: svgWithLegend, legend: '' };
    return { svg: m[1], legend: m[2] || '' };
  }

  function _statsRenderChart(ch){
    let svgRaw = '';
    if(ch.type === 'pie'){ svgRaw = _statsRenderPie(ch.slices); }
    else if(ch.type === 'line'){ svgRaw = _statsRenderLine(ch.xLabels, ch.series, !!ch.fill); }
    else if(ch.type === 'bar'){ svgRaw = _statsRenderBar(ch.xLabels, ch.series, ch.orientation || 'vertical'); }
    else { svgRaw = '<div class="stats-empty">Tipo desconhecido</div>'; }

    const { svg, legend } = _statsSplitSvgAndLegend(svgRaw);
    const layout = (ch.layout === 'centered') ? 'centered' : 'side';
    const title  = ch.title ? '<div class="stats-chart-title">' + escHtml(ch.title) + '</div>' : '';
    const desc   = ch.description ? '<div class="stats-chart-desc">' + _lbSanitizeRichHTML(ch.description) + '</div>' : '';

    if(layout === 'centered'){
      // Centralizado: título → gráfico centralizado → legenda → descrição.
      return '<article class="stats-chart stats-chart--centered">' +
        title +
        '<div class="stats-chart-viz">' + svg + '</div>' +
        (legend ? '<div class="stats-chart-legend-wrap">' + legend + '</div>' : '') +
        (desc ? '<div class="stats-chart-text">' + desc + '</div>' : '') +
      '</article>';
    }
    // Side (padrão): descrição esquerda, gráfico+legenda direita.
    return '<article class="stats-chart stats-chart--side">' +
      '<div class="stats-chart-text">' + title + desc + '</div>' +
      '<div class="stats-chart-viz">' + svg + (legend ? legend : '') + '</div>' +
    '</article>';
  }
  // Exporta no escopo global pra index.html (Blocks.statistics) consumir.
  global.renderStatsChart = _statsRenderChart;

  /* ─────────── card completo (header + corpo) ─────────── */
  function renderLearningBlock(block){
    if(!block) return '';
    const e = escHtml;
    const typeLabel = rotuloDoBloco(block);
    const desc = block.description ? '<p class="card-body" style="font-size:.85rem;margin-top:.3rem">' + e(block.description) + '</p>' : '';
    return '<article class="card" data-block-id="' + attrHtml(block.id) + '" data-block-type="' + attrHtml(block.type) + '" style="margin-bottom:1.4rem;padding:1.4rem 1.6rem;position:relative">' +
      '<div style="position:absolute;top:.7rem;right:.8rem;display:flex;gap:.4rem">' +
        '<button class="btn btn-ghost btn-sm" data-bookmark-block="' + attrHtml(block.id) + '" title="Ler depois">⏱ ler depois</button>' +
        '<button class="btn btn-ghost btn-sm" data-mark-block="' + attrHtml(block.id) + '" title="Marcar">★ marcar</button>' +
      '</div>' +
      '<header style="margin-bottom:.8rem;padding-right:11rem">' +
        '<span class="card-label">' + e(typeLabel) + '</span>' +
        (block.title ? '<h3 class="card-title" style="margin-top:.3rem">' + e(block.title) + '</h3>' : '') +
        desc +
      '</header>' +
      '<div>' + renderLearningBlockBody(block) + '</div>' +
    '</article>';
  }

  /* ─────────── handler global do carrossel (instalado uma vez) ─────────── */
  if(typeof document !== 'undefined' && !global._slideCarouselBound){
    global._slideCarouselBound = true;
    document.addEventListener('click', function(e){
      const carousel = e.target.closest('[data-carousel]');
      if(!carousel) return;
      const isPrev = e.target.closest('[data-prev]');
      const isNext = e.target.closest('[data-next]');
      if(!isPrev && !isNext) return;
      let idx = parseInt(carousel.dataset.idx, 10) || 0;
      const total = parseInt(carousel.dataset.total, 10) || 0;
      if(!total) return;
      idx = isPrev ? (idx - 1 + total) % total : (idx + 1) % total;
      carousel.dataset.idx = idx;
      carousel.querySelectorAll('[data-slide]').forEach(function(s){
        s.style.display = (parseInt(s.dataset.slide, 10) === idx) ? 'block' : 'none';
      });
      const pos = carousel.querySelector('[data-pos]');
      if(pos) pos.textContent = idx + 1;
    });
  }

  /* ─────────── ATIVIDADE DE IDIOMA — regras puras compartilhadas ───────────
     Lacunas: "Marie [es|está] de Francia" → segmentos de texto e lacunas com as
     respostas aceitas. Normalização e comparação valem no aluno (correção na
     hora) e no preview do admin; mudou aqui, mudou nos dois. */
  const _laLang = {
    lacunas: function(texto){
      const out = []; const re = /\[([^\[\]]+)\]/g; let last = 0; let m;
      const t = String(texto || '');
      while((m = re.exec(t))){
        if(m.index > last) out.push({ gap: false, texto: t.slice(last, m.index) });
        const aceitas = m[1].split('|').map(function(x){ return x.trim(); }).filter(Boolean);
        out.push({ gap: true, aceitas: aceitas.length ? aceitas : [m[1].trim()] });
        last = m.index + m[0].length;
      }
      if(last < t.length) out.push({ gap: false, texto: t.slice(last) });
      return out;
    },
    normalizar: function(s, ignorarAcentos){
      let v = String(s == null ? '' : s).replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
      if(ignorarAcentos) v = v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      return v;
    },
    // Resposta bate com alguma das aceitas? Pontuação final solta ("estación." × "estación") não derruba.
    confere: function(resposta, aceitas, ignorarAcentos){
      const tira = function(x){ return _laLang.normalizar(x, ignorarAcentos).replace(/[.,;:!?¡¿]+$/g, '').trim(); };
      const r = tira(resposta);
      if(!r) return false;
      return (aceitas || []).some(function(a){ return tira(a) === r; });
    },
    palavras: function(frase){ return String(frase || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean); },
    // Embaralha de forma determinística (mesma semente, mesma ordem) e nunca
    // devolve a ordem original quando há 2 palavras ou mais.
    embaralhar: function(palavras, semente){
      const arr = palavras.slice(); if(arr.length < 2) return arr;
      let h = 2166136261; const sStr = String(semente || 'x');
      for(let i = 0; i < sStr.length; i++){ h ^= sStr.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
      const rnd = function(){ h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
      for(let tent = 0; tent < 8; tent++){
        for(let i = arr.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
        if(arr.join(' ') !== palavras.join(' ')) return arr;
      }
      return arr.reverse();
    },
    // Afirmação de certo ou errado em HTML seguro: tudo escapado, menos o negrito da forma proposta,
    // <b>…</b>, como na prova. Negrito sem par fica como texto, para não vazar para o resto da página.
    afirmacaoHtml: function(s){
      const h = String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const abre = (h.match(/&lt;b&gt;/gi) || []).length, fecha = (h.match(/&lt;\/b&gt;/gi) || []).length;
      return abre && abre === fecha ? h.replace(/&lt;b&gt;/gi, '<strong>').replace(/&lt;\/b&gt;/gi, '</strong>') : h;
    },
    // Ordem montada pelo aluno bate com a frase (ou com uma das aceitas)?
    confereOrdem: function(montada, frase, aceitas, ignorarAcentos){
      const alvo = [frase].concat(String(aceitas || '').split('|')).map(function(x){ return x.trim(); }).filter(Boolean);
      return _laLang.confere(montada, alvo, ignorarAcentos);
    },
    // Regra que um item treina: "<id do bloco de gramática>:<id do parágrafo>", gravada pelo editor.
    regraRef: function(s){
      const m = /^([^:\s]+):(\S+)$/.exec(String(s == null ? '' : s).trim());
      return m ? { bloco: m[1], paragrafo: m[2] } : null;
    },
    // Tópicos de um bloco de gramática, na ordem do bloco: os parágrafos com título, menos o resumo
    // (marcado pela explicação gerada). Bloco escrito só com subtítulos: os subtítulos. Bloco de um
    // tópico só (o título do bloco é o tópico, como "1.1. A palavra e suas partes", e os parágrafos
    // não têm título): o próprio bloco, com o título dele.
    topicosGramatica: function(content, tituloBloco){
      const pars = (content && Array.isArray(content.paragraphs)) ? content.paragraphs : [];
      const comTitulo = function(p){ return p && p.id != null && String(p.title || '').trim(); };
      let lista = pars.filter(function(p){ return comTitulo(p) && p.kind !== 'subtitle' && !p.resumo; });
      if(!lista.length) lista = pars.filter(function(p){ return comTitulo(p) && p.kind === 'subtitle'; });
      const tb = String(tituloBloco == null ? '' : tituloBloco).trim();
      if(!lista.length && tb && pars.length && pars[0] && pars[0].id != null) return [{ pid: String(pars[0].id), titulo: tb }];
      return lista.map(function(p){ return { pid: String(p.id), titulo: String(p.title).trim() }; });
    },
    // Texto da atividade (o texto da questão, como na prova): content.texto = { titulo, paragrafos,
    // formato, autor, fonte }. Parágrafos em texto simples; no diálogo, "Nome: fala".
    textoParagrafos: function(texto){
      return (texto && Array.isArray(texto.paragrafos))
        ? texto.paragrafos.map(function(p){ return String(p == null ? '' : p).replace(/\s+/g, ' ').trim(); }).filter(Boolean)
        : [];
    },
    // O mesmo HTML no aluno e no preview do admin: título, parágrafos numerados (os itens de certo ou
    // errado citam os parágrafos) e a fonte. opts.botao: o botão de recolher (só no aluno);
    // opts.recolhido: o texto começa recolhido.
    textoHtml: function(texto, opts){
      opts = opts || {};
      const pars = _laLang.textoParagrafos(texto);
      if(!pars.length) return '';
      const esc = function(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
      const dialogo = texto.formato === 'dialogo';
      const par = function(p){
        const m = dialogo ? /^([^:]{1,40}):\s+([\s\S]+)$/.exec(p) : null;
        return m ? '<strong>' + esc(m[1]) + ':</strong> ' + esc(m[2]) : esc(p);
      };
      const credito = [texto.autor, texto.fonte].map(function(x){ return String(x == null ? '' : x).trim(); }).filter(Boolean).join('. ');
      // texto do Ubique News: o link da notícia, para o aluno continuar lendo lá; o resumo chama para a completa
      const o = texto.origem || {};
      const nid = o.modo === 'noticia' ? String(o.noticia_id || '') : '';
      let link = /^[A-Za-z0-9_-]{8,64}$/.test(nid) ? '<a href="https://ubiquenews.com/noticia/' + encodeURIComponent(nid) + '" target="_blank" rel="noopener">'
        + (o.parte === 'resumo' ? 'Ler a notícia completa no Ubique News' : 'Ver a notícia no Ubique News') + '</a>' : '';
      // texto autêntico: o link da fonte e a licença, como a licença pede
      if(o.modo === 'autentico' && /^https:\/\//.test(String(o.url || ''))){
        const nome = esc(o.fonte_nome || 'a fonte'), lic = o.licenca || {};
        link = '<a href="' + esc(o.url) + '" target="_blank" rel="noopener">' + (o.trecho ? 'Ler o texto completo em ' : 'Ver em ') + nome + '</a>'
          + (lic.nome ? '. Licença: ' + (/^https:\/\//.test(String(lic.url || '')) ? '<a href="' + esc(lic.url) + '" target="_blank" rel="noopener">' + esc(lic.nome) + '</a>' : esc(lic.nome)) : '')
          + (lic.aviso ? '. ' + esc(lic.aviso) : '');
      }
      const fechado = !!opts.recolhido;
      return '<div class="la-texto' + (fechado ? ' is-recolhido' : '') + (dialogo ? ' is-dialogo' : '') + '" data-la-texto>'
        + '<div class="la-texto-head"><span class="la-texto-rot">Texto</span>'
        + (String(texto.titulo || '').trim() ? '<span class="la-texto-tit">' + esc(String(texto.titulo).trim()) + '</span>' : '')
        + (opts.botao ? '<button type="button" class="la-link la-texto-toggle" data-la-texto-toggle aria-expanded="' + (fechado ? 'false' : 'true') + '">' + (fechado ? 'Mostrar o texto' : 'Recolher o texto') + '</button>' : '')
        + '</div>'
        + '<div class="tb-body la-texto-corpo">'
        + pars.map(function(p, i){ return '<div class="la-texto-par"><span class="la-texto-n" aria-hidden="true">' + (i + 1) + '</span><p>' + par(p) + '</p></div>'; }).join('')
        + ((credito || link) ? '<p class="la-texto-fonte">' + esc(credito) + (credito && link ? '. ' : '') + link + '</p>' : '')
        + '</div></div>';
    }
  };

  /* ─────────── Fórmulas em LaTeX no texto ($...$ e $$...$$, como no AI Studio) ─────────── */
  // ── Núcleo sem DOM (o mesmo texto vai para a função do servidor gerar-leitura) ──
  // Divide um texto em pedaços { t: texto } ou { tex, display, fonte }.
  // Regras: \$ é cifrão de verdade; $$...$$ e \[...\] ficam sozinhas; $...$ e \(...\) no meio da
  // frase. "R$ 10" continua dinheiro: o $ só abre fórmula se não vier depois de letra, número ou
  // barra e se vier colado no que segue; o de fechamento vem colado no que antecede e não antes
  // de número (assim "custa $5 e $10" também não vira fórmula).
  function _fmAlnum(c){ return !!c && /[0-9A-Za-zÀ-ÿ]/.test(c); }
  function _fmEspaco(c){ return !c || /\s/.test(c); }
  function fmPartes(s){
    s = String(s == null ? '' : s);
    const out = []; let buf = '', i = 0;
    const n = s.length;
    const solta = function(){ if(buf){ out.push({ t: buf }); buf = ''; } };
    const poe = function(tex, display, fonte){ solta(); out.push({ tex: tex.trim(), display: display, fonte: fonte }); };
    while(i < n){
      const c = s[i];
      if(c === '\\' && s[i + 1] === '$'){ buf += '$'; i += 2; continue; }
      if(c === '\\' && (s[i + 1] === '(' || s[i + 1] === '[')){
        const fecha = s[i + 1] === '(' ? '\\)' : '\\]';
        const j = s.indexOf(fecha, i + 2);
        if(j > i + 2 && s.slice(i + 2, j).trim()){ poe(s.slice(i + 2, j), s[i + 1] === '[', s.slice(i, j + 2)); i = j + 2; continue; }
        buf += c; i++; continue;
      }
      if(c === '$'){
        const ant = i > 0 ? s[i - 1] : '';
        if(s[i + 1] === '$'){
          if(!_fmAlnum(ant) && ant !== '\\'){
            const j = s.indexOf('$$', i + 2);
            if(j > i + 2 && s.slice(i + 2, j).trim()){ poe(s.slice(i + 2, j), true, s.slice(i, j + 2)); i = j + 2; continue; }
          }
          buf += '$$'; i += 2; continue;
        }
        const prox = s[i + 1];
        if(!_fmAlnum(ant) && ant !== '\\' && prox && !_fmEspaco(prox)){
          let j = i + 1, achou = -1;
          while(j < n && j - i <= 800){
            j = s.indexOf('$', j);
            if(j < 0) break;
            if(s[j - 1] === '\\'){ j++; continue; }                  // \$ dentro da fórmula
            if(s[j + 1] === '$'){ j += 2; continue; }                 // $$ não fecha fórmula do meio da frase
            if(!_fmEspaco(s[j - 1]) && !/[0-9]/.test(s[j + 1] || '')){ achou = j; break; }
            j++;
          }
          // fórmula do meio da frase não tem outro $ solto dentro nem parágrafo em branco
          const miolo = achou > i + 1 ? s.slice(i + 1, achou) : '';
          if(miolo && miolo.indexOf('\n\n') < 0 && !/(^|[^\\])\$/.test(miolo)){ poe(miolo, false, s.slice(i, achou + 1)); i = achou + 1; continue; }
        }
        buf += c; i++; continue;
      }
      buf += c; i++;
    }
    solta();
    return out;
  }
  function fmTem(s){ s = String(s || ''); return /\$|\\\(|\\\[/.test(s) && fmPartes(s).some(function(p){ return p.tex; }); }

  // A fórmula em voz alta, em português: "\frac{\Delta K}{\Delta L}" → "delta K sobre delta L".
  const _FM_GREGO = { alpha:'alfa', beta:'beta', gamma:'gama', Gamma:'gama', delta:'delta', Delta:'delta', epsilon:'épsilon', varepsilon:'épsilon', zeta:'zeta', eta:'eta', theta:'teta', Theta:'teta', vartheta:'teta', iota:'iota', kappa:'capa', lambda:'lambda', Lambda:'lambda', mu:'mi', nu:'ni', xi:'csi', Xi:'csi', pi:'pi', Pi:'pi', rho:'rô', sigma:'sigma', Sigma:'somatório', tau:'tau', upsilon:'úpsilon', phi:'fi', varphi:'fi', Phi:'fi', chi:'qui', psi:'psi', Psi:'psi', omega:'ômega', Omega:'ômega' };
  const _FM_CMD = { times:'vezes', cdot:'vezes', div:'dividido por', pm:'mais ou menos', mp:'menos ou mais', leq:'menor ou igual a', le:'menor ou igual a', leqslant:'menor ou igual a', geq:'maior ou igual a', ge:'maior ou igual a', geqslant:'maior ou igual a', neq:'diferente de', ne:'diferente de', approx:'aproximadamente', equiv:'equivale a', sim:'aproximadamente', propto:'proporcional a', infty:'infinito', to:'tende a', rightarrow:'leva a', longrightarrow:'leva a', Rightarrow:'implica', Longrightarrow:'implica', implies:'implica', leftarrow:'vem de', Leftarrow:'decorre de', leftrightarrow:'equivale a', Leftrightarrow:'se e somente se', iff:'se e somente se', uparrow:'sobe', downarrow:'cai', partial:'derivada parcial de', nabla:'gradiente de', sum:'somatório de', prod:'produtório de', int:'integral de', lim:'limite de', log:'log de', ln:'logaritmo natural de', exp:'exponencial de', max:'máximo de', min:'mínimo de', in:'pertence a', notin:'não pertence a', cup:'união', cap:'interseção', subset:'contido em', subseteq:'contido em', forall:'para todo', exists:'existe', ldots:'e assim por diante', cdots:'e assim por diante', dots:'e assim por diante', prime:'linha', circ:'graus', degree:'graus', '%':'por cento', '$':'cifrão', '&':'e', '#':'número', '_':' ', ',':' ', ';':' ', ':':' ', '!':'', ' ':' ', quad:' ', qquad:' ', left:'', right:'', big:'', Big:'', bigg:'', Bigg:'', bigl:'', bigr:'', displaystyle:'', textstyle:'', limits:'' };
  const _FM_TEXTO = { text:1, mathrm:1, textrm:1, textbf:1, mathbf:1, textit:1, mathit:1, mathsf:1, mathtt:1, operatorname:1, mbox:1, boldsymbol:1, mathcal:1, mathbb:1, bar:1, overline:1, hat:1, widehat:1, tilde:1, vec:1, dot:1, ddot:1, underline:1 };
  const _FM_SINAL = { '=':'igual a', '+':'mais', '-':'menos', '<':'menor que', '>':'maior que', '/':'sobre', '*':'vezes', '→':'leva a', '⇒':'implica', '≤':'menor ou igual a', '≥':'maior ou igual a', '≠':'diferente de', '×':'vezes', '·':'vezes', "'":'linha', '|':'', '&':',', '~':' ' };
  function fmFalado(tex){
    const s = String(tex == null ? '' : tex);
    let i = 0;
    const grupo = function(){              // lê um argumento: {…}, um comando ou um caractere
      while(s[i] === ' ') i++;
      if(s[i] === '{'){
        let nivel = 1, j = i + 1;
        while(j < s.length && nivel){ if(s[j] === '{') nivel++; else if(s[j] === '}') nivel--; j++; }
        const dentro = s.slice(i + 1, j - 1); i = j;
        return fmFalado(dentro);
      }
      if(s[i] === '\\'){ const m = /^\\([A-Za-z]+|.)/.exec(s.slice(i)); i += m ? m[0].length : 1; return m ? palavra(m[1]) : ''; }
      const c = s[i++] || '';
      return _FM_SINAL[c] != null ? _FM_SINAL[c] : c;
    };
    const opcional = function(){           // [n] de \sqrt[n]{x}
      if(s[i] !== '[') return '';
      const j = s.indexOf(']', i); if(j < 0) return '';
      const v = fmFalado(s.slice(i + 1, j)); i = j + 1; return v;
    };
    const palavra = function(cmd){
      if(cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac' || cmd === 'cfrac'){
        const a = grupo().trim(), b = grupo().trim();
        const longo = function(x){ return / sobre |, /.test(x) || x.split(' ').length > 3; };
        return (longo(a) || longo(b)) ? ('a razão entre ' + a + ', e ' + b) : (a + ' sobre ' + b);
      }
      if(cmd === 'sqrt'){ const n = opcional(); const x = grupo(); return n ? ('raiz de índice ' + n + ' de ' + x) : ('raiz quadrada de ' + x); }
      if(_FM_TEXTO[cmd]) return grupo();
      if(_FM_GREGO[cmd]) return _FM_GREGO[cmd];
      if(_FM_CMD[cmd] != null) return _FM_CMD[cmd];
      if(cmd === '\\') return ',';
      return /^[A-Za-z]+$/.test(cmd) ? cmd : '';
    };
    let out = '';
    while(i < s.length){
      const c = s[i];
      if(c === '\\'){ const m = /^\\([A-Za-z]+|.)/.exec(s.slice(i)); i += m ? m[0].length : 1; if(m) out += ' ' + palavra(m[1]) + ' '; continue; }
      if(c === '^'){
        i++; while(s[i] === ' ') i++;
        if(s[i] === '*'){ i++; out += ' estrela '; continue; }            // P^* : o ponto ótimo
        const e = grupo().trim();
        out += e === '2' ? ' ao quadrado ' : e === '3' ? ' ao cubo ' : (e === 'linha' ? ' linha ' : ' elevado a ' + e + ' ');
        continue;
      }
      if(c === '_'){ i++; out += ' ' + grupo() + ' '; continue; }
      if(c === '{'){ out += ' ' + grupo() + ' '; continue; }
      if(c === '}'){ i++; continue; }
      if(c === '(' || c === ')' || c === '[' || c === ']'){ out += ', '; i++; continue; }
      if(_FM_SINAL[c] != null){ out += ' ' + _FM_SINAL[c] + ' '; i++; continue; }
      out += c; i++;
    }
    return out.replace(/\s*,\s*(,\s*)+/g, ', ').replace(/\s+/g, ' ').replace(/ a a razão/g, ' à razão').replace(/\s+([,.;:])/g, '$1').replace(/^[\s,]+|[\s,]+$/g, '');
  }
  // O texto para ouvir: cada fórmula vira a sua fala; o resto fica igual (texto sem fórmula volta idêntico).
  function fmParaLeitura(s){
    s = String(s == null ? '' : s);
    if(!/\$|\\\(|\\\[/.test(s)) return s;
    return fmPartes(s).map(function(p){ return p.tex ? (p.display ? ' ' + fmFalado(p.tex) + '. ' : fmFalado(p.tex)) : p.t; }).join('');
  }

  // ── Desenho (KaTeX) e o que a página precisa ──
  // Cada fórmula vira uma peça fechada: <span class="ubq-math" data-tex data-display> cujo TEXTO é a
  // própria fonte ($x^2$) e cujo desenho fica numa shadow root. O texto do parágrafo é o mesmo com
  // e sem desenho, então grifos e notas (ancorados pela posição das letras) não se deslocam, o tutor
  // e a busca continuam lendo a fórmula como LaTeX, um grifo por cima pega a peça inteira e copiar
  // devolve o LaTeX. A fonte fica num <slot> invisível (recortado, não escondido: o innerText a vê).
  // O KaTeX só é baixado quando aparece fórmula na tela (fica guardado para o modo offline).
  const UbqMath = (function(){
    const BASE = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/';
    const PULA = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, CODE: 1, PRE: 1, KBD: 1, SAMP: 1, NOSCRIPT: 1 };
    let _prom = null, _css = '';
    const _esperando = new Set();
    function _esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    // CSS do KaTeX com o endereço das fontes completo: vai como <style> dentro de cada peça (sem
    // piscar) e uma vez no documento (as fontes só valem declaradas no documento).
    function carregar(){
      if(_prom) return _prom;
      _prom = new Promise(function(resolve, reject){
        const css = fetch(BASE + 'katex.min.css').then(function(r){ return r.text(); }).then(function(t){
          _css = t.replace(/url\((['"]?)fonts\//g, 'url($1' + BASE + 'fonts/');
          const st = document.createElement('style'); st.id = 'ubqKatexCss'; st.textContent = _css;
          document.head.appendChild(st);
        });
        const js = window.katex ? Promise.resolve() : new Promise(function(ok, falha){
          const sc = document.createElement('script');
          sc.src = BASE + 'katex.min.js'; sc.crossOrigin = 'anonymous';
          sc.onload = ok; sc.onerror = falha;
          document.head.appendChild(sc);
        });
        Promise.all([css, js]).then(function(){
          resolve(window.katex);
          _esperando.forEach(function(el){ if(el.isConnected) _pinta(el); });
          _esperando.clear();
        }, function(e){ _prom = null; reject(e); });
      });
      return _prom;
    }
    function html(tex, display){
      try{
        return window.katex.renderToString(String(tex), { displayMode: !!display, throwOnError: false, errorColor: '#e87878', output: 'htmlAndMathml', strict: 'ignore', trust: false });
      }catch(e){ return '<span style="color:#e87878">' + _esc(tex) + '</span>'; }
    }
    // As fórmulas com erro de LaTeX (para o aviso do editor). Vazio se tudo certo ou se o KaTeX não chegou.
    function erros(texto){
      if(!window.katex) return [];
      return fmPartes(texto).filter(function(p){ return p.tex; }).map(function(p){
        try{ window.katex.renderToString(p.tex, { displayMode: p.display, throwOnError: true, strict: 'ignore' }); return null; }
        catch(e){ return { fonte: p.fonte, msg: String(e && e.message || e).replace(/^KaTeX parse error:\s*/, '') }; }
      }).filter(Boolean);
    }
    function _pinta(el){
      const sr = el.shadowRoot; if(!sr) return;
      const disp = el.getAttribute('data-display') === '1';
      const base = ':host{' + (disp ? 'display:block;margin:.7em 0;text-align:center;overflow-x:auto;overflow-y:hidden;' : 'display:inline;') + '}' +
        '.katex{font-size:1.1em}.katex-display{margin:0}.pend{opacity:0}' +
        '.src{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}';
      const fonte = '<span class="src" aria-hidden="true"><slot></slot></span>';   // a fonte ($x$) continua no texto
      if(window.katex && _css){
        sr.innerHTML = '<style>' + _css + base + '</style>' + html(el.getAttribute('data-tex'), disp) + fonte;
      } else {
        sr.innerHTML = '<style>' + base + '</style><span class="pend">' + _esc(el.getAttribute('data-tex')) + '</span>' + fonte;
        _esperando.add(el);
        carregar().catch(function(){ sr.innerHTML = '<style>' + base + '</style><span>' + _esc(el.getAttribute('data-tex')) + '</span>' + fonte; });
      }
    }
    function _peca(p){
      const el = document.createElement('span');
      el.className = 'ubq-math';
      el.setAttribute('data-tex', p.tex);
      el.setAttribute('data-display', p.display ? '1' : '0');
      el.setAttribute('role', 'math');
      el.setAttribute('aria-label', fmFalado(p.tex));
      el.setAttribute('contenteditable', 'false');
      el.textContent = p.fonte;
      if(el.attachShadow){ el.attachShadow({ mode: 'open' }); _pinta(el); }
      return el;
    }
    function _naEdicao(no){ for(let p = no && (no.nodeType === 1 ? no : no.parentElement); p; p = p.parentElement){ if(p.getAttribute('contenteditable') === 'true') return true; } return false; }
    // Troca as fórmulas escritas no texto de `raiz` pelas peças desenhadas. Pula campos de
    // formulário, código e o que já virou fórmula. Áreas editáveis (o caderno) só com
    // { editavel: true }: aí a fórmula onde está o cursor fica como texto até o cursor sair dela,
    // e o cursor é devolvido no mesmo lugar (depois da peça, se estava logo depois da fórmula).
    // Peças que chegaram sem desenho (HTML salvo, copiado) ganham o desenho. Devolve quantas trocou.
    function renderEm(raiz, opc){
      opc = opc || {};
      if(!raiz || !raiz.ownerDocument) return 0;
      if(!opc.editavel && _naEdicao(raiz)) return 0;
      raiz.querySelectorAll && raiz.querySelectorAll('.ubq-math').forEach(function(el){
        if(!el.shadowRoot && el.attachShadow){ el.attachShadow({ mode: 'open' }); _pinta(el); }
      });
      const todo = raiz.textContent || '';
      if(todo.indexOf('$') < 0 && todo.indexOf('\\(') < 0 && todo.indexOf('\\[') < 0) return 0;
      const nos = [];
      const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: function(no){
        for(let p = no.parentElement; p; p = p.parentElement){
          if(PULA[p.tagName] || p.classList.contains('ubq-math')) return NodeFilter.FILTER_REJECT;
          if(!opc.editavel && p.getAttribute('contenteditable') === 'true') return NodeFilter.FILTER_REJECT;
          if(p === raiz) break;
        }
        return /\$|\\\(|\\\[/.test(no.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      } });
      for(let no = w.nextNode(); no; no = w.nextNode()) nos.push(no);
      // cursor (só no modo editável): o nó e a posição dele, para não desenhar a fórmula em edição
      let cNo = null, cOff = -1;
      if(opc.editavel){
        const sel = window.getSelection && window.getSelection();
        if(sel && sel.rangeCount && sel.isCollapsed && sel.anchorNode && sel.anchorNode.nodeType === 3){ cNo = sel.anchorNode; cOff = sel.anchorOffset; }
      }
      let n = 0;
      nos.forEach(function(no){
        const ps = fmPartes(no.nodeValue);
        if(!ps.some(function(p){ return p.tex; })){
          if(opc.editavel) return;   // no caderno, "\$" fica como o aluno escreveu
          // só "\$": vira um cifrão de verdade
          const limpo = ps.map(function(p){ return p.t; }).join('');
          if(limpo !== no.nodeValue) no.nodeValue = limpo;
          return;
        }
        const frag = document.createDocumentFragment();
        let pos = 0, novoCursor = null;
        ps.forEach(function(p){
          const txt = p.tex ? p.fonte : p.t, ini = pos, fim = pos + txt.length; pos = fim;
          const temCursor = no === cNo && cOff > ini && cOff < fim;          // cursor DENTRO desta parte
          if(p.tex && !temCursor){
            const pc = _peca(p); frag.appendChild(pc); n++;
            if(no === cNo && cOff === fim) novoCursor = { depois: pc };
          } else {
            const t = document.createTextNode(txt); frag.appendChild(t);
            if(no === cNo && cOff >= ini && cOff <= fim && !novoCursor) novoCursor = { no: t, off: cOff - ini };
          }
        });
        if(no === cNo && !n) return;
        no.parentNode.replaceChild(frag, no);
        if(novoCursor){
          try{
            const r = document.createRange();
            if(novoCursor.depois) r.setStartAfter(novoCursor.depois); else r.setStart(novoCursor.no, novoCursor.off);
            r.collapse(true);
            const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
          }catch(_){ }
        }
      });
      return n;
    }
    // A peça volta a ser texto ($x^2$): para salvar o caderno sempre como o aluno escreveu e para
    // editar uma fórmula (clique nela). Devolve o nó de texto (do último, se forem várias).
    function desfazer(raiz){
      let ultimo = null;
      if(!raiz) return null;
      const lista = raiz.classList && raiz.classList.contains('ubq-math') ? [raiz] : Array.prototype.slice.call(raiz.querySelectorAll('.ubq-math'));
      lista.forEach(function(el){ const t = document.createTextNode(el.textContent || ''); el.replaceWith(t); ultimo = t; });
      return ultimo;
    }
    // Desenha as fórmulas do que for entrando na página (respostas do tutor, comentários, cards,
    // questões que se redesenham). Áreas editáveis ficam de fora: o caderno cuida das dele.
    function observar(alvo){
      if(!alvo || !window.MutationObserver) return;
      const tem = function(t){ return t && (t.indexOf('$') >= 0 || t.indexOf('\\(') >= 0 || t.indexOf('\\[') >= 0); };
      new MutationObserver(function(muts){
        const vistos = new Set();
        muts.forEach(function(m){
          m.addedNodes.forEach(function(no){
            const el = no.nodeType === 1 ? no : (no.nodeType === 3 ? no.parentElement : null);
            if(!el || vistos.has(el) || (el.classList && el.classList.contains('ubq-math')) || !el.isConnected) return;
            if(!tem(no.textContent) && !(el.querySelector && el.querySelector('.ubq-math'))) return;
            vistos.add(el);
            if(!_naEdicao(el)) renderEm(el);
          });
        });
      }).observe(alvo, { childList: true, subtree: true });
    }
    // Para documentos que serão salvos ou impressos (o "Compilar texto"): o desenho vai também para
    // dentro da peça, que é o que sai no HTML (a shadow root não vai). Chamar com o KaTeX carregado.
    function achatar(raiz){
      if(!raiz || !window.katex) return;
      raiz.querySelectorAll('.ubq-math').forEach(function(el){ el.innerHTML = html(el.getAttribute('data-tex'), el.getAttribute('data-display') === '1'); });
    }
    function cssDocumento(){ return _css; }
    // O manualzinho: como escrever cada tipo de fórmula. Cada item insere o exemplo (data-tex).
    const GUIA = [
      ['No meio da frase', '$P_L = 10$', 'Entre cifrões simples, colados no texto. "R$ 10" continua dinheiro.'],
      ['Sozinha, centralizada', '$$Y = C + I + G$$', 'Entre cifrões duplos.'],
      ['Fração', '$\\frac{a}{b}$', '\\frac{em cima}{embaixo}'],
      ['Potência', '$x^{2}$', 'Mais de um caractere no expoente: entre chaves, como x^{n+1}.'],
      ['Índice (subscrito)', '$P_{L}$', 'Mais de um caractere: entre chaves, como x_{i,t}.'],
      ['Raiz quadrada', '$\\sqrt{x}$', ''],
      ['Raiz de outro índice', '$\\sqrt[3]{x}$', ''],
      ['Variação (delta)', '$\\Delta Q$', '\\Delta maiúsculo; \\delta minúsculo.'],
      ['Letras gregas', '$\\alpha \\; \\beta \\; \\varepsilon \\; \\pi \\; \\sigma$', '\\alpha, \\beta, \\varepsilon, \\pi, \\sigma, \\lambda, \\theta'],
      ['Multiplicação', '$a \\times b \\quad a \\cdot b$', ''],
      ['Comparações', '$x \\leq y \\quad x \\geq y \\quad x \\neq y \\quad x \\approx y$', '\\leq, \\geq, \\neq, \\approx'],
      ['Setas', '$A \\Rightarrow B \\quad P \\uparrow \\; Q \\downarrow$', '\\Rightarrow (implica), \\rightarrow, \\uparrow, \\downarrow'],
      ['Somatório', '$\\sum_{i=1}^{n} x_{i}$', ''],
      ['Derivada', '$\\frac{dY}{dX} \\quad \\frac{\\partial U}{\\partial x}$', '\\partial para derivada parcial'],
      ['Limite', '$\\lim_{x \\to \\infty} f(x)$', ''],
      ['Texto dentro', '$\\text{PIB} = C + I + G$', 'Palavras com acento e espaço: \\text{...}'],
      ['Média (barra) e ótimo (estrela)', '$\\bar{x} \\quad P^{*}$', ''],
      ['Porcentagem', '$10\\%$', 'O % sozinho apaga o resto: escreva \\%.'],
      ['Parênteses que crescem', '$\\left( \\frac{a}{b} \\right)$', '\\left( ... \\right)'],
      ['Exemplo: elasticidade', '$\\varepsilon = \\frac{\\Delta Q / Q}{\\Delta P / P}$', '']
    ];
    // HTML do guia (lista de itens com o desenho, a fonte e a dica). Quem abre decide o que o clique
    // faz com data-tex (inserir no caderno, copiar no admin). Desenhe com renderEm depois de inserir.
    function guiaHtml(){
      return GUIA.map(function(g){
        return '<button type="button" class="ubq-guia-it" data-tex="' + _esc(g[1]) + '">'
          + '<span class="ubq-guia-t">' + _esc(g[0]) + '</span>'
          + '<span class="ubq-guia-ex">' + _esc(g[1]) + '</span>'
          + '<code class="ubq-guia-src">' + _esc(g[1]) + '</code>'
          + (g[2] ? '<span class="ubq-guia-dica">' + _esc(g[2]) + '</span>' : '')
          + '</button>';
      }).join('');
    }
    // Copiar um trecho com fórmula leva o LaTeX ($...$), não o desenho nem um buraco.
    if(typeof document !== 'undefined'){
      document.addEventListener('copy', function(e){
        try{
          const sel = window.getSelection();
          if(!sel || sel.isCollapsed || !sel.rangeCount || !e.clipboardData) return;
          const frag = sel.getRangeAt(0).cloneContents();
          if(!frag.querySelector || !frag.querySelector('.ubq-math')) return;
          frag.querySelectorAll('.ubq-math').forEach(function(m){
            const t = m.getAttribute('data-tex') || '';
            m.replaceWith(document.createTextNode(m.getAttribute('data-display') === '1' ? '$$' + t + '$$' : '$' + t + '$'));
          });
          const div = document.createElement('div'); div.appendChild(frag);
          e.clipboardData.setData('text/plain', div.textContent);
          e.clipboardData.setData('text/html', div.innerHTML);
          e.preventDefault();
        }catch(_){ }
      });
    }
    return { partes: fmPartes, tem: fmTem, falado: fmFalado, paraLeitura: fmParaLeitura, carregar: carregar, renderEm: renderEm, desfazer: desfazer, observar: observar, achatar: achatar, html: html, erros: erros, cssDocumento: cssDocumento, guia: GUIA, guiaHtml: guiaHtml };
  })();
  global.UbqMath = UbqMath;

  /* ─────────── export ─────────── */
  global.LearningBlocks = {
    render:              renderLearningBlock,
    renderBody:          renderLearningBlockBody,
    label:               LearningBlockTypeLabel,
    labelOf:             rotuloDoBloco,
    ehGramatica:         ehGramatica,
    parseList:           _lbParseList,
    embedVideo:          _lbEmbedVideo,
    detectVideo:         _lbDetectVideo,
    driveImageUrl:       _lbDriveImageUrl,
    driveMediaUrl:       _lbDriveMediaUrl,
    renderSlideCarousel: renderSlideCarousel,
    // Y3 — Questões objetivas
    parseQuestionOrigin:      _lbParseQuestionOrigin,
    originToTag:              _lbOriginToTag,
    deriveGroupOrigin:        _lbDeriveGroupOrigin,
    sanitizeRichHTML:         _lbSanitizeRichHTML,
    sanitizeInlineHTML:       _lbSanitizeInlineHTML,
    balanceHTML:              _lbBalanceHTML,
    unbalancedTags:           _lbUnbalancedTags,
    normalizeOrigin:          _lbNormalizeOrigin,
    questionBankIdFromOrigin: _lbQuestionBankIdFromOrigin,
    generateUbiqueQuestionId: _lbGenerateUbiqueQuestionId,
    // Atividade de idioma (regras puras: lacunas, normalização, embaralhar, conferir)
    lang:                     _laLang
  };

})(typeof window !== 'undefined' ? window : this);
