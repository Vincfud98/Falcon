/* Falcon · Plano de estudos · Baixar em PDF (etapa 5, 12/12/2026). O plano que conversa com o aluno, no jeito do plano da
   Andrea: folhas A4, sumário clicável e três temas sobre o MESMO conteúdo (Falcon clássico, Caderno e Passaporte). Todos os
   números saem do mesmo cálculo das telas (PE.P); os textos, de plano/pdf-textos.js; o estilo, de plano-pdf.css.
   O documento vive numa página própria dentro da janela (um iframe): o que se vê na prévia é o que vai para o papel, sem a
   cara do site nem o tamanho de letra que a pessoa escolheu nele. As folhas se dividem por altura medida (a régua).
   Imprimir ou salvar segue a rota do Compilar (CompileLicenca): CPF e código de verificação no pé de cada folha. Sem marca
   d'água (pedido do dono, 12/12/2026: o plano já é da pessoa, com o nome dela): quem responde pelo arquivo é o código, único
   em cada um e gravado no servidor. No Passaporte ele também abre a segunda linha da faixa de máquina, na capa e em todas as
   folhas. De quem é um código: Admin › Plano de estudos › De quem é o PDF (admin-plano.js).
   Na Sala da diretora (17/12/2026, pedido da Andrea) a equipe também baixa: o mesmo arquivo, como "cópia da equipe", sem o CPF
   de ninguém. A janela, o código e a licença dela vêm de plano-equipe.js (S.arquivo).
   Carregado só no clique (plano-telas.js, PlanoEstudos.mais). A cara é a da maquete aprovada (v7). */
(function(){
  'use strict';
  const PE = window.PlanoPE, D = window.PlanoDados, M = PE.M, esc = PE.esc, ST = PE.ST, hm = PE.hm, dec = PE.dec;
  const T = window.PlanoPdfTextos, IMG = 'img/plano/';

  // os três temas ficam em base.js (PE.PDF_TEMAS): o painel da equipe lista os temas sem baixar o PDF
  const TEMAS = PE.PDF_TEMAS;
  // 15/12/2026 (pedido do dono): o PDF sai só no tema Passaporte. O Falcon clássico e o Caderno ficam guardados e o admin liga
  // cada um em Admin › Plano de estudos › PDF (chave pdf_temas do plano_config, lista dos temas a mais; sem a chave, nenhum)
  const temasLigados = function(){ const x = (PE.ADM || {}).pdfTemas || []; return TEMAS.filter(function(t){ return t.id === 'passaporte' || x.indexOf(t.id) >= 0; }); };
  const temaAtual = function(){ return temasLigados().some(function(t){ return t.id === ST.pdfTema; }) ? ST.pdfTema : 'passaporte'; };
  // o tema desta montagem: a pauta do Caderno é mais alta (as folhas se dividem em outros pontos) e o visto,
  // os carimbos, os furos e a página de Observações só existem no Passaporte
  let TEMA = 'classico';
  // a altura de uma linha da pauta do Caderno, a mesma de --pa em src/plano-v5-pdf.css (para as contas de altura)
  const PA = 24;
  // títulos dos passos: os mesmos da tela do formulário (PE.FORM_TITULOS, de ui/form.js), lidos na hora de montar
  const PASSO = new Proxy({}, { get: function(o, k){ const x = (PE.FORM_TITULOS || []).find(function(t){ return t.id === k; }); return x ? x.titulo : undefined; } });
  const ORDEM_MATS = ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP', 'ING', 'ESP', 'FRA'];
  const LP_GRUPO = ['LP', 'LPL', 'RED'];

  // ── utilidades ──
  const primeiro = function(a){ return String(a.nome || '').split(' ')[0]; };
  const tpl = function(s, a, P){ return String(s).replace(/\{nome\}/g, primeiro(a)).replace(/\{horas\}/g, dec(PE.horasSemana(a), 0)).replace(/\{fim\}/g, PE.mesAno(P.fim)); };
  const nomeMat = function(s){ return s === 'LP' ? 'Português' : s === 'DIR' ? 'Direito Interno' : PE.NOME[s] || s; };
  const chaveEdital = function(s){ return s === 'DIP' ? 'DIR' : s === 'FRA' ? 'ESP' : s; };
  const minDe = function(P, s){ return s === 'LP' ? LP_GRUPO.reduce(function(t, x){ return t + (P.estudo[x] || 0); }, 0) : P.estudo[s] || 0; };
  const doGrupo = function(sig, s){ return s === 'LP' ? LP_GRUPO.indexOf(sig) >= 0 : sig === s; };
  const minSemana = function(sem, s){ let t = 0; for(let d = 0; d < 7; d++) (sem[d] || []).forEach(function(x){ if(doGrupo(x.sig, s)) t += x.min; }); return t; };
  // os pesos são os do Admin do plano (PE.ADM: 2026, média das duas fases; Direito 40% e DIP 60%), os mesmos da tela Pesos
  const pesoPlano = function(s){ const w = PE.ADM.pesoProva; return w[s] != null ? w[s] : w[PE.SIG[s] || s] || 0; };
  const pesoFase = function(x, s){ return (s === 'DIR' || s === 'DIP' ? x.DIR * (s === 'DIP' ? 0.6 : 0.4) : x[s]) || 0; };
  const pct = function(x){ return dec(x * 100, 1).replace(',0', '') + '%'; };
  const temFalcon = function(a, s){ return !!(a.falcon || {})[PE.SIG[s] || s]; };
  const semanasEntre = function(i, f){ return Math.max(1, Math.round((PE.difDias(i, f) + 1) / 7)); };
  const ico = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M10 8l6 4-6 4z"/></svg>',
    agenda: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M8.5 14.5l2.3 2.3 4.7-4.6"/></svg>',
    entrada: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h12M11 8l4 4-4 4M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4"/></svg>',
    saida: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 12h12M17 8l4 4-4 4M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4"/></svg>',
    imprimir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2"/><rect x="6" y="14" width="12" height="7"/></svg>'
  };
  // as matérias das fichas, na ordem da prova (Português junta gramática, leitura e redação)
  function fichaMats(a, P){
    const no = {}; P.fases.forEach(function(f){ (f.mats || []).forEach(function(s){ no[PE.SIG[s] || s] = 1; }); });
    (P.semanas || []).forEach(function(w){ (w.mats || []).forEach(function(m){ no[PE.SIG[m.sig] || m.sig] = 1; }); for(let d = 0; d < 7; d++) (w.sem[d] || []).forEach(function(x){ no[PE.SIG[x.sig] || x.sig] = 1; }); });
    return ORDEM_MATS.filter(function(s){ return no[s] || minDe(P, s) > 0; });
  }
  // em que fases a matéria aparece
  function fasesDe(P, s){ return P.fases.filter(function(f){ return (f.mats || []).some(function(x){ return doGrupo(x, s); }); }); }

  // os livros por onde começar uma matéria, sem repetir: os da matéria inteira e, depois, os de cada módulo (etapa 7)
  function comecar(s, n){
    const vi = {}, out = []; PE.livrosDe(s).forEach(function(g){ g.base.forEach(function(x){ if(!vi[x.o.id]){ vi[x.o.id] = 1; out.push(x); } }); });
    return out.slice(0, n);
  }
  // ── o mosaico da capa: capas das matérias, das unidades (quem tem a Falcon) e dos livros ──
  function mosaico(a, mats){
    const largas = [], livros = [], vistos = {};
    mats.forEach(function(s){ const c = PE.CURSO[s]; if(c && c.capa && !vistos[c.capa]){ vistos[c.capa] = 1; largas.push(c.capa); } });
    mats.forEach(function(s){
      if(!temFalcon(a, s) || !PE.unidadesDe) return;
      PE.unidadesDe(s, a).slice(0, 6).forEach(function(u){ const c = PE.capaUnidade(s, u.n); if(c && !vistos[c]){ vistos[c] = 1; largas.push(c); } });
    });
    const ids = [];
    (a.livros || []).forEach(function(l){ if(l.id) ids.push(l.id); });
    mats.forEach(function(s){ if(!temFalcon(a, s)) comecar(s, 4).forEach(function(x){ ids.push(x.o.id); }); });
    mats.forEach(function(s){ if(temFalcon(a, s)) comecar(s, 1).forEach(function(x){ ids.push(x.o.id); }); });
    ids.forEach(function(id){ const o = PE.livroDe(id); if(o && o.capa && !vistos['l' + id]){ vistos['l' + id] = 1; livros.push(o); } });
    const tiles = []; let i = 0, j = 0, cel = 0;
    // 6 colunas x 7 linhas de células 2:3 (sobra um pouco: a capa corta)
    while(cel < 46 && (largas.length || livros.length)){
      const usarLarga = largas.length && (!livros.length || tiles.length % 3 !== 2);
      if(usarLarga){ tiles.push('<span class="p4-tile larga"><img src="' + esc(largas[i % largas.length]) + '" alt=""></span>'); i++; cel += 2; }
      else { const o = livros[j % livros.length]; tiles.push('<span class="p4-tile livro"><img src="' + esc(o.capa) + '" alt=""></span>'); j++; cel += 1; }
    }
    return '<div class="p4-mosaico" aria-hidden="true">' + tiles.join('') + '</div>';
  }
  // as letras "de máquina" do tema Passaporte (só enfeite; mostram o nome da pessoa): A a Z, 0 a 9 e "<"
  const maq = function(s){ return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '<'); };
  const linha44 = function(s){ return (s + '<'.repeat(44)).slice(0, 44); };
  const nomeMaq = function(a){ const partes = String(a.nome || '').split(' '), sob = partes.slice(1).join(' ') || partes[0]; return maq(sob) + '<<' + maq(partes[0]); };
  const aammdd = function(k){ return String(k || '').replace(/-/g, '').slice(2); };
  // o código do arquivo (UBQ-XXXXXXXXXXXX) abre a segunda linha, como o número no passaporte de verdade. Ele nasce só quando a
  // pessoa salva: a prévia deixa o lugar em branco ("<"), do mesmo tamanho, e pdfImprimir o preenche
  const COD_VAZIO = '<!--cod-->' + esc('UBQ' + '<'.repeat(14)), codMaq = function(c){ return esc((maq(c) + '<'.repeat(17)).slice(0, 17)); };
  function mrz(a, P){
    const l1 = linha44('P<CACD' + nomeMaq(a));
    const datas = (maq(a.inicio.replace(/-/g, '')) + '<' + maq(P.fim.replace(/-/g, '')) + '<'.repeat(27)).slice(0, 27);
    // o "<" vai escapado: solto, o navegador o lê como começo de uma etiqueta HTML e a linha some
    return '<div class="p4-mrz" aria-hidden="true"><span>' + esc(l1) + '</span><span>' + COD_VAZIO + esc(datas) + '</span></div>';
  }
  // o visto de cada ciclo: chip no clássico, marca à mão no caderno, carimbo no passaporte
  function visto(f){
    const est = f.fim < PE.HOJE ? 'feito' : f.ini <= PE.HOJE ? 'agora' : 'futuro';
    const txt = est === 'feito' ? 'Concluído em ' + PE.dataCurta(f.fim) : est === 'agora' ? 'Em curso desde ' + PE.dataCurta(f.ini) : 'Previsto para ' + PE.mesAno(f.ini);
    // "Ciclo 1 · as histórias" (ciclos montados pela pessoa): o número em destaque, o apelido embaixo
    const nome = String(f.nome || ''), corte = nome.indexOf(' · ');
    return '<span class="p4-visto ' + est + '"><b>' + esc(corte > 0 ? nome.slice(0, corte) : nome) + '</b>' + (corte > 0 ? '<u>' + esc(nome.slice(corte + 3)) + '</u>' : '') + '<i>' + esc(txt) + '</i></span>';
  }
  // ── Passaporte (v5): o visto colado de cada ciclo, os carimbos, os furos e a página de Observações.
  //    Lembra um passaporte, mas não imita o documento de verdade: sem brasão e sem nome de país ──
  const dataCarimbo = function(k){ return k.slice(8, 10) + ' ' + PE.MESES[+k.slice(5, 7) - 1].slice(0, 3).toUpperCase() + ' ' + k.slice(0, 4); };
  // v6: os carimbos do Passaporte, cada tipo com forma e cor próprias (R5-1). Batido quando o dia já chegou; antes,
  // só o contorno tracejado, mais claro ("previsto").
  //  · entrada: v6.1 (retorno 6) volta ao carimbo da v5, retângulo de borda dupla com a data inteira numa linha
  //    ("parecia mais um carimbo"; o redondo vermelho parecia "um círculo feito no paint")
  //  · saída: retângulo de cantos cortados, vermelho (o fim); a moldura é um SVG, porque a borda de CSS não corta o canto
  //  · todos: a tinta irregular de borracha (uma máscara de ruído no CSS); cada carimbo desloca a máscara conforme a
  //    data, para as falhas da tinta não se repetirem iguais de um carimbo para o outro
  const MOLDURA_SAIDA = '<svg class="p6-car-moldura" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><polygon points="9,1.5 91,1.5 98.5,10 98.5,50 91,58.5 9,58.5 1.5,50 1.5,10"/><polygon class="in" points="11,5 89,5 95,12 95,48 89,55 11,55 5,48 5,12"/></svg>';
  const tinta = function(txt){ let h = 0; for(let i = 0; i < txt.length; i++) h = (h * 31 + txt.charCodeAt(i)) % 9973; return ' style="--p6-mx:-' + (h % 53) + 'px;--p6-my:-' + (Math.floor(h / 53) % 47) + 'px"'; };
  function carimbo(tipo, k, rot){
    const batido = tipo === 'entrada' ? k <= PE.HOJE : k < PE.HOJE;
    return '<span class="p6-car ' + tipo + (batido ? '' : ' previsto') + '"' + tinta(tipo + k + rot) + '>' + (tipo === 'saida' ? MOLDURA_SAIDA : '') +
      '<span class="p6-car-topo">' + ico[tipo] + (tipo === 'entrada' ? 'Entrada' : 'Saída') + '</span>' +
      '<b>' + dataCarimbo(k) + '</b><span class="p6-car-pe">' + esc(rot) + (batido ? '' : ' · previsto') + '</span></span>';
  }
  //  · trânsito: oval, verde, com o período (as revisões e cada semana da Rotina). v6.1: desenhado como um carimbo de
  //    data de verdade (um SVG): anel duplo, "Trânsito" no arco de cima, a semana ou a revisão no arco de baixo e o
  //    período no meio, entre dois fios. Cada carimbo tem os próprios caminhos (o id do arco é único no documento)
  let nTransito = 0;
  function transito(ini, fim, rot){
    const batido = ini <= PE.HOJE, mesmoAno = ini.slice(0, 4) === fim.slice(0, 4), id = 'p6tr' + (++nTransito);
    const curta = function(k){ return k.slice(8, 10) + ' ' + PE.MESES[+k.slice(5, 7) - 1].slice(0, 3).toUpperCase(); };
    const datas = mesmoAno ? curta(ini) + ' a ' + curta(fim) : dataCarimbo(ini) + ' a ' + dataCarimbo(fim);
    const cima = 'TRÂNSITO' + (batido ? '' : ' · PREVISTO'), baixo = ((mesmoAno ? ini.slice(0, 4) + ' · ' : '') + rot).toUpperCase();
    // textos longos encolhem para caber no arco (e a data, entre os fios)
    const ajusta = function(t, cabe, larg){ return t.length > cabe ? ' textLength="' + larg + '" lengthAdjust="spacingAndGlyphs"' : ''; };
    return '<span class="p6-car transito' + (batido ? '' : ' previsto') + '"' + tinta('t' + ini + rot) + '><svg class="p6-car-oval" viewBox="0 0 140 70" aria-hidden="true">' +
      '<ellipse class="fora" cx="70" cy="35" rx="68" ry="33"/><ellipse class="dentro" cx="70" cy="35" rx="64" ry="29"/>' +
      '<path id="' + id + 'a" d="M14 35A56 21 0 0 1 126 35"/><path id="' + id + 'b" d="M9 35A61 26 0 0 0 131 35"/>' +
      '<text class="arco"><textPath href="#' + id + 'a" startOffset="50%" text-anchor="middle"' + ajusta(cima, 20, 96) + '>' + esc(cima) + '</textPath></text>' +
      '<text class="arco"><textPath href="#' + id + 'b" startOffset="50%" text-anchor="middle"' + ajusta(baixo, 24, 108) + '>' + esc(baixo) + '</textPath></text>' +
      '<line x1="30" y1="25.5" x2="110" y2="25.5"/><line x1="30" y1="45" x2="110" y2="45"/>' +
      '<text class="data" x="70" y="39.2" text-anchor="middle"' + ajusta(datas, 16, 100) + '>' + esc(datas) + '</text></svg></span>';
  }
  //  · anotação oficial: retângulo de borda dupla, tinta azul, letra de máquina, um pouco torto. No Passaporte, entra
  //    no lugar de toda nota à mão (no Caderno as notas à mão ficam: são a estética dele)
  const frase = function(t){ t = String(t || '').trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? '' : '.') : ''; };
  function anotacao(txt, cls){
    return '<span class="p6-anot' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><span class="p6-anot-cab">Anotação oficial</span><span class="p6-anot-txt">' + esc(frase(txt)) + '</span></span>';
  }
  //  · selos (v7, retorno 7): cada matéria tem o seu, gravado a traço, numa tinta só e num formato próprio (img/plano/selo-*: .jpg a arte, -r.png o recorte do picote, -s.png a sombra). O papel, o picote, a moldura, a gravura e a sigla já vêm na imagem; aqui só se escreve, na
  //    etiqueta em branco, quantos capítulos a matéria tem. Os do ciclo (C1 a C4) são da mesma família, com o logo da Ubique.
  //    w, h: o tamanho da arte; cor: a tinta; cx: [x, y, largura, altura] da etiqueta na arte; l: a largura no papel, em px
  const SELOS = {
    HB: { w: 900, h: 690, cor: '#1f4468', cx: [268, 578, 364, 84], l: 138 }, HM: { w: 660, h: 920, cor: '#6b4527', cx: [150, 812, 360, 80], l: 100 },
    PI: { w: 880, h: 880, cor: '#17503c', cx: [262, 728, 356, 82], l: 130 }, GEO: { w: 960, h: 960, cor: '#46536a', cx: [350, 701, 260, 78], l: 142 },
    ECO: { w: 820, h: 820, cor: '#8a6420', cx: [222, 690, 376, 88], l: 118 }, DIR: { w: 680, h: 920, cor: '#a32638', cx: [150, 782, 380, 86], l: 100 },
    DIP: { w: 940, h: 660, cor: '#5d6424', cx: [330, 368, 280, 66], l: 142 }, LP: { w: 1080, h: 450, cor: '#f6eddb', cx: [690, 258, 312, 84], l: 178 },
    ING: { w: 450, h: 1080, cor: '#1d5a66', l: 62 }, ESP: { w: 820, h: 820, cor: '#a4502a', l: 116 }, FRA: { w: 1040, h: 910, cor: '#7d4a7c', l: 138 },
    C1: { w: 680, h: 860, cor: '#6b4527', cx: [118, 566, 444, 176], l: 104 }, C2: { w: 900, h: 640, cor: '#1f4468', cx: [442, 176, 392, 280], l: 142 },
    C3: { w: 840, h: 840, cor: '#17503c', cx: [200, 432, 440, 148], l: 126 }, C4: { w: 700, h: 860, cor: '#a32638', cx: [112, 582, 476, 172], l: 106 }
  };
  // a obliteração: um pedaço do carimbo do correio (o arco do carimbo de data, as ondas da máquina ou as barras)
  const OBLS = { arco: 1, ondas: 1, barras: 1 };
  const nCaps = function(n){ return n + (n === 1 ? ' capítulo' : ' capítulos'); };
  // o: { txt, sub, l (largura), rot (graus), obl: [tipo, x%, y%, largura%, graus], cls, alt }
  function seloArte(id, o){
    const S = SELOS[id]; if(!S) return '';
    o = o || {};
    const arq = IMG + 'selo-' + id.toLowerCase(), l = o.l || S.l, k = l / S.w, pc = function(v, t){ return (v / t * 100).toFixed(2) + '%'; }, c = S.cx, ob = o.obl;
    let txt = '';
    if(c && o.txt){
      // a letra cabe na etiqueta: mede pela largura (cerca de 0,42 em por letra na Cormorant) e pela altura
      const t = String(o.txt), f1 = Math.min(c[2] * 0.95 / (t.length * 0.425), c[3] * (o.sub ? 0.56 : 0.92)) * k, f2 = o.sub ? Math.min(c[2] * 0.9 / (String(o.sub).length * 0.4), c[3] * 0.33) * k : 0;
      txt = '<span class="p7-selo-t" style="left:' + pc(c[0], S.w) + ';top:' + pc(c[1], S.h) + ';width:' + pc(c[2], S.w) + ';height:' + pc(c[3], S.h) + ';color:' + S.cor + ';font-size:' + f1.toFixed(2) + 'px"><b>' + esc(t) + '</b>' + (o.sub ? '<i style="font-size:' + f2.toFixed(2) + 'px">' + esc(o.sub) + '</i>' : '') + '</span>';
    }
    return '<span class="p7-selo s-' + id.toLowerCase() + (o.cls ? ' ' + o.cls : '') + '" style="width:' + l + 'px;height:' + (S.h * k).toFixed(1) + 'px' + (o.rot ? ';transform:rotate(' + o.rot + 'deg)' : '') + '">' +
      // a arte vai em JPEG, com o recorte e a sombra à parte: assim o PDF guarda cada selo comprimido e uma vez só
      '<img class="p7-selo-sombra" src="' + arq + '-s.png" alt=""><img class="p7-selo-arte" style="-webkit-mask-image:url(' + arq + '-r.png);mask-image:url(' + arq + '-r.png)" src="' + arq + '.jpg" alt="' + esc(o.alt || '') + '" width="' + S.w + '" height="' + S.h + '">' + txt +
      (ob && OBLS[ob[0]] ? '<img class="p7-obl" src="' + IMG + 'obl-' + ob[0] + '.webp" alt="" style="left:' + ob[1] + '%;top:' + ob[2] + '%;width:' + ob[3] + '%;transform:rotate(' + (ob[4] || 0) + 'deg)">' : '') + '</span>';
  }
  PE.PDF7 = { SELOS: SELOS, seloArte: seloArte, nCaps: nCaps };
  // como cada selo aparece colado: a inclinação e, em alguns, a obliteração. Sempre igual para a mesma matéria e a mesma
  // folha (k = a folha), para o PDF não mudar a cada vez que se abre
  const COLADO = {
    HB: [[-3, ['ondas', 46, -14, 78, 8]], [4], [-6, ['barras', 44, 36, 66, -14]]], HM: [[3], [-5, ['arco', -30, -14, 110, 0]], [2]], PI: [[-5, ['arco', 34, -18, 92, 0]], [6], [-2, ['ondas', -20, 50, 90, -12]]],
    GEO: [[2], [-4, ['barras', -14, 8, 62, 12]], [5]], ECO: [[-4, ['ondas', -26, 46, 96, -10]], [3], [-2, ['arco', 30, -20, 96, 0]]], DIR: [[4, ['barras', 34, 48, 100, -10]], [-3], [5, ['ondas', -30, -4, 120, 10]]],
    DIP: [[-2], [5, ['ondas', 40, 34, 76, -8]], [-4]], LP: [[2, ['arco', -12, -54, 62, 0]], [-2], [3, ['ondas', 48, -30, 62, 6]]], ING: [[-4], [3, ['ondas', -60, 60, 200, -8]], [-2]],
    ESP: [[5, ['ondas', 30, 52, 92, -9]], [-4], [3]], FRA: [[-3, ['arco', 40, 20, 80, 0]], [4], [-5]]
  };
  // o selo do ciclo, no Cronograma aberto: "Ciclo 1" e "5 matérias" (o que o dono gostou), com formato e cor de cada ciclo
  const SELO_CICLO = { C1: [4, ['ondas', -34, 42, 112, -12]], C2: [-3], C3: [5, ['arco', -30, -10, 100, 0]], C4: [3] };
  function seloDoCiclo(f, sigs, cls){
    const id = f.ciclo && f.tipo === 'estudo' ? 'C' + ((f.ciclo - 1) % 3 + 1) : 'C4', c = SELO_CICLO[id], sub = sigs.length + (sigs.length === 1 ? ' matéria' : ' matérias');
    return seloArte(id, { txt: nomeCurto(f), sub: sub, rot: c[0], obl: f.fim < PE.HOJE || f.ini <= PE.HOJE ? c[1] : null, cls: cls, alt: 'Selo d' + (PE.ehEtapa(f) ? 'a ' : 'o ') + nomeCurto(f) + ', ' + sub });
  }
  function seloMateria(a, s, k, o){
    const c = (COLADO[s] || [[0]])[k % (COLADO[s] || [0]).length], n = PE.capsDe(s).length;
    return seloArte(s, Object.assign({ txt: n ? nCaps(n) : '', rot: c[0], obl: c[1], alt: 'Selo de ' + nomeMat(s) + (n ? ', ' + nCaps(n) : '') }, o || {}));
  }
  //  · o selo do cartão de embarque fica como era (retorno 7: "gostei" do cartão): a estampilha dourada, com a duração
  function seloCartao(o){
    const cumprido = o.fim && o.fim < PE.HOJE, agora = !cumprido && o.ini && o.ini <= PE.HOJE, v = String(o.valor);
    return '<span class="p6-selo ' + (cumprido ? 'cumprido' : agora ? 'agora' : 'futuro') + ' no-bp" aria-hidden="true"><span class="p6-selo-in"><span class="p6-selo-cab">Selo consular</span><img src="' + IMG + 'logo-ubique.svg" alt="">' +
      '<b' + (v.length > 9 ? ' class="longo"' : '') + '>' + esc(v) + '</b><span class="p6-selo-nome">' + esc(o.nome) + '</span><span class="p6-selo-pe">Grupo Ubique · Falcon</span></span>' +
      (cumprido ? '<span class="p6-selo-obl"><svg viewBox="0 0 80 40" aria-hidden="true"><path d="M0 8q10-6 20 0t20 0t20 0t20 0M0 18q10-6 20 0t20 0t20 0t20 0M0 28q10-6 20 0t20 0t20 0t20 0"/></svg><i>Cumprido ' + esc(dataCarimbo(o.fim)) + '</i></span>'
        : '<span class="p6-selo-est">' + (agora ? 'em curso' : 'a cumprir') + '</span>') + '</span>';
  }
  // o papel picotado em volta de uma foto (as capas dos livros): um contorno de furos, em vetor, do tamanho pedido
  function picote(w, h, passo, r){
    passo = passo || 5; r = r || passo * 0.31;
    const lado = function(x0, y0, dx, dy, t){ const n = Math.round(t / passo), p = t / n; let d = ''; for(let i = 0; i < n; i++){ const m = (i + 0.5) * p; d += 'L' + (x0 + dx * (m - r)).toFixed(2) + ' ' + (y0 + dy * (m - r)).toFixed(2) + 'A' + r.toFixed(2) + ' ' + r.toFixed(2) + ' 0 0 0 ' + (x0 + dx * (m + r)).toFixed(2) + ' ' + (y0 + dy * (m + r)).toFixed(2); } return d + 'L' + (x0 + dx * t).toFixed(2) + ' ' + (y0 + dy * t).toFixed(2); };
    return '<svg class="p7-picote" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" aria-hidden="true"><path d="M0 0' + lado(0, 0, 1, 0, w) + lado(w, 0, 0, 1, h) + lado(w, h, -1, 0, w) + lado(0, h, 0, -1, h) + 'Z"/></svg>';
  }
  // a capa do livro da lista; a obra que ainda não tem imagem mostra o título e o autor
  const autor1 = function(o){ return String(o.a || '').split(',')[0]; };
  const capaLivro = function(o){ return o.capa ? '<img src="' + esc(o.capa) + '" alt="">' : '<span class="p4-livro-tx"><b>' + esc(o.t) + '</b><i>' + esc(autor1(o)) + '</i></span>'; };
  // a tinta de cada matéria: a mesma do selo dela
  const TINTA = { HB: '#1f4468', HM: '#6b4527', PI: '#17503c', GEO: '#46536a', ECO: '#8a6420', DIR: '#a32638', DIP: '#5d6424', LP: '#59366f', ING: '#1d5a66', ESP: '#a4502a', FRA: '#7d4a7c' };
  //  · a capa de livro como selo colado (R7-2): o papel picotado em volta da foto, um pouco torto, e em alguns um pedaço
  //    de obliteração. Sem capa (um material que a pessoa escreveu), o selo é só de letras, na tinta da matéria.
  //    x: { o: obra da lista } ou { livre, mats }; l: a largura do papel em px (múltiplo de 5, o passo do picote)
  const TORTO = [-2.6, 1.8, -1.2, 3, -3.4, 1.1, 2.4], OBL_LIVRO = { 0: ['ondas', 38, 58, 104, -12], 2: ['arco', -34, -14, 92, 0], 5: ['barras', 44, 4, 84, 14] };
  function seloLivro(x, k, l){
    const m = Math.round(l * 0.08), c = l - 2 * m, h = Math.round((c * 1.5 + 2 * m) / 5) * 5, y = (h - c * 1.5) / 2, ob = OBL_LIVRO[k % 7], s = (x.mats || (x.o || {}).m || [])[0] || '', nomeL = curto(x.o ? x.o.t : x.livre || 'Livro', 46);
    const dentro = x.o && x.o.capa ? '<span class="p4-livro" style="left:' + m + 'px;top:' + y + 'px;width:' + c + 'px;height:' + (c * 1.5) + 'px">' + capaLivro(x.o) + '</span>'
      : '<span class="p7-livro-tx" style="left:' + m + 'px;top:' + y + 'px;width:' + c + 'px;height:' + (c * 1.5) + 'px;--t:' + (TINTA[s] || '#8a6420') + '"><i>' + esc(s || 'CACD') + '</i><b style="font-size:' + Math.min(c * 0.16, c * 1.35 / Math.max.apply(null, nomeL.split(' ').map(function(p){ return p.length; }))).toFixed(1) + 'px">' + esc(nomeL) + '</b><u></u></span>';
    return '<span class="p7-livro" style="width:' + l + 'px;height:' + h + 'px;transform:rotate(' + TORTO[k % 7] + 'deg)">' + picote(l, h, 5) + dentro +
      (ob && l >= 80 ? '<img class="p7-obl" src="' + IMG + 'obl-' + ob[0] + '.webp" alt="" style="left:' + ob[1] + '%;top:' + ob[2] + '%;width:' + ob[3] + '%;transform:rotate(' + ob[4] + 'deg)">' : '') + '</span>';
  }
  // os textos que mudam com o jeito do plano ({parte}, {trecho}…): T.jeito diz as palavras de cada um
  const doJeito = function(a, t){ const J = T.jeito[a.modo === 'sequencia' ? 'sequencia' : 'ciclos']; return String(t).replace(/\{(\w+)\}/g, function(m, k){ return J[k] || m; }); };
  // o nome curto da fase ("Ciclo 1"), sem o apelido que a pessoa deu ("Ciclo 1 · as histórias")
  const nomeCurto = function(f){ const n = String(f.nome || ''), c = n.indexOf(' · '); return c > 0 ? n.slice(0, c) : n; };
  // o visto colado no começo de cada ciclo: faixa de segurança no alto, os campos e as duas linhas de máquina no pé
  function vistoColado(a, P, f, minSem, porMateria){
    const num = f.tipo === 'final' ? 'RG' : f.tipo === 'retafinal' ? 'RF' : PE.ehEtapa(f) ? 'E' + f.nome.replace(/\D/g, '') : f.ciclo ? 'C' + f.ciclo : 'IN', tit = nomeCurto(f), nome = String(f.nome || '');
    const campos = [['Titular', a.nome], ['Válido de', dataCarimbo(f.ini)], ['Até', dataCarimbo(f.fim)], ['Duração', semanasEntre(f.ini, f.fim) + ' semanas'], ['Por semana', hm(minSem)], ['Matérias e horas por semana', porMateria]];
    const l1 = linha44('V<UBQ' + nomeMaq(a)), l2 = linha44(num + '<' + aammdd(f.ini) + '<' + aammdd(f.fim) + '<CACD<' + maq(tit));
    // v6.1 (retorno 6): o logo volta ao canto do visto, como na v5; o selo consular do ciclo foi para o Cronograma aberto
    return '<div class="p5-visto"><div class="p5-visto-faixa" aria-hidden="true"><span>' + 'Grupo Ubique · Falcon · visto de estudo · '.repeat(5) + '</span></div>' +
      '<div class="p5-visto-corpo"><img class="p5-visto-logo" src="' + IMG + 'logo-ubique.svg" alt="">' +
      '<div class="p5-visto-cab"><b>Visto de estudo</b><span>' + esc(nome) + '</span><i>Nº ' + num + '-' + f.ini.slice(0, 4) + '</i></div>' +
      '<dl class="p5-visto-campos">' + campos.map(function(c, i){ return '<div' + (i === 0 ? ' class="titular"' : i === 5 ? ' class="larga"' : '') + '><dt>' + c[0] + '</dt><dd>' + esc(c[1]) + '</dd></div>'; }).join('') + '</dl>' +
      '<div class="p5-visto-mrz" aria-hidden="true"><span>' + esc(l1) + '</span><span>' + esc(l2) + '</span></div></div>' + carimbo('entrada', f.ini, tit) + '</div>';
  }
  // o número da página perfurado em furinhos (matriz de 5 x 7 pontos por algarismo)
  const DIGITOS = ['01110100011001110101110011000101110', '00100011000010000100001000010001110', '01110100010000100010001000100011111', '11111000100010000010000011000101110', '00010001100101010010111110001000010',
    '11111100001111000001000011000101110', '00110010001000011110100011000101110', '11111000010001000100010000100001000', '01110100011000101110100011000101110', '01110100011000101111000010001001100'];
  function furos(n){
    const ds = String(n).split(''), p = 3.4, larg = (ds.length * 6 - 1) * p;
    let c = '';
    ds.forEach(function(d, k){ const m = DIGITOS[+d]; for(let i = 0; i < 35; i++) if(m[i] === '1') c += '<circle cx="' + (k * 6 * p + (i % 5) * p + p / 2).toFixed(1) + '" cy="' + (Math.floor(i / 5) * p + p / 2).toFixed(1) + '" r="1.05"/>'; });
    return '<svg class="p5-furos" viewBox="0 0 ' + larg.toFixed(1) + ' ' + (7 * p).toFixed(1) + '" width="' + larg.toFixed(1) + '" height="' + (7 * p).toFixed(1) + '" aria-hidden="true">' + c + '</svg>';
  }
  // o que mudou no plano, a partir de quando e o que isso fez com a data do fim
  const mudouTxt = function(m){ return (m.txt ? ', ' + m.txt : '') + '. Vale a partir desta data' + (m.fimAntes && m.fimDepois && m.fimAntes !== m.fimDepois ? '; o fim do plano passa de ' + PE.dataCurta(m.fimAntes) + ' para ' + PE.dataCurta(m.fimDepois) : '') + '.' + (m.exemplo ? ' (exemplo)' : ''); };
  // a página de Observações: o que a diretora anotou ao conferir o plano, linhas para os acompanhamentos e o carimbo.
  // v6: as anotações dela e o visto saem à máquina, em tinta azul (sem letra de mão no Passaporte)
  function observacoes(a){
    const ped = a.pedido || {}, ok = ped.status === 'liberado', auto = ped.por === 'liberação automática';
    const notas = (ped.ajustes || []).map(function(t){ return '<li><span class="p5-obs-data">' + (ped.liberadoEm ? PE.dataCurta(ped.liberadoEm) : '') + '</span><span class="p5-obs-mao">' + esc(t) + '</span></li>'; });
    // v7 (retorno 7): cada mudança de rumo vira uma averbação, à máquina, como as outras notas oficiais
    let linhas = notas.length;
    const mud = PE.mudancas ? PE.mudancas(a) : [];
    mud.slice(-4).forEach(function(m){
      const t = 'Averbação: ' + m.titulo.charAt(0).toLowerCase() + m.titulo.slice(1) + mudouTxt(m);
      linhas += Math.ceil(t.length / 68 * 0.55);
      notas.push('<li class="averba"><span class="p5-obs-data">' + PE.dataCurta(m.em) + '</span><span class="p5-obs-mao">' + esc(t) + '</span></li>');
    });
    const marca = ok ? '<span class="p5-conferido"><span>' + (auto ? 'Liberado' : 'Conferido') + '</span><b>' + dataCarimbo(ped.liberadoEm) + '</b><i>' + (auto ? 'liberação automática' : 'diretora pedagógica') + '</i></span>'
      : '<span class="p5-conferido previsto"><span>Em conferência</span><i>a diretora ainda está revisando</i></span>';
    const lead = ok && !auto ? 'Esta página é da diretora pedagógica. Aqui ficam as anotações dela: o que ela mudou ao conferir o seu plano e, nas linhas em branco, o que for combinado nos acompanhamentos.'
      : ok ? 'Esta página é da diretora pedagógica. O seu plano foi liberado automaticamente; as linhas em branco ficam para as anotações dos acompanhamentos.'
      : 'Esta página é da diretora pedagógica. Ela está conferindo o seu plano: quando terminar, o carimbo e as anotações dela aparecem aqui.';
    const abre = titulo('Para a diretora', 'Observações', esc(lead + (mud.length ? ' Cada mudança de rumo do plano também fica registrada.' : ''))) + '<div class="p5-obs">' + marca + (ok && !auto ? '<span class="p5-obs-assina"><i>Visto</i>' + esc(ped.por) + '</span>' : '') + '<ol class="p5-obs-linhas">', fecha = '</ol></div>' + mao('leve esta página ao acompanhamento', 'esq');
    const folha = function(ls, brancas){ return abre + ls.join('') + '<li><span class="p5-obs-data"></span><span></span></li>'.repeat(brancas) + fecha; };
    let vazias = Math.max(0, 16 - linhas), ls = notas;
    while(vazias > 0 && mede([folha(ls, vazias)])[0] > UTIL) vazias--;
    while(ls.length > 1 && mede([folha(ls, vazias)])[0] > UTIL) ls = ls.slice(1);
    return folha(ls, vazias);
  }

  // ── Caderno (v5): cada linha de texto e de tabela em cima de uma linha da pauta. O CSS dá a todo texto a altura
  //    da pauta (--pa); o que não alinha sozinho (fotos, quadros, a grade, o gráfico, os post-its) tem a altura
  //    arredondada para cima até a próxima linha, para o texto seguinte voltar à pauta ──
  //    A mesma função roda na prévia e dentro do arquivo, antes de imprimir: por isso ela não usa nada de fora
  function alinha(doc){
    doc = doc && doc.querySelector ? doc : document;
    const r = doc.querySelector('.p4[data-tema="caderno"]:not(.p7-regua)'); if(!r) return;
    const SOLTOS = '.p4-caixa,.p4-video,.p4-numeros,.p4-serie,.p4-piramide,.p4-caminho,.p4-chips,.p4-rolar,.p4-ficha-topo,.p4-esteira,.p4-livros,.p4-agenda,.p4-vistos', css = doc.defaultView.getComputedStyle.bind(doc.defaultView);
    const pa = parseFloat(css(r).getPropertyValue('--pa')) || 26, els = Array.prototype.slice.call(r.querySelectorAll(SOLTOS));
    els.forEach(function(e){ e.style.minHeight = ''; });
    // do mais fundo para o mais raso (um solto pode ter outro dentro); em cada nível, primeiro lê todas as alturas, depois escreve
    const prof = function(e){ let d = 0; for(let x = e.parentElement; x && x !== r; x = x.parentElement) d++; return d; };
    const nivel = {}; els.forEach(function(e){ const k = prof(e); (nivel[k] = nivel[k] || []).push(e); });
    Object.keys(nivel).map(Number).sort(function(x, y){ return y - x; }).forEach(function(k){
      const hs = nivel[k].map(function(e){ return parseFloat(css(e).height) || 0; });
      nivel[k].forEach(function(e, i){ const alvo = Math.ceil(hs[i] / pa - 0.01) * pa; if(alvo - hs[i] > 0.2) e.style.minHeight = alvo + 'px'; });
    });
  }
  const alinharPauta = function(){ if(DOC) alinha(DOC); };
  // a nota à mão (Caderno e clássico); no Passaporte, a anotação oficial à máquina (v6, R5-1)
  const mao = function(txt, cls){ return TEMA === 'passaporte' ? anotacao(txt, cls) : '<span class="p4-mao' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + esc(txt) + '</span>'; };
  const tabela = function(cab, linhas, cls){ return '<table class="p4-tab' + (cls ? ' ' + cls : '') + '"><thead><tr>' + cab.map(function(c){ return '<th' + (c.n ? ' class="n"' : '') + '>' + c.t + '</th>'; }).join('') + '</tr></thead><tbody>' + linhas.join('') + '</tbody></table>'; };
  const titulo = function(rot, h, lead){ return '<span class="p4-rot">' + esc(rot) + '</span><h2 class="p4-h">' + esc(h) + '</h2>' + (lead ? '<p class="p4-lead">' + lead + '</p>' : ''); };
  const reparte = function(lista, n){ if(!lista.length) return []; const k = Math.ceil(lista.length / n), base = Math.floor(lista.length / k), sobra = lista.length % k, out = []; let i = 0; for(let p = 0; p < k; p++){ const t = base + (p < sobra ? 1 : 0); out.push(lista.slice(i, i + t)); i += t; } return out; };

  // ── a régua (v7): mede cada pedaço numa folha igual à do tema, fora da tela, em vez de adivinhar pela conta de letras.
  //    UTIL é quanto cabe no corpo de uma folha A4 (a folha menos as margens e o cabeçalho) ──
  let UTIL = 900;
  function naRegua(html, le){
    const r = DOC.createElement('div'); r.className = 'p4 p7-regua'; r.dataset.tema = TEMA; r.setAttribute('aria-hidden', 'true');
    r.innerHTML = '<div class="p4-folha"><div class="p4-cab"><span>Régua</span><span>Plano</span></div><div class="p4-corpo">' + html + '</div></div>';
    DOC.body.appendChild(r);
    try { return le(r); } finally { DOC.body.removeChild(r); }
  }
  const altura = function(e){ return e.getBoundingClientRect().height; };
  function acertaUtil(){ UTIL = 1123 - naRegua('', function(r){ const f = r.querySelector('.p4-folha'); f.style.minHeight = '0'; return altura(f); }) - (TEMA === 'caderno' ? PA : 6); }
  // a altura de cada pedaço solto (com as margens dele)
  function mede(partes){ return partes.length ? naRegua(partes.map(function(h){ return '<div class="p7-med">' + h + '</div>'; }).join(''), function(r){ return Array.prototype.map.call(r.querySelectorAll('.p7-med'), altura); }) : []; }
  // a altura de cada linha de uma tabela e a do cabeçalho dela (com as margens da tabela)
  function medeTabela(cab, linhas, cls){
    return naRegua('<div class="p7-med">' + tabela(cab, linhas, cls) + '</div>', function(r){
      const hs = Array.prototype.map.call(r.querySelectorAll('tbody tr'), altura);
      return { linhas: hs, cab: altura(r.querySelector('.p7-med')) - hs.reduce(function(t, x){ return t + x; }, 0) };
    });
  }

  // pedaços inteiros repartidos pelas folhas: `abre` começa a primeira; `segue`, as outras. Com `junta`, os pedaços vizinhos que
  // viram um só na mesma folha (linhas de uma tabela) são medidos já juntos, e a folha enche até o fim
  function flui(abre, segue, partes, junta){
    const alt = mede([abre, segue].concat(partes)), cheia = UTIL - (TEMA === 'caderno' ? PA : 0), fs = [[abre]]; let usado = alt[0], tem = 0;
    partes.forEach(function(p, i){
      const h = junta && tem ? mede([junta(fs[fs.length - 1].join('') + p)])[0] - usado : alt[2 + i];
      if(usado + h > cheia && (tem || alt[1] < alt[0])){ fs.push([segue]); usado = alt[1] + alt[2 + i]; tem = 0; } else usado += h;
      fs[fs.length - 1].push(p); tem++;
    });
    return fs.map(function(f){ return junta ? junta(f.join('')) : f.join(''); });
  }
  // quantos itens de uma lista cabem na folha: monta(n) devolve a folha com os n primeiros
  function cabem(n, monta){ let lo = 0, hi = n; const teto = UTIL - (TEMA === 'caderno' ? PA : 0); while(lo < hi){ const k = Math.ceil((lo + hi) / 2); if(mede([monta(k)])[0] <= teto) lo = k; else hi = k - 1; } return lo; }

  // ── as folhas ──
  function montaFolhas(){
    TEMA = temaAtual(); acertaUtil(); nTransito = 0;
    const a = PE.A(), P = PE.P; PER = PE.periodos ? PE.periodos(a, P) : {};
    const ped = a.pedido || {}, mats = fichaMats(a, P), hoje = PE.HOJE;
    const fase = PE.faseDe(P, hoje), passes = passaportesDe(a, P), pass = passes[passes.length - 1];
    const pags = [], sumario = [];
    const nova = function(sec, corpo, cls){ if(sec && !sumario.some(function(x){ return x.t === sec; })) sumario.push({ t: sec, p: pags.length + 1 }); pags.push({ sec: sec || '', corpo: corpo, cls: cls || '' }); };

    // 1. capa
    const status = ped.status === 'liberado' ? 'Revisado e liberado ' + (ped.por === 'liberação automática' ? 'automaticamente' : 'por ' + esc(ped.por)) + ' em ' + PE.dataCurta(ped.liberadoEm)
      : ped.status === 'rascunho' ? 'Rascunho: este plano ainda não foi para a diretora pedagógica' : 'Prévia: a diretora pedagógica ainda está revisando este plano';
    nova('', '<section class="p4-capa">' + mosaico(a, mats) + '<div class="p4-capa-sombra"></div>' +
      '<div class="p4-capa-marca"><span class="org">Grupo Ubique</span><span class="sep">·</span><span>Falcon</span></div>' +
      // o emblema da capa do Passaporte: o logo dourado da Ubique, pequeno, como numa capa de passaporte
      '<div class="p4-capa-emblema"><img src="' + IMG + 'logo-ubique.svg" alt=""><span>Plano de estudos</span><b class="p7-capa-temp">' + esc(pass.nome) + '</b><i class="p7-capa-num">Passaporte nº ' + esc(pass.numero) + '</i></div>' +
      '<div class="p4-capa-texto"><div class="p4-capa-sobre">Plano de estudos personalizado · CACD<span class="p7-capa-tn"> · ' + esc(pass.nome) + '</span></div><h1 class="p4-capa-tit">' + esc(a.nome) + '</h1>' +
      '<div class="p4-capa-sub">Do primeiro dia de estudo, ' + PE.dataCurta(a.inicio) + ', ao fim do plano, em ' + PE.mesAno(P.fim) + '</div>' +
      '<div class="p4-capa-data">Emitido em ' + PE.dataCurta(hoje) + '</div><div class="p4-capa-lic">' + status + '</div></div>' + mrz(a, P) + '</section>', 'capa');

    // 2. sumário (preenchido no fim) e os números do plano
    nova('', '', 'sumario');

    // 3. carta de boas-vindas
    const rev = ped.status === 'rascunho' ? T.cartaRevisao.rascunho : ped.status !== 'liberado' ? T.cartaRevisao.revisao : ped.por === 'liberação automática' ? T.cartaRevisao.auto : /andr[eé]a/i.test(ped.por || '') ? T.cartaRevisao.andrea : T.cartaRevisao.equipe;
    nova('Carta de boas-vindas', titulo('Boas-vindas', 'Uma carta antes de começar') +
      // o vídeo da Andrea: o link vem do painel do plano (Textos e vídeo); no papel, o quadro vira link. Sem vídeo, sem quadro
      (function(){ const url = PE.urlSegura(PE.ADM.videoAndrea), quadro = '<img src="img/andrea-marinho.jpg" alt="Andrea Marinho"><span class="p4-video-play">' + ico.play + '</span>';
        return url ? '<figure class="p4-video"><a class="p4-video-quadro" href="' + esc(url) + '" target="_blank" rel="noopener">' + quadro + '</a><figcaption>' + esc(T.video) + ' <a href="' + esc(url) + '" target="_blank" rel="noopener">Assistir ao vídeo</a></figcaption></figure>' : ''; })() +
      '<div class="p4-carta">' + T.carta.map(function(p, i){ return '<p' + (i === 0 ? ' class="p4-saud"' : '') + '>' + esc(doJeito(a, tpl(p, a, P)).replace('{revisao}', rev)) + '</p>'; }).join('') +
      '<div class="p4-assina"><span class="p4-assina-nome">' + esc(T.assinatura.nome) + '</span><span>' + esc(T.assinatura.cargo) + '</span></div></div>');

    // 4. como ler
    nova('Como ler este plano', titulo('Antes de tudo', 'Como ler este plano', esc(T.comoLer.intro)) + mao('leia uma vez com calma', 'dir') +
      '<div class="p4-tres">' + T.comoLer.partes.map(function(p, i){ return '<div class="p4-parte"><span class="p4-num">' + (i + 1) + '</span><h3>' + esc(p[0]) + '</h3><p>' + esc(doJeito(a, p[1])) + '</p></div>'; }).join('') + '</div>' +
      '<h3 class="p4-h3">Três combinados</h3><ol class="p4-lista">' + T.comoLer.regras.map(function(r){ return '<li>' + esc(r) + '</li>'; }).join('') + '</ol>' +
      '<div class="p4-caixa"><b>As três marcas de cada tarefa.</b> Feito: terminou. Feito em parte: começou e parou no meio (diga até onde). Não deu: hoje não foi possível. Nenhuma delas é nota: todas ajudam o plano a se ajustar a você.</div>');

    // 5. por que o seu plano é assim
    porqueSeuPlano(a).forEach(function(c){ nova('Por que o seu plano é assim', c); });

    // 5b. v7 (retorno 7): o tipo do plano, no tom certo: o que a pessoa vai conseguir (PE.promessaPlano, o único texto
    //     sobre isso nas telas e no PDF)
    nova('O seu plano', paginaPromessa(a, P));

    // 6. quanto tempo leva
    tempoAprovacao(a, P).forEach(function(c){ nova('Quanto tempo leva', c); });
    entreAprovados(a, P).forEach(function(c){ nova('Você entre os aprovados', c); });

    // 7. bom aluno × competitivo
    const B = T.bomAluno;
    nova('Bom aluno e candidato competitivo', titulo('Uma diferença importante', B.titulo, esc(B.abre)) +
      '<div class="p4-contraste"><div class="p4-contraste-cab"><span>O bom aluno</span><span>O candidato competitivo</span></div>' +
      B.linhas.map(function(l){ return '<div class="p4-contraste-lin"><p>' + esc(l[0]) + '</p><p>' + esc(l[1]) + '</p></div>'; }).join('') + '</div>' +
      '<p class="p4-fecho">' + esc(B.fecha) + '</p>');

    // 8. método e técnica
    nova('Método e técnica', metodoTecnica(a, mats));

    // 9. por que ciclos + as fases
    nova(a.modo === 'sequencia' ? 'A sequência do seu plano' : 'Os ciclos do seu plano', porqueCiclos(a, P));

    // 10. v7 (retorno 7): "A sua semana", ciclo por ciclo, logo depois dos ciclos
    (P.semanas || []).forEach(function(w){ nova('A sua semana', paginaCiclo(a, P, w)); });

    // 11. a ordem do dia
    ordemDoDia(a, P, fase).forEach(function(h){ nova('A ordem do dia', h); });

    // 12. quadro das matérias
    nova('O peso de cada matéria', quadroMaterias(a, P));

    // 13. uma ficha por matéria
    mats.forEach(function(s){ fichaMateria(a, P, s).forEach(function(c){ nova('As matérias', c); }); });

    // 13b. o Período de estudo, ao lado das fichas: módulo, capítulo e, com a Falcon, as unidades, com as datas
    periodoEstudo(a, P).forEach(function(c){ nova('Período de estudo', c); });

    // 14. cronograma: o geral e, depois, cada ciclo aberto por matéria (ponto 7)
    nova('Cronograma', cronograma(a, P), 'larga');
    P.fases.filter(function(f){ return f.tipo !== 'revisao'; }).forEach(function(f){ cronogramaCiclo(a, P, f).forEach(function(c){ nova('Cronograma', c, 'larga'); }); });

    // 14b. v7: a temporada de agora (um passaporte por temporada) e, se houver, os passaportes encerrados
    temporadas(a, P).forEach(function(c){ nova('As temporadas', c); });

    // 15. rotina
    rotina(a, P).forEach(function(c){ nova('Rotina', c); });

    // 16. revisões
    revisoes(a, P).forEach(function(c){ nova('Revisões', c); });

    // 17. técnicas
    tecnicas(a).forEach(function(c){ nova('Técnicas', c); });

    // 18. quando a vida acontece
    vida(a).forEach(function(c){ nova('Quando a vida acontece', c); });

    // 19. bibliografia
    bibliografia(a, P, mats).forEach(function(c){ nova('Bibliografia e materiais', c); });

    // 20. no Passaporte, a página de Observações da diretora, com o carimbo
    if(TEMA === 'passaporte') nova('Observações', observacoes(a));

    // 21. contatos
    nova('Acompanhamento e contatos', contatos(a));

    // o sumário, agora que as páginas têm número
    // v6 (R5-2): cada linha do sumário é um link para a folha (âncora #p4-fN). Na prévia, o clique rola a janela
    // até a folha (PE.ACOES.pdfIr); no PDF que o Chrome salva, o link interno vai para a página certa
    pags[1].corpo = titulo('Plano de estudos', 'Sumário') + '<ol class="p4-sumario">' + sumario.map(function(x){ return '<li><a href="#p4-f' + x.p + '"><span>' + esc(x.t) + '</span><i></i><b>' + x.p + '</b></a></li>'; }).join('') + '</ol>' +
      '<div class="p4-numeros"><div><span>Começo</span><b>' + PE.dataCurta(a.inicio) + '</b></div><div><span>Fim do plano</span><b>' + PE.mesAno(P.fim) + '</b></div>' +
      '<div><span>Por semana</span><b>' + hm(PE.horasSemana(a) * 60) + '</b></div><div><span>Formato</span><b>' + (a.modo === 'integrado' ? 'integrado' : a.modo === 'sequencia' ? 'em sequência, ' + (P.porVez || PE.porVez(a)) + ' por vez' : a.ciclosModo === 'meus' ? 'os seus ciclos' : 'Ciclo Ubique') + '</b></div>' +
      '<div><span>Matérias</span><b>' + mats.length + '</b></div><div><span>Fases</span><b>' + P.fases.length + '</b></div>' +
      // v6: o tipo do plano (prazo definido ou sob medida), em quantas matérias há a Falcon e quantas temporadas
      '<div><span>Tipo de plano</span><b>' + esc(promessa(a, P).titulo) + '</b></div><div><span>Com a Falcon</span><b>' + (function(){ const ms = matsConteudo(a), n = ms.filter(function(s){ return temFalcon(a, s); }).length; return n === 0 ? 'nenhuma matéria' : n === ms.length ? 'todas as matérias' : n + ' de ' + ms.length + ' matérias'; })() + '</b></div>' +
      '<div><span>Temporada</span><b>' + pass.n + '</b></div></div>';

    // o sumário com todas as partes fica um pouco mais junto para caber na folha
    if(mede([pags[1].corpo])[0] > UTIL) pags[1].corpo = pags[1].corpo.replace('class="p4-sumario"', 'class="p4-sumario junto"');
    const tema = TEMA, tot = pags.length;
    const folhas = pags.map(function(p, i){
      const n = i + 1;
      if(p.cls === 'capa') return '<div class="p4-folha p4-folha-capa" id="p4-f1" data-sec="capa">' + p.corpo + LIC + '</div>';
      return '<div class="p4-folha' + (p.cls ? ' p4-folha-' + p.cls : '') + '" id="p4-f' + n + '" data-sec="' + esc(p.sec || p.cls) + '">' + (tema === 'passaporte' ? furos(n) : '') + '<div class="p4-cab"><span>' + esc(p.sec || 'Plano de estudos') + '</span><span>Plano de ' + esc(primeiro(a)) + '</span></div>' +
        '<div class="p4-corpo">' + p.corpo + '</div>' +
        '<div class="p4-pe"><span>Falcon · Plano de estudos · ' + esc(a.nome) + '</span><span class="p4-pag">' + n + ' / ' + tot + '</span></div>' + mrz(a, P) + LIC + '</div>';
    }).join('');
    return { tema: tema, tot: tot, nome: a.nome || '', html: '<div class="p4" data-tema="' + tema + '"><div class="p4-doc">' + folhas + '</div></div>' };
  }

  // ── a janela: a barra com os temas e a página do documento ──
  // LIC marca, em cada folha, o lugar da linha da licença: só o arquivo de verdade a recebe (a prévia sai sem ela)
  const LIC = '<!--lic-->', LETRAS = ['300', '400', '500', '600', 'italic 300', 'italic 400'].map(function(x){ return x + ' 16px "Cormorant Garamond"'; })
    .concat(['300', '400', 'italic 300'].map(function(x){ return x + ' 16px Newsreader'; }), ['300', '400', '500'].map(function(x){ return x + ' 16px Outfit'; }), ['400 16px "JetBrains Mono"', '400 16px Caveat', '600 16px Caveat']);
  const cabecaDoc = function(nome, mais){ return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">' + (mais || '') + '<title>' + esc(nome) + '</title>' +
    '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@400;600&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400&family=Newsreader:ital,opsz,wght@0,6..72,300;0,6..72,400;1,6..72,300&family=Outfit:wght@200;300;400;500&family=JetBrains+Mono:wght@300;400;500&display=swap">' +
    '<link rel="stylesheet" href="plano-pdf.css?v=' + PE.PDF_V + '">'; };
  let DOC = null, TELA = null, PRONTO = null;
  const caixa = function(){ return PE.$('#peModal .modal-body'); };
  const barra = function(){
    const tema = temaAtual(), equipe = !!(D.ctx || {}).sala, lig = temasLigados(), varios = lig.length > 1;
    return '<p class="pe-lead">' + (varios ? 'Escolha o tema: o conteúdo é o mesmo ' + (lig.length === 2 ? 'nos dois' : 'nos três') + '. ' : '') + (equipe ? 'É o arquivo que o aluno baixa. O da equipe sai como "cópia da equipe", sem CPF, com um código que guarda quem salvou. Na janela de impressão, escolha "Salvar como PDF".' : 'O arquivo sai com o seu nome, o seu e-mail, o seu CPF e um código que é só dele: é pelo código que a equipe sabe quem salvou. Na janela de impressão, escolha "Salvar como PDF".') + '</p>' +
      '<div class="pe-pdf-barra">' + (varios ? '<div><span class="pe-pdf-rot">Tema do PDF</span><div class="seg" role="tablist">' + lig.map(function(t){ return '<button class="seg-btn' + (t.id === tema ? ' is-active' : '') + '" data-acao="pdfTema" data-v="' + t.id + '" role="tab" aria-selected="' + (t.id === tema) + '">' + esc(t.nome) + '</button>'; }).join('') + '</div></div>' : '') +
      '<button class="btn-ghost pe-sm" data-acao="pdfImprimir" disabled>' + ico.imprimir + 'Imprimir ou salvar</button>' +
      '<p class="pe-pdf-ideia">' + esc(TEMAS.find(function(t){ return t.id === tema; }).ideia) + '</p></div>';
  };
  function acertaTela(){
    if(!TELA || !TELA.isConnected || !DOC) return;
    const casa = DOC.querySelector('.p4-previa'); if(!casa) return;
    const cel = TELA.clientWidth < 826; if(casa.classList.contains('p4-cel') !== cel){ casa.classList.toggle('p4-cel', cel); alinharPauta(); }
    const h = casa.offsetHeight; if(h && Math.abs(h - TELA.offsetHeight) > 1) TELA.style.height = h + 'px';
  }
  function pinta(){
    const casa = DOC.querySelector('.p4-previa'), r = montaFolhas();
    casa.innerHTML = r.html; PRONTO = r;
    const h = PE.$('#peModal .modal-header h2'), b = PE.$('#peModal [data-acao="pdfImprimir"]');
    if(h) h.textContent = 'Prévia do PDF · ' + r.tot + ' páginas'; if(b) b.disabled = false;
    alinharPauta(); acertaTela();
  }
  PE.PDF = { abre: function(){
    PRONTO = null;
    PE.modal(['Baixar', 'Prévia do PDF'], barra() + '<p class="pe-mini pe-pdf-espera">Montando as folhas…</p><iframe class="pe-pdf-tela" title="Prévia do PDF do plano"></iframe>', true);
    const t = TELA = PE.$('#peModal .pe-pdf-tela');
    t.addEventListener('load', function(){
      const doc = t.contentDocument; if(TELA !== t || !doc || !doc.querySelector('.p4-previa')) return;
      DOC = doc;
      const espera = new Promise(function(r){ setTimeout(r, 7000); });
      // a altura das folhas depende das letras: monta quando elas chegam (sem rede, com as do aparelho)
      Promise.race([Promise.all(LETRAS.map(function(l){ return doc.fonts.load(l, 'aáç').catch(function(){}); })), espera]).then(function(){ return new Promise(function(r){ setTimeout(r, 30); }); }).then(function(){
        if(TELA !== t || !t.isConnected) return;
        pinta(); const x = PE.$('#peModal .pe-pdf-espera'); if(x) x.remove();
        if(window.ResizeObserver){ const ro = new ResizeObserver(function(){ if(!t.isConnected){ ro.disconnect(); return; } acertaTela(); }); ro.observe(t); ro.observe(doc.querySelector('.p4-previa')); }
      }).catch(function(e){ console.error('[plano] pdf', e); const x = PE.$('#peModal .pe-pdf-espera'); if(x) x.textContent = 'Não consegui montar o PDF agora. Feche esta janela e tente de novo.'; });
      doc.addEventListener('click', function(ev){
        const l = ev.target.closest ? ev.target.closest('a[href^="#p4-f"]') : null; if(!l) return;
        ev.preventDefault(); rola(doc.getElementById(l.getAttribute('href').slice(1)));
      });
      doc.addEventListener('keydown', function(ev){ if(ev.key === 'Escape') PE.ACOES.fecharModal(); });
    });
    t.srcdoc = cabecaDoc('Prévia do PDF') + '</head><body><div class="p4-previa"></div></body></html>';
  } };
  // o sumário clicável: rola a janela da prévia até a folha; no arquivo salvo, o link interno vai para a página
  function rola(f){ const c = caixa(); if(f && c && TELA) c.scrollTop += TELA.getBoundingClientRect().top + f.getBoundingClientRect().top - c.getBoundingClientRect().top - 16; }
  // trocar de tema remonta o PDF (a paginação e alguns elementos dependem do tema) e volta para a mesma parte
  PE.ACOES.pdfTema = function(b){
    if(!PRONTO || b.dataset.v === temaAtual() || !temasLigados().some(function(t){ return t.id === b.dataset.v; })) return;
    const c = caixa(), lista = function(){ return Array.prototype.slice.call(DOC.querySelectorAll('.p4-folha')); }, fs = lista(), topo = c.getBoundingClientRect().top - TELA.getBoundingClientRect().top;
    const atual = topo > 0 ? fs.find(function(f){ return f.getBoundingClientRect().bottom > topo + 40; }) : null, sec = atual ? atual.dataset.sec : '', ordem = atual ? fs.filter(function(f){ return f.dataset.sec === sec; }).indexOf(atual) : 0;
    ST.pdfTema = b.dataset.v;
    const nova = document.createElement('div'); nova.innerHTML = barra(); const de = PE.$('#peModal .pe-pdf-barra'); de.parentNode.replaceChild(nova.querySelector('.pe-pdf-barra'), de);
    pinta();
    const novas = lista().filter(function(f){ return f.dataset.sec === sec; }); if(atual && novas.length) rola(novas[Math.min(ordem, novas.length - 1)]);
  };
  // o arquivo: a mesma página da prévia, numa janela de impressão, pela rota do Compilar (a janela abre ainda no clique)
  const AJUSTE = 'window.__ajustar=' + alinha.toString().replace(/^function alinha/, 'function') + ';';
  PE.ACOES.pdfImprimir = function(){
    const eq = (D.ctx || {}).sala, L = eq ? eq.arquivo : window.CompileLicenca, r = PRONTO; if(!L || !r || !L.exigeCpf()) return;
    const w = L.abrirJanela('o plano'); if(!w) return;
    const tema = TEMAS.find(function(t){ return t.id === r.tema; }).nome, ref = 'plano-' + (PE.planoId() || 'exemplo') + '-' + r.tema;
    (eq ? L.identidade('plano-equipe', ref, r.html) : window._compileIdentity('plano', ref, r.html)).then(function(ident){
      // sem o código não há como saber de quem é o arquivo: ele não sai
      if(!ident || !ident.ok || !ident.code){ L.fechar(w); PE.toast('Não consegui registrar o seu arquivo agora. Confira a internet e clique em Imprimir ou salvar de novo.'); return; }
      const lic = L.montar(ident), nome = 'Plano de estudos · ' + r.nome + (eq ? ' (cópia da equipe)' : ' · ' + tema);
      const html = cabecaDoc(nome, lic.metaTags) + '<script>' + AJUSTE + '<\/script></head><body class="p4-papel"><!-- ' + esc(lic.forense) + ' -->' +
        '<div class="p4-imprime"><button type="button" onclick="window.print()">Imprimir ou salvar em PDF</button><p>A janela de impressão abre sozinha. Se ela ficar em "Carregando visualização", espere alguns segundos: são ' + (r.html.match(/class="p4-folha[ "]/g) || []).length + ' folhas.</p></div>' + r.html.split(LIC).join('<div class="p4-lic">' + esc(lic.linha) + '</div>').split(COD_VAZIO).join(codMaq(ident.code)) + '</body></html>';
      if(!L.imprimir(w, html, 20000)) PE.toast('A janela do plano foi fechada antes de ficar pronta. Clique em Imprimir ou salvar de novo.');
    }).catch(function(e){ console.error('[plano] pdf', e); L.fechar(w); PE.toast('Não consegui montar o arquivo agora. Tente de novo.'); });
  };

  // ── por que o seu plano é assim: as palavras da pessoa e o que o plano fez com cada uma ──
  function porqueSeuPlano(a){
    const cit = [];
    // um texto muito comprido vira mais de um pedaço, sem cortar palavra, para caber nas folhas
    const pedacos = function(t){ const out = []; let r = String(t).trim(); while(r.length > 1500){ let k = Math.max(r.lastIndexOf('\n', 1400), r.lastIndexOf('. ', 1400) + 1); if(k < 700) k = r.lastIndexOf(' ', 1400); if(k < 700) k = 1400; out.push(r.slice(0, k).trim()); r = r.slice(k).trim(); } return out.concat(r); };
    const cita = function(rot, t){ pedacos(t).forEach(function(x, i){ cit.push('<blockquote class="p4-cita"><span class="p4-cita-rot">' + esc(rot) + (i ? ' · continuação' : '') + '</span><p>' + esc(x) + '</p></blockquote>'); }); };
    if(a.apresentacao) cita(PASSO.texto + ' · a sua apresentação', a.apresentacao);
    Object.keys(a.abertos || {}).forEach(function(k){ const v = a.abertos[k]; if(v && String(v).trim()) cita(PASSO[k] || k, v); });
    const fiz = [], h = PE.horasSemana(a), dias = a.grade.filter(function(g){ return PE.gradeMin(g) > 0; }).length;
    const nivel = PE.NIVEIS[a.nivel] || '';
    fiz.push(['A sua semana', 'Você tem ' + hm(h * 60) + ' de estudo por semana, em ' + dias + ' dias. O plano usa exatamente essas horas, nos horários da sua semana: não há tarefa fora deles.']);
    if(a.trabalho === 'integral') fiz.push(['O seu trabalho', 'Você trabalha em tempo integral. Os dias úteis têm sessões curtas e o fim de semana concentra as tarefas longas, como as discursivas inteiras.']);
    else if(a.trabalho === 'meio') fiz.push(['O seu trabalho', 'Você trabalha meio período. O plano usa o período livre para as tarefas mais pesadas e deixa as leituras leves para as pontas.']);
    else if(a.trabalho === 'nao') fiz.push(['O seu tempo', 'Você não trabalha agora. O plano aproveita as horas, mas guarda pausas e um dia sem estudo novo: render bem por anos vale mais que render muito por semanas.']);
    const jv = PE.jaVisto(a);
    if(jv || a.ponto === 'volta') fiz.push(['De onde você segue', !jv ? 'Você já estudou o edital inteiro e quer passar por tudo de novo. Cada matéria começa pelo diagnóstico, para pôr mais tempo onde você errar.' : jv.volta ? 'Você já estudou o edital inteiro. O plano faz o diagnóstico de cada tema e só devolve para a leitura o que não ficou; o resto volta nas revisões e nas questões de prova.' :
      'Você não começa do zero. ' + PE.jaLinhas(a).map(function(x){ return 'Em ' + x[0] + ', ' + x[1]; }).slice(0, 5).join('; ') + (PE.jaLinhas(a).length > 5 ? '; e assim nas outras que você marcou' : '') + '. O que você já estudou volta nas revisões e nas questões de prova de cada bloco.']);
    fiz.push(['Por onde você parte', (nivel ? nivel + '. ' : '') + (a.modo === 'integrado' ? 'Por isso o plano é integrado: todas as matérias andam juntas.' : a.modo === 'sequencia' ? 'O plano anda em sequência, com ' + (PE.P && PE.P.porVez || PE.porVez(a)) + ' matérias por vez: uma termina, e a próxima da fila entra.' : a.ciclosModo === 'meus' ? 'O plano segue os ciclos que você montou.' : 'Por isso o plano segue o Ciclo Ubique: poucas matérias por vez.')]);
    // v7: o tipo do plano é um só texto (PE.promessaPlano); aqui, só o nome dele e onde ler
    const P0 = PE.P || {};
    fiz.push(['O tipo do seu plano', promessa(a, P0).titulo + '. ' + (ehPrazo(a, P0) ? 'Você deu a data de chegada, e o plano pôs cada matéria no calendário até lá.' : 'Você escolheu andar no seu passo, e o plano mediu quanto tempo você leva em cada tarefa.') + ' A página "O seu plano" conta o que você vai conseguir com ele.']);
    const ult = (a.provas || []).slice(-1)[0];
    if(ult){
      const ns = ult.notas || {}, baixas = PE.MATS_PROVA.filter(function(s){ return ns[s] != null && ns[s] < 50; });
      fiz.push(['As suas provas', 'Você fez o CACD ' + (a.provas || []).map(function(p){ return p.ano; }).join(' e ') + '. As notas por matéria da última prova entraram no tempo de cada matéria' + (baixas.length ? ': ' + baixas.map(nomeMat).join(', ') + ' ganharam mais horas, porque ficaram abaixo de 50%.' : '.') + (a.nivel !== 'nunca' && PE.temDiag(a) && !PE.jaVisto(a) ? ' E cada ciclo começa por um diagnóstico de questões de prova, sem estudar antes, para pôr o tempo onde ele rende mais.' : '')]);
    }
    if(a.periodo) fiz.push(['O seu melhor horário', T.especificidade.periodo[a.periodo]]);
    const id2 = a.idiomaProva === 'nsei' ? 'o terceiro idioma' : PE.NOME[a.idiomaProva];
    // v6 (R5-9): só algumas matérias no plano
    const doPlano = function(s){ return !PE.noPlano0 || PE.noPlano0(a, s); };
    if(a.materias && a.materias.length) fiz.push(['As matérias do plano', 'Você escolheu estudar só ' + a.materias.map(nomeMat).join(' e ').replace(/ e (?=.* e )/g, ', ') + '. Os ciclos, as fichas, o cronograma e a rotina são só delas, e todas as suas horas também. Para somar outra matéria, basta marcá-la no formulário.']);
    if(['ING', 'ESP', 'FRA'].some(doPlano)) fiz.push(['Os idiomas', 'Inglês ' + (PE.NIVEL_IDIOMA[(a.niveis || {}).ING] || '—') + (a.idiomaProva && a.idiomaProva !== 'nsei' ? ', ' + (PE.NOME[a.idiomaProva] || '').toLowerCase() + ' ' + (PE.NIVEL_IDIOMA[(a.niveis || {})[a.idiomaProva]] || '—') : '') + '. Quanto menor o nível, mais minutos por semana; inglês e ' + id2.toLowerCase() + ' aparecem em ' + (a.modo === 'sequencia' ? 'todas as etapas' : 'todos os ciclos') + '.']);
    const comF = PE.MATS.filter(function(s){ return doPlano(s) && temFalcon(a, s); }), cursos = (a.cursos || []).length, livros = (a.livros || []).length;
    // v6 (D5): sem a Falcon, o plano segue a estrutura curricular da Falcon até o capítulo (não os temas do edital)
    const semF = (PE.matsDoPlano ? PE.matsDoPlano(a) : PE.MATS).filter(function(s){ return PE.MATS.indexOf(s) >= 0 && !temFalcon(a, s) && ['ING', 'ESP', 'FRA'].indexOf(s) < 0; });
    fiz.push(['Os seus materiais', (comF.length ? 'Com a Falcon em ' + comF.map(nomeMat).join(', ') + ', as tarefas apontam a unidade, o trecho e as questões certas. ' : 'Você não tem a Falcon. ') +
      (semF.length ? (comF.length ? 'Nas outras matérias, ' : '') + 'as tarefas seguem o seu material pela estrutura curricular da Falcon, capítulo a capítulo, com os tópicos do edital ligados a cada capítulo. ' : '') +
      (cursos ? 'Os seus cursos entram nas matérias deles. ' : '') + (livros ? 'Os ' + livros + ' livros que você marcou entram na ficha de cada matéria.' : '')]);
    if(a.flash && a.flash !== 'nao') fiz.push(['Flashcards', 'Você usa flashcards (' + (a.flash === 'anki' ? 'Anki' : a.flash === 'falcon' ? 'os da Falcon' : a.flash) + '). O tempo deles entra todo dia' + (PE.revLigada(a) ? '. Toda semana, você tem também a revisão extra que pediu: ' + PE.revTexto(a) + '.' : ', e cada bloco termina com uma revisão.')]);
    else fiz.push(['Revisão', 'Você não usa flashcards. Por isso a sua semana tem uma revisão da semana, ' + PE.revTexto(a) + ', além da revisão do fim de cada bloco.']);
    if(a.ajusteDir) Object.keys(a.ajusteDir).forEach(function(s){ if(a.ajusteDir[s] > 0) fiz.push(['Ajuste da diretora', nomeMat(s) + ' ganhou um pouco mais de tempo do que a conta daria.']); });
    // as notas da diretora: cada uma no seu quadro, depois da lista; se não couberem, seguem na outra folha
    const notas = ((a.pedido || {}).ajustes || []).filter(Boolean).map(function(x, i){ return '<div class="p4-caixa p4-caixa-assina">' + (i ? '' : '<b>Nota da diretora pedagógica.</b> ') + esc(x) + '</div>'; });
    const dl = function(l){ return l.length ? '<dl class="p4-fiz">' + l.map(function(x){ return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>' : ''; };
    const abre = titulo('O que você nos contou', 'Por que o seu plano é assim', 'Cada resposta do formulário mudou alguma coisa no plano. Aqui estão as suas palavras e o que fizemos com elas.');
    const h3 = function(c){ return '<h3 class="p4-h3">O que fizemos com isso' + (c ? ' (continuação)' : '') + '</h3>'; };
    const folhas = cit.length ? flui(abre, '<span class="p4-rot">As suas palavras · continuação</span>', cit) : [abre];
    let resto = fiz, veio = false, ja = folhas.pop();
    const monta = function(base, k){ return base + (k ? h3(veio) + dl(resto.slice(0, k)) : ''); };
    while(resto.length){
      const n = cabem(resto.length, function(k){ return monta(ja, k); });
      // a continuação leva pelo menos três itens; menos de dois itens não abrem a lista no pé da folha
      const k = n < resto.length ? Math.min(n, Math.max(0, resto.length - 3)) : n;
      if(k < 2 && ja){ folhas.push(ja + (veio ? '' : mao('as suas palavras, do formulário', 'esq'))); ja = ''; continue; }
      folhas.push(monta(ja, Math.max(1, k))); resto = resto.slice(Math.max(1, k)); veio = true; ja = '';
    }
    if(ja) folhas.push(ja);
    return notas.length ? folhas.concat(flui(folhas.pop(), '<span class="p4-rot">Nota da diretora · continuação</span>', notas)) : folhas;
  }

  // ── quanto tempo leva e você entre os aprovados (o Guia dos Aprovados em uso: plano/guia.js) ──
  const barrasGuia = function(l, mx){ return '<div class="p4-barras">' + l.map(function(x){ return '<div class="p4-barra-lin' + (x.sua ? ' sua' : '') + '"><span>' + esc(x.t) + '</span><i><b style="width:' + (x.v / mx * 100) + '%"></b></i><em>' + esc(x.txt) + '</em>' + (x.sua ? '<small>você</small>' : '') + '</div>'; }).join('') + '</div>'; };
  const maiorDe = function(l){ return Math.max.apply(null, l.map(function(x){ return x.v; }).concat([0.01])); };
  function tempoAprovacao(a, P){
    const G = PE.GUIA, t = T.tempo, g = G.frases(), sr = G.serie(), h = PE.horasSemana(a), hs = G.itens(a, P).find(function(x){ return x.k === 'horas'; }), eu = hs && hs.barras.find(function(x){ return x.sua; });
    const flash = /flashcard/i.test(g.virada) && /revis/i.test(g.virada) && a.flash !== 'nao' ? ' ' + t.viradaFlash : '';
    return [titulo('Pés no chão', t.titulo, esc(g.abre)) +
      (sr.length > 1 ? '<div class="p4-serie" style="--n:' + sr.length + '">' + sr.map(function(x){ return '<div><span>' + x.ano + '</span><b>' + esc(G.mediaDe(x)) + '</b></div>'; }).join('') + '</div><p class="p4-fonte">' + esc(g.serieNota) + '</p>' : '') +
      [g.calma].concat(t.calma).map(function(p){ return '<p>' + esc(doJeito(a, p)) + '</p>'; }).join('') +
      '<div class="p4-duas p4-tempo-duas"><div><h3 class="p4-h3">' + esc(g.horasTitulo) + '</h3>' + (hs ? barrasGuia(hs.barras, maiorDe(hs.barras)) : '') + '<p class="p4-fonte">' + esc(g.horasNota) + '</p></div>' +
      '<div><div class="p4-caixa">Você planeja <b>' + hm(h * 60) + '</b> por semana; ' + (eu ? (eu.v >= 10 ? eu.txt + ' dos aprovados de ' + G.ano() + ' estudavam nessa faixa. ' : 'há aprovados de ' + G.ano() + ' que estudavam nessa faixa. ') : '') + 'No seu ritmo, esta temporada termina por volta de <b>' + PE.mesAno(P.fim) + '</b>.</div>' + (g.trabalho ? '<p>' + esc(g.trabalho) + '</p>' : '') + '</div></div>' +
      (g.mitos.length ? '<p>' + esc(t.mitosAbre) + '</p><ul class="p4-lista p4-duas-col">' + g.mitos.map(function(m){ return '<li>' + esc(m) + ';</li>'; }).join('') + '</ul>' : '') + (g.virada ? '<p>' + esc(t.viradaAbre + ' ' + g.virada + '.' + flash) + '</p>' : '')];
  }
  // as horas e as médias das turmas já estão na folha anterior; aqui vai o resto, numa folha (se o guia do ano for comprido, o retrato passa para a seguinte)
  function entreAprovados(a, P){
    const G = PE.GUIA, V = T.aprovados, its = G.itens(a, P), de = function(k){ return its.find(function(x){ return x.k === k; }); }, f = G.ficha();
    const bloco = function(k){
      const x = de(k); if(!x) return '';
      const corpo = x.linhas ? x.linhas.map(function(l){ return '<div class="p8-idi"><b>' + esc(l.t) + '</b><span class="p8-idi-b">' + l.partes.map(function(p){ return '<i class="' + p.k + (p.sua ? ' sua' : '') + '" style="flex:' + p.v + ' 1 0"></i>'; }).join('') + '</span><span class="p8-idi-l">' + l.partes.map(function(p){ return '<span class="' + (p.sua ? 'sua' : '') + '">' + esc(p.k === 'nenhum' ? 'nenhum' : p.t) + ' ' + p.txt + (p.sua ? ' · você' : '') + '</span>'; }).join('') + '</span></div>'; }).join('') : barrasGuia(x.barras, maiorDe(x.barras));
      return '<h3 class="p4-h3">' + esc(x.t) + '</h3>' + corpo + (x.frase ? '<p class="p8-f">' + esc(x.linhas ? x.frase.split('. ')[0] + '.' : x.frase) + '</p>' : '');
    };
    const tp = de('tempo'), id = de('idade'), ret = G.retrato().filter(function(r){ return r[0] !== 'Terapia' && r[0] !== 'Quem trabalhou'; }), meus = [tp && tp.frase, a.idade && id && id.frase.replace(/^A média foi[^.]*\. /, '')].filter(Boolean);
    const esq = bloco('trabalho') + bloco('idiomas'), dir = bloco('discursivas') + bloco('graduacao'); if(!esq && !dir && !ret.length) return [];
    return flui(titulo(V.rot, V.titulo, esc(V.abre)) + (meus.length ? '<div class="p4-caixa">' + esc(meus.join(' ')) + '</div>' : '') +
      '<div class="p4-duas p8-duas' + (meus.length ? ' sob' : '') + '"><div>' + esq + '</div><div>' + dir + '</div></div>', '<span class="p4-rot">Você entre os aprovados · continuação</span>', [
      (ret.length ? '<h3 class="p4-h3">O retrato da turma</h3><dl class="p8-ret">' + ret.map(function(r){ return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' : '') +
      '<p class="p4-fonte">Fonte: ' + esc(G.fonte()) + (f.respostas ? ', com ' + f.respostas + ' respostas' : '') + '. O guia é feito pela turma de aprovados; não é dado oficial da banca.</p>']);
  }

  // ── método e técnica ──
  function metodoTecnica(a, mats){
    const m = T.metodo, comF = mats.filter(function(s){ return temFalcon(a, s); }).length, semF = mats.filter(function(s){ return !temFalcon(a, s) && PE.MATS.indexOf(s) >= 0; }).length;
    const caminho = function(l, ativo){ return '<div class="p4-caminho' + (ativo ? ' ativo' : '') + '">' + [0, 2, 4].map(function(i, k){ return '<div><span class="p4-num">' + (k + 1) + '</span><b>' + esc(l[i]) + '</b><p>' + esc(l[i + 1]) + '</p></div>'; }).join('<i aria-hidden="true"></i>') + '</div>'; };
    return titulo('Como você vai estudar', m.titulo, esc(m.abre)) +
      '<h3 class="p4-h3">O método' + (comF && semF ? ': os dois caminhos do seu plano' : '') + '</h3>' +
      (comF ? '<p class="p4-rot-mini">Nas matérias com a Falcon</p>' + caminho(m.falcon, true) : '') +
      (semF ? '<p class="p4-rot-mini">Nas matérias com o seu material</p>' + caminho(m.fora, !comF) : '') +
      '<h3 class="p4-h3">As técnicas</h3><p>' + esc(m.tecnicasAbre) + '</p><div class="p4-caixa">' + esc(m.regra) + '</div>';
  }

  // ── por que ciclos, com as fases e os vistos ──
  function porqueCiclos(a, P){
    const C = T.ciclos, seq = a.modo === 'sequencia', txt = seq ? C.sequencia.map(function(p){ return p.replace('{n}', P.porVez || PE.porVez(a)); }) : a.modo === 'integrado' ? C.integrado : a.ciclosModo === 'meus' ? C.meus : C.ubique;
    const linhas = P.fases.map(function(f){
      return '<tr class="' + (f.tipo === 'revisao' ? 'rev' : f.tipo === 'final' ? 'fin' : '') + '"><td>' + esc(f.nome) + '</td><td>' + (f.tipo === 'final' ? 'todas, com simulado semanal' : (f.mats || []).map(function(s){ return esc(PE.NOME[s] || s); }).join(', ')) + '</td><td class="n">' + PE.dataCurta(f.ini) + '</td><td class="n">' + PE.dataCurta(f.fim) + '</td><td class="n">' + semanasEntre(f.ini, f.fim) + '</td></tr>';
    });
    return titulo('A estrutura', seq ? C.tituloSeq : C.titulo) + txt.map(function(p){ return '<p>' + esc(p) + '</p>'; }).join('') + '<p>' + esc(seq ? C.revisaoSeq : C.revisao) + '</p>' +
      '<h3 class="p4-h3">As fases do seu plano</h3>' + tabela([{ t: 'Fase' }, { t: 'Matérias' }, { t: 'De', n: 1 }, { t: 'Até', n: 1 }, { t: 'Semanas', n: 1 }], linhas, 'fases') +
      '<p class="p4-fonte">As datas contam só os seus dias de estudo: folgas, feriados e as suas datas pessoais já estão fora. Cada fase começa no dia seguinte ao fim da anterior. Nas próximas páginas, cada ' + (seq ? 'etapa' : 'ciclo') + ' tem a sua folha, com o visto no canto.</p>';
  }

  // ── a ordem do dia (hierarquia da especificidade) ──
  function ordemDoDia(a, P, fase){
    const E = T.especificidade, w = (P.semanas || []).find(function(x){ return fase && (x.ciclo === fase.ciclo || x.nome === fase.nome); }) || (P.semanas || [])[0];
    let exemplo = '';
    if(w){
      const ordem = PE.ordemSemana(a), d = ordem.find(function(k){ return (w.sem[k] || []).length >= 3; });
      if(d != null){
        const dd = { dow: d, sessoes: w.sem[d] }, ini = inicios(dd, a);
        exemplo = '<h3 class="p4-h3">Um dia do seu plano: ' + PE.SEMANA[d] + ', ' + esc(w.nome) + '</h3><ol class="p4-dia">' + noRelogio(dd, a).map(function(i){
          const s = w.sem[d][i], nome = s.sig === 'REV' ? 'Revisão da semana' : s.sig === 'FC' ? 'Flashcards' : PE.NOME[s.sig] || s.sig;
          return '<li style="--c:' + (PE.COR[s.sig] || '#888') + '"><span class="p4-hora">' + ini[i] + '</span><b>' + esc(nome) + '</b><em>' + hm(s.min) + '</em></li>';
        }).join('') + '</ol>';
      }
    }
    // com muitas sessões por dia, o exemplo passa inteiro para a folha seguinte
    return flui(titulo('O seu dia', E.titulo, esc(E.abre)) +
      '<div class="p4-piramide">' + E.piramide.map(function(p, i){ return '<div class="p4-degrau d' + i + '"><b>' + esc(p[0]) + '</b><span>' + esc(p[1]) + '</span><em>' + esc(p[2]) + '</em></div>'; }).join('') + '</div>' +
      '<ol class="p4-lista">' + E.regras.map(function(r){ return '<li>' + esc(r) + '</li>'; }).join('') + '</ol>' +
      (a.periodo ? '<div class="p4-caixa">' + esc(E.periodo[a.periodo]) + '</div>' + mao({ manha: 'a manhã é sua', tarde: 'o começo da tarde é seu', noite: 'a noite é sua', varia: 'a ordem vale todo dia' }[a.periodo] || '', 'dir') : ''), '<span class="p4-rot">O seu dia · continuação</span>', exemplo ? [exemplo] : []);
  }
  // o horário de início de cada sessão (a mesma conta da semana e da Rotina)
  const inicios = function(d, a){ return PE.horarios(a, d).map(function(x){ return x ? PE.BLOCOS.rel(x.ini) : ''; }); };
  // os índices das sessões na ordem do relógio (quem escolheu o período em que rende mais tem a matéria densa nele)
  const noRelogio = function(d, a){ const h = PE.horarios(a, d); return d.sessoes.map(function(_, i){ return i; }).sort(function(x, y){ return (h[x] ? h[x].ini : 9999) - (h[y] ? h[y].ini : 9999) || x - y; }); };

  // a etapa em uma frase: quem entra, quem termina (com a revisão) e quem já terminou e volta toda semana
  function daEtapa(P, f){
    const E = PE.etapaInfo(P, f), v = function(l, um, n){ return (l.length > 1 ? n : um) + PE.nomes(l) + '.'; };
    return [E.i === 0 ? 'A fila começa por ' + PE.nomes(E.entra) + '.' : E.entra.length ? v(E.entra, 'Entra ', 'Entram ') : '',
      E.acaba.length > 1 && E.acaba.length === E.mats.length ? 'Todas terminam nela' + (E.ultima ? ', e vem a revisão geral.' : ', cada uma com a revisão no fim.') : E.acaba.length && E.ultima ? v(E.acaba, 'Termina ', 'Terminam ').slice(0, -1) + ', e vem a revisão geral.' : E.acaba.length ? v(E.acaba, 'Termina, com a revisão no fim: ', 'Terminam, cada uma com a revisão no fim: ') : '', E.prontas.length ? v(E.prontas, 'Já terminou e volta toda semana: ', 'Já terminaram e voltam toda semana: ') : ''].filter(Boolean).join(' ');
  }
  // ── cada ciclo: objetivo, datas, matérias com horas por semana e a grade ──
  function paginaCiclo(a, P, w){
    const f = P.fases.find(function(x){ return x.nome === w.nome || (w.ciclo && x.ciclo === w.ciclo && x.tipo !== 'revisao'); }) || {};
    const r = P.fases.find(function(x){ return x.tipo === 'revisao' && w.ciclo && x.ciclo === w.ciclo; });
    // a reta final (escolha da pessoa, depois do edital) pausa a fase em curso: o texto é o mesmo da tela (PE.retaFinal)
    const rf = f.tipo === 'retafinal' ? PE.retaFinal(a, P) : null;
    const obj = rf ? 'Você escolheu entrar na reta final do CACD ' + (rf.ano || '') + ', do edital até a 2ª fase. ' + (rf.oQueMuda || []).join(' ') : a.modo === 'integrado' ? T.ciclos.objetivos.integrado : f.tipo === 'final' ? T.ciclos.objetivos[4] : PE.ehEtapa(f) ? daEtapa(P, f) : a.ciclosModo === 'meus' ? 'O ciclo que você montou: ' + (f.mats || []).map(function(s){ return PE.NOME[s] || s; }).join(', ') + '.' : T.ciclos.objetivos[w.ciclo] || '';
    const tot = [0, 1, 2, 3, 4, 5, 6].reduce(function(t, d){ return t + (w.sem[d] || []).reduce(function(x, s){ return x + s.min; }, 0); }, 0);
    const porSig = {}; for(let d = 0; d < 7; d++) (w.sem[d] || []).forEach(function(s){ porSig[s.sig] = (porSig[s.sig] || 0) + s.min; });
    const ordem = Object.keys(porSig).sort(function(x, y){ return porSig[y] - porSig[x]; }), nomeSig = function(s){ return s === 'REV' ? 'Revisão da semana' : s === 'FC' ? 'Flashcards' : PE.NOME[s] || s; };
    const chips = ordem.map(function(s){ return '<span class="p4-chip" style="--c:' + (PE.COR[s] || '#888') + '"><i></i>' + esc(nomeSig(s)) + ' <b>' + hm(porSig[s]) + '</b></span>'; }).join('');
    // o visto do ciclo: no canto da folha (clássico e caderno); no Passaporte, um visto colado com o carimbo de
    // entrada, e o de saída no pé da folha
    const pass = TEMA === 'passaporte' && f.ini;
    const monta = function(px){ return (f.ini && !pass ? '<div class="p4-visto-canto">' + visto(f) + '</div>' : '') + titulo('A sua semana', w.nome, esc(obj)) +
      (pass ? vistoColado(a, P, f, tot, ordem.map(function(s){ return nomeSig(s) + ' ' + hm(porSig[s]); }).join(' · ')) : f.ini ? '<p class="p4-datas">' + PE.dataLonga(f.ini) + ' a ' + PE.dataLonga(f.fim) + ' · ' + semanasEntre(f.ini, f.fim) + ' semanas · ' + hm(tot) + ' por semana</p>' : '') +
      (pass ? '<div class="p5-saida">' + carimbo('saida', f.fim, nomeCurto(f)) + '</div>' : '') +
      // no Passaporte, as matérias e as horas vão no visto
      (pass ? '' : '<div class="p4-chips">' + chips + '</div>') +
      '<div class="p4-rolar">' + PE.semanaHtml(w.sem, a, px) + '</div>' +
      // no Passaporte, a revisão do ciclo leva o carimbo de trânsito (oval verde) no canto da caixa
      (r ? '<div class="p4-caixa' + (pass ? ' p6-com-car' : '') + '">' + (pass ? transito(r.ini, r.fim, 'revisão do ciclo') : '') + '<b>Depois: ' + esc(r.nome) + '</b>, de ' + PE.dataCurta(r.ini) + ' a ' + PE.dataCurta(r.fim) + ' (' + semanasEntre(r.ini, r.fim) + ' semanas). ' + esc(T.ciclos.objetivos.revisao) + '</div>' : '') +
      (f.tipo === 'final' ? '<div class="p4-caixa">Os simulados entram no seu dia mais longo da semana, no tempo da prova. Cada um leva o nome da prova antiga que você menos viu até ali; o primeiro é um simulado inédito.</div>' : ''); };
    // quem estuda da manhã à noite tem uma grade com mais linhas: a altura da meia hora encolhe até a folha caber
    let px = 13, corpo = monta(px);
    while(px > 8 && mede([corpo])[0] > UTIL) corpo = monta(--px);
    // v7 (R7-14): a revisão da semana deste ciclo, passo a passo, quando cabe na folha (inteira, ela está em Revisões)
    const rv = f.ini ? proximaRevisao(P, f.ini > PE.HOJE ? f.ini : PE.HOJE, f.fim, ['REV', 'EVO']) : null;
    const com = rv ? corpo + '<h3 class="p4-h3">' + (rv.sig === 'REV' ? 'A revisão da semana, passo a passo' : 'A evocação do dia, passo a passo') + ' · ' + PE.dataCurta(rv.data) + '</h3>' + passos(rv.g) : '';
    return com && mede([com])[0] + (TEMA === 'caderno' ? 2 * PA : 8) <= UTIL ? com : corpo;
  }

  // ── o peso de cada matéria (edital 2026) ──
  function quadroMaterias(a, P){
    const e = T.edital, F = PE.ADM.pesoFase, ult = (a.provas || []).slice(-1)[0];
    // v6 (R5-9): com só algumas matérias no plano, o quadro mostra só elas, e diz quanto da prova elas cobrem
    const noPlano = function(s){ return !PE.noPlano0 || PE.noPlano0(a, s); };
    const lista = ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP', 'ING'].concat(PE.idiomas2(a)).filter(noPlano).sort(function(x, y){ return pesoPlano(y) - pesoPlano(x); });
    const algumas = !!(a.materias && a.materias.length);
    let tW = 0, tH = 0;
    const corpo = lista.map(function(s){
      const f1 = pesoFase(F.f1, s), f2 = pesoFase(F.f2, s), min = minDe(P, s), nota = PE.ULTNOTA(a, s);
      tW += pesoPlano(s); tH += min;
      return '<tr><td><span class="p4-ponto" style="--c:' + (PE.COR[s] || '#888') + '"></span>' + esc(nomeMat(s)) + '</td><td class="n">' + (f1 ? pct(f1) : '<span class="p4-dim">não cai</span>') + '</td><td class="n">' + (f2 ? pct(f2) : '<span class="p4-dim">não tem</span>') + '</td><td class="n"><b>' + pct(pesoPlano(s)) + '</b></td><td class="n">' + (min ? Math.round(min / 60) + ' h' : '—') + '</td>' +
        (ult ? '<td class="n">' + (nota != null ? Math.round(nota) + '%' : '—') + '</td>' : '') + '</tr>';
    });
    corpo.push('<tr class="tot"><td>Total</td><td></td><td></td><td class="n">' + dec(tW * 100, 0) + '%</td><td class="n">' + Math.round(tH / 60) + ' h</td>' + (ult ? '<td></td>' : '') + '</tr>');
    const cab = [{ t: 'Matéria' }, { t: '1ª fase 2026', n: 1 }, { t: '2ª fase 2026', n: 1 }, { t: 'No plano', n: 1 }, { t: 'Horas de estudo', n: 1 }].concat(ult ? [{ t: 'CACD ' + ult.ano, n: 1 }] : []);
    return titulo('Quadro das matérias', 'O peso de cada matéria', 'O tempo do seu plano segue o peso de cada matéria no CACD de ' + e.ano + ': a média da parte dela nas duas fases. O TPS decide quem passa; a 2ª fase decide a classificação final.') +
      tabela(cab, corpo, 'pesos') +
      (algumas ? '<div class="p4-caixa"><b>Você escolheu estudar só ' + lista.map(nomeMat).join(' e ').replace(/ e (?=.* e )/g, ', ') + '.</b> Juntas, elas valem ' + dec(tW * 100, 0) + '% do CACD de ' + e.ano + ', e todas as suas horas vão para elas. Para somar outra matéria, basta marcá-la no formulário.</div>' : '') +
      '<p class="p4-fonte">Pesos de 2026, pelo <a href="' + T.fontes.edital + '" target="_blank" rel="noopener">edital da Cebraspe</a>: na 1ª fase, a parte de cada matéria nos ' + e.itensTotal + ' itens do TPS; na 2ª, oito provas de 100 pontos (12,5% cada; História Mundial não tem prova, e só um dos dois idiomas conta, Espanhol ou Francês). Direito e DIP são uma matéria só na prova; o DIP fica com 60%, porque 21 dos 35 temas do programa são de direito internacional. Horas de estudo: o tempo das tarefas de cada matéria no seu plano, sem contar as revisões.</p>' +
      '<div class="p4-duas"><div><h3 class="p4-h3">A 1ª fase</h3><p>Cada item certo vale 1 ponto e cada errado tira ' + e.erro + '. Quem fica abaixo de ' + e.minimo + ' pontos é eliminado; em 2026 a nota de corte para a 2ª fase foi ' + e.corte + '. O TPS só elimina e classifica: a nota final é a da 2ª fase.</p></div>' +
      '<div><h3 class="p4-h3">A 2ª fase</h3><p>Oito provas de 100 pontos, com mínimo de ' + e.minimo2 + ' no conjunto. História Mundial não tem prova na 2ª fase; espanhol ou francês, sim (um dos dois, escolhido na inscrição). Desempate: ' + e.desempate.map(nomeMat).join(', depois ') + '.</p></div></div>' +
      '<p class="p4-fonte">Fonte: edital do CACD 2026 (Cebraspe, DOU de 29/01/2026) e cadernos de prova de 2026: <a href="' + T.fontes.edital + '" target="_blank" rel="noopener">edital</a> · <a href="' + T.fontes.evento + '" target="_blank" rel="noopener">arquivos do concurso</a>.</p>';
  }

  // ── a ficha de cada matéria (pode ocupar mais de uma folha) ──
  // v7 (retorno 7): a ficha mostra o que a pessoa usa de verdade na matéria: o curso da Falcon (capa, quem ensina,
  // módulos e unidades), o curso de fora (com a capa que ela pôs; sem capa, a gravura da matéria), o livro ou o
  // material dela. No Passaporte, é a página de identificação: a capa como foto 3 por 4 e as duas linhas de máquina
  const IDIOMAS = ['ING', 'ESP', 'FRA'];
  // o ponto da capa que fica no centro da foto 3 por 4 (as capas são deitadas), em % da largura
  const FOCO = { HB: 58, HM: 82, PI: 44, GEO: 50, ECO: 27, DIR: 86, DIP: 57, LP: 57, ING: 42, ESP: 38, FRA: 4 };
  // o livro que a pessoa marcou e que serve para a matéria inteira
  function livroPara(a, s){
    const l = PE.livroDaPessoa(a, s); if(!l) return null;
    return l.o ? { o: l.o, t: l.o.t, autor: (l.o.a || '').split(',')[0] } : { o: null, t: l.livre, autor: '' };
  }
  const gravura = function(s){ return IMG + 'grav-' + s.toLowerCase() + '.jpg'; };
  function identidade(a, P, s){
    const cur = PE.CURSO[s] || {}, falcon = temFalcon(a, s), idi = IDIOMAS.indexOf(s) >= 0, c = PE.cursoDe(a, s), l = livroPara(a, s), grav = gravura(s);
    const rows = PER[s] || [], dias = (P.dias || []).filter(function(d){ return d.sessoes.some(function(x){ return doGrupo(x.sig, s); }); }), min = minDe(P, s);
    const nMod = PE.periodoModulos ? PE.periodoModulos(rows).length : 0, nCap = PE.capsDe(s).length, nUn = rows.reduce(function(t, r){ return t + (r.uns || []).length; }, 0);
    const prof = /revelad/i.test(cur.prof || '') ? 'a ser revelado' : cur.prof, capaIdi = idi && (PE.CAPA_IDIOMA || {})[s];
    const id = { foto: { src: grav, grav: true }, campos: [], quem: '', ini: dias.length ? dias[0].data : null, fim: dias.length ? dias[dias.length - 1].data : null };
    const C = id.campos;
    if(falcon){ id.foto = { src: cur.capa || grav, grav: !cur.capa }; C.push(['Curso na Falcon', nomeMat(s), 2]); if(prof) C.push(['Quem ensina', prof, 2]); id.quem = /revelado/.test(prof || '') ? '' : prof || ''; }
    else if(c){ if(c.capa) id.foto = { src: c.capa, grav: false, fora: true }; C.push(['Curso', c.nome, 2]); if(c.empresa) C.push(['Onde', c.empresa, 2]); id.quem = c.empresa || c.nome; }
    else if(l){ if(l.o) id.foto = { livro: l.o }; C.push(['Livro', l.t, 2]); if(l.autor) C.push(['De', l.autor, 2]); id.quem = l.autor || l.t; }
    else if(idi){ if(capaIdi && PE.MATS.some(function(x){ return temFalcon(a, x); })) id.foto = { src: capaIdi, grav: false }; C.push(['Material', 'discursivas de provas antigas e o seu curso de idioma', 4]); const nv = PE.NIVEL_IDIOMA[(a.niveis || {})[s]]; if(nv) C.push(['O seu nível', nv]); }
    else C.push(['Material', 'o seu, pelos capítulos da estrutura curricular da Falcon', 4]);
    if(nMod) C.push(['Módulos', String(nMod)]);
    if(nCap) C.push(['Capítulos', String(nCap)]);
    if(nUn) C.push(['Unidades', String(nUn)]);
    if(min) C.push(['Estudo', Math.round(min / 60) + ' h']);
    if(!nCap) C.push(['Peso no plano', pct(pesoPlano(s))]);
    // os ciclos em que a matéria entra já estão em "Por que este tempo", com as horas
    C.push(['Começo', id.ini ? PE.dataCurta(id.ini) : 'a definir', 'ini'], ['Fim', id.fim ? PE.dataCurta(id.fim) : 'a definir']);
    if(nCap) C.push(['Peso no plano', pct(pesoPlano(s))]);
    // a segunda linha de máquina: o número do passaporte, a matéria, as datas e a divisão
    id.mrz = [linha44('M<UBQ' + maq(nomeMat(s)) + '<<' + maq(id.quem)), linha44(passaportesDe(a, P).slice(-1)[0].numero + '<' + s + '<' + aammdd(id.ini || P.ini) + '<' + aammdd(id.fim || P.fim) + '<' + (nCap ? nCap + 'CAP' : '') + (nUn ? nUn + 'UN' : ''))];
    return id;
  }
  // a foto da ficha: a capa (cortada em 3 por 4 no Passaporte), a capa do livro ou a gravura da matéria
  // a capa do curso de fora pode vir deitada: entra inteira, na faixa de baixo da foto, sobre a gravura da matéria
  const fotoFicha = function(s, f){
    if(f.livro) return '<span class="p4-livro">' + capaLivro(f.livro) + '</span>';
    return '<img src="' + esc(f.src) + '" alt=""' + (f.grav ? '' : f.fora ? ' class="fora" style="background-image:url(' + gravura(s) + ')"' : ' style="object-position:' + (FOCO[s] || 50) + '% 50%"') + '>';
  };
  // o nome do curso com a empresa, sem repetir a empresa que já está no nome
  const nomeCurso = function(nome, empresa){ nome = String(nome || 'o seu curso'); return nome + (empresa && nome.indexOf(empresa) < 0 ? ' (' + empresa + ')' : ''); };
  const camposFicha = function(cs){ return cs.map(function(c){ return '<div' + (c[2] ? ' class="' + (c[2] === 'ini' ? 'ini' : 'l' + c[2]) + '"' : '') + '><dt>' + esc(c[0]) + '</dt><dd>' + esc(c[1]) + '</dd></div>'; }).join(''); };
  // a página de identificação (Passaporte): faixa, foto com a película, os campos, a mesma imagem pequena e apagada
  // ao lado, as linhas de máquina e os carimbos de entrada (no canto da foto) e de saída
  function paginaId(a, P, s, id){
    const rot = s === 'LP' ? 'Português' : s;
    return '<div class="p7-id" style="--t:' + (TINTA[s] || '#1d3a5f') + '"><div class="p7-id-cab"><b>Ficha da matéria</b><span>Plano de estudos · Grupo Ubique · Falcon</span><i>Nº ' + esc(passaportesDe(a, P).slice(-1)[0].numero) + '-' + s + '</i></div>' +
      '<div class="p7-id-corpo"><div class="p7-id-foto' + (id.foto.grav ? ' grav' : id.foto.livro ? ' livro' : '') + '">' + fotoFicha(s, id.foto) + '<img class="p7-id-pelicula" src="' + IMG + 'id-pelicula.webp" alt=""></div>' +
      '<div class="p7-id-dados"><small>Matéria</small><h2 class="p4-h">' + esc(nomeMat(s)) + '</h2><dl>' + camposFicha(id.campos) + '</dl></div>' +
      '<div class="p7-id-sombra' + (id.foto.grav ? ' grav' : id.foto.livro ? ' livro' : '') + '" aria-hidden="true">' + fotoFicha(s, id.foto) + '</div></div>' +
      '<div class="p7-id-mrz" aria-hidden="true"><span>' + esc(id.mrz[0]) + '</span><span>' + esc(id.mrz[1]) + '</span></div>' +
      (id.ini ? '<div class="p7-id-car e">' + carimbo('entrada', id.ini, rot) + '</div><div class="p7-id-car s">' + carimbo('saida', id.fim, rot) + '</div>' : '') + '</div>';
  }
  // o selo da matéria nas folhas de continuação ("os blocos"): ora à direita do título, ora à esquerda, ora no pé
  function fichaMateria(a, P, s){
    const D = T.materias[s] || { como: [] }, base = temFalcon(a, s) ? [] : comecar(s, 5), e = T.edital, k = chaveEdital(s), cur = PE.CURSO[s] || {}, pass = TEMA === 'passaporte', cad = TEMA === 'caderno';
    const itens = e.itens[k], p2 = e.prova2[k];
    const porque = (itens ? 'Na 1ª fase de 2026: ' + itens + ' dos ' + e.itensTotal + ' itens' + (s === 'DIR' || s === 'DIP' ? ' (Direito, as duas partes juntas)' : '') + '. ' : 'Não cai na 1ª fase. ') + (p2 ? 'Na 2ª fase: ' + p2 + '. ' : 'Não tem prova na 2ª fase. ') + (D.porque || '');
    // por que este tempo: os motivos do cálculo, de todas as semanas em que a matéria aparece
    const motivos = {}; (P.semanas || []).forEach(function(w){ (w.mats || []).forEach(function(m){ if(doGrupo(m.sig, s)) (m.por || []).forEach(function(x){ motivos[x] = 1; }); }); });
    const porSemana = (P.semanas || []).map(function(w){ const m = minSemana(w.sem, s); return m ? '<li><b>' + esc(w.nome) + '</b>: ' + hm(m) + ' por semana</li>' : ''; }).join('');
    const c = PE.cursoDe(a, s), l = livroPara(a, s), falcon = temFalcon(a, s), idi = IDIOMAS.indexOf(s) >= 0, estrutura = ' As tarefas seguem os capítulos da estrutura curricular da Falcon, cada um com os tópicos do edital que cobre';
    const livro = l ? l.t + (l.autor ? ' (' + l.autor + ')' : '') : '';
    const material = falcon ? 'Pelas unidades da Falcon' + (cur.prof && !/revelad/i.test(cur.prof) ? ', com ' + cur.prof : '') + ': aula e texto de cada tema, as questões do Banco logo depois e o Caderno ao lado.'
      : c ? 'Pelo seu curso: ' + nomeCurso(c.nome, c.empresa) + '.' + estrutura + ', e cada aula termina com o seu caderno.' + (livro ? ' Com o livro ' + livro + '.' : '')
      : livro ? 'Pelo livro que você marcou: ' + livro + '.' + estrutura + '.' : idi ? 'Pelas discursivas de provas antigas (resumo, versão e redação) e pelo curso de idioma que você escolher.' + (base.length ? ' Para a gramática e o vocabulário, os livros de baixo.' : '') : 'Pelo seu material, capítulo a capítulo da estrutura curricular da Falcon.' + (base.length ? ' Se ainda não tem um livro, comece por um dos de baixo.' : '');
    const esteira = base.length ? '<div class="p4-esteira' + (pass ? ' p7-selos' : '') + '"><p>' + esc(T.biblio.esteira) + '</p><ol>' + base.map(function(x, i){ const o = x.o; return '<li>' + (pass ? seloLivro({ o: o }, i + ORDEM_MATS.indexOf(s), 60) : '<span class="p4-livro">' + capaLivro(o) + '</span>') + '<b>' + esc(o.t) + '</b><span>' + esc(PE.autores(o)) + (o.y ? ', ' + o.y : '') + '</span></li>'; }).join('') + '</ol></div>' : '';
    const id = identidade(a, P, s);
    // a capa vai numa moldura (no Caderno, a foto colada com fita)
    let topo = pass ? paginaId(a, P, s, id) : '<div class="p4-ficha-topo p7-topo' + (id.foto.grav ? ' grav' : id.foto.livro ? ' livro' : '') + '" style="--c:' + (PE.COR[s] || '#888') + '"><span class="p5-foto">' + (id.foto.livro ? fotoFicha(s, id.foto) : '<img class="p4-ficha-capa" src="' + esc(id.foto.src) + '" alt="">') + '</span><div><span class="p4-rot">Ficha da matéria</span><h2 class="p4-h">' + esc(nomeMat(s)) + '</h2><dl class="p7-dados">' + camposFicha(id.campos) + '</dl></div></div>';
    let textos = '<div class="p4-duas p4-ficha-txt"><div><h3 class="p4-h3">Por que pesa</h3><p>' + esc(porque) + '</p>' +
      (Object.keys(motivos).length ? '<h3 class="p4-h3">Por que este tempo</h3><p>' + esc(Object.keys(motivos).join('; ').replace(/^./, function(x){ return x.toUpperCase(); })) + '.</p>' : '') +
      (porSemana ? '<ul class="p4-lista curta">' + porSemana + '</ul>' : '') + '</div>' +
      '<div><h3 class="p4-h3">Como estudar</h3><p>' + esc(material) + '</p><ul class="p4-lista">' + (D.como || []).map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></div>', antes = [];
    // a esteira de livros vem na mesma folha; com nomes compridos, quando não cabe, abre a folha seguinte
    if(esteira && mede([topo + textos + esteira])[0] > UTIL){ antes = [topo + textos]; topo = '<span class="p4-rot">Ficha da matéria · continuação</span><h2 class="p4-h p4-h-menor">' + esc(nomeMat(s)) + ': os livros</h2>'; textos = esteira; }
    else textos += esteira;
    // os blocos (módulos) e o que há dentro, com as datas do cálculo
    const linhas = [], est = PE.estruturaMateria ? LP_GRUPO.indexOf(s) >= 0 || s === 'LP' ? [].concat.apply([], LP_GRUPO.map(function(x){ return PE.estruturaMateria(P, x).map(function(m){ return Object.assign({}, m, { t: ({ LP: '', LPL: 'Leitura · ', RED: 'Redação · ' })[x] + m.t }); }); })) : PE.estruturaMateria(P, s) : [];
    est.forEach(function(m){
      linhas.push({ mod: true, html: '<tr class="mod"><td>' + esc(m.t) + '</td><td class="n">' + PE.dataCurta(m.ini) + '</td><td class="n">' + PE.dataCurta(m.fim) + '</td><td class="n">' + hm(m.min) + '</td></tr>' });
      m.grupos.forEach(function(g){ linhas.push({ html: '<tr><td><span class="p4-ind">' + esc(g.label) + '</span></td><td class="n">' + PE.dataCurta(g.ini) + '</td><td class="n">' + PE.dataCurta(g.fim) + '</td><td class="n">' + hm(g.min) + '</td></tr>' }); });
    });
    const cab = [{ t: 'Bloco e tarefas' }, { t: 'De', n: 1 }, { t: 'Até', n: 1 }, { t: 'Tempo', n: 1 }], h3 = '<h3 class="p4-h3">Os blocos, com as datas</h3>';
    const nota = '<p class="p4-fonte">Datas pelos seus dias de estudo. Quando um bloco termina, a revisão do bloco entra logo depois.</p>';
    const ordem = ORDEM_MATS.indexOf(s), seloK = function(k1){ return pass ? seloMateria(a, s, k1) : ''; };
    const cabeca = function(i){ const t = '<span class="p4-rot">Ficha da matéria · continuação</span><h2 class="p4-h p4-h-menor">' + esc(nomeMat(s)) + ': os blocos</h2>', j = (i + ordem) % 3; return pass && j < 2 ? '<div class="p7-cont' + (j === 1 ? ' esq' : '') + '"><div>' + t + '</div>' + seloK(i + 1) + '</div>' : t; };
    const alt = mede([topo + textos, topo + textos + h3, nota, cabeca(0), cabeca(1), cabeca(2), seloK(1) ? '<div class="p7-pe-selo">' + seloK(1) + '</div>' : '']), folga = cad ? PA : 0;
    // o selo no pé da folha, quando sobra lugar para ele
    const noPe = function(usado, k1){ return pass && UTIL - usado > alt[6] + 14 ? '<div class="p7-pe-selo' + (k1 % 2 ? ' esq' : '') + '">' + seloK(k1) + '</div>' : ''; };
    if(!linhas.length) return antes.concat(topo + textos + noPe(alt[0], 0));
    const med = medeTabela(cab, linhas.map(function(l1){ return l1.html; }), 'blocos');
    linhas.forEach(function(l1, i){ l1.h = med.linhas[i]; });
    const cabe = function(i){ return UTIL - (i === 0 ? alt[1] : alt[3 + (i - 1) % 3]) - med.cab - alt[2] - folga; };
    const folhas = [[]]; let usado = 0;
    linhas.forEach(function(l1, i){
      // o nome do módulo não fica sozinho no pé da folha
      const precisa = l1.h + (l1.mod && linhas[i + 1] ? linhas[i + 1].h : 0);
      if(usado + precisa > cabe(folhas.length - 1)){ folhas.push([]); usado = 0; }
      folhas[folhas.length - 1].push(l1); usado += l1.h;
    });
    // a última folha não fica com uma ou duas linhas sozinhas: a anterior cede quatro
    const ult = folhas[folhas.length - 1], pen = folhas[folhas.length - 2];
    if(pen && ult.length <= 3 && pen.length > 6) folhas[folhas.length - 1] = pen.splice(pen.length - 4, 4).concat(ult);
    const soma = function(ls){ return ls.reduce(function(t, x){ return t + x.h; }, 0); }, html = function(ls){ return tabela(cab, ls.map(function(x){ return x.html; }), 'blocos'); };
    return antes.concat(folhas.map(function(ls, i){
      const fim = i === folhas.length - 1, alto = (i === 0 ? alt[1] : alt[3 + (i - 1) % 3]) + (ls.length ? med.cab + soma(ls) : 0) + (fim ? alt[2] : 0), semSelo = i === 0 ? folhas.length === 1 : (i - 1 + ordem) % 3 === 2;
      return (i === 0 ? topo + textos + (ls.length ? h3 : '') : cabeca(i - 1)) + (ls.length ? html(ls) : '') + (fim ? nota : '') + (semSelo ? noPe(alto, i) : '');
    }));
  }

  // ── o eixo em meses (ponto 7): uma linha fina por mês; os rótulos são meses ("jan/27") quando cabem e,
  //    nos planos longos, semestres ("2027.1" em janeiro, "2027.2" em julho), para as faixas lerem como meses ──
  function eixoMeses(ini, fim, x){
    const meses = []; let d = M.D(ini); d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    while(M.iso(d) <= fim){ meses.push(M.iso(d)); d = new Date(d.getFullYear(), d.getMonth() + 1, 1); }
    const passo = [1, 2, 3].filter(function(p){ return meses.length / p <= 12; })[0] || 6;
    const rot = function(k){ const m = +k.slice(5, 7) - 1;
      if(passo === 6) return m === 0 ? k.slice(0, 4) + '.1' : m === 6 ? k.slice(0, 4) + '.2' : '';
      return m % passo === 0 ? PE.MESES[m].slice(0, 3) + '/' + k.slice(2, 4) : ''; };
    return {
      // o rótulo que não cabe antes da borda direita (~7% da largura) fica só com o traço
      regua: meses.map(function(k){ const r = x(k) > 93 ? '' : rot(k); return '<span class="p4-g-mes' + (r ? '' : ' sem') + (k.slice(5, 7) === '01' ? ' ano' : '') + '" style="left:' + x(k) + '%">' + r + '</span>'; }).join(''),
      linhas: '<div class="p5-g-meses" aria-hidden="true">' + meses.map(function(k){ return '<i class="' + (k.slice(5, 7) === '01' ? 'ano' : '') + '" style="left:' + x(k) + '%"></i>'; }).join('') + '</div>'
    };
  }

  // ── o cronograma inteiro num gráfico (estático, para o papel) ──
  function cronograma(a, P){
    const ini = a.inicio, fim = P.fim, tot = Math.max(1, PE.difDias(ini, fim) + 1);
    const x = function(k){ return Math.max(0, Math.min(100, PE.difDias(ini, k) / tot * 100)); };
    const w = function(k0, k1){ return Math.max(0.5, Math.min(100 - x(k0), (PE.difDias(k0, k1) + 1) / tot * 100)); };
    const eixo = eixoMeses(ini, fim, x), reguas = eixo.regua;
    const fases = P.fases.map(function(f){ return '<span class="p4-g-fase ' + f.tipo + '" style="left:' + x(f.ini) + '%;width:' + w(f.ini, f.fim) + '%" title="' + esc(f.nome) + '">' + esc(f.tipo === 'revisao' ? 'Rev.' : f.nome) + '</span>'; }).join('');
    const mp = PE.matsPlano(P), gh = (mp.length + 1) * 21 + 44;
    const linhas = mp.map(function(s){
      const mods = PE.estruturaMateria ? PE.estruturaMateria(P, s) : [];
      const barras = mods.map(function(m, i){ const l = x(m.ini), ww = w(m.ini, m.fim); return '<span class="p4-g-bar' + (i % 2 ? ' alt' : '') + '" style="left:' + l + '%;width:' + ww + '%" title="' + esc(m.t + ' · ' + PE.dataCurta(m.ini) + ' a ' + PE.dataCurta(m.fim)) + '">' + (ww > 9 ? '<em>' + esc(m.t) + '</em>' : '') + '</span>'; }).join('');
      return '<div class="p4-g-lin" style="--c:' + (PE.COR[s] || '#888') + '"><span class="p4-g-nome">' + esc(PE.NOME[s] || s) + '</span><div class="p4-g-trilho">' + barras + '</div></div>';
    }).join('');
    const hojeX = hoje_ok(ini, fim) ? '<span class="p4-g-hoje" style="left:' + x(PE.HOJE) + '%"><i>hoje</i></span>' : '';
    // a tabela-resumo: cada matéria, do primeiro ao último dia
    const resumo = PE.matsPlano(P).map(function(s){
      const mods = PE.estruturaMateria ? PE.estruturaMateria(P, s) : []; if(!mods.length) return '';
      const i0 = mods.reduce(function(m, o){ return o.ini < m ? o.ini : m; }, '9999'), f0 = mods.reduce(function(m, o){ return o.fim > m ? o.fim : m; }, '0000');
      return '<tr><td><span class="p4-ponto" style="--c:' + (PE.COR[s] || '#888') + '"></span>' + esc(PE.NOME[s] || s) + '</td><td class="n">' + mods.length + '</td><td class="n">' + PE.dataCurta(i0) + '</td><td class="n">' + PE.dataCurta(f0) + '</td></tr>';
    });
    const sem = /\.[12]</.test(eixo.regua);
    return titulo('O mapa inteiro', 'Cronograma', 'Cada linha é uma matéria; cada barra, um bloco; as linhas finas são os meses. As datas seguem os seus dias de estudo: se um dia não der, tudo anda junto.') +
      '<div class="p4-rolar"><div class="p4-gantt" style="--gh:' + gh + 'px">' + eixo.linhas + '<div class="p4-g-topo"><span class="p4-g-nome"></span><div class="p4-g-trilho">' + reguas + '</div></div>' +
      '<div class="p4-g-lin p4-g-fases"><span class="p4-g-nome">Fases</span><div class="p4-g-trilho">' + fases + '</div></div>' + linhas +
      '<div class="p4-g-hojes"><span class="p4-g-nome"></span><div class="p4-g-trilho">' + hojeX + '</div></div></div></div>' +
      '<h3 class="p4-h3">Cada matéria, do primeiro ao último dia</h3>' + tabela([{ t: 'Matéria' }, { t: 'Blocos', n: 1 }, { t: 'Começa', n: 1 }, { t: 'Termina', n: 1 }], resumo.filter(Boolean), 'curta') +
      '<p class="p4-fonte">' + (sem ? '2027.1 é o primeiro semestre de 2027. ' : '') + (P.fases.some(function(f){ return f.tipo === 'retafinal'; }) ? 'A faixa vermelha sob as fases é a reta final que você escolheu.' : 'As próximas páginas abrem cada ' + (a.modo === 'sequencia' ? 'etapa' : 'ciclo') + ', com o nome de cada unidade e onde parar.') + '</p>';
  }

  // ── cada ciclo aberto por matéria (ponto 7): módulos, unidades e revisões com o nome na barra, a revisão do
  //    ciclo e onde parar. Uma folha por ciclo; se não couber, continua na seguinte, com o mesmo eixo ──
  const ALT_GC = { mat: 30, mod: 18, un: 15 }, CABE_GC = [620, 760];   // px por linha e por folha (medidos na prévia)
  function cronogramaCiclo(a, P, f){
    const rev = P.fases.find(function(x){ return x.tipo === 'revisao' && f.ciclo && x.ciclo === f.ciclo; });
    const ini = f.ini, fim = rev ? rev.fim : f.fim, tot = Math.max(1, PE.difDias(ini, fim) + 1);
    const x = function(k){ return Math.max(0, Math.min(100, PE.difDias(ini, k) / tot * 100)); };
    const w = function(k0, k1){ return Math.max(0.6, Math.min(100 - x(k0), (PE.difDias(k0, k1) + 1) / tot * 100)); };
    const faixa = { ini: ini, fim: fim };
    const linhas = [];
    PE.matsPlano(P).forEach(function(s){
      const mods = PE.estruturaMateria(P, s, faixa); if(!mods.length) return;
      const ult = mods.reduce(function(u, m){ return m.fim > u.fim ? m : u; }), gUlt = ult.grupos.reduce(function(u, g){ return g.fim >= u.fim ? g : u; });
      linhas.push({ t: 'mat', s: s, ini: mods.reduce(function(v, m){ return m.ini < v ? m.ini : v; }, '9999'), fim: ult.fim, ultimo: gUlt.rb ? ult.t : gUlt.label });
      mods.forEach(function(m){
        // discursivas e itens soltos (dezenas, uma por semana) ficam só na barra do módulo, com a contagem
        const junta = m.grupos.length > 20 && !m.grupos.some(function(g){ return g.un; });
        linhas.push({ t: 'mod', s: s, o: m, n: junta ? m.grupos.length : 0 });
        if(!junta) m.grupos.forEach(function(g){ linhas.push({ t: 'un', s: s, o: g }); });
      });
    });
    if(!linhas.length) return [];
    // o nome vai dentro da barra quando cabe; se não, logo depois do fim dela; e, perto da borda direita, antes do
    // começo (alinhado à direita). Assim o texto nunca cruza a borda de uma barra. Larguras em % de um gráfico de
    // ~600 px, com ~4,4 px por letra (medido na prévia)
    const barra = function(o, cls, rot, letra){
      const l = x(o.ini), ww = w(o.ini, o.fim), txt = (String(rot).length * letra + 12) / 6;
      const pos = txt <= ww ? 'left:' + l + '%;max-width:' + ww + '%' : l + ww + txt <= 100 ? 'left:' + (l + ww) + '%;max-width:' + (100 - l - ww) + '%' : 'right:' + (100 - l) + '%;max-width:' + l + '%';
      return '<span class="p5-gc-bar ' + cls + '" style="left:' + l + '%;width:' + ww + '%"></span>' +
        '<span class="p5-gc-rot' + (txt > ww && l + ww + txt > 100 ? ' esq' : '') + '" style="' + pos + '">' + esc(rot) + '</span>';
    };
    const html = function(r){
      const c = '--c:' + (PE.COR[r.s] || '#888');
      if(r.t === 'mat') return '<div class="p5-gc-lin mat" style="' + c + '"><span class="p4-ponto"></span><b>' + esc(PE.NOME[r.s] || r.s) + '</b><em>' + PE.dataCurta(r.ini) + ' a ' + PE.dataCurta(r.fim) + ' · pare em: ' + esc(r.ultimo) + '</em></div>';
      if(r.t === 'mod') return '<div class="p5-gc-lin mod" style="' + c + '">' + barra(r.o, 'mod', r.o.t + (r.n ? ' · ' + r.n + (/[Dd]iscursiva/.test(r.o.t) ? ' discursivas' : ' tarefas') : ''), 4.9) + '</div>';
      return '<div class="p5-gc-lin un" style="' + c + '">' + barra(r.o, r.o.rb ? 'rev' : 'un', r.o.label, 4.4) + '</div>';
    };
    const eixo = eixoMeses(ini, fim, x), pausas = P.fases.filter(function(p){ return p !== f && p.pausa && p.ini <= fim && p.fim >= ini; });
    // o nome da faixa de revisão só entra se couber nela (~100 px); a legenda do alto já explica a faixa
    const sobre = eixo.linhas + (rev ? '<span class="p5-gc-revciclo" style="left:' + x(rev.ini) + '%;width:' + (100 - x(rev.ini)) + '%">' + (100 - x(rev.ini) >= 17 ? '<i>Revisão do ciclo</i>' : '') + '</span>' : '') +
      // a reta final que interrompe este ciclo: uma faixa no período em que ele fica parado
      pausas.map(function(p){ return '<span class="p5-gc-pausa" style="left:' + x(p.ini) + '%;width:' + (x(p.fim) - x(p.ini)) + '%"><i>' + esc(nomeCurto(p)) + ' (pausa)</i></span>'; }).join('') +
      '<span class="p5-gc-pare" style="left:' + x(M.iso(M.soma(M.D(f.fim), 1))) + '%"><i>' + (f.tipo === 'retafinal' ? 'fim da reta final' : PE.ehEtapa(f) ? 'fim da etapa' : 'fim do ciclo · pare aqui') + '</i></span>' +
      (PE.HOJE >= ini && PE.HOJE <= fim ? '<span class="p5-gc-hoje" style="left:' + x(PE.HOJE) + '%"><i>hoje</i></span>' : '');
    const grafico = function(rs){ return '<div class="p4-rolar"><div class="p5-gc"><div class="p5-gc-regua">' + eixo.regua + '</div><div class="p5-gc-corpo">' + sobre + rs.map(html).join('') + '</div></div></div>'; };
    // reparte as linhas pelas folhas, sem deixar o nome de uma matéria sozinho no pé. No Caderno o gráfico vai num
    // papel colado (margem, fita e o arredondamento para a pauta). Se a última folha ficar quase vazia, as folhas
    // se equilibram (a mesma quantidade de folhas, com alturas parecidas)
    const caps = CABE_GC.map(function(c){ return c - (TEMA === 'caderno' ? 30 : 0); });
    const paginar = function(cp){
      const fs = []; let atual = [], usado = 0;
      linhas.forEach(function(r, i){
        const cabe = cp[fs.length ? 1 : 0], h = ALT_GC[r.t], seguinte = linhas[i + 1];
        const precisa = r.t === 'mat' && seguinte ? h + ALT_GC[seguinte.t] : h;
        if(atual.length && usado + precisa > cabe){ fs.push(atual); atual = []; usado = 0; }
        atual.push(r); usado += h;
      });
      if(atual.length) fs.push(atual);
      return fs;
    };
    let folhas = paginar(caps);
    const soma = function(rs){ return rs.reduce(function(t, r){ return t + ALT_GC[r.t]; }, 0); };
    if(folhas.length > 1 && soma(folhas[folhas.length - 1]) < caps[1] * 0.35){
      const k = linhas.reduce(function(t, r){ return t + ALT_GC[r.t]; }, 0) / (caps[0] + (folhas.length - 1) * caps[1]);
      const eq = paginar(caps.map(function(c){ return Math.min(c, c * k + 40); }));
      if(eq.length === folhas.length) folhas = eq;
    }
    // onde parar: na linha vermelha a pessoa passa para a etapa seguinte
    const etapa = PE.ehEtapa(f), prox = rev ? 'a revisão do ciclo' : P.fases.indexOf(f) < P.fases.length - 1 ? 'a fase seguinte' : '';
    const parar = f.tipo === 'retafinal' ? 'A linha vermelha marca o fim da 2ª fase da prova: ali a reta final acaba e o plano volta de onde parou.'
      : etapa && prox ? 'A linha vermelha marca o fim da etapa: ali entra a próxima matéria da fila, e as que ainda não terminaram seguem.'
      : prox ? 'A linha vermelha marca onde o ciclo termina: ali você para e passa para ' + prox + '.' : 'A linha vermelha marca o fim do plano.';
    const nome = esc(f.nome), datas = PE.dataCurta(f.ini) + ' a ' + PE.dataCurta(f.fim) + (rev ? '; revisão do ciclo até ' + PE.dataCurta(rev.fim) : '');
    // v6.1 (retorno 6): no Passaporte, o selo consular do ciclo fica colado no alto da primeira folha (saiu do visto).
    // Leva o nome do ciclo e as matérias dele, sem horas; cumprido quando o ciclo e a revisão dele terminam
    let seloCiclo = '';
    if(TEMA === 'passaporte'){
      const sigs = []; linhas.forEach(function(r){ const g = r.t === 'mat' ? (LP_GRUPO.indexOf(r.s) >= 0 ? 'LP' : r.s) : null; if(g && sigs.indexOf(g) < 0) sigs.push(g); });
      seloCiclo = seloDoCiclo(f, sigs, 'no-crono');
    }
    return folhas.map(function(rs, i){
      return (i === 0 ? seloCiclo + titulo('Cronograma aberto', f.nome, nome + ', de ' + datas + '. Cada matéria aberta em módulos e unidades; o nome está na barra. ' + parar) +
        '<p class="p5-gc-leg"><span><i class="mod"></i>módulo</span><span><i class="un"></i>unidade ou tarefa</span><span><i class="rev"></i>revisão do fim do bloco</span>' + (rev ? '<span><i class="revciclo"></i>revisão do ciclo</span>' : '') + (pausas.length ? '<span><i class="pausa"></i>reta final (pausa)</span>' : '') + '<span><i class="pare"></i>' + (f.tipo === 'retafinal' ? 'fim da reta final' : etapa ? 'fim da etapa' : 'fim do ciclo') + '</span></p>'
        : '<span class="p4-rot">Cronograma aberto · continuação</span><h2 class="p4-h p4-h-menor">' + nome + '</h2>') + grafico(rs);
    });
  }
  function hoje_ok(ini, fim){ return PE.HOJE >= ini && PE.HOJE <= fim; }

  // ── a rotina: as próximas duas semanas, dia a dia, com horário e as três marcas. v5: cada sessão lista as
  //    tarefas como na tela (PE.tarefasDoDia, da F1): a unidade é o "pai" e o que fazer nela vem embaixo ──
  const icone = function(t){ const k = t === 'itens' || t === 'diag' || t === 'lista' ? 'questoes' : t === 'revbloco' ? 'revisao' : t === 'redacao' ? 'discursiva' : t;
    return PE.ICO_TIPO[k] ? '<span class="p4-ico-tipo">' + PE.ICO_TIPO[k] + '</span>' : '<span class="p4-ico-tipo"></span>'; };
  function rotina(a, P){
    const de = a.inicio > PE.HOJE ? a.inicio : PE.HOJE, ate = M.iso(M.soma(M.D(de), 13));
    const dias = P.dias.filter(function(d){ return d.data >= de && d.data <= ate; });
    const chk = '<span class="p4-chk"><i></i>Feito<i></i>Em parte<i></i>Não deu</span>';
    const det = function(t){ return t ? ' <small>· ' + esc(t) + '</small>' : ''; };
    // cada dia: o cabeçalho e as sessões, cada uma com a altura medida na régua (um dia longo pode continuar na folha seguinte)
    const cabDia = function(d, tot, cont){ return '<div class="p4-dia-cab"><b>' + esc(PE.dataLonga(d.data)) + (cont ? ' (continuação)' : '') + '</b><span>' + hm(tot) + (d.data === PE.HOJE ? ' · hoje' : '') + '</span></div>'; };
    const blocos = dias.map(function(d){
      if(!d.sessoes.length) return { ses: [], html: function(){ return '<div class="p4-dia-r livre"><div class="p4-dia-cab"><b>' + esc(PE.dataLonga(d.data)) + '</b><span>' + esc(d.folga ? d.folga.nome : 'livre') + '</span></div></div>'; } };
      const ini = inicios(d, a), tot = d.sessoes.reduce(function(t, s){ return t + s.min; }, 0), ts = PE.tarefasDoDia(P, d.data);
      const ses = noRelogio(d, a).filter(function(i){ return ts[i]; }).map(function(i){
        const x = ts[i];
        const linhas = x.grupos.map(function(g){
          if(g.tipo === 'unidade'){
            const nota = g.prevista ? 'prevista' : !g.publicada ? 'ainda não publicada' : '';
            const tit = g.url ? '<a href="' + esc(g.url) + '" target="_blank" rel="noopener">' + esc(g.titulo) + '</a>' : esc(g.titulo);
            return '<div class="p5-grupo"><p class="p5-grupo-tit"><b>' + tit + '</b>' + (nota ? ' <small>(' + nota + ')</small>' : '') + '</p>' +
              g.linhas.map(function(l){ return '<p class="p4-item p5-linha">' + icone(l.tipo) + '<span>' + esc(l.txt) + det(l.det) + '</span></p>'; }).join('') + '</div>';
          }
          // v7 (R7-14): toda revisão (da semana, do fim do bloco, do ciclo, a evocação) diz os passos, com o tempo de cada um
          if((g.linhas || []).length) return '<div class="p5-grupo"><p class="p4-item">' + icone(g.tipo) + '<span><b>' + esc(g.titulo) + '</b>' + det(g.det) + '</span></p>' +
            g.linhas.map(function(l){ return '<p class="p4-item p5-linha p7-passo">' + icone(l.tipo) + '<span>' + esc(l.txt) + det(l.det) + '</span><i>' + hm(l.min) + '</i></p>'; }).join('') + '</div>';
          // v6 (D5): a tarefa por capítulo (sem a Falcon) leva os tópicos do edital do capítulo, com o título curto
          // quando o edital da matéria tem título; o motor pode já trazer os códigos no det: aí saem de lá, para não repetir
          const eds = (g.ed || []).map(function(c){ const t = tituloEdital(g.sig, c); return c + (t ? ' ' + curto(t, 34) : ''); });
          const ed = eds.length ? 'no edital: ' + eds.join(eds.some(function(x1){ return x1.indexOf(' ') > 0; }) ? '; ' : ', ') : '';
          const d0 = ed ? String(g.det || '').replace(/ \(no edital: [^)]*\)/, '') : g.det;
          return '<p class="p4-item">' + icone(g.tipo) + '<span><b>' + esc(g.titulo) + '</b>' + det(d0) + det(ed) + '</span></p>';
        });
        const li = function(ls, i0, fim){ return '<li style="--c:' + (PE.COR[x.sig] || '#888') + '"><span class="p4-hora">' + ini[i] + '</span><div>' + (i0 ? '<p class="p4-rot-mini">continuação</p>' : '') + ls.join('') + '</div>' + '<em>' + (i0 ? '' : hm(x.min)) + '</em>' + (fim ? chk : '') + '</li>'; };
        return { html: li(linhas, 0, true), linhas: linhas, li: li };
      });
      return { ses: ses, html: function(lis, cont){ return '<div class="p4-dia-r">' + cabDia(d, tot, cont) + '<ol>' + lis.join('') + '</ol></div>'; } };
    });
    const medDia = mede([].concat.apply([], blocos.map(function(b){ return [b.html([], false)].concat(b.ses.map(function(x){ return '<div class="p4-dia-r p7-so"><ol>' + x.html + '</ol></div>'; })); })));
    let im = 0; blocos.forEach(function(b){ b.cab = medDia[im++]; b.ses.forEach(function(x){ x.custo = medDia[im++]; }); });
    // uma sessão com tantas tarefas que sozinha passa de uma folha (um bloco só de diagnósticos curtos) se divide entre as tarefas
    const alvo = UTIL - 130, solta = function(h){ return '<div class="p4-dia-r p7-so"><ol>' + h + '</ol></div>'; };
    blocos.forEach(function(b){
      b.ses = [].concat.apply([], b.ses.map(function(x){
        if(x.custo + b.cab <= alvo || x.linhas.length < 2) return [x];
        const hs = mede([x.li([], 0, true)].concat(x.linhas.map(function(l){ return x.li([l], 0, true); })).map(solta)), base = Math.min(hs[0], Math.min.apply(null, hs.slice(1))), cortes = [[]]; let usado = 0;
        x.linhas.forEach(function(l, i){ const h = hs[i + 1] - base + 24; if(usado + h > alvo - b.cab - hs[0] && cortes[cortes.length - 1].length){ cortes.push([]); usado = 0; } cortes[cortes.length - 1].push(l); usado += h; });
        const ps = cortes.map(function(c, i){ return { html: x.li(c, i, i === cortes.length - 1) }; }), m = mede(ps.map(function(p){ return solta(p.html); }));
        ps.forEach(function(p, i){ p.custo = m[i]; }); return ps;
      }));
    });
    // v6: no Passaporte, cada semana da Rotina abre com um carimbo de trânsito pequeno, com as datas da semana
    // (vai junto do primeiro dia da semana, para não ficar sozinho no pé de uma folha)
    if(TEMA === 'passaporte'){
      const vistas = {};
      dias.forEach(function(d, i){
        const k = Math.floor(PE.difDias(de, d.data) / 7); if(vistas[k]) return; vistas[k] = 1;
        const i0 = M.iso(M.soma(M.D(de), k * 7)), f0 = M.iso(M.soma(M.D(de), k * 7 + 6));
        const marca = '<div class="p6-semana"><span>Semana ' + (k + 1) + ' da Rotina · ' + PE.dataCurta(i0) + ' a ' + PE.dataCurta(f0) + '</span>' + transito(i0, f0, 'semana ' + (k + 1)) + '</div>';
        const b = blocos[i], h0 = b.html; b.cab += 60;
        b.html = function(lis, cont){ return (cont ? '' : marca) + h0(lis, cont); };
      });
    }
    // um dia vai inteiro para a folha seguinte quando não cabe no resto desta; só um dia maior que uma folha inteira se
    // divide entre as sessões, com o cabeçalho repetido
    const abre = titulo('O dia a dia', 'Rotina: as próximas duas semanas', 'De ' + PE.dataCurta(de) + ' a ' + PE.dataCurta(ate) + '. O horário segue a sua grade; se começar mais tarde, siga a ordem, não o relógio. ' +
      // v6: sem a Falcon, as tarefas vão por capítulo da estrutura curricular (D5)
      (PE.MATS.some(function(s){ return temFalcon(a, s); }) ? 'Em cada unidade, o que fazer vem embaixo, na ordem. Na Falcon, a Rotina marca sozinha a leitura e as questões feitas na plataforma.' : 'Cada tarefa diz o capítulo, o seu material e os tópicos do edital que ele cobre.') + ' Na revisão, siga os passos na ordem: cada um diz o que rever e em quanto tempo.') + mao('marque ao terminar', 'dir');
    const segue = '<span class="p4-rot">Rotina · continuação</span>', alt = mede([abre, segue]), LIM = UTIL - alt[1], TIT = alt[0] - alt[1], folhas = [];
    let atual = [], soma = TIT;
    const vira = function(){ folhas.push(atual); atual = []; soma = 0; };
    blocos.forEach(function(b){
      const total = b.ses.reduce(function(t, x){ return t + x.custo; }, b.cab);
      if(soma + total > LIM && atual.length && total <= LIM) vira();
      if(soma + total <= LIM || !b.ses.length){ atual.push(b.html(b.ses.map(function(x){ return x.html; }), false)); soma += total; return; }
      let parte = [], ps = b.cab, cont = false;
      b.ses.forEach(function(x){
        if(soma + ps + x.custo > LIM && (parte.length || atual.length)){ if(parte.length){ atual.push(b.html(parte, cont)); cont = true; } vira(); parte = []; ps = b.cab; }
        parte.push(x.html); ps += x.custo;
      });
      atual.push(b.html(parte, cont)); soma += ps;
    });
    if(atual.length) folhas.push(atual);
    return folhas.map(function(f, i){ return (i === 0 ? abre : segue) + f.join(''); });
  }

  // ── revisões ──
  // v7 (R7-14): a próxima revisão do tipo pedido, com os passos (PE.tarefasDoDia traz as linhas): { data, sig, g }
  function proximaRevisao(P, de, ate, tipos){
    const quer = function(s){ return tipos.indexOf(s.sig) >= 0 || (s.itens || []).some(function(it){ return tipos.indexOf(it.t.tipo) >= 0; }); };
    const ds = (P.dias || []).filter(function(d){ return d.data >= de && d.data <= ate && d.sessoes.some(quer); }).slice(0, 4);
    for(let i = 0; i < ds.length; i++){
      const ts = PE.tarefasDoDia(P, ds[i].data);
      for(let j = 0; j < ts.length; j++){ const g = ts[j].grupos.find(function(x){ return (x.linhas || []).length && x.tipo !== 'unidade' && (tipos.indexOf(ts[j].sig) >= 0 || tipos.indexOf(x.tipo) >= 0); }); if(g) return { data: ds[i].data, sig: ts[j].sig, g: g }; }
    }
    return null;
  }
  // os passos de uma revisão, na ordem, com o tempo de cada um
  const passos = function(g){ return '<ol class="p7-passos">' + g.linhas.map(function(l){ return '<li>' + icone(l.tipo) + '<div><b>' + esc((PE.ROT_TIPO || {})[l.tipo] || 'Revisar') + '</b><span>' + esc(l.txt) + (l.det ? ' <small>' + esc(l.det) + '</small>' : '') + '</span></div><em>' + hm(l.min) + '</em></li>'; }).join('') + '</ol>'; };
  function revisoes(a, P){
    const R = T.revisao, flash = a.flash && a.flash !== 'nao';
    // v6: no Passaporte, o trânsito da próxima revisão do plano (oval verde) no canto da folha
    const rv = TEMA === 'passaporte' ? (P.fases || []).find(function(f){ return (f.tipo === 'revisao' || f.tipo === 'final') && f.fim >= PE.HOJE; }) : null;
    const abre = (rv ? '<div class="p6-car-canto">' + transito(rv.ini, rv.fim, nomeCurto(rv)) + '</div>' : '') + titulo('Lembrar para sempre', R.titulo, esc(R.abre)) +
      '<ol class="p4-escala">' + R.escalas.map(function(x){ return '<li><b>' + esc(doJeito(a, x[0])) + '</b><span>' + esc(doJeito(a, x[1])) + '</span></li>'; }).join('') + '</ol>' +
      '<p>' + esc((flash ? R.semFlash : '') + (PE.revLigada(a) ? (flash ? ' ' : '') + R.semanal : '')) + ' ' + esc(R.proporcao) + '</p>';
    const fl = flash ? '<div class="p4-caixa p4-caixa-forte"><h3 class="p4-h3">' + esc(R.flashTitulo) + '</h3><p>' + esc(R.flash) + '</p><p>' + esc(R.flashRegra) + '</p><p><b>No seu plano:</b> ' + esc(PE.textoFolgaFC(a)) + '.</p><p><b>' + esc(R.flashQuando) + '</b> ' + esc(R.flashPausa) + '</p>' +
      '<p class="p4-fonte">Hoje, o seu tempo de flashcards é de ' + PE.minFlash(a) + ' min por dia' + (a.flash === 'anki' ? ' (' + a.cartoes + ' cartões, em média ' + a.segCarta + ' s cada)' : '') + '. Como o Anki trata os atrasados: <a href="' + T.fontes.anki + '" target="_blank" rel="noopener">manual do Anki</a>. Por que testar-se e espaçar funciona: <a href="' + T.fontes.dunlosky + '" target="_blank" rel="noopener">Dunlosky e outros, 2013</a>.</p></div>' + mao('todo dia, sem atraso', 'dir') : '';
    // as próximas revisões da pessoa, com a lista do que rever (da semana ou a evocação; do fim do bloco; do ciclo)
    const de = a.inicio > PE.HOJE ? a.inicio : PE.HOJE;
    const prox = [['A próxima revisão da semana', ['REV']], ['A próxima evocação', ['EVO']], ['A próxima revisão do fim do bloco', ['revbloco']], [a.modo === 'sequencia' ? 'A próxima revisão de uma matéria que termina' : 'A próxima revisão do ciclo', ['revisao']]].map(function(x){ const p = proximaRevisao(P, de, P.fim, x[1]); return p ? { t: x[0], p: p } : null; }).filter(Boolean);
    const cards = prox.map(function(x){ return '<div class="p7-rev"><div class="p7-rev-cab"><b>' + esc(x.t) + '</b><span>' + PE.dataCurta(x.p.data) + ' · ' + hm(x.p.g.min) + '</span></div><p>' + esc(x.p.g.titulo) + (x.p.g.det ? ': ' + esc(x.p.g.det) : '') + '</p>' + passos(x.p.g) + '</div>'; });
    const sub = '<h3 class="p4-h3">O que revisar, passo a passo</h3><p>' + esc(R.passos) + '</p>', segue = '<span class="p4-rot">Revisões · continuação</span>';
    // a regra dos flashcards vai na mesma folha se couber; se não, abre a folha seguinte
    const alt = mede([abre + fl, segue, sub].concat(cards)), cabe = !fl || alt[0] <= UTIL, folhas = cabe ? [[abre + fl]] : [[abre], [segue, fl]]; let usado = cabe ? alt[0] : alt[1] + mede([fl])[0];
    cards.forEach(function(c, i){
      const h = alt[3 + i] + (i === 0 ? alt[2] : 0);
      if(usado + h + (TEMA === 'caderno' ? PA : 0) > UTIL){ folhas.push([segue]); usado = alt[1]; }
      folhas[folhas.length - 1].push((i === 0 ? sub : '') + c); usado += h;
    });
    return folhas.map(function(f){ return f.join(''); });
  }

  // ── técnicas escolhidas, explicadas ──
  function tecnicas(a){
    const TT = D.TECNICAS, novato = a.nivel === 'nunca';
    const esc0 = novato && !a._tecEscolheu ? Object.assign({}, PE.tecnicasPadrao(a), (a.tecnicas || {}).pomodoro ? { pomodoro: true } : {}) : Object.assign({}, a.tecnicas);
    esc0.caderno = true; if(a.flash && a.flash !== 'nao') esc0.flash = true;
    const lista = TT.lista.filter(function(t){ return esc0[t.id]; });
    const card = function(t){ return '<div class="p4-tec"><div class="p4-tec-cab"><b>' + esc(t.nome) + '</b><span>' + esc(t.grupo) + (t.fora && !/fora do m[ée]todo/i.test(t.grupo || '') ? ' · fora do método' : '') + '</span></div><p>' + esc(t.oque) + '</p><p><i>Quando:</i> ' + esc(t.quando) + '</p>' +
      '<div class="p4-duas p4-tec-pc"><ul>' + (t.vant || []).map(function(v){ return '<li>' + esc(v) + '</li>'; }).join('') + '</ul><ul class="contra">' + (t.desv || []).map(function(v){ return '<li>' + esc(v) + '</li>'; }).join('') + '</ul></div>' + (t.fonte ? '<p class="p4-fonte">' + esc(t.fonte) + '</p>' : '') + '</div>'; };
    const folha = function(ch, i){ return (i === 0 ? titulo('As suas ferramentas', 'As técnicas do seu plano', 'O caderno é a base de todos; os flashcards entram para quem os usa; as outras são as que você escolheu no formulário. ' + esc(TT.regras)) : '<span class="p4-rot">Técnicas · continuação</span>') + ch.map(card).join(''); };
    const por = function(n){ return reparte(lista, n).map(folha); }, cabe = function(fs){ return mede(fs).every(function(h){ return h <= UTIL; }); };
    const tres = por(3); if(cabe(tres)) return tres;
    const duas = por(2); return cabe(duas) ? duas : por(1);
  }

  // ── quando a vida acontece ──
  function vida(a){
    const V = T.vida;
    const datas = (a.datas || []).map(function(d){ return '<li><b>' + esc(d.nome) + '</b>: ' + PE.dataCurta(d.de) + (d.ate && d.ate !== d.de ? ' a ' + PE.dataCurta(d.ate) : '') + (d.anual ? ', todo ano' : '') + '</li>'; });
    const fer = a.feriadosModo ? (V.feriados[a.feriadosModo] || '').replace('{lista}', (a.feriadosEstuda || []).join(', ')) : '';
    const ls = (a.datas || []).length, caixaD = function(li, com, fim){ return li || fim ? '<div class="p4-caixa">' + (li ? (com ? '<p>' + esc(V.datasAbre) + '</p>' : '') + '<ul class="p4-lista curta">' + li + '</ul>' : '') + (fim ? '<p>' + esc(fim) + '</p>' : '') + '</div>' : ''; };
    const abre = titulo('Imprevistos', V.titulo, esc(V.abre)) + '<dl class="p4-casos">' + V.casos.map(function(c){ return '<div><dt>' + esc(c[0]) + '</dt><dd>' + esc(doJeito(a, c[1]).replace('{naoPassei}', PE.GUIA.frases().naoPassei)) + '</dd></div>'; }).join('') + '</dl>';
    if(ls <= 12) return flui(abre, '<span class="p4-rot">As suas datas · continuação</span>', [caixaD(datas.join(''), true, fer)].filter(Boolean));
    const partes = reparte(datas, 20);
    return flui(abre, '<span class="p4-rot">As suas datas · continuação</span>', partes.map(function(l, i){ return caixaD(l.join(''), i === 0, i === partes.length - 1 ? fer : ''); }));
  }

  // ── bibliografia e materiais ──
  // os livros de cada módulo, matéria por matéria: para começar e para aprofundar
  const cabObras = [{ t: 'Módulo' }, { t: 'Para começar' }, { t: 'Para aprofundar' }];
  function livrosModulos(a, mats){
    const B = T.biblio.modulos, com = mats.filter(function(s){ return PE.livrosDe(s).length; }); if(!com.length) return [];
    const cf = com.filter(function(s){ return temFalcon(a, s); }), sf = com.filter(function(s){ return !temFalcon(a, s); });
    const lista = function(l){ return l.map(nomeMat).join(', ').replace(/, ([^,]*)$/, ' e $1'); };
    const abre = !sf.length ? B.comF : !cf.length ? B.semF : B.misto.replace('{com}', lista(cf)).replace('{sem}', lista(sf));
    const obra = function(x){ return '<li><b>' + esc(x.o.t) + '</b> ' + esc([PE.autores(x.o), x.nota].filter(Boolean).join(' · ')) + '</li>'; };
    const cel = function(l){ return l.length ? '<ul class="p7-obras">' + l.map(obra).join('') + '</ul>' : '<span class="p4-dim">os da matéria inteira</span>'; };
    const out = [];
    com.forEach(function(s){
      const G = PE.livrosDe(s), linhas = [];
      // um módulo com muitos livros vira mais de uma linha: assim a tabela quebra entre as folhas sem cortar ninguém ao meio
      G.forEach(function(g){ const n = Math.max(1, Math.ceil(Math.max(g.base.length, g.mais.length) / 6)); for(let i = 0; i < n; i++) linhas.push('<tr><td>' + (i ? '' : '<b>' + esc(g.nome) + '</b>') + '</td><td>' + (i && !g.base.slice(i * 6).length ? '' : cel(g.base.slice(i * 6, i * 6 + 6))) + '</td><td>' + (g.mais.length ? g.mais.slice(i * 6).length ? cel(g.mais.slice(i * 6, i * 6 + 6)) : '' : '') + '</td></tr>'); });
      const tab = function(l, k){ return '<h4 class="p7-obras-h">' + esc(nomeMat(s)) + (k ? ' (continuação)' : '') + '</h4>' + tabela(cabObras, l, 'obras'); };
      linhas.forEach(function(l, k){ out.push(tab([l], k)); });
    });
    out[0] = '<h3 class="p4-h3">' + esc(B.titulo) + '</h3><p>' + esc(abre) + '</p>' + out[0];
    return out;
  }
  function bibliografia(a, P, mats){
    const B = T.biblio;
    const meus = [];
    mats.forEach(function(s){ if(temFalcon(a, s)) meus.push(['Falcon', nomeMat(s), 'unidades com aula, texto, questões e a bibliografia de cada tema']); });
    (a.cursos || []).forEach(function(c){ const ref = c.ref ? PE.ADM.cursos.find(function(x){ return x.id === c.ref; }) : null; const ms = c.mats || (ref ? ref.mats : []); meus.push(['Curso', ms.map(nomeMat).join(', '), ref ? nomeCurso(ref.curso, ref.empresa) : c.livre || '']); });
    // v7 (R7-2): no Passaporte, cada livro é um selo colado; o material que a pessoa escreveu (sem capa) vira um selo só de letras
    const capas = [], pass = TEMA === 'passaporte';
    (a.livros || []).forEach(function(l){
      const o = l.id ? PE.livroDe(l.id) : null, ms = o ? (o.m || []).filter(function(s){ return mats.indexOf(s) >= 0; }) : l.mats || [];
      if(o) capas.push('<div class="p4-livro-c">' + (pass ? seloLivro({ o: o, mats: ms }, capas.length, 105) : '<span class="p4-livro">' + capaLivro(o) + '</span>') + '<b>' + esc(o.t) + '</b><span>' + esc((o.a || '').split(',')[0]) + '</span></div>');
      else if(pass) capas.push('<div class="p4-livro-c">' + seloLivro({ livre: l.livre || '', mats: ms }, capas.length, 105) + '<b>' + esc(l.livre || '') + '</b><span>' + esc(ms.map(nomeMat).join(', ')) + '</span></div>');
      else meus.push(['Livro', ms.map(nomeMat).join(', '), l.livre || '']);
    });
    const aq = (a.aquisicao || []).map(function(k){ return B.aquisicao[k] ? '<li>' + esc(B.aquisicao[k]) + '</li>' : ''; }).join('');
    const semF = mats.some(function(s){ return !temFalcon(a, s) && PE.MATS.indexOf(s) >= 0; });
    const tab = function(l, i){ return '<h3 class="p4-h3">O que você tem' + (i ? ' (continuação)' : '') + '</h3>' + tabela([{ t: 'Tipo' }, { t: 'Matéria' }, { t: 'Material' }], l.map(function(m){ return '<tr><td>' + esc(m[0]) + '</td><td>' + esc(m[1]) + '</td><td>' + esc(m[2]) + '</td></tr>'; }), 'curta'); };
    const mural = function(l){ return '<div class="p4-livros' + (pass ? ' p7-selos' : '') + '">' + l.join('') + '</div>'; }, porFila = pass ? 4 : 5;
    const cabe = function(x){ return mede([x])[0] <= UTIL * 0.8; };
    const partes = (meus.length ? cabe(tab(meus, 0)) ? [tab(meus, 0)] : reparte(meus, 12).map(tab) : [])
      .concat(capas.length ? cabe(mural(capas)) ? [mural(capas)] : reparte(capas, porFila * 2).map(mural) : [], [
        semF ? '<p>' + esc(B.semFalcon) + '</p>' : ''].concat(livrosModulos(a, mats), [
        '<h3 class="p4-h3">Fontes gratuitas e oficiais</h3><dl class="p4-fiz">' + B.gratis.map(function(g){ return '<dt>' + esc(g[0]) + '</dt><dd>' + esc(g[1]) + '</dd>'; }).join('') + '</dl>',
        aq ? '<h3 class="p4-h3">Do jeito que você consegue os livros</h3><ul class="p4-lista">' + aq + '</ul>' : ''])).filter(Boolean);
    // cada módulo fica na folha em que couber inteiro; os que caem na mesma folha voltam a ser uma tabela só
    return flui(titulo('Do geral ao específico', B.titulo, esc(B.abre)), '<span class="p4-rot">Bibliografia · continuação</span>', partes,
      function(f){ return f.replace(/<\/tbody><\/table><h4 class="p7-obras-h">[^<]*\(continuação\)<\/h4><table class="p4-tab obras"><thead>.*?<\/thead><tbody>/g, ''); });
  }

  // ════════════ v6 (retorno 5): o conteúdo novo ════════════
  // o modo vem do motor (P.meta.modo, F1); enquanto ele não chega, do formulário (a.planoModo)
  const ehPrazo = function(a, P){ return (P.meta && P.meta.modo ? P.meta.modo : a.planoModo) === 'prazo'; };
  // as matérias de conteúdo do plano (sem os idiomas), separadas por "tem a Falcon" ou não
  function matsConteudo(a){ return (PE.matsDoPlano ? PE.matsDoPlano(a) : PE.MATS).filter(function(s){ return ['HB', 'HM', 'PI', 'GEO', 'ECO', 'DIR', 'DIP', 'LP'].indexOf(s) >= 0; }); }
  // ── v7: a página do tipo do plano. O texto é um só, o de PE.promessaPlano (o mesmo das telas): o que a pessoa vai
  //    conseguir no tempo que tem. Nada de cortes, de ritmo em parágrafos nem do que não entra ──
  const promessa = function(a, P){ return PE.promessaPlano ? PE.promessaPlano(a, P) : { titulo: ehPrazo(a, P) ? 'Com prazo definido' : 'Sob medida, no seu ritmo', lead: '', itens: [], dica: null }; };
  function paginaPromessa(a, P){
    const mud = TEMA === 'passaporte' || !PE.mudancas ? [] : PE.mudancas(a).slice(-4);
    const pr = promessa(a, P), cel = function(r, v){ return '<div><span>' + r + '</span><b>' + v + '</b></div>'; };
    return titulo('O seu plano', pr.titulo, esc(pr.lead)) + mao('abra o dia e faça a tarefa', 'dir') +
      '<div class="p4-numeros">' + cel('Começo', PE.dataCurta(a.inicio)) + cel('Chegada', PE.dataCurta(P.fim)) + cel('Por semana', hm(PE.horasSemana(a) * 60)) + '</div>' +
      '<h3 class="p4-h3">O que você vai conseguir</h3><ol class="p7-promessa">' + pr.itens.map(function(x, i){ return '<li><i>' + (i + 1) + '</i><div><b>' + esc(x.t) + '</b><p>' + esc(x.txt) + '</p></div></li>'; }).join('') + '</ol>' +
      (pr.dica ? '<div class="p4-caixa">' + esc(pr.dica) + '</div>' : '') +
      // no Passaporte, as mudanças são averbações na página de Observações; nos outros temas, ficam aqui
      (mud.length ? '<h3 class="p4-h3">Mudanças no caminho</h3><ul class="p4-lista">' + mud.map(function(m){ return '<li><b>' + PE.dataCurta(m.em) + '</b>: ' + esc(m.titulo + mudouTxt(m)) + '</li>'; }).join('') + '</ul>' : '');
  }

  // ── o Período de estudo: cada matéria com os módulos e os capítulos da estrutura curricular da Falcon, as datas e
  //    os tópicos do edital ligados a cada capítulo (a ideia do plano da Andrea, no visual da Falcon) ──
  function tituloEdital(sig, c){
    if(c.split('.').length > 2) return (D.EDITAL_SUB || {})[c] || '';
    const l = (D.EDITAL || {})[chaveEdital(sig)] || (D.EDITAL || {})[sig] || [], x = l.find(function(t){ return t.c === c; });
    if(x) return x.t;
    // Português não está em EDITAL (nível 1 só das 7 outras): o título vem dos macrotemas (MACRO_RAW)
    const m = (D.MACRO_RAW || []).find(function(r){ return r.split('|')[1] === c; });
    return m ? m.split('|')[2] : '';
  }
  const curto = function(t, n){ t = String(t || ''); return t.length > n ? t.slice(0, n - 1).replace(/[\s,;:.]+\S*$/, '') + '…' : t; };
  function textoEdital(sig, r, letras){
    const ed = r.ed || [];
    if(!ed.length) return '';
    const mostra = ed.slice(0, 3).map(function(c){ const t = tituloEdital(sig, c); return c + (t ? ' ' + curto(t, letras || 40) : ''); });
    return mostra.join(' · ') + (ed.length > 3 ? ' · e ' + ed.slice(3).join(', ') : '');
  }
  // v7 (R7-15): cada módulo com as datas e os dias dele, cada capítulo com as datas e os tópicos do edital e, com a
  // Falcon, as unidades do capítulo, cada uma com as datas dela. As alturas são medidas na régua
  let PER = {};
  function periodoEstudo(a, P){
    const ordem = ORDEM_MATS.filter(function(s){ return (PER[s] || []).length; });
    if(!ordem.length) return [];
    const pass = TEMA === 'passaporte', datas = function(x){ return x.ini ? PE.dataCurta(x.ini) + ' a ' + PE.dataCurta(x.fim) : '<span class="p4-dim">' + (x.ja || (x.linhas && x.linhas.every(function(r){ return r.ja; })) ? 'já estudado' : 'sem data') + '</span>'; }, n = function(x){ return x.ini ? x.dias : ''; };
    const cab = [{ t: 'Módulo, capítulo e unidade' }, { t: 'Período', n: 1 }, { t: 'Dias', n: 1 }, { t: 'Tópicos do edital' }];
    const blocos = ordem.map(function(s){
      const grupos = []; let k = 0;
      (PE.periodoModulos ? PE.periodoModulos(PER[s]) : [{ mod: '', linhas: PER[s] }]).forEach(function(m){
        if(m.mod) grupos.push({ mod: true, html: ['<tr class="mod"><td>' + esc(m.mod) + '</td><td class="n">' + datas(m) + '</td><td class="n">' + n(m) + '</td><td></td></tr>'] });
        m.linhas.forEach(function(r){
          const us = r.uns || [], ed = textoEdital(s, r, us.length > 2 ? 120 : us.length ? 75 : 52); if(r.capId != null) k++;
          const num = r.capId != null ? '<i class="p6-cap-n">' + k + '</i>' : '', nome = r.cap || 'Unidades que ainda vão sair';
          // as linhas do capítulo: a dele (com o edital, que desce ao lado das unidades) e uma por unidade
          const linhas = function(l, cont){ return ['<tr class="cap"><td>' + num + esc(nome) + (cont ? ' (continuação)' : '') + '</td><td class="n">' + datas(r) + '</td><td class="n">' + n(r) + '</td>' +
            '<td class="p6-ed"' + (l.length ? ' rowspan="' + (l.length + 1) + '"' : '') + '>' + (ed ? esc(ed) : r.cap ? '<span class="p4-dim">sem tópico</span>' : '') + '</td></tr>']
            .concat(l.map(function(u){ return '<tr class="un"><td><i>' + esc(s + ' ' + u.un) + '</i>' + esc(u.titulo) + (u.publicada ? '' : ' <small>prevista</small>') + '</td><td class="n">' + datas(u) + '</td><td class="n">' + n(u) + '</td></tr>'; })); };
          grupos.push({ html: linhas(us), us: us, linhas: linhas });
        });
      });
      const med = medeTabela(cab, [].concat.apply([], grupos.map(function(g){ return g.html; })), 'p6-periodo p7-periodo').linhas, soma = function(l){ return l.reduce(function(t, x){ return t + x; }, 0); };
      let i = 0; grupos.forEach(function(g){ g.hs = g.html.map(function(){ return med[i++]; }); g.h = soma(g.hs); });
      return { s: s, grupos: grupos };
    });
    // o nome da matéria abre a parte dela; no Passaporte, com o selo colado ao lado (ora à direita, ora à esquerda)
    const abreMat = function(s, cont, i){
      const ms = PE.periodoModulos ? PE.periodoModulos(PER[s]) : [], com = PER[s].filter(function(r){ return r.ini; }), nu = PER[s].reduce(function(t, r){ return t + (r.uns || []).length; }, 0);
      const ini = com.reduce(function(m, r){ return r.ini < m ? r.ini : m; }, '9999'), fim = com.reduce(function(m, r){ return r.fim > m ? r.fim : m; }, '0000');
      const sub = ms.length + (ms.length === 1 ? ' módulo' : ' módulos') + ' · ' + nCaps(PE.capsDe(s).length) + (nu ? ' · ' + nu + (nu === 1 ? ' unidade' : ' unidades') : '') + (com.length ? ' · de ' + PE.dataCurta(ini) + ' a ' + PE.dataCurta(fim) : '');
      if(cont) return '<h3 class="p4-h3 p6-per-mat"><span class="p4-ponto" style="--c:' + (PE.COR[s] || '#888') + '"></span>' + esc(nomeMat(s)) + ' (continuação)</h3>';
      return '<div class="p7-mat' + (pass ? ' com-selo' + (i % 2 ? ' esq' : '') : '') + '"><div><h3><span class="p4-ponto" style="--c:' + (PE.COR[s] || '#888') + '"></span>' + esc(nomeMat(s)) + '</h3><p>' + esc(sub) + '</p></div>' + (pass ? seloMateria(a, s, 0) : '') + '</div>';
    };
    const lead = 'Cada matéria nos módulos e capítulos da estrutura curricular da Falcon, com o período em que você estuda cada parte e os tópicos do edital que ela cobre. ' +
      (matsConteudo(a).some(function(s){ return temFalcon(a, s); }) ? 'Com a Falcon, cada capítulo abre nas unidades dele. ' : '') +
      (matsConteudo(a).some(function(s){ return !temFalcon(a, s); }) ? 'Com o seu material, é por esses capítulos que você estuda. ' : '') + 'Os dias vão do primeiro ao último dia de cada parte.';
    const abre = titulo('O mapa por capítulo', 'Período de estudo', esc(lead)), segue = '<span class="p4-rot">Período de estudo · continuação</span>';
    const alt = mede([abre, segue].concat(blocos.map(function(b, i){ return abreMat(b.s, false, i); }), blocos.map(function(b, i){ return abreMat(b.s, true, i); }))), CAB = medeTabela(cab, ['<tr><td>a</td><td>a</td><td>a</td><td>a</td></tr>'], 'p6-periodo p7-periodo').cab;
    const CORPO = UTIL - (TEMA === 'caderno' ? PA : 0), folhas = [[]]; let usado = alt[0];
    const vira = function(){ folhas.push([]); usado = alt[1]; };
    blocos.forEach(function(b, i){
      const hAbre = alt[2 + i], hCont = alt[2 + blocos.length + i]; let parte = [], cont = false;
      const fecha = function(){ if(parte.length) folhas[folhas.length - 1].push(abreMat(b.s, cont, i) + tabela(cab, parte, 'p6-periodo p7-periodo')); parte = []; };
      // a matéria não começa no pé da folha: precisa caber o nome, o cabeçalho e os dois primeiros grupos
      if(usado + hAbre + CAB + b.grupos.slice(0, 2).reduce(function(t, g){ return t + g.h; }, 0) > CORPO) vira();
      usado += hAbre + CAB;
      const altura = function(l){ return medeTabela(cab, l, 'p6-periodo p7-periodo').linhas.reduce(function(t, x){ return t + x; }, 0); };
      const junta = function(g){ parte = parte.concat(g.html); usado += g.h; }, outra = function(){ fecha(); cont = true; vira(); usado += hCont + CAB; };
      b.grupos.forEach(function(g, j){
        const seg = b.grupos[j + 1], folga = g.mod && seg ? seg.hs.slice(0, 4).reduce(function(t, x){ return t + x; }, 0) : 0;
        let us = g.us || [], html = g.html, h = g.h, meio = false;
        while(usado + h + folga > CORPO){
          // um capítulo com muitas unidades se divide: o que cabe fica aqui, o resto continua na outra folha. Cada pedaço é
          // medido de novo (o texto do edital, ao lado, pode ser mais alto que as unidades que ficaram)
          let n1 = us.length >= 5 ? us.length - 2 : 0, p1 = null, h1 = 0;
          for(; n1 >= 2; n1--){ p1 = g.linhas(us.slice(0, n1), meio); h1 = altura(p1); if(usado + h1 <= CORPO) break; }
          if(n1 >= 2){ junta({ html: p1, h: h1 }); us = us.slice(n1); outra(); meio = true; html = g.linhas(us, true); h = altura(html); }
          else if(parte.length) outra();
          else break;
        }
        junta({ html: html, h: h });
      });
      fecha();
    });
    const cheias = folhas.filter(function(f){ return f.length; });
    return cheias.map(function(f, i){ return (i === 0 ? abre : segue) + f.join(''); });
  }

  // ── as temporadas (v7, R7-6 e R7-8): um passaporte por temporada. A página mostra só a de agora (no Passaporte, o
  //    cartão de embarque) e, quando há, os passaportes encerrados: a coleção. Nada de prévia das próximas ──
  function passaportesDe(a, P){ return PE.passaportes ? PE.passaportes(a, P) : [{ n: 1, numero: 'T001', nome: 'Temporada 1', ini: a.inicio, fim: P.fim, estado: 'aberto', rotulo: '', resumo: {} }]; }
  function codigoBarras(txt){
    let h = 7, x = 0, r = '';
    for(let i = 0; i < 46; i++){ h = (h * 31 + txt.charCodeAt(i % txt.length)) % 997; const w = 1 + h % 3; if(i % 2 === 0) r += '<rect x="' + x + '" y="0" width="' + w + '" height="30"/>'; x += w + (h % 2) + 1; }
    return '<svg class="p6-barras" viewBox="0 0 ' + x + ' 30" preserveAspectRatio="none" aria-hidden="true">' + r + '</svg>';
  }
  const portao = function(t){ const p = (t.provas || [])[0]; return p ? 'CACD ' + p.ano + ' · 1ª fase, ' + PE.dataCurta(p.fase1) + (p.oficial ? '' : ' (data estimada)') : 'sem prova no período'; };
  const mesesDe = function(t){ const d = PE.difDias(t.ini, t.fim) + 1; return d < 60 ? Math.round(d / 7) + ' sem.' : d < 730 ? Math.round(d / 30.4) + ' meses' : dec(d / 365.25, 1).replace(',0', '') + ' anos'; };
  function cartaoEmbarque(a, t, ant){
    const de = ant ? ant.nome : 'Início do plano', voo = 'T' + t.n + '-' + t.ini.slice(0, 4);
    const campos = [['Passageiro', a.nome], ['Embarque', dataCarimbo(t.ini)], ['Chegada', dataCarimbo(t.fim)], ['Voo', voo], ['Portão', portao(t)], ['Classe', t.rotulo || 'O plano de hoje']];
    return '<div class="p6-bp"><div class="p6-bp-main">' +
      '<div class="p6-bp-faixa"><span>Cartão de embarque</span><span>Grupo Ubique · Falcon</span></div>' +
      '<div class="p6-bp-rota"><div><small>De</small><b>' + esc(de) + '</b></div><svg class="p6-bp-voo" viewBox="0 0 120 20" preserveAspectRatio="none" aria-hidden="true"><path d="M2 14 Q60 -4 112 12"/><path class="ponta" d="M106 7l7 5-8 3"/></svg><div><small>Para</small><b>' + esc(t.nome) + '</b></div></div>' +
      '<dl class="p6-bp-campos">' + campos.map(function(c, i){ return '<div' + (i >= 4 ? ' class="larga"' : '') + '><dt>' + c[0] + '</dt><dd>' + esc(c[1]) + '</dd></div>'; }).join('') + '</dl></div>' +
      '<div class="p6-bp-canhoto"><small>Canhoto · ' + esc(voo) + '</small><b>' + esc(t.nome) + '</b><span>' + esc(primeiro(a)) + '</span><span>Embarque ' + esc(dataCarimbo(t.ini)) + '</span>' + codigoBarras(a.nome + t.nome + t.ini) + '</div>' +
      seloCartao({ nome: t.nome, valor: mesesDe(t), ini: t.ini, fim: t.fim }) + '</div>';
  }
  const cartaoSimples = function(t){
    return '<div class="p6-temp"><div class="p6-temp-cab"><b>' + esc(t.nome) + '</b><span>' + esc(t.rotulo || '') + '</span></div>' +
      '<p class="p6-temp-datas">' + PE.dataCurta(t.ini) + ' a ' + PE.dataCurta(t.fim) + ' · ' + mesesDe(t) + ' · prova: ' + esc(portao(t)) + '</p><p>Este plano: ' + (PE.A().modo === 'sequencia' ? 'as etapas' : 'os ciclos') + ', as revisões e a revisão geral.</p></div>';
  };
  // o que a pessoa fez numa temporada que acabou
  const feitoNa = function(p){ const r = p.resumo || {}, l = [];
    if(r.unidades) l.push(['Unidades', r.unidades]); if(r.capitulos) l.push(['Capítulos', r.capitulos]); if(r.itens) l.push(['Itens resolvidos', Number(r.itens).toLocaleString('pt-BR')]);
    return l; };
  // um passaporte encerrado: a capa dele, com o canto cortado e os furos (como se faz com o passaporte usado), e o que ficou dentro
  function passaporteFechado(a, p){
    const dados = [['Número', p.numero], ['Aberto em', PE.dataCurta(p.ini)], ['Encerrado em', PE.dataCurta(p.fim)]].concat(feitoNa(p));
    return '<div class="p7-pass"><div class="p7-pass-capa" aria-hidden="true"><span>Grupo Ubique · Falcon</span><img src="' + IMG + 'logo-ubique.svg" alt=""><b>' + esc(p.nome) + '</b><i>' + esc(p.numero) + '</i></div>' +
      '<div class="p7-pass-dados"><h3>' + esc(p.nome) + (p.exemplo ? ' <small>(exemplo)</small>' : '') + '</h3><p>' + esc(p.rotulo || '') + '</p><dl>' + dados.map(function(d){ return '<div><dt>' + d[0] + '</dt><dd>' + esc(d[1]) + '</dd></div>'; }).join('') + '</dl></div>' +
      '<div class="p7-pass-car">' + carimbo('saida', p.fim, p.nome) + '</div></div>';
  }
  function temporadas(a, P){
    const ts = PE.temporadas ? PE.temporadas(a, P) : [], ps = passaportesDe(a, P), fechados = ps.filter(function(p){ return p.estado === 'encerrado'; }), pass = TEMA === 'passaporte';
    if(!ts.length) return [];
    const t = ts[ts.length - 1], lead = 'O plano segue com você, temporada por temporada, até a aprovação. ' + (pass ? 'Este passaporte é o da ' + t.nome + ': quando ela acabar, ele entra para a sua coleção e você monta a próxima com os seus resultados na mão.' : 'Você está na ' + t.nome + '. Quando ela acabar, você monta a próxima com os seus resultados na mão.');
    const guardados = fechados.map(function(p, i){
      const cab = i ? '' : '<h3 class="p4-h3">' + (pass ? 'A sua coleção: ' + (fechados.length === 1 ? 'o passaporte encerrado' : 'os passaportes encerrados') : fechados.length === 1 ? 'A temporada que você já fez' : 'As temporadas que você já fez') + '</h3>';
      if(pass) return cab + passaporteFechado(a, p);
      return cab + '<div class="p6-temp"><div class="p6-temp-cab"><b>' + esc(p.nome) + (p.exemplo ? ' (exemplo)' : '') + '</b><span>' + esc(p.rotulo || '') + '</span></div><p class="p6-temp-datas">' + PE.dataCurta(p.ini) + ' a ' + PE.dataCurta(p.fim) + '</p><p>' + esc(feitoNa(p).map(function(x){ return x[0] + ': ' + x[1]; }).join(' · ')) + '</p></div>';
    });
    return flui(titulo('Uma temporada por vez', 'As temporadas', esc(lead)) + '<div class="p6-temps">' + (pass ? cartaoEmbarque(a, t, ts[ts.length - 2]) : cartaoSimples(t)) + '</div>', '<span class="p4-rot">As temporadas · continuação</span>', guardados);
  }

  // ── acompanhamento e contatos ──
  function contatos(a){
    const C = T.contatos;
    return titulo('Até logo', C.titulo, esc(doJeito(a, C.andrea))) +
      '<div class="p4-agenda"><img src="img/andrea-marinho.jpg" alt=""><div><b>Andrea Marinho</b><span>' + esc(T.assinatura.cargo) + '</span><a href="' + PE.AGENDA + '" target="_blank" rel="noopener">' + ico.agenda + 'Agendar acompanhamento</a><small>' + esc(PE.AGENDA.replace('https://', '')) + '</small></div></div>' +
      '<h3 class="p4-h3">O seu plano na Falcon</h3><dl class="p4-fiz">' + C.onde.map(function(o){ return '<dt>' + esc(o[0]) + '</dt><dd>' + esc(doJeito(a, o[1])) + '</dd>'; }).join('') + '</dl>' +
      '<p class="p4-fecho">' + esc(C.fecho) + '</p><div class="p4-assina"><span class="p4-assina-nome">' + esc(T.assinatura.nome) + '</span><span>' + esc(T.assinatura.cargo) + '</span></div>';
  }
})();
