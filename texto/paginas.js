// O paginador do "Baixar texto para estudo": distribui o conteúdo em folhas A4 de verdade, uma caixa por folha.
// Assim cada folha leva o seu papel, o cabeçalho, o rodapé e a licença, e a tela mostra o mesmo que sai no papel.
// Roda a partir da página da plataforma sobre o documento da janela nova (mesma origem).
const BLOCOS = new Set(['P', 'DIV', 'UL', 'OL', 'LI', 'TABLE', 'SECTION', 'ASIDE', 'FIGURE', 'HEADER', 'FOOTER', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'PRE', 'DL', 'DT', 'DD', 'HR', 'ARTICLE', 'DETAILS']);
const ATOMO = '[data-atomo],figure,svg,img,hr,tr,.tx-va,.tx-nota,.ubq-math[data-display="1"]';
// o que não pode ficar sozinho no pé da folha: títulos e a legenda da tabela
const TITULO = '[data-titulo],.tx-sub,.tx-kp-t,.tx-kp-i>h4,.tx-leg,.tb-para-title,.tb-section-title,.tx-nota,h1,h2,h3,h4,h5,h6';
// dentro destes, a linha nunca é cortada
const INTEIRO = '.ubq-math,.katex,.cz,.cz-g,img,svg';
const eh = (n, s) => n.nodeType === 1 && n.matches(s), vazioTxt = n => n.nodeType === 8 || (n.nodeType === 3 && !n.data.trim());
const temBloco = n => [...n.children].some(c => BLOCOS.has(c.tagName) || c.hasAttribute('data-atomo') || (c.children.length && !c.matches(INTEIRO) && temBloco(c)));

// Texto solto ao lado de blocos (ex.: "frase <ul>…") vira uma linha própria, para poder ser dividido como parágrafo.
export function arruma(raiz){
  const doc = raiz.ownerDocument;
  raiz.querySelectorAll('li,div,td,blockquote,section,dd').forEach(n => {
    if(n.matches(ATOMO) || n.closest('[data-atomo],figure,svg,.tx-nota,.ubq-math')) return; if(!temBloco(n)) return;
    let cx = null; [...n.childNodes].forEach(c => { const bloco = c.nodeType === 1 && (BLOCOS.has(c.tagName) || temBloco(c) || c.matches('[data-atomo],[data-display="1"]'));
      if(bloco){ cx = null; return; } if(!cx && vazioTxt(c)) return; if(!cx){ cx = doc.createElement('div'); cx.className = 'tx-solto'; n.insertBefore(cx, c); } cx.appendChild(c); });
  }); }

export function paginador({ doc, faz }){
  let atual = null, n = 0; const cadeia = [], folhas = [];
  const cabe = () => atual.corpo.scrollHeight <= atual.corpo.clientHeight + 1;
  const dentro = () => cadeia.length ? cadeia[cadeia.length - 1].dentro : atual.corpo;
  const nova = () => { atual = faz(++n); folhas.push(atual); return atual; };
  const vazio = c => ![...c.childNodes].some(x => !vazioTxt(x));
  // cópia só da caixa (sem os filhos); a tabela leva junto o cabeçalho e a largura das colunas
  function rasa(no, cont, i){ const c = no.cloneNode(false); let d = c; c.removeAttribute('id');
    if(no.tagName === 'TABLE'){ [...no.children].forEach(x => { if(x.tagName === 'COLGROUP' || x.tagName === 'THEAD') c.appendChild(x.cloneNode(true)); }); d = doc.createElement('tbody'); c.appendChild(d); }
    if(cont){ c.classList.add('cont'); if(no.tagName === 'OL') c.setAttribute('start', (+no.getAttribute('start') || 1) + (i || 0)); }
    return { copia: c, dentro: d }; }
  const abre = no => { const r = rasa(no); dentro().appendChild(r.copia); cadeia.push({ no, ...r, i: 0 }); };
  const fecha = () => { const z = cadeia.pop(); if(vazio(z.dentro) && !z.no.hasAttribute('data-vazio')) z.copia.remove(); };
  // só há título, ou nada, nesta folha?
  function soTitulo(c = atual.corpo){ return [...c.childNodes].every(x => vazioTxt(x) || eh(x, TITULO) || (cadeia.some(z => z.copia === x) && soTitulo(cadeia.find(z => z.copia === x).dentro))); }
  // passa para a folha seguinte levando os títulos que ficariam sozinhos no pé
  function vira(){
    if(soTitulo()) return false;
    const leva = []; let k = cadeia.length - 1;
    for(; k >= -1; k--){ const c = k >= 0 ? cadeia[k].dentro : atual.corpo, mv = [];
      for(let u = c.lastChild; u && (vazioTxt(u) || eh(u, TITULO)); u = c.lastChild){ if(!vazioTxt(u)) mv.unshift(u); u.remove(); }
      leva[k + 1] = mv; if(k < 0 || !vazio(c)) break; cadeia[k].copia.remove(); cadeia[k].inteira = true; }
    nova();
    let alvo = atual.corpo; (leva[0] || []).forEach(x => alvo.appendChild(x));
    cadeia.forEach((z, j) => { const r = rasa(z.no, !z.inteira, z.i); z.inteira = false; z.copia = r.copia; z.dentro = r.dentro; alvo.appendChild(r.copia); alvo = r.dentro; (leva[j + 1] || []).forEach(x => alvo.appendChild(x)); });
    return true; }
  // as palavras do trecho com o lugar de cada uma, agrupadas em linhas
  function linhas(el){ const L = [], tw = doc.createTreeWalker(el, 5, { acceptNode: x => x.nodeType === 1 ? (x.matches(INTEIRO) ? 1 : x.matches('.tb-para-title,.tx-nota') ? 2 : 3) : 1 });
    const r = doc.createRange(); let ant = null;
    const entra = (no, pos, rs) => { for(const q of rs){ if(!q.width && !q.height) continue; const volta = !ant || (q.left < ant.left - .5 && q.top > ant.top - 2); if(volta) L.push({ no, pos, baixo: q.bottom }); else L[L.length - 1].baixo = Math.max(L[L.length - 1].baixo, q.bottom); ant = q; } };
    for(let x = tw.nextNode(); x; x = tw.nextNode()){
      if(x.nodeType === 1){ entra(x, -1, [x.getBoundingClientRect()]); let u = x; while(u.lastChild) u = u.lastChild; if(u !== x){ tw.currentNode = u; } continue; }
      for(const m of x.data.matchAll(/\S+/g)){ r.setStart(x, m.index); r.setEnd(x, m.index + m[0].length); entra(x, m.index, r.getClientRects()); } }
    return L; }
  // corta o parágrafo na última linha que cabe; nunca deixa uma linha sozinha de um lado nem do outro
  function divide(no){ let resto = no.cloneNode(true), volta = 0;
    for(;;){
      let c = resto.cloneNode(true); dentro().appendChild(c); if(cabe()) return;
      const fundo = atual.corpo.getBoundingClientRect().bottom, L = linhas(c); let q = L.findIndex(l => l.baixo > fundo + 1); if(q < 0) q = L.length - 1; if(L.length - q < 2) q = L.length - 2;
      let feito = false;
      for(; q >= 2; q--){
        const s = L[q], g = doc.createRange(); if(s.pos < 0) g.setStartBefore(s.no); else g.setStart(s.no, s.pos); g.setEndAfter(c.lastChild);
        const seg = resto.cloneNode(false); seg.classList.add('resto'); seg.appendChild(g.extractContents());
        c.classList.add('parte'); if(doc.defaultView.getComputedStyle(c).textAlign === 'justify') c.style.textAlignLast = 'justify';
        if(cabe()){ resto = seg; feito = true; break; }
        c.remove(); c = resto.cloneNode(true); dentro().appendChild(c); const L2 = linhas(c); L.length = 0; L.push(...L2); }
      if(feito){ vira(); continue; }
      c.remove(); if(!vira() || ++volta > 400){ c = resto.cloneNode(true); dentro().appendChild(c); if(!cabe()) encolhe(c); return; } } }
  // não coube nem na folha vazia: diminui até caber
  function encolhe(c){ for(let z = .96; z > .3 && !cabe(); z -= .04) c.style.zoom = z; }
  function inteiro(no, filhos){ const c = filhos ? null : no.cloneNode(true), poeTudo = () => filhos ? filhos.map(f => dentro().appendChild(f.cloneNode(true))) : [dentro().appendChild(c)];
    let p = poeTudo(); if(cabe()) return true; p.forEach(x => x.remove()); if(!vira()) return false; p = poeTudo(); if(cabe()) return true; p.forEach(x => x.remove()); return false; }
  function poe(no){
    if(vazioTxt(no) || eh(no, '[data-senao]')) return; if(no.nodeType === 3){ const d = doc.createElement('div'); d.className = 'tx-solto'; d.textContent = no.data; return poe(d); }
    // enfeite de fim de seção: só entra se couber junto com o que ainda vem depois dele (as respostas)
    if(no.hasAttribute('data-se-couber') && no.parentNode){ const depois = []; for(let x = no.nextElementSibling; x; x = x.nextElementSibling) if(!eh(x, '[data-senao],[data-se-couber]')) depois.push(x); const L = [no, ...depois].map(x => dentro().appendChild(x.cloneNode(true))), ok = cabe(); L.slice(ok ? 1 : 0).forEach(x => x.remove()); return; }
    const longo = (no.textContent || '').length > 7000;
    if(!longo){ const c = no.cloneNode(true); dentro().appendChild(c); if(cabe()) return; c.remove(); }
    // o fecho da seção que não coube: antes de abrir uma folha quase vazia, tenta a versão de uma linha (data-senao)
    if(no.hasAttribute('data-ou')){ const s = [...no.parentNode.children].find(x => x.hasAttribute('data-senao')); if(s){ const c = s.cloneNode(true); dentro().appendChild(c); if(cabe()) return; c.remove(); } }
    // título nunca é cortado: o da margem, em duas metades, sairia um por cima do outro
    if(no.matches(ATOMO) || (no.matches(TITULO) && !temBloco(no))){ if(!inteiro(no)){ const c = no.cloneNode(true); dentro().appendChild(c); encolhe(c); } return; }
    if(no.hasAttribute('data-junto') && inteiro(no)) return;
    if(no.tagName === 'TABLE'){ abre(no); grupos(no).forEach(g => { if(!inteiro(null, g)) g.forEach(l => { const c = l.cloneNode(true); dentro().appendChild(c); if(!cabe() && !soTitulo()){ c.remove(); vira(); dentro().appendChild(c); } if(!cabe()) encolhe(c); }); }); fecha(); return; }
    if(!temBloco(no)) return divide(no);
    abre(no); const z = cadeia[cadeia.length - 1]; let i = 0; for(const f of [...no.childNodes]){ if(vazioTxt(f)) continue; z.i = i; poe(f); if(f.tagName === 'LI') i++; } fecha(); }
  // linhas da tabela; as que dividem uma célula alta andam juntas
  function grupos(t){ const l = [...t.querySelectorAll(':scope>tbody>tr')], g = []; let ate = -1; l.forEach((r, i) => { if(i > ate) g.push([]); g[g.length - 1].push(r); [...r.cells].forEach(c => { ate = Math.max(ate, i + (c.rowSpan || 1) - 1); }); }); return g; }
  // Acabou a seção e a última folha ficou com quase nada (as respostas, um aviso): ela puxa as últimas linhas da folha anterior.
  const alto = (c, e) => { const b = c.getBoundingClientRect(); let y = b.top; (e || c).querySelectorAll('*').forEach(x => { const r = x.getBoundingClientRect(); if(r.height && r.width) y = Math.max(y, r.bottom); }); return y - b.top; };
  const ultimo = c => [...c.childNodes].reverse().find(x => !vazioTxt(x)), limpaVazio = c => [...c.childNodes].forEach(x => { if(vazioTxt(x)) x.remove(); });
  // tira do fim de uma caixa os últimos blocos (uns 16 mm, no máximo 45% da folha) e devolve a mesma caixa só com eles
  function tira(cont, H){
    let x = ultimo(cont); if(!x || x.nodeType !== 1) return null; const leva = [];
    if(eh(x, ATOMO + ',table,.tx-cx,[data-junto]') || !temBloco(x)){ let soma = 0;
      for(; x && x.nodeType === 1 && soma < 60; x = ultimo(cont)){
        // antes do aviso vem um parágrafo com caixa própria: tira dele o que falta
        if(!eh(x, TITULO) && !eh(x, ATOMO + ',table,.tx-cx,[data-junto]') && temBloco(x)){ const p = tira(x, H); if(p){ limpaVazio(x); if(!x.firstChild){ x.remove(); p.className = x.className; } leva.unshift(p); } break; }
        const h = x.getBoundingClientRect().height;
        // parágrafo comprido: vão só as cinco últimas linhas dele
        const L = !eh(x, ATOMO + ',table,.tx-cx,[data-junto]') && h > 150 ? linhas(x) : []; if(L.length > 9){ const k = L[L.length - 5], g = doc.createRange(); if(k.pos < 0) g.setStartBefore(k.no); else g.setStart(k.no, k.pos); g.setEndAfter(x.lastChild);
          const f = x.cloneNode(false); f.classList.add('resto'); f.classList.remove('capit'); f.appendChild(g.extractContents()); x.classList.add('parte'); if(doc.defaultView.getComputedStyle(x).textAlign === 'justify') x.style.textAlignLast = 'justify'; leva.unshift(f); break; }
        if(soma + h > H * .45) break; soma += h; leva.unshift(x); x.remove(); }
      if(!leva.length) return null; }
    else { const p = tira(x, H); if(!p) return null; limpaVazio(x); if(!x.firstChild){ x.remove(); p.className = x.className; } leva.push(p); }
    for(let t = ultimo(cont); t && eh(t, TITULO); t = ultimo(cont)){ leva.unshift(t); t.remove(); }
    const r = rasa(cont, true, [...cont.children].filter(c => c.tagName === 'LI').length); leva.forEach(p => r.dentro.appendChild(p)); return r.copia; }
  function arremata(){
    const b = folhas[folhas.length - 1], a = folhas[folhas.length - 2]; if(!a || !b) return; const H = b.corpo.clientHeight, sb = b.corpo.firstElementChild, sa = a.corpo.lastElementChild;
    if(!sb || !sa || !eh(sb, '.tx-s.cont') || !eh(sa, '.tx-s') || alto(b.corpo) > H * .2) return;
    const fl = [...sa.children].reverse().find(x => eh(x, '.tx-fluxo')); if(!fl || sa.lastElementChild !== fl || [...fl.querySelectorAll('p,li,table,figure,.tx-va,.tx-solto')].length < 2) return;
    const antes = a.corpo.innerHTML, antesB = b.corpo.innerHTML, p = tira(fl, H); if(!p) return;
    // o parágrafo que estava cortado entre as duas folhas volta a ser um só
    const pa = [...p.querySelectorAll('.parte')].pop(), re = sb.querySelector('.resto'); if(pa && re && pa.tagName === re.tagName && !pa.contains(re)){ let pai = re.parentElement; pa.append(' ', ...re.childNodes); pa.classList.remove('parte'); pa.style.textAlignLast = ''; re.remove(); while(pai && pai !== sb && !pai.textContent.trim()){ const x = pai.parentElement; pai.remove(); pai = x; } }
    sb.insertBefore(p, sb.firstChild);
    if(b.corpo.scrollHeight > b.corpo.clientHeight + 1 || alto(a.corpo) < H * .3){ a.corpo.innerHTML = antes; b.corpo.innerHTML = antesB; } }
  return { poe, nova, abre, fecha, arremata, folhas, get n(){ return n; }, comeca(k){ n = k; } };
}
