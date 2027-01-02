/**
 * VERIFICAÇÃO DOCUMENTAL (2027-01-02) — sub-aba de Processo Seletivo.
 * Diretório de links para portais públicos oficiais. Nenhum dado de candidato
 * entra aqui: os links são fixos, sem parâmetros, e nada dos portais é lido,
 * capturado ou gravado. Só se gravam as alterações administrativas dos atalhos
 * (AppData.saveDocLink: quem, quando e o quê).
 *
 * Acesso: lista de logins por SHA-256 do e-mail em minúsculas (o JS do site é
 * público; e-mail não fica exposto). Incluir login:
 *   node -e "console.log(require('crypto').createHash('sha256').update('EMAIL').digest('hex'))"
 */
(function () {
  const VIEWERS = new Set([
    "a1eb51f7742eeabd9f6ad4f0e9172808eac923ad41b9af6f2b672f6a78622913",
    "21701fcc10ab44618873666d9166abc3804daab8d55b08b2458e4b582ae1bb8e"
  ]);
  /** Hoje, os mesmos logins veem e administram (decisão do usuário). */
  const ADMINS = new Set(VIEWERS);

  const CATEGORIES = [
    { id: "cadastro", label: "Cadastro" },
    { id: "certidoes", label: "Certidões" },
    { id: "autenticacao", label: "Autenticação" }
  ];

  const DEFAULT_LINKS = [
    { id: "receita-cpf", category: "cadastro", name: "Receita Federal", service: "Serviços de situação cadastral e validação do CPF", url: "https://www.gov.br/pt-br/servicos/consultar-cadastro-de-pessoas-fisicas" },
    { id: "pf-cac", category: "certidoes", name: "Polícia Federal", service: "Validação de certidão apresentada", url: "https://servicos.pf.gov.br/epol-sinic-publico/validar-cac" },
    { id: "pcrj-atestado", category: "certidoes", name: "Polícia Civil – RJ", service: "Portal de atestados e autenticação", url: "https://atestadodic.detran.rj.gov.br/apresentacao.aspx" },
    { id: "tjrj-certidao", category: "certidoes", name: "TJRJ", service: "Validação de certidão judicial eletrônica", url: "https://www3.tjrj.jus.br/CJE/certidao/judicial/validar" },
    { id: "trf2-certidao", category: "certidoes", name: "TRF2", service: "Portal oficial de certidões judiciais", url: "https://certidoes.trf2.jus.br/certidoes/" },
    { id: "iti-validar", category: "autenticacao", name: "ITI – VALIDAR", service: "Validação de assinaturas eletrônicas", url: "https://validar.iti.gov.br/" }
  ];

  const TST_URL = "https://www.tst.jus.br/pt/indice-tematico-precedentes-qualificados-tst";

  function esc(value) {
    return window.App?.escapeHTML(value) || "";
  }

  // ── Acesso ────────────────────────────────────────────────────────────────

  const hashes = new Map(); // e-mail → SHA-256

  function currentEmail() {
    return String(window.AppAuth?.getUser?.()?.email || "").trim().toLowerCase();
  }

  /** Enquanto o hash do login não está pronto, o acesso é negado. */
  function hasAccess(list) {
    const hash = hashes.get(currentEmail());
    return Boolean(hash) && list.has(hash);
  }

  const canView = () => hasAccess(VIEWERS);
  const canEdit = () => hasAccess(ADMINS);

  /** Calcula o hash do login atual; chama onReady só quando acabou de calcular. */
  function prepareAccess(onReady) {
    const email = currentEmail();
    if (!email || hashes.has(email) || !window.crypto?.subtle) return;
    window.crypto.subtle
      .digest("SHA-256", new TextEncoder().encode(email))
      .then((buffer) => {
        if (hashes.has(email)) return;
        hashes.set(email, [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join(""));
        onReady?.();
      })
      .catch((error) => console.warn("[Verificação Documental] Acesso não verificado:", error));
  }

  // ── Atalhos ───────────────────────────────────────────────────────────────

  /**
   * Só HTTPS em domínio reservado a órgão público (.gov.br / .jus.br), sem
   * usuário, porta ou parâmetros — link não pode levar dado pessoal.
   */
  function validateUrl(raw) {
    let url;
    try {
      url = new URL(String(raw || "").trim());
    } catch (_) {
      throw new Error("Endereço inválido. Informe o endereço completo, começando com https://");
    }
    if (url.protocol !== "https:") throw new Error("O endereço precisa começar com https://");
    if (url.username || url.password || url.port) throw new Error("Endereço com usuário, senha ou porta não é permitido.");
    if (!/(^|\.)(gov|jus)\.br$/.test(url.hostname)) {
      throw new Error("Domínio não autorizado. Só são aceitos portais oficiais .gov.br e .jus.br.");
    }
    if (url.search || url.hash) throw new Error("Informe o endereço sem parâmetros (nada depois de ? ou #).");
    if (/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/.test(decodeURIComponent(url.pathname))) {
      throw new Error("O endereço parece conter um CPF. Dados pessoais não podem ir no link.");
    }
    return url.href;
  }

  function isValidUrl(raw) {
    try {
      return Boolean(validateUrl(raw));
    } catch (_) {
      return false;
    }
  }

  /** Padrão do sistema + edição gravada. Endereço gravado inválido é ignorado. */
  function listLinks() {
    const saved = AppData.getDocLinks();
    return DEFAULT_LINKS.map((base) => {
      const edit = saved[base.id] || {};
      return {
        ...base,
        name: edit.name || base.name,
        service: edit.service || base.service,
        url: isValidUrl(edit.url) ? edit.url : base.url,
        active: edit.active !== false,
        updatedAt: edit.updatedAt || 0,
        updatedBy: edit.updatedBy || ""
      };
    });
  }

  function saveLink(id, input) {
    if (!canEdit()) throw new Error("Seu login não tem permissão para alterar os atalhos.");
    const current = listLinks().find((link) => link.id === id);
    if (!current) throw new Error("Atalho não encontrado.");
    const next = {
      name: String(input.name || "").trim(),
      service: String(input.service || "").trim(),
      url: validateUrl(input.url),
      active: Boolean(input.active)
    };
    if (!next.name || !next.service) throw new Error("Informe o nome do órgão e a descrição do serviço.");
    const show = (key, value) => (key === "active" ? (value ? "Ativo" : "Desativado") : value);
    const labels = { name: "Nome", service: "Serviço", url: "Endereço", active: "Status" };
    const changes = Object.keys(labels)
      .filter((key) => next[key] !== current[key])
      .map((key) => `${labels[key]}: ${show(key, current[key])} → ${show(key, next[key])}`);
    if (!changes.length) return false;
    AppData.saveDocLink(id, next, `${current.name} — ${changes.join("; ")}`);
    return true;
  }

  // ── Tela ──────────────────────────────────────────────────────────────────

  function cardHTML(link, admin) {
    const action = link.active
      ? `<a class="doc-link-open" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" aria-label="Acessar ${esc(link.name)} em nova aba">Acessar ↗</a>`
      : `<span class="pill muted">Desativado</span>`;
    const edited = admin && link.updatedAt
      ? `<small class="help-text">Alterado em ${esc(new Date(link.updatedAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }))} por ${esc(link.updatedBy)}</small>`
      : "";
    return `
      <div class="doc-link-card ${link.active ? "" : "is-off"}" data-doc-link="${esc(link.id)}">
        <h3>${esc(link.name)}</h3>
        <p>${esc(link.service)}</p>
        ${edited}
        <div class="doc-link-actions">${action}${admin ? `<button type="button" class="link-button" data-doc-edit="${esc(link.id)}">Editar</button>` : ""}</div>
      </div>`;
  }

  function render(container) {
    if (!container) return;
    if (!canView()) {
      container.innerHTML = "";
      return;
    }
    const admin = canEdit();
    const links = listLinks().filter((link) => link.active || admin);
    container.innerHTML = `
      <div class="rh-page">
        <header class="func-page-intro">
          <div class="func-page-intro-head doc-link-intro">
            <h2 class="func-module-title">Verificação Documental</h2>
            <p class="func-module-subtitle">Atalhos para os portais públicos oficiais. Cada um abre em nova aba.</p>
          </div>
        </header>
        ${CATEGORIES.map((category) => {
          const rows = links.filter((link) => link.category === category.id);
          if (!rows.length) return "";
          const note = category.id === "certidoes"
            ? `<p class="help-text">Use os atalhos de certidões judiciais e criminais somente quando a exigência do documento estiver juridicamente justificada para a função.</p>`
            : "";
          return `
        <article class="card">
          <h2>${esc(category.label)}</h2>
          ${note}
          <div class="doc-link-grid">${rows.map((link) => cardHTML(link, admin)).join("")}</div>
        </article>`;
        }).join("")}
        <article class="card doc-link-guidance">
          <h2>Orientações de uso</h2>
          <ul>
            <li>A conferência é feita nos portais oficiais. Não registre certidões, dados criminais, pesquisas processuais ou resultados neste sistema.</li>
            <li>A ausência de emissão de uma certidão não comprova antecedentes, e processo em andamento não equivale a condenação.</li>
            <li>Exija certidão apenas com finalidade e necessidade, conforme a LGPD e o <a href="${TST_URL}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Tema Repetitivo nº 001 do TST</a>.</li>
            <li>Não faça consultas indiscriminadas nem reprove candidatos automaticamente. Valide antes a política de uso com o advogado trabalhista.</li>
          </ul>
        </article>
      </div>`;
    container.querySelectorAll("[data-doc-edit]").forEach((btn) =>
      btn.addEventListener("click", () => openEdit(container, btn.dataset.docEdit))
    );
  }

  function openEdit(container, id) {
    const link = canEdit() && listLinks().find((row) => row.id === id);
    if (!link) return;
    document.getElementById("docLinkPopup")?.remove();
    const overlay = document.createElement("div");
    overlay.id = "docLinkPopup";
    overlay.className = "popup-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Editar atalho");
    overlay.innerHTML = `
      <div class="popup-card rh-popup">
        <div class="popup-header">
          <h3>Editar atalho</h3>
          <button class="popup-close" type="button" data-close aria-label="Fechar">✕</button>
        </div>
        <form class="popup-form func-popup-form" id="docLinkForm" novalidate>
          <div class="func-form-row"><label class="full">Nome do órgão<input name="name" maxlength="80" value="${esc(link.name)}" autocomplete="off"></label></div>
          <div class="func-form-row"><label class="full">Serviço<input name="service" maxlength="160" value="${esc(link.service)}" autocomplete="off"></label></div>
          <div class="func-form-row"><label class="full">Endereço oficial<input name="url" type="url" maxlength="300" value="${esc(link.url)}" autocomplete="off">
            <small class="help-text">Só https:// em portais .gov.br ou .jus.br, sem dados pessoais.</small></label></div>
          <div class="func-form-row"><label class="rh-inline-check"><input type="checkbox" name="active" ${link.active ? "checked" : ""}> Atalho ativo</label></div>
          <p class="doc-link-error" role="alert" hidden></p>
          <div class="popup-actions">
            <button type="button" class="btn btn-cancel" data-close>Cancelar</button>
            <button class="primary btn-sm" type="submit">Salvar</button>
          </div>
        </form>
      </div>`;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", close));
    const form = overlay.querySelector("form");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const f = form.elements;
      try {
        const changed = saveLink(id, { name: f.namedItem("name").value, service: f.namedItem("service").value, url: f.namedItem("url").value, active: f.namedItem("active").checked });
        close();
        if (changed) window.App?.toast?.("Atalho salvo.", "success");
        render(container);
      } catch (error) {
        const box = form.querySelector(".doc-link-error");
        box.textContent = error.message;
        box.hidden = false;
      }
    });
    form.querySelector("input").focus();
  }

  window.DocVerificationModule = { render, canView, canEdit, prepareAccess, validateUrl, listLinks, saveLink, DEFAULT_LINKS };
})();
