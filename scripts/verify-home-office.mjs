/**
 * Código HO (Home Office) na Escala — desde 2026-12-18.
 * Regra: dia TRABALHADO em tudo (feriado, 5x2, dias seguidos, cobertura),
 * só não dá direito a vale-transporte.
 *
 * Módulos verdadeiros, base 100% em memória (fixtures) — nunca a produção.
 * Uso: node scripts/verify-home-office.mjs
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

const store = {};
const ctx = {
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  },
  console, setTimeout, clearTimeout,
  queueMicrotask: (fn) => fn(),
  navigator: { onLine: true },
  addEventListener() {},
  document: { addEventListener() {} }
};
ctx.window = ctx;
const sandbox = vm.createContext(ctx);
for (const file of ["js/import-utils.js", "js/data.js", "js/scale-rules.js", "js/scale-5x2.js", "js/vale-transporte.js"]) {
  vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), sandbox, { filename: file });
}
const { AppData: A, Scale5x2, ScaleRules, ValeTransporteModule } = sandbox;

console.log("\n=== TESTE: Escala — código HO (Home Office) ===\n");

console.log("[1] Código");
assert(A.SCALE_CODES.some((c) => c.code === "HO" && /Home Office/.test(c.label)), "HO está na lista de códigos da Escala");
assert(A.isWorkedScaleCode("HO") && ScaleRules.isScaleCodeWorked("HO", A.state), "HO conta como dia trabalhado");
assert(!A.isVtScaleCode("HO") && !A.VT_WORKED_CODES.has("HO"), "HO não dá direito a VT");
const worked = A.SCALE_CODES.map((c) => c.code).filter((c) => c !== "HO");
assert(worked.every((c) => A.isVtScaleCode(c) === A.isWorkedScaleCode(c)), "Demais códigos: VT igual a antes (trabalhado = recebe)");
assert(!A.COVERAGE_CODES.includes("HO"), "HO não é código de posto com cobertura");

console.log("[2] Vale-transporte");
const company = "Chez Pitu";
const data = A.getCompanyData(company);
const emp = { id: "e-ana", name: "Ana Fixture", status: "Ativo", admissionDate: "2020-01-01", vtDaily: 10 };
data.employees = [emp];
data.holidays = [];
data.vacations = [];
data.absences = [];
data.manualScale = {};
const vt = () => ValeTransporteModule.buildReceipts("2027-01", data, company)[0];
const antes = vt();
data.manualScale["e-ana|2027-01-05"] = "HO";
data.manualScale["e-ana|2027-01-06"] = { code: "HO" };
assert(A.getScaleCode(emp, "2027-01-05", data) === "HO" && A.getScaleCode(emp, "2027-01-06", data) === "HO", "HO lançado na Escala é lido nos dois formatos");
const depois = vt();
assert(antes.workedDays - depois.workedDays === 2, `2 dias HO tiram 2 dias de VT (${antes.workedDays} → ${depois.workedDays})`);
assert(antes.total - depois.total === 20, `Valor cai R$ 20 (${antes.total} → ${depois.total})`);
data.manualScale["e-ana|2027-01-06"] = "MN";
assert(vt().workedDays === antes.workedDays - 1, "Trocar HO por turno comum devolve o VT do dia");

console.log("[3] Regras da escala iguais às do dia trabalhado");
const run = (code) => {
  const getCode = (_e, d) => (d >= "2027-01-04" && d <= "2027-01-14" ? code : "FOLGA");
  return {
    month: Scale5x2.evaluateFlexMonth(emp, "2027-01", getCode),
    seguidos: Scale5x2.consecutiveWorkAlerts({ yearMonth: "2027-01", employees: [emp], getCode })
  };
};
assert(JSON.stringify(run("HO")) === JSON.stringify(run("MN")), "Folgas do mês e dias seguidos: HO idêntico ao turno MN");
assert(run("HO").seguidos.length > 0, "Sequência de HO gera o alerta de dias seguidos");
assert(run("HO").month.paidFolgas === 0, "HO não é folga trabalhada (FT)");
const feriado = { id: "h1", name: "Feriado Fixture", date: "2027-01-05", workedEmployees: [] };
const item = { employeeId: "e-ana", autoCreated: true, origin: "Automático pela escala", status: "Pendente" };
data.holidays = [{ ...feriado, workedEmployees: [item] }];
assert(A.isWorkedEntryVisibleInHistory(data.holidays[0], item, data), "Feriado em HO = feriado trabalhado (direito à compensação)");

console.log(`\nResultado: ${passed} OK, ${failed} falha(s)\n`);
process.exit(failed ? 1 : 0);
