// O Limpo: folha branca, que gasta pouca tinta. Duas capas: a foto colada com fita ou a foto na página inteira.
const V = new URL(import.meta.url).search, { IMG, esc, marcaFalcon, colada, FITACSS, endereco } = await import('./base.js' + V);
const indice = u => '<ul class="tx-ind" data-lista="' + (u.lic.length > 150 ? 22 : 19) + '"' + (u.secoes.length > 6 ? ' data-muitas' : '') + '>' + u.secoes.map(s => '<li><b>' + (s.num || '·') + '</b><span>' + esc(s.nome) + '</span></li>').join('') + '</ul>';
// os escurecidos da foto são imagens: degradê com transparência o Safari imprime como tinta cheia
const CSS = FITACSS + `
.capa-s .ft-foto{margin:0 auto}.capa-s h1{font-size:30pt}.capa-s .lc-foto{margin:11mm 0 15mm}.capa-s .tx-ind{margin-top:auto}
.ci{padding:0;display:block;overflow:hidden;color:#fff;background:#2b241a}.ci-f{position:absolute;inset:0;background-size:cover;background-position:62% 50%}.ci-v{position:absolute;left:0;right:0;top:0;height:40%;background:url(${IMG}v-topo.png) 0 0/100% 100% no-repeat}
.ci-b{z-index:1}.ci-b::before{content:'';position:absolute;z-index:-1;left:-20mm;right:-20mm;top:-52mm;bottom:-14mm;background:url(${IMG}v-pe.png) 0 0/100% 100% no-repeat}
.ci .tx-marca{position:absolute;left:0;right:0;top:15mm;justify-content:center;color:#f3e7d3}.ci .tx-marca svg{fill:#f3e7d3}.ci-b{position:absolute;left:20mm;right:20mm;bottom:14mm}.ci .tx-eb{color:#e2bd90}.ci h1{color:#fff;font-weight:500;font-size:34pt}.ci .sub{color:rgba(255,255,255,.82)}
.ci .tx-ind{margin:9mm 0 0;border-top:1px solid #c39364;display:grid;grid-template-columns:1fr 1fr;column-gap:10mm}.ci .tx-ind li{border-bottom:1px solid rgba(255,255,255,.2);color:rgba(255,255,255,.94);align-items:baseline}.ci .tx-ind b{color:#e2bd90;flex:none}.ci .tx-lic{color:rgba(255,255,255,.6);margin-top:6mm}`;
export default function(u, op){
  const inteira = op.capa === 'inteira' && u.capa, sub = [u.materia, u.modulo, u.com && 'com ' + u.com].filter(Boolean).map(esc).join(' · '), foto = endereco(u.capa);
  const cabeca = '<p class="tx-eb">Texto para estudo · Unidade ' + u.num + '</p><h1 data-max="' + (inteira ? 62 : 40) + '" data-teto>' + esc(u.titulo) + '</h1><div class="sub" data-teto>' + sub + '</div>';
  return { css: CSS, capa: () => inteira
    ? '<section class="tx-capa ci"><div class="ci-f" style="background-image:' + foto + '"></div><div class="ci-v"></div>' + marcaFalcon() + '<div class="ci-b">' + cabeca + indice(u) + '<div class="tx-lic">' + esc(u.lic) + '</div></div></section>'
    : '<section class="tx-capa capa-s">' + marcaFalcon() + (u.capa ? '<div class="lc-foto">' + colada(foto.slice(4, -1), (+u.num || 1) + String(u.id).length, 156, u.secoes.length > 6 ? 78 : 96) + '</div>' : '<div style="height:60mm"></div>') + cabeca + indice(u) + '<div class="tx-lic">' + esc(u.lic) + '</div></section>' }; }
