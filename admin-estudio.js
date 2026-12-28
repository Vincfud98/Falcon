/* Falcon · Admin · Estúdio de gravação (SQL 208), 03/12/2026. Fase 1: gravar sozinho. Fase 2 (SQL 210, 04/12/2026): a
   sala com convidados: "Convites para você" (as gravações de outros em que a pessoa foi chamada) e, na super-aba, os
   minutos da sala de vídeo no mês (a franquia grátis da Cloudflare), com aviso aos 80%.
   Os eventos (cada um abre o estúdio, estudio.html?e=<id>, numa aba nova) e as gravações (assistir, baixar, editar os
   dados, ligar a uma unidade, apagar). Serve a três telas:
     - Sala dos professores › Estúdio: o professor vê e cria os dele (o banco só mostra os dele);
     - visita do superadmin à Sala de um professor: os do professor visitado, só para ler e assistir;
     - super-aba Estúdio (equipe do Pedagógico e superadmin): todos, com filtro por professor e matéria e o espaço usado.
   O contexto (quem é o professor, as matérias, as unidades) vem do painel por window._estudioCtx(modo).
   Vimeo (SQL 217, 07/12/2026): cada gravação pronta sobe para o Vimeo da Falcon pela função estudio-vimeo (o Vimeo
   puxa o arquivo sozinho), na pasta escolhida; depois, o link da biblioteca do Vimeo, "Pôr na unidade" (cria o bloco
   de vídeo, para quem edita a matéria) e "Liberar o espaço" (apaga o arquivo da Falcon, só com o vídeo pronto lá).
   Script comum (sem módulo), carregado no fim do admin.html. Expõe window.EstudioAdmin. */
(function(){
  'use strict';

  const CSS = [
    '.est{color:var(--text);font-family:var(--sans);font-weight:300;min-width:0}',
    '.est *,.est *::before,.est *::after{box-sizing:border-box}',
    '.est p{margin:0}',
    '.est svg,.est-modal svg{stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}',
    '.est .est-sec{margin-bottom:2.4rem}',
    '.est .est-sec>.sub-h:first-child{margin-top:0}',
    '.est .est-cont{color:var(--text-mute);font-family:var(--mono);letter-spacing:.05em;margin-left:.6rem}',
    '.est .btn,.est-modal .btn{display:inline-flex;align-items:center;gap:.45rem}',
    '.est-modal .btn{justify-content:center}',
    '.est .btn svg,.est-modal .btn svg{width:14px;height:14px}',
    '.est .est-filtros{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap;margin:0 0 1.2rem}',
    '.est .est-filtros select{max-width:260px}',
    '.est .est-espaco{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:.8rem;margin:0 0 1.4rem}',
    '.est .est-num{padding:1rem 1.1rem;border:1px solid var(--accent-border-soft);border-radius:var(--radius-lg,6px);background:var(--bg-card)}',
    '.est .est-num b{display:block;font-family:var(--serif);font-weight:400;font-size:1.8rem;line-height:1.1;color:var(--text)}',
    '.est .est-num span{display:block;margin-top:.35rem;font-size:.6rem;letter-spacing:.18em;text-transform:uppercase;color:var(--text-dim)}',
    '.est .est-nota{font-size:.76rem;line-height:1.55;color:var(--text-mute,var(--text-dim));margin:0 0 1.2rem;max-width:80ch}',
    '.est td{font-size:.88rem}',
    '.est .est-tit{font-family:var(--serif);font-weight:400;font-size:1rem;line-height:1.3;color:var(--text)}',
    '.est .est-sub{display:block;margin-top:.2rem;font-size:.72rem;line-height:1.45;color:var(--text-dim)}',
    '.est .est-num-c{font-variant-numeric:tabular-nums;color:var(--text-dim);font-size:.8rem;white-space:nowrap}',
    '.est .est-ac{text-align:right;white-space:nowrap}',
    '.est .est-ac .btn{margin-left:.35rem}',
    '.est .est-chip{display:inline-flex;align-items:center;gap:.35rem;padding:.22rem .55rem;border:1px solid var(--accent-border-soft);border-radius:2px;font-size:.56rem;letter-spacing:.14em;text-transform:uppercase;color:var(--text-dim);white-space:nowrap}',
    '.est .est-chip.ok{color:var(--green);border-color:var(--green-border);background:var(--green-lo)}',
    '.est .est-chip.at{color:var(--amber);border-color:var(--amber-border);background:var(--amber-lo)}',
    '.est .est-chip.er{color:var(--red);border-color:var(--red-border);background:var(--red-lo)}',
    '.est .est-chip.vivo{color:var(--red);border-color:var(--red-border)}',
    '.est .est-chip.vivo::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--red)}',
    '.est .est-ico{width:30px;height:30px;padding:0;display:inline-grid;place-items:center;background:transparent;border:1px solid var(--accent-border-soft);border-radius:2px;color:var(--text-dim);cursor:pointer;margin-left:.3rem;vertical-align:middle;transition:all .25s var(--ease)}',
    '.est .est-ico svg{width:13px;height:13px}',
    '.est .est-ico:hover{color:var(--accent);border-color:var(--accent-border)}',
    '.est .est-ico.perigo:hover,.est .est-ico.conf{color:var(--red);border-color:var(--red-border)}',
    '.est .est-ico.conf{width:auto;padding:0 .6rem;font-size:.56rem;letter-spacing:.12em;text-transform:uppercase}',
    '.est .est-vazio{padding:2.2rem 1rem;text-align:center;color:var(--text-dim);font-size:.86rem;line-height:1.6}',
    '.est .est-vazio b{display:block;font-family:var(--serif);font-weight:400;font-size:1.15rem;color:var(--text);margin-bottom:.3rem}',
    '.est .est-erro{display:block;margin-top:.25rem;font-size:.72rem;color:var(--red);line-height:1.4}',
    '.est .est-num b small{margin-left:.4rem;font-family:var(--sans);font-size:.7rem;letter-spacing:.04em;color:var(--text-mute)}',
    '.est .est-num.at{border-color:var(--amber-border);background:var(--amber-lo)}',
    '.est .est-num.at b{color:var(--amber)}',
    '.est .est-barra{height:3px;margin-top:.6rem;background:var(--accent-xlo);border-radius:2px;overflow:hidden}',
    '.est .est-barra i{display:block;height:100%;background:var(--accent)}',
    '.est .est-num.at .est-barra i{background:var(--amber)}',
    // os avisos seguem o componente .alert do ubique-saas-components (o admin.html só tem a base)
    '.est .alert{margin:.2rem 0 .9rem}',
    '.est .alert-warn{border-color:var(--amber-border);background:var(--amber-lo)}',
    '.est .alert-warn .alert-icon,.est .alert-warn .alert-title{color:var(--amber)}',
    '.est .alert-error{border-color:var(--red-border);background:var(--red-lo)}',
    '.est .alert-error .alert-icon,.est .alert-error .alert-title{color:var(--red)}',
    '.est .alert-icon{width:20px;height:20px}',
    '.est-modal .modal{max-width:620px}',
    '.est-modal .modal.larga{max-width:980px}',
    '.est-modal .est-seg{margin-bottom:1.2rem}',
    '.est-modal .est-seg .seg-btn:disabled{opacity:.4;cursor:default}',
    '.est-modal .est-lab{display:block;font-size:.6rem;letter-spacing:.18em;text-transform:uppercase;color:var(--text-dim);margin-bottom:.45rem}',
    '.est-modal .est-dica{font-size:.74rem;line-height:1.5;color:var(--text-mute,var(--text-dim));margin:.35rem 0 0}',
    '.est-modal .est-grade{display:grid;grid-template-columns:1fr 1fr;gap:0 1rem}',
    '.est-modal textarea.field-input{min-height:84px;resize:vertical}',
    '.est-modal .est-player{background:#000;border-radius:4px;overflow:hidden;aspect-ratio:16/9;margin-bottom:1rem}',
    '.est-modal .est-player video{width:100%;height:100%;display:block;background:#000}',
    '.est-modal .est-player iframe{width:100%;height:100%;display:block;border:0}',
    // Vimeo (SQL 217): a coluna da lista e as janelas
    '.est .est-vm{min-width:150px}',
    '.est .est-vm .btn{white-space:nowrap}',
    '.est .est-vm .est-sub a{color:var(--accent);text-decoration:none}',
    '.est .est-vm .est-sub a:hover{text-decoration:underline}',
    '.est .est-vm-ac{display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.45rem}',
    '.est .est-vm-ac .btn{margin:0}',
    '.est .est-vm-ac .est-ico{margin:0}',
    '.est .btn.conf{color:var(--red);border-color:var(--red-border)}',
    '.est-modal .check{margin:.2rem 0 1rem}',
    '.est-modal .check-box svg{stroke:var(--bg);stroke-width:2.2}',
    '.est-modal .est-vm-espaco{display:flex;flex-wrap:wrap;gap:.4rem 1.4rem;margin:0 0 1rem;font-size:.78rem;color:var(--text-dim)}',
    '.est-modal .est-vm-espaco b{font-family:var(--mono);font-weight:400;color:var(--text)}',
    '.est-modal .alert{margin:0 0 1rem}',
    '.est-modal .alert-warn{border-color:var(--amber-border);background:var(--amber-lo)}',
    '.est-modal .alert-warn .alert-icon,.est-modal .alert-warn .alert-title{color:var(--amber)}',
    '.est-modal .alert-icon{width:20px;height:20px}',
    '.est-modal .est-caps{display:flex;flex-direction:column;gap:.15rem;max-height:240px;overflow:auto}',
    '.est-modal .est-cap{display:flex;gap:.8rem;align-items:center;padding:.45rem .6rem;border:none;background:transparent;border-radius:3px;text-align:left;color:var(--text);font:300 .86rem var(--sans);cursor:pointer}',
    '.est-modal .est-cap:hover{background:var(--accent-xlo)}',
    '.est-modal .est-cap .t{font-family:var(--mono);font-size:.74rem;color:var(--accent);min-width:3.6em}',
    '.est-modal .est-cap.ops .t{color:var(--red)}',
    '.est-modal .est-cap-ed{display:flex;gap:.6rem;align-items:center;margin-bottom:.35rem}',
    '.est-modal .est-cap-ed .t{font-family:var(--mono);font-size:.74rem;color:var(--accent);min-width:3.6em}',
    '.est-modal .est-cap-ed input{flex:1}',
    '.est-modal .est-pag{margin:0 0 1.2rem;padding:1rem 1.1rem .2rem;border:1px solid var(--accent-border-soft);border-radius:var(--radius-lg,4px);background:var(--bg-sunken,transparent)}',
    '.est-modal .est-pag .check{margin:0 0 1rem}',
    '.est-modal .est-link{display:flex;gap:.6rem;align-items:center;margin:0 0 .5rem}',
    '.est-modal .est-link code{flex:1;min-width:0;padding:.55rem .7rem;border:1px solid var(--accent-border-soft);border-radius:var(--radius,3px);background:var(--bg-card);font-family:var(--mono);font-size:.74rem;color:var(--text);overflow-wrap:anywhere}',
    '.est-modal .est-msg{font-size:.78rem;color:var(--red)}',
    '@media (max-width:720px){.est-modal .est-grade{grid-template-columns:1fr}.est .est-ac .btn{margin:.3rem 0 0}}'
  ].join('\n');

  const IC = {
    editar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 4.5l4 4L8 20H4v-4z"/></svg>',
    lixo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    baixar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>',
    copiar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="1"/><path d="M5 15H4V4h11v1"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    aviso: '<svg class="alert-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/></svg>',
    atualizar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>',
    nuvem: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18a5 5 0 0 1-.6-9.96A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9"/><path d="M12 12v8M9 15l3-3 3 3"/></svg>',
    externo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    unidade: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4z"/><path d="M10 9l5 3-5 3z"/></svg>',
  };
  const SITUACAO = {
    gravando: ['vivo', 'Gravando'],
    enviando: ['at', 'Subindo'],
    pronta: ['ok', 'Pronta'],
    erro: ['er', 'Com erro'],
  };

  const esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const conteudo = function(){ return window._sb.schema('conteudo'); };
  const toast = function(m, t){ try{ if(window.ueToast) window.ueToast(m, t || 'success'); }catch(_){} };
  const num = function(v, c){ return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: c || 0, maximumFractionDigits: c || 0 }); };
  const tamanho = function(b){ b = Number(b) || 0; if(!b) return ''; if(b >= 1073741824) return num(b / 1073741824, 1) + ' GB'; if(b >= 1048576) return num(b / 1048576, b >= 104857600 ? 0 : 1) + ' MB'; return num(Math.max(1, b / 1024)) + ' KB'; };
  const duracao = function(s){ s = Math.max(0, Math.round(Number(s) || 0)); if(!s) return ''; const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  const data = function(iso, hora){ if(!iso) return ''; try{ const d = new Date(iso); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) + (hora ? ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : ''); }catch(_){ return ''; } };
  const plain = function(h){ const d = document.createElement('div'); d.innerHTML = String(h || ''); return (d.textContent || '').replace(/\s+/g, ' ').trim(); };
  function css(){
    if(document.getElementById('estCss')) return;
    const st = document.createElement('style'); st.id = 'estCss'; st.textContent = CSS; document.head.appendChild(st);
  }
  function ctx(modo){
    const c = (typeof window._estudioCtx === 'function') ? window._estudioCtx(modo) : null;
    if(!c) return { modo: modo, somenteLeitura: true, professorId: null, materias: [], todasMaterias: [], professores: [], unidadesDe: function(){ return []; } };
    // o título da unidade pode vir com marcação (itálico etc.): aqui só o texto
    const un = c.unidadesDe;
    c.unidadesDe = function(sid){ return (un(sid) || []).map(function(u){ return { id: u.id, titulo: plain(u.titulo), numero: u.numero }; }); };
    return c;
  }

  // ── cada tela montada guarda o seu estado ──
  const telas = new Map();   // elemento → { modo, parte, eventos, gravacoes, espaco, filtroProf, filtroMat, carregando, erro, vez }
  function nomeMateria(c, sid){ const m = (c.todasMaterias || []).find(function(x){ return String(x.id) === String(sid); }); return m ? m.nome : ''; }
  function nomeUnidade(c, sid, uid){
    if(uid == null) return '';
    const u = (sid != null ? c.unidadesDe(sid) : []).find(function(x){ return String(x.id) === String(uid); });
    return u ? (u.numero ? 'Unidade ' + u.numero + ' · ' : '') + u.titulo : 'Unidade ' + uid;
  }
  function nomeProf(c, pid){ if(pid == null) return 'Equipe'; const p = (c.professores || []).find(function(x){ return String(x.id) === String(pid); }); return p ? p.nome : 'Professor ' + pid; }

  async function carregar(el){
    const T = telas.get(el); if(!T) return;
    const c = ctx(T.modo);
    const vez = ++T.vez;
    T.carregando = true; T.erro = '';
    if(!T.eventos) pintar(el);
    try{
      let qe = conteudo().from('estudio_eventos').select('id, tipo, titulo, descricao, subject_id, unit_id, quando, abre_com, professor_id, criado_em, forma, publica, slug, dura_min, quem_entra, mostra_convidados, encerrada_em').order('criado_em', { ascending: false }).limit(500);
      let qg = conteudo().from('estudio_gravacoes').select('id, evento_id, titulo, descricao, subject_id, unit_id, situacao, caminho, mime, tamanho, duracao_seg, largura, altura, capitulos, erro, professor_id, criado_em, atualizado_em, estudio_vimeo(*)').order('criado_em', { ascending: false }).limit(500);
      if(c.modo === 'visita' && c.professorId != null){ qe = qe.eq('professor_id', c.professorId); qg = qg.eq('professor_id', c.professorId); }
      const pedidos = [qe, qg, T.modo === 'equipe' ? conteudo().rpc('estudio_espaco') : null, c.modo !== 'visita' ? conteudo().rpc('estudio_meus_convites') : null];
      const r = await Promise.all(pedidos);
      if(vez !== T.vez) return;
      if(r[0].error) throw r[0].error;
      if(r[1].error) throw r[1].error;
      T.convites = (r[3] && !r[3].error) ? (r[3].data || []) : [];
      // o evento de outro professor em que a pessoa foi convidada aparece em "Convites para você", não na lista dela
      const conv = new Set(T.convites.map(function(v){ return String(v.evento_id); }));
      T.eventos = (r[0].data || []).filter(function(e){ return c.modo !== 'professor' || !conv.has(String(e.id)) || String(e.professor_id) === String(c.professorId); });
      T.gravacoes = (r[1].data || []).map(function(g){ const v = g.estudio_vimeo; g.vimeo = (Array.isArray(v) ? v[0] : v) || null; delete g.estudio_vimeo; return g; });
      T.espaco = (r[2] && !r[2].error) ? r[2].data : null;
      await extrasVimeo(T, c);
    }catch(e){
      const m = String((e && e.message) || e);
      T.erro = /does not exist|schema cache|relation/i.test(m) ? 'As tabelas do Estúdio ainda não existem no banco (falta o SQL 208).' : m;
      T.eventos = T.eventos || []; T.gravacoes = T.gravacoes || [];
    }finally{ if(vez === T.vez) T.carregando = false; }
    pintar(el);
    if(T.modo === 'equipe' && T.parte !== 'eventos') carregarUso(el);
    // o Vimeo ainda buscando ou processando: pergunta a situação agora (a função confere com o Vimeo e guarda)
    if(vimeoPendentes(T).length && el.offsetParent) await atualizarVimeo(el);
    // enquanto alguma gravação sobe (para a Falcon ou para o Vimeo), a lista se atualiza sozinha (a cada 30 s, só com a tela à vista)
    clearTimeout(T.relogio);
    if((T.gravacoes || []).some(function(g){ return g.situacao === 'gravando' || g.situacao === 'enviando'; }) || vimeoPendentes(T).length){
      T.relogio = setTimeout(function(){ if(el.isConnected && el.offsetParent) carregar(el); }, 30000);
    }
  }

  // ═══════════════════ VIMEO (SQL 217) ═══════════════════
  function vimeoDe(g){ return (g && g.vimeo) || null; }
  function arquivoLiberado(g){ const v = vimeoDe(g); return !!(v && v.arquivo_apagado_em); }
  function vimeoPendentes(T){ return (T.gravacoes || []).filter(function(g){ const v = vimeoDe(g); return v && (v.situacao === 'enviando' || v.situacao === 'processando'); }); }
  // pergunta à função como está cada vídeo que ainda sobe (no máximo 6 por vez; cada um no máximo a cada 20 s)
  const _vimeoVisto = new Map();
  async function atualizarVimeo(el){
    const T = telas.get(el); if(!T) return;
    const L = vimeoPendentes(T).filter(function(g){ return !_vimeoVisto.has(g.id) || Date.now() - _vimeoVisto.get(g.id) > 20000; }).slice(0, 6);
    let mudou = false;
    for(const g of L){
      _vimeoVisto.set(g.id, Date.now());
      const d = await funcaoVimeo({ acao: 'situacao', gravacao: g.id });
      if(d && d.ok && d.vimeo){ const antes = (g.vimeo || {}).situacao; g.vimeo = d.vimeo; if(antes !== d.vimeo.situacao) mudou = true; }
    }
    if(mudou){ await extrasVimeo(T, ctx(T.modo)); if(el.isConnected) pintar(el); if(T.modo === 'equipe' || T.espaco) recarregarEspaco(el); }
  }
  async function recarregarEspaco(el){
    const T = telas.get(el); if(!T || T.modo !== 'equipe') return;
    const r = await conteudo().rpc('estudio_espaco');
    if(!r.error){ T.espaco = r.data; if(el.isConnected) pintar(el); }
  }
  // chama a função estudio-vimeo e devolve o corpo da resposta (também quando ela responde com erro)
  async function funcaoVimeo(corpo){
    try{
      const r = await window._sb.functions.invoke('estudio-vimeo', { body: corpo });
      if(r.error){ try{ return await r.error.context.json(); }catch(_){ return { ok: false, erro: 'falha', detalhe: r.error.message }; } }
      return r.data;
    }catch(e){ return { ok: false, erro: 'falha', detalhe: String((e && e.message) || e) }; }
  }
  // o que a função respondeu, em português
  function erroVimeo(d){
    const e = d && d.erro;
    if(e === 'nao_configurado') return 'O token do Vimeo não está nos segredos das funções do Supabase (VIMEO_UPLOAD_TOKEN).';
    if(e === 'sem_acesso') return 'Você não pode mexer nesta gravação.';
    if(e === 'gravacao_nao_pronta') return 'A gravação ainda está subindo para a Falcon. Espere ficar pronta.';
    if(e === 'arquivo_apagado') return 'O arquivo desta gravação já saiu da Falcon: não dá para subir de novo.';
    if(e === 'vimeo_nao_pronto') return 'O Vimeo ainda não terminou de processar o vídeo. O arquivo só sai da Falcon depois disso.';
    if(e === 'vimeo'){
      const det = String((d && d.detalhe) || '');
      if(/interact/i.test(det)) return 'O token do Vimeo não tem a permissão de pastas (Interact). Suba sem pasta, ou crie um token novo com Interact.';
      if(d.status === 401) return 'O Vimeo recusou o token (venceu ou foi apagado).';
      if(d.status === 403) return 'O Vimeo recusou o pedido por falta de permissão do token: ' + det;
      return 'O Vimeo respondeu com erro: ' + det;
    }
    return 'Não deu certo' + (d && d.detalhe ? ': ' + d.detalhe : '.');
  }
  // conta e pastas do Vimeo: guardadas por 5 minutos
  let _vimeoConta = null, _vimeoPastas = null;
  async function contaVimeo(){
    if(_vimeoConta && Date.now() - _vimeoConta.em < 300000) return _vimeoConta.d;
    const d = await funcaoVimeo({ acao: 'conferir' });
    if(d && d.ok) _vimeoConta = { em: Date.now(), d: d };
    return d;
  }
  async function pastasVimeo(){
    if(_vimeoPastas && Date.now() - _vimeoPastas.em < 300000) return _vimeoPastas.d;
    const d = await funcaoVimeo({ acao: 'pastas' });
    if(d && d.ok) _vimeoPastas = { em: Date.now(), d: d };
    return d;
  }
  // quem pode pôr na unidade (edita a matéria) e se o vídeo já está num bloco da unidade
  async function extrasVimeo(T, c){
    T.edita = T.edita || {};
    T.naUnidade = {};
    const prontos = (T.gravacoes || []).filter(function(g){ const v = vimeoDe(g); return v && v.situacao === 'pronto' && g.unit_id != null; });
    if(!prontos.length) return;
    const mats = Array.from(new Set(prontos.map(function(g){ return String(g.subject_id); }))).filter(function(s){ return s !== 'null' && !(s in T.edita); });
    if(!c.somenteLeitura) await Promise.all(mats.map(async function(sid){
      const r = await window._sb.rpc('edita_materia', { p_subject_id: Number(sid) });
      T.edita[sid] = !r.error && r.data === true;
    }));
    const unis = Array.from(new Set(prontos.map(function(g){ return Number(g.unit_id); })));
    const r = await conteudo().from('unit_blocks').select('id, unit_id, section_id, content').in('unit_id', unis).eq('type', 'video');
    if(r.error) return;
    prontos.forEach(function(g){
      const id = String(g.vimeo.video_id), re = new RegExp('vimeo\\.com/(?:video/)?' + id + '(?![0-9])');
      const b = (r.data || []).find(function(x){ return String(x.unit_id) === String(g.unit_id) && re.test(String((x.content && (x.content.url || x.content.video_url)) || '')); });
      if(b) T.naUnidade[g.id] = b;
    });
  }
  // a célula "Vimeo" de cada gravação
  function celulaVimeo(c, T, g, ler){
    const v = vimeoDe(g), pronta = g.situacao === 'pronta' && g.caminho;
    if(!pronta) return '<span class="est-sub">—</span>';
    if(!v) return ler ? '<span class="est-sub">Ainda não</span>' : '<button type="button" class="btn btn-sm" data-est="vimeo" data-id="' + g.id + '" title="O Vimeo busca o arquivo sozinho; o vídeo só toca dentro da Falcon">' + IC.nuvem + ' Subir no Vimeo</button>';
    let h = '';
    if(v.situacao === 'enviando') h += '<span class="est-chip at">Vimeo buscando</span><span class="est-sub">O Vimeo está buscando o arquivo. Esta lista se atualiza sozinha.</span>';
    else if(v.situacao === 'processando') h += '<span class="est-chip at">Vimeo processando</span><span class="est-sub">O arquivo chegou; o Vimeo prepara o vídeo.</span>';
    else if(v.situacao === 'erro'){
      h += '<span class="est-chip er">Vimeo com erro</span>' + (v.erro ? '<span class="est-erro">' + esc(v.erro) + '</span>' : '');
      if(!ler && !v.arquivo_apagado_em) h += '<div class="est-vm-ac"><button type="button" class="btn btn-sm" data-est="vimeo" data-id="' + g.id + '">' + IC.nuvem + ' Subir de novo</button></div>';
      return h;
    }
    else h += '<span class="est-chip ok">No Vimeo</span>';
    if(v.pasta_nome) h += '<span class="est-sub">Pasta: ' + esc(v.pasta_nome) + '</span>';
    if(v.situacao === 'pronto' && v.erro) h += '<span class="est-erro">' + esc(v.erro) + '</span>';
    if(v.situacao === 'pronto' && v.capitulos === 'falhou') h += '<span class="est-sub">Os capítulos não entraram no Vimeo.</span>';
    let ac = '';
    if(v.link && !ler) ac += '<a class="est-ico" href="' + esc(v.link) + '" target="_blank" rel="noopener" title="Abrir na biblioteca do Vimeo (organizar nas pastas, legendas, miniatura)" aria-label="Abrir na biblioteca do Vimeo">' + IC.externo + '</a>';
    if(v.situacao === 'pronto'){
      const bl = T.naUnidade && T.naUnidade[g.id];
      if(bl) h += '<span class="est-sub">Já está na unidade.</span>';
      else if(g.unit_id == null) h += '<span class="est-sub">Ligue a gravação a uma unidade (lápis) para pôr o vídeo nela.</span>';
      else if(!ler && T.edita && T.edita[String(g.subject_id)]) ac += '<button type="button" class="btn btn-sm" data-est="porUnidade" data-id="' + g.id + '">' + IC.unidade + ' Pôr na unidade</button>';
      else h += '<span class="est-sub">Quem edita a matéria põe o vídeo na unidade.</span>';
      if(!ler && !v.arquivo_apagado_em) ac += '<button type="button" class="btn btn-sm btn-ghost" data-est="liberar" data-id="' + g.id + '" title="Apaga o arquivo da Falcon; o vídeo continua no Vimeo">Liberar ' + esc(tamanho(g.tamanho) || 'o espaço') + '</button>';
    }
    if(ac) h += '<div class="est-vm-ac">' + ac + '</div>';
    return h;
  }

  // os minutos da sala de vídeo no mês (a função pergunta à Cloudflare; guarda por 5 minutos)
  async function carregarUso(el){
    const T = telas.get(el); if(!T || T.usoPedido) return;
    T.usoPedido = true;
    try{
      const r = await window._sb.functions.invoke('estudio-ingresso', { body: { acao: 'uso' } });
      let d = r.data;
      if(r.error){ try{ d = await r.error.context.json(); }catch(_){ d = null; } }
      T.uso = d || { ok: false, erro: 'falha' };
    }catch(_){ T.uso = { ok: false, erro: 'falha' }; }
    setTimeout(function(){ T.usoPedido = false; }, 5 * 60 * 1000);
    if(el.isConnected) pintar(el);
  }
  function cartaoUso(T){
    const u = T.uso; if(!u) return '';
    const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    if(!u.ok) return '<div class="est-num"><b>—</b><span>' + (u.erro === 'nao_configurado' ? 'sala de vídeo ainda não ligada' : 'minutos da sala: sem resposta') + '</span></div>';
    const lim = Number(u.limite) || 10000, min = Number(u.minutos) || 0, pct = Math.min(100, Math.round(min / lim * 100));
    const mes = u.mes ? MES[Number(String(u.mes).slice(5, 7)) - 1] || '' : '';
    return '<div class="est-num' + (pct >= 80 ? ' at' : '') + '" title="' + pct + '% dos minutos grátis do mês"><b>' + num(min) + '<small>de ' + num(lim) + '</small></b><span>minutos da sala' + (mes ? ' em ' + mes : '') + '</span><div class="est-barra"><i style="width:' + pct + '%"></i></div></div>';
  }
  function notaUso(T){
    const u = T.uso; if(!u) return '';
    if(!u.ok) return u.erro === 'nao_configurado' ? '<p class="est-nota">A gravação com convidados usa a sala de vídeo da Cloudflare, que ainda não está ligada: faltam as três chaves da Cloudflare nos segredos das funções do Supabase. Sozinho, o estúdio grava normalmente.</p>' : '';
    const lim = Number(u.limite) || 10000, min = Number(u.minutos) || 0, pct = Math.round(min / lim * 100);
    const base = 'A sala com convidados conta minutos por pessoa: 3 pessoas gravando por 1 hora são 180 minutos. A Cloudflare dá ' + num(lim) + ' minutos por mês sem custo; depois, US$ 0,002 por minuto (cerca de US$ 0,36 por hora com 3 pessoas).';
    if(pct >= 100) return '<div class="alert alert-error" role="alert">' + IC.aviso + '<div class="alert-body"><div class="alert-title">Os minutos grátis do mês acabaram</div><div class="alert-text">' + esc(base) + ' A sala continua funcionando, e cada minuto a mais entra na conta da Cloudflare.</div></div></div>';
    if(pct >= 80) return '<div class="alert alert-warn" role="alert">' + IC.aviso + '<div class="alert-body"><div class="alert-title">A sala já usou ' + pct + '% dos minutos grátis deste mês</div><div class="alert-text">' + esc(base) + '</div></div></div>';
    return '<p class="est-nota">' + esc(base) + '</p>';
  }

  function filtrar(T, lista){
    return lista.filter(function(x){
      if(T.filtroProf !== '' && String(x.professor_id == null ? 'equipe' : x.professor_id) !== T.filtroProf) return false;
      if(T.filtroMat !== '' && String(x.subject_id) !== T.filtroMat) return false;
      return true;
    });
  }

  function pintar(el){
    const T = telas.get(el); if(!T) return;
    const c = ctx(T.modo), ler = !!c.somenteLeitura;
    if(T.carregando && !T.eventos){ el.innerHTML = '<div class="est"><div class="loading">Carregando</div></div>'; return; }
    let h = '<div class="est">';
    if(T.erro) h += '<div class="alert alert-error" role="alert">' + IC.aviso + '<div class="alert-body"><div class="alert-title">Não consegui ler o Estúdio</div><div class="alert-text">' + esc(T.erro) + '</div></div></div>';
    if(T.modo === 'equipe'){
      if(T.espaco && T.parte !== 'eventos'){
        h += '<div class="est-espaco"><div class="est-num"><b>' + num(T.espaco.gravacoes || 0) + '</b><span>gravações</span></div>'
          + '<div class="est-num"><b>' + num(T.espaco.prontas || 0) + '</b><span>prontas</span></div>'
          + '<div class="est-num"><b>' + (tamanho(T.espaco.bytes) || '0 MB') + '</b><span>espaço usado</span></div>' + cartaoUso(T) + '</div>'
          + '<p class="est-nota">O plano da Falcon no Supabase inclui 100 GB de arquivos, somando tudo (imagens, áudios, materiais e o Estúdio). Uma hora de aula em 1080p ocupa cerca de 2,3 GB.</p>' + notaUso(T);
      }
      const profs = [{ id: 'equipe', nome: 'Equipe (sem professor)' }].concat(c.professores || []);
      h += '<div class="est-filtros"><select class="field-input" data-est-filtro="prof" aria-label="Professor"><option value="">Todos os professores</option>'
        + profs.map(function(p){ return '<option value="' + esc(p.id) + '"' + (T.filtroProf === String(p.id) ? ' selected' : '') + '>' + esc(p.nome) + '</option>'; }).join('') + '</select>'
        + '<select class="field-input" data-est-filtro="mat" aria-label="Matéria"><option value="">Todas as matérias</option>'
        + (c.todasMaterias || []).map(function(m){ return '<option value="' + esc(m.id) + '"' + (T.filtroMat === String(m.id) ? ' selected' : '') + '>' + esc(m.nome) + '</option>'; }).join('') + '</select>'
        + '<button type="button" class="btn btn-ghost btn-sm" data-est="atualizar">' + IC.atualizar + ' Atualizar</button></div>';
    }
    const evs = filtrar(T, T.eventos || []), gvs = filtrar(T, T.gravacoes || []);
    if(T.parte !== 'gravacoes' && !ler) h += secaoConvites(c, T);
    if(T.parte !== 'gravacoes') h += secaoEventos(c, T, evs, ler);
    if(T.parte !== 'eventos') h += secaoGravacoes(c, T, gvs);
    h += '</div>';
    el.innerHTML = h;
  }

  // o cabeçalho de cada lista: o mesmo das Turmas da Mentoria (texto pequeno dourado, contagem, linha fina e o botão)
  function subTitulo(rotulo, n, nomes, botao){
    return '<div class="sub-h"><span class="sub-h-text">' + esc(rotulo) + '<span class="est-cont">— ' + n + ' ' + (n === 1 ? nomes[0] : nomes[1]) + '</span></span><span class="sub-h-rule"></span>' + botao + '</div>';
  }

  // as gravações de outras pessoas para as quais fui convidado (fase 2)
  function secaoConvites(c, T){
    const L = T.convites || [];
    if(!L.length) return '';
    let h = '<section class="est-sec">' + subTitulo('Convites para você', L.length, ['convite', 'convites'], '')
      + '<p class="est-nota">Gravações de outras pessoas da Falcon em que você foi chamado. No estúdio, você passa pela sala de espera e entra fora do palco: a sala vê e ouve você; a gravação, só quando quem dirige puser você no palco. Use fone de ouvido.</p>'
      + '<div class="table-wrap"><table><thead><tr><th>Gravação</th><th>Quem convidou</th><th>Você entra como</th><th></th></tr></thead><tbody>';
    L.forEach(function(v){
      const onde = [nomeMateria(c, v.subject_id), nomeUnidade(c, v.subject_id, v.unit_id)].filter(Boolean).join(' · ');
      h += '<tr data-conv="' + esc(v.evento_id) + '"><td><span class="est-tit">' + esc(v.titulo) + '</span><span class="est-sub">' + esc([onde, v.quando ? data(v.quando, true) : 'Sem data marcada'].filter(Boolean).join(' · ')) + '</span></td>'
        + '<td>' + esc(v.dono_nome || '') + '</td>'
        + '<td><span class="est-chip' + (v.papel === 'gerente' ? ' ok' : '') + '">' + (v.papel === 'gerente' ? 'Gerência' : v.papel === 'equipe' ? 'Equipe' : 'Convidado') + '</span>' + (v.situacao === 'aceito' ? '<span class="est-sub">você já entrou uma vez</span>' : '') + '</td>'
        + '<td class="est-ac"><button type="button" class="btn btn-sm" data-est="entrarConv" data-id="' + esc(v.evento_id) + '">Entrar no estúdio</button>'
        + '<button type="button" class="est-ico perigo" data-est="recusarConv" data-id="' + esc(v.evento_id) + '" title="Recusar o convite" aria-label="Recusar o convite">' + IC.x + '</button></td></tr>';
    });
    return h + '</tbody></table></div></section>';
  }
  async function recusarConvite(id){
    const r = await conteudo().rpc('estudio_responder', { p_evento: id, p_aceitar: false });
    if(r.error){ toast('Não consegui recusar: ' + r.error.message, 'error'); return; }
    toast('Convite recusado.');
    recarregarTodas();
  }

  function secaoEventos(c, T, evs, ler){
    const nGrav = {};
    (T.gravacoes || []).forEach(function(g){ if(g.evento_id != null) nGrav[g.evento_id] = (nGrav[g.evento_id] || 0) + 1; });
    let h = '<section class="est-sec">' + subTitulo(T.parte === 'tudo' ? 'Eventos' : 'Lista', evs.length, ['evento', 'eventos'],
      ler || T.modo !== 'equipe' ? '' : '<button type="button" class="btn btn-sm" data-est="novo">+ Novo evento</button>');   // na Sala, o botão fica no alto da página
    if(!evs.length){
      h += '<div class="table-wrap"><div class="est-vazio"><b>Nenhum evento ainda</b>' + (ler ? 'Este professor ainda não criou eventos no Estúdio.' : 'Um evento é uma aula para gravar: você escolhe a matéria e a unidade, entra no estúdio e grava com a câmera, a unidade ou a tela do seu computador.') + '</div></div></section>';
      return h;
    }
    h += '<div class="table-wrap"><table><thead><tr><th>Evento</th><th>Quando</th>' + (T.modo === 'equipe' ? '<th>Professor</th>' : '') + '<th>Gravações</th><th></th></tr></thead><tbody>';
    evs.forEach(function(e){
      const onde = [nomeMateria(c, e.subject_id), nomeUnidade(c, e.subject_id, e.unit_id)].filter(Boolean).join(' · ');
      h += '<tr data-ev="' + e.id + '"><td><span class="est-tit">' + esc(e.titulo) + '</span>'
        + (e.tipo === 'ao_vivo' ? ' <span class="est-chip' + (e.publica ? ' ok' : '') + '" title="' + (e.publica ? 'A página do evento está no ar' : 'A página do evento está desligada') + '">' + (e.forma === 'transmissao' ? 'Transmissão' : 'Aula ao vivo') + '</span>' : '') + (onde ? '<span class="est-sub">' + esc(onde) + '</span>' : '') + '</td>'
        + '<td class="est-num-c">' + (e.quando ? esc(data(e.quando, true)) : 'Quando quiser') + '<span class="est-sub">criado em ' + esc(data(e.criado_em)) + '</span></td>'
        + (T.modo === 'equipe' ? '<td>' + esc(nomeProf(c, e.professor_id)) + '</td>' : '')
        + '<td class="est-num-c">' + (nGrav[e.id] || 0) + '</td>'
        + '<td class="est-ac">' + (ler ? '' : '<button type="button" class="btn btn-sm" data-est="entrar" data-id="' + e.id + '">Entrar no estúdio</button>'
          + (e.publica && e.slug ? '<a class="est-ico" href="' + esc(enderecoPagina(e.slug)) + '" target="_blank" rel="noopener" title="Ver a página do evento" aria-label="Ver a página do evento">' + IC.externo + '</a><button type="button" class="est-ico" data-est="copiarPag" data-id="' + e.id + '" title="Copiar o link da página" aria-label="Copiar o link da página">' + IC.copiar + '</button>' : '')
          + '<button type="button" class="est-ico" data-est="editarEv" data-id="' + e.id + '" title="Editar o evento" aria-label="Editar o evento">' + IC.editar + '</button>'
          + '<button type="button" class="est-ico perigo" data-est="apagarEv" data-id="' + e.id + '" title="Apagar o evento (as gravações ficam)" aria-label="Apagar o evento">' + IC.lixo + '</button>') + '</td></tr>';
    });
    return h + '</tbody></table></div></section>';
  }

  function secaoGravacoes(c, T, gvs){
    let h = '<section class="est-sec">' + subTitulo(T.parte !== 'tudo' ? 'Lista' : c.modo === 'professor' ? 'Minhas gravações' : 'Gravações', gvs.length, ['gravação', 'gravações'], '');
    if(!gvs.length) return h + '<div class="table-wrap"><div class="est-vazio"><b>Nenhuma gravação ainda</b>Cada gravação feita no estúdio aparece aqui, com os capítulos. Ela sobe para a Falcon enquanto você grava.</div></div></section>';
    const ler = !!c.somenteLeitura;
    h += '<div class="table-wrap"><table><thead><tr><th>Gravação</th><th>Situação</th><th>Duração</th><th>Tamanho</th><th>Vimeo</th>' + (T.modo === 'equipe' ? '<th>Professor</th>' : '') + '<th></th></tr></thead><tbody>';
    gvs.forEach(function(g){
      const onde = [nomeMateria(c, g.subject_id), nomeUnidade(c, g.subject_id, g.unit_id)].filter(Boolean).join(' · ');
      const st = SITUACAO[g.situacao] || ['', g.situacao];
      const caps = Array.isArray(g.capitulos) ? g.capitulos.length : 0;
      const pronta = g.situacao === 'pronta' && g.caminho, liberado = arquivoLiberado(g);
      let nota = '';
      if(g.situacao === 'gravando') nota = 'Se a gravação foi interrompida, ela termina de subir quando o estúdio abrir de novo no computador em que foi gravada.';
      else if(g.situacao === 'enviando') nota = 'Subindo do computador em que foi gravada. Se a aba fechou, termina quando o estúdio abrir de novo nele.';
      h += '<tr data-grav="' + g.id + '"><td><span class="est-tit">' + esc(g.titulo) + '</span><span class="est-sub">' + esc([onde, data(g.criado_em, true), caps ? caps + (caps === 1 ? ' capítulo' : ' capítulos') : ''].filter(Boolean).join(' · ')) + '</span>'
        + (g.erro ? '<span class="est-erro">' + esc(g.erro) + '</span>' : nota ? '<span class="est-sub">' + esc(nota) + '</span>' : '') + '</td>'
        + '<td><span class="est-chip ' + st[0] + '">' + esc(st[1]) + '</span></td>'
        + '<td class="est-num-c">' + esc(duracao(g.duracao_seg)) + '</td>'
        + '<td class="est-num-c">' + (liberado ? '<span title="O arquivo saiu da Falcon; o vídeo está no Vimeo">no Vimeo</span>' : esc(tamanho(g.tamanho))) + '</td>'
        + '<td class="est-vm">' + celulaVimeo(c, T, g, ler) + '</td>'
        + (T.modo === 'equipe' ? '<td>' + esc(nomeProf(c, g.professor_id)) + '</td>' : '')
        + '<td class="est-ac">' + (pronta ? '<button type="button" class="btn btn-sm" data-est="assistir" data-id="' + g.id + '">' + IC.play + ' Assistir</button>' + (liberado ? '' : '<button type="button" class="est-ico" data-est="baixar" data-id="' + g.id + '" title="Baixar o arquivo" aria-label="Baixar o arquivo">' + IC.baixar + '</button>') : '')
          + (ler ? '' : '<button type="button" class="est-ico" data-est="editarGrav" data-id="' + g.id + '" title="Editar os dados e a unidade" aria-label="Editar os dados">' + IC.editar + '</button>'
          + '<button type="button" class="est-ico perigo" data-est="apagarGrav" data-id="' + g.id + '" title="' + (vimeoDe(g) ? 'Apagar a gravação da Falcon (o vídeo continua no Vimeo)' : 'Apagar a gravação e o arquivo') + '" aria-label="Apagar a gravação">' + IC.lixo + '</button>') + '</td></tr>';
    });
    return h + '</tbody></table></div></section>';
  }

  // ═══════════════════ JANELAS ═══════════════════
  let _modal = null, _aoFechar = null;
  function modal(html, larga, aoFechar){
    fecharModal();
    if(!_modal){
      _modal = document.createElement('div');
      _modal.className = 'modal-backdrop est-modal';
      _modal.addEventListener('click', function(e){ if(e.target === _modal || e.target.closest('[data-est-fechar]')) fecharModal(); });
      document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && _modal && _modal.classList.contains('active')) fecharModal(); });
      document.body.appendChild(_modal);
    }
    _modal.innerHTML = '<div class="modal' + (larga ? ' larga' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    _modal.classList.add('active');
    _aoFechar = aoFechar || null;
    return _modal.querySelector('.modal');
  }
  function fecharModal(){
    if(!_modal) return;
    _modal.classList.remove('active');
    const v = _modal.querySelector('video'); if(v){ try{ v.pause(); v.removeAttribute('src'); v.load(); }catch(_){} }
    _modal.innerHTML = '';
    if(_aoFechar){ const f = _aoFechar; _aoFechar = null; try{ f(); }catch(_){} }
  }
  function cabecalho(rotulo, titulo){ return '<div class="modal-header"><div><span class="s-label">' + esc(rotulo) + '</span><h2>' + esc(titulo) + '</h2></div><button type="button" class="modal-close" data-est-fechar aria-label="Fechar">×</button></div>'; }
  function seg(nome, ops, atual){ return '<div class="seg est-seg" role="group" data-est-seg="' + nome + '">' + ops.map(function(o){ return '<button type="button" class="seg-btn' + (String(atual) === String(o[0]) ? ' is-active' : '') + '" data-v="' + esc(o[0]) + '"' + (o[2] ? ' disabled title="' + esc(o[2]) + '"' : '') + '>' + esc(o[1]) + '</button>'; }).join('') + '</div>'; }
  function segValor(raiz, nome){ const b = raiz.querySelector('[data-est-seg="' + nome + '"] .seg-btn.is-active'); return b ? b.dataset.v : ''; }
  function opcoesUnidade(c, sid, atual){
    const us = sid ? c.unidadesDe(sid) : [];
    return '<option value="">' + (sid ? 'Sem unidade (escolho no estúdio)' : 'Escolha a matéria primeiro') + '</option>' + us.map(function(u){ return '<option value="' + esc(u.id) + '"' + (String(atual) === String(u.id) ? ' selected' : '') + '>' + esc((u.numero ? u.numero + ' · ' : '') + u.titulo) + '</option>'; }).join('');
  }
  function paraLocal(iso){ if(!iso) return ''; const d = new Date(iso), z = function(n){ return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes()); }

  // ── a página do evento (SQL 269): o endereço para divulgar uma aula ao vivo ou uma transmissão ──
  const enderecoPagina = function(slug){ return location.origin + '/evento/' + slug; };
  async function copiarPagina(slug, b){
    try{ await navigator.clipboard.writeText(enderecoPagina(slug)); toast('Link da página copiado.'); }
    catch(_){ toast('Não consegui copiar. O endereço é ' + enderecoPagina(slug), 'info'); }
    if(b) b.blur();
  }
  const FORMAS = {
    gravacao: 'Você entra no estúdio e grava, com ou sem convidados.',
    aula: 'Quem entra pela página do evento passa pela sala de espera e participa, com câmera e microfone, se você deixar. Boa para turmas pequenas.',
    transmissao: 'Como uma live: quem entra pela página do evento só assiste e escreve no chat. Você põe no ar quando quiser, dentro do estúdio.',
  };
  const formaDe = function(e){ return e && e.tipo === 'ao_vivo' ? (e.forma === 'transmissao' ? 'transmissao' : 'aula') : 'gravacao'; };
  const DURACOES = [30, 45, 60, 90, 120, 150, 180, 240];

  // ── novo evento / editar evento ──
  function abrirEvento(modo, ev, aoSalvar){
    css();
    const c = ctx(modo);
    if(c.somenteLeitura){ toast('Na visita, a sala é só para ler.', 'info'); return; }
    const mats = c.materias || [];
    const e = ev || { tipo: 'gravacao', titulo: '', descricao: '', subject_id: mats.length === 1 ? mats[0].id : null, unit_id: null, quando: null, abre_com: 'unidade', professor_id: c.professorId };
    const j = modal(cabecalho('Estúdio', ev ? 'Editar o evento' : 'Novo evento')
      + '<div class="modal-body">'
      + '<span class="est-lab">Tipo</span>' + seg('tipo', [['gravacao', 'Gravar uma aula'], ['aula', 'Aula ao vivo'], ['transmissao', 'Transmissão']], formaDe(e))
      + '<p class="est-dica" id="estFormaTxt" style="margin:-.6rem 0 1.2rem">' + FORMAS[formaDe(e)] + '</p>'
      + '<div class="field"><label for="estTitulo">Título *</label><input class="field-input" id="estTitulo" maxlength="200" value="' + esc(e.titulo) + '" placeholder="ex.: Unidade 3 · A Política Externa Independente"></div>'
      + '<div class="field"><label for="estDesc">Descrição</label><textarea class="field-input" id="estDesc" maxlength="4000" placeholder="O que esta aula cobre (opcional)">' + esc(e.descricao || '') + '</textarea></div>'
      + '<div class="est-grade"><div class="field"><label for="estMat">Matéria</label><select class="field-input" id="estMat">' + (mats.length === 1 ? '' : '<option value="">Escolha…</option>') + mats.map(function(m){ return '<option value="' + esc(m.id) + '"' + (String(e.subject_id) === String(m.id) ? ' selected' : '') + '>' + esc(m.nome) + '</option>'; }).join('') + '</select></div>'
      + '<div class="field"><label for="estUni">Unidade</label><select class="field-input" id="estUni">' + opcoesUnidade(c, e.subject_id, e.unit_id) + '</select></div></div>'
      + (modo === 'equipe' ? '<div class="field"><label for="estProf">Professor</label><select class="field-input" id="estProf"><option value="">Equipe (sem professor)</option>' + (c.professores || []).map(function(p){ return '<option value="' + esc(p.id) + '"' + (String(e.professor_id) === String(p.id) ? ' selected' : '') + '>' + esc(p.nome) + '</option>'; }).join('') + '</select><p class="est-dica">O evento fica na sua lista; o professor escolhido aparece como o dono da aula.</p></div>' : '')
      + '<div id="estQuandoSeg"><span class="est-lab">Quando</span>' + seg('quando', [['agora', 'Quando eu quiser'], ['data', 'Marcar data e hora']], e.quando ? 'data' : 'agora') + '</div>'
      + '<div class="field" id="estQuandoBox"' + (e.quando ? '' : ' hidden') + '><label for="estQuando">Data e hora</label><input class="field-input" type="datetime-local" id="estQuando" value="' + esc(paraLocal(e.quando)) + '"></div>'
      + '<div class="est-pag" id="estPag" hidden><span class="est-lab">Página do evento</span>' + seg('publica', [['sim', 'Ligada'], ['nao', 'Desligada']], ev && ev.tipo === 'ao_vivo' && !ev.publica ? 'nao' : 'sim')
      + '<div id="estPagCorpo"><div id="estPagLink"></div>'
      + '<div class="est-grade"><div class="field"><label for="estDura">Duração prevista</label><select class="field-input" id="estDura">' + DURACOES.concat(DURACOES.indexOf(e.dura_min || 60) < 0 ? [e.dura_min] : []).sort(function(a, b){ return a - b; }).map(function(m){ return '<option value="' + m + '"' + (m === (e.dura_min || 60) ? ' selected' : '') + '>' + (m < 60 ? m + ' minutos' : Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : '')) + '</option>'; }).join('') + '</select></div>'
      + '<div class="field"><label for="estQuem">Quem entra</label><select class="field-input" id="estQuem"><option value="todos">Qualquer pessoa</option><option value="contas"' + (e.quem_entra === 'contas' ? ' selected' : '') + '>Só quem tem conta</option></select></div></div>'
      + '<label class="check"><input type="checkbox" id="estConv"' + (e.mostra_convidados ? ' checked' : '') + '><span class="check-box"><svg viewBox="0 0 24 24" fill="none"><path d="M20 6L9 17l-5-5"/></svg></span><span>Mostrar na página quem foi convidado para falar</span></label></div></div>'
      + '<span class="est-lab">O estúdio abre com</span>' + seg('abre', [['unidade', 'A unidade'], ['tela', 'A tela do computador'], ['camera', 'Só a câmera']], e.abre_com || 'unidade')
      + '<p class="est-dica" style="margin-top:-.6rem">Dá para trocar a qualquer momento dentro do estúdio. O estúdio funciona no Google Chrome ou no Microsoft Edge, no computador.</p>'
      + '</div><div class="modal-footer"><div class="est-msg" id="estMsg"></div><div class="modal-actions">'
      + '<button type="button" class="btn btn-ghost" data-est-fechar>Cancelar</button>'
      + '<button type="button" class="btn btn-ghost" data-est-salvar="1">' + (ev ? 'Salvar' : 'Criar') + '</button>'
      + '<button type="button" class="btn" data-est-salvar="2">' + (ev ? 'Salvar e entrar no estúdio' : 'Criar e entrar no estúdio') + '</button></div></div>');
    j.addEventListener('click', function(x){
      const b = x.target.closest('.est-seg .seg-btn');
      if(b && !b.disabled){
        b.parentElement.querySelectorAll('.seg-btn').forEach(function(o){ o.classList.toggle('is-active', o === b); });
        ajustar();
      }
      const cp = x.target.closest('[data-est-copiar]'); if(cp) copiarPagina(cp.dataset.estCopiar, cp);
    });
    // ao vivo pede data e mostra a página; gravar, não
    function ajustar(){
      const f = segValor(j, 'tipo'), vivo = f !== 'gravacao';
      j.querySelector('#estFormaTxt').textContent = FORMAS[f];
      j.querySelector('#estQuandoSeg').hidden = vivo;
      j.querySelector('#estQuandoBox').hidden = !vivo && segValor(j, 'quando') !== 'data';
      j.querySelector('#estPag').hidden = !vivo;
      j.querySelector('#estPagCorpo').hidden = segValor(j, 'publica') !== 'sim';
    }
    const caixaLink = j.querySelector('#estPagLink');
    caixaLink.innerHTML = ev && ev.slug ? '<div class="est-link"><code>' + esc(enderecoPagina(ev.slug).replace(/^https?:\/\//, '')) + '</code><button type="button" class="btn btn-ghost btn-sm" data-est-copiar="' + esc(ev.slug) + '">Copiar</button></div><p class="est-dica" id="estPagNum" style="margin:0 0 1rem"></p>'
      : '<p class="est-dica" style="margin:0 0 1rem">O link para divulgar aparece aqui e na lista depois de salvar. Dá para entrar por ele de 10 minutos antes até o fim.</p>';
    if(ev && ev.slug) conteudo().rpc('estudio_pagina', { p_evento: ev.id }).then(function(r){
      const el = j.querySelector('#estPagNum'), d = r.data; if(!el || r.error || !d) return;
      el.textContent = (d.vistas === 1 ? 'Aberta 1 vez' : 'Aberta ' + num(d.vistas) + ' vezes') + ' · ' + (d.lembretes === 1 ? '1 pessoa pediu' : num(d.lembretes) + ' pessoas pediram') + ' o lembrete por e-mail'
        + (d.fase === 'dias' && d.cabem != null ? ' (cabem mais ' + num(d.cabem) + ' nesta data)' : '') + '.'
        // o professor vê só quantos; a lista é do superadmin e do Comercial (SQL 270)
        + (d.contatos ? ' ' + (d.contatos === 1 ? '1 pessoa sem conta deixou' : num(d.contatos) + ' pessoas sem conta deixaram') + ' o contato no fim.' : '');
    }, function(){});
    ajustar();
    j.querySelector('#estMat').addEventListener('change', function(x){ j.querySelector('#estUni').innerHTML = opcoesUnidade(c, x.target.value, null); });
    j.querySelectorAll('[data-est-salvar]').forEach(function(b){
      b.addEventListener('click', async function(){
        const entrar = b.dataset.estSalvar === '2';
        const msg = j.querySelector('#estMsg'); msg.textContent = '';
        const titulo = j.querySelector('#estTitulo').value.trim();
        if(!titulo){ msg.textContent = 'Dê um título ao evento.'; j.querySelector('#estTitulo').focus(); return; }
        const sid = j.querySelector('#estMat').value, uid = j.querySelector('#estUni').value;
        if(!sid && mats.length){ msg.textContent = 'Escolha a matéria.'; return; }
        const forma = segValor(j, 'tipo') || 'gravacao', vivo = forma !== 'gravacao';
        let quando = null;
        if(vivo || segValor(j, 'quando') === 'data'){
          const v = j.querySelector('#estQuando').value;
          if(!v){ msg.textContent = vivo ? 'Escolha a data e a hora.' : 'Escolha a data e a hora, ou marque "Quando eu quiser".'; j.querySelector('#estQuando').focus(); return; }
          quando = new Date(v).toISOString();
        }
        const pag = { forma: vivo ? forma : 'aula', publica: vivo && segValor(j, 'publica') === 'sim', dura_min: Number(j.querySelector('#estDura').value) || 60, quem_entra: j.querySelector('#estQuem').value, mostra_convidados: j.querySelector('#estConv').checked };
        // data nova num evento já encerrado: ele volta a valer
        if(ev && ev.encerrada_em && quando && new Date(quando) > new Date() && quando !== new Date(ev.quando || 0).toISOString()) pag.encerrar = false;
        const linha = { tipo: vivo ? 'ao_vivo' : 'gravacao', titulo: titulo, descricao: j.querySelector('#estDesc').value.trim() || null, subject_id: sid ? Number(sid) : null, unit_id: uid ? Number(uid) : null, quando: quando, abre_com: segValor(j, 'abre') || 'unidade' };
        if(modo === 'equipe'){ const p = j.querySelector('#estProf').value; linha.professor_id = p ? Number(p) : null; }
        // a aba do estúdio abre já no clique (o Chrome bloqueia a janela aberta depois de esperar o banco)
        const aba = entrar ? window.open('', '_blank') : null;
        if(aba){ try{ aba.document.title = 'Abrindo o estúdio…'; aba.document.body.style.cssText = 'background:#0d0e11;color:#a9a29a;font:300 15px system-ui;display:grid;place-items:center;height:100vh;margin:0'; aba.document.body.textContent = 'Abrindo o estúdio…'; }catch(_){} }
        b.disabled = true;
        // desligar a página vem antes: com ela no ar, o banco não deixa tirar a data
        if(ev && ev.publica && !pag.publica){
          const d = await conteudo().rpc('estudio_pagina_salvar', { p_evento: ev.id, p_dados: { publica: false } });
          if(d.error){ b.disabled = false; if(aba) try{ aba.close(); }catch(_){} msg.textContent = 'Não desliguei a página: ' + d.error.message; return; }
        }
        const r = ev ? await conteudo().from('estudio_eventos').update(linha).eq('id', ev.id).select('id').single()
                     : await conteudo().from('estudio_eventos').insert(linha).select('id').single();
        // a página é gravada depois do evento (o endereço nasce do título e da data)
        let rp = null;
        if(!r.error && (vivo || (ev && ev.tipo === 'ao_vivo'))) rp = await conteudo().rpc('estudio_pagina_salvar', { p_evento: r.data.id, p_dados: pag });
        b.disabled = false;
        if(r.error){
          if(aba) try{ aba.close(); }catch(_){}
          msg.textContent = /fora das suas/i.test(r.error.message) ? 'Esta matéria não é sua.' : 'Não salvou: ' + r.error.message;
          return;
        }
        fecharModal();
        if(rp && rp.error) toast('O evento foi salvo, mas a página não: ' + rp.error.message + '. Abra Editar e salve de novo.', 'error');
        else if(pag.publica && !(ev && ev.publica)) toast('Evento salvo e página no ar. O link está na lista: Copiar link da página.');
        else toast(ev ? 'Evento salvo.' : 'Evento criado.');
        if(entrar) abrirEstudio(r.data.id, aba);
        if(aoSalvar) aoSalvar(r.data.id);
        recarregarTodas();
      });
    });
    setTimeout(function(){ const t = j.querySelector('#estTitulo'); if(t && !ev) t.focus(); }, 50);
  }
  function abrirEstudio(id, aba){
    const url = 'estudio.html?e=' + encodeURIComponent(id);
    // sem noopener: o estúdio fecha a própria aba no "Sair" (window.close só vale para a aba aberta pelo painel)
    if(aba && !aba.closed){ aba.location.href = url; return; }
    const w = window.open(url, '_blank');
    if(!w) toast('O navegador bloqueou a aba nova. Permita janelas deste site (ícone na barra de endereço) e clique de novo.', 'error');
  }

  // ── assistir ──
  async function assistir(g){
    const v = vimeoDe(g), peloVimeo = arquivoLiberado(g) && v && v.player;
    let src = '';
    if(!peloVimeo){
      const r = await window._sb.storage.from('estudio').createSignedUrl(g.caminho, 3 * 3600);
      if(r.error){ toast('Não consegui abrir o vídeo: ' + r.error.message, 'error'); return; }
      src = r.data.signedUrl;
    }
    const caps = Array.isArray(g.capitulos) ? g.capitulos : [];
    const tocador = peloVimeo
      ? '<iframe src="' + esc(v.player) + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="' + esc(g.titulo) + '"></iframe>'
      : '<video controls playsinline preload="metadata" src="' + esc(src) + '"></video>';
    const j = modal(cabecalho('Gravação · ' + (duracao(g.duracao_seg) || '') + (peloVimeo ? ' · pelo Vimeo' : ''), g.titulo)
      + '<div class="modal-body"><div class="est-player">' + tocador + '</div>'
      + (g.descricao ? '<p style="margin:0 0 1rem;color:var(--text-dim);font-size:.88rem;line-height:1.6">' + esc(g.descricao) + '</p>' : '')
      + (caps.length ? '<span class="est-lab">Capítulos · clique para ir</span><div class="est-caps">' + caps.map(function(cp){ return '<button type="button" class="est-cap' + (cp.tipo === 'ops' ? ' ops' : '') + '" data-t="' + (Number(cp.t) || 0) + '"><span class="t">' + esc(duracao(cp.t) || '0:00') + '</span><span>' + esc(cp.titulo) + '</span></button>'; }).join('') + '</div>' : '<p class="est-dica">Sem capítulos.</p>')
      + '</div>', true);
    j.addEventListener('click', function(x){
      const b = x.target.closest('.est-cap'); if(!b) return;
      const t = Number(b.dataset.t) || 0;
      const fr = j.querySelector('iframe');
      // o player do Vimeo começa no minuto pelo #t= do endereço
      if(fr){ fr.src = String(v.player).split('#')[0] + '#t=' + Math.floor(t) + 's'; return; }
      const vid = j.querySelector('video'); vid.currentTime = t; vid.play().catch(function(){});
    });
  }
  async function baixar(g){
    const ext = String(g.caminho || '').split('.').pop() || 'mp4';
    const nome = (plain(g.titulo) || 'gravacao').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ._-]+/g, '').trim().replace(/\s+/g, '-').slice(0, 80) + '.' + ext;
    const r = await window._sb.storage.from('estudio').createSignedUrl(g.caminho, 3600, { download: nome });
    if(r.error){ toast('Não consegui baixar: ' + r.error.message, 'error'); return; }
    const a = document.createElement('a'); a.href = r.data.signedUrl; a.download = nome; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    toast('Baixando "' + nome + '"' + (g.tamanho ? ' (' + tamanho(g.tamanho) + ')' : '') + '.');
  }

  // ── editar os dados de uma gravação ──
  function editarGravacao(modo, g){
    const c = ctx(modo);
    const caps = (Array.isArray(g.capitulos) ? g.capitulos : []).map(function(x){ return Object.assign({}, x); });
    const j = modal(cabecalho('Gravação', 'Editar os dados')
      + '<div class="modal-body">'
      + '<div class="field"><label for="egTitulo">Título *</label><input class="field-input" id="egTitulo" maxlength="200" value="' + esc(g.titulo) + '"></div>'
      + '<div class="field"><label for="egDesc">Descrição</label><textarea class="field-input" id="egDesc" maxlength="4000">' + esc(g.descricao || '') + '</textarea></div>'
      + '<div class="est-grade"><div class="field"><label>Matéria</label><input class="field-input" value="' + esc(nomeMateria(c, g.subject_id) || 'Sem matéria') + '" disabled></div>'
      + '<div class="field"><label for="egUni">Em qual unidade fica</label><select class="field-input" id="egUni">' + opcoesUnidade(c, g.subject_id, g.unit_id).replace('Sem unidade (escolho no estúdio)', 'Sem unidade por enquanto') + '</select></div></div>'
      + (caps.length ? '<span class="est-lab">Capítulos</span><div id="egCaps">' + caps.map(function(cp, i){ return '<div class="est-cap-ed"><span class="t">' + esc(duracao(cp.t) || '0:00') + '</span><input class="field-input" data-cap="' + i + '" value="' + esc(cp.titulo) + '" aria-label="Nome do capítulo"></div>'; }).join('') + '</div>' : '')
      + '</div><div class="modal-footer"><div class="est-msg" id="egMsg"></div><div class="modal-actions"><button type="button" class="btn btn-ghost" data-est-fechar>Cancelar</button><button type="button" class="btn" id="egSalvar">Salvar</button></div></div>');
    j.querySelector('#egSalvar').addEventListener('click', async function(){
      const titulo = j.querySelector('#egTitulo').value.trim();
      if(!titulo){ j.querySelector('#egMsg').textContent = 'Dê um título à gravação.'; return; }
      j.querySelectorAll('[data-cap]').forEach(function(inp){ const cp = caps[Number(inp.dataset.cap)]; if(cp) cp.titulo = inp.value.trim() || cp.titulo; });
      const un = j.querySelector('#egUni').value;
      const r = await conteudo().from('estudio_gravacoes').update({ titulo: titulo, descricao: j.querySelector('#egDesc').value.trim() || null, unit_id: un ? Number(un) : null, capitulos: caps }).eq('id', g.id);
      if(r.error){ j.querySelector('#egMsg').textContent = 'Não salvou: ' + r.error.message; return; }
      fecharModal(); toast('Gravação salva.'); recarregarTodas();
    });
  }

  // ── Vimeo: subir (com a pasta) ──
  const PASTA_GUARDADA = 'falcon-estudio-vimeo-pasta';
  function gb(bytes){ const n = Number(bytes); return isFinite(n) && n > 0 ? tamanho(n) : '—'; }
  async function subirVimeo(g){
    const caps = (Array.isArray(g.capitulos) ? g.capitulos : []).filter(function(x){ return x && x.tipo !== 'ops'; });
    let guardada = ''; try{ guardada = localStorage.getItem(PASTA_GUARDADA) || ''; }catch(_){}
    const j = modal(cabecalho('Vimeo', 'Subir no Vimeo')
      + '<div class="modal-body">'
      + '<div id="vmAviso"></div>'
      + '<div class="field"><label for="vmNome">Título no Vimeo *</label><input class="field-input" id="vmNome" maxlength="128" value="' + esc(g.titulo) + '"></div>'
      + '<div class="field"><label for="vmDesc">Descrição</label><textarea class="field-input" id="vmDesc" maxlength="4000">' + esc(g.descricao || '') + '</textarea></div>'
      + '<div class="field"><label for="vmPasta">Pasta do Vimeo</label><select class="field-input" id="vmPasta" disabled><option value="">Carregando as pastas…</option></select>'
      + '<p class="est-dica" id="vmPastaDica">Depois dá para mudar de pasta na própria biblioteca do Vimeo.</p></div>'
      + (caps.length ? '<label class="check"><input type="checkbox" id="vmCaps" checked><span class="check-box"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></span><span>Levar os ' + caps.length + (caps.length === 1 ? ' capítulo' : ' capítulos') + ' da gravação para o vídeo</span></label>' : '')
      + '<div class="est-vm-espaco" id="vmEspaco"></div>'
      + '<p class="est-dica">O Vimeo busca o arquivo sozinho, direto da Falcon: pode fechar esta janela e até o painel. O vídeo fica escondido no vimeo.com e só toca dentro da Falcon. Quando ficar pronto, aparecem o link da biblioteca, "Pôr na unidade" e "Liberar o espaço".</p>'
      + '</div><div class="modal-footer"><div class="est-msg" id="vmMsg"></div><div class="modal-actions"><button type="button" class="btn btn-ghost" data-est-fechar>Cancelar</button><button type="button" class="btn" id="vmSubir">' + IC.nuvem + ' Subir no Vimeo</button></div></div>');
    const sel = j.querySelector('#vmPasta'), msg = j.querySelector('#vmMsg'), bt = j.querySelector('#vmSubir');
    // conta (permissões e espaço) e pastas, juntas
    const res = await Promise.all([contaVimeo(), pastasVimeo()]);
    if(!j.isConnected) return;
    const conta = res[0], ps = res[1];
    let aviso = '';
    if(!conta || !conta.ok){
      aviso = erroVimeo(conta);
      bt.disabled = true;
    } else {
      const faltam = (conta.faltam || []).filter(function(e){ return e !== 'interact'; });
      if(faltam.length){ aviso = 'O token do Vimeo não tem as permissões ' + faltam.join(', ') + '. Crie um token novo com Upload, Edit, Private e Interact e troque o segredo VIMEO_UPLOAD_TOKEN.'; bt.disabled = true; }
      const e = conta.espaco || {}, sem = e.semana, esc2 = e.escondidos;
      let txt = '';
      if(e.livre != null && e.unidade !== 'video_count') txt += '<span>Livre na conta: <b>' + gb(e.livre) + '</b> de ' + gb(e.total) + '</span>';
      if(sem && sem.livre != null) txt += '<span>Envio livre nesta ' + (sem.periodo === 'week' ? 'semana' : sem.periodo === 'month' ? 'mês' : 'período') + ': <b>' + gb(sem.livre) + '</b></span>';
      if(esc2 && esc2.livre != null) txt += '<span>Espaço para vídeos escondidos: <b>' + gb(esc2.livre) + '</b> livres</span>';
      j.querySelector('#vmEspaco').innerHTML = txt;
      const livreMin = [e.unidade !== 'video_count' ? e.livre : null, sem && sem.livre, esc2 && esc2.livre].filter(function(x){ return x != null; });
      if(livreMin.length && Number(g.tamanho) > Math.min.apply(null, livreMin)) aviso = aviso || ('A gravação (' + tamanho(g.tamanho) + ') é maior que o espaço livre no Vimeo. O Vimeo vai recusar.');
    }
    const semPasta = conta && conta.ok && (conta.faltam || []).indexOf('interact') >= 0;
    if(semPasta){
      sel.innerHTML = '<option value="">Sem pasta (fica em Vídeos)</option>';
      j.querySelector('#vmPastaDica').textContent = 'Para escolher a pasta daqui, o token do Vimeo precisa da permissão Interact. Sem ela, o vídeo entra na biblioteca e você arrasta para a pasta no Vimeo.';
    } else if(ps && ps.ok){
      sel.innerHTML = '<option value="">Sem pasta (fica em Vídeos)</option>' + (ps.pastas || []).map(function(f){ return '<option value="' + esc(f.uri) + '"' + (f.uri === guardada ? ' selected' : '') + '>' + esc(f.caminho) + '</option>'; }).join('');
      sel.disabled = false;
    } else {
      sel.innerHTML = '<option value="">Sem pasta (fica em Vídeos)</option>';
      j.querySelector('#vmPastaDica').textContent = 'Não consegui ler as pastas: ' + erroVimeo(ps);
    }
    if(aviso) j.querySelector('#vmAviso').innerHTML = '<div class="alert alert-warn" role="alert">' + IC.aviso + '<div class="alert-body"><div class="alert-text">' + esc(aviso) + '</div></div></div>';
    bt.addEventListener('click', async function(){
      msg.textContent = '';
      const nome = j.querySelector('#vmNome').value.trim();
      if(!nome){ msg.textContent = 'Dê um título ao vídeo.'; return; }
      const uri = sel.value, op = sel.options[sel.selectedIndex];
      bt.disabled = true; bt.textContent = 'Enviando ao Vimeo…';
      const d = await funcaoVimeo({ acao: 'subir', gravacao: g.id, nome: nome, descricao: j.querySelector('#vmDesc').value.trim(), pasta: uri || null, pasta_nome: uri && op ? op.textContent : null, capitulos: !!(j.querySelector('#vmCaps') && j.querySelector('#vmCaps').checked) });
      if(!d || !d.ok){ bt.disabled = false; bt.innerHTML = IC.nuvem + ' Subir no Vimeo'; msg.textContent = erroVimeo(d); return; }
      try{ if(uri) localStorage.setItem(PASTA_GUARDADA, uri); else localStorage.removeItem(PASTA_GUARDADA); }catch(_){}
      fecharModal();
      toast(d.ja ? 'Esta gravação já estava no Vimeo.' : 'O Vimeo está buscando o arquivo. Fica pronto em alguns minutos; esta lista se atualiza sozinha.');
      recarregarTodas();
    });
  }

  // ── Vimeo: pôr na unidade (cria o bloco de vídeo no fim da seção escolhida) ──
  function htmlDescricao(t){ return String(t || '').trim().split(/\n{2,}/).map(function(p){ return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join(''); }
  async function porNaUnidade(modo, g){
    const c = ctx(modo), v = vimeoDe(g);
    if(!v || v.situacao !== 'pronto' || g.unit_id == null) return;
    const r = await Promise.all([
      conteudo().from('unit_sections').select('id, title, position').eq('unit_id', g.unit_id).order('position').order('id'),
      conteudo().from('units').select('id, status').eq('id', g.unit_id).maybeSingle(),
    ]);
    if(r[0].error){ toast('Não consegui ler as seções da unidade: ' + r[0].error.message, 'error'); return; }
    const secs = r[0].data || [];
    if(!secs.length){ toast('A unidade ainda não tem seções. Crie uma no editor da unidade.', 'error'); return; }
    const publicada = r[1].data && r[1].data.status && r[1].data.status !== 'draft';
    const prof = (g.professor_id != null && typeof c.professorBloco === 'function') ? c.professorBloco(g.professor_id) : null;
    const j = modal(cabecalho('Vimeo', 'Pôr na unidade')
      + '<div class="modal-body">'
      + (publicada ? '<div class="alert alert-warn" role="alert">' + IC.aviso + '<div class="alert-body"><div class="alert-text">Esta unidade está publicada: os alunos veem o vídeo assim que você confirmar.</div></div></div>' : '')
      + '<div class="field"><label>Unidade</label><input class="field-input" value="' + esc(nomeUnidade(c, g.subject_id, g.unit_id)) + '" disabled></div>'
      + '<div class="field"><label for="puSec">Em qual seção</label><select class="field-input" id="puSec">' + secs.map(function(x, i){ return '<option value="' + esc(x.id) + '"' + (i === secs.length - 1 ? ' selected' : '') + '>' + esc((i + 1) + ' · ' + (plain(x.title) || 'Seção')) + '</option>'; }).join('') + '</select><p class="est-dica">O vídeo entra no fim da seção. Para mudar de lugar, arraste no editor da unidade.</p></div>'
      + '<div class="field"><label for="puTit">Título do bloco</label><input class="field-input" id="puTit" maxlength="200" value="' + esc(v.nome || g.titulo) + '"></div>'
      + (prof ? '<p class="est-dica" style="margin:-.4rem 0 1rem">Apresentado por ' + esc(prof.name) + ' (a foto e o nome aparecem no bloco).</p>' : '')
      + '</div><div class="modal-footer"><div class="est-msg" id="puMsg"></div><div class="modal-actions"><button type="button" class="btn btn-ghost" data-est-fechar>Cancelar</button><button type="button" class="btn" id="puOk">' + IC.unidade + ' Pôr no fim da seção</button></div></div>');
    j.querySelector('#puOk').addEventListener('click', async function(){
      const b = this, msg = j.querySelector('#puMsg'); msg.textContent = '';
      const sec = Number(j.querySelector('#puSec').value), tit = j.querySelector('#puTit').value.trim();
      b.disabled = true;
      const u = await conteudo().from('unit_blocks').select('position').eq('unit_id', g.unit_id).eq('section_id', sec).order('position', { ascending: false }).limit(1);
      const pos = (u.data && u.data[0] && Number(u.data[0].position) >= 0) ? Number(u.data[0].position) + 1 : 0;
      const content = { url: v.player || ('https://player.vimeo.com/video/' + v.video_id) };
      if(g.descricao) content.description = htmlDescricao(g.descricao);
      if(prof) content.presenters = [prof];
      const ins = await conteudo().from('unit_blocks').insert({ unit_id: g.unit_id, section_id: sec, type: 'video', title: tit, position: pos, content: content }).select('id').single();
      if(ins.error){ b.disabled = false; msg.textContent = /row-level security|permission/i.test(ins.error.message) ? 'Você não pode editar esta matéria.' : 'Não deu certo: ' + ins.error.message; return; }
      fecharModal();
      toast('O vídeo entrou na unidade, no fim da seção.' + (publicada ? ' Os alunos já veem.' : ''));
      recarregarTodas();
    });
  }

  // ── Vimeo: liberar o espaço (a função confere com o Vimeo antes de apagar o arquivo) ──
  async function liberarEspaco(g, b){
    b.disabled = true;
    const d = await funcaoVimeo({ acao: 'liberar', gravacao: g.id });
    if(!d || !d.ok){ b.disabled = false; toast(erroVimeo(d), 'error'); return; }
    toast('O arquivo saiu da Falcon' + (g.tamanho ? ' (' + tamanho(g.tamanho) + ' livres)' : '') + '. A gravação continua tocando pelo Vimeo.');
    recarregarTodas();
  }

  // apagar: dois cliques no mesmo botão (sem janela de confirmação)
  function confirmar(b, fazer, pergunta){
    if(b.dataset.conf){ fazer(); return; }
    b.dataset.conf = '1'; b.classList.add('conf'); const antes = b.innerHTML; b.textContent = pergunta || 'Apagar?';
    setTimeout(function(){ if(b.isConnected){ delete b.dataset.conf; b.classList.remove('conf'); b.innerHTML = antes; } }, 4000);
  }
  async function apagarGravacao(g){
    if(g.caminho && !arquivoLiberado(g)){
      const r = await window._sb.storage.from('estudio').remove([g.caminho]);
      if(r.error && !/not.?found/i.test(r.error.message)){ toast('Não apaguei o arquivo: ' + r.error.message, 'error'); return; }
    }
    const d = await conteudo().from('estudio_gravacoes').delete().eq('id', g.id);
    if(d.error){ toast('Não apaguei: ' + d.error.message, 'error'); return; }
    toast('Gravação apagada.'); recarregarTodas();
  }
  async function apagarEvento(e){
    const d = await conteudo().from('estudio_eventos').delete().eq('id', e.id);
    if(d.error){ toast('Não apaguei: ' + d.error.message, 'error'); return; }
    toast('Evento apagado. As gravações dele continuam na lista.'); recarregarTodas();
  }

  function recarregarTodas(){ telas.forEach(function(_, el){ if(el.isConnected) carregar(el); else telas.delete(el); }); }

  function ligar(el){
    if(el.dataset.estLigado) return;
    el.dataset.estLigado = '1';
    el.addEventListener('click', function(x){
      const b = x.target.closest('[data-est]'); if(!b) return;
      const T = telas.get(el); if(!T) return;
      const ac = b.dataset.est, id = Number(b.dataset.id);
      const ev = (T.eventos || []).find(function(e){ return e.id === id; });
      const g = (T.gravacoes || []).find(function(e){ return e.id === id; });
      if(ac === 'novo') abrirEvento(T.modo, null);
      else if(ac === 'atualizar') carregar(el);
      else if(ac === 'entrar' && ev) abrirEstudio(ev.id);
      else if(ac === 'entrarConv' && id) abrirEstudio(id);
      else if(ac === 'recusarConv' && id) confirmar(b, function(){ recusarConvite(id); }, 'Recusar?');
      else if(ac === 'copiarPag' && ev && ev.slug) copiarPagina(ev.slug, b);
      else if(ac === 'editarEv' && ev) abrirEvento(T.modo, ev);
      else if(ac === 'apagarEv' && ev) confirmar(b, function(){ apagarEvento(ev); });
      else if(ac === 'assistir' && g) assistir(g);
      else if(ac === 'baixar' && g) baixar(g);
      else if(ac === 'editarGrav' && g) editarGravacao(T.modo, g);
      else if(ac === 'apagarGrav' && g) confirmar(b, function(){ apagarGravacao(g); });
      else if(ac === 'vimeo' && g) subirVimeo(g);
      else if(ac === 'porUnidade' && g) porNaUnidade(T.modo, g);
      else if(ac === 'liberar' && g) confirmar(b, function(){ liberarEspaco(g, b); }, 'Apagar o arquivo da Falcon?');
    });
    el.addEventListener('change', function(x){
      const f = x.target.dataset.estFiltro; if(!f) return;
      const T = telas.get(el); if(!T) return;
      if(f === 'prof') T.filtroProf = x.target.value; else T.filtroMat = x.target.value;
      telas.forEach(function(o){ if(o.modo === 'equipe'){ o.filtroProf = T.filtroProf; o.filtroMat = T.filtroMat; } });
      recarregarTodas();
    });
  }

  window.EstudioAdmin = {
    // monta (ou atualiza) a tela: modo 'sala' (professor ou visita) ou 'equipe'; parte 'tudo' | 'eventos' | 'gravacoes'
    abrir: function(el, modo, parte){
      if(!el || !window._sb) return;
      css();
      const m = modo === 'equipe' ? 'equipe' : 'sala';
      let T = telas.get(el);
      if(!T || T.modo !== m || T.ctxModo !== ctx(m).modo){
        clearTimeout(T && T.relogio);
        T = { modo: m, ctxModo: ctx(m).modo, parte: parte || 'tudo', eventos: null, gravacoes: null, espaco: null, convites: [], uso: null, usoPedido: false, filtroProf: '', filtroMat: '', carregando: false, erro: '', vez: 0, relogio: null };
        telas.set(el, T);
      }
      T.parte = parte || T.parte;
      ligar(el);
      return carregar(el);
    },
    novoEvento: function(modo){ abrirEvento(modo === 'equipe' ? 'equipe' : 'sala', null); },
  };
})();
