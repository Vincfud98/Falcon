/* Falcon · Admin · Contatos das aulas abertas (28/12/2026, SQL 270; maquete aprovada: mockups/estudio-ideias, parte 5).
   Quem entrou sem conta numa aula aberta, marcou a caixa no fim e deixou o e-mail (convite-falcon.js). Só o superadmin e o
   Comercial leem (conteudo.estudio_contatos); o professor vê só quantos a aula dele trouxe (admin-estudio.js, Editar evento).
   Abre em Estúdio › Aulas › Contatos e em Comercial › Aulas abertas: a mesma lista. A planilha traz o link pessoal de "Sair
   da lista", que tem de ir no fim de qualquer e-mail mandado por fora da Falcon (é o que a caixa promete).
   Script comum (sem módulo). Expõe window.ContatosAulas.abrir(el). */
(function(){
  'use strict';
  const SITE = 'https://falcon.grupoubique.com.br';
  const VIA = { link: 'pelo link da sala', pagina: 'pela página do evento', celular: 'pelo celular' };
  const CSS = [
    '.ca{color:var(--text);font-family:var(--sans);font-weight:300;min-width:0}',
    '.ca *,.ca *::before,.ca *::after{box-sizing:border-box}',
    '.ca svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}',
    '.ca-barra{display:flex;flex-wrap:wrap;align-items:center;gap:.7rem;margin-bottom:1.1rem}',
    '.ca-barra .esp{flex:1}',
    '.ca-barra .btn{display:inline-flex;align-items:center;gap:.5rem}',
    '.ca-chip{display:inline-flex;align-items:center;padding:.24rem .6rem;border:1px solid var(--accent-border-soft);border-radius:2px;font-size:.6rem;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap;color:var(--text-dim)}',
    '.ca-chip.ok{color:var(--green);border-color:var(--green-border);background:var(--green-lo)}',
    '.ca .table-wrap{overflow-x:auto}',
    '.ca table{width:100%}',
    '.ca td{font-size:.86rem;line-height:1.45;vertical-align:top}',
    '.ca td small{display:block;margin-top:.15rem;font-size:.74rem;color:var(--text-dim)}',
    '.ca .mono{font-family:var(--mono);font-size:.76rem;font-variant-numeric:tabular-nums;color:var(--text-dim);white-space:nowrap}',
    '.ca .email{font-family:var(--mono);font-size:.78rem;overflow-wrap:anywhere;min-width:180px}',
    '.ca .fim{text-align:right;white-space:nowrap}',
    '.ca-ico{width:30px;height:30px;padding:0;display:inline-grid;place-items:center;background:transparent;border:1px solid var(--accent-border-soft);border-radius:2px;color:var(--text-dim);cursor:pointer;transition:color .2s,border-color .2s}',
    '.ca-ico:hover,.ca-ico.conf{color:var(--red);border-color:var(--red-border)}',
    '.ca-ico.conf{width:auto;padding:0 .6rem;font-size:.6rem;letter-spacing:.12em;text-transform:uppercase}',
    '.ca-ico:focus-visible{outline:1px solid var(--accent);outline-offset:2px}',
    '.ca-vazio{padding:2.4rem 1rem;text-align:center;color:var(--text-dim);font-size:.88rem;line-height:1.6}',
    '.ca-vazio b{display:block;margin-bottom:.3rem;font-family:var(--serif);font-weight:400;font-size:1.2rem;color:var(--text)}',
    '.ca-nota{max-width:84ch;margin:1rem 0 0;font-size:.8rem;line-height:1.6;color:var(--text-dim)}'
  ].join('\n');
  const LIXO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>', BAIXAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
  const telas = new Map();   // elemento → { lista, filtro, erro, vez }
  const esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const toast = function(m, t){ try{ if(window.ueToast) window.ueToast(m, t || 'success'); }catch(_){} };
  const conteudo = function(){ return window._sb.schema('conteudo'); };
  function quando(iso, comHora){
    const d = new Date(iso); if(!iso || isNaN(d)) return '';
    const z = { timeZone: 'America/Sao_Paulo' };
    return d.toLocaleDateString('pt-BR', Object.assign({ day: '2-digit', month: '2-digit', year: 'numeric' }, z)) + (comHora ? ' ' + d.toLocaleTimeString('pt-BR', Object.assign({ hour: '2-digit', minute: '2-digit' }, z)) : '');
  }
  const visiveis = function(T){ return (T.lista || []).filter(function(c){ return T.filtro === 'todos' || (T.filtro === 'saiu') === !!c.saiu_em; }); };

  function pintar(el){
    const T = telas.get(el); if(!T) return;
    if(T.erro){ el.innerHTML = '<div class="ca"><div class="ca-vazio" role="alert"><b>A lista não abriu</b>' + esc(T.erro) + '<br><br><button type="button" class="btn btn-ghost" data-ca="ler">Tentar de novo</button></div></div>'; return; }
    if(!T.lista){ el.innerHTML = '<div class="loading">Carregando</div>'; return; }
    const at = T.lista.filter(function(c){ return !c.saiu_em; }).length, sa = T.lista.length - at, L = visiveis(T);
    let h = '<div class="ca"><div class="ca-barra"><span class="ca-chip ok">' + at + (at === 1 ? ' ativo' : ' ativos') + '</span><span class="ca-chip">' + sa + (sa === 1 ? ' saiu' : ' saíram') + ' da lista</span><span class="esp"></span>'
      + '<div class="seg" role="group" aria-label="Quem mostrar">' + [['ativos', 'Ativos'], ['saiu', 'Saíram'], ['todos', 'Todos']].map(function(f){ return '<button type="button" class="seg-btn' + (T.filtro === f[0] ? ' is-active' : '') + '" data-ca-f="' + f[0] + '" aria-pressed="' + (T.filtro === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>'
      + '<button type="button" class="btn btn-ghost btn-sm" data-ca="csv"' + (L.length ? '' : ' disabled') + '>' + BAIXAR + 'Baixar planilha</button></div><div class="table-wrap">';
    if(!L.length) h += '<div class="ca-vazio"><b>' + (T.lista.length ? 'Ninguém aqui' : 'Nenhum contato ainda') + '</b>' + (T.lista.length ? 'Troque o filtro para ver os outros contatos.' : 'No fim de uma aula aberta, quem entrou sem conta pode deixar o e-mail. Quem deixar aparece aqui.') + '</div>';
    else h += '<table><thead><tr><th>Apelido</th><th>E-mail</th><th>Aula</th><th>Quando</th><th>Aceitou</th><th>Situação</th><th></th></tr></thead><tbody>' + L.map(function(c){
      return '<tr><td>' + esc(c.apelido || 'Sem nome') + '<small>' + esc(VIA[c.via] || c.via) + '</small></td><td class="email">' + esc(c.email) + '</td><td>' + esc(c.aula) + '<small>' + quando(c.aula_em) + '</small></td><td class="mono">' + quando(c.aceito_em, true) + '</td>'
        + '<td><span title="' + esc(c.texto) + '">Caixa "aulas abertas e novidades"</span><small>versão ' + esc(c.texto_v) + '</small></td><td>' + (c.saiu_em ? '<span class="ca-chip">Saiu</span><small>em ' + quando(c.saiu_em) + '</small>' : '<span class="ca-chip ok">Ativo</span>') + '</td>'
        + '<td class="fim"><button type="button" class="ca-ico" data-ca-apaga="' + esc(c.id) + '" title="Apagar este contato" aria-label="Apagar o contato ' + esc(c.email) + '">' + LIXO + '</button></td></tr>';
    }).join('') + '</tbody></table>';
    h += '</div><p class="ca-nota">Só aparece aqui quem marcou a caixa. Essas pessoas aceitaram receber aulas abertas e novidades para o CACD, e não ofertas. Quem sai da lista fica marcado "Saiu" e não recebe mais nada. '
      + 'Para mandar um e-mail por fora da Falcon, use a planilha: ela traz, para cada pessoa, o link de "Sair da lista", que precisa ir no fim da mensagem. Apagar tira o contato de vez (a pessoa pode pedir isso a qualquer hora).</p></div>';
    el.innerHTML = h;
  }
  async function ler(el){
    const T = telas.get(el), vez = ++T.vez; T.erro = '';
    if(!T.lista) pintar(el);
    let r = null; try{ r = await conteudo().rpc('estudio_contatos'); }catch(e){ r = { error: e }; }
    if(vez !== T.vez) return;
    if(r.error) T.erro = /so_comercial/.test(r.error.message) ? 'Os contatos aparecem só para o superadmin e para o Comercial.' : (r.error.message || 'Confira a internet.');
    else T.lista = Array.isArray(r.data) ? r.data : [];
    pintar(el);
  }
  function csv(T){
    // célula que começa com sinal de conta viraria fórmula no Excel: ganha um apóstrofo
    const cel = function(v){ v = String(v == null ? '' : v); if(/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const L = [['Apelido', 'E-mail', 'Aula', 'Data da aula', 'Entrou', 'Aceitou em', 'Texto aceito', 'Versão', 'Situação', 'Saiu em', 'Link para sair da lista']]
      .concat(visiveis(T).map(function(c){ return [c.apelido, c.email, c.aula, quando(c.aula_em), VIA[c.via] || c.via, quando(c.aceito_em, true), c.texto, c.texto_v, c.saiu_em ? 'Saiu' : 'Ativo', quando(c.saiu_em, true), SITE + '/sair-da-lista.html?c=' + c.chave]; }));
    const u = URL.createObjectURL(new Blob(['\ufeff' + L.map(function(l){ return l.map(cel).join(';'); }).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = u; a.download = 'contatos-aulas-abertas-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click();
    setTimeout(function(){ URL.revokeObjectURL(u); }, 1000);
  }
  async function apagar(el, b){
    if(!b.dataset.conf){
      b.dataset.conf = '1'; b.classList.add('conf'); b.textContent = 'Apagar de vez?';
      setTimeout(function(){ if(b.isConnected && !b.disabled){ delete b.dataset.conf; b.classList.remove('conf'); b.innerHTML = LIXO; } }, 4000);
      return;
    }
    b.disabled = true;
    const id = b.dataset.caApaga, r = await conteudo().rpc('estudio_contato_apagar', { p_id: Number(id) });
    if(r.error){ toast('Não apagou: ' + r.error.message, 'error'); pintar(el); return; }
    telas.forEach(function(T, outro){ if(T.lista){ T.lista = T.lista.filter(function(c){ return String(c.id) !== id; }); pintar(outro); } });
    toast('Contato apagado.');
  }
  function ligar(el){
    if(el.__ca) return; el.__ca = true;
    el.addEventListener('click', function(e){
      const T = telas.get(el), f = e.target.closest('[data-ca-f]'), a = e.target.closest('[data-ca-apaga]'), b = e.target.closest('[data-ca]');
      if(f){ T.filtro = f.dataset.caF; pintar(el); const n = el.querySelector('[data-ca-f="' + T.filtro + '"]'); if(n) n.focus(); }
      else if(a) apagar(el, a);
      else if(b && b.dataset.ca === 'csv') csv(T);
      else if(b && b.dataset.ca === 'ler') ler(el);
    });
  }
  window.ContatosAulas = {
    abrir: function(el){
      if(!el || !window._sb) return;
      if(!document.getElementById('caCss')){ const st = document.createElement('style'); st.id = 'caCss'; st.textContent = CSS; document.head.appendChild(st); }
      if(!telas.has(el)) telas.set(el, { lista: null, filtro: 'ativos', erro: '', vez: 0 });
      ligar(el); return ler(el);
    },
  };
})();
