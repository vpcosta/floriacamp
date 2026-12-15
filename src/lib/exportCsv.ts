import { supabase } from "@/integrations/supabase/client";

type Column = { header: string; value: (row: any) => unknown };

const CONDITION_LABELS: Record<string, string> = {
  diabetes: "Diabetes",
  hypertension: "Hipertensão",
  other: "Outros",
};

const formatDate = (iso?: string | null) => {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};

const formatDateTime = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString("pt-BR", {
        timeZone: "America/Fortaleza",
        dateStyle: "short",
        timeStyle: "short",
      })
    : "";

const yesNo = (v: unknown) => (v ? "Sim" : "Não");

const conditions = (list?: string[] | null) =>
  (list ?? []).map((c) => CONDITION_LABELS[c] ?? c).join("; ");

function escapeCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  text = text.replace(/\r?\n/g, " ").trim();

  if (/^[=+\-@]/.test(text)) text = `'${text}`;

  if (/[;"]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

function downloadCsv(filename: string, columns: Column[], rows: any[]) {
  const lines = [columns.map((c) => escapeCell(c.header)).join(";")];
  for (const row of rows) {
    lines.push(columns.map((c) => escapeCell(c.value(row))).join(";"));
  }

  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function fetchAllRows(table: string): Promise<any[]> {
  const pageSize = 1000;
  const all: any[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await (supabase as any)
      .from(table)
      .select("*")
      .order("full_name", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) throw error;
    all.push(...(data ?? []));
    if (!data || data.length < pageSize) break;
    from += pageSize;
  }
  return all;
}

const today = () => new Date().toLocaleDateString("sv-SE"); // AAAA-MM-DD

const PARTICIPANT_COLUMNS: Column[] = [
  { header: "Nome Completo", value: (r) => r.full_name },
  { header: "Igreja", value: (r) => r.church },
  { header: "Outra Igreja", value: (r) => r.other_church },
  { header: "Status", value: (r) => r.status },
  { header: "Data de Nascimento", value: (r) => formatDate(r.birth_date) },
  { header: "CPF", value: (r) => r.cpf },
  { header: "Telefone", value: (r) => r.phone },
  { header: "E-mail", value: (r) => r.email },
  { header: "CEP", value: (r) => r.zipcode },
  { header: "Rua", value: (r) => r.street },
  { header: "Número", value: (r) => r.number },
  { header: "Bairro", value: (r) => r.neighborhood },
  { header: "Cidade", value: (r) => r.city },
  { header: "UF", value: (r) => r.state },
  { header: "Contato de Emergência", value: (r) => r.emergency_name },
  { header: "Parentesco", value: (r) => r.emergency_relationship },
  { header: "Telefone de Emergência", value: (r) => r.emergency_phone },
  { header: "Possui Plano de Saúde", value: (r) => yesNo(r.has_health_insurance) },
  { header: "Plano de Saúde", value: (r) => r.insurance_provider },
  { header: "Número do Cartão", value: (r) => r.insurance_card },
  { header: "Tipo Sanguíneo", value: (r) => r.blood_type },
  { header: "Condições de Saúde", value: (r) => conditions(r.health_conditions) },
  { header: "Outras Condições", value: (r) => r.health_conditions_other },
  { header: "Alergias", value: (r) => r.allergies },
  { header: "Medicamentos", value: (r) => r.medications },
  { header: "Restrições Alimentares", value: (r) => r.dietary_restrictions },
  { header: "Comprovante", value: (r) => r.payment_proof_url },
  { header: "Confirmado em", value: (r) => formatDateTime(r.confirmed_at) },
  { header: "Inscrito em", value: (r) => formatDateTime(r.created_at) },
  { header: "Atualizado em", value: (r) => formatDateTime(r.updated_at) },
  { header: "ID", value: (r) => r.id },
];


const VISITOR_COLUMNS: Column[] = [
  { header: "Nome Completo", value: (r) => r.full_name },
  { header: "Igreja", value: (r) => r.church },
  { header: "Celular", value: (r) => r.phone },
  { header: "SÁB 06/02", value: (r) => (r.day_sab_14 ? "Sim" : "") },
  { header: "DOM 07/02", value: (r) => (r.day_dom_15 ? "Sim" : "") },
  { header: "SEG 08/02", value: (r) => (r.day_seg_16 ? "Sim" : "") },
  { header: "TER 09/02", value: (r) => (r.day_ter_17 ? "Sim" : "") },
  { header: "Plano de Saúde", value: (r) => r.insurance_provider },
  { header: "Número do Cartão", value: (r) => r.insurance_card },
  { header: "Tipo Sanguíneo", value: (r) => r.blood_type },
  { header: "Condições de Saúde", value: (r) => conditions(r.health_conditions) },
  { header: "Outras Condições", value: (r) => r.health_conditions_other },
  { header: "Alergias", value: (r) => r.allergies },
  { header: "Medicamentos", value: (r) => r.medications },
  { header: "Restrições Alimentares", value: (r) => r.dietary_restrictions },
  { header: "Cadastrado em", value: (r) => formatDateTime(r.created_at) },
  { header: "ID", value: (r) => r.id },
];

export async function exportParticipants(): Promise<number> {
  const rows = await fetchAllRows("participants");
  downloadCsv(`inscritos_${today()}.csv`, PARTICIPANT_COLUMNS, rows);
  return rows.length;
}

export async function exportVisitors(): Promise<number> {
  const rows = await fetchAllRows("visitors");
  downloadCsv(`visitantes_${today()}.csv`, VISITOR_COLUMNS, rows);
  return rows.length;
}