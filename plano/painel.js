/* Falcon · Plano de estudos · o painel da equipe (12/12/2026, etapa 4). Só no painel (admin.html › Plano de estudos › O que a
   equipe define): as 12 abas da maquete aprovada, o Guia dos Aprovados (etapa 6) e os Livros por módulo (etapa 7). Vem depois de sala.js, que dá a conta do prazo (PE.planoHtml, PE.AJUSTES).
   Cada mudança vale na tela na hora e vai para o banco (D.ctx.painel: conteudo.plano_config, plano_previstas,
   plano_estrutura_edital, plano_etiquetas); o plano de cada aluno se refaz quando ele abrir a Falcon. O "Efeito em" usa o
   plano de uma pessoa de verdade, só para ver. A aba Edital é a chave real: ela só vai para os alunos no botão Publicar. */
(function(){
  'use strict';
  const PE = window.PlanoPE, D = window.PlanoDados, B = D.ctx.painel, S = D.ctx.sala, esc = PE.esc, ST = PE.ST, hm = PE.hm, dec = PE.dec;
  const clona = function(x){ return x == null ? x : JSON.parse(JSON.stringify(x)); };
  const primeiro = function(n){ return String(n || '').trim().split(/\s+/)[0]; };
  const alunos = function(n){ return n + (n === 1 ? ' aluno' : ' alunos'); };
  const ADM = {};
  PE.TELAS.painel = function(el){
    const ab = ADM[ST.adm] ? ST.adm : 'unidades';
    // o que está sendo digitado e ainda não foi confirmado não se perde quando a tela se redesenha (fica)
    el.oninput = function(ev){ ev.target._digitando = true; }; el.onchange = function(ev){ ev.target._digitando = false; };
    el.innerHTML = '<div class="pe-page pe-painel">' + (B.ultimo && B.ultimo.aba === ab ? '<p class="pe-mini pe-desfaz" role="status">Última mudança: ' + esc(B.ultimo.msg) + ' <a class="pe-link" role="button" tabindex="0" data-acao="admDesfaz">desfazer</a></p>' : '') + ADM[ab]() + '</div>';
  };
  ST.admMat = B.mat || ST.admMat || 'HB';             // a matéria aberta continua a mesma quando a tela se refaz depois de salvar
  const matSeg = function(){ return '<div class="seg" style="margin-bottom:1rem;flex-wrap:wrap">' + PE.MATS.map(function(s){ return '<button class="seg-btn' + (ST.admMat === s ? ' is-active' : '') + '" data-acao="admMat" data-v="' + s + '">' + s + '</button>'; }).join('') + '</div>'; };
  PE.ACOES.admMat = function(b){ B.mat = ST.admMat = b.dataset.v; PE.render(); };
  // a mudança aparece na hora; se o banco não aceitar, a tela volta ao que está gravado
  // redesenhar não tira a pessoa do lugar: volta a altura da página e o campo em que ela estava
  const fica = function(f){
    const y = window.scrollY, at = document.activeElement, d = at && at.closest && at.closest('#peTela') ? at : null, m = d && d.dataset.muda, v = d && d.dataset.v, txt = d && d.value;
    f(); window.scrollTo(0, y);
    const n = d && !d.isConnected && (d.id ? PE.$('#' + d.id) : m ? PE.$$('[data-muda="' + m + '"]').find(function(x){ return x.dataset.v === v; }) : null);
    if(n){ if(d._digitando){ n.value = txt; n._digitando = true; } n.focus({ preventScroll: true }); }
  };
  function mudou(msg, chave, valor){
    fica(function(){ PE.limpaCache(); PE.recalcular(null, true); PE.render(); });
    if(chave) salva(chave, valor, msg); else if(msg) PE.toast(msg);
  }
  function salva(chave, valor, msg){
    const antes = clona(B.cfg[chave] === undefined ? null : B.cfg[chave]);      // null = ainda não havia linha no banco
    return B.salva(chave, clona(valor)).then(function(){ B.ultimo = { aba: ST.adm, chave: chave, antes: antes, msg: msg }; fica(PE.render); PE.toast(msg); return true; }, falhou);
  }
  function falhou(e){
    console.warn('[painel do plano]', e && e.message);
    PE.toast(e && e.velho ? 'Outra pessoa da equipe mudou isto agora há pouco. Trouxe o que está valendo: confira e faça a mudança de novo.' : 'Não salvou: ' + (e && e.code === '42501' ? 'a sua conta não muda isto.' : 'confira a internet e tente de novo.') + ' Voltei ao que está valendo.');
    return B.refaz().then(function(){ return false; });
  }
  PE.ACOES.admDesfaz = function(){
    const u = B.ultimo; if(!u) return; B.ultimo = null;
    B.salva(u.chave, u.antes).then(function(){ return B.refaz(); }).then(function(){ window.PlanoPE.toast('Desfeito: voltou ao que era antes.'); }, falhou);
  };
  // o que é da chave "equacao" e da chave "ritmo_do_plano", inteiro, como o banco guarda
  const equacao = function(m){ return Object.assign({}, B.cfg.equacao || D.EQUACAO, m); }, ritmo = function(m){ return Object.assign({}, B.cfg.ritmo_do_plano || D.RITMO_PLANO, m); };

  // ── "Efeito em": o plano de uma pessoa que já pediu, escolhida aqui. Só para ver: nada muda no plano dela ──
  const pessoas = function(){ return (S.lista || []).slice().sort(function(x, y){ return x.nome.localeCompare(y.nome, 'pt'); }); };
  const temPessoa = function(){ return !!(B.quem && B.aberto === B.quem); };
  // semPessoa: o que aparece enquanto ninguém foi escolhido (no guia, a turma; nas outras abas, o convite para escolher)
  function efeito(txt, corpo, titulo, semPessoa){
    const L = pessoas(), E = PE.EXEMPLOS.lista, opc = function(p){ return '<option value="' + p.id + '"' + (p.id === B.quem ? ' selected' : '') + '>' + esc(p.nome) + '</option>'; };
    const n = temPessoa() && primeiro(PE.A().nome), tit = titulo || ['Efeito num plano', 'Efeito em %'];
    let h = PE.sec(n ? tit[1].replace('%', n) : tit[0], n ? txt : '');
    h += '<div class="pe-campo pe-quem"><label for="admQuem">Ver no plano de</label><select class="pe-in" id="admQuem" data-muda="admQuem"><option value="">escolha uma pessoa</option>' + (L.length ? '<optgroup label="Alunos">' + L.map(opc).join('') + '</optgroup>' : '') + '<optgroup label="Exemplos (pessoas inventadas)">' + E.map(opc).join('') + '</optgroup></select></div>';
    return h + (temPessoa() ? corpo() : B.quem ? '<p class="pe-mini">Abrindo o plano…</p>' : semPessoa ? semPessoa() : '<div class="ini-card"><p class="pe-mini" style="margin:0">Escolha um aluno, ou uma pessoa de exemplo, para ver o que a regra faz no plano.</p></div>');
  }
  PE.ACOES.admQuem = function(b){
    const id = b.value || null; B.quem = id; B.aberto = null; fica(PE.render); if(!id) return;
    S.abrir(id).then(function(r){ if(B.quem !== id) return; S.conta = r.conta; const ed = PE.ADM.edital; PE.abre(r); PE.ADM.edital = ed; B.aberto = id; fica(PE.render); },
      function(e){ console.warn('[painel do plano]', e && e.message); if(B.quem === id){ B.quem = null; fica(PE.render); PE.toast('Não consegui abrir o plano desta pessoa.'); } });
  };

  ADM.unidades = function(){
    const s = ST.admMat, mapa = D.UNID_MACRO[s] || {};
    const lista = (D.UNIDADES[s] || []).concat(PE.ADM.previstas.filter(function(p){ return p.sig === s; }).map(function(p){ return Object.assign({ prevista: true }, p); }));
    return '<p class="pe-lead">Pétrea: entra no plano de todo aluno, no lugar dela. Extra: entra também, mas o aluno pode mudar de lugar ou tirar. <b>O aluno nunca vê a etiqueta</b>; a numeração e a vitrine das unidades não mudam.</p>' + matSeg() +
      '<div class="pe-tabwrap"><table class="pe-tab"><thead><tr><th>Unidade</th><th>Título</th><th>Tema do edital</th><th>Situação</th><th>Etiqueta</th></tr></thead><tbody>' +
      lista.map(function(u){
        const k = PE.chaveUn(s, u.n), m = PE.macroDe(u.macro || mapa[u.n]);
        return '<tr><td class="pe-num">' + s + ' ' + esc(u.n) + '</td><td>' + esc(u.t) + '</td><td class="dim">' + (m ? m.c + ' ' + esc(m.t) : '—') + '</td><td>' + (u.prevista ? '<span class="pe-tag ex">prevista</span>' : u.pub ? '<span class="pe-tag ok">publicada</span>' : '<span class="pe-tag">não publicada</span>') + '</td>' +
          '<td>' + (u.prevista ? '<span class="pe-mute" title="A etiqueta se escolhe quando a unidade de verdade entrar na plataforma">pétrea</span>' : '<select class="pe-in" style="width:auto;padding:.3rem 1.8rem .3rem .5rem;font-size:.74rem" aria-label="Etiqueta de ' + s + ' ' + esc(u.n) + '" data-muda="admTag" data-v="' + k + '"><option value="petrea">pétrea</option><option value="extra"' + (PE.ehExtra(s, u.n) ? ' selected' : '') + '>extra</option></select>') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  };
  PE.ACOES.admTag = function(b){
    if(b.value === 'extra') PE.ADM.tags[b.dataset.v] = 'extra'; else delete PE.ADM.tags[b.dataset.v];
    const ids = Object.keys(PE.ADM.tags).filter(function(k){ return PE.ADM.tags[k] === 'extra'; }).map(function(k){ return D.UN_ID[k.replace(':', ' ')]; }).filter(Boolean).sort(function(x, y){ return x - y; });
    // a unidade marcada que ainda não tem texto não está no catálogo: continua na lista
    const doCat = {}; Object.keys(D.UN_ID).forEach(function(k){ doCat[D.UN_ID[k]] = 1; });
    (B.cfg.unidades_extra || []).forEach(function(id){ if(!doCat[id]) ids.push(id); });
    mudou('Etiqueta salva. Os planos se refazem sozinhos.', 'unidades_extra', ids);
  };
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const quandoTxt = function(q){ const m = String(q || '').match(/^(\d{4})-(\d{2})/); return m ? MES[+m[2] - 1] + '/' + m[1] : ''; };
  const idPrev = function(p){ const m = String(p.id).match(/^pv-(\d+)$/); return m ? +m[1] : null; };   // pv-u123 = unidade que já existe na plataforma, sem texto

  // ── as próximas unidades: a ementa de cada matéria, no lugar e no tamanho previstos ──
  const linhaEmenta = function(id){ return (B.ementa || []).find(function(x){ return x.id === +id; }); };
  const capsMat = function(s){ return [].concat.apply([], (D.ESTRUTURA[s] || []).map(function(m){ return m.caps.filter(function(c){ return c.id > 0; }).map(function(c){ return { id: c.id, t: c.t, mod: m.mod, mid: m.id, ed: c.ed }; }); })); };
  const capTit = function(s, id){ const c = capsMat(s).find(function(x){ return x.id === id; }); return c ? c.t : ''; };
  // as unidades que já têm texto e que a ementa não reconheceu: nem o título nem o número batem com uma linha dela
  const semLugar = function(s){ return (B.ementa || []).some(function(x){ return x.subject_id === D.SIG_ID[s]; }) ? (D.UNIDADES[s] || []).filter(function(u){ return !u.pv; }) : []; };
  ADM.previstas = function(){
    const s = ST.admMat, L = PE.ADM.previstas.filter(function(p){ return p.sig === s; }), med = D.MEDIDA[s] || {}, tot = L.reduce(function(t, p){ return t + (p.par || 0); }, 0);
    const novas = semLugar(s), vagas = (B.ementa || []).filter(function(x){ return x.subject_id === D.SIG_ID[s] && !x.unit_id; });
    let h = chaveHM() + '<p class="pe-lead" style="margin-top:1.4rem">Unidades que ainda vão sair. Entram nos planos no capítulo delas e com o tamanho previsto. Quando a unidade de verdade ganha texto ou aula na plataforma, com o mesmo título ou o mesmo número, ela toma o lugar: os parágrafos, as aulas e as questões reais valem no plano, e as datas se ajustam.</p>' + matSeg();
    if(novas.length) h += '<div class="pe-aviso" style="margin-bottom:1rem"><div><b>' + (novas.length === 1 ? 'Saiu uma unidade que a ementa não reconheceu.' : 'Saíram ' + novas.length + ' unidades que a ementa não reconheceu.') + '</b> Elas já estão nos planos. Diga qual prevista cada uma substitui, para a prevista não contar em dobro.<ul class="pe-lista">' +
      novas.map(function(u){ const id = D.UN_ID[PE.chaveAula(s, u.n)]; return '<li style="flex-wrap:wrap;align-items:center"><span class="sg">' + s + ' ' + esc(u.n) + '</span><span class="pe-grow">' + esc(u.t) + '</span><select class="pe-in" style="width:auto;max-width:340px" aria-label="Qual prevista a unidade ' + s + ' ' + esc(u.n) + ' substitui" data-muda="admLiga" data-v="' + id + '"><option value="">escolha a prevista</option>' +
        vagas.map(function(x){ return '<option value="' + x.id + '">' + esc((x.numero ? x.numero + ' ' : '') + x.titulo) + '</option>'; }).join('') + '<option value="mais">nenhuma: é uma unidade a mais</option></select></li>'; }).join('') + '</ul></div></div>';
    h += L.length ? '<p class="pe-mini" style="margin:0 0 .7rem">' + esc(PE.NOME[s]) + ': ' + L.length + (L.length === 1 ? ' unidade prevista, ' : ' unidades previstas, ') + tot + ' parágrafos no plano.' + (s === 'HM' ? '' : ' O § conta só os parágrafos numerados; nas unidades prontas da matéria, cada 100 § dão ' + Math.round((med.fator || 1) * 100) + ' parágrafos de leitura, e é essa conta que vale aqui.' + (med.it ? ' Sem número cadastrado, valem ' + med.it + ' itens (a mediana das prontas).' : '') + (med.aulas ? ' As aulas contam ' + Math.round(med.aulas) + ' min por unidade, a mediana das que já saíram.' : ' As aulas entram quando a maioria das unidades publicadas tiver as delas, ou quando você puser os minutos aqui.')) + '</p>' +
      '<div class="pe-tabwrap"><table class="pe-tab"><thead><tr><th>Nº</th><th>Título</th><th>Capítulo</th><th>Tema</th><th class="n">§ previstos</th><th class="n">Parágrafos no plano</th><th class="n">Itens</th><th class="n">Aulas</th><th>Previsão</th><th></th></tr></thead><tbody>' +
      L.map(function(p){ const m = PE.macroDe(p.macro), id = idPrev(p), e = id && linhaEmenta(id); return '<tr><td class="pe-num">' + esc(p.n) + (e && !e.numero_certo ? '<span class="pe-mute" title="Número provisório: a unidade pode sair com outro">*</span>' : '') + '</td><td>' + esc(p.t) + (id ? '' : ' <span class="pe-tag">unidade sem texto</span>') + '</td><td class="dim">' + esc(capTit(s, p.cap) || p.era || p.mod || '—') + '</td><td class="dim"' + (m ? ' title="' + esc(m.t) + '"' : '') + '>' + (m ? m.c : '—') + '</td><td class="n">' + ((e && e.paragrafos) || '—') + '</td><td class="n">' + (p.parFixo || (!p.hmEmenta && p.par) || '<span class="pe-mute" title="Sem número cadastrado: vale a chave do alto">pela chave</span>') + '</td><td class="n">' + (p.it || '—') + '</td><td class="n">' + (p.aulasMin ? Math.round(p.aulasMin) + ' min' : '—') + '</td><td>' + esc(quandoTxt(p.quando) || '—') + '</td><td class="pe-adm-estr-b">' + (id ? '<a class="pe-link" role="button" tabindex="0" data-acao="editaPrev" data-v="' + id + '">editar</a> <a class="pe-link" role="button" tabindex="0" data-acao="tiraPrev" data-v="' + id + '">tirar</a>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      (L.some(function(p){ const e = linhaEmenta(idPrev(p)); return e && !e.numero_certo; }) ? '<p class="pe-mini" style="margin-top:.5rem">* número provisório: a unidade pode sair com outro, e o plano a reconhece pelo título.</p>' : '') : '<div class="ini-card"><p class="pe-mini" style="margin:0">Nenhuma prevista cadastrada em ' + esc(PE.NOME[s]) + '.</p></div>';
    return h + '<div class="pe-acts" style="margin-top:1rem"><button class="btn-ghost" data-acao="editaPrev" data-v="">Cadastrar uma prevista</button></div>';
  };
  // a ficha de uma prevista (id vazio = nova)
  PE.ACOES.editaPrev = function(b){
    const s = ST.admMat, e = b.dataset.v ? linhaEmenta(b.dataset.v) : null; if(b.dataset.v && !e) return;
    const med = D.MEDIDA[s] || {}, mods = D.ESTRUTURA[s] || [], onde = e ? (e.capitulo_id ? 'c' + e.capitulo_id : e.module_id ? 'm' + e.module_id : '') : '';
    const ns = (D.UNIDADES[s] || []).concat(PE.ADM.previstas.filter(function(p){ return p.sig === s; })).map(function(u){ return parseInt(u.n, 10) || 0; });
    const cp = function(id, rot, tipo, v, dica, mais){ return '<div class="pe-campo"><label for="' + id + '">' + rot + '</label><input class="pe-in" id="' + id + '" type="' + tipo + '" value="' + esc(v == null ? '' : String(v)) + '"' + (mais || '') + '>' + (dica ? '<p class="pe-mini" style="margin:.3rem 0 0">' + dica + '</p>' : '') + '</div>'; };
    PE.modal(['Próximas unidades · ' + PE.NOME[s], e ? 'Editar a prevista' : 'Cadastrar uma prevista'],
      cp('pvTit', 'Título', 'text', e && e.titulo, '', ' maxlength="240"') +
      '<div class="pe-campo"><label for="pvOnde">Onde entra</label><select class="pe-in" id="pvOnde">' + mods.map(function(m){ return '<optgroup label="' + esc(m.mod) + '">' + m.caps.filter(function(c){ return c.id > 0; }).map(function(c){ return '<option value="c' + c.id + '"' + (onde === 'c' + c.id ? ' selected' : '') + '>' + esc(c.t) + '</option>'; }).join('') + '<option value="m' + m.id + '"' + (onde === 'm' + m.id ? ' selected' : '') + '>no fim do módulo, sem capítulo</option></optgroup>'; }).join('') + '</select></div>' +
      '<div class="pe-campo"><label for="pvTema">Tema do edital</label><select class="pe-in" id="pvTema">' + (s === 'HM' ? '<option value="">pela era (o módulo)</option>' : '') + PE.MAC[s].map(function(m){ return '<option value="' + m.c + '"' + (e && e.tema === m.c ? ' selected' : '') + '>' + m.c + ' ' + esc(m.t) + '</option>'; }).join('') + '</select></div>' +
      '<div class="pe-tres">' + cp('pvNum', 'Número', 'text', e ? e.numero : String(Math.max.apply(null, ns.concat([0])) + 1).padStart(2, '0'), '', ' maxlength="4" inputmode="numeric"') +
      cp('pvPar', '§ previstos', 'number', e && e.paragrafos, 'Vazio: ' + (med.par || 60) + ' parágrafos, a mediana das prontas.', ' min="1" max="1000"') + cp('pvIt', 'Itens de prova', 'number', e && e.itens, med.it ? 'Vazio: ' + med.it + ', a mediana.' : '', ' min="0" max="1000"') +
      cp('pvAulas', 'Aulas (minutos)', 'number', e && e.aulas_min, med.aulas ? 'Vazio: ' + Math.round(med.aulas) + ' min, a mediana.' : 'Vazio: sem aulas.', ' min="0" max="5000"') + cp('pvQuando', 'Previsão (mês)', 'month', e && e.quando ? String(e.quando).slice(0, 7) : '') + '</div>' +
      '<label class="pe-caixa"><input type="checkbox" id="pvCerto"' + (!e || e.numero_certo ? ' checked' : '') + '><span>A unidade vai sair com este número</span></label>' +
      '<div class="pe-acts"><button class="btn-primary" data-acao="salvaPrev" data-v="' + (e ? e.id : '') + '">' + (e ? 'Salvar' : 'Cadastrar') + '</button><button class="btn-ghost" data-acao="fecharModal">Cancelar</button></div>', true);
  };
  PE.ACOES.salvaPrev = function(b){
    const s = ST.admMat, id = +b.dataset.v || null, t = PE.$('#pvTit').value.trim(), v = PE.$('#pvOnde').value, q = PE.$('#pvQuando').value; if(!t){ PE.toast('Ponha o título.'); PE.$('#pvTit').focus(); return; }
    const lim = function(c, min, max){ const x = PE.$(c).value, n = Math.round(+x); return x !== '' && isFinite(n) ? Math.max(min, Math.min(max, n)) : null; }, cap = v[0] === 'c' ? capsMat(s).find(function(c){ return c.id === +v.slice(1); }) : null, num = PE.$('#pvNum').value.replace(/\D/g, '').slice(0, 4);
    const m = { titulo: t, numero: num ? num.padStart(2, '0') : null, capitulo_id: cap ? cap.id : null, module_id: cap ? cap.mid : +v.slice(1) || null, tema: PE.$('#pvTema').value || null, paragrafos: lim('#pvPar', 1, 1000), itens: lim('#pvIt', 0, 1000), aulas_min: lim('#pvAulas', 0, 5000), quando: /^\d{4}-\d{2}$/.test(q) ? q + '-01' : null, numero_certo: PE.$('#pvCerto').checked };
    if(!id || !linhaEmenta(id) || linhaEmenta(id).numero !== m.numero) m.ordem = +num || 0;
    if(!id) Object.assign(m, { subject_id: D.SIG_ID[s], origem: 'painel' });
    b.disabled = true;
    (id ? B.mudaPrevista(id, m) : B.poePrevista(m)).then(function(){ PE.ACOES.fecharModal(); return B.refaz(); }).then(function(){ window.PlanoPE.toast(id ? 'Prevista salva. Os planos se refazem.' : 'Prevista cadastrada: já entra nos planos de quem tem ' + PE.NOME[s] + '.'); }, function(e){ PE.ACOES.fecharModal(); if(e && e.code === '23505'){ PE.toast('Já existe uma linha com este número e este título.'); return; } falhou(e); });
  };
  PE.ACOES.admLiga = function(b){
    const s = ST.admMat, un = +b.dataset.v, v = b.value, u = (D.UNIDADES[s] || []).find(function(x){ return D.UN_ID[PE.chaveAula(s, x.n)] === un; }); if(!v || !u) return;
    const m = (D.ESTRUTURA[s] || []).find(function(x){ return x.mod === u.mod; }); b.disabled = true;
    (v === 'mais' ? B.poePrevista({ subject_id: D.SIG_ID[s], module_id: m ? m.id : null, capitulo_id: u.cap, numero: u.n, titulo: u.t.slice(0, 240), ordem: parseInt(u.n, 10) || 0, unit_id: un, origem: 'painel' }) : B.mudaPrevista(+v, { unit_id: un }))
      .then(function(){ return B.refaz(); }).then(function(){ window.PlanoPE.toast(v === 'mais' ? 'Certo: ' + s + ' ' + u.n + ' conta como uma unidade a mais.' : 'Ligada. A prevista saiu dos planos, e a unidade ficou no lugar dela.'); }, falhou);
  };
  PE.ACOES.tiraPrev = function(b){
    const p = PE.ADM.previstas.find(function(x){ return idPrev(x) === +b.dataset.v; }); if(!p) return;
    PE.modal(['Próximas unidades', 'Tirar a prevista'], '<p class="pe-lead">"' + esc(p.t) + '" (' + p.sig + ' ' + esc(p.n) + ') sai da lista e de todos os planos. Para voltar atrás, é preciso cadastrar de novo.</p><div class="pe-acts"><button class="btn-primary" data-acao="tiraPrevOk" data-v="' + b.dataset.v + '">Tirar</button><button class="btn-ghost" data-acao="fecharModal">Cancelar</button></div>');
  };
  PE.ACOES.tiraPrevOk = function(b){ b.disabled = true; B.tiraPrevista(+b.dataset.v).then(function(){ PE.ACOES.fecharModal(); return B.refaz(); }).then(function(){ window.PlanoPE.toast('Prevista tirada.'); }, function(e){ PE.ACOES.fecharModal(); falhou(e); }); };

  ADM.tamanho = function(){
    const s = ST.admMat, x = PE.analise(s, null);
    return '<p class="pe-lead">Marque "completo" quando as unidades da Falcon já cobrem o tema inteiro: o tamanho passa a ser o das unidades. Nos outros, o tamanho é estimado pelos itens de prova e pelo edital, e o que falta vira o bloco "Completar". A âncora de tudo é História do Brasil: os temas completos dela (' + Math.round(PE.ancora().parComp) + ' parágrafos) valem ' + dec(PE.ancora().pComp * 100) + '% do peso da matéria, o que dá ' + PE.ancora().par + ' parágrafos para HB inteira.</p>' + matSeg() +
      '<div class="pe-tabwrap"><table class="pe-tab"><thead><tr><th>Tema</th><th>Completo</th><th class="n">Unidades</th><th class="n">Parágrafos das unidades</th><th class="n">Estimativa</th><th class="n">Usado</th></tr></thead><tbody>' +
      x.macros.map(function(m){ const v = x.vol[m.c]; return '<tr><td><span class="pe-sig" style="--c:var(--text-mute)">' + m.c + '</span> ' + esc(m.t) + '</td><td><input type="checkbox" aria-label="Tema completo" data-muda="admComp" data-v="' + m.c + '"' + (PE.ADM.completos[m.c] ? ' checked' : '') + (v.n ? '' : ' disabled') + '></td><td class="n">' + (v.n || '—') + (v.previstas ? ' <span class="pe-mini">(' + v.previstas + ' prev.)</span>' : '') + '</td><td class="n">' + (v.un || '—') + '</td><td class="n">' + v.est + '</td><td class="n">' + v.par + '</td></tr>'; }).join('') + '</tbody></table></div>';
  };
  PE.ACOES.admComp = function(b){
    if(b.checked) PE.ADM.completos[b.dataset.v] = true; else delete PE.ADM.completos[b.dataset.v];
    mudou('Tamanho atualizado nos planos.', 'equacao', equacao({ temas_completos: Object.keys(PE.ADM.completos).sort(function(x, y){ return x.localeCompare(y, 'pt', { numeric: true }); }) }));
  };

  ADM.cursos = function(){
    const uso = {}, livres = {};
    (S.lista || []).forEach(function(p){ ((p.r || {}).cursos || []).forEach(function(c){ if(c.ref) uso[c.ref] = (uso[c.ref] || 0) + 1; else if(c.livre) livres[c.livre] = (livres[c.livre] || 0) + 1; }); });
    const g = {}; PE.ADM.cursos.forEach(function(c, i){ (g[c.empresa] = g[c.empresa] || []).push(i); });
    const parc = function(n){ return g[n].some(function(i){ return PE.ADM.cursos[i].parceiro; }); };
    const emps = Object.keys(g).sort(function(x, y){ return (parc(y) - parc(x)) || x.localeCompare(y, 'pt'); });
    const TIPO = { combo: 'Combo', materia: 'Matéria', plataforma: 'Plataforma (sem aulas)' };
    const cel = 'padding:.35rem .5rem';
    let h = '<p class="pe-lead">A lista que aparece no formulário, por empresa, levantada nos sites das próprias empresas e dos professores em 11/12/2026. O aluno marca a empresa (o combo principal) ou só as matérias que tem. <b>Parceiro</b> vale para a empresa inteira: ela sobe para o topo da lista do aluno, com o selo. Não há link para o site de ninguém; o link que aparece no plano é o atalho que o próprio aluno cola. "A confirmar": a equipe confere antes do lançamento e clica na etiqueta. A coluna "alunos" vira a estatística da concorrência.</p>';
    h += emps.map(function(n){
      const L = g[n], p = parc(n);
      return '<div class="ini-card pe-adm-emp"><div class="ini-card-h"><span>' + esc(n) + ' <span class="pe-mini">· ' + L.length + (L.length === 1 ? ' curso' : ' cursos') + '</span></span>' +
        '<label class="pe-caixa" style="margin-left:auto"><input type="checkbox" data-muda="admParceiro" data-v="' + esc(n) + '"' + (p ? ' checked' : '') + '><span>Parceiro</span></label></div>' +
        '<div class="pe-tabwrap"><table class="pe-tab"><thead><tr><th>Tipo</th><th>Curso</th><th>Professores</th><th>Matérias</th><th>Principal</th><th class="n">Alunos</th><th></th></tr></thead><tbody>' +
        L.map(function(i){
          const c = PE.ADM.cursos[i];
          return '<tr><td><select class="pe-in" style="width:auto;' + cel + ';font-size:.74rem" data-muda="admCurso" data-v="' + i + '|tipo">' + Object.keys(TIPO).map(function(t){ return '<option value="' + t + '"' + (c.tipo === t ? ' selected' : '') + '>' + TIPO[t] + '</option>'; }).join('') + '</select></td>' +
            '<td><input class="pe-in" style="' + cel + '" value="' + esc(c.curso) + '" aria-label="Nome do curso" maxlength="120" data-muda="admCurso" data-v="' + i + '|curso">' + (c.nota ? '<span class="pe-mini" style="display:block;margin-top:.2rem">' + esc(c.nota) + '</span>' : '') + '</td>' +
            '<td class="dim" style="max-width:220px;font-size:.72rem">' + esc(c.prof || '') + '</td><td><input class="pe-in" style="' + cel + ';width:150px" value="' + esc(c.mats.join(' ')) + '" aria-label="Matérias" data-muda="admCurso" data-v="' + i + '|mats"></td>' +
            '<td>' + (c.tipo === 'materia' ? '' : '<input type="checkbox" data-muda="admPrincipal" data-v="' + i + '"' + (c.principal ? ' checked' : '') + ' aria-label="Combo principal da empresa">') + (c.ok === false ? ' <button class="pe-tag at pe-tag-b" data-acao="admOkCurso" data-v="' + i + '" title="Já conferi este curso">a confirmar</button>' : '') + '</td>' +
            '<td class="n">' + (uso[c.id] || 0) + '</td><td><a class="pe-link" role="button" tabindex="0" data-acao="admTiraCurso" data-v="' + i + '">tirar</a></td></tr>';
        }).join('') + '</tbody></table></div><div class="pe-acts" style="margin-top:.6rem"><button class="btn-ghost pe-sm" data-acao="admPoeCurso" data-v="' + esc(n) + '">Pôr um curso em ' + esc(n) + '</button></div></div>';
    }).join('');
    h += '<div class="ini-card" style="margin-top:1rem"><div class="ini-card-h">Empresa nova</div><div class="pe-duas"><input class="pe-in" id="admEmpNova" aria-label="Nome da empresa" placeholder="Nome da empresa ou do professor"><button class="btn-secondary btn-sm" data-acao="admPoeCurso">Pôr a empresa</button></div></div>';
    if(Object.keys(livres).length) h += '<div class="ini-card" style="margin-top:1.2rem"><div class="ini-card-h">Escritos pelos alunos, fora da lista<span class="ini-hint">a equipe decide se entra</span></div><ul class="pe-lista">' + Object.keys(livres).map(function(n){ return '<li><span class="pe-grow">' + esc(n) + '</span><span class="m">' + alunos(livres[n]) + '</span></li>'; }).join('') + '</ul></div>';
    return h;
  };
  const cursos = function(msg){ mudou(msg, 'cursos', PE.ADM.cursos); };
  PE.ACOES.admCurso = function(b){
    const p = b.dataset.v.split('|'), c = PE.ADM.cursos[+p[0]]; if(!c) return;
    if(p[1] === 'mats'){
      const l = b.value.toUpperCase().split(/[\s,;]+/).filter(Boolean), fora = l.filter(function(s){ return !D.SIG_ID[s]; });
      if(fora.length || (!l.length && c.tipo !== 'plataforma')){ PE.toast(fora.length ? 'Não conheço ' + fora.join(', ') + '. Use as siglas: ' + Object.keys(D.SIG_ID).join(', ') + '.' : 'Ponha ao menos uma matéria.'); fica(PE.render); return; }
      c.mats = l;
    } else { const v = b.value.trim(); if(!v){ PE.toast('O nome não pode ficar vazio.'); fica(PE.render); return; } c[p[1]] = v; }
    cursos('Curso salvo.');
  };
  // parceiro é da empresa: marca ou desmarca todas as linhas dela
  PE.ACOES.admParceiro = function(b){ PE.ADM.cursos.forEach(function(c){ if(c.empresa === b.dataset.v) c.parceiro = b.checked; }); cursos(b.checked ? b.dataset.v + ' agora aparece no topo da lista do aluno, com o selo Parceiro.' : b.dataset.v + ' volta para a ordem alfabética.'); };
  // um combo principal por empresa: é o que a caixa da empresa marca no formulário
  PE.ACOES.admPrincipal = function(b){ const c = PE.ADM.cursos[+b.dataset.v]; PE.ADM.cursos.forEach(function(x){ if(x.empresa === c.empresa) x.principal = false; }); c.principal = b.checked; cursos('Combo principal salvo.'); };
  PE.ACOES.admOkCurso = function(b){ PE.ADM.cursos[+b.dataset.v].ok = true; cursos('Curso conferido.'); };
  PE.ACOES.admTiraCurso = function(b){ const c = PE.ADM.cursos.splice(+b.dataset.v, 1)[0]; cursos('"' + c.curso + '", de ' + c.empresa + ', saiu da lista.'); };
  PE.ACOES.admPoeCurso = function(b){
    const n = String(b.dataset.v || (PE.$('#admEmpNova') || {}).value || '').trim(); if(!n){ PE.toast('Escreva o nome da empresa.'); return; }
    const irm = PE.ADM.cursos.find(function(x){ return x.empresa.toLowerCase() === n.toLowerCase(); });
    PE.ADM.cursos.push({ id: 'c' + Date.now(), empresa: irm ? irm.empresa : n, quem: irm ? irm.quem : 'empresa', parceiro: irm ? !!irm.parceiro : false, ok: false, prof: '', nota: '', tipo: 'materia', curso: 'Novo curso', mats: ['HB'] });
    cursos('Curso novo em ' + n + ': escreva o nome e as matérias na linha dele.');
  };

  // o vídeo de boas-vindas da Andrea, que aparece no Meu plano de todo aluno
  ADM.boasvindas = function(){
    const v = PE.ADM.videoAndrea || '', prev = v ? PE.vimeoIframe(v, 'Boas-vindas da Andrea Marinho') : '';
    return '<p class="pe-lead">O vídeo em que a diretora pedagógica dá as boas-vindas aparece no alto do Meu plano de todos os alunos. Cole o link do Vimeo, como nos blocos de aula das unidades.</p>' +
      '<div class="ini-card" style="max-width:720px"><div class="pe-campo"><label for="admVidAndrea">Vídeo de boas-vindas da Andrea (link do Vimeo)</label>' +
      '<input class="pe-in" id="admVidAndrea" value="' + esc(v) + '" placeholder="https://vimeo.com/123456789" data-muda="admVideoAndrea">' +
      '<span class="field-help">' + (v && !prev ? 'Esse link não é do Vimeo: confira o endereço.' : v ? 'Prévia abaixo. O aluno vê o mesmo vídeo no Meu plano.' : 'Sem vídeo, o Meu plano mostra só o texto de boas-vindas.') + '</span></div>' +
      (prev ? '<div style="margin-top:1rem">' + prev + '</div>' : '') + (v ? '<div class="pe-acts"><button class="btn-ghost pe-sm" data-acao="admVideoTira">Tirar o vídeo</button></div>' : '') + '</div>';
  };
  PE.ACOES.admVideoAndrea = function(b){
    const v = b.value.trim(); if(v && !PE.vimeoIframe(v, '')){ PE.ADM.videoAndrea = v; fica(PE.render); PE.toast('Esse link não é do Vimeo: não salvei.'); return; }
    PE.ADM.videoAndrea = v; mudou(v ? 'Vídeo salvo. Já aparece no Meu plano.' : 'Vídeo tirado.', 'video_andrea', v);
  };
  PE.ACOES.admVideoTira = function(){ PE.ADM.videoAndrea = ''; mudou('Vídeo tirado.', 'video_andrea', ''); };

  // livros: as etiquetas que os alunos criaram, para virar obra com capa, e os mais lidos (da bibliografia)
  ADM.livros = function(){
    const lidos = {}, E = (B.etiquetas || []).slice().sort(function(x, y){ return (!!x.source_id - !!y.source_id) || (x.oculta - y.oculta) || y.usos - x.usos || x.titulo.localeCompare(y.titulo, 'pt'); });
    (S.lista || []).forEach(function(p){ const vi = {}; ((p.r || {}).livros || []).forEach(function(l){ if(l.id && !vi[l.id]){ vi[l.id] = 1; lidos[l.id] = (lidos[l.id] || 0) + 1; } }); });
    const ids = Object.keys(lidos).sort(function(p, q){ return lidos[q] - lidos[p]; });
    let h = '<p class="pe-lead">Quando o aluno não acha o livro na bibliografia, ele escreve o nome e o livro vira uma <b>etiqueta</b>: os outros alunos já encontram na busca. Aqui a equipe transforma a etiqueta em obra, com autor e capa, e ela passa a aparecer na Bibliografia como as outras.</p>';
    h += '<div class="pe-duas"><div class="ini-card"><div class="ini-card-h">Etiquetas criadas pelos alunos<span class="ini-hint">viram obra com capa</span></div>' + (E.length ? '<ul class="pe-lista">' +
      E.map(function(e){ const o = e.source_id ? PE.livroDe(e.source_id) : null; return '<li style="flex-wrap:wrap">' + (o ? PE.capaLivro(o, 26) : '<span class="pe-capa pe-capa-vazia" style="width:26px;height:38px"></span>') + '<span class="pe-grow">' + esc(e.titulo) + '<span class="pe-mini" style="display:block">' + esc([(e.materias || []).join(', '), alunos(e.usos)].filter(Boolean).join(' · ')) + (o && o.t !== e.titulo ? ' · na Bibliografia: ' + esc(o.t) : '') + '</span></span>' +
        (e.source_id ? '<span class="pe-tag ok">virou obra</span>' : e.oculta ? '<span class="pe-tag">fora da busca</span><button class="btn-ghost pe-sm" data-acao="admEtqVolta" data-v="' + e.id + '">Voltar</button>' : '<button class="btn-ghost pe-sm" data-acao="admObra" data-v="' + e.id + '">Transformar em obra</button>') + '</li>'; }).join('') + '</ul>' : '<p class="pe-mini" style="margin:0">Nenhuma etiqueta ainda.</p>') + '</div>';
    h += '<div class="ini-card"><div class="ini-card-h">Mais lidos<span class="ini-hint">da bibliografia, pelos planos</span></div>' + (ids.length ? '<ul class="pe-livros">' +
      ids.slice(0, 10).map(function(id){ const o = PE.livroDe(id); return o ? '<li>' + PE.capaLivro(o, 26) + '<span class="pe-grow">' + esc(o.t) + '<span class="pe-mini" style="display:block">' + esc([o.a, o.m.join(', ')].filter(Boolean).join(' · ')) + '</span></span><span class="pe-mini">' + alunos(lidos[id]) + '</span></li>' : ''; }).join('') + '</ul>' : '<p class="pe-mini" style="margin:0">Os livros aparecem com o primeiro pedido de plano.</p>') +
      '<p class="pe-mini" style="margin:.8rem 0 0">A conta é de todos os planos pedidos.</p></div></div>';
    return h;
  };
  // a etiqueta vira obra de dois jeitos: ligar a uma que já está na Bibliografia (o aluno só não achou) ou cadastrar a nova
  const etq = function(id){ return (B.etiquetas || []).find(function(e){ return e.id === +id; }); };
  function parecidas(txt){
    const q = PE.chaveLivro(txt).split(' ').filter(function(p){ return p.length > 2; }); if(!q.length) return [];
    return D.BIBLIO.obras.map(function(o){ const t = PE.chaveLivro(o.t + ' ' + o.st + ' ' + o.a); return { o: o, n: q.filter(function(p){ return t.indexOf(p) >= 0; }).length / q.length }; })
      .filter(function(x){ return x.n >= 0.5; }).sort(function(x, y){ return y.n - x.n || x.o.t.length - y.o.t.length; }).slice(0, 6).map(function(x){ return x.o; });
  }
  const listaObras = function(id, txt){ const L = parecidas(txt); return L.length ? '<ul class="pe-livros">' + L.map(function(o){ return '<li>' + PE.capaLivro(o, 26) + '<span class="pe-grow">' + esc(o.t) + '<span class="pe-mini" style="display:block">' + esc([o.a, o.y].filter(Boolean).join(' · ')) + '</span></span><button class="btn-ghost pe-sm" data-acao="admObraLiga" data-v="' + id + '|' + o.id + '">É este</button></li>'; }).join('') + '</ul>' : '<p class="pe-mini" style="margin:.6rem 0 0">Nada parecido na Bibliografia.</p>'; };
  PE.ACOES.admObra = function(b){
    const e = etq(b.dataset.v); if(!e) return;
    PE.modal(['Livros e etiquetas', 'Transformar em obra'], '<p class="pe-lead">"' + esc(e.titulo) + '" entra na Bibliografia. Os alunos que usam a etiqueta passam a ver a obra, com a capa.</p>' +
      '<div class="pe-campo"><label for="admObraQ">Ela já está na Bibliografia?</label><input class="pe-in" id="admObraQ" value="' + esc(e.titulo) + '" data-escreve="admObraBusca" data-v="' + e.id + '"><div id="admObraL">' + listaObras(e.id, e.titulo) + '</div></div>' +
      '<div class="pe-acts"><button class="btn-primary" data-acao="admObraNova" data-v="' + e.id + '">Cadastrar a obra</button><button class="btn-ghost" data-acao="admEtqTira" data-v="' + e.id + '">Tirar da busca dos alunos</button><button class="btn-ghost" data-acao="fecharModal">Cancelar</button></div>');
  };
  PE.ACOES.admObraBusca = function(b){ PE.$('#admObraL').innerHTML = listaObras(b.dataset.v, b.value); };
  const mudaEtq = function(id, m, msg){ PE.ACOES.fecharModal(); return B.etiqueta(+id, m).then(function(){ return B.refaz(); }).then(function(){ window.PlanoPE.toast(msg); }, falhou); };
  PE.ACOES.admObraLiga = function(b){ const p = b.dataset.v.split('|'); mudaEtq(p[0], { source_id: +p[1] }, 'Etiqueta ligada à obra. Os alunos passam a ver a capa.'); };
  PE.ACOES.admObraNova = function(b){ const e = etq(b.dataset.v); PE.ACOES.fecharModal(); B.novaObra(e, function(obra){ if(obra && obra.id) mudaEtq(e.id, { source_id: obra.id }, 'Obra criada e ligada à etiqueta.'); }); };
  PE.ACOES.admEtqTira = function(b){ mudaEtq(b.dataset.v, { oculta: true }, 'A etiqueta saiu da busca. Ela continua no plano de quem escreveu.'); };
  PE.ACOES.admEtqVolta = function(b){ mudaEtq(b.dataset.v, { oculta: false }, 'A etiqueta voltou para a busca.'); };

  // ── os livros de cada módulo (etapa 7): a lista de cada matéria, na ordem em que o aluno vê. A equipe troca, ordena e aprova;
  //    enquanto o plano não abre para os alunos, a lista vai inteira para a equipe ver; depois, só o que está aprovado (o banco separa) ──
  const ORIGEM = { marcilio: 'indicação do Marcílio', unidades: 'das referências das unidades', equipe: 'posto pela equipe' };
  const matLivros = function(){ const com = {}; B.estante.forEach(function(l){ com[l.subject_id] = 1; }); return PE.MATS.concat(Object.keys(D.SIG_ID).filter(function(s){ return PE.MATS.indexOf(s) < 0 && com[D.SIG_ID[s]]; })); };
  const doGrupo = function(s, mod, papel){ return B.estante.filter(function(l){ return l.subject_id === D.SIG_ID[s] && (l.module_id || null) === (mod || null) && (!papel || l.papel === papel); }).sort(function(x, y){ return x.ordem - y.ordem || x.id - y.id; }); };
  const estante = function(id){ return B.estante.find(function(l){ return l.id === +id; }); };
  const nomeGrupo = function(s, mod){ const m = (D.ESTRUTURA[s] || []).find(function(x){ return x.id === mod; }); return m ? m.mod : 'A matéria inteira'; };
  const gravou = function(p, msg){ return p.then(function(){ PE.ACOES.fecharModal(); return B.refaz(); }).then(function(){ window.PlanoPE.toast(msg); }, function(e){ PE.ACOES.fecharModal(); if(e && e.code === '23505'){ PE.toast('Este livro já está neste módulo.'); return; } falhou(e); }); };
  ADM.modulos = function(){
    const MS = matLivros(); if(MS.indexOf(ST.admLivMat) < 0) ST.admLivMat = B.livMat && MS.indexOf(B.livMat) >= 0 ? B.livMat : MS.indexOf(ST.admMat) >= 0 ? ST.admMat : MS[0];
    const s = ST.admLivMat, todos = B.estante.filter(function(l){ return l.subject_id === D.SIG_ID[s]; }), falta = todos.filter(function(l){ return !l.aprovado; });
    const grupos = [null].concat((D.ESTRUTURA[s] || []).map(function(m){ return m.id; }).filter(function(id){ return id > 0; }));
    let h = '<p class="pe-lead">O que o aluno vê em cada módulo: por onde começar e o que ler para aprofundar. Vale no PDF do plano, na ficha da matéria e nas tarefas de quem estuda por livro. O primeiro de "Para começar" é o que a tarefa indica. A lista veio das indicações do Marcílio e das referências das unidades. <b>Só o que estiver aprovado vai para os alunos</b>; enquanto o plano é só da equipe, aparece tudo.</p>' +
      '<div class="seg" style="margin-bottom:1rem;flex-wrap:wrap">' + MS.map(function(x){ return '<button class="seg-btn' + (x === s ? ' is-active' : '') + '" data-acao="admLivMat" data-v="' + x + '">' + x + '</button>'; }).join('') + '</div>' +
      '<div class="pe-acts" style="margin:0 0 1rem;align-items:center"><span class="pe-mini">' + esc(PE.NOME[s] || s) + ': ' + todos.length + (todos.length === 1 ? ' indicação, ' : ' indicações, ') + (falta.length ? (todos.length - falta.length) + (todos.length - falta.length === 1 ? ' aprovada.' : ' aprovadas.') : 'todas aprovadas.') + '</span>' + (falta.length ? '<button class="btn-ghost pe-sm" data-acao="livAprova" data-v="">Aprovar a matéria inteira</button>' : '') + '</div>';
    const linha = function(l, i, n){
      const o = PE.livroDe(l.source_id) || { t: 'Obra ' + l.source_id, a: '' }, seta = function(d, desliga){ return '<button class="icon-btn pe-liv-s" data-acao="livMove" data-v="' + l.id + '|' + d + '" aria-label="' + (d < 0 ? 'Subir' : 'Descer') + ' ' + esc(o.t) + '"' + (desliga ? ' disabled' : '') + '><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5"><path d="' + (d < 0 ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6') + '"/></svg></button>'; };
      return '<li>' + PE.capaLivro(o, 34) + '<div class="pe-grow"><b>' + esc(o.t) + '</b><span class="pe-mini" style="display:block">' + esc([PE.autores(o), o.y, l.nota].filter(Boolean).join(' · ')) + '</span><span class="pe-mini pe-mute" style="display:block">' + esc([ORIGEM[l.origem] || '', l.parcial ? 'cobre só uma parte' : '', l.obs].filter(Boolean).join(' · ')) + '</span></div>' +
        '<span class="pe-liv-a">' + seta(-1, i === 0) + seta(1, i === n - 1) + '<button class="pe-tag pe-tag-b' + (l.aprovado ? ' ok' : ' at') + '" data-acao="livAprova" data-v="' + l.id + '" title="' + (l.aprovado ? 'Clique para voltar a conferir' : 'Clique para aprovar') + '">' + (l.aprovado ? 'aprovado' : 'a aprovar') + '</button><a class="pe-link" role="button" tabindex="0" data-acao="livEdita" data-v="' + l.id + '">editar</a></span></li>';
    };
    h += grupos.map(function(mod){
      const b = doGrupo(s, mod, 'base'), m = doGrupo(s, mod, 'aprofundar'), v = s + '|' + (mod || ''), fg = b.concat(m).filter(function(l){ return !l.aprovado; });
      const parte = function(t, l){ return l.length ? '<span class="pe-rot">' + t + '</span><ul class="pe-livros">' + l.map(function(x, i){ return linha(x, i, l.length); }).join('') + '</ul>' : ''; };
      return '<div class="ini-card pe-adm-emp"><div class="ini-card-h"><span>' + esc(nomeGrupo(s, mod)) + '</span>' + (fg.length ? '<button class="btn-ghost pe-sm" style="margin-left:auto" data-acao="livAprova" data-v="' + v + '">Aprovar ' + (fg.length === 1 ? 'este' : 'estes ' + fg.length) + '</button>' : '') + '</div>' +
        (b.length || m.length ? parte('Para começar', b) + parte('Para aprofundar', m) : '<p class="pe-mini" style="margin:0">Nenhum livro só deste módulo. ' + (mod ? 'Vale a lista da matéria inteira.' : 'O aluno vê só os dos módulos.') + '</p>') +
        '<div class="pe-acts" style="margin-top:.8rem"><button class="btn-ghost pe-sm" data-acao="livPoe" data-v="' + v + '">Pôr um livro aqui</button></div></div>';
    }).join('');
    return h;
  };
  PE.ACOES.admLivMat = function(b){ B.livMat = ST.admLivMat = b.dataset.v; PE.render(); };
  // v = o id de um livro (aprova ou volta a conferir), "SIGLA|módulo" (o módulo) ou vazio (a matéria aberta)
  PE.ACOES.livAprova = function(b){
    const v = b.dataset.v, um = /^\d+$/.test(v) ? estante(v) : null, p = v.split('|');
    if(um){ b.disabled = true; gravou(B.mudaLivro(um.id, { aprovado: !um.aprovado }), um.aprovado ? 'Voltou para "a aprovar".' : 'Aprovado.'); return; }
    const l = (v ? doGrupo(p[0], +p[1] || null) : B.estante.filter(function(x){ return x.subject_id === D.SIG_ID[ST.admLivMat]; })).filter(function(x){ return !x.aprovado; }); if(!l.length) return;
    b.disabled = true; gravou(B.mudaLivro(l.map(function(x){ return x.id; }), { aprovado: true }), l.length === 1 ? 'Aprovado.' : l.length + ' livros aprovados.');
  };
  // a ordem nova é gravada inteira: cada livro da parte recebe o lugar dele
  PE.ACOES.livMove = function(b){
    const p = b.dataset.v.split('|'), l = estante(p[0]); if(!l) return; const g = doGrupo(PE_SIG(l.subject_id), l.module_id, l.papel), i = g.indexOf(l), j = i + (+p[1]); if(j < 0 || j >= g.length) return;
    g.splice(i, 1); g.splice(j, 0, l); b.disabled = true;
    gravou(Promise.all(g.map(function(x, k){ return x.ordem === k + 1 ? null : B.mudaLivro(x.id, { ordem: k + 1 }); })), 'Ordem salva.');
  };
  const PE_SIG = function(id){ return Object.keys(D.SIG_ID).find(function(s){ return D.SIG_ID[s] === id; }); };
  const fimDa = function(s, mod, papel){ return doGrupo(s, mod, papel).reduce(function(t, x){ return Math.max(t, x.ordem); }, 0) + 1; };
  PE.ACOES.livEdita = function(b){
    const l = estante(b.dataset.v); if(!l) return; const o = PE.livroDe(l.source_id) || { t: 'Obra ' + l.source_id, a: '' }, s = PE_SIG(l.subject_id);
    const op = function(v, t){ return '<option value="' + v + '"' + (l.papel === v ? ' selected' : '') + '>' + t + '</option>'; };
    PE.modal(['Livros por módulo · ' + nomeGrupo(s, l.module_id), o.t], '<p class="pe-mini" style="margin:0 0 1rem">' + esc([PE.autores(o), o.y].filter(Boolean).join(' · ')) + '</p>' +
      '<div class="pe-campo"><label for="livPapel">Onde entra</label><select class="pe-in" id="livPapel">' + op('base', 'Para começar') + op('aprofundar', 'Para aprofundar') + '</select></div>' +
      '<div class="pe-campo"><label for="livNota">Nota para o aluno</label><input class="pe-in" id="livNota" maxlength="80" value="' + esc(l.nota || '') + '"><p class="pe-mini" style="margin:.3rem 0 0">Curta, ao lado do livro: "para a literatura", "a primeira metade", "grátis no site da FUNAG".</p></div>' +
      '<div class="pe-campo"><label for="livObs">Observação da equipe</label><input class="pe-in" id="livObs" maxlength="240" value="' + esc(l.obs || '') + '"><p class="pe-mini" style="margin:.3rem 0 0">O aluno não vê.</p></div>' +
      '<label class="pe-caixa"><input type="checkbox" id="livParcial"' + (l.parcial ? ' checked' : '') + '><span>Cobre só uma parte, ou um assunto: a tarefa indica o próximo da lista</span></label>' +
      '<div class="pe-acts"><button class="btn-primary" data-acao="livSalva" data-v="' + l.id + '">Salvar</button><button class="btn-ghost" data-acao="livTroca" data-v="' + l.id + '">Trocar por outro livro</button><button class="btn-ghost" data-acao="livTira" data-v="' + l.id + '">Tirar da lista</button><button class="btn-ghost" data-acao="fecharModal">Cancelar</button></div>');
  };
  PE.ACOES.livSalva = function(b){
    const l = estante(b.dataset.v); if(!l) return; const papel = PE.$('#livPapel').value, m = { papel: papel, nota: PE.$('#livNota').value.trim() || null, obs: PE.$('#livObs').value.trim() || null, parcial: PE.$('#livParcial').checked };
    if(papel !== l.papel) m.ordem = fimDa(PE_SIG(l.subject_id), l.module_id, papel);
    b.disabled = true; gravou(B.mudaLivro(l.id, m), 'Livro salvo.');
  };
  PE.ACOES.livTira = function(b){ const l = estante(b.dataset.v); if(!l) return; const o = PE.livroDe(l.source_id);
    PE.modal(['Livros por módulo', 'Tirar da lista'], '<p class="pe-lead">"' + esc(o ? o.t : '') + '" sai de ' + esc(nomeGrupo(PE_SIG(l.subject_id), l.module_id)) + ' em todos os planos. A obra continua na Bibliografia.</p><div class="pe-acts"><button class="btn-primary" data-acao="livTiraOk" data-v="' + l.id + '">Tirar</button><button class="btn-ghost" data-acao="fecharModal">Cancelar</button></div>'); };
  PE.ACOES.livTiraOk = function(b){ b.disabled = true; gravou(B.tiraLivro(+b.dataset.v), 'Livro tirado da lista.'); };
  // pôr ou trocar: v = "SIGLA|módulo" (um livro a mais) ou o id da linha (outro livro no lugar, com a mesma posição)
  const escolhas = function(v, txt){ const L = parecidas(txt); return L.length ? '<ul class="pe-livros">' + L.map(function(o){ return '<li>' + PE.capaLivro(o, 26) + '<span class="pe-grow">' + esc(o.t) + '<span class="pe-mini" style="display:block">' + esc([PE.autores(o), o.y].filter(Boolean).join(' · ')) + '</span></span><button class="btn-ghost pe-sm" data-acao="livEste" data-v="' + v + '" data-o="' + o.id + '">É este</button></li>'; }).join('') + '</ul>' : txt.trim() ? '<p class="pe-mini" style="margin:.6rem 0 0">Nada parecido na Bibliografia. Dá para cadastrar a obra.</p>' : ''; };
  const procura = function(v, titulo, frase){
    PE.modal(['Livros por módulo', titulo], '<p class="pe-lead">' + frase + '</p><div class="pe-campo"><label for="livQ">Procure pelo título ou pelo autor</label><input class="pe-in" id="livQ" data-escreve="livBusca" data-v="' + v + '" autocomplete="off"><div id="livL"></div></div>' +
      '<div class="pe-acts"><button class="btn-ghost" data-acao="livNova" data-v="' + v + '">Cadastrar a obra</button><button class="btn-ghost" data-acao="fecharModal">Cancelar</button></div>');
    PE.$('#livQ').focus();
  };
  PE.ACOES.livPoe = function(b){ const p = b.dataset.v.split('|'); procura(b.dataset.v, 'Pôr um livro', 'Entra em ' + esc(nomeGrupo(p[0], +p[1] || null)) + ', em "Para aprofundar". Depois, em editar, dá para passar para "Para começar".'); };
  PE.ACOES.livTroca = function(b){ const l = estante(b.dataset.v), o = l && PE.livroDe(l.source_id); if(!l) return; procura(String(l.id), 'Trocar o livro', 'O livro que você escolher fica no lugar de "' + esc(o ? o.t : '') + '".'); };
  PE.ACOES.livBusca = function(b){ PE.$('#livL').innerHTML = escolhas(b.dataset.v, b.value); };
  const poeNoLugar = function(v, obra){
    const l = /^\d+$/.test(v) ? estante(v) : null, p = v.split('|');
    if(l) return gravou(B.mudaLivro(l.id, { source_id: obra, origem: 'equipe', nota: null, obs: null, parcial: false, aprovado: false }), 'Livro trocado. Confira e aprove.');
    return gravou(B.poeLivro({ subject_id: D.SIG_ID[p[0]], module_id: +p[1] || null, source_id: obra, papel: 'aprofundar', ordem: fimDa(p[0], +p[1] || null, 'aprofundar'), origem: 'equipe' }), 'Livro na lista. Confira e aprove.');
  };
  PE.ACOES.livEste = function(b){ b.disabled = true; poeNoLugar(b.dataset.v, +b.dataset.o); };
  PE.ACOES.livNova = function(b){
    const v = b.dataset.v, l = /^\d+$/.test(v) ? estante(v) : null, s = l ? PE_SIG(l.subject_id) : v.split('|')[0], t = PE.$('#livQ').value.trim();
    PE.ACOES.fecharModal(); B.novaObra({ titulo: t, materias: [s] }, function(obra){ if(obra && obra.id) poeNoLugar(v, obra.id); });
  };

  // ── a chave do tamanho das previstas de HM: as duas opções, com o fim do plano de uma pessoa em cada uma ──
  function chaveHM(){
    const v = PE.ADM.hmTamanho || 'tamanho', nHM = PE.ADM.hmEmenta.length, med = PE.hmMediana(), tem = temPessoa() && PE.temHoras(PE.A()), fim = function(op){ return PE.fimCom(PE.A(), { hmTamanho: op }); };
    const OP = [
      ['peso', 'A · Pelo peso', 'Cada era da ementa de HM que ainda não tem unidade recebe a parte dela pelo peso do tema no edital, dividida pelas unidades da ementa daquela era.', ''],
      ['tamanho', 'B · Pelo tamanho das atuais: ' + med + ' §', 'Cada unidade prevista vale uma unidade média de HM: ' + med + ' parágrafos, a mediana medida nas unidades de HM que já existem.', 'padrão']
    ];
    return '<div class="ini-card pe-chave"><div class="ini-card-h">Tamanho das unidades previstas de HM<span class="ini-hint">o aluno não vê esta chave</span></div>' +
      '<p class="pe-mini" style="margin:0 0 .9rem">' + (nHM ? 'A ementa de HM tem ' + nHM + ' unidades que ainda vão sair.' : 'As unidades da ementa de HM que ainda vão sair entram nos planos como previstas.') + ' O tamanho delas muda as datas de quem estuda HM; quando cada unidade de verdade é publicada, o tamanho real toma o lugar.</p>' +
      '<div class="pe-duas">' + OP.map(function(o){
        return '<button class="pe-chave-op' + (v === o[0] ? ' on' : '') + '" data-acao="admHM" data-v="' + o[0] + '" aria-pressed="' + (v === o[0]) + '"><b>' + o[1] + '</b>' + (o[3] ? '<span class="pe-tag ex">' + o[3] + '</span>' : '') + '<span class="pe-mini">' + o[2] + '</span>' +
          (tem ? '<span class="pe-rot" style="margin:.7rem 0 .3rem">Fim do plano</span><span class="pe-chave-fims"><span>' + esc(primeiro(PE.A().nome)) + ': <b>' + PE.dataCurta(fim(o[0])) + '</b></span></span>' : '') + '</button>';
      }).join('') + '</div></div>' + efeito('as duas datas aparecem nos cartões de cima', function(){ return ''; });
  }
  PE.ACOES.admHM = function(b){ PE.ADM.hmTamanho = b.dataset.v; mudou(b.dataset.v === 'peso' ? 'HM previstas pelo peso. Os planos se refazem.' : 'HM previstas com ' + PE.hmMediana() + ' parágrafos cada. Os planos se refazem.', 'equacao', equacao({ hm_tamanho: b.dataset.v })); };

  // ── v6/v7: o plano com prazo: a ordem dos ajustes, o limite da leitura e os limites de "aprofundar pelos resultados" ──
  ADM.prazo = function(){
    const lim = PE.ADM.t2Limites = PE.ADM.t2Limites || { calma: 60, questoes: 80 }, rm = PE.RITMO_MAX || 25;
    let h = '<p class="pe-lead">Com prazo definido, o plano distribui o edital inteiro até a data escolhida. Quando as horas da pessoa pedem, ele faz ajustes nesta ordem, só os necessários. <b>O aluno não vê esta conta</b>: ele vê a promessa do plano. Mudou aqui, todos os planos se refazem.</p>';
    h += '<div class="ini-card"><div class="ini-card-h">A ordem dos ajustes<span class="ini-hint">só os necessários, nesta ordem</span></div><ol class="pe-degraus">' +
      PE.AJUSTES.map(function(c, i){ return '<li><span class="pe-degrau-n">' + (i + 1) + '</span><div><b>' + esc(c[1].charAt(0).toUpperCase() + c[1].slice(1)) + '</b><p class="pe-mini">' + esc(c[2]) + '</p></div></li>'; }).join('') + '</ol></div>';
    h += '<div class="pe-duas" style="margin-top:1rem"><div class="ini-card"><div class="ini-card-h">Ritmo de leitura: o limite antes dos ajustes<span class="pe-tag ex">proposta</span></div>' +
      '<div class="pe-campo" style="margin-top:.5rem"><label for="admRm">Até (parágrafos por hora)</label><input class="pe-in" id="admRm" type="number" min="15" max="60" step="1" value="' + rm + '" data-muda="admRitmoMax" style="max-width:120px"></div>' +
      '<p class="pe-mini" style="margin:.7rem 0 0">Quem estuda bem lê de 15 a 25 parágrafos por hora com notas. Até este limite, o plano só acelera a leitura; depois dele, entram os ajustes acima. Se ainda assim faltar tempo, a ficha do pedido avisa que o plano lê mais rápido que a pessoa.</p></div>' +
      '<div class="ini-card"><div class="ini-card-h">Aprofundar pelos resultados<span class="pe-tag ex">proposta</span></div><div class="pe-duas">' +
      '<div class="pe-campo" style="margin-top:.5rem"><label>Ler com calma: acerto abaixo de (%)</label><input class="pe-in" type="number" min="10" max="95" step="5" value="' + lim.calma + '" data-muda="admT2" data-v="calma"></div>' +
      '<div class="pe-campo" style="margin-top:.5rem"><label>Só questões: acerto a partir de (%)</label><input class="pe-in" type="number" min="15" max="100" step="5" value="' + lim.questoes + '" data-muda="admT2" data-v="questoes"></div></div>' +
      '<p class="pe-mini" style="margin:.7rem 0 0">Entre os dois: reler tranquilo e fazer as questões. Vale quando uma temporada termina e a pessoa escolhe montar a próxima pelos resultados. Uma temporada por vez: ninguém vê a próxima antes de terminar a atual.</p></div></div>';
    h += efeito('a conta do prazo, como na ficha do pedido', function(){
      const a = PE.A();
      return '<div class="ini-card">' + (PE.FORM_MODO(a) !== 'prazo' ? '<p class="pe-mini" style="margin:0">' + esc(primeiro(a.nome)) + ' escolheu o plano sob medida: nenhum ajuste de prazo. Para ver a conta, escolha alguém com prazo definido.</p>' : PE.planoHtml(a, false)) + '</div>';
    });
    return h;
  };
  PE.ACOES.admRitmoMax = function(b){ PE.RITMO_MAX = Math.max(15, Math.min(60, Math.round(+b.value || 25))); mudou('Limite da leitura: ' + PE.RITMO_MAX + ' parágrafos por hora. Os planos se refazem.', 'ritmo_do_plano', ritmo({ ritmo_max: PE.RITMO_MAX })); };
  PE.ACOES.admT2 = function(b){ const l = PE.ADM.t2Limites = Object.assign({}, PE.ADM.t2Limites); l[b.dataset.v] = Math.max(0, Math.min(100, Math.round(+b.value || 0))); if(l.questoes <= l.calma) l.questoes = Math.min(100, l.calma + 5); mudou('Limites salvos.', 'ritmo_do_plano', ritmo({ t2_limites: l })); };


  // ── v7 (R7-14): a revisão com roteiro: quantos temas por sessão, o tempo de cada um e os temas antigos ──
  const REV0 = { maxTemas: 4, minTema: 20, antigos: 1 };
  ADM.revisao = function(){
    const R = PE.ADM.revisao = Object.assign({}, REV0, PE.ADM.revisao);
    const campo = function(k, rot, min, max, step, txt){ return '<div class="ini-card"><div class="ini-card-h">' + rot + '<span class="pe-tag ex">proposta</span></div><div class="pe-campo" style="margin-top:.5rem"><input class="pe-in" type="number" min="' + min + '" max="' + max + '" step="' + step + '" value="' + R[k] + '" data-muda="admRev" data-v="' + k + '" aria-label="' + rot + '" style="max-width:120px"></div><p class="pe-mini" style="margin:.7rem 0 0">' + txt + '</p></div>'; };
    let h = '<p class="pe-lead">A revisão diz exatamente o que fazer: os temas pelo nome, em passos, com o tempo de cada um. A ordem segue o método do Marcílio Falcão: lembrar sem olhar, conferir no Caderno, refazer o que errou e ligar com o que já estudou. Estes números decidem quanto cabe numa sessão; mudou aqui, todos os planos se refazem.</p>';
    h += '<div class="pe-tres">' + campo('maxTemas', 'Temas por sessão, no máximo', 1, 8, 1, 'Poucos temas por vez: a pessoa sabe por onde começar e termina o que começou. O que passar do limite vai para a próxima revisão.') +
      campo('minTema', 'Minutos por tema', 10, 60, 5, 'Para lembrar sem olhar e conferir no Caderno, em cada tema.') +
      campo('antigos', 'Temas antigos por sessão', 0, 4, 1, 'De ciclos e semanas anteriores: os que a pessoa não vê há mais tempo.') + '</div>';
    // o efeito: a próxima revisão da pessoa, com os passos que ela vê
    h += efeito('a próxima revisão desta pessoa', function(){ const px = proximaRevisao(); return px ? '<div class="ini-card"><div class="ini-card-h">' + esc(px.titulo) + '<span class="ini-hint">' + PE.SEMANA[PE.M.D(px.dia).getDay()] + ', ' + PE.dataCurta(px.dia) + (px.min ? ' · ' + hm(px.min) : '') + '</span></div><ol class="pe-rev-passos">' +
        px.linhas.map(function(l){ return '<li><span class="pe-rev-min">' + (l.min ? hm(l.min) : '') + '</span><div><b>' + esc(l.txt) + '</b>' + (l.det ? '<span class="pe-mini">' + esc(l.det) + '</span>' : '') + '</div></li>'; }).join('') + '</ol></div>'
      : '<div class="ini-card"><p class="pe-mini" style="margin:0">Nenhuma revisão com roteiro nos próximos 8 meses desta pessoa.</p></div>'; });
    return h;
  };
  // a próxima revisão com roteiro, de hoje em diante: a da semana ou a do bloco; a do dia fica de reserva
  const GRUPO_REV = { revisao: 1, revbloco: 1, final: 1 };
  function proximaRevisao(){
    const dias = PE.P.dias.filter(function(d){ return d.data >= PE.HOJE; }).slice(0, 240); let curta = null;
    for(let i = 0; i < dias.length; i++){
      const ss = PE.tarefasDoDia(PE.P, dias[i].data) || [];
      for(let k = 0; k < ss.length; k++){
        const s = ss[k], g = (s.grupos || []).find(function(x){ return (x.linhas || []).length && (s.sig === 'REV' || s.sig === 'EVO' || GRUPO_REV[x.tipo]); });
        if(!g) continue;
        const x = { dia: dias[i].data, titulo: g.titulo || 'Revisão', min: g.min || s.min, linhas: g.linhas };
        if(s.sig !== 'EVO') return x;
        curta = curta || x;
      }
    }
    return curta;
  }
  PE.ACOES.admRev = function(b){
    const R = PE.ADM.revisao = Object.assign({}, REV0, PE.ADM.revisao), k = b.dataset.v, lim = { maxTemas: [1, 8], minTema: [10, 60], antigos: [0, 4] }[k];
    R[k] = Math.max(lim[0], Math.min(lim[1], Math.round(+b.value || 0))); mudou('Revisão: números salvos. Os planos se refazem.', 'revisao', R);
  };


  // ── a estrutura curricular e o edital: por matéria, cada capítulo com os tópicos do edital ligados.
  // "banco" = ligação real das unidades; "equipe" = conferida aqui; "proposta" = pelo título do capítulo, à espera da equipe ──
  const titEdital = function(sig, c){
    if((D.EDITAL_SUB || {})[c]) return D.EDITAL_SUB[c];
    const l = ((D.EDITAL || {})[sig] || []).find(function(x){ return x.c === c; }); if(l) return l.t;
    const m = (D.MACRO_RAW || []).find(function(x){ return x.split('|')[1] === c; }); return m ? m.split('|')[2] : '';
  };
  const FONTE = { banco: ['ok', 'banco'], equipe: ['ok', 'conferida'], proposta: ['ex', 'proposta'] };
  const capDe = function(id){ let r = null; Object.keys(D.ESTRUTURA).some(function(s){ return D.ESTRUTURA[s].some(function(m){ return m.caps.some(function(c){ if(c.id === +id){ r = { sig: s, mod: m.mod, c: c }; return true; } return false; }); }); }); return r; };
  ADM.estrutura = function(){
    const sig = ST.admMat, E = (D.ESTRUTURA || {})[sig] || [], caps = [].concat.apply([], E.map(function(m){ return m.caps; })), n = function(f){ return caps.filter(function(c){ return c.fonte === f; }).length; };
    const falta = Object.keys(D.ESTRUTURA).filter(function(s){ return PE.MATS.indexOf(s) >= 0; }).map(function(s){ return [s, [].concat.apply([], D.ESTRUTURA[s].map(function(m){ return m.caps; })).filter(function(c){ return c.fonte === 'proposta'; }).length]; }).filter(function(x){ return x[1]; });
    let h = '<p class="pe-lead">Quem não tem a Falcon numa matéria estuda pela estrutura curricular da Falcon, até os capítulos (nunca as unidades), no curso ou livro escolhido. Cada capítulo mostra os tópicos do edital ligados a ele: o edital de HM, por exemplo, é por tema, e a estrutura é por época.</p>' +
      '<div class="pe-aviso" style="margin-bottom:1rem"><div><b>A equipe confirma a ligação aqui.</b> "Banco" é a ligação que já existe nas unidades do capítulo (Editar unidade › Vínculos com edital) e vale mais que esta. "Proposta" foi feita pelo título do capítulo: confira e clique em Confirmar, ou em Mudar para escolher outros tópicos.' + (falta.length ? ' Faltam conferir: ' + falta.map(function(x){ return x[0] + ' ' + x[1]; }).join(', ') + '.' : '') + '</div></div>';
    h += matSeg();
    h += '<p class="pe-mini" style="margin:-.3rem 0 .8rem">' + esc(PE.NOME[sig]) + ': ' + E.length + (E.length === 1 ? ' módulo, ' : ' módulos, ') + caps.length + ' capítulos; ' + n('banco') + ' com ligação do banco, ' + n('equipe') + ' conferidos pela equipe, ' + n('proposta') + ' com proposta.</p>';
    h += '<div class="pe-tabwrap"><table class="pe-tab pe-adm-estr"><thead><tr><th>Módulo e capítulo</th><th>Unidades</th><th>Tópicos do edital</th><th>Ligação</th><th></th></tr></thead><tbody>' +
      E.map(function(m){
        return '<tr class="pe-adm-estr-mod"><td colspan="5">' + esc(m.mod) + '</td></tr>' + m.caps.map(function(c){
          const f = FONTE[c.fonte];
          return '<tr><td>' + esc(c.t) + '</td><td class="dim">' + (c.un.length ? esc(sig + ' ' + c.un.join(', ')) : c.pv.length ? '' : '<span class="pe-mute">nenhuma ainda</span>') + (c.pv.length ? '<span class="pe-mute" style="display:block">previstas: ' + esc(c.pv.join(', ')) + '</span>' : '') + '</td>' +
            '<td>' + (c.ed.length ? '<ul class="pe-adm-estr-ed">' + c.ed.map(function(x){ return '<li><span class="pe-adm-estr-cod">' + esc(x) + '</span>' + esc(titEdital(sig, x)) + '</li>'; }).join('') + '</ul>' : '<span class="pe-mute">sem tópico no edital</span>') + '</td>' +
            '<td>' + (f ? '<span class="pe-tag ' + f[0] + '">' + f[1] + '</span>' : '<span class="pe-mute">—</span>') + '</td>' +
            '<td class="pe-adm-estr-b">' + (c.fonte === 'proposta' ? '<button class="btn-ghost pe-sm" data-acao="admCapOk" data-v="' + c.id + '">Confirmar</button> ' : '') + (c.fonte === 'banco' ? '' : '<button class="btn-ghost pe-sm" data-acao="admCapMuda" data-v="' + c.id + '">Mudar</button>') + '</td></tr>';
        }).join('');
      }).join('') + '</tbody></table></div>';
    return h;
  };
  function gravaCap(x, topicos, msg){
    const de = { ed: x.c.ed, fonte: x.c.fonte }; x.c.ed = topicos; x.c.fonte = 'equipe'; fica(PE.render);
    B.estrutura(x.c.id, topicos).then(function(){ PE.toast(msg); }, function(e){ x.c.ed = de.ed; x.c.fonte = de.fonte; falhou(e); });
  }
  PE.ACOES.admCapOk = function(b){ const x = capDe(b.dataset.v); if(x) gravaCap(x, x.c.ed, 'Ligação confirmada: ' + x.c.t + '.'); };
  PE.ACOES.admCapMuda = function(b){
    const x = capDe(b.dataset.v); if(!x) return;
    const raiz = function(c){ return c.split('.').map(Number); }, ord = function(p, q){ const a = raiz(p), z = raiz(q); for(let i = 0; i < Math.max(a.length, z.length); i++) if((a[i] || 0) !== (z[i] || 0)) return (a[i] || 0) - (z[i] || 0); return 0; };
    const temas = (D.EDITAL[x.sig] || []).map(function(t){ return t.c; }), subs = Object.keys(D.EDITAL_SUB).filter(function(c){ return temas.some(function(t){ return c.indexOf(t + '.') === 0; }); });
    const todos = Array.from(new Set(temas.concat(subs, x.c.ed))).sort(ord);
    PE.modal([x.sig + ' · ' + x.mod, x.c.t], '<p class="pe-lead">Marque os tópicos do edital que este capítulo cobre. Quem estuda esta matéria fora da Falcon recebe estes tópicos na tarefa do capítulo.</p><div class="pe-cap-ed">' +
      todos.map(function(c){ return '<label class="pe-caixa' + (c.split('.').length > 2 ? ' sub' : '') + '"><input type="checkbox" value="' + esc(c) + '"' + (x.c.ed.indexOf(c) >= 0 ? ' checked' : '') + '><span><b class="pe-adm-estr-cod">' + esc(c) + '</b> ' + esc(titEdital(x.sig, c)) + '</span></label>'; }).join('') + '</div>' +
      '<div class="pe-acts"><button class="btn-primary" data-acao="admCapSalva" data-v="' + x.c.id + '">Salvar e confirmar</button><button class="btn-ghost" data-acao="fecharModal">Cancelar</button></div>', true);
  };
  PE.ACOES.admCapSalva = function(b){ const x = capDe(b.dataset.v), l = PE.$$('#peModal .pe-cap-ed input:checked').map(function(i){ return i.value; }); PE.ACOES.fecharModal(); if(x) gravaCap(x, l, 'Ligação salva: ' + x.c.t + '.'); };


  // ── v5: os idiomas na semana (ponto 1): blocos por nível, teto e tamanho do bloco. PROPOSTAS minhas ──
  ADM.idiomas = function(){
    const BL = PE.ADM.idiomaBlocos = PE.ADM.idiomaBlocos || { basico: 4, intermediario: 3, avancado: 2, fluente: 1 };
    const teto = PE.ADM.tetoIdiomas != null ? PE.ADM.tetoIdiomas : 0.4, bm = PE.ADM.blocoMin || 60;
    const NIV = [['basico', 'Básico'], ['intermediario', 'Intermediário'], ['avancado', 'Avançado'], ['fluente', 'Fluente']];
    let h = '<p class="pe-lead">A semana do aluno é feita de blocos de cerca de 1 hora, e os idiomas também vão em blocos (25 minutos passam rápido demais); o contato de todo dia com o idioma fica nos flashcards. Mudou aqui, todos os planos se refazem.</p>';
    h += '<div class="pe-tres pe-adm-id"><div class="ini-card"><div class="ini-card-h">Blocos de idioma por semana<span class="pe-tag ex">proposta</span></div>' +
      NIV.map(function(n){ return '<div class="pe-campo" style="margin-top:.5rem"><label>' + n[1] + '</label><input class="pe-in" type="number" min="0" max="10" step="1" value="' + (BL[n[0]] != null ? BL[n[0]] : '') + '" data-muda="admIdBloco" data-v="' + n[0] + '"></div>'; }).join('') +
      '<p class="pe-mini" style="margin:.7rem 0 0">Pelo nível que vale (o do exercício, ou o que a pessoa marcou). "Não sei" conta como básico. Com espanhol e francês, os dois dividem os blocos do idioma adicional, pelo nível do mais fraco.</p></div>' +
      '<div class="ini-card"><div class="ini-card-h">Teto dos idiomas<span class="pe-tag ex">proposta</span></div><div class="pe-campo" style="margin-top:.5rem"><label>Até esta parte dos blocos da semana (%)</label><input class="pe-in" type="number" min="10" max="80" step="1" value="' + Math.round(teto * 100) + '" data-muda="admIdTeto"></div>' +
      '<p class="pe-mini" style="margin:.7rem 0 0">Se a soma passar do teto, o plano corta pelo maior resto, com pelo menos 1 bloco por idioma.</p></div>' +
      '<div class="ini-card"><div class="ini-card-h">Tamanho do bloco</div><div class="seg" style="margin-top:.5rem">' + [45, 60, 90].map(function(m){ return '<button class="seg-btn' + (bm === m ? ' is-active' : '') + '" data-acao="admBlocoMin" data-v="' + m + '">' + m + ' min</button>'; }).join('') + '</div>' +
      '<p class="pe-mini" style="margin:.7rem 0 0">Vale para todos os blocos do dia, de matéria e de idioma (60 é a proposta). O dia tem blocos do mesmo tamanho; a soma do dia fica exata.</p></div></div>';
    // o efeito: o nível que vale e o que a regra dá
    const ef = function(){
    const a = PE.A(), id2 = PE.idiomas2(a), nv = function(s){ return PE.FORM_NIVEL(a, s); };
    const blocos = function(s){ const n = nv(s).nivel; return BL[n === 'nenhum' ? 'basico' : n] || 0; };
    const N = PE.NIVEL_N || { nenhum: 0, basico: 1, intermediario: 2, avancado: 3, fluente: 4 };
    const fraco = id2.slice().sort(function(x, y){ return (N[nv(x).nivel] || 0) - (N[nv(y).nivel] || 0); })[0];
    const linhas = [['ING', blocos('ING')]].concat(id2.length > 1 ? [[id2.join(' + '), blocos(fraco), 'divididos entre os dois, alternando (pelo ' + PE.NOME[fraco].toLowerCase() + ')']] : id2.map(function(s){ return [s, blocos(s)]; }));
    const tot = Math.round(PE.horasSemana(a) * 60 / bm), soma = linhas.reduce(function(t, l){ return t + l[1]; }, 0), max = Math.floor(tot * teto);
    // o que o motor pôs de idioma na semana de agora (para conferir a regra)
    const sem = ((PE.P && PE.P.semanas && PE.P.semanas[0]) || {}).sem || [], noPlano = {};
    sem.forEach(function(d){ (d || []).forEach(function(x){ if(x && x.idioma) noPlano[x.sig] = (noPlano[x.sig] || 0) + (x.min || 0); }); });
    return '<div class="pe-tabwrap"><table class="pe-tab"><thead><tr><th>Idioma</th><th>Nível que vale</th><th class="n">Blocos por semana (regra)</th><th class="n">No plano de agora</th></tr></thead><tbody>' +
      linhas.map(function(l){
        const ss = String(l[0]).split(' + '), minP = ss.reduce(function(t, s){ return t + (noPlano[s] || 0); }, 0);
        return '<tr><td>' + esc(ss.map(function(s){ return PE.NOME[s]; }).join(' e ')) + (l[2] ? '<div class="pe-mini">' + esc(l[2]) + '</div>' : '') + '</td><td>' + ss.map(function(s){ const v = nv(s); return esc(PE.NIVEL_IDIOMA[v.nivel] || v.nivel) + ' <span class="pe-mini">(' + (v.fonte === 'teste' ? 'exercício' : v.fonte === 'declarado' ? 'marcou' : 'padrão') + ')</span>'; }).join('<br>') + '</td>' +
          '<td class="n">' + l[1] + ' × ' + bm + ' min = ' + hm(l[1] * bm) + '</td><td class="n">' + (minP ? hm(minP) : '<span class="pe-mute">—</span>') + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><td colspan="2">Idiomas na semana</td><td class="n">' + soma + ' de ' + tot + ' blocos' + (soma > max ? ' <span class="pe-tag at">passa do teto (' + max + ')</span>' : ' <span class="pe-mini">(teto: ' + max + ')</span>') + '</td><td class="n">' + hm(Object.keys(noPlano).reduce(function(t, s){ return t + noPlano[s]; }, 0)) + '</td></tr></tfoot></table></div>' +
      '<p class="pe-mini" style="margin-top:.6rem">"No plano de agora" é o que o motor pôs na primeira semana do plano, para conferir a regra. Português continua como matéria dos ciclos, em dias fixos.</p>';
    };
    return h + efeito('o nível que vale e o que a regra dá', ef);
  };
  PE.ACOES.admIdBloco = function(b){ PE.ADM.idiomaBlocos = Object.assign({}, PE.ADM.idiomaBlocos); PE.ADM.idiomaBlocos[b.dataset.v] = Math.max(0, Math.min(10, Math.round(+b.value || 0))); mudou('Blocos de idioma salvos. Os planos se refazem.', 'ritmo_do_plano', ritmo({ idioma_blocos: PE.ADM.idiomaBlocos })); };
  PE.ACOES.admIdTeto = function(b){ PE.ADM.tetoIdiomas = Math.max(0.1, Math.min(0.8, Math.round(+b.value || 40) / 100)); mudou('Teto dos idiomas salvo.', 'ritmo_do_plano', ritmo({ teto_idiomas: PE.ADM.tetoIdiomas })); };
  PE.ACOES.admBlocoMin = function(b){ PE.ADM.blocoMin = +b.dataset.v; mudou('Blocos de ' + b.dataset.v + ' minutos. Os planos se refazem.', 'ritmo_do_plano', ritmo({ bloco_min: PE.ADM.blocoMin })); };


  // ── o edital em vigor: a chave REAL. O que se mexe aqui fica só nesta tela até o botão Publicar ──
  const ED0 = { saiu: false, ano: 2027, publicado: null, fase1: null, fase2: null };
  const salvo = function(){ return Object.assign({}, ED0, B.cfg.edital_aberto || {}); };
  const difere = function(){ return PE.canon(Object.assign({}, ED0, PE.ADM.edital)) !== PE.canon(salvo()); };
  // ao sair da aba (ou ir para a Sala), o rascunho não vai junto
  PE.largaEdital = function(){ if(!difere()) return; PE.ADM.edital = salvo(); PE.limpaCache(); if(PE.P) PE.recalcular(null, true); };
  const estDe = function(ano){ return (PE.CACD || []).find(function(x){ return x.ano === ano; }) || {}; };
  function datasDe(ed){ const e = estDe(ed.ano), f = ed.fase2 || e.fase2 || []; return { publicado: ed.publicado || e.edital, fase1: ed.fase1 || e.fase1, f2a: f[0], f2b: f[1] }; }
  ADM.edital = function(){
    const ed = PE.ADM.edital, est = estDe(ed.ano), dt = datasDe(ed), no = salvo(), mud = difere();
    const data = function(id, rot){ return '<div class="pe-campo"><label for="ed-' + id + '">' + rot + '</label><input class="pe-in" type="date" id="ed-' + id + '" value="' + (dt[id] || '') + '" data-muda="admEdData" data-v="' + id + '"' + (ed.saiu ? '' : ' disabled') + '></div>'; };
    let h = '<p class="pe-lead">Para o dia em que o edital sair: a contagem regressiva no Início, a prova no calendário e no Cronograma, a dica de reta final do dia e a escolha de entrar na reta final. Ligue a chave, confira as datas pelo Diário Oficial e veja o efeito no plano de um aluno. <b>Os alunos só veem depois do botão Publicar.</b></p>';
    h += '<div class="pe-aviso' + (no.saiu ? '' : ' at') + '" style="margin-bottom:1rem"><div><b>Para os alunos, agora:</b> ' + (no.saiu ? 'o edital do CACD ' + no.ano + ' saiu, e a 1ª fase é em ' + PE.dataCurta(datasDe(no).fase1) + '.' : 'o edital ainda não saiu. As datas das provas aparecem como estimadas.') + '</div></div>';
    h += '<div class="ini-card" style="max-width:760px"><div class="ini-card-h">O edital</div>' +
      '<label class="toggle" style="margin:.3rem 0 1rem"><input type="checkbox" data-muda="admEdSaiu"' + (ed.saiu ? ' checked' : '') + '><span class="toggle-track"><span class="toggle-thumb"></span></span><span>O edital do CACD ' + ed.ano + ' saiu</span></label>' +
      '<div class="pe-duas"><div class="pe-campo"><label for="ed-ano">Ano do concurso</label><input class="pe-in" type="number" min="2027" max="2045" id="ed-ano" value="' + ed.ano + '" data-muda="admEdAno"></div>' +
      data('publicado', 'Publicação do edital') + data('fase1', '1ª fase (TPS)') + data('f2a', '2ª fase: começa') + data('f2b', '2ª fase: termina') + '</div>' +
      '<p class="pe-mini" style="margin:.8rem 0 0">' + (est.oficial ? 'As datas de ' + ed.ano + ' são as oficiais.' : 'As datas que já vêm preenchidas são ESTIMADAS pelo calendário de 2026 (a mesma semana do ano). Com a chave ligada, troque cada uma pela do edital.') + '</p>' +
      (mud ? '<div class="pe-acts"><button class="btn-primary" data-acao="admEdPublica">Publicar para os alunos</button><button class="btn-ghost" data-acao="admEdLarga">Descartar a mudança</button><span class="pe-mini">Por enquanto, só você vê esta mudança.</span></div>' : '') + '</div>';
    // o que a pessoa vê
    h += efeito('no Início, no Cronograma e no calendário', function(){
      const a = PE.A(), pv = PE.provaDe(ed.ano), rf = PE.retaFinal(a, PE.P), ts = PE.temporadas(a, PE.P).filter(function(t){ return t.tipo !== 'previa' && t.tipo !== 'plano'; }).length, feitas = Math.max(a.temporadasFeitas || 0, ts);
      const tem = '<p class="pe-mini">' + esc(primeiro(a.nome)) + (feitas ? ' já terminou ' + feitas + (feitas === 1 ? ' temporada' : ' temporadas') : ' ainda não terminou uma temporada') + '. Uma temporada é uma passada inteira pelo edital: a reta final só aparece como escolha para quem já terminou pelo menos uma; na primeira passada, o plano segue.</p>';
      if(!ed.saiu || !pv) return '<div class="ini-card"><p class="pe-mini" style="margin-top:0">Sem o edital, o Início não mostra contagem regressiva, e o Cronograma mostra só a próxima prova, com "data estimada". Ligue a chave acima para ver o resto.</p>' + tem + '</div>';
      const dias = PE.difDias(PE.HOJE, pv.fase1);
      return '<div class="ini-card pe-ed-prev"><div class="pe-ed-cont"><span class="pe-ed-n">' + Math.max(0, dias) + '</span><span>' + (dias > 0 ? 'dias para a 1ª fase do CACD ' + pv.ano + ' · ' + PE.dataCurta(pv.fase1) : dias === 0 ? 'Hoje é a 1ª fase do CACD ' + pv.ano : 'A 1ª fase do CACD ' + pv.ano + ' já passou') + (mud ? ' <span class="pe-tag ex">ainda não publicado</span>' : '') + '</span></div>' +
        '<p class="pe-mini">2ª fase: ' + PE.dataCurta(pv.fase2[0]) + ' a ' + PE.dataCurta(pv.fase2[1]) + '. Edital publicado em ' + PE.dataCurta(pv.edital) + '.</p>' + tem +
        (rf ? '<div class="pe-aviso' + (rf.podeEntrar ? '' : ' at') + '" style="margin-top:.8rem"><div><b>' + esc(rf.porque) + '</b>' +
          (rf.podeEntrar && rf.oQueMuda ? '<ul class="pe-ed-muda">' + rf.oQueMuda.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '</div></div>' : '') + '</div>';
    }, ['O que o aluno vê', 'O que % vê']);
    return h;
  };
  const poeEd = function(m){ PE.ADM.edital = Object.assign({}, ED0, PE.ADM.edital, m); mudou(); };
  PE.ACOES.admEdSaiu = function(b){ poeEd({ saiu: b.checked }); };
  PE.ACOES.admEdAno = function(b){ poeEd({ ano: Math.max(2027, Math.min(2045, Math.round(+b.value || 2027))), publicado: null, fase1: null, fase2: null }); };
  PE.ACOES.admEdData = function(b){
    const v = b.value || null, k = b.dataset.v, dt = datasDe(PE.ADM.edital);
    if(k === 'f2a' || k === 'f2b') poeEd({ fase2: [k === 'f2a' ? v || dt.f2a : dt.f2a, k === 'f2b' ? v || dt.f2b : dt.f2b] }); else { const m = {}; m[k] = v; poeEd(m); }
  };
  PE.ACOES.admEdLarga = function(){ PE.ADM.edital = salvo(); mudou('Mudança descartada.'); };
  PE.ACOES.admEdPublica = function(){
    const ed = PE.ADM.edital, dt = datasDe(ed);
    if(ed.saiu && !(dt.publicado <= dt.fase1 && dt.fase1 < dt.f2a && dt.f2a <= dt.f2b)){ PE.toast('Confira as datas: edital, 1ª fase e 2ª fase precisam estar nesta ordem.'); return; }
    PE.modal(['Edital', ed.saiu ? 'Publicar o edital do CACD ' + ed.ano : 'Voltar para "ainda não saiu"'], '<p class="pe-lead">' + (ed.saiu ? 'Todo aluno com plano passa a ver a contagem regressiva, a prova no calendário e a escolha da reta final, com estas datas: edital em ' + PE.dataCurta(dt.publicado) + ', 1ª fase em ' + PE.dataCurta(dt.fase1) + ' e 2ª fase de ' + PE.dataCurta(dt.f2a) + ' a ' + PE.dataCurta(dt.f2b) + '. Confira pelo Diário Oficial antes.' : 'A contagem regressiva some do Início de todos os alunos, e as provas voltam a aparecer com data estimada.') + '</p>' +
      '<div class="pe-acts"><button class="btn-primary" data-acao="admEdPublicaOk">Publicar para todos</button><button class="btn-ghost" data-acao="fecharModal">Cancelar</button></div>');
  };
  PE.ACOES.admEdPublicaOk = function(){
    const ed = PE.ADM.edital, dt = datasDe(ed); PE.ACOES.fecharModal();
    // com o edital na rua, as datas vão escritas: uma estimativa que mudasse depois não mexe no que foi publicado
    const v = ed.saiu ? { saiu: true, ano: ed.ano, publicado: dt.publicado, fase1: dt.fase1, fase2: [dt.f2a, dt.f2b] } : Object.assign({}, ED0, { ano: ed.ano });
    PE.ADM.edital = v; mudou(ed.saiu ? 'Publicado: o edital do CACD ' + ed.ano + ' vale para todos os planos.' : 'Publicado: o edital ainda não saiu.', 'edital_aberto', v);
  };


  ADM.equacao = function(){
    const k = PE.ADM.coef, w = PE.ADM.pesoProva;
    const soma = function(l){ const t = Math.round(l.reduce(function(x, i){ return x + (k[i] || 0); }, 0) * 100); return '<p class="pe-mini" style="margin:.7rem 0 0">Soma: ' + t + '%' + (t === 100 ? '.' : '. O certo é 100%.') + '</p>'; };
    const campo = function(id, rot){ return '<div class="pe-campo" style="margin-top:.6rem"><label>' + rot + '</label><input class="pe-in" type="number" step="1" min="0" max="100" value="' + Math.round(k[id] * 100) + '" data-muda="admCoef" data-v="' + id + '"></div>'; };
    return '<p class="pe-lead">Os números da equação, em %. Cobrança e tamanho somam cada um 100% por dentro; o peso final mistura os dois. Mudou aqui, todos os planos se refazem. Embaixo, o efeito numa matéria, no plano de um aluno.</p>' +
      '<div class="pe-duas"><div class="ini-card"><div class="ini-card-h">Cobrança</div><div class="pe-duas">' + campo('h', 'Todas as provas') + campo('r10', 'Últimas 10') + campo('r5', 'Últimas 5') + campo('f', 'Constância') + '</div>' + soma(['h', 'r10', 'r5', 'f']) + '</div>' +
      '<div class="ini-card"><div class="ini-card-h">Tamanho e peso</div><div class="pe-duas">' + campo('v', 'Volume do conteúdo') + campo('e', 'Tamanho no edital') + campo('c', 'Peso: cobrança') + campo('s', 'Peso: tamanho') + '</div>' + soma(['v', 'e']).replace('Soma:', 'Volume e edital:') + soma(['c', 's']).replace('Soma:', 'Cobrança e tamanho:') + '</div></div>' +
      '<div class="ini-card" style="margin-top:1rem"><div class="ini-card-h">Peso de cada matéria na 1ª fase<span class="ini-hint">média das duas fases de 2026</span></div><div class="pe-tres">' +
      Object.keys(w).map(function(s){ return '<div class="pe-campo" style="margin-top:.4rem"><label>' + esc(s === 'LP' ? 'Português' : PE.NOME[s] || s) + '</label><input class="pe-in" type="number" step="0.1" value="' + dec(w[s] * 100).replace(',', '.') + '" data-muda="admPeso" data-v="' + s + '"></div>'; }).join('') + '</div></div>' +
      efeito('o peso de cada tema, numa matéria', function(){ const a = PE.A(), v = ST.macroVer && PE.P.filas[ST.macroVer] ? ST.macroVer : PE.MATS.find(function(s){ return PE.P.filas[s]; }); return v ? PE.equacaoHtml(a, PE.P, v, true) : '<p class="pe-mini">Este plano ainda não tem horas na semana.</p>'; });
  };
  PE.ACOES.admCoef = function(b){ PE.ADM.coef[b.dataset.v] = Math.max(0, Math.min(100, +b.value || 0)) / 100; const c = {}; ['h', 'r10', 'r5', 'f', 'v', 'e', 'c', 's'].forEach(function(k){ if(PE.ADM.coef[k] != null) c[k] = PE.ADM.coef[k]; }); mudou('Equação salva. Os planos se refazem.', 'equacao', equacao({ coef: c })); };
  PE.ACOES.admPeso = function(b){ PE.ADM.pesoProva = Object.assign({}, PE.ADM.pesoProva); PE.ADM.pesoProva[b.dataset.v] = Math.max(0, Math.round((+b.value || 0) * 100) / 10000); mudou('Peso salvo. Os planos se refazem.', 'equacao', equacao({ peso_prova: PE.ADM.pesoProva })); };

  // ── o Guia dos Aprovados (etapa 6): uma ficha por ano; a que está em uso aparece no formulário, no Meu plano e nos PDFs novos ──
  const G = PE.GUIA, guiaCfg = function(){ return clona(B.cfg.guia_aprovados) || G.padrao(); };
  const numG = function(v){ const x = parseFloat(String(v == null ? '' : v).replace(/\s|%/g, '').replace(',', '.')); return isFinite(x) && x >= 0 ? Math.round(x * 100) / 100 : null; };
  const mostra = function(x){ return x == null ? '' : String(x).replace('.', ','); };
  // grava a ficha inteira. Na ficha em uso, o que se corrige já vale para todos; nas outras, só quando alguém clicar em "Usar este guia"
  function guiaSalva(c, msg){ D.GUIA = c; fica(PE.render); return salva('guia_aprovados', c, msg); }
  const guiaMuda = function(f, msg){ const c = guiaCfg(), y = guiaAno(c); f(c.anos[y]); guiaSalva(c, msg || (y === c.usado ? 'Guia ' + y + ' corrigido. Já vale para todos.' : 'Ficha de ' + y + ' salva. Ainda não vale para os planos.')); };
  const guiaAno = function(c){ return c.anos[ST.guiaAno] ? +ST.guiaAno : c.usado; };
  ADM.guia = function(){
    const c = guiaCfg(), y = guiaAno(c), f = c.anos[y], usa = y === c.usado, cf = G.confere(f), anos = Object.keys(c.anos).map(Number).sort().reverse(), ST_ = ST.guiaMais = ST.guiaMais || {};
    const inp = function(k, v, rot, w, aj){ return '<div class="pe-campo"><label>' + esc(rot) + '</label><input class="pe-in" style="max-width:' + (w || 130) + 'px" value="' + esc(mostra(v)) + '" data-muda="guiaCampo" data-v="' + k + '" aria-label="' + esc(rot) + '"' + (w ? '' : ' inputmode="decimal"') + '>' + (aj ? '<span class="field-help">' + aj + '</span>' : '') + '</div>'; };
    const cartao = function(x){
      const v = f[x.k], pct = x.tipo === 'pct' || x.tipo === 'linhasPct', un = pct ? '%' : 'pessoas'; let corpo, soma = 0;
      if(x.l) corpo = '<div class="pe-gf">' + x.l.map(function(l){ const n = v && v[l[0]]; soma += n || 0; return '<label><span>' + esc(l[1]) + '</span><input class="pe-in pe-num" inputmode="decimal" value="' + mostra(n) + '" data-muda="guiaNum" data-v="' + x.k + '|' + l[0] + '"></label>'; }).join('') + '</div>';
      else {
        const L = (v || []).slice(), q = L.length; for(let i = 0; i < Math.max(ST_[y + x.k] || 0, q ? 0 : 1); i++) L.push(['', null]);
        corpo = '<div class="pe-gl">' + L.map(function(l, i){ soma += +l[1] || 0; return '<div><input class="pe-in" value="' + esc(l[0]) + '" aria-label="' + esc(x.rot) + '" placeholder="' + esc(x.rot) + '" maxlength="80"' + (x.num ? ' inputmode="numeric"' : '') + ' data-muda="guiaLinha" data-v="' + x.k + '|' + i + '|0"><input class="pe-in pe-num" inputmode="decimal" value="' + mostra(l[1]) + '" aria-label="' + (pct ? 'Porcentagem' : 'Pessoas') + '" data-muda="guiaLinha" data-v="' + x.k + '|' + i + '|1">' + (i < q ? '<a class="pe-link" role="button" tabindex="0" data-acao="guiaTira" data-v="' + x.k + '|' + i + '">tirar</a>' : '<span></span>') + '</div>'; }).join('') + '</div><div class="pe-acts" style="margin-top:.6rem"><button class="btn-ghost pe-sm" data-acao="guiaMais" data-v="' + x.k + '">Mais uma linha</button></div>';
      }
      const tot = Math.round(soma * 10) / 10, ruim = soma && !x.livre && (pct ? Math.abs(soma - 100) > 1.5 : f.respostas && soma > f.respostas);
      return '<div class="ini-card"><div class="ini-card-h">' + esc(x.t) + '<span class="ini-hint">' + un + (x.obr ? ' · obrigatório' : '') + '</span></div>' + corpo + '<p class="pe-mini' + (ruim ? ' pe-erro' : '') + '" style="margin:.7rem 0 0">' + (soma && !x.livre ? 'Soma: ' + mostra(tot) + (pct ? '%' : tot === 1 ? ' pessoa' : ' pessoas') + (ruim ? (pct ? '. O certo é 100%.' : ', e só ' + f.respostas + ' responderam.') : '.') + ' ' : '') + 'Aparece: ' + esc(x.usa) + '.</p></div>';
    };
    let h = '<p class="pe-lead">Uma ficha por ano do Guia dos Aprovados. Quando sair o próximo, crie a ficha dele, digite os números, confira a prévia e clique em <b>Usar este guia</b>: o formulário, o Meu plano e os PDFs novos passam a mostrar os números dele. Os anos antigos ficam guardados e formam o gráfico da média de cada turma. Um PDF já baixado não muda.</p>';
    h += '<div class="seg pe-gseg">' + anos.map(function(a){ return '<button class="seg-btn' + (a === y ? ' is-active' : '') + '" data-acao="guiaAbre" data-v="' + a + '">' + a + (a === c.usado ? ' · em uso' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="pe-acts" style="margin:.2rem 0 1.4rem"><input class="pe-in pe-num" id="guiaNovoAno" style="width:92px" inputmode="numeric" maxlength="4" placeholder="' + (Math.max.apply(null, anos) + 1) + '" aria-label="Ano do guia novo"><button class="btn-secondary btn-sm" data-acao="guiaNovo">Criar a ficha de um ano</button></div>';
    h += '<div class="ini-card pe-gcab"><div><b>Guia ' + y + '</b><p class="pe-mini" style="margin:.2rem 0 0">' + (usa ? 'É o guia em uso. O que você corrigir aqui já vale para todos.' : cf.falta.length ? 'Faltam, para poder usar: ' + esc(cf.falta.join('; ')) + '. Enquanto isso, a média de anos, se houver, já aparece no gráfico das turmas anteriores.' : 'A ficha tem o que precisa. Confira a prévia, no fim da página, antes de usar.') + '</p>' +
      (cf.avisos.length ? '<p class="pe-mini pe-erro" style="margin:.4rem 0 0">Confira: ' + esc(cf.avisos.join('; ')) + '.</p>' : '') + '</div>' +
      (usa ? '<span class="pe-tag">em uso</span>' : '<div class="pe-acts" style="margin:0"><button class="btn-primary btn-sm" data-acao="guiaUsa"' + (cf.falta.length ? ' disabled' : '') + '>Usar este guia</button><button class="btn-ghost pe-sm" data-acao="guiaApaga">Apagar a ficha</button></div>') + '</div>';
    h += PE.sec('A ficha de ' + y, 'o que ficar em branco não aparece');
    h += '<div class="pe-gfichas"><div class="ini-card"><div class="ini-card-h">O básico<span class="ini-hint">as duas primeiras são obrigatórias</span></div><div class="pe-duas">' + inp('respostas', f.respostas, 'Quantas pessoas responderam') + inp('media', f.media, 'Média de anos até passar') + '</div><div class="pe-duas">' +
      inp('ate', f.ate, 'Média, até (só se for uma faixa)') + inp('idade', f.idade, 'Idade média') + '</div><div class="pe-duas">' + inp('paginas', f.paginas, 'Páginas do guia', 200, 'Ex.: 13-17. Sai na fonte dos gráficos.') + inp('paginaMedia', f.paginaMedia, 'Página da média de anos', 200) + '</div>' +
      '<div class="pe-duas">' + inp('exterior', f.exterior, 'Estudaram no exterior (pessoas)') + inp('nota', f.nota, 'Observação da média', 420, 'Ex.: quem não trabalhou levou 3,5 anos e quem trabalhou, 5,3') + '</div></div>';
    h += '<div class="ini-card"><div class="ini-card-h">Os mitos e a virada<span class="ini-hint">no PDF</span></div><div class="pe-campo"><label>Mitos que atrapalharam, um por linha</label><textarea class="pe-in" style="min-height:120px" data-muda="guiaCampo" data-v="mitos" aria-label="Mitos">' + esc((f.mitos || []).join('\n')) + '</textarea></div>' +
      '<div class="pe-campo"><label>O ponto de virada mais citado</label><input class="pe-in" maxlength="200" value="' + esc(f.virada || '') + '" data-muda="guiaCampo" data-v="virada" aria-label="Ponto de virada"><span class="field-help">Completa a frase "E o que mais citaram como ponto de virada…". Ex.: foram os flashcards e a revisão sistemática, espaçada</span></div></div>';
    h += G.campos.map(cartao).join('') + '</div><p class="pe-mini" style="margin:.9rem 0 0">Orientação sexual e identidade de gênero, que o guia também traz, ficam de fora: a plataforma não pergunta nem mostra.</p>';
    G.ver = y; G.verCfg = c;
    try{
      const g = G.frases(), vazia = !G.itens(null, null).length;
      h += efeito('com os números de ' + y, function(){ return vazia ? '' : G.html(PE.A(), PE.P, { previa: true }); }, ['Prévia', 'Prévia no plano de %'], function(){ return vazia ? '<p class="pe-mini">A prévia aparece quando a ficha tiver os primeiros números.</p>' : G.html(null, null, { previa: true }); });
      if(!vazia && f.media) h += PE.sec('As frases que mudam', 'formulário, Meu plano e PDF') + '<div class="ini-card"><ul class="pe-lista">' + [g.abre, g.trabalho, g.naoPassei, g.serieNota].filter(Boolean).map(function(x){ return '<li><span class="pe-grow">' + esc(x) + '</span></li>'; }).join('') + '</ul></div>';
    } finally { G.ver = null; G.verCfg = null; }
    return h;
  };
  PE.ACOES.guiaAbre = function(b){ ST.guiaAno = +b.dataset.v; fica(PE.render); };
  PE.ACOES.guiaNovo = function(){
    const c = guiaCfg(), e = PE.$('#guiaNovoAno'), y = Math.round(+(e.value || e.placeholder)), hoje = +PE.HOJE.slice(0, 4);
    if(!(y >= 2003 && y <= hoje + 1)){ PE.toast('Escreva o ano do guia, com quatro números.'); return; }
    if(c.anos[y]){ ST.guiaAno = y; fica(PE.render); PE.toast('A ficha de ' + y + ' já existe. Abri ela aqui.'); return; }
    c.anos[y] = {}; ST.guiaAno = y; e._digitando = false; guiaSalva(c, 'Ficha de ' + y + ' criada. Agora é só digitar os números.');
  };
  PE.ACOES.guiaCampo = function(b){
    const k = b.dataset.v, txt = b.value.trim();
    guiaMuda(function(f){
      const v = k === 'mitos' ? txt.split('\n').map(function(x){ return x.trim().replace(/[;.]$/, ''); }).filter(Boolean) : ['paginas', 'paginaMedia', 'nota', 'virada'].indexOf(k) >= 0 ? txt.replace(/\.$/, '') : numG(txt);
      if(v == null || v === '' || (Array.isArray(v) && !v.length) || v === 0) delete f[k]; else f[k] = v; if(k === 'media') delete f.cerca;
    });
  };
  PE.ACOES.guiaNum = function(b){
    const p = b.dataset.v.split('|'), v = numG(b.value);
    guiaMuda(function(f){ const o = f[p[0]] = f[p[0]] || {}; if(v == null) delete o[p[1]]; else o[p[1]] = v; if(!Object.keys(o).length) delete f[p[0]]; });
  };
  PE.ACOES.guiaLinha = function(b){
    const p = b.dataset.v.split('|'), i = +p[1], c = guiaCfg(), y = guiaAno(c), nova = i >= (c.anos[y][p[0]] || []).length, nome = p[2] === '0';
    const v = nome ? b.value.trim() : numG(b.value);
    // a linha nova só é gravada quando tem o nome e o número
    if(nova){
      const linha = b.parentNode.querySelectorAll('input'), n = linha[0].value.trim(), q = numG(linha[1].value); if(!n || !q) return;
      linha[0]._digitando = linha[1]._digitando = false; const k = y + p[0]; if(ST.guiaMais[k]) ST.guiaMais[k]--;
      guiaMuda(function(f){ (f[p[0]] = f[p[0]] || []).push([n, q]); }); return;
    }
    guiaMuda(function(f){ if(nome && !v) return; f[p[0]][i][nome ? 0 : 1] = v || 0; });
  };
  PE.ACOES.guiaMais = function(b){ const k = guiaAno(guiaCfg()) + b.dataset.v; ST.guiaMais[k] = (ST.guiaMais[k] || 0) + 1; fica(PE.render); const l = PE.$$('[data-muda="guiaLinha"]').filter(function(x){ return x.dataset.v.indexOf(b.dataset.v + '|') === 0 && /\|0$/.test(x.dataset.v); }); if(l.length) l[l.length - 1].focus({ preventScroll: true }); };
  PE.ACOES.guiaTira = function(b){ const p = b.dataset.v.split('|'); guiaMuda(function(f){ f[p[0]].splice(+p[1], 1); if(!f[p[0]].length) delete f[p[0]]; }); };
  PE.ACOES.guiaUsa = function(){
    const c = guiaCfg(), y = guiaAno(c), cf = G.confere(c.anos[y]); if(cf.falta.length) return;
    PE.modal(['Guia dos Aprovados', 'Usar o guia de ' + y + '?'], '<p>O formulário, o Meu plano de cada pessoa e os PDFs novos passam a mostrar os números de ' + y + '. Os PDFs que já foram baixados não mudam. O guia de ' + c.usado + ' continua guardado, e a média dele segue no gráfico das turmas.</p>' +
      (cf.avisos.length ? '<p class="pe-erro">Antes, confira: ' + esc(cf.avisos.join('; ')) + '.</p>' : '') + '<div class="pe-acts"><button class="btn-primary btn-sm" data-acao="guiaUsaSim" data-v="' + y + '">Usar o guia de ' + y + '</button><button class="btn-ghost pe-sm" data-acao="fecharModal">Voltar à prévia</button></div>');
  };
  PE.ACOES.guiaUsaSim = function(b){ const c = guiaCfg(), y = +b.dataset.v, de = c.usado; PE.ACOES.fecharModal(); if(!c.anos[y] || G.confere(c.anos[y]).falta.length) return; c.usado = y; guiaSalva(c, 'Pronto: o guia de ' + y + ' vale para todos, no lugar do de ' + de + '.'); };
  PE.ACOES.guiaApaga = function(){
    const y = guiaAno(guiaCfg());
    PE.modal(['Guia dos Aprovados', 'Apagar a ficha de ' + y + '?'], '<p>Os números de ' + y + ' saem do painel e do gráfico das turmas. O guia em uso não muda. Logo depois de apagar, ainda dá para desfazer pelo aviso no alto da página.</p><div class="pe-acts"><button class="btn-primary btn-sm" data-acao="guiaApagaSim" data-v="' + y + '">Apagar a ficha</button><button class="btn-ghost pe-sm" data-acao="fecharModal">Voltar</button></div>');
  };
  PE.ACOES.guiaApagaSim = function(b){ const c = guiaCfg(), y = +b.dataset.v; PE.ACOES.fecharModal(); if(y === c.usado || !c.anos[y]) return; delete c.anos[y]; ST.guiaAno = c.usado; guiaSalva(c, 'Ficha de ' + y + ' apagada.'); };
})();
