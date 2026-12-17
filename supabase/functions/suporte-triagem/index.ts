// ════════════════════════════════════════════════════════════════════════
// Edge Function: suporte-triagem  (Suporte com recepcionista de IA · SQL 252)
// Lê a primeira mensagem de uma conversa nova do Suporte (destino 'equipe'),
// pede ao Claude Haiku 5.5 a área, um resumo de uma linha e a urgência, grava
// na conversa e avisa quem responde aquela área: sino (aluno.notifications, que
// já manda o push) e e-mail (Resend). Não responde o aluno.
//
// Quem chama: o gatilho aluno.support_messages_triagem (com o login do aluno)
// e o painel (botão "Classificar com a IA", com o login do admin).
//
// Dúvida de USO da plataforma (área 'plataforma'): a função também responde o
// aluno pelo manual (conteudo.platform_config.help_guide), com o prompt
// 'suporte-resposta-ia', como "Assistente da Falcon (IA)" (source 'ia'). O
// aluno marca "Resolveu" (fecha) ou "Não resolveu" (aluno.suporte_ia_retorno
// avisa quem responde a área). Se o manual não cobre, não responde e avisa a
// equipe como nas outras áreas.
// O prompt mora em ia.prompts (slug 'suporte-triagem'): editável no painel,
// em Inteligência Artificial → Prompts. As áreas e os responsáveis, em
// aluno.suporte_areas (painel, Dúvidas → Quem responde).
// Segredos: ANTHROPIC_API_KEY; RESEND_API_KEY e RESEND_FROM (opcionais).
// Exige login (verify_jwt ligado).
// v1.0 · 17/12/2026
// ════════════════════════════════════════════════════════════════════════
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const VERSAO = "suporte-triagem v1.4";
const MODELO_PADRAO = "claude-haiku-5-5";
const ACAO = "suporte_triagem";
const SITE = "https://falcon.grupoubique.com.br";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };

function json(obj: unknown, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
function esc(s: unknown): string {
  return String(s ?? "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c] || c));
}
// tira do texto o que não precisa ir para a IA nem para o resumo
function limpar(t: string): string {
  return String(t || "")
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "[cpf]")
    .replace(/\b(?:\d[ -]?){13,19}\b/g, "[número]")
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[e-mail]")
    .slice(0, 4000);
}

// Plano B se o prompt sumir da tabela (o texto oficial está em ia.prompts)
const SYSTEM_RESERVA = "Você é a recepcionista do Suporte da Falcon (Grupo Ubique). Leia a mensagem do aluno e escolha a área da equipe que deve responder, com um resumo de uma linha (até 140 caracteres, terceira pessoa) e a urgência. Não responda o aluno. Responda só no formato pedido.";
const PEDIDO_RESERVA = "[ÁREAS]\n{{areas}}\n\nAssunto: {{assunto}}\nMatéria: {{materia}}\nPágina: {{pagina}}\nAnteriores: {{anteriores}}\n\n[MENSAGEM]\n<<<\n{{mensagem}}\n>>>";

const RESPOSTA_RESERVA = "Você é o Assistente da Falcon no Suporte. Responda a dúvida de uso da plataforma só com base nos trechos do manual, em português, em texto simples, com passos numerados. Se o manual não responder com segurança, marque sabe=false.";
const RESPOSTA_PEDIDO_RESERVA = "[TRECHOS DO MANUAL]\n{{manual}}\n\nPágina: {{pagina}}\nAssunto: {{assunto}}\n\n[MENSAGEM]\n<<<\n{{mensagem}}\n>>>";

// ══ Trechos do manual (cópia de tutor-chat v5, modo Ajuda) ══
const MANUAL_ORCAMENTO = 120000;
const MANUAL_TRECHOS = 40;      // trechos escolhidos pelas palavras da pergunta, no máximo
const MANUAL_PARADAS = new Set(("como para onde qual quais que uma uns umas com isso esse essa este esta quando fazer faco " +
  "tenho posso pode estou sobre mais menos pela pelo pelos pelas dos das nos nas nao sim plataforma pagina paginas botao " +
  "aqui ali algo alguma algum cada todo toda todos todas voce voces meu minha meus minhas seu sua seus suas ele ela eles " +
  "elas tem ter ser esta estao foi vai vou quero queria preciso consigo consegue existe porque entao tambem ainda muito " +
  "depois antes agora sempre nunca outro outra outros outras mesmo mesma onde aparece usar uso fica ficar").split(" "));
function _manNorm(t: string): string { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
function _manCapitulos(guia: string) {
  const partes = String(guia || "").split(/^## /m);
  const intro = (partes.shift() || "").trim();
  const caps = partes.map((p) => {
    const nl = p.indexOf("\n");
    const titulo = (nl < 0 ? p : p.slice(0, nl)).trim();
    const corpo = nl < 0 ? "" : p.slice(nl + 1);
    const m = corpo.match(/<!--\s*view:\s*([^>]*?)\s*-->/i);
    const views = m ? m[1].split(",").map((v) => v.trim()).filter(Boolean) : [];
    const subs = (corpo.match(/^### .*$/gm) || []).map((l) => l.slice(4).trim());
    return { titulo, views, subs, texto: "## " + p.trim(), nTitulo: _manNorm(titulo), nSubs: _manNorm(subs.join(" ")), nCorpo: _manNorm(corpo) };
  });
  return { intro, caps };
}
// O pedaço do manual que vai para esta pergunta. O manual tem mais de um milhão de caracteres, e só os capítulos da
// unidade passam de 300 mil: a escolha é por TRECHO (cada "### " e cada "#### " de cada capítulo). Vão sempre o índice
// (capítulos e partes) e a abertura dos capítulos da tela do aluno; depois os trechos que mais batem com as palavras da
// pergunta e das últimas mensagens (título do trecho pesa mais que o texto; a tela do aluno desempata). Pergunta vaga,
// sem palavra que bata: os trechos dos capítulos da tela, na ordem, até o orçamento.
function _manualParaPergunta(guia: string, pagina: string, mensagem: string, historico: any[]): string {
  if (!guia) return "";
  if (guia.length <= MANUAL_ORCAMENTO) return guia;   // manual pequeno: vai inteiro
  const { intro, caps } = _manCapitulos(guia);
  type Trecho = { ci: number; h3: string; h4: string; texto: string; nTit: string; nCorpo: string };
  const trechos: Trecho[] = [];
  caps.forEach((c, ci) => {
    let h3 = "", h4 = "", buf: string[] = [];
    const fecha = () => {
      const t = buf.join("\n").trim(); buf = [];
      if (t) trechos.push({ ci, h3, h4, texto: t, nTit: _manNorm(h4 || h3), nCorpo: _manNorm(t) });
    };
    c.texto.replace(/^## .*(\n|$)/, "").split("\n").forEach((l) => {
      if (/^### /.test(l)) { fecha(); h3 = l.slice(4).trim(); h4 = ""; }
      else if (/^#### /.test(l)) { fecha(); h4 = l.slice(5).trim(); }
      buf.push(l);
    });
    fecha();
  });
  const daTela = (ci: number) => !!pagina && caps[ci].views.indexOf(pagina) >= 0;
  const recentes = (Array.isArray(historico) ? historico : []).filter((m: any) => m && m.role === "user").slice(-2).map((m: any) => String(m.content || ""));
  const termos = Array.from(new Set(_manNorm([mensagem, ...recentes].join(" ")).split(/[^a-z0-9@]+/)
    .filter((t) => t.length >= 4 && !MANUAL_PARADAS.has(t))));
  const conta = (txt: string, t: string, teto: number) => { let n = 0, i = txt.indexOf(t); while (i >= 0 && n < teto) { n++; i = txt.indexOf(t, i + t.length); } return n; };
  const nota = trechos.map((p, k) => {
    let v = 0;
    termos.forEach((t) => { v += conta(p.nTit, t, 3) * 10 + conta(_manNorm(p.h3), t, 2) * 3 + conta(caps[p.ci].nTitulo, t, 2) * 4 + conta(p.nCorpo, t, 12); });
    return { k, v: v ? v / Math.sqrt(1 + p.texto.length / 2500) : 0, tela: daTela(p.ci) };   // trecho enorme não ganha só por ser enorme
  });
  const indice = caps.map((c) => "- " + c.titulo + (c.subs.length ? ": " + c.subs.join("; ") : "")).join("\n");
  const escolhidos = new Set<number>();
  let usado = indice.length;
  const poe = (k: number) => {
    if (escolhidos.has(k)) return;
    const t = trechos[k].texto.length + 2;
    if (usado + t > MANUAL_ORCAMENTO) return;
    escolhidos.add(k); usado += t;
  };
  trechos.forEach((p, k) => { if (!p.h3 && daTela(p.ci)) poe(k); });   // abertura dos capítulos da tela
  // só os trechos que batem de verdade: pelo menos 1/5 da nota do melhor, no máximo MANUAL_TRECHOS
  const comNota = nota.map((x) => ({ k: x.k, v: x.v * (x.tela ? 1.3 : 1) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const corte = comNota.length ? comNota[0].v / 5 : 0;
  if (comNota.length) comNota.filter((x) => x.v >= corte).slice(0, MANUAL_TRECHOS).forEach((x) => poe(x.k));
  else trechos.forEach((p, k) => { if (daTela(p.ci)) poe(k); });
  let corpo = "";
  caps.forEach((c, ci) => {
    const ks = trechos.map((_, k) => k).filter((k) => trechos[k].ci === ci && escolhidos.has(k));
    if (!ks.length) return;
    corpo += "\n\n## " + c.titulo;
    let h3 = "";
    ks.forEach((k) => {
      const p = trechos[k];
      if (p.h3 && p.h3 !== h3 && !/^### /.test(p.texto)) corpo += "\n\n### " + p.h3;   // situa o trecho na parte dele
      h3 = p.h3;
      corpo += "\n\n" + p.texto;
    });
  });
  return intro + "\n\n[ÍNDICE DO MANUAL — todos os capítulos e as suas partes; abaixo vêm só os trechos ligados a esta pergunta]\n" + indice +
    "\n\n[TRECHOS DO MANUAL LIGADOS A ESTA PERGUNTA]" + (corpo || "\n(nenhum trecho bateu com a pergunta; use o índice para dizer onde fica o assunto)");
}

// Como cada área aparece para o aluno ("o departamento") e do que ela cuida
const DEPTO: Record<string, string> = {
  plataforma: "o Suporte da plataforma", pedagogica: "o Pedagógico", materia: "a equipe de conteúdo",
  geral: "o Comercial", tecnica: "o TI",
};
const CUIDA: Record<string, string> = {
  plataforma: "dúvidas de como usar a plataforma", pedagogica: "plano de estudos, cronograma e preparação para o concurso",
  materia: "dúvidas sobre o conteúdo das matérias", geral: "compras, preços, planos, bolsas e Falcoins",
  tecnica: "erros e problemas de acesso",
};

// ══ Acompanhamento automático (pg_cron 'suporte-cobrar', de hora em hora) ══
// O banco escolhe e marca as conversas atrasadas (aluno.suporte_marcar_atrasadas); aqui só se avisa.
// deno-lint-ignore no-explicit-any
async function cobrarAtrasadas(svc: any) {
  const { data, error } = await svc.schema("aluno").rpc("suporte_marcar_atrasadas");
  if (error) { console.error("[cobrar]", error.message); return { ok: false, erro: error.message }; }
  const lista = (data || []) as any[];
  const RESEND = Deno.env.get("RESEND_API_KEY") || "";
  const FROM = Deno.env.get("RESEND_FROM") || "Falcon <nao-responda@grupoubique.com>";
  let avisos = 0, emails = 0;
  for (const c of lista) {
    const tempo = c.horas >= 48 ? Math.floor(c.horas / 24) + " dias" : c.horas + " h";
    for (const r of (c.destinatarios || [])) {
      await svc.schema("aluno").from("notifications").insert({
        user_id: r, type: "suporte_designada",
        payload: { thread_id: c.thread_id, area: c.area, area_nome: c.area_nome, subject: c.subject, from_user_id: c.from_user_id,
                   aluno: c.aluno, resumo: c.resumo, lembrete: true, horas: c.horas,
                   text_excerpt: "Lembrete: " + c.aluno + " espera resposta há " + tempo + " (" + c.area_nome + "): " + c.resumo },
      });
      avisos++;
      if (!RESEND) continue;
      try {
        const { data: ud } = await svc.auth.admin.getUserById(r);
        const email = ud?.user?.email;
        if (!email) continue;
        const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1d1d1f">
          <p style="font-size:13px;color:#8a7350;letter-spacing:.08em;text-transform:uppercase;margin:0 0 8px">GRUPO UBIQUE | FALCON · Suporte</p>
          <h2 style="font-size:20px;margin:0 0 12px">${esc(c.aluno)} está esperando resposta há ${esc(tempo)}</h2>
          <p style="font-size:15px;margin:0 0 6px"><b>Área:</b> ${esc(c.area_nome)}</p>
          <p style="font-size:15px;margin:0 0 18px"><b>Resumo:</b> ${esc(c.resumo)}</p>
          <a href="${SITE}/admin.html#duvidas" style="display:inline-block;background:#c8a97e;color:#111;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:bold">Responder agora</a>
          <p style="font-size:12px;color:#888;margin-top:22px">Lembrete automático do acompanhamento do Suporte da Falcon. A mesma conversa é lembrada no máximo uma vez por dia.</p></div>`;
        const er = await fetch("https://api.resend.com/emails", {
          method: "POST", headers: { "Authorization": "Bearer " + RESEND, "Content-Type": "application/json" },
          body: JSON.stringify({ from: FROM, to: [email], subject: `Lembrete: ${c.aluno} espera resposta há ${tempo}`, html }),
        });
        if (er.ok) emails++;
      } catch (_) { /* best-effort */ }
    }
  }
  return { ok: true, versao: VERSAO, atrasadas: lista.length, avisos, emails };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, erro: "metodo" }, 405);
  const URL_ = Deno.env.get("SUPABASE_URL")!;
  const SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const ANTHROPIC = Deno.env.get("ANTHROPIC_API_KEY") || "";
  const svc = createClient(URL_, SVC, { auth: { persistSession: false } });
  const aluno = svc.schema("aluno");

  try {
    const body = await req.json().catch(() => ({}));
    if (body?.acao === "cobrar") {
      // Só o agendamento do banco (pg_cron 'suporte-cobrar') manda o segredo certo
      const { data: cfg } = await svc.schema("aluno").from("suporte_config").select("cron_secret").eq("id", 1).maybeSingle();
      const seg = req.headers.get("x-suporte-secret") || "";
      if (!cfg?.cron_secret || seg !== cfg.cron_secret) return json({ ok: false, erro: "sem_acesso" }, 403);
      return json(await cobrarAtrasadas(svc));
    }
    const threadId = String(body?.thread_id || "");
    const refazer = !!body?.refazer;
    if (!/^[0-9a-f-]{36}$/i.test(threadId)) return json({ ok: false, erro: "thread_id" }, 400);

    // Quem chamou: o dono da conversa ou um admin
    const jwt = (req.headers.get("authorization") || "").replace(/^bearer\s+/i, "");
    const { data: quem } = await svc.auth.getUser(jwt);
    const uid = quem?.user?.id || null;
    if (!uid) return json({ ok: false, erro: "login" }, 401);

    const { data: t } = await aluno.from("support_threads")
      .select("id, user_id, subject, subject_label, destino, area, triagem, contexto, created_at").eq("id", threadId).maybeSingle();
    if (!t) return json({ ok: false, erro: "conversa" }, 404);
    let ehAdmin = false;
    if (t.user_id !== uid) {
      const { data: au } = await svc.schema("crm").from("app_users").select("role, status").eq("id", uid).maybeSingle();
      ehAdmin = !!au && ["admin", "superadmin"].includes(au.role) && au.status === "active";
      if (!ehAdmin) return json({ ok: false, erro: "sem_acesso" }, 403);
    }
    if (t.destino !== "equipe") return json({ ok: true, pulou: "professor" });
    if (t.area && !(refazer && ehAdmin)) return json({ ok: true, pulou: "ja_tem_area", area: t.area });

    // Mensagens do aluno (as 3 primeiras bastam para decidir)
    const { data: msgs } = await aluno.from("support_messages")
      .select("text, attachment, created_at").eq("thread_id", threadId).eq("sender_is_admin", false)
      .order("created_at", { ascending: true }).limit(3);
    const texto = (msgs || []).map((m: any) => (m.text || "").trim() || (m.attachment ? "[anexo: " + (m.attachment.name || "arquivo") + "]" : "")).filter(Boolean).join("\n\n");
    if (!texto) return json({ ok: true, pulou: "sem_texto" });

    const { data: areas } = await aluno.from("suporte_areas").select("area, nome, descricao, responsaveis, ordem, quem_cuida, prazo_horas").eq("triagem", true).order("ordem");
    const lista = (areas || []) as any[];
    if (!lista.length) return json({ ok: false, erro: "sem_areas" }, 500);
    const { count: anteriores } = await aluno.from("support_threads").select("id", { count: "exact", head: true })
      .eq("user_id", t.user_id).neq("id", threadId);

    // Prompt da tabela (o que a equipe editou no painel)
    const { data: pr } = await svc.schema("ia").from("prompts")
      .select("system_instructions, prompt_text, model_name").eq("slug", "suporte-triagem").eq("status", "active").maybeSingle();
    const modelo = (pr?.model_name || MODELO_PADRAO).trim();
    const sistema = (pr?.system_instructions || SYSTEM_RESERVA).trim();
    const ctx = (t.contexto && typeof t.contexto === "object") ? t.contexto : {};
    const pedido = (pr?.prompt_text || PEDIDO_RESERVA)
      .replaceAll("{{areas}}", lista.map((a) => `- ${a.area}: ${a.nome}. ${a.descricao}`).join("\n"))
      .replaceAll("{{assunto}}", limpar(t.subject || "(sem assunto)"))
      .replaceAll("{{materia}}", t.subject_label || "nenhuma")
      .replaceAll("{{pagina}}", String((ctx as any).pagina || (ctx as any).view || (ctx as any).rota || "não informada").slice(0, 120))
      .replaceAll("{{anteriores}}", String(anteriores || 0))
      .replaceAll("{{tema}}", String((ctx as any).tema_aluno || "não marcou"))
      .replaceAll("{{mensagem}}", limpar(texto));

    // O aluno respondeu "posso direcionar?" (confirmar = 'sim' | 'nao'): não chama a IA de novo
    const confirmar = body?.confirmar === "sim" || body?.confirmar === "nao" ? String(body.confirmar) : "";
    let pronta: any = null;
    if (confirmar) {
      if (t.user_id !== uid) return json({ ok: false, erro: "sem_acesso" }, 403);
      const pa = (t.triagem && (t.triagem as any).pergunta_area) || null;
      if (!pa) return json({ ok: true, pulou: "sem_pergunta" });
      const tr0 = t.triagem as any;
      pronta = { area: confirmar === "sim" ? pa.sugerida : pa.escolhida, resumo: tr0.resumo || "", urgencia: tr0.urgencia || "normal",
                 confianca: "alta", motivo: (tr0.motivo || "") + (confirmar === "sim" ? " · O aluno aceitou a sugestão." : " · O aluno preferiu manter a escolha dele.") };
    }

    const schema = {
      type: "object",
      additionalProperties: false,
      properties: {
        area: { type: "string", enum: lista.map((a) => a.area) },
        resumo: { type: "string" },
        urgencia: { type: "string", enum: ["alta", "normal", "baixa"] },
        confianca: { type: "string", enum: ["alta", "media", "baixa"] },
        motivo: { type: "string" },
      },
      required: ["area", "resumo", "urgencia", "confianca", "motivo"],
    };

    let triagem: any = pronta, erroIa = "";
    if (triagem) { /* já decidido pela resposta do aluno */ }
    else if (!ANTHROPIC) erroIa = "sem_chave";
    else {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": ANTHROPIC, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({
          model: modelo,
          max_tokens: 2000,
          output_config: { effort: "low", format: { type: "json_schema", schema } },
          system: sistema,
          messages: [{ role: "user", content: pedido }],
        }),
      });
      if (!r.ok) erroIa = "http_" + r.status + ": " + (await r.text().catch(() => "")).slice(0, 200);
      else {
        const ai = await r.json();
        const u = ai.usage || {};
        try {
          await svc.schema("ia").from("uso_ia").insert({
            user_id: t.user_id, provider: "anthropic", modelo: String(ai.model || modelo), acao: ACAO,
            tokens_in: (Number(u.input_tokens) || 0) + (Number(u.cache_creation_input_tokens) || 0) + (Number(u.cache_read_input_tokens) || 0),
            tokens_out: Number(u.output_tokens) || 0, unidade: "tokens", meta: { thread_id: threadId, por: ehAdmin ? "admin" : "aluno" },
          });
        } catch (e) { console.warn("[triagem] uso_ia:", String((e as Error)?.message ?? e)); }
        if (ai.stop_reason === "refusal") erroIa = "recusa";
        else {
          const bloco = (ai.content || []).find((b: any) => b.type === "text");
          try { triagem = JSON.parse(bloco?.text || ""); } catch (_) { erroIa = "json"; }
        }
      }
    }

    // Sem IA (erro ou sem chave): fica sem área, aparece em "Sem área" para quem acompanha tudo
    if (!triagem || !lista.some((a) => a.area === triagem.area)) {
      await aluno.from("support_threads").update({ triagem: { erro: erroIa || "area", em: new Date().toISOString(), versao: VERSAO }, triada_em: new Date().toISOString() }).eq("id", threadId);
      console.error("[triagem] falhou:", erroIa);
      return json({ ok: false, erro: "ia", detalhe: erroIa });
    }
    const resumo = limpar(String(triagem.resumo || "")).slice(0, 160);
    // O aluno escolhe o departamento. A IA confere: se tem certeza de que é outro, pergunta antes de mandar
    // ("posso direcionar para…?"); se a escolha faz sentido (ou a IA não tem certeza), vale a do aluno.
    const pa0 = confirmar ? (t.triagem as any).pergunta_area : null;
    const temaAluno = confirmar ? String(pa0.escolhida || "") : String((ctx as any).tema_aluno || "");
    const temaValido = lista.some((a) => a.area === temaAluno);
    const sugestaoIa = confirmar ? String(pa0.sugerida || "") : triagem.area;
    let escolhaAluno = false;
    if (!confirmar && temaValido && !(refazer && ehAdmin)) {
      const sug = lista.find((a) => a.area === triagem.area);
      const esc = lista.find((a) => a.area === temaAluno);
      const remSug = (sug.responsaveis || [])[0] || (esc.responsaveis || [])[0] || null;
      if (triagem.area !== temaAluno && triagem.confianca === "alta" && remSug) {
        await aluno.from("support_threads").update({
          triagem: { resumo, urgencia: triagem.urgencia, confianca: triagem.confianca, motivo: String(triagem.motivo || "").slice(0, 300), modelo, versao: VERSAO,
                     pergunta_area: { escolhida: temaAluno, sugerida: sug.area, escolhida_nome: DEPTO[esc.area] || esc.nome, sugerida_nome: DEPTO[sug.area] || sug.nome, em: new Date().toISOString() } },
          triada_em: new Date().toISOString(),
        }).eq("id", threadId);
        const textoPerg = "Oi, vou te ajudar! Dei uma olhadinha na sua mensagem e acho que ela é mais para " + (DEPTO[sug.area] || sug.nome) +
          ", que cuida de " + (CUIDA[sug.area] || sug.nome.toLowerCase()) + ". Você mandou para " + (DEPTO[esc.area] || esc.nome) +
          ".\n\nPosso direcionar para " + (DEPTO[sug.area] || sug.nome) + "? Assim a resposta chega mais rápido 😊";
        await aluno.from("support_messages").insert({ thread_id: threadId, sender_id: remSug, sender_is_admin: true, source: "confirmar_area", text: textoPerg });
        await aluno.from("notifications").insert({ user_id: t.user_id, type: "support_reply",
          payload: { thread_id: threadId, subject: t.subject, text_excerpt: "Posso direcionar a sua dúvida para " + (DEPTO[sug.area] || sug.nome) + "?", ia: true } });
        return json({ ok: true, versao: VERSAO, perguntou: true, escolhida: temaAluno, sugerida: sug.area });
      }
      escolhaAluno = true;
      triagem.area = temaAluno;
    }
    if (confirmar === "nao") escolhaAluno = true;
    const area = lista.find((a) => a.area === triagem.area);
    await aluno.from("support_threads").update({
      area: area.area,
      triagem: { resumo, urgencia: triagem.urgencia, confianca: triagem.confianca, motivo: String(triagem.motivo || "").slice(0, 300), modelo, versao: VERSAO,
                 escolha_aluno: escolhaAluno ? temaAluno : null, sugestao_ia: sugestaoIa },
      triada_em: new Date().toISOString(),
    }).eq("id", threadId);

    // Dúvida de uso da plataforma: a IA responde pelo manual (quando o manual cobre)
    let iaRespondeu = false;
    const remetente = (area.responsaveis || [])[0] || null;
    // Vale para "como faço" de qualquer departamento que o manual cobre (uso da plataforma, comprar Falcoins,
    // onde ver o plano…). Erro técnico e conteúdo de matéria ficam sempre com pessoas; o prompt devolve
    // sabe=false para problema de pagamento, reembolso, cancelamento e afins.
    if (["plataforma", "geral", "pedagogica"].includes(area.area) && triagem.confianca !== "baixa" && ANTHROPIC && remetente && !(refazer && ehAdmin)) {
      try {
        const { data: pc } = await svc.schema("conteudo").from("platform_config").select("help_guide").eq("id", "default").maybeSingle();
        const guia = String(pc?.help_guide || "").trim();
        const { data: pr2 } = await svc.schema("ia").from("prompts")
          .select("system_instructions, prompt_text, model_name").eq("slug", "suporte-resposta-ia").eq("status", "active").maybeSingle();
        if (guia) {
          const pagina = String((ctx as any).pagina || (ctx as any).view || "");
          const trecho = _manualParaPergunta(guia, pagina, (t.subject || "") + "\n" + texto, []);
          const pedido2 = (pr2?.prompt_text || RESPOSTA_PEDIDO_RESERVA)
            .replaceAll("{{manual}}", trecho)
            .replaceAll("{{pagina}}", pagina || "não informada")
            .replaceAll("{{assunto}}", limpar(t.subject || "(sem assunto)"))
            .replaceAll("{{mensagem}}", limpar(texto));
          const modelo2 = (pr2?.model_name || MODELO_PADRAO).trim();
          const r2 = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: { "x-api-key": ANTHROPIC, "anthropic-version": "2023-06-01", "content-type": "application/json" },
            body: JSON.stringify({
              model: modelo2, max_tokens: 3000,
              output_config: { effort: "low", format: { type: "json_schema", schema: {
                type: "object", additionalProperties: false,
                properties: { sabe: { type: "boolean" }, resposta: { type: "string" } }, required: ["sabe", "resposta"] } } },
              system: [{ type: "text", text: (pr2?.system_instructions || RESPOSTA_RESERVA).trim() }],
              messages: [{ role: "user", content: pedido2 }],
            }),
          });
          if (r2.ok) {
            const ai2 = await r2.json();
            const u2 = ai2.usage || {};
            try {
              await svc.schema("ia").from("uso_ia").insert({
                user_id: t.user_id, provider: "anthropic", modelo: String(ai2.model || modelo2), acao: "suporte_resposta_ia",
                tokens_in: (Number(u2.input_tokens) || 0) + (Number(u2.cache_creation_input_tokens) || 0) + (Number(u2.cache_read_input_tokens) || 0),
                tokens_out: Number(u2.output_tokens) || 0, unidade: "tokens", meta: { thread_id: threadId, manual_chars: trecho.length },
              });
            } catch (_) { /* best-effort */ }
            let out: any = null;
            if (ai2.stop_reason !== "refusal" && ai2.stop_reason !== "max_tokens") {
              try { out = JSON.parse(((ai2.content || []).find((b: any) => b.type === "text") || {}).text || ""); } catch (_) { out = null; }
            }
            const resposta = String(out?.resposta || "").replace(/\*\*/g, "").replace(/^#+\s*/gm, "").trim();
            if (out && out.sabe === true && resposta.length >= 40) {
              const { error: mErr } = await aluno.from("support_messages").insert({
                thread_id: threadId, sender_id: remetente, sender_is_admin: true, source: "ia", text: resposta.slice(0, 3500),
              });
              if (!mErr) {
                iaRespondeu = true;
                await aluno.from("support_threads").update({
                  triagem: { resumo, urgencia: triagem.urgencia, confianca: triagem.confianca, motivo: String(triagem.motivo || "").slice(0, 300), modelo, versao: VERSAO,
                             escolha_aluno: escolhaAluno ? temaAluno : null, sugestao_ia: sugestaoIa, ia_respondeu: true, ia_em: new Date().toISOString() },
                }).eq("id", threadId);
                await aluno.from("notifications").insert({
                  user_id: t.user_id, type: "support_reply",
                  payload: { thread_id: threadId, subject: t.subject, text_excerpt: resposta.slice(0, 160), ia: true },
                });
              } else console.warn("[triagem] resposta ia:", mErr.message);
            }
          } else console.warn("[triagem] resposta http", r2.status);
        }
      } catch (e) { console.warn("[triagem] resposta ia:", String((e as Error)?.message ?? e)); }
    }
    if (iaRespondeu) return json({ ok: true, versao: VERSAO, area: area.area, urgencia: triagem.urgencia, ia_respondeu: true });

    // Mensagem de encaminhamento para o aluno (modelo fixo, sem IA): diz para quem foi e quando volta
    if (!(refazer && ehAdmin) && remetente) {
      const prazo = Number(area.prazo_horas) || 24;
      const quando = prazo <= 24 ? "em até " + prazo + " horas" : "em até " + Math.ceil(prazo / 24) + " dias";
      const textoEnc = "Oi, vou te ajudar! Li sua mensagem e já passei para " + (area.quem_cuida || "nossa equipe") +
        ", que cuida justamente disso. " + (triagem.urgencia === "alta" ? "Como vi que é urgente, já marquei como prioridade. " : "") +
        "A resposta chega aqui mesmo, nesta conversa, " + quando + " (muitas vezes bem antes 😊).\n\n" +
        "Se quiser, pode ir contando mais detalhes por aqui enquanto isso. Estamos juntinhos nessa! 💛";
      const { error: eErr } = await aluno.from("support_messages").insert({
        thread_id: threadId, sender_id: remetente, sender_is_admin: true, source: "encaminhamento", text: textoEnc, read_at: null,
      });
      if (eErr) console.warn("[triagem] encaminhamento:", eErr.message);
    }

    // Avisos para quem responde a área (o sino manda o push sozinho)
    const { data: perfil } = await svc.schema("crm").from("user_profiles").select("display_name, nickname").eq("user_id", t.user_id).maybeSingle();
    const nomeAluno = perfil?.display_name || perfil?.nickname || "Um aluno";
    const responsaveis: string[] = (area.responsaveis || []).filter((r: string) => r && r !== uid);
    for (const r of responsaveis) {
      await aluno.from("notifications").insert({
        user_id: r, type: "suporte_designada",
        payload: { thread_id: threadId, area: area.area, area_nome: area.nome, subject: t.subject, from_user_id: t.user_id, aluno: nomeAluno, resumo, urgencia: triagem.urgencia,
                   text_excerpt: (triagem.urgencia === "alta" ? "Urgente. " : "") + "Dúvida para você (" + area.nome + "): " + resumo },
      });
    }

    // E-mail (best-effort)
    const RESEND = Deno.env.get("RESEND_API_KEY") || "";
    const FROM = Deno.env.get("RESEND_FROM") || "Falcon <nao-responda@grupoubique.com>";
    let emails = 0;
    if (RESEND && responsaveis.length) {
      for (const r of responsaveis) {
        try {
          const { data: ud } = await svc.auth.admin.getUserById(r);
          const email = ud?.user?.email;
          if (!email) continue;
          const urg = triagem.urgencia === "alta" ? "Urgente · " : "";
          const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1d1d1f">
            <p style="font-size:13px;color:#8a7350;letter-spacing:.08em;text-transform:uppercase;margin:0 0 8px">GRUPO UBIQUE | FALCON · Suporte</p>
            <h2 style="font-size:20px;margin:0 0 12px">${esc(urg)}Uma dúvida de ${esc(nomeAluno)} chegou para você</h2>
            <p style="font-size:15px;margin:0 0 6px"><b>Área:</b> ${esc(area.nome)}</p>
            <p style="font-size:15px;margin:0 0 6px"><b>Assunto:</b> ${esc(t.subject || "")}</p>
            <p style="font-size:15px;margin:0 0 18px"><b>Resumo da recepcionista:</b> ${esc(resumo)}</p>
            <a href="${SITE}/admin.html#duvidas" style="display:inline-block;background:#c8a97e;color:#111;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:bold">Abrir as dúvidas para responder</a>
            <p style="font-size:12px;color:#888;margin-top:22px">Você recebe este aviso porque responde a área ${esc(area.nome)} no Suporte da Falcon.</p></div>`;
          const er = await fetch("https://api.resend.com/emails", {
            method: "POST", headers: { "Authorization": "Bearer " + RESEND, "Content-Type": "application/json" },
            body: JSON.stringify({ from: FROM, to: [email], subject: `${urg}Dúvida para responder: ${String(t.subject || area.nome).slice(0, 80)}`, html }),
          });
          if (er.ok) emails++; else console.warn("[triagem] resend", er.status);
        } catch (e) { console.warn("[triagem] email:", String((e as Error)?.message ?? e)); }
      }
    }
    return json({ ok: true, versao: VERSAO, area: area.area, urgencia: triagem.urgencia, avisados: responsaveis.length, emails });
  } catch (e) {
    console.error("[triagem] exceção:", String((e as Error)?.message ?? e));
    return json({ ok: false, erro: "excecao" }, 500);
  }
});
