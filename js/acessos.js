/**
 * ACESSOS (2027-01-02) — tela do administrador para escolher as abas de cada
 * login do RH. Regras e gravação em js/access.js.
 */
(function () {
  let users = null;
  let loading = false;
  let error = "";
  const drafts = new Map(); // uid → Set com a marcação ainda não salva

  const esc = (value) => window.App.escapeHTML(value);

  /** Abas marcadas hoje (sem registro = todas). */
  function savedTabs(uid) {
    return AppAccess.tabsOf(AppAccess.getGrant(uid)) || new Set(AppAccess.listTabs().map((tab) => tab.id));
  }

  const sameTabs = (a, b) => a.size === b.size && [...a].every((id) => b.has(id));

  function statusText(uid) {
    const grant = AppAccess.getGrant(uid);
    if (!grant) return "Sem restrição definida: vê todas as abas.";
    const when = grant.alteradoEm ? new Date(grant.alteradoEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "";
    return `Definido por ${grant.alteradoPor || "—"}${when ? ` em ${when}` : ""}.`;
  }

  function userCard(u) {
    const name = u.nome || u.displayName || u.email;
    const head = `<strong>${esc(name)}</strong><small class="help-text">${esc(u.email)}</small>`;
    if (u.role === "admin") {
      return `<section class="card access-card"><header>${head}</header><p class="help-text">Administrador: vê todas as abas, sempre.</p></section>`;
    }
    const checked = drafts.get(u.uid) || savedTabs(u.uid);
    const dirty = drafts.has(u.uid);
    return `
      <section class="card access-card" data-access-user="${esc(u.uid)}">
        <header>${head}</header>
        <fieldset class="access-tabs">
          <legend class="help-text">Abas que este login enxerga</legend>
          ${AppAccess.listTabs()
            .map(
              (tab) =>
                `<label><input type="checkbox" value="${esc(tab.id)}" ${checked.has(tab.id) ? "checked" : ""}> <span>${esc(tab.label)}</span></label>`
            )
            .join("")}
        </fieldset>
        <div class="access-footer">
          <small class="help-text">${dirty ? "Alteração ainda não salva." : esc(statusText(u.uid))}</small>
          <div class="rh-actions">
            <button type="button" class="secondary btn-sm" data-access-all>Marcar todas</button>
            <button type="button" class="secondary btn-sm" data-access-none>Desmarcar todas</button>
            <button type="button" class="primary btn-sm" data-access-save ${dirty ? "" : "disabled"}>Salvar</button>
          </div>
        </div>
      </section>`;
  }

  function load(container) {
    loading = true;
    error = "";
    AppAccess.listUsers()
      .then((list) => { users = list; })
      .catch((err) => { error = err.message; })
      .finally(() => {
        loading = false;
        render(container);
      });
  }

  function setDraft(uid, set) {
    if (sameTabs(set, savedTabs(uid))) drafts.delete(uid);
    else drafts.set(uid, set);
  }

  function bind(container) {
    if (container.dataset.accessBound) return;
    container.dataset.accessBound = "1";

    container.addEventListener("change", (event) => {
      const card = event.target.closest("[data-access-user]");
      if (!card) return;
      const value = event.target.value;
      setDraft(card.dataset.accessUser, new Set([...card.querySelectorAll("input:checked")].map((i) => i.value)));
      render(container);
      container.querySelector(`[data-access-user="${card.dataset.accessUser}"] input[value="${value}"]`)?.focus();
    });

    container.addEventListener("click", (event) => {
      if (event.target.closest("[data-access-reload]")) {
        load(container);
        render(container);
        return;
      }
      const uid = event.target.closest("[data-access-user]")?.dataset.accessUser;
      if (!uid) return;
      if (event.target.closest("[data-access-all]")) {
        setDraft(uid, new Set(AppAccess.listTabs().map((tab) => tab.id)));
        render(container);
      } else if (event.target.closest("[data-access-none]")) {
        setDraft(uid, new Set());
        render(container);
      } else if (event.target.closest("[data-access-save]")) {
        event.target.disabled = true;
        const wanted = drafts.get(uid);
        AppAccess.save(uid, [...wanted])
          .then(() => {
            if (drafts.get(uid) === wanted) drafts.delete(uid);
            App.toast("Acesso atualizado. Já vale para quem está com o sistema aberto.", "success");
          })
          .catch((err) => App.toast(err.message || "Não foi possível salvar o acesso.", "danger", 6000))
          .finally(() => render(container));
      }
    });
  }

  function render(container) {
    if (!container || !AppAccess.isAdmin()) return;
    bind(container);
    if (!users && !loading && !error) load(container);
    const body = error
      ? `<p class="rh-empty">${esc(error)}</p>`
      : !users
        ? `<p class="rh-empty">Carregando os usuários do Portal…</p>`
        : users.map(userCard).join("") || `<p class="rh-empty">Nenhum login com acesso ao RH.</p>`;
    container.innerHTML = `
      <div class="rh-page">
        <section class="card">
          <div class="access-footer">
            <div>
              <h2>Acessos às abas</h2>
              <p class="help-text">Aqui você escolhe o que cada login vê dentro do RH. Criar login, trocar senha ou tirar o acesso ao RH continua no Portal, em Gestão de Acessos.</p>
            </div>
            <button type="button" class="secondary btn-sm" data-access-reload ${loading ? "disabled" : ""}>Atualizar lista</button>
          </div>
          <p class="help-text">Quem não vê todas as abas também não vê o botão Backup. Dentro de Processo Seletivo, a Verificação Documental continua só para os logins já autorizados.</p>
        </section>
        ${body}
      </div>`;
  }

  window.AcessosModule = { render };
})();
