/**
 * Regras de 2026-11-29 (pedido do usuário):
 *
 * 1) Domingos alternados: 2 domingos de folga no mês; no mês com 5 domingos são
 *    3 domingos alternados (1º, 3º e 5º). Só de dezembro/2026 em diante — nada
 *    para trás muda. Regime guardado no histórico de domingos (não retroativo).
 * 2) Rosana Freitas: domingos intercalados obrigatórios — 2 domingos seguidos
 *    trabalhados (inclusive na virada do mês) bloqueiam o salvamento.
 * 3) Posto com cobertura obrigatória (Fernando Conceição NM, Carlos Andrey NR,
 *    Rosana Freitas MR, Catherina Vitória TR, André Justo TM): titular sem
 *    trabalhar no dia exige alguém da empresa com o código do posto; senão
 *    bloqueia. O posto fica no cadastro (coverageHistory, só para frente) e
 *    passa para quem assume ao inativar o titular.
 *
 * Data simulada: 29/11/2026. Fixtures em memória — nunca produção.
 * Uso: node scripts/verify-cobertura-domingos.mjs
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
function freshCompany(AppData) {
  const data = AppData.getCompanyData(CO);
  data.employees = [];
  data.manualScale = {};
  data.vacations = [];
  data.absences = [];
  data.holidays = [];
  return data;
}

const base = {
  cpf: "", ctps: "1", role: "Recepcionista", department: "RECEPÇÃO", status: "Ativo",
  admissionDate: "2024-01-01", fixedDay: "", sundayOffWeeks: "", doubleSundayOff: "false",
  defaultShift: "07h às 15:20h", vtDaily: 10, notes: ""
};

function sundaysOf(AppData, yearMonth) {
  return AppData.getDaysInMonth(yearMonth).filter((d) => AppData.weekdayName(d) === "Domingo");
}

let ctx = load("2026-11-29");
let { AppData, ScaleRules } = ctx;
let data = freshCompany(AppData);

// ── 1. Meses com 5 domingos ─────────────────────────────────────────────────
console.log("\n=== 1. Domingos alternados — mês com 5 domingos ===\n");
assert(AppData.monthHasFiveSundays("2027-01-10") === true, "Janeiro/2027 tem 5 domingos (3, 10, 17, 24, 31)");
assert(AppData.monthHasFiveSundays("2026-12-06") === false, "Dezembro/2026 tem 4 domingos");
assert(AppData.monthHasFiveSundays("2026-11-01") === true, "Novembro/2026 tem 5 domingos");
assert(AppData.monthHasFiveSundays("2027-05-02") === true && AppData.monthHasFiveSundays("2027-02-07") === false, "Maio/2027 tem 5; fevereiro/2027 tem 4");

const ana = AppData.upsertEmployee({ ...base, id: "emp-ana", name: "Ana Fixture", sundayOffWeeks: "2,4", doubleSundayOff: "true" }, CO);
const bia = AppData.upsertEmployee({ ...base, id: "emp-bia", name: "Bia Fixture", sundayOffWeeks: "1,3", doubleSundayOff: "true" }, CO);
const caio = AppData.upsertEmployee({ ...base, id: "emp-caio", name: "Caio Fixture", sundayOffWeeks: "1", doubleSundayOff: "false" }, CO);
const code = (emp, d) => AppData.getScaleCode(emp, d, data);
const domList = (emp, ym) => sundaysOf(AppData, ym).filter((d) => code(emp, d) === "DOM").map((d) => d.slice(8));

assert(domList(ana, "2027-01").join(",") === "03,17,31", `Ana (2º+4º, alternado) em jan/2027: folga 1º, 3º e 5º (${domList(ana, "2027-01")})`);
assert(domList(bia, "2027-01").join(",") === "03,17,31", `Bia (1º+3º, alternado) em jan/2027: folga 1º, 3º e 5º (${domList(bia, "2027-01")})`);
assert(domList(ana, "2027-02").join(",") === "14,28", `Ana em fev/2027 (4 domingos): volta ao 2º e 4º (${domList(ana, "2027-02")})`);
assert(domList(bia, "2026-12").join(",") === "06,20", `Bia em dez/2026 (4 domingos): 1º e 3º (${domList(bia, "2026-12")})`);
assert(domList(caio, "2027-01").join(",") === "03", `Caio (sem regime alternado, 1 domingo): 5º domingo continua trabalhado (${domList(caio, "2027-01")})`);
assert(domList(ana, "2026-11").join(",") === "08,22", `Novembro/2026 (passado, 5 domingos) não muda: Ana segue 2º e 4º (${domList(ana, "2026-11")})`);

// Nunca 2 domingos trabalhados seguidos no regime alternado (dez/2026 a dez/2027).
function consecutiveWorked(emp) {
  let previous = null;
  const bad = [];
  let cursor = "2026-12-06";
  while (cursor <= "2027-12-26") {
    const off = code(emp, cursor) === "DOM";
    if (previous && !previous.off && !off) bad.push(`${previous.date}/${cursor}`);
    previous = { date: cursor, off };
    const d = new Date(`${cursor}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 7);
    cursor = d.toISOString().slice(0, 10);
  }
  return bad;
}
assert(consecutiveWorked(ana).length === 0, `Ana (2º+4º): nenhum par de domingos trabalhados seguidos em 13 meses (${consecutiveWorked(ana).join(" ")})`);
assert(consecutiveWorked(bia).length === 0, `Bia (1º+3º): nenhum par de domingos trabalhados seguidos em 13 meses (${consecutiveWorked(bia).join(" ")})`);

// 5x2: semana do domingo trabalhado (2º/4º em mês de 5) recebe a 2ª folga semanal.
// Folga fixa segunda: sequências ≤ 5 dias, então a 2ª folga extra do 6º dia
// (regra de 2026-11-29) não entra e o teste isola a regra da semana do domingo.
let ana2 = AppData.upsertEmployee({ ...ana, fixedDay: "Segunda-feira", secondFixedDay: "Quarta-feira" }, CO);
// Semana dom→sáb (2026-12-30): domingos de folga 03, 17 e 31/01 tiram a segunda seguinte.
assert(["04", "11", "18", "25"].map((d) => code(ana2, `2027-01-${d}`)).join() === ",FOLGA,,FOLGA" && ["06", "13", "20", "27"].every((d) => code(ana2, `2027-01-${d}`) === "FOLGA"),
  "5x2 em jan/2027 (5 domingos): segunda só nas semanas dos domingos trabalhados (10/01 e 24/01); quarta sempre");
assert(code(ana2, "2027-02-15") === "" && code(ana2, "2027-02-08") === "FOLGA",
  "5x2 em fev/2027: 2º domingo (14/02, DOM) tira a segunda 15/02; 1º domingo trabalhado mantém a segunda 08/02");

// Não retroativo: desligar o regime alternado vale só a partir de hoje.
let bia2 = AppData.upsertEmployee({ ...bia, doubleSundayOff: "false" }, CO);
assert(Array.isArray(bia2.sundayOffWeeksHistory) && bia2.sundayOffWeeksHistory.length === 2, "Trocar só o regime alternado gera histórico (antes / a partir de hoje)");
assert(bia2.sundayOffWeeksHistory[0].alternating === true && bia2.sundayOffWeeksHistory[1].alternating === false && bia2.sundayOffWeeksHistory[1].from === "2026-11-29",
  "Histórico guarda o regime: alternado até ontem, comum a partir de 29/11/2026");
assert(domList(bia2, "2027-01").join(",") === "03,17", `Bia sem regime alternado: jan/2027 só 1º e 3º (${domList(bia2, "2027-01")})`);
assert(AppData.cadastroAlternatingForDate(bia2, "2026-11-28") === true, "Dia anterior à troca continua no regime alternado");
bia2 = AppData.upsertEmployee({ ...bia2, notes: "outro campo" }, CO);
assert(bia2.sundayOffWeeksHistory.length === 2, "Editar outro campo preserva o histórico de domingos");

// Histórico legado (sem o campo alternating) continua valendo pela flag.
const legacy = { ...base, id: "emp-leg", name: "Legado Fixture", sundayOffWeeks: "2,4", doubleSundayOff: "true",
  sundayOffWeeksHistory: [{ weeks: "1", from: "" }, { weeks: "2,4", from: "2026-11-17" }] };
assert(AppData.cadastroAlternatingForDate(legacy, "2027-01-03") === true && AppData.getScaleCode(legacy, "2027-01-31", data) === "DOM",
  "Registro com histórico antigo (sem regime gravado) usa a flag do cadastro");

// ── 2. Domingos intercalados da Rosana ──────────────────────────────────────
console.log("\n=== 2. Rosana Freitas — domingos intercalados obrigatórios ===\n");
data = freshCompany(AppData);
const rosanaBad = AppData.upsertEmployee({ ...base, id: "emp-rosana", name: "Rosana Santos de Freitas", sundayOffWeeks: "1", coverageCode: "" }, CO);
const otherBad = AppData.upsertEmployee({ ...base, id: "emp-outra", name: "Outra Fixture", sundayOffWeeks: "1" }, CO);
const getCode = (emp, d) => AppData.getScaleCode(emp, d, data);
let v = ScaleRules.validateAlternatingSundaysForMonth({ yearMonth: "2026-12", employees: data.employees, getCode });
assert(v.length === 2 && v.every((item) => item.employeeId === "emp-rosana"),
  `Rosana com 1 domingo/mês em dez/2026: 2 pares seguidos (13+20, 20+27) — ${v.map((i) => i.sunday).join(", ")}`);
assert(/Rosana Santos de Freitas trabalha 2 domingos seguidos \(13\/12\/2026 e 20\/12\/2026\)/.test(v[0].message), `Mensagem clara: ${v[0].message}`);
assert(!v.some((item) => item.employeeId === "emp-outra"), "Regra vale só para a Rosana (outra funcionária com o mesmo padrão não bloqueia)");
v = ScaleRules.validateAlternatingSundaysForMonth({ yearMonth: "2026-11", employees: data.employees, getCode });
assert(v.length === 0, "Novembro/2026 (antes da vigência) não é cobrado");

const draft = new Map([["emp-rosana|2026-12-20", "DOM"]]);
const draftCode = (emp, d) => AppData.getScaleCode(emp, d, data, draft.get(`${emp.id}|${d}`));
v = ScaleRules.validateAlternatingSundaysForMonth({ yearMonth: "2026-12", employees: data.employees, getCode: draftCode });
assert(v.length === 0, "Rascunho com DOM no 3º domingo (20/12) resolve: domingos intercalados");

draft.clear();
draft.set("emp-rosana|2026-12-20", "ATESTADO");
v = ScaleRules.validateAlternatingSundaysForMonth({ yearMonth: "2026-12", employees: data.employees, getCode: draftCode });
assert(v.length === 0, "Domingo de atestado não conta como trabalhado");

let rosanaAlt = AppData.upsertEmployee({ ...rosanaBad, sundayOffWeeks: "2,4", doubleSundayOff: "true" }, CO);
v = ScaleRules.validateAlternatingSundaysForMonth({ yearMonth: "2026-12", employees: [rosanaAlt], getCode });
assert(v.length === 1 && v[0].previousSunday === "2026-11-29" && v[0].sunday === "2026-12-06",
  "Transição: 2º+4º trabalha 29/11 (5º domingo de nov.) e 06/12 (1º) — dezembro é bloqueado até lançar folga num deles");
draft.clear();
draft.set("emp-rosana|2026-12-06", "DOM");
v = ScaleRules.validateAlternatingSundaysForMonth({ yearMonth: "2026-12", employees: [rosanaAlt], getCode: draftCode });
assert(v.length === 0, "Com DOM em 06/12 no rascunho, dezembro fica liberado");
const yearViolations = ["2027-01", "2027-02", "2027-03", "2027-05", "2027-08", "2027-10"].flatMap((ym) =>
  ScaleRules.validateAlternatingSundaysForMonth({ yearMonth: ym, employees: [rosanaAlt], getCode })
);
assert(yearViolations.length === 0, `Rosana no regime alternado (2º+4º): nenhum bloqueio, inclusive na virada de meses com 5 domingos (${yearViolations.map((i) => i.sunday).join(", ")})`);
draft.clear();
draft.set("emp-rosana|2027-01-31", "");
v = ScaleRules.validateAlternatingSundaysForMonth({ yearMonth: "2027-02", employees: [rosanaAlt], getCode: (e, d) => AppData.getScaleCode(e, d, data, draft.get(`${e.id}|${d}`)) });
assert(v.length === 1 && v[0].previousSunday === "2027-01-31" && v[0].sunday === "2027-02-07",
  "Virada do mês: trabalhar 31/01 e 07/02 bloqueia fevereiro (lê o último domingo do mês anterior)");

// ── 3. Cobertura obrigatória ───────────────────────────────────────────────
console.log("\n=== 3. Posto com cobertura obrigatória ===\n");
const seedCode = (name) => AppData.resolveCoverageCodeForDate({ name }, "2026-12-10");
assert(seedCode("Fernando Conceição da Silva") === "NM", "Fernando Conceição → NM");
assert(seedCode("Carlos Andrey Souza") === "NR", "Carlos Andrey → NR");
assert(seedCode("Rosana Santos de Freitas") === "MR", "Rosana Freitas → MR");
assert(seedCode("Catherina Victoria de Azeredo") === "TR" && seedCode("Catherina Vitória") === "TR", "Catherina Vitória/Victoria → TR");
assert(seedCode("André Justo de Barros") === "TM", "André Justo → TM");
assert(seedCode("Fernando Silva") === "" && seedCode("Andreia Justo") === "" && seedCode("Carlos Mathews") === "", "Nomes parecidos não viram titulares (palavra inteira)");
assert(AppData.resolveCoverageCodeForDate({ name: "Fernando Conceição" }, "2026-11-30") === "", "Antes de 01/12/2026 nenhum posto é cobrado");

data = freshCompany(AppData);
let fernando = AppData.upsertEmployee({ ...base, id: "emp-fer", name: "Fernando Conceição", fixedDay: "Segunda-feira" }, CO);
let pedro = AppData.upsertEmployee({ ...base, id: "emp-pedro", name: "Pedro Fixture", fixedDay: "Terça-feira" }, CO);
assert(fernando.coverageHistory === undefined, "Titular reconhecido pelo nome sem gravar nada no cadastro");
const cover = new Map();
const coverCode = (emp, d) => AppData.getScaleCode(emp, d, data, cover.get(`${emp.id}|${d}`));
const coverage = (ym, employees = data.employees, fn = coverCode) => ScaleRules.validateCoverageForMonth({ yearMonth: ym, employees, getCode: fn });

v = coverage("2026-12");
assert(v.length === 4 && v.every((i) => i.employeeId === "emp-fer" && i.coverageCode === "NM"),
  `Dez/2026: 4 segundas de folga do Fernando sem NM → 4 pendências (${v.map((i) => i.date.slice(8)).join(",")})`);
assert(/Fernando Conceição está de FOLGA e ninguém está escalado com NM/.test(v[0].message), `Mensagem: ${v[0].message}`);
// 2026-11-30: postos NM (Fernando) e NR (Carlos Andrey) só alertam; os demais bloqueiam.
assert(v.every((i) => i.blocking === false), "Posto NM (Fernando): pendências só de alerta (não bloqueiam o salvar)");
assert(AppData.isCoverageAlertOnly("NM") && AppData.isCoverageAlertOnly("NR"), "NM e NR são só alerta");
assert(["TR", "TM", "MR"].every((c) => !AppData.isCoverageAlertOnly(c)), "TR, TM e MR continuam bloqueando");
{
  const andre = { ...base, id: "emp-andre-x", name: "André Justo de Barros", fixedDay: "Quarta-feira" };
  const carlos = { ...base, id: "emp-carlos-x", name: "Carlos Andrey", fixedDay: "Quinta-feira" };
  const plain = (e, d) => AppData.getScaleCode(e, d, data);
  const va = ScaleRules.validateCoverageForMonth({ yearMonth: "2026-12", employees: [andre, carlos], getCode: plain });
  assert(va.filter((i) => i.coverageCode === "TM").length > 0 && va.filter((i) => i.coverageCode === "TM").every((i) => i.blocking === true),
    "Posto TM (André): pendências bloqueiam");
  assert(va.filter((i) => i.coverageCode === "NR").length > 0 && va.filter((i) => i.coverageCode === "NR").every((i) => i.blocking === false),
    "Posto NR (Carlos Andrey): pendências só alertam");
}
assert(coverage("2026-11").length === 0, "Novembro/2026 não é cobrado");

["2026-12-07", "2026-12-14", "2026-12-21", "2026-12-28"].forEach((d) => cover.set(`emp-pedro|${d}`, "NM"));
assert(coverage("2026-12").length === 0, "Pedro escalado com NM nas segundas: cobertura cumprida");

cover.set("emp-fer|2026-12-16", "FÉRIAS");
v = coverage("2026-12");
assert(v.length === 1 && v[0].date === "2026-12-16" && v[0].situation === "FÉRIAS", "Qualquer dia sem trabalhar (férias) também exige cobertura");
cover.set("emp-fer|2026-12-16", "ATESTADO");
assert(coverage("2026-12").length === 1, "Atestado também exige cobertura");
cover.set("emp-pedro|2026-12-16", "NM");
assert(coverage("2026-12").length === 0, "Coberto com NM no dia do atestado");
cover.set("emp-pedro|2026-12-16", "NR");
assert(coverage("2026-12").length === 1, "Código errado (NR) não cobre o posto NM");
cover.delete("emp-fer|2026-12-16");
cover.delete("emp-pedro|2026-12-16");

// Cobridor inativo depois do desligamento não conta; titular desligado não exige.
const pedroOut = { ...pedro, status: "Inativo", deactivatedAt: "2026-12-15" };
v = coverage("2026-12", [fernando, pedroOut]);
assert(v.length === 2 && v.map((i) => i.date).join(",") === "2026-12-21,2026-12-28", "Cobridor desligado em 15/12 só cobre até o desligamento");
const fernandoOut = { ...fernando, status: "Inativo", deactivatedAt: "2026-12-10" };
v = coverage("2026-12", [fernandoOut, pedro], (e, d) => AppData.getScaleCode(e, d, data));
assert(v.length === 1 && v[0].date === "2026-12-07", "Titular desligado em 10/12 não exige cobertura depois do desligamento");

// Cadastro: tirar o posto do titular (só para frente, a partir de 01/12/2026).
fernando = AppData.upsertEmployee({ ...fernando, coverageCode: "" }, CO);
assert(Array.isArray(fernando.coverageHistory) && fernando.coverageHistory.length === 0, "Cadastro 'Não exige cobertura' grava posto vazio (substitui o reconhecimento pelo nome)");
assert(AppData.resolveCoverageCodeForDate(fernando, "2027-01-04") === "", "Sem posto: não exige cobertura");
fernando = AppData.upsertEmployee({ ...fernando, coverageCode: "NM" }, CO);
assert(fernando.coverageHistory.length === 1 && fernando.coverageHistory[0].code === "NM" && fernando.coverageHistory[0].from === "2026-12-01",
  "Posto NM no cadastro vale a partir de 01/12/2026");
fernando = AppData.upsertEmployee({ ...fernando, notes: "x" }, CO);
assert(fernando.coverageHistory.length === 1, "Editar outro campo preserva o posto");
const newcomer = AppData.upsertEmployee({ ...base, id: "emp-novo", name: "Novo Fixture", coverageCode: "" }, CO);
assert(newcomer.coverageHistory === undefined, "Funcionário comum salvo sem posto: nada novo gravado");
assert(AppData.getCurrentCoverageCode({ name: "Carlos Andrey" }) === "NR", "Formulário mostra o posto reconhecido pelo nome");

// Sucessão: ao inativar o titular, o posto passa para quem assume.
const transferred = AppData.transferCoveragePost("emp-fer", "emp-pedro", CO);
pedro = data.employees.find((e) => e.id === "emp-pedro");
fernando = data.employees.find((e) => e.id === "emp-fer");
assert(transferred === "NM" && pedro.coverageHistory?.[0]?.code === "NM", "Posto NM transferido para o Pedro");
assert(fernando.coverageHistory.length === 1 && fernando.coverageHistory[0].code === "NM", "Histórico do titular não é alterado na transferência");
assert(AppData.transferCoveragePost("emp-novo", "emp-pedro", CO) === "", "Quem não tem posto não transfere nada");

// Sucessão com data real posterior: vale só a partir do dia da troca.
ctx = load("2027-01-10");
({ AppData, ScaleRules } = ctx);
data = freshCompany(AppData);
AppData.upsertEmployee({ ...base, id: "emp-car", name: "Carlos Andrey", fixedDay: "Segunda-feira" }, CO);
AppData.upsertEmployee({ ...base, id: "emp-sub", name: "Substituto Fixture", fixedDay: "Quarta-feira" }, CO);
AppData.upsertEmployee({ ...base, id: "emp-x", name: "Cobre Fixture", fixedDay: "Quinta-feira" }, CO);
AppData.transferCoveragePost("emp-car", "emp-sub", CO);
const sub = data.employees.find((e) => e.id === "emp-sub");
assert(sub.coverageHistory.length === 1 && sub.coverageHistory[0].from === "2027-01-10", "Sucessor: posto vale a partir do dia da troca (10/01/2027)");
assert(AppData.resolveCoverageCodeForDate(sub, "2027-01-06") === "" && AppData.resolveCoverageCodeForDate(sub, "2027-01-13") === "NR",
  "Quarta 06/01 (antes da troca) não exige cobertura do sucessor; 13/01 exige NR");

// Nada é apagado.
assert(data.employees.length === 3, "Nenhum funcionário removido pelas regras");

console.log(`\nResultado: ${passed} passou, ${failed} falhou\n`);
if (failed) process.exit(1);
