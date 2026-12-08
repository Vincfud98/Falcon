/* Falcon · Ao vivo: a plateia pelo celular (08/12/2026).
   Quem assiste a uma aula do Estúdio abre falcon.grupoubique.com.br/aovivo, digita o código que aparece no quadro (ou lê
   o QR code, que já traz ?c=<código>) e um apelido. Não precisa de conta. Hoje a plateia joga o quiz de Certo ou Errado;
   depois, com o mesmo código, virão a enquete, a nuvem de palavras e as reações.
   Contrato com o servidor: Falcon-cacd-moldes/estudio/aovivo-contrato.md (função estudio-aovivo: entrar, estado,
   responder; tempo real: canal público "aovivo:<canal>" do Supabase, com os eventos quiz, pergunta, fechada, resposta,
   ranking, fim, expulso e fechada_plateia).
   O relógio que vale é o do servidor: cada resposta da função traz "agora", e a contagem da pergunta usa a diferença
   entre o relógio do servidor e o deste aparelho. O gabarito só chega na revelação.
   Guardado no aparelho: a chave do aparelho (sempre a mesma: o professor tira um apelido ofensivo e este aparelho não
   volta naquela aula) e a sessão { codigo, pessoa, segredo, canal, aula }, para voltar sozinho depois de recarregar.
   Se o tempo real cair (celular que dorme, rede ruim), a página pergunta o estado ao servidor a cada 3 segundos. */
(function(){
  'use strict';

  // as duas constantes públicas do projeto (as mesmas de estudio.js e do app; a chave é a pública "anon")
  const SUPABASE_URL = 'https://kluqjqojxzpuiauuidwx.supabase.co';
  const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtsdXFqcW9qeHpwdWlhdXVpZHd4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk2MTU0NDMsImV4cCI6MjA4NTE5MTQ0M30.pY8-vlMFmKAZs5MROg8OJGzsNJGD3Gg0JXbulZmpuS4';
  const FUNCAO = 'estudio-aovivo';
  const ENDERECO = 'falcon.grupoubique.com.br/aovivo';
  const K_APARELHO = 'falcon-aovivo-aparelho', K_SESSAO = 'falcon-aovivo-sessao', K_APELIDO = 'falcon-aovivo-apelido';
  const EVENTOS = ['quiz', 'pergunta', 'fechada', 'resposta', 'ranking', 'fim', 'expulso', 'fechada_plateia'];
  const POLL_MS = 3000;

  const $ = function(s){ return document.querySelector(s); };
  const esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const corpo = $('#corpo');

  const IC = {
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    no: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
    branco: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 12h12"/></svg>',
    rel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/></svg>',
    porta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5M15 12H4"/></svg>',
    rede: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2 8.5a15 15 0 0 1 20 0M5 12a10.5 10.5 0 0 1 14 0M8.5 15.5a5.5 5.5 0 0 1 7 0"/><circle cx="12" cy="19" r="1.2" fill="currentColor"/></svg>',
  };

  // ── guardar no aparelho (sem localStorage, como na janela anônima do Safari, fica só na memória) ──
  const memoria = {};
  function ler(k){ try{ const v = localStorage.getItem(k); return v == null ? (memoria[k] || null) : v; }catch(_){ return memoria[k] || null; } }
  function gravar(k, v){ memoria[k] = v; try{ if(v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(_){} }
  function sortear(n){
    const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', b = new Uint8Array(n);
    (window.crypto || window.msCrypto).getRandomValues(b);
    let s = ''; for(let i = 0; i < n; i++) s += abc[b[i] & 63];
    return s;
  }
  function chaveAparelho(){
    let k = ler(K_APARELHO);
    if(!/^[A-Za-z0-9_-]{32,64}$/.test(k || '')){ k = sortear(40); gravar(K_APARELHO, k); }
    return k;
  }
  function lerSessao(){
    try{
      const s = JSON.parse(ler(K_SESSAO) || 'null');
      return s && /^\d{6}$/.test(s.codigo) && s.segredo && s.pessoa && s.pessoa.id != null ? s : null;
    }catch(_){ return null; }
  }
  function gravarSessao(){ gravar(K_SESSAO, S.ses ? JSON.stringify(S.ses) : null); }

  // ── o estado da tela ──
  const S = {
    fase: 'abrindo',        // abrindo | codigo | apelido | dentro | expulso | fechada | sem_rede
    codigo: '', apelido: '', erro: '', aviso: '', enviando: false,
    ses: null,              // { codigo, pessoa:{ id, apelido }, segredo, canal, aula }
    quiz: null,             // QuizPublico (estado, modo, tempo_s, total, pergunta, revelacao...)
    minha: null,            // a minha resposta da pergunta em jogo: { pergunta, resposta, enviando }
    res: null,              // o meu resultado da pergunta revelada: { pergunta, certo, pontos, total, posicao }
    rk: null,               // a minha posição: { posicao, pontos, acima, dif, de }
    top: null, podio: null,
    offset: 0, rtt: Infinity, // relógio do servidor = Date.now() + offset
    canal: null, canalOk: false, canalDesde: 0, sincronizando: false, semRede: false,
    expirada: 0,            // a pergunta cujo tempo acabou e já foi desenhada assim
    sairArmado: 0,
  };
  const agora = function(){ return Date.now() + S.offset; };
  const meuId = function(){ return S.ses ? String(S.ses.pessoa.id) : ''; };

  // ── a função do servidor ──
  let sb = null;
  async function chamar(corpoPedido){
    const t0 = Date.now();
    let d = null;
    try{
      const r = await sb.functions.invoke(FUNCAO, { body: corpoPedido });
      d = r.data;
      if(r.error){ try{ d = await r.error.context.json(); }catch(_){ d = null; } }
    }catch(_){ d = null; }
    const t1 = Date.now();
    if(!d || typeof d !== 'object'){ marcarRede(true); return { ok: false, erro: 'rede' }; }
    marcarRede(false);
    if(typeof d.agora === 'number' && isFinite(d.agora)){
      // a ida e volta mais curta dá a medida mais certa da diferença entre os relógios
      const rtt = t1 - t0;
      if(rtt <= S.rtt + 40){ S.rtt = Math.min(S.rtt, rtt); S.offset = d.agora - (t0 + t1) / 2; }
    }
    return d;
  }
  function marcarRede(caiu){
    if(S.semRede === caiu) return;
    S.semRede = caiu; mostrarAvisoRede();
  }
  function mostrarAvisoRede(){
    const el = $('#avisoRede'); if(!el) return;
    const lento = S.fase === 'dentro' && !S.canalOk && S.canalDesde && Date.now() - S.canalDesde > 8000;
    if(S.semRede && S.fase === 'dentro'){ el.textContent = 'Sem conexão com a internet. Tentando de novo…'; el.hidden = false; }
    else if(lento){ el.textContent = 'Conexão lenta: a tela pode levar alguns segundos para mudar.'; el.hidden = false; }
    else el.hidden = true;
  }

  // ── o tempo real: o canal público da aula ──
  function ligarCanal(){
    desligarCanal();
    if(!S.ses || !S.ses.canal || !sb) return;
    const ch = sb.channel('aovivo:' + S.ses.canal, { config: { broadcast: { self: false } } });
    EVENTOS.forEach(function(ev){ ch.on('broadcast', { event: ev }, function(m){ receber(ev, (m && m.payload) || {}); }); });
    S.canal = ch; S.canalOk = false; S.canalDesde = Date.now();
    ch.subscribe(function(st){
      if(S.canal !== ch) return;
      const ok = st === 'SUBSCRIBED';
      if(ok && !S.canalOk) sincronizar();   // o que passou enquanto o canal ligava
      S.canalOk = ok;
      if(!ok && !S.canalDesde) S.canalDesde = Date.now();
      if(ok) S.canalDesde = 0;
      mostrarAvisoRede();
    });
  }
  function desligarCanal(){
    const ch = S.canal; S.canal = null; S.canalOk = false; S.canalDesde = 0;
    if(ch && sb){ try{ sb.removeChannel(ch); }catch(_){} }
  }

  // ── entrar, voltar, sair ──
  function limparCodigo(v){ return String(v || '').replace(/\D/g, '').slice(0, 6); }
  function codigoBonito(c){ c = limparCodigo(c); return c.length > 3 ? c.slice(0, 3) + ' ' + c.slice(3) : c; }
  function limparApelido(v){ return String(v || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, ' ').replace(/\s+/g, ' ').trim(); }

  async function entrar(){
    if(S.enviando) return;
    const apelido = limparApelido(S.apelido);
    if(!apelido || apelido.length > 20){ S.erro = 'Escreva um apelido de 1 a 20 letras.'; render(); focar('#fApelido'); return; }
    S.enviando = true; S.erro = ''; render();
    const d = await chamar({ acao: 'entrar', codigo: S.codigo, apelido: apelido, aparelho: chaveAparelho() });
    S.enviando = false;
    if(!d.ok){
      const e = d.erro;
      if(e === 'codigo_invalido'){ S.fase = 'codigo'; S.erro = 'Código não encontrado. Confira o número no quadro.'; render(); focar('#fCodigo'); return; }
      if(e === 'expulso'){ S.fase = 'expulso'; render(); return; }
      S.erro = e === 'apelido_invalido' ? 'Escreva um apelido de 1 a 20 letras.'
        : e === 'cheia' ? 'Esta aula já está com o número máximo de pessoas pelo celular.'
        : e === 'muitas_entradas' ? 'Muita gente entrando ao mesmo tempo. Espere alguns segundos e toque em Entrar de novo.'
        : e === 'rede' ? 'Sem conexão com a internet. Confira e tente de novo.'
        : 'Não deu para entrar agora. Tente de novo em instantes.';
      render(); focar('#fApelido'); return;
    }
    gravar(K_APELIDO, apelido);
    const p = d.pessoa || {};
    S.ses = { codigo: S.codigo, pessoa: { id: p.id, apelido: p.apelido || apelido }, segredo: p.segredo, canal: d.canal, aula: d.aula || null };
    gravarSessao();
    S.aviso = S.ses.pessoa.apelido.toLowerCase() !== apelido.toLowerCase() ? 'Já havia alguém com esse apelido: você aparece como ' + S.ses.pessoa.apelido + '.' : '';
    S.fase = 'dentro';
    novoQuiz(d.quiz || null);
    ligarCanal();
    render(true);
  }
  function sair(){
    desligarCanal();
    const c = S.ses ? S.ses.codigo : '';
    S.ses = null; gravarSessao();
    S.quiz = null; S.minha = null; S.res = null; S.rk = null; S.top = null; S.podio = null; S.aviso = '';
    S.codigo = c; S.erro = ''; S.fase = 'codigo';
    render(true); focar('#fCodigo');
  }
  function perdeuSessao(msg){
    desligarCanal();
    const c = S.ses ? S.ses.codigo : S.codigo;
    S.ses = null; gravarSessao();
    S.quiz = null; S.minha = null; S.res = null; S.rk = null;
    S.codigo = c; S.fase = 'apelido'; S.erro = msg || '';
    render(true); focar('#fApelido');
  }
  function fimDaParticipacao(fase){
    desligarCanal();
    S.codigo = S.ses ? S.ses.codigo : S.codigo;
    S.ses = null; gravarSessao();
    S.minha = null; S.aviso = '';
    S.fase = fase; render(true);
  }

  // ── o estado vindo do servidor (ao voltar, quando o canal liga e quando o tempo real cai) ──
  async function sincronizar(){
    if(!S.ses || S.sincronizando) return;
    S.sincronizando = true;
    const segredo = S.ses.segredo;
    const d = await chamar({ acao: 'estado', segredo: segredo });
    S.sincronizando = false;
    if(!S.ses || S.ses.segredo !== segredo) return;   // saiu enquanto perguntava
    if(!d.ok){
      if(d.erro === 'rede'){ if(S.fase === 'abrindo'){ S.fase = 'sem_rede'; render(true); } return; }
      if(d.erro === 'expulso'){ fimDaParticipacao('expulso'); return; }
      if(d.erro === 'codigo_invalido' || d.erro === 'plateia_fechada'){ fimDaParticipacao('fechada'); return; }
      perdeuSessao('Sua entrada nesta aula expirou. Escreva o apelido de novo para voltar.');
      return;
    }
    aplicarEstado(d);
  }
  function aplicarEstado(d){
    const ses = S.ses;
    if(d.pessoa && d.pessoa.apelido) ses.pessoa.apelido = d.pessoa.apelido;
    if(d.canal && d.canal !== ses.canal){ ses.canal = d.canal; ligarCanal(); }
    gravarSessao();
    const q = d.quiz || null, m = d.minha || null, pl = d.placar || null;
    S.quiz = q;
    S.minha = q && q.pergunta && m && m.resposta ? { pergunta: q.pergunta.id, resposta: m.resposta } : (S.minha && q && q.pergunta && S.minha.pergunta === q.pergunta.id && S.minha.enviando ? S.minha : null);
    S.res = null; S.rk = null;
    if(q && q.estado === 'resposta' && q.revelacao){
      S.res = { pergunta: q.revelacao.pergunta, certo: m && m.certo != null ? (m.certo ? 1 : 0) : null, pontos: m && m.pontos != null ? m.pontos : 0,
        total: pl ? pl.pontos : null, posicao: pl ? pl.posicao : null, resposta: m ? m.resposta || null : null };
    }
    if(q && (q.estado === 'ranking' || q.estado === 'fim') && pl){
      const lista = Array.isArray(q.ranking) ? q.ranking : Array.isArray(q.podio) ? q.podio : [];
      const acima = pl.posicao > 1 ? lista.find(function(x){ return x && Number(x.posicao) === pl.posicao - 1; }) : null;
      S.rk = { posicao: pl.posicao, pontos: pl.pontos, acima: acima ? acima.apelido : null, dif: acima ? Number(acima.pontos) - Number(pl.pontos) : null, de: pl.total };
      S.top = Array.isArray(q.ranking) ? q.ranking : S.top;
      S.podio = Array.isArray(q.podio) ? q.podio : S.podio;
    }
    if(S.fase === 'abrindo' || S.fase === 'sem_rede'){ S.fase = 'dentro'; render(true); return; }
    render();
  }
  function novoQuiz(q){
    S.quiz = q; S.minha = null; S.res = null; S.rk = null; S.top = null; S.podio = null; S.expirada = 0;
  }

  // ── o que chega pelo tempo real ──
  function receber(ev, p){
    if(S.fase !== 'dentro' || !S.ses) return;
    if(ev === 'expulso'){ if(String(p.pessoa) === meuId()) fimDaParticipacao('expulso'); return; }
    if(ev === 'fechada_plateia'){ fimDaParticipacao('fechada'); return; }
    if(ev === 'quiz'){ novoQuiz(p); S.aviso = ''; render(); falar('O quiz vai começar.'); return; }
    // chegou um passo do quiz que esta tela não conhece (perdeu o começo): pergunta o estado inteiro
    if(!S.quiz){ sincronizar(); return; }
    const q = S.quiz;
    if(ev === 'pergunta'){
      q.estado = 'pergunta'; q.pergunta = p; q.revelacao = null;
      if(p.total) q.total = p.total;
      S.minha = null; S.res = null; S.rk = null; S.aviso = ''; S.expirada = 0;
      render(); falar('Pergunta ' + (p.ordem || '') + '.');
    }
    else if(ev === 'fechada'){
      if(q.pergunta && (p.pergunta == null || String(p.pergunta) === String(q.pergunta.id))){ q.pergunta.fechada = true; render(); }
    }
    else if(ev === 'resposta'){
      q.estado = 'resposta';
      q.revelacao = { pergunta: p.pergunta, gabarito: p.gabarito, contagem: p.contagem || null };
      if(q.pergunta && String(q.pergunta.id) === String(p.pergunta)) q.pergunta.fechada = true;
      const r = p.res && p.res[meuId()];
      const minhaResp = S.minha && String(S.minha.pergunta) === String(p.pergunta) ? S.minha.resposta : null;
      S.res = r ? { pergunta: p.pergunta, certo: r[0], pontos: Number(r[1]) || 0, total: r[2], posicao: r[3], resposta: minhaResp }
        : { pergunta: p.pergunta, certo: null, pontos: 0, total: null, posicao: null, resposta: minhaResp };
      render();
      falar(S.res.certo === 1 ? 'Você acertou.' : S.res.certo === 0 ? 'Você errou.' : 'O gabarito saiu.');
    }
    else if(ev === 'ranking' || ev === 'fim'){
      q.estado = ev;
      const me = p.pos && p.pos[meuId()];
      S.rk = me ? { posicao: Number(me[0]), pontos: Number(me[1]), acima: me[2] || null, dif: me[3] == null ? null : Number(me[3]), de: Object.keys(p.pos).length } : null;
      if(ev === 'ranking') S.top = Array.isArray(p.top) ? p.top : null;
      else S.podio = Array.isArray(p.podio) ? p.podio : null;
      render();
      falar(ev === 'fim' ? 'Fim do quiz.' + (S.rk ? ' Você ficou em ' + S.rk.posicao + 'º.' : '') : S.rk ? 'Você está em ' + S.rk.posicao + 'º.' : 'Ranking.');
    }
  }

  // ── responder ──
  async function responder(r){
    const q = S.quiz, p = q && q.pergunta;
    if(!p || q.estado !== 'pergunta' || p.fechada || (S.minha && String(S.minha.pergunta) === String(p.id))) return;
    if(r === 'B' && q.modo !== 'ceb') return;
    if(p.fecha_em && agora() > p.fecha_em){ render(); return; }
    S.minha = { pergunta: p.id, resposta: r, enviando: true }; S.aviso = '';
    render();
    const d = await chamar({ acao: 'responder', segredo: S.ses.segredo, pergunta: p.id, resposta: r });
    if(!S.minha || String(S.minha.pergunta) !== String(p.id)) return;
    if(d.ok){ S.minha.enviando = false; render(); falar('Resposta enviada.'); return; }
    const e = d.erro;
    if(e === 'expulso'){ fimDaParticipacao('expulso'); return; }
    if(e === 'segredo_invalido'){ perdeuSessao('Sua entrada nesta aula expirou. Escreva o apelido de novo para voltar.'); return; }
    if(e === 'ja_respondeu'){ S.minha.enviando = false; sincronizar(); render(); return; }
    S.minha = null;
    if(e === 'pergunta_fechada'){ p.fechada = true; S.aviso = 'Não deu tempo: as respostas desta pergunta já tinham fechado.'; }
    else if(e === 'branco_so_no_cebraspe'){ S.aviso = 'Nesta pergunta não existe "em branco": escolha Certo ou Errado.'; }
    else S.aviso = e === 'rede' ? 'A sua resposta não saiu: sem conexão. Toque de novo.' : 'A sua resposta não saiu. Toque de novo.';
    render(); falar(S.aviso);
  }

  // ── o relógio da pergunta ──
  function restante(p){ return p && p.fecha_em ? p.fecha_em - agora() : Infinity; }
  function mmss(ms){ const t = Math.max(0, Math.floor(ms / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }
  function tique(){
    const q = S.quiz, p = q && q.pergunta;
    if(S.fase !== 'dentro' || !p || q.estado !== 'pergunta') return;
    const resta = restante(p);
    if(p.fecha_em && resta <= 0 && !S.minha && S.expirada !== p.id){ S.expirada = p.id; render(); falar('O tempo acabou.'); return; }
    const t = $('#tempo'), b = $('#barraT');
    if(t){
      if(p.fecha_em){ const s = Math.max(0, Math.ceil(resta / 1000)); t.textContent = s + ' s'; t.classList.toggle('fim', s <= 5); }
      else t.textContent = mmss(agora() - p.aberta_em);
    }
    if(b && p.fecha_em){ const dur = Math.max(1, p.fecha_em - p.aberta_em); b.style.width = Math.max(0, Math.min(100, resta / dur * 100)) + '%'; }
  }

  // ── textos ──
  function pts(n, modo){
    n = Number(n) || 0;
    if(modo === 'vel') return (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('pt-BR') + ' pts';
    return (n < 0 ? '−' : '') + Math.abs(n) + (Math.abs(n) === 1 ? ' ponto' : ' pontos');
  }
  function ganho(n, modo){ n = Number(n) || 0; return (n > 0 ? '+' : '') + pts(n, modo); }
  const nomeResp = function(r){ return r === 'C' ? 'Certo' : r === 'E' ? 'Errado' : 'Em branco'; };
  function regraHTML(q){
    const livre = !q.tempo_s;
    const regra = q.modo === 'ceb' ? '<b>Estilo Cebraspe:</b> certa vale +1, errada vale −1, em branco vale 0. Como na prova, chutar tem custo.'
      : q.modo === 'ac' ? '<b>Só acerto:</b> cada certa vale 1 ponto. Errar não tira ponto.'
      : '<b>Velocidade:</b> a certa vale de 500 a 1.000 pontos; quanto mais rápido, mais pontos. A errada vale zero.';
    const tempo = livre ? 'Sem tempo: cada pergunta fica aberta até o professor mostrar a resposta.' : q.tempo_s + ' segundos para cada pergunta.';
    return '<div class="regra"><p>' + (q.total ? q.total + (q.total === 1 ? ' pergunta' : ' perguntas') + ' · ' : '') + esc(tempo) + '</p><p>' + regra + '</p></div>';
  }
  function falar(t){ const el = $('#falar'); if(!el) return; el.textContent = ''; setTimeout(function(){ el.textContent = t; }, 60); }
  function focar(sel){ setTimeout(function(){ const el = $(sel); if(el) try{ el.focus(); }catch(_){} }, 30); }
  const centro = function(h, alto){ return '<div class="centro' + (alto ? ' alto' : '') + '">' + h + '</div>'; };
  const botaoSair = function(){ return '<div class="rodape"><button type="button" class="btn-link" data-acao="sair">' + (S.sairArmado > Date.now() ? 'Toque de novo para sair' : 'Sair da aula') + '</button></div>'; };

  // ── as telas ──
  function telaCodigo(){
    return centro('<span class="eyebrow">Aula ao vivo</span><h1 class="tit">Entrar na aula</h1>'
      + '<p class="txt"><span class="url">' + ENDERECO + '</span></p>'
      + '<p class="txt">Digite o código que aparece no quadro. Não precisa de conta.</p>'
      + '<form class="campo" data-form="codigo" novalidate><label for="fCodigo">Código</label>'
      + '<input id="fCodigo" class="input cod" inputmode="numeric" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="7" placeholder="000 000" value="' + esc(codigoBonito(S.codigo)) + '"' + (S.erro ? ' aria-invalid="true" aria-describedby="fErro"' : '') + '>'
      + (S.erro ? '<p class="erro" id="fErro" role="alert">' + esc(S.erro) + '</p>' : '')
      + '<button type="submit" class="btn btn-primary largo">Continuar</button></form>', true);
  }
  function telaApelido(){
    return centro('<span class="eyebrow">Código ' + esc(codigoBonito(S.codigo)) + '</span><h1 class="tit">Seu apelido</h1>'
      + '<p class="txt">É o nome que aparece no quadro e no ranking. Pode ser o que quiser.</p>'
      + '<form class="campo" data-form="apelido" novalidate><label for="fApelido">Apelido</label>'
      + '<input id="fApelido" class="input" maxlength="20" autocomplete="nickname" autocapitalize="words" spellcheck="false" value="' + esc(S.apelido) + '"' + (S.erro ? ' aria-invalid="true" aria-describedby="fErro"' : '') + '>'
      + (S.erro ? '<p class="erro" id="fErro" role="alert">' + esc(S.erro) + '</p>' : '')
      + '<p class="ajuda">Até 20 letras. O professor pode retirar um apelido ofensivo.</p>'
      + '<button type="submit" class="btn btn-primary largo"' + (S.enviando ? ' disabled' : '') + '>' + (S.enviando ? 'Entrando…' : 'Entrar') + '</button></form>'
      + '<button type="button" class="btn-link" data-acao="trocarCodigo">Trocar o código</button>', true);
  }
  function telaNaAula(){
    const a = (S.ses && S.ses.aula) || {};
    const quem = [a.professor ? 'com ' + a.professor : '', a.materia || ''].filter(Boolean).join(' · ');
    return centro('<div class="selo n">' + IC.ok + '</div><span class="eyebrow">Você está na aula</span>'
      + (a.titulo ? '<p class="aula">' + esc(a.titulo) + '</p>' : '') + (quem ? '<p class="txt">' + esc(quem) + '</p>' : '')
      + (S.aviso ? '<p class="txt"><b>' + esc(S.aviso) + '</b></p>' : '')
      + '<div class="espera" aria-hidden="true"><i></i><i></i><i></i></div>'
      + '<p class="txt">Quando o professor lançar o quiz, a pergunta aparece aqui. Deixe esta página aberta.</p>') + botaoSair();
  }
  function telaEspera(q){
    return centro('<div class="selo n">' + IC.ok + '</div><h1 class="tit">Você está no quiz</h1>'
      + '<p class="txt">Seu apelido já está no quadro. Espere a primeira pergunta.</p>'
      + (S.aviso ? '<p class="txt"><b>' + esc(S.aviso) + '</b></p>' : '')
      + regraHTML(q) + '<div class="espera" aria-hidden="true"><i></i><i></i><i></i></div>') + botaoSair();
  }
  function telaPergunta(q){
    const p = q.pergunta, minha = S.minha && String(S.minha.pergunta) === String(p.id) ? S.minha : null;
    if(minha){
      return centro('<div class="espera" aria-hidden="true"><i></i><i></i><i></i></div>'
        + '<h1 class="tit">' + (minha.enviando ? 'Enviando…' : 'Resposta enviada') + '</h1>'
        + '<p class="txt">Você respondeu <b>' + nomeResp(minha.resposta) + '</b>.' + (minha.enviando ? '' : ' Agora é com o professor.') + '</p>');
    }
    const resta = restante(p);
    if(p.fechada || (p.fecha_em && resta <= 0)){
      const porTempo = p.fecha_em && resta <= 0;
      return centro('<div class="selo n">' + IC.rel + '</div><h1 class="tit">' + (porTempo ? 'O tempo acabou' : 'Respostas encerradas') + '</h1>'
        + '<p class="txt">' + (S.aviso ? esc(S.aviso) + ' ' : porTempo ? 'Desta vez você ficou sem responder. ' : 'O professor encerrou as respostas desta pergunta. ') + 'Espere o professor mostrar a resposta.</p>');
    }
    const livre = !p.fecha_em, dur = livre ? 1 : Math.max(1, p.fecha_em - p.aberta_em);
    const total = p.total || q.total;
    return '<div class="mini"><span>Pergunta ' + esc(p.ordem) + (total ? ' de ' + esc(total) : '') + '</span><b id="tempo" aria-hidden="true">' + (livre ? mmss(agora() - p.aberta_em) : Math.max(0, Math.ceil(resta / 1000)) + ' s') + '</b></div>'
      + '<div class="barra' + (livre ? ' livre' : '') + '" aria-hidden="true"><i id="barraT" style="width:' + (livre ? 35 : Math.max(0, Math.min(100, resta / dur * 100))) + '%"></i></div>'
      + (livre ? '<p class="so-leitor">Sem tempo: a pergunta fica aberta até o professor mostrar a resposta.</p>' : '<p class="so-leitor">' + Math.max(0, Math.ceil(resta / 1000)) + ' segundos para responder.</p>')
      + (p.fonte ? '<p class="fonte">' + esc(p.fonte) + '</p>' : '')
      + (p.contexto ? '<p class="contexto">' + esc(p.contexto) + '</p>' : '')
      + '<h1 class="enun">' + esc(p.texto) + '</h1>'
      + (S.aviso ? '<p class="erro" role="alert">' + esc(S.aviso) + '</p>' : '')
      + '<div class="ce" role="group" aria-label="Sua resposta"><button type="button" class="resp c" data-resp="C">' + IC.ok + 'Certo</button><button type="button" class="resp e" data-resp="E">' + IC.no + 'Errado</button>'
      + (q.modo === 'ceb' ? '<button type="button" class="branco" data-resp="B">Deixar em branco</button>' : '') + '</div>';
  }
  function telaRevelacao(q){
    const rv = q.revelacao || {}, r = S.res || {}, gab = rv.gabarito === 'C' ? 'Certo' : rv.gabarito === 'E' ? 'Errado' : '';
    const gabTxt = gab ? '<p class="txt">O gabarito é <b>' + gab + '</b>.' + (q.modo === 'ceb' && r.certo === 0 ? ' No Cebraspe, uma errada anula uma certa.' : '') + '</p>' : '';
    const placar = r.total != null ? '<p class="txt peq">Você tem <b>' + pts(r.total, q.modo) + '</b>' + (r.posicao ? ' · ' + r.posicao + 'º lugar' : '') + '.</p>' : '';
    let h;
    if(r.certo === 1) h = '<div class="selo c">' + IC.ok + '</div><h1 class="tit">Você acertou</h1><p class="ganho">' + ganho(r.pontos, q.modo) + '</p>';
    else if(r.certo === 0) h = '<div class="selo e">' + IC.no + '</div><h1 class="tit">Não foi desta vez</h1><p class="ganho">' + ganho(r.pontos, q.modo) + '</p>';
    else if(r.resposta === 'B') h = '<div class="selo n">' + IC.branco + '</div><h1 class="tit">Em branco</h1><p class="ganho">' + pts(0, q.modo) + '</p>';
    else h = '<div class="selo n">' + IC.branco + '</div><h1 class="tit">Sem resposta</h1><p class="ganho">' + pts(0, q.modo) + '</p>';
    return centro(h + gabTxt + placar + '<div class="espera" aria-hidden="true"><i></i><i></i><i></i></div>') + botaoSair();
  }
  function frenteTxt(rk, modo){
    if(!rk || rk.posicao <= 1) return '<p class="txt">Ninguém na sua frente.</p>';
    if(!rk.acima) return '';
    if(!rk.dif) return '<p class="txt">Empatado com <b>' + esc(rk.acima) + '</b> nos pontos; ' + esc(rk.acima) + ' respondeu mais rápido.</p>';
    return '<p class="txt">A <b>' + pts(rk.dif, modo) + '</b> de ' + esc(rk.acima) + ', que está em ' + (rk.posicao - 1) + 'º.</p>';
  }
  function telaRanking(q){
    const rk = S.rk;
    if(!rk) return centro('<div class="selo n">' + IC.rel + '</div><h1 class="tit">Ranking no quadro</h1><p class="txt">Olhe o quadro: o ranking está aparecendo lá.</p>') + botaoSair();
    return centro('<p class="txt">Você está em</p><p class="pos">' + rk.posicao + 'º</p><p class="txt">' + (rk.de ? 'de ' + rk.de + ' · ' : '') + pts(rk.pontos, q.modo) + '</p>' + frenteTxt(rk, q.modo)
      + '<div class="espera" aria-hidden="true"><i></i><i></i><i></i></div>') + botaoSair();
  }
  function telaFim(q){
    const rk = S.rk, pod = Array.isArray(S.podio) ? S.podio.slice(0, 3) : [], eu = S.ses ? S.ses.pessoa.apelido : '';
    const lista = pod.length ? '<ol class="podio" aria-label="Pódio">' + pod.map(function(x, i){
      const pos = Number(x.posicao) || i + 1, voce = rk && rk.posicao === pos && x.apelido === eu;
      return '<li' + (voce ? ' class="voce"' : '') + '><span class="n">' + pos + 'º</span><span class="ap">' + esc(x.apelido) + (voce ? ' (você)' : '') + '</span><span class="pt">' + pts(x.pontos, q.modo) + '</span></li>';
    }).join('') + '</ol>' : '';
    const meu = rk ? '<p class="txt">Fim do quiz. Você ficou em</p><p class="pos">' + rk.posicao + 'º</p><p class="txt">' + (rk.de ? 'de ' + rk.de + ' · ' : '') + pts(rk.pontos, q.modo) + '</p>'
      : '<h1 class="tit">Fim do quiz</h1>';
    return centro(meu + lista + '<p class="txt peq">Se o professor lançar outro quiz, ele aparece aqui.</p>') + botaoSair();
  }
  function telaExpulso(){
    return centro('<div class="selo e">' + IC.no + '</div><h1 class="tit">Você foi retirado do quiz pelo professor</h1>'
      + '<p class="txt">Seu apelido saiu do quadro e do ranking. Se foi engano, fale com o professor.</p>'
      + '<button type="button" class="btn btn-secondary" data-acao="outroCodigo">Entrar em outra aula</button>');
  }
  function telaFechada(){
    return centro('<div class="selo n">' + IC.porta + '</div><h1 class="tit">A participação terminou</h1>'
      + '<p class="txt">O professor encerrou a participação pelo celular nesta aula. Obrigado por participar.</p>'
      + '<button type="button" class="btn btn-secondary" data-acao="outroCodigo">Entrar com outro código</button>');
  }
  function telaSemRede(){
    return centro('<div class="selo n">' + IC.rede + '</div><h1 class="tit">Sem conexão</h1>'
      + '<p class="txt">Não consegui falar com a Falcon. Confira a internet do celular.</p>'
      + '<button type="button" class="btn btn-primary" data-acao="tentar">Tentar de novo</button>');
  }

  let ultimaTela = '';
  function render(mudouTela){
    const q = S.quiz;
    let h = '', chave = S.fase;
    if(S.fase === 'abrindo') h = centro('<div class="spinner" aria-hidden="true"></div><p class="txt">Abrindo…</p>');
    else if(S.fase === 'codigo') h = telaCodigo();
    else if(S.fase === 'apelido') h = telaApelido();
    else if(S.fase === 'expulso') h = telaExpulso();
    else if(S.fase === 'fechada') h = telaFechada();
    else if(S.fase === 'sem_rede') h = telaSemRede();
    else if(!q) h = telaNaAula();
    else {
      chave += ':' + q.estado + ':' + (q.pergunta ? q.pergunta.id : '');
      if(q.estado === 'espera') h = telaEspera(q);
      else if(q.estado === 'pergunta' && q.pergunta) h = telaPergunta(q);
      else if(q.estado === 'resposta') h = telaRevelacao(q);
      else if(q.estado === 'ranking') h = telaRanking(q);
      else if(q.estado === 'fim') h = telaFim(q);
      else h = telaNaAula();
    }
    corpo.innerHTML = h;
    const quem = $('#quem'); if(quem) quem.textContent = S.fase === 'dentro' && S.ses ? S.ses.pessoa.apelido : '';
    mostrarAvisoRede();
    // tela nova: a leitura começa do alto (quem usa leitor de tela é levado ao começo)
    if(mudouTela || chave !== ultimaTela){ ultimaTela = chave; window.scrollTo(0, 0); }
  }

  // ── cliques e formulários ──
  corpo.addEventListener('click', function(e){
    const b = e.target.closest('[data-resp]');
    if(b){ e.preventDefault(); if(!b.disabled) responder(b.dataset.resp); return; }
    const a = e.target.closest('[data-acao]'); if(!a) return;
    const ac = a.dataset.acao;
    if(ac === 'trocarCodigo'){ S.fase = 'codigo'; S.erro = ''; render(true); focar('#fCodigo'); }
    else if(ac === 'sair'){
      if(S.sairArmado > Date.now()){ S.sairArmado = 0; sair(); return; }
      S.sairArmado = Date.now() + 4000; render();
      setTimeout(function(){ if(S.sairArmado && S.sairArmado <= Date.now()){ S.sairArmado = 0; if(S.fase === 'dentro') render(); } }, 4100);
    }
    else if(ac === 'outroCodigo'){ S.fase = 'codigo'; S.codigo = ''; S.erro = ''; render(true); focar('#fCodigo'); }
    else if(ac === 'tentar'){
      if(!S.ses){ S.fase = 'codigo'; render(true); return; }
      S.fase = 'abrindo'; render(true); sincronizar();
    }
  });
  corpo.addEventListener('input', function(e){
    const t = e.target;
    if(t.id === 'fCodigo'){
      const bonito = codigoBonito(t.value);
      if(t.value !== bonito) t.value = bonito;
      S.codigo = limparCodigo(bonito);
      if(S.erro){ S.erro = ''; t.removeAttribute('aria-invalid'); const er = $('#fErro'); if(er) er.remove(); }
    }
    else if(t.id === 'fApelido'){ S.apelido = t.value; }
  });
  corpo.addEventListener('submit', function(e){
    const f = e.target.closest('form[data-form]'); if(!f) return;
    e.preventDefault();
    if(f.dataset.form === 'codigo'){
      S.codigo = limparCodigo(($('#fCodigo') || {}).value);
      if(S.codigo.length !== 6){ S.erro = 'O código tem 6 números. Confira no quadro.'; render(); focar('#fCodigo'); return; }
      S.erro = ''; S.fase = 'apelido'; render(true); focar('#fApelido');
    } else if(f.dataset.form === 'apelido'){
      S.apelido = ($('#fApelido') || {}).value || '';
      entrar();
    }
  });

  // ── a página volta à frente (o celular dormiu): o estado pode ter mudado ──
  document.addEventListener('visibilitychange', function(){ if(!document.hidden && S.fase === 'dentro') sincronizar(); });
  window.addEventListener('online', function(){ if(S.fase === 'dentro' || S.fase === 'sem_rede') sincronizar(); });

  // ── abrir ──
  function codigoDoEndereco(){
    const qs = new URLSearchParams(location.search);
    let c = limparCodigo(qs.get('c') || qs.get('codigo') || '');
    if(c.length !== 6){ const m = location.pathname.match(/\/aovivo\/(\d{3})\s?-?(\d{3})\/?$/); c = m ? m[1] + m[2] : ''; }
    return c.length === 6 ? c : '';
  }
  function iniciar(){
    if(!window.supabase || !window.supabase.createClient){
      corpo.innerHTML = centro('<div class="selo n">' + IC.rede + '</div><h1 class="tit">Não deu para abrir</h1><p class="txt">Confira a internet do celular e recarregue a página.</p><button type="button" class="btn btn-primary" onclick="location.reload()">Recarregar</button>');
      return;
    }
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    chaveAparelho();
    const doLink = codigoDoEndereco(), ses = lerSessao();
    S.apelido = ler(K_APELIDO) || '';
    if(ses && (!doLink || doLink === ses.codigo)){
      S.ses = ses; S.codigo = ses.codigo; S.fase = 'abrindo'; render(true);
      ligarCanal(); sincronizar();
    } else if(doLink){ S.codigo = doLink; S.fase = 'apelido'; render(true); focar('#fApelido'); }
    else { S.fase = 'codigo'; render(true); focar('#fCodigo'); }
    setInterval(tique, 250);
    // sem o tempo real, pergunta o estado a cada 3 s (só com a página à vista)
    setInterval(function(){
      if(S.fase === 'dentro' && S.ses && !S.canalOk && !document.hidden) sincronizar();
      mostrarAvisoRede();
    }, POLL_MS);
  }
  iniciar();
})();
