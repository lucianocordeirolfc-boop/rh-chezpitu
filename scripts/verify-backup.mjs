/**
 * Backup manual — botão "Backup" (js/backup.js, 2026-11-30).
 *
 * Cobre:
 *  - lógica (vm): lê /sistemaRH do Firebase (fake) e baixa .json com
 *    formato/origem/resumo e a base inteira em `dados`; nome
 *    backup-rh-chezpitu-AAAA-MM-DD-HHhMM.json; SOMENTE LEITURA (só once());
 *    offline ou erro no Firebase → cópia local com aviso; sem dados → erro;
 *  - tela (Chrome headless, sem Firebase): botão no cabeçalho, clique baixa
 *    o arquivo (origem local) e mostra o aviso; botão volta habilitado.
 *
 * Fixtures — nunca a base de produção.
 * Uso: node scripts/verify-backup.mjs
 */
import vm from "node:vm";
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

const REMOTE = {
  funcionarios: { "Chez Pitu": [{ id: "a" }, { id: "b" }], Pengold: [{ id: "c" }] },
  feriados: { "Chez Pitu": [{ id: "h1" }], Pengold: [{ id: "h2" }, { id: "h3" }] },
  escalas: { "Chez Pitu": { "a|2026-11-01": "CO" }, Pengold: {} }
};

function sandbox({ online = true, db = "ok", local = true } = {}) {
  const calls = [];
  const downloads = [];
  const toasts = [];
  const fakeDb = {
    ref(p) {
      calls.push(["ref", p]);
      return {
        once: async (ev) => {
          calls.push(["once", p, ev]);
          if (db === "error") throw new Error("permission_denied");
          return { val: () => JSON.parse(JSON.stringify(REMOTE)) };
        },
        set: () => calls.push(["set", p]),
        update: () => calls.push(["update", p]),
        remove: () => calls.push(["remove", p])
      };
    }
  };
  const ctx = {
    console, setTimeout, clearTimeout, Promise, JSON, Math, Object, Array, String, Number, Date, Error,
    navigator: { onLine: online },
    firebaseDB: db === "none" ? undefined : fakeDb,
    ImportUtils: { downloadBlob: (name, content, type) => downloads.push({ name, content, type }) },
    App: { toast: (m, t) => toasts.push({ m, t }) },
    AppData: {
      state: local ? { companies: { "Chez Pitu": { employees: [{ id: "a" }], holidays: [], manualScale: {} }, Pengold: { employees: [], holidays: [], manualScale: {} } } } : undefined,
      currentUserEmail: () => "teste@fixture",
      getSystemVersion: () => ({ version: "20261130.99" })
    }
  };
  ctx.window = ctx;
  const sb = vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, "js/backup.js"), "utf8"), sb, { filename: "js/backup.js" });
  return { B: sb.RhBackup, calls, downloads, toasts };
}

console.log("\n=== TESTE: Backup manual ===\n[1] Lógica");
{
  const { B, calls, downloads, toasts } = sandbox();
  const r = await B.download();
  assert(r.ok && downloads.length === 1, "Gera e baixa um arquivo");
  assert(/^backup-rh-chezpitu-\d{4}-\d{2}-\d{2}-\d{2}h\d{2}\.json$/.test(downloads[0].name), `Nome do arquivo (${downloads[0].name})`);
  assert(/application\/json/.test(downloads[0].type), "Tipo application/json");
  const file = JSON.parse(downloads[0].content);
  assert(file.formato === "rh-chezpitu-backup/1" && file.origem === "firebase" && file.raiz === "/sistemaRH", "Formato, origem firebase e raiz /sistemaRH");
  assert(JSON.stringify(file.dados) === JSON.stringify(REMOTE), "Arquivo traz a base inteira lida do Firebase");
  assert(file.resumo["Chez Pitu"].funcionarios === 2 && file.resumo.Pengold.feriados === 2 && file.resumo["Chez Pitu"].lancamentosEscala === 1, "Resumo por empresa");
  assert(file.geradoPor === "teste@fixture" && file.versaoSistema === "20261130.99" && !Number.isNaN(Date.parse(file.geradoEm)), "Quem, versão e quando");
  assert(calls.every((c) => c[0] === "ref" || c[0] === "once") && calls.some((c) => c[0] === "ref" && c[1] === "sistemaRH"), "Somente leitura: só ref('sistemaRH').once()");
  assert(toasts[0]?.t === "success" && /dados pessoais/.test(toasts[0].m), "Aviso de sucesso lembra que há dados pessoais");
}
{
  const { B, calls, downloads, toasts } = sandbox({ online: false });
  await B.download();
  const file = JSON.parse(downloads[0].content);
  assert(file.origem === "local" && file.raiz === "localStorage" && /cópia local/.test(file.aviso), "Offline: usa a cópia local e registra o aviso");
  assert(!calls.some((c) => c[0] === "once"), "Offline: nem tenta o Firebase");
  assert(toasts[0]?.t === "warning" && /LOCAL/.test(toasts[0].m), "Offline: aviso amarelo na tela");
}
{
  const { B, downloads } = sandbox({ db: "error" });
  await B.download();
  const file = JSON.parse(downloads[0].content);
  assert(file.origem === "local" && /permission_denied/.test(file.aviso), "Erro no Firebase: cai para a cópia local com o motivo");
}
{
  const { B, downloads, toasts } = sandbox({ db: "none", local: false });
  const r = await B.download();
  assert(!r.ok && !downloads.length && toasts[0]?.t === "error", "Sem dados: não baixa nada e mostra erro");
}

// ── 2. Tela ─────────────────────────────────────────────────────────────────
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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-backup-"));
const fileUrl = (rel) => pathToFileURL(path.join(root, rel)).href;
const indexHtml = fs.readFileSync(path.join(root, "index.html"), "utf8");
const buttonHtml = (indexHtml.match(/<button id="downloadBackup"[^>]*>[^<]*<\/button>/) || [""])[0];
assert(Boolean(buttonHtml) && /js\/backup\.js\?v=/.test(indexHtml), "index.html tem o botão Backup e carrega js/backup.js");
const html = path.join(tmp, "backup.html");
fs.writeFileSync(html, `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link rel="stylesheet" href="${fileUrl("css/style.css")}"></head><body>
<header class="topbar"><div class="topbar-actions">${buttonHtml}</div></header><div id="toastContainer"></div>
<script>
  window.__toasts = []; window.__downloads = [];
  window.App = { toast: (m, t) => window.__toasts.push({ m, t }) };
</script>
${["js/import-utils.js", "js/data.js"].map((s) => `<script src="${fileUrl(s)}"></script>`).join("\n")}
<script>window.ImportUtils.downloadBlob = (name, content) => window.__downloads.push({ name, size: content.length, origem: JSON.parse(content).origem });</script>
<script src="${fileUrl("js/backup.js")}"></script>
</body></html>`);
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rh-backup-profile-"));
const browser = await puppeteer.launch({ executablePath: chrome, headless: "new", userDataDir, args: ["--no-sandbox", "--allow-file-access-from-files"] });
try {
  console.log("[2] Tela — botão no cabeçalho");
  const page = await browser.newPage();
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  await page.goto(pathToFileURL(html).href, { waitUntil: "load" });
  const visible = await page.evaluate(() => {
    const b = document.getElementById("downloadBackup");
    const r = b?.getBoundingClientRect();
    return Boolean(b && r.width > 0 && r.height > 0 && b.textContent.trim() === "Backup");
  });
  assert(visible, "Botão 'Backup' visível no cabeçalho");
  await page.click("#downloadBackup");
  await page.waitForFunction(() => window.__downloads.length === 1, { timeout: 10000 });
  const result = await page.evaluate(() => ({ d: window.__downloads[0], t: window.__toasts[0], disabled: document.getElementById("downloadBackup").disabled, label: document.getElementById("downloadBackup").textContent }));
  assert(result.d.origem === "local" && result.d.size > 100, "Clique baixa o arquivo (sem Firebase → cópia local)");
  assert(result.t?.t === "warning", "Aviso de cópia local aparece");
  assert(!result.disabled && result.label === "Backup", "Botão volta habilitado com o texto original");
  assert(pageErrors.length === 0, `Sem erros na página (${pageErrors.join(" | ")})`);
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
}

console.log(`\nResultado: ${passed} OK, ${failed} falha(s)\n`);
process.exit(failed ? 1 : 0);
