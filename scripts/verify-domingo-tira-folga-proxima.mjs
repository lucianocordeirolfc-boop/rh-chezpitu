/**
 * Domingo de folga tira a folga mais próxima (REGRA 2026-12-30).
 *
 * Na semana (dom→sáb) com domingo de folga pelo cadastro, a primeira folga
 * depois dele (fixa ou 2ª) não é lançada. Vale a partir do domingo 03/01/2027.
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
const week = (e, start) => Array.from({ length: 7 }, (_, i) => code(e, Scale5x2.addDays(start, i)) || "-").join(" ");

console.log("\n=== TESTE: domingo de folga tira a folga mais próxima ===\n");

// Casos do usuário: domingo 03/01/2027 tira a primeira folga DEPOIS dele.
const strip = (e, dates) => dates.map((d) => code(e, d) || "-").join(" ");
assert(strip(emp("Quarta-feira", "Quinta-feira", "1"), ["2027-01-03", "2027-01-06", "2027-01-07", "2027-01-13", "2027-01-14"]) === "DOM - FOLGA FOLGA FOLGA", "Edna: domingo 03/01 tira a quarta 06/01; quinta 07/01 e semana seguinte ficam");
assert(strip(emp("Terça-feira", "Quarta-feira", "1"), ["2027-01-03", "2027-01-05", "2027-01-06"]) === "DOM - FOLGA", "Cristiane: domingo 03/01 tira a terça 05/01");
assert(strip(emp("Sábado", "Segunda-feira", "2"), ["2027-01-09", "2027-01-10", "2027-01-11", "2027-01-16"]) === "FOLGA DOM - FOLGA", "Zilma: domingo 10/01 tira a segunda 11/01; sábados 09 e 16/01 ficam");

// Fev/2027: domingos 07 (1º), 14 (2º), 21 (3º), 28 (4º). Semana de domingo a sábado.
assert(week(emp("Segunda-feira", "Sexta-feira", "2"), "2027-02-14") === "DOM - - - - FOLGA -", "Fixa segunda + 2ª sexta: sai a FIXA (segunda)");
assert(week(emp("Sexta-feira", "Segunda-feira", "2"), "2027-02-14") === "DOM - - - - FOLGA -", "Fixa sexta + 2ª segunda: sai a 2ª (segunda)");
assert(week(emp("Sexta-feira", "Segunda-feira", "2"), "2027-02-07") === "- FOLGA - - - FOLGA -", "Semana antes do domingo de folga: as 2 folgas ficam");
assert(week(emp("Quarta-feira", "", "2"), "2027-02-14") === "DOM - - FOLGA - - -", "Só 1 folga na semana: não perde nada");
assert(week(emp("Domingo", "Quarta-feira", ""), "2027-02-14") === "FOLGA - - FOLGA - - -", "Folga fixa no domingo: não perde nada");
assert(week(emp("Sábado", "Domingo", "2"), "2027-02-14") === "DOM - - - - - FOLGA", "Sábado + domingo todo: não perde nada");
assert(week(emp("Sábado", "", "2", { fixedDay2: "Domingo" }), "2027-02-14") === "DOM - - - - - FOLGA", "2ª folga fixa no domingo (caso Jéssica): não perde nada");
assert(week(emp("Quarta-feira", "", "2", { fixedDay2: "Quinta-feira" }), "2027-02-14") === "DOM - - - FOLGA - -", "2 folgas fixas no meio da semana: sai a primeira");
const extra4 = emp("Quarta-feira", "", "2", { fixedDay2: "Quinta-feira", secondFixedDayHistory: [{ day: "", from: "2026-12-21", extraSundays: ["4"] }], doubleSundayOff: "true" });
assert(week(extra4, "2027-02-28") === "- - - FOLGA FOLGA - -", "Com 2ª folga fixa o domingo adicional não vale e não tira folga");

// Regime alternado em mês de 5 domingos (jan/2027: 1º, 3º e 5º).
const alt = emp("Quinta-feira", "Terça-feira", "2,4", { doubleSundayOff: "true" });
assert(week(alt, "2027-01-17") === "DOM - FOLGA - FOLGA - -" && week(alt, "2027-01-10") === "- - FOLGA - FOLGA - -", "Domingos alternados: 17/01 de folga não tira nenhuma das 2; 10/01 trabalhado, idem");
assert(week({ ...alt, doubleSundayOff: "false", sundayOffWeeks: "3" }, "2027-01-17") === "DOM - - - FOLGA - -", "Mesmo funcionário sem o regime: 17/01 tira a terça");
// Regime alternado ligado só depois: o domingo anterior ainda segue a regra.
const liga = { ...alt, sundayOffWeeksHistory: [{ weeks: "2", from: "", alternating: false }, { weeks: "2,4", from: "2027-02-20", alternating: true }] };
assert(code(liga, "2027-02-16") === "" && code(liga, "2027-03-02") === "FOLGA" && code(liga, "2027-02-28") === "DOM", "Marcar Domingos alternados vale da data em diante");
// Virada do mês: domingo 31/01 (5º) tira folga de fevereiro.
const quinto = emp("Quinta-feira", "Terça-feira", "5");
assert(code(quinto, "2027-01-31") === "DOM" && code(quinto, "2027-02-02") === "", "Domingo 31/01 tira a terça 02/02");

// Não retroativo.
const antes = emp("Quarta-feira", "Quinta-feira", "1");
assert(code(antes, "2026-12-30") === "FOLGA" && code(antes, "2026-12-31") === "" && code(antes, "2027-01-03") === "DOM", "Até 03/01/2027 a escala segue igual (regra anterior)");
// Domingo 14/02 incluído/retirado do cadastro depois que ele passou: a semana não muda.
const incl = emp("Segunda-feira", "Terça-feira", "2", { sundayOffWeeksHistory: [{ weeks: "", from: "" }, { weeks: "2", from: "2027-02-16" }] });
assert(code(incl, "2027-02-14") === "" && code(incl, "2027-02-15") === "FOLGA", "Domingo incluído depois não apaga a folga já tirada");
const retir = emp("Segunda-feira", "Terça-feira", "", { sundayOffWeeksHistory: [{ weeks: "2", from: "" }, { weeks: "", from: "2027-02-16" }] });
assert(code(retir, "2027-02-14") === "DOM" && code(retir, "2027-02-15") === "", "Domingo retirado depois não cria folga em dia já trabalhado");

// Manual e férias prevalecem; nada é gravado.
const e = emp("Sexta-feira", "Segunda-feira", "2");
const snapshot = JSON.stringify(data);
assert(AppData.getScaleCode(e, "2027-02-15", data, "FOLGA") === "FOLGA", "Lançamento manual no dia retirado prevalece");
data.vacations = [{ id: "v", employeeId: "e", startDate: "2027-02-15", endDate: "2027-02-15" }];
assert(code(e, "2027-02-15") === "FÉRIAS", "Férias prevalecem");
data.vacations = [];
assert(JSON.stringify(data) === snapshot, "Consultar a escala não grava nada");

// Todas as combinações, um ano: exatamente 2 folgas por semana e ≤ 5 dias seguidos.
let badWeeks = 0;
let longest = 0;
for (const a of DAYS) for (const b of DAYS) if (a !== b) {
  for (const cfg of [["1", {}], ["4", {}], ["1,3", { doubleSundayOff: "true" }], ["2,4", { doubleSundayOff: "true" }]]) {
    const x = emp(a, b, cfg[0], cfg[1]);
    let run = 0;
    for (let w = 0, start = "2027-01-03"; w < 52; w += 1, start = Scale5x2.addDays(start, 7)) {
      let rest = 0;
      for (let i = 0; i < 7; i += 1) {
        if (code(x, Scale5x2.addDays(start, i))) { rest += 1; run = 0; } else { run += 1; longest = Math.max(longest, run); }
      }
      const expected = cfg[1].doubleSundayOff && code(x, start) === "DOM" ? 3 : 2;
      if (rest !== expected) badWeeks += 1;
    }
  }
}
assert(badWeeks === 0, `120 combinações × 52 semanas: 2 folgas por semana, 3 só no regime alternado com domingo de folga (${badWeeks} fora)`);
assert(longest <= 5, `Nunca mais de 5 dias seguidos pelo cadastro (maior: ${longest})`);

// 5x2 semanal (fora do termo aditivo): semana dom→sáb nunca acusa quem segue o cadastro.
const who = emp("Quarta-feira", "Quinta-feira", "1");
const v = ["2027-04", "2027-05", "2027-06"].flatMap((yearMonth) => Scale5x2.validateMonth({ yearMonth, employees: [who], getCode: code }).violations);
assert(v.length === 0, `5x2 de abr a jun/2027 sem aviso (${v.map((i) => i.message).join(" | ")})`);

// Sugestão enxerga a mesma regra: com domingo de folga sai a primeira depois dele.
const sug = Scale5x2.suggestSecondFolgas({ start: "2027-01-04", weeks: 4, employees: [{ id: "s", name: "S", sector: "X", fixedDay: "Sábado", sundayWeeks: "1,2,3,4,5", lockedSecond: "Segunda-feira" }] });
assert(sug.sectors.X.friSatPerWeek === 1 && sug.rows[0].activeWeeks === 0, "Sugestão: com domingo de folga conta o sábado, não a segunda");

console.log(`\nResultado: ${passed} passou, ${failed} falhou\n`);
process.exit(failed ? 1 : 0);
