/**
 * Homologação: auto-vínculo dos FERIADOS FUTUROS (2026-11-30).
 *
 * Caso real: feriados de 2027 da Pengold sem nenhum funcionário vinculado. O
 * auto-vínculo só rodava em mês com escala lançada e só quando o mês era
 * aberto na Escala.
 *
 * Cobre (somente FIXTURES em memória — nunca a base real):
 *  1. mês FUTURO sem escala lançada → vincula quem trabalha pelo padrão do
 *     cadastro; folga fixa, férias e inativo NÃO são vinculados;
 *  2. mês PASSADO sem escala lançada continua travado (ninguém vinculado);
 *  3. idempotente (2ª rodada não cria nada) e não altera vínculo existente
 *     (manual / compensado);
 *  4. respeita vínculo excluído (tombstone) e feriado excluído;
 *  5. vale para as duas empresas, cada uma com seus funcionários;
 *  6. vínculo automático futuro some da relação se o padrão passar a marcar
 *     folga (nada apagado) e vínculo com compensação continua visível;
 *  7. não grava escala, férias nem cadastro.
 *
 * Uso: node scripts/verify-feriados-futuros-autovinculo.mjs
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
    Date, JSON, Math, Object, Array, Set, Map, String, Number,
    parseInt, parseFloat, isNaN, undefined, navigator: { onLine: true }
  };
  ctx.window = ctx;
  const sandbox = vm.createContext(ctx);
  for (const file of ["js/import-utils.js", "js/data.js", "js/scale-rules.js"]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), sandbox, { filename: file });
  }
  return sandbox.AppData;
}

const PG = "Pengold";
const CP = "Chez Pitu";
// Datas longe de "hoje" para o teste não depender do dia em que roda.
const FUT = "2030-04-17"; // quarta-feira
const FUT2 = "2030-09-03"; // terça-feira
const PAST = "2020-04-15"; // quarta-feira (mês passado sem escala)

function setup(A) {
  A.state.calendarHolidays = [];
  const pg = A.getCompanyData(PG);
  pg.employees = [
    { id: "p1", name: "ANA TRABALHA", status: "Ativo", admissionDate: "2019-01-01", fixedDay: "Segunda-feira" },
    { id: "p2", name: "BRUNO FOLGA QUARTA", status: "Ativo", admissionDate: "2019-01-01", fixedDay: "Quarta-feira" },
    { id: "p3", name: "CAIO FERIAS", status: "Ativo", admissionDate: "2019-01-01", fixedDay: "Segunda-feira" },
    { id: "p4", name: "DORA INATIVA", status: "Inativo", admissionDate: "2019-01-01", fixedDay: "Segunda-feira" },
    { id: "p5", name: "EDU TOMBSTONE", status: "Ativo", admissionDate: "2019-01-01", fixedDay: "Segunda-feira" }
  ];
  pg.manualScale = {};
  pg.absences = [];
  pg.vacations = [{ id: "v1", employeeId: "p3", startDate: "2030-04-10", endDate: "2030-04-25" }];
  pg.holidays = [
    { id: "hf", name: "Tiradentes Teste", date: FUT, workedEmployees: [] },
    { id: "hf2", name: "Feriado Manual", date: FUT2, workedEmployees: [
      { employeeId: "p2", origin: "Manual", autoCreated: false, status: "Agendado", compensationDate: "2030-10-01", scheduledCoDate: "2030-10-01" }
    ] },
    { id: "hp", name: "Passado Teste", date: PAST, workedEmployees: [] }
  ];
  const cp = A.getCompanyData(CP);
  cp.employees = [{ id: "c1", name: "CELIA CP", status: "Ativo", admissionDate: "2019-01-01", fixedDay: "Domingo" }];
  cp.manualScale = {};
  cp.absences = [];
  cp.vacations = [];
  cp.holidays = [{ id: "cf", name: "Tiradentes Teste", date: FUT, workedEmployees: [] }];
  A.state.workedLinkTombstones = { [PG]: {} };
  A.state.workedLinkTombstones[PG][`${FUT}|tiradentes teste|p5`] = Date.now();
}

const ids = (holiday) => (holiday.workedEmployees || []).map((item) => item.employeeId).sort();

console.log("\n=== HOMOLOGAÇÃO: auto-vínculo dos feriados futuros ===\n");
const A = loadSandbox();
setup(A);
const pg = A.getCompanyData(PG);
const cp = A.getCompanyData(CP);
const untouched = () => JSON.stringify({
  s: [pg.manualScale, cp.manualScale],
  v: [pg.vacations, cp.vacations],
  e: [pg.employees, cp.employees]
});
const before = untouched();
const tombBefore = JSON.stringify(A.state.workedLinkTombstones);

console.log("[1] Mês futuro sem escala lançada");
assert(A.monthUsesScaleForHolidays(FUT.slice(0, 7), pg) === true, "mês futuro usa o padrão do cadastro");
assert(A.monthUsesScaleForHolidays(PAST.slice(0, 7), pg) === false, "mês passado sem escala continua travado");
const created = A.syncFutureHolidayAutoLinks({ save: false });
const hf = pg.holidays.find((h) => h.id === "hf");
assert(ids(hf).join(",") === "p1", `só quem trabalha é vinculado (obtido: ${ids(hf).join(",") || "nenhum"})`);
assert(!ids(hf).includes("p2"), "folga fixa no dia → não vinculado");
assert(!ids(hf).includes("p3"), "férias no dia → não vinculado");
assert(!ids(hf).includes("p4"), "inativo → não vinculado");
const auto = hf.workedEmployees[0];
assert(auto.autoCreated === true && auto.origin === "Automático pela escala" && auto.company === PG,
  "vínculo criado como automático da empresa certa");
assert(auto.status === "Pendente" && !auto.compensationDate, "nasce Pendente, sem compensação");

console.log("\n[2] Mês passado sem escala");
assert(ids(pg.holidays.find((h) => h.id === "hp")).length === 0, "feriado passado sem escala: ninguém vinculado");

console.log("\n[3] Idempotência e vínculos existentes");
const hf2 = pg.holidays.find((h) => h.id === "hf2");
assert(ids(hf2).join(",") === "p1,p2,p3,p5", `feriado com vínculo manual ganha os que faltam (obtido: ${ids(hf2).join(",")})`);
const manual = hf2.workedEmployees.find((item) => item.employeeId === "p2");
assert(manual.origin === "Manual" && manual.status === "Agendado" && manual.compensationDate === "2030-10-01",
  "vínculo manual/agendado intacto");
assert(hf2.workedEmployees.filter((item) => item.employeeId === "p2").length === 1, "sem duplicar quem já estava vinculado");
assert(A.syncFutureHolidayAutoLinks({ save: false }) === 0, "2ª rodada não cria nada");
assert(created === 5, `total criado na 1ª rodada = 5 (obtido: ${created})`);

console.log("\n[4] Exclusões respeitadas");
assert(!ids(hf).includes("p5"), "vínculo excluído (tombstone) não volta");
assert(JSON.stringify(A.state.workedLinkTombstones) === tombBefore, "tombstones intactos");
pg.holidays.push({ id: "hd", name: "Excluido Teste", date: FUT, isDeleted: true, workedEmployees: [] });
A.syncFutureHolidayAutoLinks({ save: false });
assert(ids(pg.holidays.find((h) => h.id === "hd")).length === 0, "feriado excluído não recebe vínculo");

console.log("\n[5] Duas empresas");
const cf = cp.holidays.find((h) => h.id === "cf");
assert(ids(cf).join(",") === "c1", "Chez Pitu vincula os seus funcionários");
assert(!ids(hf).includes("c1") && !ids(cf).includes("p1"), "sem cruzar funcionários entre empresas");

console.log("\n[6] Vínculo futuro x mudança de folga");
assert(A.isWorkedEntryVisibleInHistory(hf, auto, pg) === true, "vínculo automático visível enquanto o padrão marca trabalho");
pg.manualScale[`p1|${FUT}`] = "FOLGA";
assert(A.isWorkedEntryVisibleInHistory(hf, auto, pg) === false, "escala passa a marcar FOLGA → some da relação");
assert(hf.workedEmployees.includes(auto), "nada apagado: o vínculo continua na base");
const manualVisible = A.isWorkedEntryVisibleInHistory(hf2, manual, pg);
pg.manualScale[`p2|${FUT2}`] = "FOLGA";
assert(manualVisible && A.isWorkedEntryVisibleInHistory(hf2, manual, pg), "vínculo manual com compensação continua visível");
delete pg.manualScale[`p1|${FUT}`];
delete pg.manualScale[`p2|${FUT2}`];
assert(A.isWorkedEntryVisibleInHistory(hf, auto, pg) === true, "escala volta a trabalho → reaparece");

console.log("\n[7] Só cria vínculo");
assert(untouched() === before, "escala, férias e cadastro intactos");

console.log(`\n${passed} passou, ${failed} falhou\n`);
process.exit(failed ? 1 : 0);
