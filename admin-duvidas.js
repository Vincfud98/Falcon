/* ════════════════════════════════════════════════════════════════════════
   admin-duvidas.js · Super-aba "Dúvidas" (SQL 252, função suporte-triagem)
   As conversas do Suporte que a recepcionista de IA mandou para a área de
   cada admin: quem é o aluno, o resumo da IA, a urgência, há quanto tempo
   espera. "Abrir conversa" leva ao chat de sempre (Pedagógico → Contato →
   Mensagens diretas). Quem acompanha tudo (superadmin e a área
   "acompanhamento") vê também as de todas as áreas e as sem área.
   Em "Quem responde", o superadmin escolhe as pessoas de cada área.
   v1.0 · 17/12/2026
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  const FUNC = 'suporte-triagem';
  let dados = null;          // retorno de aluno.suporte_fila
  let filtro = 'minhas';     // minhas | todas | sem-area
  let raiz = null;
  let carregando = null;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sb = () => window._sb;

  function haQuanto(ts){
    if(!ts) return '';
    const m = Math.max(0, Math.floor((Date.now() - new Date(ts).getTime()) / 60000));
    if(m < 1) return 'agora';
    if(m < 60) return m + ' min';
    const h = Math.floor(m / 60);
    if(h < 24) return h + ' h';
    const d = Math.floor(h / 24);
    return d + (d === 1 ? ' dia' : ' dias');
  }
  function areaNome(a){
    const x = (dados && dados.areas || []).find((y) => y.area === a);
    return x ? x.nome : 'Sem área';
  }

  function injetarCss(){
    if(document.getElementById('duv-css')) return;
    const st = document.createElement('style'); st.id = 'duv-css';
    st.textContent = `
      .duv-top{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin:0 0 1.2rem}
      .duv-filtro{font-family:var(--sans);font-size:.8rem;padding:.45rem .9rem;border-radius:999px;border:1px solid rgba(200,169,126,.25);background:transparent;color:var(--text-dim);cursor:pointer}
      .duv-filtro.on{background:var(--accent);color:#111;border-color:var(--accent)}
      .duv-filtro b{font-weight:600;margin-left:.3rem}
      .duv-esp{flex:1}
      .duv-btn{font-family:var(--sans);font-size:.78rem;padding:.45rem .85rem;border-radius:8px;border:1px solid rgba(200,169,126,.3);background:transparent;color:var(--text);cursor:pointer}
      .duv-btn:hover{border-color:var(--accent);color:var(--accent)}
      .duv-btn.forte{background:var(--accent);color:#111;border-color:var(--accent)}
      .duv-btn.forte:hover{filter:brightness(1.08);color:#111}
      .duv-btn[disabled]{opacity:.5;cursor:default}
      .duv-lista{display:flex;flex-direction:column;gap:.7rem}
      .duv-card{display:grid;grid-template-columns:auto 1fr auto;gap:.9rem;align-items:start;padding:1rem 1.1rem;border:1px solid rgba(200,169,126,.14);border-radius:12px;background:rgba(200,169,126,.03)}
      .duv-card.espera{border-color:rgba(200,169,126,.35)}
      .duv-av{width:38px;height:38px;border-radius:50%;background:rgba(200,169,126,.15);display:flex;align-items:center;justify-content:center;font-family:var(--sans);font-size:.8rem;color:var(--accent);overflow:hidden}
      .duv-av img{width:100%;height:100%;object-fit:cover}
      .duv-l1{display:flex;flex-wrap:wrap;gap:.45rem;align-items:center;font-family:var(--sans);font-size:.86rem;color:var(--text)}
      .duv-l1 strong{font-weight:500}
      .duv-tempo{color:var(--text-mute);font-size:.74rem}
      .duv-chip{font-family:var(--sans);font-size:.68rem;padding:.12rem .5rem;border-radius:999px;border:1px solid rgba(200,169,126,.25);color:var(--text-dim)}
      .duv-chip.alta{border-color:#d9785f;color:#e48a72}
      .duv-chip.espera{border-color:var(--accent);color:var(--accent)}
      .duv-chip.ok{border-color:rgba(120,180,140,.5);color:#8fc4a0}
      .duv-assunto{font-family:var(--sans);font-size:.84rem;color:var(--text);margin:.35rem 0 .2rem}
      .duv-resumo{font-family:var(--sans);font-size:.8rem;color:var(--text-dim);font-weight:300}
      .duv-resumo .ia{font-size:.62rem;letter-spacing:.08em;color:var(--accent);margin-right:.35rem}
      .duv-msg{font-family:var(--sans);font-size:.76rem;color:var(--text-mute);font-weight:300;margin-top:.35rem;white-space:pre-line;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
      .duv-acoes{display:flex;flex-direction:column;gap:.4rem;align-items:stretch;min-width:170px}
      .duv-acoes label.duv-passar{font-family:var(--sans);font-size:.66rem;letter-spacing:.06em;color:var(--text-mute);margin-top:.2rem}
      .duv-acoes select{font-family:var(--sans);font-size:.76rem;padding:.45rem .5rem;border-radius:8px;background:#1a1d23;color:var(--text);border:1px solid rgba(200,169,126,.3);color-scheme:dark;cursor:pointer}
      .duv-acoes select:hover,.duv-acoes select:focus{border-color:var(--accent);outline:none}
      .duv-acoes select option{background:#1a1d23;color:#f0ece4}
      .duv-acoes select option:checked{background:#c8a97e;color:#111}
      [data-theme="light"] .duv-acoes select,[data-theme="light"] .duv-acoes select option{background:#fff;color:#1d1d1f;color-scheme:light}
      .duv-vazio{font-family:var(--sans);font-size:.9rem;color:var(--text-dim);padding:2rem 1rem;text-align:center;border:1px dashed rgba(200,169,126,.2);border-radius:12px}
      .duv-quem{margin-top:2.2rem;padding-top:1.4rem;border-top:1px solid rgba(200,169,126,.12)}
      .duv-quem h3{font-family:var(--serif);font-weight:400;font-size:1.15rem;color:var(--text);margin:0 0 .3rem}
      .duv-quem p.nota{font-family:var(--sans);font-size:.8rem;color:var(--text-dim);font-weight:300;margin:0 0 1rem}
      .duv-area{padding:.85rem 0;border-bottom:1px solid rgba(200,169,126,.08)}
      .duv-area-t{font-family:var(--sans);font-size:.86rem;color:var(--text);font-weight:500}
      .duv-area-d{font-family:var(--sans);font-size:.76rem;color:var(--text-mute);font-weight:300;margin:.15rem 0 .5rem}
      .duv-pessoas{display:flex;flex-wrap:wrap;gap:.55rem}
      .duv-pessoa{position:relative;display:flex;gap:.5rem;align-items:center;padding:.3rem .8rem .3rem .3rem;border-radius:999px;border:1px solid rgba(200,169,126,.15);cursor:pointer;transition:border-color .15s,background .15s,opacity .15s;opacity:.55}
      .duv-pessoa:hover{opacity:.85;border-color:rgba(200,169,126,.4)}
      .duv-pessoa.fixa{cursor:default}
      .duv-pessoa input{position:absolute;opacity:0;pointer-events:none}
      .duv-pessoa:has(input:checked){opacity:1;border-color:var(--accent);background:rgba(200,169,126,.1)}
      .duv-pessoa:has(input:focus-visible){outline:2px solid var(--accent);outline-offset:2px}
      .duv-rosto{width:30px;height:30px;border-radius:50%;overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:rgba(200,169,126,.15);color:var(--accent);font-family:var(--sans);font-size:.7rem;font-weight:500;box-shadow:0 0 0 2px transparent;transition:box-shadow .15s}
      .duv-pessoa:has(input:checked) .duv-rosto{box-shadow:0 0 0 2px var(--accent)}
      .duv-rosto img{width:100%;height:100%;object-fit:cover}
      .duv-pnome{font-family:var(--sans);font-size:.78rem;color:var(--text)}
      .duv-mover{margin-top:.6rem}
      .duv-mover-tog{background:none;border:0;padding:0;color:var(--text-mute);font-family:var(--sans);font-size:.74rem;cursor:pointer}
      .duv-mover-tog:hover,.duv-mover.aberto .duv-mover-tog{color:var(--accent)}
      .duv-mover-corpo{display:none;margin-top:.5rem;padding-top:.55rem;border-top:1px dashed var(--border)}
      .duv-mover.aberto .duv-mover-corpo{display:block}
      .duv-mover-rot{font-family:var(--sans);font-size:.64rem;letter-spacing:.1em;text-transform:uppercase;color:var(--text-mute)}
      .duv-mover-ops{display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.35rem}
      .duv-op{display:inline-flex;align-items:center;gap:.4rem;padding:.3rem .65rem .3rem .35rem;border:1px solid var(--border);border-radius:999px;background:transparent;color:var(--text-dim);font-family:var(--sans);font-size:.74rem;cursor:pointer;transition:border-color .15s,background .15s,color .15s}
      .duv-op:hover{border-color:var(--accent-border-soft,rgba(200,169,126,.4));color:var(--text)}
      .duv-op.on{border-color:var(--accent);background:rgba(200,169,126,.12);color:var(--text)}
      .duv-op-rostos{display:inline-flex}
      .duv-op-rostos:empty{display:none}
      .duv-mini{width:20px;height:20px;border-radius:50%;overflow:hidden;display:inline-grid;place-items:center;background:#2a2620;color:var(--accent);font-size:.55rem;font-weight:600;border:1px solid #111;margin-left:-6px}
      .duv-mini:first-child{margin-left:0}
      .duv-mini img{width:100%;height:100%;object-fit:cover}
      .duv-mover-conf{margin-top:.6rem;padding:.7rem .8rem;border:1px solid var(--accent-border-soft,rgba(200,169,126,.35));border-radius:8px;background:rgba(200,169,126,.05);display:grid;gap:.5rem}
      .duv-mover-conf[hidden]{display:none}
      .duv-mover-tit{font-family:var(--sans);font-size:.82rem;color:var(--text)}
      .duv-mover-conf textarea{width:100%;box-sizing:border-box;background:#1a1d23;color:var(--text);border:1px solid var(--border);border-radius:6px;padding:.5rem .6rem;font-family:var(--sans);font-size:.8rem;resize:vertical}
      .duv-mover-conf textarea::placeholder{color:var(--text-mute);font-family:var(--sans)}
      .duv-mover-aviso{font-family:var(--sans);font-size:.72rem;color:var(--text-mute);line-height:1.45}
      .duv-mover-bts{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}
      .duv-mover-msg{font-family:var(--sans);font-size:.74rem;color:var(--accent)}
      .duv-hist{margin-top:.55rem;display:grid;gap:.25rem;font-family:var(--sans);font-size:.74rem;color:var(--text-dim)}
      .duv-hist b{color:var(--text);font-weight:500}
      .duv-hist .seta{color:var(--accent)}
      .duv-recado{display:block;margin:.15rem 0 0 1.1rem;padding:.3rem .55rem;border-left:2px solid var(--accent);color:var(--text);font-style:italic;background:rgba(200,169,126,.06);border-radius:0 4px 4px 0}
      .duv-barra{margin:0 0 .2rem;padding:.6rem .9rem;border-bottom:1px solid var(--border);background:rgba(200,169,126,.03)}
      .duv-barra-l{display:flex;align-items:center;flex-wrap:wrap;gap:.5rem}
      .duv-barra-l .duv-passar{font-family:var(--sans);font-size:.64rem;letter-spacing:.1em;text-transform:uppercase;color:var(--text-mute)}
      .duv-barra-l .duv-btn{margin-left:auto}
      .duv-barra-res{font-family:var(--sans);font-size:.76rem;color:var(--text-dim);max-width:60ch}
      .duv-barra-res .ia{font-size:.6rem;letter-spacing:.08em;color:var(--accent);border:1px solid var(--accent);border-radius:3px;padding:0 .25rem;margin-right:.35rem}
      .duv-ia-linha{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem .9rem;margin:.1rem 0 .7rem}
      .duv-pessoa-ia{opacity:1;cursor:default;border-color:var(--accent);background:rgba(200,169,126,.1)}
      .duv-pessoa-ia:hover{opacity:1}
      .duv-pessoa-ia .duv-rosto{box-shadow:0 0 0 2px var(--accent);font-size:.9rem}
      .duv-ia-nota{font-family:var(--sans);font-size:.74rem;color:var(--text-dim);font-weight:300;max-width:60ch}
      .duv-sub{font-family:var(--sans);font-size:.64rem;letter-spacing:.1em;text-transform:uppercase;color:var(--text-mute);margin:0 0 .4rem}
      @media (max-width:760px){.duv-card{grid-template-columns:auto 1fr}.duv-acoes{grid-column:1 / -1;flex-direction:row;flex-wrap:wrap;min-width:0}}
    `;
    document.head.appendChild(st);
  }

  async function carregar(){
    if(carregando) return carregando;
    carregando = (async () => {
      try{
        const { data, error } = await sb().schema('aluno').rpc('suporte_fila', { p_todas: true });
        if(error) throw error;
        dados = data || null;
      }catch(e){ console.warn('[dúvidas]', e); dados = null; }
      contar();
      return dados;
    })();
    try{ return await carregando; } finally { carregando = null; }
  }

  function pendentes(){
    if(!dados) return [];
    return (dados.conversas || []).filter((c) => c.minha && c.aguardando);
  }
  function contar(){
    const n = pendentes().length;
    if(window._sbContagem) window._sbContagem('count-duvidas', n);
    if(typeof window._admBadgesAtualizar === 'function') try{ window._admBadgesAtualizar(); }catch(_){}
  }

  function lista(){
    const cs = (dados && dados.conversas) || [];
    if(filtro === 'todas') return cs;
    if(filtro === 'sem-area') return cs.filter((c) => !c.area);
    return cs.filter((c) => c.minha);
  }

  // ── Passar para outro departamento (painel e dentro da conversa) ──
  function rostosHtml(area){
    const eq = (dados && dados.equipe) || [];
    return (area.responsaveis || []).slice(0, 3).map((id) => {
      const p = eq.find((x) => x.id === id); if(!p) return '';
      const ini = String(p.nome || '?').trim().split(/\s+/).slice(0, 2).map((x) => x[0] || '').join('').toUpperCase();
      return `<span class="duv-mini" title="${esc(p.nome)}">${p.photo_url ? `<img src="${esc(p.photo_url)}" alt="">` : esc(ini)}</span>`;
    }).join('');
  }
  function passarHtml(threadId, areaAtual, aberto){
    const areas = ((dados && dados.areas) || []).filter((a) => a.triagem && a.area !== areaAtual);
    if(!areas.length) return '';
    return `<div class="duv-mover${aberto ? ' aberto' : ''}" data-duv-mover="${esc(threadId)}">
      ${aberto ? '' : `<button type="button" class="duv-mover-tog" data-duv-mover-tog>↪ ${areaAtual ? 'Clicou errado? Passar para outro departamento' : 'Mandar para um departamento'}</button>`}
      <div class="duv-mover-corpo">
      <span class="duv-mover-rot">Passar para</span>
      <div class="duv-mover-ops">${areas.map((a) => `<button type="button" class="duv-op" data-duv-para="${esc(a.area)}" data-duv-para-nome="${esc(a.nome)}" data-duv-quem="${esc(a.quem_cuida || '')}">
        <span class="duv-op-rostos">${rostosHtml(a)}</span><span>${esc(a.nome)}</span></button>`).join('')}</div>
      <div class="duv-mover-conf" hidden>
        <div class="duv-mover-tit">Passar para <b data-duv-conf-nome></b></div>
        <textarea rows="2" maxlength="500" data-duv-nota placeholder="Recado para quem vai receber (opcional). Ex.: ele quer reembolso, não plano de estudos."></textarea>
        <div class="duv-mover-aviso">O aluno recebe na conversa: <i>"Dei uma olhada na sua mensagem e quem cuida disso é <span data-duv-conf-quem></span>, então já passei para eles…"</i></div>
        <div class="duv-mover-bts"><button type="button" class="duv-btn forte" data-duv-confirmar>Passar</button><button type="button" class="duv-btn" data-duv-cancelar>Cancelar</button><span class="duv-mover-msg" data-duv-mover-msg></span></div>
      </div>
      </div>
    </div>`;
  }
  function historicoHtml(tri){
    const ps = Array.isArray(tri.passagens) ? tri.passagens : [];
    if(!ps.length) return '';
    return `<div class="duv-hist">${ps.slice(-3).map((p) => `<div><span class="seta">↪</span> ${esc(p.por_nome || 'Alguém')} passou ${p.de_nome ? 'de <b>' + esc(p.de_nome) + '</b> ' : ''}para <b>${esc(p.para_nome || areaNome(p.para))}</b>${p.em ? ' · há ' + esc(haQuanto(p.em)) : ''}${p.nota ? `<span class="duv-recado">"${esc(p.nota)}"</span>` : ''}</div>`).join('')}</div>`;
  }
  // Liga os cliques do bloco "passar" dentro de um elemento; aoFim(ok) roda depois de passar
  function ligarMover(el, aoFim){
    if(el.dataset.duvMoverLigado) return;
    el.dataset.duvMoverLigado = '1';
    el.addEventListener('click', async (e) => {
      const box = e.target.closest('[data-duv-mover]'); if(!box) return;
      const conf = box.querySelector('.duv-mover-conf');
      if(e.target.closest('[data-duv-mover-tog]')){ box.classList.toggle('aberto'); return; }
      const op = e.target.closest('[data-duv-para]');
      if(op){
        box.querySelectorAll('[data-duv-para]').forEach((b) => b.classList.toggle('on', b === op));
        box.dataset.para = op.getAttribute('data-duv-para');
        box.querySelector('[data-duv-conf-nome]').textContent = op.getAttribute('data-duv-para-nome');
        box.querySelector('[data-duv-conf-quem]').textContent = op.getAttribute('data-duv-quem') || 'a equipe certa';
        conf.hidden = false;
        const ta = box.querySelector('[data-duv-nota]'); if(ta) ta.focus();
        return;
      }
      if(e.target.closest('[data-duv-cancelar]')){
        conf.hidden = true; delete box.dataset.para;
        box.querySelectorAll('[data-duv-para]').forEach((b) => b.classList.remove('on'));
        return;
      }
      const ok = e.target.closest('[data-duv-confirmar]');
      if(ok && box.dataset.para){
        const msg = box.querySelector('[data-duv-mover-msg]');
        ok.disabled = true; if(msg) msg.textContent = 'Passando…';
        const nota = (box.querySelector('[data-duv-nota]') || {}).value || '';
        const { data, error } = await sb().schema('aluno').rpc('suporte_mudar_area', { p_thread: box.getAttribute('data-duv-mover'), p_area: box.dataset.para, p_nota: nota.trim() || null });
        if(error){ ok.disabled = false; if(msg) msg.textContent = 'Não consegui passar: ' + error.message; return; }
        if(msg) msg.textContent = 'Pronto! ' + ((data && data.avisados) ? 'Avisei quem responde ' + (data.area_nome || 'a área') + '.' : 'Passada.');
        await carregar();
        setTimeout(() => { if(aoFim) aoFim(true); }, 900);
      }
    });
  }

  function cardHtml(c){
    const tri = c.triagem || {};
    const ini = String(c.aluno || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0] || '').join('').toUpperCase();
    const iaChip = tri.ia_respondeu
      ? (tri.ia_resolveu === true ? '<span class="duv-chip ok">A IA resolveu pelo manual</span>'
        : (tri.ia_resolveu === false ? '<span class="duv-chip alta">A resposta da IA não resolveu</span>' : '<span class="duv-chip">A IA respondeu; esperando o aluno</span>'))
      : (tri.pergunta_area && !c.area ? `<span class="duv-chip">A IA perguntou se pode mandar para ${esc(String(tri.pergunta_area.sugerida_nome || '').replace(/^(o|a) /, ''))}; esperando o aluno</span>`
      : (tri.escolha_aluno && tri.sugestao_ia && tri.escolha_aluno !== tri.sugestao_ia && c.area === tri.escolha_aluno ? '<span class="duv-chip">O aluno preferiu manter o departamento dele</span>' : ''));
    const status = c.aguardando
      ? `<span class="duv-chip espera">Esperando resposta há ${esc(haQuanto(c.last_message_at))}</span>`
      : `<span class="duv-chip ok">Respondida${c.respondida_em ? ' há ' + esc(haQuanto(c.respondida_em)) : ''}</span>`;
    const resumo = tri.resumo
      ? `<div class="duv-resumo"><span class="ia">IA</span>${esc(tri.resumo)}</div>`
      : (tri.pendente ? '<div class="duv-resumo"><span class="ia">IA</span>Classificando…</div>'
        : (tri.erro ? '<div class="duv-resumo"><span class="ia">IA</span>Não consegui classificar esta conversa.</div>' : ''));
    return `<div class="duv-card${c.aguardando ? ' espera' : ''}" data-duv="${esc(c.id)}">
      <div class="duv-av">${c.photo_url ? `<img src="${esc(c.photo_url)}" alt="">` : esc(ini)}</div>
      <div>
        <div class="duv-l1"><strong>${esc(c.aluno)}</strong>
          <span class="duv-chip">${esc(areaNome(c.area))}</span>
          ${tri.urgencia === 'alta' ? '<span class="duv-chip alta">Urgente</span>' : ''}
          ${status}
          ${iaChip}
          ${c.nao_lidas ? `<span class="duv-tempo">${c.nao_lidas} não ${c.nao_lidas === 1 ? 'lida' : 'lidas'}</span>` : ''}
        </div>
        <div class="duv-assunto">${esc(c.subject || '(sem assunto)')}${c.subject_label ? ' · ' + esc(c.subject_label) : ''}</div>
        ${resumo}
        ${c.primeira ? `<div class="duv-msg">${esc(c.primeira)}</div>` : ''}
        ${historicoHtml(tri)}
        ${passarHtml(c.id, c.area)}
      </div>
      <div class="duv-acoes">
        <button type="button" class="duv-btn forte" data-duv-abrir="${esc(c.id)}">Abrir conversa</button>
        ${(!c.area || tri.erro) ? `<button type="button" class="duv-btn" data-duv-classificar="${esc(c.id)}">Classificar com a IA</button>` : ''}
      </div>
    </div>`;
  }

  function quemHtml(){
    const areas = ((dados && dados.areas) || []);
    const equipe = (dados && dados.equipe) || [];
    const pode = typeof window._admEhSuperadmin === 'function' && !!window._admEhSuperadmin();
    return `<div class="duv-quem">
      <h3>Quem responde cada assunto</h3>
      <p class="nota">A recepcionista de IA lê a primeira mensagem de cada conversa e manda para a área certa. Quem está marcado recebe o aviso no sino, no celular e por e-mail.${pode ? '' : ' Só o superadmin muda esta lista.'}</p>
      ${areas.map((a) => `<div class="duv-area" data-duv-arearow="${esc(a.area)}">
        <div class="duv-area-t">${esc(a.nome)}</div>
        <div class="duv-area-d">${esc(a.area === 'acompanhamento' ? 'Vê todas as conversas da equipe, de todas as áreas.' : a.descricao)}${a.triagem && a.prazo_horas ? ` · Prazo de resposta: ${esc(a.prazo_horas)} h` : ''}</div>
        ${a.area === 'plataforma' ? `<div class="duv-ia-linha">
          <span class="duv-pessoa duv-pessoa-ia"><span class="duv-rosto">✦</span><span class="duv-pnome">IA pelo manual</span></span>
          <span class="duv-ia-nota">Responde primeiro as dúvidas de "como faço" que o manual cobre (nesta área e também no Comercial e no Pedagógico, como comprar Falcoins ou onde ver o plano), assinando como Equipe Falcon. Quem está marcado abaixo entra se o aluno disser que não resolveu, ou se o manual não cobrir a dúvida.</span>
        </div>
        <div class="duv-sub">Se a IA não resolver</div>` : ''}
        ${a.area === 'acompanhamento' ? `<div class="duv-ia-linha">
          <span class="duv-pessoa duv-pessoa-ia"><span class="duv-rosto">✦</span><span class="duv-pnome">Acompanhamento automático</span></span>
          <span class="duv-ia-nota">Confere as conversas de hora em hora. Quando alguém passa do prazo da área sem responder, manda um lembrete no sino, no celular e por e-mail para quem responde a área e para quem está marcado abaixo. Uma vez por dia por conversa, no máximo.</span>
        </div>
        <div class="duv-sub">Também recebem os lembretes de atraso</div>` : ''}
        <div class="duv-pessoas">${equipe.map((p) => {
          const ini = String(p.nome || '?').trim().split(/\s+/).slice(0, 2).map((x) => x[0] || '').join('').toUpperCase();
          return `<label class="duv-pessoa${pode ? '' : ' fixa'}" title="${esc(p.nome)}"><input type="checkbox" value="${esc(p.id)}"${(a.responsaveis || []).indexOf(p.id) >= 0 ? ' checked' : ''}${pode ? '' : ' disabled'}>
            <span class="duv-rosto">${p.photo_url ? `<img src="${esc(p.photo_url)}" alt="" loading="lazy">` : esc(ini)}</span><span class="duv-pnome">${esc(p.nome)}</span></label>`;
        }).join('')}</div>
      </div>`).join('')}
      ${pode ? '<div style="margin-top:1rem"><button type="button" class="duv-btn forte" data-duv-salvar-quem="1">Salvar quem responde</button> <span class="duv-tempo" data-duv-quem-msg></span></div>' : ''}
      <p class="nota" style="margin-top:1.2rem">O texto que a recepcionista segue fica em Inteligência Artificial → Prompts, no prompt "Suporte: recepcionista (triagem das dúvidas)".</p>
    </div>`;
  }

  function render(){
    if(!raiz) return;
    if(!dados){ raiz.innerHTML = '<div class="duv-vazio">Não consegui carregar as dúvidas. Tente de novo em instantes.</div>'; return; }
    const cs = dados.conversas || [];
    const nMinhas = cs.filter((c) => c.minha && c.aguardando).length;
    const nSem = cs.filter((c) => !c.area).length;
    if(!dados.ve_tudo && filtro !== 'minhas') filtro = 'minhas';
    const itens = lista();
    const semArea = !(dados.minhas_areas || []).length && filtro === 'minhas';
    raiz.innerHTML = `
      <div class="duv-top">
        <button type="button" class="duv-filtro${filtro === 'minhas' ? ' on' : ''}" data-duv-filtro="minhas">Para mim${nMinhas ? `<b>${nMinhas}</b>` : ''}</button>
        ${dados.ve_tudo ? `<button type="button" class="duv-filtro${filtro === 'todas' ? ' on' : ''}" data-duv-filtro="todas">Todas as áreas<b>${cs.length}</b></button>` : ''}
        ${dados.ve_tudo && nSem ? `<button type="button" class="duv-filtro${filtro === 'sem-area' ? ' on' : ''}" data-duv-filtro="sem-area">Sem área<b>${nSem}</b></button>` : ''}
        <span class="duv-esp"></span>
        <button type="button" class="duv-btn" data-duv-atualizar="1">Atualizar</button>
      </div>
      <div class="duv-lista">${itens.length ? itens.map(cardHtml).join('')
        : `<div class="duv-vazio">${semArea ? 'Você ainda não responde nenhuma área. Veja abaixo quem responde cada assunto.' : 'Nenhuma dúvida esperando aqui. Bom trabalho.'}</div>`}</div>
      ${quemHtml()}`;
  }

  async function abrirConversa(id){
    if(typeof window._admAbrirConversa === 'function') window._admAbrirConversa(id);
  }

  async function classificar(id, btn){
    if(btn){ btn.disabled = true; btn.textContent = 'Classificando…'; }
    try{
      const { data, error } = await sb().functions.invoke(FUNC, { body: { thread_id: id, refazer: true } });
      if(error || !data || !data.ok) throw (error || new Error((data && (data.detalhe || data.erro)) || 'falhou'));
    }catch(e){ console.warn('[dúvidas] classificar', e); alert('A IA não conseguiu classificar agora. Escolha a área à mão.'); }
    await carregar(); render();
  }

  async function salvarQuem(btn){
    const msg = raiz.querySelector('[data-duv-quem-msg]');
    btn.disabled = true; if(msg) msg.textContent = 'Salvando…';
    const linhas = [...raiz.querySelectorAll('[data-duv-arearow]')];
    try{
      for(const l of linhas){
        const ids = [...l.querySelectorAll('input[type=checkbox]:checked')].map((i) => i.value);
        const { error } = await sb().schema('aluno').rpc('suporte_areas_salvar', { p_area: l.getAttribute('data-duv-arearow'), p_responsaveis: ids });
        if(error) throw error;
      }
      await carregar(); render();
      const m2 = raiz.querySelector('[data-duv-quem-msg]'); if(m2) m2.textContent = 'Salvo.';
    }catch(e){
      console.warn('[dúvidas] quem', e);
      btn.disabled = false; if(msg) msg.textContent = 'Não salvou: ' + (e.message || e);
    }
  }

  function ligar(el){
    if(el.dataset.duvLigado) return;
    el.dataset.duvLigado = '1';
    el.addEventListener('click', (e) => {
      const f = e.target.closest('[data-duv-filtro]');
      if(f){ filtro = f.getAttribute('data-duv-filtro'); render(); return; }
      if(e.target.closest('[data-duv-atualizar]')){ carregar().then(render); return; }
      const ab = e.target.closest('[data-duv-abrir]');
      if(ab){ abrirConversa(ab.getAttribute('data-duv-abrir')); return; }
      const cl = e.target.closest('[data-duv-classificar]');
      if(cl){ classificar(cl.getAttribute('data-duv-classificar'), cl); return; }
      const sq = e.target.closest('[data-duv-salvar-quem]');
      if(sq){ salvarQuem(sq); return; }
    });
    ligarMover(el, () => render());
  }

  async function abrir(el){
    if(!el) return;
    raiz = el; injetarCss(); ligar(el);
    if(!dados) el.innerHTML = '<div class="loading">Carregando</div>';
    else render();
    await carregar(); render();
  }

  // Dentro da conversa (Contato → mensagens): departamento atual + passar para outro
  async function barraConversa(el, t, aoPassar){
    if(!el || !t || t.destino !== 'equipe') return;
    injetarCss();
    if(!dados) await carregar();
    const tri = t.triagem || {};
    el.innerHTML = `<div class="duv-barra">
      <div class="duv-barra-l"><span class="duv-passar">Departamento</span><span class="duv-chip">${esc(areaNome(t.area))}</span>
        ${tri.resumo ? `<span class="duv-barra-res"><span class="ia">IA</span>${esc(tri.resumo)}</span>` : ''}
        <button type="button" class="duv-btn" data-duv-barra-abrir>Passar para outro departamento</button></div>
      ${historicoHtml(tri)}
      <div data-duv-barra-corpo hidden>${passarHtml(t.id, t.area, true)}</div>
    </div>`;
    el.querySelector('[data-duv-barra-abrir]').addEventListener('click', (e) => {
      const c = el.querySelector('[data-duv-barra-corpo]'); c.hidden = !c.hidden;
      e.currentTarget.textContent = c.hidden ? 'Passar para outro departamento' : 'Fechar';
    });
    ligarMover(el, aoPassar);
  }

  window.Duvidas = {
    barraConversa: barraConversa,
    abrir: abrir,
    carregar: async function(){ await carregar(); if(raiz && raiz.isConnected && raiz.offsetParent) render(); },
    pendentes: pendentes,
    areaNome: areaNome,
  };
})();
