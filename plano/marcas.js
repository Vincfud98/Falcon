/* Falcon · Plano de estudos · o que a pessoa fez (12/12/2026, etapa 3). Marcar como feito, feito em parte, não deu, estudei a
   mais e adiantar; o que se marca sozinho (o tempo na unidade, as questões e os flashcards); e o fechamento do dia que
   passou. Cada dia é uma linha de aluno.plano_dias (SQL 225) e, aqui, a.reg[dia] = { marcas, foto, obs, registrado, fechado }.
   Vem depois de casca.js e antes das telas. */
(function(){
  'use strict';
  const PE = window.PlanoPE, D = window.PlanoDados, ctx = D.ctx, M = PE.M, ST = PE.ST, hm = PE.hm, esc = PE.esc;
  const clona = function(x){ return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); };
  const seg = function(k){ return M.iso(M.soma(M.D(k), 1)); };
  const nomeCurto = PE.nomeCurto = function(sig){ return (PE.NOME[sig] || sig).split(' · ')[0]; };
  PE.FEITO = {};            // aluno._plano_feito: { dia: { un: { unidade: minutos }, qu: { unidade: [itens, fora dela] }, qt: { tema: [itens, fora] }, fl: [minutos, cartões] } }

  // o plano pedido, liberado ou reaberto pela diretora já vale no dia a dia; o rascunho, não
  PE.valendo = function(a){ return ['revisao', 'liberado', 'reaberto'].indexOf(((a || {}).pedido || {}).status) >= 0; };
  PE.podeMarcar = function(a){ return !!(a && a.reg && PE.valendo(a) && PE.temHoras(a) && a.inicio <= PE.HOJE); };
  // em que pé está a sessão: f feita · p em parte · n não deu · s passou sem marcar · '' por fazer
  PE.estadoDe = function(s, k, i){
    if(s.naoDeu) return 'n';
    if(s.emParte != null) return 'p';
    if(s.feito || s.extra) return 'f';
    if(k === PE.HOJE){ const au = PE.autoDe(s, k, i); return au && au.completo ? 'f' : ''; }
    return k < PE.HOJE ? (s.sem ? 's' : 'f') : '';
  };
  // o que estava planejado na sessão (num dia que passou, o que ficou por fazer está em s.plano)
  PE.comoPlanejada = function(s){ return s.plano && s.plano.length && !s.itens.length ? Object.assign({}, s, { itens: s.plano }) : s; };

  // ── 1) MARCAR SOZINHO: o que a pessoa fez na Falcon, sessão por sessão ──
  // O tempo é o da plataforma (estar na unidade certa); as questões, as respondidas no dia, na unidade ou no Banco. O que
  // uma sessão usou não conta de novo na outra. tg = os minutos que já estão (ou deviam estar) nos gráficos de estudo.
  const DA_UN = { leitura: 1, aula: 1, questoes: 1, brainstorm: 1, discursiva: 1 }, POR_TEMA = { itens: 1, diag: 1, questoes: 1 };
  // só o que dá para abrir e fazer na Falcon: a unidade publicada e, para os temas, o Banco de questões
  const idUn = function(t){ const c = t.un ? [t.sig + ' ' + t.un, (PE.SIG[t.sig] || t.sig) + ' ' + t.un].find(function(x){ return D.UN_ID[x] && (D.AULAS_UN[x] || {}).url; }) : null; return c ? D.UN_ID[c] : null; };
  const metaItens = function(it, r){
    const tot = it.t.itens || 0, i0 = Math.min(tot, Math.floor((it.de || 0) * 60 / r.item) + 1), i1 = it.ate >= it.t.min - 0.5 || it.ate == null ? tot : Math.max(i0, Math.min(tot, Math.floor(it.ate * 60 / r.item)));
    return Math.max(1, i1 - i0 + 1);
  };
  const tira = function(par, n){ if(!par) return [0, 0]; const feitos = Math.min(par[0], n), dentro = Math.min(Math.max(0, par[0] - par[1]), feitos), fora = feitos - dentro; par[0] -= feitos; par[1] -= fora; return [feitos, fora]; };
  // as questões do bloco inteiro (a revisão) podem ser de vários temas do edital
  const tiraTemas = function(qt, temas, n){ return temas.reduce(function(o, c){ const x = tira(qt[c], n - o[0]); return [o[0] + x[0], o[1] + x[1]]; }, [0, 0]); };
  function avalia(s, pote, a, dia){
    const r = a.ritmo;
    if(s.sig === 'FC'){
      if(a.flash !== 'falcon') return null;
      const m = Math.min(s.min, pote.fl[0]), zerou = pote.fl[1] > 0 && dia === PE.HOJE && PE.NUM && PE.NUM.flash === 0; pote.fl[0] -= m;
      return { tipo: 'flash', meta: s.min, feitos: m, completo: m >= s.min - 1 || zerou, min: m, tg: m, zerou: zerou };
    }
    const its = (s.plano || s.itens).filter(function(it){ return it.t.tipo !== 'marco' && it.min > 0; });
    if(s.fixo || s.extra || !its.length) return null;
    const uns = {}, ordem = []; let soItens = true, meta = 0, feitos = 0, min = 0, tg = 0, total = 0, mede = false;
    for(let j = 0; j < its.length; j++){
      const it = its[j], t = it.t, id = DA_UN[t.tipo] ? idUn(t) : null; total += it.min;
      if(id){ const u = uns[id] = uns[id] || (ordem.push(id), { sig: t.sig, un: t.un, texto: 0, q: [] }); if(t.tipo === 'questoes') u.q.push(it); else { u.texto += it.min; soItens = false; } if(t.tipo !== 'brainstorm' && t.tipo !== 'discursiva') mede = true; }
      else if(POR_TEMA[t.tipo] && a.banco && t.itens && t.macro && !t.un){ uns['t' + j] = { tema: t.refaz ? t.temas : [t.macro], q: [it], texto: 0 }; ordem.push('t' + j); mede = true; }
      else return null;                          // o livro, a redação, a revisão: só a pessoa sabe se fez
    }
    if(!mede) return null;
    ordem.forEach(function(id){
      const u = uns[id]; let q = 0, dentro = 0, qMin = 0;
      u.q.forEach(function(it){
        const n = metaItens(it, r), x = u.tema ? tiraTemas(pote.qt, u.tema, n) : tira(pote.qu[id], n);
        if(!u.tema && it.t.macro) tira(pote.qt[it.t.macro], x[0]);
        meta += n; feitos += x[0]; q += x[0] / n * it.min; qMin += it.min; dentro += x[0] - x[1]; tg += x[1] * r.item / 60;
      });
      const T = u.tema ? 0 : pote.un[id] || 0, tq = Math.min(T, dentro * r.item / 60);
      // com texto ou aula na sessão, o tempo inteiro na unidade também vale (a pessoa resolve enquanto lê)
      const usa = u.texto ? Math.min(T, u.texto + qMin) : tq;
      min += Math.min(u.texto + qMin, u.texto ? Math.max(Math.min(u.texto, T - tq) + q, usa) : q); tg += usa; if(!u.tema) pote.un[id] = T - usa;
    });
    const onde = ordem.filter(function(id){ return uns[id].un; }).map(function(id){ return (PE.SIG[uns[id].sig] || uns[id].sig) + ' ' + uns[id].un; });
    const naUn = !onde.length ? 'no Banco de questões, ' + (ordem.some(function(id){ return uns[id].tema.length > 1; }) ? 'nos temas desta tarefa' : 'no tema desta tarefa') : onde.length > 1 ? 'nas unidades ' + onde.slice(0, -1).join(', ') + ' e ' + onde[onde.length - 1] : 'na unidade ' + onde[0];
    if(soItens) return { tipo: 'questoes', meta: meta, feitos: feitos, completo: feitos >= meta, min: min, tg: Math.min(s.min, tg), onde: naUn };
    const alvo = Math.round(total);
    return { tipo: 'tempo', meta: alvo, feitos: Math.min(alvo, Math.round(min)), completo: min >= total - 1, min: min, tg: Math.min(s.min, tg), onde: naUn };
  }
  PE.avaliaDia = function(d, fe, a){
    const x = clona(fe || {}), pote = { un: x.un || {}, qu: x.qu || {}, qt: x.qt || {}, fl: x.fl || [0, 0] };
    return d.sessoes.map(function(s){ return avalia(s, pote, a, d.data); });
  };
  let visto = {};
  const deHoje = function(){
    const fe = PE.FEITO[PE.HOJE];
    if(visto.P !== PE.P || visto.fe !== fe || visto.hoje !== PE.HOJE){ const d = PE.P && PE.diaDe(PE.HOJE); visto = { P: PE.P, fe: fe, hoje: PE.HOJE, l: d ? PE.avaliaDia(d, fe, PE.A()) : [] }; }
    return visto.l;
  };
  PE.autoDe = function(s, k, i){
    if(k !== PE.HOJE || s.extra || s.naoDeu || s.emParte != null || (s.feito && !s.auto) || !PE.podeMarcar(PE.A())) return null;
    return deHoje()[i] || null;
  };
  PE.autoStatus = function(s, k, i){
    const au = PE.autoDe(s, k, i); if(!au) return '';
    const pct = Math.min(100, Math.round(au.feitos / au.meta * 100)), it = function(n){ return n === 1 ? '1 item' : n + ' itens'; };
    const txt = au.tipo === 'flash' ? (au.completo ? 'Marcado sozinho: ' + (au.zerou ? 'os flashcards de hoje estão em dia' : hm(au.meta) + ' de flashcards na Falcon') : au.feitos ? 'Em parte: ' + hm(au.feitos) + ' de ' + hm(au.meta) + ' · faltam ' + hm(au.meta - au.feitos) : 'Ainda nada nos flashcards de hoje: ao praticar na Falcon, conta sozinho')
      : au.tipo === 'questoes' ? (au.completo ? 'Marcado sozinho: ' + (au.meta === 1 ? 'o item resolvido ' : 'os ' + au.meta + ' itens resolvidos ') + au.onde : au.feitos ? 'Em parte: ' + au.feitos + ' de ' + it(au.meta) + ' · ' + (au.meta - au.feitos === 1 ? 'falta 1' : 'faltam ' + (au.meta - au.feitos)) : 'Ainda nada ' + au.onde + ': ao resolver, conta sozinho')
      : (au.completo ? 'Marcado sozinho: ' + hm(au.meta) + ' ' + au.onde : au.feitos ? 'Em parte: ' + hm(au.feitos) + ' de ' + hm(au.meta) + ' ' + au.onde + ' · faltam ' + hm(au.meta - au.feitos) : 'Ainda nada ' + au.onde + ': ao estudar lá, o tempo conta sozinho');
    return '<div class="pe-auto' + (au.completo ? ' ok' : au.feitos ? ' parte' : '') + '"><i style="--p:' + (au.completo ? 100 : pct) + '%"></i><span>' + esc(txt) + '</span></div>';
  };

  // ── 2) A MARCA ──
  // b = onde o tempo entra nos gráficos: a matéria, os flashcards, a revisão ou o simulado
  const gaveta = function(sig){ if(sig === 'FC') return 'flash'; if(sig === 'EVO' || sig === 'REV') return 'revisao'; if(sig === 'SIM' || sig === 'CACD') return 'simulado'; const id = D.SIG_ID[PE.SIG[sig] || sig]; return id != null ? String(id) : undefined; };
  PE.marcaDe = function(s, e, mais, fechado){
    const its = s.plano || s.itens, m = { e: e, min: e === 'n' ? 0 : s.min, tg: e === 'n' ? 0 : s.min, b: gaveta(s.sig) };
    if(!m.b) delete m.b;
    if(its.length && !fechado){ m.it = its.map(PE.compacta); m.min0 = s.min; m.sig = s.sig; if(s.de) m.de = s.de; }
    if(s.simulado || s.sim) m.sim = s.simulado || s.sim;
    return Object.assign(m, mais);
  };
  const F = { fila: [], fechar: [], indo: null, t: null, erros: 0, viu: 0 };
  const CHAVE = 'ubique.plano.marcas';           // sai no logout, como tudo que começa com "ubique."
  const guardado = function(){ try { return window.AuthLembrar && !window.AuthLembrar.ligado() ? sessionStorage : localStorage; } catch(_){ return null; } };
  function guarda(){ try { const g = guardado(); if(!g) return; if(F.fila.length) g.setItem(CHAVE, JSON.stringify({ plano: PE.planoId(), fila: F.fila })); else g.removeItem(CHAVE); } catch(_){} }
  function aplica(a, x){
    const r = a.reg[x.dia] = Object.assign({ marcas: {} }, a.reg[x.dia]), mk = Object.assign({}, r.marcas);
    Object.keys(x.marcas || {}).forEach(function(c){ if(x.marcas[c]) mk[c] = x.marcas[c]; else delete mk[c]; });
    r.marcas = mk;
    if(x.obs != null) r.obs = x.obs.trim() || null;
    if(x.registrar) r.registrado = true;
    if(r.fechado) PE.mexeuNoPassado();
  }
  // muda na tela na hora e manda para o banco; sem internet, espera na fila (guardada no aparelho) e vai depois
  PE.marca = function(dia, marcas, opt){
    const a = PE.A(), x = clona(Object.assign({ dia: dia, marcas: marcas || {} }, opt));
    if(!a.comecou) a.comecou = PE.HOJE;
    aplica(a, x); if(ctx.soLer) return;          // na Sala da diretora e no plano de exemplo a marca fica só na tela
    F.fila.push(x); guarda();
    clearTimeout(F.t); F.t = setTimeout(PE.enviaMarcas, 500);
  };
  // ao abrir: o que ficou por mandar (nesta aba ou da última vez neste aparelho) entra por cima do que veio do banco
  PE.retomaMarcas = function(){
    if(ctx.soLer) return;
    if(!F.fila.length){ try { const g = guardado(), v = g && JSON.parse(g.getItem(CHAVE) || 'null'); if(v && v.plano === PE.planoId() && Array.isArray(v.fila)) F.fila = v.fila; } catch(_){} }
    const a = PE.A(); if(!PE.valendo(a)){ F.fila = []; return; }
    F.fila.forEach(function(x){ aplica(a, x); });
    if(F.fila.length){ clearTimeout(F.t); F.t = setTimeout(PE.enviaMarcas, 500); }
  };
  // o dia como ficou no banco (outro aparelho pode ter marcado também); devolve se mudou alguma coisa aqui
  const limpo = function(r){ return PE.canon({ marcas: (r || {}).marcas || {}, foto: (r || {}).foto || null, obs: (r || {}).obs || null, registrado: !!(r || {}).registrado, fechado: !!(r || {}).fechado }); };
  function recebe(d){
    const a = PE.A(); if(!d || F.fila.concat(F.fechar).some(function(x){ return x.dia === d.dia; })) return false;
    const r = { marcas: d.marcas || {}, foto: d.foto || null, obs: d.obs || null, registrado: !!d.registrado, fechado: !!d.fechado };
    if(limpo(r) === limpo(a.reg[d.dia])) return false;
    a.reg[d.dia] = r; if(r.fechado) PE.mexeuNoPassado(); return true;
  }
  const recusa = function(e){ return ['22023', '42501', 'P0002', '23514', '22P02'].indexOf(e && e.code) >= 0; };
  PE.paraMarcas = function(){ clearTimeout(F.t); F.fila = []; F.fechar = []; };
  PE.faltaMarcar = function(){ return F.fila.length + F.fechar.length; };
  PE.enviaMarcas = function(){
    clearTimeout(F.t);
    if(ctx.soLer){ F.fila = []; F.fechar = []; return Promise.resolve(true); }
    if(F.indo) return F.indo;
    if(!F.fila.length && !F.fechar.length) return Promise.resolve(true);
    const id = PE.planoId(), q = ctx.sb.schema('aluno'); let mudou = false, tempo = false, nao = null;
    F.indo = (async function(){
      while(F.fila.length){
        const dia = F.fila[0].dia, lote = F.fila.filter(function(x){ return x.dia === dia; }), j = { marcas: {}, obs: null, registrar: false };
        lote.forEach(function(x){ Object.assign(j.marcas, x.marcas); if(x.obs != null) j.obs = x.obs; j.registrar = j.registrar || !!x.registrar; });
        const r = await q.rpc('plano_marcar', { p_plano: id, p_dia: dia, p_marcas: j.marcas, p_obs: j.obs, p_registrar: j.registrar });
        if(r.error && !recusa(r.error)) throw r.error;
        F.fila = F.fila.filter(function(x){ return lote.indexOf(x) < 0; }); guarda();
        if(r.error){ nao = r.error; continue; }
        if(Object.keys(j.marcas).length) tempo = true;
        mudou = recebe(r.data) || mudou;
      }
      while(F.fechar.length){
        const lote = F.fechar.slice(0, 40), r = await q.rpc('plano_fechar', { p_plano: id, p_dias: lote });
        if(r.error && !recusa(r.error)) throw r.error;
        F.fechar = F.fechar.filter(function(x){ return lote.indexOf(x) < 0; });
        if(r.error){ nao = r.error; continue; }
        if(lote.some(function(x){ return Object.keys(x.marcas).length; })) tempo = true;
        (r.data || []).forEach(function(d){ mudou = recebe(d) || mudou; });
      }
    })().then(function(){
      F.indo = null; F.erros = 0;
      if(nao){ console.warn('[plano]', nao.message); PE.toast(nao.code === '22023' ? nao.message : 'Esta marcação não foi aceita. Recarregue a página e tente de novo.'); }
      if(mudou) refaz();
      if(tempo) document.dispatchEvent(new CustomEvent('ubq:study-changed', { detail: { origem: 'plano' } }));
      if(F.fila.length) F.t = setTimeout(PE.enviaMarcas, 500);
      return true;
    }, function(e){
      F.indo = null; F.erros++; console.warn('[plano]', e && e.message);
      if(F.erros === 1 && F.fila.length) PE.toast('Sem conexão agora: a sua marcação está guardada neste aparelho e vai sozinha quando a internet voltar.');
      F.t = setTimeout(PE.enviaMarcas, Math.min(60000, 4000 * F.erros));
      return false;
    });
    return F.indo;
  };

  // ── 3) O DIA DE HOJE: o que já está completo se marca ──
  PE.autoHoje = function(){
    const a = PE.A(), d = PE.podeMarcar(a) && PE.P ? PE.diaDe(PE.HOJE) : null; if(!d) return false;
    const novas = {};
    deHoje().forEach(function(au, i){ const s = d.sessoes[i]; if(au && au.completo && !s.feito) novas[s.ch] = PE.marcaDe(s, 'f', { auto: 1, tg: Math.round(au.tg) }); });
    if(!Object.keys(novas).length) return false;
    PE.marca(PE.HOJE, novas); PE.recalcular(null, true); return true;
  };
  function refaz(motivo){ const y = window.scrollY; PE.recalcular(motivo || null, true); PE.autoHoje(); PE.render(); window.scrollTo(0, y); }
  // pergunta ao servidor o que a pessoa fez hoje (ao voltar de uma unidade, do Banco ou dos flashcards)
  PE.atualiza = function(logo){
    const a = PE.A(); if(ctx.soLer || !a || !PE.podeMarcar(a) || (!logo && Date.now() - F.viu < 10000)) return Promise.resolve(false);
    const hoje = PE.HOJE; F.viu = Date.now();
    return Promise.resolve(ctx.sb.schema('aluno').rpc('plano_feito', { p_desde: hoje })).then(function(r){
      if(r.error) throw r.error;
      const n = (r.data || {})[hoje] || {}, f = ctx.flash(), fl = PE.NUM && PE.NUM.flash !== f;
      if(hoje !== PE.HOJE || (PE.canon(n) === PE.canon(PE.FEITO[hoje] || {}) && !fl)) return false;
      PE.FEITO = Object.assign({}, PE.FEITO); PE.FEITO[hoje] = n; if(PE.NUM) PE.NUM.flash = f; visto = {};
      refaz(); return true;
    }).catch(function(e){ console.warn('[plano]', e && e.message); return false; });
  };

  // ── 4) OS DIAS QUE PASSARAM ──
  // Cada dia fecha com a foto do que estava planejado e com o que foi feito: o que a pessoa marcou e o que a Falcon viu
  // sozinha. Sem marca e sem sinal, a sessão fica "sem marcar": não é "não deu", e a tarefa volta para a fila.
  const faseDoDia = function(P, k){ return P.fases.filter(function(f){ return f.ini <= k && f.fim >= k; }).sort(function(x, y){ return (y.tipo === 'retafinal') - (x.tipo === 'retafinal'); })[0]; };
  const semIt = function(mk){ const o = {}; Object.keys(mk).forEach(function(c){ o[c] = mk[c]; if(c[1] !== '|' && mk[c].it){ o[c] = Object.assign({}, mk[c]); delete o[c].it; } }); return o; };
  PE.fechaDias = function(){
    const a = PE.A(), real = PE.HOJE; if(!a.reg || !a.comecou || !PE.valendo(a) || !PE.temHoras(a)) return 0;
    const ult = PE.fechadoAte(a); let k = ult ? seg(ult) : a.inicio, P = null, n = 0;
    if(k >= real) return 0;
    try {
      while(k < real){
        const r = a.reg[k] = Object.assign({ marcas: {} }, a.reg[k]), fe = PE.FEITO[k], mexe = !!fe || Object.keys(r.marcas).length > 0;
        // só refaz a conta quando o dia teve alguma coisa: quem ficou semanas fora não espera
        if(!P || mexe){ PE.HOJE = k; PE.mexeuNoPassado(); PE.limpaCache(); P = PE.montarMeta(a); }
        const d = PE.diaDe(k, P); if(!d) break;   // a temporada terminou antes
        const av = fe ? PE.avaliaDia(d, fe, a) : [], novas = {};
        d.sessoes.forEach(function(s, i){
          if(s.extra) return;
          const m = r.marcas[s.ch], e = (m || {}).e || '', au = av[i];
          if(e === 'f' || e === 'p') return;
          if(au && au.completo) novas[s.ch] = PE.marcaDe(s, 'f', { auto: 1, tg: Math.round(au.tg) }, true);
          else if(e === 'n') return;
          else if(m && (m.ps || []).length && m.min) novas[s.ch] = PE.marcaDe(s, m.min >= s.min - 1 ? 'f' : 'p', { min: m.min, tg: m.min, ps: m.ps }, true);
          else if(au && au.min >= 5) novas[s.ch] = PE.marcaDe(s, 'p', { auto: 1, min: Math.round(au.min), tg: Math.round(au.tg) }, true);
        });
        r.foto = clona(PE.fotoDoDia(d, faseDoDia(P, k), a, P)); r.marcas = semIt(Object.assign({}, r.marcas, clona(novas))); r.fechado = true;
        F.fechar.push({ dia: k, foto: r.foto, marcas: clona(novas) }); n++;
        if(mexe) P = null;
        k = seg(k);
      }
    } finally { PE.HOJE = real; PE.mexeuNoPassado(); PE.limpaCache(); }
    if(n){ clearTimeout(F.t); F.t = setTimeout(PE.enviaMarcas, 50); }
    return n;
  };

  // o recado de ontem: o que ficou sem marcar volta para a fila; se a pessoa fez, um clique resolve
  PE.semMarcar = function(){
    const a = PE.A(), l = PE.fechados(a).slice(-7).reverse(); let k = null;
    l.some(function(x){ const d = PE.diaDe(x); if(!d || !d.sessoes.some(function(s){ return !s.extra; })) return false; if(d.sessoes.some(function(s){ return s.sem; })) k = x; return true; });
    return k && a.semVisto !== k ? k : null;
  };
  const nadaAinda = function(a){ return !Object.keys(a.reg).some(function(k){ const r = a.reg[k]; return r.obs || r.registrado || Object.keys(r.marcas || {}).some(function(c){ return r.marcas[c].e; }); }); };
  PE.ontemHtml = function(){
    const a = PE.A(); if(!PE.podeMarcar(a)) return '';
    const k = PE.semMarcar(); if(!k) return '';
    const d = PE.diaDe(k), l = d.sessoes.filter(function(s){ return s.sem; }), nomes = l.map(function(s){ return s.sig === 'FC' ? 'Flashcards' : s.sig === 'REV' ? 'Revisão' : s.sig === 'EVO' ? 'Evocação' : nomeCurto(s.sig); }).filter(function(x, i, t){ return t.indexOf(x) === i; });
    const quando = PE.difDias(k, PE.HOJE) === 1 ? 'Ontem' : PE.dataLonga(k).replace(/^./, function(x){ return x.toUpperCase(); }), abre = nadaAinda(a) && PE.fechados(a).length >= 3;
    return '<div class="pe-aviso pe-ontem"><div><b>' + quando + ', ' + (l.length === 1 ? 'uma tarefa ficou' : l.length + ' tarefas ficaram') + ' sem marcar</b> (' + esc(nomes.slice(0, 4).join(', ') + (nomes.length > 4 ? ' e mais ' + (nomes.length - 4) : '')) + '). Elas voltaram para a fila, e o plano se ajustou.' +
      '<div class="pe-acts"><button class="btn-ghost pe-sm" data-acao="ontemFeito" data-v="' + k + '">Eu fiz tudo</button><a class="pe-link" data-acao="verDia" data-v="' + k + '">ver o dia e marcar</a>' + (abre ? '<a class="pe-link" data-acao="recomecar">começar a contar de hoje</a>' : '') + '<a class="pe-link" data-acao="ontemDeixa" data-v="' + k + '">deixar assim</a></div></div></div>';
  };
  PE.ACOES.ontemFeito = function(b){
    const k = b.dataset.v, d = PE.diaDe(k), novas = {}; if(!d) return;
    d.sessoes.forEach(function(s){ if(s.sem) novas[s.ch] = PE.marcaDe(s, 'f', null, true); });
    PE.marca(k, novas); refaz('Marquei o dia ' + PE.dataCurta(k).slice(0, 5) + ' como feito.');
  };
  PE.ACOES.ontemDeixa = function(b){ PE.A().semVisto = b.dataset.v; PE.render(); };
  // pediu o plano, e os primeiros dias passaram em branco: o plano pode começar hoje
  PE.ACOES.recomecar = function(){
    const a = PE.A(), zera = function(){ a.reg = {}; PE.novoComeco(a); a.comecou = PE.HOJE; PE.mexeuNoPassado(); refaz(); PE.gravaDepois(); PE.toast('Pronto: o seu plano começa hoje.'); };
    if(ctx.soLer) return zera();
    PE.enviaMarcas().then(function(ok){
      if(!ok) return PE.toast('Não consegui agora. Confira a internet e tente de novo.');
      return ctx.sb.schema('aluno').rpc('plano_recomecar', { p_plano: PE.planoId() }).then(function(r){
        if(r.error) return PE.toast(r.error.code === '22023' ? r.error.message : 'Não consegui agora. Confira a internet e tente de novo.');
        zera();
      });
    });
  };

  // ── 5) AS AÇÕES ──
  const acha = function(b){ const p = b.dataset.v.split('|'), d = PE.diaDe(p[0]), s = d && d.sessoes[+p[1]]; return s ? { k: p[0], i: +p[1], d: d, s: s, fechado: !!d.fechado } : null; };
  const uma = function(c, m){ const o = {}; o[c] = m; return o; };
  PE.ACOES.tick = function(b){
    const x = acha(b); if(!x) return;
    const e = PE.estadoDe(x.s, x.k, x.i); if(e === 'f' && x.s.auto) return;
    PE.marca(x.k, uma(x.s.ch, e === 'f' ? null : PE.marcaDe(x.s, 'f', null, x.fechado)));
    refaz();
  };
  // os passos da revisão: cada um com a sua caixinha; todos feitos = a sessão feita
  PE.passosDe = function(k, i, gs, s){
    const com = gs.filter(function(g){ return g.tipo !== 'unidade' && (g.linhas || []).length; });
    if(k !== PE.HOJE || !com.length) return null;
    return { k: k, i: i, n: com.reduce(function(t, g){ return t + g.linhas.length; }, 0), so: com.length === gs.length, feito: !!(s && s.feito), l: (s && s.passos) || [] };
  };
  PE.passoFeito = function(ps, n){ return ps.feito || ps.l.indexOf(n) >= 0; };
  PE.ACOES.passoTarefa = function(b){
    const x = acha(b); if(!x) return;
    const n = +b.dataset.v.split('|')[2], gs = PE.gruposDe(x.s, x.d), ps = PE.passosDe(x.k, x.i, gs, x.s); if(!ps) return;
    const mins = []; gs.forEach(function(g){ if(g.tipo !== 'unidade') (g.linhas || []).forEach(function(l){ mins.push(l.min || 0); }); });
    let l = []; for(let j = 0; j < ps.n; j++) if(PE.passoFeito(ps, j) !== (j === n)) l.push(j);
    const min = Math.min(x.s.min, Math.round(l.reduce(function(t, j){ return t + mins[j]; }, 0))), todos = l.length === ps.n && ps.so;
    PE.marca(x.k, uma(x.s.ch, todos ? PE.marcaDe(x.s, 'f', { ps: l }) : l.length ? PE.marcaDe(x.s, '', { ps: l, min: min, tg: 0 }, true) : null));
    refaz();
  };
  PE.ACOES.naoDeu = function(b){
    const x = acha(b); if(!x) return;
    PE.marca(x.k, uma(x.s.ch, PE.marcaDe(x.s, 'n', null, x.fechado)));
    refaz('Não deu ' + nomeCurto(x.s.sig) + (x.k === PE.HOJE ? ' hoje' : ' em ' + PE.dataCurta(x.k).slice(0, 5)) + ': a tarefa foi para a próxima sessão.');
  };
  // desfaz qualquer marca: a sessão volta a ficar por fazer
  PE.ACOES.desmarca = function(b){ const x = acha(b); if(!x) return; PE.marca(x.k, uma(x.s.ch, null)); refaz(); };
  PE.ACOES.emParte = function(b){
    const x = acha(b); if(!x) return;
    const s = x.s, au = PE.autoDe(s, x.k, x.i), q = au && au.tipo === 'questoes' && au.meta > 1, ops = []; for(let m = 5; m < s.min; m += 5) ops.push(m);
    if(!ops.length) ops.push(Math.max(1, Math.round(s.min / 2)));
    const meio = au && au.feitos && !q ? Math.max(5, Math.min(ops[ops.length - 1], Math.round(au.feitos / 5) * 5)) : Math.round(s.min / 10) * 5;
    PE.modal(['Rotina', 'Feito em parte'], '<p class="pe-lead">Conta exatamente o que você fez. O resto volta para a fila e o plano se ajusta: nenhum esforço se perde.</p>' +
      (q ? '<div class="pe-campo"><label for="epN">Quantos itens você resolveu, de ' + au.meta + '</label><input class="pe-in" type="number" id="epN" min="1" max="' + (au.meta - 1) + '" value="' + (au.feitos || Math.floor(au.meta / 2)) + '"></div>'
         : '<div class="pe-campo"><label for="epMin">Quanto tempo você estudou, de ' + hm(s.min) + '</label><select class="pe-in" id="epMin">' + ops.map(function(m){ return '<option value="' + m + '"' + (m === meio ? ' selected' : '') + '>' + hm(m) + '</option>'; }).join('') + '</select></div>') +
      '<div class="pe-acts"><button class="btn-primary" data-acao="emParteOk" data-v="' + x.k + '|' + x.i + '"' + (q ? ' data-q="' + au.meta + '"' : '') + '>Registrar</button><button class="btn-ghost" data-acao="fecharModal">Cancelar</button></div>');
  };
  PE.ACOES.emParteOk = function(b){
    const x = acha(b); if(!x) return;
    const s = x.s; let min;
    if(b.dataset.q){ const n = Math.max(1, Math.min(+b.dataset.q - 1, +PE.$('#epN').value || 1)); min = Math.max(1, Math.min(s.min - 1, Math.round(s.min * n / +b.dataset.q))); }
    else min = +PE.$('#epMin').value;
    PE.marca(x.k, uma(s.ch, PE.marcaDe(s, 'p', { min: min, tg: min }, x.fechado)));
    PE.ACOES.fecharModal();
    refaz('Feito em parte em ' + nomeCurto(s.sig) + ': ' + hm(min) + ' de ' + hm(s.min) + '. O resto voltou para a fila.');
  };

  // estudei a mais: entra no dia como sessão sem plano e consome a fila daquela matéria (o plano encurta)
  PE.ACOES.aMais = function(b){
    const a = PE.A(), v = (b && b.dataset && b.dataset.v) || '', dia = v >= a.inicio && v <= PE.HOJE ? v : PE.HOJE, mats = PE.matsPlano(PE.P).filter(function(s){ return ['FRA', 'ESP'].indexOf(s) < 0 || PE.idiomas2(a).indexOf(s) >= 0; });
    PE.modal(['Rotina', 'Estudei a mais'], '<p class="pe-lead">Feriado, fim de semana, uma hora a mais à noite: o que você estudar fora do plano adianta a fila daquela matéria. O plano encurta, do mesmo jeito que um "não deu" alonga.</p>' +
      '<div class="pe-tres"><div class="pe-campo"><label for="amDia">Dia</label><input class="pe-in" type="date" id="amDia" min="' + a.inicio + '" max="' + PE.HOJE + '" value="' + dia + '"></div><div class="pe-campo"><label for="amMat">Matéria</label><select class="pe-in" id="amMat">' +
      mats.map(function(s){ return '<option value="' + s + '">' + esc(PE.NOME[s]) + '</option>'; }).join('') + '</select></div><div class="pe-campo"><label for="amMin">Quanto tempo</label><select class="pe-in" id="amMin">' +
      [30, 60, 90, 120, 180, 240].map(function(m){ return '<option value="' + m + '"' + (m === 120 ? ' selected' : '') + '>' + hm(m) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="field"><label class="label" for="amDesc">O que você estudou e por quê</label><textarea class="pe-in" id="amDesc" rows="3" maxlength="1000" placeholder="Ex.: reli o capítulo da Guerra Fria e fiz o resumo no Caderno; sobrou tempo depois do estágio."></textarea><span class="pe-mini">Fica no seu histórico e na ficha da matéria; a diretora e o mentor veem.</span></div>' +
      '<div class="pe-acts"><button class="btn-primary" data-acao="aMaisOk">Registrar</button><button class="btn-ghost" data-acao="fecharModal">Cancelar</button></div>');
  };
  PE.ACOES.aMaisOk = function(){
    const a = PE.A(), k = PE.$('#amDia').value, s = PE.$('#amMat').value, m = +PE.$('#amMin').value, desc = PE.$('#amDesc').value.trim(), fim0 = PE.P.fim;
    if(!k || k > PE.HOJE || k < a.inicio) return PE.toast('Escolha um dia entre ' + PE.dataCurta(a.inicio) + ' e hoje.');
    const x = { e: 'x', sig: s, min: m, tg: m, b: gaveta(s), desc: desc, it: PE.itensAMais(a, s, m) }; if(!x.b) delete x.b;
    PE.marca(k, uma('x|' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), x));
    PE.ACOES.fecharModal();
    refaz('Você estudou ' + hm(m) + ' a mais de ' + PE.NOME[s] + ' em ' + PE.dataCurta(k) + '.');
    PE.toast(PE.P.fim < fim0 ? 'Registrado. O plano encurtou: agora termina em ' + PE.dataCurta(PE.P.fim) + '.' : 'Registrado. O que vinha depois em ' + nomeCurto(s) + ' veio para antes.');
  };
  PE.ACOES.tiraExtra = function(b){ const i = b.dataset.v.indexOf('|'); PE.marca(b.dataset.v.slice(0, i), uma(b.dataset.v.slice(i + 1), null)); refaz(); PE.toast('Tirei este registro.'); };

  // adiantar: a tarefa (ou o que falta dela) fica feita hoje e não volta a aparecer
  PE.adiantar = function(a, ids){
    const ja = {}, novas = {}; Object.keys(a.reg).forEach(function(k){ Object.keys(a.reg[k].marcas || {}).forEach(function(c){ if(c.slice(0, 2) === 'a|') ja[c.slice(2)] = true; }); });
    [].concat(ids).forEach(function(id){ if(!ja[id]) novas['a|' + id] = { e: 'a' }; });
    if(!Object.keys(novas).length) return 0;
    // primeiro na conta, para saber quanto faltava de cada tarefa; depois a marca vai com isso dentro
    const r = a.reg[PE.HOJE] = Object.assign({ marcas: {} }, a.reg[PE.HOJE]); r.marcas = Object.assign({}, r.marcas, novas);
    PE.recalcular(null, true);
    const d = PE.diaDe(PE.HOJE), l = {}; let n = 0;
    (d ? d.sessoes : []).forEach(function(s){ if(s.adiantou) s.itens.forEach(function(it){ if(novas['a|' + it.t.id]) l['a|' + it.t.id] = it; }); });
    Object.keys(novas).forEach(function(c){
      const it = l[c]; if(!it){ delete r.marcas[c]; delete novas[c]; return; }
      const m = novas[c] = { e: 'a', sig: it.t.sig, min: Math.max(1, Math.round(it.min)), tg: Math.max(1, Math.round(it.min)), b: gaveta(it.t.sig), it: [PE.compacta(it)] }; if(!m.b) delete m.b; n++;
    });
    if(n) PE.marca(PE.HOJE, novas);
    return n;
  };
  PE.desfazAdiantar = function(a, id){ const novas = {}; Object.keys(a.reg).forEach(function(k){ if((a.reg[k].marcas || {})['a|' + id]) (novas[k] = novas[k] || {})['a|' + id] = null; }); Object.keys(novas).forEach(function(k){ PE.marca(k, novas[k]); }); };

  // ── 6) O REGISTRO DO DIA ──
  PE.regDe = function(k){ return (PE.A().reg || {})[k] || null; };
  PE.resumoDia = function(dv, k){
    if(!dv) return '';
    const rot = function(s){ return s.sig === 'FC' ? 'flashcards' : s.sig === 'REV' ? 'revisão' : s.sig === 'EVO' ? 'evocação' : PE.SIG[s.sig] || s.sig; }, unico = function(x, i, l){ return l.indexOf(x) === i; };
    const est = dv.sessoes.map(function(s, i){ return PE.estadoDe(s, k, i); }), das = function(e){ return dv.sessoes.filter(function(s, i){ return est[i] && e.indexOf(est[i]) >= 0; }); };
    const feitas = das('fp'), min = feitas.reduce(function(t, s){ return t + (s.emParte != null ? s.emParte : s.min); }, 0), ep = das('p'), nd = das('n'), sm = das('s');
    return (min ? hm(min) + ' feitos (' + feitas.map(rot).filter(unico).join(', ') + ')' : 'nada marcado como feito') + (ep.length ? '; em parte: ' + ep.map(function(s){ return rot(s) + ' (' + hm(s.emParte) + ' de ' + hm(s.min) + ')'; }).join(', ') : '') +
      (nd.length ? '; não deu: ' + nd.map(rot).filter(unico).join(', ') : '') + (sm.length ? '; sem marcar: ' + sm.map(rot).filter(unico).join(', ') : '') + '.';
  };
  PE.ACOES.regDia = function(b){
    const k = b.dataset.v, d = PE.diaDe(k), r = PE.regDe(k) || {};
    PE.modal(['Rotina', 'Registrar o dia'], '<p class="pe-lead">O registro automático vem do que você marcou como feito. Escreva, se quiser, o que aconteceu: rendeu, não rendeu, o que atrapalhou. Isso aparece na ficha da matéria e a diretora vê.</p>' +
      '<div class="pe-reg-dia" style="margin:0 0 .9rem"><span class="pe-rot">' + PE.dataLonga(k) + '</span><p>' + esc(PE.resumoDia(d, k)) + '</p></div>' +
      '<div class="field"><label class="label" for="regObs">Observação</label><textarea class="pe-in" id="regObs" rows="4" maxlength="2000" placeholder="Ex.: comecei mais tarde por causa do estágio; a leitura de HB rendeu.">' + esc(r.obs || '') + '</textarea></div>' +
      '<div class="pe-acts"><button class="btn-primary" data-acao="regDiaOk" data-v="' + k + '">Registrar</button><button class="btn-ghost" data-acao="fecharModal">Cancelar</button></div>');
  };
  PE.ACOES.regDiaOk = function(b){ PE.marca(b.dataset.v, {}, { obs: PE.$('#regObs').value.trim(), registrar: true }); PE.ACOES.fecharModal(); PE.render(); PE.toast('Dia registrado.'); };
})();
