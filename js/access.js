/**
 * ACESSO ÀS ABAS (2027-01-02) — quais abas do RH cada login enxerga.
 *
 * O login e o acesso ao RH continuam sendo dados no Portal (Gestão de Acessos).
 * Aqui o administrador só escolhe as abas de quem já tem o módulo RH.
 *
 * - Gravado em sistemaRHAcesso/{uid}, FORA de sistemaRH: as regras do banco só
 *   deixam o administrador gravar, e cada um lê apenas o próprio registro.
 * - Sem registro = vê todas as abas. Administrador vê tudo, sempre.
 * - Sem conseguir conferir, nada abre (usa a última permissão conhecida, se houver).
 * - Esconde telas; NÃO separa os dados: quem tem o módulo RH lê a base inteira.
 *
 * As abas vêm do menu do index.html: aba nova aparece aqui sozinha e começa
 * escondida para quem já tem permissão definida.
 */
(function () {
  const NODE = "sistemaRHAcesso";
  const ADMIN_TAB = "acessos";
  const CACHE_KEY = "rh.tabAccess";
  const USERS_ENDPOINT = "https://us-central1-chez-pitu-rh.cloudfunctions.net/adminUsuarios";
  const TIMEOUT_MS = 15000;

  let user = null; // login atual; null = ainda não iniciado
  let admin = false;
  let ready = false;
  let failed = false;
  let tabs = null; // Set das abas liberadas; null = todas
  let grants = {}; // só administrador: uid → registro
  const listeners = [];

  function listTabs() {
    return [...document.querySelectorAll(".ribbon-item[data-module]")]
      .filter((button) => button.dataset.module !== ADMIN_TAB)
      .map((button) => ({ id: button.dataset.module, label: button.textContent.trim() }));
  }

  /** Registro do banco → Set de abas; sem registro → null (todas). */
  function tabsOf(record) {
    return record ? new Set(Object.keys(record.abas || {}).filter((id) => record.abas[id] === true)) : null;
  }

  function canSee(moduleId) {
    if (!user) return true; // nada é exibido antes do login (js/auth.js)
    if (moduleId === ADMIN_TAB) return ready && admin;
    return ready && (admin || tabs === null || tabs.has(moduleId));
  }

  const isAdmin = () => Boolean(user) && admin;
  const firstVisible = () => listTabs().find((tab) => canSee(tab.id))?.id || "";

  function readCache(uid) {
    try {
      const saved = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      return saved?.uid === uid ? saved : null;
    } catch (_) {
      return null;
    }
  }

  function writeCache() {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ uid: user.uid, admin, tabs: tabs && [...tabs] }));
    } catch (_) {
      /* sem cópia: confere no servidor na próxima abertura */
    }
  }

  function changed() {
    document.querySelectorAll(".ribbon-item[data-module]").forEach((button) => {
      button.style.display = canSee(button.dataset.module) ? "" : "none";
    });
    // O backup baixa a base inteira: só para quem enxerga todas as abas.
    const backup = document.getElementById("downloadBackup");
    if (backup) backup.style.display = listTabs().every((tab) => canSee(tab.id)) ? "" : "none";
    listeners.forEach((listener) => listener());
  }

  /** `claims` null = sem internet para conferir o login: vale a última permissão. */
  function start(loggedUser, claims) {
    user = loggedUser;
    const cached = readCache(user.uid);
    admin = claims ? claims.role === "admin" : Boolean(cached?.admin);
    ready = admin || Boolean(cached);
    tabs = cached?.tabs ? new Set(cached.tabs) : null;
    failed = false;
    if (admin) writeCache();
    changed();

    const ref = firebase.database().ref(admin ? NODE : `${NODE}/${user.uid}`);
    ref.on(
      "value",
      (snap) => {
        const value = snap.val();
        if (admin) {
          grants = value || {};
        } else {
          tabs = tabsOf(value);
          ready = true;
          failed = false;
          writeCache();
        }
        changed();
      },
      (error) => {
        console.warn("[Acessos] Permissões não lidas:", error?.code || error);
        failed = true;
        changed();
      }
    );
  }

  function withTimeout(promise) {
    return Promise.race([
      promise,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("O servidor não respondeu. Confira a internet e tente de novo.")), TIMEOUT_MS)
      )
    ]);
  }

  /** Logins com acesso ao RH, como estão no Portal. Só administrador. */
  async function listUsers() {
    const token = await user.getIdToken();
    const response = await withTimeout(
      fetch(USERS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ data: { action: "listar" } })
      })
    );
    const body = await response.json();
    if (!response.ok || body.error) throw new Error(body.error?.message || "Não foi possível ler os usuários do Portal.");
    return body.result.usuarios.filter(
      (u) => u.empresa === "chezpitu" && !u.disabled && (u.role === "admin" || (u.role !== "blocked" && u.modules.includes("rh")))
    );
  }

  function save(uid, tabIds) {
    if (!isAdmin()) return Promise.reject(new Error("Só o administrador altera os acessos."));
    if (!tabIds.length) return Promise.reject(new Error("Marque ao menos uma aba. Para tirar todo o acesso ao RH, use o Portal."));
    if (!navigator.onLine) return Promise.reject(new Error("Sem internet. Nada foi alterado."));
    return withTimeout(
      firebase
        .database()
        .ref(`${NODE}/${uid}`)
        .set({
          abas: Object.fromEntries(tabIds.map((id) => [id, true])),
          alteradoEm: firebase.database.ServerValue.TIMESTAMP,
          alteradoPor: user.email
        })
    );
  }

  window.AppAccess = {
    CACHE_KEY,
    start,
    canSee,
    isAdmin,
    firstVisible,
    listTabs,
    listUsers,
    save,
    tabsOf,
    getGrant: (uid) => grants[uid] || null,
    hasFailed: () => failed,
    isReady: () => ready,
    onChange: (listener) => listeners.push(listener)
  };
})();
