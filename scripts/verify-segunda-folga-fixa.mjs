/**
 * 2ª folga fixa no cadastro (2026-11-29) — caso Jéssica (Chez Pitu):
 * folga TODO sábado e TODO domingo, independente da regra 5x2.
 *
 * - Vale a partir da data em que é salva; nada para trás muda.
 * - Enquanto vigente, a 2ª folga da 5x2 (e domingos adicionais) não se aplica.
 * - Não pode repetir a folga fixa.
 * - Editar o cadastro sem o campo preserva a 2ª folga fixa.
 * - Sugestão 5x2 trata a funcionária como carga travada (não sugere outro dia).
 *
 * Data simulada: 29/11/2026 (domingo). Fixtures em memória — nunca produção.
 * Uso: node scripts/verify-segunda-folga-fixa.mjs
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
const { AppData, Scale5x2 } = load("2026-11-29");
const data = AppData.getCompanyData(CO);
data.employees = [];
data.manualScale = {};
data.vacations = [];
data.absences = [];
data.holidays = [];

console.log("\n=== 2ª folga fixa (2 folgas fixas por semana) ===\n");

let emp = AppData.upsertEmployee({
  id: "emp-jessica", name: "Jessica Fixture", cpf: "", ctps: "1", role: "Recepcionista", department: "RECEPÇÃO",
  status: "Ativo", admissionDate: "2024-01-01", fixedDay: "Sábado", sundayOffWeeks: "2",
  doubleSundayOff: "false", defaultShift: "07h às 15:20h", vtDaily: 10, notes: "obs"
}, CO);
// 5x2 já gravada antes (quarta, a partir de 21/12) — deve ser ignorada com a 2ª folga fixa.
emp = AppData.upsertEmployee({ ...emp, secondFixedDay: "Quarta-feira" }, CO);
const code = (d) => AppData.getScaleCode(emp, d, data);

const pastBefore = ["2026-11-01", "2026-11-08", "2026-11-14", "2026-11-15", "2026-11-22", "2026-11-28"].map(code).join(",");
assert(code("2026-11-08") === "DOM" && code("2026-11-22") === "", "Antes: só o 2º domingo era folga");

emp = AppData.upsertEmployee({ ...emp, fixedDay2: "Domingo" }, CO);
assert(emp.fixedDay2 === "Domingo", "Cadastro grava a 2ª folga fixa");
assert(
  ["2026-11-01", "2026-11-08", "2026-11-14", "2026-11-15", "2026-11-22", "2026-11-28"].map(code).join(",") === pastBefore,
  "Dias ANTERIORES à alteração não mudam"
);
assert(emp.fixedDay2History.length === 2 && emp.fixedDay2History[1].from === "2026-11-29" && emp.fixedDay2History[0].to === "2026-11-28",
  "Histórico: sem 2ª folga até 28/11, Domingo a partir de 29/11");
assert(code("2026-11-29") === "DOM", "29/11 (dia da alteração, domingo): DOM");

// Dezembro inteiro: todo sábado FOLGA, todo domingo DOM, quarta (5x2) trabalhada.
const dec = Array.from({ length: 31 }, (_, i) => `2026-12-${String(i + 1).padStart(2, "0")}`);
assert(dec.filter((d) => AppData.weekdayName(d) === "Sábado").every((d) => code(d) === "FOLGA"), "Dez/2026: todo sábado = FOLGA");
assert(dec.filter((d) => AppData.weekdayName(d) === "Domingo").every((d) => code(d) === "DOM"), "Dez/2026: todo domingo = DOM (não só o 2º)");
assert(code("2026-12-23") === "" && code("2026-12-30") === "", "2ª folga da 5x2 (quarta, desde 21/12) não se aplica");
assert(dec.filter((d) => !["Sábado", "Domingo"].includes(AppData.weekdayName(d))).every((d) => code(d) === ""), "Dez/2026: seg–sex trabalhados");
const jan = ["2027-01-02", "2027-01-03", "2027-01-30", "2027-01-31"].map(code).join(",");
assert(jan === "FOLGA,DOM,FOLGA,DOM", "Jan/2027 segue sáb + dom");

// Manual e férias continuam prevalecendo.
const manualCode = AppData.getScaleCode(emp, "2026-12-06", data, "T");
assert(manualCode === "T", "Lançamento manual (rascunho) prevalece sobre a 2ª folga fixa");

// Editar sem o campo preserva.
const { fixedDay2: _d2, ...withoutField } = emp;
emp = AppData.upsertEmployee({ ...withoutField, notes: "obs final" }, CO);
assert(emp.fixedDay2 === "Domingo" && code("2026-12-13") === "DOM", "Editar sem o campo preserva a 2ª folga fixa");
assert(emp.fixedDay === "Sábado" && emp.sundayOffWeeks === "2" && emp.defaultShift === "07h às 15:20h", "Demais campos intactos");
assert(AppData.getSecondFixedDay(emp) === "Quarta-feira", "2ª folga 5x2 gravada continua no histórico (não é apagada)");

// Não pode repetir a folga fixa.
let threw = false;
try { AppData.upsertEmployee({ ...emp, fixedDay2: "Sábado" }, CO); } catch { threw = true; }
assert(threw, "2ª folga fixa igual à folga fixa é recusada");
assert(AppData.getCompanyData(CO).employees.find((e) => e.id === emp.id).fixedDay2 === "Domingo", "Recusa não altera o cadastro");

// Remover a 2ª folga fixa: vale da data em diante; volta a regra anterior.
emp = AppData.upsertEmployee({ ...emp, fixedDay2: "" }, CO);
assert(code("2026-11-29") === "", "Removida hoje: 29/11 (5º domingo) volta à regra do cadastro (trabalhado)");
assert(code("2026-12-13") === "DOM" && code("2026-12-20") === "", "Removida: só o 2º domingo volta a ser DOM");
assert(code("2026-12-23") === "FOLGA", "Removida: 2ª folga 5x2 (quarta) volta a valer");

// Funcionário sem 2ª folga fixa: comportamento inalterado.
const other = AppData.upsertEmployee({
  id: "emp-outro", name: "Outro Fixture", cpf: "", ctps: "2", role: "Recepcionista", department: "RECEPÇÃO",
  status: "Ativo", admissionDate: "2024-01-01", fixedDay: "Segunda-feira", sundayOffWeeks: "1", vtDaily: 10
}, CO);
assert(!other.fixedDay2 && AppData.getScaleCode(other, "2026-12-07", data) === "FOLGA" && AppData.getScaleCode(other, "2026-12-06", data) === "DOM"
  && AppData.getScaleCode(other, "2026-12-13", data) === "", "Sem 2ª folga fixa: escala igual a antes");

// Sugestão 5x2 com segunda travada (como o Cadastro passa para quem tem 2ª folga fixa).
const result = Scale5x2.suggestSecondFolgas({
  start: "2026-12-21",
  employees: [
    { id: "j", name: "J", sector: "RECEPÇÃO", fixedDay: "Sábado", sundayWeeks: ["2"], double: false, lockedSecond: "Domingo" },
    { id: "o", name: "O", sector: "RECEPÇÃO", fixedDay: "Segunda-feira", sundayWeeks: ["1"], double: false, lockedSecond: "" }
  ]
});
const rowJ = result.rows.find((r) => r.id === "j");
assert(rowJ.secondDay === "Domingo" && rowJ.sundayAdded.length === 0, "Sugestão 5x2 mantém o domingo travado e não acrescenta domingos");

// Fonte do cadastro: campo existe e a sugestão ignora quem tem 2 folgas fixas.
const funcSrc = fs.readFileSync(path.join(root, "js/funcionarios.js"), "utf8");
assert(funcSrc.includes('name="fixedDay2"'), "Formulário do cadastro tem o campo 2ª folga fixa");
assert(funcSrc.includes("if (fixed2(employee)) return null;"), "Aplicar sugestão 5x2 não grava nada para quem tem 2 folgas fixas");

console.log(`\nResultado: ${passed} passaram, ${failed} falharam\n`);
process.exit(failed ? 1 : 0);
