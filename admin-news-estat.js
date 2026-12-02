/* Falcon · Admin · Estatísticas da News (The Peregrine Herald), 02/12/2026. Igual à maquete aprovada (artifact 8LdVZqGB, v5).
   Terceira página do painel da News, ao lado de "Edições" e "Fontes e receita da IA" (admin-news.js chama NewsEstat.abrir).
   Regra do dono: SÓ números da edição inteira, nunca notícia por notícia (dado questionável). Leitor = quem abriu a edição;
   tempo = página aberta e em uso, como nas unidades. Dentro da edição, só cliques e respostas de verdade; o cartão de verbete
   conta quando fica aberto 2 segundos (a página diz isso). Equipe e professores não contam; visitante só pelo número do navegador.
   Os números vêm de conteudo.news_estatisticas (uma edição, num período) e conteudo.news_estat_edicoes (comparar e planilha),
   do SQL 206. A meta e o lembrete pelo sino são do superadmin (news_meta_gravar, news_lembrar_sumidos).
   "Pro" e não "pagante": a maior parte do acesso foi liberada pela equipe; quem comprou de fato aparece no funil.
   Script comum (sem módulo), carregado no fim do admin.html. Expõe window.NewsEstat.abrir(el, { super }). */
(function(){
  'use strict';

  var CSS = [
    '.ne{color:var(--text);font-family:var(--sans);font-weight:300;min-width:0;display:flex;flex-direction:column;gap:1.4rem;margin-top:1.2rem}',
    '.ne *,.ne *::before,.ne *::after{box-sizing:border-box}',
    '.ne p{margin:0}',
    '.ne-topo{display:flex;flex-wrap:wrap;gap:1rem;align-items:flex-end;justify-content:space-between}',
    '.ne-topo h2{margin:0;font-family:var(--serif);font-weight:500;font-size:2rem;line-height:1.1}',
    '.ne-topo .ne-sub{margin-top:.35rem;font-size:.86rem;color:var(--text-dim)}',
    '.ne-ctl{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center}',
    '.ne-ctl select,.ne-ctl input,.ne-meta-ed input{background:var(--bg-card);color:var(--text);border:1px solid var(--accent-border-soft);border-radius:var(--radius);font-family:var(--sans);font-weight:300;font-size:.82rem;padding:.5rem .6rem;min-height:2.3rem}',
    '.ne-ctl select:focus,.ne-ctl input:focus,.ne-meta-ed input:focus{outline:none;border-color:var(--accent)}',
    '.ne-datas{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;font-size:.8rem;color:var(--text-dim)}',
    '.ne-aviso{display:flex;flex-wrap:wrap;gap:.4rem 1.4rem;align-items:center;padding:.8rem 1rem;border:1px dashed var(--accent-border);border-radius:var(--radius);font-size:.84rem;line-height:1.55;color:var(--text-dim)}',
    '.ne-aviso b{font-weight:400;color:var(--text)}',
    '.ne-aviso .ne-dir{margin-left:auto}',
    '.ne-sec{margin:.6rem 0 0;font-family:var(--serif);font-weight:500;font-size:1.6rem;line-height:1.15}',
    '.ne-sec-nota{margin-top:-.9rem !important;font-size:.84rem;line-height:1.55;color:var(--text-dim)}',
    '.ne-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:1rem}',
    '.ne-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:1rem}',
    '.ne-cx{border:1px solid var(--accent-border-soft);border-radius:var(--radius-lg);background:var(--bg-card);padding:1.1rem 1.2rem;display:flex;flex-direction:column;gap:.75rem;min-width:0}',
    '.ne-lab{font-size:.62rem;letter-spacing:.18em;text-transform:uppercase;color:var(--accent);font-weight:400}',
    '.ne-num{font-family:var(--serif);font-weight:500;font-size:2.3rem;line-height:1;color:var(--text)}',
    '.ne-dim{font-size:.8rem;line-height:1.5;color:var(--text-dim)}',
    '.ne-ttl{margin:0;font-family:var(--serif);font-weight:500;font-size:1.3rem;line-height:1.2;color:var(--text)}',
    '.ne-li{display:flex;justify-content:space-between;gap:.8rem;font-size:.86rem;line-height:1.45}',
    '.ne-li>span:last-child{text-align:right;white-space:nowrap}',
    '.ne-par{display:flex;flex-direction:column;gap:.35rem}',
    '.ne-trilho{height:8px;border-radius:4px;background:var(--text-ghost);overflow:hidden}',
    '.ne-trilho i{display:block;height:8px;border-radius:4px;background:var(--accent)}',
    '.ne-pilha{display:flex;height:26px;gap:2px;border-radius:4px;overflow:hidden;background:var(--text-ghost)}',
    '.ne-pilha i{display:block;min-width:2px}',
    '.ne-c1{background:var(--accent)}',
    '.ne-c2{background:var(--accent);opacity:.62}',
    '.ne-c3{background:var(--accent);opacity:.34}',
    '.ne-leg{display:inline-flex;gap:.5rem;align-items:center}',
    '.ne-leg i{width:10px;height:10px;border-radius:2px;flex:none}',
    '.ne-barras{display:flex;align-items:flex-end;gap:3px;height:150px;border-bottom:1px solid var(--text-ghost)}',
    '.ne-barras i{flex:1;display:block;background:var(--accent);border-radius:4px 4px 0 0;min-height:2px}',
    '.ne-barras i.zero{background:var(--text-ghost)}',
    '.ne-eixo{display:flex;justify-content:space-between;font-size:.72rem;color:var(--text-mute)}',
    '.ne-calor{display:flex;flex-direction:column;gap:3px}',
    '.ne-calor-l{display:grid;grid-template-columns:34px repeat(24,minmax(0,1fr));gap:2px;align-items:center}',
    '.ne-calor-l span{font-size:.72rem;color:var(--text-dim)}',
    '.ne-calor-l i{display:block;height:14px;border-radius:2px;background:var(--accent)}',
    '.ne-calor-l i.zero{background:var(--text-ghost);opacity:1}',
    '.ne-calor-eixo{display:grid;grid-template-columns:34px repeat(4,minmax(0,1fr));font-size:.72rem;color:var(--text-mute)}',
    '.ne-semaforo{display:inline-flex;align-items:center;gap:.4rem;font-size:.8rem}',
    '.ne-semaforo svg{flex:none}',
    '.ne-semaforo.ok{color:var(--green)}',
    '.ne-semaforo.quase{color:var(--amber)}',
    '.ne-semaforo.baixo{color:var(--error)}',
    '.ne-link{background:none;border:none;padding:0;cursor:pointer;font-family:var(--sans);font-weight:300;font-size:.76rem;color:var(--accent);text-decoration:none;border-bottom:1px solid var(--accent-border-soft);align-self:flex-start}',
    '.ne-link:hover{border-color:var(--accent)}',
    '.ne-meta-ed{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;font-size:.78rem;color:var(--text-dim)}',
    '.ne-meta-ed input{width:5rem}',
    '.ne-item{display:flex;flex-direction:column;gap:.25rem;padding-bottom:.6rem;border-bottom:1px solid var(--text-ghost)}',
    '.ne-item:last-child{border-bottom:none;padding-bottom:0}',
    '.ne-item .ne-err{color:var(--error)}',
    '.ne-pos{display:inline-block;width:1.8rem;color:var(--accent)}',
    '.ne-fid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:1.2rem}',
    '.ne-fid .ne-num{margin:.45rem 0 .3rem}',
    '.ne-lembra{display:flex;flex-wrap:wrap;gap:.8rem;align-items:center;padding-top:.8rem;border-top:1px solid var(--text-ghost)}',
    '.ne-lembra .btn{margin-left:auto}',
    '.ne-chips{display:flex;flex-wrap:wrap;gap:.5rem}',
    '.ne-chips span{display:inline-flex;gap:.5rem;align-items:center;padding:.4rem .7rem;border:1px solid var(--accent-border-soft);border-radius:var(--radius);font-size:.8rem}',
    '.ne-chips b{font-weight:500;color:var(--accent)}',
    '.ne-tab-cx{padding:0;gap:0}',
    '.ne-tab-topo{padding:1.1rem 1.2rem .7rem;display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;justify-content:space-between}',
    '.ne-tab-rola{overflow-x:auto}',
    '.ne-tab{width:100%;min-width:640px;border-collapse:collapse;font-size:.84rem}',
    '.ne-tab th{text-align:left;padding:.6rem .8rem;font-size:.62rem;letter-spacing:.16em;text-transform:uppercase;color:var(--accent);font-weight:400;white-space:nowrap}',
    '.ne-tab td{padding:.7rem .8rem;border-top:1px solid var(--text-ghost);white-space:nowrap}',
    '.ne-tab td:first-child,.ne-tab th:first-child{padding-left:1.2rem;color:var(--text-dim)}',
    '.ne-tab .is-on{color:var(--accent)}',
    '.ne-vazio{padding:1.4rem;border:1px dashed var(--accent-border-soft);border-radius:var(--radius-lg);font-size:.88rem;line-height:1.6;color:var(--text-dim)}',
    '.ne-vazio b{font-weight:400;color:var(--text)}',
    '.ne.is-atualizando .ne-corpo{opacity:.45;pointer-events:none;transition:opacity .2s}',
    '.ne-dica{position:fixed;z-index:9999;pointer-events:none;padding:.35rem .55rem;border-radius:var(--radius);background:var(--chart-tooltip-bg);border:1px solid var(--accent-border-soft);color:var(--text);font-family:var(--sans);font-weight:300;font-size:.76rem;line-height:1.4;white-space:nowrap;display:none}',
    '@media (max-width:640px){.ne-topo h2{font-size:1.6rem}.ne-num{font-size:1.9rem}.ne-row{grid-template-columns:minmax(0,1fr)}.ne-aviso .ne-dir{margin-left:0}}'
  ].join('');

  var S = { el: null, super: false, edicoes: null, numero: null, periodo: 'tudo', de: '', ate: '', dados: null,
            carregando: false, atualizando: false, erro: '', pedido: 0, lembrar: 0, metaEd: false, metaGravando: false };

  var ORIGEM = [['sino', 'Sino'], ['novidades', 'Quadro de Novidades'], ['topo', 'Link News no topo'], ['inicio', 'Início'],
                ['hemeroteca', 'Hemeroteca e estante'], ['link', 'Link direto (compartilhado, favorito)'], ['outro', 'Outro caminho dentro da Falcon']];
  var IDIOMA = [['pt', 'Português'], ['en', 'Inglês'], ['es', 'Espanhol'], ['fr', 'Francês']];
  var APARELHO = [['computador', 'Computador', 'ne-c1'], ['celular', 'Celular', 'ne-c2'], ['tablet', 'Tablet', 'ne-c3']];
  var DIAS = [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var IC = {
    ok: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    quase: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>',
    baixo: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>'
  };

  function sb(){ return window._sb; }
  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function toast(m, t){ try{ if(window.ueToast) window.ueToast(m, t || 'success'); }catch(_){ } }
  function n0(v){ return Number(v || 0); }
  function num(v){ return n0(v).toLocaleString('pt-BR'); }
  function dec(v, casas){ return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas == null ? 2 : casas }); }
  function pct(a, b){ return b ? Math.round(n0(a) * 100 / n0(b)) : 0; }
  function usd(v){ return v == null ? '' : 'US$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function tempo(seg){
    seg = Math.round(n0(seg));
    if(seg < 60) return seg + ' s';
    var m = Math.floor(seg / 60), s = seg % 60;
    if(m < 60) return m + ' min' + (s ? ' ' + (s < 10 ? '0' : '') + s + ' s' : '');
    var h = Math.floor(m / 60); m = m % 60;
    return h + ' h' + (m ? ' ' + (m < 10 ? '0' : '') + m + ' min' : '');
  }
  // data e hora em Brasília: "02/12/2026, às 16h37"
  function quando(iso){
    var d = new Date(iso); if(!iso || isNaN(d.getTime())) return '';
    var p = {}; new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
      .formatToParts(d).forEach(function(x){ p[x.type] = x.value; });
    return p.day + '/' + p.month + '/' + p.year + ', às ' + p.hour + 'h' + p.minute;
  }
  function dia(iso){ var p = String(iso || '').split('-').map(Number); return p.length === 3 ? { d: p[2], m: p[1], a: p[0] } : null; }
  // "22 a 29 de novembro de 2026" / "30 de novembro a 6 de dezembro de 2026"
  function periodo(ini, fim){
    var a = dia(ini), b = dia(fim) || a; if(!a) return '';
    if(a.a === b.a && a.m === b.m) return (a.d === b.d ? '' : a.d + ' a ') + b.d + ' de ' + MESES[b.m - 1] + ' de ' + b.a;
    if(a.a === b.a) return a.d + ' de ' + MESES[a.m - 1] + ' a ' + b.d + ' de ' + MESES[b.m - 1] + ' de ' + b.a;
    return a.d + ' de ' + MESES[a.m - 1] + ' de ' + a.a + ' a ' + b.d + ' de ' + MESES[b.m - 1] + ' de ' + b.a;
  }
  function edicaoSel(){ return (S.edicoes || []).filter(function(x){ return x.numero === S.numero; })[0] || null; }
  function estiloUma(){
    if(document.getElementById('neCss')) return;
    var st = document.createElement('style'); st.id = 'neCss'; st.textContent = CSS; document.head.appendChild(st);
  }
  function semSql(err){ return /PGRST202|Could not find the function|schema cache|does not exist/i.test(String((err && (err.code + ' ' + err.message)) || err || '')); }

  // ── período: tudo, a 1ª semana ou o 1º mês depois da liberação, ou datas escolhidas (dias inteiros, em Brasília) ──
  function intervalo(){
    var ed = edicaoSel(), lib = ed && ed.publicada_em ? new Date(ed.publicada_em) : null;
    if((S.periodo === 'semana' || S.periodo === 'mes') && lib && !isNaN(lib.getTime()))
      return { de: lib.toISOString(), ate: new Date(lib.getTime() + (S.periodo === 'semana' ? 7 : 30) * 86400000).toISOString() };
    if(S.periodo === 'datas' && (S.de || S.ate)){
      var r = { de: null, ate: null };
      if(S.de) r.de = new Date(S.de + 'T00:00:00-03:00').toISOString();
      if(S.ate){ var f = new Date(S.ate + 'T00:00:00-03:00'); r.ate = new Date(f.getTime() + 86400000).toISOString(); }
      return r;
    }
    return { de: null, ate: null };
  }

  // ── dados ──
  async function carregarEdicoes(){
    var r = await sb().schema('conteudo').rpc('news_estat_edicoes');
    if(r.error) throw r.error;
    S.edicoes = (r.data || []).slice().sort(function(a, b){ return b.numero - a.numero; });
    if(S.numero == null || !edicaoSel()) S.numero = S.edicoes[0] ? S.edicoes[0].numero : null;
  }
  // edicoes = true: busca de novo também a lista das edições (o comparar), ao voltar para a página
  async function carregar(edicoes){
    var pedido = ++S.pedido;
    S.erro = '';
    if(S.dados) S.atualizando = true; else S.carregando = true;
    pintar();
    try{
      if(!S.edicoes || edicoes) await carregarEdicoes();
      if(S.numero == null){ S.dados = null; return; }
      var iv = intervalo();
      var r = await sb().schema('conteudo').rpc('news_estatisticas', { p_numero: S.numero, p_de: iv.de, p_ate: iv.ate });
      if(pedido !== S.pedido) return;
      if(r.error) throw r.error;
      S.dados = r.data || null;
    }catch(err){
      if(pedido !== S.pedido) return;
      console.warn('[news-estat]', err);
      S.erro = semSql(err) ? 'sql' : ((err && err.message) || String(err));
      S.edicoes = S.erro === 'sql' ? null : S.edicoes;
    }finally{
      if(pedido === S.pedido){ S.carregando = false; S.atualizando = false; pintar(); }
    }
  }
  // ── pedaços da página ──
  function par(nome, dir, largura, dica){
    return '<div class="ne-par"><div class="ne-li"><span>' + nome + '</span><span>' + dir + '</span></div>'
      + '<div class="ne-trilho"' + (dica ? ' data-dica="' + esc(dica) + '"' : '') + '><i style="width:' + Math.max(0, Math.min(100, largura)) + '%"></i></div></div>';
  }
  function tile(lab, valor, nota){ return '<div class="ne-cx"><span class="ne-lab">' + lab + '</span><span class="ne-num">' + valor + '</span>' + (nota ? '<span class="ne-dim">' + nota + '</span>' : '') + '</div>'; }
  function semaforo(p, meta){
    if(p >= meta) return '<span class="ne-semaforo ok">' + IC.ok + 'Atingiu a meta de ' + meta + '%</span>';
    if(p >= meta - 10) return '<span class="ne-semaforo quase">' + IC.quase + 'Quase: a meta é ' + meta + '%</span>';
    return '<span class="ne-semaforo baixo">' + IC.baixo + 'Abaixo da meta de ' + meta + '%</span>';
  }

  function topoHtml(){
    var opts = (S.edicoes || []).map(function(x){
      return '<option value="' + x.numero + '"' + (x.numero === S.numero ? ' selected' : '') + '>Nº ' + x.numero + ' · ' + esc(periodo(x.periodo_ini, x.periodo_fim)) + '</option>';
    }).join('');
    var seg = [['tudo', 'Tudo'], ['semana', '1ª semana'], ['mes', '1º mês'], ['datas', 'Escolher datas']].map(function(p){
      return '<button type="button" class="seg-btn' + (S.periodo === p[0] ? ' is-active' : '') + '" data-ne-periodo="' + p[0] + '">' + p[1] + '</button>';
    }).join('');
    return '<div class="ne-topo"><div><h2>Estatísticas da edição</h2><p class="ne-sub">Quem lê, por onde chega e o que usa em cada edição.</p></div>'
      + '<div class="ne-ctl"><select data-ne-ed aria-label="Escolher a edição">' + opts + '</select>'
      + '<div class="seg" role="group" aria-label="Período">' + seg + '</div>'
      + '<button type="button" class="btn btn-ghost btn-sm" data-ne-csv>Baixar planilha</button></div></div>'
      + (S.periodo === 'datas' ? '<div class="ne-datas"><label>De <input type="date" data-ne-de value="' + esc(S.de) + '"></label>'
          + '<label>até <input type="date" data-ne-ate value="' + esc(S.ate) + '"></label>'
          + '<button type="button" class="btn btn-sm" data-ne-ver>Ver</button><span>Dias inteiros, no horário de Brasília.</span></div>' : '');
  }

  function avisoHtml(d){
    var ed = d.edicao || {}, h = '';
    h += '<span>' + (d.contando_desde ? '<b>Contando desde ' + esc(quando(d.contando_desde)) + '.</b> O que aconteceu antes disso não aparece.' : '<b>Ainda não há nenhuma visita contada.</b> A contagem começa quando alguém abrir uma edição.') + '</span>';
    if(S.periodo === 'semana') h += '<span>Período: os 7 dias depois da liberação.</span>';
    else if(S.periodo === 'mes') h += '<span>Período: os 30 dias depois da liberação.</span>';
    else if(S.periodo === 'datas' && (S.de || S.ate)) h += '<span>Período escolhido' + (S.de ? ' de ' + esc(S.de.split('-').reverse().join('/')) : '') + (S.ate ? ' até ' + esc(S.ate.split('-').reverse().join('/')) : '') + '.</span>';
    if(ed.publicada_em) h += '<span class="ne-dir">Liberada em ' + esc(quando(ed.publicada_em)) + '</span>';
    return '<div class="ne-aviso">' + h + '</div>';
  }

  function audienciaHtml(d){
    var l = d.leitores || {}, tot = n0(l.total), meta = n0(d.meta) || 60, pro = n0(d.alunos_pro), abriram = n0(d.pro_abriram), p = pct(abriram, pro);
    var custo = (d.redacao || {}).custo_usd;
    var metaTile = '<div class="ne-cx"><span class="ne-lab">Alunos Pro que abriram</span><span class="ne-num">' + (pro ? p + '%' : '0') + '</span>'
      + '<span class="ne-dim">' + num(abriram) + ' de ' + num(pro) + ' alunos Pro hoje</span>'
      // sem nenhuma visita contada ainda, o semáforo diria "abaixo da meta" sem ninguém ter tido chance de ser contado
      + (pro && d.contando_desde ? semaforo(p, meta) : '<span class="ne-dim">A meta é ' + meta + '%.</span>')
      + (S.super ? (S.metaEd
          ? '<div class="ne-meta-ed"><label>Meta <input type="number" min="1" max="100" step="1" value="' + meta + '" data-ne-meta-v aria-label="Meta em porcentagem"> %</label>'
            + '<button type="button" class="btn btn-sm" data-ne-meta-gravar' + (S.metaGravando ? ' disabled' : '') + '>Gravar</button>'
            + '<button type="button" class="ne-link" data-ne-meta-fechar>Cancelar</button></div>'
          : '<button type="button" class="ne-link" data-ne-meta>Mudar a meta</button>') : '')
      + '</div>';
    return '<h3 class="ne-sec">Audiência</h3>'
      + '<p class="ne-sec-nota">Tudo conta a edição inteira, nunca notícia por notícia. Leitor = quem abriu a edição. Tempo = só com a página aberta e em uso, como nas unidades. Equipe e professores não entram.</p>'
      + '<div class="ne-tiles">'
      + tile('Leitores únicos', num(tot), 'pessoas diferentes que abriram')
      + tile('Leituras', num(d.leituras), tot ? dec(n0(d.leituras) / tot, 1) + ' por leitor' : 'cada abertura conta uma')
      + metaTile
      + tile('Tempo médio na edição', tot ? tempo(n0(l.segundos) / tot) : '0 s', 'só o tempo com a página em uso')
      + tile('Custo por leitor', custo != null && tot ? usd(custo / tot) : (custo != null ? usd(custo) : 'sem custo'),
             custo != null ? (tot ? usd(custo) + ' da edição ÷ ' + num(tot) : 'custo da edição; ainda sem leitores') : 'a edição não veio da geração automática')
      + '</div>';
  }

  function quemFunilHtml(d){
    var l = d.leitores || {}, tot = n0(l.total), f = d.funil || {};
    var partes = [['pago', 'Pro', 'ne-c1'], ['gratis', 'Conta grátis (lê 3 notícias)', 'ne-c2'], ['anonimo', 'Visitante sem conta (lê 1)', 'ne-c3']];
    var pilha = tot ? partes.map(function(x){ var v = n0(l[x[0]]); return v ? '<i class="' + x[2] + '" style="flex:' + v + '" data-dica="' + esc(x[1] + ': ' + num(v)) + '"></i>' : ''; }).join('') : '';
    var quem = '<div class="ne-cx"><h4 class="ne-ttl">Quem leu</h4>'
      + '<div class="ne-pilha" role="img" aria-label="' + esc(partes.map(function(x){ return x[1] + ' ' + num(l[x[0]]); }).join(', ')) + '">' + pilha + '</div>'
      + partes.map(function(x){ var v = n0(l[x[0]]); return '<div class="ne-li"><span class="ne-leg"><i class="' + x[2] + '"></i>' + x[1] + '</span><span>' + num(v) + ' · ' + pct(v, tot) + '%</span></div>'; }).join('')
      + '<p class="ne-dim">Pro = matéria ou banco ativos, comprados ou liberados pela equipe (o plano da primeira visita na edição). Visitante entra só na contagem, sem nenhum dado pessoal.</p></div>';
    var vis = n0(f.visitantes), gr = n0(f.gratis);
    var funil = '<div class="ne-cx"><h4 class="ne-ttl">Do visitante à compra</h4><p class="ne-dim">Quem leu sem conta ou com conta grátis e o que fez depois, em até 30 dias. Comprou = pagou (acesso liberado pela equipe ou por código não conta).</p>'
      + par('Visitantes que leram', num(vis), vis ? 100 : 0)
      + par('Criaram conta', num(f.criaram_conta) + ' · ' + pct(f.criaram_conta, vis) + '%', pct(f.criaram_conta, vis))
      + par('Compraram', num(f.compraram) + ' · ' + pct(f.compraram, vis) + '%', pct(f.compraram, vis))
      + '<div style="height:.3rem"></div>'
      + par('Conta grátis que leu e comprou', num(f.gratis_compraram) + ' de ' + num(gr), pct(f.gratis_compraram, gr))
      + '</div>';
    return '<div class="ne-row">' + quem + funil + '</div>';
  }

  function tempoHtml(d){
    var ed = d.edicao || {}, cv = (d.curva || []).map(n0), max = Math.max.apply(null, cv.concat([0]));
    var curva;
    if(!ed.publicada_em || !cv.length) curva = '<p class="ne-dim">A edição ainda não foi liberada.</p>';
    else {
      var atraso = d.contando_desde && new Date(d.contando_desde) > new Date(ed.publicada_em);
      curva = '<div class="ne-barras" role="img" aria-label="Leituras a cada 2 horas nas primeiras 48 horas">'
        + cv.map(function(v, i){ return '<i class="' + (v ? '' : 'zero') + '" style="height:' + (max ? Math.max(2, Math.round(v * 100 / max)) : 2) + '%" data-dica="' + (i * 2) + ' a ' + (i * 2 + 2) + ' h: ' + num(v) + (v === 1 ? ' leitura' : ' leituras') + '"></i>'; }).join('')
        + '</div><div class="ne-eixo"><span>0 h</span><span>12 h</span><span>24 h</span><span>36 h</span><span>48 h</span></div>'
        + (atraso ? '<p class="ne-dim">A contagem começou depois da liberação: o começo da curva ficou de fora.</p>' : '');
    }
    var m = {}, maxC = 0;
    (d.pico || []).forEach(function(x){ m[x.dow + ':' + x.hora] = n0(x.n); if(n0(x.n) > maxC) maxC = n0(x.n); });
    var calor = '<div class="ne-calor" role="img" aria-label="Leituras por dia da semana e hora">' + DIAS.map(function(dd){
      var linha = '';
      for(var h = 0; h < 24; h++){
        var v = m[dd[0] + ':' + h] || 0;
        linha += '<i class="' + (v ? '' : 'zero') + '" style="' + (v ? 'opacity:' + (0.18 + 0.82 * v / maxC).toFixed(2) : '') + '" data-dica="' + dd[1] + ', ' + h + ' h: ' + num(v) + (v === 1 ? ' leitura' : ' leituras') + '"></i>';
      }
      return '<div class="ne-calor-l"><span>' + dd[1] + '</span>' + linha + '</div>';
    }).join('') + '</div><div class="ne-calor-eixo"><span></span><span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span></div>';
    return '<div class="ne-row">'
      + '<div class="ne-cx"><h4 class="ne-ttl">As primeiras 48 horas</h4><p class="ne-dim">Leituras a cada 2 horas depois da liberação.</p>' + curva + '</div>'
      + '<div class="ne-cx"><h4 class="ne-ttl">Dia e hora da leitura</h4><p class="ne-dim">Leituras somadas no período, no horário de Brasília. Quanto mais forte o dourado, mais leituras.</p>' + calor + '</div>'
      + '</div>';
  }

  function origemHtml(d){
    var o = d.origem || {}, totO = 0; Object.keys(o).forEach(function(k){ totO += n0(o[k]); });
    var lista = ORIGEM.map(function(x){ return [x[1], n0(o[x[0]])]; }).filter(function(x){ return x[1] > 0; }).sort(function(a, b){ return b[1] - a[1]; });
    var origem = '<div class="ne-cx"><h4 class="ne-ttl">De onde veio o leitor</h4><p class="ne-dim">O clique que levou à edição, em cada leitura.</p>'
      + (lista.length ? lista.map(function(x){ var p = pct(x[1], totO); return par(x[0], p + '%', p, x[0] + ': ' + num(x[1]) + (x[1] === 1 ? ' leitura' : ' leituras')); }).join('') : '<p class="ne-dim">Ainda sem leituras.</p>')
      + '</div>';
    var idi = d.idiomas || {}, tot = n0((d.leitores || {}).total);
    var idiomas = '<div class="ne-cx"><h4 class="ne-ttl">Idiomas</h4><p class="ne-dim">Leitores que leram em cada língua (pode ser mais de uma).</p>'
      + (tot ? IDIOMA.map(function(x){ var v = n0(idi[x[0]]), p = pct(v, tot); return par(x[1], p + '%', p, x[1] + ': ' + num(v) + (v === 1 ? ' leitor' : ' leitores')); }).join('') : '<p class="ne-dim">Ainda sem leitores.</p>')
      + '</div>';
    var ap = d.aparelho || {}, totA = 0; APARELHO.forEach(function(x){ totA += n0(ap[x[0]]); });
    var usados = APARELHO.filter(function(x){ return n0(ap[x[0]]) > 0 || x[0] !== 'tablet'; });
    var aparelho = '<div class="ne-cx"><h4 class="ne-ttl">Celular ou computador</h4>'
      + '<div class="ne-pilha" role="img" aria-label="' + esc(usados.map(function(x){ return x[1] + ' ' + pct(ap[x[0]], totA) + '%'; }).join(', ')) + '">'
      + (totA ? usados.map(function(x){ var v = n0(ap[x[0]]); return v ? '<i class="' + x[2] + '" style="flex:' + v + '" data-dica="' + x[1] + ': ' + pct(v, totA) + '%"></i>' : ''; }).join('') : '') + '</div>'
      + usados.map(function(x){ return '<div class="ne-li"><span class="ne-leg"><i class="' + x[2] + '"></i>' + x[1] + '</span><span>' + pct(ap[x[0]], totA) + '%</span></div>'; }).join('')
      + '<p class="ne-dim">Em cada leitura.</p></div>';
    return '<div class="ne-row">' + origem + idiomas + aparelho + '</div>';
  }

  function usoHtml(d){
    var ed = d.edicao || {}, tot = n0((d.leitores || {}).total), au = d.audio || {}, vb = d.verbetes || {}, fc = d.flashcards || {}, cai = d.caiu || {};
    var cards = [];
    if(ed.tem_coluna) cards.push('<div class="ne-cx"><h4 class="ne-ttl">Coluna do professor</h4>'
      + '<div class="ne-li"><span>Clicaram em "Ler a coluna inteira"</span><span>' + num(d.coluna) + ' · ' + pct(d.coluna, tot) + '% dos leitores</span></div></div>');
    cards.push('<div class="ne-cx"><h4 class="ne-ttl">Áudio</h4>'
      + '<div class="ne-li"><span>Tocaram o áudio</span><span>' + num(au.leitores) + '</span></div>'
      + '<div class="ne-li"><span>Tempo ouvido, somado</span><span>' + tempo(au.segundos) + '</span></div>'
      + '<p class="ne-dim">Conta o tempo em que o áudio da edição tocava com ela aberta.</p></div>');
    var top = vb.top || [], maxV = top.length ? n0(top[0].n) : 0;
    var verb = '<div class="ne-cx"><h4 class="ne-ttl">Verbetes mais abertos</h4>'
      + '<p class="ne-dim">' + num(vb.cartoes) + (n0(vb.cartoes) === 1 ? ' cartão aberto' : ' cartões abertos') + ' por ' + num(vb.leitores) + (n0(vb.leitores) === 1 ? ' leitor' : ' leitores') + '. Conta o cartão que ficou aberto pelo menos 2 segundos; passar o mouse por cima não conta. Cada verbete conta uma vez por leitura.</p>'
      + (top.length ? top.map(function(x){ return par(esc(x.nome), num(x.n), maxV ? Math.round(n0(x.n) * 100 / maxV) : 0); }).join('') : '')
      + '</div>';
    var resp = n0(cai.acertos) + n0(cai.erros);
    var vocab = '<div class="ne-cx"><h4 class="ne-ttl">Vocabulário e "Já caiu na prova"</h4>'
      + '<div class="ne-li"><span>Flashcards da edição salvos</span><span>' + num(fc.cartoes) + ' · por ' + num(fc.leitores) + (n0(fc.leitores) === 1 ? ' aluno' : ' alunos') + '</span></div>'
      + '<div class="ne-li"><span>"Já caiu na prova" aberto</span><span>' + num(cai.aberturas) + (n0(cai.aberturas) === 1 ? ' vez' : ' vezes') + '</span></div>'
      + '<div class="ne-li"><span>Itens respondidos ali</span><span>' + num(cai.respostas) + (n0(cai.brancos) ? ' (' + num(cai.brancos) + ' em branco)' : '') + '</span></div>'
      + '<div class="ne-li"><span>Acerto nesses itens</span><span>' + (resp ? pct(cai.acertos, resp) + '%' : 'sem respostas') + '</span></div>'
      + '<p class="ne-dim">"Aberto" conta uma vez por notícia em cada leitura.</p></div>';
    return '<h3 class="ne-sec">O que usaram na edição</h3>'
      + '<p class="ne-sec-nota">Só cliques e respostas de verdade: abrir, tocar, salvar, responder.</p>'
      + '<div class="ne-row">' + cards.join('') + '</div>'
      + '<div class="ne-row">' + verb + vocab + '</div>';
  }

  function treineHtml(d){
    var t = d.treine || {}, im = d.impressoes || {}, itens = n0(t.itens), fiz = n0(t.fizeram);
    var tiles = '<div class="ne-tiles">'
      + tile('Fizeram', num(fiz), fiz === 1 ? 'aluno começou o Treine' : 'alunos começaram o Treine')
      + tile('Terminaram', num(t.terminaram), fiz ? pct(t.terminaram, fiz) + '% de quem começou' : 'ninguém começou ainda')
      + tile('Nota média', t.nota_media == null ? 'sem nota' : dec(t.nota_media, 1), itens ? 'de ' + itens + ' pontos, na 1ª tentativa' : 'na 1ª tentativa')
      + tile('Refizeram', num(t.refizeram), 'não muda o ranking')
      + tile('PDFs impressos', num(im.pdfs), num(im.comentarios) + ' com comentários · ' + num(im.folha) + ' com folha de respostas')
      + '</div>';
    var notas = (t.notas || []).map(n0), topo = Math.max(itens, notas.length ? Math.max.apply(null, notas) : 0), cont = [];
    for(var i = 0; i <= topo; i++) cont.push(0);
    notas.forEach(function(v){ if(v >= 0 && v <= topo) cont[v]++; });
    var maxN = Math.max.apply(null, cont.concat([0]));
    var dist = '<div class="ne-cx"><h4 class="ne-ttl">Distribuição das notas</h4><p class="ne-dim">A 1ª tentativa, arredondada para baixo.</p>'
      + (notas.length ? '<div class="ne-barras" style="height:140px;gap:6px" role="img" aria-label="Quantos alunos tiraram cada nota">'
          + cont.map(function(v, k){ return '<i class="' + (v ? '' : 'zero') + '" style="height:' + (maxN ? Math.max(2, Math.round(v * 100 / maxN)) : 2) + '%" data-dica="Nota ' + k + ': ' + num(v) + (v === 1 ? ' aluno' : ' alunos') + '"></i>'; }).join('')
          + '</div><div class="ne-eixo"><span>0</span><span>' + Math.round(topo / 2) + '</span><span>' + topo + '</span></div>'
        : '<p class="ne-dim">Ainda ninguém terminou a 1ª tentativa.</p>')
      + '</div>';
    var err = (t.mais_errados || []);
    var errados = '<div class="ne-cx"><h4 class="ne-ttl">Itens mais errados</h4><p class="ne-dim">Na 1ª tentativa, entre quem respondeu o item.</p>'
      + (err.length ? err.map(function(x){
          return '<div class="ne-item"><div class="ne-li"><span>Item ' + x.item + ' · ' + (x.gabarito ? 'Certo' : 'Errado') + '</span><span class="ne-err">' + pct(x.erros, x.respostas) + '% erraram (' + num(x.erros) + ' de ' + num(x.respostas) + ')</span></div>'
            + '<span class="ne-dim">' + esc(x.assertiva) + '</span></div>';
        }).join('') : '<p class="ne-dim">Nenhum erro ainda.</p>')
      + '</div>';
    var rk = (t.ranking || []);
    var ranking = '<div class="ne-cx"><h4 class="ne-ttl">Ranking da edição</h4><p class="ne-dim">A 1ª tentativa de quem entra no ranking, como o aluno vê.</p>'
      + (rk.length ? rk.map(function(x, k){ return '<div class="ne-li"><span><span class="ne-pos">' + (k + 1) + 'º</span>' + esc(x.apelido || 'Aluno') + '</span><span>' + dec(x.pontos, 2) + '</span></div>'; }).join('') : '<p class="ne-dim">Ainda vazio.</p>')
      + '</div>';
    return '<h3 class="ne-sec">Treine atualidades e impressão</h3>' + tiles + '<div class="ne-row">' + dist + errados + ranking + '</div>';
  }

  function fidelidadeHtml(d){
    var f = d.fidelidade || {}, ed = d.edicao || {};
    function bloco(lab, v, nota, semV){ return '<div><span class="ne-lab">' + lab + '</span><div class="ne-num">' + (v == null ? '·' : num(v)) + '</div><span class="ne-dim">' + (v == null ? semV : nota) + '</span></div>'; }
    var h = '<div class="ne-fid">'
      + bloco('Fiéis', f.fieis, 'leram 3 das últimas 4 edições', 'conta a partir da 4ª edição')
      + bloco('Novos', f.novos, 'primeira edição que leem', '')
      + bloco('Voltaram', f.voltaram, 'pularam a anterior e voltaram', 'conta a partir da 2ª edição')
      + bloco('Sumiram', f.sumiram, 'leram a anterior e não esta', 'conta a partir da 2ª edição')
      + '</div>';
    var aL = n0(f.a_lembrar), lem = '';
    if(n0(f.lembrados)) lem += '<span class="ne-dim">Lembrete mandado' + (f.lembrete_em ? ' em ' + esc(quando(f.lembrete_em)) : '') + ' para ' + num(f.lembrados) + (n0(f.lembrados) === 1 ? ' aluno' : ' alunos') + '.</span>';
    if(ed.anterior == null) lem += '<span class="ne-dim">Na primeira edição ainda não há quem tenha sumido.</span>';
    else if(aL){
      lem += '<span class="ne-dim">Mandar um aviso pelo sino para quem leu a nº ' + ed.anterior + ' e ainda não abriu esta: "The Peregrine Herald nº ' + ed.numero + ' está esperando por você". Vai uma vez por edição.</span>';
      if(S.super) lem += '<button type="button" class="btn btn-sm" data-ne-lembrar' + (S.lembrar === 2 ? ' disabled' : '') + '>'
        + (S.lembrar === 1 ? 'Clique de novo: mandar para ' + num(aL) : (S.lembrar === 2 ? 'Mandando' : 'Lembrar os ' + num(aL) + ' pelo sino')) + '</button>';
      else lem += '<span class="ne-dim">Só o superadmin manda o lembrete.</span>';
    } else if(!n0(f.lembrados)) lem += '<span class="ne-dim">Ninguém para lembrar: quem leu a anterior já abriu esta.</span>';
    return '<h3 class="ne-sec">Fidelidade</h3><p class="ne-sec-nota">Só alunos com conta. Conta a edição aberta em qualquer data, não só no período escolhido.</p>'
      + '<div class="ne-cx">' + h + '<div class="ne-lembra">' + lem + '</div></div>';
  }

  function redacaoHtml(d){
    var ed = d.edicao || {}, r = d.redacao || {}, fs = r.fontes || [], tot = 0; fs.forEach(function(x){ tot += n0(x.n); });
    var esta = '<div class="ne-cx"><h4 class="ne-ttl">Esta edição</h4>'
      + '<div class="ne-li"><span>Liberada</span><span>' + (ed.publicada_em ? esc(quando(ed.publicada_em)) : 'ainda não') + '</span></div>'
      + '<div class="ne-li"><span>Custo da geração</span><span>' + (r.custo_usd != null ? usd(r.custo_usd) : 'sem registro') + '</span></div>'
      + '<div class="ne-li"><span>Tempo de geração</span><span>' + (r.minutos != null ? num(r.minutos) + ' min' : 'sem registro') + '</span></div>'
      + '<div class="ne-li"><span>Notícias</span><span>' + num(ed.noticias) + '</span></div>'
      + '<div class="ne-li"><span>Verbetes novos</span><span>' + (r.verbetes_novos != null ? num(r.verbetes_novos) : 'sem registro') + '</span></div></div>';
    var fontes = '<div class="ne-cx"><h4 class="ne-ttl">Fontes usadas</h4>'
      + '<p class="ne-dim">' + num(fs.length) + (fs.length === 1 ? ' veículo' : ' veículos') + '; o número é quantas notícias citam cada um.</p>'
      + (fs.length ? '<div class="ne-chips">' + fs.map(function(x){ return '<span>' + esc(x.nome) + '<b>' + num(x.n) + '</b></span>'; }).join('') + '</div>' : '')
      + '</div>';
    return '<h3 class="ne-sec">Redação</h3><div class="ne-row">' + esta + fontes + '</div>';
  }

  // ── comparar edições (a contagem inteira de cada uma) e a planilha ──
  function linhasComparar(){
    var eds = (S.edicoes || []).slice().sort(function(a, b){ return a.numero - b.numero; });
    var L = [
      ['Período', function(x){ return periodo(x.periodo_ini, x.periodo_fim); }],
      ['Leitores únicos', function(x){ return num(x.leitores); }],
      ['Alunos Pro', function(x){ return num(x.pro); }],
      ['Conta grátis', function(x){ return num(x.gratis); }],
      ['Visitantes', function(x){ return num(x.visitantes); }],
      ['Leituras', function(x){ return num(x.leituras); }],
      ['Tempo médio na edição', function(x){ return n0(x.leitores) ? tempo(n0(x.segundos) / n0(x.leitores)) : ''; }],
      ['Treine: fizeram', function(x){ return num(x.treine_fizeram); }],
      ['Treine: nota média', function(x){ return x.treine_media == null ? '' : dec(x.treine_media, 1); }],
      ['Custo da edição', function(x){ return x.custo_usd == null ? '' : usd(x.custo_usd); }],
      ['Custo por leitor', function(x){ return x.custo_usd == null || !n0(x.leitores) ? '' : usd(x.custo_usd / n0(x.leitores)); }]
    ];
    return { eds: eds, L: L };
  }
  function compararHtml(){
    var c = linhasComparar();
    if(!c.eds.length) return '';
    return '<div class="ne-cx ne-tab-cx"><div class="ne-tab-topo"><div><h4 class="ne-ttl">Comparar edições</h4><p class="ne-dim">A contagem inteira de cada edição, desde que foi liberada.</p></div>'
      + '<button type="button" class="btn btn-ghost btn-sm" data-ne-csv>Baixar planilha</button></div>'
      + '<div class="ne-tab-rola"><table class="ne-tab"><thead><tr><th></th>' + c.eds.map(function(x){ return '<th class="' + (x.numero === S.numero ? 'is-on' : '') + '">Nº ' + x.numero + '</th>'; }).join('') + '</tr></thead><tbody>'
      + c.L.map(function(l){ return '<tr><td>' + l[0] + '</td>' + c.eds.map(function(x){ return '<td>' + esc(l[1](x)) + '</td>'; }).join('') + '</tr>'; }).join('')
      + '</tbody></table></div></div>';
  }
  function baixarPlanilha(){
    var eds = (S.edicoes || []).slice().sort(function(a, b){ return a.numero - b.numero; });
    if(!eds.length){ toast('Ainda não há edição publicada para a planilha.', 'warn'); return; }
    var nd = function(v, casas){ return v == null ? '' : Number(v).toFixed(casas).replace('.', ','); };
    var cel = function(v){ v = String(v == null ? '' : v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var cab = ['Edição', 'Período (início)', 'Período (fim)', 'Liberada em', 'Leitores únicos', 'Alunos Pro', 'Conta grátis', 'Visitantes', 'Leituras',
               'Tempo médio na edição (min)', 'Treine: fizeram', 'Treine: nota média', 'Custo da edição (US$)', 'Custo por leitor (US$)'];
    var linhas = eds.map(function(x){
      var lt = n0(x.leitores);
      return [x.numero, x.periodo_ini || '', x.periodo_fim || '', x.publicada_em ? quando(x.publicada_em).replace(', às ', ' ') : '',
              lt, n0(x.pro), n0(x.gratis), n0(x.visitantes), n0(x.leituras),
              lt ? nd(n0(x.segundos) / lt / 60, 1) : '', n0(x.treine_fizeram), nd(x.treine_media, 2), nd(x.custo_usd, 2),
              x.custo_usd != null && lt ? nd(x.custo_usd / lt, 4) : ''].map(cel).join(';');
    });
    var txt = '﻿' + cab.map(cel).join(';') + '\r\n' + linhas.join('\r\n') + '\r\n';
    var url = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
    var a = document.createElement('a'); a.href = url; a.download = 'news-estatisticas-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
  }

  // ── pintar ──
  function pintar(){
    if(!S.el) return;
    escondeDica();
    if(S.erro === 'sql'){
      S.el.innerHTML = '<div class="ne"><div class="ne-vazio"><b>As estatísticas ainda não estão ligadas.</b> Falta rodar no Supabase o SQL 206 (News: estatísticas da edição). Depois disso, a contagem começa sozinha.</div></div>';
      return;
    }
    if(S.carregando && !S.dados){ S.el.innerHTML = '<div class="ne"><div class="loading">Carregando</div></div>'; return; }
    if(S.erro && !S.dados){ S.el.innerHTML = '<div class="ne"><div class="ne-vazio">Não deu para abrir as estatísticas agora. ' + esc(S.erro) + ' <button type="button" class="ne-link" data-ne-de-novo>Tentar de novo</button></div></div>'; return; }
    if(!S.edicoes || !S.edicoes.length){ S.el.innerHTML = '<div class="ne"><div class="ne-vazio"><b>Nenhuma edição publicada ainda.</b> As estatísticas aparecem a partir da primeira edição liberada para os alunos.</div></div>'; return; }
    var d = S.dados;
    if(!d){ S.el.innerHTML = '<div class="ne">' + topoHtml() + '</div>'; return; }
    S.el.innerHTML = '<div class="ne' + (S.atualizando ? ' is-atualizando' : '') + '">' + topoHtml()
      + '<div class="ne-corpo" style="display:flex;flex-direction:column;gap:1.4rem">'
      + avisoHtml(d) + (S.erro ? '<div class="ne-vazio">Não deu para atualizar agora. ' + esc(S.erro) + '</div>' : '')
      + audienciaHtml(d) + quemFunilHtml(d) + tempoHtml(d) + origemHtml(d) + usoHtml(d) + treineHtml(d) + fidelidadeHtml(d) + redacaoHtml(d) + compararHtml()
      + '</div></div>';
  }

  // ── dica ao passar o mouse (barras, quadradinhos, faixas) ──
  var dicaEl = null;
  function dica(){ if(!dicaEl){ dicaEl = document.createElement('div'); dicaEl.className = 'ne-dica'; dicaEl.setAttribute('role', 'tooltip'); document.body.appendChild(dicaEl); } return dicaEl; }
  function mostraDica(alvo, ev){
    var t = alvo.getAttribute('data-dica'); if(!t) return;
    var el = dica(); el.textContent = t; el.style.display = 'block';
    var r = el.getBoundingClientRect(), x = ev.clientX + 12, y = ev.clientY - r.height - 10;
    if(x + r.width > window.innerWidth - 8) x = ev.clientX - r.width - 12;
    if(y < 8) y = ev.clientY + 16;
    el.style.left = x + 'px'; el.style.top = y + 'px';
  }
  function escondeDica(){ if(dicaEl) dicaEl.style.display = 'none'; }

  // ── ações ──
  async function gravarMeta(){
    var inp = S.el && S.el.querySelector('[data-ne-meta-v]'), v = inp ? Math.round(Number(inp.value)) : NaN;
    if(!(v >= 1 && v <= 100)){ toast('A meta vai de 1 a 100.', 'warn'); return; }
    S.metaGravando = true; pintar();
    var r = null;
    try{ r = await sb().schema('conteudo').rpc('news_meta_gravar', { p_meta: v }); }catch(err){ r = { error: err }; }
    S.metaGravando = false;
    if(!r || r.error){ toast('A meta não foi gravada: ' + ((r && r.error && r.error.message) || 'tente de novo.'), 'error'); pintar(); return; }
    if(S.dados) S.dados.meta = v;
    S.metaEd = false; pintar(); toast('Meta gravada: ' + v + '%.');
  }
  async function lembrar(){
    if(S.lembrar === 0){ S.lembrar = 1; pintar(); return; }
    if(S.lembrar !== 1) return;
    S.lembrar = 2; pintar();
    var r = null;
    try{ r = await sb().schema('conteudo').rpc('news_lembrar_sumidos', { p_numero: S.numero }); }catch(err){ r = { error: err }; }
    S.lembrar = 0;
    if(!r || r.error){ toast('O lembrete não foi mandado: ' + ((r && r.error && r.error.message) || 'tente de novo.'), 'error'); pintar(); return; }
    toast(n0(r.data) === 1 ? 'Lembrete mandado para 1 aluno.' : 'Lembrete mandado para ' + num(r.data) + ' alunos.');
    carregar();
  }

  function ligar(el){
    if(el.dataset.neLigado) return;
    el.dataset.neLigado = '1';
    // os cliques e campos desta página ficam aqui (o painel da News, em volta, não precisa vê-los)
    el.addEventListener('click', function(ev){
      ev.stopPropagation();
      var b;
      if((b = ev.target.closest('[data-ne-periodo]'))){
        var p = b.getAttribute('data-ne-periodo'); if(p === S.periodo) return;
        S.periodo = p; S.lembrar = 0;
        if(p === 'datas'){ pintar(); return; }
        carregar(); return;
      }
      if(ev.target.closest('[data-ne-ver]')){ carregar(); return; }
      if(ev.target.closest('[data-ne-csv]')){ baixarPlanilha(); return; }
      if(ev.target.closest('[data-ne-meta]')){ S.metaEd = true; pintar(); var i = S.el.querySelector('[data-ne-meta-v]'); if(i) i.focus(); return; }
      if(ev.target.closest('[data-ne-meta-fechar]')){ S.metaEd = false; pintar(); return; }
      if(ev.target.closest('[data-ne-meta-gravar]')){ gravarMeta(); return; }
      if(ev.target.closest('[data-ne-lembrar]')){ lembrar(); return; }
      if(ev.target.closest('[data-ne-de-novo]')){ carregar(); return; }
      if(S.lembrar === 1){ S.lembrar = 0; pintar(); }   // clicou fora: desarma o lembrete
    });
    el.addEventListener('change', function(ev){
      ev.stopPropagation();
      var t = ev.target;
      if(t.hasAttribute('data-ne-ed')){ S.numero = Number(t.value); S.lembrar = 0; S.metaEd = false; carregar(); return; }
      if(t.hasAttribute('data-ne-de')){ S.de = t.value || ''; return; }
      if(t.hasAttribute('data-ne-ate')){ S.ate = t.value || ''; return; }
    });
    el.addEventListener('input', function(ev){ ev.stopPropagation(); });
    el.addEventListener('keydown', function(ev){
      ev.stopPropagation();
      if(ev.key === 'Enter' && ev.target.hasAttribute && ev.target.hasAttribute('data-ne-meta-v')){ ev.preventDefault(); gravarMeta(); }
    });
    el.addEventListener('mousemove', function(ev){
      var a = ev.target.closest ? ev.target.closest('[data-dica]') : null;
      if(a) mostraDica(a, ev); else escondeDica();
    });
    el.addEventListener('mouseleave', escondeDica);
  }

  // chamado pelo painel da News a cada pintura da página "Estatísticas". atualizar = true quando a pessoa acabou de
  // entrar na página: mostra o que já tinha (apagado) e busca os números de novo. Nas outras pinturas, só repinta.
  function abrir(el, op){
    if(!el || !sb()) return;
    estiloUma();
    S.el = el; S.super = !!(op && op.super);
    ligar(el);
    if(S.carregando || S.atualizando){ pintar(); return; }
    if(S.dados && !S.erro && !(op && op.atualizar)){ pintar(); return; }
    carregar(true);
  }

  window.NewsEstat = { abrir: abrir };
})();
