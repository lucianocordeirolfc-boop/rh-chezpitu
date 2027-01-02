/**
 * Login do RH, no Chrome real: só quem tem acesso (admin ou módulo RH), troca de
 * senha a cada 90 dias, saída por inatividade e limpeza do computador ao sair.
 *
 * Usa o index.html e o js/auth.js VERDADEIROS com um Firebase simulado e perfil
 * temporário: nenhuma conta ou dado de produção é lido ou gravado.
 * As regras do banco são testadas em projetos/chezpitu-firebase
 * (testes/claims-acesso.test.mjs).
 *
 * Uso: node scripts/verify-acesso-rh.mjs [captura.png]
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-acesso-"));
const htmlPath = path.join(tmp, "index.html");
const html = fs
  .readFileSync(path.join(root, "index.html"), "utf8")
  .replace(/<script src="https:\/\/www\.gstatic\.com[^"]*"><\/script>/g, "")
  .replace(/<head>/i, `<head><base href="${pathToFileURL(root).href}/"><script>
    // Firebase simulado: login, banco (window.__db) e relógio adiantável.
    const realNow = Date.now;
    window.__skew = 0;
    Date.now = () => realNow() + window.__skew;
    const service = {
      setPersistence() {},
      // Como o SDK: ao abrir a página, avisa o estado atual (sem usuário).
      onAuthStateChanged(cb) { window.__change = cb; setTimeout(() => cb(null), 0); },
      signOut() { window.__change(null); return Promise.resolve(); }
    };
    const auth = () => service;
    auth.Auth = { Persistence: { LOCAL: "local" } };
    window.__db = { mode: "ok", updates: 0 };
    const database = () => ({
      ref: (node) => ({
        once: () => Promise.resolve({ val: () => null }),
        // Permissão de abas: sem registro = todas (ver verify-acesso-abas.mjs).
        on(type, ok) { if (String(node).startsWith("sistemaRHAcesso")) setTimeout(() => ok({ val: () => null }), 0); },
        off() {},
        update: () => { window.__db.updates += 1; return window.__db.mode === "ok" ? Promise.resolve() : Promise.reject(new Error("rede")); }
      })
    });
    window.firebase = { apps: [{}], initializeApp() {}, auth, database };
    window.confirm = (m) => { window.__confirm = m; return window.__confirmAnswer !== false; };
    window.__enter = (email, reply) => {
      window.__calls = [];
      window.__change({
        email,
        getIdToken: async () => "token",
        getIdTokenResult: async (force) => { window.__calls.push(Boolean(force)); return { claims: reply(Boolean(force)) }; }
      });
    };
  </script>`);
fs.writeFileSync(htmlPath, html);

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  userDataDir: path.join(tmp, "profile"),
  args: ["--no-sandbox", "--allow-file-access-from-files"]
});

const STATE = "chezPituPeopleSystem.v1";
const PWD = "pwdAt: Date.now()";
const RH = `return { empresa: 'chezpitu', role: 'usuario', rhEscrita: true, ${PWD} };`;

try {
  const page = await browser.newPage();
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const open = () => page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
  const screen = () => page.evaluate((key) => ({
    open: document.querySelector(".app-shell").style.display !== "none" && document.getElementById("loginScreen").style.display === "none",
    logged: AppAuth.isLoggedIn(),
    error: document.getElementById("loginError").style.display === "none" ? "" : document.getElementById("loginError").textContent,
    calls: (window.__calls || []).join(),
    password: document.querySelector(".cp-senha-cx h2")?.textContent || "",
    stored: localStorage.getItem(key) || "",
    warning: document.getElementById("idleWarning")?.textContent.replace(/\s+/g, " ") || ""
  }), STATE);
  // A saída recarrega a página: o evaluate pode ser interrompido, o que é esperado.
  const act = async (fn, ms = 700, ...args) => { await page.evaluate(fn, ...args).catch(() => {}); await wait(ms); };
  /** Simula a entrada. `reply` é o corpo de (force) => claims, ou lança o erro. */
  const enter = async (reply) => {
    await act((body) => window.__enter("teste@exemplo.com", new Function("force", body)), 700, reply);
    return screen();
  };
  const freshEnter = async (reply) => { await open(); return enter(reply); };
  const addEmployee = (name) => act((n) => {
    AppData.getCompanyData("Chez Pitu").employees.push({ id: "fx-" + n, name: n, cpf: "529.982.247-25", status: "Ativo" });
    AppData.saveState();
  }, 100, name);
  const clickLogout = () => act(() => document.getElementById("logoutButton").click());
  const denied = (s) => !s.open && !s.logged && /não tem acesso ao RH/.test(s.error);

  console.log("[1] Sem acesso");
  assert(denied(await freshEnter("return {};")), "conta criada por fora do Portal não entra e vê o motivo");
  assert(denied(await freshEnter(`return { empresa: 'chezpitu', role: 'usuario', modules: ['checklist'], ${PWD} };`)), "conta de outro sistema (Checklist) não entra");
  assert(denied(await freshEnter(`return { empresa: 'chezpitu', role: 'blocked', modules: [], ${PWD} };`)), "conta bloqueada não entra");
  assert(denied(await freshEnter(`return { empresa: 'outra', role: 'admin', rhEscrita: true, ${PWD} };`)), "conta de outra empresa não entra");
  assert(denied(await freshEnter("throw { code: 'auth/user-token-expired' };")), "token revogado não entra");

  console.log("[2] Com acesso");
  let s = await freshEnter(RH);
  assert(s.open && s.logged && s.calls === "false", "usuário com módulo RH entra");
  s = await freshEnter(`return { empresa: 'chezpitu', role: 'admin', ${PWD} };`);
  assert(s.open && s.logged, "administrador entra");
  s = await freshEnter(`return force ? { empresa: 'chezpitu', role: 'usuario', rhEscrita: true, ${PWD} } : { empresa: 'chezpitu', role: 'usuario' };`);
  assert(s.open && s.calls === "false,true", "acesso concedido há pouco: renova o token e entra");
  s = await freshEnter("throw { code: 'auth/network-request-failed' };");
  assert(s.open && s.logged, "sem internet, quem já estava logado continua");

  console.log("[3] Senha a cada 90 dias");
  const aged = (days) => `return { empresa: 'chezpitu', role: 'admin', pwdAt: Date.now() - ${days} * 86400000 };`;
  s = await freshEnter(aged(89));
  assert(s.open && !s.password, "89 dias: entra normalmente");
  s = await freshEnter(aged(91));
  assert(!s.open && !s.logged && s.password === "Sua senha expirou", "91 dias: o sistema não abre até trocar a senha");
  s = await freshEnter("return { empresa: 'chezpitu', role: 'admin' };");
  assert(!s.open && /Defina sua senha/.test(s.password), "senha provisória (primeiro acesso): exige a troca");
  const changePassword = (next) => act((value) => {
    window.__sent = null;
    window.fetch = async (url, opt) => {
      window.__sent = { url, body: JSON.parse(opt.body).data, auth: opt.headers.Authorization };
      return { ok: true, json: async () => ({ result: { pwdAt: Date.now() } }) };
    };
    document.getElementById("cp-senha-atual").value = "antiga123";
    document.getElementById("cp-senha-nova").value = value;
    document.getElementById("cp-senha-conf").value = value;
    document.getElementById("cp-senha-ok").click();
  }, 1600, next);
  await changePassword("curta1");
  assert(await page.evaluate(() => window.__sent === null && /8 caracteres/.test(document.getElementById("cp-senha-msg").textContent)), "senha fora da regra é recusada sem ir ao servidor");
  await changePassword("novaSenha2027");
  s = await screen();
  const sent = await page.evaluate(() => window.__sent);
  assert(s.open && !s.password && /senhaPolitica$/.test(sent.url) && sent.body.action === "alterar" && sent.auth === "Bearer token", "senha trocada pelo serviço do grupo: o sistema abre");
  await freshEnter(aged(91));
  await act(() => document.getElementById("cp-senha-sair").click());
  s = await screen();
  assert(!s.open && !s.password, "Sair na tela de senha volta ao login");
  const source = path.resolve(root, "../projetos/chezpitu-firebase/hosting/shared/politica-senha.js");
  if (fs.existsSync(source)) {
    const text = (file) => fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    assert(text(source) === text(path.join(root, "js/politica-senha.js")), "política de senha igual à fonte oficial do grupo");
  }

  console.log("[4] Sair limpa o computador");
  await freshEnter(RH);
  await addEmployee("Ana Fixture");
  assert((await screen()).stored.includes("529.982.247-25"), "logado: existe cópia local da base");
  await clickLogout();
  s = await screen();
  assert(!s.logged && !s.open && !s.stored.includes("Ana Fixture"), "Sair apaga a cópia local da base");
  assert(await page.evaluate(() => !JSON.stringify(AppData.state).includes("Ana Fixture")), "e a memória da página também");

  console.log("[5] Alteração não enviada nunca se perde");
  await freshEnter(RH);
  await act(() => { window.__db.mode = "falha"; window.__confirmAnswer = false; }, 0);
  await addEmployee("Bia Pendente");
  await clickLogout();
  s = await screen();
  assert(s.logged && (await page.evaluate(() => /não chegaram ao servidor/.test(window.__confirm))), "sem conexão: avisa, e Cancelar mantém logado");
  await act(() => { window.__confirmAnswer = true; }, 0);
  await clickLogout();
  s = await screen();
  assert(!s.logged && s.stored.includes("Bia Pendente"), "saindo assim mesmo, a alteração fica guardada");
  s = await enter(RH);
  assert((await page.evaluate(() => window.__db.updates > 0 && AppData.isLocalCacheSynced())) && s.stored.includes("Bia Pendente"), "na próxima entrada ela é enviada");

  console.log("[6] Inatividade");
  const advance = (minutes) => act((m) => { window.__skew += m * 60000; }, 1300, minutes);
  await advance(29.5);
  s = await screen();
  assert(s.logged && /vai sair em \d+ segundos/.test(s.warning), "29,5 min sem uso: aviso com contagem");
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
  await act(() => document.querySelector("[data-idle-stay]").click(), 1300);
  s = await screen();
  assert(s.logged && !s.warning, "Continuar conectado renova a sessão");
  await advance(20);
  await act(() => document.dispatchEvent(new Event("pointerdown")), 0);
  await advance(20);
  s = await screen();
  assert(s.logged && !s.warning, "com uso no meio do período, não sai");
  await act(() => { window.__skew += 20 * 60000; localStorage.setItem("rh.lastActivity", String(Date.now())); }, 1300);
  s = await screen();
  assert(s.logged && !s.warning, "uso em outra aba mantém esta conectada");
  await advance(31);
  await wait(600);
  s = await screen();
  assert(!s.logged && /inatividade/.test(s.error) && !s.stored.includes("Bia Pendente"), "30 min sem uso: sai sozinho, explica e limpa o computador");
  await freshEnter(RH);
  await addEmployee("Caio Fechou");
  await act(() => localStorage.setItem("rh.lastActivity", String(Date.now() - 31 * 60000)), 0);
  s = await freshEnter(RH);
  assert(!s.logged && /inatividade/.test(s.error) && !s.stored.includes("Caio Fechou"), "navegador fechado sem Sair: depois do prazo pede login e limpa");
  assert(pageErrors.length === 0, `sem erro de JavaScript ${pageErrors.join(" | ")}`);
} finally {
  await browser.close();
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* perfil ainda em uso */ }
}

console.log(`\nResultado: ${passed} OK, ${failed} falha(s)`);
process.exit(failed ? 1 : 0);
