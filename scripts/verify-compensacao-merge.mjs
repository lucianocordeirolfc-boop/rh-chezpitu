/**
 * Homologação: DATA ÚNICA de compensação também na sincronização entre PCs
 * (2026-11-30, caso Evania 10/09 — Independência e Aniversário de Búzios).
 *
 * Causa: o merge "preservava" a data do lado que ainda a tinha; um PC com cópia
 * antiga ressuscitava a data apagada/trocada e o mesmo dia ficava compensando
 * 2 feriados. Agora a data informada por último (carimbo compensationAt) vence.
 *
 * Somente FIXTURES em memória — nunca a base real.
 *  1. CO trocado de feriado no PC1 + PC2 com cópia antiga → sem data repetida,
 *     nas duas ordens de merge;
 *  2. data removida no PC1 não volta pela cópia antiga do PC2;
 *  3. troca de data mais nova vence a mais antiga (carimbos dos dois lados);
 *  4. sem carimbo nos dois lados → regra antiga intacta (não rebaixa Compensado);
 *  5. findDuplicateCompensationDates lista repetições já gravadas e só lê;
 *  6. a regra de entrada continua: CO em data já usada é recusado.
 *
 * Uso: node scripts/verify-compensacao-merge.mjs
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

function loadSandbox() {
  const store = {};
  const ctx = {
    document: { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null },
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; }
    },
    console: { log() {}, warn() {}, error: console.error, info() {} },
    setTimeout, clearTimeout, queueMicrotask: (fn) => fn(),
    Date, JSON, Math, Object, Array, Set, Map, String, Number, Promise, Error, RegExp,
    parseInt, parseFloat, isNaN, isFinite, undefined, navigator: { onLine: true },
    AppAuth: { isLoggedIn: () => true, getUser: () => ({ email: "op@teste.com" }) }
  };
  ctx.window = ctx;
  const sandbox = vm.createContext(ctx);
  for (const file of ["js/import-utils.js", "js/data.js", "js/scale-rules.js"]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), sandbox, { filename: file });
  }
  return sandbox.AppData;
}

const clone = (v) => JSON.parse(JSON.stringify(v));
const PG = "Pengold";
const EMP = "ev";
const IND = { id: "hInd", name: "Independência", date: "2030-09-07" };
const BUZ = { id: "hBuz", name: "Aniversário de Búzios", date: "2030-11-12" };

function setup(A) {
  const d = A.getCompanyData(PG);
  d.employees = [{ id: EMP, name: "EVANIA TESTE", status: "Ativo", admissionDate: "2019-01-01", fixedDay: "Segunda-feira", company: PG }];
  d.manualScale = {};
  d.manualScaleMeta = {};
  d.vacations = [];
  d.absences = [];
  d.holidays = [
    { ...IND, updatedAt: 1, workedEmployees: [{ employeeId: EMP, origin: "Manual", status: "Pendente", compensationDate: "", scheduledCoDate: "" }] },
    { ...BUZ, updatedAt: 1, workedEmployees: [{ employeeId: EMP, origin: "Manual", status: "Pendente", compensationDate: "", scheduledCoDate: "" }] }
  ];
  A.state.calendarHolidays = [];
  return d;
}
const itemOf = (list, id) => list.find((h) => h.id === id).workedEmployees.find((i) => i.employeeId === EMP);

console.log("\n=== HOMOLOGAÇÃO: data única de compensação na sincronização ===\n");
const A = loadSandbox();
const d = setup(A);

console.log("[1] CO trocado de feriado + cópia antiga em outro PC");
// PC2 (cópia antiga): CO de 15/09 lançado no Independência.
assert(!A.setManualScale(EMP, "2030-09-15", "CO", IND.id, PG)?.blocked, "CO 15/09 → Independência");
const stalePc2 = clone(d.holidays);
assert(itemOf(stalePc2, IND.id).compensationDate === "2030-09-15", "PC2 guarda Independência compensado em 15/09");
// PC1: o mesmo CO passa para Aniversário de Búzios.
const moved = A.setManualScale(EMP, "2030-09-15", "CO", BUZ.id, PG);
assert(!moved?.blocked, "PC1 troca o CO 15/09 para Aniversário de Búzios");
assert(itemOf(d.holidays, IND.id).compensationDate === "" && itemOf(d.holidays, BUZ.id).compensationDate === "2030-09-15",
  "no PC1 só Búzios fica com 15/09");
for (const [label, merged] of [
  ["PC1 local + PC2 remoto", A.mergeHolidayLists(clone(d.holidays), clone(stalePc2))],
  ["PC2 local + PC1 remoto", A.mergeHolidayLists(clone(stalePc2), clone(d.holidays))]
]) {
  assert(itemOf(merged, IND.id).compensationDate === "" && !itemOf(merged, IND.id).linkedFromScale,
    `${label}: Independência NÃO volta a ter 15/09`);
  assert(itemOf(merged, BUZ.id).compensationDate === "2030-09-15", `${label}: Búzios fica com 15/09`);
  const fake = { holidays: merged, employees: d.employees };
  assert(A.findDuplicateCompensationDates(fake).length === 0, `${label}: nenhuma data repetida`);
}

console.log("\n[2] Data removida não volta");
const beforeRemoval = clone(d.holidays);
A.setManualScale(EMP, "2030-09-15", "__AUTO__", "", PG);
assert(itemOf(d.holidays, BUZ.id).compensationDate === "" && itemOf(d.holidays, BUZ.id).compensationAction === "removida",
  "CO retirado: Búzios sem data, carimbo 'removida'");
for (const [label, merged] of [
  ["local novo + remoto antigo", A.mergeHolidayLists(clone(d.holidays), clone(beforeRemoval))],
  ["local antigo + remoto novo", A.mergeHolidayLists(clone(beforeRemoval), clone(d.holidays))]
]) {
  assert(itemOf(merged, BUZ.id).compensationDate === "" && itemOf(merged, BUZ.id).scheduledCoDate === "",
    `${label}: data removida não ressuscita`);
}

console.log("\n[3] Troca de data: a mais nova vence");
const older = { ...IND, updatedAt: 1, workedEmployees: [{ employeeId: EMP, status: "Agendado", compensationDate: "2030-10-01", scheduledCoDate: "2030-10-01", compensationAt: 100, compensationBy: "a@pc1", compensationVia: "Controle de Feriados", compensationAction: "lançada" }] };
const newer = { ...IND, updatedAt: 1, workedEmployees: [{ employeeId: EMP, status: "Agendado", compensationDate: "2030-10-08", scheduledCoDate: "2030-10-08", compensationAt: 200, compensationBy: "b@pc2", compensationVia: "Controle de Feriados", compensationAction: "alterada" }] };
for (const merged of [A.mergeHolidayLists([clone(older)], [clone(newer)]), A.mergeHolidayLists([clone(newer)], [clone(older)])]) {
  const it = merged[0].workedEmployees[0];
  assert(it.compensationDate === "2030-10-08" && it.scheduledCoDate === "2030-10-08" && it.compensationBy === "b@pc2",
    "data e autor da alteração mais nova");
}

console.log("\n[4] Sem carimbo: regra antiga intacta");
const legacyComp = { ...IND, updatedAt: 1, workedEmployees: [{ employeeId: EMP, status: "Compensado", compensationDate: "2020-01-10", scheduledCoDate: "2020-01-10" }] };
const legacyEmpty = { ...IND, updatedAt: 1, workedEmployees: [{ employeeId: EMP, status: "Pendente", compensationDate: "", scheduledCoDate: "" }] };
for (const merged of [A.mergeHolidayLists([clone(legacyComp)], [clone(legacyEmpty)]), A.mergeHolidayLists([clone(legacyEmpty)], [clone(legacyComp)])]) {
  const it = merged[0].workedEmployees[0];
  assert(it.compensationDate === "2020-01-10" && /compens/i.test(it.status), "Compensado antigo sem carimbo não é rebaixado");
}

console.log("\n[5] Aviso de repetições já gravadas");
const legacyData = {
  employees: d.employees,
  holidays: [
    { ...IND, workedEmployees: [{ employeeId: EMP, status: "Compensado", compensationDate: "2030-09-10" }] },
    { ...BUZ, workedEmployees: [{ employeeId: EMP, status: "Compensado", compensationDate: "2030-09-10", linkedFromScale: true }] }
  ]
};
const snapshot = JSON.stringify(legacyData);
const dups = A.findDuplicateCompensationDates(legacyData);
assert(dups.length === 1 && dups[0].date === "2030-09-10" && dups[0].holidays.length === 2 && dups[0].employeeName === "EVANIA TESTE",
  "lista o funcionário, a data e os 2 feriados");
assert(dups[0].holidays[1].fromScale === true, "indica qual vem do CO da escala");
assert(JSON.stringify(legacyData) === snapshot, "só lê: nada alterado");

console.log("\n[6] Regra de entrada continua");
const dd = setup(A);
// Independência compensado em 20/09 informado no Controle de Feriados (sem CO).
const indItem = dd.holidays.find((h) => h.id === IND.id).workedEmployees[0];
indItem.compensationDate = "2030-09-20";
indItem.scheduledCoDate = "2030-09-20";
const conflict = A.findCompensationDateConflict(dd, EMP, "2030-09-20", { excludeHolidayId: BUZ.id });
assert(Boolean(conflict) && conflict.holiday.id === IND.id, "data já usada por outro feriado é detectada");
assert(/já está cadastrada com o vínculo do feriado Independência/.test(A.compensationDateConflictMessage("2030-09-20", conflict)),
  "mensagem de aviso cita o feriado que já usa a data");
const second = A.setManualScale(EMP, "2030-09-20", "CO", BUZ.id, PG);
assert(second?.blocked === true && /já está cadastrada/.test(second.coWarning || ""), "Escala recusa CO na mesma data para outro feriado");
assert(dd.holidays.find((h) => h.id === BUZ.id).workedEmployees[0].compensationDate === "" && indItem.compensationDate === "2030-09-20",
  "nada gravado: Independência continua com 20/09 e Búzios sem data");

console.log(`\n${passed} passou, ${failed} falhou\n`);
process.exit(failed ? 1 : 0);
