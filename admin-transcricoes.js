/* Falcon · Admin · Transcrições dos vídeos (SQL 207), 02/12/2026. Tutor vê a unidade inteira, pacote 3.
   A legenda que o Vimeo faz do áudio de cada vídeo das unidades vira a transcrição: o tutor da unidade lê o que o
   professor disse (ler_transcricao, tutor-chat 5.9) e o aluno vê a transcrição embaixo do vídeo (video-transcricao.js).
   Aqui a equipe busca as legendas no Vimeo (Edge Function transcricoes-vimeo, em lotes de 15) e vê quais vídeos estão
   com transcrição, sem legenda no Vimeo, com erro ou ainda por buscar. Buscar no Vimeo não custa nada.
   Script comum (sem módulo), carregado no fim do admin.html. Expõe window.TranscricoesVideo. */
(function(){
  'use strict';

  var FILTROS = [['todos', 'Todos'], ['ok', 'Com transcrição'], ['faltam', 'Faltam buscar'], ['sem_legenda', 'Sem legenda no Vimeo'], ['erro', 'Com erro']];
  var S = { el: null, filtro: 'todos', busca: '', linhas: [], token: null, ocupado: false, progresso: null, msg: null, carregando: false };

  var CSS = [
    '.vtr{color:var(--text);font-family:var(--sans);font-weight:300;min-width:0}',
    '.vtr *,.vtr *::before,.vtr *::after{box-sizing:border-box}',
    '.vtr p{margin:0}',
    '.vtr svg{stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}',
    '.vtr .vtr-intro{font-weight:200;font-size:.88rem;line-height:1.7;color:var(--text-dim);max-width:780px;margin:-.4rem 0 1.4rem}',
    '.vtr .vtr-nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.8rem;margin-bottom:1.2rem}',
    '.vtr .vtr-num{padding:1rem 1.1rem;border:1px solid var(--accent-border-soft);border-radius:var(--radius-lg);background:var(--bg-card)}',
    '.vtr .vtr-num b{display:block;font-family:var(--serif);font-weight:400;font-size:1.9rem;line-height:1.1;color:var(--text)}',
    '.vtr .vtr-num span{display:block;margin-top:.35rem;font-size:.6rem;letter-spacing:.18em;text-transform:uppercase;color:var(--text-dim)}',
    '.vtr .vtr-num.is-ok b{color:var(--green)}',
    '.vtr .vtr-acoes{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;margin-bottom:1.2rem}',
    '.vtr .vtr-prog{flex:1 1 260px;display:flex;flex-direction:column;gap:.4rem;max-width:420px}',
    '.vtr .vtr-prog-h{display:flex;justify-content:space-between;align-items:baseline;font-size:.62rem;letter-spacing:.16em;text-transform:uppercase;color:var(--text-dim)}',
    '.vtr .vtr-prog-h b{font-weight:400;color:var(--accent);font-variant-numeric:tabular-nums;letter-spacing:.05em}',
    '.vtr .prog{width:100%;height:2px;background:var(--accent-border-soft);border-radius:999px;overflow:hidden}',
    '.vtr .prog-bar{height:100%;background:var(--accent);border-radius:999px;transition:width .6s var(--ease)}',
    '.vtr .alert{display:flex;gap:.9rem;align-items:flex-start;padding:1rem 1.2rem;border-radius:var(--radius);border:1px solid var(--accent-border);background:var(--accent-xlo);font-size:.88rem;line-height:1.6;color:var(--text);margin-bottom:1.2rem}',
    '.vtr .alert-icon{width:20px;height:20px;margin-top:1px;color:var(--accent)}',
    '.vtr .alert-body{flex:1;display:flex;flex-direction:column;gap:.35rem;min-width:0}',
    '.vtr .alert-title{font-family:var(--serif);font-weight:500;font-size:1rem;line-height:1.3;color:var(--text)}',
    '.vtr .alert-text{color:var(--text-dim)}',
    '.vtr .alert-text ol{margin:.3rem 0 0;padding-left:1.2rem;display:flex;flex-direction:column;gap:.3rem}',
    '.vtr .alert-text code{font-family:var(--mono);font-size:.8rem;color:var(--accent)}',
    '.vtr .alert-warn{border-color:var(--amber-border);background:var(--amber-lo)}',
    '.vtr .alert-warn .alert-icon,.vtr .alert-warn .alert-title{color:var(--amber)}',
    '.vtr .alert-error{border-color:var(--red-border);background:var(--red-lo)}',
    '.vtr .alert-error .alert-icon,.vtr .alert-error .alert-title{color:var(--red)}',
    '.vtr .alert-success{border-color:var(--green-border);background:var(--green-lo)}',
    '.vtr .alert-success .alert-icon,.vtr .alert-success .alert-title{color:var(--green)}',
    '.vtr .tbl-wrap{background:var(--bg-card);border:1px solid var(--accent-border-soft);border-radius:var(--radius-lg);overflow:hidden}',
    '.vtr .tbl-bar{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap;padding:.9rem 1.1rem;border-bottom:1px solid var(--accent-border-soft);background:var(--bg-elev,var(--bg-elevated))}',
    '.vtr .tbl-bar-search{flex:1;min-width:200px;max-width:320px;position:relative;display:flex;align-items:center}',
    '.vtr .tbl-bar-search svg{position:absolute;left:.8rem;width:14px;height:14px;color:var(--text-mute,var(--text-dim))}',
    '.vtr .tbl-bar-search input{width:100%;padding:.55rem .8rem .55rem 2.3rem;background:transparent;border:1px solid var(--accent-border-soft);border-radius:var(--radius);font-family:var(--sans);font-weight:300;font-size:.85rem;color:var(--text)}',
    '.vtr .tbl-bar-search input:focus{outline:none;border-color:var(--accent);background:var(--accent-xlo)}',
    '.vtr .filter-btn{display:inline-flex;align-items:center;gap:.4rem;padding:.48rem .85rem;border-radius:var(--radius);background:transparent;border:1px solid var(--accent-border-soft);font-family:var(--sans);font-weight:300;font-size:.6rem;letter-spacing:.16em;text-transform:uppercase;color:var(--text-dim);cursor:pointer;transition:all .3s var(--ease)}',
    '.vtr .filter-btn:hover{color:var(--accent);border-color:var(--accent-border)}',
    '.vtr .filter-btn.is-active{color:var(--accent);border-color:var(--accent);background:var(--accent-lo)}',
    '.vtr .filter-btn .count{font-weight:500;font-size:.62rem;padding:.1rem .35rem;border-radius:2px;background:var(--accent);color:var(--bg);margin-left:.2rem;letter-spacing:0}',
    '.vtr .vtr-rolar{max-height:62vh;overflow:auto}',
    '.vtr .tbl{width:100%;border-collapse:collapse;font-size:.86rem}',
    '.vtr .tbl thead th{position:sticky;top:0;z-index:1;text-align:left;padding:.8rem 1rem;font-weight:400;font-size:.58rem;letter-spacing:.18em;text-transform:uppercase;color:var(--accent);border-bottom:1px solid var(--accent-border);background:var(--bg-elev,var(--bg-elevated));white-space:nowrap}',
    '.vtr .tbl tbody td{padding:.75rem 1rem;color:var(--text);border-bottom:1px solid var(--accent-border-soft);vertical-align:middle}',
    '.vtr .tbl tbody tr:hover{background:var(--accent-xlo)}',
    '.vtr .tbl tbody tr:last-child td{border-bottom:none}',
    '.vtr .col-name{font-family:var(--serif);font-weight:400;font-size:.98rem;line-height:1.3}',
    '.vtr .col-sub{display:block;margin-top:.2rem;font-family:var(--sans);font-weight:300;font-size:.72rem;color:var(--text-dim);line-height:1.45}',
    '.vtr .col-num{font-variant-numeric:tabular-nums;color:var(--text-dim);font-size:.8rem;white-space:nowrap}',
    '.vtr .col-actions{text-align:right;white-space:nowrap}',
    '.vtr .chip{display:inline-flex;align-items:center;gap:.4rem;padding:.25rem .6rem;border:1px solid var(--accent-border-soft);border-radius:2px;font-size:.58rem;letter-spacing:.14em;text-transform:uppercase;color:var(--text-dim);background:var(--accent-xlo);white-space:nowrap}',
    '.vtr .chip-success{color:var(--green);border-color:var(--green-border);background:var(--green-lo)}',
    '.vtr .chip-warn{color:var(--amber);border-color:var(--amber-border);background:var(--amber-lo)}',
    '.vtr .chip-error{color:var(--red);border-color:var(--red-border);background:var(--red-lo)}',
    '.vtr .btn-icon-sm{width:28px;height:28px;padding:0;display:inline-grid;place-items:center;background:transparent;border:1px solid var(--accent-border-soft);border-radius:2px;color:var(--text-dim);cursor:pointer;transition:all .25s var(--ease)}',
    '.vtr .btn-icon-sm svg{width:12px;height:12px}',
    '.vtr .btn-icon-sm:hover:not(:disabled){color:var(--accent);border-color:var(--accent-border)}',
    '.vtr .btn-icon-sm:disabled{opacity:.4;cursor:default}',
    '.vtr .vtr-vazio{padding:2.4rem 1rem;text-align:center;color:var(--text-dim);font-size:.86rem}',
    '.vtr .vtr-erro-txt{display:block;margin-top:.25rem;font-size:.72rem;color:var(--red);line-height:1.4}',
    '.vtr .vtr-erro-txt.is-aviso{color:var(--amber)}'
  ].join('\n');
  var IC = {
    busca: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    info: '<svg class="alert-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
    aviso: '<svg class="alert-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9.5 16.5h-19z"/><path d="M12 10v4M12 17h.01"/></svg>',
    ok: '<svg class="alert-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.8"/></svg>',
    atualizar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>'
  };

  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function conteudo(){ return window._sb.schema('conteudo'); }
  function toast(m, t){ try{ if(window.ueToast) window.ueToast(m, t || 'success'); }catch(_){ } }
  function css(){
    if(document.getElementById('vtrCss')) return;
    var st = document.createElement('style'); st.id = 'vtrCss'; st.textContent = CSS; document.head.appendChild(st);
  }
  // a mesma conta de conteudo.video_chave (SQL 207) e da Edge Function
  function chave(url){
    var s = String(url || '');
    var m = s.match(/player\.vimeo\.com\/video\/([0-9]+)/) || s.match(/vimeo\.com\/([0-9]{5,})/) || s.match(/vimeo\.com\/[a-z]+\/[^/?#]+\/([0-9]{5,})/);
    return m ? 'vimeo:' + m[1] : null;
  }
  function minutos(seg){ return seg ? Math.max(1, Math.round(seg / 60)) + ' min' : ''; }
  function data(iso){ try{ return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }); }catch(_){ return ''; } }
  function plain(h){ var d = document.createElement('div'); d.innerHTML = String(h || ''); return (d.textContent || '').replace(/\s+/g, ' ').trim(); }

  async function todos(q){
    var out = [], de = 0;
    for(;;){
      var r = await q().range(de, de + 999);
      if(r.error) throw r.error;
      out = out.concat(r.data || []);
      if(!r.data || r.data.length < 1000) break;
      de += 1000;
    }
    return out;
  }

  // Os vídeos das unidades, um por chave do Vimeo (o mesmo vídeo em dois blocos é uma transcrição só).
  async function carregar(){
    S.carregando = true; pintar();
    try{
      var blocos = await todos(function(){ return conteudo().from('unit_blocks').select('id, unit_id, title, content').eq('type', 'video').order('id'); });
      var trans = [];
      try{ trans = await todos(function(){ return conteudo().from('video_transcricoes').select('video_chave, situacao, origem, palavras, duracao_seg, titulo_vimeo, erro, atualizado_em'); }); }
      catch(e){ S.msg = { tipo: 'error', titulo: 'A tabela das transcrições ainda não existe', texto: 'Falta rodar o SQL 207 no Supabase.' }; }
      var unIds = Array.from(new Set(blocos.map(function(b){ return b.unit_id; }).filter(function(x){ return x != null; })));
      var unidades = {};
      for(var i = 0; i < unIds.length; i += 200){
        var r = await conteudo().from('units').select('id, title, number').in('id', unIds.slice(i, i + 200));
        (r.data || []).forEach(function(u){ unidades[u.id] = u; });
      }
      var porT = {}; trans.forEach(function(t){ porT[t.video_chave] = t; });
      var porChave = {};
      blocos.forEach(function(b){
        var c = chave(b.content && b.content.url);
        if(!c) return;
        var u = unidades[b.unit_id];
        var onde = u ? ((u.number ? u.number + ' · ' : '') + plain(u.title)) : 'Unidade ' + b.unit_id;
        if(!porChave[c]) porChave[c] = { chave: c, titulo: plain(b.title) || 'Vídeo sem título', onde: [onde], t: porT[c] || null };
        else if(porChave[c].onde.indexOf(onde) < 0) porChave[c].onde.push(onde);
      });
      S.linhas = Object.keys(porChave).map(function(k){ return porChave[k]; });
    }catch(e){
      S.msg = { tipo: 'error', titulo: 'Não consegui ler os vídeos', texto: String((e && e.message) || e) };
    }finally{ S.carregando = false; }
    pintar();
  }

  async function verToken(){
    try{
      var r = await window._sb.functions.invoke('transcricoes-vimeo', { body: { acao: 'situacao' } });
      S.token = (r && r.data && typeof r.data.token === 'boolean') ? r.data.token : null;
    }catch(_){ S.token = null; }
    pintar();
  }

  function situacao(l){ return l.t ? l.t.situacao : 'faltam'; }
  function contagem(){
    var c = { todos: S.linhas.length, ok: 0, faltam: 0, sem_legenda: 0, erro: 0 };
    S.linhas.forEach(function(l){ c[situacao(l)]++; });
    return c;
  }

  // Busca em lotes até acabar (ou só as chaves pedidas). refazer = de novo as sem legenda e com erro.
  async function buscar(opc){
    if(S.ocupado) return;
    S.ocupado = true; S.msg = null;
    var c0 = contagem();
    var total = opc && opc.chaves ? opc.chaves.length : (opc && opc.refazer ? c0.sem_legenda + c0.erro : c0.faltam);
    S.progresso = { feitos: 0, total: total, ok: 0, sem: 0, erro: 0 };
    pintar();
    var voltas = 0;
    try{
      for(;;){
        if(++voltas > 60) break;
        var body = { acao: 'buscar', max: 15 };
        if(opc && opc.chaves) body.chaves = opc.chaves;
        if(opc && opc.refazer) body.refazer = true;
        var r = await window._sb.functions.invoke('transcricoes-vimeo', { body: body });
        var d = r && r.data;
        if(r && r.error){ throw new Error(r.error.message || 'a função não respondeu'); }
        if(d && d.erro === 'sem_token'){ S.token = false; break; }
        if(!d || !Array.isArray(d.feitos)) throw new Error((d && d.error) || 'resposta inesperada');
        d.feitos.forEach(function(f){
          S.progresso.feitos++;
          if(f.situacao === 'ok') S.progresso.ok++; else if(f.situacao === 'sem_legenda') S.progresso.sem++; else S.progresso.erro++;
        });
        pintar();
        if(d.parada && d.parada.motivo === 'token'){ S.msg = { tipo: 'error', titulo: 'O Vimeo recusou o token', texto: 'Confira se o token tem os escopos public e private e se foi guardado com o nome VIMEO_TOKEN nos segredos das Edge Functions.' }; break; }
        if(d.parada && d.parada.motivo === 'limite'){ await new Promise(function(ok){ setTimeout(ok, Math.min(90, d.parada.espera || 60) * 1000); }); continue; }
        if(opc && opc.chaves) break;
        if(!d.restantes || !d.feitos.length) break;
      }
      if(!S.msg && S.progresso.feitos) S.msg = { tipo: 'success', titulo: 'Busca terminada', texto: S.progresso.ok + ' com transcrição, ' + S.progresso.sem + ' sem legenda no Vimeo, ' + S.progresso.erro + ' com erro.' };
    }catch(e){
      S.msg = { tipo: 'error', titulo: 'A busca parou', texto: String((e && e.message) || e) + '. O que já veio ficou guardado; clique de novo para continuar.' };
    }finally{
      S.ocupado = false;
      await carregar();
    }
  }

  function alertaHtml(tipo, titulo, texto){
    var ic = tipo === 'success' ? IC.ok : tipo === 'info' ? IC.info : IC.aviso;
    return '<div class="alert' + (tipo ? ' alert-' + tipo : '') + '">' + ic + '<div class="alert-body"><div class="alert-title">' + esc(titulo) + '</div><div class="alert-text">' + texto + '</div></div></div>';
  }

  function pintar(){
    if(!S.el) return;
    var c = contagem();
    var h = '<div class="vtr">';
    h += '<p class="vtr-intro">A legenda que o Vimeo faz do áudio de cada vídeo vira a transcrição: o tutor da unidade lê o que o professor disse (e cita o minuto) e o aluno lê a transcrição embaixo do vídeo. Buscar no Vimeo não custa nada; vídeo novo ou trocado aparece aqui como "Faltam buscar".</p>';
    if(S.token === false){
      h += alertaHtml('warn', 'Falta o token do Vimeo',
        'Só o dono da conta do Vimeo cria o token, e ele fica guardado no Supabase (ninguém o vê aqui):'
        + '<ol><li>Em developer.vimeo.com, entre com a conta dos vídeos e clique em <b>Create an app</b> (nome: Falcon transcrições; "Will people besides you be able to access your app?": <b>No</b>).</li>'
        + '<li>Na página do app, em <b>Generate an access token</b>, escolha <b>Authenticated (you)</b>, marque os escopos <b>Public</b> e <b>Private</b> e clique em <b>Generate</b>. Copie o token (ele só aparece uma vez).</li>'
        + '<li>No Supabase: Edge Functions › Secrets › Add new secret, com o nome <code>VIMEO_TOKEN</code> e o token como valor. Salve.</li>'
        + '<li>Volte aqui e recarregue esta aba.</li></ol>');
    }
    if(S.msg) h += alertaHtml(S.msg.tipo, S.msg.titulo, esc(S.msg.texto));
    h += '<div class="vtr-nums">'
      + '<div class="vtr-num"><b>' + c.todos + '</b><span>Vídeos no Vimeo</span></div>'
      + '<div class="vtr-num is-ok"><b>' + c.ok + '</b><span>Com transcrição</span></div>'
      + '<div class="vtr-num"><b>' + c.faltam + '</b><span>Faltam buscar</span></div>'
      + '<div class="vtr-num"><b>' + c.sem_legenda + '</b><span>Sem legenda no Vimeo</span></div>'
      + '<div class="vtr-num"><b>' + c.erro + '</b><span>Com erro</span></div>'
      + '</div>';
    var pode = S.token !== false && !S.ocupado && !S.carregando;
    h += '<div class="vtr-acoes">'
      + '<button type="button" class="btn" data-vtr="buscar"' + (pode && c.faltam ? '' : ' disabled') + '>Buscar as que faltam' + (c.faltam ? ' (' + c.faltam + ')' : '') + '</button>'
      + '<button type="button" class="btn btn-ghost" data-vtr="refazer"' + (pode && (c.sem_legenda + c.erro) ? '' : ' disabled') + '>Tentar de novo sem legenda e com erro</button>';
    if(S.progresso && (S.ocupado || S.progresso.feitos)){
      var pct = S.progresso.total ? Math.min(100, Math.round(100 * S.progresso.feitos / S.progresso.total)) : 100;
      h += '<div class="vtr-prog"><div class="vtr-prog-h"><span>' + (S.ocupado ? 'Buscando no Vimeo' : 'Última busca') + '</span><b>' + S.progresso.feitos + ' de ' + S.progresso.total + '</b></div><div class="prog"><div class="prog-bar" style="width:' + pct + '%"></div></div></div>';
    }
    h += '</div>';

    // tabela
    var q = S.busca.trim().toLowerCase();
    var lista = S.linhas.filter(function(l){
      if(S.filtro !== 'todos' && situacao(l) !== S.filtro) return false;
      return !q || (l.titulo + ' ' + l.onde.join(' ')).toLowerCase().indexOf(q) >= 0;
    }).sort(function(a, b){ return a.onde[0].localeCompare(b.onde[0], 'pt-BR', { numeric: true }) || a.titulo.localeCompare(b.titulo, 'pt-BR'); });
    h += '<div class="tbl-wrap"><div class="tbl-bar">'
      + '<label class="tbl-bar-search">' + IC.busca + '<input type="search" data-vtr-busca placeholder="Procurar vídeo ou unidade" value="' + esc(S.busca) + '"></label>'
      + FILTROS.map(function(f){ return '<button type="button" class="filter-btn' + (S.filtro === f[0] ? ' is-active' : '') + '" data-vtr-filtro="' + f[0] + '">' + f[1] + '<span class="count">' + (c[f[0]] || 0) + '</span></button>'; }).join('')
      + '</div>';
    if(S.carregando && !S.linhas.length) h += '<div class="vtr-vazio">Carregando os vídeos…</div>';
    else if(!lista.length) h += '<div class="vtr-vazio">Nenhum vídeo neste filtro.</div>';
    else {
      h += '<div class="vtr-rolar"><table class="tbl"><thead><tr><th>Vídeo</th><th>Situação</th><th>Duração</th><th>Palavras</th><th>Atualizado</th><th></th></tr></thead><tbody>';
      lista.forEach(function(l){
        var s = situacao(l), t = l.t;
        var chip = s === 'ok' ? '<span class="chip chip-success">' + (t.origem === 'vimeo_auto' ? 'Automática' : 'Legenda enviada') + '</span>'
          : s === 'sem_legenda' ? '<span class="chip chip-warn">Sem legenda</span>'
          : s === 'erro' ? '<span class="chip chip-error">Erro</span>' : '<span class="chip">Falta buscar</span>';
        h += '<tr><td><span class="col-name">' + esc(l.titulo) + '</span><span class="col-sub">' + esc(l.onde.join(' · ')) + '</span>'
          + ((s === 'erro' || s === 'sem_legenda') && t && t.erro ? '<span class="vtr-erro-txt' + (s === 'sem_legenda' ? ' is-aviso' : '') + '">' + esc(t.erro) + '</span>' : '') + '</td>'   // sem legenda: o motivo (EF v1.1: legenda só em outro idioma, quase vazia)
          + '<td>' + chip + '</td>'
          + '<td class="col-num">' + esc(t ? minutos(t.duracao_seg) : '') + '</td>'
          + '<td class="col-num">' + (t && t.palavras ? Number(t.palavras).toLocaleString('pt-BR') : '') + '</td>'
          + '<td class="col-num">' + (t ? esc(data(t.atualizado_em)) : '') + '</td>'
          + '<td class="col-actions"><button type="button" class="btn-icon-sm" data-vtr-um="' + esc(l.chave) + '" data-tip="Buscar de novo no Vimeo" aria-label="Buscar de novo no Vimeo"' + (pode ? '' : ' disabled') + '>' + IC.atualizar + '</button></td></tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '</div></div>';
    var foco = document.activeElement && document.activeElement.hasAttribute && document.activeElement.hasAttribute('data-vtr-busca');
    S.el.innerHTML = h;
    if(foco){ var inp = S.el.querySelector('[data-vtr-busca]'); if(inp){ inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } }
  }

  function ligar(el){
    if(el.__vtr) return;
    el.__vtr = true;
    el.addEventListener('click', function(e){
      var b = e.target.closest('[data-vtr],[data-vtr-filtro],[data-vtr-um]');
      if(!b || b.disabled) return;
      if(b.hasAttribute('data-vtr-filtro')){ S.filtro = b.getAttribute('data-vtr-filtro'); pintar(); return; }
      if(b.hasAttribute('data-vtr-um')){ buscar({ chaves: [b.getAttribute('data-vtr-um')] }); return; }
      var a = b.getAttribute('data-vtr');
      if(a === 'buscar') buscar(null);
      else if(a === 'refazer') buscar({ refazer: true });
    });
    var t = null;
    el.addEventListener('input', function(e){
      if(!e.target.hasAttribute('data-vtr-busca')) return;
      S.busca = e.target.value;
      clearTimeout(t); t = setTimeout(pintar, 200);
    });
  }

  function montarPagina(el){
    if(!el) return;
    css();
    S.el = el;
    ligar(el);
    if(!S.ocupado){ S.msg = null; carregar(); verToken(); }
    else pintar();
  }

  window.TranscricoesVideo = { montarPagina: montarPagina };
})();
