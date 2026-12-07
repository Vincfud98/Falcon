// ════════════════════════════════════════════════════════════════════════
// Edge Function: kommo-disparo
// Manda UMA mensagem da fila (crm.disparos) pelo WhatsApp Lite da Kátia no
// Kommo. Chamada pelo pg_cron a cada 5 min (sql/kommo_disparos_cron.sql).
// Quem decide SE pode mandar agora (janela 9h–20h, limite por hora/dia,
// intervalo mínimo, 1 msg por pessoa a cada 24h, modo de teste) é a função
// crm.disparo_proximo() — aqui só executa.
//
// No Kommo:
//   1. acha o contato pelo telefone (ou cria);
//   2. usa o lead que a pessoa já tem (qualquer funil, aberto ou fechado,
//      preferindo um aberto). Só cria lead novo na etapa "Falcon · Disparo
//      automático" se ela não tiver nenhum. Nunca duplica;
//   3. grava o texto no campo do lead "Mensagem Falcon" + nota + tag;
//   4. roda o Salesbot, que envia o campo pelo WhatsApp Lite da Kátia.
//   A resposta da pessoa cai no chat desse lead, com a Kátia.
//
// Secrets:
//   KOMMO_TOKEN          — token de longa duração da integração privada do Kommo
//   KOMMO_SUBDOMINIO     — ex.: infogrupoubiquecom
//   DISPARO_CRON_SECRET  — conferido no header x-disparo-secret
// Corpo opcional: { "dry_run": true } → mostra quem sairia, sem mandar.
// ════════════════════════════════════════════════════════════════════════
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

type Cfg = {
  kommo_pipeline_id: number; kommo_status_id: number | null; kommo_responsavel_id: number | null;
  kommo_campo_msg_id: number | null; kommo_salesbot_id: number | null;
};

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { db: { schema: "crm" } });

  const { data: cfg, error: cErr } = await db.from("disparos_config").select("*").eq("id", 1).single();
  if (cErr) return json({ ok: false, erro: cErr.message }, 500);
  const c = cfg as Cfg & { cron_secret: string | null };

  // Segredo gerado no próprio banco (crm.disparos_config.cron_secret); o pg_cron
  // lê da mesma tabela. Ninguém precisa digitar chave.
  const SECRET = Deno.env.get("DISPARO_CRON_SECRET") || c.cron_secret;
  if (!SECRET || req.headers.get("x-disparo-secret") !== SECRET) {
    return new Response("não autorizado", { status: 401 });
  }
  const TOKEN = Deno.env.get("KOMMO_TOKEN");
  const SUB = Deno.env.get("KOMMO_SUBDOMINIO") || "infogrupoubiquecom";
  if (!TOKEN) return json({ ok: false, motivo: "sem KOMMO_TOKEN" }, 500);
  const { dry_run } = await req.json().catch(() => ({ dry_run: false }));
  if (!c.kommo_campo_msg_id || !c.kommo_salesbot_id || !c.kommo_status_id) {
    return json({ ok: false, motivo: "configure kommo_status_id, kommo_campo_msg_id e kommo_salesbot_id em crm.disparos_config" });
  }

  if (dry_run) {
    const { data } = await db.from("disparos").select("id,regra,nome,curso,status,criado_em")
      .eq("status", "pendente").order("prioridade", { ascending: false }).limit(20);
    return json({ ok: true, dry_run: true, fila: data });
  }

  const { data: itens, error: pErr } = await db.rpc("disparo_proximo");
  if (pErr) return json({ ok: false, erro: pErr.message }, 500);
  const d = (itens || [])[0];
  if (!d) return json({ ok: true, enviado: false, motivo: "nada a enviar agora (fila vazia, fora do horário ou limite atingido)" });

  const api = async (method: string, path: string, body?: unknown) => {
    const r = await fetch(`https://${SUB}.kommo.com${path}`, {
      method,
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const txt = await r.text();
    if (!r.ok) throw new Error(`${method} ${path} → ${r.status} ${txt.slice(0, 300)}`);
    return txt ? JSON.parse(txt) : {};
  };

  let leadId: number | null = null, contatoId: number | null = null;
  try {
    const fone = "+" + d.phone;                          // 55DDDNÚMERO
    const final = d.phone.slice(-8);                     // casa com ou sem o 9 extra

    // 1. Contatos com esse telefone (pode haver mais de um contato repetido no Kommo)
    const busca = await api("GET", `/api/v4/contacts?query=${final}&with=leads&limit=50`).catch(() => ({}));
    const contatos = (busca?._embedded?.contacts || []).filter((ct: any) =>
      (ct.custom_fields_values || []).some((f: any) => f.field_code === "PHONE" &&
        (f.values || []).some((v: any) => String(v.value).replace(/\D/g, "").endsWith(final))));

    // 1b. Quem já respondeu a uma mensagem automática sai da automação: a conversa
    //     é da Kátia daqui pra frente. Olha se chegou mensagem da pessoa no WhatsApp
    //     depois do primeiro disparo automático para esse telefone.
    const { data: prim } = await db.from("disparos").select("enviado_em")
      .eq("phone", d.phone).eq("status", "enviado").not("enviado_em", "is", null)
      .order("enviado_em", { ascending: true }).limit(1);
    if (prim && prim[0] && contatos.length) {
      const desde = Math.floor(new Date(prim[0].enviado_em).getTime() / 1000);
      const filtroCts = contatos.map((ct: any) => `filter[entity_id][]=${ct.id}`).join("&");
      const ev = await api("GET",
        `/api/v4/events?filter[entity]=contact&${filtroCts}&filter[type][]=incoming_chat_message&filter[created_at][from]=${desde}&limit=1`)
        .catch(() => ({}));
      if ((ev?._embedded?.events || []).length) {
        const motivo = "pulado: a pessoa já respondeu uma mensagem automática (a conversa segue com a Kátia)";
        await db.from("disparos").update({ status: "pulado", erro: motivo }).eq("id", d.id);
        return json({ ok: true, enviado: false, id: d.id, motivo });
      }
    }

    // 2. Nunca duplicar: se a pessoa já tem QUALQUER lead (qualquer funil, aberto ou
    //    fechado), usa esse. Prefere um aberto; senão, o mais recente.
    const donoDoLead: Record<number, number> = {};
    for (const ct of contatos) for (const l of ct._embedded?.leads || []) donoDoLead[l.id] = ct.id;
    const ids = Object.keys(donoDoLead).map(Number);
    let leads: any[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      const ls = await api("GET", `/api/v4/leads?with=contacts&limit=50&${ids.slice(i, i + 50).map((x) => `filter[id][]=${x}`).join("&")}`);
      leads = leads.concat(ls?._embedded?.leads || []);
    }

    // O Salesbot manda a mensagem para TODOS os contatos do lead que têm WhatsApp.
    // Lead com 2 contatos com telefone (contato repetido no Kommo) = mensagem em dobro.
    // Conta quantos contatos com telefone cada lead tem; prefere lead com só 1.
    const contatoIds = [...new Set(leads.flatMap((l) => (l._embedded?.contacts || []).map((x: any) => x.id)))];
    const temFone: Record<number, boolean> = {};
    for (let i = 0; i < contatoIds.length; i += 50) {
      const cs = await api("GET", `/api/v4/contacts?limit=50&${contatoIds.slice(i, i + 50).map((x) => `filter[id][]=${x}`).join("&")}`);
      for (const ct of cs?._embedded?.contacts || []) {
        temFone[ct.id] = (ct.custom_fields_values || []).some((f: any) => f.field_code === "PHONE" && (f.values || []).length);
      }
    }
    const comFone = (l: any) => (l._embedded?.contacts || []).filter((x: any) => temFone[x.id]).length;
    const aberto = (l: any) => l.status_id !== 142 && l.status_id !== 143 && !l.closed_at;
    leads.sort((a, b) =>
      Number(comFone(b) <= 1) - Number(comFone(a) <= 1) ||
      Number(aberto(b)) - Number(aberto(a)) ||
      Number(b.pipeline_id === c.kommo_pipeline_id) - Number(a.pipeline_id === c.kommo_pipeline_id) ||
      (b.updated_at || 0) - (a.updated_at || 0));
    if (leads[0] && comFone(leads[0]) > 1) {
      // Todos os leads da pessoa têm 2+ contatos com telefone: não manda (sairia em dobro).
      const motivo = `pulado: lead ${leads[0].id} tem ${comFone(leads[0])} contatos com telefone (sairia em dobro). Juntar os contatos repetidos no Kommo.`;
      await db.from("disparos").update({ status: "pulado", erro: motivo, kommo_lead_id: leads[0].id }).eq("id", d.id);
      return json({ ok: true, enviado: false, id: d.id, motivo });
    }
    if (leads[0]) {
      leadId = leads[0].id;
      contatoId = donoDoLead[leadId!];
    }
    const achado = contatos.find((ct: any) => ct.id === contatoId) || contatos[0];
    if (achado) {
      contatoId = achado.id;
    } else {
      const novo = await api("POST", "/api/v4/contacts", [{
        name: d.nome && d.nome !== "tudo bem" ? d.nome : fone,
        responsible_user_id: c.kommo_responsavel_id || undefined,
        custom_fields_values: [{ field_code: "PHONE", values: [{ value: fone, enum_code: "MOB" }] }],
      }]);
      contatoId = novo._embedded.contacts[0].id;
    }

    // Só cria lead novo (na etapa de disparo) se a pessoa não tiver nenhum.
    const campos = [{ field_id: c.kommo_campo_msg_id, values: [{ value: d.mensagem }] }];
    const tags = [{ name: "falcon-disparo" }, { name: "falcon-" + d.regra.replace(/_/g, "-") }];
    if (leadId) {
      // tags_to_add SOMA as tags; _embedded.tags no PATCH SUBSTITUI todas (apagava as do aluno).
      await api("PATCH", `/api/v4/leads/${leadId}`, { custom_fields_values: campos, tags_to_add: tags });
    } else {
      const nl = await api("POST", "/api/v4/leads", [{
        name: `Falcon · ${d.nome || "contato"}${d.curso ? " · " + d.curso : ""}`.slice(0, 250),
        pipeline_id: c.kommo_pipeline_id,
        status_id: c.kommo_status_id,
        responsible_user_id: c.kommo_responsavel_id || undefined,
        custom_fields_values: campos,
        _embedded: { tags, contacts: [{ id: contatoId }] },
      }]);
      leadId = nl._embedded.leads[0].id;
    }

    // 3. Nota (histórico do porquê da mensagem)
    await api("POST", `/api/v4/leads/${leadId}/notes`, [{
      note_type: "common",
      params: { text: `Disparo automático Falcon (${d.regra}):\n${d.mensagem}` },
    }]).catch(() => {});

    // 4. Salesbot manda o campo "Mensagem Falcon" pelo WhatsApp Lite da Kátia
    await api("POST", "/api/v2/salesbot/run", [{ bot_id: c.kommo_salesbot_id, entity_id: leadId, entity_type: 2 }]);

    await db.rpc("disparo_resultado", { p_id: d.id, p_ok: true, p_lead: leadId, p_contato: contatoId });
    return json({ ok: true, enviado: true, id: d.id, regra: d.regra, lead: leadId });
  } catch (e) {
    const msg = String((e as Error)?.message || e).slice(0, 500);
    await db.rpc("disparo_resultado", { p_id: d.id, p_ok: false, p_erro: msg, p_lead: leadId, p_contato: contatoId });
    return json({ ok: false, id: d.id, erro: msg }, 500);
  }
});

function json(o: unknown, status = 200) {
  return new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
}
