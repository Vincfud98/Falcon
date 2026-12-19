// A escolha do "Baixar texto para estudo": Temático ou Limpo (e, para a equipe, a versão do aluno ou a cópia da equipe).
// index.html abre por aqui: const J = await import('./texto/janela.js?v=N'); J.abrir({ unit, materia, modulo, quem, api })
const V = new URL(import.meta.url).search, RAIZ = new URL('.', import.meta.url).href;
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const escolha = { modo: 'tematico', capa: 'colada', equipe: false };   // fica lembrada enquanto a página está aberta
const CSS = `
.tbx .modal{max-width:640px}.tbx .modal-body{display:flex;flex-direction:column;gap:1.3rem}
.tbx-cards{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
.tbx-card{display:flex;flex-direction:column;gap:.8rem;text-align:left;padding:1rem;border:1px solid var(--border);border-radius:3px;background:transparent;color:var(--text);cursor:pointer;font-family:var(--sans);transition:border-color .25s var(--ease),background .25s var(--ease)}
.tbx-card:hover{border-color:var(--accent-border)}.tbx-card[aria-checked="true"]{border-color:var(--accent);background:var(--accent-lo)}
.tbx-ft{display:flex;justify-content:center;gap:.5rem;padding:.9rem .4rem;background:rgba(127,117,98,.12);border-radius:2px}
.tbx-ft img{display:block;width:auto;height:148px;border-radius:1px;box-shadow:0 2px 8px rgba(0,0,0,.25);background:#fff}
.tbx-card b{display:flex;align-items:center;gap:.5rem;font-weight:400;font-size:.95rem}.tbx-card b::before{content:"";width:13px;height:13px;border-radius:50%;border:1px solid var(--border-strong);flex:none;transition:all .2s var(--ease)}.tbx-card[aria-checked="true"] b::before{border:4px solid var(--accent)}
.tbx-card small{display:block;margin-top:.3rem;font-size:.8rem;line-height:1.5;color:var(--text-dim);font-weight:300}
.tbx-l{display:flex;align-items:center;gap:1rem;flex-wrap:wrap}.tbx-l>span{font-size:.8rem;color:var(--text-dim);min-width:4.2rem}.tbx-l[hidden]{display:none}
.tbx-seg{display:inline-flex;border:1px solid var(--border);border-radius:3px;padding:2px}.tbx-l small{flex-basis:100%;font-size:.78rem;line-height:1.5;color:var(--text-mute)}
.tbx-pe{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;border-top:1px solid var(--border);padding-top:1.1rem}.tbx-pe p{margin:0;flex:1 1 240px;font-size:.8rem;line-height:1.5;color:var(--text-dim)}.tbx-pe .btn-primary[disabled]{opacity:.6;cursor:default}
@media(max-width:560px){.tbx-cards{grid-template-columns:1fr}.tbx-ft img{height:110px}.tbx-pe .btn-primary{width:100%;justify-content:center}}`;

export { CSS };   // a tela animada das Novidades usa o mesmo CSS

export function abrir(op){
  const { unit, api } = op; document.getElementById('textoBaixarModal')?.remove();
  if(!document.getElementById('tbxCss')){ const s = document.createElement('style'); s.id = 'tbxCss'; s.textContent = CSS; document.head.appendChild(s); }
  const el = document.createElement('div'), seg = (nome, L) => '<div class="tbx-seg" role="radiogroup">' + L.map(([v, r]) => '<button type="button" class="seg-btn" role="radio" data-' + nome + '="' + v + '">' + r + '</button>').join('') + '</div>';
  el.className = 'modal-backdrop tbx'; el.id = 'textoBaixarModal';
  el.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="tbxT"><header class="modal-header"><div><span class="s-label">Baixar texto para estudo</span><h2 id="tbxT">' + esc(unit.title || 'Unidade') + '</h2></div><button class="modal-close" type="button" data-fecha aria-label="Fechar">×</button></header>' +
    '<div class="modal-body"><div class="tbx-cards" role="radiogroup" aria-label="Estilo">' +
    '<button type="button" class="tbx-card" role="radio" data-modo="tematico"><span class="tbx-ft"><img data-mini="capa" alt=""><img data-mini="folha" alt=""></span><span><b>Temático</b><small>Capa e folhas no estilo da matéria. Bom para ler na tela e para guardar.</small></span></button>' +
    '<button type="button" class="tbx-card" role="radio" data-modo="limpo"><span class="tbx-ft"><img data-mini="limpo" alt=""><img data-mini="limpo-folha" alt=""></span><span><b>Limpo</b><small>Fundo branco. Gasta menos tinta para imprimir.</small></span></button></div>' +
    '<div class="tbx-l" data-so-limpo><span>Capa</span>' + seg('capa', [['colada', 'Foto colada'], ['inteira', 'Página inteira']]) + '</div>' +
    (op.admin ? '<div class="tbx-l"><span>Versão</span>' + seg('versao', [['aluno', 'Do aluno'], ['equipe', 'Cópia da equipe']]) + '<small data-diz-versao></small></div>' : '') +
    '<div class="tbx-pe"><p data-diz></p><button type="button" class="btn-primary" data-vai>Baixar</button></div></div></div>';
  document.body.appendChild(el); const $ = s => el.querySelector(s), diz = t => { $('[data-diz]').textContent = t; };
  const padrao = 'Seus grifos, comentários e o Caderno vão junto. Na janela que abrir, escolha "Salvar como PDF".' + (op.admin ? ' Por enquanto, só os administradores veem esta escolha.' : '');
  import('./motor.js' + V).then(M => { const n = M.miniatura(op.materia, op.modulo); $('[data-mini="capa"]').src = RAIZ + 'img/mini-' + n + '-capa.jpg' + V; $('[data-mini="folha"]').src = RAIZ + 'img/mini-' + n + '-folha.jpg' + V; }).catch(() => {});
  const pinta = () => { el.querySelectorAll('[data-modo]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.modo === escolha.modo))); $('[data-so-limpo]').hidden = escolha.modo !== 'limpo';
    const marca = (n, v) => el.querySelectorAll('[data-' + n + ']').forEach(b => { const s = b.dataset[n] === v; b.classList.toggle('is-active', s); b.setAttribute('aria-checked', String(s)); }); marca('capa', escolha.capa); marca('versao', escolha.equipe ? 'equipe' : 'aluno');
    $('[data-mini="limpo"]').src = RAIZ + 'img/mini-limpo-' + escolha.capa + '.jpg' + V; $('[data-mini="limpo-folha"]').src = RAIZ + 'img/mini-limpo-folha.jpg' + V;
    const dv = $('[data-diz-versao]'); if(dv) dv.textContent = escolha.equipe ? 'Com as imagens e "Grupo Ubique · cópia da equipe" no lugar do CPF.' : 'Como o aluno vai receber: com o CPF, e as figuras viram uma linha que leva à plataforma.'; };
  const fecha = () => { document.removeEventListener('keydown', tecla); el.classList.remove('active'); setTimeout(() => el.remove(), 250); }, tecla = e => { if(e.key === 'Escape') fecha(); };
  document.addEventListener('keydown', tecla); pinta(); diz(padrao); requestAnimationFrame(() => el.classList.add('active')); $('[data-modo="' + escolha.modo + '"]').focus({ preventScroll: true });
  let ocupado = false;
  el.addEventListener('click', async e => {
    if(e.target === el || e.target.closest('[data-fecha]')) return fecha(); const b = e.target.closest('button'); if(!b || ocupado) return;
    if(b.dataset.modo){ escolha.modo = b.dataset.modo; return pinta(); } if(b.dataset.capa){ escolha.capa = b.dataset.capa; return pinta(); } if(b.dataset.versao){ escolha.equipe = b.dataset.versao === 'equipe'; return pinta(); }
    if(b.dataset.conta != null){ fecha(); location.hash = '#/conta'; return; } if(b.dataset.vai == null) return;
    if(!escolha.equipe && !api.cpf()){ $('[data-diz]').innerHTML = 'Para baixar, cadastre seu CPF em Conta. Ele vai impresso em todo arquivo, por segurança. <button type="button" class="btn-ghost" data-conta>Abrir minha conta</button>'; return; }
    const w = window.CompileLicenca.abrirJanela('o texto'); if(!w) return; ocupado = true; b.disabled = true; b.textContent = 'Preparando…';
    try{ const M = await import('./motor.js' + V), r = await M.baixar({ ...op, ...escolha, equipe: !!op.admin && escolha.equipe, w });
      if(r.vazio){ window.CompileLicenca.fechar(w); diz('Esta unidade não tem texto nem resumo para baixar.'); } else if(!r.fechou) fecha(); }
    catch(err){ if(w.closed) diz('A janela do texto foi fechada antes de ficar pronta.'); else { console.warn('[baixar texto] falhou:', err); window.CompileLicenca.fechar(w); diz('Não consegui preparar o texto agora. Tente de novo.'); } }
    finally{ ocupado = false; b.disabled = false; b.textContent = 'Baixar'; } });
}
