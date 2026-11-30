/**
 * REGRA IMUTÁVEL (2026-11-30): feriado já compensado não se apaga.
 *
 * Pedido do usuário (caso Raquel: compensações registradas que sumiram):
 * vínculo com folga compensatória JÁ TIRADA nunca é excluído, nunca perde a
 * data de compensação e nunca perde a ligação com o CO da escala — por nenhum
 * caminho. Agendado (data futura) e Pendente continuam editáveis.
 *
 * Cobre:
 *  - Excluir vínculo: compensado (com data ou só status) recusa; pendente e
 *    agendado continuam podendo sair;
 *  - escala: trocar/apagar CO passado que compensou feriado é bloqueado (o CO
 *    e o vínculo ficam); CO futuro (agendado) pode ser trocado;
 *  - religar CO a feriado já compensado em outra data é recusado;
 *  - reconciliação na carga não sobrescreve compensação de outra data;
 *  - tombstone de vínculo não remove vínculo compensado;
 *  - merge com outro PC (cópia sem compensação) não rebaixa o status;
 *  - excluir funcionário (janela de 24h) com feriado compensado é recusado.
 *
 * Fixtures em memória — nunca a base de produção.
 * Uso: node scripts/verify-feriado-compensado-imutavel.mjs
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

const TODAY = "2026-11-30";
function load() {
  const store = {};
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...args) {
      if (args.length) super(...args);
      else super(`${TODAY}T12:00:00`);
    }
    static now() { return new RealDate(`${TODAY}T12:00:00`).getTime(); }
  }
  const ctx = {
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    console: { ...console, log() {}, info() {}, warn() {} },
    setTimeout, clearTimeout, queueMicrotask: (fn) => fn(),
    Date: FakeDate, JSON, Math, Object, Array, Set, Map, String, Number, parseInt, parseFloat, isNaN, undefined,
    navigator: { onLine: true }
  };
  ctx.window = ctx;
  const sb = vm.createContext(ctx);
  for (const file of ["js/import-utils.js", "js/data.js", "js/scale-rules.js", "js/scale-5x2.js"]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), sb, { filename: file });
  }
  return sb.AppData;
}

const CO = "Chez Pitu";
const fixture = () => ({
  employees: [
    { id: "raq", name: "Raquel Fixture", status: "Ativo", admissionDate: "2020-01-01", fixedDay: "Sábado", department: "RESERVAS" },
    { id: "fer", name: "Fernando Fixture", status: "Ativo", admissionDate: "2020-01-01", fixedDay: "Quinta-feira", department: "MANUTENÇÃO" },
    { id: "pen", name: "Pendente Fixture", status: "Ativo", admissionDate: "2020-01-01", fixedDay: "Segunda-feira", department: "RECEPÇÃO" }
  ],
  manualScale: {
    "raq|2026-06-14": { code: "CO", linkedHolidayId: "h-corpus" },
    "fer|2026-12-10": { code: "CO", linkedHolidayId: "h-cons" },
    "fer|2026-08-23": { code: "CO", linkedHolidayId: "h-trab" }
  },
  manualScaleMeta: {},
  vacations: [],
  absences: [],
  holidays: [
    { id: "h-tira", name: "Tiradentes", date: "2026-04-21", workedEmployees: [
      { employeeId: "raq", compensationDate: "2026-05-10", scheduledCoDate: "2026-05-10", status: "Compensado", autoCreated: true, origin: "Automático pela escala" },
      { employeeId: "pen", compensationDate: "", status: "Pendente", autoCreated: false, origin: "Manual" }
    ] },
    { id: "h-jorge", name: "São Jorge", date: "2026-04-23", workedEmployees: [
      { employeeId: "raq", compensationDate: "", status: "Compensado", autoCreated: false, origin: "Manual" }
    ] },
    { id: "h-corpus", name: "Corpus Christi", date: "2026-06-04", workedEmployees: [
      { employeeId: "raq", compensationDate: "2026-06-14", scheduledCoDate: "2026-06-14", scaleCoDate: "2026-06-14", linkedFromScale: true, linkedHolidayId: "h-corpus", status: "Compensado" }
    ] },
    { id: "h-trab", name: "Trabalhador", date: "2026-05-01", workedEmployees: [
      { employeeId: "fer", compensationDate: "2026-08-23", scheduledCoDate: "2026-08-23", scaleCoDate: "2026-08-23", linkedFromScale: true, linkedHolidayId: "h-trab", status: "Compensado" }
    ] },
    { id: "h-cons", name: "Consciência Negra", date: "2026-11-20", workedEmployees: [
      { employeeId: "fer", compensationDate: "2026-12-10", scheduledCoDate: "2026-12-10", scaleCoDate: "2026-12-10", linkedFromScale: true, linkedHolidayId: "h-cons", status: "Agendado" },
      { employeeId: "pen", compensationDate: "2026-12-15", scheduledCoDate: "2026-12-15", status: "Agendado" }
    ] }
  ]
});

function setup() {
  const A = load();
  const data = A.getCompanyData(CO);
  Object.assign(data, fixture());
  return { A, data };
}
const itemOf = (data, holidayId, employeeId) =>
  data.holidays.find((h) => h.id === holidayId)?.workedEmployees.find((i) => i.employeeId === employeeId);

console.log("\n=== TESTE: feriado já compensado é imutável ===\n");

// ── 1. Predicado ─────────────────────────────────────────────────────────────
{
  const { A, data } = setup();
  assert(A.isWorkedLinkCompensated(itemOf(data, "h-tira", "raq"), "2026-04-21"), "Compensado com data passada → travado");
  assert(A.isWorkedLinkCompensated(itemOf(data, "h-jorge", "raq"), "2026-04-23"), "Status Compensado sem data → travado");
  assert(!A.isWorkedLinkCompensated(itemOf(data, "h-cons", "pen"), "2026-11-20"), "Agendado (data futura) → livre");
  assert(!A.isWorkedLinkCompensated(itemOf(data, "h-tira", "pen"), "2026-04-21"), "Pendente → livre");
}

// ── 2. Excluir vínculo ──────────────────────────────────────────────────────
{
  const { A, data } = setup();
  const archiveBefore = (A.state.deletedArchive || []).length;
  assert(A.removeWorkedEmployeeFromHoliday("h-tira", "raq", { company: CO, save: false }) === false, "Excluir vínculo compensado (Tiradentes) é recusado");
  assert(itemOf(data, "h-tira", "raq")?.compensationDate === "2026-05-10", "Vínculo e data de compensação continuam");
  assert(A.removeWorkedEmployeeFromHoliday("h-jorge", "raq", { company: CO, save: false }) === false, "Excluir vínculo com status Compensado sem data é recusado");
  assert((A.state.deletedArchive || []).length === archiveBefore, "Nada foi para a lixeira");
  assert(!A.state.workedLinkTombstones?.[CO] || !Object.keys(A.state.workedLinkTombstones[CO]).some((k) => k.includes("raq")), "Nenhum tombstone gravado");
  assert(A.removeWorkedEmployeeFromHoliday("h-tira", "pen", { company: CO, save: false }) === true, "Pendente continua podendo ser excluído (vai para a lixeira)");
  assert(A.removeWorkedEmployeeFromHoliday("h-cons", "pen", { company: CO, save: false }) === true, "Agendado (futuro) continua podendo ser excluído");
}

// ── 3. Escala: CO passado que compensou feriado ─────────────────────────────
{
  const { A, data } = setup();
  const r = A.applyManualScaleBatch([{ employeeId: "raq", date: "2026-06-14", code: "FOLGA" }], CO);
  assert(r.warnings.some((w) => w.includes("regra imutável")), "Trocar CO de 14/06 (compensou Corpus Christi) por FOLGA → bloqueado com aviso");
  const entry = data.manualScale["raq|2026-06-14"];
  assert(entry?.code === "CO" && entry.linkedHolidayId === "h-corpus", "CO de 14/06 continua na escala ligado ao feriado");
  assert(itemOf(data, "h-corpus", "raq")?.compensationDate === "2026-06-14" && itemOf(data, "h-corpus", "raq")?.linkedFromScale === true, "Vínculo continua compensado e ligado à escala");
  const r2 = A.applyManualScaleBatch([{ employeeId: "raq", date: "2026-06-14", code: "__AUTO__" }], CO);
  assert(r2.warnings.length && data.manualScale["raq|2026-06-14"]?.code === "CO", "Limpar o lançamento (automático) também é bloqueado");
  const r3 = A.applyManualScaleBatch([{ employeeId: "fer", date: "2026-08-23", code: "CO", linkedHolidayId: "h-cons" }], CO);
  assert(r3.warnings.length && data.manualScale["fer|2026-08-23"]?.linkedHolidayId === "h-trab", "Trocar o feriado de um CO passado é bloqueado");
  // CO futuro (Agendado) continua editável.
  const r4 = A.applyManualScaleBatch([{ employeeId: "fer", date: "2026-12-10", code: "FOLGA" }], CO);
  assert(!r4.warnings.some((w) => w.includes("regra imutável")) && data.manualScale["fer|2026-12-10"] === "FOLGA", "CO futuro (agendado) pode ser trocado");
  assert(!itemOf(data, "h-cons", "fer")?.compensationDate, "…e o agendamento é desfeito normalmente");
}

// ── 4. Religar CO a feriado já compensado em outra data ─────────────────────
{
  const { A, data } = setup();
  const res = A.linkScaleCoToHoliday("raq", "2026-12-03", { company: CO, preferredHolidayId: "h-tira" });
  assert(res.linked === false && /imutável/.test(res.message || ""), "CO novo apontando para Tiradentes (já compensado em 10/05) é recusado");
  assert(itemOf(data, "h-tira", "raq")?.compensationDate === "2026-05-10", "Compensação de 10/05 continua");
}

// ── 5. Reconciliação na carga ───────────────────────────────────────────────
{
  const { A, data } = setup();
  data.manualScale["raq|2026-12-05"] = { code: "CO", linkedHolidayId: "h-tira" };
  A.reconcileCoCompensationLinks(data);
  assert(itemOf(data, "h-tira", "raq")?.compensationDate === "2026-05-10", "Reconciliação não sobrescreve compensação já tirada em outra data");
  data.manualScale["fer|2026-12-12"] = { code: "CO", linkedHolidayId: "h-cons" };
  delete data.manualScale["fer|2026-12-10"];
  A.reconcileCoCompensationLinks(data);
  assert(itemOf(data, "h-cons", "fer")?.compensationDate === "2026-12-12", "Agendado (futuro) continua sendo atualizado pela reconciliação");
}

// ── 6. Tombstone e merge com outro PC ───────────────────────────────────────
{
  const { A } = setup();
  const local = JSON.parse(JSON.stringify(A.state));
  const tombKey = (date, name, id) => `${date}|${name}|${id}`;
  local.workedLinkTombstones = { [CO]: {
    [tombKey("2026-04-21", "tiradentes", "raq")]: Date.now(),
    [tombKey("2026-04-21", "tiradentes", "pen")]: Date.now()
  } };
  const next = A.finalizeIncomingState(local);
  const tira = next.companies[CO].holidays.find((h) => h.id === "h-tira");
  assert(tira.workedEmployees.some((i) => i.employeeId === "raq" && i.compensationDate === "2026-05-10"), "Tombstone não remove vínculo compensado");
  assert(!tira.workedEmployees.some((i) => i.employeeId === "pen"), "Tombstone continua removendo vínculo pendente");

  const { A: B } = setup();
  const remote = JSON.parse(JSON.stringify(B.state));
  const rItem = remote.companies[CO].holidays.find((h) => h.id === "h-jorge").workedEmployees[0];
  rItem.status = "Vencido";
  const merged = B.mergeRemoteIntoLocal(JSON.parse(JSON.stringify(B.state)), remote);
  const mItem = merged.companies[CO].holidays.find((h) => h.id === "h-jorge").workedEmployees.find((i) => i.employeeId === "raq");
  assert(/compens/i.test(mItem?.status || ""), `Merge com cópia 'Vencido' não rebaixa o Compensado (obtido ${mItem?.status})`);
  const rTira = remote.companies[CO].holidays.find((h) => h.id === "h-tira").workedEmployees.find((i) => i.employeeId === "raq");
  rTira.compensationDate = ""; rTira.scheduledCoDate = ""; rTira.status = "Vencido";
  const merged2 = B.mergeRemoteIntoLocal(JSON.parse(JSON.stringify(B.state)), remote);
  const m2 = merged2.companies[CO].holidays.find((h) => h.id === "h-tira").workedEmployees.find((i) => i.employeeId === "raq");
  assert(m2?.compensationDate === "2026-05-10", "Merge com cópia sem data mantém a data de compensação");
}

// ── 7. Excluir funcionário (janela de 24h) ──────────────────────────────────
{
  const { A, data } = setup();
  data.employees.find((e) => e.id === "raq").createdAt = Date.now() - 1000;
  let error = "";
  try { A.removeEmployee("raq", CO); } catch (e) { error = String(e.message || e); }
  assert(/imutável/.test(error) && data.employees.some((e) => e.id === "raq"), "Funcionário com feriado compensado não é excluído (só inativar)");
  data.employees.find((e) => e.id === "pen").createdAt = Date.now() - 1000;
  data.holidays.forEach((h) => { h.workedEmployees = h.workedEmployees.filter((i) => i.employeeId !== "pen"); });
  let error2 = "";
  try { A.removeEmployee("pen", CO); } catch (e) { error2 = String(e.message || e); }
  assert(!error2 && !data.employees.some((e) => e.id === "pen"), "Funcionário sem compensação continua podendo ser excluído em 24h");
}

console.log(`\nResultado: ${passed} OK, ${failed} falha(s)\n`);
process.exit(failed ? 1 : 0);
