// Os treinos das unidades de idioma no papel: as atividades com lugar para escrever, o aviso que leva à plataforma
// e o gabarito, que sai no fim do arquivo, em folha própria (o desenho da ficha é do tema: t.gab).
const V = new URL(import.meta.url).search;
const { esc, limpa, qr } = await import('./base.js' + V);
const campo = (b, k) => b[k] != null ? b[k] : (b.content && b.content[k]);
const L = () => window.LearningBlocks && LearningBlocks.lang;

export const ehTreino = b => b.type === 'lang_exercise' && (campo(b, 'itens') || []).some(Boolean) && !!L();
export const ehQuestoes = b => b.type === 'objective_questions' || b.type === 'quiz';

// ── o texto da abertura: o texto de prova que os tópicos "No texto da abertura" explicam. A questão em si fica na plataforma.
// T = [{ titulo, html, fonte, ano }]: diz de que prova ele é e traz a fonte impressa nela. "Texto para as questões de 9 a 11" é endereço do caderno de prova: aqui não diz nada, e sai.
const CADERNO = /^\s*(?:Textos?|Text)\s*(?:[IVX]+|\d+)?\s*(?:para\s+(?:as\s+quest(?:ões|oes)|a\s+quest[ãa]o)|(?:to\s+answer|for)\s+questions?)\s+(?:de\s+)?\d+(?:\s*(?:,|a|e|to|and|through|-|–)\s*\d+)*\s*[.:]?\s*/i;
export function textoAbertura(T, idioma){
  const vis = new Set(), P = []; (T || []).forEach(t => { const k = limpa(t.html); if(!k || vis.has(k)) return; vis.add(k); const d = document.createElement('div'); d.innerHTML = t.html;
    d.querySelectorAll('script,style,img,iframe,button').forEach(x => x.remove()); d.querySelectorAll('[style],[class]').forEach(x => { x.removeAttribute('style'); x.removeAttribute('class'); });
    const w = document.createTreeWalker(d, 4); let n = w.nextNode(); while(n && !n.data.trim()) n = w.nextNode(); if(n) n.data = n.data.replace(CADERNO, '');
    d.querySelectorAll('p').forEach(p => { if(!limpa(p.textContent)) p.remove(); });
    // o número da linha da prova vai para a margem, na altura da linha dele
    d.querySelectorAll('small').forEach(x => { if(/^\d{1,3}$/.test(limpa(x.textContent))){ const i = document.createElement('i'); i.className = 'ab-n'; i.textContent = limpa(x.textContent); const s = x.nextSibling; if(s && s.nodeType === 3) s.data = s.data.replace(/^\s+/, ''); x.replaceWith(i); } });
    const ps = [...d.children].filter(x => x.tagName === 'P'), so = p => p && p.children.length === 1 && p.firstElementChild.tagName === 'B' && limpa(p.firstElementChild.textContent) === limpa(p.textContent);
    if(so(ps[0])) ps[0].className = 'ab-t'; const u = ps[ps.length - 1]; if(!t.fonte && ps.length > 1 && /adapta|adapted|\bIn:|Internet|\bp\.\s?\d|\b(?:1[89]|20)\d\d\b/.test(u.textContent) && !u.querySelector('.ab-n') && limpa(u.textContent).length < 420) u.className = 'ab-f';
    const pf = d.querySelector('.ab-f'); if(pf && !/^\s*In:/.test(pf.textContent)) pf.classList.add('rot');
    // poema: verso curto em todas as linhas. As estrofes se separam com espaço, sem o recuo de parágrafo
    const vs = ps.filter(p => !p.className).flatMap(p => p.innerHTML.split(/<br\s*\/?>/i)).map(x => limpa(x.replace(/<[^>]+>/g, ' '))), poema = vs.length > 4 && vs.every(x => x.length < 45);
    P.push('<div class="tx-ab' + (d.querySelector('.ab-n') ? ' num' : '') + (poema ? ' verso' : '') + '"' + (idioma ? ' lang="' + idioma + '"' : '') + '>' + (t.ano ? '<p class="ab-p" lang="pt-BR">Texto da prova objetiva do CACD de ' + esc(t.ano) + '</p>' : '') + (t.titulo ? '<p class="ab-t"><b>' + esc(t.titulo) + '</b></p>' : '') + d.innerHTML + (t.fonte ? '<p class="ab-f rot">' + esc(t.fonte) + '</p>' : '') + '</div>'); });
  return P.length ? '<h3 class="tx-sub">Texto da abertura</h3>' + P.join('') : ''; }

// "Treino 1A. A ou an?" → o número e o nome; sem número no título, conta
const partes = (b, k) => { const t = limpa(b.title), m = t.match(/^(?:treino|atividade|ejercicio|exercice|exercise)\s+([\dIVX]*\s?[A-Z]?)\s*[.:–-]\s*(.+)$/i); return m && m[1].trim() ? { rot: m[1].trim(), nome: m[2] } : { rot: String(k), nome: t || 'Atividade' }; };
// a lacuna cresce em três medidas, para o tamanho não entregar a resposta
const lacuna = a => { const n = Math.max(...a.map(x => x.length)); return '<i class="tr-lc" style="width:' + (n <= 7 ? 17 : n <= 15 ? 30 : 46) + 'mm"></i>'; };
const pauta = n => '<i class="tr-pt"></i>'.repeat(n);

// os tópicos do texto que o treino cobra: "1.1", "1.3" (o começo do título do bloco apontado pela regra)
function topicos(itens, blocos){ const v = new Set(); itens.forEach(it => { const r = L().regraRef ? L().regraRef(it.regra) : null, b = r && blocos.get(String(r.bloco)), m = b && limpa(b.title).match(/^(\d+(?:\.\d+)+)/); if(m) v.add(m[1]); });
  return [...v].sort((a, b) => a.localeCompare(b, 'pt', { numeric: true })); }

export function treino(b, k, blocos){
  const mod = campo(b, 'modalidade') || 'lacunas', itens = (campo(b, 'itens') || []).filter(Boolean), { rot, nome } = partes(b, k), G = []; let livre = false;
  const linhas = itens.map((it, i) => { let h = '', lado = '';
    if(mod === 'lacunas'){ const r = []; h = L().lacunas(it.texto || '').map(s => { if(!s.gap) return esc(s.texto); r.push(s.aceitas.map(esc).join(' <u>ou</u> ')); return lacuna(s.aceitas); }).join(''); G.push(r.join('; ')); }
    else if(mod === 'certo_errado'){ h = L().afirmacaoHtml(it.afirmacao); lado = '<span class="tr-ce"><i>C</i><i>E</i></span>'; G.push(it.gabarito === 'E' ? 'E' : 'C'); }
    else if(mod === 'ordenar'){ h = L().embaralhar(L().palavras(it.frase || ''), String(it.id != null && it.id !== '' ? it.id : 'n' + i)).map(p => '<span class="tr-pl">' + esc(p) + '</span>').join(' ') + pauta(1); G.push([it.frase].concat(String(it.aceitas || '').split('|')).map(x => limpa(x)).filter(Boolean).map(esc).join(' <u>ou</u> ')); }
    else { livre = true; const e = it.trecho || it.frase || it.pergunta || ''; h = esc(e) + (it.instrucao ? ' <em>' + esc(it.instrucao) + '</em>' : '') + pauta(Math.min(4, Math.max(1, Math.ceil(String(e).length * 1.15 / 74)))); G.push(limpa(it.modelo) ? esc(it.modelo) : ''); }
    return '<div class="tr-i" data-atomo><b>' + (i + 1) + '</b><span>' + h + '</span>' + lado + '</div>'; });
  const texto = campo(b, 'texto') && L().textoHtml ? L().textoHtml(campo(b, 'texto')) : '';
  const junto = texto ? 0 : 2;   // o cabeçalho nunca fica no pé da folha com um item só
  return { html: '<section class="tx-tr' + (mod === 'certo_errado' ? ' ce' : '') + '">' + (junto ? '<div data-atomo>' : '') + '<div class="tr-h"' + (junto ? '' : ' data-titulo data-atomo') + '><h4>Treino ' + esc(rot) + '</h4><p><b>' + esc(nome) + '</b> ' + esc(limpa(campo(b, 'enunciado'))) + '</p></div>' + (texto ? '<div class="tr-tx">' + texto + '</div>' : '') + (junto ? linhas.slice(0, junto).join('') + '</div>' : '') + linhas.slice(junto).join('') + '</section>',
    gab: G.some(Boolean) ? { rot, nome, livre, resp: G, rever: topicos(itens, blocos) } : null }; }

// uma linha do gabarito: o treino, as respostas e o tópico a rever
const linhaGab = g => '<div class="gb-l' + (g.livre || g.resp.some(r => r.length > 60) ? ' lg' : '') + '" data-atomo><b>' + esc(g.rot) + '</b><p>' + g.resp.map((r, i) => r ? '<span><i>' + (i + 1) + '</i>' + r + '</span>' : '').filter(Boolean).join(' ') + (g.rever.length ? ' <em>' + (g.livre ? 'Modelos de resposta. ' : '') + 'Para rever: ' + g.rever.join(', ').replace(/, ([^,]+)$/, ' e $1') + '.</em>' : '') + '</p></div>';
const fichaSimples = s => '<div class="gb-f"><h4>' + (s.num ? 'Seção ' + s.num + '. ' : '') + esc(s.nome) + '</h4><div data-linhas>' + s.linhas + '</div></div>';
export function gabarito(S, t){
  const F = S.filter(s => s.gabs && s.gabs.length); if(!F.length) return '';
  return '<section class="tx-s tx-gb"><div class="gb-h" data-titulo data-atomo><h3>Gabarito dos treinos</h3><p>Confira depois de fazer os treinos. A explicação de cada resposta está na plataforma.</p></div><div class="tx-fluxo">' + F.map(s => (t.gab || fichaSimples)({ num: s.num, nome: s.nome, n: s.n, linhas: s.gabs.map(linhaGab).join('') })).join('') + '</div></section>'; }

// distribui as fichas pelas folhas, na ordem das seções; a que não couber inteira se divide entre um treino e outro
export function folhasGabarito(molde, H){ const sec = molde.querySelector('.tx-gb'); if(!sec) return; const doc = molde.ownerDocument, fx = sec.querySelector('.tx-fluxo'), fichas = [...fx.children], cab = sec.querySelector('.gb-h');
  const margem = cab.getBoundingClientRect().height + 26, folha = () => { const d = doc.createElement('div'); d.className = 'gb-p'; d.setAttribute('data-atomo', ''); fx.appendChild(d); return d; };
  let p = null, lim = H - margem; const alto = () => p.getBoundingClientRect().height; fichas.forEach(f => f.remove()); p = folha();
  fichas.forEach(f => { p.appendChild(f); if(alto() <= lim) return; f.remove();
    // não cabe inteira: as linhas que couberem ficam aqui e o resto segue na folha seguinte
    const linhas = [...f.querySelector('[data-linhas]').children]; let cx = null; const nova = () => { cx = f.cloneNode(true); cx.querySelector('[data-linhas]').replaceChildren(); p.appendChild(cx); return cx.querySelector('[data-linhas]'); }; let onde = nova(), n = 0;
    linhas.forEach(l => { onde.appendChild(l); if(alto() <= lim || (p.children.length === 1 && !n)){ n++; return; } l.remove(); if(!n) cx.remove(); p = folha(); lim = H - 8; onde = nova(); if(n) cx.classList.add('cont'); onde.appendChild(l); n = 1; }); }); }

export const TRCSS = `
.tx-ab{position:relative;margin:0 0 6mm 31mm;font-size:.96em;line-height:1.62}.tx-ab p{position:relative;margin:0 0 2.2mm}.tx-ab.num{font-size:.93em;line-height:1.5}.tx-ab.num p{margin-bottom:0}.tx-ab.num p:not(.ab-t):not(.ab-f):not(.resto){text-indent:5mm}.tx-ab.num.verso p:not(.ab-t):not(.ab-f):not(.resto){text-indent:0}.tx-ab.verso p:not(.ab-t):not(.ab-f):not(.parte){margin-bottom:3mm}.ab-n{text-indent:0}.tx-ab .ab-t{margin-bottom:2.4mm}.tx-ab .ab-p{font:500 7.8pt/1.4 Outfit,Arial,sans-serif;color:var(--vf,#9a7548);margin:0 0 2.6mm!important;text-indent:0!important}.ab-f.rot::before{content:'Fonte: ';font-weight:600}.tx-ab.num .ab-f,.tx-ab .ab-f{margin:2.6mm 0 0;font-size:.84em;line-height:1.5;opacity:.82}.ab-n{position:absolute;left:-9mm;width:5.4mm;text-align:right;font:500 .74em/2.03 Outfit,Arial,sans-serif;color:var(--vf,#9a7548)}.just .tx-ab:not(.num) p{text-align:justify;-webkit-hyphens:auto;hyphens:auto}
.tr-t{margin-bottom:2.4mm}.tx-va+.tx-tr .tr-h{border-top:0;padding-top:0}.tx-va+.tx-tr .tr-h h4{top:.3mm}.tx-tr{margin:0 0 6mm}.tr-h{position:relative;margin:0 0 2mm;padding:2.6mm 0 0 31mm;border-top:.2mm solid var(--vf,#c39364)}.tr-h h4{position:absolute;left:0;top:2.9mm;width:27mm;margin:0;text-align:right;font:500 7.6pt/1.36 Outfit,Arial,sans-serif;color:var(--vf,#9a7548)}.tr-h p{margin:0}.tr-h p b{display:block}
.tr-i{position:relative;display:flex;gap:2.4mm;margin:0 0 .5mm 31mm;line-height:1.95}.tr-i>b{flex:none;width:5mm;text-align:right;font:500 7.6pt/1 Outfit,Arial,sans-serif;color:var(--vf,#9a7548);align-self:flex-start;padding-top:2.05mm}.tr-i>span:nth-child(2){flex:1;min-width:0}.tr-i em{opacity:.78}
.tr-lc{display:inline-block;height:1em;border-bottom:.25mm solid currentColor;margin:0 .6mm;vertical-align:baseline}.tr-pt{display:block;height:7mm;border-bottom:.2mm solid currentColor;opacity:.55}.tr-pt:last-child{margin-bottom:2.6mm}
.tr-ce{flex:none;display:flex;gap:1.6mm;padding-top:.9mm}.tr-ce i{display:block;width:5mm;height:5mm;border:.2mm solid var(--vf,#9a7548);border-radius:50%;text-align:center;font:400 7.4pt/4.6mm Outfit,Arial,sans-serif}.tx-tr.ce .tr-i{line-height:1.5;margin-bottom:1.5mm}.tx-tr.ce .tr-i>b{padding-top:1.1mm}.tx-tr.ce .tr-ce{padding-top:.2mm}
.tr-pl{white-space:nowrap}.tr-pl:not(:last-of-type)::after{content:' /';color:var(--vf,#9a7548)}.tr-tx{margin:0 0 3mm 31mm}
.gb-h{margin:0 0 5mm}.gb-h h3{font:500 16pt/1.2 'Cormorant Garamond',Georgia,serif;margin:0 0 1mm}.gb-h p{margin:0;font-size:.94em}
.gb-f{border-top:.3mm solid var(--vf,#c39364);padding:2.6mm 0 0;margin:0 0 6mm}.gb-f h4{font:500 10pt/1.3 Outfit,Arial,sans-serif;margin:0 0 1.6mm}
.gb-l{display:flex;gap:3mm;margin:0 0 1.5mm;font:400 8.6pt/1.5 Outfit,Arial,sans-serif}.gb-l>b{flex:none;width:7mm;font-weight:500;color:var(--vf,#7d5a2c)}.gb-l p{margin:0;flex:1}.gb-l span{margin-right:2.6mm}.gb-l:not(.lg) span{white-space:nowrap}.gb-l.lg span{display:block;margin:0}.gb-l i{font-style:normal;font-size:.8em;opacity:.62;margin-right:.8mm}.gb-l u{text-decoration:none;opacity:.62}.gb-l em{font-size:.9em;opacity:.72;white-space:nowrap}`;
