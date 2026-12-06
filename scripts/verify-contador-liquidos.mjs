/**
 * Informações Contador → sub-aba "Líquidos dos Contracheques" (desde 2026-12-04).
 *
 * Parte 1 (Chrome real, módulos verdadeiros, base 100% em memória — nunca a
 * produção):
 *  - lista do mês: só quem foi admitido até o mês (admitido em 03/12 não entra
 *    em novembro), inativo aparece até o mês do desligamento, valor já gravado
 *    nunca some (marcado "fora do mês");
 *  - digitação 1.234,56 / 800 / inválido, total e contagem ao vivo;
 *  - grava só o funcionário editado; Lançamentos e outra empresa intactos;
 *  - Imprimir / PDF com a mesma lista e o total.
 * Parte 2 (sandbox Node): transporte no Firebase aninhado em
 * ferias/<empresa>/__contadorLiquidos (sem nó novo), payload válido para o
 * RTDB, ida e volta e merge newer-wins entre computadores.
 *
 * Uso: node scripts/verify-contador-liquidos.mjs
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-contador-liq-"));
const fileUrl = (rel) => pathToFileURL(path.join(root, rel)).href;
const htmlPath = path.join(tmp, "contador.html");
fs.writeFileSync(
  htmlPath,
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link rel="stylesheet" href="${fileUrl("css/style.css")}">
</head><body>
<section id="contador"></section>
<script>
  window.__toasts = [];
  window.confirm = () => true;
  window.alert = () => {};
  window.App = {
    renderCurrent: () => {},
    toast: (m, t) => window.__toasts.push({ m, t }),
    formatDisplayName: (n) => String(n || ""),
    escapeHTML: (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))
  };
</script>
<script src="${fileUrl("js/import-utils.js")}"></script>
<script src="${fileUrl("js/data.js")}"></script>
<script src="${fileUrl("js/scale-rules.js")}"></script>
<script src="${fileUrl("js/scale-5x2.js")}"></script>
<script src="${fileUrl("js/contador.js")}"></script>
</body></html>`
);

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rh-contador-liq-profile-"));
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  userDataDir,
  args: ["--no-sandbox", "--allow-file-access-from-files"]
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 1000 });
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });

  console.log("\n=== TESTE: Contador — Líquidos dos Contracheques ===\n");

  await page.evaluate(() => {
    const A = window.AppData;
    const company = "Chez Pitu";
    A.setPageCompany?.("contador", company);
    const data = A.getCompanyData(company);
    const base = { department: "Salão", status: "Ativo", role: "Garçom" };
    data.employees = [
      { ...base, id: "e-ana", name: "Ana Paula de Santana", admissionDate: "2026-12-03" },
      { ...base, id: "e-bruno", name: "Bruno Fixture", admissionDate: "2020-01-01" },
      { ...base, id: "e-carla", name: "Carla Fixture", admissionDate: "2021-05-01", status: "Inativo", deactivatedAt: "2026-11-15" },
      { ...base, id: "e-dani", name: "Dani Fixture", admissionDate: "2021-05-01", status: "Inativo", deactivatedAt: "2026-10-20" },
      { ...base, id: "e-edu", name: "Edu Fixture", admissionDate: "2026-11-30" },
      { ...base, id: "e-fabi", name: "Fabi Fixture", admissionDate: "03/12/2026" },
      { ...base, id: "e-gil", name: "Gil Fixture", admissionDate: "2026-12-10" }
    ];
    data.contadorLancamentos = { "2026-11": [{ employeeId: "e-bruno", vales: 50, updatedAt: 1000 }] };
    data.contadorLiquidos = {
      "2026-11": [{ employeeId: "e-gil", valor: 100, updatedAt: 1000 }],
      "2026-10": [{ employeeId: "e-bruno", valor: 999.99, updatedAt: 1000 }]
    };
    const peng = A.getCompanyData("Pengold");
    peng.employees = [{ ...base, id: "p-hugo", name: "Hugo Pengold", admissionDate: "2020-01-01" }];
    peng.contadorLiquidos = { "2026-11": [{ employeeId: "p-hugo", valor: 500, updatedAt: 1000 }] };
    window.__company = company;
    window.__lancAntes = JSON.stringify(data.contadorLancamentos);
    window.__outubroAntes = JSON.stringify(data.contadorLiquidos["2026-10"]);
    window.__pengAntes = JSON.stringify(peng.contadorLiquidos);
    window.__liq = (id, ym = "2026-11") => (A.getCompanyData(company).contadorLiquidos[ym] || []).find((l) => l.employeeId === id) || null;
    const host = document.getElementById("contador");
    host._contadorYearMonth = "2026-11";
    host._contadorActiveTab = "liquidos";
    window.ContadorModule.render(host);
  });

  const readTable = () => page.evaluate(() => ({
    tab: document.querySelector(".contador-tab.active")?.textContent || "",
    names: [...document.querySelectorAll(".liquidos-table tbody tr td:first-child")].map((td) => td.textContent.trim()),
    total: document.getElementById("liquidosTotal")?.textContent.trim() || "",
    lancados: document.getElementById("liquidosLancados")?.textContent.trim() || "",
    foot: document.querySelector(".liquidos-table tfoot")?.textContent.replace(/\s+/g, " ").trim() || "",
    printBtn: Boolean(document.getElementById("btnPrintLiquidos"))
  }));

  // ── 1. Quem aparece em novembro/2026 ────────────────────────────────────
  console.log("[1] Lista de novembro/2026");
  let s = await readTable();
  assert(s.tab === "Líquidos dos Contracheques", `Sub-aba ativa: "${s.tab}"`);
  assert(s.printBtn, "Botão Imprimir / PDF na sub-aba");
  const nomes = s.names.join(" | ");
  assert(!/Ana Paula/.test(nomes), "Ana Paula (admitida 03/12/2026) NÃO aparece em novembro");
  assert(!/Fabi/.test(nomes), "Admissão em dd/mm/aaaa (03/12/2026) também fica fora de novembro");
  assert(/Bruno Fixture/.test(nomes), "Bruno (admitido 2020) aparece");
  assert(/Edu Fixture/.test(nomes), "Edu (admitido 30/11/2026) aparece");
  assert(/Carla Fixture inativo/.test(nomes), "Carla (desligada 15/11) aparece em novembro, marcada inativa");
  assert(!/Dani/.test(nomes), "Dani (desligada em outubro) não aparece em novembro");
  assert(/Gil Fixture fora do mês/.test(nomes), "Gil (admitido 10/12) aparece só porque já tem valor gravado, marcado");
  assert(!/Hugo/.test(nomes), "Funcionário da Pengold não aparece na Chez Pitu");
  assert(s.names[0].startsWith("Bruno") && s.names[s.names.length - 1].startsWith("Gil"), `Ordem alfabética (${nomes})`);
  const largura = await page.evaluate(() => Math.round(document.querySelector(".liquidos-table").getBoundingClientRect().width));
  assert(largura < 700, `Tabela compacta: largura pelo conteúdo, não 100% da tela (${largura}px)`);
  assert(s.total === "R$ 100,00" && s.lancados === "1", `Total inicial R$ 100,00 / 1 lançado (${s.total}, ${s.lancados})`);

  // ── 2. Digitação ────────────────────────────────────────────────────────
  console.log("[2] Lançar valores");
  const typeValue = (id, text) => page.evaluate((id, text) => {
    const input = document.querySelector(`[data-liquido-input="${id}"]`);
    input.value = text;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    return input.value;
  }, id, text);
  let shown = await typeValue("e-bruno", "1.234,56");
  s = await page.evaluate(() => window.__liq("e-bruno"));
  assert(s?.valor === 1234.56 && s.updatedAt > 1000, `Bruno gravado 1234.56 com carimbo (${s?.valor})`);
  assert(shown === "1.234,56", `Campo reformatado "${shown}"`);
  await typeValue("e-edu", "800");
  await typeValue("e-carla", "1500.5");
  s = await readTable();
  assert(s.total === "R$ 3.635,06", `Total ao vivo = 1.234,56 + 800 + 1.500,50 + 100 (${s.total})`);
  assert(s.lancados === "4", `4 lançados (${s.lancados})`);
  const toastsAntes = await page.evaluate(() => window.__toasts.length);
  await typeValue("e-edu", "abc");
  s = await page.evaluate(() => ({
    edu: window.__liq("e-edu")?.valor,
    invalid: document.querySelector('[data-liquido-input="e-edu"]').classList.contains("is-invalid"),
    toast: window.__toasts.slice(-1)[0]
  }));
  assert(s.edu === 800 && s.invalid && s.toast?.t === "warning", "Valor inválido: aviso, campo marcado e nada gravado");
  assert(toastsAntes > 0, "Toast de confirmação ao salvar");
  await typeValue("e-edu", "");
  s = await page.evaluate(() => window.__liq("e-edu"));
  assert(s?.valor === 0, "Campo apagado grava 0 (registro não some, nunca null)");

  // ── 3. Isolamento ───────────────────────────────────────────────────────
  console.log("[3] Nada mais alterado");
  s = await page.evaluate(() => ({
    lanc: JSON.stringify(window.AppData.getCompanyData(window.__company).contadorLancamentos) === window.__lancAntes,
    out: JSON.stringify(window.AppData.getCompanyData(window.__company).contadorLiquidos["2026-10"]) === window.__outubroAntes,
    peng: JSON.stringify(window.AppData.getCompanyData("Pengold").contadorLiquidos) === window.__pengAntes,
    gil: window.__liq("e-gil")
  }));
  assert(s.lanc, "Lançamentos do Contador intactos");
  assert(s.out, "Outro mês (outubro) intacto");
  assert(s.peng, "Pengold intacta");
  assert(s.gil?.valor === 100 && s.gil.updatedAt === 1000, "Valor do Gil não regravado");

  // ── 4. Imprimir / PDF ───────────────────────────────────────────────────
  console.log("[4] Imprimir / PDF");
  const printed = await page.evaluate(async () => {
    let out = null;
    window.print = () => {
      const pc = document.getElementById("resumoPrintContainer");
      out = {
        html: pc?.innerHTML || "",
        rows: [...(pc?.querySelectorAll("tbody tr") || [])].map((tr) => [...tr.cells].map((td) => td.textContent.trim())),
        foot: pc?.querySelector("tfoot")?.textContent.replace(/\s+/g, " ").trim() || "",
        portrait: document.body.classList.contains("printing-contador-portrait"),
        page: document.getElementById("contador-page-override")?.textContent || ""
      };
    };
    document.getElementById("btnPrintLiquidos").click();
    await new Promise((r) => setTimeout(r, 400));
    out.cleaned = !document.getElementById("resumoPrintContainer") && !document.body.classList.contains("printing-contador");
    return out;
  });
  assert(/Valores Líquidos dos Contracheques/.test(printed.html) && /Novembro 2026/.test(printed.html), "PDF com título e mês");
  assert(printed.rows.length === 4 && !/Ana Paula/.test(printed.html), `PDF com as 4 linhas da tela, sem Ana Paula (${printed.rows.length})`);
  const bruno = printed.rows.find((r) => /Bruno/.test(r[1]));
  assert(bruno?.[3] === "R$ 1.234,56", `PDF: Bruno R$ 1.234,56 (${bruno?.[3]})`);
  assert(/R\$ 2\.835,06/.test(printed.foot), `PDF: total R$ 2.835,06 (${printed.foot})`);
  assert(printed.portrait && /A4 portrait/.test(printed.page), "PDF em A4 retrato");
  assert(printed.cleaned, "Área de impressão removida após imprimir");

  // ── 5. Dezembro ─────────────────────────────────────────────────────────
  console.log("[5] Dezembro/2026");
  s = await page.evaluate(() => {
    const host = document.getElementById("contador");
    host._contadorYearMonth = "2026-12";
    window.ContadorModule.render(host);
    return [...document.querySelectorAll(".liquidos-table tbody tr td:first-child")].map((td) => td.textContent.trim()).join(" | ");
  });
  assert(/Ana Paula de Santana/.test(s), "Ana Paula aparece em dezembro");
  assert(!/Carla/.test(s), "Carla (desligada em novembro) não aparece em dezembro");
  assert(/Gil Fixture/.test(s) && !/fora do mês/.test(s), "Gil aparece em dezembro normalmente");

  // ── 5b. 13º salário: "Novembro 13" (1ª parcela) e "Dezembro 13" (2ª) ────
  console.log("[5b] 13º salário — Novembro 13 / Dezembro 13");
  s = await page.evaluate(() => {
    const host = document.getElementById("contador");
    host._contadorYearMonth = "2026-11";
    window.ContadorModule.render(host);
    const opts = [...document.querySelectorAll("#contadorMonth option")].map((o) => o.value + "=" + o.textContent);
    return { opts };
  });
  const ordem = s.opts.join(" | ");
  assert(/11=Novembro \| 13-1=Novembro 13 \| 12=Dezembro \| 13-2=Dezembro 13$/.test(ordem), `Seletor: Novembro 13 após Novembro e Dezembro 13 após Dezembro (${ordem.slice(-80)})`);
  assert(s.opts.length === 14, `12 meses + 2 parcelas do 13º (${s.opts.length})`);

  // Escolhe "Novembro 13" no seletor.
  s = await page.evaluate(() => {
    const sel = document.getElementById("contadorMonth");
    sel.value = "13-1";
    sel.dispatchEvent(new Event("change", { bubbles: true }));
    return {
      ym: document.getElementById("contador")._contadorYearMonth,
      sel: document.getElementById("contadorMonth").value,
      help: document.querySelector(".liquidos-help")?.textContent || "",
      names: [...document.querySelectorAll(".liquidos-table tbody tr td:first-child")].map((td) => td.textContent.trim()).join(" | "),
      total: document.getElementById("liquidosTotal")?.textContent.trim()
    };
  });
  assert(s.ym === "2026-13-1" && s.sel === "13-1", `Período 2026-13-1 selecionado (${s.ym})`);
  const corte = await page.evaluate(() => {
    const sel = document.getElementById("contadorMonth");
    const probe = document.createElement("span");
    const cs = getComputedStyle(sel);
    probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font:${cs.font}`;
    probe.textContent = "Novembro 13";
    document.body.appendChild(probe);
    const texto = probe.getBoundingClientRect().width;
    probe.remove();
    const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    return { caixa: sel.clientWidth - pad, texto };
  });
  assert(corte.caixa >= corte.texto, `"Novembro 13" cabe inteiro na caixa do mês (${Math.round(corte.caixa)}px ≥ ${Math.round(corte.texto)}px)`);
  assert(/Novembro 13 2026 \(13º salário — 1ª parcela\)/.test(s.help), `Texto identifica a 1ª parcela (${s.help.slice(0, 90)})`);
  assert(/Bruno/.test(s.names) && /Carla Fixture inativo/.test(s.names) && !/Ana Paula/.test(s.names), "Novembro 13 usa a folha de novembro (Ana Paula fora, Carla dentro)");
  assert(!/Gil/.test(s.names), "Valor do Gil em novembro não vaza para o 13º");
  assert(s.total === "R$ 0,00", `13º começa sem valores (${s.total})`);
  await typeValue("e-bruno", "2.000,00");
  s = await page.evaluate(() => ({
    p1: window.__liq("e-bruno", "2026-13-1")?.valor,
    nov: window.__liq("e-bruno", "2026-11")?.valor,
    out: JSON.stringify(window.AppData.getCompanyData(window.__company).contadorLiquidos["2026-10"]) === window.__outubroAntes
  }));
  assert(s.p1 === 2000, `Bruno 1ª parcela gravada em 2026-13-1 (${s.p1})`);
  assert(s.nov === 1234.56 && s.out, "Líquido de novembro e outubro intactos");

  // Imprimir a 1ª parcela.
  const printed13 = await page.evaluate(async () => {
    let html = "";
    window.print = () => { html = document.getElementById("resumoPrintContainer")?.innerHTML || ""; };
    document.getElementById("btnPrintLiquidos").click();
    await new Promise((r) => setTimeout(r, 400));
    return html;
  });
  assert(/Mês: Novembro 13 2026 \(13º salário — 1ª parcela\)/.test(printed13) && /R\$ 2\.000,00/.test(printed13), "PDF da 1ª parcela com título e valor");

  // "Dezembro 13" = 2ª parcela, folha de dezembro.
  s = await page.evaluate(() => {
    const sel = document.getElementById("contadorMonth");
    sel.value = "13-2";
    sel.dispatchEvent(new Event("change", { bubbles: true }));
    return {
      ym: document.getElementById("contador")._contadorYearMonth,
      help: document.querySelector(".liquidos-help")?.textContent || "",
      names: [...document.querySelectorAll(".liquidos-table tbody tr td:first-child")].map((td) => td.textContent.trim()).join(" | ")
    };
  });
  assert(s.ym === "2026-13-2" && /Dezembro 13 2026 \(13º salário — 2ª parcela\)/.test(s.help), `Período 2026-13-2 (${s.ym})`);
  assert(/Ana Paula/.test(s.names) && !/Carla/.test(s.names), "Dezembro 13 usa a folha de dezembro");
  await typeValue("e-ana", "1500");
  s = await page.evaluate(() => ({ p2: window.__liq("e-ana", "2026-13-2")?.valor, p1: window.__liq("e-bruno", "2026-13-1")?.valor }));
  assert(s.p2 === 1500 && s.p1 === 2000, "2ª parcela gravada separada da 1ª");

  // Ano seguinte também tem; ano anterior a 2026 não.
  s = await page.evaluate(() => {
    const yr = document.getElementById("contadorYear");
    yr.value = "2027";
    yr.dispatchEvent(new Event("change", { bubbles: true }));
    const r2027 = { ym: document.getElementById("contador")._contadorYearMonth, n: document.querySelectorAll("#contadorMonth option").length };
    const yr2 = document.getElementById("contadorYear");
    yr2.value = "2025";
    yr2.dispatchEvent(new Event("change", { bubbles: true }));
    const r2025 = { ym: document.getElementById("contador")._contadorYearMonth, n: document.querySelectorAll("#contadorMonth option").length };
    return { r2027, r2025 };
  });
  assert(s.r2027.ym === "2027-13-2" && s.r2027.n === 14, `2027 também tem as parcelas (${s.r2027.ym})`);
  assert(s.r2025.ym === "2025-12" && s.r2025.n === 12, `2025 (antes de 2026) sem 13º: volta para Dezembro (${s.r2025.ym}, ${s.r2025.n} opções)`);

  // Outras sub-abas não têm o 13º: voltam para o mês de referência.
  s = await page.evaluate(() => {
    const host = document.getElementById("contador");
    host._contadorYearMonth = "2026-13-1";
    window.ContadorModule.render(host);
    document.querySelector('.contador-tab[data-tab="resumo"]').click();
    return { ym: host._contadorYearMonth, n: document.querySelectorAll("#contadorMonth option").length };
  });
  assert(s.ym === "2026-11" && s.n === 12, `Resumo com Novembro 13 escolhido mostra Novembro, sem opções do 13º (${s.ym})`);
  s = await page.evaluate(() => {
    document.querySelector('.contador-tab[data-tab="liquidos"]').click();
    return document.getElementById("contador")._contadorYearMonth;
  });
  assert(s === "2026-11", "Volta aos Líquidos em Novembro (normal)");

  // ── 6. Outras sub-abas continuam iguais ─────────────────────────────────
  console.log("[6] Lançamentos / Resumo");
  s = await page.evaluate(() => {
    const host = document.getElementById("contador");
    host._contadorYearMonth = "2026-11";
    document.querySelector('.contador-tab[data-tab="resumo"]').click();
    const resumo = Boolean(document.querySelector(".resumo-table")) && Boolean(document.getElementById("btnPrintResumo"));
    document.querySelector('.contador-tab[data-tab="lancamentos"]').click();
    return { resumo, lanc: Boolean(document.getElementById("btnLancamento")), tabs: document.querySelectorAll(".contador-tab").length };
  });
  assert(s.resumo && s.lanc && s.tabs === 3, "Resumo e Lançamentos funcionando; 3 sub-abas");
  assert(!pageErrors.length, `Sem erros de página (${pageErrors.join(" | ")})`);
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
}

// ── Parte 2: Firebase (sandbox) ─────────────────────────────────────────────
console.log("\n[7] Sincronização (Firebase)");
function loadSandbox() {
  const store = new Map();
  const ctx = {
    console: { ...console, error() {}, warn() {} },
    setTimeout, clearTimeout, queueMicrotask, Date, JSON, Math, Object, Array, Set, Map,
    String, Number, Boolean, Promise, Error, RegExp, parseInt, parseFloat, isNaN, isFinite,
    undefined, navigator: { onLine: true },
    document: { getElementById: () => null, addEventListener() {}, readyState: "complete" },
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    addEventListener() {},
    firebase: { apps: [] },
    AppAuth: { isLoggedIn: () => true }
  };
  ctx.window = ctx;
  const sandbox = vm.createContext(ctx);
  for (const file of ["js/import-utils.js", "js/data.js", "js/firebase-sync.js"]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), sandbox, { filename: file });
  }
  return sandbox;
}
const INVALID_KEY_RE = /[.$#\[\]\/\u0000-\u001f\u007f]/;
function violations(node, p = "sistemaRH", out = []) {
  if (node === undefined) { out.push(`undefined em ${p}`); return out; }
  if (typeof node === "number" && !Number.isFinite(node)) { out.push(`número em ${p}`); return out; }
  if (node === null || typeof node !== "object") return out;
  Object.keys(node).forEach((k) => {
    if (!Array.isArray(node) && INVALID_KEY_RE.test(k)) out.push(`chave ${p}/${k}`);
    violations(node[k], `${p}/${k}`, out);
  });
  return out;
}

const sb = loadSandbox();
const A = sb.AppData;
const chez = A.getCompanyData("Chez Pitu");
chez.employees = [{ id: "e-bruno", name: "Bruno", status: "Ativo", admissionDate: "2020-01-01" }];
chez.contadorLiquidos = { "2026-11": [{ employeeId: "e-bruno", valor: 1234.56, updatedAt: 2000 }] };
const payload = JSON.parse(JSON.stringify(sb.FirebaseSync.stateToFirebase(A.state)));
assert(payload.ferias?.["Chez Pitu"]?.__contadorLiquidos?.["2026-11"]?.[0]?.valor === 1234.56, "Enviado em ferias/Chez Pitu/__contadorLiquidos");
assert(!("contadorLiquidos" in payload), "Nenhum nó novo de topo no Firebase");
assert(!violations(payload).length, `Payload válido para o RTDB (${violations(payload).join(", ")})`);
// RTDB devolve listas como objeto indexado.
payload.ferias["Chez Pitu"].__contadorLiquidos["2026-11"] = { 0: payload.ferias["Chez Pitu"].__contadorLiquidos["2026-11"][0] };
const back = sb.FirebaseSync.firebaseToState(payload);
assert(back.companies["Chez Pitu"].contadorLiquidos["2026-11"]?.[0]?.valor === 1234.56, "Volta do Firebase (lista como objeto indexado)");
assert(JSON.stringify(back.companies["Pengold"]?.contadorLiquidos || {}) === "{}", "Empresa sem líquidos volta vazia");

const local = { companies: { "Chez Pitu": { employees: [], contadorLiquidos: { "2026-11": [
  { employeeId: "e-bruno", valor: 1000, updatedAt: 1000 },
  { employeeId: "e-edu", valor: 700, updatedAt: 3000 }
] } } } };
const remote = { companies: { "Chez Pitu": { employees: [], contadorLiquidos: {
  "2026-11": [{ employeeId: "e-bruno", valor: 1234.56, updatedAt: 2000 }, { employeeId: "e-edu", valor: 1, updatedAt: 1000 }],
  "2026-10": [{ employeeId: "e-bruno", valor: 900, updatedAt: 1000 }]
} } } };
local.companies["Chez Pitu"].contadorLiquidos["2026-13-1"] = [{ employeeId: "e-bruno", valor: 2000, updatedAt: 1000 }];
remote.companies["Chez Pitu"].contadorLiquidos["2026-13-2"] = [{ employeeId: "e-bruno", valor: 2100, updatedAt: 1000 }];
const merged = A.mergeRemoteIntoLocal(local, remote).companies["Chez Pitu"].contadorLiquidos;
const m = (ym, id) => (merged[ym] || []).find((l) => l.employeeId === id)?.valor;
assert(m("2026-11", "e-bruno") === 1234.56, "Merge: edição mais nova de outro PC vence");
assert(m("2026-11", "e-edu") === 700, "Merge: local mais novo é preservado");
assert(m("2026-10", "e-bruno") === 900, "Merge: mês só do remoto é unido (nada se perde)");
assert(m("2026-13-1", "e-bruno") === 2000 && m("2026-13-2", "e-bruno") === 2100, "Merge: parcelas do 13º preservadas dos dois lados");

// 13º ida e volta no Firebase (chave "aaaa-13-n" válida no RTDB).
chez.contadorLiquidos["2026-13-1"] = [{ employeeId: "e-bruno", valor: 2000, updatedAt: 3000 }];
const payload13 = JSON.parse(JSON.stringify(sb.FirebaseSync.stateToFirebase(A.state)));
assert(!violations(payload13).length, "Payload com 13º válido para o RTDB");
assert(sb.FirebaseSync.firebaseToState(payload13).companies["Chez Pitu"].contadorLiquidos["2026-13-1"]?.[0]?.valor === 2000, "13º volta do Firebase");

console.log(`\nResultado: ${passed} passou, ${failed} falhou\n`);
process.exit(failed ? 1 : 0);
