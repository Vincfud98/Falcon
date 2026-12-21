/* Falcon · Admin · The Peregrine Herald (Falcon News), pacote 2, 01/12/2026. Igual à aba Admin da maquete aprovada.
   Super-aba "Falcon News": quem tem só o nível "Falcon News" (área news, SQL 188) vê só esta área.
   À esquerda, o papel do nível e a fila de edições; à direita, o editor da edição: as notícias (subir, tirar), o texto
   em cada idioma, "por que importa", os itens do "Já caiu na prova" (do banco), as matérias, a foto (legenda e licença,
   que só a equipe vê), as fontes, a coluna do convidado e o Publicar.
   Grava direto em conteudo.news_noticias e conteudo.news_edicoes (regra: área news). Só o superadmin publica
   (conteudo.news_publicar, que também manda o aviso no sino). As fotos sobem para general-images/news/.
   Página "Fontes e receita da IA" (SQL 195): as fontes em que a geração automática busca (conteudo.news_fontes) e a
   versão da receita que ela segue (Biblioteca de prompts, slug news-edicao, que só a área Inteligência Artificial lê).
   Página "Estatísticas" (SQL 206): desenhada pelo admin-news-estat.js (window.NewsEstat), que este arquivo só chama.
   Idiomas (SQL 238, news-gerar v6): mudou o português, o inglês, o espanhol e o francês se atualizam sozinhos, só no que mudou.
   Desfazer: a última mudança da notícia (texto, foto, legenda, fontes, matérias, ordem) volta pelo botão ou pelo Ctrl+Z.
   Ligar com a prova: a notícia escrita à mão ganha o "Já caiu na prova" (tópicos, itens, unidades) e os rascunhos
   de verbete, lidos do texto dela.
   Já caiu editável (21/12, SQL 253): o × tira um item, a busca pelas palavras do item põe outro (até 12); desfaz como o resto.
   Script comum (sem módulo), carregado no fim do admin.html. Expõe window.NewsAdmin.abrir(el). */
(function(){
  'use strict';

  var CSS = [
    '.nx{color:var(--text);font-family:var(--sans);font-weight:300;min-width:0}',
    '.nx *,.nx *::before,.nx *::after{box-sizing:border-box}',
    '.nx p{margin:0}',
    '.nx-grade{display:grid;grid-template-columns:300px minmax(0,1fr);gap:1.4rem;align-items:start}',
    '.nx-cx{border:1px solid var(--accent-border-soft);border-radius:var(--radius-lg);background:var(--bg-card);padding:1.1rem;min-width:0}',
    '.nx h3{margin:0 0 .8rem;font-family:var(--sans);font-weight:400;font-size:.62rem;letter-spacing:.22em;text-transform:uppercase;color:var(--accent)}',
    '.nx-papel{margin-bottom:1rem;padding:.75rem .9rem;border:1px dashed var(--accent-border);border-radius:var(--radius);font-size:.8rem;line-height:1.6;color:var(--text-dim)}',
    '.nx-papel b{font-weight:400;color:var(--text)}',
    '.nx-fila{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.5rem}',
    '.nx-fila li{padding:.65rem .75rem;border:1px solid var(--accent-border-soft);border-radius:var(--radius);font-size:.8rem;line-height:1.55;color:var(--text-dim)}',
    '.nx-fila li[data-nx-ed]{cursor:pointer}',
    '.nx-fila li[data-nx-ed]:hover{border-color:var(--accent-border)}',
    '.nx-fila li.is-on{border-color:var(--accent);background:var(--accent-lo);color:var(--text)}',
    '.nx-fila b{font-weight:500;color:var(--text)}',
    '.nx-fila .btn{margin-top:.5rem}',
    '.nx-st{display:inline-block;margin-top:.35rem;font-size:.56rem;letter-spacing:.14em;text-transform:uppercase;padding:.15rem .45rem;border-radius:2px;border:1px solid var(--accent-border-soft);color:var(--text-mute)}',
    '.nx-st.rev{border-color:var(--accent);color:var(--accent)}',
    '.nx-st.pronta{border-color:var(--amber);color:var(--amber)}',
    '.nx-st.pub{border-color:var(--green);color:var(--green)}',
    '.nx-info{margin-top:1rem;font-size:.76rem;line-height:1.65;color:var(--text-mute)}',
    '.nx-info b{font-weight:400;color:var(--text-dim)}',
    '.nx-topo{display:flex;align-items:baseline;gap:.8rem;flex-wrap:wrap;margin-bottom:.9rem}',
    '.nx-topo h3{margin:0}',
    '.nx-topo .nx-st{margin-top:0}',
    '.nx-topo a{margin-left:auto;font-size:.74rem;color:var(--accent);text-decoration:none;border-bottom:1px solid var(--accent-border-soft)}',
    '.nx-topo a:hover{border-color:var(--accent)}',
    '.nx-gravado{font-family:var(--mono);font-size:.64rem;letter-spacing:.04em;color:var(--text-mute)}',
    '.nx-gravado.erro{color:#c77272}',
    '.nx-no-ar{margin-bottom:1rem;padding:.6rem .8rem;border:1px solid var(--green);border-radius:var(--radius);font-size:.78rem;line-height:1.55;color:var(--text-dim)}',
    '.nx-lista{display:flex;flex-direction:column;gap:.35rem;margin-bottom:1rem}',
    '.nx-item{display:flex;align-items:center;gap:.6rem;padding:.45rem .6rem;border:1px solid var(--accent-border-soft);border-radius:var(--radius);font-size:.8rem;color:var(--text-dim)}',
    '.nx-item.is-on{border-color:var(--accent);color:var(--text)}',
    '.nx-item.fora{opacity:.45}',
    '.nx-item.fora .nx-item-t{text-decoration:line-through}',
    '.nx-item-t{flex:1;min-width:0;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:none;border:0;padding:0;text-align:left;color:inherit;font:inherit}',
    '.nx-item-t:hover{color:var(--accent)}',
    '.nx-item-acao{flex:none;padding:.22rem .5rem;border:1px solid var(--accent-border-soft);border-radius:2px;background:transparent;color:var(--text-mute);font-family:var(--sans);font-weight:300;font-size:.66rem;cursor:pointer}',
    '.nx-item-acao:hover{border-color:var(--accent);color:var(--accent)}',
    '.nx .seg{margin-bottom:.9rem;flex-wrap:wrap}',
    '.nx .field{margin-bottom:.9rem}',
    '.nx .field textarea{min-height:110px;resize:vertical;line-height:1.6}',
    '.nx-linha{display:grid;grid-template-columns:minmax(0,1fr) 180px;gap:.8rem}',
    '.nx-ajuda{display:block;font-size:.72rem;line-height:1.5;color:var(--text-mute);margin-top:.35rem}',
    '.nx-provas{display:flex;flex-wrap:wrap;gap:.3rem}',
    '.nx-prova{display:inline-block;padding:.2rem .5rem;border:1px solid var(--accent-border-soft);border-radius:2px;background:var(--accent-xlo);font-family:var(--mono);font-size:.66rem;color:var(--text-dim)}',
    '.nx-prova-x{margin-left:.35rem;padding:0 .2rem;border:0;background:transparent;color:var(--text-mute);font-size:.8rem;line-height:1;cursor:pointer}',
    '.nx-prova-x:hover{color:#c77272}',
    '.nx-busca-item{display:flex;gap:.4rem;align-items:center;margin-top:.55rem}',
    '.nx-busca-item input{flex:1;min-width:0}',
    '.nx-achados{list-style:none;margin:.5rem 0 0;padding:0;display:flex;flex-direction:column;gap:.4rem;max-height:320px;overflow:auto}',
    '.nx-achados li{padding:.45rem .6rem;border:1px solid var(--accent-border-soft);border-radius:var(--radius);font-size:.76rem;line-height:1.5;color:var(--text-dim)}',
    '.nx-achados .nx-achado-ref{font-family:var(--mono);font-size:.64rem;color:var(--accent)}',
    '.nx-achados .nx-item-acao{margin-left:.3rem}',
    '.nx-mats{display:flex;flex-wrap:wrap;gap:.1rem .6rem}',
    // o rótulo do campo do painel (.field label) é bloco em maiúsculas: as caixas de marcar e o botão de subir foto voltam ao normal
    '.nx .field label.check{display:inline-flex;margin:0;font-size:.85rem;letter-spacing:normal;text-transform:none;color:var(--text)}',
    '.nx .field label.btn{display:inline-flex;margin:0}',
    '.nx-img{display:flex;gap:.9rem;align-items:center;flex-wrap:wrap;margin-bottom:.7rem}',
    '.nx-img-foto{width:150px;height:98px;flex:none;border-radius:var(--radius);border:1px solid var(--accent-border-soft);background:var(--bg-elev);overflow:hidden;display:grid;place-items:center;font-size:.7rem;color:var(--text-mute)}',
    '.nx-img-foto img{width:100%;height:100%;object-fit:cover;display:block}',
    '.nx-img-acoes{display:flex;flex-direction:column;gap:.45rem;min-width:0;flex:1 1 220px}',
    '.nx-img-acoes select{width:100%}',
    '.nx-vistas{margin-bottom:1rem}',
    '.nx-gab{flex:none;width:22px;height:22px;display:grid;place-items:center;border-radius:2px;font-family:var(--mono);font-size:.66rem;border:1px solid var(--accent-border-soft)}',
    '.nx-gab.c{color:var(--green);border-color:var(--green)}',
    '.nx-gab.e{color:#c77272;border-color:rgba(199,114,114,.5)}',
    '.nx-alerta{flex:none;width:18px;height:18px;display:grid;place-items:center;border-radius:50%;background:#c77272;color:var(--bg);font-size:.7rem;font-weight:500}',
    '.nx-ajuda.nx-erro{color:#c77272}',
    '.nx-col{margin-top:1.2rem;padding:1rem 1rem .2rem;border:1px solid var(--accent-border);border-radius:var(--radius-lg);background:var(--accent-xlo)}',
    '.nx-col-topo{display:flex;align-items:center;justify-content:space-between;gap:.8rem;flex-wrap:wrap;margin-bottom:.4rem}',
    '.nx-col-topo h3{margin:0}',
    '.nx-barra{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;justify-content:space-between;margin-top:1.1rem;padding-top:1rem;border-top:1px solid var(--accent-border-soft)}',
    '.nx-barra-l{display:flex;gap:.45rem;flex-wrap:wrap}',
    '.nx-nota{margin-top:.8rem;font-size:.74rem;line-height:1.55;color:var(--text-mute)}',
    '.nx-vazio{text-align:center;padding:2.4rem 1.5rem;border:1px dashed var(--accent-border-soft);border-radius:var(--radius-lg);color:var(--text-dim);font-size:.88rem;line-height:1.7}',
    '.nx-erro{color:#c77272;font-size:.8rem;line-height:1.5;margin-top:.5rem}',
    // verbetes desta notícia (pacote 4): os rascunhos da IA, com aprovar e descartar
    '.nx-vbs{display:flex;flex-direction:column;gap:.4rem}',
    '.nx-vb{padding:.55rem .7rem;border:1px solid var(--accent-border-soft);border-radius:var(--radius)}',
    '.nx-vb.fora{opacity:.5}',
    '.nx-vb-cab{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap}',
    '.nx-vb-cab b{font-weight:400;font-size:.86rem;color:var(--text)}',
    '.nx-vb-st{font-size:.56rem;letter-spacing:.14em;text-transform:uppercase;padding:.12rem .4rem;border-radius:2px;border:1px solid var(--accent-border-soft);color:var(--text-mute)}',
    '.nx-vb-st.rascunho,.nx-vb-st.sugerida{border-color:var(--accent);color:var(--accent)}',
    '.nx-vb-st.aprovada{border-color:var(--green);color:var(--green)}',
    '.nx-vb-acoes{margin-left:auto;display:flex;gap:.35rem;flex-wrap:wrap}',
    '.nx-vb-def{margin:.4rem 0 0 !important;font-size:.78rem;line-height:1.6;color:var(--text-dim)}',
    '.nx-vb-vazio{padding:.6rem .7rem;border:1px dashed var(--accent-border-soft);border-radius:var(--radius);font-size:.8rem;color:var(--text-mute)}',
    // fontes e receita da IA (SQL 195)
    '.nx-paginas{margin-bottom:1.1rem}',
    // fonte desligada: o nome e o endereço ficam apagados; os botões continuam com cara de clicáveis
    '.nx-item.desl .nx-item-t,.nx-item.desl .nx-item-end{opacity:.45}',
    '.nx-item-end{flex:0 1 40%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--mono);font-size:.64rem;color:var(--text-mute)}',
    '.nx-papeis{display:flex;flex-wrap:wrap;gap:.1rem .9rem}',
    '.nx-papeis .nx-ajuda{display:inline;margin:0}',
    '.nx-lado-cx + .nx-lado-cx{margin-top:1rem}',
    '.nx-lado-cx .nx-info:first-of-type{margin-top:0}',
    '#nxModal .modal{max-width:620px;width:100%}',
    // geração automática (pacote 8, SQL 196)
    '.nx-ger{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.5rem}',
    '.nx-ger li{padding:.6rem .7rem;border:1px solid var(--accent-border-soft);border-radius:var(--radius);font-size:.78rem;line-height:1.55;color:var(--text-dim)}',
    '.nx-ger li b{font-weight:500;color:var(--text)}',
    '.nx-ger-acoes{display:flex;gap:.35rem;flex-wrap:wrap;margin-top:.45rem}',
    '.nx-ger-ativ{display:block;font-family:var(--mono);font-size:.64rem;line-height:1.5;color:var(--text-mute);margin-top:.2rem}',
    '.nx-ger-ativ.erro{color:#c77272}',
    '#nxModal .modal.nx-modal-largo{max-width:960px}',
    // Buscar outra notícia (07/12): a lista dos fatos que a edição não usou
    '.nx-bx{max-height:52vh;overflow:auto;margin:.4rem 0 .8rem}',
    '.nx-bx .nx-st{margin:0 0 0 .4rem;vertical-align:1px}',
    '.nx-bx-res{display:block;margin-top:.3rem}',
    '.nx-bx-conf{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;margin-top:.5rem;padding:.55rem .7rem;border:1px solid var(--accent-border);border-radius:var(--radius);background:var(--accent-lo);color:var(--text)}',
    '.nx-bx-conf span{flex:1;min-width:220px}',
    '.nx-desf{display:inline-flex;gap:.35rem}',
    '.nx-desf:empty{display:none}',
    '.nx-desf-foto{margin-top:.6rem}',
    '.nx-ger-ativ a{color:var(--accent)}',
    '.nx-trad{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;margin:.6rem 0 .9rem;font-size:.74rem;line-height:1.5;color:var(--text-mute)}',
    '.nx-trad.aviso{padding:.5rem .7rem;border:1px solid var(--accent-border);border-radius:var(--radius);color:var(--text-dim)}',
    '.nx-trad.erro{padding:.5rem .7rem;border:1px solid #c77272;border-radius:var(--radius);color:#c77272}',
    '.nx-trad.geral{margin:0 0 .9rem}',
    '.nx-trad:empty{display:none}',
    '.nx textarea[readonly],.nx input[readonly]{opacity:.55}',
    '.nx-conta.passou{color:#c77272}',
    '.nx-res-h{margin:1.3rem 0 .5rem;font-size:.62rem;letter-spacing:.22em;text-transform:uppercase;color:var(--accent)}',
    '.nx-res-h:first-child{margin-top:0}',
    '.nx-res-not{padding:.9rem 0;border-top:1px solid var(--accent-border-soft);overflow:hidden}',
    '.nx-res-not h4{margin:.25rem 0 .35rem;font-weight:400;font-size:1.02rem;line-height:1.35;color:var(--text)}',
    '.nx-res-lugar{font-family:var(--mono);font-size:.64rem;letter-spacing:.08em;color:var(--accent)}',
    '.nx-res-not p{font-size:.84rem;line-height:1.6;color:var(--text-dim);margin:.25rem 0 !important}',
    '.nx-res-not p b{font-weight:400;color:var(--text)}',
    '.nx-res-foto{float:right;width:150px;height:100px;object-fit:cover;margin:0 0 .4rem .9rem;border-radius:var(--radius);border:1px solid var(--accent-border-soft)}',
    '.nx-res-meta{font-size:.72rem;line-height:1.55;color:var(--text-mute)}',
    '.nx-res-tab{width:100%;border-collapse:collapse;font-size:.76rem}',
    '.nx-res-tab td,.nx-res-tab th{padding:.35rem .45rem;border-bottom:1px solid var(--accent-border-soft);text-align:left;vertical-align:top;color:var(--text-dim)}',
    '.nx-res-tab th{font-weight:400;color:var(--text-mute);font-size:.62rem;letter-spacing:.1em;text-transform:uppercase}',
    '.nx-res-av{margin:0;padding-left:1.1rem;font-size:.8rem;line-height:1.6;color:var(--text-dim)}',
    '@media (max-width:640px){.nx-res-foto{float:none;width:100%;height:160px;margin:0 0 .5rem}}',
    '#nxModal .modal-body{padding:1.3rem 1.6rem}',
    '#nxModal .nx-modal-txt{font-size:.88rem;line-height:1.65;color:var(--text-dim);margin:0 0 .6rem}',
    '#nxModal .field textarea{min-height:200px}',
    '@media (max-width:900px){.nx-grade{grid-template-columns:minmax(0,1fr)}}',
    '@media (max-width:560px){.nx-linha{grid-template-columns:minmax(0,1fr)}}'
  ].join('\n');

  var LANGS = ['pt', 'en', 'es', 'fr'];
  var NOME_L = { pt: 'Português', en: 'English', es: 'Español', fr: 'Français' };
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var CHECK_SVG = '<span class="check-box"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></span>';
  var FOTO_LIMITE = 5 * 1024 * 1024, FOTO_LADO = 1800, BUCKET = 'general-images';

  var S = { el: null, super: false, edicoes: [], numero: null, ed: null, noticias: [], sel: null, lang: 'pt',
            caiu: {}, gab: {}, itBusca: {}, mats: [], carregando: false, erro: '', timers: {}, gravado: '', gravadoErro: false, subindo: false,
            vista: 'noticias', treine: null, trSel: null, trTimers: {}, trApagar: null,
            acesso: null, vbs: null, cards: null, fcSel: null, fcTimers: {}, fcApagar: null,
            audio: null, audioNum: null, audioMsg: '', gerando: false,
            ger: undefined, gerTimer: null, gerCancelar: null, gerPedindo: false,
            pagina: 'edicoes', fontes: undefined, ftErro: '', ftSel: null, ftTimers: {}, ftApagar: null, ftNova: null, ftCriando: false, receita: null,
            fotos: null, fotoInfo: {}, vbVivos: {}, bx: null,
            trad: {}, lig: {}, vbp: {}, desf: [], refaz: [], semIdioma: false };

  function sb(){ return window._sb; }
  function cont(){ return sb().schema('conteudo'); }
  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function toast(m, t){ try{ if(window.ueToast) window.ueToast(m, t || 'success'); }catch(_){ } }
  function diaHora(iso){ var d = new Date(iso); return isNaN(d.getTime()) ? '' : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' às'); }
  // o período da edição: "16 a 30 de novembro de 2026", "30 de novembro a 6 de dezembro de 2026"
  function periodo(ini, fim){
    var a = String(ini).slice(0, 10).split('-').map(Number), b = String(fim || ini).slice(0, 10).split('-').map(Number);
    var dia = function(d){ return d === 1 ? '1º' : String(d); };
    if(a[0] === b[0] && a[1] === b[1]) return dia(a[2]) + ' a ' + dia(b[2]) + ' de ' + MESES[b[1] - 1] + ' de ' + b[0];
    return dia(a[2]) + ' de ' + MESES[a[1] - 1] + (a[0] !== b[0] ? ' de ' + a[0] : '') + ' a ' + dia(b[2]) + ' de ' + MESES[b[1] - 1] + ' de ' + b[0];
  }
  // a hora de agendar: a segunda da edição (data_edicao) às 5h30 de Brasília; se já passou, a próxima segunda, 5h30
  function horaDeAgendar(){
    var d = String((S.ed && S.ed.data_edicao) || '').slice(0, 10);
    var q = d ? new Date(d + 'T05:30:00-03:00') : null;
    if(!q || isNaN(q.getTime()) || q.getTime() <= Date.now() + 60000){
      var sp = new Date(Date.now() - 3 * 3600000), dias = (8 - sp.getUTCDay()) % 7 || 7;
      q = new Date(Date.UTC(sp.getUTCFullYear(), sp.getUTCMonth(), sp.getUTCDate() + dias, 8, 30));   // 5h30 de Brasília = 8h30 UTC
    }
    return q;
  }
  function rotuloHora(iso){
    var d = new Date(iso); if(isNaN(d.getTime())) return '';
    var p = {};
    new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: '2-digit', month: '2-digit', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).forEach(function(x){ p[x.type] = x.value; });
    return p.weekday + ', ' + p.day + '/' + p.month + ', às ' + Number(p.hour) + 'h' + p.minute;
  }

  function hojeISO(){ var d = new Date(), z = function(n){ return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
  function noticiaSel(){ return S.noticias.filter(function(n){ return n.id === S.sel; })[0] || null; }
  function txt(n, l){ return (n.textos && n.textos[l]) || {}; }
  function tituloPt(n){ return String(txt(n, 'pt').titulo || '').trim() || '(sem título)'; }
  function nomeArquivo(u){ return decodeURIComponent(String(u || '').split('?')[0].split('/').pop() || ''); }
  function estiloUma(){ if(document.getElementById('nxCss')) return; var st = document.createElement('style'); st.id = 'nxCss'; st.textContent = CSS; document.head.appendChild(st); }

  // A semana seguinte à última edição: começa no dia em que ela terminou e fecha no domingo seguinte, às 18h
  // (o mesmo cálculo do news-gerar v4).
  function proximaSemana(){
    var ult = S.edicoes[0];
    if(!ult) return null;
    var ini = String(ult.periodo_fim).slice(0, 10), d = new Date(ini + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + ((7 - d.getUTCDay()) % 7 || 7));
    return { numero: ult.numero + 1, ini: ini, fim: d.toISOString().slice(0, 10) };
  }

  // ── leitura ──
  async function carregarEdicoes(){
    var r = await cont().from('news_edicoes').select('*').order('numero', { ascending: false });
    if(r.error) throw r.error;
    S.edicoes = r.data || [];
  }
  async function carregarEdicao(numero){
    var edAntes = S.ed ? S.ed.id : null, notAntes = S.noticias;
    S.ed = S.edicoes.filter(function(e){ return e.numero === numero; })[0] || null;
    S.numero = S.ed ? S.ed.numero : null;
    if(!S.ed || S.ed.id !== edAntes){ S.desf = []; S.refaz = []; }
    S.noticias = []; S.caiu = {}; S.gab = {}; S.treine = null;
    if(!S.ed) return;
    var rs = await Promise.all([
      cont().from('news_noticias').select('*').eq('edicao_id', S.ed.id).order('ordem').order('id'),
      sb().schema('aluno').rpc('news_edicao', { p_numero: numero }),
      cont().from('news_noticias').select('subject_ids'),
      cont().from('news_treine').select('*').eq('edicao_id', S.ed.id).order('ordem').order('id'),
      cont().from('news_flashcards').select('*').eq('edicao_id', S.ed.id).order('ordem').order('id')
    ]);
    if(rs[0].error) throw rs[0].error;
    S.treine = rs[3] && !rs[3].error ? (rs[3].data || []) : null;   // null = falta o SQL 189
    if(S.treine && !S.treine.some(function(x){ return x.id === S.trSel; })) S.trSel = S.treine.length ? S.treine[0].id : null;
    S.cards = rs[4] && !rs[4].error ? (rs[4].data || []) : null;   // null = falta o SQL 190
    if(S.cards && !S.cards.some(function(x){ return x.id === S.fcSel; })) S.fcSel = S.cards.length ? S.cards[0].id : null;
    S.noticias = rs[0].data || [];
    // a notícia que mudou no servidor (o Reescrever, outra pessoa da equipe) perde o desfazer: o retrato guardado é de outro texto
    var mudou = {};
    S.noticias.forEach(function(x){ var a = notAntes.filter(function(y){ return y.id === x.id; })[0]; if(a && JSON.stringify(a.textos) !== JSON.stringify(x.textos)) mudou[x.id] = true; });
    var fica = function(x){ return x.ordem || (!mudou[x.nid] && S.noticias.some(function(y){ return y.id === x.nid; })); };
    S.desf = S.desf.filter(fica); S.refaz = S.refaz.filter(fica);
    if(!S.noticias.some(function(n){ return n.id === S.sel; })) S.sel = S.noticias.length ? S.noticias[0].id : null;
    S.vbs = await carregarVerbetes();
    S.fotos = await fotosDaEdicao();
    // o "Já caiu na prova" como o aluno vê (as notícias tiradas não vêm)
    var ed = (rs[1] && rs[1].data) || {};
    (ed.noticias || []).forEach(function(n){ if(n && n.caiu) S.caiu[n.id] = n.caiu; });
    // as matérias que a News usa (as etiquetas do filtro da edição)
    var ids = {};
    ((rs[2] && rs[2].data) || []).forEach(function(n){ (n.subject_ids || []).forEach(function(i){ ids[i] = true; }); });
    var lista = Object.keys(ids).map(Number);
    if(lista.length){
      var m = await cont().from('subjects').select('id,subject,sigla').in('id', lista);
      S.mats = ((m && m.data) || []).map(function(s){ return { id: s.id, sigla: s.sigla, nome: String(s.subject || '').replace(/\s+\d+(\.\d+)*$/, '') }; })
        .sort(function(a, b){ return a.nome.localeCompare(b.nome, 'pt'); });
    } else S.mats = [];
    // o gabarito dos itens mostrados (só a equipe; se a leitura não for permitida, os itens aparecem sem ele)
    await carregarGab();
  }
  async function carregarGab(){
    var itens = [];
    S.noticias.forEach(function(n){ (n.itens_caiu || []).forEach(function(i){ if(S.gab[i] === undefined) itens.push(i); }); });
    if(!itens.length) return;
    try{
      var g = await sb().schema('questoes').from('tf_items').select('id,key').in('id', itens);
      ((g && g.data) || []).forEach(function(x){ S.gab[x.id] = x.key; });
    }catch(_){ }
  }
  // Os rascunhos de verbete das notícias da edição (a fila conteudo.verbete_sugestoes do painel de verbetes).
  // null = a coluna "noticias" ainda não existe (antes do SQL 190): o bloco não aparece.
  async function carregarVerbetes(){
    var ids = S.noticias.map(function(n){ return n.id; });
    if(!ids.length) return [];
    try{
      var r = await cont().from('verbete_sugestoes').select('id,termo,tipo,status,rascunho,formas,subject_id,verbete_id,noticias').overlaps('noticias', ids).order('termo');
      if(r.error) return null;
      // o aprovado mostra o verbete como está na plataforma (com as correções feitas depois), não o rascunho da IA
      S.vbVivos = {};
      var vids = (r.data || []).filter(function(v){ return v.status === 'aprovada' && v.verbete_id; }).map(function(v){ return v.verbete_id; });
      if(vids.length){
        var q = await cont().from('verbetes').select('id,definition').in('id', vids);
        ((q && q.data) || []).forEach(function(x){ S.vbVivos[String(x.id)] = x.definition; });
      }
      return r.data || [];
    }catch(_){ return null; }
  }
  function textoPuro(h){ var d = document.createElement('div'); d.innerHTML = String(h || ''); return String(d.textContent || '').replace(/\s+/g, ' ').trim(); }
  // a legenda e a licença de cada foto: trocou a foto, vêm as dela (antes ficava o crédito da foto anterior)
  function guardaFoto(im){ if(im && im.url && (im.legenda || im.licenca)) S.fotoInfo[im.url] = JSON.parse(JSON.stringify(im)); }
  // As fotos da edição para o seletor: as que estão em uso, as que a geração trouxe e as da pasta da edição
  // (antes eram só as em uso: a foto trocada sumia da lista)
  async function fotosDaEdicao(){
    var urls = [], poe = function(u){ if(u && urls.indexOf(u) < 0) urls.push(u); };
    S.noticias.forEach(function(x){ poe(x.imagem && x.imagem.url); guardaFoto(x.imagem); });
    try{
      var g = await cont().from('news_geracoes').select('noticias:resultado->noticias').eq('edicao_id', S.ed.id).eq('status', 'pronta');
      ((g && g.data) || []).forEach(function(r){ (r.noticias || []).forEach(function(n){ poe(n && n.imagem && n.imagem.url); if(n && n.imagem && !S.fotoInfo[n.imagem.url]) guardaFoto(n.imagem); }); });
    }catch(_){ }
    try{
      var pasta = 'news/' + S.ed.numero, l = await sb().storage.from(BUCKET).list(pasta, { limit: 500, sortBy: { column: 'name', order: 'asc' } });
      ((l && l.data) || []).forEach(function(f){ if(f && f.id && f.name) poe(sb().storage.from(BUCKET).getPublicUrl(pasta + '/' + f.name).data.publicUrl); });
    }catch(_){ }
    return urls;
  }
  // aprovar cria o verbete da plataforma: fica com quem edita verbetes (o superadmin ou o pedagógico)
  function podeAprovar(){
    var a = S.acesso || {};
    return !!(S.super || (Array.isArray(a.areas) && a.areas.indexOf('pedagogico') >= 0)) && typeof window.vbAbrirComRascunho === 'function';
  }
  function vbHtml(n){
    if(!S.vbs) return '';
    var lista = S.vbs.filter(function(v){ return (v.noticias || []).map(Number).indexOf(Number(n.id)) >= 0; });
    var pode = podeAprovar(), rot = { sugerida: 'sugerido', rascunho: 'rascunho', aprovada: 'aprovado', descartada: 'descartado' };
    var h = '<div class="field" id="nxVbs"><label>Verbetes desta notícia · rascunhos da IA</label>';
    if(!lista.length) h += '<div class="nx-vb-vazio">Nenhum termo proposto nesta notícia.</div>';
    else h += '<div class="nx-vbs">' + lista.map(function(v){
      var vivo = v.status === 'aprovada' && v.verbete_id && S.vbVivos[String(v.verbete_id)] != null;
      var def = vivo ? textoPuro(S.vbVivos[String(v.verbete_id)]) : String((v.rascunho && v.rascunho.definicao) || '').trim(), acoes = '';
      if(v.status === 'aprovada') acoes = v.verbete_id && pode && typeof window.openVerbeteModal === 'function' ? '<button type="button" class="nx-item-acao" data-nx-vb-abrir="' + esc(v.verbete_id) + '">Abrir o verbete</button>' : '';
      else if(v.status === 'descartada') acoes = '<button type="button" class="nx-item-acao" data-nx-vb-volta="' + esc(v.id) + '">Desfazer</button>';
      else acoes = (pode && v.rascunho ? '<button type="button" class="nx-item-acao" data-nx-vb-aprovar="' + esc(v.id) + '">Revisar e aprovar</button>' : '')
        + '<button type="button" class="nx-item-acao" data-nx-vb-descartar="' + esc(v.id) + '">Descartar</button>';
      return '<div class="nx-vb' + (v.status === 'descartada' ? ' fora' : '') + '"><div class="nx-vb-cab"><b>' + esc(v.termo) + '</b><span class="nx-vb-st ' + esc(v.status) + '">' + esc((v.tipo ? v.tipo + ' · ' : '') + (rot[v.status] || v.status)) + '</span>'
        + '<span class="nx-vb-acoes">' + acoes + '</span></div>' + (def && v.status !== 'descartada' ? '<p class="nx-vb-def">' + esc(def) + '</p>' : '') + '</div>';
    }).join('') + '</div>';
    var b = S.vbp[n.id] || {};
    h += b.passo ? '<span class="nx-ajuda" role="status">' + esc(b.passo) + '</span>'
      : '<span class="nx-ger-acoes"><button type="button" class="nx-item-acao" data-nx-vb-procurar>' + (lista.length ? 'Procurar mais verbetes' : 'Procurar verbetes nesta notícia') + '</button></span>'
        + (b.erro ? '<span class="nx-ajuda nx-erro">' + esc(b.erro) + '</span>' : '') + (b.info ? '<span class="nx-ajuda">' + esc(b.info) + '</span>' : '');
    return h + '<span class="nx-ajuda">A IA lê o texto em português, acha até 5 nomes que ainda não são verbete e escreve os rascunhos, em menos de um minuto cada. Aprovado, o verbete vale para a plataforma inteira: o nome passa a ser marcado na News e nas unidades. Descartado, sai da fila e não volta a ser sugerido.'
      + (pode ? ' "Revisar e aprovar" abre o formulário do verbete já preenchido; salvar aprova.' : ' Quem aprova é quem edita verbetes (o superadmin ou o pedagógico); daqui você pode descartar.') + '</span></div>';
  }
  function pintarVbs(){ var b = document.getElementById('nxVbs'), n = noticiaSel(); if(b && n) b.outerHTML = vbHtml(n); }
  // a notícia escrita à mão (ou mudada) pede os verbetes dela: os nomes e, depois, um rascunho por pedido
  async function procurarVerbetes(n){
    var b = S.vbp[n.id] || (S.vbp[n.id] = {});
    if(b.passo) return;
    var pt = txt(n, 'pt');
    b.erro = ''; b.info = '';
    if(nPal(pt.texto) < 30){ b.erro = 'Escreva antes o texto em português (pelo menos umas 30 palavras).'; pintarVbs(); return; }
    b.passo = 'Procurando os nomes que merecem verbete…'; pintarVbs();
    try{
      var d = await chamarGerador({ acao: 'verbetes_nomes', noticia_id: n.id, titulo: pt.titulo, texto: pt.texto });
      var c = d.candidatos || [], feitos = 0, falhas = [];
      var diz = function(){ b.passo = 'Escrevendo ' + (c.length === 1 ? 'o rascunho' : 'os rascunhos') + ' (' + feitos + ' de ' + c.length + '): ' + c.map(function(x){ return x.termo; }).join(', ') + '…'; pintarVbs(); };
      if(c.length){
        diz();
        await Promise.all(c.map(function(x){
          return chamarGerador(Object.assign({ acao: 'verbetes_escrever', noticia_id: n.id }, x)).catch(function(){ falhas.push(x.termo); }).then(function(){ feitos++; diz(); });
        }));
      }
      var ok = c.length - falhas.length;
      if(falhas.length) b.erro = 'Não veio o rascunho de ' + falhas.join(', ') + '. Tente de novo.';
      else if(!c.length) b.info = d.ligados ? 'Os nomes do texto já tinham rascunho na fila: estão na lista acima.' : 'Nenhum nome novo: os que o texto traz já são verbete ou já passaram pela fila.';
      if(ok) toast(ok === 1 ? 'Um rascunho de verbete pronto para revisar.' : ok + ' rascunhos de verbete prontos para revisar.');
    }catch(e){ b.erro = 'Não deu para procurar os verbetes: ' + ((e && e.message) || e); }
    b.passo = '';
    S.vbs = await carregarVerbetes();
    pintarVbs();
  }
  async function vbStatus(id, status){
    var v = (S.vbs || []).filter(function(x){ return String(x.id) === String(id); })[0]; if(!v) return;
    var r = await cont().from('verbete_sugestoes').update({ status: status, atualizado_em: new Date().toISOString() }).eq('id', id).select('id');
    if(r.error || !(r.data || []).length){ toast('Não consegui mudar agora. ' + ((r.error && r.error.message) || 'Sem permissão.'), 'error'); return; }
    v.status = status; pintar();
    toast(status === 'descartada' ? '"' + v.termo + '" saiu da fila.' : '"' + v.termo + '" voltou para a fila.');
  }
  // aprovar: o formulário do verbete da plataforma, preenchido com o rascunho; quando ele fecha, a lista se atualiza
  function vbAprovar(id){
    var v = (S.vbs || []).filter(function(x){ return String(x.id) === String(id); })[0];
    if(!v || typeof window.vbAbrirComRascunho !== 'function') return;
    window.vbAbrirComRascunho(v);
    vbAoFechar();
  }
  // quando o formulário do verbete fecha, a lista se atualiza (aprovado ou corrigido)
  function vbAoFechar(){
    var m = document.getElementById('verbeteModal'); if(!m) return;
    var obs = new MutationObserver(function(){
      if(m.classList.contains('active')) return;
      obs.disconnect();
      // a fila marca "aprovada" depois que o verbete foi gravado no servidor
      setTimeout(async function(){ S.vbs = await carregarVerbetes(); pintar(); }, 1500);
    });
    obs.observe(m, { attributes: true, attributeFilter: ['class'] });
  }
  async function carregar(numero){
    S.carregando = true; S.erro = '';
    pintar();
    try{
      var ac = await sb().rpc('meu_acesso_admin');
      S.super = !!(ac && ac.data && ac.data.superadmin);
      S.acesso = (ac && ac.data) || null;
      await carregarEdicoes();
      var alvo = numero != null ? numero : (S.numero != null ? S.numero : (S.edicoes[0] ? S.edicoes[0].numero : null));
      await carregarEdicao(alvo);
      await carregarGeracoes();
    }catch(e){ S.erro = (e && e.message) || String(e); }
    S.carregando = false;
    pintar();
  }

  // ── desenho ──
  function filaHtml(){
    var h = '';
    var px = proximaSemana();
    if(px){
      var terminou = px.fim <= hojeISO(), diaPub = diaSeguinteISO(px.fim);
      h += '<li><b>Nº ' + px.numero + '</b> · ' + esc(periodo(px.ini, px.fim)) + '<br>A IA monta o rascunho sozinha no domingo, ' + dataCurta(px.fim) + ', às 18h, com os fatos da semana. A equipe revisa, o superadmin agenda e a edição sai na segunda, ' + dataCurta(diaPub) + ', às 5h30.'
        + '<br><span class="nx-st">Próxima</span><br><span class="nx-ger-acoes">'
        + (S.super && terminou ? '<button type="button" class="btn btn-sm" data-ger-agora>Gerar agora</button>' : '')
        + '<button type="button" class="btn btn-ghost btn-sm" data-nx-nova-edicao>Começar à mão</button></span></li>';
    }
    S.edicoes.forEach(function(e){
      // agendada: sai sozinha na hora marcada (SQL 197); se a hora passou e ela não saiu, o robô não conseguiu publicar
      var ag = e.status !== 'publicada' && e.publicar_em, atras = ag && new Date(e.publicar_em).getTime() < Date.now() - 120000;
      var st = e.status === 'publicada' ? ['pub', 'Publicada'] : atras ? ['rev', 'Não saiu na hora marcada'] : ag ? ['pronta', 'Agendada: ' + rotuloHora(e.publicar_em)] : e.status === 'revisao' ? ['pronta', 'Pronta para publicar'] : ['rev', 'Em revisão'];
      var linha = e.status === 'publicada' ? 'Publicada em ' + diaHora(e.publicada_em) : 'Rascunho criado em ' + diaHora(e.criado_em);
      h += '<li data-nx-ed="' + e.numero + '" class="' + (e.numero === S.numero ? 'is-on' : '') + '"><b>Nº ' + e.numero + '</b> · ' + esc(periodo(e.periodo_ini, e.periodo_fim)) + '<br>' + esc(linha)
        + '<br><span class="nx-st ' + st[0] + '">' + st[1] + '</span></li>';
    });
    return '<ul class="nx-fila">' + h + '</ul>';
  }

  function ladoHtml(){
    return '<aside>'
      + '<div class="nx-papel"><b>Nível de admin: News da Falcon.</b> Quem tem esse nível vê só esta área: as edições, o texto em cada idioma, as imagens, as recomendações e as colunas. Não vê alunos, vendas nem o resto do painel. O superadmin também entra aqui, revisa e publica.</div>'
      + '<div class="nx-cx"><h3>Fila de edições</h3>' + filaHtml()
      + '<div class="nx-info"><b>Como o rascunho nasce:</b> a IA segue a receita (aba Fontes e receita da IA), busca os fatos da semana só nas fontes ligadas, confere cada fato na página oficial e numa segunda fonte (o que diverge cai; sem segunda fonte, a notícia vem marcada "só fonte oficial"), escreve nos quatro idiomas sabendo o que já saiu nas edições anteriores, monta o "Já caiu na prova" com o banco (tópicos do edital, itens de prova e frases das unidades), propõe os verbetes e escreve o Treine guardando, em cada item, o trecho da edição que o responde.</div></div>'
      + gerHtml()
      + '</aside>';
  }

  // Os itens do "Já caiu" são editáveis (pedido da equipe, 21/12): o × tira, a busca põe (até ITENS_MAX). Desfaz como o resto.
  var ITENS_MAX = 12;
  function caiuHtml(n){
    var k = S.caiu[n.id];
    if(n.fora) return '<p class="nx-ajuda">A notícia está fora da edição.</p>';
    var lista = (k && k.itens) || [];
    var chips = lista.map(function(i){
      var g = S.gab[i.id];
      return '<span class="nx-prova" title="' + esc(i.texto || '') + '">CACD ' + esc(i.ano) + ' · q. ' + esc(i.questao) + ', item ' + esc(i.item) + (g === true ? ' · Certo' : g === false ? ' · Errado' : '')
        + '<button type="button" class="nx-prova-x" data-nx-item-tirar="' + esc(i.id) + '" title="Tirar este item da notícia" aria-label="Tirar este item">×</button></span>';
    }).join('');
    var b = S.itBusca[n.id] || {};
    var achados = (b.res || []).map(function(x){
      var ja = (n.itens_caiu || []).map(Number).indexOf(Number(x.id)) >= 0;
      return '<li><span class="nx-achado-ref">CACD ' + esc(x.ano) + ' · q. ' + esc(x.questao) + ', item ' + esc(x.item) + (x.key === true ? ' · Certo' : x.key === false ? ' · Errado' : '') + '</span> '
        + esc(String(x.texto || '').slice(0, 260)) + (String(x.texto || '').length > 260 ? '…' : '')
        + (ja ? ' <em>(já está)</em>' : ' <button type="button" class="nx-item-acao" data-nx-item-por="' + esc(x.id) + '">Pôr na notícia</button>') + '</li>';
    }).join('');
    return (lista.length ? '<div class="nx-provas">' + chips + '</div>' : '<p class="nx-ajuda">Nenhum item de prova escolhido para esta notícia.</p>')
      + '<span class="nx-ajuda">' + (lista.length ? lista.length + (lista.length === 1 ? ' item' : ' itens') + ', de ' + Number((k && k.anos) || 0) + (Number((k && k.anos) || 0) === 1 ? ' prova' : ' provas') + ', é o que o aluno vê. ' : '')
      + 'O × tira o item; para pôr outro, procure pelas palavras do item (até ' + ITENS_MAX + ').</span>'
      + '<div class="nx-busca-item"><input type="search" data-nx-item-q placeholder="Procurar item de prova: palavras do texto, como UNIFIL Líbano" value="' + esc(b.q || '') + '">'
      + '<button type="button" class="nx-item-acao" data-nx-item-buscar>' + (b.andando ? 'Procurando…' : 'Procurar') + '</button></div>'
      + (b.erro ? '<span class="nx-ajuda nx-erro">' + esc(b.erro) + '</span>' : '')
      + (achados ? '<ul class="nx-achados">' + achados + '</ul>' : (b.feita && !b.andando ? '<span class="nx-ajuda">Nenhum item de prova real com essas palavras.</span>' : ''));
  }
  async function buscarItem(n, q){
    var b = S.itBusca[n.id] = { q: q, andando: true };
    var termos = String(q || '').trim().split(/\s+/).filter(function(w){ return w.length >= 3; }).slice(0, 5);
    if(!termos.length){ b.andando = false; b.erro = 'Escreva pelo menos uma palavra de 3 letras.'; pintarCaiu(n); return; }
    pintarCaiu(n);
    try{
      var qy = sb().schema('questoes').from('tf_items').select('id,numero,assertiva,key,anulada,question_id').limit(60);
      termos.forEach(function(w){ qy = qy.ilike('assertiva', '%' + w.replace(/[%_,()]/g, ' ') + '%'); });
      var r = await qy;
      if(r.error) throw r.error;
      var its = ((r && r.data) || []).filter(function(x){ return !x.anulada && x.key !== null; });
      var qids = Array.from(new Set(its.map(function(x){ return x.question_id; })));
      var qs = qids.length ? await sb().schema('questoes').from('questions').select('id,year,numero,origin,anulada,questao_simulada').in('id', qids) : { data: [] };
      var porQ = {}; ((qs && qs.data) || []).forEach(function(x){ porQ[x.id] = x; });
      b.res = its.filter(function(x){ var qq = porQ[x.question_id]; return qq && qq.origin && !qq.anulada && !qq.questao_simulada; })
        .map(function(x){ var qq = porQ[x.question_id]; return { id: x.id, ano: qq.year, questao: qq.numero, item: x.numero, key: x.key, texto: String(x.assertiva || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() }; })
        .sort(function(a, c){ return (c.ano - a.ano) || (a.questao - c.questao) || (a.item - c.item); }).slice(0, 15);
      b.erro = '';
    }catch(e){ b.res = []; b.erro = 'A busca não deu certo: ' + ((e && e.message) || e); }
    b.andando = false; b.feita = true;
    pintarCaiu(n);
  }
  function pintarCaiu(n){ var c = S.el && S.el.querySelector('[data-nx-caiu]'); if(c && noticiaSel() === n) c.innerHTML = caiuHtml(n); }
  async function mudarItens(n, novos, rotulo){
    lembrar(n, ['itens_caiu'], rotulo);
    var antes = n.itens_caiu;
    n.itens_caiu = novos;
    if(!(await gravarNoticia(n, { itens_caiu: novos }))){ n.itens_caiu = antes; S.desf.pop(); pintarDesf(); return; }
    await carregarCaiu();
  }
  function tirarItem(n, id){
    var novos = (n.itens_caiu || []).map(Number).filter(function(x){ return x !== Number(id); });
    mudarItens(n, novos, 'tirar o item de prova');
  }
  function porItem(n, id){
    var atuais = (n.itens_caiu || []).map(Number);
    if(atuais.indexOf(Number(id)) >= 0) return;
    if(atuais.length >= ITENS_MAX){ toast('Já há ' + ITENS_MAX + ' itens nesta notícia: tire um antes de pôr outro.', 'error'); return; }
    mudarItens(n, atuais.concat([Number(id)]), 'pôr o item de prova');
  }

  function fotoHtml(n){
    var im = n.imagem || {};
    var urls = (S.fotos || []).slice();
    S.noticias.forEach(function(x){ var u = x.imagem && x.imagem.url; if(u && urls.indexOf(u) < 0) urls.push(u); });
    // ao lado do nome, em que notícia a foto está (para não pôr a mesma foto em duas sem querer)
    var uso = function(u){ var k = []; S.noticias.forEach(function(x, i){ if(x !== n && x.imagem && x.imagem.url === u) k.push(i === 0 ? 'manchete' : String(i + 1)); }); return k.length ? ' · em uso: ' + k.join(', ') : ''; };
    return '<div class="field"><label>Imagem</label><div class="nx-img"><div class="nx-img-foto">' + (im.url ? '<img src="' + esc(im.url) + '" alt="">' : 'Sem foto') + '</div>'
      + '<div class="nx-img-acoes"><select data-nx-foto><option value=""' + (im.url ? '' : ' selected') + '>Sem foto</option>'
      + urls.map(function(u){ return '<option value="' + esc(u) + '"' + (u === im.url ? ' selected' : '') + '>' + esc(nomeArquivo(u) + uso(u)) + '</option>'; }).join('') + '</select>'
      + '<label class="btn btn-ghost btn-sm" style="cursor:pointer;align-self:flex-start">' + (S.subindo ? 'Enviando…' : 'Subir imagem') + '<input type="file" accept="image/*" data-nx-subir hidden' + (S.subindo ? ' disabled' : '') + '></label></div></div>'
      + '<label>Legenda (descrição e autor)</label><input type="text" data-nx-img="legenda" value="' + esc(im.legenda || '') + '">'
      + '<label style="margin-top:.7rem">Licença (só a equipe vê; não vai para a legenda)</label><input type="text" data-nx-img="licenca" value="' + esc(im.licenca || '') + '"><div class="nx-desf-foto">' + desfHtml() + '</div></div>';
  }

  function editorHtml(){
    var e = S.ed;
    if(!e) return '<section class="nx-cx"><div class="nx-vazio">Nenhuma edição ainda.</div></section>';
    var n = noticiaSel();
    var st = e.status === 'publicada' ? ['pub', 'Publicada'] : e.status === 'revisao' ? ['pronta', 'Pronta para publicar'] : ['rev', 'Em revisão'];
    var h = '<section class="nx-cx"><div class="nx-topo"><h3>Editor da edição nº ' + e.numero + '</h3><span class="nx-st ' + st[0] + '">' + st[1] + '</span>'
      + '<span class="nx-gravado' + (S.gravadoErro ? ' erro' : '') + '" id="nxGravado">' + esc(S.gravado) + '</span>' + desfHtml()
      + '<a href="index.html#/news/' + e.numero + '" target="_blank" rel="noopener">Ver no app, como o aluno</a></div>';
    if(e.status === 'publicada') h += '<div class="nx-no-ar">Esta edição já está no ar: o que você muda aqui aparece na hora para os alunos.</div>';
    h += '<div class="seg nx-vistas" role="group" aria-label="Parte da edição"><button type="button" class="seg-btn' + (S.vista === 'noticias' ? ' is-active' : '') + '" data-nx-vista="noticias">Notícias (' + S.noticias.length + ')</button>'
      + '<button type="button" class="seg-btn' + (S.vista === 'treine' ? ' is-active' : '') + '" data-nx-vista="treine">Treine atualidades' + (S.treine ? ' (' + S.treine.length + ')' : '') + '</button>'
      + (S.cards ? '<button type="button" class="seg-btn' + (S.vista === 'cards' ? ' is-active' : '') + '" data-nx-vista="cards">Flashcards (' + S.cards.length + ')</button>' : '')
      + '<button type="button" class="seg-btn' + (S.vista === 'audio' ? ' is-active' : '') + '" data-nx-vista="audio">Áudio</button></div>';
    if(S.vista === 'treine') return h + treineHtml() + barraHtml(e) + '</section>';
    if(S.vista === 'cards' && S.cards) return h + cardsHtml() + barraHtml(e) + '</section>';
    if(S.vista === 'audio') return h + audioHtml() + barraHtml(e) + '</section>';
    h += tradGeralHtml() + '<div class="nx-lista">' + S.noticias.map(function(x, i){
      return '<div class="nx-item' + (x.id === S.sel ? ' is-on' : '') + (x.fora ? ' fora' : '') + '"><button type="button" class="nx-item-t" data-nx-sel="' + x.id + '">'
        + (i === 0 ? 'Manchete · ' : (i + 1) + '. ') + esc(tituloPt(x)) + '</button>'
        + (i > 0 ? '<button type="button" class="nx-item-acao" data-nx-subir-n="' + x.id + '">Subir</button>' : '')
        + '<button type="button" class="nx-item-acao" data-nx-tirar="' + x.id + '">' + (x.fora ? 'Incluir' : 'Tirar') + '</button></div>';
    }).join('') + '</div>';
    if(n){
      var L = txt(n, S.lang), f = (n.fontes || [])[0] || {}, f2 = (n.fontes || [])[1] || {};
      var so = S.lang !== 'pt' && ((S.trad[n.id] || {}).andando || []).indexOf(S.lang) >= 0 ? ' readonly' : '';   // a IA está escrevendo este idioma
      h += '<div class="seg" role="group" aria-label="Idioma">' + LANGS.map(function(l){ return '<button type="button" class="seg-btn' + (S.lang === l ? ' is-active' : '') + '" data-nx-lang="' + l + '">' + NOME_L[l] + '</button>'; }).join('') + '</div>'
        + tradHtml(n)
        + '<div class="nx-linha"><div class="field"><label>Lugar (abre o texto)</label><input type="text" data-nx-txt="lugar" value="' + esc(L.lugar || '') + '" placeholder="BRASÍLIA"' + so + '></div>'
        + '<div class="field"><label>Dia do fato</label><input type="date" data-nx-dia value="' + esc(n.data || '') + '"></div></div>'
        + '<div class="field"><label>Título</label><input type="text" data-nx-txt="titulo" value="' + esc(L.titulo || '') + '"' + so + '></div>'
        + '<div class="field"><label>O que aconteceu</label><textarea data-nx-txt="texto"' + so + '>' + esc(L.texto || '') + '</textarea>'
        + '<span class="nx-ajuda">Uma linha em branco separa os parágrafos: abra um novo quando o assunto mudar.' + (S.lang === 'pt' ? ' ' + contaHtml(n) : ' O que você corrigir aqui fica: quando o português mudar, a IA mexe só na parte que mudou.') + '</span>'
        + (e.status !== 'publicada' ? '<span class="nx-ger-acoes"><button type="button" class="nx-item-acao" data-nx-reescrever="' + n.id + '">Reescrever com a IA</button></span>' : '') + '</div>'
        + '<div class="field"><label>Já caiu na prova · por que importa (gerado com o banco, editável; fica em português)</label><textarea data-nx-prova>' + esc(n.para_prova || '') + '</textarea>' + ligarHtml(n) + '</div>'
        + '<div class="field"><label>Já caiu na prova · itens reais mostrados (do banco; editáveis)</label><div data-nx-caiu>' + caiuHtml(n) + '</div></div>'
        + vbHtml(n)
        + '<div class="field"><label>Matérias (as etiquetas do filtro da edição)</label><div class="nx-mats">' + S.mats.map(function(m){
            return '<label class="check"><input type="checkbox" data-nx-mat="' + m.id + '"' + ((n.subject_ids || []).indexOf(m.id) >= 0 ? ' checked' : '') + '>' + CHECK_SVG + '<span>' + esc(m.nome) + '</span></label>';
          }).join('') + '</div></div>'
        + fotoHtml(n)
        + '<div class="field"><label>Fonte oficial</label><input type="text" data-nx-fonte="0|nome" value="' + esc(f.nome || '') + '" placeholder="Nome (ex.: Itamaraty)">'
        + '<input type="url" data-nx-fonte="0|url" value="' + esc(f.url || '') + '" placeholder="https://" style="margin-top:.4rem">'
        // a geração anota quando a segunda fonte deu outro dado (a terceira fonte desempatou; o texto usa o dado oficial, atribuído)
        + (f.divergencia ? '<span class="nx-ajuda nx-erro"><b>Divergência entre as fontes:</b> ' + esc(f.divergencia) + ' O texto usa o dado da fonte oficial, atribuído a ela.</span>' : '')
        + '</div>'
        + '<div class="field"><label>Segunda fonte (checagem por pares)</label><input type="text" data-nx-fonte="1|nome" value="' + esc(f2.nome || '') + '" placeholder="Agência Brasil, Agência Gov, ONU News…">'
        + '<input type="url" data-nx-fonte="1|url" value="' + esc(f2.url || '') + '" placeholder="https://" style="margin-top:.4rem">'
        // a geração marca a notícia que nenhuma segunda fonte da lista noticiou (vale o documento oficial; a equipe confere)
        + (f.so_oficial && !f2.nome && !f2.url ? '<span class="nx-ajuda nx-erro" data-nx-so-oficial><b>Só fonte oficial:</b> nenhuma segunda fonte da lista noticiou este fato. Antes de publicar, confira na página oficial ou ponha aqui a segunda fonte.</span>' : '')
        + '</div>';
    } else {
      h += '<div class="nx-vazio">Esta edição ainda não tem notícias. Use "Escrever notícia própria".</div>';
    }
    h += colunaHtml();
    return h + barraHtml(e) + '</section>';
  }
  function barraHtml(e){
    var pub;
    if(e.status === 'publicada') pub = '<button type="button" class="btn" disabled>Publicada</button>';
    else if(S.super) pub = '<button type="button" class="btn" data-nx-publicar>Publicar edição</button>';
    else pub = '<button type="button" class="btn' + (e.status === 'revisao' ? ' btn-ghost' : '') + '" data-nx-pronta>' + (e.status === 'revisao' ? 'Voltar para revisão' : 'Marcar como pronta para publicar') + '</button>';
    return '<div class="nx-barra"><div class="nx-barra-l">' + (e.status !== 'publicada' ? '<button type="button" class="btn btn-ghost btn-sm" data-nx-buscar>Buscar outra notícia</button>' : '')
      + '<button type="button" class="btn btn-ghost btn-sm" data-nx-nova>Escrever notícia própria</button>'
      + (temColuna() ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-nx-coluna>Adicionar coluna do convidado</button>') + '</div>' + pub + '</div>'
      + '<p class="nx-nota">O que você muda aqui é gravado na hora e aparece no app ("Ver no app"; a equipe vê o rascunho). A edição só vai para os alunos depois de "Publicar"' + (S.super ? '' : ', que é do superadmin') + '.</p>';
  }

  // ── Treine atualidades (SQL 189): a equipe revisa os itens; o aluno só vê o gabarito depois de marcar ──
  function trSel(){ return (S.treine || []).filter(function(x){ return x.id === S.trSel; })[0] || null; }
  // o item (ou card) de notícia tirada não vai para o aluno (SQL 215): no painel ele aparece riscado
  function daTirada(nid){ var n = S.noticias.filter(function(y){ return y.id === nid; })[0]; return !!(n && n.fora); }
  function trechoConfere(x){
    var n = S.noticias.filter(function(y){ return y.id === x.noticia_id; })[0];
    if(!n || !String(x.onde || '').trim()) return null;
    return String(txt(n, 'pt').texto || '').indexOf(String(x.onde).trim()) >= 0;
  }
  function treineHtml(){
    if(!S.treine) return '<div class="nx-vazio">O Treine desta edição aparece aqui depois do SQL 189.</div>';
    var x = trSel(), algumFora = false;
    var h = '<div class="nx-lista">' + S.treine.map(function(t, i){
      var ok = trechoConfere(t), fora = daTirada(t.noticia_id); if(fora) algumFora = true;
      return '<div class="nx-item' + (t.id === S.trSel ? ' is-on' : '') + (fora ? ' fora' : '') + '"' + (fora ? ' title="Item de notícia tirada: o aluno não vê"' : '') + '><button type="button" class="nx-item-t" data-tr-sel="' + t.id + '">' + (i + 1) + '. ' + esc(String(t.assertiva || '').trim() || '(item sem texto)') + '</button>'
        + '<span class="nx-gab ' + (t.gabarito ? 'c' : 'e') + '" title="Gabarito">' + (t.gabarito ? 'C' : 'E') + '</span>'
        + (ok === false ? '<span class="nx-alerta" title="O trecho não está no texto da notícia">!</span>' : '')
        + (i > 0 ? '<button type="button" class="nx-item-acao" data-tr-subir="' + t.id + '">Subir</button>' : '')
        + '<button type="button" class="nx-item-acao" data-tr-apagar="' + t.id + '">' + (S.trApagar === t.id ? 'Clique de novo' : 'Apagar') + '</button></div>';
    }).join('') + '</div>';
    if(x){
      var ok = trechoConfere(x);
      h += '<div class="field"><label>Notícia que responde o item</label><select data-tr-campo="noticia_id"><option value="">Escolha a notícia</option>'
        + S.noticias.map(function(n, i){ return '<option value="' + n.id + '"' + (n.id === x.noticia_id ? ' selected' : '') + '>' + (i === 0 ? 'Manchete · ' : (i + 1) + '. ') + esc(tituloPt(n)) + '</option>'; }).join('') + '</select></div>'
        + '<div class="field"><label>Item (em português, como na prova)</label><textarea data-tr-campo="assertiva">' + esc(x.assertiva || '') + '</textarea></div>'
        + '<div class="field"><label>Gabarito</label><div class="seg" role="group" aria-label="Gabarito"><button type="button" class="seg-btn' + (x.gabarito ? ' is-active' : '') + '" data-tr-gab="c">Certo</button><button type="button" class="seg-btn' + (!x.gabarito ? ' is-active' : '') + '" data-tr-gab="e">Errado</button></div></div>'
        + '<div class="field"><label>Justificativa (o aluno lê depois de marcar)</label><textarea data-tr-campo="justificativa">' + esc(x.justificativa || '') + '</textarea></div>'
        + '<div class="field"><label>Está na notícia (o trecho exato que responde o item)</label><textarea data-tr-campo="onde" style="min-height:70px">' + esc(x.onde || '') + '</textarea>'
        + '<span class="nx-ajuda' + (ok === false ? ' nx-erro' : '') + '" data-tr-confere>' + (ok === false ? 'Este trecho não está no texto em português da notícia escolhida. Copie o trecho do texto, sem mudar nada.' : (ok ? 'O trecho está no texto da notícia.' : 'Cole o trecho do texto da notícia que responde o item.')) + '</span></div>';
    } else {
      h += '<div class="nx-vazio">Esta edição ainda não tem itens no Treine.</div>';
    }
    h += '<div class="nx-barra" style="border-top:0;margin-top:.2rem;padding-top:0"><button type="button" class="btn btn-ghost btn-sm" data-tr-novo>Novo item</button>'
      + '<span class="nx-ajuda">' + (algumFora ? 'Os itens riscados são de notícia tirada: o aluno não vê (voltam se a notícia for incluída). ' : '') + 'Regra da prova: +1 por acerto, −0,25 por erro, 0 em branco. Cada item tem que se responder só com o texto da edição.' + (S.ed.status === 'publicada' ? ' A edição está no ar: as notas já dadas não mudam.' : '') + '</span></div>';
    return h;
  }
  function trAgendar(x){
    clearTimeout(S.trTimers[x.id]);
    marcarGravado('Gravando…');
    S.trTimers[x.id] = setTimeout(function(){ delete S.trTimers[x.id]; trGravar(x, { assertiva: x.assertiva, gabarito: x.gabarito, justificativa: x.justificativa, onde: x.onde, noticia_id: x.noticia_id }); }, 700);
  }
  async function trGravar(x, campos){
    var r = await cont().from('news_treine').update(campos).eq('id', x.id).select('id');
    if(r.error || !(r.data || []).length){
      marcarGravado('Não gravou: ' + ((r.error && r.error.message) || 'sem permissão'), true);
      toast('O item não foi gravado: ' + ((r.error && r.error.message) || 'sem permissão para editar a News.'), 'error');
      return false;
    }
    marcarGravado('Gravado às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    return true;
  }
  async function trNovo(){
    var ordem = (S.treine || []).reduce(function(m, x){ return Math.max(m, x.ordem); }, -1) + 1;
    var n0 = S.noticias[0];
    var r = await cont().from('news_treine').insert({ edicao_id: S.ed.id, ordem: ordem, noticia_id: n0 ? n0.id : null, assertiva: '', gabarito: true, justificativa: '', onde: '' }).select('*');
    if(r.error || !(r.data || []).length){ toast('O item não foi criado: ' + ((r.error && r.error.message) || 'sem permissão.'), 'error'); return; }
    S.treine.push(r.data[0]); S.trSel = r.data[0].id;
    pintar();
    var t = S.el.querySelector('[data-tr-campo="assertiva"]'); if(t) t.focus();
  }
  async function trSubir(id){
    var k = S.treine.findIndex(function(x){ return x.id === id; });
    if(k <= 0) return;
    var t = S.treine[k - 1]; S.treine[k - 1] = S.treine[k]; S.treine[k] = t;
    pintar();
    var mudou = [];
    S.treine.forEach(function(x, i){ if(x.ordem !== i){ x.ordem = i; mudou.push(x); } });
    for(var i = 0; i < mudou.length; i++){ if(!(await trGravar(mudou[i], { ordem: mudou[i].ordem }))) break; }
  }
  async function trApagar(id){
    if(S.trApagar !== id){
      S.trApagar = id; pintar();
      setTimeout(function(){ if(S.trApagar === id){ S.trApagar = null; pintar(); } }, 4000);
      return;
    }
    S.trApagar = null;
    var r = await cont().from('news_treine').delete().eq('id', id).select('id');
    if(r.error || !(r.data || []).length){ toast('O item não foi apagado: ' + ((r.error && r.error.message) || 'sem permissão.'), 'error'); pintar(); return; }
    S.treine = S.treine.filter(function(x){ return x.id !== id; });
    if(S.trSel === id) S.trSel = S.treine.length ? S.treine[0].id : null;
    toast('Item apagado.'); pintar();
  }

  // ── Flashcards da edição (pacote 4): pergunta, resposta e a notícia; o aluno salva no caderno Atualidades ──
  function fcSel(){ return (S.cards || []).filter(function(x){ return x.id === S.fcSel; })[0] || null; }
  function cardsHtml(){
    var x = fcSel(), algumFora = false;
    var h = '<div class="nx-lista">' + S.cards.map(function(c, i){
      var fora = daTirada(c.noticia_id); if(fora) algumFora = true;
      return '<div class="nx-item' + (c.id === S.fcSel ? ' is-on' : '') + (fora ? ' fora' : '') + '"' + (fora ? ' title="Card de notícia tirada: o aluno não vê"' : '') + '><button type="button" class="nx-item-t" data-fc-sel="' + c.id + '">' + (i + 1) + '. ' + esc(String(c.frente || '').trim() || '(card sem pergunta)') + '</button>'
        + (i > 0 ? '<button type="button" class="nx-item-acao" data-fc-subir="' + c.id + '">Subir</button>' : '')
        + '<button type="button" class="nx-item-acao" data-fc-apagar="' + c.id + '">' + (S.fcApagar === c.id ? 'Clique de novo' : 'Apagar') + '</button></div>';
    }).join('') + '</div>';
    if(x){
      h += '<div class="field"><label>Notícia do card (o aluno vê o título e o link no verso)</label><select data-fc-campo="noticia_id"><option value="">Sem notícia</option>'
        + S.noticias.map(function(n, i){ return '<option value="' + n.id + '"' + (n.id === x.noticia_id ? ' selected' : '') + '>' + (i === 0 ? 'Manchete · ' : (i + 1) + '. ') + esc(tituloPt(n)) + '</option>'; }).join('') + '</select></div>'
        + '<div class="field"><label>Pergunta (frente)</label><textarea data-fc-campo="frente" style="min-height:70px">' + esc(x.frente || '') + '</textarea></div>'
        + '<div class="field"><label>Resposta (verso)</label><textarea data-fc-campo="verso" style="min-height:90px">' + esc(x.verso || '') + '</textarea></div>';
    } else {
      h += '<div class="nx-vazio">Esta edição ainda não tem flashcards.</div>';
    }
    return h + '<div class="nx-barra" style="border-top:0;margin-top:.2rem;padding-top:0"><button type="button" class="btn btn-ghost btn-sm" data-fc-novo>Novo card</button>'
      + '<span class="nx-ajuda">' + (algumFora ? 'Os cards riscados são de notícia tirada: o aluno não vê (voltam se a notícia for incluída). ' : '') + 'Em português. Cada card se responde com o texto da edição, inclusive a linha de abertura (lugar e dia). Quem já salvou um card no caderno fica com a versão que salvou.</span></div>';
  }
  function fcAgendar(x){
    clearTimeout(S.fcTimers[x.id]);
    marcarGravado('Gravando…');
    S.fcTimers[x.id] = setTimeout(function(){ delete S.fcTimers[x.id]; fcGravar(x, { frente: x.frente, verso: x.verso, noticia_id: x.noticia_id }); }, 700);
  }
  async function fcGravar(x, campos){
    // card sem pergunta ou sem resposta não vai para o banco (o aluno veria um card em branco)
    if(('frente' in campos && !String(campos.frente || '').trim()) || ('verso' in campos && !String(campos.verso || '').trim())){
      marcarGravado('Não gravou: pergunta e resposta não podem ficar vazias', true);
      return false;
    }
    var r = await cont().from('news_flashcards').update(campos).eq('id', x.id).select('id');
    if(r.error || !(r.data || []).length){
      marcarGravado('Não gravou: ' + ((r.error && r.error.message) || 'sem permissão'), true);
      toast('O card não foi gravado: ' + ((r.error && r.error.message) || 'sem permissão para editar a News.'), 'error');
      return false;
    }
    marcarGravado('Gravado às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    return true;
  }
  async function fcNovo(){
    var ordem = (S.cards || []).reduce(function(m, x){ return Math.max(m, x.ordem); }, -1) + 1;
    var n0 = S.noticias[0];
    // frente e verso não podem ficar vazios no banco: o card nasce com o texto de exemplo para trocar
    var r = await cont().from('news_flashcards').insert({ edicao_id: S.ed.id, ordem: ordem, noticia_id: n0 ? n0.id : null, frente: 'Pergunta', verso: 'Resposta' }).select('*');
    if(r.error || !(r.data || []).length){ toast('O card não foi criado: ' + ((r.error && r.error.message) || 'sem permissão.'), 'error'); return; }
    S.cards.push(r.data[0]); S.fcSel = r.data[0].id;
    pintar();
    var t = S.el.querySelector('[data-fc-campo="frente"]'); if(t){ t.focus(); t.select(); }
  }
  async function fcSubir(id){
    var k = S.cards.findIndex(function(x){ return x.id === id; });
    if(k <= 0) return;
    var t = S.cards[k - 1]; S.cards[k - 1] = S.cards[k]; S.cards[k] = t;
    pintar();
    var mudou = [];
    S.cards.forEach(function(x, i){ if(x.ordem !== i){ x.ordem = i; mudou.push(x); } });
    for(var i = 0; i < mudou.length; i++){ if(!(await fcGravar(mudou[i], { ordem: mudou[i].ordem }))) break; }
  }
  async function fcApagar(id){
    if(S.fcApagar !== id){
      S.fcApagar = id; pintar();
      setTimeout(function(){ if(S.fcApagar === id){ S.fcApagar = null; pintar(); } }, 4000);
      return;
    }
    S.fcApagar = null;
    var r = await cont().from('news_flashcards').delete().eq('id', id).select('id');
    if(r.error || !(r.data || []).length){ toast('O card não foi apagado: ' + ((r.error && r.error.message) || 'sem permissão.'), 'error'); pintar(); return; }
    S.cards = S.cards.filter(function(x){ return x.id !== id; });
    if(S.fcSel === id) S.fcSel = S.cards.length ? S.cards[0].id : null;
    toast('Card apagado.'); pintar();
  }

  // ── Áudio da edição (pacote 7): a função gerar-leitura (modo news) lê cada notícia com a voz da plataforma ──
  // Só a equipe gera. O valor em dinheiro fica no Comercial › News da Falcon (pedido do dono, 14/12). O aluno do Falcon Pro só
  // toca o que já existe. Sem voz do idioma cadastrada, a leitura em inglês, espanhol e francês sai em português.
  function milChars(n){ return n.toLocaleString('pt-BR'); }
  async function audioInvoca(nid, gerar){
    var r = await sb().functions.invoke('gerar-leitura', { body: { escopo: 'news', noticia_id: nid, lang: 'pt', gerar: !!gerar } });
    var d = r && r.data;
    if(!d || !d.ok){
      var msg = (d && d.mensagem) || '';
      if(!msg && r && r.error && r.error.context && r.error.context.json){ try{ var j = await r.error.context.json(); msg = j && j.mensagem; }catch(_){ } }
      throw new Error(msg || 'a função não respondeu');
    }
    return d;
  }
  async function audioVerificar(){
    S.audio = null; S.audioNum = S.ed ? S.ed.numero : null; S.audioMsg = ''; pintar();
    var lista = S.noticias.filter(function(n){ return !n.fora; }), st = {};
    try{
      var rs = await Promise.all(lista.map(function(n){ return audioInvoca(n.id, false).then(function(d){ return [n.id, d]; }); }));
      rs.forEach(function(x){ st[x[0]] = { pronto: !!x[1].pronto, chars: Number(x[1].chars) || 0 }; });
      S.audio = st;
    }catch(e){ S.audio = {}; S.audioMsg = 'Não consegui conferir o áudio: ' + ((e && e.message) || e); }
    if(S.vista === 'audio') pintar();
  }
  function audioHtml(){
    if(S.audioNum !== (S.ed && S.ed.numero) || !S.audio){ if(!S.gerando && S.audio === null && S.audioNum !== (S.ed && S.ed.numero)) setTimeout(audioVerificar, 0); return '<div class="loading">Conferindo o áudio</div>'; }
    var lista = S.noticias.filter(function(n){ return !n.fora; });
    var faltam = lista.filter(function(n){ return S.audio[n.id] && !S.audio[n.id].pronto; });
    var chars = faltam.reduce(function(t, n){ return t + (S.audio[n.id].chars || 0); }, 0);
    var h = '<p class="nx-ajuda" style="margin:0 0 .8rem">O aluno do Falcon Pro ouve a edição pelo botão "Ouvir a edição", notícia por notícia, com a voz da plataforma. O áudio é gerado aqui, uma vez, e vale para todos. Notícia editada depois de gerar precisa de áudio novo.</p>'
      + '<div class="nx-lista">' + lista.map(function(n, i){
          var a = S.audio[n.id] || {};
          return '<div class="nx-item"><span class="nx-item-t" style="cursor:default">' + (i === 0 ? 'Manchete · ' : (i + 1) + '. ') + esc(tituloPt(n)) + '</span>'
            + '<span class="nx-vb-st ' + (a.pronto ? 'aprovada' : 'sugerida') + '">' + (a.pronto ? 'Áudio pronto' : (a.chars ? 'Sem áudio · ' + milChars(a.chars) + ' caracteres' : 'Sem áudio')) + '</span></div>';
        }).join('') + '</div>';
    if(S.audioMsg) h += '<p class="nx-ajuda' + (/^Não|falhou|erro/i.test(S.audioMsg) ? ' nx-erro' : '') + '">' + esc(S.audioMsg) + '</p>';
    h += '<div class="nx-barra" style="border-top:0;margin-top:.2rem;padding-top:0">'
      + (faltam.length ? '<button type="button" class="btn btn-sm" data-nx-audio-gerar' + (S.gerando ? ' disabled' : '') + '>' + (S.gerando ? 'Gerando…' : 'Gerar o áudio que falta em português') + '</button>'
          + '<span class="nx-ajuda">' + faltam.length + (faltam.length === 1 ? ' notícia' : ' notícias') + ' · ' + milChars(chars) + ' caracteres.</span>'
        : '<span class="nx-ajuda">Todas as notícias têm áudio em português.</span>')
      + '<button type="button" class="btn btn-ghost btn-sm" data-nx-audio-conferir' + (S.gerando ? ' disabled' : '') + '>Conferir de novo</button></div>'
      + '<p class="nx-nota">Inglês, espanhol e francês: ainda não há voz cadastrada nesses idiomas, então quem lê a edição neles ouve o português. Com uma voz do idioma cadastrada nas vozes da plataforma, a leitura passa a sair no idioma.</p>';
    return h;
  }
  async function audioGerar(){
    if(S.gerando || !S.audio) return;
    var faltam = S.noticias.filter(function(n){ return !n.fora && S.audio[n.id] && !S.audio[n.id].pronto; });
    if(!faltam.length) return;
    S.gerando = true;
    var feitos = 0;
    for(var i = 0; i < faltam.length; i++){
      S.audioMsg = 'Gerando ' + (i + 1) + ' de ' + faltam.length + '…'; pintar();
      try{
        var d = await audioInvoca(faltam[i].id, true);
        S.audio[faltam[i].id] = { pronto: !!d.pronto, chars: Number(d.chars) || 0 };
        feitos++;
      }catch(e){
        S.audioMsg = 'Parei na notícia ' + (S.noticias.indexOf(faltam[i]) + 1) + ': ' + ((e && e.message) || e) + ' As já geradas ficam.';
        S.gerando = false; pintar(); return;
      }
    }
    S.gerando = false;
    S.audioMsg = feitos + (feitos === 1 ? ' áudio gerado' : ' áudios gerados') + '. O botão "Ouvir a edição" já aparece no app.';
    toast('Áudio da edição pronto.');
    pintar();
  }

  // ── Fontes e receita da IA (SQL 195) ──
  // As fontes ficam em conteudo.news_fontes, e a equipe da News edita. A geração automática (pacote 8) só busca nas
  // ligadas, na ordem da lista. A receita fica na Biblioteca de prompts (ia.prompts, slug news-edicao): só a área
  // Inteligência Artificial lê (tem os padrões internos do Treine); aqui aparecem a versão e o atalho para abrir.
  var PAPEIS = [['oficial', 'Fonte oficial', 'o fato vem dela'], ['conferir', 'Segunda fonte', 'confere a oficial'], ['fotos', 'Fotos', 'só com licença livre']];
  function horaAgora(){ return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  async function carregarFontes(){
    var rs = await Promise.all([cont().from('news_fontes').select('*').order('ordem').order('id'), carregarReceita()]);
    var r = rs[0];
    if(r.error){ S.fontes = null; S.ftErro = r.error.message; }   // null = falta o SQL 195
    else { S.fontes = r.data || []; S.ftErro = ''; }
    if(S.fontes && S.ftSel !== 'nova' && !S.fontes.some(function(x){ return x.id === S.ftSel; })) S.ftSel = S.fontes.length ? S.fontes[0].id : null;
    pintar();
  }
  async function carregarReceita(){
    S.receita = null;
    try{
      var p = await sb().schema('ia').from('prompts').select('id,updated_at').eq('slug', 'news-edicao').maybeSingle();
      if(p.error || !p.data) return;   // sem a área Inteligência Artificial, a Biblioteca não abre
      var v = await sb().schema('ia').from('prompt_versions').select('version_number,created_at,created_by,change_notes')
        .eq('prompt_id', p.data.id).order('version_number', { ascending: false }).limit(1);
      var u = ((v && v.data) || [])[0] || null, quem = '';
      if(u && u.created_by){
        var a = await sb().schema('crm').from('app_users').select('full_name,nickname').eq('id', u.created_by).maybeSingle();
        quem = (a && a.data && (a.data.full_name || a.data.nickname)) || '';
      }
      S.receita = { id: p.data.id, versao: u ? u.version_number : 1, quando: u ? u.created_at : p.data.updated_at, quem: quem,
                    nota: u && u.change_notes && u.change_notes !== 'initial version' ? u.change_notes : '' };
    }catch(_){ S.receita = null; }
  }
  function ftSel(){
    if(S.ftSel === 'nova') return S.ftNova;
    return (S.fontes || []).filter(function(x){ return x.id === S.ftSel; })[0] || null;
  }
  function paginasHtml(){
    return '<div class="seg nx-paginas" role="group" aria-label="Parte do painel da News">'
      + '<button type="button" class="seg-btn' + (S.pagina === 'edicoes' ? ' is-active' : '') + '" data-nx-pagina="edicoes">Edições</button>'
      + '<button type="button" class="seg-btn' + (S.pagina === 'fontes' ? ' is-active' : '') + '" data-nx-pagina="fontes">Fontes e receita da IA</button>'
      + (window.NewsEstat ? '<button type="button" class="seg-btn' + (S.pagina === 'estat' ? ' is-active' : '') + '" data-nx-pagina="estat">Estatísticas</button>' : '') + '</div>';
  }
  function receitaHtml(){
    var r = S.receita;
    var h = '<div class="nx-cx nx-lado-cx nx-receita"><h3>Receita da IA</h3>';
    if(r){
      h += '<p class="nx-info"><b>Falcon News: receita da edição</b>, versão ' + r.versao + (r.quando ? ', de ' + esc(diaHora(r.quando)) : '') + (r.quem ? ', por ' + esc(r.quem) : '') + '.'
        + (r.nota ? ' O que mudou: ' + esc(r.nota) + '.' : '') + '</p>'
        + '<p class="nx-info">É o texto que a geração automática segue: como escolher as notícias, os tamanhos, o "Para a prova", o Treine, os idiomas e a conferência. Cada vez que alguém salva, a versão anterior fica guardada.</p>'
        + (typeof window._admAbrirPrompt === 'function' ? '<button type="button" class="btn btn-ghost btn-sm" data-nx-receita style="margin-top:.8rem">Abrir a receita</button>' : '');
    } else {
      h += '<p class="nx-info">A receita que a IA segue fica na Biblioteca de prompts, na área Inteligência Artificial do painel, com o nome <b>Falcon News: receita da edição</b>. Quem tem essa área muda o texto lá, e cada mudança guarda a versão anterior. Ela fica só com essa área porque tem os padrões internos do Treine.</p>';
    }
    return h + '</div>';
  }
  function fontesPaginaHtml(){
    var lado = '<aside>' + receitaHtml()
      + '<div class="nx-cx nx-lado-cx"><h3>Como a IA usa as fontes</h3><p class="nx-info">A geração automática (pacote 8) só busca nas fontes <b>ligadas</b>, na ordem da lista. O fato vem da página própria de uma <b>fonte oficial</b> e é conferido numa <b>segunda fonte</b> (se ela diverge, o fato cai; se nenhuma noticiou, a notícia vem marcada "só fonte oficial"). A foto começa pelas fontes de <b>fotos</b> e pode vir de qualquer site que declare licença livre; o servidor confere a licença na página. A observação de cada fonte vai junto para a IA.</p></div></aside>';
    var h = '<section class="nx-cx"><div class="nx-topo"><h3>Fontes de busca</h3><span class="nx-gravado' + (S.gravadoErro ? ' erro' : '') + '" id="nxGravado">' + esc(S.gravado) + '</span></div>';
    if(S.fontes === undefined) h += '<div class="loading">Carregando</div>';
    else if(S.fontes === null) h += '<div class="nx-vazio">As fontes ainda não abriram: falta rodar o SQL 195 no Supabase.' + (S.ftErro ? '<div class="nx-erro">' + esc(S.ftErro) + '</div>' : '') + '</div>';
    else h += fontesHtml();
    return '<div class="nx-grade">' + lado + h + '</section></div>';
  }
  function fontesHtml(){
    var x = ftSel();
    var h = '<div class="nx-lista">' + S.fontes.map(function(f, i){
      return '<div class="nx-item' + (f.id === S.ftSel ? ' is-on' : '') + (f.ligada ? '' : ' desl') + '"><button type="button" class="nx-item-t" data-ft-sel="' + f.id + '">' + (i + 1) + '. ' + esc(f.nome) + '</button>'
        + '<span class="nx-item-end" title="' + esc(f.endereco) + '">' + esc(f.endereco) + '</span>'
        + (i > 0 ? '<button type="button" class="nx-item-acao" data-ft-subir="' + f.id + '">Subir</button>' : '')
        + '<button type="button" class="nx-item-acao" data-ft-ligar="' + f.id + '">' + (f.ligada ? 'Desligar' : 'Ligar') + '</button>'
        + '<button type="button" class="nx-item-acao" data-ft-apagar="' + f.id + '">' + (S.ftApagar === f.id ? 'Clique de novo' : 'Apagar') + '</button></div>';
    }).join('')
      + (S.ftNova ? '<div class="nx-item' + (S.ftSel === 'nova' ? ' is-on' : '') + '"><button type="button" class="nx-item-t" data-ft-sel="nova">' + (S.fontes.length + 1) + '. '
          + esc(String(S.ftNova.nome || '').trim() || '(fonte nova, ainda sem gravar)') + '</button></div>' : '')
      + '</div>';
    if(x){
      h += '<div class="field"><label>Nome</label><input type="text" data-ft-campo="nome" value="' + esc(x.nome || '') + '" placeholder="Itamaraty · notas à imprensa"></div>'
        + '<div class="field"><label>Endereço</label><input type="text" data-ft-campo="endereco" value="' + esc(x.endereco || '') + '" placeholder="gov.br/mre/pt-br/canais_atendimento/imprensa/notas-a-imprensa" spellcheck="false" autocomplete="off">'
        + '<span class="nx-ajuda">Sem https://. O site e, se quiser, a parte dele (por exemplo, gov.br/mre). A IA só busca dentro desse endereço.</span></div>'
        + '<div class="field"><label>Para que serve</label><div class="nx-papeis">' + PAPEIS.map(function(p){
            return '<label class="check"><input type="checkbox" data-ft-papel="' + p[0] + '"' + ((x.papeis || []).indexOf(p[0]) >= 0 ? ' checked' : '') + '>' + CHECK_SVG
              + '<span>' + p[1] + ' <span class="nx-ajuda">(' + p[2] + ')</span></span></label>';
          }).join('') + '</div></div>'
        + '<div class="field"><label>Matérias (nenhuma marcada = todas)</label><div class="nx-mats">' + S.mats.map(function(m){
            return '<label class="check"><input type="checkbox" data-ft-mat="' + m.id + '"' + ((x.subject_ids || []).indexOf(m.id) >= 0 ? ' checked' : '') + '>' + CHECK_SVG + '<span>' + esc(m.nome) + '</span></label>';
          }).join('') + '</div></div>'
        + '<div class="field"><label>Observação para a IA</label><textarea data-ft-campo="observacao" style="min-height:70px" placeholder="Por exemplo: as notas têm número e data; cite os dois.">' + esc(x.observacao || '') + '</textarea></div>'
        + (x === S.ftNova ? '<p class="nx-nota">A fonte nova grava sozinha quando o nome e o endereço estiverem preenchidos.</p>' : '');
    } else {
      h += '<div class="nx-vazio">Nenhuma fonte na lista. A IA não tem onde buscar até a equipe cadastrar uma.</div>';
    }
    return h + '<div class="nx-barra" style="border-top:0;margin-top:.2rem;padding-top:0"><button type="button" class="btn btn-ghost btn-sm" data-ft-nova' + (S.ftNova ? ' disabled' : '') + '>Nova fonte</button>'
      + '<span class="nx-ajuda">Grava sozinho. Desligar tira a fonte da busca sem apagar.</span></div>';
  }
  // o endereço vai sem https:// e sem a barra do fim
  function ftLimpo(x){
    return { nome: String(x.nome || '').trim(), endereco: String(x.endereco || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''),
             papeis: (x.papeis || []).slice(), subject_ids: (x.subject_ids || []).slice(), observacao: String(x.observacao || '').trim() };
  }
  function ftErroMsg(e){ return e && e.code === '23505' ? 'esse endereço já está na lista' : ((e && e.message) || 'sem permissão para editar a News'); }
  function ftAgendar(x){
    var k = x === S.ftNova ? 'nova' : x.id;
    clearTimeout(S.ftTimers[k]);
    marcarGravado('Gravando…');
    S.ftTimers[k] = setTimeout(function(){ delete S.ftTimers[k]; if(x === S.ftNova) ftCriar(); else ftGravar(x, ftLimpo(x)); }, 700);
  }
  async function ftGravar(x, campos){
    if(('nome' in campos && !campos.nome) || ('endereco' in campos && !campos.endereco)){
      marcarGravado('Não gravou: o nome e o endereço não podem ficar vazios', true);
      return false;
    }
    var r = await cont().from('news_fontes').update(campos).eq('id', x.id).select('id');
    if(r.error || !(r.data || []).length){
      var m = ftErroMsg(r.error);
      marcarGravado('Não gravou: ' + m, true);
      toast('A fonte não foi gravada: ' + m + '.', 'error');
      return false;
    }
    marcarGravado('Gravado às ' + horaAgora());
    return true;
  }
  // repinta sem tirar o cursor do campo em que a pessoa está escrevendo
  var ATRS = ['data-ft-campo', 'data-nx-txt', 'data-nx-img', 'data-nx-fonte', 'data-nx-prova', 'data-col', 'data-tr-campo', 'data-fc-campo'];
  function pintarMantendoCursor(){
    var a = document.activeElement, sel = null;
    if(a && a.getAttribute && S.el && S.el.contains(a)) ATRS.some(function(k){ if(!a.hasAttribute(k)) return false; sel = '[' + k + '="' + a.getAttribute(k) + '"]'; return true; });
    var ini = null, fim = null, rol = a ? a.scrollTop : 0;
    try{ ini = a.selectionStart; fim = a.selectionEnd; }catch(_){ }
    pintar();
    if(!sel) return;
    var b = S.el.querySelector(sel);
    if(b){ b.focus({ preventScroll: true }); b.scrollTop = rol; try{ if(ini != null) b.setSelectionRange(ini, fim); }catch(_){ } }
  }
  async function ftCriar(){
    var x = S.ftNova;
    if(!x || S.ftCriando) return;
    var c = ftLimpo(x);
    if(!c.nome || !c.endereco){ marcarGravado('A fonte nova grava quando tiver o nome e o endereço'); return; }
    S.ftCriando = true;
    c.ordem = S.fontes.reduce(function(m, f){ return Math.max(m, f.ordem); }, -1) + 1;
    var r = await cont().from('news_fontes').insert(c).select('*');
    S.ftCriando = false;
    if(r.error || !(r.data || []).length){
      var m = ftErroMsg(r.error);
      marcarGravado('Não gravou: ' + m, true);
      toast('A fonte não foi criada: ' + m + '.', 'error');
      return;
    }
    var nova = r.data[0], depois = ftLimpo(x);   // o que foi digitado enquanto gravava
    S.fontes.push(nova); S.ftNova = null; S.ftSel = nova.id;
    marcarGravado('Gravado às ' + horaAgora());
    if(JSON.stringify(depois) !== JSON.stringify(ftLimpo(nova))){ Object.assign(nova, depois); ftGravar(nova, depois); }
    pintarMantendoCursor();
  }
  function ftNovaFonte(){
    if(S.ftNova) return;
    S.ftNova = { nome: '', endereco: '', papeis: ['oficial'], subject_ids: [], observacao: '', ligada: true };
    S.ftSel = 'nova';
    pintar();
    var t = S.el.querySelector('[data-ft-campo="nome"]'); if(t) t.focus();
  }
  async function ftLigar(id){
    var f = (S.fontes || []).filter(function(x){ return x.id === id; })[0]; if(!f) return;
    f.ligada = !f.ligada; pintar();
    if(!(await ftGravar(f, { ligada: f.ligada }))){ f.ligada = !f.ligada; pintar(); }
  }
  async function ftSubir(id){
    var k = S.fontes.findIndex(function(x){ return x.id === id; });
    if(k <= 0) return;
    var t = S.fontes[k - 1]; S.fontes[k - 1] = S.fontes[k]; S.fontes[k] = t;
    pintar();
    var mudou = [];
    S.fontes.forEach(function(x, i){ if(x.ordem !== i){ x.ordem = i; mudou.push(x); } });
    for(var i = 0; i < mudou.length; i++){ if(!(await ftGravar(mudou[i], { ordem: mudou[i].ordem }))) break; }
  }
  async function ftApagar(id){
    if(S.ftApagar !== id){
      S.ftApagar = id; pintar();
      setTimeout(function(){ if(S.ftApagar === id){ S.ftApagar = null; pintar(); } }, 4000);
      return;
    }
    S.ftApagar = null;
    var r = await cont().from('news_fontes').delete().eq('id', id).select('id');
    if(r.error || !(r.data || []).length){ toast('A fonte não foi apagada: ' + ((r.error && r.error.message) || 'sem permissão.'), 'error'); pintar(); return; }
    S.fontes = S.fontes.filter(function(x){ return x.id !== id; });
    if(S.ftSel === id) S.ftSel = S.fontes.length ? S.fontes[0].id : null;
    toast('Fonte apagada.'); pintar();
  }

  // ── Geração automática (pacote 8, SQL 196): a IA monta o rascunho (função news-gerar) ──
  // Só o superadmin pede (custa IA). A geração de teste fica à parte: não vira edição e não aparece para ninguém.
  var NOME_PASSO = { coleta: 'Coleta nas fontes', escolha: 'Escolha das notícias', conferencia: 'Conferência na segunda fonte', desempate: 'Desempate na terceira fonte', redacao: 'Redação e Para a prova',
    extras: 'Treine e flashcards', verbetes: 'Verbetes', traducao: 'Tradução', fotos: 'Fotos', montar: 'Montagem' };
  var LINGUA_PASSO = { en: 'inglês', es: 'espanhol', fr: 'francês' };
  var ST_GER = { na_fila: ['', 'Na fila'], rodando: ['rev', 'Gerando'], pronta: ['pub', 'Pronta'], falhou: ['', 'Falhou'], cancelada: ['', 'Cancelada'] };
  function nomePasso(p){
    var x = String(p || '').split(':'), n = NOME_PASSO[x[0]] || x[0];
    if(x[0] === 'traducao') return n + (LINGUA_PASSO[x[1]] ? ' (' + LINGUA_PASSO[x[1]] + ')' : '');
    return n + (x[1] && x[1] !== '0' ? ' (' + (Number(x[1]) + 1) + ')' : '');
  }
  function dataCurta(iso){ var p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function diaSeguinteISO(iso){ var d = new Date(String(iso).slice(0, 10) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); }
  function gerAtiva(x){ return x.status === 'na_fila' || x.status === 'rodando'; }
  async function carregarGeracoes(){
    try{
      var r = await cont().from('news_geracoes').select('id,tipo,origem,numero,periodo_ini,periodo_fim,status,passo,atividade,criado_em,terminado_em,erro,edicao_id')
        .order('criado_em', { ascending: false }).limit(8);
      S.ger = r.error ? null : (r.data || []);   // null = falta o SQL 196
    }catch(_){ S.ger = null; }
    vigiarGeracoes();
  }
  // enquanto alguma geração anda, o quadro se atualiza sozinho (só o quadro: o editor não perde o que se escreve)
  function vigiarGeracoes(){
    clearTimeout(S.gerTimer);
    if(!(S.ger || []).some(gerAtiva)) return;
    S.gerTimer = setTimeout(async function(){
      if(!S.el || !document.body.contains(S.el)) return;
      var antes = (S.ger || []).filter(function(x){ return x.status === 'pronta' && x.edicao_id; }).length;
      await carregarGeracoes();
      var depois = (S.ger || []).filter(function(x){ return x.status === 'pronta' && x.edicao_id; }).length;
      if(depois > antes){
        // uma geração terminou: a edição volta do servidor (a notícia avulsa nova, a reescrita ou o rascunho inteiro)
        await gravarPendentes();
        await carregarEdicoes();
        if(S.numero != null) await carregarEdicao(S.numero);
        pintarMantendoCursor();
        if(S.bx && S.bx.aberto) bxCarregar();
      } else pintarGer();
    }, 15000);
  }
  function pintarGer(){ var b = document.getElementById('nxGerCx'); if(b) b.outerHTML = gerHtml(); }
  function gerHtml(){
    var h = '<div class="nx-cx" id="nxGerCx" style="margin-top:1rem"><h3>Geração automática</h3>';
    if(S.ger === undefined) return h + '<div class="loading">Carregando</div></div>';
    if(S.ger === null) return h + '<p class="nx-ajuda">A geração automática abre depois do SQL 196.</p></div>';
    if(S.super) h += '<div class="nx-ger-acoes" style="margin:0 0 .8rem"><button type="button" class="btn btn-ghost btn-sm" data-ger-teste>Gerar um teste</button></div>';
    if(!S.ger.length) h += '<p class="nx-ajuda">Nenhuma geração ainda.</p>';
    else h += '<ul class="nx-ger">' + S.ger.map(function(x){
      var st = ST_GER[x.status] || ['', x.status], ativa = gerAtiva(x);
      var mexe = S.super || x.tipo === 'noticia';   // a notícia avulsa a equipe da News também cancela e retoma
      return '<li><b>' + (x.tipo === 'teste' ? 'Teste' : x.tipo === 'noticia' ? 'Notícia avulsa · nº ' + x.numero : 'Edição nº ' + x.numero) + '</b> · ' + dataCurta(x.periodo_ini) + ' a ' + dataCurta(x.periodo_fim) + (x.origem === 'agenda' ? ' · automática' : '')
        + '<br><span class="nx-st ' + st[0] + '" style="margin-top:0">' + st[1] + '</span>'
        + (ativa ? '<span class="nx-ger-ativ">' + esc(nomePasso(x.passo)) + (x.atividade ? ' · ' + esc(x.atividade) : '') + '</span>' : '')
        + (x.status === 'falhou' && x.erro ? '<span class="nx-ger-ativ erro">' + esc(x.erro) + '</span>' : '')
        + '<span class="nx-ger-acoes"><button type="button" class="nx-item-acao" data-ger-ver="' + esc(x.id) + '">Ver</button>'
        + (mexe && ativa ? '<button type="button" class="nx-item-acao" data-ger-cancelar="' + esc(x.id) + '">' + (S.gerCancelar === x.id ? 'Clique de novo' : 'Cancelar') + '</button>' : '')
        // a geração que falhou continua do ponto em que parou (o que já foi feito e pago fica)
        + (mexe && x.status === 'falhou' ? '<button type="button" class="nx-item-acao" data-ger-retomar="' + esc(x.id) + '" title="Continua do ponto em que parou; o que já foi feito não é refeito">' + (S.gerRetomar === x.id ? 'Clique de novo' : 'Retomar') + '</button>' : '')
        + (x.edicao_id && x.numero ? '<button type="button" class="nx-item-acao" data-nx-ed="' + Number(x.numero) + '">Abrir o rascunho</button>' : '') + '</span></li>';
    }).join('') + '</ul>';
    return h + '<p class="nx-nota">Uma edição leva de 15 a 30 minutos para ficar pronta.</p></div>';
  }
  async function chamarGerador(corpo){
    var r = await sb().functions.invoke('news-gerar', { body: corpo });
    if(r.error){
      var m = r.error.message;
      try{ var j = await r.error.context.json(); if(j && j.error) m = j.error; }catch(_){ }
      throw new Error(m);
    }
    return r.data || {};
  }
  function abrirTeste(){
    var ult = S.edicoes[0];
    var ini = ult ? String(ult.periodo_ini).slice(0, 10) : '', fim = ult ? String(ult.periodo_fim).slice(0, 10) : '';
    modal('Gerar um teste', 'Geração automática',
      '<p class="nx-modal-txt">A IA monta uma edição inteira do período escolhido, seguindo a receita e as fontes ligadas, e guarda à parte: não vira edição e não aparece para ninguém. Serve para comparar com uma edição pronta (a do mesmo período, se houver, fica de fora do que a IA vê).</p>'
      + '<div class="nx-linha" style="grid-template-columns:1fr 1fr"><div class="field"><label>De</label><input type="date" id="nxGerIni" value="' + esc(ini) + '"></div>'
      + '<div class="field"><label>Até</label><input type="date" id="nxGerFim" value="' + esc(fim) + '"></div></div>'
      + '<p class="nx-modal-txt">Leva de 15 a 30 minutos; pode fechar o painel.</p>'
      + '<p class="nx-erro" id="nxGerErro" hidden></p>',
      '<button type="button" class="btn btn-ghost" data-nx-fechar>Voltar</button><button type="button" class="btn" data-ger-teste-ir>Gerar o teste</button>');
  }
  function abrirAgora(){
    var px = proximaSemana(); if(!px) return;
    modal('Gerar o rascunho da nº ' + px.numero + ' agora', 'Geração automática',
      '<p class="nx-modal-txt">A IA monta o rascunho da semana de ' + esc(periodo(px.ini, px.fim)) + ' agora, em vez de esperar o domingo às 18h. O que sair depois de agora fica para a semana seguinte. O rascunho aparece na fila como "Em revisão" e a equipe recebe o aviso no sino. Nada vai para os alunos antes de agendar ou publicar.</p>'
      + '<p class="nx-modal-txt">Leva de 15 a 30 minutos.</p><p class="nx-erro" id="nxGerErro" hidden></p>',
      '<button type="button" class="btn btn-ghost" data-nx-fechar>Voltar</button><button type="button" class="btn" data-ger-agora-ir>Gerar agora</button>');
  }
  async function pedirGeracao(corpo, bt){
    if(S.gerPedindo) return;
    S.gerPedindo = true; bt.disabled = true; var rot = bt.textContent; bt.textContent = 'Pedindo…';
    var er = document.getElementById('nxGerErro');
    try{
      var d = await chamarGerador(corpo);
      fecharModal();
      toast(corpo.tipo === 'teste' ? 'Teste pedido: ' + dataCurta(d.periodo_ini) + ' a ' + dataCurta(d.periodo_fim) + '. O andamento aparece no quadro Geração automática.' : 'Geração da edição nº ' + d.numero + ' pedida.');
      await carregarGeracoes(); pintarGer();
    }catch(e){
      if(er){ er.hidden = false; er.textContent = (e && e.message) || String(e); }
      bt.disabled = false; bt.textContent = rot;
    }
    S.gerPedindo = false;
  }
  async function cancelarGeracao(id){
    if(S.gerCancelar !== id){
      S.gerCancelar = id; pintarGer();
      setTimeout(function(){ if(S.gerCancelar === id){ S.gerCancelar = null; pintarGer(); } }, 4000);
      return;
    }
    S.gerCancelar = null;
    try{ await chamarGerador({ acao: 'cancelar', id: id }); toast('Geração cancelada.'); }
    catch(e){ toast('Não cancelou: ' + ((e && e.message) || e), 'error'); }
    await carregarGeracoes(); pintarGer();
  }
  // Retomar (dois cliques, como o Cancelar): a geração que falhou volta a rodar da etapa em que parou.
  async function retomarGeracao(id){
    if(S.gerRetomar !== id){
      S.gerRetomar = id; pintarGer();
      setTimeout(function(){ if(S.gerRetomar === id){ S.gerRetomar = null; pintarGer(); } }, 4000);
      return;
    }
    S.gerRetomar = null;
    try{ await chamarGerador({ acao: 'retomar', id: id }); toast('Geração retomada do ponto em que parou. O andamento aparece aqui.'); }
    catch(e){ toast('Não retomou: ' + ((e && e.message) || e), 'error'); }
    await carregarGeracoes(); pintarGer();
  }
  // O resultado de uma geração: as etapas, os avisos e a edição montada (para comparar com a nº 1).
  async function verGeracao(id){
    var r = await cont().from('news_geracoes').select('*').eq('id', id).maybeSingle();
    var g = r.data;
    if(!g){ toast('Não abriu a geração.', 'error'); return; }
    var res = g.resultado || null, h = '';
    h += '<p class="nx-res-h">Etapas</p><table class="nx-res-tab"><tr><th>Etapa</th><th>Modelo</th><th>O que fez</th></tr>'
      + (g.etapas || []).map(function(e){ return '<tr><td>' + esc(nomePasso(e.passo)) + '</td><td>' + esc(String(e.modelo || '—').replace('claude-', '')) + (e.buscas ? '<br><span class="nx-res-meta">' + e.buscas + ' buscas</span>' : '') + '</td><td>' + esc(e.nota || '') + '</td></tr>'; }).join('')
      + (gerAtiva(g) ? '<tr><td colspan="3">' + esc(nomePasso(g.passo)) + ' em andamento' + (g.atividade ? ': ' + esc(g.atividade) : '') + '</td></tr>' : '')
      + '</table>';
    if(g.erro) h += '<p class="nx-erro">' + esc(g.erro) + '</p>';
    if((g.avisos || []).length) h += '<p class="nx-res-h">Para a revisão</p><ul class="nx-res-av">' + g.avisos.map(function(a){ return '<li>' + esc(a.texto) + '</li>'; }).join('') + '</ul>';
    if(res && (res.noticias || []).length){
      h += '<p class="nx-res-h">' + res.noticias.length + ' notícias</p>' + res.noticias.map(function(n, i){
        var t = (n.textos && n.textos.pt) || {}, im = n.imagem || {};
        return '<div class="nx-res-not">' + (im.url ? '<img class="nx-res-foto" src="' + esc(im.url) + '" alt="">' : '')
          + '<span class="nx-res-lugar">' + (i === 0 ? 'MANCHETE · ' : (i + 1) + ' · ') + esc(t.lugar || '') + ' · ' + esc(dataCurta(n.data)) + '</span>'
          + '<h4>' + esc(t.titulo || '') + '</h4><p>' + esc(t.texto || '') + '</p><p><b>Por que importa.</b> ' + esc(t.porque || '') + '</p>'
          + '<p><b>Para a prova.</b> ' + esc(n.para_prova || '') + '</p>'
          + '<p class="nx-res-meta">' + (n.itens_caiu || []).length + ' itens no Já caiu · ' + (n.unidades || []).length + ' unidade(s) · ' + (n.trechos || []).length + ' trecho(s) da aula · idiomas: ' + Object.keys(n.textos || {}).join(', ')
          + '<br>Fontes: ' + (n.fontes || []).map(function(f){ return '<a href="' + esc(f.url) + '" target="_blank" rel="noopener">' + esc(f.nome) + '</a>'; }).join(' · ')
          + (im.legenda ? '<br>Foto: ' + esc(im.legenda) + (im.licenca ? ' (' + esc(im.licenca) + ')' : '') : '') + '</p></div>';
      }).join('');
      if((res.treine || []).length) h += '<p class="nx-res-h">Treine · ' + res.treine.length + ' itens</p><table class="nx-res-tab"><tr><th>#</th><th>Item</th><th>Gab.</th><th>Onde (no texto da notícia)</th></tr>'
        + res.treine.map(function(t, j){ return '<tr><td>' + (j + 1) + '</td><td>' + esc(t.assertiva) + '<br><span class="nx-res-meta">' + esc(t.justificativa || '') + '</span></td><td>' + (t.gabarito ? 'C' : 'E') + '</td><td>' + esc(t.onde || '') + '</td></tr>'; }).join('') + '</table>';
      if((res.flashcards || []).length) h += '<p class="nx-res-h">Flashcards</p><table class="nx-res-tab">' + res.flashcards.map(function(c){ return '<tr><td>' + esc(c.frente) + '</td><td>' + esc(c.verso) + '</td></tr>'; }).join('') + '</table>';
      if((res.verbetes || []).length) h += '<p class="nx-res-h">Verbetes (rascunhos)</p><table class="nx-res-tab">' + res.verbetes.map(function(v){ return '<tr><td><b>' + esc(v.termo) + '</b><br><span class="nx-res-meta">' + esc(v.tipo || '') + '</span></td><td>' + esc((v.rascunho && v.rascunho.definicao) || '') + '</td></tr>'; }).join('') + '</table>';
    } else if(res && res.fatos != null) h += '<p class="nx-modal-txt">A busca achou ' + Number(res.fatos) + ' fatos novos da semana. Eles estão em "Buscar outra notícia".</p>';
    else if(!gerAtiva(g)) h += '<p class="nx-ajuda">Esta geração não chegou ao resultado.</p>';
    modal((g.tipo === 'teste' ? 'Teste' : g.tipo === 'noticia' ? 'Notícia avulsa · nº ' + g.numero : 'Edição nº ' + g.numero) + ' · ' + dataCurta(g.periodo_ini) + ' a ' + dataCurta(g.periodo_fim), 'Geração automática', h,
      '<button type="button" class="btn btn-ghost" data-nx-fechar>Fechar</button>');
    var md = document.querySelector('#nxModal .modal'); if(md) md.classList.add('nx-modal-largo');
  }

  function pintar(){
    if(!S.el) return;
    if(S.carregando && !S.ed){ S.el.innerHTML = '<div class="nx"><div class="loading">Carregando</div></div>'; return; }
    if(S.erro){ S.el.innerHTML = '<div class="nx"><div class="nx-vazio">Não deu para abrir a News.<div class="nx-erro">' + esc(S.erro) + '</div></div></div>'; return; }
    var rolagem = window.scrollY;
    // Estatísticas (SQL 206): a página é do admin-news-estat.js; aqui só o lugar dela
    if(S.pagina === 'estat' && window.NewsEstat){
      S.el.innerHTML = '<div class="nx">' + paginasHtml() + '<div id="nxEstat"></div></div>';
      window.NewsEstat.abrir(document.getElementById('nxEstat'), { super: S.super, atualizar: !!S.estatNovo });
      S.estatNovo = false;
      window.scrollTo(0, rolagem);
      return;
    }
    S.el.innerHTML = '<div class="nx">' + paginasHtml() + (S.pagina === 'fontes' ? fontesPaginaHtml() : '<div class="nx-grade">' + ladoHtml() + editorHtml() + '</div>') + '</div>';
    window.scrollTo(0, rolagem);
  }
  function marcarGravado(t, erro){
    S.gravado = t; S.gravadoErro = !!erro;
    var g = document.getElementById('nxGravado');
    if(g){ g.textContent = t; g.classList.toggle('erro', !!erro); }
  }

  // ── gravação ──
  // Cada notícia grava sozinha, um instante depois da última tecla. O banco confirma a linha gravada:
  // se a regra de acesso recusar, a tela avisa (e não finge que gravou).
  function agendar(n){
    clearTimeout(S.timers[n.id]);
    marcarGravado('Gravando…');
    S.timers[n.id] = setTimeout(function(){ delete S.timers[n.id]; gravarNoticia(n); }, 700);
  }
  async function gravarNoticia(n, campos){
    var dados = campos || { textos: n.textos, para_prova: n.para_prova, data: n.data || null, imagem: n.imagem, fontes: n.fontes, subject_ids: n.subject_ids };
    if(dados.textos) dados.traducao = n.traducao || {};   // de que português cada tradução foi feita (SQL 238)
    var r = await cont().from('news_noticias').update(dados).eq('id', n.id).select('id');
    if(r.error || !(r.data || []).length){
      marcarGravado('Não gravou: ' + ((r.error && r.error.message) || 'sem permissão'), true);
      toast('A notícia não foi gravada: ' + ((r.error && r.error.message) || 'sem permissão para editar a News.'), 'error');
      return false;
    }
    marcarGravado('Gravado às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    return true;
  }
  async function gravarEdicao(campos){
    var r = await cont().from('news_edicoes').update(campos).eq('id', S.ed.id).select('id');
    if(r.error || !(r.data || []).length){
      toast('A edição não foi gravada: ' + ((r.error && r.error.message) || 'sem permissão para editar a News.'), 'error');
      return false;
    }
    Object.assign(S.ed, campos);
    return true;
  }

  // Foto grande é reduzida aqui no navegador (até 1.800 px de lado e 5 MB): a página da News carrega leve.
  async function prepararFoto(file){
    var bmp;
    try{ bmp = await createImageBitmap(file); }catch(_){ throw new Error('formato'); }
    var k = Math.min(1, FOTO_LADO / Math.max(bmp.width, bmp.height));
    var ok = ['image/jpeg', 'image/png', 'image/webp'].indexOf(file.type) >= 0;
    if(ok && k === 1 && file.size <= FOTO_LIMITE){ if(bmp.close) bmp.close(); return file; }
    var w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
    if(bmp.close) bmp.close();
    var para = function(tipo, q){ return new Promise(function(res){ cv.toBlob(function(b){ res(b); }, tipo, q); }); };
    var out = await para('image/webp', 0.86);
    if(!out || out.type !== 'image/webp') out = await para('image/jpeg', 0.86);
    if(out && out.size > FOTO_LIMITE) out = await para('image/jpeg', 0.72);
    if(!out) throw new Error('formato');
    if(out.size > FOTO_LIMITE) throw new Error('grande');
    return out;
  }
  async function subirFoto(n, file){
    if(!/^image\//.test(file.type)){ toast('Esse arquivo não é uma imagem. Use uma foto em JPEG, PNG ou WebP.', 'error'); return; }
    S.subindo = true; pintar();
    try{
      var blob = await prepararFoto(file);
      var ext = ({ 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' })[blob.type] || 'jpg';
      var path = 'news/' + S.ed.numero + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
      var up = await sb().storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '3600', upsert: false });
      if(up.error) throw up.error;
      var url = sb().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      if(S.fotos && S.fotos.indexOf(url) < 0) S.fotos.push(url);
      lembrar(n, ['imagem'], 'a troca da foto');
      var tinha = !!(n.imagem && n.imagem.url);
      guardaFoto(n.imagem);
      // foto nova no lugar de outra: a legenda e a licença da anterior não servem para ela
      n.imagem = tinha ? { url: url } : Object.assign({}, n.imagem || {}, { url: url });
      if(await gravarNoticia(n, { imagem: n.imagem })) toast(tinha ? 'Foto trocada. Escreva a legenda e a licença dela.' : 'Foto enviada.');
    }catch(e){
      var m = e && e.message;
      toast(m === 'grande' ? 'Mesmo reduzida, a foto passou de 5 MB. Use uma foto menor.'
          : m === 'formato' ? 'O navegador não conseguiu abrir essa imagem. Use uma foto em JPEG, PNG ou WebP.'
          : 'A foto não foi enviada: ' + (m || e), 'error');
    }
    S.subindo = false; pintar();
  }

  // ── desfazer ──
  // Cada mudança da notícia guarda o retrato de antes. O botão (ou o Ctrl+Z) volta a última; o Refazer desvolta.
  // No texto, o português e as traduções voltam juntos: desfazer o português não gasta uma tradução nova.
  var ROT_TXT = { lugar: 'o lugar', titulo: 'o título', texto: 'o texto' };
  function copia(v){ return v === undefined ? null : JSON.parse(JSON.stringify(v)); }
  function retratoDe(n, campos){ var o = {}; campos.forEach(function(k){ o[k] = copia(n[k]); }); return o; }
  function chaveDoCampo(t){
    var k;
    if((k = t.getAttribute('data-nx-txt'))) return 'txt:' + S.lang + ':' + k;
    if(t.hasAttribute('data-nx-prova')) return 'prova';
    if((k = t.getAttribute('data-nx-img'))) return 'img:' + k;
    if((k = t.getAttribute('data-nx-fonte'))) return 'fonte:' + k;
    return null;
  }
  // chamar ANTES de mudar. A digitação seguida no mesmo campo é uma mudança só (pausa de 6 s ou sair do campo fecha)
  function lembrar(n, campos, rotulo, chave, ordem){
    var ult = S.desf[S.desf.length - 1], agora = Date.now();
    if(chave && ult && ult.aberta && ult.chave === chave && ult.nid === n.id && agora - ult.em < 6000){ ult.em = agora; return; }
    S.desf.forEach(function(x){ x.aberta = false; });
    S.desf.push(ordem ? { ordem: ordem, rotulo: rotulo } : { nid: n.id, campos: campos, antes: retratoDe(n, campos), rotulo: rotulo, chave: chave || null, lang: S.lang, aberta: !!chave, em: agora });
    if(S.desf.length > 80) S.desf.shift();
    S.refaz = [];
    pintarDesf();
  }
  function desfHtml(){
    var u = S.desf[S.desf.length - 1], r = S.refaz[S.refaz.length - 1];
    return '<span class="nx-desf" data-nx-desf>' + (u ? '<button type="button" class="nx-item-acao" data-nx-desfazer title="Volta a última mudança (Ctrl+Z ou Cmd+Z)">Desfazer: ' + esc(u.rotulo) + '</button>' : '')
      + (r ? '<button type="button" class="nx-item-acao" data-nx-refazer>Refazer</button>' : '') + '</span>';
  }
  // fica em dois lugares: no alto do editor e no bloco da foto
  function pintarDesf(){ if(S.el) S.el.querySelectorAll('[data-nx-desf]').forEach(function(b){ b.outerHTML = desfHtml(); }); }
  async function desfazer(refaz){
    var de = refaz ? S.refaz : S.desf, para = refaz ? S.desf : S.refaz, x = de.pop();
    if(!x){ pintarDesf(); return; }
    if(x.ordem){
      para.push({ ordem: S.noticias.map(function(y){ return y.id; }), rotulo: x.rotulo });
      S.noticias.sort(function(a, b){ var i = x.ordem.indexOf(a.id), j = x.ordem.indexOf(b.id); return (i < 0 ? 999 : i) - (j < 0 ? 999 : j); });
      pintar(); await reordenar(S.noticias); carregarCaiu();
      return;
    }
    var n = S.noticias.filter(function(y){ return y.id === x.nid; })[0];
    // a notícia saiu da tela ou o próprio campo já voltou ao que era: vale a mudança anterior
    if(!n || JSON.stringify(retratoDe(n, x.campos)) === JSON.stringify(x.antes)) return desfazer(refaz);
    para.push(Object.assign({}, x, { antes: retratoDe(n, x.campos), aberta: false }));
    clearTimeout(S.timers[n.id]); delete S.timers[n.id];
    var tt = S.trad[n.id]; if(tt){ clearTimeout(tt.timer); tt.timer = null; tt.erro = ''; }
    x.campos.forEach(function(k){ n[k] = copia(x.antes[k]); });
    S.sel = n.id; S.vista = 'noticias'; if(x.lang) S.lang = x.lang;
    pintar();
    var tudo = { textos: n.textos, para_prova: n.para_prova, data: n.data || null, imagem: n.imagem, fontes: n.fontes, subject_ids: n.subject_ids };
    x.campos.forEach(function(k){ tudo[k] = n[k]; });
    await gravarNoticia(n, tudo);
    if(x.campos.indexOf('fora') >= 0 || x.campos.indexOf('itens_caiu') >= 0) carregarCaiu();
    if(x.campos.indexOf('textos') >= 0){ (S.trad[n.id] || (S.trad[n.id] = {})).mexeu = true; tradAgendar(n, TRAD_SAIU); }
  }
  function teclaDesfazer(ev){
    if(!(ev.metaKey || ev.ctrlKey) || ev.altKey || String(ev.key).toLowerCase() !== 'z') return;
    if(!S.el || !document.body.contains(S.el) || !S.el.offsetParent || S.pagina !== 'edicoes' || S.vista !== 'noticias') return;
    if(document.querySelector('.modal-backdrop.active')) return;
    var a = document.activeElement, escreve = a && (/^(TEXTAREA|SELECT)$/.test(a.tagName) || (a.tagName === 'INPUT' && !/^(checkbox|file|button)$/.test(a.type)) || a.isContentEditable);
    if(escreve && a.tagName !== 'SELECT'){
      var ch = S.el.contains(a) ? chaveDoCampo(a) : null;
      if(!ch) return;   // campo que não é da notícia: o navegador cuida
      var ult = S.desf[S.desf.length - 1];
      if(ev.shiftKey || (ult && ult.chave === ch && ult.nid === S.sel)){
        // o navegador desfaz a digitação deste campo; quando não há mais nada dele, volta a última mudança da notícia
        var antes = a.value;
        setTimeout(function(){ if(a.value === antes) desfazer(ev.shiftKey); }, 0);
        return;
      }
      if(!ult) return;
    }
    ev.preventDefault();
    desfazer(ev.shiftKey);
  }

  // ── os outros idiomas acompanham o português (SQL 238, news-gerar v6) ──
  // n.traducao guarda, por idioma, o português que aquela tradução traduz. Português de hoje diferente = desatualizada.
  // Atualiza sozinho quando a pessoa mexeu no português e sai do campo, troca de notícia ou de idioma, ou para de escrever;
  // e antes de publicar. Só abrir uma notícia desatualizada não muda nada: aparece o aviso com o botão.
  var OUTRAS = ['en', 'es', 'fr'], NOME_PT = { en: 'inglês', es: 'espanhol', fr: 'francês' }, CAMPOS_PT = ['lugar', 'titulo', 'texto', 'porque'];
  var TRAD_DIGITANDO = 25000, TRAD_SAIU = 3000;
  function limpo(v){ return String(v == null ? '' : v).replace(/\r/g, '').replace(/[ \t ]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{2,}/g, '\n\n').trim(); }
  function nPal(v){ return limpo(v).split(/\s+/).filter(Boolean).length; }
  function emPt(t){ var o = {}; CAMPOS_PT.forEach(function(k){ o[k] = limpo((t || {})[k]); }); return o; }
  function mesmoPt(a, b){ a = emPt(a); b = emPt(b); return CAMPOS_PT.every(function(k){ return a[k] === b[k]; }); }
  function tradFaltam(n){
    var pt = txt(n, 'pt');
    return OUTRAS.filter(function(l){
      if(!limpo(txt(n, l).texto)) return true;
      var b = (n.traducao || {})[l];
      return b ? !mesmoPt(b, pt) : false;
    });
  }
  // notícia ainda no começo não é traduzida: espera o título e umas 30 palavras
  function tradPronta(n){
    var pt = txt(n, 'pt'), tem = OUTRAS.some(function(l){ return limpo(txt(n, l).texto); });
    return !!limpo(pt.titulo) && nPal(pt.texto) >= (tem ? 8 : 30);
  }
  function tradAtrasadas(){ return S.noticias.filter(function(n){ return !n.fora && tradPronta(n) && tradFaltam(n).length; }); }
  function listaPt(ls){ ls = ls.map(function(l){ return 'o ' + NOME_PT[l]; }); return ls.length < 2 ? ls.join('') : ls.slice(0, -1).join(', ') + ' e ' + ls[ls.length - 1]; }
  function tradHtml(n){
    var t = S.trad[n.id] || {}, f = tradFaltam(n), c = '', m;
    if(t.andando) m = 'Atualizando ' + listaPt(t.andando) + '…';
    else if(t.erro){ c = ' erro'; m = esc(t.erro) + ' <button type="button" class="nx-item-acao" data-nx-trad-ja>Tentar de novo</button>'; }
    else if(!tradPronta(n)) m = 'Escreva o título e o texto em português: os outros idiomas nascem sozinhos.';
    else if(!f.length) m = 'Inglês, espanhol e francês em dia com o português.';
    else {
      c = ' aviso';
      m = (n.fora ? 'O português mudou. Os outros idiomas se atualizam quando a notícia for incluída.' : 'Falta atualizar ' + listaPt(f) + '. ' + (t.mexeu ? 'Isso acontece sozinho quando você termina de mexer no português.' : 'O português mudou depois desta tradução.'))
        + ' <button type="button" class="nx-item-acao" data-nx-trad-ja>Atualizar agora</button>';
    }
    return '<div class="nx-trad' + c + '" id="nxTrad" role="status">' + m + '</div>';
  }
  function tradGeralHtml(){
    var todas = tradAtrasadas(), andam = S.noticias.filter(function(n){ return (S.trad[n.id] || {}).andando; }).length, m = '';
    // a notícia aberta já tem o aviso dela, embaixo dos idiomas
    var outras = todas.filter(function(n){ return n.id !== S.sel && !(S.trad[n.id] || {}).andando; });
    if(outras.length) m = (outras.length === 1 ? 'Outra notícia está' : 'Outras ' + outras.length + ' notícias estão') + ' com os idiomas desatualizados: ' + outras.map(function(n){ return S.noticias.indexOf(n) + 1; }).join(', ') + '. <button type="button" class="nx-item-acao" data-nx-trad-todas>Atualizar todas</button>';
    else if(andam > 1) m = 'Atualizando os idiomas de ' + andam + ' notícias…';
    return '<div class="nx-trad geral' + (outras.length ? ' aviso' : '') + '" id="nxTradGeral">' + m + '</div>';
  }
  function pintarTrad(){
    var a = document.getElementById('nxTrad'), g = document.getElementById('nxTradGeral'), n = noticiaSel();
    if(a && n) a.outerHTML = tradHtml(n);
    if(g) g.outerHTML = tradGeralHtml();
  }
  function tradAgendar(n, ms){
    var t = S.trad[n.id] || (S.trad[n.id] = {});
    clearTimeout(t.timer); t.timer = null;
    if(!t.mexeu || n.fora || !tradFaltam(n).length || !tradPronta(n)) return;
    t.timer = setTimeout(function(){ t.timer = null; traduzir(n); }, ms);
  }
  function traduzir(n){
    var t = S.trad[n.id] || (S.trad[n.id] = {});
    clearTimeout(t.timer); t.timer = null;
    if(t.andando) return t.espera;
    var langs = tradFaltam(n);
    if(!langs.length || !tradPronta(n)){ pintarTrad(); return Promise.resolve(true); }
    t.andando = langs; t.erro = '';
    var pt = emPt(txt(n, 'pt')), base = {}, atual = {};
    langs.forEach(function(l){ if(limpo(txt(n, l).texto)) atual[l] = copia(txt(n, l)); if((n.traducao || {})[l]) base[l] = copia(n.traducao[l]); });
    if(S.sel === n.id && S.lang !== 'pt') pintar(); else pintarTrad();
    t.espera = (async function(){
      var erro = '', v = n;
      try{
        var d = await chamarGerador({ acao: 'traduzir', noticia_id: n.id, idiomas: langs, pt: pt, base: base, atual: atual });
        v = S.noticias.filter(function(x){ return x.id === n.id; })[0] || n;   // a edição pode ter voltado do servidor no meio
        v.textos = v.textos || {}; v.traducao = Object.assign({}, v.traducao || {});
        var feitas = langs.filter(function(l){
          var nova = (d.textos || {})[l];
          // a equipe mexeu nesse idioma enquanto a IA escrevia: vale o que a pessoa escreveu
          if(!nova || !limpo(nova.texto) || JSON.stringify(emPt(txt(v, l))) !== JSON.stringify(emPt(atual[l]))) return false;
          v.textos[l] = Object.assign({}, v.textos[l] || {}, nova); v.traducao[l] = pt;
          return true;
        });
        if(feitas.length) await gravarNoticia(v, { textos: v.textos });
        var falhou = langs.filter(function(l){ return (d.erros || {})[l]; });
        if(falhou.length) erro = 'Não deu para atualizar ' + listaPt(falhou) + '.';
      }catch(e){ erro = 'Não deu para atualizar os outros idiomas: ' + ((e && e.message) || e); }
      t.andando = null; t.erro = erro;
      if(S.sel === v.id && S.lang !== 'pt' && S.vista === 'noticias') pintarMantendoCursor(); else pintarTrad();
      // o português mudou de novo enquanto a IA escrevia
      if(!erro) tradAgendar(v, TRAD_SAIU);
      return !erro;
    })();
    return t.espera;
  }
  async function traduzirTodas(){
    var fila = tradAtrasadas().slice();
    var um = async function(){ while(fila.length) await traduzir(fila.shift()); };
    await Promise.all([um(), um(), um()]);
    pintarTrad();
  }
  // antes de marcar como pronta, agendar ou publicar: ninguém recebe uma tradução velha sem a equipe saber
  async function garantirIdiomas(diz){
    if(S.semIdioma || !tradAtrasadas().length) return true;
    diz('Atualizando os idiomas…');
    await traduzirTodas();
    var f = tradAtrasadas(); if(!f.length) return true;
    S.semIdioma = true;
    toast((f.length === 1 ? 'Uma notícia ficou' : f.length + ' notícias ficaram') + ' com os outros idiomas desatualizados. Tente de novo em "Atualizar todas" ou clique mais uma vez para seguir assim mesmo.', 'error');
    return false;
  }
  function contaHtml(n){
    // regra da equipe (21/12): toda notícia, manchete também, de 130 a 160 palavras e no máximo 2 parágrafos
    var p = nPal(txt(n, 'pt').texto), par = limpo(txt(n, 'pt').texto).split('\n\n').filter(Boolean).length;
    return '<span class="nx-conta' + (p > 160 || par > 2 ? ' passou' : '') + '" id="nxConta">' + p + (p === 1 ? ' palavra' : ' palavras') + ' em ' + par + (par === 1 ? ' parágrafo' : ' parágrafos') + '. Regra: de 130 a 160 palavras, em até 2 parágrafos.</span>';
  }

  // ── ligar com a prova: a notícia escrita à mão ganha o "Já caiu na prova" (news-gerar v6) ──
  function ligarHtml(n){
    var l = S.lig[n.id] || {}, tem = !!limpo(n.para_prova);
    return '<span id="nxLigar">' + (l.passo ? '<span class="nx-ajuda" role="status">' + esc(l.passo) + '</span>'
      : '<span class="nx-ger-acoes"><button type="button" class="nx-item-acao" data-nx-ligar>' + (tem ? 'Refazer a ligação com a prova' : 'Analisar o texto e ligar com a prova') + '</button></span>'
        + (l.erro ? '<span class="nx-ajuda nx-erro">' + esc(l.erro) + '</span>' : '')
        + '<span class="nx-ajuda">A IA lê o título e o texto em português, acha os tópicos do edital, escreve este campo e escolhe os itens reais, as unidades e o trecho da aula. ' + (tem ? 'Troca o que está aqui (dá para desfazer). ' : 'Depois procura os verbetes do texto. ') + 'Leva cerca de um minuto.</span>') + '</span>';
  }
  function pintarLigar(){ var b = document.getElementById('nxLigar'), n = noticiaSel(); if(b && n) b.outerHTML = ligarHtml(n); }
  async function ligarProva(n){
    var l = S.lig[n.id] || (S.lig[n.id] = {});
    if(l.passo) return;
    var pt = txt(n, 'pt');
    if(!limpo(pt.titulo) || nPal(pt.texto) < 30){ l.erro = 'Escreva antes o título e o texto em português (pelo menos umas 30 palavras).'; pintarLigar(); return; }
    var corpo = { noticia_id: n.id, lugar: pt.lugar || '', titulo: pt.titulo, texto: pt.texto, data: n.data || '' };
    l.erro = ''; l.passo = 'Procurando os tópicos do edital…'; pintarLigar();
    try{
      var a = await chamarGerador(Object.assign({ acao: 'prova_topicos' }, corpo));
      l.passo = 'Escrevendo com os itens de prova de ' + a.topicos.map(function(x){ return x.codigo; }).join(', ') + '…'; pintarLigar();
      var d = await chamarGerador(Object.assign({ acao: 'prova_escrever', topico_ids: a.topicos.map(function(x){ return x.id; }), palavras: a.palavras, materias: (n.subject_ids || []).length ? n.subject_ids : a.materias }, corpo));
      var v = S.noticias.filter(function(x){ return x.id === n.id; })[0] || n;
      var campos = ['para_prova', 'itens_caiu', 'unidades', 'trechos', 'edital_topic_ids', 'subject_ids'];
      lembrar(v, campos, 'a ligação com a prova');
      v.para_prova = d.para_prova; v.itens_caiu = d.itens; v.unidades = d.unidades; v.trechos = d.trechos;
      v.edital_topic_ids = a.topicos.map(function(x){ return x.id; });
      if(!(v.subject_ids || []).length) v.subject_ids = a.materias || [];   // as matérias que a equipe marcou ficam
      l.passo = null;
      if(await gravarNoticia(v, retratoDe(v, campos))) toast('Ligação com a prova pronta: ' + d.itens.length + ' itens reais. Confira o texto.');
      await carregarCaiu();
      // a notícia que ainda não tem verbete ganha os rascunhos na mesma análise
      if(S.vbs && !S.vbs.some(function(x){ return (x.noticias || []).map(Number).indexOf(Number(v.id)) >= 0; })) procurarVerbetes(v);
    }catch(e){ l.passo = null; l.erro = 'Não deu para ligar com a prova: ' + ((e && e.message) || e); pintarLigar(); }
  }

  // ── ações ──
  async function reordenar(lista){
    var mudou = [];
    lista.forEach(function(x, i){ if(x.ordem !== i){ x.ordem = i; mudou.push(x); } });
    for(var i = 0; i < mudou.length; i++){ if(!(await gravarNoticia(mudou[i], { ordem: mudou[i].ordem }))) break; }
  }
  async function subir(id){
    var k = S.noticias.findIndex(function(x){ return x.id === id; });
    if(k <= 0) return;
    lembrar(null, null, 'a ordem das notícias', null, S.noticias.map(function(x){ return x.id; }));
    var t = S.noticias[k - 1]; S.noticias[k - 1] = S.noticias[k]; S.noticias[k] = t;
    pintar();
    await reordenar(S.noticias);
    carregarCaiu();
  }
  async function tirar(id){
    var n = S.noticias.filter(function(x){ return x.id === id; })[0]; if(!n) return;
    lembrar(n, ['fora'], n.fora ? 'incluir a notícia' : 'tirar a notícia');
    n.fora = !n.fora; pintar();
    if(!(await gravarNoticia(n, { fora: n.fora }))){ n.fora = !n.fora; S.desf.pop(); pintar(); return; }
    carregarCaiu();
  }
  // o "Já caiu" volta do servidor quando a lista muda (tirada sai, incluída volta)
  async function carregarCaiu(){
    try{
      var r = await sb().schema('aluno').rpc('news_edicao', { p_numero: S.numero });
      S.caiu = {};
      (((r && r.data) || {}).noticias || []).forEach(function(n){ if(n && n.caiu) S.caiu[n.id] = n.caiu; });
      await carregarGab();
      pintarMantendoCursor();
    }catch(_){ }
  }
  async function novaNoticia(){
    var ordem = S.noticias.reduce(function(m, x){ return Math.max(m, x.ordem); }, -1) + 1;
    var r = await cont().from('news_noticias').insert({ edicao_id: S.ed.id, ordem: ordem, data: hojeISO(), textos: { pt: { lugar: 'BRASÍLIA', titulo: '', texto: '' } } }).select('*');
    if(r.error || !(r.data || []).length){ toast('A notícia não foi criada: ' + ((r.error && r.error.message) || 'sem permissão.'), 'error'); return; }
    S.noticias.push(r.data[0]); S.sel = r.data[0].id; S.lang = 'pt'; S.vista = 'noticias';
    pintar();
    var t = S.el.querySelector('[data-nx-txt="titulo"]'); if(t) t.focus();
  }
  async function novaEdicao(){
    var px = proximaSemana(); if(!px) return;
    var r = await cont().from('news_edicoes').insert({ numero: px.numero, periodo_ini: px.ini, periodo_fim: px.fim, data_edicao: diaSeguinteISO(px.fim) }).select('numero');
    if(r.error){ toast('A edição não foi criada: ' + r.error.message, 'error'); return; }
    toast('Edição nº ' + px.numero + ' criada em rascunho.');
    await carregar(px.numero);
  }
  async function marcarPronta(){
    var novo = S.ed.status === 'revisao' ? 'rascunho' : 'revisao';
    if(novo === 'revisao' && !(await garantirIdiomas(function(m){ marcarGravado(m); }))) return;
    if(await gravarEdicao({ status: novo })){
      S.edicoes.forEach(function(e){ if(e.id === S.ed.id) e.status = novo; });
      toast(novo === 'revisao' ? 'Marcada como pronta. O superadmin publica.' : 'A edição voltou para revisão.');
      pintar();
    }
  }

  // ── janelas: coluna e publicar ──
  function modal(titulo, rotulo, corpo, rodape){
    var m = document.getElementById('nxModal');
    if(!m){ m = document.createElement('div'); m.className = 'modal-backdrop'; m.id = 'nxModal'; document.body.appendChild(m);
      m.addEventListener('click', function(ev){ if(ev.target === m || ev.target.closest('[data-nx-fechar]')) fecharModal(); else aoClicarModal(ev); }); }
    m.innerHTML = '<div class="modal"><div class="modal-header"><div><span class="s-label">' + esc(rotulo) + '</span><h2>' + esc(titulo) + '</h2></div>'
      + '<button type="button" class="modal-close" data-nx-fechar aria-label="Fechar">×</button></div>'
      + '<div class="modal-body">' + corpo + '</div><div class="modal-footer"><div class="modal-actions">' + rodape + '</div></div></div>';
    m.classList.add('active');
  }
  function fecharModal(){ var m = document.getElementById('nxModal'); if(m) m.classList.remove('active'); if(S.bx) S.bx.aberto = false; }

  // ── Buscar outra notícia e Reescrever (07/12, SQL 215): uma notícia só, pela função news-gerar ──
  // A lista dos fatos que a edição não usou é de graça (já foi coletada). Escolhido um, a IA confere o fato, escreve a notícia
  // com a receita de agora e ela entra no fim da lista, TIRADA: a equipe confere e inclui. "Procurar mais" faz uma busca nova.
  var MODO_PED = { nova: 'Notícia nova', reescrever: 'Reescrita', procurar: 'Busca de mais fatos' };
  function bxPedidosHtml(peds){
    if(!(peds || []).length) return '';
    return '<p class="nx-res-h">Pedidos desta edição</p><ul class="nx-ger" style="margin-bottom:.9rem">' + peds.slice(0, 4).map(function(x){
      var st = ST_GER[x.status] || ['', x.status], ativa = gerAtiva(x);
      return '<li><b>' + esc(MODO_PED[x.modo] || 'Pedido') + '</b>' + (x.titulo && x.modo !== 'procurar' ? ' · ' + esc(x.titulo) : '')
        + '<br><span class="nx-st ' + st[0] + '" style="margin-top:0">' + st[1] + '</span> · ' + esc(diaHora(x.criado_em))
        + (ativa ? '<span class="nx-ger-ativ">' + esc(nomePasso(x.passo)) + (x.atividade ? ' · ' + esc(x.atividade) : '') + '</span>' : '')
        + (x.status === 'falhou' && x.erro ? '<span class="nx-ger-ativ erro">' + esc(x.erro) + '</span>' : '') + '</li>';
    }).join('') + '</ul>';
  }
  function bxAcoesHtml(ref, ocupado){
    if(S.bx.confirma === ref && !ocupado) return '<span class="nx-bx-conf" data-bx-acoes><span>A IA confere o fato e escreve a notícia nos quatro idiomas. Leva de 10 a 15 minutos.</span>'
      + '<button type="button" class="btn btn-sm" data-bx-sim="' + esc(ref) + '">Escrever</button><button type="button" class="nx-item-acao" data-bx-nao>Voltar</button></span>';
    return '<span class="nx-ger-acoes" data-bx-acoes><button type="button" class="nx-item-acao" data-bx-escrever="' + esc(ref) + '"' + (ocupado ? ' disabled title="Espere o pedido em andamento terminar"' : '') + '>Escrever esta notícia</button></span>';
  }
  function bxTopoHtml(){
    var d = S.bx.dados;
    return bxPedidosHtml(d.pedidos) + ((d.pedidos || []).some(gerAtiva) ? '<p class="nx-modal-txt"><b>Há um pedido em andamento.</b> Espere ele terminar para pedir outro; esta lista se atualiza sozinha.</p>' : '');
  }
  function bxListaHtml(){
    var d = S.bx.dados, fatos = d.fatos || [], ocupado = (d.pedidos || []).some(gerAtiva);
    if(!fatos.length) return '<div class="nx-vb-vazio">' + (d.tem_geracao ? 'Todos os fatos que a IA achou já estão na edição ou foram descartados na conferência. Use "Procurar mais fatos".' : 'Esta edição não veio da geração automática: não há fatos guardados. Use "Procurar mais fatos".') + '</div>';
    return '<p class="nx-res-h">' + fatos.length + (fatos.length === 1 ? ' fato' : ' fatos') + ' fora da edição</p><ul class="nx-ger nx-bx">' + fatos.map(function(f){
      return '<li data-bx-li="' + esc(f.ref) + '"><b>' + esc(f.titulo) + '</b>' + (f.reserva ? '<span class="nx-st pronta">Reserva da escolha</span>' : '') + (f.procura ? '<span class="nx-st">Da busca extra</span>' : '')
        + '<span class="nx-ger-ativ">' + [dataCurta(f.data), f.lugar, f.fonte].filter(Boolean).map(esc).join(' · ') + (f.url ? ' · <a href="' + esc(f.url) + '" target="_blank" rel="noopener">abrir a fonte</a>' : '') + '</span>'
        + (f.resumo ? '<span class="nx-bx-res">' + esc(f.resumo) + '</span>' : '') + bxAcoesHtml(f.ref, ocupado) + '</li>';
    }).join('') + '</ul>';
  }
  // o que muda a lista de verdade: os fatos e poder ou não pedir
  function bxChave(){ var d = S.bx.dados || {}; return (d.fatos || []).map(function(f){ return f.ref; }).join(',') + '|' + (d.pedidos || []).some(gerAtiva); }
  function bxHtml(){
    var b = S.bx;
    if(b.erro) return '<p class="nx-erro">' + esc(b.erro) + '</p>';
    if(!b.dados) return '<div class="loading">Carregando</div>';
    b.chave = bxChave();
    return '<p class="nx-modal-txt">Os fatos da semana que a IA achou e a edição não usou. Escolhido um, a IA confere o fato na fonte e escreve a notícia com a receita de agora, nos quatro idiomas, com o Para a prova, o Já caiu, o Treine, os flashcards, os verbetes e a foto. Ela entra no fim da lista, <b>tirada</b>: confira e clique em Incluir. Leva de 10 a 15 minutos.</p>'
      + '<div data-bx-topo>' + bxTopoHtml() + '</div><div data-bx-lista>' + bxListaHtml() + '</div>';
  }
  function bxPintar(){
    if(!S.bx || !S.bx.aberto) return;
    var corpo = document.querySelector('#nxModal .modal-body'); if(!corpo) return;
    var topo = corpo.querySelector('[data-bx-topo]'), lista = corpo.querySelector('[data-bx-lista]');
    if(!topo || !lista || S.bx.erro || !S.bx.dados) corpo.innerHTML = bxHtml();
    else {
      topo.innerHTML = bxTopoHtml();
      // a lista só é redesenhada quando muda, e continua no ponto em que a pessoa estava
      if(S.bx.chave !== bxChave()){
        var ul = lista.querySelector('.nx-bx'), rol = ul ? ul.scrollTop : 0;
        S.bx.chave = bxChave(); lista.innerHTML = bxListaHtml();
        ul = lista.querySelector('.nx-bx'); if(ul) ul.scrollTop = rol;
      }
    }
    bxRodape();
  }
  function bxRodape(){
    var bp = document.querySelector('#nxModal [data-bx-procurar]'); if(!bp) return;
    bp.disabled = !S.bx.dados || (S.bx.dados.pedidos || []).some(gerAtiva);
    bp.textContent = S.bx.confirma === 'procurar' && !bp.disabled ? 'Confirmar: procurar mais fatos (de 3 a 7 minutos)' : 'Procurar mais fatos';
  }
  // pede a confirmação no próprio fato: só os botões dele mudam (a lista não anda)
  function bxConfirmar(chave){
    var antes = S.bx.confirma, oc = !!(S.bx.dados && (S.bx.dados.pedidos || []).some(gerAtiva));
    S.bx.confirma = chave;
    document.querySelectorAll('#nxModal [data-bx-li]').forEach(function(li){
      var ref = li.getAttribute('data-bx-li');
      if(ref !== antes && ref !== chave) return;
      var a = li.querySelector('[data-bx-acoes]'); if(a) a.outerHTML = bxAcoesHtml(ref, oc);
    });
    bxRodape();
    var sim = document.querySelector('#nxModal [data-bx-sim]'); if(sim){ sim.focus({ preventScroll: true }); sim.closest('[data-bx-li]').scrollIntoView({ block: 'nearest' }); }
  }
  async function bxCarregar(){
    if(!S.bx) return;
    clearTimeout(S.bx.timer);
    try{ S.bx.dados = await chamarGerador({ acao: 'candidatos', edicao_id: S.ed.id }); S.bx.erro = ''; }
    catch(e){ S.bx.erro = (e && e.message) || String(e); }
    bxPintar();
    // com pedido andando, a lista se atualiza a cada 15 s enquanto a janela está aberta
    if(S.bx.aberto && S.bx.dados && (S.bx.dados.pedidos || []).some(gerAtiva)) S.bx.timer = setTimeout(bxCarregar, 15000);
  }
  function abrirBuscar(){
    if(!S.ed) return;
    S.bx = { aberto: true, dados: null, erro: '', confirma: null, timer: null };
    modal('Buscar outra notícia', 'Edição nº ' + S.ed.numero, bxHtml(),
      '<button type="button" class="btn btn-ghost" data-nx-fechar>Fechar</button><button type="button" class="btn btn-ghost" data-bx-procurar disabled>Procurar mais fatos</button>');
    var md = document.querySelector('#nxModal .modal'); if(md) md.classList.add('nx-modal-largo');
    bxCarregar();
  }
  function abrirReescrever(id){
    var n = S.noticias.filter(function(x){ return x.id === id; })[0]; if(!n) return;
    S.bx = null;
    modal('Reescrever a notícia', 'Edição nº ' + S.ed.numero,
      '<p class="nx-modal-txt"><b>' + esc(tituloPt(n)) + '</b></p>'
      + '<p class="nx-modal-txt">A IA reescreve esta notícia com a receita de agora, a partir do fato e da fonte que ela já conferiu: o texto nos quatro idiomas, o Para a prova, o Já caiu, o Treine e os flashcards dela, e propõe os verbetes. A foto, as fontes, as matérias e o lugar na edição ficam como estão.</p>'
      + '<p class="nx-modal-txt"><b>O que foi mudado à mão no texto, no Para a prova, no Treine e nos flashcards desta notícia se perde.</b> Leva de 5 a 10 minutos; o andamento aparece no quadro Geração automática.</p>'
      + '<p class="nx-erro" id="nxGerErro" hidden></p>',
      '<button type="button" class="btn btn-ghost" data-nx-fechar>Voltar</button><button type="button" class="btn" data-rx-ir="' + n.id + '">Reescrever</button>');
  }
  // os três pedidos pagos, já confirmados (a lista e o rodapé confirmam no lugar; o Reescrever, na janela dele)
  async function bxPedir(corpo, bt){
    if(S.gerPedindo) return;
    S.gerPedindo = true; bt.disabled = true; bt.textContent = 'Pedindo…';
    try{
      await chamarGerador(corpo);
      toast(corpo.acao === 'procurar' ? 'A IA está procurando mais fatos da semana. Em uns 10 a 15 minutos eles aparecem nesta lista.'
        : corpo.acao === 'reescrever' ? 'Reescrita pedida. A notícia muda sozinha no editor quando terminar.'
        : 'Notícia pedida. Quando terminar, ela aparece no fim da lista, tirada.');
      if(corpo.acao === 'reescrever') fecharModal();
      else if(S.bx){ S.bx.confirma = null; await bxCarregar(); var mb = document.querySelector('#nxModal .modal-body'); if(mb) mb.scrollTop = 0; }   // o pedido aparece no alto da janela
      await carregarGeracoes(); pintarGer();
    }catch(e){
      var msg = (e && e.message) || String(e);
      if(corpo.acao === 'reescrever'){ var er = document.getElementById('nxGerErro'); if(er){ er.hidden = false; er.textContent = msg; } bt.disabled = false; bt.textContent = 'Reescrever'; }
      else { toast('Não pediu: ' + msg, 'error'); if(S.bx){ bxConfirmar(null); bxCarregar(); } }
    }
    S.gerPedindo = false;
  }

  // ── coluna do convidado ──
  // Só aparece no editor quando a edição tem coluna; sem coluna, fica o botão "Adicionar coluna do convidado".
  // A equipe decide na revisão. Grava sozinha como as notícias; tudo vazio = edição sem coluna.
  var COL = { lang: 'pt', aberta: false, tirar: false, timer: null };
  function colunaVazia(c){
    c = c || {};
    return !String(c.autor || '').trim() && !String(c.sobre || '').trim()
      && !LANGS.some(function(l){ var L = c[l]; return L && (String(L.titulo || '').trim() || (L.paragrafos || []).length); });
  }
  function temColuna(){ return COL.aberta || !colunaVazia(S.ed && S.ed.coluna); }
  function carregarProfs(){
    if(COL.profs !== undefined) return;
    COL.profs = null;
    cont().from('professors').select('id,name,role,photo_url').order('name').then(function(r){ COL.profs = (r && r.data) || []; if(temColuna()) pintar(); }, function(){ COL.profs = []; });
  }
  function colunaHtml(){
    if(!temColuna()) return '';
    carregarProfs();
    var c = S.ed.coluna || {}, L = c[COL.lang] || {};
    return '<div class="nx-col"><div class="nx-col-topo"><h3>Coluna do convidado · vale para a edição inteira</h3>'
      + '<button type="button" class="btn btn-ghost btn-sm" data-col-tirar>' + (COL.tirar ? 'Clique de novo para tirar' : 'Tirar a coluna desta edição') + '</button></div>'
      + '<p class="nx-ajuda" style="margin:0 0 .9rem">Aparece logo depois da manchete, em destaque, só para quem tem conta paga. O professor convidado pode receber o nível "News da Falcon" só para escrever a coluna.</p>'
      + (COL.profs && COL.profs.length ? '<div class="field"><label>Professor do catálogo (preenche o nome, a linha e a foto)</label><select data-col-prof><option value="">Escolher…</option>'
          + COL.profs.map(function(p){ return '<option value="' + p.id + '"' + (String(c.professor_id || '') === String(p.id) ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select></div>' : '')
      + '<div class="nx-linha"><div class="field"><label>Autor (professor convidado)</label><input type="text" data-col="autor" value="' + esc(c.autor || '') + '"></div>'
      + '<div class="field"><label>Linha abaixo do nome</label><input type="text" data-col="sobre" value="' + esc(c.sobre || '') + '" placeholder="Política Internacional"></div></div>'
      + '<div class="field"><label>Foto do colunista (endereço da imagem)</label><div class="nx-img"><div class="nx-img-foto" style="width:72px;height:72px;border-radius:50%">' + (c.foto ? '<img src="' + esc(c.foto) + '" alt="">' : '') + '</div>'
      + '<div class="nx-img-acoes"><input type="text" data-col="foto" value="' + esc(c.foto || '') + '" placeholder="https://"><span class="nx-ajuda" style="margin:0">Aparece redonda ao lado do nome, na edição e na impressão. Sem foto, vai a inicial do nome.</span></div></div></div>'
      + '<div class="seg" role="group" aria-label="Idioma da coluna">' + LANGS.map(function(l){ return '<button type="button" class="seg-btn' + (COL.lang === l ? ' is-active' : '') + '" data-col-lang="' + l + '">' + NOME_L[l] + '</button>'; }).join('') + '</div>'
      + '<div class="field"><label>Título</label><input type="text" data-col="titulo" value="' + esc(L.titulo || '') + '"></div>'
      + '<div class="field"><label>Texto (parágrafos separados por uma linha em branco)</label><textarea data-col="texto">' + esc((L.paragrafos || []).join('\n\n')) + '</textarea>'
      + '<span class="nx-ajuda">Idioma sem texto mostra a coluna em português.' + (COL.lang === 'pt' ? ' Trocou o português? Troque ou apague também os outros idiomas.' : '') + '</span></div></div>';
  }
  // o que vai para o banco: sem idiomas vazios; tudo vazio = {}
  function colunaLimpa(c){
    var out = {};
    if(String(c.autor || '').trim()) out.autor = c.autor;
    if(String(c.sobre || '').trim()) out.sobre = c.sobre;
    if(String(c.foto || '').trim()) out.foto = String(c.foto).trim();
    if(c.professor_id) out.professor_id = c.professor_id;
    LANGS.forEach(function(l){ var L = c[l]; if(L && (String(L.titulo || '').trim() || (L.paragrafos || []).length)) out[l] = { titulo: L.titulo || '', paragrafos: L.paragrafos || [] }; });
    return colunaVazia(out) ? {} : out;
  }
  function agendarColuna(){
    clearTimeout(COL.timer);
    marcarGravado('Gravando…');
    COL.timer = setTimeout(function(){ COL.timer = null; gravarColuna(); }, 700);
  }
  async function gravarColuna(){
    var c = colunaLimpa(S.ed.coluna || {});
    var r = await cont().from('news_edicoes').update({ coluna: c }).eq('id', S.ed.id).select('id');
    if(r.error || !(r.data || []).length){
      marcarGravado('Não gravou: ' + ((r.error && r.error.message) || 'sem permissão'), true);
      toast('A coluna não foi gravada: ' + ((r.error && r.error.message) || 'sem permissão para editar a News.'), 'error');
      return false;
    }
    marcarGravado('Gravado às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    return true;
  }
  // antes de publicar: grava o que ainda está esperando o instante depois da última tecla
  async function gravarPendentes(){
    var ok = true;
    if(COL.timer){ clearTimeout(COL.timer); COL.timer = null; ok = (await gravarColuna()) && ok; }
    var fids = Object.keys(S.fcTimers);
    for(var k = 0; k < fids.length; k++){
      clearTimeout(S.fcTimers[fids[k]]); delete S.fcTimers[fids[k]];
      var xc = (S.cards || []).filter(function(x){ return String(x.id) === fids[k]; })[0];
      if(xc) ok = (await fcGravar(xc, { frente: xc.frente, verso: xc.verso, noticia_id: xc.noticia_id })) && ok;
    }
    var tids = Object.keys(S.trTimers);
    for(var j = 0; j < tids.length; j++){
      clearTimeout(S.trTimers[tids[j]]); delete S.trTimers[tids[j]];
      var xt = (S.treine || []).filter(function(x){ return String(x.id) === tids[j]; })[0];
      if(xt) ok = (await trGravar(xt, { assertiva: xt.assertiva, gabarito: xt.gabarito, justificativa: xt.justificativa, onde: xt.onde, noticia_id: xt.noticia_id })) && ok;
    }
    var ids = Object.keys(S.timers);
    for(var i = 0; i < ids.length; i++){
      clearTimeout(S.timers[ids[i]]); delete S.timers[ids[i]];
      var n = S.noticias.filter(function(x){ return String(x.id) === ids[i]; })[0];
      if(n) ok = (await gravarNoticia(n)) && ok;
    }
    return ok;
  }
  async function tirarColuna(b){
    if(!COL.tirar){
      COL.tirar = true; b.textContent = 'Clique de novo para tirar';
      setTimeout(function(){ if(COL.tirar){ COL.tirar = false; var x = S.el && S.el.querySelector('[data-col-tirar]'); if(x) x.textContent = 'Tirar a coluna desta edição'; } }, 4000);
      return;
    }
    COL.tirar = false;
    clearTimeout(COL.timer); COL.timer = null;
    if(await gravarEdicao({ coluna: {} })){ COL.aberta = false; COL.lang = 'pt'; toast('A edição ficou sem coluna.'); pintar(); }
  }
  async function aoClicarModal(ev){
    var bg;
    if((bg = ev.target.closest('[data-ger-teste-ir]'))){
      var ini = (document.getElementById('nxGerIni') || {}).value, fim = (document.getElementById('nxGerFim') || {}).value;
      pedirGeracao({ acao: 'gerar', tipo: 'teste', periodo_ini: ini, periodo_fim: fim }, bg); return;
    }
    if((bg = ev.target.closest('[data-ger-agora-ir]'))){ pedirGeracao({ acao: 'gerar', tipo: 'edicao' }, bg); return; }
    if((bg = ev.target.closest('[data-bx-escrever]'))){ bxConfirmar(bg.getAttribute('data-bx-escrever')); return; }
    if(ev.target.closest('[data-bx-nao]')){ bxConfirmar(null); return; }
    if((bg = ev.target.closest('[data-bx-sim]'))){ bxPedir({ acao: 'noticia', edicao_id: S.ed.id, ref: bg.getAttribute('data-bx-sim') }, bg); return; }
    if((bg = ev.target.closest('[data-bx-procurar]'))){ if(S.bx && S.bx.confirma !== 'procurar') bxConfirmar('procurar'); else bxPedir({ acao: 'procurar', edicao_id: S.ed.id }, bg); return; }
    if((bg = ev.target.closest('[data-rx-ir]'))){ bxPedir({ acao: 'reescrever', noticia_id: Number(bg.getAttribute('data-rx-ir')) }, bg); return; }
    if(ev.target.closest('[data-nx-agendar]') || ev.target.closest('[data-nx-desagendar]')){
      var ba = ev.target.closest('[data-nx-agendar]') || ev.target.closest('[data-nx-desagendar]'), marca = !!ev.target.closest('[data-nx-agendar]');
      var quando = marca ? horaDeAgendar() : null, rot0 = ba.textContent;
      ba.disabled = true; ba.textContent = marca ? 'Agendando…' : 'Desmarcando…';
      if(marca && !((await gravarPendentes()) && (await garantirIdiomas(function(m){ ba.textContent = m; })))){ ba.disabled = false; ba.textContent = rot0; return; }
      var ra = await sb().schema('conteudo').rpc('news_agendar', { p_numero: S.ed.numero, p_quando: quando ? quando.toISOString() : null });
      if(ra.error){ ba.disabled = false; ba.textContent = rot0; toast((marca ? 'Não agendou: ' : 'Não desmarcou: ') + ra.error.message, 'error'); return; }
      fecharModal();
      toast(marca ? 'Edição nº ' + S.ed.numero + ' agendada: ' + rotuloHora(quando) + '. Sai sozinha, com o aviso no sino.' : 'Agendamento desmarcado. A edição não sai sozinha.');
      await carregar(S.ed.numero);
      return;
    }
    if(ev.target.closest('[data-nx-confirma-pub]')){
      var bt = ev.target.closest('[data-nx-confirma-pub]'); bt.disabled = true; bt.textContent = 'Publicando…';
      if(!((await gravarPendentes()) && (await garantirIdiomas(function(m){ bt.textContent = m; })))){ bt.disabled = false; bt.textContent = 'Publicar agora'; return; }
      var r = await sb().schema('conteudo').rpc('news_publicar', { p_numero: S.ed.numero });
      if(r.error){ bt.disabled = false; bt.textContent = 'Publicar agora'; toast('Não publicou: ' + r.error.message, 'error'); return; }
      fecharModal();
      var d = r.data || {};
      toast(d.ja_publicada ? 'A edição já estava publicada.' : 'Edição nº ' + S.ed.numero + ' publicada. ' + Number(d.avisos || 0).toLocaleString('pt-BR') + ' avisos no sino.');
      await carregar(S.ed.numero);
    }
  }
  function abrirPublicar(){
    var abertas = S.noticias.filter(function(n){ return !n.fora; }).length;
    var col = colunaVazia(S.ed.coluna) ? 'sem coluna' : 'a coluna do convidado';
    var ag = S.ed.publicar_em && S.ed.status !== 'publicada', q = horaDeAgendar(), atr = tradAtrasadas().length;
    S.semIdioma = false;
    modal('Publicar a edição nº ' + S.ed.numero, 'The Peregrine Herald',
      '<p class="nx-modal-txt">A edição vai para os alunos em português, inglês, espanhol e francês, com ' + abertas + ' notícias e ' + col + '. Cada conta ativa recebe o aviso no sino, uma vez só. O link "News" passa a aparecer no alto do app para todos.</p>'
      + '<p class="nx-modal-txt">Sem conta, a pessoa lê só a manchete; na conta gratuita, a manchete e mais duas notícias, sem a coluna; na conta paga, tudo.</p>'
      + (atr ? '<p class="nx-modal-txt"><b>' + (atr === 1 ? 'Uma notícia está' : atr + ' notícias estão') + ' com os outros idiomas desatualizados.</b> Eles se atualizam antes de a edição sair (menos de um minuto).</p>' : '')
      + (ag ? '<p class="nx-modal-txt"><b>Agendada: ' + esc(rotuloHora(S.ed.publicar_em)) + '.</b> Sai sozinha nessa hora. Dá para desmarcar ou publicar agora.</p>'
            : '<p class="nx-modal-txt"><b>Agendar:</b> a edição sai sozinha ' + esc(rotuloHora(q)) + ', com o aviso no sino. Até lá, a equipe ainda pode corrigir, e dá para desmarcar.</p>'),
      '<button type="button" class="btn btn-ghost" data-nx-fechar>Voltar</button>'
      + (ag ? '<button type="button" class="btn btn-ghost" data-nx-desagendar>Desmarcar</button>' : '<button type="button" class="btn btn-ghost" data-nx-agendar>Agendar: ' + esc(rotuloHora(q)) + '</button>')
      + '<button type="button" class="btn" data-nx-confirma-pub>Publicar agora</button>');
  }

  // ── eventos (um ouvinte por tela) ──
  function ligar(el){
    if(el.dataset.nxLigado) return;
    el.dataset.nxLigado = '1';
    el.addEventListener('click', function(ev){
      var b;
      if((b = ev.target.closest('[data-nx-ed]'))){ var num = Number(b.getAttribute('data-nx-ed')); if(num !== S.numero){ S.sel = null; COL.aberta = false; COL.lang = 'pt'; carregar(num); } return; }
      if((b = ev.target.closest('[data-nx-sel]'))){ var saiu = noticiaSel(); S.sel = Number(b.getAttribute('data-nx-sel')); pintar(); if(saiu && saiu.id !== S.sel) tradAgendar(saiu, 300); return; }
      if(ev.target.closest('[data-nx-desfazer]')){ desfazer(false); return; }
      if(ev.target.closest('[data-nx-refazer]')){ desfazer(true); return; }
      if(ev.target.closest('[data-nx-trad-todas]')){ traduzirTodas(); return; }
      if(ev.target.closest('[data-nx-trad-ja]')){ var nt = noticiaSel(); if(nt) traduzir(nt); return; }
      if(ev.target.closest('[data-nx-vb-procurar]')){ var nv = noticiaSel(); if(nv) procurarVerbetes(nv); return; }
      if(ev.target.closest('[data-nx-ligar]')){ var nl = noticiaSel(); if(nl) ligarProva(nl); return; }
      if((b = ev.target.closest('[data-nx-item-tirar]'))){ var ni = noticiaSel(); if(ni) tirarItem(ni, b.getAttribute('data-nx-item-tirar')); return; }
      if((b = ev.target.closest('[data-nx-item-por]'))){ var np2 = noticiaSel(); if(np2) porItem(np2, b.getAttribute('data-nx-item-por')); return; }
      if(ev.target.closest('[data-nx-item-buscar]')){ var nb = noticiaSel(), qi = S.el.querySelector('[data-nx-item-q]'); if(nb && qi) buscarItem(nb, qi.value); return; }
      if((b = ev.target.closest('[data-nx-pagina]'))){ S.pagina = b.getAttribute('data-nx-pagina'); S.estatNovo = S.pagina === 'estat'; pintar(); if(S.pagina === 'fontes' && !S.fontes) carregarFontes(); return; }   // null = não abriu (tenta de novo)
      if((b = ev.target.closest('[data-ft-sel]'))){ var fs0 = b.getAttribute('data-ft-sel'); S.ftSel = fs0 === 'nova' ? 'nova' : Number(fs0); pintar(); return; }
      if((b = ev.target.closest('[data-ft-subir]'))){ ftSubir(Number(b.getAttribute('data-ft-subir'))); return; }
      if((b = ev.target.closest('[data-ft-ligar]'))){ ftLigar(Number(b.getAttribute('data-ft-ligar'))); return; }
      if((b = ev.target.closest('[data-ft-apagar]'))){ ftApagar(Number(b.getAttribute('data-ft-apagar'))); return; }
      if(ev.target.closest('[data-ft-nova]')){ ftNovaFonte(); return; }
      if(ev.target.closest('[data-ger-teste]')){ abrirTeste(); return; }
      if(ev.target.closest('[data-ger-agora]')){ abrirAgora(); return; }
      if((b = ev.target.closest('[data-ger-ver]'))){ verGeracao(b.getAttribute('data-ger-ver')); return; }
      if((b = ev.target.closest('[data-ger-cancelar]'))){ cancelarGeracao(b.getAttribute('data-ger-cancelar')); return; }
      if((b = ev.target.closest('[data-ger-retomar]'))){ retomarGeracao(b.getAttribute('data-ger-retomar')); return; }
      if(ev.target.closest('[data-nx-receita]')){ if(typeof window._admAbrirPrompt === 'function') window._admAbrirPrompt('news-edicao'); return; }
      if((b = ev.target.closest('[data-nx-vista]'))){ S.vista = b.getAttribute('data-nx-vista'); pintar(); return; }
      if((b = ev.target.closest('[data-tr-sel]'))){ S.trSel = Number(b.getAttribute('data-tr-sel')); pintar(); return; }
      if((b = ev.target.closest('[data-tr-subir]'))){ trSubir(Number(b.getAttribute('data-tr-subir'))); return; }
      if((b = ev.target.closest('[data-tr-apagar]'))){ trApagar(Number(b.getAttribute('data-tr-apagar'))); return; }
      if(ev.target.closest('[data-tr-novo]')){ trNovo(); return; }
      if(ev.target.closest('[data-nx-audio-gerar]')){ audioGerar(); return; }
      if(ev.target.closest('[data-nx-audio-conferir]')){ S.audio = null; S.audioNum = null; audioVerificar(); return; }
      if((b = ev.target.closest('[data-fc-sel]'))){ S.fcSel = Number(b.getAttribute('data-fc-sel')); pintar(); return; }
      if((b = ev.target.closest('[data-fc-subir]'))){ fcSubir(Number(b.getAttribute('data-fc-subir'))); return; }
      if((b = ev.target.closest('[data-fc-apagar]'))){ fcApagar(Number(b.getAttribute('data-fc-apagar'))); return; }
      if(ev.target.closest('[data-fc-novo]')){ fcNovo(); return; }
      if((b = ev.target.closest('[data-tr-gab]'))){ var xg = trSel(); if(xg){ xg.gabarito = b.getAttribute('data-tr-gab') === 'c'; pintar(); trGravar(xg, { gabarito: xg.gabarito }); } return; }
      if((b = ev.target.closest('[data-nx-lang]'))){ S.lang = b.getAttribute('data-nx-lang'); pintar(); if(S.lang !== 'pt' && noticiaSel()) tradAgendar(noticiaSel(), 0); return; }
      if((b = ev.target.closest('[data-nx-subir-n]'))){ subir(Number(b.getAttribute('data-nx-subir-n'))); return; }
      if((b = ev.target.closest('[data-nx-tirar]'))){ tirar(Number(b.getAttribute('data-nx-tirar'))); return; }
      if(ev.target.closest('[data-nx-nova]')){ novaNoticia(); return; }
      if(ev.target.closest('[data-nx-nova-edicao]')){ novaEdicao(); return; }
      if(ev.target.closest('[data-nx-coluna]')){ COL.aberta = true; COL.lang = 'pt'; S.vista = 'noticias'; pintar(); var au = el.querySelector('[data-col="autor"]'); if(au){ au.focus(); au.scrollIntoView({ block: 'center' }); } return; }
      if((b = ev.target.closest('[data-col-lang]'))){ COL.lang = b.getAttribute('data-col-lang'); pintar(); return; }
      if((b = ev.target.closest('[data-col-tirar]'))){ tirarColuna(b); return; }
      if(ev.target.closest('[data-nx-publicar]')){ abrirPublicar(); return; }
      if((b = ev.target.closest('[data-nx-vb-aprovar]'))){ vbAprovar(b.getAttribute('data-nx-vb-aprovar')); return; }
      if((b = ev.target.closest('[data-nx-vb-descartar]'))){ vbStatus(b.getAttribute('data-nx-vb-descartar'), 'descartada'); return; }
      if((b = ev.target.closest('[data-nx-vb-volta]'))){ var vv = (S.vbs || []).filter(function(x){ return String(x.id) === b.getAttribute('data-nx-vb-volta'); })[0]; vbStatus(b.getAttribute('data-nx-vb-volta'), vv && vv.rascunho ? 'rascunho' : 'sugerida'); return; }
      if((b = ev.target.closest('[data-nx-vb-abrir]'))){ if(typeof window.openVerbeteModal === 'function'){ window.openVerbeteModal(b.getAttribute('data-nx-vb-abrir')); vbAoFechar(); } return; }
      if(ev.target.closest('[data-nx-buscar]')){ abrirBuscar(); return; }
      if((b = ev.target.closest('[data-nx-reescrever]'))){ abrirReescrever(Number(b.getAttribute('data-nx-reescrever'))); return; }
      if(ev.target.closest('[data-nx-pronta]')){ marcarPronta(); return; }
    });
    el.addEventListener('keydown', function(ev){
      if(ev.key === 'Enter' && ev.target.hasAttribute && ev.target.hasAttribute('data-nx-item-q')){ ev.preventDefault(); var nk = noticiaSel(); if(nk) buscarItem(nk, ev.target.value); }
    });
    el.addEventListener('input', function(ev){
      var t = ev.target, n = noticiaSel();
      if(t.hasAttribute('data-nx-item-q')){ if(n) (S.itBusca[n.id] || (S.itBusca[n.id] = {})).q = t.value; return; }
      var kft = t.getAttribute('data-ft-campo');
      if(kft){
        var xft = ftSel(); if(!xft) return;
        xft[kft] = t.value;
        if(kft === 'nome'){ var lft = el.querySelector('.nx-item.is-on .nx-item-t'); if(lft){ var pos = xft === S.ftNova ? S.fontes.length : S.fontes.indexOf(xft); lft.textContent = (pos + 1) + '. ' + (t.value.trim() || (xft === S.ftNova ? '(fonte nova, ainda sem gravar)' : '(fonte sem nome)')); } }
        ftAgendar(xft); return;
      }
      var kf = t.getAttribute('data-fc-campo');
      if(kf === 'frente' || kf === 'verso'){
        var xf = fcSel(); if(!xf) return;
        xf[kf] = t.value;
        if(kf === 'frente'){ var lf = el.querySelector('.nx-item.is-on .nx-item-t'); if(lf) lf.textContent = (S.cards.indexOf(xf) + 1) + '. ' + (t.value.trim() || '(card sem pergunta)'); }
        fcAgendar(xf);
        return;
      }
      var kt = t.getAttribute('data-tr-campo');
      if(kt && kt !== 'noticia_id'){
        var xt = trSel(); if(!xt) return;
        xt[kt] = t.value;
        if(kt === 'assertiva'){ var li = el.querySelector('.nx-item.is-on .nx-item-t'); if(li) li.textContent = (S.treine.indexOf(xt) + 1) + '. ' + (t.value.trim() || '(item sem texto)'); }
        if(kt === 'onde'){ var cf = el.querySelector('[data-tr-confere]'), okc = trechoConfere(xt); if(cf){ cf.classList.toggle('nx-erro', okc === false); cf.textContent = okc === false ? 'Este trecho não está no texto em português da notícia escolhida. Copie o trecho do texto, sem mudar nada.' : (okc ? 'O trecho está no texto da notícia.' : 'Cole o trecho do texto da notícia que responde o item.'); } }
        trAgendar(xt); return;
      }
      var kc = t.getAttribute('data-col');
      if(kc && S.ed){
        var c = S.ed.coluna = Object.assign({}, S.ed.coluna || {});
        if(kc === 'autor' || kc === 'sobre' || kc === 'foto') c[kc] = t.value;
        else {
          var Lc = c[COL.lang] = Object.assign({}, c[COL.lang] || {});
          if(kc === 'titulo') Lc.titulo = t.value;
          else Lc.paragrafos = t.value.split(/\n\s*\n/).map(function(x){ return x.trim(); }).filter(Boolean);
        }
        agendarColuna(); return;
      }
      if(!n) return;
      var k = t.getAttribute('data-nx-txt'), doNavegador = /^history/.test(ev.inputType || '');   // o Ctrl+Z do próprio campo não é mudança nova
      if(k){
        if(!doNavegador) lembrar(n, ['textos', 'traducao'], ROT_TXT[k] + (S.lang === 'pt' ? '' : ' em ' + NOME_PT[S.lang]), chaveDoCampo(t));
        n.textos = n.textos || {};
        n.textos[S.lang] = Object.assign({}, n.textos[S.lang] || {});
        n.textos[S.lang][k] = t.value;
        if(k === 'titulo' && S.lang === 'pt'){ var s = el.querySelector('.nx-item.is-on .nx-item-t'); if(s){ var i = S.noticias.indexOf(n); s.textContent = (i === 0 ? 'Manchete · ' : (i + 1) + '. ') + tituloPt(n); } }
        if(S.lang === 'pt'){ if(k === 'texto'){ var ct = el.querySelector('#nxConta'); if(ct) ct.outerHTML = contaHtml(n); } (S.trad[n.id] || (S.trad[n.id] = {})).mexeu = true; tradAgendar(n, TRAD_DIGITANDO); pintarTrad(); }
        agendar(n); return;
      }
      if(t.hasAttribute('data-nx-prova')){ if(!doNavegador) lembrar(n, ['para_prova'], 'o Para a prova', chaveDoCampo(t)); n.para_prova = t.value; agendar(n); return; }
      if((k = t.getAttribute('data-nx-img'))){ if(!doNavegador) lembrar(n, ['imagem'], k === 'legenda' ? 'a legenda da foto' : 'a licença da foto', chaveDoCampo(t)); n.imagem = Object.assign({}, n.imagem || {}); n.imagem[k] = t.value; agendar(n); return; }
      if((k = t.getAttribute('data-nx-fonte'))){
        if(!doNavegador) lembrar(n, ['fontes'], 'a fonte', chaveDoCampo(t));
        var p = k.split('|'), idx = Number(p[0]);
        var fs = (n.fontes || []).slice(0, 2);
        while(fs.length <= idx) fs.push({ nome: '', url: '' });
        fs[idx] = Object.assign({}, fs[idx]); fs[idx][p[1]] = t.value.trim();
        // com a segunda fonte posta pela equipe, a notícia deixa de ser "só fonte oficial"
        if(fs[1] && (fs[1].nome || fs[1].url) && fs[0] && fs[0].so_oficial){
          fs[0] = Object.assign({}, fs[0]); delete fs[0].so_oficial;
          var so = el.querySelector('[data-nx-so-oficial]'); if(so) so.remove();
        }
        // a segunda fonte vazia não fica gravada
        n.fontes = fs.filter(function(f, j){ return j === 0 || f.nome || f.url; });
        agendar(n); return;
      }
    });
    el.addEventListener('change', function(ev){
      var t = ev.target, n = noticiaSel();
      if(t.hasAttribute('data-ft-papel') || t.hasAttribute('data-ft-mat')){
        var xp = ftSel(); if(!xp) return;
        if(t.hasAttribute('data-ft-papel')){
          var pp = t.getAttribute('data-ft-papel'), lp = (xp.papeis || []).filter(function(v){ return v !== pp; });
          if(t.checked) lp.push(pp);
          if(!lp.length){ t.checked = true; marcarGravado('Cada fonte precisa servir para alguma coisa: marque pelo menos um uso', true); return; }
          xp.papeis = PAPEIS.map(function(p){ return p[0]; }).filter(function(v){ return lp.indexOf(v) >= 0; });
          if(xp === S.ftNova) ftAgendar(xp); else ftGravar(xp, { papeis: xp.papeis });
        } else {
          var mid = Number(t.getAttribute('data-ft-mat')), lm = (xp.subject_ids || []).filter(function(v){ return v !== mid; });
          if(t.checked) lm.push(mid);
          xp.subject_ids = lm;
          if(xp === S.ftNova) ftAgendar(xp); else ftGravar(xp, { subject_ids: lm });
        }
        return;
      }
      if(t.hasAttribute('data-col-prof') && S.ed){
        var pf = (COL.profs || []).filter(function(x){ return String(x.id) === t.value; })[0];
        if(pf){ var cc = S.ed.coluna = Object.assign({}, S.ed.coluna || {}); cc.autor = pf.name; cc.sobre = pf.role || cc.sobre || ''; cc.foto = pf.photo_url || ''; cc.professor_id = pf.id; pintar(); agendarColuna(); }
        return;
      }
      if(t.getAttribute('data-fc-campo') === 'noticia_id'){ var xc = fcSel(); if(xc){ xc.noticia_id = t.value ? Number(t.value) : null; fcGravar(xc, { noticia_id: xc.noticia_id }); } return; }
      if(t.getAttribute('data-tr-campo') === 'noticia_id'){ var xn = trSel(); if(xn){ xn.noticia_id = t.value ? Number(t.value) : null; pintar(); trGravar(xn, { noticia_id: xn.noticia_id }); } return; }
      if(!n) return;
      if(t.hasAttribute('data-nx-dia')){ lembrar(n, ['data'], 'o dia do fato'); n.data = t.value || null; agendar(n); return; }
      if(t.hasAttribute('data-nx-mat')){
        var id = Number(t.getAttribute('data-nx-mat')), ids = (n.subject_ids || []).filter(function(x){ return x !== id; });
        lembrar(n, ['subject_ids'], 'as matérias');
        if(t.checked) ids.push(id);
        n.subject_ids = ids; agendar(n); return;
      }
      if(t.hasAttribute('data-nx-foto')){
        lembrar(n, ['imagem'], t.value ? 'a troca da foto' : 'tirar a foto');
        guardaFoto(n.imagem);
        // cada foto volta com a legenda e a licença dela; a que não tem fica com os campos vazios, para escrever
        n.imagem = t.value ? Object.assign({}, S.fotoInfo[t.value] || {}, { url: t.value }) : {};
        pintar(); gravarNoticia(n, { imagem: n.imagem }); return;
      }
      if(t.hasAttribute('data-nx-subir') && t.files && t.files[0]){ var f = t.files[0]; t.value = ''; subirFoto(n, f); }
    });
    // saiu do campo: a próxima digitação é outra mudança, e os outros idiomas podem se atualizar
    el.addEventListener('focusout', function(ev){
      var t = ev.target; if(!t.getAttribute) return;
      S.desf.forEach(function(x){ x.aberta = false; });
      if(t.hasAttribute('data-nx-txt') && S.lang === 'pt' && noticiaSel()) tradAgendar(noticiaSel(), TRAD_SAIU);
    });
    document.addEventListener('keydown', teclaDesfazer);
  }

  function abrir(el){
    if(!el || !sb()) return;
    estiloUma();
    S.el = el;
    ligar(el);
    carregar(S.numero);
  }

  window.NewsAdmin = { abrir: abrir };
})();
