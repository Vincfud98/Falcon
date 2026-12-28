/* Falcon · Estúdio · o quiz C ou E ao vivo (08/12/2026).
   Módulo à parte do estúdio: entra pelos Extras de estudio.js (window.__estudioExtras). Quem dirige monta o quiz na aba
   Quiz (assertivas do Banco ou escritas na hora, tempo, pontos), abre a sala do quiz e comanda: começar, mostrar a
   resposta, ranking, próxima, pódio. Quem tiver o código responde pelo celular em falcon.grupoubique.com.br/aovivo
   (aovivo.html), sem conta e sem estar na sala de vídeo. NADA vai para o desempenho de ninguém (decisão do dono, 08/12).
   O QUADRO DO QUIZ é desenhado por cima do quadro "no ar": dentro de #prog quando entra na gravação (a gravação e quem
   entrou pelo link, que vê o quadro em vídeo, levam tudo), ou por cima da moldura, fora de #prog, quando não entra.
   O servidor é a função estudio-aovivo (contrato: Falcon-cacd-moldes/estudio/aovivo-contrato.md): o relógio que vale é o
   dele (cada resposta traz "agora") e o gabarito só sai na revelação. O estúdio de quem dirige ouve o canal
   aovivo-dir:<canal_dir> (quem entrou, quantos responderam, quem saiu) e o canal público aovivo:<canal> (para acompanhar
   o que outra pessoa que dirige fez, como a gerência).
   Na sala, o principal (quem dirige e responde a quem chega) manda o quadro do quiz aos convidados com conta pelas
   mensagens 'qz' (o estado, só o mais novo fica na fila) e 'qzqr' (o QR), só para a equipe.
   09/12/2026: os canais são PRIVADOS (só o servidor fala neles; SQL 221). Este módulo é o dono dos canais: o que chega
   é repassado ao módulo da enquete (estudio-enquete.js) pelo evento 'estudio:aovivo'. A plateia é a mesma dos dois:
   cada um avisa o outro pelo 'estudio:plateia'. Com enquete aberta, a próxima pergunta do quiz espera ('estudio:enquete');
   com pergunta aberta, a enquete espera ('estudio:quiz'). */
(function(){
  'use strict';
  const EF = 'estudio-aovivo';
  const ENDERECO = 'falcon.grupoubique.com.br/aovivo';
  const LINK = 'https://falcon.grupoubique.com.br/aovivo';
  const MAX_PERG = 50, MAX_CHIPS = 90, H_RK = 3.55;   // H_RK: altura de uma linha do ranking, em "em" do quadro do quiz
  const svg = function(corpo, extra){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || ' stroke-width="1.8"') + '>' + corpo + '</svg>'; };
  const IC = {
    x: svg('<path d="M7 7l10 10M17 7L7 17"/>', ' stroke-width="2.2"'),
    ok: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', ' stroke-width="2"'),
    no: svg('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', ' stroke-width="2"'),
    branco: svg('<path d="M6 12h12"/>', ' stroke-width="2"'),
    rel: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>', ' stroke-width="1.6"'),
    gente: svg('<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.3.1 4 1.6 4.5 4.3"/>', ' stroke-width="1.6"'),
    sobe: svg('<path d="M12 19V5M6 11l6-6 6 6"/>', ' stroke-width="2"'),
    seq: svg('<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>'),
    cima: svg('<path d="M6 15l6-6 6 6"/>', ' stroke-width="2"'),
    olho: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', ' stroke-width="1.6"'),
    olhoNao: svg('<path d="M3 3l18 18M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7c1.9 0 3.5-.6 4.9-1.4M9.9 9.9a3 3 0 0 0 4.2 4.2"/>', ' stroke-width="1.6"'),
    baixar: svg('<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>'),
  };
  const EXP = {
    vel: 'Certa vale de 500 a 1.000 pontos: quanto mais rápido, mais pontos. Errada vale zero.',
    ceb: 'Certa +1, errada −1, em branco 0, como na prova. Quem joga ganha o botão "Deixar em branco".',
    ac: 'Cada certa vale 1 ponto, sem pressa. O relógio só marca o tempo.',
  };
  const NOMES_ERRO = {
    so_quem_dirige: 'só quem dirige a gravação comanda o quiz.',
    sem_login: 'a sua sessão venceu. Recarregue a página.',
    evento_invalido: 'este evento não foi encontrado.',
    quiz_invalido: 'este quiz já foi encerrado.',
    perguntas_invalidas: 'confira as perguntas: cada uma precisa do texto e do gabarito (Certo ou Errado).',
    estado_invalido: 'o quiz mudou enquanto você clicava. Tente de novo.',
    opcoes_invalidas: 'confira o tempo para responder: de 5 a 600 segundos.',
    pessoa_invalida: 'esta pessoa já não está na plateia.',
    pergunta_invalida: 'esta pergunta não existe no quiz.',
    canal_invalido: 'o código da plateia não saiu. Tente de novo.',
    sem_codigo: 'o código da plateia não saiu. Tente de novo.',
    enquete_aberta: 'há uma enquete aberta. Encerre a enquete (aba Enquete) para abrir a pergunta do quiz.',
    acao_desconhecida: 'a função do quiz no servidor ainda é uma versão antiga.',
    nao_publicada: 'o quiz ainda não está ligado no servidor (falta publicar a função estudio-aovivo).',
    falha: 'o servidor do quiz teve um problema. Tente de novo em instantes.',
    rede: 'o servidor do quiz não respondeu. Confira a internet e tente de novo.',
  };
  const FASES = [['espera', 'Entrar'], ['pergunta', 'Pergunta'], ['resposta', 'Resposta'], ['ranking', 'Ranking'], ['fim', 'Pódio']];

  (window.__estudioExtras = window.__estudioExtras || []).push({ nome: 'quiz', iniciar: iniciar });

  function iniciar(api){
    const S = api.S, $$ = api.$$, esc = api.esc, toast = api.toast;
    const evento = S.ev && S.ev.id;
    const CHAVE = 'falcon-estudio-quiz-' + evento;
    const Q = {
      pl: null,            // a plateia: { codigo, canal, canal_dir, link, qr:{n,d}, pessoas:[{id, apelido, expulso}] }
      quiz: null,          // QuizDir (contrato 2.2)
      offset: 0,           // relógio do servidor menos o deste computador (ms)
      monta: { perguntas: [], tempoTipo: 'fixo', tempo: 20, tempoOutro: 45, modo: 'vel', rankingCada: true, sozinho: false },
      ng: true,            // o quadro do quiz entra na gravação (dentro de #prog)
      vis: true,           // o quadro do quiz aparece no quadro
      ocupado: '', erroCarga: '', carregou: false,
      pid: null, n: 0, lit: new Set(), fimTempo: false, todos: false, autoFeito: false,
      antes: null,         // o placar antes da última revelação: { id: { pontos, posicao } } (o ranking anima a partir dele)
      seq: {},             // certas seguidas de cada um, nesta sessão
      animar: false, chave: '', assinatura: '',
      cDir: null, cPub: null, canalNome: '', minhaAte: 0, verT: null, verUlt: 0,
      tiqueT: null, convT: null, convUlt: 0, painelT: null,
      banco: { termo: '', itens: [], carregando: false, erro: '', vez: 0 }, buscaT: null, escGab: '',
      conv: null, convQr: null, convOff: 0,   // o que um convidado com conta vê (mandado pelo principal)
      avisoRede: 0, qrMandado: '', carregando: false,
      porQuiz: null,       // o que quem dirige mudou NESTE quiz, neste computador: { id, ng, vis } (volta depois de recarregar)
      enqAberta: false,    // há enquete aberta (aba Enquete): a próxima pergunta espera
      pergAvisada: null,
      va: 0,               // quando foi a última escolha sobre o quadro deste quiz (escondido, gravação, resposta sozinha)
      outra: null,         // a escolha que outra pessoa que dirige mandou: { id, va, vis, ng, soz }
      lida: '',            // o último aviso de outra pessoa que dirige que me fez ler o servidor
      convMeu: false,      // o próximo quadro mandado à sala é de algo que EU fiz
    };
    lerLocal();

    // ── guardar no computador: a montagem (antes de lançar) e as escolhas de quem dirige ──
    function lerLocal(){
      try{
        const d = JSON.parse(localStorage.getItem(CHAVE) || 'null');
        if(d && typeof d === 'object'){
          if(d.monta && Array.isArray(d.monta.perguntas)) Q.monta = Object.assign(Q.monta, d.monta, { perguntas: d.monta.perguntas.slice(0, MAX_PERG) });
          if(typeof d.ng === 'boolean') Q.ng = d.ng;
          if(d.porQuiz && d.porQuiz.id != null) Q.porQuiz = { id: d.porQuiz.id, ng: d.porQuiz.ng, vis: d.porQuiz.vis, va: Number(d.porQuiz.va) || 0 };
          if(d.descartado) Q.descartado = String(d.descartado);
        }
      }catch(_){}
      Q.ngPadrao = Q.ng;
    }
    // ng guardado é a escolha para o PRÓXIMO quiz; a mudança durante um quiz fica em porQuiz
    function gravarLocal(){ try{ localStorage.setItem(CHAVE, JSON.stringify({ monta: Q.monta, ng: Q.ngPadrao, porQuiz: Q.porQuiz, descartado: Q.descartado || '' })); }catch(_){} }
    function lembrarQuiz(va){ if(Q.quiz){ Q.va = va || agoraServ(); Q.porQuiz = { id: Q.quiz.id, ng: Q.ng, vis: Q.vis, va: Q.va }; gravarLocal(); } }

    // ── o servidor ──
    function ErroQuiz(codigo, detalhe){ this.codigo = codigo; this.detalhe = detalhe || ''; this.message = NOMES_ERRO[codigo] || detalhe || codigo; }
    async function chamar(acao, corpo){
      let r;
      try{ r = await api.sb.functions.invoke(EF, { body: Object.assign({ acao: acao }, corpo || {}) }); }
      catch(e){ throw new ErroQuiz('rede', e && e.message); }
      let d = r.data;
      if(r.error){
        const ctx = r.error.context;
        try{ d = ctx && typeof ctx.json === 'function' ? await ctx.json() : null; }catch(_){ d = null; }
        if(!d) throw new ErroQuiz(ctx && ctx.status === 404 ? 'nao_publicada' : 'rede', r.error.message);
      }
      if(typeof d === 'string'){ try{ d = JSON.parse(d); }catch(_){ d = null; } }
      if(d && typeof d.agora === 'number') Q.offset = d.agora - Date.now();
      if(!d || !d.ok) throw new ErroQuiz((d && d.erro) || 'rede', d && d.detalhe);
      // o aviso aos celulares não saiu: eles se acertam sozinhos (perguntam o estado a cada 3 s), só demora um pouco
      if(d.tempo_real === false && Date.now() - Q.avisoRede > 30000){ Q.avisoRede = Date.now(); toast('Os celulares podem demorar alguns segundos para ver esta mudança: o aviso em tempo real atrasou.'); }
      return d;
    }
    const agoraServ = function(){ return Date.now() + Q.offset; };

    // ── o estado ──
    const fase = function(){ return Q.quiz ? String(Q.quiz.estado || '') : ''; };
    const total = function(){ return Q.quiz ? (Number(Q.quiz.total) || (Q.quiz.perguntas || []).length) : 0; };
    function pessoas(){
      const l = Q.quiz && Array.isArray(Q.quiz.pessoas) ? Q.quiz.pessoas : Q.pl && Array.isArray(Q.pl.pessoas) ? Q.pl.pessoas : [];
      return l.filter(function(p){ return p && !p.expulso; });
    }
    function presentes(){
      const n = Q.quiz && Q.quiz.presentes != null ? Number(Q.quiz.presentes) : NaN;
      return Number.isFinite(n) && n >= 0 ? n : pessoas().length;
    }
    function pergPub(){
      if(!Q.quiz) return null;
      if(Q.quiz.pergunta) return Q.quiz.pergunta;
      const k = Number(Q.quiz.atual); if(!k) return null;
      return (Q.quiz.perguntas || []).find(function(p){ return Number(p.ordem) === k; }) || null;
    }
    function pergDir(){
      const p = pergPub(); if(!p || !Q.quiz) return null;
      return (Q.quiz.perguntas || []).find(function(x){ return String(x.id) === String(p.id) || Number(x.ordem) === Number(p.ordem); }) || p;
    }
    const ordemAtual = function(){ const p = pergPub(); return p ? Number(p.ordem) || Number(Q.quiz.atual) || 0 : Number(Q.quiz && Q.quiz.atual) || 0; };
    const ultima = function(){ return ordemAtual() >= total(); };
    function porPontos(){
      return pessoas().slice().sort(function(a, b){
        const pa = Number(a.posicao) || 1e9, pb = Number(b.posicao) || 1e9;
        return pa - pb || (Number(b.pontos) || 0) - (Number(a.pontos) || 0) || String(a.apelido).localeCompare(String(b.apelido));
      });
    }
    function aplicarQuiz(qz){
      const fAntes = fase(), idAntes = Q.quiz ? String(Q.quiz.id) : '', ordAntes = ordemAtual();
      const placar = fAntes === 'pergunta' ? fotoPlacar() : null;
      Q.quiz = qz && typeof qz === 'object' && qz.estado ? qz : null;
      const p = pergPub(), pid = p ? String(p.id) : null;
      if(pid !== Q.pid){ Q.pid = pid; Q.n = 0; Q.lit = new Set(); Q.fimTempo = false; Q.todos = false; Q.autoFeito = false; }
      if(Q.quiz){
        Q.n = Math.max(Q.n, Number(Q.quiz.respondidas_atual) || 0);
        (Q.quiz.pessoas || []).forEach(function(x){ if(x && x.respondeu_atual) Q.lit.add(String(x.id)); });
        // um quiz que chega (lançado aqui, por outra pessoa que dirige, ou depois de recarregar): onde o quadro do quiz
        // fica é o que foi escolhido ao lançar, a menos que eu tenha mudado neste computador durante este quiz
        if(String(Q.quiz.id) !== idAntes){
          const meu = Q.porQuiz && String(Q.porQuiz.id) === String(Q.quiz.id) ? Q.porQuiz : null;
          Q.ng = meu && typeof meu.ng === 'boolean' ? meu.ng : typeof Q.quiz.na_gravacao === 'boolean' ? Q.quiz.na_gravacao : Q.ngPadrao;
          Q.vis = meu && typeof meu.vis === 'boolean' ? meu.vis : true;
          Q.va = meu ? meu.va : 0;
          Q.antes = null; Q.seq = {};
          adotar();
        }
        // a resposta apareceu (mostrada aqui ou por outra pessoa que dirige): o ranking anima a partir do placar de antes
        else if(placar && ordemAtual() === ordAntes && (fase() === 'resposta' || fase() === 'ranking')){
          Q.antes = { mapa: placar, ordem: ordAntes };
          const g = gabaritoAtual();
          if(g) pessoas().forEach(function(x){ const id = String(x.id); Q.seq[id] = x.resposta_atual === g ? (Q.seq[id] || 0) + 1 : 0; });
        }
      }
      else Q.ng = Q.ngPadrao;
      if(fase() !== fAntes) Q.animar = true;
      avisarPergunta();
    }
    // a enquete espera enquanto houver pergunta do quiz aceitando resposta
    function avisarPergunta(){
      const p = fase() === 'pergunta' && !Q.fimTempo && !(pergPub() && pergPub().fechada);
      if(p === Q.pergAvisada) return;
      Q.pergAvisada = p;
      document.dispatchEvent(new CustomEvent('estudio:quiz', { detail: { pergunta: p } }));
    }
    // a plateia é a mesma da enquete: quem a abre (ou lê) avisa o outro módulo
    function avisarPlateia(extra){ document.dispatchEvent(new CustomEvent('estudio:plateia', { detail: Object.assign({ de: 'quiz', plateia: Q.pl }, extra || {}) })); }
    function aplicarPlateia(pl){
      // a plateia que já fechou (o servidor manda com aberta: false) não vale: o código dela não abre mais
      if(!pl || typeof pl !== 'object' || !pl.codigo || pl.aberta === false){ Q.pl = null; return; }
      const antes = Q.pl;
      Q.pl = Object.assign({}, antes && antes.codigo === pl.codigo ? antes : {}, pl);
      if(!Q.pl.qr && antes && antes.codigo === pl.codigo) Q.pl.qr = antes.qr;
    }

    // ── carregar (o estúdio recarregado volta de onde parou) ──
    async function ver(){
      if(!api.dirige() || !evento || Q.carregando) return;
      Q.verUlt = Date.now(); Q.carregando = true;
      try{
        const d = await chamar('ver', { evento: evento });
        aplicarPlateia(d.plateia);
        // o servidor devolve o último quiz até 30 min depois do fim (o pódio); "Fazer outro quiz" ou "Tirar do quadro"
        // ficam valendo neste computador
        if(d.quiz && Q.descartado && String(d.quiz.id) === Q.descartado) aplicarQuiz(null); else aplicarQuiz(d.quiz);
        avisarPlateia({ enquete: d.enquete || null, sinais: d.sinais || null });
        if(d.chat) document.dispatchEvent(new CustomEvent('estudio:chat', { detail: d.chat }));   // estudio-chat.js
        Q.erroCarga = '';
      }catch(e){ Q.lida = ''; Q.erroCarga = e.codigo === 'nao_publicada' || e.codigo === 'acao_desconhecida' ? e.message : (Q.carregou ? '' : e.message); }
      Q.carregou = true; Q.carregando = false;
      ouvir(); pintar(); painel(); mandarConv();
    }
    function agendarVer(ms){
      if(Q.verT) return;
      const falta = Math.max(ms || 0, 1500 - (Date.now() - Q.verUlt));
      Q.verT = setTimeout(function(){ Q.verT = null; ver(); }, falta);
    }

    // ── o tempo real: quem entrou, quantos responderam, quem saiu (aovivo-dir) e o que outra pessoa que dirige fez (aovivo) ──
    function ouvir(){
      if(!api.dirige() || !Q.pl || !Q.pl.canal_dir || !api.sb || typeof api.sb.channel !== 'function'){ if(!Q.pl) soltarCanais(); return; }
      if(Q.canalNome === Q.pl.canal_dir) return;
      soltarCanais();
      Q.canalNome = Q.pl.canal_dir;
      // privados: este estúdio só ouve (a regra do SQL 221 deixa ouvir o canal de quem dirige este evento)
      Q.cDir = api.sb.channel('aovivo-dir:' + Q.pl.canal_dir, { config: { private: true } }).on('broadcast', { event: '*' }, function(m){
        try{ doDir(m && m.event, (m && m.payload) || {}); }catch(e){ console.error('[quiz] dir', e); }
        repassar('dir', m);
      // o canal passou a ouvir (ou voltou, depois de uma queda): quem entrou ou respondeu antes disso só está no servidor
      }).subscribe(function(st){ if(st === 'SUBSCRIBED') agendarVer(0); });
      if(Q.pl.canal) Q.cPub = api.sb.channel('aovivo:' + Q.pl.canal, { config: { private: true } }).on('broadcast', { event: '*' }, function(m){
        try{ doPub(m && m.event); }catch(e){ console.error('[quiz] pub', e); }
        repassar('pub', m);
      }).subscribe();
    }
    // a enquete e os sinais chegam pelos mesmos canais (um canal por nome no Supabase): vão para estudio-enquete.js
    function repassar(canal, m){
      if(!m || !m.event) return;
      try{ document.dispatchEvent(new CustomEvent('estudio:aovivo', { detail: { canal: canal, ev: m.event, o: m.payload || {} } })); }catch(e){ console.error('[quiz] repasse', e); }
    }
    function soltarCanais(){
      [Q.cDir, Q.cPub].forEach(function(c){ if(c){ try{ api.sb.removeChannel(c); }catch(_){ try{ c.unsubscribe(); }catch(__){} } } });
      Q.cDir = Q.cPub = null; Q.canalNome = '';
    }
    function lista(){ return Q.quiz && Array.isArray(Q.quiz.pessoas) ? Q.quiz.pessoas : null; }
    function doDir(ev, o){
      if(ev === 'entrou'){
        const p = o.pessoa; if(!p || p.id == null) return;
        const id = String(p.id), ap = String(p.apelido || '');
        [Q.pl && Q.pl.pessoas, lista()].forEach(function(l){
          if(!Array.isArray(l)) return;
          const x = l.find(function(z){ return String(z.id) === id; });
          if(x){ x.apelido = ap || x.apelido; x.expulso = false; } else l.push({ id: p.id, apelido: ap, pontos: 0, posicao: null });
        });
        if(Q.quiz && Q.quiz.presentes != null) Q.quiz.presentes = pessoas().length;
        pintar(); painelLogo(); mandarConv();
      }
      else if(ev === 'respondeu'){
        if(fase() !== 'pergunta' || String(o.pergunta) !== String(Q.pid)) return;
        Q.n = Math.max(Q.n, Number(o.n) || 0);
        if(o.pessoa != null) Q.lit.add(String(o.pessoa)); else agendarVer(0);
        pintar(); painelLogo(); mandarConv(); conferirTodos();
      }
      else if(ev === 'expulso'){
        const id = o.pessoa != null ? String(o.pessoa) : ''; if(!id) return;
        marcarExpulso(id);
        pintar(); painelLogo(); mandarConv(); agendarVer(400);
      }
    }
    function doPub(ev){
      if(ev === 'fechada' && Q.quiz && Q.quiz.pergunta){ Q.quiz.pergunta.fechada = true; avisarPergunta(); }
      if(!ev || Date.now() < Q.minhaAte) return;   // fui eu: a resposta da função já trouxe o estado
      if(['quiz', 'pergunta', 'fechada', 'resposta', 'ranking', 'fim', 'fechada_plateia'].indexOf(ev) >= 0) agendarVer(250);
    }
    function marcarExpulso(id){
      [Q.pl && Q.pl.pessoas, lista()].forEach(function(l){ if(Array.isArray(l)) l.forEach(function(z){ if(String(z.id) === id) z.expulso = true; }); });
      if(Q.quiz && Q.quiz.presentes != null) Q.quiz.presentes = pessoas().length;
      Q.lit.delete(id);
    }

    // ── os comandos ──
    async function fazer(rotulo, fn){
      if(Q.ocupado) return;
      Q.ocupado = rotulo; Q.minhaAte = Date.now() + 4000; painel();
      let fiz = false;
      try{ await fn(); fiz = true; }
      catch(e){ toast('O quiz não andou: ' + (e && e.message ? e.message : String(e)), true); if(e && e.codigo === 'estado_invalido') agendarVer(0); }
      finally{ Q.ocupado = ''; Q.minhaAte = Date.now() + 2500; painel(); pintar(); mandarConv(false, fiz); }
    }
    function tempoS(){ const m = Q.monta; return m.tempoTipo === 'livre' ? null : m.tempoTipo === 'outro' ? m.tempoOutro : m.tempo; }
    function abrirSala(){
      const m = Q.monta;
      if(!m.perguntas.length){ toast('Ponha pelo menos uma pergunta no quiz.', true); return; }
      return fazer('abrir', async function(){
        // a função abre a plateia junto (ou usa a que já está aberta) e devolve o código e o QR
        const d = await chamar('quiz_criar', {
          evento: evento, modo: m.modo, tempo_s: tempoS(), ranking_cada: !!m.rankingCada, na_gravacao: !!Q.ngPadrao,
          perguntas: m.perguntas.map(function(p){ return p.origem === 'banco' ? { origem: 'banco', tf_item_id: p.tf_item_id } : { origem: 'escrita', texto: p.texto, gabarito: p.gabarito }; }),
        });
        if(d.plateia && d.plateia.codigo) aplicarPlateia(d.plateia); else aplicarPlateia(await chamar('plateia', { evento: evento }));
        avisarPlateia();
        Q.descartado = '';
        aplicarQuiz(d.quiz);
        lembrarQuiz();   // as escolhas com que lancei valem para todos os que dirigem
        ouvir();
        if(api.S.aba !== 'quiz') api.irAba('quiz');
        toast('A sala do quiz está aberta: o código aparece no quadro. Quando todos entrarem, clique em Começar.');
      });
    }
    function abrirPergunta(){
      const k = fase() === 'espera' ? 1 : ordemAtual() + 1;
      if(k > total()) return encerrar(true);
      return fazer('abrir', async function(){ const d = await chamar('abrir', { quiz: Q.quiz.id, ordem: k }); aplicarQuiz(d.quiz); });
    }
    function fotoPlacar(){
      const m = {};
      porPontos().forEach(function(p, i){ m[String(p.id)] = { pontos: Number(p.pontos) || 0, posicao: Number(p.posicao) || i + 1 }; });
      return m;
    }
    function revelar(){
      return fazer('revelar', async function(){ const d = await chamar('revelar', { quiz: Q.quiz.id }); aplicarQuiz(d.quiz); });
    }
    function verRanking(){ return fazer('ranking', async function(){ const d = await chamar('ranking', { quiz: Q.quiz.id }); aplicarQuiz(d.quiz); }); }
    function encerrar(semPerguntar){
      if(!Q.quiz) return;
      if(!semPerguntar && fase() !== 'resposta' && fase() !== 'ranking'){
        api.janela('<span class="lab">Quiz</span><h2>Encerrar o quiz agora?</h2><p class="sub">O placar fica como está e o pódio aparece no quadro. As perguntas que faltam não serão feitas.</p>'
          + '<div class="jan-pe"><button class="btn" type="button" data-fechar="1">Continuar o quiz</button><button class="btn btn-danger" type="button" data-qz="encerrarSim">Encerrar o quiz</button></div>');
        return;
      }
      return fazer('encerrar', async function(){ const d = await chamar('encerrar', { quiz: Q.quiz.id }); aplicarQuiz(d.quiz); Q.vis = true; lembrarQuiz(); });
    }
    function pedirTirar(id){
      const p = (pessoas().find(function(x){ return String(x.id) === String(id); })) || null;
      if(!p) return;
      api.janela('<span class="lab">Quiz</span><h2>Tirar "' + esc(p.apelido) + '" do quiz?</h2><p class="sub">O apelido sai do quadro e do ranking, e a pessoa vê um aviso no celular. O mesmo celular não volta nesta aula.</p>'
        + '<div class="jan-pe"><button class="btn" type="button" data-fechar="1">Cancelar</button><button class="btn btn-danger" type="button" data-qz="tirarSim" data-id="' + esc(p.id) + '">Tirar do quiz</button></div>');
      const b = document.querySelector('[data-qz="tirarSim"]'); if(b) b.focus();
    }
    function tirar(id){
      api.fechar();
      const sai = String(id), ap = (pessoas().find(function(x){ return String(x.id) === sai; }) || {}).apelido || '';
      // a saída anima no quadro antes de o nome sumir
      $$('#qzRaiz [data-pid="' + CSS.escape(sai) + '"]').forEach(function(el){ el.classList.add('saindo'); });
      return fazer('tirar', async function(){
        await chamar('expulsar', { evento: evento, pessoa: isNaN(Number(id)) ? id : Number(id) });
        marcarExpulso(sai);
        toast((ap ? '"' + ap + '"' : 'A pessoa') + ' saiu do quiz.');
        setTimeout(function(){ Q.chave = ''; pintar(); }, 420);
        agendarVer(600);
      });
    }
    function fecharPlateia(){
      api.janela('<span class="lab">Quiz</span><h2>Fechar a plateia?</h2><p class="sub">O código ' + esc(fmtCod(Q.pl && Q.pl.codigo)) + ' deixa de valer, e quem está no celular vê que a aula encerrou a plateia. Para outro quiz, um código novo aparece.</p>'
        + '<div class="jan-pe"><button class="btn" type="button" data-fechar="1">Cancelar</button><button class="btn btn-danger" type="button" data-qz="fecharPlateiaSim">Fechar a plateia</button></div>');
    }
    // o quiz que acabou sai do quadro e da aba (o servidor ainda o devolve por 30 min: fica marcado como descartado)
    function outroQuiz(){ if(Q.quiz) Q.descartado = String(Q.quiz.id); aplicarQuiz(null); Q.antes = null; Q.seq = {}; gravarLocal(); pintar(); painel(); mandarConv(true, true); }
    function proximoPasso(){
      const f = fase();
      if(abreProxima()){
        if(Q.enqAberta){ toast('Há uma enquete aberta: encerre a enquete (aba Enquete) para abrir a próxima pergunta.', true); return; }
        return abrirPergunta();
      }
      if(f === 'pergunta') return revelar();
      if(f === 'resposta' && Q.quiz.ranking_cada) return verRanking();
      if(f === 'resposta' || f === 'ranking') return encerrar(true);
      if(f === 'fim') return outroQuiz();
    }
    // o próximo passo abre uma pergunta? (com enquete aberta, ele espera)
    function abreProxima(){
      const f = fase();
      return f === 'espera' || (f === 'resposta' && !Q.quiz.ranking_cada && !ultima()) || (f === 'ranking' && !ultima());
    }
    function rotuloProximo(){
      const f = fase();
      if(f === 'espera'){ const n = pessoas().length; return 'Começar (' + n + (n === 1 ? ' na sala)' : ' na sala)'); }
      if(f === 'pergunta') return 'Mostrar a resposta';
      if(f === 'resposta') return Q.quiz.ranking_cada ? 'Ver o ranking' : ultima() ? 'Ver o pódio' : 'Próxima pergunta';
      if(f === 'ranking') return ultima() ? 'Ver o pódio' : 'Próxima pergunta';
      if(f === 'fim') return 'Fazer outro quiz';
      return '';
    }
    // "mostrar sozinho": quando todos responderam ou o tempo acabou, a resposta aparece em 0,9 s
    function conferirTodos(){
      const pr = presentes();
      const todos = pr > 0 && Q.n >= pr;
      if(todos && !Q.todos){ Q.todos = true; pintar(); painel(); }
      if(todos) autoRevelar();
    }
    function autoRevelar(){
      if(!Q.monta.sozinho || Q.autoFeito || fase() !== 'pergunta' || !api.dirige() || !api.sala.souPrincipal()) return;
      Q.autoFeito = true;
      setTimeout(function(){ if(fase() === 'pergunta' && !Q.ocupado) revelar(); }, 900);
    }

    // ── o que o quadro do quiz mostra (o mesmo desenho para quem dirige e para quem só assiste, na sala) ──
    function gabaritoAtual(){
      const pd = pergDir(), rv = Q.quiz && Q.quiz.revelacao;
      return (pd && pd.gabarito) || (rv && rv.gabarito) || '';
    }
    function revelacao(){
      const rv = (Q.quiz && Q.quiz.revelacao) || {}, g = gabaritoAtual(), pd = pergDir() || {};
      const ct = rv.contagem || null, pr = presentes();
      let C = 0, E = 0, B = 0, ac = 0;
      if(ct){ C = Number(ct.C) || 0; E = Number(ct.E) || 0; B = Number(ct.B) || 0; }
      else pessoas().forEach(function(p){ if(p.resposta_atual === 'C') C++; else if(p.resposta_atual === 'E') E++; else if(p.resposta_atual === 'B') B++; });
      ac = pd.acertos != null ? Number(pd.acertos) || 0 : g === 'C' ? C : g === 'E' ? E : 0;
      const sem = ct && ct.sem != null ? Number(ct.sem) || 0 : Math.max(0, pr - C - E - B);
      return { g: g, C: C, E: E, B: B, sem: sem, ac: ac, pr: Math.max(pr, C + E + B) };
    }
    function rankingTop(){
      const o = porPontos(), a = Q.antes && Q.antes.ordem === ordemAtual() ? Q.antes.mapa : null;
      return o.slice(0, 5).map(function(p, i){
        const id = String(p.id), pos = Number(p.posicao) || i + 1, ant = a && a[id];
        return { id: id, a: String(p.apelido || ''), pts: Number(p.pontos) || 0, ptsDe: ant ? ant.pontos : Number(p.pontos) || 0, pos: pos, posDe: ant ? ant.posicao : (a ? 99 : pos), seq: Q.seq[id] || 0, sub: a && ant && ordemAtual() > 1 ? ant.posicao - pos : 0 };
      });
    }
    function podio(){
      return porPontos().slice(0, 3).map(function(p){ return { a: String(p.apelido || ''), pts: Number(p.pontos) || 0, ac: p.acertos != null ? Number(p.acertos) : null }; });
    }
    function dificuldade(){
      const pr = presentes();
      return ((Q.quiz && Q.quiz.perguntas) || []).slice().sort(function(a, b){ return Number(a.ordem) - Number(b.ordem); }).map(function(p){
        const tot = Math.max(pr, Number(p.respostas) || 0), ac = Number(p.acertos) || 0;
        return p.revelada_em ? (tot ? Math.round((tot - ac) / tot * 100) : 0) : null;   // a que não chegou a ser feita: traço
      });
    }
    function construir(){
      if(!Q.quiz) return null;
      const f = fase(), ps = pessoas(), p = pergPub();
      const vm = {
        id: String(Q.quiz.id), va: Q.va, soz: !!Q.monta.sozinho,   // para quem mais dirige
        f: f, vis: !!Q.vis, ng: !!Q.ng, cod: Q.pl ? String(Q.pl.codigo || '') : '', tot: total(), modo: Q.quiz.modo || 'vel', ts: Q.quiz.tempo_s == null ? null : Number(Q.quiz.tempo_s),
        ag: agoraServ(), np: ps.length, ps: ps.slice(0, MAX_CHIPS).map(function(x){ return [String(x.id), String(x.apelido || '')]; }),
      };
      if(p && f !== 'espera' && f !== 'fim') vm.p = { o: Number(p.ordem) || ordemAtual(), t: String(p.texto || '').slice(0, 1500), c: String(p.contexto || '').length <= 520 ? String(p.contexto || '') : '', fo: String(p.fonte || ''), ab: Number(p.aberta_em) || 0, fe: p.fecha_em == null ? null : Number(p.fecha_em) };
      if(f === 'pergunta'){ vm.n = Q.n; vm.pr = presentes(); vm.lit = Array.from(Q.lit); vm.fim = Q.fimTempo; }
      if(f === 'resposta') vm.rev = revelacao();
      if(f === 'ranking') vm.rk = rankingTop();
      if(f === 'fim'){ vm.pd = podio(); vm.dif = dificuldade(); }
      return vm;
    }
    const vmAtual = function(){ return api.dirige() ? construir() : (Q.conv && Q.conv.f ? Q.conv : null); };
    const offsetDe = function(vm){ return api.dirige() ? Q.offset : Q.convOff; };
    const qrAtual = function(){ return api.dirige() ? (Q.pl && Q.pl.qr) : Q.convQr; };

    // ── formatação ──
    function fmtCod(c){ const s = String(c || '').replace(/\D/g, ''); return s.length === 6 ? s.slice(0, 3) + ' ' + s.slice(3) : s; }
    const ini = function(n){ return String(n || '').trim().split(/\s+/).map(function(p){ return p.charAt(0); }).join('').slice(0, 2).toUpperCase() || '?'; };
    const fmtPts = function(modo, n){ return modo === 'vel' ? Number(n).toLocaleString('pt-BR') : String(n); };
    const ptsRot = function(modo, n){ return modo === 'vel' ? fmtPts(modo, n) + ' pts' : (n === 1 || n === -1 ? n + ' ponto' : n + ' pontos'); };
    const mmss = function(ms){ const t = Math.max(0, Math.floor(ms / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
    const rotTempo = function(ts){ return ts == null ? 'sem tempo' : ts + ' s cada'; };
    function tamEnun(t){ const n = String(t || '').length; return n <= 160 ? 'g' : n <= 300 ? 'm' : n <= 600 ? 'p' : 'pp'; }
    function qrSvg(q){
      if(!q || !q.d || !(Number(q.n) > 0)) return '<div class="qzq-qr-vazio">QR</div>';
      const n = Number(q.n), m = 3, d = String(q.d).replace(/[^MmHhVvZzLl0-9 .,-]/g, '');
      return '<svg viewBox="' + (-m) + ' ' + (-m) + ' ' + (n + 2 * m) + ' ' + (n + 2 * m) + '" shape-rendering="crispEdges" role="img" aria-label="QR code que abre a plateia no celular, já com o código"><rect x="' + (-m) + '" y="' + (-m) + '" width="' + (n + 2 * m) + '" height="' + (n + 2 * m) + '" fill="#f0ece4"/><path fill="#0b0c0f" d="' + d + '"/></svg>';
    }

    // ── o desenho do quadro do quiz ──
    function raiz(vm){
      let r = document.getElementById('qzRaiz');
      if(!vm || !vm.f || !vm.vis){ if(r) r.remove(); pararTique(); Q.chave = ''; return null; }
      const pai = vm.ng ? api.prog() : api.moldura();
      if(!pai) return null;
      if(!r){ r = document.createElement('div'); r.id = 'qzRaiz'; r.className = 'qzq-raiz'; r.setAttribute('aria-live', 'polite'); }
      if(r.parentNode !== pai){ pai.appendChild(r); Q.chave = ''; }
      r.classList.toggle('fora', !vm.ng);
      r.classList.toggle('dirige', api.dirige());
      return r;
    }
    function pintar(){
      const vm = vmAtual(), r = raiz(vm);
      if(!r) return;
      const chave = [vm.f, vm.p ? vm.p.o : '', vm.ng, vm.vis].join('|');
      const nova = chave !== Q.chave;
      if(nova){ Q.chave = chave; r.innerHTML = '<div class="qzq">' + htmlFase(vm) + '<span class="qzq-marca">Falcon</span></div>'; Q.assinatura = assinar(vm); posPintura(vm, Q.animar); Q.animar = false; }
      else atualizar(vm, r);
      if(vm.f === 'pergunta') ligarTique(); else pararTique();
    }
    function assinar(vm){ return JSON.stringify([vm.rev || null, vm.rk ? vm.rk.map(function(x){ return [x.id, x.pts, x.pos]; }) : null, vm.pd || null, vm.dif || null, vm.tot]); }
    function htmlFase(vm){
      const f = vm.f, dir = api.dirige();
      const botaoX = function(id, ap){ return dir ? '<button type="button" class="qzq-tirar" data-qz-tirar="' + esc(id) + '" aria-label="Tirar ' + esc(ap) + ' do quiz" title="Tirar do quiz">' + IC.x + '</button>' : ''; };
      if(f === 'espera'){
        const mais = vm.np - vm.ps.length;
        return '<div class="qzq-cab"><span class="qzq-pill">' + IC.gente + 'Sala do quiz aberta</span><span class="qzq-pill mudo">' + vm.tot + (vm.tot === 1 ? ' pergunta · ' : ' perguntas · ') + rotTempo(vm.ts) + '</span></div>'
          + '<div class="qzq-lobby-topo"><div><div class="qzq-op">Código para entrar</div><div class="qzq-codigo">' + esc(fmtCod(vm.cod)) + '</div>'
          + '<div class="qzq-end">No celular, abra <b>' + ENDERECO + '</b> e digite o código, ou aponte a câmera para o QR. Não precisa de conta.</div></div>'
          + '<div class="qzq-qr">' + qrSvg(qrAtual()) + '<small>Aponte a câmera</small></div></div>'
          + '<div class="qzq-conta"><span class="num" id="qzLobbyN">' + vm.np + '</span><span>na sala do quiz</span></div>'
          + '<div class="qzq-nomes" id="qzNomes">' + vm.ps.map(function(x){ return chip(x, botaoX); }).join('') + (mais > 0 ? '<span class="qzq-mais" id="qzMais">+' + mais + '</span>' : '') + '</div>';
      }
      if(f === 'pergunta'){
        const p = vm.p || { o: 0, t: '' }, livre = p.fe == null;
        return '<div class="qzq-qtopo"><div class="qzq-qtxt"><span class="qzq-pill">Pergunta ' + p.o + ' de ' + vm.tot + '</span>' + (p.fo ? '<span class="qzq-fonte">' + esc(p.fo) + '</span>' : '')
          + (p.c && p.c.length <= 520 ? '<p class="qzq-ctx">' + esc(p.c) + '</p>' : '')
          + '<p class="qzq-enun t-' + tamEnun(p.t) + '">' + esc(p.t) + '</p></div>'
          + '<div class="qzq-rel' + (livre ? ' livre' : '') + '" id="qzRel"><svg viewBox="0 0 76 76" aria-hidden="true"><circle class="fundo" cx="38" cy="38" r="33"/><circle class="arco" id="qzArco" cx="38" cy="38" r="33" stroke-dasharray="207.3" stroke-dashoffset="0"/></svg><b id="qzSeg">' + (livre ? '0:00' : (vm.ts || '')) + '</b></div></div>'
          + '<div class="qzq-resp"><div class="qzq-resp-l"><span class="num" id="qzRespN">' + (vm.n || 0) + '</span><span>de <span id="qzPr">' + (vm.pr || 0) + '</span> responderam</span></div>'
          + '<div class="qzq-barra"><i id="qzRespBarra" style="width:' + pct(vm.n, vm.pr) + '%"></i></div>'
          + '<div class="qzq-assentos' + (vm.ps.length > 40 ? ' muitos' : '') + '" id="qzAssentos">' + vm.ps.map(function(x){ return '<span class="qzq-assento' + ((vm.lit || []).indexOf(x[0]) >= 0 ? ' on' : '') + '" data-pid="' + esc(x[0]) + '" title="' + esc(x[1]) + '">' + esc(ini(x[1])) + '</span>'; }).join('') + '</div>'
          + '<div class="qzq-situ" id="qzSitu">' + situacao(vm) + '</div></div>';
      }
      if(f === 'resposta'){
        const p = vm.p || { o: 0, t: '' }, rv = vm.rev || {}, g = rv.g || '', tot = rv.pr || 0;
        const linhas = [['c', 'Certo', IC.ok, rv.C || 0], ['e', 'Errado', IC.no, rv.E || 0]];
        if(vm.modo === 'ceb') linhas.push(['b', 'Em branco', IC.branco, rv.B || 0]);
        return '<span class="qzq-pill">Pergunta ' + p.o + ' de ' + vm.tot + '</span><p class="qzq-enun menor t-' + tamEnun(p.t) + '">' + esc(p.t) + '</p>'
          + (g ? '<div class="qzq-gab ' + g.toLowerCase() + '">' + (g === 'C' ? IC.ok : IC.no) + 'Gabarito: ' + (g === 'C' ? 'Certo' : 'Errado') + '</div>' : '')
          + '<div class="qzq-barras">' + linhas.map(function(l){
              const certa = l[0] === g.toLowerCase();
              return '<div class="qzq-bl ' + l[0] + (certa || l[0] === 'b' ? '' : ' apagado') + '"><span class="qzq-bl-n">' + l[2] + l[1] + '</span><span class="qzq-bl-trilho"><i data-w="' + pct(l[3], tot) + '"></i></span><span class="qzq-bl-q">' + l[3] + '</span></div>';
            }).join('') + '</div>'
          + '<div class="qzq-revpe"><span>Acertaram <b>' + (rv.ac || 0) + ' de ' + tot + '</b> (' + pct(rv.ac, tot) + '%)</span>' + (rv.sem ? '<span>Sem resposta: <b>' + rv.sem + '</b></span>' : '') + '</div>';
      }
      if(f === 'ranking'){
        const rk = vm.rk || [], anima = rk.some(function(x){ return x.posDe !== x.pos || x.ptsDe !== x.pts; });
        return '<div class="qzq-cab"><span class="qzq-pill">Ranking · depois da pergunta ' + (vm.p ? vm.p.o : '') + ' de ' + vm.tot + '</span><span class="qzq-pill mudo">' + vm.np + ' na sala</span></div>'
          + '<div class="qzq-rk" id="qzRk" style="height:' + (Math.max(rk.length, 1) * H_RK) + 'em">' + rk.map(function(x){
              const de = anima ? (x.posDe <= 5 ? (x.posDe - 1) * H_RK : 5 * H_RK + .6) : (x.pos - 1) * H_RK;
              const info = x.seq >= 2 ? '<span class="qzq-rk-s seq">' + IC.seq + x.seq + ' certas seguidas</span>' : x.sub > 0 ? '<span class="qzq-rk-s">' + IC.sobe + 'subiu ' + x.sub + '</span>' : '<span></span>';
              return '<div class="qzq-rk-l" data-pid="' + esc(x.id) + '" data-para="' + ((x.pos - 1) * H_RK) + '" style="top:' + de + 'em;opacity:' + (anima && x.posDe > 5 ? 0 : 1) + '">'
                + '<span class="qzq-rk-p">' + x.pos + '</span><span class="qzq-av">' + esc(ini(x.a)) + '</span><span class="qzq-rk-n">' + esc(x.a) + '</span>' + info
                + '<span class="qzq-rk-pts" data-de="' + (anima ? x.ptsDe : x.pts) + '" data-ate="' + x.pts + '">' + fmtPts(vm.modo, anima ? x.ptsDe : x.pts) + '</span>' + botaoX(x.id, x.a) + '</div>';
            }).join('') + (rk.length ? '' : '<p class="qzq-vazio">Ninguém pontuou ainda.</p>') + '</div>';
      }
      if(f === 'fim'){
        const pd = vm.pd || [], ordem = [pd[1], pd[0], pd[2]], lugar = [2, 1, 3], alt = { 1: 100, 2: 76, 3: 57 };
        const dif = vm.dif || [];
        return '<div class="qzq-cab"><span class="qzq-pill">Fim do quiz</span><span class="qzq-pill mudo">' + vm.np + (vm.np === 1 ? ' participante · ' : ' participantes · ') + vm.tot + (vm.tot === 1 ? ' pergunta' : ' perguntas') + '</span></div>'
          + '<div class="qzq-fim"><div class="qzq-fim-pd"><div class="qzq-podio">' + ordem.map(function(x, k){
              if(!x) return '<div></div>';
              const L = lugar[k];
              return '<div class="qzq-pd p' + L + '"><div class="qzq-pd-nome" data-l="' + L + '"><b>' + esc(x.a) + '</b><span>' + ptsRot(vm.modo, x.pts) + (x.ac != null ? ' · ' + x.ac + ' de ' + vm.tot : '') + '</span></div>'
                + '<div class="qzq-pd-col" data-l="' + L + '" data-h="' + alt[L] + '"><b>' + L + 'º</b></div></div>';
            }).join('') + '</div><div class="qzq-chao"></div></div>'
          + '<div class="qzq-dif-box"><h3>Quanto cada pergunta derrubou</h3><div class="qzq-dif">' + dif.map(function(e, k){
              return '<div><span class="qzq-dif-n">P' + (k + 1) + '</span><span class="qzq-dif-tr"><i data-w="' + (e == null ? 0 : e) + '"></i></span><span class="qzq-dif-q">' + (e == null ? '—' : e + '%') + '</span></div>';
            }).join('') + '</div><p class="qzq-dif-exp">Quem errou, deixou em branco ou não respondeu. A barra maior é a que vale comentar.</p></div></div>';
      }
      return '';
    }
    function chip(x, botaoX){ return '<span class="qzq-nome" data-pid="' + esc(x[0]) + '"><span class="qzq-av">' + esc(ini(x[1])) + '</span><span class="qzq-ap">' + esc(x[1]) + '</span>' + botaoX(x[0], x[1]) + '</span>'; }
    const pct = function(a, b){ return b ? Math.round((Number(a) || 0) / b * 100) : 0; };
    function situacao(vm){
      const pr = vm.pr || 0, n = vm.n || 0, falta = Math.max(0, pr - n);
      if(pr > 0 && n >= pr) return '<span class="ok">' + IC.ok + 'Todos responderam. ' + (vm.p && vm.p.fe == null ? 'Agora é mostrar a resposta.' : 'O relógio parou: a resposta vem a seguir.') + '</span>';
      if(vm.fim) return '<span class="ok">' + IC.rel + 'O tempo acabou. ' + (falta === 1 ? '1 pessoa ficou sem responder.' : falta + ' pessoas ficaram sem responder.') + '</span>';
      return IC.gente + (pr === 0 ? 'Ninguém na sala do quiz ainda.' : falta === 1 ? 'Falta 1 pessoa.' : 'Faltam ' + falta + ' pessoas.');
    }
    // o que muda sem redesenhar (a contagem, os assentos, os nomes chegando)
    function atualizar(vm, r){
      if(vm.f === 'espera'){
        const box = r.querySelector('#qzNomes'); if(!box) return;
        const quer = new Map(vm.ps.map(function(x){ return [x[0], x]; }));
        $$('.qzq-nome', box).forEach(function(el){ if(!quer.has(el.dataset.pid) && !el.classList.contains('saindo')){ el.classList.add('saindo'); setTimeout(function(){ el.remove(); }, 560); } });
        const botaoX = function(id, ap){ return api.dirige() ? '<button type="button" class="qzq-tirar" data-qz-tirar="' + esc(id) + '" aria-label="Tirar ' + esc(ap) + ' do quiz" title="Tirar do quiz">' + IC.x + '</button>' : ''; };
        const mais = box.querySelector('#qzMais');
        quer.forEach(function(x, id){
          const el = box.querySelector('.qzq-nome[data-pid="' + CSS.escape(id) + '"]');
          if(el){ const a = el.querySelector('.qzq-ap'); if(a && a.textContent !== x[1]){ a.textContent = x[1]; el.querySelector('.qzq-av').textContent = ini(x[1]); } return; }
          const t = document.createElement('template'); t.innerHTML = chip(x, botaoX);
          box.insertBefore(t.content.firstChild, mais);
        });
        const m = vm.np - vm.ps.length;
        if(m > 0){ if(mais) mais.textContent = '+' + m; else box.insertAdjacentHTML('beforeend', '<span class="qzq-mais" id="qzMais">+' + m + '</span>'); } else if(mais) mais.remove();
        const n = r.querySelector('#qzLobbyN');
        if(n && n.textContent !== String(vm.np)){ n.textContent = vm.np; pulsar(n); }
        const qr = r.querySelector('.qzq-qr'); if(qr && qr.querySelector('.qzq-qr-vazio') && qrAtual()) qr.innerHTML = qrSvg(qrAtual()) + '<small>Aponte a câmera</small>';
        return;
      }
      if(vm.f === 'pergunta'){
        const n = r.querySelector('#qzRespN');
        if(n && n.textContent !== String(vm.n || 0)){ n.textContent = vm.n || 0; pulsar(n); }
        const pr = r.querySelector('#qzPr'); if(pr) pr.textContent = vm.pr || 0;
        const b = r.querySelector('#qzRespBarra'); if(b) b.style.width = pct(vm.n, vm.pr) + '%';
        const as = r.querySelector('#qzAssentos');
        if(as){
          const quer = new Set(vm.ps.map(function(x){ return x[0]; }));
          $$('.qzq-assento', as).forEach(function(el){ if(!quer.has(el.dataset.pid)) el.remove(); });
          vm.ps.forEach(function(x){ if(!as.querySelector('.qzq-assento[data-pid="' + CSS.escape(x[0]) + '"]')) as.insertAdjacentHTML('beforeend', '<span class="qzq-assento" data-pid="' + esc(x[0]) + '" title="' + esc(x[1]) + '">' + esc(ini(x[1])) + '</span>'); });
          const lit = new Set(vm.lit || []);
          $$('.qzq-assento', as).forEach(function(el){ el.classList.toggle('on', lit.has(el.dataset.pid)); });
        }
        const st = r.querySelector('#qzSitu'); if(st) st.innerHTML = situacao(vm);
        return;
      }
      // resposta, ranking e pódio: redesenha (sem animar de novo) só se os dados mudaram (alguém saiu, outra pessoa que dirige mexeu)
      const sig = assinar(vm);
      if(sig !== Q.assinatura){ Q.assinatura = sig; r.innerHTML = '<div class="qzq">' + htmlFase(vm) + '<span class="qzq-marca">Falcon</span></div>'; posPintura(vm, false); }
    }
    function pulsar(el){ el.classList.remove('pulsa'); void el.offsetWidth; el.classList.add('pulsa'); }
    // depois de desenhar: as barras crescem, o ranking desliza, o pódio sobe
    function posPintura(vm, animar){
      const r = document.getElementById('qzRaiz'); if(!r) return;
      const dois = function(f){ requestAnimationFrame(function(){ requestAnimationFrame(f); }); };
      if(vm.f === 'resposta'){
        if(!animar) r.classList.add('sem-anim');
        dois(function(){ $$('.qzq-bl-trilho i', r).forEach(function(i){ i.style.width = i.dataset.w + '%'; }); if(!animar) setTimeout(function(){ r.classList.remove('sem-anim'); }, 50); });
      }
      else if(vm.f === 'ranking'){
        if(!animar){ $$('.qzq-rk-l', r).forEach(function(el){ el.style.top = el.dataset.para + 'em'; el.style.opacity = 1; }); $$('.qzq-rk-pts', r).forEach(function(el){ el.textContent = fmtPts(vm.modo, Number(el.dataset.ate)); }); return; }
        dois(function(){
          $$('.qzq-rk-l', r).forEach(function(el){ el.style.top = el.dataset.para + 'em'; el.style.opacity = 1; });
          const els = $$('.qzq-rk-pts', r), t0 = performance.now();
          (function passo(t){
            const k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 3);
            els.forEach(function(el){ const de = Number(el.dataset.de), ate = Number(el.dataset.ate); el.textContent = fmtPts(vm.modo, Math.round(de + (ate - de) * e)); });
            if(k < 1 && document.getElementById('qzRaiz') === r) requestAnimationFrame(passo);
          })(t0);
        });
      }
      else if(vm.f === 'fim'){
        const subir = function(L){ const col = r.querySelector('.qzq-pd-col[data-l="' + L + '"]'), nm = r.querySelector('.qzq-pd-nome[data-l="' + L + '"]'); if(col) col.style.height = col.dataset.h + '%'; if(nm) nm.classList.add('ve'); };
        const difs = function(){ $$('.qzq-dif-tr i', r).forEach(function(i){ i.style.width = i.dataset.w + '%'; }); };
        if(!animar){ r.classList.add('sem-anim'); [3, 2, 1].forEach(subir); difs(); setTimeout(function(){ r.classList.remove('sem-anim'); }, 50); return; }
        [3, 2, 1].forEach(function(L, k){ setTimeout(function(){ if(document.getElementById('qzRaiz') !== r) return; const col = r.querySelector('.qzq-pd-col[data-l="' + L + '"]'); if(col) col.style.height = col.dataset.h + '%'; setTimeout(function(){ const nm = r.querySelector('.qzq-pd-nome[data-l="' + L + '"]'); if(nm) nm.classList.add('ve'); }, 700); }, 250 + k * 650); });
        setTimeout(difs, 2300);
      }
    }
    // o relógio da pergunta (10 vezes por segundo, pelo relógio do servidor)
    function ligarTique(){ if(!Q.tiqueT){ Q.tiqueT = setInterval(tique, 100); tique(); } }
    function pararTique(){ if(Q.tiqueT){ clearInterval(Q.tiqueT); Q.tiqueT = null; } }
    function tique(){
      const vm = vmAtual(), r = document.getElementById('qzRaiz');
      if(!vm || vm.f !== 'pergunta' || !vm.p || !r){ pararTique(); return; }
      const agora = Date.now() + offsetDe(vm), p = vm.p, seg = r.querySelector('#qzSeg'), arco = r.querySelector('#qzArco');
      const todos = (vm.pr || 0) > 0 && (vm.n || 0) >= vm.pr;
      if(p.fe == null){ if(seg && !todos) seg.textContent = mmss(agora - p.ab); return; }
      const dur = Math.max(1, p.fe - p.ab), resta = Math.max(0, p.fe - agora);
      if(todos) return;   // todos responderam: o relógio para onde estava
      if(arco) arco.style.strokeDashoffset = String(207.3 * (1 - resta / dur));
      if(seg) seg.textContent = Math.ceil(resta / 1000);
      if(resta <= 0){
        const rel = r.querySelector('#qzRel'); if(rel) rel.classList.add('fim');
        if(api.dirige() && !Q.fimTempo){ Q.fimTempo = true; avisarPergunta(); const st = r.querySelector('#qzSitu'); const v2 = construir(); if(st && v2) st.innerHTML = situacao(v2); painel(); mandarConv(); autoRevelar(); }
        if(!api.dirige() && vm.fim !== true){ const st = r.querySelector('#qzSitu'); if(st) st.innerHTML = situacao(Object.assign({}, vm, { fim: true })); }
      }
    }

    // ── a sala: o quadro do quiz vai a todos os que têm conta ──
    // Quem conta o andamento (quem entrou, quantos responderam) é o principal. Quem dirige sem ser o principal manda o que
    // ELE fez (lançou, avançou, tirou do quadro). Quem só assiste desenha o que chega; quem dirige lê o servidor (deOutro).
    const semQuadro = function(){ return { f: '', desc: Q.descartado || '' }; };
    function mandarConv(imediato, meu){
      if(!api.dirige() || !api.sala.ligada() || !api.sala.dentro()) return;
      if(meu) Q.convMeu = true;
      if(!api.sala.souPrincipal() && !Q.convMeu) return;
      if(Q.convT && !imediato) return;
      const falta = imediato ? 0 : Math.max(0, 700 - (Date.now() - Q.convUlt));
      clearTimeout(Q.convT);
      Q.convT = setTimeout(function(){
        Q.convT = null; Q.convUlt = Date.now(); Q.convMeu = false;
        // o QR vai à parte (é o maior pedaço) e só quando o código muda
        const k = Q.quiz && Q.pl ? String(Q.pl.codigo || '') : '';
        if(k && Q.qrMandado !== k){ Q.qrMandado = k; mandarQr(); }
        api.sala.enviar('qz', construir() || semQuadro(), { assunto: 'qz', so: 'equipe' });
      }, falta);
    }
    function mandarQr(para){
      if(!api.dirige() || !api.sala.ligada() || !Q.pl || !Q.pl.qr) return;
      api.sala.enviar('qzqr', { cod: Q.pl.codigo, qr: Q.pl.qr }, para ? { para: [para] } : { assunto: 'qzqr', so: 'equipe' });
    }
    function receber(tipo, o, de){
      if(tipo !== 'qz' && tipo !== 'qzqr') return false;
      if(!api.sala.dirigeUid(de) || !o || typeof o !== 'object') return true;
      if(api.dirige()){ if(tipo === 'qz') deOutro(o); return true; }
      if(tipo === 'qzqr'){ if(o.qr && o.qr.d) Q.convQr = { n: Number(o.qr.n) || 0, d: String(o.qr.d) }; pintar(); return true; }
      const fAntes = Q.conv ? Q.conv.f : '';
      Q.conv = limparConv(o);
      if(Q.conv.ag) Q.convOff = Q.conv.ag - Date.now();
      if(Q.conv.f !== fAntes){ Q.animar = true; abaConvidadoVisivel(); }
      pintar(); painelLogo();
      return true;
    }
    // ── o quiz é um só para todos os que dirigem (27/12) ──
    // O aviso da sala diz que outra pessoa que dirige mexeu no quiz. O que é do servidor (o quiz, a pergunta, o código) eu
    // leio de novo lá, e a leitura liga o tempo real; o que é só do quadro (escondido, fora da gravação, resposta sozinha,
    // tirado) vale a última escolha, de quem for. Sem isto, quem já estava na sala não via o quiz lançado depois.
    const ondeEsta = function(o){ return o.f ? [o.id, o.f, o.p ? o.p.o : '', o.cod].join('|') : ''; };
    function deOutro(o){
      const vm = limparConv(o), n = function(v){ return Number(v) || 0; };
      vm.id = String(o.id == null ? '' : o.id).slice(0, 40);
      const desc = String(o.desc == null ? '' : o.desc).slice(0, 40), va = n(o.va);
      let mudou = false;
      if(vm.f && vm.id && va > (Q.outra ? Q.outra.va : 0)) Q.outra = { id: vm.id, va: va, vis: vm.vis, ng: vm.ng, soz: !!o.soz };
      if(desc && desc !== Q.descartado && (Q.quiz ? String(Q.quiz.id) === desc : n(desc) > n(Q.descartado))){
        Q.descartado = desc; mudou = !!Q.quiz;
        if(Q.quiz){ aplicarQuiz(null); Q.antes = null; Q.seq = {}; }
        gravarLocal();
      }
      if(adotar()) mudou = true;
      if(mudou){ pintar(); painel(); if(api.sala.souPrincipal()) mandarConv(true); }
      const dela = ondeEsta(vm);
      if(dela !== ondeEsta(construir() || {}) && dela !== Q.lida && !(vm.f && vm.id === Q.descartado)){ Q.lida = dela; agendarVer(0); }
    }
    function adotar(){
      const o = Q.outra;
      if(!o || !Q.quiz || String(Q.quiz.id) !== o.id || o.va <= Q.va) return false;
      Q.vis = o.vis; Q.ng = o.ng; Q.monta.sozinho = o.soz; lembrarQuiz(o.va);
      return true;
    }
    // a aba Quiz de quem só assiste aparece enquanto há quiz no quadro (o estúdio reavalia as abas a cada redesenho; aqui
    // a mudança vem por mensagem, sem redesenho)
    function visivel(){ return api.dirige() || !!(Q.conv && Q.conv.f && Q.conv.f !== 'fim'); }
    function abaConvidadoVisivel(){
      const b = document.querySelector('#abas [data-aba="quiz"]'); if(!b) return;
      const v = visivel();
      if(b.hidden === !v) return;
      b.hidden = !v;
      if(!v && S.aba === 'quiz') api.irAba(S.sala ? 'sala' : 'antes');
    }
    // o que chega da sala é conferido antes de desenhar (texto vira texto; números, números)
    function limparConv(o){
      const s = function(v, m){ return String(v == null ? '' : v).slice(0, m || 400); };
      const num = function(v){ const n = Number(v); return Number.isFinite(n) ? n : 0; };
      const f = ['espera', 'pergunta', 'resposta', 'ranking', 'fim'].indexOf(o.f) >= 0 ? o.f : '';
      const vm = { f: f, vis: o.vis !== false, ng: o.ng !== false, cod: s(o.cod, 12), tot: num(o.tot), modo: ['vel', 'ceb', 'ac'].indexOf(o.modo) >= 0 ? o.modo : 'vel', ts: o.ts == null ? null : num(o.ts), ag: num(o.ag), np: num(o.np),
        ps: Array.isArray(o.ps) ? o.ps.slice(0, MAX_CHIPS).map(function(x){ return [s(x && x[0], 40), s(x && x[1], 40)]; }) : [] };
      if(o.p && typeof o.p === 'object') vm.p = { o: num(o.p.o), t: s(o.p.t, 1600), c: s(o.p.c, 1600), fo: s(o.p.fo, 200), ab: num(o.p.ab), fe: o.p.fe == null ? null : num(o.p.fe) };
      if(f === 'pergunta'){ vm.n = num(o.n); vm.pr = num(o.pr); vm.lit = Array.isArray(o.lit) ? o.lit.slice(0, 500).map(function(x){ return s(x, 40); }) : []; vm.fim = !!o.fim; }
      if(o.rev && typeof o.rev === 'object') vm.rev = { g: o.rev.g === 'C' || o.rev.g === 'E' ? o.rev.g : '', C: num(o.rev.C), E: num(o.rev.E), B: num(o.rev.B), sem: num(o.rev.sem), ac: num(o.rev.ac), pr: num(o.rev.pr) };
      if(Array.isArray(o.rk)) vm.rk = o.rk.slice(0, 5).map(function(x){ return { id: s(x.id, 40), a: s(x.a, 40), pts: num(x.pts), ptsDe: num(x.ptsDe), pos: Math.max(1, num(x.pos)), posDe: Math.max(1, num(x.posDe)), seq: num(x.seq), sub: num(x.sub) }; });
      if(Array.isArray(o.pd)) vm.pd = o.pd.slice(0, 3).map(function(x){ return x ? { a: s(x.a, 40), pts: num(x.pts), ac: x.ac == null ? null : num(x.ac) } : null; });
      if(Array.isArray(o.dif)) vm.dif = o.dif.slice(0, MAX_PERG).map(function(x){ return x == null ? null : Math.max(0, Math.min(100, num(x))); });
      return vm;
    }

    // ── a aba Quiz ──
    function painelLogo(){
      if(Q.painelT) return;
      Q.painelT = setTimeout(function(){ Q.painelT = null; painel(); }, 400);
    }
    function painel(){
      if(S.aba !== 'quiz') return;
      const a = document.activeElement;
      if(a && a.closest && a.closest('#painel') && a.matches('input, textarea, select')) return;   // escrevendo: não redesenha por cima
      api.renderPainel();
    }
    function renderAba(el){
      if(!api.dirige()){ el.innerHTML = abaConvidado(); return; }
      el.innerHTML = '<div class="qz-pn">' + (Q.erroCarga ? '<div class="caixa verm"><h4>O quiz não abriu</h4><p>' + esc(Q.erroCarga) + '</p><button class="mini-tog" type="button" data-qz="recarregar">Tentar de novo</button></div>' : '')
        + (Q.quiz ? abaNoAr() : abaMontar()) + '</div>';
    }
    function abaConvidado(){
      const v = Q.conv;
      if(!v || !v.f) return '<p class="dica">Quando quem dirige lançar um quiz, ele aparece aqui e no quadro.</p>';
      return '<div class="caixa ouro"><h4>Quiz no quadro</h4><p>Para jogar, abra no celular <b>' + ENDERECO + '</b> e digite o código <b class="qz-cod-m">' + esc(fmtCod(v.cod)) + '</b>. Sem conta.</p>'
        + (v.cod ? '<a class="btn btn-sm" href="' + LINK + '?c=' + encodeURIComponent(v.cod) + '" target="_blank" rel="noopener">Jogar nesta tela, numa aba nova</a>' : '') + '</div>'
        + '<p class="dica">O quiz não conta no desempenho de ninguém.</p>';
    }
    function abaMontar(){
      const m = Q.monta, n = m.perguntas.length, livre = m.tempoTipo === 'livre';
      const tempoV = m.tempoTipo === 'fixo' ? String(m.tempo) : m.tempoTipo;
      const seg = function(grupo, ops, val){ return '<div class="seg" data-grupo="' + grupo + '">' + ops.map(function(o){ return '<button type="button" data-v="' + o[0] + '"' + (String(val) === String(o[0]) ? ' class="on"' : '') + '>' + o[1] + '</button>'; }).join('') + '</div>'; };
      const tog = function(k, on, txt, sm){ return '<div class="tog' + (on ? ' on' : '') + '" data-qz-tog="' + k + '" role="switch" aria-checked="' + !!on + '" tabindex="0"><span>' + txt + (sm ? '<small>' + sm + '</small>' : '') + '</span><span class="tg"></span></div>'; };
      const exp = m.modo === 'vel' && livre ? 'Certa vale de 500 a 1.000 pontos pela rapidez. Sem tempo, a conta vai até a última resposta, ou até você mostrar a resposta.' : EXP[m.modo];
      return '<div class="blk-t"><span class="lab">Montar o quiz</span><span class="sub">' + n + (n === 1 ? ' pergunta' : ' perguntas') + '</span></div>'
        + '<p class="dica qz-topo-dica">Certo ou Errado, ao vivo. Quem tiver o código responde pelo celular, sem conta. O gabarito fica escondido até você mostrar. Não conta no desempenho de ninguém.</p>'
        + (n ? '<div class="qz-lista">' + m.perguntas.map(function(p, i){
            return '<div class="qz-cq"><span class="qz-cq-n">' + (i + 1) + '</span><div class="qz-cq-t"><p>' + esc(curto(p.texto, 200)) + '</p><small>' + esc(p.origem === 'banco' ? (p.fonte || 'Do Banco de questões') : 'Escrita agora') + '</small></div>'
              + '<span class="qz-gab ' + String(p.gabarito).toLowerCase() + '" title="Gabarito (só você vê)">' + esc(p.gabarito) + '</span>'
              + '<span class="qz-cq-ac">' + (i > 0 ? '<button type="button" class="qz-ico" data-qz="subir" data-i="' + i + '" title="Subir" aria-label="Subir a pergunta ' + (i + 1) + '">' + IC.cima + '</button>' : '') + '<button type="button" class="qz-ico perigo" data-qz="tirarQ" data-i="' + i + '" title="Tirar" aria-label="Tirar a pergunta ' + (i + 1) + '">' + IC.x + '</button></span></div>';
          }).join('') + '</div>' : '<div class="qz-vazio">Nenhuma pergunta ainda.</div>')
        + '<div class="qz-add"><button type="button" class="btn btn-sm" data-qz="banco"' + (n >= MAX_PERG ? ' disabled' : '') + '>+ Do Banco de questões</button><button type="button" class="btn btn-sm" data-qz="escrever"' + (n >= MAX_PERG ? ' disabled' : '') + '>+ Escrever uma agora</button>'
        + (n > 1 ? '<button type="button" class="mini-tog" data-qz="limpar">Tirar todas</button>' : '') + '</div>'
        + '<div class="qz-op"><div class="qz-op-t">Tempo para responder</div>' + seg('qzTempo', [[10, '10 s'], [20, '20 s'], [30, '30 s'], [60, '60 s'], ['outro', 'Outro'], ['livre', 'Sem tempo']], tempoV)
        + (m.tempoTipo === 'outro' ? '<label class="qz-outro"><input class="inp" type="number" id="qzOutro" min="5" max="600" step="5" inputmode="numeric" value="' + m.tempoOutro + '" aria-label="Tempo em segundos"><span>segundos (de 5 a 600)</span></label>' : '')
        + (livre ? '<p class="dica">A pergunta fica aberta até todos responderem ou até você clicar em Mostrar a resposta. O relógio só conta o tempo que passou.</p>' : '') + '</div>'
        + '<div class="qz-op"><div class="qz-op-t">Como contam os pontos</div>' + seg('qzModo', [['vel', 'Velocidade'], ['ceb', 'Estilo Cebraspe'], ['ac', 'Só acerto']], m.modo) + '<p class="dica">' + exp + '</p></div>'
        + '<div class="qz-op"><div class="qz-op-t">Durante o quiz</div>'
        + tog('rankingCada', m.rankingCada, 'Mostrar o ranking depois de cada pergunta')
        + tog('sozinho', m.sozinho, 'Mostrar a resposta sozinho', 'Quando todos responderem ou o tempo acabar.')
        + tog('ng', Q.ng, 'O quadro do quiz entra na gravação', avisoNg()) + '</div>'
        + '<button type="button" class="btn btn-primary qz-larga" data-qz="abrirSala"' + (!n || Q.ocupado ? ' disabled' : '') + '>' + (Q.ocupado === 'abrir' ? 'Abrindo…' : 'Abrir a sala do quiz') + '</button>'
        + (Q.pl ? '<div class="caixa qz-pl"><h4>Plateia aberta · código ' + esc(fmtCod(Q.pl.codigo)) + '</h4><p>' + pessoas().length + (pessoas().length === 1 ? ' pessoa entrou' : ' pessoas entraram') + ' pelo celular. O mesmo código vale para o próximo quiz desta aula.</p><button type="button" class="mini-tog" data-qz="fecharPlateia">Fechar a plateia</button></div>' : '');
    }
    function avisoNg(){
      if(!Q.ng) return 'Desligado: só quem está na sala vê; quem entrou pelo link também deixa de ver.' + (api.capturaModo() === 'recorte' ? ' Atenção: neste navegador, o que fica por cima do quadro entra na gravação mesmo assim.' : '');
      return 'A gravação e quem entrou pelo link veem o código, as perguntas, o ranking e o pódio.';
    }
    function abaNoAr(){
      const f = fase(), k = FASES.map(function(x){ return x[0]; }).indexOf(f), ps = porPontos(), comecou = f !== 'espera';
      const prox = rotuloProximo(), pr = presentes(), chama = (f === 'pergunta' && (Q.todos || Q.fimTempo)) || (f === 'espera' && ps.length > 0);
      const espera = Q.enqAberta && abreProxima();
      const pd = pergDir();
      const tog = function(kk, on, txt, sm){ return '<div class="tog' + (on ? ' on' : '') + '" data-qz-tog="' + kk + '" role="switch" aria-checked="' + !!on + '" tabindex="0"><span>' + txt + (sm ? '<small>' + sm + '</small>' : '') + '</span><span class="tg"></span></div>'; };
      return '<div class="blk-t"><span class="lab">' + (f === 'fim' ? 'Quiz encerrado' : 'Quiz no ar') + '</span><span class="sub">' + total() + (total() === 1 ? ' pergunta · ' : ' perguntas · ') + rotTempo(Q.quiz.tempo_s == null ? null : Q.quiz.tempo_s) + '</span></div>'
        + '<ol class="qz-passos">' + FASES.map(function(x, i){ const extra = (x[0] === 'pergunta' || x[0] === 'resposta' || x[0] === 'ranking') && i <= k && f !== 'fim' && ordemAtual() ? ' ' + ordemAtual() + '/' + total() : ''; return '<li class="' + (i < k ? 'feito' : i === k ? 'agora' : '') + '"' + (i === k ? ' aria-current="step"' : '') + '>' + x[1] + extra + '</li>'; }).join('') + '</ol>'
        + (Q.pl ? '<div class="caixa ouro qz-codbox"><span class="lab">Código da plateia</span><b class="qz-cod">' + esc(fmtCod(Q.pl.codigo)) + '</b><span class="sub">' + ENDERECO + '</span></div>' : '')
        + (prox ? '<button type="button" class="btn btn-primary qz-larga' + (chama ? ' chama' : '') + '" data-qz="prox"' + (Q.ocupado || (f === 'espera' && !ps.length) || espera ? ' disabled' : '') + '>' + (Q.ocupado && Q.ocupado !== 'tirar' ? 'Um momento…' : esc(prox)) + '</button>' : '')
        + (espera ? '<p class="dica qz-espera-enq">Há uma enquete aberta: encerre a enquete (aba Enquete) para abrir a próxima pergunta. Uma coisa por vez no celular.</p>' : '')
        + (f === 'espera' && !ps.length ? '<p class="dica">O botão Começar acende quando a primeira pessoa entrar pelo celular.</p>' : '')
        + (f === 'pergunta' ? '<p class="dica qz-conta">' + Q.n + ' de ' + pr + ' responderam' + (Q.fimTempo ? ' · o tempo acabou' : '') + '.</p>' : '')
        + (pd && (f === 'pergunta' || f === 'resposta') ? '<div class="caixa qz-agora"><h4>Pergunta ' + ordemAtual() + ' · gabarito <span class="qz-gab ' + String(pd.gabarito || '').toLowerCase() + '">' + esc(pd.gabarito || '?') + '</span></h4><p>' + esc(curto(pd.texto, 400)) + '</p><p class="dica">Só você vê o gabarito aqui.</p></div>' : '')
        + '<div class="qz-sec">' + (f !== 'fim' ? '<button type="button" class="btn btn-sm" data-qz="vis">' + (Q.vis ? IC.olhoNao + 'Esconder do quadro' : IC.olho + 'Mostrar no quadro') + '</button><button type="button" class="btn btn-sm btn-danger" data-qz="encerrar"' + (Q.ocupado ? ' disabled' : '') + '>Encerrar o quiz</button>'
          : '<button type="button" class="btn btn-sm" data-qz="csv">' + IC.baixar + 'Baixar o resultado</button><button type="button" class="btn btn-sm" data-qz="vis">' + (Q.vis ? IC.olhoNao + 'Tirar do quadro' : IC.olho + 'Mostrar no quadro') + '</button>') + '</div>'
        + (f !== 'fim' ? tog('sozinho', Q.monta.sozinho, 'Mostrar a resposta sozinho', 'Quando todos responderem ou o tempo acabar.') + tog('ng', Q.ng, 'O quadro do quiz entra na gravação', avisoNg()) : '')
        + '<div class="blk-t qz-gente-t"><span class="lab">' + (comecou ? 'Placar' : 'Na sala do quiz') + '</span><span class="sub">' + ps.length + '</span></div>'
        + (ps.length ? '<div class="qz-gente">' + ps.map(function(p, i){
            return '<div class="qz-ps" data-pid="' + esc(p.id) + '">' + (comecou ? '<span class="qz-ps-p">' + (Number(p.posicao) || i + 1) + '</span>' : '') + '<span class="qz-ps-n">' + esc(p.apelido) + '</span>'
              + (comecou ? '<span class="qz-ps-pts">' + esc(ptsRot(Q.quiz.modo, Number(p.pontos) || 0)) + '</span>' : '')
              + (f !== 'fim' ? '<button type="button" class="qz-ico perigo" data-qz-tirar="' + esc(p.id) + '" title="Tirar do quiz" aria-label="Tirar ' + esc(p.apelido) + ' do quiz">' + IC.x + '</button>' : '') + '</div>';
          }).join('') + '</div>' : '<p class="dica">Ninguém entrou ainda. No celular: ' + ENDERECO + ' e o código.</p>')
        + (f !== 'fim' && ps.length ? '<p class="dica">Apelido ofensivo? Clique no X aqui, ou passe o mouse no nome, no quadro.</p>' : '')
        + (f === 'fim' ? '<button type="button" class="btn btn-primary qz-larga" data-qz="prox">Fazer outro quiz</button>' + (Q.pl ? '<button type="button" class="mini-tog qz-fecha-pl" data-qz="fecharPlateia">Fechar a plateia</button>' : '') : '');
    }
    const curto = function(t, n){ t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };

    // ── montar: do Banco e escrita na hora ──
    function abrirBanco(){
      api.janela('<span class="lab">Quiz · Banco de questões</span><h2>Assertivas do Banco</h2><p class="sub">Certo ou Errado' + (S.materia ? ', de ' + esc(S.materia) : '') + '. O gabarito só aparece para quem dirige; no celular, nunca antes da hora.</p>'
        + '<input class="inp" id="qzBusca" type="search" autocomplete="off" placeholder="Buscar no texto (ex.: Mercosul, Vestfália)" value="' + esc(Q.banco.termo) + '">'
        + '<div class="qz-banco" id="qzBanco"></div>'
        + '<div class="jan-pe"><span class="dica" id="qzBancoN"></span><span class="esp" style="flex:1"></span><button class="btn btn-primary" type="button" data-fechar="1">Pronto</button></div>', true, function(){ painel(); });
      pintarBanco();
      buscarBanco();
      const i = document.getElementById('qzBusca'); if(i) i.focus();
    }
    async function buscarBanco(){
      const vez = ++Q.banco.vez;
      Q.banco.carregando = true; Q.banco.erro = ''; pintarBanco();
      try{
        const d = await chamar('banco', { evento: evento, busca: Q.banco.termo || undefined, limite: 40 });
        if(vez !== Q.banco.vez) return;
        Q.banco.itens = (Array.isArray(d.itens) ? d.itens : Array.isArray(d.banco) ? d.banco : Array.isArray(d.lista) ? d.lista : []).filter(function(x){ return x && x.tf_item_id != null && (x.gabarito === 'C' || x.gabarito === 'E'); });
      }catch(e){ if(vez !== Q.banco.vez) return; Q.banco.itens = []; Q.banco.erro = e.message; }
      Q.banco.carregando = false; pintarBanco();
    }
    function pintarBanco(){
      const box = document.getElementById('qzBanco'); if(!box) return;
      const ja = new Set(Q.monta.perguntas.filter(function(p){ return p.origem === 'banco'; }).map(function(p){ return String(p.tf_item_id); }));
      const cheio = Q.monta.perguntas.length >= MAX_PERG;
      box.innerHTML = Q.banco.erro ? '<p class="dica" style="color:var(--red)">Não buscou: ' + esc(Q.banco.erro) + '</p>'
        : Q.banco.carregando && !Q.banco.itens.length ? '<p class="dica">Buscando…</p>'
        : !Q.banco.itens.length ? '<p class="dica">Nada encontrado' + (Q.banco.termo ? ' com "' + esc(Q.banco.termo) + '"' : '') + '. Tente outra palavra.</p>'
        : Q.banco.itens.map(function(x, i){
            const tem = ja.has(String(x.tf_item_id));
            return '<div class="qz-bi"><div class="qz-bi-t">' + (x.contexto ? '<p class="qz-bi-ctx">' + esc(curto(x.contexto, 160)) + '</p>' : '') + '<p>' + esc(x.texto) + '</p><small>' + esc(x.fonte || 'Banco de questões') + '</small></div>'
              + '<span class="qz-gab ' + String(x.gabarito).toLowerCase() + '">' + esc(x.gabarito) + '</span>'
              + '<button type="button" class="btn btn-sm" data-qz="addBanco" data-i="' + i + '"' + (tem || cheio ? ' disabled' : '') + '>' + (tem ? 'No quiz' : 'Pôr no quiz') + '</button></div>';
          }).join('');
      const n = document.getElementById('qzBancoN'); if(n) n.textContent = Q.monta.perguntas.length + (Q.monta.perguntas.length === 1 ? ' pergunta no quiz' : ' perguntas no quiz') + (cheio ? ' (o máximo)' : '');
    }
    function abrirEscrever(){
      Q.escGab = '';
      api.janela('<span class="lab">Quiz</span><h2>Escrever uma assertiva</h2><p class="sub">Uma afirmação para julgar como Certo ou Errado, como na prova.</p>'
        + '<div class="field"><label for="qzTxt">Assertiva</label><textarea class="inp" id="qzTxt" maxlength="1500" placeholder="Ex.: O Tratado de Madri, de 1750, adotou o princípio do uti possidetis."></textarea></div>'
        + '<div class="field"><label>Gabarito (só você vê)</label><div class="seg" data-grupo="qzGab"><button type="button" data-v="C">Certo</button><button type="button" data-v="E">Errado</button></div></div>'
        + '<p class="dica" id="qzEscErro" hidden></p>'
        + '<div class="jan-pe"><button class="btn" type="button" data-fechar="1">Cancelar</button><button class="btn btn-primary" type="button" data-qz="addEscrita">Pôr no quiz</button></div>', false, function(){ painel(); });
      const t = document.getElementById('qzTxt'); if(t) t.focus();
    }
    function addEscrita(){
      const t = document.getElementById('qzTxt'), er = document.getElementById('qzEscErro');
      const txt = String(t && t.value || '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim();
      const msg = !txt ? 'Escreva a assertiva.' : txt.length < 10 ? 'A assertiva está curta demais.' : !Q.escGab ? 'Escolha o gabarito: Certo ou Errado.' : '';
      if(msg){ if(er){ er.hidden = false; er.textContent = msg; er.style.color = 'var(--red)'; } return; }
      Q.monta.perguntas.push({ origem: 'escrita', texto: txt.slice(0, 1500), gabarito: Q.escGab });
      gravarLocal(); api.fechar(); painel();
      toast('Pergunta posta no quiz (' + Q.monta.perguntas.length + ').');
    }
    function csv(){
      const ps = porPontos(), modo = Q.quiz ? Q.quiz.modo : 'vel';
      const linhas = [['Posição', 'Apelido', modo === 'vel' ? 'Pontos' : 'Pontos'].concat(ps.some(function(p){ return p.acertos != null; }) ? ['Certas'] : [])];
      ps.forEach(function(p, i){ const l = [String(Number(p.posicao) || i + 1), String(p.apelido || ''), String(Number(p.pontos) || 0)]; if(linhas[0].length > 3) l.push(p.acertos == null ? '' : String(p.acertos)); linhas.push(l); });
      const txt = '﻿' + linhas.map(function(l){ return l.map(function(c){ return /[;"\n]/.test(c) || /^[=+\-@]/.test(c) ? '"' + c.replace(/"/g, '""').replace(/^([=+\-@])/, "'$1") + '"' : c; }).join(';'); }).join('\r\n');
      const url = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a'); a.href = url; a.download = 'quiz-' + evento + '-' + new Date().toISOString().slice(0, 10) + '.csv';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
    }

    // ── cliques, teclas e campos (só o que é do quiz: data-qz, data-qz-tirar, data-qz-tog e os grupos qz*) ──
    document.addEventListener('click', function(e){
      const t = e.target;
      if(!t || !t.closest) return;
      const tir = t.closest('[data-qz-tirar]');
      if(tir){ e.preventDefault(); if(api.dirige()) pedirTirar(tir.dataset.qzTirar); return; }
      const tg = t.closest('[data-qz-tog]'); if(tg){ alternar(tg.dataset.qzTog); return; }
      const sg = t.closest('.seg[data-grupo^="qz"] button');
      if(sg && !sg.disabled){
        const g = sg.parentElement.dataset.grupo, v = sg.dataset.v;
        if(g === 'qzGab'){ Q.escGab = v; $$('button', sg.parentElement).forEach(function(b){ b.classList.toggle('on', b === sg); }); const er = document.getElementById('qzEscErro'); if(er) er.hidden = true; return; }
        if(g === 'qzTempo'){ if(v === 'outro' || v === 'livre') Q.monta.tempoTipo = v; else { Q.monta.tempoTipo = 'fixo'; Q.monta.tempo = Number(v) || 20; } }
        else if(g === 'qzModo' && EXP[v]) Q.monta.modo = v;
        gravarLocal(); api.renderPainel();
        if(g === 'qzTempo' && v === 'outro'){ const io = document.getElementById('qzOutro'); if(io){ io.focus(); io.select(); } }
        return;
      }
      const b = t.closest('[data-qz]'); if(!b || b.disabled) return;
      const ac = b.dataset.qz, i = Number(b.dataset.i);
      if(ac === 'prox') proximoPasso();
      else if(ac === 'abrirSala') abrirSala();
      else if(ac === 'encerrar') encerrar(false);
      else if(ac === 'encerrarSim'){ api.fechar(); encerrar(true); }
      else if(ac === 'tirarSim') tirar(b.dataset.id);
      else if(ac === 'vis'){ Q.vis = !Q.vis; lembrarQuiz(); pintar(); painel(); mandarConv(true, true); }
      else if(ac === 'fecharPlateia') fecharPlateia();
      else if(ac === 'fecharPlateiaSim'){ api.fechar(); fazer('plateia', async function(){ await chamar('plateia_fechar', { evento: evento }); soltarCanais(); Q.pl = null; aplicarQuiz(null); avisarPlateia(); toast('A plateia fechou: o código não vale mais.'); }); }
      else if(ac === 'csv') csv();
      else if(ac === 'recarregar'){ Q.erroCarga = ''; Q.carregou = false; ver(); }
      else if(ac === 'banco') abrirBanco();
      else if(ac === 'escrever') abrirEscrever();
      else if(ac === 'addEscrita') addEscrita();
      else if(ac === 'addBanco'){
        const x = Q.banco.itens[i]; if(!x || Q.monta.perguntas.length >= MAX_PERG) return;
        if(Q.monta.perguntas.some(function(p){ return p.origem === 'banco' && String(p.tf_item_id) === String(x.tf_item_id); })) return;
        Q.monta.perguntas.push({ origem: 'banco', tf_item_id: x.tf_item_id, texto: String(x.texto || ''), gabarito: x.gabarito, fonte: String(x.fonte || '') });
        gravarLocal(); pintarBanco();
      }
      else if(ac === 'tirarQ'){ Q.monta.perguntas.splice(i, 1); gravarLocal(); api.renderPainel(); }
      else if(ac === 'subir' && i > 0){ const l = Q.monta.perguntas, x = l[i]; l[i] = l[i - 1]; l[i - 1] = x; gravarLocal(); api.renderPainel(); }
      else if(ac === 'limpar'){ Q.monta.perguntas = []; gravarLocal(); api.renderPainel(); }
    });
    document.addEventListener('keydown', function(e){
      const t = e.target;
      if(!t || !t.closest) return;
      if(t.id === 'qzBusca' && e.key === 'Enter'){ e.preventDefault(); clearTimeout(Q.buscaT); Q.banco.termo = t.value.trim().slice(0, 80); buscarBanco(); return; }
      const tg = t.closest('[data-qz-tog]');
      if(tg && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); e.stopPropagation(); alternar(tg.dataset.qzTog); }
    }, true);
    document.addEventListener('input', function(e){
      if(e.target.id !== 'qzBusca') return;
      clearTimeout(Q.buscaT);
      const v = e.target.value.trim().slice(0, 80);
      Q.buscaT = setTimeout(function(){ if(v !== Q.banco.termo){ Q.banco.termo = v; buscarBanco(); } }, 450);
    });
    document.addEventListener('change', function(e){
      if(e.target.id !== 'qzOutro') return;
      const n = Math.round(Number(e.target.value));
      Q.monta.tempoOutro = Number.isFinite(n) && n > 0 ? Math.min(600, Math.max(5, n)) : 45;
      e.target.value = Q.monta.tempoOutro; gravarLocal();
    });
    function alternar(k){
      if(k === 'ng'){
        Q.ng = !Q.ng;
        if(Q.quiz) lembrarQuiz(); else { Q.ngPadrao = Q.ng; gravarLocal(); }
        pintar(); mandarConv(true, true);
        if(Q.quiz) toast(Q.ng ? 'O quadro do quiz entra na gravação.' : 'O quadro do quiz fica fora da gravação: só quem está na sala vê.');
      }
      else if(k === 'rankingCada' || k === 'sozinho'){ Q.monta[k] = !Q.monta[k]; gravarLocal(); if(k === 'sozinho' && Q.quiz){ lembrarQuiz(); mandarConv(true, true); } if(k === 'sozinho' && Q.monta.sozinho && fase() === 'pergunta' && (Q.todos || Q.fimTempo)) autoRevelar(); }
      api.renderPainel();
    }

    // ── o módulo da enquete: a plateia que ele abriu ou fechou, e se há enquete aberta ──
    document.addEventListener('estudio:plateia', function(ev){
      const d = ev.detail || {};
      if(d.de === 'quiz' || !api.dirige()) return;
      if(!d.plateia){ if(Q.pl){ soltarCanais(); Q.pl = null; agendarVer(0); } return; }
      if(!Q.pl || Q.pl.codigo !== d.plateia.codigo){ aplicarPlateia(d.plateia); ouvir(); painelLogo(); }
    });
    document.addEventListener('estudio:enquete', function(ev){
      const a = !!(ev.detail && ev.detail.aberta);
      if(a === Q.enqAberta) return;
      Q.enqAberta = a;
      // o botão muda na hora, sem redesenhar a aba (quem dirige pode estar escrevendo)
      const b = document.querySelector('[data-qz="prox"]'); if(a && b && Q.quiz && abreProxima()) b.disabled = true;
      painelLogo();
    });

    // ── começar ──
    if(api.dirige()) ver();
    // a cada 20 s, enquanto houver quiz no ar: se o tempo real caiu, o estado volta pelo servidor
    setInterval(function(){ if(api.dirige() && Q.quiz && fase() !== 'fim' && document.visibilityState === 'visible' && Date.now() - Q.verUlt > 19000) ver(); }, 5000);
    window.addEventListener('pagehide', soltarCanais);

    return {
      aba: { id: 'quiz', rotulo: 'Quiz', visivel: visivel, render: renderAba },
      receber: receber,
      // quem chega na sala (com conta) recebe o quadro do quiz de quem é o principal; se quem chega também dirige (pode
      // passar a ser o principal), recebe de todos os que dirigem
      aoChegar: function(uid){
        if(!api.dirige() || /^[vq]-/.test(String(uid || '')) || !(api.sala.souPrincipal() || api.sala.dirigeUid(uid))) return;
        if(!Q.quiz && !Q.descartado) return;
        api.sala.enviar('qz', construir() || semQuadro(), { para: [uid] });
        if(Q.quiz) mandarQr(uid);
      },
      // entrei na sala (ou voltei): o servidor diz como o quiz está agora, e só depois de ler eu mando a todos
      aoSala: function(st){ if(st === 'dentro' && api.dirige()){ Q.qrMandado = ''; if(Q.quiz) mandarConv(true); if(Q.carregou) agendarVer(0); } },
      // alguém entrou ou saiu da sala; se eu passei a ser o principal, os convidados passam a receber de mim
      aoPessoas: function(){ if(api.dirige() && Q.quiz && api.sala.souPrincipal()) mandarConv(); },
      aoRender: function(){
        // quem passou a dirigir no meio da aula (a gerência) carrega o quiz; quem deixou de dirigir solta os canais
        if(api.dirige() && !Q.carregou && !Q.carregando) ver();
        if(!api.dirige() && Q.canalNome) soltarCanais();
        const vm = vmAtual();
        if(vm && vm.f && vm.vis){ const r = document.getElementById('qzRaiz'); if(!r || !r.parentNode){ Q.chave = ''; pintar(); } }
      },
    };
  }
})();
