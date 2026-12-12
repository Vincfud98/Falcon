/* Falcon · Plano de estudos · as telas do aluno (12/12/2026). Carregado só quando alguém abre #/plano (index.html, PlanoPorta).
   Etapa 1 (o alicerce): a página existe, só a equipe vê, e ela já recebe o catálogo da plataforma (aluno.plano_catalogo,
   SQL 223): unidades, parágrafos, aulas, itens e discursivas de verdade. O formulário entra na etapa 2; o Meu plano, na 3.
   A cara é a da maquete aprovada (v7). Expõe window.PlanoEstudos.montar(el). */
(function(){
  'use strict';
  let cat = null;      // o catálogo fica em memória; ao reabrir, o servidor só diz se mudou

  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function num(n){ return Number(n || 0).toLocaleString('pt-BR'); }

  async function catalogo(){
    const r = await window._sb.schema('aluno').rpc('plano_catalogo', { p_assinatura: cat ? cat.assinatura : null });
    if(r.error) throw r.error;
    if(!(r.data && r.data.igual)) cat = r.data;
    return cat;
  }
  function somas(c){
    const t = { un: 0, par: 0, aulas: 0, it: 0, prev: (c.previstas || []).length };
    Object.keys(c.unidades || {}).forEach(function(s){ c.unidades[s].forEach(function(u){ t.un++; t.par += u.par; t.it += u.it; t.aulas += (u.aulas || []).length; }); });
    return t;
  }
  function html(c){
    const t = somas(c);
    const kpi = function(k, v, s){ return '<div class="pe-kpi"><div class="k">' + k + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div></div>'; };
    return '<div class="s-label">Plano de estudos · CACD</div><h1 class="s-title pe-titulo">Meu plano</h1>' +
      '<p class="pe-lead">Aqui vai ficar o seu plano: o que estudar em cada dia, montado a partir das suas respostas e das unidades da Falcon.</p>' +
      '<div class="pe-aviso"><div><b>Em teste: só a equipe vê esta página.</b> O formulário entra na próxima etapa. Por enquanto, ela mostra o que o plano já lê da plataforma.</div></div>' +
      '<div class="pe-kpis">' +
        kpi('Unidades', num(t.un), 'com texto ou aula, de ' + num(Object.keys(c.unidades || {}).length) + ' matérias') +
        kpi('Parágrafos', num(t.par), 'na ordem em que você lê') +
        kpi('Aulas', num(t.aulas), 'cada uma no lugar dela na unidade') +
        kpi('Itens', num(t.it), 'de Certo ou Errado, ligados às unidades') +
        kpi('A caminho', num(t.prev), 'unidades previstas, que já têm lugar no plano') +
      '</div>';
  }
  async function montar(el){
    let c;
    try{ c = await catalogo(); }
    catch(e){
      console.warn('[plano]', e && e.message);
      el.innerHTML = '<div class="s-label">Plano de estudos · CACD</div><h1 class="s-title pe-titulo">Meu plano</h1><p class="pe-lead">Não consegui abrir o plano agora. Confira a internet e <a class="pe-link" href="#/plano" data-pe="denovo">tente de novo</a>.</p>';
      const b = el.querySelector('[data-pe="denovo"]'); if(b) b.addEventListener('click', function(ev){ ev.preventDefault(); el.innerHTML = '<div class="pe-abrindo">Abrindo o plano…</div>'; montar(el); });
      return;
    }
    if(el.isConnected) el.innerHTML = html(c);
  }
  window.PlanoEstudos = { montar: montar, catalogo: catalogo, _esc: esc };
})();
