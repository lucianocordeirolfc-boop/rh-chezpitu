/**
 * Domingo de folga tira a folga mais próxima (REGRA 2026-12-30).
 *
 * Na semana (seg→dom) com domingo de folga pelo cadastro, a folga mais próxima
 * do domingo (fixa ou 2ª) não é lançada. Vale a partir de 04/01/2027.
 *
 * Fixtures em memória — nunca a base de produção.
 * Uso: node scripts/verify-domingo-tira-folga-proxima.mjs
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
  localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
  console, setTimeout, clearTimeout, queueMicrotask: (fn) => fn(), navigator: { onLine: true }
};
ctx.window = ctx;
vm.createContext(ctx);
for (const file of ["js/import-utils.js", "js/data.js", "js/scale-rules.js", "js/scale-5x2.js"]) {
  vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), ctx, { filename: file });
}
const { AppData, Scale5x2 } = ctx;
const data = AppData.getCompanyData("Chez Pitu");
Object.assign(data, { employees: [], manualScale: {}, vacations: [], absences: [], holidays: [] });

const DAYS = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
const emp = (fixedDay, second, sundayOffWeeks, extra = {}) => ({
  id: "e", name: "Fixture", status: "Ativo", admissionDate: "2020-01-01", fixedDay, sundayOffWeeks,
  secondFixedDayHistory: second ? [{ day: second, from: "2026-12-21", extraSundays: [] }] : [], ...extra
});
const code = (e, d) => AppData.getScaleCode(e, d, data);
const week = (e, monday) => Array.from({ length: 7 }, (_, i) => code(e, Scale5x2.addDays(monday, i)) || "-").join(" ");

console.log("\n=== TESTE: domingo de folga tira a folga mais próxima ===\n");

// Fev/2027: domingos 07 (1º), 14 (2º), 21 (3º), 28 (4º).
assert(week(emp("Sexta-feira", "Segunda-feira", "2"), "2027-02-08") === "FOLGA - - - - - DOM", "Fixa sexta + 2ª segunda: sai a FIXA (sexta)");
assert(week(emp("Segunda-feira", "Sexta-feira", "2"), "2027-02-08") === "FOLGA - - - - - DOM", "Fixa segunda + 2ª sexta: sai a 2ª (sexta)");
assert(week(emp("Sexta-feira", "Segunda-feira", "2"), "2027-02-15") === "FOLGA - - - FOLGA - -", "Semana com domingo trabalhado: as 2 folgas ficam");
assert(week(emp("Quarta-feira", "", "2"), "2027-02-08") === "- - FOLGA - - - DOM", "Só 1 folga na semana: não perde nada");
assert(week(emp("Domingo", "Quarta-feira", ""), "2027-02-08") === "- - FOLGA - - - FOLGA", "Folga fixa no domingo: não perde nada");
assert(week(emp("Sábado", "Domingo", "2"), "2027-02-08") === "- - - - - FOLGA DOM", "Sábado + domingo todo: não perde nada");
assert(week(emp("Sábado", "", "2", { fixedDay2: "Domingo" }), "2027-02-08") === "- - - - - FOLGA DOM", "2ª folga fixa no domingo (caso Jéssica): não perde nada");
assert(week(emp("Quarta-feira", "", "2", { fixedDay2: "Quinta-feira" }), "2027-02-08") === "- - FOLGA - - - DOM", "2 folgas fixas no meio da semana: sai a mais próxima");
const extra4 = emp("Quarta-feira", "", "2", { fixedDay2: "Quinta-feira", secondFixedDayHistory: [{ day: "", from: "2026-12-21", extraSundays: ["4"] }], doubleSundayOff: "true" });
assert(week(extra4, "2027-02-22") === "- - FOLGA FOLGA - - -", "Com 2ª folga fixa o domingo adicional não vale e não tira folga");

// Regime alternado em mês de 5 domingos (jan/2027: 1º, 3º e 5º).
const alt = emp("Quinta-feira", "Terça-feira", "2,4", { doubleSundayOff: "true" });
assert(week(alt, "2027-01-11") === "- FOLGA - - - - DOM" && week(alt, "2027-01-18") === "- FOLGA - FOLGA - - -", "Alternado, 5 domingos: 17/01 tira a quinta; 24/01 trabalhado mantém as 2");

// Não retroativo.
const antes = emp("Sexta-feira", "Segunda-feira", "1");
assert(code(antes, "2027-01-01") === "FOLGA" && code(antes, "2027-01-03") === "DOM", "Semana até 03/01/2027 segue a regra anterior (fixa mantida)");
assert(code(emp("Sexta-feira", "Segunda-feira", "2"), "2027-01-08") === "", "Vale já na semana de 04/01/2027");
// Domingo incluído no cadastro numa quarta (10/02): segunda/terça já passadas não mudam.
const mid = emp("Segunda-feira", "Terça-feira", "2", { sundayOffWeeksHistory: [{ weeks: "", from: "" }, { weeks: "2", from: "2027-02-10" }] });
assert(code(mid, "2027-02-09") === "FOLGA" && code(mid, "2027-02-14") === "DOM", "Domingo incluído no meio da semana não apaga folga já tirada");

// Manual e férias prevalecem; nada é gravado.
const e = emp("Sexta-feira", "Segunda-feira", "2");
const snapshot = JSON.stringify(data);
assert(AppData.getScaleCode(e, "2027-02-12", data, "FOLGA") === "FOLGA", "Lançamento manual no dia retirado prevalece");
data.vacations = [{ id: "v", employeeId: "e", startDate: "2027-02-12", endDate: "2027-02-12" }];
assert(code(e, "2027-02-12") === "FÉRIAS", "Férias prevalecem");
data.vacations = [];
assert(JSON.stringify(data) === snapshot, "Consultar a escala não grava nada");

// Todas as combinações, um ano: exatamente 2 folgas por semana e ≤ 5 dias seguidos.
let badWeeks = 0;
let longest = 0;
for (const a of DAYS) for (const b of DAYS) if (a !== b) {
  for (const cfg of [["1", {}], ["4", {}], ["1,3", { doubleSundayOff: "true" }], ["2,4", { doubleSundayOff: "true" }]]) {
    const x = emp(a, b, cfg[0], cfg[1]);
    let run = 0;
    for (let w = 0, monday = "2027-01-04"; w < 52; w += 1, monday = Scale5x2.addDays(monday, 7)) {
      let rest = 0;
      for (let i = 0; i < 7; i += 1) {
        if (code(x, Scale5x2.addDays(monday, i))) { rest += 1; run = 0; } else { run += 1; longest = Math.max(longest, run); }
      }
      if (rest !== 2) badWeeks += 1;
    }
  }
}
assert(badWeeks === 0, `120 combinações × 52 semanas: sempre 2 folgas por semana (${badWeeks} fora)`);
assert(longest <= 5, `Nunca mais de 5 dias seguidos pelo cadastro (maior: ${longest})`);

// Sugestão enxerga a mesma regra: fixa sábado sai na semana com domingo de folga.
const sug = Scale5x2.suggestSecondFolgas({ start: "2027-01-04", weeks: 4, employees: [{ id: "s", name: "S", sector: "X", fixedDay: "Sábado", sundayWeeks: "1,2,3,4,5", lockedSecond: "Segunda-feira" }] });
assert(sug.sectors.X.friSatPerWeek === 0 && sug.rows[0].activeWeeks === 4, "Sugestão: com domingo de folga conta a 2ª (segunda), não o sábado");

console.log(`\nResultado: ${passed} passou, ${failed} falhou\n`);
process.exit(failed ? 1 : 0);
