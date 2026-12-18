/**
 * Homologação: a folha IMPRESSA da Escala usa as mesmas cores e o mesmo formato
 * de célula da grade da tela (visual v2, navy + pêssego).
 *
 * Usa o escala.js REAL num Chrome headless com perfil temporário (FIXTURES, sem
 * Firebase — nenhum dado de produção é lido ou alterado). Para as duas
 * empresas, gera a folha pelo botão Imprimir e confere, nas cores computadas:
 *   - cabeçalho navy; domingo vermelho-escuro; feriado âmbar; setor pêssego;
 *   - cada código com a cor da tela (F, D, FÉR, CO, AT, FALTA, MM…NR);
 *   - domingo/feriado NÃO apagam a cor do código (faixa no topo da célula);
 *   - dia trabalhado no domingo/feriado com o tom claro da tela;
 *   - legenda com amostras coloridas;
 *   - PDF continua em 1 página.
 *
 * Uso: node scripts/verify-print-escala-cores.mjs
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-print-cores-"));
const fileUrl = (rel) => pathToFileURL(path.join(root, rel)).href;
const htmlPath = path.join(tmp, "escala.html");
fs.writeFileSync(
  htmlPath,
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link rel="stylesheet" href="${fileUrl("css/style.css")}">
<link rel="stylesheet" href="${fileUrl("css/print.css")}">
<link rel="stylesheet" href="${fileUrl("css/escala-print.css")}">
</head><body>
<section id="escala"></section>
<script>
  window.confirm = () => true;
  window.alert = () => {};
  window.print = () => { window.__html = document.getElementById("scalePrintContainer").outerHTML; };
  window.App = {
    renderCurrent: () => {},
    toast: () => {},
    formatDisplayName: (n) => String(n || ""),
    escapeHTML: (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))
  };
</script>
<script src="${fileUrl("js/import-utils.js")}"></script>
<script src="${fileUrl("js/data.js")}"></script>
<script src="${fileUrl("js/scale-rules.js")}"></script>
<script src="${fileUrl("js/scale-5x2.js")}"></script>
<script src="${fileUrl("js/escala.js")}"></script>
</body></html>`
);

const NAVY = "rgb(19, 49, 105)";
const EXPECTED = {
  "e1|2026-12-01": ["MR", "rgb(204, 251, 241)"],
  "e2|2026-12-02": ["TR", "rgb(142, 238, 220)"],
  "e3|2026-12-03": ["NR", "rgb(69, 214, 189)"],
  "e4|2026-12-01": ["MM", "rgb(219, 228, 255)"],
  "e4|2026-12-02": ["TM", "rgb(183, 200, 251)"],
  "e4|2026-12-09": ["NM", "rgb(143, 168, 243)"],
  "e5|2026-12-10": ["AT", "rgb(124, 58, 237)"],
  "e5|2026-12-11": ["FALTA", "rgb(220, 38, 38)"],
  "e2|2026-12-26": ["CO", "rgb(250, 204, 21)"],
  "e6|2026-12-27": ["D (domingo)", "rgb(234, 88, 12)"],
  "e6|2026-12-15": ["FÉR", "rgb(21, 128, 61)"],
  "e6|2026-12-20": ["FÉR no domingo", "rgb(21, 128, 61)"],
  "e1|2026-12-03": ["HO", "rgb(251, 207, 232)"],
  "e1|2026-12-07": ["F", NAVY]
};

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rh-print-cores-profile-"));
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  userDataDir,
  args: ["--no-sandbox", "--allow-file-access-from-files"]
});

try {
  for (const company of ["Chez Pitu", "Pengold"]) {
    console.log(`\n[${company}]`);
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 1000 });
    const pageErrors = [];
    page.on("pageerror", (err) => pageErrors.push(String(err)));
    await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
    await page.evaluate((company) => {
      const A = window.AppData;
      A.setActiveCompany?.(company);
      A.setPageCompany?.("escala", company);
      const d = A.getCompanyData(company);
      const mk = (id, name, dep, fixedDay) => ({ id, name, department: dep, admissionDate: "2020-01-01", status: "Ativo", fixedDay, coverageHistory: [] });
      d.employees = [
        mk("e1", "Ana Fixture", "Recepção", "Segunda-feira"),
        mk("e2", "Bruno Fixture", "Recepção", "Terça-feira"),
        mk("e3", "Carla Fixture", "Recepção", "Quarta-feira"),
        mk("e4", "Diego Fixture", "Manutenção", "Quinta-feira"),
        mk("e5", "Elisa Fixture", "Manutenção", "Sexta-feira"),
        mk("e6", "Fábio Fixture", "Governança", "Sábado")
      ];
      d.manualScale = {
        "e1|2026-12-01": "MR", "e2|2026-12-02": "TR", "e3|2026-12-03": "NR",
        "e4|2026-12-01": "MM", "e4|2026-12-02": "TM", "e4|2026-12-09": "NM",
        "e5|2026-12-10": "ATESTADO", "e5|2026-12-11": "FALTA", "e2|2026-12-26": "CO",
        "e6|2026-12-27": "DOM", "e1|2026-12-13": "MR", "e1|2026-12-03": "HO"
      };
      d.vacations = [{ id: "v1", employeeId: "e6", startDate: "2026-12-14", endDate: "2026-12-20" }];
      d.absences = [];
      d.holidays = [{ id: "h1", name: "Natal", date: "2026-12-25", workedEmployees: [] }];
      window.EscalaModule.render(document.getElementById("escala"), "2026-12");
    }, company);

    // Botão Imprimir real; a folha montada é recolocada para medir/gerar PDF.
    // Espera o window.print() de fato acontecer: o sistema chama a impressão
    // após 200 ms + espera da logo (até 2 s). Pausa fixa de 1,2 s deixava o
    // teste intermitente ("Cannot read properties of null") — corrigido em 2026-12-06.
    await page.evaluate(() => { window.__html = null; document.getElementById("printScale").click(); });
    await page.waitForFunction(() => Boolean(window.__html), { timeout: 10000 });
    await page.evaluate(() => {
      document.getElementById("scalePrintContainer")?.remove();
      document.body.insertAdjacentHTML("beforeend", window.__html);
      document.body.classList.add("printing-scale");
      const s = document.createElement("style");
      s.textContent = "@page { size: A4 landscape; margin: 0; }";
      document.head.appendChild(s);
    });
    await page.emulateMediaType("print");

    const m = await page.evaluate(() => {
      const box = document.getElementById("scalePrintContainer");
      const table = box.querySelector(".scale-print-table");
      const ths = [...table.querySelectorAll("thead th")];
      const dayTh = (dd) => ths.find((th) => th.querySelector("span")?.textContent.trim() === dd);
      const style = (el) => (el ? getComputedStyle(el) : null);
      const rows = [...table.querySelectorAll("tbody tr")].filter((tr) => tr.querySelector(".print-emp-name-text"));
      const cell = (empName, day) => {
        const tr = rows.find((r) => r.querySelector(".print-emp-name-text").textContent.includes(empName));
        return tr ? tr.querySelectorAll("td")[day - 1] : null;
      };
      const names = { e1: "Ana", e2: "Bruno", e3: "Carla", e4: "Diego", e5: "Elisa", e6: "Fábio" };
      const cells = {};
      ["e1|2026-12-01", "e1|2026-12-03", "e2|2026-12-02", "e3|2026-12-03", "e4|2026-12-01", "e4|2026-12-02", "e4|2026-12-09",
        "e5|2026-12-10", "e5|2026-12-11", "e2|2026-12-26", "e6|2026-12-27", "e6|2026-12-15", "e6|2026-12-20",
        "e1|2026-12-07", "e1|2026-12-13", "e2|2026-12-06", "e3|2026-12-25"].forEach((k) => {
        const [emp, date] = k.split("|");
        const el = cell(names[emp], Number(date.slice(-2)));
        const st = style(el);
        cells[k] = el ? { bg: st.backgroundColor, color: st.color, shadow: st.boxShadow, adjust: st.printColorAdjust || st.webkitPrintColorAdjust, text: el.textContent.trim() } : null;
      });
      const sector = table.querySelector(".sector-divider-print");
      return {
        headBg: style(dayTh("01")).backgroundColor,
        headColor: style(dayTh("01")).color,
        headBorder: style(dayTh("01")).borderBottomColor,
        sundayHead: style(dayTh("06")).backgroundColor,
        holidayHead: style(dayTh("25")).backgroundColor,
        sectorBg: style(sector).backgroundImage,
        cells,
        swatches: [...box.querySelectorAll(".scale-print-legend .print-swatch")].map((s) => ({
          code: s.textContent.trim(), bg: getComputedStyle(s).backgroundColor
        }))
      };
    });

    assert(m.headBg === NAVY && m.headColor === "rgb(255, 255, 255)", `cabeçalho navy com texto branco (${m.headBg})`);
    assert(m.headBorder === "rgb(255, 188, 125)", "borda pêssego sob o cabeçalho");
    assert(m.sundayHead === "rgb(155, 28, 28)", `cabeçalho de domingo vermelho-escuro (${m.sundayHead})`);
    assert(m.holidayHead === "rgb(180, 83, 9)", `cabeçalho de feriado âmbar (${m.holidayHead})`);
    assert(/255, 188, 125/.test(m.sectorBg), "faixa de setor pêssego");
    for (const [key, [label, bg]] of Object.entries(EXPECTED)) {
      const c = m.cells[key];
      assert(c && c.bg === bg, `${label}: cor da tela (${c?.bg})`);
    }
    const ferSun = m.cells["e6|2026-12-20"];
    assert(ferSun.text === "FÉR" && /200, 30, 30/.test(ferSun.shadow), "FÉR no domingo mantém o verde + faixa vermelha no topo");
    const mrSun = m.cells["e1|2026-12-13"];
    assert(mrSun.bg === "rgb(204, 251, 241)" && /200, 30, 30/.test(mrSun.shadow), "turno no domingo mantém a cor + faixa vermelha");
    const workSun = m.cells["e2|2026-12-06"];
    assert(workSun.bg === "rgb(253, 232, 232)" && /200, 30, 30/.test(workSun.shadow), "dia trabalhado no domingo: tom claro + faixa");
    const workHol = m.cells["e3|2026-12-25"];
    assert(workHol.bg === "rgb(253, 236, 200)" && /217, 119, 6/.test(workHol.shadow), "dia trabalhado no feriado: tom âmbar claro + faixa");
    assert(m.cells["e1|2026-12-01"].adjust === "exact", "cores forçadas na impressão (print-color-adjust: exact)");
    const sw = Object.fromEntries(m.swatches.map((s) => [s.code, s.bg]));
    // 13 amostras desde 2026-12-01: + FT (folga trabalhada, Termo Aditivo CCT cl. 7ª).
    // 14 desde 2026-12-18: + HO (Home Office).
    assert(m.swatches.length === 14 && sw.HO === "rgb(251, 207, 232)" && sw.FT === "rgb(244, 167, 122)" && sw.F === NAVY && sw.D === "rgb(234, 88, 12)" && sw.CO === "rgb(250, 204, 21)",
      "legenda com amostras nas cores dos códigos");

    const pdfPath = path.join(tmp, `${company.replace(/\s+/g, "-")}.pdf`);
    await page.pdf({ path: pdfPath, preferCSSPageSize: true, printBackground: true });
    const pages = (fs.readFileSync(pdfPath, "latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
    assert(pages === 1, `PDF em 1 página (${pages})`);
    assert(pageErrors.length === 0, `sem erros de JavaScript${pageErrors.length ? " — " + pageErrors[0] : ""}`);
    await page.close();
  }
} finally {
  await browser.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
}

console.log(`\nResultado: ${passed} ok, ${failed} falha(s)\n`);
process.exit(failed ? 1 : 0);
