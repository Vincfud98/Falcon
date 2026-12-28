/* O meu 2026 e as resoluções de Ano Novo (dono: "siga", 28/12/2026).
   O MEU 2026: de 1º a 10/1/2027, telas em sequência com o estudo de 1º/11 a 31/12/2026 (a Falcon foi lançada em
   novembro). Os números vêm de aluno.meu_2026() (SQL 265), só os da própria pessoa. Cada tela só aparece quando há dado
   para ela. As comparações (tempo, questões e dias seguidos) usam sempre a maior marca que o aluno já alcançou, sem
   repetir "X vezes"; todas foram conferidas em fonte (pasta de trabalho meu-2026/marcas.json.mjs). Quem tem menos de 1 h
   e menos de 10 questões vai direto para as resoluções.
   COMPARTILHAR: imagem em pé, 1080 x 1920 (story do Instagram, status do WhatsApp), feita no próprio aparelho. O acerto
   e o nome começam desligados.
   RESOLUÇÕES: até três metas por ano em aluno.resolucoes, que só a própria pessoa lê; ficam em Desempenho, aba Rotina, e
   em dezembro de 2027 voltam para a pessoa marcar o que cumpriu.
   Quem carrega este arquivo é o index.html (carregaMeu2026): a Rotina, o fim-de-ano.js e, em dezembro de 2027, a entrada. */
(function(){
  'use strict';
  if(window.Meu2026) return;
  const $ = function(s, r){ return (r || document).querySelector(s); }, $$ = function(s, r){ return Array.from((r || document).querySelectorAll(s)); };
  const nf = function(n){ return Math.round(n).toLocaleString('pt-BR'); };
  const esc = function(t){ return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  const maiusc = function(t){ return t.charAt(0).toUpperCase() + t.slice(1); };
  const NB = '\u00a0';
  const hm = function(min){ const a = Math.floor(min / 60), b = Math.round(min % 60); return a ? a + NB + 'h' + (b ? NB + b : '') : b + NB + 'min'; };
  const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const data = function(iso){ return new Date(iso + 'T12:00:00'); };
  const diaMes = function(d){ return (d.getDate() === 1 ? '1º' : d.getDate()) + ' de ' + MES[d.getMonth()]; };
  const eu = function(){ try{ const A = window.Auth; return (A && A.getUser && A.getUser()) || null; }catch(_){ return null; } };
  const aviso = function(t, tipo){ if(typeof window.ueToast === 'function') window.ueToast(t, tipo || 'success'); };
  const parado = function(){ return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };

  /* ---------- desenhos em traço, 120 x 120 ---------- */
  const D = {
    bola: '<circle cx="60" cy="60" r="44"/><path d="M60 42l17 12-6.5 20h-21L43 54z"/><path d="M60 42V17M77 54l24-8M70.5 74l14 21M49.5 74l-14 21M43 54l-24-8"/>',
    navio: '<path d="M12 72h96l-13 24H26z"/><path d="M28 72V58h66v14"/><path d="M36 58V34h9v24M53 58V34h9v24M70 58V34h9v24"/><path d="M40 28c4-8 12-6 15-13M74 28c4-8 12-6 15-13"/><path d="M8 106c7-5 13-5 20 0s13 5 20 0 13-5 20 0 13 5 20 0 13-5 20 0"/>',
    aviao: '<path d="M104 28c-6-6-14-3-20 3L70 45 26 33l-9 9 37 19-16 17-15-3-7 7 19 9 9 19 7-7-3-15 17-16 19 37 9-9-12-44 14-14c6-6 9-14 9-14z"/>',
    filme: '<rect x="16" y="44" width="88" height="58" rx="4"/><path d="M16 44l-2-14 84-14 3 14z"/><path d="M34 27l10 14M54 23l10 14M74 20l10 14"/><path d="M52 62v24l20-12z"/>',
    globo: '<circle cx="60" cy="62" r="36"/><ellipse cx="60" cy="62" rx="15" ry="36"/><path d="M24 62h72M29 44h62M29 80h62"/><path d="M10 78C2 60 40 18 92 16"/><path d="M86 9l12 7-10 9"/>',
    lua: '<circle cx="74" cy="46" r="32"/><circle cx="64" cy="38" r="6"/><circle cx="84" cy="54" r="8"/><circle cx="82" cy="30" r="3"/><path d="M8 110c4-26 16-44 34-54" stroke-dasharray="5 7"/><path d="M28 70l14-14 4 16z"/>',
    capsula: '<path d="M60 14c12 0 18 10 20 20H40c2-10 8-20 20-20z"/><path d="M40 34L28 78h64L80 34z"/><path d="M28 78c10 8 54 8 64 0"/><circle cx="60" cy="54" r="9"/><path d="M14 104c8-6 15-6 23 0s15 6 23 0 15-6 23 0 15 6 23 0"/>',
    nota: '<path d="M46 88V28l44-10v58"/><path d="M46 44l44-10"/><ellipse cx="35" cy="90" rx="12" ry="9"/><ellipse cx="79" cy="78" rx="12" ry="9"/>',
    cf: '<path d="M26 18h60a8 8 0 0 1 8 8v78H34a8 8 0 0 1-8-8z"/><path d="M26 96a8 8 0 0 1 8-8h60"/><path d="M60 36l5 11 12 1-9 8 3 12-11-7-11 7 3-12-9-8 12-1z"/>',
    carta: '<path d="M30 20h60v66a14 14 0 0 1-14 14H24a12 12 0 0 0 6-12z"/><path d="M24 100a12 12 0 0 1-12-12h52a12 12 0 0 0 12 12"/><path d="M42 36h36M42 48h36M42 60h36M42 72h20"/>',
    livro: '<path d="M60 32C48 22 30 20 12 22v70c18-2 36 0 48 10 12-10 30-12 48-10V22c-18-2-36 0-48 10z"/><path d="M60 32v70"/><path d="M24 40c8 0 16 1 24 5M24 56c8 0 16 1 24 5M96 40c-8 0-16 1-24 5M96 56c-8 0-16 1-24 5"/>',
    folhinha: '<rect x="18" y="24" width="84" height="78" rx="5"/><path d="M18 44h84M40 14v18M80 14v18"/><path d="M36 60h10M55 60h10M74 60h10M36 78h10M55 78h10M74 78h10"/>',
    mesa: '<ellipse cx="60" cy="76" rx="46" ry="16"/><path d="M14 76v8c0 9 20 16 46 16s46-7 46-16v-8"/><path d="M36 62V24l18 6-18 7M60 60V18l18 6-18 7M84 62V28l16 5-16 6"/>',
    caravela: '<path d="M14 82h92c-4 14-14 20-26 20H38c-12 0-20-8-24-20z"/><path d="M58 82V14M88 82V34"/><path d="M58 20c-22 8-32 24-32 46h32zM58 20c14 8 20 24 18 46H58zM88 38c10 6 14 18 12 32H88z"/>',
    palacio: '<path d="M14 102h92M22 102V62h76v40"/><path d="M38 62c0-14 10-22 22-26 12 4 22 12 22 26"/><path d="M60 36V12l16 6-16 6"/><path d="M22 62V46h10v16M88 62V46h10v16"/><path d="M52 102V86a8 8 0 0 1 16 0v16M34 76v12M86 76v12"/>',
    escada: '<path d="M10 106h100M10 106V96h20V84h20V72h20V60h20V48h20v58"/><path d="M26 46a16 16 0 0 1 16-16v16zM26 46h32l-6 14H32z"/><path d="M58 46l9-9"/><circle cx="36" cy="66" r="5"/><circle cx="51" cy="66" r="5"/>',
    foguete: '<path d="M60 8c14 14 18 34 18 52v22H42V60c0-18 4-38 18-52z"/><circle cx="60" cy="46" r="8"/><path d="M42 62L26 82v14l16-10M78 62l16 20v14L78 86"/><path d="M50 82v8h20v-8M54 97v9M60 97v15M66 97v9"/>',
    tenis: '<path d="M12 76V48c8 7 18 5 22-5l8-10 26 27c8 8 20 8 32 12 8 3 10 9 10 14v6H20c-5 0-8-5-8-10z"/><path d="M12 78h97"/><path d="M45 46l9-7M53 54l9-7M61 62l9-7"/>',
    camera: '<circle cx="42" cy="32" r="18"/><circle cx="80" cy="37" r="13"/><circle cx="42" cy="32" r="4"/><circle cx="80" cy="37" r="3"/><rect x="24" y="54" width="60" height="32" rx="4"/><path d="M84 64l20-9v30l-20-9"/><path d="M46 86l-14 24M62 86l14 24M54 86v24"/>',
    pegada: '<path d="M60 10c18 0 25 14 23 32-1 10-4 16-4 26H41c0-10-3-16-4-26-2-18 5-32 23-32z"/><path d="M42 77h36c2 20-4 33-18 33S40 97 42 77z"/><path d="M40 26h40M37 38h46M39 50h42M41 60h38M43 88h34M46 99h28"/>',
    deserto: '<circle cx="82" cy="34" r="14"/><path d="M82 9v5M107 34h-5M99.7 16.3l-3.5 3.5M64.3 16.3l3.5 3.5M57 34h5"/><path d="M8 82c18-18 34-18 50 0 14-12 32-12 54 2"/><path d="M8 104c24-14 44-12 62-2s28 4 42 0"/><path d="M58 82c-6 6-6 10 4 15"/>',
    microfone: '<rect x="46" y="10" width="28" height="50" rx="14"/><path d="M46 28h28M46 40h28"/><path d="M34 44v6a26 26 0 0 0 52 0v-6M60 76v30M40 106h40"/>',
    torre: '<path d="M38 108V46h44v62M28 108h64M32 46l28-22 28 22z"/><circle cx="60" cy="68" r="14"/><path d="M60 59v9l6 4M60 24V12"/><path d="M52 108V94h16v14"/><path d="M98 8L87 22h11L86 38"/>',
    planeta: '<circle cx="60" cy="60" r="27"/><path d="M37 75c-18 12-28 23-24 28 6 7 34-8 58-30s38-44 32-50c-4-5-17 1-32 11"/><path d="M22 20v14M15 27h14M98 82v14M91 89h14"/>',
    bicorne: '<path d="M6 58c16 4 22-34 54-34s38 38 54 34c-6 24-28 32-54 32S12 82 6 58z"/><path d="M16 68c26 12 62 12 88 0"/><circle cx="60" cy="46" r="10"/><circle cx="60" cy="46" r="3.5"/>',
    tribuna: '<path d="M28 46h64l-6 62H34z"/><path d="M20 34h80v12H20z"/><path d="M50 34c0-10-2-14-8-20M70 34c0-10 2-14 8-20"/><circle cx="60" cy="76" r="15"/><path d="M45 76h30M60 61c-8 9-8 21 0 30 8-9 8-21 0-30z"/>',
    raquete: '<ellipse cx="74" cy="42" rx="25" ry="32" transform="rotate(38 74 42)"/><path d="M55 67L26 104"/><path d="M50 62l10 9M66 20l32 28M56 30l34 31M82 13l21 19M90 14L54 54M101 24L64 66M75 15L51 42"/><circle cx="26" cy="34" r="9"/>',
    trem: '<rect x="34" y="12" width="52" height="74" rx="10"/><path d="M34 50h52M43 23h34v17H43z"/><circle cx="47" cy="68" r="5"/><circle cx="73" cy="68" r="5"/><path d="M44 86l-15 24M76 86l15 24M38 96h44M32 106h56"/>',
    nado: '<circle cx="88" cy="50" r="9"/><path d="M14 70l34-28 16 4 12 22"/><path d="M48 42l14-22 20 6"/><path d="M8 82c9-6 17-6 26 0s17 6 26 0 17-6 26 0 17 6 26 0M8 100c9-6 17-6 26 0s17 6 26 0 17-6 26 0 17 6 26 0"/>',
    biplano: '<path d="M8 38h104M8 64h104M26 38v26M42 38v26M78 38v26M94 38v26"/><circle cx="60" cy="53" r="12"/><circle cx="60" cy="53" r="3"/><path d="M60 26v15M60 65v15"/><path d="M50 64L40 86M70 64l10 22"/><circle cx="38" cy="92" r="7"/><circle cx="82" cy="92" r="7"/>',
    mago: '<path d="M66 8C54 30 42 52 34 76c17 7 35 7 52 0-6-13-9-25-10-36l14-8c-6-12-14-20-24-24z"/><path d="M8 88c9-9 18-13 26-12 17 7 35 7 52 0 8-1 17 3 26 12-30 18-74 18-104 0z"/><path d="M58 46l3 6 6.5 1-4.7 4.5 1.1 6.5-5.9-3-5.9 3 1.1-6.5L48.5 53l6.5-1z"/>',
    capitolio: '<path d="M8 106h104M16 106V84h88v22M28 84V72h64v12"/><path d="M40 72V60h40v12M42 60c0-18 8-28 18-28s18 10 18 28"/><path d="M56 32v-8h8v8M60 24V10"/><path d="M28 106V92M44 106V92M60 106V92M76 106V92M92 106V92"/>',
    concorde: '<path d="M60 6c4 10 5 22 5 34l27 48v8l-23-5-4 19H55l-4-19-23 5v-8l27-48c0-12 1-24 5-34z"/><path d="M60 40v46"/>',
    eiffel: '<path d="M60 8v14M55 22h10M56 22c-1 26-8 56-30 86M64 22c1 26 8 56 30 86"/><path d="M50 56h20M42 80h36"/><path d="M44 108c2-14 8-21 16-21s14 7 16 21M20 108h26M74 108h26"/>',
    sextante: '<circle cx="60" cy="16" r="6"/><path d="M57 21L22 84M63 21l35 63"/><path d="M16 82c26 18 62 18 88 0M20 94c24 15 56 15 80 0"/><path d="M61 22l12 78"/><path d="M42 48h37M20 46h22v12H20z"/>',
    orbita: '<circle cx="60" cy="62" r="25"/><path d="M41 47c8 1 13 7 9 13s2 10 6 10 4 9 0 16M70 40c-4 7 0 12 10 13"/><ellipse cx="60" cy="62" rx="53" ry="20" transform="rotate(-26 60 62)" stroke-dasharray="5 6"/><circle cx="107" cy="37" r="6"/>',
    ancora: '<circle cx="60" cy="18" r="8"/><path d="M60 26v80M42 42h36"/><path d="M16 68c2 24 20 38 44 38s42-14 44-38"/><path d="M6 80l10-12 13 9M114 80l-10-12-13 9"/>',
    modulo: '<path d="M42 20h36l10 13v18L78 62H42L32 51V33z"/><circle cx="60" cy="40" r="9"/><path d="M34 62h52v20H34z"/><path d="M34 70L16 102M86 70l18 32M9 104h15M96 104h15M53 82l-5 13h24l-5-13"/><path d="M60 20V9M51 9h18"/>',
    estacao: '<rect x="50" y="34" width="20" height="54" rx="6"/><path d="M50 52H40M70 52h10M50 74H40M70 74h10M60 34V20M51 20h18M60 88v14"/><path d="M12 38h28v24H12zM12 50h28M26 38v24M80 38h28v24H80zM80 50h28M94 38v24M12 66h28v20H12zM26 66v20M80 66h28v20H80zM94 66v20"/>',
    pena: '<path d="M104 12C70 14 44 34 38 76c42-4 66-28 66-64z"/><path d="M88 28C64 42 44 66 28 100M56 58l-4-14M66 48l22-2M52 63l24 0"/><path d="M20 108h66"/>',
    tabuas: '<path d="M12 106V38a22 22 0 0 1 44 0v68zM64 106V38a22 22 0 0 1 44 0v68z"/><path d="M24 44h20M24 56h20M24 68h20M24 80h20M24 92h20M76 44h20M76 56h20M76 68h20M76 80h20M76 92h20"/>',
    pergaminho: '<path d="M28 16h58a10 10 0 0 0-10 10v66a12 12 0 0 1-12 12"/><path d="M86 16a10 10 0 0 1 10 10v8H76M28 16a10 10 0 0 0-10 10c0 6 6 8 10 8v58a12 12 0 0 0 12 12h54a12 12 0 0 0 12-12H76"/><path d="M40 34h24M40 46h24M40 58h24M40 70h14"/>',
    corrente: '<path d="M50 60l-9 9a16 16 0 0 1-23-23l12-12a16 16 0 0 1 23 0"/><path d="M70 60l9-9a16 16 0 0 1 23 23L90 86a16 16 0 0 1-23 0"/><path d="M62 34l3-15M74 38l11-10M58 86l-3 15M46 82l-11 10"/>',
    pomba: '<path d="M110 36L98 28c-9-6-21-2-25 10L38 16c-2 18 2 34 14 46L10 74c12 14 30 18 48 12 22-7 34-22 36-42z"/><circle cx="92" cy="37" r="1.5"/><path d="M52 88l-8 16M64 84l-2 18"/>',
    atomo: '<circle cx="60" cy="60" r="6"/><ellipse cx="60" cy="60" rx="50" ry="18"/><ellipse cx="60" cy="60" rx="50" ry="18" transform="rotate(60 60 60)"/><ellipse cx="60" cy="60" rx="50" ry="18" transform="rotate(120 60 60)"/>',
    igreja: '<path d="M60 6v18M53 13h14"/><path d="M40 52l20-28 20 28v54H40z"/><path d="M40 70L14 84v22h26M80 70l26 14v22H80"/><path d="M52 106V90a8 8 0 0 1 16 0v16"/><circle cx="60" cy="60" r="8"/>',
    cartas: '<g transform="rotate(-13 42 62)"><rect x="20" y="30" width="44" height="64" rx="5"/><path d="M42 48l10 14-10 14-10-14z"/></g><g transform="rotate(11 78 60)"><rect x="56" y="26" width="44" height="64" rx="5"/><path d="M78 50c-5-9-17-3-13 7 2 5 8 10 13 14 5-4 11-9 13-14 4-10-8-16-13-7z"/></g>',
    lampiao: '<path d="M42 82h36l8 24H34z"/><path d="M48 82V68h24v14"/><path d="M44 68c-8-10-8-20-2-32 4-8 6-14 6-22h24c0 8 2 14 6 22 6 12 6 22-2 32z"/><path d="M60 60c-9-6-7-14 0-23 7 9 9 17 0 23z"/>',
    mala: '<rect x="12" y="38" width="96" height="64" rx="6"/><path d="M42 38V25a7 7 0 0 1 7-7h22a7 7 0 0 1 7 7v13M12 64h38M70 64h38"/><rect x="50" y="55" width="20" height="18" rx="3"/>',
    cruzeiro: '<path d="M60 8l3.5 7.5 8.5 1-6.2 5.7 1.6 8.3L60 26.5l-7.4 4 1.6-8.3L48 16.5l8.5-1zM60 84l3.5 7.5 8.5 1-6.2 5.7 1.6 8.3-7.4-4-7.4 4 1.6-8.3-6.2-5.7 8.5-1zM24 44l3.5 7.5 8.5 1-6.2 5.7 1.6 8.3-7.4-4-7.4 4 1.6-8.3L12 52.5l8.5-1zM98 36l3.5 7.5 8.5 1-6.2 5.7 1.6 8.3-7.4-4-7.4 4 1.6-8.3-6.2-5.7 8.5-1z"/><circle cx="78" cy="68" r="4"/><path d="M60 38v40M40 54l44-7" stroke-dasharray="3 6"/>',
    urna: '<path d="M16 58h88v48H16z"/><path d="M26 58l9-14h50l9 14"/><path d="M44 50h32"/><path d="M46 44V12h28v32M53 22h14M53 32h14"/><path d="M50 83l7 7 14-15"/>',
    folha: '<path d="M102 14C50 12 20 34 20 68c0 18 13 30 30 30 34 0 54-32 52-84z"/><path d="M12 108C30 78 52 56 82 36M46 72l-4-22M46 72l24 3M62 55l-3-20M62 55l23 1"/>',
    balanca: '<circle cx="60" cy="16" r="5"/><path d="M60 21v83M38 106h44M22 34c14 0 24-4 38-4s24 4 38 4"/><path d="M22 34L8 70h28zM98 34L84 70h28z"/><path d="M8 70a14 10 0 0 0 28 0M84 70a14 10 0 0 0 28 0"/>',
    louros: '<circle cx="60" cy="48" r="28"/><path d="M32 48h56M60 20v56M39 29c13 9 29 9 42 0M39 67c13-9 29-9 42 0"/><path d="M20 38c-8 28 8 56 40 66 32-10 48-38 40-66"/><path d="M17 54L7 47M20 69L8 67M28 83l-12 3M41 95l-8 9M103 54l10-7M100 69l12-2M92 83l12 3M79 95l8 9"/>',
    engrenagem: '<circle cx="60" cy="60" r="12"/><path d="M53 31V14h14v17a30 30 0 0 1 8.5 3.5l12-12 10 10-12 12A30 30 0 0 1 89 53h17v14H89a30 30 0 0 1-3.5 8.5l12 12-10 10-12-12A30 30 0 0 1 67 89v17H53V89a30 30 0 0 1-8.5-3.5l-12 12-10-10 12-12A30 30 0 0 1 31 67H14V53h17a30 30 0 0 1 3.5-8.5l-12-12 10-10 12 12A30 30 0 0 1 53 31z"/>',
    relogio: '<circle cx="60" cy="66" r="40"/><path d="M60 42v24l16 10M60 26V14M49 12h22M91 37l8-8"/>',
    taca: '<path d="M38 14h44v28c0 16-10 26-22 26S38 58 38 42z"/><path d="M38 24H18c0 18 8 28 22 30M82 24h20c0 18-8 28-22 30M60 68v18M44 106h32l-4-20H48z"/>',
    calice: '<path d="M32 14h56c2 30-10 48-28 48S30 44 32 14z"/><path d="M32 32h56M60 62v40M38 106c4-3 12-4 22-4s18 1 22 4z"/>',
    casa: '<path d="M10 58l50-40 50 40"/><path d="M24 48v58h72V48"/><path d="M50 106V76h20v30M34 62h12v12H34zM74 62h12v12H74z"/>',
    casas: '<path d="M8 106h104M12 106V58l16-14 16 14v48M44 106V58l16-14 16 14v48M76 106V58l16-14 16 14v48"/><path d="M24 106V88h8v18M56 106V88h8v18M88 106V88h8v18M24 66h8v9h-8zM56 66h8v9h-8zM88 66h8v9h-8z"/><path d="M12 20c30 10 66 10 96 0M36 26v11h10V27.5M70 27.5V38h10V26"/>',
    coqueiro: '<path d="M54 106c2-24 4-44 12-60"/><path d="M66 46C52 32 34 34 24 50c16-6 28-7 42-4zM66 46C62 26 46 16 30 22c16 4 27 11 36 24zM66 46c4-20 20-28 36-22-15 3-26 10-36 22zM66 46c18-8 34-2 40 14-13-9-24-14-40-14z"/><path d="M16 106c26-7 58-7 88 0"/>',
    cacto: '<path d="M50 106V28a10 10 0 0 1 20 0v78"/><path d="M50 78H40a13 13 0 0 1-13-13V50a7 7 0 0 1 14 0v13h9M70 66h9V42a7 7 0 0 1 14 0v25a13 13 0 0 1-13 13H70"/><path d="M12 106h96M60 34v10M60 56v10M60 78v10"/><circle cx="100" cy="20" r="8"/>',
    bandeira: '<path d="M24 108V12"/><path d="M24 18c16-8 28 6 44 0s24-4 30-2v46c-6-2-14-4-30 2s-28-8-44 0"/><path d="M48 19v46M73 18v44"/><path d="M12 108h24"/>',
    cadeiras: '<path d="M10 100V72h26v28M10 72V48a13 13 0 0 1 26 0v24M47 100V72h26v28M47 72V40a13 13 0 0 1 26 0v32M84 100V72h26v28M84 72V48a13 13 0 0 1 26 0v24"/><path d="M10 84h26M47 84h26M84 84h26"/>',
    teatro: '<path d="M10 14h100v14H10z"/><path d="M16 28c2 28 4 48-4 72h20c8-20 14-42 18-72M104 28c-2 28-4 48 4 72H88c-8-20-14-42-18-72"/><path d="M6 106h108M28 28c0 24-2 48-6 72M92 28c0 24 2 48 6 72"/>',
    missil: '<path d="M60 6c8 10 11 20 11 32v44H49V38c0-12 3-22 11-32z"/><path d="M49 38h22M49 62L35 80v12l14-10M71 62l14 18v12L71 82"/><path d="M24 108h72M44 108l10-26M76 108L66 82"/>',
    arco: '<path d="M16 106V16h88v90"/><path d="M32 106V64c-9-20 8-36 28-42 20 6 37 22 28 42v42"/><path d="M46 106V70c-5-12 5-22 14-25 9 3 19 13 14 25v36"/><path d="M8 106h104"/>',
    rio: '<path d="M6 92c10-4 12-26 26-28 11 0 13 10 17 18 6-46 17-60 28-60 14 0 18 44 28 70"/><path d="M32 64l45-42"/><path d="M50 53l9 7-5 8-10-5z"/><path d="M4 104c9-5 19-5 28 0s19 5 28 0 19-5 28 0 19 5 28 0"/>',
    castelo: '<path d="M8 106h104M18 106V50h22v56M80 106V50h22v56M40 106V64h40v42"/><path d="M18 50V38h6v6h4v-6h5v6h4v-6h3v12M80 50V38h6v6h4v-6h5v6h4v-6h3v12M40 64l20-16 20 16"/><path d="M60 48V20l16 6-16 6M52 106V88a8 8 0 0 1 16 0v18"/>',
    escudo: '<path d="M60 8l44 15v34c0 26-19 44-44 55-25-11-44-29-44-55V23z"/><path d="M41 59l14 14 25-28"/>',
    banco: '<path d="M12 44l48-28 48 28zM18 44v9h84v-9"/><path d="M28 53v37M42 53v37M78 53v37M92 53v37M14 104h92M20 90h80v14"/><circle cx="60" cy="71" r="11"/><path d="M60 65v12"/>',
    mapa: '<path d="M12 32l32-12 32 12 32-12v72l-32 12-32-12-32 12z"/><path d="M44 20v72M76 32v72"/><path d="M60 40a11 11 0 0 1 11 11c0 8-11 20-11 20S49 59 49 51a11 11 0 0 1 11-11z"/>',
    bussola: '<circle cx="60" cy="60" r="46"/><path d="M60 22l10 28 28 10-28 10-10 28-10-28-28-10 28-10z"/><circle cx="60" cy="60" r="4"/>',
    coroa: '<path d="M20 86L10 38l27 20 23-36 23 36 27-20-10 48z"/><path d="M20 86v16h80V86"/><circle cx="60" cy="17" r="5"/><circle cx="9" cy="33" r="5"/><circle cx="111" cy="33" r="5"/><path d="M38 94h4M58 94h4M78 94h4"/>',
    sol: '<circle cx="60" cy="60" r="22"/><path d="M60 24V10M60 110V96M24 60H10M110 60H96M34.5 34.5L25 25M95 95l-9.5-9.5M34.5 85.5L25 95M95 25l-9.5 9.5"/>',
    noite: '<path d="M74 14a48 48 0 1 0 34 66A40 40 0 1 1 74 14z"/><path d="M92 22l2.5 5.5 6 .7-4.4 4.1 1.1 5.9-5.2-2.9-5.2 2.9 1.1-5.9-4.4-4.1 6-.7z"/>'
  };
  // pathLength 1 em cada traço: a tela desenha o contorno aos poucos
  const arte = function(d){ return '<svg viewBox="0 0 120 120" aria-hidden="true">' + D[d].replace(/<(path|circle|ellipse|rect)(?![^>]*stroke-dasharray)/g, '<$1 pathLength="1"') + '</svg>'; };

  /* ---------- as marcas ---------- */
  // [a partir de quantas horas, desenho, nome, explicação]
  const H = [
    [0.633, 'palacio', 'a guerra mais curta da história', 'Em 27 de agosto de 1896, o Reino Unido venceu o sultanato de Zanzibar em 38 minutos.'],
    [1.25, 'escada', 'O Encouraçado Potemkin', 'O filme de Serguei Eisenstein, de 1925, tem cerca de 1 h 15.'],
    [1.5, 'bola', 'uma partida de futebol', 'São dois tempos de 45 minutos.'],
    [1.8, 'foguete', 'o voo de Iuri Gagarin', 'Em 12 de abril de 1961, ele deu a primeira volta em torno da Terra. A viagem durou 1 h 48.'],
    [1.992, 'tenis', 'a maratona mais rápida da história', 'Em abril de 2026, em Londres, Sabastian Sawe completou a prova em 1 h 59 min 30 s.'],
    [2.3, 'camera', 'Ainda Estou Aqui', 'O filme de Walter Salles, vencedor do Oscar de melhor filme internacional, tem cerca de 2 h 18.'],
    [2.528, 'pegada', 'a caminhada de Armstrong e Aldrin na Lua', 'Em julho de 1969, os dois passaram 2 h 31 fora do módulo lunar.'],
    [2.917, 'filme', 'O Poderoso Chefão', 'O filme de Francis Ford Coppola, de 1972, tem 2 h 55.'],
    [3.234, 'navio', 'Titanic', 'O filme de James Cameron, de 1997, tem 3 h 14.'],
    [3.7, 'deserto', 'Lawrence da Arábia', 'O filme de David Lean, de 1962, tem 3 h 42.'],
    [4.483, 'microfone', 'o discurso de Fidel Castro na ONU', 'Em setembro de 1960, ele falou por 4 h 29, o discurso mais longo da história da Assembleia Geral.'],
    [4.923, 'capsula', 'o voo de John Glenn', 'Em fevereiro de 1962, o primeiro americano em órbita deu três voltas em torno da Terra em 4 h 55.'],
    [5.7, 'torre', 'a trilogia De Volta para o Futuro', 'Os três filmes somam 5 h 42.'],
    [6.284, 'planeta', 'a primeira trilogia de Star Wars', 'Os três filmes, de 1977 a 1983, somam 6 h 17.'],
    [7.184, 'bicorne', 'o Guerra e Paz soviético', 'A versão de Serguei Bondarchuk, em quatro partes, tem 7 h 11.'],
    [7.8, 'tribuna', 'o discurso de Krishna Menon na ONU', 'Em janeiro de 1957, o representante da Índia falou por 7 h 48 sobre a Caxemira no Conselho de Segurança.'],
    [9.167, 'aviao', 'um voo de Brasília a Lisboa', 'O voo direto leva 9 h 10.'],
    [11.084, 'raquete', 'a partida de tênis mais longa da história', 'Isner e Mahut jogaram 11 h 5 em Wimbledon, em 2010, ao longo de três dias. O último set acabou em 70 a 68.'],
    [13.5, 'trem', 'a viagem de trem de Belo Horizonte a Vitória', 'O percurso de 664 km leva cerca de 13 h 30.'],
    [14.6, 'nado', 'a travessia do Canal da Mancha por Gertrude Ederle', 'Em agosto de 1926, ela foi a primeira mulher a completar o percurso a nado, em cerca de 14 h 30.'],
    [16, 'biplano', 'o primeiro voo sem escalas sobre o Atlântico', 'Em junho de 1919, Alcock e Brown foram da Terra Nova à Irlanda em cerca de 16 horas.'],
    [19.65, 'mago', 'os oito filmes de Harry Potter', 'Juntos, eles somam 19 h 39.'],
    [21.6, 'modulo', 'a estada da Apollo 11 na Lua', 'Em julho de 1969, o módulo lunar ficou 21 h 36 na superfície.'],
    [25.084, 'capitolio', 'o discurso mais longo do Senado dos Estados Unidos', 'De 31 de março a 1º de abril de 2025, o senador Cory Booker falou por 25 h 5.'],
    [31.464, 'concorde', 'a volta ao mundo do Concorde', 'Em 1995, o avião supersônico saiu de Nova York e voltou em 31 h 27, com seis paradas.'],
    [33.5, 'eiffel', 'o voo de Lindbergh de Nova York a Paris', 'Em maio de 1927, ele cruzou o Atlântico sozinho e sem escalas em 33 h 30.'],
    [45.317, 'globo', 'a primeira volta ao mundo de um jato sem escalas', 'Em janeiro de 1957, três aviões B-52 fizeram o percurso em 45 h 19, com abastecimento no ar.'],
    [62.434, 'sextante', 'o voo de Gago Coutinho e Sacadura Cabral', 'Em 1922, os dois portugueses foram de Lisboa ao Rio de Janeiro em 62 h 26 de voo.'],
    [70.834, 'orbita', 'a missão de Valentina Tereshkova', 'Em junho de 1963, a primeira mulher no espaço ficou 2 dias e 22 h 50 em missão.'],
    [82.667, 'ancora', 'a travessia mais rápida do Atlântico por um transatlântico', 'Em julho de 1952, o SS United States foi de Nova York à Inglaterra em 3 dias e 10 h 40.'],
    [102.767, 'lua', 'a viagem da Apollo 11 até pousar na Lua', 'Em julho de 1969, foram 102 h 45 do lançamento ao pouso.'],
    [119.12, 'orbita', 'o voo solitário mais longo em órbita da Terra', 'Em junho de 1963, Valeri Bykovsky passou quase 5 dias sozinho na Vostok 5.'],
    [142.92, 'capsula', 'a missão Apollo 13', 'Em abril de 1970, a tripulação voltou à Terra 5 dias e 22 h 54 depois do lançamento, apesar da explosão a bordo.'],
    [195.31, 'foguete', 'a missão Apollo 11, ida e volta', 'Do lançamento à volta foram 195 h 18.'],
    [217.54, 'lua', 'a missão Artemis II', 'Em abril de 2026, quatro astronautas contornaram a Lua e voltaram à Terra em 9 dias e 1 h 32.'],
    [237.29, 'estacao', 'a missão de Marcos Pontes', 'Em 2006, o primeiro brasileiro no espaço ficou 9 dias e 21 h 17 em missão.'],
    [330.6, 'capsula', 'a missão Gemini 7', 'Em dezembro de 1965, Borman e Lovell passaram 13 dias e 18 h 35 em missão.']
  ];
  // [quantas palavras, desenho, nome, explicação]: conta quando os enunciados lidos somam mais do que isso
  const Q = [
    [253, 'nota', 'o Hino Nacional', 'A letra tem cerca de 250 palavras.'],
    [460, 'navio', 'a Carta do Atlântico', 'A declaração de Roosevelt e Churchill, de 1941, tem cerca de 460 palavras.'],
    [540, 'pena', 'a carta-testamento de Getúlio Vargas', 'O texto de agosto de 1954 tem cerca de 540 palavras.'],
    [765, 'tabuas', 'a Declaração dos Direitos do Homem e do Cidadão', 'Os 17 artigos de 1789 têm cerca de 760 palavras.'],
    [1213, 'pergaminho', 'a Declaração de Independência dos Estados Unidos', 'O texto de 1776 tem cerca de 1.200 palavras.'],
    [1274, 'corrente', 'O Navio Negreiro, de Castro Alves', 'O poema tem cerca de 1.270 palavras.'],
    [1900, 'pomba', 'a Declaração Universal dos Direitos Humanos', 'O texto de 1948 tem 30 artigos e cerca de 1.900 palavras.'],
    [2167, 'atomo', 'o Tratado de Não Proliferação de Armas Nucleares', 'O tratado de 1968 tem 11 artigos e cerca de 2.170 palavras.'],
    [2453, 'igreja', 'Missa do Galo, de Machado de Assis', 'O conto tem cerca de 2.450 palavras.'],
    [2628, 'cf', 'o artigo 5º da Constituição', 'Com todos os incisos, são cerca de 2.600 palavras.'],
    [2912, 'cartas', 'A Cartomante, de Machado de Assis', 'O conto tem cerca de 2.900 palavras.'],
    [3300, 'lampiao', 'A Causa Secreta, de Machado de Assis', 'O conto tem cerca de 3.300 palavras.'],
    [3702, 'cruzeiro', 'o Protocolo de Ouro Preto', 'O documento de 1994, que deu personalidade jurídica ao Mercosul, tem cerca de 3.700 palavras.'],
    [3822, 'corrente', 'Pai contra Mãe, de Machado de Assis', 'O conto tem cerca de 3.800 palavras.'],
    [4962, 'mala', 'a Convenção de Viena sobre Relações Diplomáticas', 'A convenção de 1961 tem 53 artigos e cerca de 4.960 palavras.'],
    [5458, 'cruzeiro', 'o Tratado de Assunção', 'O tratado de 1991, que criou o Mercosul, tem cerca de 5.450 palavras com os anexos.'],
    [6771, 'urna', 'o Pacto Internacional sobre Direitos Civis e Políticos', 'O pacto de 1966 tem cerca de 6.770 palavras.'],
    [7630, 'folha', 'o Acordo de Paris', 'O acordo de 2015 tem 29 artigos e cerca de 7.600 palavras.'],
    [7900, 'carta', 'a Carta de Pero Vaz de Caminha', 'A carta de 1500 tem cerca de 7.900 palavras.'],
    [8298, 'balanca', 'o Pacto de São José da Costa Rica', 'A Convenção Americana sobre Direitos Humanos, de 1969, tem cerca de 8.300 palavras.'],
    [8609, 'louros', 'a Carta da ONU', 'A carta de 1945 tem 111 artigos e cerca de 8.600 palavras.'],
    [9648, 'pena', 'a Convenção de Viena sobre o Direito dos Tratados', 'A convenção de 1969 tem cerca de 9.600 palavras com o anexo.'],
    [12000, 'engrenagem', 'o Manifesto Comunista', 'O texto de Marx e Engels, de 1848, tem cerca de 12 mil palavras com os prefácios.'],
    [14500, 'relogio', 'Cinco Minutos, de José de Alencar', 'O romance de 1856 tem cerca de 14 mil palavras.'],
    [16596, 'livro', 'O Alienista, de Machado de Assis', 'A novela tem cerca de 16.600 palavras.'],
    [18250, 'calice', 'Noite na Taverna, de Álvares de Azevedo', 'O livro tem cerca de 18 mil palavras.'],
    [22750, 'casa', 'Casa Velha, de Machado de Assis', 'A novela tem cerca de 22 mil palavras.'],
    [30118, 'balanca', 'o Estatuto de Roma', 'O tratado de 1998, que criou o Tribunal Penal Internacional, tem cerca de 30 mil palavras.'],
    [31055, 'coqueiro', 'Iracema, de José de Alencar', 'O romance, com as notas, tem cerca de 31 mil palavras.'],
    [55378, 'caravela', 'Os Lusíadas, de Camões', 'O poema tem cerca de 55 mil palavras.'],
    [65726, 'livro', 'Dom Casmurro, de Machado de Assis', 'O romance tem cerca de 65.700 palavras.'],
    [81964, 'casas', 'O Cortiço, de Aluísio Azevedo', 'O romance tem cerca de 81 mil palavras.'],
    [111698, 'cf', 'a Constituição inteira', 'Com as emendas e as disposições transitórias, são cerca de 111 mil palavras.'],
    [155830, 'cacto', 'Os Sertões, de Euclides da Cunha', 'O livro tem cerca de 155 mil palavras.']
  ];
  // [quantos dias, desenho, nome, explicação]
  const S = [
    [3, 'bandeira', 'as Três Gloriosas', 'De 27 a 29 de julho de 1830, a revolução em Paris derrubou o rei Carlos X.'],
    [4, 'cadeiras', 'a Conferência de Teerã', 'De 28 de novembro a 1º de dezembro de 1943, Roosevelt, Churchill e Stalin se reuniram pela primeira vez.'],
    [5, 'teatro', 'a Semana de Arte Moderna', 'De 13 a 17 de fevereiro de 1922, no Theatro Municipal de São Paulo.'],
    [6, 'globo', 'a Conferência de Belgrado', 'De 1º a 6 de setembro de 1961, foi a primeira cúpula do Movimento dos Países Não Alinhados.'],
    [7, 'mesa', 'a Conferência de Bandung', 'De 18 a 24 de abril de 1955, reuniu 29 países da Ásia e da África.'],
    [8, 'cadeiras', 'a Conferência de Yalta', 'De 4 a 11 de fevereiro de 1945, Roosevelt, Churchill e Stalin trataram da Europa do pós-guerra.'],
    [9, 'pena', 'a visita de Nixon a Moscou', 'De 22 a 30 de maio de 1972. Ali, Estados Unidos e União Soviética assinaram o SALT I e o Tratado ABM.'],
    [10, 'folha', 'a Rio+10, em Joanesburgo', 'De 26 de agosto a 4 de setembro de 2002, a cúpula retomou a agenda da Rio-92.'],
    [11, 'arco', 'a Conferência de Casablanca', 'De 14 a 24 de janeiro de 1943. No fim, Roosevelt anunciou que os Aliados exigiriam a rendição incondicional do Eixo.'],
    [12, 'rio', 'a Rio-92', 'De 3 a 14 de junho de 1992, a conferência reuniu 108 chefes de Estado e de governo.'],
    [13, 'missil', 'a Crise dos Mísseis', 'De 16 a 28 de outubro de 1962, Estados Unidos e União Soviética chegaram perto de uma guerra nuclear.'],
    [14, 'corrente', 'a Reunião de Chanceleres do Rio de Janeiro', 'De 15 a 28 de janeiro de 1942. No último dia, o Brasil rompeu relações com o Eixo.'],
    [15, 'folha', 'a COP27, no Egito', 'De 6 a 20 de novembro de 2022, a conferência aprovou a criação do fundo de perdas e danos.'],
    [16, 'castelo', 'a Conferência de Chapultepec', 'De 21 de fevereiro a 8 de março de 1945, os países americanos trataram da defesa comum na Cidade do México.'],
    [17, 'cadeiras', 'a Conferência de Potsdam', 'De 17 de julho a 2 de agosto de 1945, Estados Unidos, Reino Unido e União Soviética decidiram a ocupação da Alemanha.'],
    [18, 'taca', 'a primeira Copa do Mundo', 'De 13 a 30 de julho de 1930, no Uruguai, que foi o campeão.'],
    [19, 'escudo', 'a Conferência de Petrópolis', 'De 15 de agosto a 2 de setembro de 1947, no Hotel Quitandinha, onde nasceu o TIAR.'],
    [20, 'taca', 'a Copa do Mundo de 1966', 'De 11 a 30 de julho, na Inglaterra, que foi a campeã.'],
    [21, 'pomba', 'as negociações de Dayton', 'De 1º a 21 de novembro de 1995, elas puseram fim à guerra da Bósnia.'],
    [22, 'banco', 'a Conferência de Bretton Woods', 'De 1º a 22 de julho de 1944, 44 países acertaram a criação do FMI e do Banco Mundial.'],
    [23, 'mesa', 'a Conferência de Buenos Aires', 'De 1º a 23 de dezembro de 1936, os países americanos combinaram consultar uns aos outros em caso de ameaça à paz.'],
    [24, 'pena', 'a Conferência de Montevidéu', 'De 3 a 26 de dezembro de 1933, aprovou a Convenção sobre os Direitos e Deveres dos Estados.'],
    [29, 'bola', 'a Copa do Mundo de 2022', 'De 20 de novembro a 18 de dezembro, no Catar, com o título da Argentina.'],
    [31, 'mapa', 'o Congresso de Berlim', 'De 13 de junho a 13 de julho de 1878, as potências europeias redesenharam os Bálcãs.'],
    [33, 'balanca', 'a Conferência de Roma', 'De 15 de junho a 17 de julho de 1998, aprovou o estatuto do Tribunal Penal Internacional.'],
    [36, 'caravela', 'a travessia de Colombo', 'Ele saiu das Canárias em 6 de setembro de 1492 e chegou à América em 12 de outubro, 36 dias depois.'],
    [38, 'bussola', 'a passagem de Magalhães pelo estreito', 'Em 1520, a frota levou 38 dias para ir do Atlântico ao Pacífico.'],
    [39, 'taca', 'a Copa do Mundo de 2026', 'De 11 de junho a 19 de julho, no Canadá, nos Estados Unidos e no México, com o título da Espanha.'],
    [40, 'mesa', 'a Conferência de Gênova', 'De 10 de abril a 19 de maio de 1922, tratou da reconstrução da Europa, com a presença da Rússia soviética.'],
    [44, 'caravela', 'a viagem de Cabral até o Brasil', 'A frota saiu de Lisboa em 9 de março de 1500 e avistou terra em 22 de abril, 44 dias depois.'],
    [46, 'torre', 'a Conferência Econômica de Londres', 'De 12 de junho a 27 de julho de 1933, 66 países buscaram uma saída para a crise iniciada em 1929.'],
    [48, 'louros', 'a Conferência de Dumbarton Oaks', 'De 21 de agosto a 7 de outubro de 1944, preparou a criação da ONU.'],
    [52, 'navio', 'a viagem do Kasato Maru', 'O navio saiu de Kobe com os primeiros imigrantes japoneses e chegou a Santos em 18 de junho de 1908, 52 dias depois.'],
    [54, 'coroa', 'a viagem da corte portuguesa', 'Dom João saiu de Lisboa em 29 de novembro de 1807 e chegou a Salvador em 22 de janeiro de 1808, 54 dias depois.']
  ];
  const PALAVRAS = 39;   // média de palavras por item do banco
  const lidasPal = function(d){ return nf(Math.round(d.q * PALAVRAS / 10) * 10); };
  const MIN_TEMPO = 60, MIN_QUEST = 10, MIN_SEQ = 3, ITENS_TPS = 240;
  function marca(L, v){ let r = null; L.forEach(function(x){ if(v >= x[0]) r = x; }); return r; }

  /* ---------- os números do aluno ---------- */
  let pedido = null, dono = null;
  function carrega(){
    const u = eu(); if(!u || !window._sb) return Promise.resolve(null);
    if(pedido && dono === u.id) return pedido;
    dono = u.id;
    pedido = window._sb.schema('aluno').rpc('meu_2026').then(function(r){
      if(r.error || !r.data){ pedido = null; if(r.error) console.warn('[meu 2026]', r.error.message); return null; }
      return prepara(r.data);
    }, function(){ pedido = null; return null; });
    return pedido;
  }
  function prepara(j){
    const d = { min: j.minutos || 0, q: j.questoes || 0, ok: j.acertos || 0, dias: j.dias || 0, mapa: j.mapa || '', seq: j.seq || null, inicio: j.inicio, cresceu: j.cresceu, hora: j.hora || [] };
    d.temH = d.min >= MIN_TEMPO; d.temQ = d.q >= MIN_QUEST; d.pode = d.temH || d.temQ;
    d.acerto = d.q ? Math.round(d.ok / d.q * 100) : 0;
    const mh = j.mat_h || [], mq = j.mat_q || [];
    d.porTempo = d.temH && mh.length > 0; d.mats = d.porTempo ? mh : mq;
    d.top = d.mats.length ? d.mats[0][1] : '';
    d.marcaH = d.temH ? marca(H, d.min / 60) : null;
    d.marcaQ = d.temQ ? marca(Q, d.q * PALAVRAS) : null;
    d.n = d.seq && d.seq.n >= MIN_SEQ ? d.seq.n : 0;
    d.marcaS = d.n ? (d.n >= 61 ? [61, 'folhinha', 'novembro e dezembro inteiros', 'De 1º de novembro a 31 de dezembro, você estudou todos os dias.'] : marca(S, d.n)) : null;
    // corrida: soma acumulada por semana (a semana 0 termina em 1º/11, domingo)
    const sem = (d.porTempo ? j.sem_h : j.sem_q) || [], ids = d.mats.slice(0, 4).map(function(m){ return m[0]; });
    const com = {}; sem.forEach(function(x){ if(ids.indexOf(x[1]) >= 0) com[x[0]] = 1; });
    d.corrida = null;
    if(ids.length >= 3 && Object.keys(com).length >= 3){
      const ini = Math.min.apply(null, Object.keys(com).map(Number)), hoje = new Date(), quadros = [];
      const soma = ids.map(function(){ return 0; });
      for(let k = 0; k <= 9; k++){
        sem.forEach(function(x){ const p = ids.indexOf(x[1]); if(x[0] === k && p >= 0) soma[p] += x[2]; });
        const comeca = new Date(2026, 9, 26 + 7 * k), acaba = new Date(Math.min(new Date(2026, 10, 1 + 7 * k), new Date(2026, 11, 31)));
        if(k >= ini && comeca <= hoje) quadros.push(['Até ' + diaMes(acaba), soma.slice()]);
      }
      if(quadros.length >= 3) d.corrida = { nomes: d.mats.slice(0, 4).map(function(m){ return m[1]; }), quadros: quadros };
    }
    return d;
  }

  /* ---------- visual ---------- */
  const SE = "'Cormorant Garamond',Georgia,serif", SA = "'Outfit',system-ui,sans-serif";
  const CSS = [
    '.m26{position:fixed;inset:0;z-index:3100;display:grid;place-items:center;background:#07080a;color:#f4efe6;font:300 16px/1.5 ' + SA + ';opacity:0;transition:opacity .4s}.m26.on{opacity:1}',
    '.m26 *{box-sizing:border-box;min-width:0;font-variant-numeric:lining-nums!important}.m26 [hidden]{display:none!important}.m26 p{margin:0}.m26 button{font:inherit;color:inherit;cursor:pointer}',
    '.m26 :focus-visible{outline:2px solid #f1dcae;outline-offset:2px}.m26 .m26-palco:focus-visible{outline:none}',
    '.m26-palco{position:relative;width:min(430px,100vw);height:min(780px,96dvh);overflow:hidden;border-radius:14px;background:#07080a;-webkit-user-select:none;user-select:none}',
    '@media(max-width:560px){.m26-palco{width:100vw;height:100dvh;border-radius:0}}',
    '.m26-barras{position:absolute;left:14px;right:14px;top:calc(12px + env(safe-area-inset-top));display:flex;gap:4px;z-index:6}.m26-barras i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.25);overflow:hidden}.m26-barras i::after{content:"";display:block;height:100%;width:var(--p,0%);background:#fff}',
    '.m26-topo{position:absolute;left:18px;right:8px;top:calc(20px + env(safe-area-inset-top));display:flex;align-items:center;justify-content:space-between;z-index:6;font-size:.84rem;color:rgba(255,255,255,.8)}.m26-topo>span{display:flex}',
    '.m26-topo button{width:44px;height:44px;display:grid;place-items:center;background:none;border:0;padding:0}.m26-topo svg{width:19px;height:19px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '.m26-t{position:absolute;inset:0;padding:calc(76px + env(safe-area-inset-top)) 28px calc(34px + env(safe-area-inset-bottom));display:flex;flex-direction:column;justify-content:center;visibility:hidden;opacity:0;transition:opacity .45s,visibility 0s .45s}.m26-t.on{visibility:visible;opacity:1;transition:opacity .45s}',
    '.m26-t>*{position:relative}.m26-fundo{position:absolute!important;inset:0}',
    '.m26-anel{position:absolute!important;border-radius:50%;border:2px dashed rgba(255,255,255,.16);animation:m26Gira 40s linear infinite}@keyframes m26Gira{to{transform:rotate(360deg)}}',
    '.m26-k{font-size:.98rem;color:rgba(244,239,230,.76);margin-bottom:10px}',
    '.m26-g{font:500 5.6rem/.9 ' + SE + ';letter-spacing:-.02em}.m26-g.m{font-size:4.3rem}.m26-g small{font-size:2.2rem;opacity:.78;letter-spacing:0}.m26-g+p{margin-top:18px}',
    '.m26-t h3{margin:12px 0 10px;font:500 2.25rem/1.08 ' + SE + ';color:inherit;text-wrap:balance}.m26-t h3.gg{font-size:2.7rem;margin:14px 0 14px}',
    '.m26-t p{color:rgba(244,239,230,.88);font-size:1.04rem;line-height:1.5}',
    '.m26-en{opacity:0;transform:translateY(20px);transition:opacity .6s,transform .8s cubic-bezier(.22,1,.36,1)}.m26-t.on .m26-en{opacity:1;transform:none;transition-delay:calc(var(--n)*.14s)}',
    '.m26-arte{color:#f1dcae;margin:4px 0 2px}.m26-arte svg{display:block;width:176px;height:176px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.m26-arte.p svg{width:112px;height:112px}',
    '.m26-t.on .m26-arte [pathLength]{stroke-dasharray:1.02;animation:m26Traco 1.9s .25s cubic-bezier(.5,.1,.2,1) both}@keyframes m26Traco{from{stroke-dashoffset:1.02}to{stroke-dashoffset:0}}',
    '.m26-acerto{display:flex;align-items:center;gap:16px;margin:12px 0 14px}.m26-acerto svg{width:84px;height:84px;flex:none}.m26-acerto b{font:500 1.9rem/1 ' + SE + '}',
    '.m26-op{display:block;width:100%;min-height:48px;margin-top:10px;padding:11px 18px;border-radius:26px;border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.06);text-align:left;z-index:4;transition:background .2s,color .2s}.m26-op.certo{background:#f1dcae;color:#16110a!important;border-color:#f1dcae}.m26-op.errado{opacity:.5}',
    '.m26-corr{height:262px;margin-top:12px}.m26-corr div{position:absolute;left:0;right:0;height:46px;transition:top .8s cubic-bezier(.22,1,.36,1)}.m26-corr span{display:flex;justify-content:space-between;gap:12px;font-size:.94rem;margin-bottom:5px}.m26-corr span b{font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.m26-corr em{font-style:normal;white-space:nowrap}.m26-corr i{display:block;height:12px;border-radius:6px;background:#f1dcae;transition:width .8s cubic-bezier(.22,1,.36,1)}',
    '.m26-cal{display:grid;grid-template-columns:repeat(11,1fr);gap:5px;margin:18px 0 14px}.m26-cal i{aspect-ratio:1;border-radius:3px;background:rgba(255,255,255,.1)}.m26-cal i.e{background:rgba(241,220,174,.42)}.m26-cal i.s{background:#f1dcae}',
    '.m26-leg{display:flex;gap:18px;font-size:.88rem;color:rgba(244,239,230,.76)}.m26-leg span{display:flex;align-items:center;gap:7px}.m26-leg i{width:12px;height:12px;border-radius:3px;background:#f1dcae}.m26-leg i.e{background:rgba(241,220,174,.42)}',
    '.m26-lado{display:grid;gap:12px;margin:2px 0 18px}.m26-lado span{display:flex;justify-content:space-between;gap:12px;font-size:.94rem;line-height:1.3;margin-bottom:6px}.m26-lado span b{font-weight:400}.m26-lado span em{font-style:normal;white-space:nowrap}',
    '.m26-lado div>div{display:flex;gap:2px;height:16px}.m26-lado i{flex:1;border-radius:2px;background:rgba(241,220,174,.12)}.m26-lado i.v{background:#f1dcae}.m26-lado .f i.v{background:#d9835f}',
    '.m26-t.on .m26-lado i.v{animation:m26Dia .4s calc(.7s + var(--k)*.03s) both}@keyframes m26Dia{from{opacity:.12;transform:scaleY(.4)}to{opacity:1;transform:none}}',
    '.m26-soma{display:grid;grid-template-columns:1fr 1fr;gap:14px 18px;margin:12px 0 18px;padding:18px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.24)}.m26-soma b{display:block;font:500 1.9rem/1.05 ' + SE + '}.m26-soma span{font-size:.88rem;color:rgba(244,239,230,.78)}.m26-soma .l{grid-column:1/-1}.m26-soma .l b{font-size:1.45rem}',
    '.m26 .m26-bt{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:48px;margin-top:10px;padding:10px 18px;border-radius:26px;border:1px solid #f1dcae;background:#f1dcae;color:#16110a;font-weight:500;z-index:4;text-decoration:none}.m26 .m26-bt.v{background:transparent;color:#fff;border-color:rgba(255,255,255,.45)}.m26-bt svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.m26-bt[disabled]{opacity:.55;cursor:default}',
    '.m26-zona{position:absolute;top:calc(70px + env(safe-area-inset-top));bottom:0;z-index:2;background:none;border:0;padding:0;-webkit-touch-callout:none;touch-action:manipulation}.m26-zona.a{left:0;width:30%}.m26-zona.b{right:0;width:70%}',
    '.m26-folha{position:absolute;inset:0;z-index:9;background:#0b0c0f;padding:calc(14px + env(safe-area-inset-top)) 20px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px;overflow-y:auto}.m26-folha header{display:flex;align-items:center;justify-content:space-between}.m26-folha h3{margin:0;font:500 1.6rem/1.1 ' + SE + '}.m26-folha header button{width:44px;height:44px;margin-right:-10px;background:none;border:0;font-size:1.6rem;line-height:1}',
    '.m26-img{flex:1 1 240px;min-height:200px;display:flex;justify-content:center}.m26-img img{height:100%;max-height:52dvh;aspect-ratio:9/16;object-fit:contain;border-radius:10px;border:1px solid rgba(255,255,255,.2);-webkit-user-select:auto;user-select:auto;-webkit-touch-callout:default}',
    '.m26-esc{display:flex;gap:6px}.m26-esc button{flex:1;min-height:44px;border-radius:4px;border:1px solid rgba(255,255,255,.3);background:none;font-size:.88rem;padding:4px}.m26 .m26-esc button[aria-pressed=true]{background:#f1dcae;color:#16110a;border-color:#f1dcae}',
    '.m26-liga{display:flex;align-items:center;gap:10px;min-height:40px;font-size:.94rem;cursor:pointer}.m26-liga input{width:20px;height:20px;accent-color:#c8a97e;color-scheme:dark}.m26-folha .d{font-size:.88rem;color:rgba(255,255,255,.75);text-align:center;min-height:1.5em}',
    '@media(max-height:660px){.m26-arte svg{width:124px;height:124px}.m26-t h3{font-size:1.9rem}.m26-t h3.gg{font-size:2.15rem}.m26-g{font-size:4.4rem}.m26-t p{font-size:.98rem}.m26-corr{height:232px}.m26-cal{grid-template-columns:repeat(13,1fr)}}',
    '@media(prefers-reduced-motion:reduce){.m26 *{animation:none!important;transition:none!important}}',
    /* resoluções (janela e cartão da Rotina), no visual da plataforma */
    '.m26-res .modal{max-width:560px}.m26-res .modal-body>p{margin:0 0 1rem;color:var(--text-dim);font-size:.95rem;line-height:1.6}',
    '.m26-l{display:flex;flex-direction:column;gap:.6rem;margin:0 0 1rem}.m26-l input{width:100%;min-height:44px;padding:.65rem .85rem;background:var(--bg);border:1px solid var(--border-strong);border-radius:3px;color:var(--text);font:300 1rem var(--sans)}.m26-l input:focus{outline:none;border-color:var(--accent)}',
    '.m26-chips{display:flex;flex-wrap:wrap;gap:.45rem;margin-bottom:1.2rem}.m26-chips button{border:1px solid var(--border-strong);background:none;border-radius:20px;min-height:36px;padding:.35rem .8rem;color:var(--text-dim);font:300 .86rem var(--sans);cursor:pointer}.m26-chips button:hover{border-color:var(--accent-border);color:var(--text)}',
    '.m26-res .modal-body>.m26-erro{color:var(--red,#d46a6a);font-size:.9rem;margin:0 0 .8rem}.m26-pe{position:sticky;bottom:0;display:flex;justify-content:flex-end;gap:.6rem;flex-wrap:wrap;padding:.8rem 0 1.2rem;background:var(--bg-card)}.m26-res .modal-body{padding-bottom:0}',
    '.m26-cartao ul{list-style:none;margin:.2rem 0 0;padding:0}.m26-cartao li{border-bottom:1px solid var(--border)}.m26-cartao li:last-child{border-bottom:0}.m26-cartao li>span,.m26-cartao li label{display:flex;align-items:center;gap:.75rem;min-height:44px;padding:.35rem 0;font-size:1rem;color:var(--text);overflow-wrap:anywhere}.m26-cartao li label{cursor:pointer}',
    '.m26-cartao li input{width:20px;height:20px;flex:none;accent-color:var(--accent);color-scheme:dark}html[data-theme="light"] .m26-cartao li input{color-scheme:light}.m26-cartao li.ok span.t{color:var(--text-dim);text-decoration:line-through}.m26-cartao li>span::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--accent);flex:none}',
    '.m26-ed{background:none;border:0;padding:.5rem 0}.m26-cab{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}.m26-cab .perf-chart-title{margin:0}.m26-cartao p{margin:.5rem 0 0;color:var(--text-dim);font-size:.92rem;line-height:1.55}',
    'body.tem-abas .m26-dez{bottom:calc(16px + 62px + env(safe-area-inset-bottom))!important}',
    '.m26-dez{position:fixed;left:50%;bottom:calc(34px + env(safe-area-inset-bottom));z-index:3001;width:min(560px,calc(100vw - 32px));transform:translateX(-50%);display:flex;flex-wrap:wrap;align-items:center;gap:12px 14px;background:var(--bg-card);border:1px solid var(--accent-border);border-radius:4px;padding:16px 18px;box-shadow:0 20px 60px rgba(0,0,0,.45);font-family:var(--sans)}.m26-dez p{flex:1 1 220px;margin:0;font-size:.94rem;color:var(--text-dim)}.m26-dez b{display:block;font:500 1.35rem/1.2 var(--serif);color:var(--text)}'
  ].join('\n');
  function poeCss(){ if($('#m26Css')) return; const st = document.createElement('style'); st.id = 'm26Css'; st.textContent = CSS; document.head.appendChild(st); }

  /* ---------- as telas ---------- */
  const fundo = function(a, b, x){ return '<div class="m26-fundo" style="background:radial-gradient(120% 80% at 20% 0%,' + a + ',' + b + ')"></div>' + (x || ''); };
  const anel = function(w, l, t){ return '<div class="m26-anel" style="width:' + w + 'px;height:' + w + 'px;left:' + l + 'px;top:' + t + 'px"></div>'; };
  const en = function(n, h, cls, tag){ return '<' + (tag || 'div') + ' class="m26-en ' + (cls || '') + '" style="--n:' + n + '">' + h + '</' + (tag || 'div') + '>'; };
  const HORAS = [
    ['sol', 'Você estuda de manhã', 'entre 5 h e meio-dia'], ['sol', 'Você estuda à tarde', 'entre meio-dia e 18 h'],
    ['noite', 'Você estuda à noite', 'entre 18 h e 22 h'], ['noite', 'Você estuda tarde da noite', 'entre 22 h e 5 h']
  ];
  // duas fileiras com um quadradinho por dia: a sequência do aluno e a do fato
  function ladoALado(d){
    const fila = function(nome, n, cls){ return '<div class="' + cls + '"><span><b>' + nome + '</b><em>' + n + ' dias</em></span><div>' + Array.from({ length: d.n }, function(_, k){ return '<i' + (k < n ? ' class="v" style="--k:' + k + '"' : '') + '></i>'; }).join('') + '</div></div>'; };
    return fila('Você', d.n, '') + fila(esc(maiusc(d.marcaS[2].replace(/^(a|as|o|os) /, ''))), d.marcaS[0], 'f');
  }
  const fraseSeq = function(d){ return d.n >= 61 ? 'A sua sequência ocupou' : d.n > d.marcaS[0] ? 'A sua sequência durou mais do que' : 'A sua sequência durou o mesmo que'; };
  function telas(d){
    const L = [], ini = data(d.inicio);
    L.push({ h: fundo('#1d5a40', '#0b2219', anel(520, -160, -120) + anel(300, 190, 480)) + en(0, 'De novembro a dezembro', 'm26-k') + en(1, '2026', 'm26-g') + en(2, 'O seu estudo na Falcon', '', 'h3')
      + en(3, 'O seu primeiro registro foi em ' + diaMes(ini) + '. Estes são os números de lá até ' + (new Date() > new Date(2027, 0, 1) ? '31 de dezembro' : 'hoje') + '.', '', 'p') });
    if(d.temH){
      const inteiro = d.min >= 600;
      L.push({ h: fundo('#7a1f30', '#24070e') + en(0, 'Tempo de estudo', 'm26-k') + en(1, inteiro ? '<span data-c="' + Math.floor(d.min / 60) + '">' + nf(Math.floor(d.min / 60)) + '</span> h' : hm(d.min), 'm26-g' + (inteiro ? '' : ' m')) + en(2, 'de estudo', '', 'h3') + en(3, d.dias === 1 ? 'em um dia.' : 'em ' + d.dias + ' dias diferentes.', '', 'p') });
      L.push({ ms: 9500, h: fundo('#5a2a16', '#1a0a05') + en(0, 'Nesse tempo cabe', 'm26-k') + en(1, arte(d.marcaH[1]), 'm26-arte') + en(2, esc(maiusc(d.marcaH[2])), 'gg', 'h3') + en(3, esc(d.marcaH[3]) + ' Você estudou ' + hm(d.min) + '.', '', 'p') });
    }
    if(d.temQ){
      const p = d.q / ITENS_TPS;
      L.push({ ms: 8500, h: fundo('#1c4472', '#08152a') + en(0, 'Questões', 'm26-k') + en(1, '<span data-c="' + d.q + '">' + nf(d.q) + '</span>', 'm26-g') + en(2, 'questões resolvidas', '', 'h3')
        + en(3, '<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="7"/><circle cx="40" cy="40" r="34" fill="none" stroke="#f1dcae" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + (213.6 * d.acerto / 100) + ' 213.6" transform="rotate(-90 40 40)"/></svg><p><b>' + d.acerto + '%</b><br>de acerto</p>', 'm26-acerto')
        + en(4, 'A prova do TPS de 2026 teve ' + ITENS_TPS + ' itens. Você resolveu ' + (p >= 1 ? (d.q === ITENS_TPS ? 'a mesma quantidade.' : nf(d.q - ITENS_TPS) + ' a mais.') : Math.round(p * 100) + '% dessa quantidade.'), '', 'p') });
      L.push({ ms: 9500, h: fundo('#143a4d', '#06131b') + en(0, 'Só de enunciados, você leu cerca de ' + lidasPal(d) + ' palavras. É mais do que tem', 'm26-k') + en(1, arte(d.marcaQ[1]), 'm26-arte') + en(2, esc(maiusc(d.marcaQ[2])), 'gg', 'h3') + en(3, esc(d.marcaQ[3]), '', 'p') });
    }
    if(d.mats.length >= 2 && d.mats[0][2] > d.mats[1][2]){
      const op = d.mats.slice(0, 3).map(function(m){ return m[1]; }).sort(function(a, b){ return a.localeCompare(b, 'pt-BR'); });
      const quanto = d.porTempo ? hm(d.mats[0][2]) : nf(d.mats[0][2]) + (d.mats[0][2] === 1 ? ' questão' : ' questões');
      L.push({ quiz: d.top, resp: quanto, h: fundo('#5c4613', '#1c1405') + en(0, 'Uma pergunta', 'm26-k') + en(1, d.porTempo ? 'Qual matéria você mais estudou?' : 'De qual matéria você mais resolveu questões?', '', 'h3')
        + en(2, op.map(function(m){ return '<button class="m26-op" type="button" data-op="' + esc(m) + '">' + esc(m) + '</button>'; }).join('')) + en(3, '<span data-r></span>', '', 'p') });
    }
    if(d.corrida) L.push({ corr: 1, ms: 2600 + d.corrida.quadros.length * 1050, h: fundo('#16324f', '#070f1a') + en(0, 'A corrida das matérias', 'm26-k') + en(1, '<span data-sem>' + d.corrida.quadros[0][0] + '</span>', '', 'h3') + en(2, '', 'm26-corr') });
    if(d.temQ && d.cresceu) L.push({ h: fundo('#20523a', '#071a10', anel(360, 150, -90)) + en(0, 'Onde você mais cresceu', 'm26-k') + en(1, esc(d.cresceu.nome), '', 'h3') + en(2, d.cresceu.de + '% <small>para</small> ' + d.cresceu.para + '%', 'm26-g m')
      + en(3, 'de acerto, da primeira para a segunda metade das suas ' + nf(d.cresceu.n) + ' questões de ' + esc(d.cresceu.nome) + '.', '', 'p') });
    if(d.n){
      const a = data(d.seq.de), b = data(d.seq.ate);
      L.push({ cal: 1, h: fundo('#4a2a12', '#170c04') + en(0, 'Maior sequência', 'm26-k') + en(1, d.n + ' dias', 'm26-g m') + en(2, 'seguidos de estudo', '', 'h3') + en(3, '', 'm26-cal') + en(4, '<span><i></i>de ' + (a.getMonth() === b.getMonth() ? (a.getDate() === 1 ? '1º' : a.getDate()) : diaMes(a)) + ' a ' + diaMes(b) + '</span><span><i class="e"></i>outros dias</span>', 'm26-leg') });
      L.push({ ms: 11500, h: fundo('#63301a', '#1d0b04', anel(460, 120, -170)) + en(0, fraseSeq(d), 'm26-k') + en(1, arte(d.marcaS[1]), 'm26-arte') + en(2, esc(maiusc(d.marcaS[2])), 'gg', 'h3') + (d.n >= 61 ? '' : en(3, ladoALado(d), 'm26-lado')) + en(4, esc(d.marcaS[3]), '', 'p') });
    }
    const hs = d.hora.slice(), tot = hs.reduce(function(x, y){ return x + y; }, 0), mx = Math.max.apply(null, hs.concat(0));
    if(tot >= 20 && hs.filter(function(x){ return x === mx; }).length === 1){
      const h = HORAS[hs.indexOf(mx)];
      L.push({ h: fundo('#24204f', '#09081a') + en(0, 'Horário preferido', 'm26-k') + en(1, arte(h[0]), 'm26-arte p') + en(2, h[1], '', 'h3') + en(3, Math.round(mx / tot * 100) + '% das suas questões foram resolvidas ' + h[2] + '.', '', 'p') });
    }
    const it = [];
    if(d.temH) it.push([hm(d.min), 'de estudo']);
    if(d.temQ){ it.push([nf(d.q), 'questões']); it.push([d.acerto + '%', 'de acerto']); }
    if(d.n) it.push([d.n + ' dias', 'seguidos']); else it.push([d.dias + (d.dias === 1 ? ' dia' : ' dias'), 'com estudo']);
    if(!d.temQ && d.n) it.push([d.dias + ' dias', 'com estudo']);
    L.push({ fim: 1, h: fundo('#1d5a40', '#08160f', anel(420, 160, -150)) + en(0, 'De novembro a dezembro', 'm26-k') + en(1, 'O seu 2026', '', 'h3')
      + en(2, it.map(function(x){ return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + (d.top ? '<div class="l"><b>' + esc(d.top) + '</b><span>' + (d.porTempo ? 'a matéria mais estudada' : 'a matéria com mais questões') + '</span></div>' : ''), 'm26-soma')
      + en(3, '<button class="m26-bt" type="button" data-a="share"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/></svg>Compartilhar</button><button class="m26-bt v" type="button" data-a="res">Escrever minhas resoluções</button>') });
    return L;
  }

  /* ---------- a apresentação ---------- */
  function mostra(d){
    poeCss(); $$('.m26').forEach(function(x){ x.remove(); });
    const L = telas(d), w = document.createElement('div'), antes = document.activeElement, rolagem = document.body.style.overflow;
    w.className = 'm26'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'O meu 2026');
    w.innerHTML = '<div class="m26-palco" tabindex="-1"><div class="m26-barras">' + L.map(function(){ return '<i></i>'; }).join('') + '</div>'
      + '<div class="m26-topo">Falcon · 2026<span><button type="button" data-a="pausa"></button><button type="button" data-a="x" aria-label="Fechar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></span></div>'
      + L.map(function(x){ return '<section class="m26-t">' + x.h + '</section>'; }).join('')
      + '<button class="m26-zona a" type="button" data-v="-1" aria-label="Tela anterior"></button><button class="m26-zona b" type="button" data-v="1" aria-label="Próxima tela"></button></div>';
    document.body.appendChild(w); document.body.style.overflow = 'hidden';
    const palco = $('.m26-palco', w), T = $$('.m26-t', w), B = $$('.m26-barras i', w);
    let i = -1, tempo = 0, toca = !parado(), segura = false, resposta = null, relogios = [], t0 = performance.now();
    requestAnimationFrame(function(){ w.classList.add('on'); palco.focus({ preventScroll: true }); });
    function icone(){ const b = $('[data-a="pausa"]', w); b.setAttribute('aria-label', toca ? 'Pausar' : 'Continuar'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (toca ? 'M9 6v12M15 6v12' : 'M8 5l11 7-11 7z') + '"/></svg>'; }
    function depois(ms, f){ relogios.push(setTimeout(f, ms)); }
    function vai(n){
      if(n < 0 || n >= L.length) return; relogios.forEach(clearTimeout); relogios = []; i = n; tempo = 0; icone();
      T.forEach(function(x, k){ x.classList.toggle('on', k === i); }); B.forEach(function(b, k){ b.style.setProperty('--p', k < i ? '100%' : '0%'); });
      const s = T[i], x = L[i];
      $$('[data-c]', s).forEach(function(el){ const alvo = Number(el.getAttribute('data-c')), z = performance.now(); if(parado()) return;
        (function q(){ const p = Math.min(1, (performance.now() - z) / 1200); el.textContent = nf(alvo * (1 - Math.pow(1 - p, 3))); if(p < 1 && el.isConnected) requestAnimationFrame(q); })(); });
      if(x.corr) corre(s);
      if(x.cal){ const de = Math.round((data(d.seq.de) - data('2026-11-01')) / 864e5); $('.m26-cal', s).innerHTML = d.mapa.split('').map(function(c, k){ return '<i class="' + (k >= de && k < de + d.n ? 's' : c === '1' ? 'e' : '') + '"></i>'; }).join(''); }
    }
    function corre(s){
      const c = $('.m26-corr', s), K = d.corrida;
      c.innerHTML = K.nomes.map(function(m){ return '<div><span><b>' + esc(m) + '</b><em></em></span><i style="width:0"></i></div>'; }).join('');
      const R = Array.from(c.children); R.forEach(function(r, k){ r.style.top = k * 62 + 'px'; });
      const pinta = function(q){ $('[data-sem]', s).textContent = q[0];
        const o = q[1].map(function(v, k){ return [v, k]; }).sort(function(a, b){ return b[0] - a[0] || a[1] - b[1]; });
        o.forEach(function(x, pos){ const r = R[x[1]]; r.style.top = pos * 62 + 'px'; $('i', r).style.width = (o[0][0] ? x[0] / o[0][0] * 100 : 0) + '%'; $('em', r).textContent = d.porTempo ? (x[0] ? hm(x[0]) : '') : (x[0] ? nf(x[0]) + (x[0] === 1 ? ' questão' : ' questões') : ''); }); };
      if(parado()){ pinta(K.quadros[K.quadros.length - 1]); return; }
      K.quadros.forEach(function(q, k){ depois(150 + k * 1050, function(){ pinta(q); }); });
    }
    function passo(z){
      if(!w.isConnected) return; const dt = z - t0; t0 = z; const x = L[i];
      if(x && toca && !segura && !document.hidden && !(x.quiz && !resposta) && !x.fim && !$('.m26-folha', w)){
        const ms = x.ms || 7000; tempo += Math.min(dt, 100); B[i].style.setProperty('--p', Math.min(100, tempo / ms * 100) + '%'); if(tempo >= ms) vai(i + 1);
      }
      requestAnimationFrame(passo);
    }
    function fecha(){ relogios.forEach(clearTimeout); document.removeEventListener('keydown', tecla, true); document.body.style.overflow = rolagem; w.classList.remove('on'); setTimeout(function(){ w.remove(); }, 400); if(antes && antes.isConnected && antes.focus) antes.focus({ preventScroll: true }); }
    function tecla(ev){
      if(ev.key === 'Escape'){ ev.preventDefault(); ev.stopPropagation(); const f = $('.m26-folha', w); if(f) f.remove(); else fecha(); return; }
      if(ev.key === 'Tab'){ const F = $$('button, input', $('.m26-folha', w) || w).filter(function(b){ return !b.disabled && b.offsetParent && getComputedStyle(b).visibility !== 'hidden'; }); if(!F.length) return; const p = F.indexOf(document.activeElement); ev.preventDefault(); F[(p + (ev.shiftKey ? -1 : 1) + F.length) % F.length].focus(); return; }
      if($('.m26-folha', w)) return;
      if(ev.key === 'ArrowRight'){ toca = false; vai(i + 1); icone(); } else if(ev.key === 'ArrowLeft'){ toca = false; vai(i - 1); icone(); }
    }
    document.addEventListener('keydown', tecla, true);
    // segurar o dedo pausa, como nos stories; soltar continua sem trocar de tela
    let desde = 0;
    palco.addEventListener('pointerdown', function(ev){ if(ev.target.closest('.m26-zona')){ segura = true; desde = performance.now(); } });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function(n){ palco.addEventListener(n, function(){ segura = false; }); });
    palco.addEventListener('contextmenu', function(ev){ if(ev.target.closest('.m26-zona')) ev.preventDefault(); });
    palco.addEventListener('click', function(ev){
      const b = ev.target.closest('button'); if(!b || $('.m26-folha', w)) return;
      if(b.dataset.v){ if(ev.detail && performance.now() - desde > 450) return; vai(i + Number(b.dataset.v)); return; }
      if(b.dataset.op){ if(resposta) return; resposta = b.dataset.op; const x = L[i];
        $$('[data-op]', T[i]).forEach(function(o){ o.classList.add(o.dataset.op === x.quiz ? 'certo' : 'errado'); });
        $('[data-r]', T[i]).textContent = (resposta === x.quiz ? 'Certo: ' : 'Foi ') + x.quiz + ', com ' + x.resp + '.'; tempo = Math.max(tempo, 7000 - 3200); return; }
      const a = b.dataset.a;
      if(a === 'x') fecha(); else if(a === 'pausa'){ toca = !toca; icone(); } else if(a === 'share') folha(w, d); else if(a === 'res'){ fecha(); resolucoes(); }
    });
    vai(0); requestAnimationFrame(function(z){ t0 = z; passo(z); });
  }

  /* ---------- compartilhar: imagem 1080 x 1920 ---------- */
  const CORES = { resumo: ['#1d5a40', '#08160f'], tempo: ['#5a2a16', '#1a0a05'], questoes: ['#1c4472', '#08152a'], seq: ['#63301a', '#1d0b04'] };
  const NOMES = { resumo: 'Resumo', tempo: 'Tempo', questoes: 'Questões', seq: 'Sequência' };
  function svgImg(d, w, cor){ return new Promise(function(ok){ const im = new Image(); im.onload = function(){ ok(im); }; im.onerror = function(){ ok(null); };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + w + '" viewBox="0 0 120 120" fill="none" stroke="' + cor + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + D[d] + '</svg>'); }); }
  function quebra(x, t, larg){ const o = []; let l = ''; t.split(' ').forEach(function(p){ const n = l ? l + ' ' + p : p; if(l && x.measureText(n).width > larg){ o.push(l); l = p; } else l = n; }); o.push(l); return o; }
  async function imagem(d, tipo, op){
    if(document.fonts && document.fonts.load) await Promise.all(["500 80px 'Cormorant Garamond'", '300 40px Outfit', '500 40px Outfit'].map(function(f){ return document.fonts.load(f).catch(function(){}); }));
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d'), K = CORES[tipo];
    const g = x.createRadialGradient(220, 0, 0, 220, 0, 1950); g.addColorStop(0, K[0]); g.addColorStop(1, K[1]); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
    x.strokeStyle = 'rgba(255,255,255,.13)'; x.lineWidth = 4; x.setLineDash([14, 14]); [[960, 240, 420], [90, 1660, 330]].forEach(function(p){ x.beginPath(); x.arc(p[0], p[1], p[2], 0, 7); x.stroke(); }); x.setLineDash([]);
    const CL = '#f4efe6', DM = 'rgba(244,239,230,.84)', OU = '#f1dcae';
    // escreve e devolve a altura da última linha
    const T = function(t, y, f, cor, alt){ x.font = f; x.fillStyle = cor; x.textBaseline = 'alphabetic'; const L = quebra(x, t, 888); L.forEach(function(l, k){ x.fillText(l, 96, y + k * (alt || 0)); }); return y + (L.length - 1) * (alt || 0); };
    const nome = op.nome ? primeiroNome() : '';
    T(nome ? 'O 2026 de ' + nome : 'O meu 2026', 330, '500 84px ' + SE, OU); T('na Falcon, de novembro a dezembro', 392, '300 38px ' + SA, DM);
    if(tipo === 'resumo'){
      const it = []; if(d.temH) it.push([hm(d.min), 'de estudo']);
      if(d.temQ){ it.push([nf(d.q), 'questões resolvidas']); if(op.acerto) it.push([d.acerto + '%', 'de acerto']); }
      if(d.n) it.push([d.n + ' dias', 'seguidos de estudo']); if(it.length < 3) it.push([d.dias + (d.dias === 1 ? ' dia' : ' dias'), 'com estudo']);
      let y = 640; const alt = it.length > 3 ? 250 : 300; it.forEach(function(p){ T(p[0], y, '500 170px ' + SE, CL); T(p[1], y + 96, '300 42px ' + SA, DM); y += alt; });
    } else {
      const m = tipo === 'tempo' ? d.marcaH : tipo === 'questoes' ? d.marcaQ : d.marcaS;
      const n = tipo === 'tempo' ? hm(d.min) : tipo === 'questoes' ? nf(d.q) : d.n + ' dias', l = tipo === 'tempo' ? 'de estudo' : tipo === 'questoes' ? 'questões resolvidas' + (op.acerto ? ', ' + d.acerto + '% de acerto' : '') : 'seguidos de estudo';
      const lado = tipo === 'seq' && d.n < 61;   // duas fileiras, dia por dia, como na tela
      T(n, 600, '500 210px ' + SE, CL); T(l, 712, '300 48px ' + SA, DM);
      const tam = lado ? 310 : 380, im = await svgImg(m[1], tam + 20, OU); if(im) x.drawImage(im, 82, 760, tam, tam);
      const k = T(tipo === 'tempo' ? 'Nesse tempo cabe' : tipo === 'questoes' ? 'Cerca de ' + lidasPal(d) + ' palavras lidas, mais do que' : fraseSeq(d), 760 + tam + 70, '300 44px ' + SA, DM, 56);
      let h = T(maiusc(m[2]), k + 88, '500 78px ' + SE, CL, 80);
      if(lado){ [[d.n, OU], [m[0], '#d9835f']].forEach(function(f, r){ const larg = (888 - (d.n - 1) * 5) / d.n; for(let q = 0; q < d.n; q++){ x.fillStyle = q < f[0] ? f[1] : 'rgba(241,220,174,.13)'; x.fillRect(96 + q * (larg + 5), h + 46 + r * 50, larg, 36); } }); h += 132; }
      if(h < 1540) T(m[3], h + 66, '300 34px ' + SA, DM, 46);
    }
    T('Falcon · Ubique CACD', 1690, '500 40px ' + SA, OU); T('falcon.grupoubique.com.br', 1744, '300 36px ' + SA, DM);
    return new Promise(function(ok){ c.toBlob(ok, 'image/png'); });
  }
  function primeiroNome(){ const u = eu() || {}; return String(u.nickname || u.name || '').trim().split(/\s+/)[0] || ''; }
  function folha(w, d){
    const op = { acerto: false, nome: false }, tipos = ['resumo']; if(d.temH) tipos.push('tempo'); if(d.temQ) tipos.push('questoes'); if(d.n) tipos.push('seq');
    let tipo = 'resumo', url = '', arquivo = null, vez = 0;
    const toque = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), f = document.createElement('div'); f.className = 'm26-folha';
    f.innerHTML = '<header><h3>Compartilhar</h3><button type="button" data-f="x" aria-label="Fechar">×</button></header>'
      + '<div class="m26-esc">' + tipos.map(function(t){ return '<button type="button" data-t="' + t + '" aria-pressed="' + (t === tipo) + '">' + NOMES[t] + '</button>'; }).join('') + '</div><div class="m26-img"><img alt=""></div><div>'
      + (d.temQ ? '<label class="m26-liga"><input type="checkbox" data-op2="acerto">Mostrar o meu acerto</label>' : '') + (primeiroNome() ? '<label class="m26-liga"><input type="checkbox" data-op2="nome">Mostrar o meu nome</label>' : '')
      + '</div><button class="m26-bt" type="button" data-f="envia" style="margin:0" disabled></button><p class="d"></p>';
    $('.m26-palco', w).appendChild(f);
    const img = $('img', f), bt = $('[data-f="envia"]', f), dica = $('.d', f);
    const podeEnviar = function(){ try{ return toque && !!arquivo && !!navigator.canShare && navigator.canShare({ files: [arquivo] }); }catch(_){ return false; } };
    async function pinta(){
      const minha = ++vez; bt.disabled = true;
      const blob = await imagem(d, tipo, op); if(minha !== vez || !f.isConnected || !blob) return;
      arquivo = new File([blob], 'meu-2026-falcon-' + tipo + '.png', { type: 'image/png' });
      if(url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); img.src = url; img.alt = 'Imagem para compartilhar: ' + NOMES[tipo].toLowerCase();
      const env = podeEnviar(); bt.textContent = env ? 'Instagram, WhatsApp e outros' : 'Baixar a imagem'; bt.disabled = false;
      dica.textContent = env ? 'No Instagram, escolha Stories. No WhatsApp, escolha Meu status.' : toque ? 'Se preferir, segure a imagem para salvar no aparelho.' : 'Abra a Falcon no celular para mandar direto ao Instagram ou ao WhatsApp.';
    }
    function baixa(){ const a = document.createElement('a'); a.href = url; a.download = arquivo.name; document.body.appendChild(a); a.click(); a.remove(); dica.textContent = 'Imagem baixada.'; }
    f.addEventListener('click', function(ev){
      const b = ev.target.closest('button'); if(!b) return;
      if(b.dataset.t){ tipo = b.dataset.t; $$('[data-t]', f).forEach(function(o){ o.setAttribute('aria-pressed', String(o === b)); }); pinta(); }
      else if(b.dataset.f === 'x'){ if(url) URL.revokeObjectURL(url); f.remove(); }
      else if(b.dataset.f === 'envia' && arquivo){
        if(!podeEnviar()){ baixa(); return; }
        navigator.share({ files: [arquivo] }).catch(function(e){ if(e && e.name !== 'AbortError') baixa(); });
      }
    });
    f.addEventListener('change', function(ev){ const k = ev.target.getAttribute('data-op2'); if(!k) return; op[k] = ev.target.checked; pinta(); });
    pinta(); $('[data-f="x"]', f).focus({ preventScroll: true });
  }

  /* ---------- resoluções ---------- */
  const ANO = 2027, SUGESTOES = ['Resolver 1.000 questões', 'Fechar o edital de Economia', 'Revisar os flashcards todo dia', 'Fazer um simulado por mês', 'Ler a News toda segunda', 'Dormir antes da meia-noite'];
  const tab = function(){ return window._sb.schema('aluno').from('resolucoes'); };
  let lidas = null;   // { quem, v }: a aba Rotina se repinta sem o cartão piscar
  const naMemoria = function(){ const u = eu(); return lidas && u && lidas.quem === u.id ? lidas.v : undefined; };
  // null = ainda não escreveu; undefined = não deu para ler
  async function leMetas(){
    const u = eu(); if(!u || !window._sb) return undefined;
    const m = naMemoria(); if(m !== undefined) return m;
    const r = await tab().select('metas, cumpridas').eq('user_id', u.id).eq('ano', ANO).maybeSingle();
    if(r.error){ console.warn('[resoluções]', r.error.message); return undefined; }
    lidas = { quem: u.id, v: r.data || null }; return lidas.v;
  }
  async function guardaMetas(metas, cumpridas){
    const u = eu(); if(!u) return 'sem conta';
    const r = metas.length ? await tab().upsert({ user_id: u.id, ano: ANO, metas: metas, cumpridas: cumpridas, atualizada_em: new Date().toISOString() }, { onConflict: 'user_id,ano' }) : await tab().delete().eq('user_id', u.id).eq('ano', ANO);
    if(r.error) return r.error.message;
    lidas = { quem: u.id, v: metas.length ? { metas: metas, cumpridas: cumpridas } : null };
    window.dispatchEvent(new CustomEvent('m26:metas')); return '';
  }
  async function resolucoes(){
    poeCss(); $$('#m26Res').forEach(function(x){ x.remove(); });
    const atual = await leMetas(); if(atual === undefined){ aviso('Não consegui abrir as suas resoluções agora. Tente de novo.', 'error'); return; }
    const m = document.createElement('div'), antes = document.activeElement; m.className = 'modal-backdrop active m26-res'; m.id = 'm26Res'; m.style.zIndex = '3050';
    const lista = atual ? atual.metas : [];
    m.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="m26ResT"><header class="modal-header"><div><span class="s-label">Ano Novo</span><h2 id="m26ResT">Suas resoluções para ' + ANO + '</h2></div><button class="modal-close" type="button" data-r="x" aria-label="Fechar">×</button></header><div class="modal-body">'
      + '<p>Escreva até três metas. Elas ficam em Desempenho, na aba Rotina, e só você vê. Em dezembro, você marca o que cumpriu.</p>'
      + '<div class="m26-l">' + [0, 1, 2].map(function(k){ return '<input type="text" maxlength="90" placeholder="Meta ' + (k + 1) + '" aria-label="Meta ' + (k + 1) + '" value="' + esc(lista[k]) + '">'; }).join('') + '</div>'
      + '<div class="m26-chips">' + SUGESTOES.map(function(s){ return '<button type="button" data-s>' + s + '</button>'; }).join('') + '</div><p class="m26-erro" role="alert" hidden></p>'
      + '<div class="m26-pe"><button class="btn-ghost" type="button" data-r="x">' + (atual ? 'Cancelar' : 'Agora não') + '</button><button class="btn-primary" type="button" data-r="ok">Guardar metas</button></div></div></div>';
    document.body.appendChild(m); const campos = $$('.m26-l input', m), erro = $('.m26-erro', m); if(!matchMedia('(pointer: coarse)').matches) campos[0].focus();
    function fecha(){ document.removeEventListener('keydown', tecla, true); m.remove(); if(antes && antes.isConnected && antes.focus) antes.focus({ preventScroll: true }); }
    function tecla(ev){ if(ev.key === 'Escape'){ ev.stopPropagation(); fecha(); } }
    document.addEventListener('keydown', tecla, true);
    let sujo = false; m.addEventListener('input', function(){ sujo = true; erro.hidden = true; });
    m.addEventListener('click', async function(ev){
      if(ev.target === m){ if(!sujo) fecha(); return; }   // com algo escrito, só fecha pelo botão
      const s = ev.target.closest('[data-s]'); if(s){ const v = campos.find(function(c){ return !c.value.trim(); }); if(v){ v.value = s.textContent; sujo = true; erro.hidden = true; } return; }
      const b = ev.target.closest('[data-r]'); if(!b) return; if(b.dataset.r === 'x'){ fecha(); return; }
      const metas = campos.map(function(c){ return c.value.trim().replace(/\s+/g, ' '); }).filter(Boolean);
      if(!metas.length && !atual){ erro.textContent = 'Escreva pelo menos uma meta.'; erro.hidden = false; campos[0].focus(); return; }
      b.disabled = true;
      const feitas = metas.map(function(t){ const k = lista.indexOf(t); return k >= 0 && !!(atual.cumpridas || [])[k]; });
      const e = await guardaMetas(metas, feitas.some(Boolean) ? feitas : []); b.disabled = false;
      if(e){ console.warn('[resoluções]', e); erro.textContent = 'Não consegui guardar agora. Confira a internet e tente de novo.'; erro.hidden = false; return; }
      fecha(); aviso(metas.length ? 'Metas guardadas em Desempenho, na aba Rotina.' : 'Metas apagadas.');
    });
  }
  // o cartão da aba Rotina: em janeiro convida quem ainda não escreveu; depois, só para quem tem metas; de dezembro em diante, com caixas para marcar
  function marcar(){ const a = new Date(); return a >= new Date(ANO, 11, 1); }
  let irAoCartao = false;
  async function cartaoRotina(el){
    if(!el) return; poeCss(); const m = naMemoria();
    const r = m !== undefined ? m : await leMetas(), a = new Date(); if(!el.isConnected) return;
    const convida = a.getFullYear() === ANO && a.getMonth() === 0 || /[?&]fimdeano=/.test(location.search);
    if(r === undefined || (!r && !convida)){ el.hidden = true; el.innerHTML = ''; return; }
    const M = !!r && marcar();
    if(irAoCartao){ irAoCartao = false; requestAnimationFrame(function(){ el.scrollIntoView({ behavior: parado() ? 'auto' : 'smooth', block: 'center' }); }); }
    el.className = 'perf-chart-card m26-cartao'; el.hidden = false;
    el.innerHTML = '<div class="m26-cab"><div class="perf-chart-title">Resoluções para ' + ANO + '</div>' + (r ? '<button type="button" class="rt-link m26-ed" data-m26-ed>Editar</button>' : '<button type="button" class="rt-btn" data-m26-ed>Escrever</button>') + '</div>'
      + (r ? (M ? '<p>Marque o que você cumpriu.</p>' : '') + '<ul>' + r.metas.map(function(t, k){ const f = !!(r.cumpridas || [])[k]; return M ? '<li class="' + (f ? 'ok' : '') + '"><label><input type="checkbox" data-k="' + k + '"' + (f ? ' checked' : '') + '><span class="t">' + esc(t) + '</span></label></li>' : '<li><span>' + esc(t) + '</span></li>'; }).join('') + '</ul>'
        : '<p>Escreva até três metas para o ano. Só você vê, e em dezembro você marca o que cumpriu.</p>');
    $('[data-m26-ed]', el).onclick = function(){ resolucoes(); };
    el.onchange = async function(ev){ const c = ev.target.closest('[data-k]'); if(!c) return; const L = r.metas.map(function(_, k){ return $('[data-k="' + k + '"]', el).checked; }); c.disabled = true;
      const e = await guardaMetas(r.metas, L); if(e){ c.checked = !c.checked; c.disabled = false; aviso('Não consegui guardar agora. Tente de novo.', 'error'); } };
    if(!el._m26){ el._m26 = true; const f = function(){ if(!el.isConnected){ window.removeEventListener('m26:metas', f); return; } cartaoRotina(el); }; window.addEventListener('m26:metas', f); }
  }
  // dezembro de 2027: um aviso só, para quem escreveu metas em janeiro
  async function avisoDezembro(){
    const u = eu(), chave = 'm26_dez_' + ANO + '_' + (u && u.id); try{ if(!u || localStorage.getItem(chave)) return; }catch(_){ return; }
    const r = await leMetas(); if(!r) return; try{ localStorage.setItem(chave, '1'); }catch(_){ }
    poeCss(); const d = document.createElement('div'); d.className = 'm26-dez';
    d.innerHTML = '<p><b>As suas resoluções de ' + ANO + '</b>Em janeiro você escreveu ' + (r.metas.length === 1 ? 'uma meta' : r.metas.length + ' metas') + '. Marque o que cumpriu.</p><button type="button" class="btn-ghost">Agora não</button><button type="button" class="btn-primary">Abrir</button>';
    document.body.appendChild(d); const b = $$('button', d); b[0].onclick = function(){ d.remove(); }; b[1].onclick = function(){ d.remove(); irAoCartao = true; location.hash = '#/performance?aba=rotina'; };
  }

  async function abre(){
    const d = await carrega();
    if(!d){ aviso('Não consegui carregar os seus números agora. Tente de novo.', 'error'); return; }
    if(d.pode) mostra(d); else resolucoes();
  }
  window.Meu2026 = { carrega: carrega, temMetas: async function(){ return !!(await leMetas()); }, abre: abre, resolucoes: resolucoes, cartaoRotina: cartaoRotina, avisoDezembro: avisoDezembro, _mostra: mostra, _prepara: prepara, _imagem: imagem };
})();
