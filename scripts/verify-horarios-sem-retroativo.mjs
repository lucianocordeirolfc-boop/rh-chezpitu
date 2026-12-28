/**
 * Cadastro — "Alterar horários" em lote, no Chrome real.
 *
 * REGRA: troca de horário vale da data escolhida em diante; escala (tela e
 * impressão) de mês passado mostra o horário da época.
 *
 * Data simulada: 28/12/2026. Fixtures em memória, sem Firebase — nunca produção.
 * Uso: node scripts/verify-horarios-sem-retroativo.mjs [pasta-para-capturas]
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const shots = process.argv[2] || "";
let passed = 0;
let failed = 0;
function assert(cond, msg) {
  if (cond) { passed += 1; console.log(`  ✓ ${msg}`); }
  else { failed += 1; console.error(`  ✗ FALHOU: ${msg}`); }
}

const chrome = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe"
].find((p) => fs.existsSync(p));
if (!chrome) {
  console.error("Chrome/Edge não encontrado — instale o Chrome para rodar esta suíte.");
  process.exit(1);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-horarios-"));
const fileUrl = (rel) => pathToFileURL(path.join(root, rel)).href;
const htmlPath = path.join(tmp, "horarios.html");
fs.writeFileSync(
  htmlPath,
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
${["style", "print", "escala-print"].map((f) => `<link rel="stylesheet" href="${fileUrl(`css/${f}.css`)}">`).join("\n")}
</head><body>
<section id="funcionarios"></section><section id="escala"></section>
<script>
  const RealDate = Date;
  window.__today = "2026-12-28";
  window.Date = class extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(window.__today + "T12:00:00"); }
    static now() { return new RealDate(window.__today + "T12:00:00").getTime(); }
  };
  window.__confirms = []; window.__alerts = []; window.__answer = true;
  window.confirm = (m) => { window.__confirms.push(m); return window.__answer; };
  window.alert = (m) => window.__alerts.push(m);
  window.print = () => { window.__html = document.getElementById("scalePrintContainer").outerHTML; };
  window.App = {
    renderCurrent: () => {}, toast: () => {}, formatDisplayName: (n) => String(n || ""),
    escapeHTML: (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))
  };
</script>
${["import-utils", "data", "scale-rules", "scale-5x2", "funcionarios", "escala"].map((f) => `<script src="${fileUrl(`js/${f}.js`)}"></script>`).join("\n")}
</body></html>`
);

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rh-horarios-profile-"));
const browser = await puppeteer.launch({ executablePath: chrome, headless: "new", userDataDir, args: ["--no-sandbox", "--allow-file-access-from-files"] });

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1500, height: 900 });
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
  await page.evaluate(() => {
    const A = window.AppData;
    A.setActiveCompany?.("Chez Pitu");
    ["funcionarios", "escala"].forEach((p) => A.setPageCompany?.(p, "Chez Pitu"));
    const base = { cpf: "", ctps: "1", role: "Camareira", department: "Governança", status: "Ativo", admissionDate: "2020-01-01", fixedDay: "Segunda-feira", sundayOffWeeks: "2", doubleSundayOff: "false", vtDaily: 10, source: "manual", notes: "nota", coverageHistory: [], updatedAt: 1 };
    A.getCompanyData("Chez Pitu").employees = [
      { ...base, id: "a", name: "Ana Fixture", defaultShift: "07h às 15:20h" },
      { ...base, id: "b", name: "Bia Fixture", cpf: "529.982.247-25", defaultShift: "07h às 15:20h" },
      { ...base, id: "c", name: "Caio Fixture", defaultShift: "08h às 16:20h" },
      { ...base, id: "d", name: "Davi Fixture", defaultShift: "22h às 06:20h" },
      { ...base, id: "e", name: "Eva Fixture", defaultShift: "15:40h às 23:59h" },
      { ...base, id: "i", name: "Inativo Fixture", defaultShift: "07h às 15:20h", status: "Inativo", deactivatedAt: "2026-12-10" }
    ];
    A.getCompanyData("Pengold").employees = [{ ...base, id: "p", name: "Pen Fixture", defaultShift: "07h às 15:20h" }];
    window.__emp = (id) => JSON.parse(JSON.stringify(A.getCompanyData(id === "p" ? "Pengold" : "Chez Pitu").employees.find((x) => x.id === id)));
    window.__cad = () => window.FuncionariosModule.render(document.getElementById("funcionarios"));
    window.__labels = (ym) => {
      document.getElementById("escala").innerHTML = "";
      window.EscalaModule.render(document.getElementById("escala"), ym);
      const read = (row, name, cls) => Object.fromEntries([...document.querySelectorAll(row)].filter((tr) => tr.querySelector(name))
        .map((tr) => [tr.querySelector(name).textContent.trim().split(" ")[0], [...tr.querySelectorAll(cls)].map((x) => x.textContent).join(" | ")]));
      return { tela: read(".scale-table tbody tr", ".emp-name-text", ".emp-shift-label"), folha: read(".scale-print-table tbody tr", ".print-emp-name-text", ".print-emp-shift") };
    };
    window.__click = (sel) => document.querySelector(sel).click();
    window.__setDate = (v) => { const el = document.querySelector("[data-sh-from]"); el.value = v; el.dispatchEvent(new Event("change", { bubbles: true })); };
    window.__cad();
  });

  const before = await page.evaluate(() => ({ nov: window.__labels("2026-11"), a: window.__emp("a"), i: window.__emp("i"), p: window.__emp("p") }));

  console.log("[1] Cancelar, data passada e sem alteração: nada é gravado");
  await page.evaluate(() => { window.__click("#btnEditShifts"); window.__click('[data-sh-add="1"]'); window.__setDate("2026-12-27"); window.__click("[data-sh-apply]"); });
  assert((await page.evaluate(() => window.__alerts.length)) === 1, "Data passada é recusada na tela");
  assert(await page.evaluate(() => { try { AppData.applyShiftChanges("Chez Pitu", [{ employeeId: "a", shift: "x" }], "2026-12-27"); return false; } catch { return true; } }), "Data passada é recusada na camada de dados");
  await page.evaluate(() => { window.__setDate("2026-12-28"); window.__click("[data-sh-reset]"); window.__click("[data-sh-apply]"); });
  assert((await page.evaluate(() => window.__alerts.at(-1))).includes("Nenhum horário"), "Sem alteração: avisa");
  await page.evaluate(() => window.__click("[data-sh-close]"));
  assert(JSON.stringify(await page.evaluate(() => window.__emp("a"))) === JSON.stringify(before.a), "Cadastro idêntico");

  console.log("[2] Todos +1 hora a partir de 15/01/2027, exceto Bia");
  await page.evaluate(() => { window.__click("#btnEditShifts"); window.__setDate("2027-01-15"); window.__click('[data-sh-add="1"]'); });
  const news = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-sh-new]")].map((x) => [x.dataset.shNew, x.value])));
  assert(news["07h às 15:20h"] === "08h às 16:20h" && news["08h às 16:20h"] === "09h às 17:20h", "+1h em cada horário");
  assert(news["22h às 06:20h"] === "23h às 07:20h" && news["15:40h às 23:59h"] === "16:40h às 00:59h", "Virada da meia-noite e minutos preservados");
  assert(!(await page.evaluate(() => Boolean(document.querySelector('[data-sh-person="i"], [data-sh-person="p"]')))), "Só ativos da empresa da aba");
  if (shots) await page.screenshot({ path: path.join(shots, "alterar-horarios.png") });
  await page.evaluate(() => { window.__click('[data-sh-person="b"]'); window.__click("[data-sh-apply]"); });
  const after = await page.evaluate(() => Object.fromEntries(["a", "b", "c", "i", "p"].map((id) => [id, window.__emp(id)])));
  assert(after.a.defaultShift === "08h às 16:20h" && after.c.defaultShift === "09h às 17:20h", "Troca não encadeia (07→08 e 08→09)");
  assert(after.b.defaultShift === "07h às 15:20h" && !after.b.shiftHistory, "Desmarcado não muda");
  assert(JSON.stringify(after.i) === JSON.stringify(before.i) && JSON.stringify(after.p) === JSON.stringify(before.p), "Inativo e outra empresa intactos");
  const { defaultShift, shiftHistory, updatedAt, ...rest } = after.a;
  const { defaultShift: _d, updatedAt: _u, ...restBefore } = before.a;
  assert(JSON.stringify(rest) === JSON.stringify(restBefore) && updatedAt > 1, "Só o horário (e o carimbo de versão) mudou");

  console.log("[3] Escala: tela e impressão");
  const labels = await page.evaluate(() => Object.fromEntries(["2026-11", "2026-12", "2027-01", "2027-02"].map((m) => [m, window.__labels(m)])));
  assert(Object.keys(before.nov.tela).length >= 5 && JSON.stringify(labels["2026-11"]) === JSON.stringify(before.nov), "Novembro idêntico ao de antes");
  for (const where of ["tela", "folha"]) {
    assert(labels["2026-12"][where].Ana === "07h às 15:20h", `Dezembro (${where}): horário antigo`);
    assert(labels["2027-01"][where].Ana === "07h às 15:20h | 15/01: 08h às 16:20h", `Janeiro (${where}): os dois horários, com a data`);
    assert(labels["2027-02"][where].Ana === "08h às 16:20h", `Fevereiro (${where}): horário novo`);
  }
  await page.evaluate(() => window.__labels("2027-01"));
  const cut = await page.evaluate(() => [...document.querySelectorAll(".emp-shift-label")].filter((x) => x.offsetParent && x.scrollWidth > x.clientWidth + 1).length);
  assert(cut === 0, "Horário com data não fica cortado na tela");
  if (shots) await page.screenshot({ path: path.join(shots, "escala-janeiro.png") });
  await page.evaluate(() => { window.__html = null; document.getElementById("printScale").click(); });
  await page.waitForFunction(() => Boolean(window.__html), { timeout: 10000 });
  await page.evaluate(() => {
    document.getElementById("scalePrintContainer")?.remove();
    document.body.insertAdjacentHTML("beforeend", window.__html);
    document.body.classList.add("printing-scale");
  });
  await page.emulateMediaType("print");
  const cutPrint = await page.evaluate(() => [...document.querySelectorAll("#scalePrintContainer .print-emp-shift")].map((x) => [x.scrollWidth, x.clientWidth]));
  assert(cutPrint.length >= 9 && cutPrint.every(([s, c]) => s <= c + 1), "Horário com data não fica cortado na folha");
  if (shots) await page.pdf({ path: path.join(shots, "escala-janeiro.pdf"), landscape: true, format: "A4", printBackground: true });
  await page.emulateMediaType("screen");
  await page.evaluate(() => { document.getElementById("scalePrintContainer")?.remove(); document.body.classList.remove("printing-scale"); });

  console.log("[4] Cadastro: lista, formulário e outras edições");
  const list = await page.evaluate(() => { window.__cad(); return document.querySelector('[data-edit="a"]').closest("tr").textContent; });
  assert(/07h às 15:20h → 08h às 16:20h em 15\/01\/2027/.test(list), "Lista mostra o vigente e o agendado");
  const kept = await page.evaluate(() => {
    const e = window.__emp("a");
    AppData.upsertEmployee({ ...e, notes: "outra" }, "Chez Pitu");
    return window.__emp("a");
  });
  assert(kept.notes === "outra" && JSON.stringify(kept.shiftHistory) === JSON.stringify(shiftHistory), "Editar outro campo mantém a troca agendada");
  await page.evaluate(() => window.__click('[data-edit="b"]'));
  assert(await page.evaluate(() => { const s = document.getElementById("shiftSelect"); return s.value === "07h às 15:20h" && [...s.options].some((o) => o.value === "09h às 17:20h"); }), "Formulário abre com o horário e a lista tem os novos");
  await page.evaluate(() => { document.getElementById("shiftSelect").value = "10h às 18:20h"; document.getElementById("employeeForm").requestSubmit(); });
  const b = await page.evaluate(() => ({ e: window.__emp("b"), alerts: window.__alerts.slice(2), nov: window.__labels("2026-11").tela.Bia, dez: window.__labels("2026-12").tela.Bia }));
  assert(b.e.defaultShift === "10h às 18:20h" && b.nov === "07h às 15:20h" && b.dez === "07h às 15:20h | 28/12: 10h às 18:20h", `Troca pelo formulário vale de hoje em diante ${b.alerts.join()}`);

  console.log("[5] Nova troca, desistência e passagem do tempo");
  const r = await page.evaluate(() => {
    const A = AppData;
    const find = (id) => A.getCompanyData("Chez Pitu").employees.find((x) => x.id === id);
    A.applyShiftChanges("Chez Pitu", [{ employeeId: "c", shift: "10h às 18:20h" }], "2027-01-10");
    const antecipada = window.__emp("c").shiftHistory;
    A.applyShiftChanges("Chez Pitu", [{ employeeId: "a", shift: "09h às 17:20h" }], "2027-03-01");
    const jan31 = A.resolveShiftForDate(find("a"), "2027-02-28");
    window.__today = "2027-04-05";
    A.applyShiftChanges("Chez Pitu", [{ employeeId: "a", shift: "07h às 15:20h" }], "2027-04-05");
    return { antecipada, jan31, passado: ["2026-12-31", "2027-01-14", "2027-01-15", "2027-03-01", "2027-04-04", "2027-04-05"].map((d) => A.resolveShiftForDate(find("a"), d).slice(0, 3)).join(",") };
  });
  assert(JSON.stringify(r.antecipada) === JSON.stringify([{ shift: "08h às 16:20h", from: "" }, { shift: "10h às 18:20h", from: "2027-01-10" }]), "Troca anterior à agendada substitui a agendada");
  assert(r.jan31 === "08h às 16:20h", "Troca posterior preserva a anterior");
  assert(r.passado === "07h,07h,08h,09h,09h,07h", `Várias trocas: cada data com o horário da época (${r.passado})`);

  assert(pageErrors.length === 0, `Sem erros de JavaScript (${pageErrors.join(" | ")})`);
} finally {
  await browser.close();
  for (const dir of [userDataDir, tmp]) { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
}

console.log(`\nResultado: ${passed} passou, ${failed} falhou\n`);
if (failed) process.exit(1);
