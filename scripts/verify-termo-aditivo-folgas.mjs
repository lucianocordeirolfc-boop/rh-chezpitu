/**
 * Termo Aditivo à CCT 2026/2027 (MR010594/2026 — CCT RJ 001750/2026),
 * cláusulas 6ª e 7ª — flexibilização das folgas na Escala (js/scale-5x2.js).
 *
 * Cobre:
 *  - vigência 01/12/2026 a 31/03/2027; total mensal cobrado a partir de
 *    jan/2027 (dez/2026 = transição); abr/2027 volta à 5x2 semanal;
 *  - cl. 6ª, I: 9 folgas (meses de 30/31 dias) e 8 (fevereiro), distribuídas
 *    livremente no mês; CO não conta; dispensa proporcional (férias,
 *    atestado, licença, suspensão, admissão/desligamento);
 *  - cl. 6ª, II: no máximo 6 dias seguidos (folga até o 7º); fora do termo, 5;
 *  - cl. 6ª, III: folga de um mês não completa o outro;
 *  - cl. 7ª: FT (folga trabalhada) — dia trabalhado; conta no total só na Alta
 *    Temporada (16/12/2026 a 31/03/2027) e no máximo 1 por semana (seg→dom);
 *    não interrompe a sequência de dias seguidos;
 *  - código FT no cadastro de códigos, VT e "dia trabalhado";
 *  - tela da Escala: faixa/aviso mensal, nada bloqueia o Salvar.
 *
 * Fixtures em memória — nunca a base de produção.
 * Uso: node scripts/verify-termo-aditivo-folgas.mjs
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

const { AppData, Scale5x2, ScaleRules } = load();
const ativo = (id, name, extra = {}) => ({ id, name, status: "Ativo", admissionDate: "2020-01-01", ...extra });
const byMap = (map) => (employee, date) => (map[employee.id] || {})[date] || "";
const monthly = (yearMonth, employees, getCode) => Scale5x2.validateMonth({ yearMonth, employees, getCode });
const alertsFor = (yearMonth, employee, getCode) => Scale5x2.consecutiveWorkAlerts({ yearMonth, employees: [employee], getCode });
const pad = (n) => String(n).padStart(2, "0");
/** Folgas nos dias informados do mês; demais dias em branco (trabalhado). */
const offDays = (yearMonth, days, code = "FOLGA") => Object.fromEntries(days.map((d) => [`${yearMonth}-${pad(d)}`, code]));

console.log("\n=== TESTE: Termo Aditivo CCT 2026/2027 — cláusulas 6ª e 7ª ===\n");

// ── 1. Vigência e mínimo mensal ─────────────────────────────────────────────
console.log("[1] Vigência e mínimo mensal");
assert(Scale5x2.FLEX_START === "2026-12-01" && Scale5x2.FLEX_END === "2027-03-31", "Vigência do termo: 01/12/2026 a 31/03/2027");
assert(Scale5x2.HIGH_SEASON_START === "2026-12-16" && Scale5x2.HIGH_SEASON_END === "2027-03-31", "Alta Temporada (cl. 7ª, §2º): 16/12/2026 a 31/03/2027");
assert(Scale5x2.monthlyRestRequired("2027-01") === 9, "Janeiro (31 dias): 9 folgas");
assert(Scale5x2.monthlyRestRequired("2027-02") === 8, "Fevereiro (28 dias): 8 folgas");
assert(Scale5x2.monthlyRestRequired("2028-02") === 8, "Fevereiro bissexto (29 dias): 8 folgas");
assert(Scale5x2.monthlyRestRequired("2027-04") === 9, "Mês de 30 dias: 9 folgas");
assert(Scale5x2.isFlexMonth("2026-12") && Scale5x2.isFlexMonth("2027-03"), "Dez/2026 a mar/2027 na flexibilização");
assert(!Scale5x2.isFlexMonth("2026-11") && !Scale5x2.isFlexMonth("2027-04"), "Nov/2026 e abr/2027 fora");
assert(!Scale5x2.isMonthlyEnforced("2026-12"), "Dez/2026: transição (2 folgas semanais só desde 16/12) — total mensal não cobrado");
assert(Scale5x2.isMonthlyEnforced("2027-01") && Scale5x2.isMonthlyEnforced("2027-03"), "Jan a mar/2027: total mensal cobrado");
{
  const dez = monthly("2026-12", [ativo("z", "Zé")], () => "");
  assert(dez.mode === "monthly" && !dez.enforced && dez.violations.length === 0, "Dez/2026 sem folga: nenhum aviso mensal");
  const abr = monthly("2027-04", [ativo("z", "Zé")], () => "");
  assert(abr.mode === "weekly" && abr.enforced && abr.violations.length === 3, "Abr/2027: volta a 5x2 semanal (3 semanas cobradas)");
}

// ── 2. Cl. 6ª, I — total do mês, distribuição livre ─────────────────────────
console.log("[2] Total mensal com distribuição livre");
{
  const emp = ativo("k", "Kátia Flex");
  // 9 folgas concentradas: 3 numa semana, 1 noutra — sem 7 dias seguidos.
  const nine = { k: offDays("2027-01", [1, 2, 3, 9, 15, 16, 22, 28, 31]) };
  const ok = monthly("2027-01", [emp], byMap(nine));
  assert(ok.enforced && ok.violations.length === 0, "9 folgas no mês, distribuição desigual: OK");
  const eight = { k: offDays("2027-01", [1, 2, 3, 9, 15, 16, 22, 28]) };
  const bad = monthly("2027-01", [emp], byMap(eight));
  assert(bad.violations.length === 1 && bad.violations[0].missing === 1 && bad.violations[0].required === 9, "8 folgas em janeiro: falta 1 de 9");
  assert(
    /Kátia Flex: falta 1 folga no mês 01\/2027 — tem 8 de 9\./.test(bad.violations[0]?.message || ""),
    `Mensagem: '${bad.violations[0]?.message}'`
  );
  const domMix = { k: { ...offDays("2027-01", [4, 8, 12, 16, 20, 24, 28]), ...offDays("2027-01", [10, 31], "DOM") } };
  assert(monthly("2027-01", [emp], byMap(domMix)).violations.length === 0, "FOLGA + DOM somam no total");
  const withCo = { k: { ...offDays("2027-01", [4, 8, 12, 16, 20, 24, 28, 31]), "2027-01-10": "CO" } };
  const co = monthly("2027-01", [emp], byMap(withCo));
  assert(co.violations.length === 1 && co.violations[0].missing === 1, "CO (compensação de feriado) não conta como folga do mês");
  const feb = { k: offDays("2027-02", [1, 5, 9, 13, 17, 21, 25, 28]) };
  assert(monthly("2027-02", [emp], byMap(feb)).violations.length === 0, "Fevereiro: 8 folgas bastam");
}

// ── 3. Cl. 6ª, III — sem transferência entre meses ─────────────────────────
console.log("[3] Folga não passa para o mês seguinte");
{
  const emp = ativo("t", "Túlio");
  const map = { t: { ...offDays("2027-01", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), ...offDays("2027-02", [7, 14, 21]) } };
  const feb = monthly("2027-02", [emp], byMap(map));
  assert(feb.violations.length === 1 && feb.violations[0].missing === 5, "11 folgas em janeiro não completam fevereiro (3 de 8)");
}

// ── 4. Dispensa proporcional ────────────────────────────────────────────────
console.log("[4] Dispensa proporcional");
{
  const emp = ativo("f", "Fátima");
  const ferias = {};
  for (let d = 1; d <= 15; d += 1) ferias[`2027-01-${pad(d)}`] = "FÉRIAS";
  // 16 dias elegíveis → floor(9 × 16 / 31) = 4.
  const r = Scale5x2.evaluateFlexMonth(emp, "2027-01", (e, d) => ferias[d] || (["2027-01-17", "2027-01-24", "2027-01-31"].includes(d) ? "DOM" : ""));
  assert(r.eligibleDays === 16 && r.required === 4, `Férias 01–15/01: mínimo proporcional 4 (obtido ${r.required})`);
  assert(r.missing === 1, "3 folgas nos 16 dias: falta 1");
  const all = Scale5x2.evaluateFlexMonth(emp, "2027-01", () => "FÉRIAS");
  assert(all.exempt === true, "Mês inteiro de férias: dispensado");
  const admit = ativo("a", "Ana", { admissionDate: "2027-01-22" }); // 10 dias → floor(90/31) = 2
  const ra = Scale5x2.evaluateFlexMonth(admit, "2027-01", byMap({ a: offDays("2027-01", [24, 31], "DOM") }));
  assert(ra.required === 2 && ra.missing === 0, "Admitida em 22/01: mínimo 2, cumprido");
  const gone = { id: "g", name: "Gil", status: "Inativo", deactivatedAt: "2027-01-10", admissionDate: "2020-01-01" };
  const rg = Scale5x2.evaluateFlexMonth(gone, "2027-01", byMap({ g: offDays("2027-01", [3, 6, 9]) }));
  assert(rg.eligibleDays === 10 && rg.required === 2 && rg.missing === 0, "Desligado em 10/01: mínimo 2 (10 dias), cumprido");
  const atestado = Scale5x2.evaluateFlexMonth(emp, "2027-01", (e, d) => (d === "2027-01-05" ? "ATESTADO" : ""));
  assert(atestado.required === 8, "1 dia de atestado em janeiro: floor(9 × 30/31) = 8");
}

// ── 5. Cl. 7ª — folga trabalhada (FT) ─────────────────────────────────────────────
console.log("[5] Folga trabalhada (FT) — cl. 7ª");
{
  assert(Scale5x2.PAID_FOLGA_CODE === "FT", "Código FT (folga trabalhada)");
  const emp = ativo("p", "Paulo FT");
  // 5 folgas (F/D) + 4 FT (1 por semana) = 9.
  const map = {
    p: {
      ...offDays("2027-01", [3, 10, 17, 24, 31], "DOM"),
      ...offDays("2027-01", [6, 13, 20, 27], "FT")
    }
  };
  const ok = monthly("2027-01", [emp], byMap(map));
  assert(ok.violations.length === 0, "5 folgas + 4 FT (1 por semana) = 9: OK");
  const r = Scale5x2.evaluateFlexMonth(emp, "2027-01", byMap(map));
  assert(r.restDays === 5 && r.paidFolgas === 4, "Conta 5 folgas gozadas e 4 pagas");
  // 2ª FT na mesma semana (seg 04 a dom 10) não conta.
  const twice = JSON.parse(JSON.stringify(map));
  twice.p["2027-01-07"] = "FT";
  delete twice.p["2027-01-31"];
  const r2 = Scale5x2.evaluateFlexMonth(emp, "2027-01", byMap(twice));
  assert(r2.paidFolgas === 4 && r2.ignoredPaidFolgas.join() === "2027-01-07", "2ª FT da semana 04–10/01 ignorada");
  assert(r2.missing === 1, "… e a folga que faltou continua faltando");
  // FT na semana que atravessa o mês: a de 01/02 (seg) não vê a de 31/01 (dom, semana anterior).
  const cross = Scale5x2.evaluateFlexMonth(emp, "2027-02", (e, d) => (d === "2027-02-03" ? "FT" : d === "2027-02-01" ? "FT" : ""));
  assert(cross.paidFolgas === 1, "Semana 01–07/02: só 1 FT conta");
  const prevWeek = Scale5x2.evaluateFlexMonth(emp, "2027-03", (e, d) => (d === "2027-03-01" || d === "2027-02-28" ? "FT" : ""));
  assert(prevWeek.paidFolgas === 1, "FT de 28/02 (dom) é de outra semana: FT de 01/03 conta");
  const sameWeekPrevMonth = Scale5x2.evaluateFlexMonth(emp, "2027-01", (e, d) => (d === "2026-12-29" || d === "2027-01-01" ? "FT" : ""));
  assert(sameWeekPrevMonth.paidFolgas === 0, "FT de 29/12 já ocupa a semana 28/12–03/01: FT de 01/01 não conta");
  // Fora da Alta Temporada não conta.
  const early = Scale5x2.evaluateFlexMonth(emp, "2026-12", (e, d) => (d === "2026-12-09" || d === "2026-12-22" ? "FT" : ""));
  assert(early.paidFolgas === 1 && early.ignoredPaidFolgas.join() === "2026-12-09", "FT em 09/12/2026 (antes da Alta Temporada) não conta; 22/12 conta");
  // FT é dia trabalhado: não interrompe a sequência.
  const run = { p: { ...offDays("2027-01", [3, 10], "DOM"), "2027-01-06": "FT" } };
  const alerts = alertsFor("2027-01", emp, (e, d) => (d < "2027-01-03" || d > "2027-01-10" ? "FOLGA" : byMap(run)(e, d)));
  assert(alerts.length === 0, "04–09/01 = 6 dias com FT no meio: dentro do limite de 6");
  const run7 = (e, d) => (d < "2027-01-03" || d > "2027-01-10" ? "FOLGA" : d === "2027-01-03" ? "DOM" : d === "2027-01-06" ? "FT" : "");
  const a7 = alertsFor("2027-01", emp, run7);
  assert(a7.length === 1 && a7[0].length === 7, "04–10/01 = 7 dias (FT no meio conta como trabalho): alerta");
}

// ── 6. Cl. 6ª, II — no máximo 6 dias seguidos ──────────────────────────────
console.log("[6] Máximo de 6 dias seguidos");
{
  assert(Scale5x2.MAX_CONSECUTIVE_WORK_DAYS === 6 && Scale5x2.FLEX_MAX_CONSECUTIVE_WORK_DAYS === 6, "Limite na vigência: 6");
  const emp = ativo("s", "Sônia");
  const six = (e, d) => (d < "2027-01-04" || d > "2027-01-09" ? "FOLGA" : "");
  assert(alertsFor("2027-01", emp, six).length === 0, "6 dias seguidos (04–09/01) + folga no 7º: sem alerta");
  const seven = (e, d) => (d < "2027-01-04" || d > "2027-01-10" ? "FOLGA" : "");
  const list = alertsFor("2027-01", emp, seven);
  assert(list.length === 1 && list[0].length === 7 && list[0].limit === 6, "7 dias seguidos: alerta");
  assert(list[0]?.restDueDay === "2027-01-10" && list[0]?.sixthDay === "2027-01-10", "Folga deveria cair em 10/01 (7º dia)");
  assert(
    /Sônia: 7 dias seguidos sem folga \(04\/01\/2027 a 10\/01\/2027\) — a folga deveria cair no 7º dia \(10\/01\/2027\)/.test(list[0]?.message || ""),
    `Mensagem: '${list[0]?.message}'`
  );
  // Virada da vigência: 6 dias em abril/2027 (fora do termo) voltam a alertar.
  const apr = (e, d) => (d < "2027-04-05" || d > "2027-04-10" ? "FOLGA" : "");
  const aprList = alertsFor("2027-04", emp, apr);
  assert(aprList.length === 1 && aprList[0].limit === 5, "Abr/2027 (fora do termo): 6 dias seguidos voltam a alertar (limite 5)");
  // Dez/2026 (transição): limite 6 cobrado desde 21/12.
  const dec = (e, d) => (d < "2026-12-21" || d > "2026-12-26" ? "FOLGA" : "");
  assert(alertsFor("2026-12", emp, dec).length === 0, "Dez/2026: 21–26/12 (6 dias) sem alerta");
  // A 5x2 mensal e o limite de dias seguidos são independentes.
  const nineBadRun = { s: offDays("2027-01", [1, 2, 3, 4, 5, 6, 7, 8, 9]) }; // 10 a 31 = 22 dias seguidos
  assert(monthly("2027-01", [emp], byMap(nineBadRun)).violations.length === 0, "9 folgas no início do mês cumprem o total…");
  assert(alertsFor("2027-01", emp, byMap(nineBadRun)).length === 1, "… mas 22 dias seguidos geram o alerta de dias seguidos");
}

// ── 7. Código FT no sistema (FP = nome antigo) ─────────────────────────────────────────────────
console.log("[7] Código FT");
{
  const ft = AppData.SCALE_CODES.find((item) => item.code === "FT");
  assert(Boolean(ft) && /Folga trabalhada/.test(ft.label), `FT na lista de códigos da Escala (${ft?.label})`);
  assert(!AppData.SCALE_CODES.some((item) => item.code === "FP"), "FP (nome antigo) fora da lista de códigos");
  assert(AppData.VT_WORKED_CODES.has("FP") && AppData.isWorkedScaleCode("FP") === true, "FP antigo continua dia trabalhado (sinônimo de FT)");
  {
    const emp = ativo("l", "Legado FP");
    const r = Scale5x2.evaluateFlexMonth(emp, "2027-01", (e, d) => (d === "2027-01-06" ? "FP" : d === "2027-01-07" ? "FT" : ""));
    assert(r.paidFolgas === 1 && r.ignoredPaidFolgas.join() === "2027-01-07", "FP antigo conta como FT (e ocupa a semana)");
  }
  assert(AppData.VT_WORKED_CODES.has("FT"), "FT recebe VT (dia trabalhado — cl. 14ª)");
  assert(AppData.isWorkedScaleCode("FP") === true, "FP é dia trabalhado (feriado trabalhado / dashboards)");
  assert(!AppData.NOT_WORKED_SCALE_CODES.has("FP"), "FP fora dos códigos 'não trabalhado'");
  assert(typeof ScaleRules === "object", "scale-rules carregado com FP");
}

// ── 8. Tela da Escala ───────────────────────────────────────────────────────
console.log("[8] Tela da Escala");
{
  const src = fs.readFileSync(path.join(root, "js/escala.js"), "utf8");
  const save = src.slice(src.indexOf("function saveScaleDraft"), src.indexOf("function exportExcel"));
  assert(/result\.mode === "monthly"/.test(src) && /Termo Aditivo CCT 2026\/2027, cl\. 6ª/.test(src), "Faixa mensal do termo aditivo na Escala");
  assert(/abaixo de \$\{result\.required\} folgas no mês — termo aditivo CCT \(só aviso\)/.test(save), "Aviso mensal no Salvar");
  assert(!/return false/.test(save), "Nenhuma regra bloqueia o Salvar");
  assert(/print-swatch code-ft">FT/.test(src), "Legenda impressa inclui FT");
  const css = fs.readFileSync(path.join(root, "css/escala-print.css"), "utf8");
  assert(/:is\(\.code-ft, \.code-fp\) \{/.test(css), "Cor do FT (e FP antigo) na impressão");
}

console.log(`\nResultado: ${passed} passou, ${failed} falhou\n`);
process.exit(failed ? 1 : 0);
