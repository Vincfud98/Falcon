/* Falcon · Admin · Novidades na Falcon (pacote 4, 02/12/2026; maquete aprovada KXLxFhfs).
   Aba "Novidades" em Configurações: a lista das novidades (rascunho, agendada, publicada) com os números de cada uma
   (quantos viram no quadro, na página e quantos clicaram em "Conhecer") e o formulário "Contar uma novidade":
   tipo, olho, título, subtítulo, texto (com o contador), até 4 pontos, a imagem (tela animada, foto ou vídeo curto),
   o botão e para onde ele leva, quem vê, onde aparece, a data que aparece, e a lista "Para ficar tudo em dia"
   (capítulo do manual, passo do tour e o "?" da página, cada um marcado como feito ou pendente).
   Grava direto em conteudo.novidades (SQL 200: escreve quem tem a área Configurações; publicar, agendar, tirar do ar e
   apagar a publicada são só do superadmin, e o banco confere). "Ver como aluno" abre o app em #/novidades?previa=<id>.
   Fotos: general-images/novidades/ (JPEG, PNG ou WebP até 5 MB). Vídeo de até 20 segundos: a pasta "novidades" (SQL 203).
   Script comum (sem módulo), carregado no fim do admin.html. Expõe window.NovidadesAdmin.abrir(el). */
(function(){
  'use strict';

  var CSS = [
    '.nvp{color:var(--text);font-family:var(--sans);font-weight:300;min-width:0}',
    '.nvp *,.nvp *::before,.nvp *::after{box-sizing:border-box}',
    '.nvp p{margin:0}',
    '.nvp-grade{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:1.4rem;align-items:start}',
    '.nvp-cx{border:1px solid var(--accent-border-soft);border-radius:var(--radius-lg,6px);background:var(--bg-card);padding:1.1rem 1.2rem;min-width:0;margin-bottom:1rem}',
    '.nvp h3{margin:0 0 .8rem;font-family:var(--sans);font-weight:400;font-size:.62rem;letter-spacing:.22em;text-transform:uppercase;color:var(--accent)}',
    '.nvp-topo{display:flex;align-items:center;gap:.8rem;flex-wrap:wrap;margin-bottom:.8rem}',
    '.nvp-topo h3{margin:0}',
    '.nvp-topo .btn{margin-left:auto}',
    '.nvp-item{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.25rem .8rem;padding:.75rem .8rem;border:1px solid var(--accent-border-soft);border-radius:var(--radius,3px);margin-bottom:.45rem;cursor:pointer}',
    '.nvp-item:hover{border-color:var(--accent-border)}',
    '.nvp-item.is-on{border-color:var(--accent);background:var(--accent-lo)}',
    '.nvp-item b{font-weight:400;font-size:.9rem;color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.nvp-item .nvp-num{grid-column:1/-1;font-size:.74rem;color:var(--text-mute)}',
    '.nvp-st{font-size:.56rem;letter-spacing:.14em;text-transform:uppercase;padding:.15rem .45rem;border-radius:2px;border:1px solid var(--accent-border-soft);color:var(--text-mute);white-space:nowrap;align-self:start}',
    '.nvp-st.pub{border-color:var(--green);color:var(--green)}',
    '.nvp-st.agd{border-color:var(--amber);color:var(--amber)}',
    '.nvp-st.ras{border-color:var(--accent);color:var(--accent)}',
    '.nvp-chip{display:inline-block;margin-right:.4rem;font-size:.56rem;letter-spacing:.14em;text-transform:uppercase;color:var(--accent)}',
    '.nvp-chip.melhoria{color:var(--green)}',
    '.nvp-chip.correcao{color:var(--amber)}',
    '.nvp-vazio{padding:1rem 0;font-size:.84rem;color:var(--text-mute);line-height:1.6}',
    '.nvp-regras{margin:0;padding-left:1.1rem;color:var(--text-dim);font-size:.84rem;line-height:1.6}',
    '.nvp-regras li{margin-bottom:.4rem}',
    '.nvp .field{margin-bottom:.95rem}',
    '.nvp .field label{display:block;margin-bottom:.35rem}',
    '.nvp .field input[type=text],.nvp .field input[type=url],.nvp .field input[type=datetime-local],.nvp .field input[type=date],.nvp .field select,.nvp .field textarea{width:100%}',
    '.nvp .field textarea{min-height:110px;resize:vertical;line-height:1.55}',
    '.nvp-dupla{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.8rem}',
    '.nvp-conta{display:block;text-align:right;font-family:var(--mono);font-size:.64rem;color:var(--text-mute);margin-top:.25rem}',
    '.nvp-conta.passou{color:var(--amber)}',
    '.nvp-ajuda{display:block;font-size:.72rem;line-height:1.5;color:var(--text-mute);margin-top:.3rem}',
    '.nvp-erro{color:var(--red)}',
    '.nvp .seg{flex-wrap:wrap}',
    '.nvp-midia{display:flex;gap:.8rem;align-items:flex-start;flex-wrap:wrap;margin-top:.5rem}',
    '.nvp-midia img,.nvp-midia video{width:200px;aspect-ratio:16/10;object-fit:cover;border-radius:3px;border:1px solid var(--accent-border-soft);background:var(--bg-elevated)}',
    '.nvp-mats{display:flex;flex-wrap:wrap;gap:.2rem .8rem;margin-top:.4rem}',
    '.nvp-mats label{display:inline-flex;align-items:center;gap:.35rem;font-size:.8rem;color:var(--text-dim);margin:0}',
    '.nvp-acoes{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin-top:.4rem}',
    '.nvp-acoes .nvp-direita{margin-left:auto}',
    '.nvp-pub{margin-top:1rem;padding-top:1rem;border-top:1px solid var(--accent-border-soft)}',
    '.nvp-pub .nvp-dupla{align-items:end}',
    '.nvp-check{display:grid;grid-template-columns:22px minmax(0,1fr);gap:.7rem;align-items:start;padding:.7rem 0;border-top:1px solid var(--accent-border-soft)}',
    '.nvp-check:first-of-type{border-top:0}',
    '.nvp-check i{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:.68rem;margin-top:.1rem;border:1px solid var(--accent-border-soft);color:var(--text-mute)}',
    '.nvp-check i.ok{border-color:var(--green);color:var(--green)}',
    '.nvp-check i.falta{border-color:var(--amber);color:var(--amber)}',
    '.nvp-check b{display:block;font-weight:400;font-size:.88rem;margin-bottom:.3rem}',
    '.nvp-check .nvp-linha{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap}',
    '.nvp-check .nvp-linha input[type=text],.nvp-check .nvp-linha select{flex:1;min-width:180px}',
    '.nvp-check label.nvp-feito{display:inline-flex;align-items:center;gap:.35rem;font-size:.78rem;color:var(--text-dim);margin:0;white-space:nowrap}',
    '@media (max-width:1100px){.nvp-grade{grid-template-columns:minmax(0,1fr)}}',
    '@media (max-width:640px){.nvp-dupla{grid-template-columns:minmax(0,1fr)}}'
  ].join('\n');

  var ROT = { novo: 'Novo', melhoria: 'Melhoria', correcao: 'Correção', news: 'News' };
  var TELAS = [['news', 'Tela animada: News (The Peregrine Herald)'], ['verbetes', 'Tela animada: Verbetes'], ['quadro', 'Tela animada: Quadro do tutor'], ['biblioteca', 'Tela animada: Biblioteca do CACD'], ['plano', 'Tela animada: Plano de estudos'], ['barra', 'Tela animada: a barra do alto e todas as páginas'], ['notas', 'Tela animada: Notas no texto'], ['baixartexto', 'Tela animada: Baixar texto para estudo']];
  var DESTINOS = [['', 'Sem botão'], ['#/news', 'News · a edição mais nova'], ['#/verbetes', 'Verbetes'], ['#/biblioteca', 'Biblioteca'], ['#/plano', 'Plano de estudos'], ['#/paginas', 'Todas as páginas (abre os quadradinhos da barra)'], ['tutor', 'Tutor'], ['#/banco', 'Banco de questões'],
    ['#/inicio', 'Início'], ['#/performance', 'Desempenho'], ['#/edital', 'Edital'], ['#/cadernos', 'Cadernos'], ['#/flashcards', 'Flashcards'], ['#/provas', 'Provas'], ['outro', 'Outro endereço da plataforma']];
  var TOUR = ['Primeiros passos', 'Estudar uma unidade', 'Questões', 'Tutor e Busca', 'Cadernos e Flashcards', 'Banco, Provas e Edital', 'Desempenho e Raio-X', 'Comunidade e conta'];
  var FOTO_LIMITE = 5 * 1024 * 1024, FOTO_LADO = 1800, VIDEO_LIMITE = 15 * 1024 * 1024, VIDEO_SEG = 20;
  var TEXTO_IDEAL = 320, TEXTO_MAX = 400;
  var OK_SVG = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  var S = { el: null, lista: [], numeros: {}, sel: null, super: false, carregando: false, erro: '', ocupado: false, capitulos: null, mats: [], f: null };

  function sb(){ return window._sb; }
  function cont(){ return sb().schema('conteudo'); }
  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function toast(m, t){ try{ if(window.ueToast) window.ueToast(m, t || 'success'); }catch(_){ } }
  function css(){ if(document.getElementById('nvpCss')) return; var st = document.createElement('style'); st.id = 'nvpCss'; st.textContent = CSS; document.head.appendChild(st); }
  function estado(n){
    if(!n || !n.publicar_em) return 'rascunho';
    return Date.parse(n.publicar_em) > Date.now() ? 'agendada' : 'publicada';
  }
  function quando(iso){
    if(!iso) return '';
    try{ return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)).replace(',', ' às'); }catch(_){ return iso; }
  }
  // datetime-local no horário de Brasília (a equipe está no Brasil; o navegador converte para o fuso dele)
  function paraInputLocal(iso){
    if(!iso) return '';
    var d = new Date(iso); if(isNaN(d)) return '';
    var p = function(x){ return String(x).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  // ── dados ──
  async function carregar(){
    S.carregando = true; S.erro = ''; pintar();
    try{
      var ac = await sb().rpc('meu_acesso_admin');
      S.super = !!(ac && ac.data && ac.data.superadmin);
      var r = await cont().from('novidades').select('*').order('criado_em', { ascending: false });
      if(r.error) throw r.error;
      S.lista = r.data || [];
      var nm = await cont().rpc('novidades_numeros');
      S.numeros = (nm && !nm.error && nm.data) || {};
      if(!S.mats.length){
        var m = await cont().from('subjects').select('id,subject,sigla').order('subject');
        S.mats = ((m && m.data) || []).map(function(s){ return { id: s.id, nome: String(s.subject || '').replace(/\s+\d+(\.\d+)*$/, '') }; });
      }
      if(S.sel && S.sel !== 'nova'){ var ainda = S.lista.filter(function(x){ return x.id === S.sel; })[0]; if(ainda) S.f = formDe(ainda); else { S.sel = null; S.f = null; } }
    }catch(e){
      var msg = (e && e.message) || String(e);
      S.erro = /novidades/.test(msg) && /exist|schema cache/i.test(msg) ? 'A tabela das novidades ainda não existe: falta rodar o SQL 200.' : 'Não consegui carregar as novidades: ' + msg;
    }
    S.carregando = false; pintar();
  }
  // os títulos dos capítulos do manual (o "Como usar" abre o capítulo pelo título)
  async function carregarCapitulos(){
    if(S.capitulos) return;
    try{
      var r = await cont().from('platform_config').select('help_guide').eq('id', 'default').maybeSingle();
      var t = String((r && r.data && r.data.help_guide) || '');
      var vistos = {};
      S.capitulos = (t.match(/^## .+$/gm) || []).map(function(l){ return l.slice(3).trim(); }).filter(function(x){ if(!x || vistos[x]) return false; vistos[x] = 1; return true; });
    }catch(_){ S.capitulos = []; }
    pintar();
  }

  function formDe(n){
    n = n || {};
    var m = n.midia || {};
    var dest = n.botao_destino || '';
    var conhecido = DESTINOS.some(function(d){ return d[0] === dest; });
    return {
      id: n.id || null, tipo: n.tipo || 'novo', olho: n.olho || '', titulo: n.titulo || '', subtitulo: n.subtitulo || '', texto: n.texto || '',
      pontos: (n.pontos || []).join('\n'),
      midiaTipo: m.tipo === 'animacao' ? 'tela' : (m.tipo === 'foto' ? 'foto' : (m.tipo === 'video' ? 'video' : 'nenhuma')),
      tela: m.chave || 'news', midiaUrl: m.url || '', midiaAlt: m.alt || '',
      botaoTexto: n.botao_texto || '', destino: conhecido ? dest : 'outro', destinoOutro: conhecido ? '' : dest,
      publico: n.publico || 'todos', materias: (n.subject_ids || []).slice(), onde: n.onde || 'quadro', noArDesde: n.no_ar_desde || '',
      manual: n.manual_capitulo || '', manualFeito: !!n.manual_feito, tour: n.tour_passo || '', tourFeito: !!n.tour_feito, ajudaFeito: !!n.ajuda_feito,
      publicarEm: n.publicar_em || null, agendar: paraInputLocal(n.publicar_em && Date.parse(n.publicar_em) > Date.now() ? n.publicar_em : null)
    };
  }
  // o que vai para o banco (o banco confere de novo: SQL 200)
  function linhaDe(f){
    var pontos = String(f.pontos || '').split('\n').map(function(x){ return x.trim(); }).filter(Boolean);
    var destino = f.destino === 'outro' ? String(f.destinoOutro || '').trim() : f.destino;
    var midia = {};
    if(f.midiaTipo === 'tela') midia = { tipo: 'animacao', chave: f.tela };
    else if((f.midiaTipo === 'foto' || f.midiaTipo === 'video') && f.midiaUrl) midia = { tipo: f.midiaTipo, url: f.midiaUrl, alt: String(f.midiaAlt || '').trim() || undefined };
    return {
      tipo: f.tipo, olho: String(f.olho || '').trim() || null, titulo: String(f.titulo || '').trim(), subtitulo: String(f.subtitulo || '').trim() || null,
      texto: String(f.texto || '').trim(), pontos: pontos, midia: midia,
      botao_texto: destino ? (String(f.botaoTexto || '').trim() || 'Conhecer') : null, botao_destino: destino || null,
      publico: f.publico, subject_ids: f.publico === 'materia' ? f.materias.map(Number) : [], onde: f.onde, no_ar_desde: f.noArDesde || null,
      manual_capitulo: String(f.manual || '').trim() || null, manual_feito: !!f.manualFeito, tour_passo: String(f.tour || '').trim() || null,
      tour_feito: !!f.tourFeito, ajuda_feito: !!f.ajudaFeito
    };
  }
  function problemas(l){
    var p = [];
    if(!l.titulo) p.push('Falta o título.');
    if(l.titulo.length > 90) p.push('O título passou de 90 letras.');
    if(!l.texto) p.push('Falta o texto.');
    if(l.texto.length > TEXTO_MAX) p.push('O texto passou de ' + TEXTO_MAX + ' letras.');
    if(l.olho && l.olho.length > 60) p.push('A linha de cima passou de 60 letras.');
    if(l.subtitulo && l.subtitulo.length > 120) p.push('O subtítulo passou de 120 letras.');
    if(l.pontos.length > 4) p.push('São no máximo 4 pontos.');
    if(l.pontos.join('').length > 360) p.push('Os pontos estão longos demais (somados, até 360 letras).');
    if(l.botao_destino && !/^(#\/[A-Za-z0-9/_?=&.%-]*|tutor)$/.test(l.botao_destino)) p.push('O endereço do botão tem de começar com #/ (uma página da plataforma).');
    if(l.publico === 'materia' && !l.subject_ids.length) p.push('Escolha ao menos uma matéria.');
    if(l.midia.tipo === 'foto' || l.midia.tipo === 'video'){ if(!/^https:\/\//.test(l.midia.url || '')) p.push('Suba a foto ou o vídeo de novo.'); }
    return p;
  }

  // ── gravar ──
  async function salvar(){
    if(S.ocupado || !S.f) return null;
    lerForm();
    var l = linhaDe(S.f), p = problemas(l);
    if(p.length){ toast(p.join(' '), 'error'); return null; }
    S.ocupado = true; pintar();
    var r;
    try{
      if(S.f.id) r = await cont().from('novidades').update(l).eq('id', S.f.id).select('*').single();
      else r = await cont().from('novidades').insert(l).select('*').single();
    }catch(e){ r = { error: e }; }
    S.ocupado = false;
    if(r.error){ toast('Não gravei: ' + (r.error.message || r.error), 'error'); pintar(); return null; }
    S.sel = r.data.id; S.f = formDe(r.data);
    await carregar();
    toast('Novidade gravada.');
    return r.data;
  }
  async function mudarPublicacao(quandoIso, msgOk){
    if(!S.f || !S.f.id){ toast('Grave a novidade antes.', 'error'); return; }
    if(!S.super){ toast('Só o superadmin publica, agenda ou tira do ar.', 'error'); return; }
    S.ocupado = true; pintar();
    var r = await cont().from('novidades').update({ publicar_em: quandoIso }).eq('id', S.f.id).select('id');
    S.ocupado = false;
    if(r.error){ toast('Não deu: ' + (r.error.message || r.error), 'error'); pintar(); return; }
    toast(msgOk); await carregar();
  }
  async function apagar(){
    if(!S.f || !S.f.id) return;
    if(!confirm('Apagar esta novidade? Os números dela (quem viu e quem clicou) vão junto.')) return;
    var r = await cont().from('novidades').delete().eq('id', S.f.id).select('id');
    if(r.error || !(r.data || []).length){ toast('Não apaguei: ' + ((r.error && r.error.message) || 'sem permissão (a publicada só o superadmin apaga)'), 'error'); return; }
    S.sel = null; S.f = null; toast('Novidade apagada.'); await carregar();
  }

  // ── foto e vídeo ──
  async function prepararFoto(file){
    var bmp;
    try{ bmp = await createImageBitmap(file); }catch(_){ throw new Error('formato'); }
    var k = Math.min(1, FOTO_LADO / Math.max(bmp.width, bmp.height));
    if(['image/jpeg', 'image/png', 'image/webp'].indexOf(file.type) >= 0 && k === 1 && file.size <= FOTO_LIMITE){ if(bmp.close) bmp.close(); return file; }
    var w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
    if(bmp.close) bmp.close();
    var out = await new Promise(function(res){ cv.toBlob(res, 'image/webp', 0.86); });
    if(!out || out.size > FOTO_LIMITE) out = await new Promise(function(res){ cv.toBlob(res, 'image/jpeg', 0.78); });
    if(!out) throw new Error('formato');
    if(out.size > FOTO_LIMITE) throw new Error('grande');
    return out;
  }
  function duracaoVideo(file){
    return new Promise(function(ok){
      var v = document.createElement('video'); v.preload = 'metadata'; v.muted = true;
      var u = URL.createObjectURL(file);
      v.onloadedmetadata = function(){ var d = v.duration; URL.revokeObjectURL(u); ok(isFinite(d) ? d : null); };
      v.onerror = function(){ URL.revokeObjectURL(u); ok(null); };
      v.src = u;
    });
  }
  async function subir(file){
    if(!S.f) return;
    lerForm();
    var ehVideo = /^video\//.test(file.type);
    if(!ehVideo && !/^image\//.test(file.type)){ toast('Use uma foto (JPEG, PNG ou WebP) ou um vídeo (MP4 ou WebM).', 'error'); return; }
    S.ocupado = true; pintar();
    try{
      var blob = file, bucket = 'general-images', pasta = 'novidades/';
      if(ehVideo){
        var dur = await duracaoVideo(file);
        if(dur == null) throw new Error('O navegador não conseguiu abrir esse vídeo. Use MP4 ou WebM.');
        if(dur > VIDEO_SEG + 0.5) throw new Error('O vídeo tem ' + Math.round(dur) + ' segundos; o limite é ' + VIDEO_SEG + '.');
        if(file.size > VIDEO_LIMITE) throw new Error('O vídeo passou de 15 MB.');
        if(['video/mp4', 'video/webm'].indexOf(file.type) < 0) throw new Error('Use um vídeo em MP4 ou WebM.');
        bucket = 'novidades'; pasta = '';
      } else {
        blob = await prepararFoto(file);
      }
      var ext = ({ 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg', 'video/mp4': 'mp4', 'video/webm': 'webm' })[blob.type] || 'bin';
      var path = pasta + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
      var up = await sb().storage.from(bucket).upload(path, blob, { contentType: blob.type, cacheControl: '3600', upsert: false });
      if(up.error){
        var m = up.error.message || String(up.error);
        if(ehVideo && /bucket|not found|mime|policy|row-level/i.test(m)) throw new Error('A pasta dos vídeos das novidades ainda não existe ou não aceitou o arquivo: falta rodar o SQL 203.');
        throw new Error(m);
      }
      S.f.midiaTipo = ehVideo ? 'video' : 'foto';
      S.f.midiaUrl = sb().storage.from(bucket).getPublicUrl(path).data.publicUrl;
      toast(ehVideo ? 'Vídeo enviado. Grave a novidade para valer.' : 'Foto enviada. Grave a novidade para valer.');
    }catch(e){
      var mm = e && e.message;
      toast(mm === 'grande' ? 'Mesmo reduzida, a foto passou de 5 MB. Use uma foto menor.' : mm === 'formato' ? 'O navegador não conseguiu abrir essa imagem. Use JPEG, PNG ou WebP.' : (mm || String(e)), 'error');
    }
    S.ocupado = false; pintar();
  }

  // ── a tela ──
  function numerosDe(n){
    var k = S.numeros[String(n.id)];
    if(estado(n) !== 'publicada') return estado(n) === 'agendada' ? 'Sai em ' + quando(n.publicar_em) : 'Rascunho: ninguém vê ainda';
    if(!k || !k.viram) return 'Publicada em ' + quando(n.publicar_em) + ' · ainda ninguém viu';
    var pc = Math.round(100 * (k.clicaram || 0) / k.viram);
    return 'Vista por ' + k.viram + ' (' + (k.no_quadro || 0) + ' no quadro, ' + (k.na_pagina || 0) + ' na página) · ' + (k.clicaram || 0) + ' clicaram (' + pc + '%)';
  }
  function listaHtml(){
    var h = '<div class="nvp-cx"><div class="nvp-topo"><h3>Novidades</h3><button type="button" class="btn" data-nvp="nova">+ Contar uma novidade</button></div>';
    if(!S.lista.length) h += '<p class="nvp-vazio">Nenhuma novidade ainda. A primeira aparece para os alunos no quadro de abertura, na página Novidades e no item Novidades do menu da foto.</p>';
    h += S.lista.map(function(n){
      var st = estado(n), cls = st === 'publicada' ? 'pub' : st === 'agendada' ? 'agd' : 'ras';
      return '<div class="nvp-item' + (S.sel === n.id ? ' is-on' : '') + '" data-nvp-sel="' + n.id + '"><b><span class="nvp-chip ' + esc(n.tipo) + '">' + esc(ROT[n.tipo] || '') + '</span>' + esc(n.titulo) + '</b>'
        + '<span class="nvp-st ' + cls + '">' + (st === 'publicada' ? 'Publicada' : st === 'agendada' ? 'Agendada' : 'Rascunho') + '</span>'
        + '<span class="nvp-num">' + esc(numerosDe(n)) + '</span></div>';
    }).join('');
    h += '</div><div class="nvp-cx"><h3>Como o quadro aparece</h3><ul class="nvp-regras">'
      + '<li>Uma vez por aluno, na primeira entrada depois de publicada. Visto num aparelho, não volta no outro.</li>'
      + '<li>Nunca no meio de uma prova, de um simulado, de uma unidade ou do Banco: espera o aluno sair.</li>'
      + '<li>Conta nova vê o tour, não as novidades antigas. Quem ainda não viu o tour vê o tour primeiro.</li>'
      + '<li>Até 4 páginas de cada vez, a mais nova primeiro; com "Também mudou", 3 próprias e a lista. O resto fica na página Novidades.</li>'
      + '<li>"Extra! Extra!": quando uma edição da News é publicada, o anúncio dela nasce sozinho e abre em primeiro. Quando sai a seguinte, o anterior fica só na página Novidades.</li>'
      + '<li>Correção pequena pode ir só para a página, sem abrir o quadro.</li>'
      + '<li>Quem pede menos movimento no aparelho vê a tela parada.</li></ul></div>';
    return h;
  }
  function opt(v, t, s){ return '<option value="' + esc(v) + '"' + (String(s) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>'; }
  function seg(nome, opcoes, valor){
    return '<div class="seg" role="group">' + opcoes.map(function(o){ return '<button type="button" class="seg-btn' + (valor === o[0] ? ' is-active' : '') + '" data-nvp-seg="' + nome + '" data-v="' + esc(o[0]) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
  }
  function formHtml(){
    var f = S.f;
    if(!f) return '<div class="nvp-cx"><p class="nvp-vazio">Escolha uma novidade na lista, ou clique em "+ Contar uma novidade".</p></div>';
    var st = f.id ? estado({ publicar_em: f.publicarEm }) : 'rascunho';
    // o anúncio da News (SQL 211) é da edição: aqui só se vê; o banco recusa mudar por aqui
    if(f.tipo === 'news') return '<div class="nvp-cx"><div class="nvp-topo"><h3>Anúncio da edição</h3>'
      + '<a class="btn btn-sm" href="index.html#/novidades?previa=' + f.id + '" target="_blank" rel="noopener" data-nvp="previa">Ver como aluno</a></div>'
      + '<p style="font-size:.95rem;margin-bottom:.6rem">' + esc(f.titulo) + '</p>'
      + '<p class="nvp-ajuda" style="margin-bottom:.6rem">' + (st === 'publicada' ? 'No ar desde ' + esc(quando(f.publicarEm)) + '.' : 'Fora do ar: a edição não está publicada.') + '</p>'
      + '<p class="nvp-ajuda">O "Extra! Extra!" nasce sozinho quando a edição é publicada e abre em primeiro no quadro, uma vez para cada aluno com conta. '
      + 'A manchete, a foto, o período e as outras notícias vêm da própria edição: para mudar, corrija a edição em Falcon News. '
      + 'Quando sai a edição seguinte, este anúncio sai do quadro e fica na página Novidades. Se a edição sair do ar, ele sai junto.</p>'
      + '<div class="nvp-acoes" style="margin-top:.9rem"><button type="button" class="btn btn-ghost" data-nvp="fechar">Fechar</button></div></div>';
    var n = String(f.texto || '').length;
    var h = '<div class="nvp-cx"><div class="nvp-topo"><h3>' + (f.id ? 'Editar a novidade' : 'Nova novidade') + '</h3>'
      + (f.id ? '<a class="btn btn-sm" href="index.html#/novidades?previa=' + f.id + '" target="_blank" rel="noopener" data-nvp="previa">Ver como aluno</a>' : '') + '</div>'
      + (st === 'publicada' ? '<p class="nvp-ajuda" style="margin:-.3rem 0 .9rem">Esta novidade já está no ar: o que você muda aqui aparece na hora para os alunos.</p>' : '')
      + '<div class="field"><label>Tipo</label>' + seg('tipo', [['novo', 'Novo'], ['melhoria', 'Melhoria'], ['correcao', 'Correção']], f.tipo) + '</div>'
      + '<div class="nvp-dupla"><div class="field"><label for="nvpOlho">Linha de cima (opcional)</label><input type="text" id="nvpOlho" maxlength="60" value="' + esc(f.olho) + '" placeholder="News da Falcon"></div>'
      + '<div class="field"><label for="nvpNoAr">Data que aparece (quando entrou no ar)</label><input type="date" id="nvpNoAr" value="' + esc(f.noArDesde) + '"><span class="nvp-ajuda">Vazio: a data da publicação.</span></div></div>'
      + '<div class="field"><label for="nvpTit">Título</label><input type="text" id="nvpTit" maxlength="90" value="' + esc(f.titulo) + '"></div>'
      + '<div class="field"><label for="nvpSub">Subtítulo (opcional)</label><input type="text" id="nvpSub" maxlength="120" value="' + esc(f.subtitulo) + '"></div>'
      + '<div class="field"><label for="nvpTx">Texto</label><textarea id="nvpTx" maxlength="' + TEXTO_MAX + '">' + esc(f.texto) + '</textarea>'
      + '<span class="nvp-conta' + (n > TEXTO_IDEAL ? ' passou' : '') + '" id="nvpConta">' + n + ' de ' + TEXTO_IDEAL + ' · diga o que faz e para quem; sem exagero</span></div>'
      + '<div class="field"><label for="nvpPontos">Pontos (até 4, um por linha)</label><textarea id="nvpPontos" style="min-height:90px">' + esc(f.pontos) + '</textarea></div>'
      // imagem
      + '<div class="field"><label>Imagem</label>' + seg('midia', [['nenhuma', 'Sem imagem'], ['tela', 'Tela animada'], ['foto', 'Foto'], ['video', 'Vídeo curto']], f.midiaTipo)
      + (f.midiaTipo === 'tela' ? '<select id="nvpTela" style="margin-top:.5rem">' + TELAS.map(function(t){ return opt(t[0], t[1], f.tela); }).join('') + '</select>' : '')
      + ((f.midiaTipo === 'foto' || f.midiaTipo === 'video') ? '<div class="nvp-midia">' + (f.midiaUrl ? (f.midiaTipo === 'video' ? '<video src="' + esc(f.midiaUrl) + '" muted playsinline loop autoplay></video>' : '<img src="' + esc(f.midiaUrl) + '" alt="">') : '')
          + '<div style="flex:1;min-width:200px"><label class="btn btn-ghost btn-sm" style="cursor:pointer">' + (S.ocupado ? 'Enviando…' : (f.midiaUrl ? 'Trocar' : 'Subir') + (f.midiaTipo === 'video' ? ' o vídeo' : ' a foto'))
          + '<input type="file" data-nvp-subir hidden accept="' + (f.midiaTipo === 'video' ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp') + '"></label>'
          + '<span class="nvp-ajuda">' + (f.midiaTipo === 'video' ? 'MP4 ou WebM, até ' + VIDEO_SEG + ' segundos e 15 MB. Toca sem som, em laço.' : 'JPEG, PNG ou WebP; a foto grande é reduzida aqui mesmo.') + '</span>'
          + '<input type="text" id="nvpAlt" value="' + esc(f.midiaAlt) + '" placeholder="O que se vê (para quem usa leitor de tela)" style="margin-top:.5rem;width:100%"></div></div>' : '')
      + '</div>'
      // botão
      + '<div class="nvp-dupla"><div class="field"><label for="nvpDest">O botão leva para</label><select id="nvpDest">' + DESTINOS.map(function(d){ return opt(d[0], d[1], f.destino); }).join('') + '</select>'
      + (f.destino === 'outro' ? '<input type="text" id="nvpDestOutro" value="' + esc(f.destinoOutro) + '" placeholder="#/verbete/v_tratado-de-tordesilhas" style="margin-top:.4rem">' : '') + '</div>'
      + '<div class="field"><label for="nvpBt">Texto do botão</label><input type="text" id="nvpBt" maxlength="40" value="' + esc(f.botaoTexto) + '" placeholder="Conhecer"' + (f.destino ? '' : ' disabled') + '></div></div>'
      // quem vê e onde
      + '<div class="nvp-dupla"><div class="field"><label for="nvpQuem">Quem vê</label><select id="nvpQuem">' + opt('todos', 'Todos os alunos', f.publico) + opt('pagos', 'Só quem tem plano pago', f.publico)
      + opt('materia', 'Quem estuda uma matéria', f.publico) + opt('visitantes', 'Alunos e visitantes (sem conta)', f.publico) + '</select></div>'
      + '<div class="field"><label for="nvpOnde">Onde aparece</label><select id="nvpOnde">' + opt('quadro', 'Página própria no quadro e na página', f.onde)
      + opt('lista', 'Na lista "Também mudou" do quadro', f.onde) + opt('pagina', 'Só na página Novidades', f.onde) + '</select></div></div>'
      + (f.publico === 'materia' ? '<div class="field"><label>Matérias</label><div class="nvp-mats">' + S.mats.map(function(m){
          return '<label><input type="checkbox" data-nvp-mat="' + m.id + '"' + (f.materias.map(String).indexOf(String(m.id)) >= 0 ? ' checked' : '') + '>' + esc(m.nome) + '</label>';
        }).join('') + '</div></div>' : '')
      + '<div class="nvp-acoes"><button type="button" class="btn btn-primary" data-nvp="salvar"' + (S.ocupado ? ' disabled' : '') + '>' + (f.id ? 'Gravar' : 'Gravar como rascunho') + '</button>'
      + '<button type="button" class="btn btn-ghost" data-nvp="fechar">Fechar</button>'
      + (f.id && (st !== 'publicada' || S.super) ? '<button type="button" class="btn btn-ghost nvp-direita" data-nvp="apagar">Apagar</button>' : '') + '</div>'
      // publicar
      + (f.id ? '<div class="nvp-pub"><h3>Publicar</h3>' + (S.super
          ? (st === 'publicada' ? '<p class="nvp-ajuda" style="margin-bottom:.6rem">No ar desde ' + esc(quando(f.publicarEm)) + '.</p><button type="button" class="btn btn-ghost" data-nvp="tirar">Tirar do ar</button>'
            : '<div class="nvp-dupla"><div class="field" style="margin:0"><label for="nvpAgendar">Agendar (horário de Brasília)</label><input type="datetime-local" id="nvpAgendar" value="' + esc(f.agendar) + '"></div>'
              + '<div class="nvp-acoes" style="margin:0"><button type="button" class="btn btn-ghost" data-nvp="agendar">' + (st === 'agendada' ? 'Mudar o horário' : 'Agendar') + '</button>'
              + '<button type="button" class="btn btn-primary" data-nvp="publicar">Publicar agora</button>'
              + (st === 'agendada' ? '<button type="button" class="btn btn-ghost" data-nvp="tirar">Desagendar</button>' : '') + '</div></div>'
              + (st === 'agendada' ? '<p class="nvp-ajuda">Agendada para ' + esc(quando(f.publicarEm)) + '.</p>' : '<p class="nvp-ajuda">Antes de publicar, confira em "Ver como aluno". Grave as mudanças antes.</p>'))
          : '<p class="nvp-ajuda">Quem publica, agenda ou tira do ar é o superadmin. Deixe a novidade gravada e avise.</p>') + '</div>' : '')
      + '</div>';
    // para ficar tudo em dia
    var caps = S.capitulos;
    h += '<div class="nvp-cx"><h3>Para ficar tudo em dia</h3>'
      + '<div class="nvp-check"><i class="ok">' + OK_SVG + '</i><div><b>Página Novidades, quadro e menu da foto</b><span class="nvp-ajuda">Entram sozinhos ao publicar.</span></div></div>'
      + '<div class="nvp-check"><i class="' + (f.manual && f.manualFeito ? 'ok">' + OK_SVG : 'falta">!') + '</i><div><b>Manual: o capítulo que explica</b><div class="nvp-linha">'
      + '<input type="text" id="nvpManual" list="nvpCaps" value="' + esc(f.manual) + '" placeholder="' + (caps ? 'Escolha ou escreva o título do capítulo' : 'Carregando os capítulos…') + '">'
      + '<datalist id="nvpCaps">' + (caps || []).map(function(c){ return '<option value="' + esc(c) + '">'; }).join('') + '</datalist>'
      + '<label class="nvp-feito"><input type="checkbox" id="nvpManualFeito"' + (f.manualFeito ? ' checked' : '') + '>Já está no manual</label></div>'
      + '<span class="nvp-ajuda">Marcado, o aluno vê o botão "Como usar", que abre esse capítulo. Para ir a uma parte: "Capítulo · parte".</span></div></div>'
      + '<div class="nvp-check"><i class="' + (f.tour && f.tourFeito ? 'ok">' + OK_SVG : 'falta">!') + '</i><div><b>Tour: o capítulo que mostra</b><div class="nvp-linha"><select id="nvpTour">' + opt('', 'Nenhum', f.tour) + TOUR.map(function(t){ return opt(t, t, f.tour); }).join('') + '</select>'
      + '<label class="nvp-feito"><input type="checkbox" id="nvpTourFeito"' + (f.tourFeito ? ' checked' : '') + '>Já está no tour</label></div>'
      + '<span class="nvp-ajuda">Marcado, o aluno vê "Ver no tour" na página Novidades.</span></div></div>'
      + '<div class="nvp-check"><i class="' + (f.ajudaFeito ? 'ok">' + OK_SVG : 'falta">!') + '</i><div><b>Ajuda (?) da própria página</b><div class="nvp-linha"><label class="nvp-feito"><input type="checkbox" id="nvpAjudaFeito"' + (f.ajudaFeito ? ' checked' : '') + '>O "?" da página já abre o capítulo certo do manual</label></div></div></div>'
      + '<p class="nvp-ajuda" style="margin-top:.6rem">As marcas valem depois de "Gravar".</p></div>';
    return h;
  }
  function pintar(){
    if(!S.el) return;
    css();
    if(S.carregando && !S.lista.length){ S.el.innerHTML = '<div class="nvp"><p class="nvp-vazio">Carregando as novidades…</p></div>'; return; }
    if(S.erro){ S.el.innerHTML = '<div class="nvp"><p class="nvp-vazio nvp-erro">' + esc(S.erro) + '</p></div>'; return; }
    var foco = document.activeElement && S.el.contains(document.activeElement) ? document.activeElement.id : null;
    S.el.innerHTML = '<div class="nvp"><div class="nvp-grade"><div>' + listaHtml() + '</div><div>' + formHtml() + '</div></div></div>';
    if(foco){ var fe = document.getElementById(foco); if(fe) try{ fe.focus({ preventScroll: true }); }catch(_){ } }
  }
  // lê o que está nos campos para o estado (antes de redesenhar ou gravar)
  function lerForm(){
    var f = S.f; if(!f || !S.el) return;
    var v = function(id){ var e = document.getElementById(id); return e ? e.value : null; };
    var c = function(id){ var e = document.getElementById(id); return e ? e.checked : null; };
    var x;
    if((x = v('nvpOlho')) != null) f.olho = x;
    if((x = v('nvpNoAr')) != null) f.noArDesde = x;
    if((x = v('nvpTit')) != null) f.titulo = x;
    if((x = v('nvpSub')) != null) f.subtitulo = x;
    if((x = v('nvpTx')) != null) f.texto = x;
    if((x = v('nvpPontos')) != null) f.pontos = x;
    if((x = v('nvpTela')) != null) f.tela = x;
    if((x = v('nvpAlt')) != null) f.midiaAlt = x;
    if((x = v('nvpDest')) != null) f.destino = x;
    if((x = v('nvpDestOutro')) != null) f.destinoOutro = x;
    if((x = v('nvpBt')) != null) f.botaoTexto = x;
    if((x = v('nvpQuem')) != null) f.publico = x;
    if((x = v('nvpOnde')) != null) f.onde = x;
    if((x = v('nvpAgendar')) != null) f.agendar = x;
    if((x = v('nvpManual')) != null) f.manual = x;
    if((x = c('nvpManualFeito')) != null) f.manualFeito = x;
    if((x = v('nvpTour')) != null) f.tour = x;
    if((x = c('nvpTourFeito')) != null) f.tourFeito = x;
    if((x = c('nvpAjudaFeito')) != null) f.ajudaFeito = x;
    var ms = S.el.querySelectorAll('[data-nvp-mat]');
    if(ms.length) f.materias = Array.prototype.filter.call(ms, function(m){ return m.checked; }).map(function(m){ return Number(m.getAttribute('data-nvp-mat')); });
  }
  function ligar(){
    if(S.el.__nvpLigado) return;
    S.el.__nvpLigado = true;
    S.el.addEventListener('click', async function(e){
      var t = e.target;
      var it = t.closest('[data-nvp-sel]');
      if(it){ lerForm(); var id = Number(it.getAttribute('data-nvp-sel')); var n = S.lista.filter(function(x){ return x.id === id; })[0]; S.sel = id; S.f = formDe(n); pintar(); carregarCapitulos(); return; }
      var sg = t.closest('[data-nvp-seg]');
      if(sg){ lerForm(); var nome = sg.getAttribute('data-nvp-seg'), val = sg.getAttribute('data-v'); if(nome === 'tipo') S.f.tipo = val; if(nome === 'midia') S.f.midiaTipo = val; pintar(); return; }
      var ac = t.closest('[data-nvp]');
      if(!ac) return;
      var a = ac.getAttribute('data-nvp');
      if(a === 'previa'){ lerForm(); return; }
      e.preventDefault();
      if(a === 'nova'){ lerForm(); S.sel = 'nova'; S.f = formDe(null); pintar(); carregarCapitulos(); var tt = document.getElementById('nvpTit'); if(tt) tt.focus(); return; }
      if(a === 'fechar'){ S.sel = null; S.f = null; pintar(); return; }
      if(a === 'salvar'){ await salvar(); return; }
      if(a === 'apagar'){ await apagar(); return; }
      if(a === 'publicar'){ if(!confirm('Publicar agora? Os alunos passam a ver a novidade na próxima entrada.')) return; await mudarPublicacao(new Date().toISOString(), 'Publicada.'); return; }
      if(a === 'agendar'){
        lerForm();
        var d = S.f.agendar ? new Date(S.f.agendar) : null;
        if(!d || isNaN(d)){ toast('Escolha o dia e a hora.', 'error'); return; }
        if(d.getTime() < Date.now() + 60000){ toast('Escolha um horário daqui para a frente.', 'error'); return; }
        await mudarPublicacao(d.toISOString(), 'Agendada para ' + quando(d.toISOString()) + '.'); return;
      }
      if(a === 'tirar'){ if(!confirm(estado({ publicar_em: S.f.publicarEm }) === 'publicada' ? 'Tirar do ar? A novidade some do quadro e da página.' : 'Desagendar?')) return; await mudarPublicacao(null, 'Pronto.'); return; }
    });
    S.el.addEventListener('input', function(e){
      if(e.target.id === 'nvpTx'){ var n = e.target.value.length, c = document.getElementById('nvpConta'); if(c){ c.textContent = n + ' de ' + TEXTO_IDEAL + ' · diga o que faz e para quem; sem exagero'; c.classList.toggle('passou', n > TEXTO_IDEAL); } }
    });
    S.el.addEventListener('change', function(e){
      var t = e.target;
      if(t.hasAttribute('data-nvp-subir') && t.files && t.files[0]){ var fl = t.files[0]; t.value = ''; subir(fl); return; }
      if(t.id === 'nvpDest' || t.id === 'nvpQuem'){ lerForm(); pintar(); }
    });
  }

  window.NovidadesAdmin = {
    abrir: function(el){
      if(!el || !window._sb) return;
      S.el = el; ligar();
      carregar();
    }
  };
})();
