// "Baixar texto para estudo" com layout: junta a unidade (texto, resumo, grifos, oculto, comentários, caderno),
// escolhe a folha da matéria e abre a janela com as páginas A4 prontas para salvar em PDF ou imprimir.
// index.html chama: const M = await import('./texto/motor.js?v=N'); await M.baixar({ unit, materia, modulo, quem, modo, capa, equipe, w })
const V = new URL(import.meta.url).search;
const B = await import('./base.js' + V), { paginador, arruma } = await import('./paginas.js' + V);
const T = await import('./treinos.js' + V);
const { esc, limpa, curta, uri, qr, ICO, HL, HLCSS, BASE, FONTES, LOGO } = B;

// ── que folha é a desta matéria (e, nas Histórias e na Geografia, a deste módulo)
export function tema(materia, modulo){
  const m = materia || '', d = modulo || '';
  if(/^Hist[óo]ria (do Brasil|Mundial)/i.test(m)) return 'historia';
  if(/^Pol[íi]tica Internacional/i.test(m)) return 'pi';
  if(/^Economia/i.test(m)) return 'economia';
  if(/^Geografia/i.test(m)) return 'geografia';
  if(/^Direito Internacional P/i.test(m) || (/^Direito/i.test(m) && /Internacional P/i.test(d))) return 'tratado';
  if(/^Direito/i.test(m)) return 'autos';
  if(/^L[íi]ngua /i.test(m)) return 'correio';
  return 'azulejo'; }

// a miniatura da escolha (janela.js): uma por tema e, nas Histórias, por módulo
export const miniatura = (materia, modulo) => { const t = tema(materia, modulo); return t === 'historia' ? 'historia-' + moduloHistoria(materia, modulo) : t; };
export function moduloHistoria(materia, modulo){ const d = modulo || ''; if(/Brasil/i.test(materia)) return /Rep[úu]blica/i.test(d) ? 'republica' : /Imp[ée]rio/i.test(d) ? 'imperio' : 'colonia';
  return /Expans|1848\s*[-–]/i.test(d) ? 'expansao' : /Cataclism|1914\s*[-–]/i.test(d) ? 'cataclismo' : /Bipolar|Descoloniz|1945\s*[-–]/i.test(d) ? 'bipolaridade' : /Trajet/i.test(d) ? 'trajetorias' : 'revolucoes'; }

// ── leitura do conteúdo
const TX = new Set(['text', 'keypoints']), TB = new Set(['tables', 'table']), NAP = new Set(['image', 'video', 'gallery', 'artefact']);
const campo = (b, k) => b[k] != null ? b[k] : (b.content && b.content[k]);
const semFim = s => limpa(s).replace(/[.\s]+$/, '');
let API = {}; const drive = u => API.imagem ? API.imagem(u) : (u || '');
// "11 de dezembro de 2026", para o comentário que traz a data por extenso
const porExtenso = ts => { const d = new Date(ts); return isNaN(d) ? '' : (d.getDate() === 1 ? '1º' : d.getDate()) + ' de ' + d.toLocaleDateString('pt-BR', { month: 'long' }) + ' de ' + d.getFullYear(); };
const dataHora = ts => { try{ const d = new Date(ts); return isNaN(d) ? ['', ''] : [d.toLocaleDateString('pt-BR'), d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })]; }catch(_){ return ['', '']; } };
const temTexto = b => b.type === 'keypoints' ? (b.items || []).some(i => limpa(i.body || i.title)) : (b.paragraphs || []).some(p => limpa(p.content)) || !!limpa(b.html);

// as tabelas de referência de um bloco; o Apêndice leva só elas (e o texto que houver): sem galeria, mapas nem quadros
const quadros = b => [].concat(campo(b, 'items') || campo(b, 'tables') || []).filter(t => t && (t.rows || []).some(r => Array.isArray(r) && r.length));
const ehApendice = t => /^[\d\s.)–-]*ap[êe]ndice\b/i.test(limpa(t));
// as seções que têm o que ler; a videoaula de uma seção só de vídeo entra no começo da seção seguinte
function secoes(unit, lingua){
  const S = []; let solto = []; const extra = b => lingua && (T.ehTreino(b) || T.ehQuestoes(b));
  (unit.groups || []).forEach(g => { const ap = ehApendice(g.title), bl = (g.blocks || []).filter(b => b && (TX.has(b.type) ? temTexto(b) : TB.has(b.type) ? quadros(b).length : extra(b) || (NAP.has(b.type) && (!ap || b.type === 'video'))));
    if(!bl.length) return; if(!bl.some(b => TX.has(b.type) || TB.has(b.type))){ solto.push(...bl.filter(b => b.type === 'video' || extra(b))); return; }
    if(ap && solto.length && S.length){ S[S.length - 1].blocos.push(...solto); solto = []; }
    S.push({ titulo: limpa(g.title) || 'Seção', apendice: ap, blocos: solto.concat(bl) }); solto = []; });
  if(!S.some(s => s.blocos.some(b => TX.has(b.type)))) return [];
  if(solto.length) S[S.length - 1].blocos.push(...solto);
  // "1. Título", "1) Título" ou "Título": o número sai do texto; sem número em nenhuma, conta
  const tem = S.some(s => !s.apendice && /^\d+\s*[.)–-]/.test(s.titulo)), corpo = S.filter(s => !s.apendice), fim = corpo[corpo.length - 1]; let k = 0;
  S.forEach((s, i) => { const m = s.titulo.match(/^(\d+)\s*[.)–-]\s*(.+)$/); s.num = s.apendice ? '' : m ? String(+m[1]) : tem ? '' : String(++k); s.nome = m ? m[2] : s.titulo; s.n = i + 1; s.ultima = s === fim; });
  return S; }

// ── o texto no formato da folha: tira o que é só da tela e troca grifo, oculto e caixas pelo desenho do papel
let corLivre = {};
function pedacoVeu(txt, czk, v, inicio){ let h = '', i = 0; const n = Math.max(4, txt); for(let r = n; r > 0; r -= 22, i++) h += (i ? '<wbr>' : '') + '<span class="cz z' + v % 4 + '" style="width:' + (Math.min(r, 22) * czk).toFixed(1) + 'mm"></span>'; return h; }
function trataTexto(raiz, op, veus){
  raiz.querySelectorAll('[data-fora-do-texto],script,style,button,iframe,audio,video').forEach(x => x.remove());
  if(!op.equipe) raiz.querySelectorAll('img').forEach(x => x.remove());
  raiz.querySelectorAll('.frag-term,.gl-term').forEach(x => x.replaceWith(...x.childNodes));
  raiz.querySelectorAll('div[style*="background-color"]').forEach(x => { if(x.closest('table')) return; x.removeAttribute('style'); x.className = 'tx-cx'; x.setAttribute('data-junto', ''); });
  raiz.querySelectorAll('[style]').forEach(x => { if(x.closest('.ubq-math,.katex')) return; const c = x.style.getPropertyValue('--hl-base'), al = x.style.textAlign; x.removeAttribute('style'); if(c) x.setAttribute('data-base', c); if(al === 'center') x.style.textAlign = 'center'; });
  raiz.querySelectorAll('[contenteditable],[onclick]').forEach(x => { x.removeAttribute('contenteditable'); x.removeAttribute('onclick'); });
  // grifos: a mesma marcação mantém o mesmo traço de caneta, mesmo partida em pedaços
  const traco = {}; let nt = op.traco || 0; const vis = {};
  raiz.querySelectorAll('.hl-mark').forEach(x => { const cor = x.getAttribute('data-hl-color') || 'yellow', id = x.getAttribute('data-hl-id') || ('s' + nt);
    if(cor === 'veil'){ let g = vis[id]; if(!g) g = vis[id] = { partes: [], dica: x.getAttribute('data-hl-hint') || '' }; g.partes.push(x); return; }
    if(traco[id] == null) traco[id] = nt++ % 3; const m = x.ownerDocument.createElement('mark'); let cl = cor;
    if(cor[0] === '#'){ cl = 'x' + cor.slice(1).toLowerCase(); corLivre[cl] = x.getAttribute('data-base') || cor; } else if(!HL[cor] && cor !== 'underline') cl = 'yellow';
    m.className = 'hl hl-' + cl + ' v' + traco[id]; m.append(...x.childNodes); x.replaceWith(m); });
  op.traco = nt;
  Object.values(vis).forEach(g => { const resp = g.partes.map(p => p.innerHTML).join(' ').trim(); if(!limpa(resp)){ g.partes.forEach(p => p.remove()); return; } veus.push(resp); const k = veus.length;
    g.partes.forEach((p, i) => { const s = p.ownerDocument.createElement('span'), tam = p.querySelector('.ubq-math,.katex') ? 8 : limpa(p.textContent).length; s.className = 'cz-g'; s.innerHTML = pedacoVeu(tam, op.czk || 1.75, k - 1) + (i === g.partes.length - 1 ? '<span class="cz-n">' + k + '</span>' + (g.dica ? ' <span class="cz-d">' + esc(g.dica) + '</span>' : '') : ''); if(tam > 22) s.style.whiteSpace = 'normal'; p.replaceWith(s); }); });
  raiz.querySelectorAll('p,li').forEach(p => { if(!limpa(p.textContent) && !p.querySelector('img,.cz,.ubq-math,.katex')) p.remove(); });
  return raiz; }

// ── os comentários do aluno: ao lado do trecho comentado; os compridos, na largura do texto, logo abaixo
function notas(raiz, unit, op){
  const L = ((window.Store && Store.get() && Store.get().notes) || []).filter(n => String(n.unitId) === String(unit.id) && limpa(n.body) && (n.quote || n.paragraphId)).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const norm = s => limpa(s).toLowerCase(), soma = new Map(); let k = 0;
  L.forEach(n => {
    let par = null; const bl = n.blockId && raiz.querySelector('#block-' + CSS.escape(String(n.blockId)));
    if(n.paragraphId) par = (bl || raiz).querySelector('[data-paragraph-id="' + CSS.escape(String(n.paragraphId)) + '"]') || raiz.querySelector('[data-paragraph-id="' + CSS.escape(String(n.paragraphId)) + '"]');
    if(!par && n.quote){ const q = norm(n.quote).slice(0, 40), acha = r => [...r.querySelectorAll('.tb-paragraph,.tx-kp-i')].find(p => norm(p.textContent).includes(q)); par = (bl && acha(bl)) || acha(raiz); }
    if(!par) return;
    const cit = n.quote ? grifaCitacao(par, n.quote) : null, [data, hora] = dataHora(n.createdAt); k++;
    let alvo = cit ? cit : par.querySelector('p,ul,ol,table'); while(alvo && alvo.parentElement !== par) alvo = alvo.parentElement; if(!alvo) alvo = par.lastElementChild || par;
    const txt = String(n.body).trim(), usado = soma.get(alvo) || 0, largo = par.matches('.tx-kp-i') || alvo.matches('table,.tx-cx,.tx-larga') || txt.length > 320 || usado + txt.length > 420; soma.set(alvo, usado + (largo ? 0 : txt.length + 60));
    const cx = raiz.ownerDocument.createElement('div'); cx.innerHTML = op.nota({ data, hora, dia: data, extenso: porExtenso(n.createdAt), autor: op.autor, texto: txt, n: k, largo }); const el = cx.firstElementChild; if(largo) el.classList.add('lg');
    if(largo) alvo.after(el); else alvo.before(el); }); }
// 19/12/2026: a nota ao lado é um float, e um float nunca fica mais alto que outro float anterior. Com duas ou mais notas
// empilhadas antes do parágrafo com capitular, a capitular (também um float) caía na altura da última nota: o "E" de "Em"
// descia para a 4ª linha. Juntas numa caixa só, as notas viram UM float que começa na 1ª linha, e a capitular fica no alto.
// (Pôr as notas dentro do <p> não serve: algumas têm <div>, e ao remontar o HTML o navegador fecha o parágrafo ali.)
function notasDaCapitular(p){
  const ns = []; for(let x = p.previousElementSibling; x && x.matches('.tx-nota:not(.lg)'); x = x.previousElementSibling) ns.unshift(x);
  if(ns.length < 2) return;
  const g = p.ownerDocument.createElement('div'); g.className = 'tx-notas'; g.setAttribute('data-atomo', ''); g.setAttribute('data-titulo', '');
  ns[0].before(g); g.append(...ns); }
function grifaCitacao(par, citacao){
  const q = String(citacao).replace(/\s+/g, ' ').trim(); if(q.length < 2) return null; const w = document.createTreeWalker(par, 4, { acceptNode: x => x.parentElement.closest('.tx-nota,.katex') ? 2 : 1 }), nos = []; let full = '', mapa = [];
  for(let x = w.nextNode(); x; x = w.nextNode()){ nos.push(x); for(let i = 0; i < x.data.length; i++){ const c = /\s/.test(x.data[i]) ? ' ' : x.data[i]; if(c === ' ' && full.endsWith(' ')) continue; full += c; mapa.push([x, i]); } }
  let at = full.indexOf(q); if(at < 0) at = full.toLowerCase().indexOf(q.toLowerCase()); let fim = at + q.length; if(at < 0){ const c = q.slice(0, 30); at = full.indexOf(c); if(at < 0) return null; fim = at + c.length; }
  const a = mapa[at], z = mapa[fim - 1]; let prim = null; const i0 = nos.indexOf(a[0]), i1 = nos.indexOf(z[0]);
  for(let i = i1; i >= i0; i--){ const x = nos[i], de = i === i0 ? a[1] : 0, ate = i === i1 ? z[1] + 1 : x.data.length; if(de >= ate || !x.data.slice(de, ate).trim()) continue; if(x.parentElement.closest('.hl,.cz-g')){ prim = x.parentElement; continue; }
    const r = document.createRange(); r.setStart(x, de); r.setEnd(x, ate); const s = document.createElement('span'); s.className = 'tx-mk'; try{ r.surroundContents(s); prim = s; }catch(_){} }
  return prim; }

// ── os blocos que ficam na plataforma: uma linha com o link (a cópia da equipe leva a figura)
const aviso = (tipo, href, html, q) => '<a class="tx-va' + (tipo === 'video' ? '' : ' fi') + '" data-atomo' + (href ? ' href="' + esc(href) + '"' : '') + '><span class="ic">' + ICO[tipo] + '</span><span class="t">' + html + '</span>' + (q ? '<span class="q">' + q + '</span>' : '') + '</a>';
function naPlataforma(b, href, op, conta, t){
  if(b.type === 'image'){ const u = drive(campo(b, 'url')); if(!u) return ''; conta.fig++; const cap = campo(b, 'caption') || '', tit = semFim(b.title) || semFim(cap).slice(0, 90) || 'Imagem';
    if(!op.equipe) return aviso('figura', href, '<b>Figura ' + conta.fig + '.</b> ' + esc(tit) + '. <i>Veja na plataforma.</i>');
    return figura(t, { url: u, title: tit, caption: legenda(cap) }, conta.fig); }
  if(b.type === 'gallery'){ const I = (campo(b, 'images') || []).filter(i => i && i.url); if(!I.length) return '';
    if(!op.equipe){ const n0 = conta.fig + 1; conta.fig += I.length; const tits = I.map(i => semFim(i.title || i.caption || i.alt)).filter(Boolean); return aviso('figura', href, '<b>Figura' + (I.length > 1 ? 's ' + n0 + ' a ' + conta.fig : ' ' + n0) + '.</b> ' + esc(semFim(b.title) || curta(tits.join('; '), 150) || 'Galeria de imagens') + '. <i>Veja na plataforma.</i>'); }
    return I.map(i => { conta.fig++; return figura(t, { url: drive(i.url), title: semFim(i.title || i.caption || b.title) || 'Imagem', caption: legenda((i.description || '') + (i.reference ? ' <em>' + esc(i.reference) + '</em>' : '')) }, conta.fig); }).join(''); }
  if(b.type === 'video'){ if(!String(campo(b, 'url') || '').trim()) return '';   // vídeo que ainda não foi posto ("Em breve")
    const pr = (campo(b, 'presenters') || []).map(p => p && p.name).filter(Boolean), com = pr.length ? pr.join(pr.length > 2 ? ', ' : ' e ') : limpa(campo(b, 'presenter'));
    return aviso('video', href, '<u>Videoaula</u><b>' + esc(semFim(b.title) || 'Assista à aula desta parte') + '</b>' + (com ? 'com ' + esc(com) + '. ' : '') + '<i>Assista na plataforma.</i>', href ? qr(href) : ''); }
  return aviso('figura', href, '<b>Quadro interativo.</b> ' + esc(semFim(b.title) || 'Desta parte do texto') + '. <i>Abra na plataforma.</i>'); }
// o bloco de tabelas sai inteiro: o nome de cada uma, o cabeçalho, as linhas e a observação
function tabelaHtml(t){ const san = (window.LearningBlocks && LearningBlocks.sanitizeRichHTML) || esc, n = (c, k) => Math.max(1, parseInt(c && c[k], 10) || 1), cab = t.columns || [];
  const cel = c => c && c.hidden ? '' : '<td' + (n(c, 'rowspan') > 1 ? ' rowspan="' + n(c, 'rowspan') + '"' : '') + (n(c, 'colspan') > 1 ? ' colspan="' + n(c, 'colspan') + '"' : '') + '>' + san(c == null ? '' : typeof c === 'object' ? c.html || '' : String(c)) + '</td>';
  const L = t.rows.filter(Array.isArray), nota = limpa(t.notes) ? '<div class="tx-tn">' + san(t.notes) + '</div>' : '';
  return '<div class="tx-tab' + (nota ? ' com' : '') + '"' + (L.length < 10 ? ' data-junto' : '') + '><table>' + (limpa(t.title) ? '<caption>' + esc(limpa(t.title)) + '</caption>' : '') + (cab.some(c => limpa(c)) ? '<thead><tr>' + cab.map(c => '<th>' + san(c) + '</th>').join('') + '</tr></thead>' : '') + '<tbody>' + L.map(r => '<tr>' + r.map(cel).join('') + '</tr>').join('') + '</tbody></table>' + nota + '</div>'; }
const legenda = h => { const d = document.createElement('div'); d.innerHTML = String(h || ''); d.querySelectorAll('script,style,img,iframe').forEach(x => x.remove()); d.querySelectorAll('[style]').forEach(x => x.removeAttribute('style')); return d.innerHTML.replace(/<\/p>\s*<p[^>]*>/g, ' ').replace(/<\/?p[^>]*>/g, ''); };
const figura = (t, x, n) => (t.fig ? t.fig({ ...x, title: esc(x.title) }, n) : '<figure class="tx-f"><img src="' + esc(x.url) + '"><figcaption><b>Figura ' + n + '. ' + esc(x.title) + '</b>' + x.caption + '</figcaption></figure>').replace('<figure', '<figure data-atomo');

// ── a unidade inteira, já com as marcas do aluno → o HTML de cada seção
async function conteudo(unit, S, op, t){
  const todos = S.flatMap(s => s.blocos), lang = b => (API.lingua ? API.lingua(b) : '') || '';
  const cx = document.createElement('div'); cx.style.cssText = 'position:fixed;left:-99999px;top:0;width:680px'; cx.setAttribute('aria-hidden', 'true');
  cx.innerHTML = todos.map(b => b.type === 'text' ? '<div id="block-' + esc(b.id) + '"><div class="tb-body"' + lang(b) + '>' + (b.paragraphs ? API.paragrafos(b.paragraphs, b.topics, b.tags) : (b.html || '')) + '</div></div>' : b.type === 'keypoints' ? '<div id="block-' + esc(b.id) + '"><div class="tb-kp">' + (b.items || []).filter(i => limpa(i.body || i.title || i.label)).map(i => '<div class="tx-kp-i"><h4>' + esc(limpa(i.label || i.title)) + '</h4>' + (i.label && i.title ? '<p><strong>' + esc(i.title) + '</strong></p>' : '') + (i.body || '') + '</div>').join('') + '</div></div>' : TB.has(b.type) ? '<div id="block-' + esc(b.id) + '">' + quadros(b).map(tabelaHtml).join('') + '</div>' : '').join('');
  document.body.appendChild(cx);
  try{
    const mat = !!(window.UbqMath && UbqMath.tem(cx.textContent)); if(mat){ try{ await UbqMath.carregar(); UbqMath.renderEm(cx); }catch(e){ console.warn('[baixar texto] fórmulas:', e); } }
    try{ if(window._restoreHighlightsForUnit) window._restoreHighlightsForUnit(unit.id, cx, todos); }catch(e){ console.warn('[baixar texto] grifos:', e); }
    if(mat) try{ UbqMath.achatar(cx); }catch(e){ console.warn('[baixar texto] fórmulas:', e); }
    const conta = { fig: 0 }, doBloco = b => cx.querySelector('#block-' + CSS.escape(String(b.id)));
    S.forEach(s => { s.veus = []; s.blocos.forEach(b => { const r = (TX.has(b.type) || TB.has(b.type)) && doBloco(b); if(r) trataTexto(r, op, s.veus); }); });
    try{ notas(cx, unit, op); }catch(e){ console.warn('[baixar texto] comentários:', e); }
    // o endereço de cada bloco sai do número da unidade no banco; na árvore ela é "u732"
    const idBanco = window.Util && Util.unitDbId ? Util.unitDbId(unit) : unit.id;
    const origem = location.origin + location.pathname.replace(/[^/]*$/, ''), link = b => { try{ const h = window._blocoHref ? window._blocoHref(idBanco, null, b.id) : ''; return h ? origem + h : ''; }catch(_){ return ''; } };
    const blocos = new Map((unit.groups || []).flatMap(g => g.blocks || []).map(b => [String(b.id), b])); let nt = 0;
    S.forEach(s => { let h = ''; s.gabs = []; let abriu = false; s.blocos.forEach(b => { const r = (TX.has(b.type) || TB.has(b.type)) && doBloco(b);
        if(b.type === 'keypoints' && r) h += '<section class="tx-kp"><h3 class="tx-kp-t">' + (s.apendice && limpa(b.title) ? esc(limpa(b.title)) : t.kpt || 'UbiResumo') + '</h3>' + (b.intro ? '<p>' + esc(limpa(b.intro)) + '</p>' : '') + r.firstElementChild.innerHTML + '</section>';
        else if(b.type === 'text' && r){ const ti = limpa(b.title), igual = !ti || ti === s.titulo || ti === s.nome, corpo = r.firstElementChild; intertitulos(corpo); if(t.capit){ const p = corpo.querySelector(':scope>.tb-paragraph:first-child>p,:scope>.tx-int:first-child+.tb-paragraph>p'); if(p && p.textContent.length > 170 && /^[\s“"'(]*[A-Za-zÀ-ú]/.test(p.textContent)){ p.classList.add('capit'); notasDaCapitular(p); } }
          h += (igual ? '' : '<h3 class="tx-sub">' + esc(ti).replace(/^([\d.]+)\s/, '<span>$1</span> ') + '</h3>') + '<div class="tx-c"' + (corpo.lang ? ' lang="' + esc(corpo.lang) + '"' : '') + '>' + corpo.innerHTML + '</div>'; }
        else if(TB.has(b.type)){ if(r) h += '<h3 class="tx-sub">' + esc(limpa(b.title) || 'Tabelas') + '</h3>' + r.innerHTML; }
        else if(T.ehTreino(b)){ const x = T.treino(b, ++nt, blocos), l = link(b); if(x.gab) s.gabs.push(x.gab);
          if(!abriu){ abriu = true; h += '<h3 class="tx-sub tr-t">Treinos</h3>' + aviso('treino', l, '<b>Faça também na plataforma.</b> Lá cada resposta é corrigida, com a explicação e o atalho para rever a regra. <i>Abra na plataforma.</i>', l ? qr(l) : '').replace('data-atomo', 'data-atomo data-titulo'); }
          h += x.html; }
        else if(T.ehQuestoes(b)){ if(s.n === 1 && !s.num && API.textos) h += T.textoAbertura(API.textos(b), op.idioma);
          const n = API.questoes ? API.questoes(b) : 0, l = link(b); if(n) h += aviso('questoes', l, '<b>' + esc(semFim(b.title) || 'Questões') + '.</b> ' + n + (n > 1 ? ' itens' : ' item') + ' com gabarito comentado. <i>Resolva na plataforma.</i>', l ? qr(l) : ''); }
        else h += naPlataforma(b, link(b), op, conta, t); });
      s.html = h; });
    return { mat }; }
  finally{ cx.remove(); } }

// parágrafo que só tem título ("1.1. A crise financeira…") é o subtítulo dos seguintes: vai na coluna do texto, não na margem, onde ficaria por cima do título do parágrafo de baixo
function intertitulos(corpo){ corpo.querySelectorAll(':scope>.tb-paragraph').forEach(p => { const h = p.querySelector(':scope>.tb-para-title'); if(!h) return; const resto = [...p.childNodes].filter(x => x !== h);
  if(resto.some(x => (x.nodeType !== 1 || !x.matches('.tx-nota')) && (limpa(x.textContent) || (x.nodeType === 1 && (x.matches('img,table,hr') || x.querySelector('img,table,svg')))))) return;
  h.classList.add('tx-int'); h.innerHTML = h.innerHTML.replace(/^\s*(\d[\d.]*)\s/, '<span>$1</span> '); p.replaceWith(h, ...resto.filter(x => x.nodeType === 1 && x.matches('.tx-nota'))); }); }

// o caderno do aluno nesta unidade, como foi escrito
function caderno(unit){
  let b = ''; try{ const L = (window.Store && Store.listCadernos) ? Store.listCadernos() : []; const r = L.find(c => String(c.unitId) === String(unit.id)); b = (r && r.body) || ''; }catch(_){} if(!b.trim()) return '';
  const d = document.createElement('div'); d.innerHTML = b; d.querySelectorAll('script,style,iframe,button').forEach(x => x.remove()); if(!limpa(d.textContent) && !d.querySelector('img')) return '';
  d.querySelectorAll('*').forEach(x => { [...x.attributes].forEach(a => { if(/^on|contenteditable/i.test(a.name)) x.removeAttribute(a.name); }); });
  d.querySelectorAll('.hl-mark').forEach((x, i) => { const cor = x.getAttribute('data-hl-color') || 'yellow', base = x.style.getPropertyValue('--hl-base'), m = document.createElement('mark'); let cl = cor === 'veil' ? 'gray' : cor; if(cl[0] === '#'){ cl = 'x' + cor.slice(1).toLowerCase(); corLivre[cl] = base || cor; } else if(!HL[cl] && cl !== 'underline') cl = 'yellow'; m.className = 'hl hl-' + cl + ' v' + i % 3; m.append(...x.childNodes); x.replaceWith(m); });
  return '<div class="tx-cad">' + d.innerHTML + '</div>'; }

// ── a Cronologia da unidade: um acontecimento por data, no máximo oito, espalhados ("Datas para guardar": a data vem escrita, o aluno conta o que aconteceu)
export function datas(unit){
  const E = []; (unit.groups || []).forEach(g => (g.blocks || []).forEach(b => { if(b && /^timelines?$/.test(b.type)) (campo(b, 'items') || []).forEach(t => (t.entries || []).forEach(e => E.push([limpa(e.year), limpa(e.title)]))); }));
  const vis = new Set(), L = E.filter(([a, t]) => { const ano = (a.match(/\d{3,4}/) || [])[0]; if(!ano || !t || a.length > 26 || vis.has(a)) return false; vis.add(a); return true; });
  // a unidade pode ter várias cronologias: as datas saem na ordem do tempo
  const ano = a => { const x = +a.match(/\d{3,4}/)[0]; return /a\.?\s?c\b/i.test(a) ? -x : x; }; L.sort((x, y) => ano(x[0]) - ano(y[0]));
  if(L.length < 4) return []; if(L.length <= 8) return L; return Array.from({ length: 8 }, (_, i) => L[Math.round(i * (L.length - 1) / 7)]); }

// a fórmula não se separa do parêntese nem da vírgula que encosta nela
function colaFormulas(raiz, doc){ raiz.querySelectorAll('.katex').forEach(k => { if(k.closest('.katex-display')) return; let e = k; while(e.parentElement && e.parentElement.matches('.ubq-math') && e.parentElement.children.length === 1) e = e.parentElement;
  const a = e.previousSibling, b = e.nextSibling, p = a && a.nodeType === 3 && /[([“"]$/.exec(a.data), s = b && b.nodeType === 3 && /^[)\]”",.;:!?]+/.exec(b.data); if((!p && !s) || e.getBoundingClientRect().width > 170) return;
  const j = doc.createElement('span'); j.className = 'tx-nb'; e.before(j); if(p){ a.data = a.data.slice(0, -1); j.append(p[0]); } j.append(e); if(s){ b.data = b.data.slice(s[0].length); j.append(s[0]); } }); }

// ── tabelas no tamanho certo: a largura de cada coluna sai da palavra mais comprida, medida na letra da folha
function tabelas(raiz, w){
  const doc = w.document, ctx = doc.createElement('canvas').getContext('2d'), mm = 96 / 25.4;
  raiz.querySelectorAll('table').forEach(t => { if(t.closest('.tx-cad') && !t.rows.length) return;
    const cap = t.caption, R = [...t.rows], grade = []; let nc = 0;
    R.forEach((r, i) => { grade[i] = grade[i] || []; let c = 0; [...r.cells].forEach(q => { while(grade[i][c]) c++; for(let a = 0; a < q.rowSpan; a++) for(let b = 0; b < q.colSpan; b++){ (grade[i + a] = grade[i + a] || [])[c + b] = { q, dono: !a && !b, so: q.colSpan === 1 }; } c += q.colSpan; }); nc = Math.max(nc, grade[i].length); });
    if(!nc) return t.remove(); ['class', 'border', 'width', 'cellpadding', 'cellspacing'].forEach(a => t.removeAttribute(a)); t.querySelectorAll('colgroup').forEach(x => x.remove()); R.forEach(r => { r.removeAttribute('class'); [...r.cells].forEach(q => ['width', 'height', 'class', 'bgcolor', 'align', 'valign'].forEach(a => q.removeAttribute(a))); });
    // cabeçalho: o que a tabela já diz ou a primeira linha toda de títulos
    let th = t.tHead; if(!th && R.length > 1 && [...R[0].cells].every(q => q.tagName === 'TH')){ th = t.createTHead(); th.appendChild(R[0]); } if(!t.tBodies.length) t.createTBody(); const tb = t.tBodies[0]; [...t.tBodies].slice(1).forEach(x => { tb.append(...x.rows); x.remove(); }); if(t.tFoot){ tb.append(...t.tFoot.rows); t.tFoot.remove(); }
    const nh = th ? th.rows.length : 0, larga = nc >= 6 || (nc === 5 && limpa(t.textContent).length > 700); t.className = 'tx-t' + (larga ? ' larga' : '');
    const num = [], min = [], pede = [], linha = R.map(() => []), borda = (larga ? 4.4 : 6) * mm;
    for(let c = 0; c < nc; c++){ const v = grade.map((l, i) => l[c] && l[c].dono && l[c].so ? [l[c].q, i] : null).filter(Boolean), tx = q => limpa(q.querySelector('.katex') ? q.textContent.slice(0, 12) : q.textContent), cor = v.filter(x => x[1] >= nh);
      num[c] = cor.length > 0 && cor.filter(([q]) => /^[-–−+]?[\d.,%R$ ]*( ?\(\S+\))?$|^[–-]$/.test(tx(q)) || (q.querySelector('.katex') && tx(q).length < 10)).length >= cor.length * .8;
      cor.forEach(([q]) => { if(num[c]) q.classList.add('n'); else if(c === 0) q.classList.add('r'); });
      let m = 0, p = 1; v.forEach(([q, i]) => { const cs = w.getComputedStyle(q); ctx.font = (q.tagName === 'TH' ? '600 ' : '500 ') + cs.fontSize + ' ' + cs.fontFamily; const fo = [...q.querySelectorAll('.katex')].map(x => (x.closest('.tx-nb') || x).getBoundingClientRect().width), k = Math.max(0, ...fo), tt = limpaKatex(q);
        if(q.rowSpan === 1) linha[i][c] = ctx.measureText(tt).width + fo.reduce((a, x) => a + x, 0); tt.split(/[\s-]+/).forEach(x => { m = Math.max(m, ctx.measureText(x).width); }); m = Math.max(m, k) ; p = Math.max(p, Math.sqrt(tt.length)); }); min[c] = m + borda; pede[c] = p; }
    const pai = t.parentElement, L = pai.clientWidth - parseFloat(w.getComputedStyle(pai).paddingLeft) - parseFloat(w.getComputedStyle(pai).paddingRight) + (larga && t.closest('.tx-c') && !t.closest('.tx-cx') ? 31 * mm : 0), soma = min.reduce((a, b) => a + b, 0), sp = pede.reduce((a, b) => a + b, 0) || 1;
    if(soma > L) t.classList.add('aperta'); let sobra = Math.max(0, L - soma); const W = min.slice(), passo = sobra / 48, altura = () => linha.reduce((s, l) => { let h = 1, z = 0; l.forEach((x, c) => { const n = x / Math.max(8, W[c] - borda); h = Math.max(h, n); z += n; }); return s + h + z * .02; }, 0);
    for(let k = 0, h = altura(); k < 48 && passo > .5; k++){ let boa = -1, melhor = h - 1e-4; for(let c = 0; c < nc; c++){ W[c] += passo; const x = altura(); W[c] -= passo; if(x < melhor){ melhor = x; boa = c; } } if(boa < 0 || linha.every(l => l.every((x, c) => x <= W[c] - borda))) break; W[boa] += passo; sobra -= passo; h = melhor; }
    const peso = W.map((x, c) => x + sobra * pede[c] / sp), tot = peso.reduce((a, b) => a + b, 0), cg = doc.createElement('colgroup'); peso.forEach(p => { const x = doc.createElement('col'); x.style.width = (p / tot * 100).toFixed(2) + '%'; cg.appendChild(x); }); t.insertBefore(cg, t.firstChild);
    [...tb.rows].forEach((r, i) => r.classList.add(i % 2 ? 'p' : 'i'));
    const fora = []; if(cap){ const l = doc.createElement('div'); l.className = 'tx-leg'; l.append(...cap.childNodes); cap.remove(); if(limpa(l.textContent)) fora.push(l); }
    if(larga && t.closest('.tx-c') && !t.closest('.tx-cx')){ const d = doc.createElement('div'); d.className = 'tx-larga'; t.replaceWith(d); d.append(...fora, t); if(R.length < 10) d.setAttribute('data-junto', ''); } else { t.before(...fora); if(R.length < 10) t.setAttribute('data-junto', ''); } }); }
const limpaKatex = q => { const c = q.cloneNode(true); c.querySelectorAll('.ubq-math,.katex').forEach(x => x.remove()); return limpa(c.textContent); };

// ── a capa: o título e o sumário cabem sempre, qualquer que seja o tamanho deles
function cabeTitulo(raiz, w){ raiz.querySelectorAll('[data-max]').forEach(e => { const lim = +e.getAttribute('data-max') * 96 / 25.4; let f = parseFloat(w.getComputedStyle(e).fontSize); const min = f * .5; while(e.getBoundingClientRect().height > lim && f > min){ f *= .96; e.style.setProperty('font-size', f + 'px', 'important'); } }); }
// o sumário da capa: primeiro encolhe um pouco, depois vai para duas colunas, e por último cada nome fica numa linha só
// (data-coluna: capas em que só cabe uma coluna). Encolher não tira o bloco do lugar: as margens são compensadas.
function ajustaCapa(capa, w){ cabeTitulo(capa, w); const H = capa.getBoundingClientRect(), mm = 96 / 25.4;
  // no Safari, a medida de um bloco encolhido vem dividida pelo próprio encolhimento: aqui ela volta ao tamanho de verdade
  const t = capa.ownerDocument.createElement('div'); t.style.cssText = 'position:absolute;width:100px;height:1px;zoom:.5'; capa.appendChild(t); const divide = t.getBoundingClientRect().width > 75; t.remove();
  capa.querySelectorAll('[data-lista]').forEach(e => { const teto = [...capa.querySelectorAll('[data-teto]')].reduce((m, x) => Math.max(m, x.getBoundingClientRect().bottom), 0), pe = H.bottom - (+e.getAttribute('data-lista') || 8) * mm, sobe = e.hasAttribute('data-sobe'), cs = w.getComputedStyle(e), solto = cs.position === 'absolute', v = {}; let zz = 1; ['left', 'right', 'top', 'bottom', 'width'].forEach(k => { v[k] = parseFloat(cs[k]) || 0; });
    const medida = z => { zz = divide ? z : 1; e.style.zoom = z === 1 ? '' : z; if(solto) Object.keys(v).forEach(k => { e.style[k] = k === (sobe ? 'top' : 'bottom') ? 'auto' : v[k] / z + 'px'; }); };
    const ruim = () => { const r = e.getBoundingClientRect(); return r.bottom * zz > pe + 1 || (teto && sobe && r.top * zz < teto + 3 * mm) || e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2; };
    // as duas colunas são uma grade, lida de cima para baixo (o Safari ignora column-count ao imprimir)
    const n = Math.ceil(e.children.length / 2); if(!e.hasAttribute('data-coluna')) [...e.children].forEach((x, i) => { x.style.gridColumn = i < n ? 1 : 2; x.style.gridRow = i % n + 1; });
    for(const [cl, min] of e.hasAttribute('data-coluna') ? [[[], .8], [['uma'], .5]] : [[[], .8], [['duas'], .74], [['duas', 'uma'], .5]]){ e.classList.remove('duas', 'uma'); e.classList.add(...cl); let z = 1; medida(1); while(ruim() && z > min){ z -= .03; medida(z); } if(!ruim()) break; } }); }

const pausa = w => new Promise(r => w.setTimeout(r, 0)), quadro = w => new Promise(r => { let f = 0; const v = () => { if(!f){ f = 1; r(); } }; w.requestAnimationFrame(() => w.requestAnimationFrame(v)); w.setTimeout(v, 300); });
const ateh = (p, ms, w) => Promise.race([p, new Promise(r => w.setTimeout(r, ms))]);
// primeiro as listas de letras (os <link>), depois cada letra que o texto usa (família, peso, itálico e os próprios caracteres), pedida
// pelo nome: só o fonts.ready volta antes de as listas chegarem, e a folha medida com a letra errada passa do pé
async function letras(doc, w){
  await ateh(Promise.all([...doc.querySelectorAll('link[rel="stylesheet"]')].map(l => l.sheet ? null : new Promise(r => { l.addEventListener('load', r, { once: true }); l.addEventListener('error', r, { once: true }); }))), 12000, w);
  if(!doc.fonts || !doc.fonts.load) return; const usa = new Map(), W = doc.createTreeWalker(doc.body, 4), visto = new Map();
  for(let n; (n = W.nextNode());){ const p = n.parentElement; if(!p || !n.data.trim() || /^(STYLE|SCRIPT)$/.test(p.tagName)) continue; let k = visto.get(p); if(!k){ const c = w.getComputedStyle(p); k = c.fontStyle + ' ' + c.fontWeight + ' 16px ' + c.fontFamily; visto.set(p, k); }
    let s = usa.get(k); if(!s) usa.set(k, s = new Set('0123456789')); for(const c of n.data) s.add(c); }
  await ateh(Promise.all([...usa].map(([k, s]) => { const t = [...s].join(''); return doc.fonts.load(k, t + t.toUpperCase()).catch(() => null); })), 15000, w); }
const imagens = (L, w, diz) => { let n = 0; const ok = () => { n++; if(diz) diz(n, L.length); }; return Promise.all(L.map(im => (im.complete ? Promise.resolve() : ateh(new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); }), 20000, w)).then(ok))); };

export async function baixar(op){
  const { unit, w } = op; API = op.api || {}; const S = secoes(unit, tema(op.materia, op.modulo) === 'correio'); if(!S.length) return { vazio: true };
  corLivre = {}; const equipe = !!op.equipe, L = window.CompileLicenca;
  const corpoTxt = S.flatMap(s => s.blocos).filter(b => TX.has(b.type)).map(b => String(b.id) + ':' + String(b.title || '')).join('|');
  const ident = op.ident || await API.identidade('texto', 'unidade:' + unit.id, corpoTxt), lic = L.montar(ident), em = new Date(lic.emitidoEm || Date.now()), d2 = n => String(n).padStart(2, '0');
  const nomes = lic.nome.split(/\s+/).filter(Boolean), titulo = limpa(unit.title) || 'Unidade', num = /^\d+$/.test(String(unit.number || '').trim()) ? d2(+unit.number) : String(unit.number || '').trim() || '01';
  const antes = titulo.split(/:\s/)[0], prof = (op.quem || []).map(q => typeof q === 'string' ? { nome: q } : q).filter(q => q && q.nome && !/revelad/i.test(q.nome)), quem = prof.map(q => q.nome), junta = L => L.join(L.length > 2 ? ', ' : ' e ').replace(/, ([^,]+)$/, ' e $1'), verif = lic.verificado ? 'Verificação ' + lic.codigo : 'SEM VERIFICAÇÃO, cópia não registrada';
  const u = { id: unit.id, num, titulo, materia: op.materia || '', modulo: op.modulo || '', curto: antes.length > 7 && antes.length < 46 ? antes : curta(titulo, 46), capa: unit.cover || drive(unit.cover_url) || '', equipe, secoes: S, quem,
    com: junta(quem), remetente: junta(prof.map(q => (q.trat ? q.trat + ' ' : '') + q.nome)), crono: datas(unit), cod: lic.codigo || 'FLC', cpf: equipe ? '' : lic.cpf,
    aluno: equipe ? 'equipe Ubique' : [nomes[0], nomes.length > 1 ? nomes[nomes.length - 1] : ''].join(' ').trim() || 'Aluno',
    lic: equipe ? 'Grupo Ubique · cópia da equipe · emitida em ' + em.toLocaleDateString('pt-BR') + ' · ' + verif : 'Licenciado para ' + [lic.nome, lic.email, lic.cpf ? 'CPF ' + lic.cpf : ''].filter(Boolean).join(' · ') + ' · ' + verif,
    dt: { ponto: d2(em.getDate()) + '.' + d2(em.getMonth() + 1) + '.' + d2(em.getFullYear() % 100), barra: em.toLocaleDateString('pt-BR'), extenso: (em.getDate() === 1 ? 'ao 1º' : 'aos ' + em.getDate()) + ' de ' + em.toLocaleDateString('pt-BR', { month: 'long' }) + ' de ' + em.getFullYear(), dia: d2(em.getDate()) + ' ' + ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'][em.getMonth()], ano: String(em.getFullYear()) } };
  // o código curto, para os lugares em que ele é desenho (nota, processo, tarja)
  u.codCurto = lic.codigo ? lic.codigo.replace(/^([A-Za-z]+)-?/, '$1 ').split('-')[0].slice(0, 9) : 'FLC ' + num; u.cpfTxt = u.cpf ? ' · CPF ' + u.cpf : '';
  const qual = op.modo === 'limpo' ? 'limpo' : tema(u.materia, u.modulo), t = (await import('./' + qual + '.js' + V)).default(u, op);
  const cop = { equipe, idioma: (/^L[íi]ngua (Inglesa|Espanhola|Francesa)/i.exec(op.materia || '') || ['', ''])[1].toLowerCase().replace(/^(ing|esp|fra).*/, (_, x) => ({ ing: 'en', esp: 'es', fra: 'fr' })[x]), czk: t.czk, traco: 0, autor: (window.MOCK_USER && (window.MOCK_USER.nickname || window.MOCK_USER.name)) || '', nota: t.nota || (n => '<aside class="tx-nota"><i>' + n.data + (n.hora ? ' · ' + n.hora : '') + '</i><span>' + esc(n.texto) + '</span></aside>') };
  const { mat } = await conteudo(unit, S, cop, t), cad = caderno(unit);
  const just = document.documentElement.getAttribute('data-alinhamento') === 'justificado';
  const livres = Object.entries(corLivre).map(([c, v]) => /^#[0-9a-f]{3,8}$/i.test(v) ? B.cssGrifo(c, v) : '').join(''), marcaImg = (lic.marca.match(/src="(data:[^"]+)"/) || [])[1];
  const respostas = v => v.length ? '<div class="tx-res" data-atomo><b>O que você ocultou</b>' + v.map((x, i) => '<span>' + (i + 1) + '. ' + x + '</span> ').join('') + '</div>' : '';
  // o fecho do tema; se ele não couber no pé da folha, entra só a linha com as respostas (o paginador escolhe)
  const fecho = s => { const f = t.fim ? t.fim(s.veus, s) : respostas(s.veus); return f + (/ data-ou/.test(f) ? '<div class="tx-rs" data-atomo data-senao><b>O que você ocultou:</b><span>' + s.veus.map((x, i) => (i + 1) + '. ' + x).join(' &nbsp;&nbsp; ') + '</span></div>' : ''); };
  const secHtml = S.map(s => '<section class="tx-s">' + marcaTitulo(t.abre ? t.abre({ num: s.num, titulo: s.nome, n: s.n, apendice: s.apendice }) : '<header class="tx-h"><span>' + (s.num ? 'Seção ' + s.num : s.apendice ? 'Material de apoio' : 'Seção') + '</span><h2>' + esc(s.nome) + '</h2></header>') + '<div class="tx-fluxo">' + s.html + '</div>' + (s.apendice && !s.veus.length ? '' : fecho(s)) + '</section>').join('') +
    (cad ? '<section class="tx-s">' + marcaTitulo(t.abre ? t.abre({ num: '', titulo: 'Meu caderno', n: S.length + 1, caderno: true }) : '<header class="tx-h"><span>Suas anotações</span><h2>Meu caderno</h2></header>') + '<div class="tx-fluxo">' + cad + '</div></section>' : '') + T.gabarito(S, t);
  if(w.closed) return { fechou: true };
  const doc = w.document, nomeArq = 'Unidade ' + num + ' · ' + titulo + (equipe ? ' (cópia da equipe)' : '');
  doc.open(); doc.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">' + lic.metaTags + '<meta name="viewport" content="width=860"><title>' + esc(nomeArq) + '</title>' + [FONTES].concat(t.fontes || []).map(f => '<link rel="stylesheet" href="' + esc(f) + '">').join('') +
    '<style>' + (mat ? UbqMath.cssDocumento() : '') + BASE + T.TRCSS + HLCSS + livres + (t.css || '') + (marcaImg ? '.pg-wm{background:url(' + marcaImg + ') center/contain no-repeat}' : '') + '</style></head><body><!-- ' + lic.forense + ' -->' +
    '<div id="espera">' + LOGO + '<span>Preparando as folhas do seu texto</span><i><b></b></i><small></small></div><div class="bx"><span>As folhas estão prontas.</span><button type="button" onclick="window.print()">Salvar em PDF ou imprimir</button></div>' +
    '<main id="folhas"' + (just ? ' class="just"' : '') + '></main><div id="molde"' + (just ? ' class="just"' : '') + '><div class="pg"><div class="pg-corpo">' + secHtml + '</div></div></div></body></html>'); doc.close();
  await ateh(new Promise(r => { if(doc.readyState === 'complete') r(); else w.addEventListener('load', r, { once: true }); }), 12000, w);
  const casa = doc.getElementById('folhas'), molde = doc.querySelector('#molde .pg-corpo'), barra = doc.querySelector('#espera b'), diz = doc.querySelector('#espera small'), conta = (f, s) => { barra.style.width = Math.round(4 + f * 94) + '%'; if(s != null) diz.textContent = s; };
  const pe = '<div class="tx-pe"><span>' + esc([u.materia, 'unidade ' + num, u.curto].filter(Boolean).join(' · ')) + '</span><span>' + (equipe ? 'Grupo Ubique · cópia da equipe' : esc(u.aluno + u.cpfTxt)) + '</span></div>', num1 = t.num || (n => n);
  const faz = n => { const pg = doc.createElement('div'); pg.className = 'pg'; pg.innerHTML = '<div class="pg-fundo"></div>' + (t.fixo || '') + (marcaImg && !equipe ? '<div class="pg-wm"></div>' : '') + pe + '<div class="pg-n">' + num1(n) + '</div><div class="pg-corpo"></div>'; casa.appendChild(pg); return { pg, corpo: pg.lastElementChild }; };
  // a capa, e a folha-modelo para medir com a letra já carregada
  const capa = doc.createElement('div'); capa.className = 'pg capa'; capa.innerHTML = t.capa(u); casa.appendChild(capa);
  const prova = faz(2); doc.querySelector('#molde .pg').style.width = 'auto'; molde.style.width = prova.corpo.clientWidth + 'px'; doc.getElementById('molde').style.width = prova.corpo.clientWidth + 'px';
  conta(.02, 'Carregando as letras e as imagens'); await quadro(w); await letras(doc, w); if(doc.fonts) await ateh(doc.fonts.ready, 8000, w); await quadro(w); let ini = 0; await imagens([...doc.images], w, (n, total) => { if(total > 8){ ini = .02 + .3 * n / total; conta(ini, 'Carregando as imagens: ' + n + ' de ' + total); } });
  // o número da folha assenta na mesma linha do rodapé, seja qual for a letra do tema
  const base = el => { const x = doc.createElement('span'); x.style.cssText = 'display:inline-block;width:0;height:0'; el.appendChild(x); const y = x.getBoundingClientRect().bottom; x.remove(); return y; }, ny = base(prova.pg.querySelector('.tx-pe>span')) - base(prova.pg.querySelector('.pg-n'));
  if(Math.abs(ny) > .3 && Math.abs(ny) < 14) casa.style.setProperty('--ny', ny.toFixed(1) + 'px');
  const altoFolha = prova.corpo.clientHeight; prova.pg.remove(); ajustaCapa(capa, w); cabeTitulo(molde, w); if(mat) colaFormulas(molde, doc); tabelas(molde, w); arruma(molde); T.folhasGabarito(molde, altoFolha);
  // a medida das imagens fica escrita, para a folha não depender de elas carregarem de novo
  molde.querySelectorAll('img').forEach(im => { const r = im.getBoundingClientRect(); if(r.width > 2 && r.height > 2){ im.style.width = r.width.toFixed(1) + 'px'; im.style.height = r.height.toFixed(1) + 'px'; } });
  const P = paginador({ doc, faz }); P.comeca(1); const secs = [...molde.children], total = molde.textContent.length || 1; let feito = 0, t0 = performance.now();
  for(const s of secs){ P.nova(); P.abre(s); for(const b of [...s.childNodes]){ if(b.nodeType !== 1) continue;
      const anda = async x => { P.poe(x); feito += x.textContent.length; if(performance.now() - t0 > 80){ conta(ini + (1 - ini) * feito / total, 'Folha ' + P.n); await pausa(w); if(w.closed) throw new Error('janela fechada'); t0 = performance.now(); } };
      if(b.matches('.tx-fluxo')){ P.abre(b); for(const x of [...b.children]){ if(x.matches('.tx-c') && x.textContent.length > 4000){ P.abre(x); for(const y of [...x.children]) await anda(y); P.fecha(); } else await anda(x); } P.fecha(); } else await anda(b); } P.fecha(); P.arremata(); }
  doc.getElementById('molde').remove(); conta(1, 'Conferindo'); await imagens([...doc.images], w); if(doc.fonts) await ateh(doc.fonts.ready, 6000, w); await quadro(w);
  doc.getElementById('espera').remove(); await quadro(w);
  const res = { folhas: P.n, tema: qual, secoes: S.length }; w.__folhas = res; if(op.imprime !== false) w.setTimeout(() => { try{ w.focus(); w.print(); }catch(_){} }, 250); return res; }
const marcaTitulo = h => h.replace(/^\s*<(\w+)/, '<$1 data-titulo data-atomo');
