/**
 * Domingos adicionais da 5x2 só com "Domingos alternados" marcado (2026-11-30).
 *
 * Caso Claudiana: cadastro com 3º domingo e "Domingos alternados" DESMARCADO,
 * mas a escala de dez/2026 trazia também o 4º domingo — vinha do domingo
 * adicional (`extraSundays`) gravado pela sugestão 5x2 quando o regime estava
 * marcado. Regra: 2 domingos de folga no mês só com o regime alternado
 * vigente na data; sem ele, o adicional só vale para quem não tem domingo no
 * cadastro (no máximo 1). O histórico gravado não é alterado.
 *
 * Fixtures em memória — nunca a base de produção.
 * Uso: node scripts/verify-domingo-extra-sem-alternado.mjs
 */
import vm from "node:vm";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let passed = 0;
let failed = 0;
function assert(cond, msg) {
  if (cond) { passed += 1; console.log(`  ✓ ${msg}`); }
  else { failed += 1; console.error(`  ✗ FALHOU: ${msg}`); }
}

function load(fakeToday) {
  const store = {};
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...args) {
      if (args.length) super(...args);
      else super(`${fakeToday}T12:00:00`);
    }
    static now() { return new RealDate(`${fakeToday}T12:00:00`).getTime(); }
  }
  const ctx = {
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    console, setTimeout, clearTimeout, queueMicrotask: (fn) => fn(),
    Date: FakeDate, JSON, Math, Object, Array, Set, Map, String, Number, parseInt, parseFloat, isNaN, undefined,
    navigator: { onLine: true }
  };
  ctx.window = ctx;
  const sandbox = vm.createContext(ctx);
  for (const file of ["js/import-utils.js", "js/data.js", "js/scale-rules.js", "js/scale-5x2.js"]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), sandbox, { filename: file });
  }
  return sandbox;
}

const CO = "Chez Pitu";
const { AppData } = load("2026-11-30");
const data = AppData.getCompanyData(CO);
data.employees = [];
data.manualScale = {};
data.vacations = [];
data.absences = [];
data.holidays = [];

const base = {
  cpf: "", ctps: "1", role: "Camareira", department: "GOVERNANÇA", status: "Ativo",
  admissionDate: "2024-01-01", fixedDay: "Segunda-feira", defaultShift: "07h às 15:20h", vtDaily: 10
};
const code = (emp, date) => AppData.getScaleCode(emp, date, data);

console.log("\n=== TESTE: domingo adicional só com 'Domingos alternados' ===\n");

// ── 1. Caso Claudiana: 3º domingo, regime desmarcado, adicional "4" gravado ──
{
  const emp = {
    ...base, id: "emp-claud", name: "Claudiana Fixture", sundayOffWeeks: "3", doubleSundayOff: "false",
    secondFixedDayHistory: [{ day: "Quarta-feira", from: "2026-12-21", extraSundays: ["4"] }]
  };
  data.employees.push(emp);
  assert(code(emp, "2026-12-20") === "DOM", "Dez/2026: 3º domingo (20/12) é DOM");
  assert(code(emp, "2026-12-27") !== "DOM", `Dez/2026: 4º domingo (27/12) NÃO é DOM (obtido "${code(emp, "2026-12-27")}")`);
  assert(code(emp, "2026-12-23") === "FOLGA", "Semana 21–27/12 sem domingo de folga: quarta 23/12 recebe a 2ª folga");
  assert(code(emp, "2027-01-24") !== "DOM" && code(emp, "2027-01-17") === "DOM", "Jan/2027: só o 3º domingo (17/01)");
  assert(AppData.sundayOffWeeksForDate(emp, "2026-12-27").join() === "3", "sundayOffWeeksForDate = só o 3º");
  assert(emp.secondFixedDayHistory[0].extraSundays.join() === "4", "Histórico gravado não é alterado");
  const dec = ["06", "13", "20", "27"].filter((d) => code(emp, `2026-12-${d}`) === "DOM");
  assert(dec.length === 1, `Dez/2026 tem 1 domingo de folga (obtido ${dec.length})`);
}

// ── 2. Regime alternado marcado: 2 domingos continuam ────────────────────────
{
  const emp = {
    ...base, id: "emp-alt", name: "Alternada Fixture", sundayOffWeeks: "2", doubleSundayOff: "true",
    secondFixedDayHistory: [{ day: "Quarta-feira", from: "2026-12-21", extraSundays: ["4"] }]
  };
  data.employees.push(emp);
  assert(code(emp, "2026-12-13") === "DOM" && code(emp, "2026-12-27") === "DOM", "Alternado: 2º e 4º domingos de dez/2026 DOM");
}

// ── 3. Sem domingo no cadastro e sem regime: recebe 1 (Lei 10.101) ──────────
{
  const emp = {
    ...base, id: "emp-sem", name: "Sem Domingo Fixture", sundayOffWeeks: "", doubleSundayOff: "false",
    secondFixedDayHistory: [{ day: "Quarta-feira", from: "2026-12-21", extraSundays: ["2", "4"] }]
  };
  data.employees.push(emp);
  const jan = ["03", "10", "17", "24", "31"].filter((d) => code(emp, `2027-01-${d}`) === "DOM");
  assert(jan.join() === "10", `Sem regime e sem domingo no cadastro: só 1 adicional (obtido ${jan.join() || "nenhum"})`);
}

// ── 4. Desmarcar no cadastro vale da data em diante (histórico) ──────────────
{
  let emp = AppData.upsertEmployee({
    ...base, id: "emp-toggle", name: "Toggle Fixture", sundayOffWeeks: "1,3", doubleSundayOff: "true", notes: ""
  }, CO);
  emp = AppData.upsertEmployee({ ...emp, secondExtraSundays: "" }, CO);
  emp.secondFixedDayHistory = [{ day: "Quarta-feira", from: "2026-12-21", extraSundays: ["3"] }];
  emp = AppData.upsertEmployee({ ...emp, sundayOffWeeks: "1", doubleSundayOff: "false" }, CO);
  assert(code(emp, "2027-02-07") === "DOM", "Após desmarcar: 1º domingo de fev/2027 DOM");
  assert(code(emp, "2027-02-21") !== "DOM", "Após desmarcar: 3º domingo (adicional) não é mais DOM");
}

console.log(`\nResultado: ${passed} OK, ${failed} falha(s)\n`);
process.exit(failed ? 1 : 0);
