/* Falcon · Plano de estudos · Sala da diretora: como a pessoa está indo e o peso do que cai (14/12/2026).
   Só a equipe baixa este arquivo. O relatório junta o acerto, o que a matéria vale na prova e o tempo, e sugere onde pôr ou tirar
   tempo; nada muda antes da janela que mostra o efeito. O peso vem ligado de fábrica: a conta é do motor (PE.pesoUnidades, em
   base.js), e aqui a diretora vê o quadro de cada matéria, desliga ou muda o limite. Vem depois de sala.js (PE.SALA). */
(function(){
  'use strict';
  const PE = window.PlanoPE, S = window.PlanoDados.ctx.sala, ST = PE.ST, esc = PE.esc, hm = PE.hm, X = PE.SALA, MIN_RESP = 20;
  const nome = function(s){ return PE.NOME[s].split(' · ')[0]; }, sig = function(s){ return '<b class="pe-man-sig" style="--c:' + (PE.COR[s] || 'var(--text)') + '">' + s + '</b>'; };
  const doPlano = function(a){ return PE.MATS.filter(function(s){ return PE.noPlano0(a, s); }); };
  const cab = function(t, nota){ return '<div class="sl-sec-h sl-sec"><h2>' + t + '</h2><p class="sl-nota">' + nota + '</p></div>'; };

  // ════════ como a pessoa está indo ════════
  // por matéria: acerto (tudo o que respondeu na Falcon, pelos temas do edital), tempo por semana e quanto do previsto já fez
  PE.relatorio = function(a, P){
    const soma = PE.diagSoma(a), h = X.medeMats(P).h, t = {}, lim = PE.ADM.t2Limites || {}, calma = lim.calma || 60, firme = lim.questoes || 80;
    P.dias.forEach(function(d){ if(d.data >= PE.HOJE) return; d.sessoes.forEach(function(s, i){
      if(s.extra) return; const k = PE.SIG[s.sig] || s.sig, x = t[k] = t[k] || { prev: 0, fez: 0 }, e = PE.estadoDe(s, d.data, i); x.prev += s.min; x.fez += e === 'f' ? s.min : e === 'p' ? s.emParte || 0 : 0; }); });
    return doPlano(a).map(function(s){
      const r = soma[s], x = { sig: s, n: r ? r.n : 0, pct: r ? Math.round(r.a / r.n * 100) : null, vale: Math.round((PE.ADM.pesoProva[s] || 0) * 100), man: PE.emManutencao(a, s), ajuste: (a.ajusteDir || {})[s] || 0,
        semana: (h[s] || 0) + (s === 'LP' ? (h.LPL || 0) + (h.RED || 0) : 0), fez: !P.ritmoMudo && t[s] && t[s].prev >= 120 ? Math.min(100, Math.round(t[s].fez / t[s].prev * 100)) : null };
      const ts = (PE.MAC[s] || []).map(function(m){ const y = PE.NUM.tema[m.c]; return y && y[0] >= 5 ? { t: m.t, n: y[0], pct: Math.round(y[1] / y[0] * 100) } : null; }).filter(Boolean).sort(function(p, q){ return p.pct - q.pct; });
      x.fraco = ts.length > 1 ? ts[0] : null; x.forte = ts.length > 1 && ts[ts.length - 1].pct > ts[0].pct ? ts[ts.length - 1] : null;
      if(x.n < MIN_RESP) x.txt = x.n ? 'Ainda são poucas respostas para sugerir (a partir de ' + MIN_RESP + ').' : 'Ainda sem respostas na Falcon.';
      else if(x.pct < calma && x.fez != null && x.fez < 50) x.txt = 'Acerta menos de ' + calma + '%, mas fez só ' + x.fez + '% do tempo que já tinha: vale conversar antes de mudar.';
      else if(x.pct < calma){ x.sug = x.man ? 'volta' : 'mais'; x.txt = 'Acerta menos de ' + calma + '%' + (x.man ? ' em modo manutenção: a matéria pede o estudo completo.' : ': mais tempo ajuda a firmar.'); }
      else if(x.pct >= firme && !x.man){ x.sug = 'menos'; x.txt = 'Acerta ' + firme + '% ou mais: dá para ceder tempo a outra matéria.'; }
      else x.txt = x.man ? 'Vai bem em modo manutenção.' : 'No ponto: o tempo de agora está adequado.';
      return x;
    }).sort(function(p, q){ return (p.n < MIN_RESP) - (q.n < MIN_RESP) || (p.pct || 0) - (q.pct || 0); });
  };
  const BOTAO = { mais: 'Dar mais tempo', menos: 'Dar menos tempo', volta: 'Tirar da manutenção' };
  PE.relatorioHtml = function(a, P){
    const L = PE.relatorio(a, P), n = esc(X.primeiro(a.nome)), com = L.filter(function(x){ return x.n; });
    let h = cab('Como ' + n + ' está indo', 'o que respondeu na Falcon até agora; só a equipe vê');
    if(!com.length) return h + '<div class="sl-cartao"><p class="sl-vazio">Os números aparecem quando ' + n + ' começar a responder questões na Falcon. Com ' + MIN_RESP + ' respostas numa matéria, esta parte já sugere onde pôr mais ou menos tempo.</p></div>';
    h += '<div class="sl-cartao"><ul class="pe-rel">' + com.map(function(x){
      const dados = [x.vale ? 'vale cerca de ' + x.vale + '% da prova' : '', x.semana ? hm(x.semana) + ' por semana' : '', x.fez != null ? 'fez ' + x.fez + '% do previsto' : '', x.ajuste ? 'a equipe já deu ' + (x.ajuste > 0 ? 'mais' : 'menos') + ' tempo' : ''].filter(Boolean).join(' · ');
      return '<li class="' + (x.sug || 'ok') + '"><div class="pe-rel-n"><b>' + x.pct + '%</b><span>' + x.n + ' resposta' + (x.n === 1 ? '' : 's') + '</span></div><div class="pe-rel-m"><h4>' + sig(x.sig) + ' ' + esc(nome(x.sig)) + '</h4><p class="pe-mini">' + dados + '</p>' +
        (x.fraco ? '<p class="pe-mini">Mais difícil: ' + esc(x.fraco.t) + ' (' + x.fraco.pct + '%)' + (x.forte ? '. Mais firme: ' + esc(x.forte.t) + ' (' + x.forte.pct + '%)' : '') + '.</p>' : '') + '<p class="pe-rel-t">' + esc(x.txt) + '</p></div>' +
        (x.sug ? '<button class="btn-ghost pe-sm" data-acao="relSug" data-v="' + x.sig + '|' + x.sug + '"' + (S.indo ? ' disabled' : '') + '>' + BOTAO[x.sug] + '</button>' : '') + '</li>'; }).join('') + '</ul>';
    const sem = L.filter(function(x){ return !x.n; }); if(sem.length) h += '<p class="pe-mini" style="margin:.9rem 0 0">Ainda sem respostas: ' + sem.map(function(x){ return esc(nome(x.sig)); }).join(', ') + '.</p>';
    return h + '</div>';
  };
  // a sugestão, com o efeito nas datas e a nota: só vale com o Aplicar
  let vez = 0, posta = null;
  PE.ACOES.relSug = function(b){
    if(S.indo) return;
    const p = b.dataset.v.split('|'), s = p[0], q = p[1], a = PE.A(), n = esc(X.primeiro(a.nome)), x = PE.relatorio(a, PE.P).find(function(y){ return y.sig === s; }), minha = ++vez, tit = ['Sala da diretora', BOTAO[q] + (q === 'volta' ? ': ' : ' a ') + nome(s)];
    if(q === 'volta') tit[1] = 'Tirar ' + nome(s) + ' da manutenção';
    posta = null; PE.modal(tit, '<p class="pe-lead">Fazendo a conta do plano com esta mudança…</p>');
    S.local(function(){
      const aj = q === 'volta' ? { manutencao: {} } : { quanto: {} }; if(q === 'volta') aj.manutencao[s] = false; else aj.quanto[s] = 'um_pouco_' + q;
      const c = X.acerta(a, aj); return c ? { s: c, ef: X.efeitoDe(a, c) } : null;
    }).then(function(r){
      if(minha !== vez || !PE.$('#peModal .pe-lead')) return;
      if(!r) return PE.modal(tit, '<p class="pe-lead">' + X.semFolga(q === 'mais', nome(s), s, a) + '</p><div class="pe-acts"><button class="btn-ghost" data-acao="fecharModal">Fechar</button></div>');
      posta = r; const nota = q === 'mais' ? nome(s) + ' ganhou um pouco mais de tempo na semana, para você firmar a matéria.' : q === 'menos' ? 'Você vai muito bem em ' + nome(s) + ': ela cede um pouco de tempo para as matérias que mais precisam.' : nome(s) + ' volta ao estudo completo, com leitura e aulas, para você firmar a matéria.';
      PE.modal(tit, '<p class="pe-lead">' + n + ' acerta ' + x.pct + '% em ' + esc(nome(s)) + ' (' + x.n + ' respostas). Com a mudança:</p><ul class="pe-sug-ef pe-rel-ef">' + r.ef.map(function(l){ return '<li>' + l + '</li>'; }).join('') + '</ul>' +
        '<div class="pe-campo"><label for="relNota">Nota para ' + n + '</label><textarea class="pe-in" id="relNota" rows="3" maxlength="800">' + esc(nota) + '</textarea></div>' +
        '<div class="pe-acts"><button class="btn-primary" data-acao="relOk">Aplicar</button><button class="btn-ghost" data-acao="fecharModal">Cancelar</button></div>');
    }, function(e){ console.warn('[sala]', e && e.message); if(minha === vez) PE.toast('A conta não saiu. Tente de novo.'); });
  };
  PE.ACOES.relOk = function(){
    if(!posta || S.indo) return; const nota = PE.$('#relNota').value.trim(), r = posta;
    if(!nota){ PE.toast('Escreva a nota: é por ela que o aluno sabe o que mudou.'); PE.$('#relNota').focus(); return; }
    posta = null; PE.ACOES.fecharModal(); X.faz(r.s, nota, r.ef).then(function(ok){ PE.toast(ok ? 'Feito. O aluno recebe a nota.' : 'Não gravou: veja a conversa ao lado.'); });
  };

  // ════════ o peso do que cai ════════
  const LIMS = [[0, 'Sem peso'], [0.2, 'Até 20%'], [0.35, 'Até 35%'], [0.5, 'Até 50%']];
  const pc = function(f){ const p = Math.round((f - 1) * 100); return p ? (p > 0 ? '+' : '−') + Math.abs(p) + '%' : 'igual'; };
  function quadro(a, s){
    const us = PE.pesoUnidades(a, s), r = PE.ritmoMat(a, s), lim = PE.pesoCai(a, s), t0 = function(u){ return u.par * 60 / r.par; }, com = us.filter(function(u){ return u.it && u.it[0] > 0; });
    if(!a.falcon[s]) return '<p class="pe-mini">Sem a Falcon nesta matéria, o plano segue os capítulos no material da pessoa. O tempo de cada capítulo já sai do peso do tema na prova, e ela recebe o mesmo aviso de leitura atenta ou fluida.</p>';
    if(com.length < 2) return '<p class="pe-mini">As unidades desta matéria ainda não têm itens de prova ligados: o tempo de cada uma segue o tamanho dela.</p>';
    const at = us.filter(function(u){ return u.jeito === 'atenta'; }).length, fl = us.filter(function(u){ return u.jeito === 'fluida'; }).length, pv = us.some(function(u){ return u.prevista && u.it && u.it[0]; }), tot = us.reduce(function(t, u){ return t + t0(u); }, 0);
    return '<p class="pe-mini">' + us.length + ' unidades, ' + hm(Math.round(tot)) + ' de leitura no total, com ou sem o peso. ' + (lim ? at + ' em leitura atenta, ' + fl + ' em leitura fluida e ' + (us.length - at - fl) + ' no tempo normal.' : 'O peso está desligado: o tempo segue só o tamanho.') + '</p>' +
      '<div class="pe-tabwrap pe-peso-rola" tabindex="0" role="region" aria-label="Unidades de ' + esc(nome(s)) + '"><table class="pe-tab pe-peso-tab"><thead><tr><th>Unidade</th><th class="n" title="Itens em todas as provas, nas últimas 10 e nas últimas 5">Itens · últ. 10 · últ. 5</th><th class="n">Tempo</th><th>Leitura</th></tr></thead><tbody>' +
      us.map(function(u){ const tem = u.it && u.it[0] > 0, m0 = Math.round(t0(u)), m1 = Math.round(t0(u) * u.f);
        return '<tr><td>' + s + ' ' + esc(u.n) + ' · ' + esc(u.t) + '<span class="pe-mini">' + u.par + ' parágrafos' + (u.prevista ? ' · estimativa' : '') + '</span></td><td class="n">' + (tem ? u.it.join(' · ') : '<span class="pe-mute">sem itens</span>') + '</td>' +
          '<td class="n">' + (m0 !== m1 ? '<s>' + hm(m0) + '</s> <b>' + hm(m1) + '</b>' : hm(m0)) + '<span class="pe-mini">' + pc(u.f) + '</span></td><td><span class="pe-peso-j ' + (u.jeito || 'normal') + '">' + (u.jeito ? PE.JEITO[u.jeito].nome.replace('Leitura ', '') : 'normal') + '</span></td></tr>'; }).join('') + '</tbody></table></div>' +
      (pv ? '<p class="pe-mini" style="margin-top:.6rem">Estimativa: a unidade ainda não saiu, e os itens são os do tema dela no edital, divididos entre as unidades previstas.</p>' : '');
  }
  PE.pesoHtml = function(a){
    const ms = doPlano(a).filter(function(s){ return s !== 'LP' && !PE.emManutencao(a, s); }); if(!ms.length) return '';
    const lig = (a.pesoCai || {}).ligado !== false, s = ms.indexOf(ST.pesoMat) >= 0 ? ST.pesoMat : ms[0], lim = PE.pesoCai(a, s), par = S.indo ? ' disabled' : '', ef = ST.pesoNota && ST.pesoNota.id === ST.sala ? ST.pesoNota.t : '';
    let h = cab('O peso do que cai', 'só a equipe vê este quadro') + '<div class="sl-cartao pe-peso"><label class="toggle"><input type="checkbox" data-muda="pesoLiga"' + (lig ? ' checked' : '') + par + '><span class="toggle-track"><span class="toggle-thumb"></span></span><span>Dar mais tempo de leitura ao que mais cai</span></label>' +
      '<p class="pe-man-txt" style="margin-top:.8rem">A unidade que cai muito para o tamanho que tem ganha tempo, e a que cai pouco cede. O total da matéria não muda. ' + esc(X.primeiro(a.nome)) + ' não vê a conta: recebe o tempo pronto e o aviso de <b>leitura atenta</b> ou <b>leitura fluida</b>.</p>' + (ef ? '<p class="pe-efeito">' + ef + '</p>' : '');
    if(!lig) return h + '</div>';
    h += '<div class="pe-ops pe-peso-mats" role="group" aria-label="Matéria">' + ms.map(function(x){ return '<button class="pe-op' + (x === s ? ' on' : '') + '" data-acao="pesoMat" data-v="' + x + '" aria-pressed="' + (x === s) + '">' + sig(x) + ' ' + esc(nome(x)) + '</button>'; }).join('') + '</div>';
    if(a.falcon[s]) h += '<div class="pe-peso-lim"><span class="pe-rot">Quanto o tempo de uma unidade pode mudar</span><div class="seg">' + LIMS.map(function(l){ return '<button type="button" class="seg-btn' + (Math.abs(lim - l[0]) < 0.001 ? ' is-active' : '') + '" data-acao="pesoLim" data-v="' + s + '|' + l[0] + '"' + par + '>' + l[1] + '</button>'; }).join('') + '</div></div>';
    return h + quadro(a, s) + '</div>';
  };
  // trocar de matéria só redesenha: não refaz o plano
  PE.ACOES.pesoMat = function(b){ ST.pesoMat = b.dataset.v; const y = window.scrollY; PE.render(); window.scrollTo(0, y); const x = PE.$('[data-acao="pesoMat"][data-v="' + ST.pesoMat + '"]'); if(x) x.focus({ preventScroll: true }); };
  function muda(novo, nota, dito){
    if(S.indo) return; const a = PE.A(), f0 = PE.P.fim, y = window.scrollY; a.pesoCai = novo; PE.recalcular(null, true);
    const ef = '<b>' + esc(dito) + '</b> Fim do plano: ' + (f0 !== PE.P.fim ? PE.dataCurta(f0) + ' → ' + PE.dataCurta(PE.P.fim) + '.' : PE.dataCurta(f0) + ', sem mudança.'); ST.pesoNota = null;
    PE.gravaSala({ pesoCai: novo, nota: nota }).then(function(ok){ if(ok){ ST.pesoNota = { id: ST.sala, t: ef }; PE.render(); PE.toast(dito + ' O aluno recebe uma nota.'); } window.scrollTo(0, y); });
    window.scrollTo(0, y);
  }
  const agora = function(a){ const x = a.pesoCai || {}; return { ligado: x.ligado !== false, lim: Object.assign({}, x.lim) }; };
  PE.ACOES.pesoLiga = function(b){ const x = agora(PE.A()); x.ligado = !!b.checked; muda(x, 'O tempo de leitura das unidades foi refeito. As datas do seu plano já estão em dia.', x.ligado ? 'Peso ligado.' : 'Peso desligado: o tempo segue só o tamanho das unidades.'); };
  PE.ACOES.pesoLim = function(b){
    const p = b.dataset.v.split('|'), v = +p[1], a = PE.A(), x = agora(a); if(Math.abs(PE.pesoCai(a, p[0]) - v) < 0.001) return;
    if(v === PE.PESO_LIM) delete x.lim[p[0]]; else x.lim[p[0]] = v;
    muda(x, 'O tempo de leitura das unidades de ' + nome(p[0]) + ' foi refeito. As datas do seu plano já estão em dia.', nome(p[0]) + ': ' + (v ? 'até ' + Math.round(v * 100) + '% para mais ou para menos.' : 'sem peso, o tempo segue só o tamanho.'));
  };
})();
