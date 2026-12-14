/* Falcon · Admin · Comercial › News da Falcon (14/12/2026): o extrato do que cada edição do The Peregrine Herald custou.
   Regra do dono: valor em dinheiro fica só aqui, no Comercial. No painel da News (admin-news.js e admin-news-estat.js)
   aparece só o tempo de cada pedido. Os números vêm de conteudo.news_gastos (SQL 239), que só responde a quem tem a área
   Comercial. O valor em dólar é o que cada etapa custou de verdade; o do áudio é estimado pelos caracteres (a linha diz).
   Reais pelo câmbio da configuração da plataforma, o mesmo das Estatísticas do Comercial.
   Script comum (sem módulo), carregado no fim do admin.html. Expõe window.NewsGastos.abrir(el). */
(function(){
  'use strict';

  var CSS = [
    '.ng{color:var(--text);font-family:var(--sans);font-weight:300;min-width:0}',
    '.ng *,.ng *::before,.ng *::after{box-sizing:border-box}',
    '.ng p{margin:0}',
    '.ng-caixas{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.8rem;margin-bottom:1rem}',
    '.ng-caixa{min-width:0;padding:.8rem .95rem;border:1px solid var(--accent-border-soft);border-radius:3px;background:var(--bg-card)}',
    '.ng-caixa span{display:block;font-family:var(--mono);font-size:.6rem;letter-spacing:.14em;text-transform:uppercase;color:var(--text-mute)}',
    '.ng-caixa b{display:block;margin-top:.35rem;font-family:var(--mono);font-weight:400;font-variant-numeric:tabular-nums;font-size:1.15rem;color:var(--text)}',
    '.ng-caixa em{display:block;margin-top:.2rem;font-style:normal;font-size:.76rem;line-height:1.45;color:var(--text-dim)}',
    '.ng-barra{display:flex;flex-wrap:wrap;gap:.6rem 1.2rem;align-items:center;justify-content:space-between;margin-bottom:1.6rem}',
    '.ng-barra p{font-size:.8rem;line-height:1.5;color:var(--text-dim);max-width:68ch}',
    '.ng-ed{margin-bottom:1.5rem;border:1px solid var(--accent-border-soft);border-radius:3px;background:var(--bg-card);min-width:0}',
    '.ng-ed-h{display:flex;flex-wrap:wrap;gap:.5rem 1.4rem;align-items:flex-end;justify-content:space-between;padding:1rem 1.2rem}',
    '.ng-ed-h h3{margin:0;font-family:var(--serif);font-weight:500;font-size:1.35rem;line-height:1.2;color:var(--text)}',
    '.ng-ed-h p{margin-top:.25rem;font-size:.8rem;line-height:1.45;color:var(--text-dim)}',
    '.ng-tot{text-align:right;font-family:var(--mono);font-variant-numeric:tabular-nums}',
    '.ng-tot b{display:block;font-weight:400;font-size:1.15rem;color:var(--accent)}',
    '.ng-tot span{font-size:.76rem;color:var(--text-dim)}',
    '.ng-rola{overflow-x:auto;border-top:1px solid var(--accent-border-soft)}',
    '.ng-tab{width:100%;border-collapse:collapse}',
    '.ng-tab th{padding:.6rem 1.2rem;white-space:nowrap}',
    '.ng-tab th:nth-child(1){width:10rem}',
    '.ng-tab th:nth-child(3){width:13rem;text-align:right}',
    '.ng-tab th:nth-child(4){width:9rem;text-align:right}',
    '.ng-tab td{padding:.7rem 1.2rem;font-size:.86rem;line-height:1.45;vertical-align:top}',
    '.ng-tab .ng-dt{font-family:var(--mono);font-size:.74rem;color:var(--text-dim);white-space:nowrap}',
    '.ng-tab .ng-num{text-align:right;font-family:var(--mono);font-size:.8rem;font-variant-numeric:tabular-nums;white-space:nowrap}',
    '.ng-oq{min-width:230px;color:var(--text)}',
    '.ng-oq small{display:block;margin-top:.15rem;font-size:.78rem;color:var(--text-dim)}',
    '.ng-oq details{margin-top:.3rem}',
    '.ng-oq summary{cursor:pointer;font-size:.76rem;color:var(--accent)}',
    '.ng-oq summary:focus-visible{outline:1px solid var(--accent);outline-offset:3px}',
    '.ng-et{margin:.4rem 0 0;padding:0;list-style:none;max-width:340px}',
    '.ng-et li{display:flex;justify-content:space-between;gap:1rem;padding:.16rem 0;font-size:.76rem;color:var(--text-dim)}',
    '.ng-et li span:last-child{font-family:var(--mono);font-variant-numeric:tabular-nums;white-space:nowrap}',
    '@media (max-width:640px){.ng-ed-h,.ng-tab th,.ng-tab td{padding-left:.9rem;padding-right:.9rem}.ng-tot{text-align:left}.ng-oq{min-width:190px}.ng-tab th:nth-child(n){width:auto}}'
  ].join('\n');

  var ETAPA = { coleta: 'Busca nas fontes', escolha: 'Escolha das notícias', conferencia: 'Conferência na segunda fonte', desempate: 'Desempate na terceira fonte',
    redacao: 'Redação e Para a prova', extras: 'Treine e flashcards', verbetes: 'Verbetes', traducao: 'Tradução', fotos: 'Fotos', montar: 'Montagem' };
  var S = { el: null, dados: null, erro: '' };

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function n0(v){ return Number(v) || 0; }
  function dec(v, casas){ return n0(v).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }); }
  // valor pequeno não vira "0,00": menos de 1 centavo aparece com 3 casas
  function usd(v){ return 'US$ ' + dec(v, n0(v) > 0 && n0(v) < 0.01 ? 3 : 2); }
  function brl(v){ var x = n0(v) * cambio(); return 'R$ ' + dec(x, x > 0 && x < 0.01 ? 3 : 2); }
  function cambio(){ return n0((S.dados || {}).cambio) || 5.2; }
  function dia(iso){ var p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; }
  function diaHora(s){ var d = new Date(s); return isNaN(d) ? '' : d.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(', ', ' às '); }
  function soma(ls){ return ls.reduce(function(t, l){ return t + n0(l.usd); }, 0); }
  function plural(n, um, varios){ return n + ' ' + (n === 1 ? um : varios); }

  // [o que foi, o detalhe]
  function nome(l){
    var k = n0(l.vezes);
    if(l.tipo === 'edicao') return ['Edição escrita pela IA', (l.modo === 'agenda' ? 'automática, no domingo' : 'pedida pela equipe')];
    if(l.tipo === 'teste') return ['Teste de geração', dia(l.periodo_ini) + ' a ' + dia(l.periodo_fim) + '; não virou edição'];
    if(l.tipo === 'noticia' && l.modo === 'reescrever') return ['Notícia reescrita', l.titulo || ''];
    if(l.tipo === 'noticia' && l.modo === 'procurar') return ['Busca de mais fatos', ''];
    if(l.tipo === 'noticia') return ['Notícia a mais', l.titulo || ''];
    if(l.tipo === 'idiomas') return ['Idiomas atualizados', plural(n0(l.noticias), 'notícia', 'notícias') + ', ' + plural(k, 'tradução', 'traduções')];
    if(l.tipo === 'prova') return ['Ligação com a prova', plural(n0(l.noticias), 'notícia', 'notícias')];
    if(l.tipo === 'verbetes') return ['Verbetes pedidos no editor', plural(n0(l.noticias), 'notícia', 'notícias')];
    if(l.tipo === 'audio') return ['Áudio', plural(k, 'notícia', 'notícias') + ', ' + n0(l.chars).toLocaleString('pt-BR') + ' caracteres; valor estimado'];
    return [String(l.tipo || 'Outro'), ''];
  }
  var ST = { falhou: 'falhou no meio: só o que rodou foi cobrado', cancelada: 'cancelada: só o que rodou foi cobrado', rodando: 'em andamento: o valor ainda sobe', na_fila: 'na fila' };

  function linhaHtml(l){
    var t = nome(l), et = l.etapas || [], d = [t[1], ST[l.status]].filter(Boolean).join(' · ');
    return '<tr><td class="ng-dt">' + esc(diaHora(l.quando)) + '</td><td class="ng-oq">' + esc(t[0]) + (d ? '<small>' + esc(d) + '</small>' : '')
      + (et.length > 1 ? '<details><summary>Ver por etapa</summary><ul class="ng-et">' + et.map(function(e){ return '<li><span>' + esc(ETAPA[e.p] || e.p) + '</span><span>' + usd(e.usd) + '</span></li>'; }).join('') + '</ul></details>' : '')
      + '</td><td class="ng-num">' + (l.estimado ? 'cerca de ' : '') + usd(l.usd) + '</td><td class="ng-num">' + brl(l.usd) + '</td></tr>';
  }
  function blocoHtml(titulo, sub, ls){
    var t = soma(ls);
    return '<section class="ng-ed"><div class="ng-ed-h"><div><h3>' + esc(titulo) + '</h3><p>' + esc(sub) + '</p></div>'
      + '<div class="ng-tot"><b>' + usd(t) + '</b><span>' + brl(t) + '</span></div></div>'
      + (ls.length ? '<div class="ng-rola"><table class="ng-tab"><thead><tr><th>Data</th><th>O que foi</th><th>Dólar</th><th>Real</th></tr></thead><tbody>'
          + ls.map(linhaHtml).join('') + '</tbody></table></div>' : '') + '</section>';
  }
  function situacao(e){ return e.status === 'publicada' ? 'publicada em ' + dia(e.publicada_em) : e.status === 'agendada' ? 'agendada' : 'em revisão'; }

  function html(){
    var cab = '<div class="sec-head"><div class="sec-head-l"><span class="sec-num">Comercial · News da Falcon</span><h2 class="sec-title">O que cada edição custou</h2></div>'
      + '<p class="sec-note">O extrato do The Peregrine Herald: cada geração, notícia a mais, tradução, verbete e áudio, com a data e o valor. No painel da News aparece só o tempo.</p></div>';
    if(S.erro) return cab + '<div class="empty-state">' + esc(S.erro) + '</div>';
    if(!S.dados) return cab + '<div class="loading">Carregando</div>';
    var ls = S.dados.linhas || [], eds = S.dados.edicoes || [], por = {}, fora = [];
    ls.forEach(function(l){ if(l.numero == null) fora.push(l); else (por[l.numero] = por[l.numero] || []).push(l); });
    var nums = eds.map(function(e){ return e.numero; });
    // edição ainda sem rascunho (a geração que falhou antes de montar) também aparece
    Object.keys(por).map(Number).filter(function(n){ return nums.indexOf(n) < 0; }).forEach(function(n){ eds = eds.concat([{ numero: n, semEdicao: true }]); });
    eds = eds.slice().sort(function(a, b){ return b.numero - a.numero; });
    var comGasto = eds.filter(function(e){ return (por[e.numero] || []).length; }), totEd = comGasto.reduce(function(t, e){ return t + soma(por[e.numero]); }, 0), tot = soma(ls);
    var caixa = function(r, v, d){ return '<div class="ng-caixa"><span>' + r + '</span><b>' + v + '</b><em>' + d + '</em></div>'; };
    var h = cab + '<div class="ng-caixas">'
      + caixa('Total até hoje', usd(tot), brl(tot))
      + caixa('Média por edição', comGasto.length ? usd(totEd / comGasto.length) : usd(0), comGasto.length ? brl(totEd / comGasto.length) + ' · ' + plural(comGasto.length, 'edição', 'edições') : 'nenhuma edição ainda')
      + (comGasto.length ? caixa('Última edição', usd(soma(por[comGasto[0].numero])), brl(soma(por[comGasto[0].numero])) + ' · nº ' + comGasto[0].numero) : '')
      + (fora.length ? caixa('Fora das edições', usd(soma(fora)), brl(soma(fora)) + ' · testes e notícias retiradas') : '')
      + '</div><div class="ng-barra"><p>Dólar: o que cada pedido custou de verdade na IA. Real: pelo câmbio da plataforma, R$ ' + dec(cambio(), 2) + ' por dólar, o mesmo das Estatísticas do Comercial.</p>'
      + '<button type="button" class="btn btn-ghost btn-sm" data-ng-csv>Baixar planilha</button></div>';
    h += eds.map(function(e){
      var l = por[e.numero] || [], t = soma(l), lt = n0(e.leitores);
      var sub = e.semEdicao ? 'ainda sem rascunho' : dia(e.periodo_ini) + ' a ' + dia(e.periodo_fim) + ' · ' + situacao(e)
        + (e.status === 'publicada' && lt && t ? ' · ' + plural(lt, 'leitor', 'leitores') + ', ' + usd(t / lt) + ' por leitor' : '') + (l.length ? '' : ' · ainda sem gasto');
      return blocoHtml('Edição nº ' + e.numero, sub, l);
    }).join('');
    if(fora.length) h += blocoHtml('Fora das edições', 'Testes de geração e o que foi gasto com notícias que não estão mais em nenhuma edição', fora);
    return h;
  }
  function pintar(){ if(S.el) S.el.innerHTML = '<div class="ng">' + html() + '</div>'; }

  function baixar(){
    var ls = ((S.dados || {}).linhas || []).slice(); if(!ls.length) return;
    var cel = function(v){ v = String(v == null ? '' : v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var num = function(v){ return n0(v).toFixed(4).replace('.', ','); };
    var linhas = ls.map(function(l){ var t = nome(l); return [l.numero == null ? 'fora das edições' : l.numero, diaHora(l.quando).replace(' às ', ' '), t[0], t[1], num(l.usd), num(n0(l.usd) * cambio()), l.estimado ? 'sim' : 'não'].map(cel).join(';'); });
    var txt = '﻿' + ['Edição', 'Data', 'O que foi', 'Detalhe', 'Dólar', 'Real', 'Estimado'].join(';') + '\r\n' + linhas.join('\r\n') + '\r\n';
    var url = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
    a.href = url; a.download = 'news-gastos-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
  }
  async function carregar(){
    try{
      var r = await window._sb.schema('conteudo').rpc('news_gastos');
      if(r.error) throw r.error;
      S.dados = r.data || {}; S.erro = '';
    }catch(e){
      console.warn('[news gastos]', e);
      S.erro = /sem_permissao/.test((e && e.message) || '') ? 'Só quem tem a área Comercial vê o extrato.' : 'Não consegui carregar o extrato. Tente de novo.';
    }
    pintar();
  }
  function abrir(el){
    if(!el) return;
    if(!document.getElementById('ngCss')){ var st = document.createElement('style'); st.id = 'ngCss'; st.textContent = CSS; document.head.appendChild(st); }
    if(S.el !== el){ S.el = el; el.addEventListener('click', function(ev){ if(ev.target.closest('[data-ng-csv]')) baixar(); }); }
    pintar(); carregar();
  }
  window.NewsGastos = { abrir: abrir };
})();
