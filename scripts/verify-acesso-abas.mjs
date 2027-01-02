/**
 * Acessos — abas do RH liberadas por login, no Chrome real.
 *
 * Usa o index.html e os js/ VERDADEIROS com um Firebase simulado (banco em
 * memória) e perfil temporário: nada de produção é lido ou gravado. As regras do
 * banco (só admin grava) são testadas em projetos/chezpitu-firebase.
 *
 * Uso: node scripts/verify-acesso-abas.mjs [captura.png]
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
].find((candidate) => fs.existsSync(candidate));
if (!chrome) { console.error("Chrome/Edge não encontrado."); process.exit(1); }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-abas-"));
const htmlPath = path.join(tmp, "index.html");
fs.writeFileSync(htmlPath, fs
  .readFileSync(path.join(root, "index.html"), "utf8")
  .replace(/<script src="https:\/\/www\.gstatic\.com[^"]*"><\/script>/g, "")
  .replace(/<head>/i, `<head><base href="${pathToFileURL(root).href}/"><script>
    const service = {
      setPersistence() {},
      onAuthStateChanged(cb) { window.__change = cb; setTimeout(() => cb(null), 0); },
      signOut() { window.__change(null); return Promise.resolve(); }
    };
    const auth = () => service;
    auth.Auth = { Persistence: { LOCAL: "local" } };
    // Nó sistemaRHAcesso em memória; "deny" = regra recusa, "silent" = sem resposta.
    window.__acl = { data: {}, mode: "ok", subs: [], writes: [] };
    const read = (node) => node.split("/").slice(1).reduce((o, k) => (o || {})[k], __acl.data) || null;
    window.__push = () => __acl.subs.forEach((s) => s.ok({ val: () => read(s.node) }));
    const database = () => ({
      ref: (node = "") => node.startsWith("sistemaRHAcesso") ? {
        on(type, ok, fail) {
          __acl.subs.push({ node, ok });
          if (__acl.mode === "ok") setTimeout(() => ok({ val: () => read(node) }), 0);
          if (__acl.mode === "deny") setTimeout(() => fail({ code: "PERMISSION_DENIED" }), 0);
        },
        set(value) {
          __acl.writes.push({ node, value });
          if (__acl.mode === "deny") return Promise.reject(new Error("PERMISSION_DENIED"));
          __acl.data[node.split("/")[1]] = { ...value, alteradoEm: Date.now() };
          __push();
          return Promise.resolve();
        }
      } : { once: () => Promise.resolve({ val: () => null }), on() {}, off() {}, update: () => Promise.resolve() }
    });
    database.ServerValue = { TIMESTAMP: { ".sv": "timestamp" } };
    window.firebase = { apps: [{}], initializeApp() {}, auth, database };
    window.confirm = () => true;
    window.__users = [
      { uid: "adm", email: "dono@exemplo.com", nome: "Dono", role: "admin", modules: [], empresa: "chezpitu" },
      { uid: "u1", email: "ana@exemplo.com", nome: "Ana <b>Fixture</b>", role: "usuario", modules: ["rh"], empresa: "chezpitu" },
      { uid: "u2", email: "bia@exemplo.com", nome: "", role: "usuario", modules: ["rh", "epi"], empresa: "chezpitu" },
      { uid: "u3", email: "so-epi@exemplo.com", nome: "", role: "usuario", modules: ["epi"], empresa: "chezpitu" },
      { uid: "u4", email: "bloqueado@exemplo.com", nome: "", role: "blocked", modules: ["rh"], empresa: "chezpitu" },
      { uid: "u5", email: "outra@exemplo.com", nome: "", role: "admin", modules: ["rh"], empresa: "outra" }
    ];
    window.fetch = async (url, opt) => {
      window.__listed = { url, action: JSON.parse(opt.body).data.action, auth: opt.headers.Authorization };
      return window.__listFail
        ? { ok: false, json: async () => ({ error: { message: "Falha simulada" } }) }
        : { ok: true, json: async () => ({ result: { usuarios: window.__users } }) };
    };
    window.__enter = (uid, role, offline) => window.__change({
      uid, email: uid + "@exemplo.com",
      getIdToken: async () => "token",
      getIdTokenResult: async () => {
        if (offline) throw { code: "auth/network-request-failed" };
        return { claims: { empresa: "chezpitu", role, rhEscrita: true, pwdAt: Date.now() } };
      }
    });
  </script>`));

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  userDataDir: path.join(tmp, "profile"),
  args: ["--no-sandbox", "--allow-file-access-from-files"]
});

const TODAS = ["empresa", "dashboard", "funcionarios", "cargos", "processo-seletivo", "escala", "ferias", "vale-transporte", "feriados", "contador"];

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const act = async (fn, ms, ...args) => { const r = await page.evaluate(fn, ...args); await wait(ms); return r; };
  /** Abre a página, prepara o banco simulado e entra. */
  const enter = async (uid, role, { data = {}, mode = "ok", offline = false, keep = false } = {}) => {
    await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
    await act((d, m, k) => { __acl.data = d; __acl.mode = m; if (!k) localStorage.removeItem("rh.tabAccess"); }, 0, data, mode, keep);
    await act((u, r, o) => window.__enter(u, r, o), 700, uid, role, offline);
  };
  const screen = () => page.evaluate(() => ({
    tabs: [...document.querySelectorAll(".ribbon-item")].filter((b) => b.offsetParent).map((b) => b.dataset.module),
    active: document.body.dataset.activeModule,
    shown: [...document.querySelectorAll(".module.active")].map((m) => m.id).join(),
    text: document.querySelector(".module.active")?.textContent.trim() || "",
    backup: Boolean(document.getElementById("downloadBackup").offsetParent)
  }));
  const grant = (...ids) => ({ u1: { abas: Object.fromEntries(ids.map((id) => [id, true])), alteradoEm: 1, alteradoPor: "adm@exemplo.com" } });
  const same = (a, b) => a.join() === b.join();

  console.log("[1] Quem vê o quê");
  await enter("u1", "usuario");
  let s = await screen();
  assert(same(s.tabs, TODAS) && s.backup && s.active === "dashboard", "sem permissão definida: todas as abas, como antes (e sem a tela Acessos)");
  await enter("u1", "usuario", { data: grant("escala", "ferias") });
  s = await screen();
  assert(same(s.tabs, ["escala", "ferias"]), "só as abas liberadas aparecem no menu");
  assert(s.active === "escala" && s.shown === "escala", "sem Dashboard liberado, abre na primeira aba liberada");
  assert(!s.backup, "sem todas as abas, o botão Backup some");
  await act(() => document.querySelector('.ribbon-item[data-module="contador"]').click(), 200);
  s = await screen();
  assert(s.shown === "escala", "forçar o clique numa aba escondida não a abre");
  assert(await page.evaluate(() => !document.getElementById("contador").innerHTML && !document.getElementById("dashboard").innerHTML), "abas escondidas nem são montadas");
  await act(() => document.querySelector('.ribbon-item[data-module="acessos"]').click(), 200);
  s = await screen();
  assert(s.shown === "escala" && (await page.evaluate(() => AppAccess.save("u1", ["cargos"]).then(() => false, () => __acl.writes.length === 0))), "usuário comum não abre a tela Acessos nem grava");

  console.log("[2] Mudança com o sistema aberto");
  await act((d) => { __acl.data = d; __push(); }, 200, grant("ferias", "feriados"));
  s = await screen();
  assert(same(s.tabs, ["ferias", "feriados"]) && s.shown === "ferias", "aba retirada some na hora e a tela muda para uma liberada");
  assert(await page.evaluate(() => !document.getElementById("escala").innerHTML), "o conteúdo da aba retirada sai da página");
  await act(() => { const i = document.createElement("input"); i.id = "digitando"; document.getElementById("ferias").append(i); }, 0);
  await act((d) => { __acl.data = d; __push(); }, 200, grant("ferias", "feriados", "cargos"));
  s = await screen();
  assert(s.tabs.includes("cargos") && (await page.evaluate(() => Boolean(document.getElementById("digitando")))), "aba acrescentada aparece sem redesenhar o que está aberto");

  console.log("[3] Sem conferir, não abre");
  await enter("u1", "usuario", { mode: "silent" });
  s = await screen();
  assert(!s.tabs.length && s.shown === "sem-abas" && /Conferindo/.test(s.text) && !s.backup, "servidor sem resposta: nenhuma aba, com aviso");
  await act((d) => { __acl.data = d; __push(); }, 200, grant("dashboard"));
  s = await screen();
  assert(same(s.tabs, ["dashboard"]) && s.shown === "dashboard", "quando o servidor responde, abre sozinho");
  await enter("u1", "usuario", { mode: "deny" });
  s = await screen();
  assert(!s.tabs.length && /Não foi possível conferir/.test(s.text), "leitura recusada: nenhuma aba, com explicação");
  await enter("u1", "usuario", { data: grant("escala") });
  await enter("u1", "usuario", { mode: "silent", offline: true, keep: true });
  s = await screen();
  assert(same(s.tabs, ["escala"]), "sem internet: vale a última permissão conhecida");
  await enter("u2", "usuario", { mode: "silent", offline: true, keep: true });
  s = await screen();
  assert(!s.tabs.length, "a permissão guardada de um login não vale para outro");

  console.log("[4] Tela do administrador");
  await enter("adm", "admin", { data: { adm: grant("escala").u1 } });
  s = await screen();
  assert(same(s.tabs, [...TODAS, "acessos"]) && s.backup, "administrador vê todas as abas e a tela Acessos, sempre");
  await act(() => document.querySelector('.ribbon-item[data-module="acessos"]').click(), 400);
  const cards = await page.evaluate(() => [...document.querySelectorAll(".access-card")].map((c) => c.querySelector("header").textContent));
  assert(cards.length === 3 && !cards.join().includes("so-epi") && !cards.join().includes("bloqueado") && !cards.join().includes("outra@"), "lista só os logins do Portal com acesso ao RH");
  assert(await page.evaluate(() => /adminUsuarios$/.test(__listed.url) && __listed.action === "listar" && __listed.auth === "Bearer token" && !document.querySelector(".access-card header b")), "usa a lista do Portal; nome com HTML aparece como texto");
  const box = (uid, tab) => `[data-access-user="${uid}"] input[value="${tab}"]`;
  const button = (uid, name) => `[data-access-user="${uid}"] [data-access-${name}]`;
  const state = (uid) => page.evaluate((u) => ({
    on: [...document.querySelectorAll(`[data-access-user="${u}"] input:checked`)].map((i) => i.value),
    save: !document.querySelector(`[data-access-user="${u}"] [data-access-save]`).disabled,
    note: document.querySelector(`[data-access-user="${u}"] .access-footer small`).textContent
  }), uid);
  let u = await state("u1");
  assert(same(u.on, TODAS) && !u.save && /vê todas/.test(u.note), "quem não tem restrição aparece com tudo marcado");
  await page.click(box("u1", "cargos"));
  await page.click(box("u1", "contador"));
  await act(() => App.renderCurrent?.(), 100);
  u = await state("u1");
  assert(u.save && !u.on.includes("cargos") && !u.on.includes("contador"), "atualização da tela não perde a marcação em andamento");
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
  await page.click(button("u1", "save"));
  await wait(300);
  u = await state("u1");
  const write = await page.evaluate(() => __acl.writes.at(-1));
  assert(write.node === "sistemaRHAcesso/u1" && Object.keys(write.value.abas).length === 8 && write.value.alteradoPor === "adm@exemplo.com", "Salvar grava só as abas marcadas, com quem alterou");
  assert(!u.save && /Definido por adm@exemplo.com/.test(u.note) && (await page.evaluate(() => /Acesso atualizado/.test(document.getElementById("toastContainer").textContent))), "confirma e mostra quem definiu");
  await page.waitForFunction(() => !document.getElementById("toastContainer").children.length); // o aviso cobre os botões
  await page.click(button("u2", "none"));
  await page.click(button("u2", "save"));
  await wait(200);
  assert((await page.evaluate(() => __acl.writes.length === 1 && /ao menos uma aba/.test(document.getElementById("toastContainer").textContent))) && (await state("u2")).save, "nenhuma aba marcada: recusa e avisa");
  await page.evaluate(() => document.getElementById("toastContainer").replaceChildren());
  await page.click(button("u2", "all"));
  assert(!(await state("u2")).save, "voltar ao que estava não deixa nada a salvar");
  await page.click(box("u2", "escala"));
  await page.evaluate(() => { __acl.mode = "deny"; });
  await page.click(button("u2", "save"));
  await wait(200);
  assert((await state("u2")).save && (await page.evaluate(() => __acl.writes.length === 2 && !__acl.data.u2)), "falha ao gravar: avisa e mantém a marcação para tentar de novo");
  await page.evaluate(() => { window.__listFail = true; });
  await page.click("[data-access-reload]");
  await wait(300);
  assert(/Falha simulada/.test((await screen()).text), "falha ao ler o Portal é mostrada na tela");
  const saved = await page.evaluate(() => __acl.data);
  await enter("u1", "usuario", { data: saved });
  s = await screen();
  assert(s.tabs.length === 8 && !s.tabs.includes("cargos"), "o login alterado entra só com as abas definidas");
  await page.setViewport({ width: 390, height: 800 });
  await enter("adm", "admin");
  await act(() => document.querySelector('.ribbon-item[data-module="acessos"]').click(), 400);
  assert(await page.evaluate(() => document.getElementById("acessos").scrollWidth <= window.innerWidth), "cabe na tela do celular");
  assert(pageErrors.length === 0, `sem erro de JavaScript ${pageErrors.join(" | ")}`);
} finally {
  await browser.close();
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* perfil ainda em uso */ }
}

console.log(`\nResultado: ${passed} OK, ${failed} falha(s)`);
process.exit(failed ? 1 : 0);
