/* Correção das discursivas de idiomas (Português, Inglês, Espanhol e Francês), 13/12/2026.
   A Edge Function corrigir-idioma-discursiva marca os erros e faz a conta do edital; aqui fica só a tela e a
   escolha de qual correção usar. Serve ao banco, às unidades e aos simulados (cartão da avaliação).
   LIGADO_ALUNOS: enquanto for false, só a equipe usa a correção nova; o aluno continua na anterior. */
(function(){
  'use strict';
  const LIGADO_ALUNOS = false;
  const IDS = { '9': 'LP', '10': 'ING', '11': 'ESP', '12': 'FRA' };
  const ROT = { gramatica: 'gramática', regencia: 'regência', ortografia: 'ortografia', vocabulario: 'vocabulário', colocacao: 'idiomaticidade', pontuacao: 'pontuação', registro: 'registro' };
  const ZERO = {
    fuga_ao_tema: 'O texto fugiu do tema. Pelo edital, a prova recebe zero.',
    lingua_errada: 'O texto não está na língua pedida. Pelo edital, a prova recebe zero.',
    sem_resposta: 'Não há uma resposta para avaliar. Pelo edital, a prova recebe zero.',
    cgpl_zerada: 'Os erros de língua gastaram todos os pontos dessa parte. Pelo edital, quando ela zera, a prova toda recebe zero.'
  };
  const MOSTRA = 8;   // a lista começa com oito erros; o resto abre no botão

  const esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const pts = function(n){ return String(Math.round((Number(n) || 0) * 100) / 100).replace('.', ','); };
  const liso = function(s){ return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  const plural = function(n, um, varios){ return n + ' ' + (n === 1 ? um : varios); };

  function linguaDe(item, materia){
    const id = IDS[String(item && item.subject_id)];
    if(id) return id;
    if(item && item.subject_id != null) return null;      // a questão diz a matéria, e não é de idioma
    const m = liso(materia);
    if(/portugues/.test(m)) return 'LP';
    if(/ingles/.test(m)) return 'ING';
    if(/espanhol/.test(m)) return 'ESP';
    if(/frances/.test(m)) return 'FRA';
    return null;
  }
  const equipe = function(){ try{ return !!(window.Auth && Auth.isAdmin && Auth.isAdmin()); }catch(_){ return false; } };
  // qual Edge Function corrige esta questão
  function usa(item, materia){ return (LIGADO_ALUNOS || equipe()) && !!linguaDe(item, materia); }

  function erroHtml(e, i){
    return '<li class="ci-erro"' + (i >= MOSTRA ? ' hidden data-ci-resto' : '') + '>' +
      '<span class="ci-troca"><span class="ci-de">' + esc(e.trecho) + '</span> <span class="ci-seta" aria-label="o certo">→</span> <span class="ci-para">' + esc(e.correcao) + '</span></span>' +
      '<span class="ci-tipo">' + esc(ROT[e.tipo] || e.tipo) + (e.vezes > 1 ? ' · ' + e.vezes + ' vezes, conta uma' : '') + '</span>' +
      (e.motivo || e.do_portugues ? '<p class="ci-motivo">' + esc(e.motivo) + (e.do_portugues ? ' <span class="ci-pt">Veio do português.</span>' : '') + '</p>' : '') + '</li>';
  }

  // a nota, linha a linha, como no edital
  function tabela(d){
    const c = d.cgpl, temOm = c.o1 + c.o2 > 0;
    const conta = 'NE = ' + plural(c.ne, 'erro', 'erros') + (c.ne ? ' (−' + pts(c.desconto_erros) + ')' : '') + (temOm ? '; omissões: ' + (c.o1 + c.o2) + ' (−' + pts(c.desconto_omissoes) + ')' : '');
    return '<div class="ci-tabwrap"><table class="ci-tab"><thead><tr><th>Parte</th><th>O que conta</th><th class="n">Máximo</th><th class="n">Nota</th></tr></thead><tbody>' +
      d.partes.map(function(p){ return '<tr><td><b>' + esc(p.sig) + '</b></td><td class="dim">' + esc(p.rot) + (p.comentario ? '<span class="ci-coment">' + esc(p.comentario) + '</span>' : '') + '</td><td class="n">' + pts(p.max) + '</td><td class="n">' + pts(p.nota) + '</td></tr>'; }).join('') +
      '<tr><td><b>' + esc(c.sig) + '</b></td><td class="dim">correção gramatical e propriedade da linguagem<span class="ci-conta">' + conta + '</span></td><td class="n">' + pts(c.max) + '</td><td class="n">' + pts(c.nota) + '</td></tr>' +
      '</tbody><tfoot><tr><td colspan="2">Total</td><td class="n">' + pts(d.max) + '</td><td class="n">' + pts(d.total) + '</td></tr></tfoot></table></div>';
  }

  // tudo o que a correção de idioma acrescenta ao cartão, no lugar dos "trechos que custaram nota"
  function html(d){
    if(!d || !d.cgpl || !Array.isArray(d.partes)) return '';
    const erros = d.erros || [], om = d.omissoes || [], av = d.avisos || [];
    let h = '<div class="ci-nota"><p class="ci-rot">Nota pelo critério do edital de 2026</p>' + tabela(d);
    if(d.zero) h += '<p class="ci-zero">' + esc(ZERO[d.zero] || 'Pelo edital, a prova recebe zero.') + '</p>';
    h += '<p class="ci-mini">Cada erro de língua tira 0,5. O mesmo erro na mesma palavra conta uma vez. Escrever de forma simples não tira ponto.' +
      (d.analogia ? ' O edital de 2026 não traz este formato de questão: usamos a conta mais próxima.' : '') + '</p>' +
      (d.aviso ? '<p class="ci-mini">' + esc(d.aviso) + '</p>' : '') + '</div>';
    h += '<div class="ci-sec"><p class="ci-rot">Erros de língua<small>' + erros.length + '</small></p>' +
      (erros.length ? '<ul class="ci-erros">' + erros.map(erroHtml).join('') + '</ul>' + (erros.length > MOSTRA ? '<button type="button" class="ci-mais" data-ci-mais>Ver os outros ' + (erros.length - MOSTRA) + '</button>' : '')
        : '<p class="ci-mini">Nenhum erro marcado.</p>') + '</div>';
    if(om.length) h += '<div class="ci-sec"><p class="ci-rot">O que ficou sem traduzir<small>' + om.length + '</small></p><ul class="ci-erros">' + om.map(function(o){
      return '<li class="ci-erro"><span class="ci-troca">' + esc(o.original) + '</span><span class="ci-tipo">−' + (o.tipo === 2 ? '1,0' : '0,5') + '</span>' + (o.motivo ? '<p class="ci-motivo">' + esc(o.motivo) + '</p>' : '') + '</li>'; }).join('') + '</ul></div>';
    if(av.length) h += '<div class="ci-sec"><p class="ci-rot">Avisos<small>não tiram ponto</small></p><ul class="ci-erros">' + av.map(function(a){
      return '<li class="ci-erro"><span class="ci-troca">' + esc(a.trecho) + (a.correcao ? ' <span class="ci-seta">→</span> ' + esc(a.correcao) : '') + '</span>' + (a.motivo ? '<p class="ci-motivo">' + esc(a.motivo) + '</p>' : '') + '</li>'; }).join('') + '</ul></div>';
    return h;
  }
  document.addEventListener('click', function(ev){
    const b = ev.target && ev.target.closest ? ev.target.closest('[data-ci-mais]') : null; if(!b) return;
    const sec = b.closest('.ci-sec'); if(sec) sec.querySelectorAll('[data-ci-resto]').forEach(function(li){ li.hidden = false; });
    b.remove();
  });

  window.CorrecaoIdioma = { FUNCAO: 'corrigir-idioma-discursiva', linguaDe: linguaDe, usa: usa, html: html, ligadoAlunos: LIGADO_ALUNOS };
})();
