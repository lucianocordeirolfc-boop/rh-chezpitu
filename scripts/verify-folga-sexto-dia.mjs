/**
 * Folga no 6º dia (máx. 5 dias seguidos sem folga) — js/scale-5x2.js
 * `consecutiveWorkAlerts`. Regra de 2026-11-29: SÓ ALERTA (não bloqueia).
 *
 * Cobre: início em 21/12/2026; F/DOM encerram a sequência; CO e FALTA não são
 * folga; FÉRIAS/ATESTADO/LICENÇA/SUSPENSÃO e dias fora do vínculo zeram a
 * contagem; sequência que atravessa o mês (lê o mês anterior); escala gerada
 * pelo cadastro (AppData.getScaleCode) com 5x2 cumprida e 6 dias seguidos;
 * diagnóstico do caso Rosana (21–27/12 sem folga) e independência da 5x2.
 *
 * Desde 2026-12-01 (Termo Aditivo CCT 2026/2027) o limite é 6 dias na vigência
 * do termo; os casos do limite de 5 rodam em 2037/2038 (fora do termo, mesmo
 * calendário) — ver scripts/verify-termo-aditivo-folgas.mjs.
 *
 * Fixtures em memória — nunca a base de produção.
 * Uso: node scripts/verify-folga-sexto-dia.mjs
 */
import vm from "node:vm";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let passed = 0;
let failed = 0;
function assert(cond, msg) {
  if (cond) {
    passed += 1;
    console.log(`  ✓ ${msg}`);
  } else {
    failed += 1;
    console.error(`  ✗ FALHOU: ${msg}`);
  }
}

function load() {
  const store = {};
  const ctx = {
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => {
        store[k] = String(v);
      },
      removeItem: (k) => {
        delete store[k];
      }
    },
    console,
    setTimeout,
    clearTimeout,
    queueMicrotask: (fn) => fn(),
    Date,
    JSON,
    Math,
    Object,
    Array,
    Set,
    Map,
    String,
    Number,
    parseInt,
    parseFloat,
    isNaN,
    undefined,
    navigator: { onLine: true }
  };
  ctx.window = ctx;
  const sandbox = vm.createContext(ctx);
  for (const file of ["js/import-utils.js", "js/data.js", "js/scale-rules.js", "js/scale-5x2.js"]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), sandbox, { filename: file });
  }
  return sandbox;
}

const { AppData, Scale5x2 } = load();
const ativo = (id, name, extra = {}) => ({ id, name, status: "Ativo", admissionDate: "2020-01-01", ...extra });
const byMap = (map) => (employee, date) => (map[employee.id] || {})[date] || "";
const alertsFor = (yearMonth, employee, getCode) =>
  Scale5x2.consecutiveWorkAlerts({ yearMonth, employees: [employee], getCode });

console.log("\n=== TESTE: Folga no 6º dia (máx. 5 dias seguidos) ===\n");

// ── 1. Constantes e vigência ───────────────────────────────────────────────
// Desde 2026-12-01 (Termo Aditivo CCT 2026/2027, cl. 6ª, II): 6 dias na vigência
// do termo (01/12/2026 a 31/03/2027) — scripts/verify-termo-aditivo-folgas.mjs.
// Fora dela continua o limite de 5 (folga no 6º), testado abaixo em 2037/2038
// (mesmo calendário de 2026/2027).
assert(Scale5x2.DEFAULT_MAX_CONSECUTIVE_WORK_DAYS === 5, "Limite fora do termo aditivo: 5 dias seguidos (folga no 6º)");
assert(Scale5x2.maxConsecutiveFor("2038-01-10") === 5 && Scale5x2.maxConsecutiveFor("2027-01-10") === 6, "Limite por data: 6 na vigência do termo, 5 fora");
assert(alertsFor("2026-11", ativo("z", "Zé"), () => "").length === 0, "Novembro/2026: não cobrado");
{
  // Sem folga nenhuma em dezembro: só conta a partir de 21/12.
  const list = alertsFor("2026-12", ativo("z", "Zé"), () => "");
  assert(list.length === 1, "Dezembro sem folga: 1 sequência");
  assert(list[0]?.end === "2026-12-31", "Sequência vai até o fim do mês");
}

// ── 2. Limite exato ────────────────────────────────────────────────────────
{
  // Jan/2038: folga em 03/01 (dom) e 09/01 (sáb) → 04 a 08 = 5 dias: OK.
  const ok = { k: { "2037-12-27": "DOM", "2038-01-02": "FOLGA", "2038-01-03": "DOM", "2038-01-09": "FOLGA", "2038-01-10": "DOM",
    "2038-01-16": "FOLGA", "2038-01-17": "DOM", "2038-01-23": "FOLGA", "2038-01-24": "DOM", "2038-01-30": "FOLGA", "2038-01-31": "DOM" } };
  const emp = ativo("k", "Kátia");
  ok.k["2037-12-21"] = "FOLGA";
  ok.k["2037-12-28"] = "FOLGA";
  assert(alertsFor("2038-01", emp, byMap(ok)).length === 0, "5 dias seguidos + folga no 6º: sem alerta");
  const six = JSON.parse(JSON.stringify(ok));
  delete six.k["2038-01-09"]; // 04 a 09 = 6 dias
  const list = alertsFor("2038-01", emp, byMap(six));
  assert(list.length === 1 && list[0].length === 6, "6 dias seguidos: alerta");
  assert(list[0]?.start === "2038-01-04" && list[0]?.end === "2038-01-09", "Período 04/01 a 09/01");
  assert(list[0]?.sixthDay === "2038-01-09", "6º dia = 09/01");
  assert(
    /Kátia: 6 dias seguidos sem folga \(04\/01\/2038 a 09\/01\/2038\) — a folga deveria cair no 6º dia \(09\/01\/2038\)/.test(list[0]?.message || ""),
    "Mensagem com período e 6º dia"
  );
}

// ── 3. Códigos ─────────────────────────────────────────────────────────────
{
  const emp = ativo("c", "Caio");
  const base = { "2038-01-03": "DOM", "2038-01-10": "DOM" };
  const co = { c: { ...base, "2038-01-06": "CO" } }; // CO não é folga: 04..09 = 6
  assert(alertsFor("2038-01", emp, (e, d) => (d > "2038-01-10" || d < "2038-01-03" ? "FOLGA" : co.c[d] || "")).length === 1, "CO não encerra a sequência");
  const falta = { c: { ...base, "2038-01-06": "FALTA" } };
  assert(alertsFor("2038-01", emp, (e, d) => (d > "2038-01-10" || d < "2038-01-03" ? "FOLGA" : falta.c[d] || "")).length === 1, "FALTA não encerra a sequência");
  for (const code of ["FÉRIAS", "ATESTADO", "LICENÇA", "SUSPENSÃO"]) {
    const map = { c: { ...base, "2038-01-06": code } };
    assert(alertsFor("2038-01", emp, (e, d) => (d > "2038-01-10" || d < "2038-01-03" ? "FOLGA" : map.c[d] || "")).length === 0, `${code} zera a contagem`);
  }
}

// ── 4. Vínculo ─────────────────────────────────────────────────────────────
{
  const admit = ativo("a", "Ana", { admissionDate: "2038-01-07" }); // 07..12 = 6
  const getCode = (e, d) => (d === "2038-01-13" || d >= "2038-01-14" ? "FOLGA" : "");
  const list = alertsFor("2038-01", admit, getCode);
  assert(list.length === 1 && list[0].start === "2038-01-07", "Contagem começa na admissão");
  const gone = { id: "g", name: "Gil", status: "Inativo", deactivatedAt: "2038-01-08", admissionDate: "2020-01-01" };
  assert(alertsFor("2038-01", gone, (e, d) => (d <= "2038-01-03" ? "FOLGA" : "")).length === 0, "Depois do desligamento não conta (04..08 = 5)");
}

// ── 5. Virada do mês ───────────────────────────────────────────────────────
{
  const emp = ativo("v", "Vera");
  // Folga em 26/12; 27/12 a 01/01 = 6 dias → alerta em janeiro, não em dezembro (01/01 é o 6º).
  const getCode = (e, d) => (d <= "2037-12-21" || d === "2037-12-26" || d >= "2038-01-02" ? "FOLGA" : "");
  const jan = alertsFor("2038-01", emp, getCode);
  assert(jan.length === 1 && jan[0].start === "2037-12-27", "Janeiro lê dezembro: sequência 27/12 a 01/01");
  assert(alertsFor("2037-12", emp, getCode).length === 0, "Dezembro: 27 a 31 = 5 dias, sem alerta");
}

// ── 6. Escala gerada pelo cadastro (AppData.getScaleCode) ──────────────────
const data = AppData.getCompanyData("Chez Pitu");
data.manualScale = {};
data.manualScaleMeta = {};
data.vacations = [];
data.absences = [];
data.holidays = [];
const fromCadastro = (employee) => {
  data.employees = [employee];
  return (e, d) => AppData.getScaleCode(e, d, data);
};
const v5x2 = (yearMonth, employee, getCode) => Scale5x2.validateMonth({ yearMonth, employees: [employee], getCode }).violations;
{
  // Rosana sem folga fixa vigente, domingos 1º+3º: 21–27/12 sem folga → 5x2 bloqueia (0 de 2) e alerta.
  const rosana = ativo("r", "Rosana Freitas", { doubleSundayOff: true, sundayOffWeeks: "1,3", fixedDay: "" });
  const getCode = fromCadastro(rosana);
  const viol = v5x2("2037-12", rosana, getCode).filter((v) => v.weekStart === "2037-12-21");
  assert(viol.length === 1 && viol[0].restDays === 0 && viol[0].missing === 2, "Caso Rosana: sem folga fixa + domingo 27/12 trabalhado → 0 de 2 (bloqueia)");
  assert(alertsFor("2037-12", rosana, getCode).filter((a) => a.start === "2037-12-21").length === 1, "Caso Rosana: também gera alerta de 6º dia");
}
{
  // Rosana com folga fixa, domingos 1º+3º, sem 2ª folga 5x2 → falta 1 (bloqueia).
  const rosana = ativo("r", "Rosana Freitas", { doubleSundayOff: true, sundayOffWeeks: "1,3", fixedDay: "Segunda-feira" });
  const viol = v5x2("2037-12", rosana, fromCadastro(rosana)).filter((v) => v.weekStart === "2037-12-21");
  assert(viol.length === 1 && viol[0].missing === 1, "Folga fixa sem 2ª folga 5x2, domingo trabalhado → falta 1 (bloqueia)");
}
{
  // Cadastro completo (folga fixa Quarta, 2ª folga Terça, domingos 1º+3º): 5x2 OK,
  // e desde 2026-11-29 a 2ª folga entra também na semana com DOM quando sem
  // ela seriam 6 dias seguidos (terça 29/12 vira FOLGA) → sem alerta 24–29/12.
  const emp = ativo("q", "Quitéria", {
    doubleSundayOff: true,
    sundayOffWeeks: "1,3",
    fixedDay: "Quarta-feira",
    secondFixedDayHistory: [{ day: "Terça-feira", from: "2026-12-21", extraSundays: [] }]
  });
  const getCode = fromCadastro(emp);
  assert(v5x2("2037-12", emp, getCode).length === 0 && v5x2("2038-01", emp, getCode).length === 0, "5x2 cumprida em dez e jan");
  const dez = alertsFor("2037-12", emp, getCode);
  assert(getCode(emp, "2037-12-29") === "FOLGA", "29/12 (terça, semana com DOM 03/01): 2ª folga entra para não passar de 5 dias");
  assert(!dez.some((item) => item.start === "2037-12-24" && item.end === "2037-12-29"), "Sem alerta do 6º dia em 24–29/12 (virada de semana corrigida)");
  assert(!alertsFor("2038-01", emp, getCode).some((item) => item.start === "2037-12-24"), "Mesma sequência não se repete em janeiro (excesso todo em dezembro)");
}

// ── 7. Só alerta: não altera a validação que bloqueia ──────────────────────
{
  const emp = ativo("s", "Sílvia");
  const getCode = (e, d) => (["2038-01-04", "2038-01-05"].includes(d) || d >= "2038-01-16" || d <= "2038-01-03" ? "FOLGA" : "");
  // 06/01 a 15/01 = 10 dias seguidos; semanas 04–10 (2 folgas) e 11–17 (16 e 17).
  assert(v5x2("2038-01", emp, getCode).length === 0, "5x2 sozinha aceita 10 dias seguidos (lacuna corrigida pelo alerta)");
  const list = alertsFor("2038-01", emp, getCode);
  assert(list.length === 1 && list[0].length === 10, "Alerta mostra os 10 dias seguidos");
}

// ── 8. Tela: alerta não bloqueia o salvar ──────────────────────────────────
{
  const src = fs.readFileSync(path.join(root, "js/escala.js"), "utf8");
  const save = src.slice(src.indexOf("function saveScaleDraft"), src.indexOf("function exportExcel"));
  assert(/validateConsecutive\(data\)/.test(save), "Salvar avalia o 6º dia");
  assert(!/consecutiveAlerts[^;]*return false/.test(save), "Salvar não retorna false por causa do 6º dia");
  assert(/renderConsecutiveBanner\(validateConsecutive\(data\)\)/.test(src), "Faixa de aviso na tela da escala");
  // 2026-11-29: nenhuma regra bloqueia o salvamento (5x2, domingos, cobertura, 6º dia).
  assert(!/return false/.test(save), "Salvar nunca retorna false por regra de escala");
  assert(!/show5x2ViolationsPopup|showSafetyPopup/.test(src), "Sem pop-ups de bloqueio na escala");
  assert(/sem as 2 folgas semanais da 5x2 \(só aviso\)/.test(save), "5x2 vira aviso no salvar");
  assert(/domingos intercalados \(só aviso\)/.test(save), "Domingos intercalados viram aviso no salvar");
}

console.log(`\nResultado: ${passed} passou, ${failed} falhou\n`);
process.exit(failed ? 1 : 0);
