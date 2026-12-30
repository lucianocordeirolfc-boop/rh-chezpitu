(function () {
  const SHIFT_PRESETS_KEY = "chezPituShiftPresets";
  const DEFAULT_SHIFT_PRESETS = [
    "06h às 14:20h",
    "07h às 15:20h",
    "09h às 17:20h",
    "10h às 18:20h",
    "14h às 22:20h",
    "15h às 23:20h",
    "22h às 06:20h"
  ];

  function parseShiftStart(preset) {
    const match = String(preset).match(/^(\d+)h/i);
    return match ? parseInt(match[1], 10) : 99;
  }

  function sortShiftPresets(presets) {
    return [...presets].sort((a, b) => parseShiftStart(a) - parseShiftStart(b));
  }

  // Corrige formatos como "1920h" → "19:20h" (dois pontos ausentes após "às")
  function repairShiftPreset(preset) {
    return String(preset).replace(/às\s+(\d{2})(\d{2})h/g, "às $1:$2h");
  }

  function getShiftPresets() {
    try {
      const saved = localStorage.getItem(SHIFT_PRESETS_KEY);
      const presets = saved ? JSON.parse(saved) : [...DEFAULT_SHIFT_PRESETS];
      const repaired = presets.map(repairShiftPreset);
      // Se algum foi corrigido, persiste a versão reparada
      if (JSON.stringify(repaired) !== JSON.stringify(presets)) {
        localStorage.setItem(SHIFT_PRESETS_KEY, JSON.stringify(sortShiftPresets(repaired)));
      }
      return sortShiftPresets(repaired);
    } catch { return [...DEFAULT_SHIFT_PRESETS]; }
  }

  function addShiftPreset(preset) {
    const presets = getShiftPresets();
    const trimmed = preset.trim();
    if (trimmed && !presets.includes(trimmed)) {
      presets.push(trimmed);
      const sorted = sortShiftPresets(presets);
      try {
        localStorage.setItem(SHIFT_PRESETS_KEY, JSON.stringify(sorted));
      } catch (error) {
        console.warn("[Funcionarios] Não foi possível salvar horários no localStorage:", error);
      }
      return sorted;
    }
    return presets;
  }

  /** Soma horas a cada horário do texto: "07h às 15:20h" +1 → "08h às 16:20h". */
  function addHoursToShift(shift, hours) {
    return String(shift || "").replace(/(?<![:\dh])(\d{1,2})(?=\s*h|:\d{2})/gi, (hour) =>
      String((Number(hour) + hours + 24) % 24).padStart(hour.length, "0")
    );
  }

  function shiftSelectOptions(presets, selected) {
    // Exclui entradas que sejam exatamente um código de escala (ex: TM, MM, NM…)
    const scaleCodes = new Set((AppData.SCALE_CODES || []).map((c) => c.code).filter(Boolean));
    const filtered = presets.filter((p) => !scaleCodes.has(p.trim()));
    return (
      `<option value="">— Selecionar horário —</option>` +
      filtered.map((p) => `<option value="${esc(p)}" ${p === selected ? "selected" : ""}>${esc(p)}</option>`).join("") +
      `<option value="__new_shift__">➕ Adicionar horário</option>`
    );
  }

  const NEW_ROLE_VALUE = "__new_role__";

  const listFilters = {
    search: "",
    company: "todos",
    department: "todos",
    role: "todos",
    status: "todos",
    source: "todos",
    // Funcionários inativos ficam fora da lista por padrão. Aqui entram apenas
    // os ids que o usuário marcou no seletor "Mostrar funcionários inativos".
    visibleInactiveIds: new Set()
  };

  function esc(value) {
    return window.App?.escapeHTML(value) || String(value ?? "");
  }

  // 2ª folga semanal (5x2). "Domingo" = folga em TODOS os domingos (ex.: folga
  // fixa no sábado + domingo = fim de semana inteiro).
  const SECOND_DAY_OPTIONS = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado", "Domingo"];

  function secondDayOptions(selected) {
    return [`<option value="" ${!selected ? "selected" : ""}>— Sem 2ª folga —</option>`]
      .concat(
        SECOND_DAY_OPTIONS.map(
          (day) => `<option value="${day}" ${day === selected ? "selected" : ""}>${day === "Domingo" ? "Domingo (todos)" : day}</option>`
        )
      )
      .join("");
  }

  /** Código de cobertura do posto (2026-11-29): "" = não exige cobertura. */
  function coverageCodeOptions(selected) {
    const labels = new Map((AppData.SCALE_CODES || []).map((item) => [item.code, item.label]));
    return [`<option value="" ${!selected ? "selected" : ""}>— Não exige cobertura —</option>`]
      .concat(
        (AppData.COVERAGE_CODES || []).map(
          (code) =>
            `<option value="${code}" ${code === selected ? "selected" : ""}>${code}${labels.get(code) ? ` — ${esc(labels.get(code))}` : ""}</option>`
        )
      )
      .join("");
  }

  function shortDay(day) {
    return String(day || "").slice(0, 3);
  }

  function dayOptions(selected) {
    return [`<option value="" ${!selected ? "selected" : ""}>—</option>`]
      .concat(
        AppData.WEEK_DAYS.map(
          (day) => `<option value="${day}" ${day === selected ? "selected" : ""}>${day}</option>`
        )
      )
      .join("");
  }

  function statusOptions(selected) {
    return ["Ativo", "Inativo"].map((status) => `<option value="${status}" ${status === selected ? "selected" : ""}>${status}</option>`).join("");
  }

  function originBadge(employee) {
    if (employee.source === "imported") {
      return `<span class="pill info" title="Dados importados de arquivo">Importado</span>`;
    }
    return `<span class="pill muted" title="Cadastrado manualmente no sistema">Manual</span>`;
  }

  function normalizeSearch(value) {
    return String(value || "").trim().toLocaleLowerCase("pt-BR");
  }

  function normalizeSearchDigits(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function listCompanies() {
    if (typeof AppData.getCompanies === "function") {
      const list = AppData.getCompanies();
      if (list.length) return list;
    }
    const keys = Object.keys(AppData.state?.companies || {});
    if (keys.length) {
      return keys.sort((a, b) => a.localeCompare(b, "pt-BR"));
    }
    return AppData.COMPANIES;
  }

  function getAllEmployeesFlat() {
    const seen = new Set();
    const flat = [];
    listCompanies().forEach((company) => {
      (AppData.getCompanyData(company)?.employees || []).forEach((employee) => {
        if (!employee?.id || seen.has(employee.id)) return;
        seen.add(employee.id);
        flat.push({ ...employee, company });
      });
    });
    if (flat.length) return AppData.sortEmployeesByName(flat);
    Object.keys(AppData.state?.companies || {}).forEach((company) => {
      (AppData.state.companies[company]?.employees || []).forEach((employee) => {
        if (!employee?.id || seen.has(employee.id)) return;
        seen.add(employee.id);
        flat.push({ ...employee, company });
      });
    });
    return AppData.sortEmployeesByName(flat);
  }

  function uniqueSorted(values) {
    return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }

  /**
   * Regra de visibilidade de inativos no Cadastro.
   * Inativo não aparece, salvo se marcado no seletor. Exceção: quando o filtro
   * Status está explicitamente em "Inativo", o usuário pediu a lista de
   * inativos — o filtro explícito vence, senão a tela viria vazia.
   */
  function isEmployeeVisibleByStatus(employee) {
    if (AppData.isEmployeeActive(employee)) return true;
    if (listFilters.status === "Inativo") return true;
    return listFilters.visibleInactiveIds.has(employee.id);
  }

  function filterEmployees(employees) {
    const search = normalizeSearch(listFilters.search);
    const searchDigits = normalizeSearchDigits(listFilters.search);

    const filtered = employees.filter((employee) => {
      if (!isEmployeeVisibleByStatus(employee)) return false;
      const searchable = normalizeSearch(
        [employee.name, employee.cpf, employee.role, employee.department, employee.company, employee.ctps].join(" ")
      );
      const cpfDigits = normalizeSearchDigits(employee.cpf);
      const matchesSearch =
        !search ||
        searchable.includes(search) ||
        (searchDigits.length >= 3 && cpfDigits.includes(searchDigits));
      if (!matchesSearch) return false;
      if (listFilters.company !== "todos" && employee.company !== listFilters.company) return false;
      if (listFilters.department !== "todos" && employee.department !== listFilters.department) return false;
      if (listFilters.role !== "todos" && employee.role !== listFilters.role) return false;
      if (listFilters.status !== "todos" && employee.status !== listFilters.status) return false;
      if (listFilters.source !== "todos" && (employee.source || "manual") !== listFilters.source) return false;
      return true;
    });
    return AppData.sortEmployeesByName(filtered);
  }

  function renderEmployeeStats() {
    // Fase 2 — estatísticas da empresa da aba ativa.
    const active = AppData.getActiveCompany();
    const employees = AppData.getCompanyData(active).employees || [];
    const ativos = employees.filter((employee) => AppData.isEmployeeActive(employee)).length;
    return (
      `<article class="stat-chip"><span>Ativos</span><strong>${ativos}</strong></article>` +
      `<article class="stat-chip highlight"><span>Total ${esc(active)}</span><strong>${employees.length}</strong></article>`
    );
  }

  function applyPageCompanyToEmployeeList(allEmployees) {
    // Fase 2 — Cadastro mostra apenas a empresa da aba ativa (sem filtro interno).
    const active = AppData.getActiveCompany();
    return allEmployees.filter((employee) => employee.company === active);
  }

  function companyFilterLabel() {
    return listFilters.company === "todos" ? "Todas as empresas" : listFilters.company;
  }

  function tableXScrollWrap(tableMarkup) {
    return `
      <div class="func-table-x-scroll">
        <div class="table-wrap func-table-x-panel">${tableMarkup}</div>
        <div class="func-table-x-bar" tabindex="0" aria-label="Rolagem horizontal da tabela">
          <div class="func-table-x-spacer" aria-hidden="true"></div>
        </div>
      </div>
    `;
  }

  function bindCadastroTableXScroll(container) {
    container.querySelectorAll(".func-table-x-scroll").forEach((host) => {
      const panel = host.querySelector(".func-table-x-panel");
      const bar = host.querySelector(".func-table-x-bar");
      const spacer = host.querySelector(".func-table-x-spacer");
      const table = panel?.querySelector("table");
      if (!panel || !bar || !spacer || !table) return;

      let syncing = false;

      const refresh = () => {
        spacer.style.width = `${table.scrollWidth}px`;
        const overflow = table.scrollWidth > panel.clientWidth + 1;
        bar.hidden = !overflow;
        if (overflow && bar.scrollLeft !== panel.scrollLeft) {
          bar.scrollLeft = panel.scrollLeft;
        }
      };

      if (host.dataset.xScrollBound !== "1") {
        host.dataset.xScrollBound = "1";
        panel.addEventListener("scroll", () => {
          if (syncing) return;
          syncing = true;
          bar.scrollLeft = panel.scrollLeft;
          syncing = false;
        });
        bar.addEventListener("scroll", () => {
          if (syncing) return;
          syncing = true;
          panel.scrollLeft = bar.scrollLeft;
          syncing = false;
        });
        if (typeof ResizeObserver !== "undefined") {
          new ResizeObserver(refresh).observe(table);
          new ResizeObserver(refresh).observe(panel);
        }
        window.addEventListener("resize", refresh);
      }

      refresh();
    });
  }

  function renderTopbarFilters(employees) {
    const departments = uniqueSorted(employees.map((item) => item.department));
    const roles = uniqueSorted(employees.map((item) => item.role));
    const departmentOptions = [`<option value="todos">Todos</option>`].concat(
      departments.map(
        (department) =>
          `<option value="${esc(department)}" ${listFilters.department === department ? "selected" : ""}>${esc(department)}</option>`
      )
    );
    const roleOptions = [`<option value="todos">Todos</option>`].concat(
      roles.map((role) => `<option value="${esc(role)}" ${listFilters.role === role ? "selected" : ""}>${esc(role)}</option>`)
    );

    return `
      <label class="func-list-toolbar-search">Buscar
        <input id="employeeListSearch" type="search" value="${esc(listFilters.search)}" placeholder="Nome, CPF, cargo, setor ou empresa">
      </label>
      <div class="func-list-toolbar-filters">
        <label>Setor<select id="employeeFilterDepartment">${departmentOptions.join("")}</select></label>
        <label>Cargo<select id="employeeFilterRole">${roleOptions.join("")}</select></label>
        <label>Status<select id="employeeFilterStatus">
          <option value="todos">Todos</option>
          <option value="Ativo" ${listFilters.status === "Ativo" ? "selected" : ""}>Ativo</option>
          <option value="Inativo" ${listFilters.status === "Inativo" ? "selected" : ""}>Inativo</option>
        </select></label>
        <label>Origem<select id="employeeFilterSource">
          <option value="todos">Todas</option>
          <option value="imported" ${listFilters.source === "imported" ? "selected" : ""}>Importado</option>
          <option value="manual" ${listFilters.source === "manual" ? "selected" : ""}>Manual</option>
        </select></label>
        <button id="clearEmployeeFilters" class="secondary btn-sm" type="button">Limpar filtros</button>
      </div>
    `;
  }

  function renderListToolbar(allEmployees, filteredCount, companyCount, totalCount) {
    return `
      <div class="func-list-toolbar">
        <div class="func-list-toolbar-meta">
          <small id="employeeListCount" class="func-list-toolbar-count">${filteredCount} funcionário(s)</small>
        </div>
        <div class="func-list-toolbar-controls">
          ${renderTopbarFilters(allEmployees)}
        </div>
      </div>
    `;
  }

  function companyFormOptions(selected) {
    return listCompanies().map(
      (company) => `<option value="${esc(company)}" ${company === selected ? "selected" : ""}>${esc(company)}</option>`
    ).join("");
  }

  function closeCompanyPopup() {
    document.getElementById("companyPopup")?.remove();
  }

  function renderCompanyFormHTML(isEdit, companyKey) {
    const nameField = isEdit
      ? `<label>Nome no sistema<input value="${esc(companyKey)}" readonly disabled></label>`
      : `<label>Nome no sistema<input name="companyKey" required placeholder="Ex.: Chez Pitu" autocomplete="off"></label>`;
    return `
      ${nameField}
      <div class="func-form-row cols-3">
        <label>Razão social<input name="legalName" required></label>
        <label>CNPJ<input name="cnpj" required placeholder="00.000.000/0000-00" autocomplete="off"></label>
        <label>Responsável<input name="responsibleName" placeholder="Nome completo do responsável"></label>
      </div>
      <div class="func-logo-section func-popup-logo-section">
        <p class="func-logo-label">Logo (escala e recibos)</p>
        <div class="func-logo-row">
          <div class="func-logo-preview" id="companyPopupLogoPreview">
            <span class="func-logo-placeholder">Sem logo</span>
          </div>
          <div class="func-logo-controls">
            <label class="btn secondary btn-sm func-logo-upload-btn">
              Selecionar imagem
              <input type="file" id="companyPopupLogoInput" accept="image/*" style="display:none">
            </label>
            <button id="companyPopupRemoveLogo" class="secondary btn-sm" type="button" style="display:none">Remover logo</button>
          </div>
        </div>
      </div>
      <div class="popup-actions func-form-actions">
        <button type="button" class="btn btn-cancel" id="companyPopupCancel">Cancelar</button>
        <button class="primary btn-sm" type="submit">Salvar empresa</button>
      </div>
    `;
  }

  function fillCompanyPopupForm(form, companyKey) {
    const info = AppData.getCompanyData(companyKey)?.companyInfo || {};
    form.elements.legalName.value = info.legalName || companyKey;
    form.elements.cnpj.value = info.cnpj || "";
    if (form.elements.responsibleName) form.elements.responsibleName.value = info.responsibleName || "";
    updateCompanyPopupLogoPreview(form, info.logoDataUrl || "");
  }

  function readCompanyPopupLogo(form) {
    const img = form.closest(".popup-card")?.querySelector("#companyPopupLogoPreview img");
    return img?.src || "";
  }

  function updateCompanyPopupLogoPreview(form, logoDataUrl) {
    const preview = form.closest(".popup-card")?.querySelector("#companyPopupLogoPreview");
    const removeBtn = form.closest(".popup-card")?.querySelector("#companyPopupRemoveLogo");
    if (!preview) return;
    preview.replaceChildren();
    const safeUrl = String(logoDataUrl || "").trim();
    if (safeUrl.startsWith("data:image/")) {
      const img = document.createElement("img");
      img.src = safeUrl;
      img.alt = "Logo";
      img.className = "func-logo-img";
      preview.appendChild(img);
      if (removeBtn) removeBtn.style.display = "";
      return;
    }
    const placeholder = document.createElement("span");
    placeholder.className = "func-logo-placeholder";
    placeholder.textContent = "Sem logo";
    preview.appendChild(placeholder);
    if (removeBtn) removeBtn.style.display = "none";
  }

  function bindCompanyPopupForm(form, options = {}) {
    const isEdit = Boolean(options.companyKey);
    const companyKey = options.companyKey || "";

    const logoInput = form.querySelector("#companyPopupLogoInput");
    logoInput?.addEventListener("change", () => {
      const file = logoInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        updateCompanyPopupLogoPreview(form, event.target.result);
      };
      reader.readAsDataURL(file);
    });

    form.querySelector("#companyPopupRemoveLogo")?.addEventListener("click", () => {
      if (logoInput) logoInput.value = "";
      updateCompanyPopupLogoPreview(form, "");
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());
      try {
        let targetKey = companyKey;
        if (!isEdit) {
          targetKey = AppData.registerCompany(payload.companyKey);
        }
        AppData.updateCompanyInfo(
          {
            legalName: payload.legalName,
            cnpj: payload.cnpj,
            responsibleName: payload.responsibleName
          },
          targetKey
        );
        AppData.updateCompanyLogo(readCompanyPopupLogo(form), targetKey);
        closeCompanyPopup();
        window.App.renderCurrent();
        window.App?.toast?.("Dados da empresa salvos.", "success");
      } catch (error) {
        alert(error.message || "Não foi possível salvar a empresa.");
      }
    });
  }

  function openCompanyPopup(options = {}) {
    closeCompanyPopup();
    const isEdit = Boolean(options.companyKey);
    const overlay = document.createElement("div");
    overlay.id = "companyPopup";
    overlay.className = "popup-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.innerHTML = `
      <div class="popup-card popup-card-company">
        <div class="popup-header">
          <h3>${isEdit ? "Editar empresa" : "Nova empresa"}</h3>
          <button class="popup-close" id="companyPopupClose" type="button" aria-label="Fechar">✕</button>
        </div>
        <form id="companyPopupForm" class="popup-form func-popup-form func-form-horizontal">
          ${renderCompanyFormHTML(isEdit, options.companyKey || "")}
        </form>
      </div>
    `;
    document.body.appendChild(overlay);

    const form = overlay.querySelector("#companyPopupForm");
    bindCompanyPopupForm(form, options);
    if (isEdit) fillCompanyPopupForm(form, options.companyKey);

    overlay.querySelector("#companyPopupClose").addEventListener("click", closeCompanyPopup);
    overlay.querySelector("#companyPopupCancel").addEventListener("click", closeCompanyPopup);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeCompanyPopup();
    });

    (isEdit ? form.elements.legalName : form.elements.companyKey)?.focus();
  }

  function companyRows() {
    // Fase 2 — mostra apenas a empresa da aba ativa.
    const active = AppData.getActiveCompany();
    return listCompanies()
      .filter((companyKey) => companyKey === active)
      .map((companyKey) => {
        const block = AppData.getCompanyData(companyKey);
        const info = block?.companyInfo || {};
        const employeeCount = block?.employees?.length || 0;
        return `
          <tr>
            <td><strong>${esc(companyKey)}</strong></td>
            <td>${esc(info.legalName || companyKey)}</td>
            <td>${esc(info.cnpj || "—")}</td>
            <td>${esc(info.responsibleName || "—")}</td>
            <td>${employeeCount}</td>
            <td class="actions">
              <button type="button" class="link-button" data-edit-company="${esc(companyKey)}">Editar</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function departmentSelectOptions(allEmployees, selected) {
    const depts = uniqueSorted(allEmployees.map((e) => e.department).filter(Boolean));
    return (
      `<option value="">— Selecionar setor —</option>` +
      depts.map((d) => `<option value="${esc(d)}" ${d === selected ? "selected" : ""}>${esc(d)}</option>`).join("") +
      `<option value="__new__">➕ Cadastrar novo setor</option>`
    );
  }

  /**
   * Funções de Cargos e Salários da empresa da aba ativa (2026-11-22). Com o
   * catálogo preenchido, o Cargo do funcionário só sai dele e herda salário e
   * CBO (somente leitura aqui). Catálogo vazio = comportamento anterior.
   */
  function catalogCargos() {
    try {
      return window.RhCatalog ? window.RhCatalog.listCargos(AppData.getActiveCompany()) : [];
    } catch (_) {
      return [];
    }
  }

  function roleSelectOptions(allEmployees) {
    const cargos = catalogCargos();
    if (cargos.length) {
      return (
        `<option value="">— Selecionar função —</option>` +
        cargos.map((c) => `<option value="${esc(c.name)}" data-cargo-id="${esc(c.id)}">${esc(c.name)}</option>`).join("")
      );
    }
    const roles = uniqueSorted(allEmployees.map((e) => String(e.role || "").trim()));
    return (
      `<option value="">— Selecionar cargo —</option>` +
      roles.map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join("") +
      `<option value="${NEW_ROLE_VALUE}">➕ Cadastrar novo cargo</option>`
    );
  }

  /**
   * Cargo digitado em "Cadastrar novo cargo". Se já existir com outra grafia
   * (caixa, acento, espaços), devolve o da lista: é isso que impede nascer
   * "garcom" ao lado de "Garçom".
   */
  function resolveNewRole(roleSelect, typed) {
    const clean = String(typed || "").replace(/\s+/g, " ").trim();
    const key = AppData.normalizeSearchText(clean);
    const match = [...(roleSelect?.options || [])].find(
      (option) =>
        option.value && option.value !== NEW_ROLE_VALUE && AppData.normalizeSearchText(option.value) === key
    );
    return match ? match.value : clean;
  }

  function sundaySelectorHTML(sundayOffWeeks, doubleSundayOff) {
    const weeks = String(sundayOffWeeks || "").split(",").map((s) => s.trim()).filter(Boolean);
    const isDouble = doubleSundayOff === "true" || doubleSundayOff === true;
    const pills = [1, 2, 3, 4, 5]
      .map(
        (n) =>
          `<label class="sunday-pill">
            <input type="checkbox" class="sunday-off-check" value="${n}" ${weeks.includes(String(n)) ? "checked" : ""}>
            <span>${n}º Dom</span>
          </label>`
      )
      .join("");
    return `
      <div class="sunday-field-wrapper">
        <span class="sunday-field-label">Domingos de folga no mês <small class="help-text">(alteração vale a partir da data em que for salva)</small></span>
        <div class="sunday-selector">${pills}</div>
        <label class="double-sunday-label" title="Folga em domingos intercalados: 1º e 3º ou 2º e 4º. Em mês com 5 domingos, folga no 1º, 3º e 5º (3 domingos alternados).">
          <input type="checkbox" class="double-sunday-check" ${isDouble ? "checked" : ""}>
          <span>Domingos alternados</span>
          <small>— 2 por mês; 3 (1º, 3º e 5º) quando o mês tem 5 domingos</small>
        </label>
        <input type="hidden" name="sundayOffWeeks" id="sundayOffWeeksHidden" value="${esc(weeks.join(","))}">
        <input type="hidden" name="doubleSundayOff" id="doubleSundayOffHidden" value="${isDouble ? "true" : "false"}">
      </div>
    `;
  }

  function setupSundayCheckboxes(form) {
    const checks = form.querySelectorAll(".sunday-off-check");
    const doubleToggle = form.querySelector(".double-sunday-check");
    const hiddenWeeks = form.querySelector("#sundayOffWeeksHidden");
    const hiddenDouble = form.querySelector("#doubleSundayOffHidden");

    function syncHidden() {
      if (hiddenWeeks) hiddenWeeks.value = [...checks].filter((c) => c.checked).map((c) => c.value).join(",");
      if (hiddenDouble) hiddenDouble.value = doubleToggle?.checked ? "true" : "false";
    }

    // Domingos alternados: o par é sempre intercalado — 1º+3º ou 2º+4º. O 5º
    // domingo (mês com 5) é lançado pela escala automaticamente junto com 1º e 3º.
    function applyAlternatingPair(reference) {
      const odd = Number(reference) % 2 === 1;
      const pair = odd ? ["1", "3"] : ["2", "4"];
      checks.forEach((c) => { c.checked = pair.includes(c.value); });
    }

    checks.forEach((cb) => {
      cb.addEventListener("change", () => {
        if (doubleToggle?.checked) {
          if (cb.checked) applyAlternatingPair(cb.value);
          else checks.forEach((c) => { c.checked = false; });
          syncHidden();
          return;
        }
        const checked = [...checks].filter((c) => c.checked);
        if (checked.length > 1) {
          checks.forEach((c) => { if (c !== cb) c.checked = false; });
        }
        syncHidden();
      });
    });

    doubleToggle?.addEventListener("change", () => {
      const checked = [...checks].filter((c) => c.checked);
      if (doubleToggle.checked) {
        if (checked.length) applyAlternatingPair(checked[0].value);
      } else {
        checked.slice(1).forEach((c) => { c.checked = false; });
      }
      syncHidden();
    });
  }

  /** Outros cadastros com o CPF; vazio quando a edição não troca o CPF. */
  function cpfMatchesToConfirm(cpf, employeeId) {
    const id = String(employeeId || "");
    const current = id
      ? AppData.getCompanyData(AppData.getActiveCompany()).employees.find((item) => item.id === id)
      : null;
    if (current && AppData.formatCpf(current.cpf || "") === AppData.formatCpf(cpf || "")) return [];
    return AppData.findEmployeesByCpf(cpf, id);
  }

  function cpfMatchLabel({ company, employee }) {
    const active = AppData.isEmployeeActive(employee);
    const details = [
      company,
      active ? "Ativo" : "Inativo",
      employee.admissionDate && `admissão ${AppData.formatDateBR(employee.admissionDate)}`,
      !active && employee.deactivatedAt && `desligamento ${AppData.formatDateBR(employee.deactivatedAt)}`
    ].filter(Boolean);
    return `${employee.name} (${details.join(", ")})`;
  }

  /** Avisa que o CPF já tem cadastro. Resolve true só com a nova admissão confirmada. */
  function askNewAdmission(payload, matches) {
    return new Promise((resolve) => {
      document.getElementById("newAdmissionDialog")?.closest(".modal-backdrop")?.remove();
      const hasActive = matches.some(({ employee }) => AppData.isEmployeeActive(employee));
      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop";
      backdrop.innerHTML = `
        <div class="modal-center">
          <div id="newAdmissionDialog" class="co-holiday-picker" role="dialog" aria-modal="true" aria-labelledby="newAdmissionTitle">
            <p id="newAdmissionTitle" class="co-picker-title">CPF já possui cadastro</p>
            <p class="co-picker-hint">O CPF <strong>${esc(AppData.formatCpf(payload.cpf))}</strong> já está em:</p>
            <ul class="new-admission-list">${matches.map((match) => `<li>${esc(cpfMatchLabel(match))}</li>`).join("")}</ul>
            ${hasActive ? `<p class="new-admission-warn"><strong>Atenção: há cadastro ativo.</strong> Se for a mesma admissão, cancele e use o cadastro que já existe.</p>` : ""}
            <p class="co-picker-hint">A nova admissão cria um cadastro separado. O anterior e seu histórico não mudam.</p>
            <label class="new-admission-check">
              <input id="newAdmissionCheck" type="checkbox">
              <span>Confirmo que é uma nova admissão${payload.admissionDate ? `, em ${esc(AppData.formatDateBR(payload.admissionDate))}` : ""}.</span>
            </label>
            <div class="co-picker-actions">
              <button id="newAdmissionCancel" class="secondary btn-sm" type="button">Cancelar</button>
              <button id="newAdmissionConfirm" class="primary btn-sm" type="button" disabled>Salvar nova admissão</button>
            </div>
          </div>
        </div>`;
      document.body.appendChild(backdrop);
      const check = backdrop.querySelector("#newAdmissionCheck");
      const confirmBtn = backdrop.querySelector("#newAdmissionConfirm");
      const finish = (value) => {
        backdrop.remove();
        resolve(value);
      };
      check.addEventListener("change", () => { confirmBtn.disabled = !check.checked; });
      backdrop.querySelector("#newAdmissionCancel").addEventListener("click", () => finish(false));
      confirmBtn.addEventListener("click", () => finish(true));
      check.focus();
    });
  }

  /** Aviso na lista: CPF com 2+ cadastros ativos sem nova admissão confirmada. */
  function renderDuplicateCpfAlert(company) {
    const groups = AppData.findUnconfirmedDuplicateCpfs?.(company) || [];
    if (!groups.length) return "";
    return `
      <article class="card card-compact duplicate-comp-alert" data-duplicate-cpf-alert>
        <strong>⚠ CPF com mais de um cadastro ativo: ${groups.length} caso(s)</strong>
        <ul>${groups
          .map((rows) => `<li>CPF ${esc(AppData.formatCpf(rows[0].employee.cpf))}: ${esc(rows.map(cpfMatchLabel).join("; "))}</li>`)
          .join("")}</ul>
        <p class="help-text">Confira os lançamentos dos dois cadastros antes de inativar o que estiver repetido.</p>
      </article>`;
  }

  function closeEmployeePopup() {
    document.getElementById("employeePopup")?.remove();
  }

  function renderEmployeeFormHTML(allEmployees) {
    return `
      <input type="hidden" name="id">
      <div class="func-form-row cols-3">
        <label>Nome completo<input name="name" required autocomplete="name"></label>
        <label>CPF<input name="cpf" required placeholder="000.000.000-00" autocomplete="off"></label>
        <label>CTPS<input name="ctps" required autocomplete="off"></label>
      </div>
      <p id="cpfExistingHint" class="help-text cpf-existing-hint" role="status" hidden></p>
      <div class="func-form-row cols-3">
        <label>Cargo
          <select id="roleSelect" name="role" required>
            ${roleSelectOptions(allEmployees)}
          </select>
          <input id="newRoleInput" class="func-dept-new-input" placeholder="Nome do novo cargo" style="display:none" autocomplete="off">
          <input type="hidden" name="roleId" id="roleIdHidden">
          ${catalogCargos().length ? "" : `<small class="help-text compact-help">Cadastre as funções em Cargos e Salários para vincular salário e CBO.</small>`}
        </label>
        <label class="func-dept-label">Setor
          <select id="departmentSelect" name="department" required>
            ${departmentSelectOptions(allEmployees, "")}
          </select>
          <input id="newDepartmentInput" class="func-dept-new-input" placeholder="Nome do novo setor" style="display:none" autocomplete="off">
        </label>
        <label>Status<select name="status">${statusOptions("Ativo")}</select></label>
      </div>
      ${catalogCargos().length ? `
      <div class="func-form-row cols-3 role-catalog-row" id="roleCatalogRow">
        <label>CBO<input id="roleCboDisplay" readonly tabindex="-1" class="func-readonly-input" placeholder="—" title="Definido em Cargos e Salários"></label>
        <label>Salário<input id="roleSalaryDisplay" readonly tabindex="-1" class="func-readonly-input" placeholder="—" title="Definido em Cargos e Salários"></label>
        <label>Insalubridade<input id="roleInsalubridadeDisplay" readonly tabindex="-1" class="func-readonly-input" placeholder="—" title="Definido em Cargos e Salários"></label>
        <label>Gratificação<input id="roleGratificacaoDisplay" readonly tabindex="-1" class="func-readonly-input" placeholder="—" title="Definido em Cargos e Salários"></label>
        <small id="roleCatalogHint" class="help-text compact-help role-catalog-hint full">Salário, gratificação, CBO e insalubridade vêm da função em Cargos e Salários e não podem ser alterados aqui.</small>
      </div>` : ""}
      <div class="func-form-row cols-3">
        <label>Admissão<input type="date" name="admissionDate" required value="${AppData.todayISO()}"></label>
        <label>Folga fixa
          <select name="fixedDay" id="fixedDaySelect">${dayOptions("")}</select>
          <small id="fixedDayScheduleHint" class="help-text compact-help" style="display:none"></small>
        </label>
        <label class="func-shift-label">Horário
          <select id="shiftSelect" name="defaultShift">
            ${shiftSelectOptions(getShiftPresets(), "")}
          </select>
          <input id="newShiftInput" class="func-dept-new-input" placeholder="Ex.: 14h às 22:20h" style="display:none" autocomplete="off">
          <small id="shiftScheduleHint" class="help-text compact-help" style="display:none"></small>
        </label>
      </div>
      <div class="func-form-row">
        ${sundaySelectorHTML("", "false")}
      </div>
      <div class="func-form-row cols-3">
        <label>2ª folga fixa
          <select name="fixedDay2" id="fixedDay2Select">${dayOptions("")}</select>
          <small class="help-text compact-help">Para quem folga 2 dias fixos toda semana (ex.: sábado + domingo), independente da 5x2. Vale a partir da data em que salvar; com ela, a 2ª folga da 5x2 não se aplica.</small>
        </label>
        <label>2ª folga semanal (5x2)
          <select name="secondFixedDay" id="secondFixedDaySelect">${secondDayOptions("")}</select>
          <small class="help-text compact-help" id="secondFixedDayHint">Lançada pela escala toda semana; na semana (domingo a sábado) com domingo de folga, sai a primeira folga depois do domingo, fixa ou 2ª, exceto com Domingos alternados marcado ("Domingo" = todos os domingos). A partir de ${esc(AppData.formatDateBR(AppData.nextSecondFolgaStart ? AppData.nextSecondFolgaStart() : "2026-12-21"))}. Use "Sugerir 2ª folga (5x2)" na lista.</small>
        </label>
      </div>
      <div class="func-form-row cols-3">
        <label>Posto com cobertura obrigatória
          <select name="coverageCode" id="coverageCodeSelect">${coverageCodeOptions("")}</select>
          <small class="help-text compact-help">Quando este funcionário não trabalhar (folga, domingo, CO, férias, atestado…), alguém precisa estar na escala com este código no dia — senão a escala não é salva. Vale a partir de ${esc(AppData.formatDateBR(AppData.COVERAGE_RULE_START || "2026-12-01"))} ou da data em que salvar.</small>
        </label>
      </div>
      <div class="func-form-row cols-vt">
        <label>Valor diário VT<input name="vtDaily" inputmode="decimal" placeholder="17,30" autocomplete="off"></label>
        <label>Origem<span id="employeeOriginDisplay" class="func-origin-readonly">Manual</span></label>
      </div>
      <div class="func-form-row">
        <label class="full">Observações<textarea name="notes" rows="2"></textarea></label>
      </div>
      <div class="popup-actions func-form-actions">
        <button type="button" class="btn btn-cancel" id="employeePopupCancel">Cancelar</button>
        <button class="primary btn-sm" type="submit">Salvar funcionário</button>
      </div>
    `;
  }

  function resetEmployeeForm(form) {
    form.reset();
    const originEl = form.querySelector("#employeeOriginDisplay");
    if (originEl) originEl.textContent = "Manual";
    const companyField = form.elements.employeeCompany;
    if (companyField) {
      const pageCo = AppData.getPageCompany("funcionarios");
      companyField.value = AppData.isPageCompanyAll(pageCo) ? AppData.COMPANIES[0] : pageCo;
    }
    if (form.elements.admissionDate) form.elements.admissionDate.value = AppData.todayISO();

    const shiftSelect = form.querySelector("#shiftSelect");
    const newShiftInput = form.querySelector("#newShiftInput");
    if (shiftSelect) shiftSelect.value = "";
    if (newShiftInput) { newShiftInput.style.display = "none"; newShiftInput.value = ""; }

    const deptSelect = form.querySelector("#departmentSelect");
    const newDeptInput = form.querySelector("#newDepartmentInput");
    if (deptSelect) deptSelect.value = "";
    if (newDeptInput) { newDeptInput.style.display = "none"; newDeptInput.value = ""; }

    const roleSelect = form.querySelector("#roleSelect");
    const newRoleInput = form.querySelector("#newRoleInput");
    if (roleSelect) {
      roleSelect.querySelectorAll("option[data-legacy-role]").forEach((o) => o.remove());
      roleSelect.value = "";
    }
    if (newRoleInput) { newRoleInput.style.display = "none"; newRoleInput.value = ""; }
    syncRoleCatalogInfo(form);

    form.querySelectorAll(".sunday-off-check").forEach((cb) => { cb.checked = false; });
    const doubleCheck = form.querySelector(".double-sunday-check");
    if (doubleCheck) doubleCheck.checked = false;
    const hiddenWeeks = form.querySelector("#sundayOffWeeksHidden");
    const hiddenDouble = form.querySelector("#doubleSundayOffHidden");
    if (hiddenWeeks) hiddenWeeks.value = "";
    if (hiddenDouble) hiddenDouble.value = "false";

    const fixedDayHint = form.querySelector("#fixedDayScheduleHint");
    if (fixedDayHint) { fixedDayHint.style.display = "none"; fixedDayHint.textContent = ""; }
    const secondSelect = form.querySelector("#secondFixedDaySelect");
    if (secondSelect) secondSelect.value = "";
    const fixedDay2Select = form.querySelector("#fixedDay2Select");
    if (fixedDay2Select) fixedDay2Select.value = "";
    const coverageSelect = form.querySelector("#coverageCodeSelect");
    if (coverageSelect) coverageSelect.value = "";
  }

  function fillEmployeeForm(form, employee, company) {
    const companyField = form.elements.employeeCompany;
    if (companyField) companyField.value = company;

    Object.entries(employee).forEach(([key, value]) => {
      if (["role", "roleId", "department", "sundayOffWeeks", "doubleSundayOff", "fixedDayHistory"].includes(key)) return;
      const field = form.elements[key];
      if (!field) return;
      field.value = key === "vtDaily" ? AppData.formatVtInput(value) : value ?? "";
    });

    const fixedDayHint = form.querySelector("#fixedDayScheduleHint");
    const fixedDaySelect = form.querySelector("#fixedDaySelect");
    const pendingInfo = AppData.getFixedDayChangeInfo(employee);
    if (fixedDayHint) {
      if (pendingInfo) {
        fixedDayHint.style.display = "";
        fixedDayHint.textContent =
          `Até ${pendingInfo.effectiveFromLabel}: ${pendingInfo.currentDay || "sem folga"}. ` +
          `A partir dessa data: ${pendingInfo.nextDay || "sem folga"}.`;
      } else {
        fixedDayHint.style.display = "none";
        fixedDayHint.textContent = "";
      }
    }
    if (fixedDaySelect) {
      fixedDaySelect.onchange = () => {
        if (!form.elements.id?.value) {
          if (fixedDayHint) fixedDayHint.style.display = "none";
          return;
        }
        const current = AppData.resolveFixedDayForDate(employee, AppData.todayISO());
        const selected = fixedDaySelect.value || "";
        if (selected && selected !== current) {
          const fromLabel = AppData.formatDateBR(AppData.todayISO());
          fixedDayHint.style.display = "";
          fixedDayHint.textContent =
            `A nova folga (${selected}) vale a partir de hoje, ${fromLabel}. ` +
            `Os dias anteriores continuam com ${current || "sem folga"} — nada para trás é alterado.`;
        } else if (fixedDayHint) {
          fixedDayHint.style.display = pendingInfo ? "" : "none";
          fixedDayHint.textContent = pendingInfo
            ? `Até ${pendingInfo.effectiveFromLabel}: ${pendingInfo.currentDay || "sem folga"}. ` +
              `A partir dessa data: ${pendingInfo.nextDay || "sem folga"}.`
            : "";
        }
      };
    }

    const shiftSelect = form.querySelector("#shiftSelect");
    const newShiftInput = form.querySelector("#newShiftInput");
    const shiftHint = form.querySelector("#shiftScheduleHint");
    if (shiftHint) {
      const pendingShift = AppData.getPendingShiftChange(employee);
      shiftHint.style.display = "";
      shiftHint.textContent = pendingShift
        ? `Hoje: ${AppData.resolveShiftForDate(employee, AppData.todayISO()) || "sem horário"}. ` +
          `A partir de ${AppData.formatDateBR(pendingShift.from)}: ${pendingShift.shift || "sem horário"}. ` +
          "Trocar aqui vale a partir de hoje e substitui a troca agendada."
        : "Trocar o horário vale a partir de hoje; nada para trás muda.";
    }
    if (shiftSelect) {
      const shift = employee.defaultShift || "";
      const presets = getShiftPresets();
      if (presets.includes(shift)) {
        shiftSelect.value = shift;
        if (newShiftInput) { newShiftInput.style.display = "none"; newShiftInput.value = ""; }
      } else if (shift) {
        shiftSelect.value = "__new_shift__";
        if (newShiftInput) { newShiftInput.style.display = ""; newShiftInput.value = shift; }
      } else {
        shiftSelect.value = "";
        if (newShiftInput) { newShiftInput.style.display = "none"; newShiftInput.value = ""; }
      }
    }

    const deptSelect = form.querySelector("#departmentSelect");
    const newDeptInput = form.querySelector("#newDepartmentInput");
    if (deptSelect) {
      const dept = employee.department || "";
      const optionExists = [...deptSelect.options].some(
        (o) => o.value === dept && o.value !== "" && o.value !== "__new__"
      );
      if (optionExists) {
        deptSelect.value = dept;
        if (newDeptInput) { newDeptInput.style.display = "none"; newDeptInput.value = ""; }
      } else if (dept) {
        deptSelect.value = "__new__";
        if (newDeptInput) { newDeptInput.style.display = ""; newDeptInput.value = dept; }
      } else {
        deptSelect.value = "";
        if (newDeptInput) { newDeptInput.style.display = "none"; newDeptInput.value = ""; }
      }
    }

    // Cargo fora da lista nunca se perde: abre em "novo cargo" com o valor salvo.
    const roleSelect = form.querySelector("#roleSelect");
    const newRoleInput = form.querySelector("#newRoleInput");
    if (roleSelect && catalogCargos().length) {
      // Catálogo: seleciona a função vinculada (roleId) ou, no legado, pelo nome.
      roleSelect.querySelectorAll("option[data-legacy-role]").forEach((o) => o.remove());
      const cargo = window.RhCatalog.resolveEmployeeCargo(employee, company || AppData.getActiveCompany());
      const role = String(employee.role || "").trim();
      if (cargo) {
        roleSelect.value = cargo.name;
      } else if (role) {
        // Cargo fora do catálogo nunca se perde: fica selecionado, sinalizado.
        const legacy = document.createElement("option");
        legacy.value = role;
        legacy.dataset.legacyRole = "1";
        legacy.textContent = `${role} (não cadastrada em Cargos e Salários)`;
        roleSelect.appendChild(legacy);
        roleSelect.value = role;
      } else {
        roleSelect.value = "";
      }
      syncRoleCatalogInfo(form);
    } else if (roleSelect) {
      const role = String(employee.role || "").trim();
      const optionExists = [...roleSelect.options].some((o) => o.value === role && o.value !== NEW_ROLE_VALUE);
      roleSelect.value = !role || optionExists ? role : NEW_ROLE_VALUE;
      if (newRoleInput) {
        const isLegacy = roleSelect.value === NEW_ROLE_VALUE;
        newRoleInput.style.display = isLegacy ? "" : "none";
        newRoleInput.value = isLegacy ? role : "";
      }
    }

    const sundayWeeks = String(employee.sundayOffWeeks || "").split(",").map((s) => s.trim()).filter(Boolean);
    form.querySelectorAll(".sunday-off-check").forEach((cb) => {
      cb.checked = sundayWeeks.includes(cb.value);
    });
    const doubleCheck = form.querySelector(".double-sunday-check");
    if (doubleCheck) {
      doubleCheck.checked = employee.doubleSundayOff === "true" || employee.doubleSundayOff === true;
    }
    const hiddenWeeks = form.querySelector("#sundayOffWeeksHidden");
    const hiddenDouble = form.querySelector("#doubleSundayOffHidden");
    if (hiddenWeeks) hiddenWeeks.value = sundayWeeks.join(",");
    if (hiddenDouble) hiddenDouble.value = doubleCheck?.checked ? "true" : "false";

    const originEl = form.querySelector("#employeeOriginDisplay");
    if (originEl) originEl.textContent = employee.source === "imported" ? "Importado" : "Manual";

    const secondSelect = form.querySelector("#secondFixedDaySelect");
    if (secondSelect) secondSelect.value = AppData.getSecondFixedDay ? AppData.getSecondFixedDay(employee) : "";

    const coverageSelect = form.querySelector("#coverageCodeSelect");
    if (coverageSelect) coverageSelect.value = AppData.getCurrentCoverageCode ? AppData.getCurrentCoverageCode(employee) : "";
  }

  /** Mostra CBO/salário da função escolhida (somente leitura) e grava o roleId. */
  function syncRoleCatalogInfo(form) {
    const roleSelect = form.querySelector("#roleSelect");
    const hidden = form.querySelector("#roleIdHidden");
    const option = roleSelect?.selectedOptions?.[0];
    const cargoId = option?.dataset?.cargoId || "";
    if (hidden) hidden.value = cargoId;
    const cboEl = form.querySelector("#roleCboDisplay");
    const salaryEl = form.querySelector("#roleSalaryDisplay");
    const hint = form.querySelector("#roleCatalogHint");
    if (!cboEl || !salaryEl || !window.RhCatalog) return;
    const cargo = cargoId ? window.RhCatalog.getCargo(AppData.getActiveCompany(), cargoId) : null;
    cboEl.value = cargo ? cargo.cbo || "a definir" : "";
    salaryEl.value = cargo ? (cargo.salary != null ? window.RhCatalog.formatMoney(cargo.salary) : "a definir") : "";
    const gratEl = form.querySelector("#roleGratificacaoDisplay");
    if (gratEl) gratEl.value = cargo ? (cargo.gratificacao != null ? window.RhCatalog.formatMoney(cargo.gratificacao) : "Não") : "";
    const insalEl = form.querySelector("#roleInsalubridadeDisplay");
    if (insalEl) {
      const valor = cargo ? window.RhCatalog.insalubridadeValor(cargo) : null;
      insalEl.value = cargo
        ? cargo.insalubridade != null
          ? `${window.RhCatalog.insalubridadeLabel(cargo.insalubridade)}${valor != null ? ` — ${window.RhCatalog.formatMoney(valor)}` : ""}`
          : "Não"
        : "";
    }
    if (hint) {
      const legacy = option?.dataset?.legacyRole;
      hint.classList.toggle("role-catalog-warn", Boolean(legacy));
      hint.textContent = legacy
        ? "Este cargo não está em Cargos e Salários: escolha uma função da lista para vincular salário e CBO."
        : "Salário, gratificação, CBO e insalubridade vêm da função em Cargos e Salários e não podem ser alterados aqui.";
    }
  }

  function bindEmployeeForm(form, pageContainer, options = {}) {
    const shiftSelect = form.querySelector("#shiftSelect");
    const newShiftInput = form.querySelector("#newShiftInput");
    shiftSelect?.addEventListener("change", () => {
      if (shiftSelect.value === "__new_shift__") {
        newShiftInput.style.display = "";
        newShiftInput.focus();
      } else {
        newShiftInput.style.display = "none";
        newShiftInput.value = "";
      }
    });

    const deptSelect = form.querySelector("#departmentSelect");
    const newDeptInput = form.querySelector("#newDepartmentInput");
    deptSelect?.addEventListener("change", () => {
      if (deptSelect.value === "__new__") {
        newDeptInput.style.display = "";
        newDeptInput.focus();
      } else {
        newDeptInput.style.display = "none";
        newDeptInput.value = "";
      }
    });

    const roleSelect = form.querySelector("#roleSelect");
    const newRoleInput = form.querySelector("#newRoleInput");
    roleSelect?.addEventListener("change", () => {
      syncRoleCatalogInfo(form);
      if (roleSelect.value === NEW_ROLE_VALUE) {
        newRoleInput.style.display = "";
        newRoleInput.focus();
      } else {
        newRoleInput.style.display = "none";
        newRoleInput.value = "";
      }
    });

    setupSundayCheckboxes(form);

    const vtField = form.elements.vtDaily;
    if (vtField) {
      vtField.addEventListener("blur", () => {
        if (!vtField.value.trim()) return;
        vtField.value = AppData.formatVtInput(AppData.parseVtDaily(vtField.value));
      });
    }

    const cpfField = form.elements.cpf;
    const cpfHint = form.querySelector("#cpfExistingHint");
    cpfField?.addEventListener("change", () => {
      const matches = cpfMatchesToConfirm(cpfField.value, form.elements.id?.value);
      cpfHint.hidden = !matches.length;
      cpfHint.textContent = matches.length
        ? `Este CPF já possui cadastro: ${matches.map(cpfMatchLabel).join("; ")}. Ao salvar, será preciso confirmar que é uma nova admissão.`
        : "";
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());
      if (!payload.fixedDay) payload.fixedDay = "";
      if (!payload.fixedDay2) payload.fixedDay2 = "";
      if (payload.fixedDay2 && payload.fixedDay2 === payload.fixedDay) {
        alert("A 2ª folga fixa não pode ser no mesmo dia da folga fixa.");
        return;
      }
      if (payload.secondFixedDay && payload.secondFixedDay === payload.fixedDay) {
        alert("A 2ª folga semanal não pode ser no mesmo dia da folga fixa.");
        return;
      }

      if (catalogCargos().length) {
        // Vínculo pela função do catálogo; salário/CBO nunca vão no payload.
        payload.roleId = roleSelect?.selectedOptions?.[0]?.dataset?.cargoId || "";
      } else {
        delete payload.roleId; // sem catálogo: preserva o vínculo existente
      }
      if (payload.role === NEW_ROLE_VALUE) {
        const newRole = resolveNewRole(roleSelect, newRoleInput?.value);
        if (!newRole) {
          alert("Informe o nome do novo cargo.");
          newRoleInput?.focus();
          return;
        }
        payload.role = newRole;
      }

      if (payload.defaultShift === "__new_shift__") {
        const newShift = (newShiftInput?.value || "").trim();
        if (!newShift) {
          alert("Informe o horário.");
          newShiftInput?.focus();
          return;
        }
        addShiftPreset(newShift);
        payload.defaultShift = newShift;
      }

      if (payload.department === "__new__") {
        const newDept = (newDeptInput?.value || "").trim();
        if (!newDept) {
          alert("Informe o nome do novo setor.");
          newDeptInput?.focus();
          return;
        }
        payload.department = newDept;
      }

      // Fase 2 — empresa definida pela aba ativa; nunca por seletor do pop-up.
      delete payload.employeeCompany;
      const targetCompany = AppData.getActiveCompany();
      const existing = AppData.getCompanyData(targetCompany).employees.find((item) => item.id === payload.id);
      const previousFixedDay = existing?.fixedDay || "";
      const previousFixedDay2 = existing?.fixedDay2 || "";
      payload.source = existing?.source === "imported" ? "imported" : "manual";
      payload.vtDaily = AppData.parseVtDaily(payload.vtDaily);

      // CPF que já tem cadastro (ativo ou inativo): só segue como nova admissão confirmada.
      const cpfMatches = cpfMatchesToConfirm(payload.cpf, payload.id);
      if (cpfMatches.length && !(await askNewAdmission(payload, cpfMatches))) return;

      // Fase 3A — Confirmação obrigatória ao inativar funcionário.
      // Desde 22/08/2026 a confirmação exige a data de desligamento: sem data
      // informada não há inativação (o campo alimenta deactivatedAt, usado pela
      // Escala para saber até que mês o funcionário ainda aparece).
      if (existing && existing.status === "Ativo" && payload.status === "Inativo") {
        const terminationDate = await askTerminationDate(existing, AppData.getActiveCompany());
        if (!terminationDate) {
          return; // Cancelou: nada é salvo, nem as demais edições do formulário
        }
        payload.deactivatedAt = terminationDate;
      }

      try {
        const saved = AppData.upsertEmployee(payload, targetCompany, { newAdmission: cpfMatches.length > 0 });
        applyPendingSuccession();
        // Cadastro vindo de uma admissão concluída (Quadro de Vagas): avisa a origem.
        if (typeof options.onSaved === "function" && saved?.id) {
          try {
            options.onSaved(saved, targetCompany);
          } catch (hookError) {
            console.error("[Cadastro] Falha ao concluir a admissão:", hookError);
          }
        }
        const previousSundays = String(existing?.sundayOffWeeks || "").split(",").map((s) => s.trim()).filter(Boolean).sort().join(",");
        const nextSundays = String(payload.sundayOffWeeks || "").split(",").map((s) => s.trim()).filter(Boolean).sort().join(",");
        const fixedChanged = existing && String(previousFixedDay).trim() !== String(payload.fixedDay || "").trim();
        const alternatingChanged =
          existing && String(existing.doubleSundayOff ?? "false") !== String(payload.doubleSundayOff ?? existing.doubleSundayOff ?? "false");
        const sundaysChanged = existing && (previousSundays !== nextSundays || alternatingChanged);
        const fixed2Changed = existing && String(previousFixedDay2).trim() !== String(payload.fixedDay2 || "").trim();
        if (fixedChanged || sundaysChanged || fixed2Changed) {
          const fromLabel = AppData.formatDateBR(AppData.todayISO());
          const changedLabels = [fixedChanged && "Folga fixa", fixed2Changed && "2ª folga fixa", sundaysChanged && "domingos de folga"].filter(Boolean);
          window.App?.toast?.(
            `${changedLabels.join(", ").replace(/, ([^,]*)$/, " e $1")} atualizado(s): vale(m) a partir de hoje, ${fromLabel}. Nada para trás foi alterado.`,
            "info",
            6000
          );
        }
        closeEmployeePopup();
        window.App.renderCurrent();
      } catch (error) {
        pendingSuccession = null;
        alert(error.message || "Não foi possível salvar o funcionário.");
      }
    });
  }

  /**
   * Pré-preenche o cadastro com a admissão concluída (Quadro de Vagas): nome,
   * função (catálogo), setor e data de admissão = início. O restante (CPF,
   * CTPS, folgas, VT…) o usuário completa; nada é gravado antes de Salvar.
   */
  function applyAdmissionPrefill(overlay, form, prefill) {
    const title = overlay.querySelector("#employeePopupTitle");
    if (title) title.textContent = `Novo cadastro — admissão de ${prefill.name || ""}`.trim();
    const banner = document.createElement("p");
    banner.className = "help-text admission-prefill-banner";
    banner.textContent = "Processo de admissão concluído no Quadro de Vagas. Confira os dados trazidos e complete o cadastro (CPF, CTPS, folgas, horário, VT).";
    form.prepend(banner);
    if (form.elements.name) form.elements.name.value = prefill.name || "";
    if (form.elements.admissionDate && prefill.admissionDate) form.elements.admissionDate.value = prefill.admissionDate;
    if (prefill.notes && form.elements.notes) form.elements.notes.value = prefill.notes;
    const roleSelect = form.querySelector("#roleSelect");
    if (roleSelect && (prefill.roleId || prefill.role)) {
      const option =
        [...roleSelect.options].find((o) => prefill.roleId && o.dataset.cargoId === prefill.roleId) ||
        [...roleSelect.options].find((o) => o.value && AppData.normalizeSearchText(o.value) === AppData.normalizeSearchText(prefill.role));
      if (option) roleSelect.value = option.value;
      syncRoleCatalogInfo(form);
    }
    const deptSelect = form.querySelector("#departmentSelect");
    const newDeptInput = form.querySelector("#newDepartmentInput");
    if (deptSelect && prefill.department) {
      const match = [...deptSelect.options].find(
        (o) => o.value && o.value !== "__new__" && AppData.normalizeSearchText(o.value) === AppData.normalizeSearchText(prefill.department)
      );
      if (match) {
        deptSelect.value = match.value;
      } else {
        deptSelect.value = "__new__";
        if (newDeptInput) { newDeptInput.style.display = ""; newDeptInput.value = prefill.department; }
      }
    }
  }

  /** Abre o cadastro completo a partir de uma admissão concluída. */
  function openEmployeeFromAdmission(prefill, onSaved) {
    const container = document.getElementById("funcionarios");
    openEmployeePopup(container, { prefill, onSaved });
  }

  function openEmployeePopup(pageContainer, options = {}) {
    closeEmployeePopup();
    const allEmployees = getAllEmployeesFlat();
    const isEdit = Boolean(options.employee);
    const overlay = document.createElement("div");
    overlay.id = "employeePopup";
    overlay.className = "popup-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.innerHTML = `
      <div class="popup-card popup-card-employee">
        <div class="popup-header">
          <h3 id="employeePopupTitle">${isEdit ? "Editar funcionário" : "Novo cadastro"}</h3>
          <button class="popup-close" id="employeePopupClose" type="button" aria-label="Fechar">✕</button>
        </div>
        <form id="employeeForm" class="popup-form func-popup-form func-form-horizontal">
          ${renderEmployeeFormHTML(allEmployees)}
        </form>
      </div>
    `;
    document.body.appendChild(overlay);

    const form = overlay.querySelector("#employeeForm");
    bindEmployeeForm(form, pageContainer, options);

    if (isEdit) {
      fillEmployeeForm(form, options.employee, options.company);
    } else {
      resetEmployeeForm(form);
      if (options.prefill) applyAdmissionPrefill(overlay, form, options.prefill);
    }

    overlay.querySelector("#employeePopupClose").addEventListener("click", closeEmployeePopup);
    overlay.querySelector("#employeePopupCancel").addEventListener("click", closeEmployeePopup);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeEmployeePopup();
    });

    form.querySelector("[name='name']")?.focus();
  }

  /** Horário vigente hoje + troca agendada, se houver. */
  function shiftCellHTML(employee) {
    const pending = AppData.getPendingShiftChange(employee);
    const current = esc(AppData.resolveShiftForDate(employee, AppData.todayISO()) || "—");
    return pending
      ? `${current}<small class="func-second-day"> → ${esc(pending.shift || "sem horário")} em ${esc(AppData.formatDateBR(pending.from))}</small>`
      : current;
  }

  function employeeRows(employees) {
    if (!employees.length) {
      return `<tr><td colspan="13">Nenhum funcionário encontrado.</td></tr>`;
    }

    return employees
      .map(
        (employee) => `
      <tr>
        <td>${originBadge(employee)}</td>
        <td>${esc(employee.company)}</td>
        <td>${esc(employee.name)}</td>
        <td>${esc(employee.cpf || "")}</td>
        <td>${esc(employee.ctps || "")}</td>
        <td>${esc(employee.role)}</td>
        <td>${esc(employee.department)}</td>
        <td><span class="pill ${employee.status === "Ativo" ? "success" : "muted"}">${esc(employee.status)}</span></td>
        <td>${esc(AppData.formatDateBR(employee.admissionDate))}</td>
        <td>${esc(employee.fixedDay || "—")}${
          employee.fixedDay2
            ? ` + ${esc(employee.fixedDay2)}`
            : AppData.getSecondFixedDay?.(employee) ? `<small class="func-second-day"> + 2ª: ${esc(shortDay(AppData.getSecondFixedDay(employee)))}</small>` : ""
        }</td>
        <td>${shiftCellHTML(employee)}</td>
        <td>${esc(AppData.formatVtCurrency(employee.vtDaily))}</td>
        <td class="actions">
          <button class="link-button" data-edit="${employee.id}" data-company="${esc(employee.company)}">Editar</button>
          ${
            employee.status === "Ativo"
              ? `<button class="link-button" data-inactivate="${employee.id}" data-company="${esc(employee.company)}">Inativar</button>`
              : `<button class="link-button" data-reactivate="${employee.id}" data-company="${esc(employee.company)}">Reativar</button>`
          }
          ${
            AppData.canDeleteEmployee(employee)
              ? `<button class="link-button danger" data-remove="${employee.id}" data-company="${esc(employee.company)}">Excluir</button>`
              : ""
          }
        </td>
      </tr>
    `
      )
      .join("");
  }

  /**
   * Caixa de diálogo obrigatória ao inativar um funcionário.
   * Resolve com a data de desligamento (ISO) ou com null se o usuário cancelar.
   * Sem data informada não há inativação — é o carimbo que a Escala usa para
   * saber até que mês o funcionário ainda aparece.
   */
  /**
   * Posto com cobertura obrigatória (2026-11-29): ao inativar o titular, o
   * pop-up pergunta quem assume. Retorna o HTML do campo ou "" sem posto.
   */
  function successorFieldHTML(employee, company) {
    const code = AppData.getCurrentCoverageCode ? AppData.getCurrentCoverageCode(employee) : "";
    if (!code || !company) return "";
    const candidates = AppData.sortEmployeesByName(
      (AppData.getCompanyData(company)?.employees || []).filter(
        (item) => item.id !== employee.id && AppData.isEmployeeActive(item)
      )
    );
    const options = candidates
      .map((item) => {
        const other = AppData.getCurrentCoverageCode ? AppData.getCurrentCoverageCode(item) : "";
        const note = other ? ` (hoje no posto ${other} — será trocado)` : "";
        return `<option value="${esc(item.id)}">${esc(item.name)}${esc(note)}</option>`;
      })
      .join("");
    return `
      <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;font-weight:600">
        Quem assume o posto (cobertura ${esc(code)})?
        <select id="terminationSuccessor" class="field-select">
          <option value="">— Ninguém por enquanto (definir depois no cadastro) —</option>
          ${options}
        </select>
        <small class="help-text" style="font-weight:400">A regra de cobertura passa a valer para quem assumir, a partir de hoje. Nada para trás muda.</small>
      </label>`;
  }

  function askTerminationDate(employee, company) {
    return askTermination(employee, company).then((result) => {
      if (!result) return null;
      if (result.successorId && AppData.transferCoveragePost) {
        // A transferência acontece depois da inativação (quem chamou grava o status).
        pendingSuccession = { from: employee.id, to: result.successorId, company };
      }
      return result.date;
    });
  }

  /** Transferência do posto escolhida no pop-up de inativação (aplicada após inativar). */
  let pendingSuccession = null;

  function applyPendingSuccession() {
    const succession = pendingSuccession;
    pendingSuccession = null;
    if (!succession) return;
    try {
      const code = AppData.transferCoveragePost(succession.from, succession.to, succession.company);
      if (code) {
        const successor = AppData.getCompanyData(succession.company).employees.find((item) => item.id === succession.to);
        window.App?.toast?.(`Posto ${code} passou para ${successor?.name || "o novo titular"} a partir de hoje.`, "info", 6000);
      }
    } catch (error) {
      alert(error?.message || "Não foi possível transferir o posto de cobertura.");
    }
  }

  function askTermination(employee, company) {
    const employeeName = employee?.name || "Funcionário";
    const admissionDate = String(employee?.admissionDate || "").trim();
    const successorHTML = successorFieldHTML(employee, company);
    pendingSuccession = null;
    return new Promise((resolve) => {
      document.getElementById("terminationDatePicker")?.remove();

      const picker = document.createElement("div");
      picker.id = "terminationDatePicker";
      picker.className = "co-holiday-picker";
      picker.innerHTML = `
        <p class="co-picker-title">Inativar funcionário</p>
        <p class="co-picker-hint">
          <strong>${esc(employeeName)}</strong> deixa de aparecer nas listas
          e na escala futura. O histórico é preservado.
          ${admissionDate ? `<br>Admissão: ${esc(AppData.formatDateBR(admissionDate))}.` : ""}
        </p>
        <div style="display:flex;flex-direction:column;gap:10px;margin:12px 0">
          <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;font-weight:600">
            Data de desligamento (obrigatória)
            <input id="terminationDateInput" type="date" class="field-select" max="${esc(AppData.todayISO())}"${admissionDate ? ` min="${esc(admissionDate)}"` : ""} required>
          </label>
          ${successorHTML}
          <p id="terminationDateError" class="help-text" style="color:var(--danger,#c0392b);display:none;margin:0"></p>
        </div>
        <div class="co-picker-actions">
          <button id="terminationCancel" class="secondary btn-sm" type="button">Cancelar</button>
          <button id="terminationConfirm" class="primary btn-sm" type="button">Inativar</button>
        </div>
      `;

      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop";
      const wrapper = document.createElement("div");
      wrapper.className = "modal-center";
      wrapper.appendChild(picker);
      backdrop.appendChild(wrapper);
      document.body.appendChild(backdrop);

      let settled = false;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        backdrop.remove();
        resolve(value);
      };

      const input = picker.querySelector("#terminationDateInput");
      const errorEl = picker.querySelector("#terminationDateError");
      const showError = (message) => {
        errorEl.textContent = message;
        errorEl.style.display = "block";
        input.focus();
      };

      picker.querySelector("#terminationCancel").addEventListener("click", () => finish(null));
      picker.querySelector("#terminationConfirm").addEventListener("click", () => {
        const value = String(input.value || "").trim();
        if (!value) {
          showError("Informe a data de desligamento para inativar o funcionário.");
          return;
        }
        if (value > AppData.todayISO()) {
          showError("A data de desligamento não pode ser futura.");
          return;
        }
        if (admissionDate && value < admissionDate) {
          showError(`A data de desligamento não pode ser anterior à admissão (${AppData.formatDateBR(admissionDate)}).`);
          return;
        }
        const successorId = String(picker.querySelector("#terminationSuccessor")?.value || "").trim();
        finish({ date: value, successorId });
      });

      input.focus();

      setTimeout(() => {
        const outsideClick = (event) => {
          if (!wrapper.contains(event.target)) {
            document.removeEventListener("mousedown", outsideClick);
            finish(null);
          }
        };
        document.addEventListener("mousedown", outsideClick);
      }, 0);
    });
  }

  // ── Exportação para Excel (somente leitura) ─────────────────────────────
  // Uma linha por funcionário, uma coluna por campo do cadastro. Exporta a base
  // completa da empresa da aba ativa — ativos e inativos —, sem aplicar os
  // filtros de tela, para que a planilha traga "todos os dados".
  const EXPORT_COLUMNS = [
    { header: "Empresa", width: 14 },
    { header: "Razão social", width: 30 },
    { header: "CNPJ", width: 20 },
    { header: "ID interno", width: 22 },
    { header: "Nome", width: 34 },
    { header: "CPF", width: 16 },
    { header: "CTPS", width: 16 },
    { header: "Cargo", width: 22 },
    { header: "Setor", width: 18 },
    { header: "Status", width: 10 },
    { header: "Admissão", width: 12 },
    { header: "Desligamento", width: 13 },
    { header: "Folga fixa (vigente)", width: 18 },
    { header: "Nova folga fixa", width: 16 },
    { header: "Nova folga a partir de", width: 20 },
    { header: "Horário", width: 18 },
    { header: "Domingos de folga", width: 18 },
    { header: "Domingos alternados", width: 15 },
    { header: "VT diário", width: 12 },
    { header: "Origem", width: 11 },
    { header: "Observações", width: 40 },
    { header: "Cadastrado em", width: 17 },
    { header: "Atualizado em", width: 17 },
    { header: "2ª folga (5x2)", width: 16 },
    { header: "CBO", width: 10 },
    { header: "Salário (Cargos e Salários)", width: 16 },
    { header: "Insalubridade (%)", width: 16 },
    { header: "Base insalubridade", width: 16 },
    { header: "Valor insalubridade", width: 16 },
    { header: "Gratificação", width: 14 },
    { header: "2ª folga fixa", width: 15 },
    { header: "Cobertura obrigatória (código)", width: 18 }
  ];

  /** CBO e salário vêm SEMPRE da função em Cargos e Salários. */
  function exportCargo(employee, company) {
    try {
      return window.RhCatalog?.resolveEmployeeCargo(employee, company) || null;
    } catch (_) {
      return null;
    }
  }

  function exportSundayWeeks(value) {
    const weeks = String(value || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return weeks.map((n) => `${n}º`).join(", ");
  }

  function exportVtValue(value) {
    if (value === "" || value === null || value === undefined) return null;
    const number = typeof value === "number" ? value : AppData.parseVtDaily(value);
    return Number.isFinite(number) ? { type: "currency", value: number } : { type: "text", value };
  }

  function buildEmployeeExportSheet(company) {
    const info = AppData.getCompanyData(company)?.companyInfo || {};
    const employees = AppData.sortEmployeesByName(
      (AppData.getCompanyData(company)?.employees || []).filter((employee) => employee?.id)
    );
    const today = AppData.todayISO();

    const rows = employees.map((employee) => {
      const vigente =
        typeof AppData.resolveFixedDayForDate === "function"
          ? AppData.resolveFixedDayForDate(employee, today)
          : employee.fixedDay || "";
      const pending = AppData.getFixedDayChangeInfo?.(employee) || null;
      const inactive = !AppData.isEmployeeActive(employee);
      // 2ª folga fixa vigente hoje (2 folgas fixas por semana): com ela, a 2ª
      // folga da 5x2 não se aplica — a planilha não mostra o dia da 5x2 gravado.
      const fixedDay2 =
        typeof AppData.resolveFixedDay2ForDate === "function"
          ? AppData.resolveFixedDay2ForDate(employee, today)
          : String(employee.fixedDay2 || "").trim();
      return [
        company,
        info.legalName || company,
        { type: "text", value: info.cnpj || "" },
        { type: "text", value: employee.id },
        employee.name || "",
        { type: "text", value: employee.cpf || "" },
        { type: "text", value: employee.ctps || "" },
        employee.role || "",
        employee.department || "",
        employee.status || "",
        { type: "date", value: employee.admissionDate || "" },
        inactive ? { type: "date", value: employee.deactivatedAt || "" } : null,
        vigente || "",
        pending ? pending.nextDay || "Sem folga" : "",
        pending ? { type: "date", value: pending.effectiveFrom } : null,
        AppData.resolveShiftForDate(employee, today),
        exportSundayWeeks(employee.sundayOffWeeks),
        employee.doubleSundayOff === true || employee.doubleSundayOff === "true",
        exportVtValue(employee.vtDaily),
        employee.source === "imported" ? "Importado" : "Manual",
        employee.notes || "",
        { type: "datetime", value: employee.createdAt },
        { type: "datetime", value: employee.updatedAt },
        fixedDay2 ? "Não se aplica (2 folgas fixas)" : AppData.getSecondFixedDay?.(employee) || "",
        exportCargo(employee, company)?.cbo ? { type: "text", value: exportCargo(employee, company).cbo } : null,
        exportCargo(employee, company)?.salary != null
          ? { type: "currency", value: exportCargo(employee, company).salary }
          : null,
        exportCargo(employee, company)?.insalubridade != null
          ? window.RhCatalog.insalubridadeLabel(exportCargo(employee, company).insalubridade)
          : "",
        exportCargo(employee, company)?.insalubridadeBase != null
          ? { type: "currency", value: exportCargo(employee, company).insalubridadeBase }
          : null,
        exportCargo(employee, company) && window.RhCatalog.insalubridadeValor(exportCargo(employee, company)) != null
          ? { type: "currency", value: window.RhCatalog.insalubridadeValor(exportCargo(employee, company)) }
          : null,
        exportCargo(employee, company)?.gratificacao != null
          ? { type: "currency", value: exportCargo(employee, company).gratificacao }
          : null,
        fixedDay2 || "",
        AppData.getCurrentCoverageCode?.(employee) || ""
      ];
    });

    return { name: `Funcionários ${company}`, columns: EXPORT_COLUMNS, rows };
  }

  // ── Sugestão da 2ª folga (escala 5x2) ──────────────────────────────────
  // Abre uma tabela com a sugestão por setor (js/scale-5x2.js). Nada é gravado
  // até "Aplicar ao cadastro". A 2ª folga e os domingos adicionais valem só a
  // partir da próxima segunda-feira (nunca alteram semanas passadas).
  function openSecondFolgaSuggestion() {
    if (!window.Scale5x2?.suggestSecondFolgas) {
      alert("Regra 5x2 indisponível. Atualize a página (Ctrl+F5).");
      return;
    }
    document.getElementById("secondFolgaPopup")?.remove();
    const company = AppData.getPrimaryPageCompany("funcionarios");
    const start = AppData.nextSecondFolgaStart ? AppData.nextSecondFolgaStart() : "2026-12-21";
    const employees = AppData.sortEmployeesByName(
      (AppData.getCompanyData(company)?.employees || []).filter((employee) => AppData.isEmployeeActive(employee))
    );
    if (!employees.length) {
      alert(`Nenhum funcionário ativo em ${company}.`);
      return;
    }
    const doubles = new Map(
      employees.map((employee) => [employee.id, employee.doubleSundayOff === true || employee.doubleSundayOff === "true"])
    );
    const overrides = new Map();
    let current = null;

    const baseSundays = (employee) =>
      String(employee.sundayOffWeeks || "").split(",").map((n) => n.trim()).filter(Boolean);
    const currentExtra = (employee) => (AppData.getSecondExtraSundays ? AppData.getSecondExtraSundays(employee) : []);
    // Quem tem 2ª folga fixa no cadastro fica fora da 5x2: entra só como carga
    // do setor (2ª folga travada) e nunca é gravado pela sugestão.
    const fixed2 = (employee) => (AppData.resolveFixedDay2ForDate ? AppData.resolveFixedDay2ForDate(employee, start) : "");

    function compute() {
      current = window.Scale5x2.suggestSecondFolgas({
        start,
        employees: employees.map((employee) => ({
          id: employee.id,
          name: employee.name,
          sector: employee.department,
          fixedDay: AppData.resolveFixedDayForDate(employee, start),
          sundayWeeks: [...new Set([...baseSundays(employee), ...currentExtra(employee)])],
          double: doubles.get(employee.id),
          lockedSecond: fixed2(employee) || overrides.get(employee.id) || ""
        }))
      });
      return current;
    }

    function rowsHTML(result) {
      const byId = new Map(result.rows.map((row) => [row.id, row]));
      return employees
        .slice()
        .sort((a, b) => String(a.department).localeCompare(String(b.department), "pt-BR") || a.name.localeCompare(b.name, "pt-BR"))
        .map((employee) => {
          const row = byId.get(employee.id);
          const fixed = AppData.resolveFixedDayForDate(employee, start) || "—";
          const base = baseSundays(employee);
          const extra = row.sundayWeeks.filter((n) => !base.includes(n));
          const notes = [];
          if (fixed2(employee)) {
            return `
            <tr data-sf-row="${esc(employee.id)}">
              <td>${esc(employee.name)}</td>
              <td>${esc(employee.department || "—")}</td>
              <td>${esc(shortDay(fixed))}</td>
              <td class="sf-center">—</td>
              <td>${fixed2(employee) === "Domingo" ? `<strong class="sf-add">todos</strong>` : esc(base.length ? base.map((n) => `${n}º`).join(", ") : "—")}</td>
              <td>${esc(fixed2(employee))}</td>
              <td><span class="sf-info">2 folgas fixas no cadastro (fora da 5x2)</span></td>
            </tr>`;
          }
          if (row.overLimit) notes.push(`<span class="sf-warn">acima de 2 no setor</span>`);
          if (["Sexta-feira", "Sábado"].includes(row.secondDay)) notes.push(`<span class="sf-info">sexta/sábado</span>`);
          if (row.secondDay === "Domingo" && fixed === "Sábado") notes.push(`<span class="sf-info">fim de semana (sáb + dom)</span>`);
          else if (row.secondDay === "Domingo") notes.push(`<span class="sf-info">todos os domingos</span>`);
          if (row.sundayAdded.length && !doubles.get(employee.id)) notes.push(`<span class="sf-info">domingo incluído (Lei 10.101)</span>`);
          if (row.sundayAdded.length && doubles.get(employee.id)) notes.push(`<span class="sf-info">2º domingo quinzenal (CLT 386)</span>`);
          return `
            <tr data-sf-row="${esc(employee.id)}">
              <td>${esc(employee.name)}</td>
              <td>${esc(employee.department || "—")}</td>
              <td>${esc(shortDay(fixed))}</td>
              <td class="sf-center"><input type="checkbox" data-sf-double="${esc(employee.id)}" ${doubles.get(employee.id) ? "checked" : ""} aria-label="Domingos alternados — ${esc(employee.name)}"></td>
              <td>${
                row.secondDay === "Domingo"
                  ? `<strong class="sf-add">todos</strong>`
                  : `${base.length ? base.map((n) => `${n}º`).join(", ") : "—"}${extra.length ? ` <strong class="sf-add">+ ${extra.map((n) => `${n}º`).join(", ")}</strong>` : ""}`
              }</td>
              <td><select data-sf-second="${esc(employee.id)}" class="field-select">${secondDayOptions(row.secondDay)}</select></td>
              <td>${notes.join(" ") || "ok"}</td>
            </tr>`;
        })
        .join("");
    }

    function summaryHTML(result) {
      return Object.entries(result.sectors)
        .sort(([a], [b]) => a.localeCompare(b, "pt-BR"))
        .map(
          ([sector, info]) =>
            `<li><strong>${esc(sector)}</strong>: máx. ${info.maxPerDay} de folga no mesmo dia; ${String(info.friSatPerWeek).replace(".", ",")} folga(s) em sexta/sábado por semana${
              info.overLimitDays.length ? ` — <span class="sf-warn">acima de 2 em: ${esc(info.overLimitDays.join(", "))}</span>` : ""
            }</li>`
        )
        .join("");
    }

    const overlay = document.createElement("div");
    overlay.className = "popup-overlay";
    overlay.id = "secondFolgaPopup";
    overlay.innerHTML = `
      <div class="popup-card second-folga-popup" role="dialog" aria-labelledby="sfTitle">
        <div class="popup-header">
          <h3 id="sfTitle">Sugerir 2ª folga semanal (5x2) — ${esc(company)}</h3>
          <button class="popup-close" type="button" data-sf-close>✕</button>
        </div>
        <p class="help-text compact-help">
          Regras: no máximo 2 do mesmo setor de folga no dia; sexta e sábado só quando não houver outro jeito;
          na semana (domingo a sábado) com domingo de folga, a <strong>primeira folga depois do domingo</strong> (fixa ou 2ª) não é lançada, exceto com Domingos alternados — 2ª folga no <strong>domingo</strong> vale todos os
          domingos (com folga fixa no sábado, forma o fim de semana). Domingos alternados = 2 domingos quinzenais
          (1º+3º ou 2º+4º, CLT art. 386); em mês com 5 domingos, 1º, 3º e 5º. Quem não tem domingo de folga recebe 1 (Lei 10.101/2000, art. 6º).
          Tudo vale a partir de <strong>${esc(AppData.formatDateBR(start))}</strong> — semanas passadas não mudam.
          Marque os domingos alternados e ajuste a 2ª folga se quiser; a sugestão se recalcula.
        </p>
        <div class="table-wrap table-compact sf-table-wrap">
          <table>
            <thead><tr><th>Funcionário</th><th>Setor</th><th>Folga fixa</th><th>Domingos alternados</th><th>Domingos de folga</th><th>2ª folga</th><th>Situação</th></tr></thead>
            <tbody data-sf-body></tbody>
          </table>
        </div>
        <ul class="sf-summary" data-sf-summary></ul>
        <div class="popup-actions">
          <button class="secondary btn-sm" type="button" data-sf-close>Cancelar</button>
          <button class="primary btn-sm" type="button" data-sf-apply>Aplicar ao cadastro</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    function refresh() {
      const result = compute();
      overlay.querySelector("[data-sf-body]").innerHTML = rowsHTML(result);
      overlay.querySelector("[data-sf-summary]").innerHTML = summaryHTML(result);
    }

    overlay.addEventListener("change", (event) => {
      const target = event.target;
      if (target.matches("[data-sf-double]")) {
        doubles.set(target.dataset.sfDouble, target.checked);
        refresh();
      } else if (target.matches("[data-sf-second]")) {
        const employee = employees.find((item) => item.id === target.dataset.sfSecond);
        const fixed = employee ? AppData.resolveFixedDayForDate(employee, start) : "";
        if (target.value && target.value === fixed) {
          alert("A 2ª folga não pode ser no mesmo dia da folga fixa.");
          refresh();
          return;
        }
        if (target.value) overrides.set(target.dataset.sfSecond, target.value);
        else overrides.delete(target.dataset.sfSecond);
        refresh();
      }
    });
    overlay.querySelectorAll("[data-sf-close]").forEach((button) => button.addEventListener("click", () => overlay.remove()));

    overlay.querySelector("[data-sf-apply]").addEventListener("click", () => {
      const byId = new Map(current.rows.map((row) => [row.id, row]));
      const changes = employees
        .map((employee) => {
          const row = byId.get(employee.id);
          if (fixed2(employee)) return null; // 2 folgas fixas: a sugestão não grava nada
          const base = baseSundays(employee);
          const extra = row.sundayWeeks.filter((n) => !base.includes(n));
          const double = doubles.get(employee.id);
          const sameSecond = (AppData.getSecondFixedDay(employee) || "") === (row.secondDay || "");
          const sameExtra = currentExtra(employee).join(",") === extra.join(",");
          const sameDouble = (employee.doubleSundayOff === true || employee.doubleSundayOff === "true") === double;
          if (sameSecond && sameExtra && sameDouble) return null;
          return { employee, secondFixedDay: row.secondDay || "", secondExtraSundays: extra.join(","), double };
        })
        .filter(Boolean);
      if (!changes.length) {
        alert("Nada a aplicar: o cadastro já está igual à sugestão.");
        return;
      }
      if (
        !confirm(
          `Gravar a 2ª folga semanal de ${changes.length} funcionário(s) de ${company}, a partir de ${AppData.formatDateBR(start)}?\n\n` +
            "Semanas passadas não mudam. Depois, confira a escala de dezembro e clique em Salvar escala."
        )
      ) {
        return;
      }
      changes.forEach((change) => {
        AppData.upsertEmployee(
          {
            ...change.employee,
            secondFixedDay: change.secondFixedDay,
            secondExtraSundays: change.secondExtraSundays,
            doubleSundayOff: change.double ? "true" : "false"
          },
          company,
          { save: false }
        );
      });
      AppData.saveState();
      overlay.remove();
      window.App?.toast?.(`2ª folga gravada para ${changes.length} funcionário(s).`, "success");
      window.App?.renderCurrent?.();
    });

    refresh();
  }

  /**
   * Alterar horários em lote (2026-12-28): uma linha por horário em uso na
   * empresa da aba, com quem o cumpre. Vale da data escolhida em diante.
   */
  function openShiftBulkEditor() {
    document.getElementById("shiftBulkPopup")?.remove();
    const company = AppData.getPrimaryPageCompany("funcionarios");
    const employees = AppData.sortEmployeesByName(
      (AppData.getCompanyData(company)?.employees || []).filter((employee) => AppData.isEmployeeActive(employee))
    );
    const today = AppData.todayISO();
    let start = today;
    const typed = new Map(); // horário atual → novo horário digitado
    const excluded = new Set(); // funcionários desmarcados

    const groups = () => {
      const map = new Map();
      employees.forEach((employee) => {
        const shift = AppData.resolveShiftForDate(employee, start);
        if (!shift) return;
        if (!map.has(shift)) map.set(shift, []);
        map.get(shift).push(employee);
      });
      return sortShiftPresets([...map.keys()]).map((shift) => ({ shift, people: map.get(shift) }));
    };
    const laterChange = (employee) => {
      const pending = AppData.getPendingShiftChange(employee);
      return pending && pending.from >= start ? pending : null;
    };

    const overlay = document.createElement("div");
    overlay.className = "popup-overlay";
    overlay.id = "shiftBulkPopup";
    overlay.innerHTML = `
      <div class="popup-card second-folga-popup" role="dialog" aria-modal="true" aria-labelledby="shiftBulkTitle">
        <div class="popup-header">
          <h3 id="shiftBulkTitle">Alterar horários — ${esc(company)}</h3>
          <button class="popup-close" type="button" data-sh-close aria-label="Fechar">✕</button>
        </div>
        <p class="help-text compact-help">
          Os novos horários valem <strong>a partir da data escolhida</strong>. Os dias e as escalas anteriores continuam
          com o horário antigo. Desmarque quem não deve mudar.
        </p>
        <div class="shift-bulk-bar">
          <label>Vale a partir de <input type="date" data-sh-from min="${esc(today)}" value="${esc(today)}" required></label>
          <button class="secondary btn-sm" type="button" data-sh-add="-1">Todos −1 hora</button>
          <button class="secondary btn-sm" type="button" data-sh-add="1">Todos +1 hora</button>
          <button class="secondary btn-sm" type="button" data-sh-reset>Desfazer</button>
        </div>
        <div class="table-wrap table-compact sf-table-wrap">
          <table>
            <thead><tr><th>Horário atual</th><th>Novo horário</th><th>Funcionários</th></tr></thead>
            <tbody data-sh-body></tbody>
          </table>
        </div>
        <div class="popup-actions">
          <button class="secondary btn-sm" type="button" data-sh-close>Cancelar</button>
          <button class="primary btn-sm" type="button" data-sh-apply>Aplicar novos horários</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    function refresh() {
      overlay.querySelector("[data-sh-body]").innerHTML =
        groups()
          .map(
            ({ shift, people }) => `
            <tr>
              <td><strong>${esc(shift)}</strong></td>
              <td><input class="field-select" data-sh-new="${esc(shift)}" value="${esc(typed.get(shift) ?? shift)}" aria-label="Novo horário para ${esc(shift)}" autocomplete="off"></td>
              <td>${people
                .map((employee) => {
                  const later = laterChange(employee);
                  return `<label class="shift-bulk-person"><input type="checkbox" data-sh-person="${esc(employee.id)}" ${excluded.has(employee.id) ? "" : "checked"}> ${esc(employee.name)}${
                    later ? ` <span class="sf-warn">já tem troca agendada para ${esc(AppData.formatDateBR(later.from))} (será substituída)</span>` : ""
                  }</label>`;
                })
                .join("")}</td>
            </tr>`
          )
          .join("") || `<tr><td colspan="3">Nenhum funcionário ativo com horário cadastrado.</td></tr>`;
    }

    overlay.addEventListener("input", (event) => {
      if (event.target.matches("[data-sh-new]")) typed.set(event.target.dataset.shNew, event.target.value);
    });
    overlay.addEventListener("change", (event) => {
      const target = event.target;
      if (target.matches("[data-sh-person]")) {
        if (target.checked) excluded.delete(target.dataset.shPerson);
        else excluded.add(target.dataset.shPerson);
      } else if (target.matches("[data-sh-from]")) {
        start = target.value;
        if (start >= today) refresh();
      }
    });
    overlay.querySelectorAll("[data-sh-close]").forEach((button) => button.addEventListener("click", () => overlay.remove()));
    overlay.querySelectorAll("[data-sh-add]").forEach((button) =>
      button.addEventListener("click", () => {
        groups().forEach(({ shift }) => typed.set(shift, addHoursToShift(typed.get(shift) ?? shift, Number(button.dataset.shAdd))));
        refresh();
      })
    );
    overlay.querySelector("[data-sh-reset]").addEventListener("click", () => {
      typed.clear();
      refresh();
    });

    overlay.querySelector("[data-sh-apply]").addEventListener("click", () => {
      if (!start || start < today) {
        alert("Escolha a data de hoje ou uma data futura: horários passados não são alterados.");
        return;
      }
      const rows = groups()
        .map(({ shift, people }) => ({
          shift,
          next: (typed.get(shift) ?? shift).trim(),
          people: people.filter((employee) => !excluded.has(employee.id))
        }))
        .filter((row) => row.next !== row.shift && row.people.length);
      if (rows.some((row) => !row.next)) {
        alert("Há um novo horário em branco. Preencha ou clique em Desfazer.");
        return;
      }
      if (!rows.length) {
        alert("Nenhum horário foi alterado.");
        return;
      }
      const changes = rows.flatMap((row) => row.people.map((employee) => ({ employeeId: employee.id, shift: row.next })));
      if (
        !confirm(
          `Alterar o horário de ${changes.length} funcionário(s) de ${company} a partir de ${AppData.formatDateBR(start)}?\n\n` +
            rows.map((row) => `${row.shift} → ${row.next} (${row.people.length})`).join("\n") +
            "\n\nNada antes dessa data é alterado."
        )
      ) {
        return;
      }
      try {
        const changed = AppData.applyShiftChanges(company, changes, start);
        rows.forEach((row) => addShiftPreset(row.next));
        overlay.remove();
        window.App?.toast?.(`Horário alterado para ${changed} funcionário(s) a partir de ${AppData.formatDateBR(start)}.`, "success", 6000);
        window.App?.renderCurrent?.();
      } catch (error) {
        alert(error?.message || "Não foi possível alterar os horários.");
      }
    });

    refresh();
  }

  function exportEmployeesToExcel() {
    if (!window.XlsxExport) {
      alert("Exportação para Excel indisponível. Atualize a página (Ctrl+F5).");
      return;
    }
    const company = AppData.getActiveCompany();
    const sheet = buildEmployeeExportSheet(company);
    if (!sheet.rows.length) {
      alert(`Nenhum funcionário cadastrado em ${company}.`);
      return;
    }
    const slug = AppData.normalizeSearchText
      ? AppData.normalizeSearchText(company).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
      : "empresa";
    try {
      window.XlsxExport.download(`funcionarios-${slug || "empresa"}-${AppData.todayISO()}.xlsx`, sheet);
      window.App?.toast?.(`${sheet.rows.length} funcionário(s) exportado(s) para Excel.`, "success");
    } catch (error) {
      console.error("[Cadastro] Falha ao exportar Excel:", error);
      alert("Não foi possível gerar a planilha Excel.");
    }
  }

  function renderInactiveToggle(allEmployees) {
    const inactives = window.InactiveEmployeesUI?.listInactive(allEmployees) || [];
    const visibleCount = inactives.filter((employee) => listFilters.visibleInactiveIds.has(employee.id)).length;
    return (
      window.InactiveEmployeesUI?.toggleButtonHTML({
        id: "btnShowInactiveEmployees",
        total: inactives.length,
        visibleCount
      }) || ""
    );
  }

  function openInactiveEmployeesPicker(container) {
    const allEmployees = applyPageCompanyToEmployeeList(getAllEmployeesFlat());
    window.InactiveEmployeesUI?.openPicker({
      employees: allEmployees,
      visibleIds: listFilters.visibleInactiveIds,
      contextLabel: `Cadastro · ${AppData.getActiveCompany()}`,
      onApply: (chosen) => {
        listFilters.visibleInactiveIds = chosen;
        window.App.renderCurrent();
      }
    });
  }

  function updateEmployeeList(container) {
    const allEmployees = applyPageCompanyToEmployeeList(getAllEmployeesFlat());
    const filtered = filterEmployees(allEmployees);
    const tbody = container.querySelector("#employeeListBody");
    const countEl = container.querySelector("#employeeListCount");
    if (tbody) tbody.innerHTML = employeeRows(filtered);
    bindCadastroTableXScroll(container);
    if (countEl) {
      countEl.textContent = `${filtered.length} funcionário(s)`;
    }
  }

  // ── Modal de auditoria ────────────────────────────────────────────────
  const AUDIT_ACTION_META = {
    cadastro: { label: "Cadastrou", cls: "success" },
    inativacao: { label: "Inativou", cls: "muted" },
    reativacao: { label: "Reativou", cls: "success" },
    exclusao: { label: "Excluiu", cls: "danger" }
  };

  function formatAuditTimestamp(ms) {
    if (!ms) return "—";
    try {
      return new Date(ms).toLocaleString("pt-BR", {
        day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
      });
    } catch {
      return "—";
    }
  }

  function auditRows(entries) {
    if (!entries.length) return `<tr><td colspan="4">Nenhum registro de auditoria.</td></tr>`;
    return entries
      .map((entry) => {
        const meta = AUDIT_ACTION_META[entry.action] || { label: entry.action, cls: "muted" };
        return `<tr>
          <td>${esc(formatAuditTimestamp(entry.at))}</td>
          <td><span class="pill ${meta.cls}">${esc(meta.label)}</span></td>
          <td>${esc(entry.employeeName || "—")}</td>
          <td>${esc(entry.user || "—")}</td>
        </tr>`;
      })
      .join("");
  }

  function closeAuditPopup() {
    document.getElementById("auditPopup")?.remove();
  }

  function openAuditPopup() {
    closeAuditPopup();
    const company = AppData.getActiveCompany();
    const entries = AppData.getAuditLog({ company });
    const overlay = document.createElement("div");
    overlay.id = "auditPopup";
    overlay.className = "popup-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.innerHTML = `
      <div class="popup-card popup-card-employee">
        <div class="popup-header">
          <h3>Auditoria — ${esc(company)}</h3>
          <button class="popup-close" id="auditPopupClose" type="button" aria-label="Fechar">✕</button>
        </div>
        <div class="popup-form">
          <p class="footer-hint">Quem cadastrou, inativou, reativou ou excluiu funcionários (${entries.length} evento(s)). Mais recentes primeiro.</p>
          ${tableXScrollWrap(`
            <table class="table-premium">
              <thead><tr><th>Quando</th><th>Ação</th><th>Funcionário</th><th>Usuário</th></tr></thead>
              <tbody>${auditRows(entries)}</tbody>
            </table>
          `)}
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector("#auditPopupClose").addEventListener("click", closeAuditPopup);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) closeAuditPopup();
    });
  }

  async function getImportPayload(container) {
    const fileInput = container.querySelector("#importEmployeeFile");
    const textarea = container.querySelector("#importText");
    const file = fileInput?.files?.[0];

    if (file) {
      return ImportUtils.readFileAsText(file);
    }

    return textarea?.value || "";
  }

  function runEmployeeImport(container) {
    return getImportPayload(container)
      .then((text) => {
        const rows = ImportUtils.parseImportText(text);
        if (!rows.length) {
          alert("Nenhum registro encontrado no arquivo ou texto informado.");
          return;
        }

        const result = AppData.importEmployeesBatch(rows, {
          fallbackCompany: AppData.getPrimaryPageCompany("funcionarios"),
          mapRow: ImportUtils.mapEmployeeRow
        });

        const fileInput = container.querySelector("#importEmployeeFile");
        const textarea = container.querySelector("#importText");
        if (fileInput) fileInput.value = "";
        if (textarea) textarea.value = "";

        alert(ImportUtils.formatImportSummary(result));
        window.App.renderCurrent();
      })
      .catch(() => {
        alert("Não foi possível importar os dados. Verifique o formato JSON ou CSV.");
      });
  }

  function bindListFilters(container) {
    let searchTimer;

    const applyList = () => updateEmployeeList(container);

    container.querySelector("#employeeListSearch")?.addEventListener("input", (event) => {
      listFilters.search = event.target.value;
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(applyList, 120);
    });

    container.querySelector("#employeeFilterCompany")?.addEventListener("change", (event) => {
      listFilters.company = event.target.value;
      applyList();
    });

    container.querySelector("#employeeFilterDepartment")?.addEventListener("change", (event) => {
      listFilters.department = event.target.value;
      applyList();
    });

    container.querySelector("#employeeFilterRole")?.addEventListener("change", (event) => {
      listFilters.role = event.target.value;
      applyList();
    });

    container.querySelector("#employeeFilterStatus")?.addEventListener("change", (event) => {
      listFilters.status = event.target.value;
      applyList();
    });

    container.querySelector("#employeeFilterSource")?.addEventListener("change", (event) => {
      listFilters.source = event.target.value;
      applyList();
    });

    container.querySelector("#clearEmployeeFilters")?.addEventListener("click", () => {
      listFilters.search = "";
      listFilters.company = "todos";
      listFilters.department = "todos";
      listFilters.role = "todos";
      listFilters.status = "todos";
      listFilters.source = "todos";
      listFilters.visibleInactiveIds = new Set();
      window.App.renderCurrent();
    });
  }

  function bindEvents(container) {
    container.querySelector("#btnNewCompany")?.addEventListener("click", () => {
      openCompanyPopup();
    });

    container.querySelector("#btnNewEmployee")?.addEventListener("click", () => {
      openEmployeePopup(container);
    });

    container.querySelector("#btnExportEmployeesExcel")?.addEventListener("click", () => {
      exportEmployeesToExcel();
    });

    container.querySelector("#btnSuggestSecondFolga")?.addEventListener("click", () => {
      openSecondFolgaSuggestion();
    });

    container.querySelector("#btnEditShifts")?.addEventListener("click", () => {
      openShiftBulkEditor();
    });

    container.querySelector("#btnShowInactiveEmployees")?.addEventListener("click", () => {
      openInactiveEmployeesPicker(container);
    });

    container.querySelector("#btnOpenEmployeeArchive")?.addEventListener("click", () => {
      window.LixeiraUI?.open({
        company: AppData.getPrimaryPageCompany("funcionarios"),
        kinds: ["funcionario"],
        onRestored: () => window.App.renderCurrent()
      });
    });

    container.querySelector("#btnOpenAudit")?.addEventListener("click", () => {
      openAuditPopup();
    });

    if (!container.dataset.companyActionsBound) {
      container.dataset.companyActionsBound = "1";
      container.addEventListener("click", (event) => {
        const editCompany = event.target.closest("[data-edit-company]");
        if (editCompany) {
          event.preventDefault();
          openCompanyPopup({ companyKey: editCompany.dataset.editCompany });
        }
      });
    }

    if (!container.dataset.employeeActionsBound) {
      container.dataset.employeeActionsBound = "1";
      container.addEventListener("click", (event) => {
        const editBtn = event.target.closest("[data-edit]");
        if (editBtn) {
          event.preventDefault();
          const company = editBtn.dataset.company;
          const employee = AppData.getCompanyData(company).employees.find((item) => item.id === editBtn.dataset.edit);
          if (employee) openEmployeePopup(container, { employee, company });
          return;
        }

        const inactivateBtn = event.target.closest("[data-inactivate]");
        if (inactivateBtn) {
          event.preventDefault();
          const employeeId = inactivateBtn.dataset.inactivate;
          const company = inactivateBtn.dataset.company;
          const employee = AppData.getCompanyData(company).employees.find((item) => item.id === employeeId);
          if (!employee) {
            alert("Funcionário não encontrado.");
            return;
          }
          askTerminationDate(employee, company).then((terminationDate) => {
            if (!terminationDate) return; // cancelou: nada é alterado
            try {
              AppData.setEmployeeStatus(employeeId, "Inativo", company, { terminationDate });
            } catch (error) {
              pendingSuccession = null;
              alert(error?.message || "Não foi possível inativar o funcionário.");
              return;
            }
            applyPendingSuccession();
            window.App?.toast?.(
              `${employee.name} inativado. Desligamento em ${AppData.formatDateBR(terminationDate)}.`,
              "success"
            );
            window.App.renderCurrent();
          });
          return;
        }

        const reactivateBtn = event.target.closest("[data-reactivate]");
        if (reactivateBtn) {
          event.preventDefault();
          if (!confirm("Reativar este funcionário?")) return;
          try {
            AppData.setEmployeeStatus(reactivateBtn.dataset.reactivate, "Ativo", reactivateBtn.dataset.company);
          } catch (error) {
            alert(error?.message || "Não foi possível reativar o funcionário.");
            return;
          }
          window.App.renderCurrent();
          return;
        }

        const removeBtn = event.target.closest("[data-remove]");
        if (removeBtn) {
          event.preventDefault();
          if (!confirm("Excluir este funcionário e seus vínculos de escala, férias e feriados?")) return;
          const company = removeBtn.dataset.company;
          try {
            AppData.removeEmployee(removeBtn.dataset.remove, company);
          } catch (error) {
            alert(error?.message || "Não foi possível excluir o funcionário.");
            return;
          }
          closeEmployeePopup();
          window.App.renderCurrent();
        }
      });
    }

    ImportUtils.bindImportModal(container, "employeeImportModal", {
      buttonId: "importLovable",
      run: () => runEmployeeImport(container)
    });

    container.querySelector("#downloadEmployeeTemplate")?.addEventListener("click", () => {
      ImportUtils.downloadCSV(
        "modelo-funcionarios.csv",
        ["nome", "cpf", "ctps", "cargo", "setor", "status", "admissao", "folgaFixa", "vt", "empresa", "turnoPadrao"],
        ["", "", "", "Recepcionista", "Recepção", "Ativo", "2024-01-15", "", "17,30", AppData.getPrimaryPageCompany("funcionarios"), ""]
      );
    });

    container.querySelector("#downloadHolidayTemplate")?.addEventListener("click", () => {
      ImportUtils.downloadCSV(
        "modelo-feriados.csv",
        ["empresa", "funcionario", "nomeFeriado", "dataTrabalhada", "prazoCompensacao", "dataCompensacao", "status", "observacoes"],
        [AppData.getPrimaryPageCompany("funcionarios"), "", "Natal", "2025-12-25", "", "", "Pendente", ""]
      );
    });

    container.querySelector("#exportCurrentJson")?.addEventListener("click", () => {
      ImportUtils.downloadJSON("chez-pitu-dados.json", JSON.parse(AppData.exportCurrentDataJSON()));
    });

    bindListFilters(container);
  }

  function render(container) {
    if (!container) return;
    let allEmployees = [];
    let filteredEmployees = [];
    let companyCount = 0;
    try {
      allEmployees = applyPageCompanyToEmployeeList(getAllEmployeesFlat());
      filteredEmployees = filterEmployees(allEmployees);
      const pageCo = AppData.getPageCompany("funcionarios");
      companyCount = AppData.isPageCompanyAll(pageCo)
        ? allEmployees.length
        : allEmployees.filter((item) => item.company === pageCo).length;
    } catch (error) {
      console.error("[Cadastro] Falha ao carregar funcionários:", error);
      container.innerHTML = `
        <div class="card" style="padding:20px">
          <h2>Cadastro</h2>
          <p class="help-text">Não foi possível carregar os dados. Atualize a página (Ctrl+F5). Se persistir, verifique o console do navegador.</p>
          <p class="help-text"><small>${esc(error.message || error)}</small></p>
        </div>`;
      return;
    }
    const importExtra = `
      <button id="downloadEmployeeTemplate" class="secondary" type="button">Modelo CSV</button>
      <button id="downloadHolidayTemplate" class="secondary" type="button">Modelo Feriados</button>
      <button id="exportCurrentJson" class="secondary" type="button">Exportar JSON</button>
    `;

    container.innerHTML = `
      <div class="func-page">
        <header class="func-page-intro">
          <div class="func-page-intro-head">
            <h2 class="func-module-title">Cadastro</h2>
            <p class="func-module-subtitle">Empresas do grupo e colaboradores</p>
          </div>
          <div class="func-stats-row stat-row">${renderEmployeeStats()}</div>
        </header>

        <article class="card func-companies-card">
          <div class="card-header card-header-compact func-table-card-header">
            <div>
              <p class="eyebrow">Empresa pagadora</p>
              <h2>Dados da empresa</h2>
            </div>
          </div>
          ${tableXScrollWrap(`
            <table class="table-premium func-companies-table">
              <thead>
                <tr>
                  <th>Empresa</th>
                  <th>Razão social</th>
                  <th>CNPJ</th>
                  <th>Responsável</th>
                  <th>Funcionários</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>${companyRows()}</tbody>
            </table>
          `)}
        </article>

        ${renderDuplicateCpfAlert(AppData.getActiveCompany())}
        <article class="card func-table-card">
          <div class="card-header card-header-compact func-table-card-header">
            <div>
              <p class="eyebrow">Consulta</p>
              <h2>Lista de funcionários</h2>
            </div>
            <div class="func-table-card-actions">
              ${renderInactiveToggle(allEmployees)}
              <button type="button" class="secondary btn-sm" id="btnEditShifts" title="Altera os horários de trabalho a partir de uma data, sem mudar o passado">Alterar horários</button>
              <button type="button" class="secondary btn-sm" id="btnSuggestSecondFolga" title="Sugere a 2ª folga semanal de cada funcionário (escala 5x2) por setor">Sugerir 2ª folga (5x2)</button>
              <button type="button" class="secondary btn-sm" id="btnExportEmployeesExcel" title="Baixa planilha .xlsx com todos os funcionários da empresa (ativos e inativos)">Exportar Excel</button>
              <button type="button" class="primary btn-sm" id="btnNewEmployee">+ Novo funcionário</button>
            </div>
          </div>
          ${renderListToolbar(allEmployees, filteredEmployees.length, companyCount, allEmployees.length)}
          ${tableXScrollWrap(`
            <table class="table-premium func-employees-table">
              <thead>
                <tr>
                  <th>Origem</th>
                  <th>Empresa</th>
                  <th>Nome</th>
                  <th>CPF</th>
                  <th>CTPS</th>
                  <th>Cargo</th>
                  <th>Setor</th>
                  <th>Status</th>
                  <th>Admissão</th>
                  <th>Folga</th>
                  <th>Turno</th>
                  <th>VT/dia</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody id="employeeListBody">${employeeRows(filteredEmployees)}</tbody>
            </table>
          `)}
        </article>

        <div class="page-footer-actions">
          <button type="button" class="secondary btn-sm" data-open-modal="employeeImportModal" title="Aceita arquivos CSV e JSON">Importar dados</button>
          <button type="button" class="secondary btn-sm" id="btnOpenAudit" title="Histórico de quem cadastrou, inativou, reativou ou excluiu funcionários">Auditoria</button>
          ${window.LixeiraUI?.toggleButtonHTML({ id: "btnOpenEmployeeArchive", company: AppData.getPrimaryPageCompany("funcionarios"), kinds: ["funcionario"] }) || ""}
          <span class="footer-hint">CSV e JSON</span>
        </div>
      </div>

      ${ImportUtils.importModalMarkup({
        modalId: "employeeImportModal",
        title: "Importar funcionários",
        description: "Importe dados reais dos projetos Lovable. Campos: nome, cpf, ctps, cargo, setor, status, admissao, folgaFixa, vt, empresa e turnoPadrao.",
        fileInputId: "importEmployeeFile",
        textareaId: "importText",
        importButtonId: "importLovable",
        extraActions: importExtra
      })}
    `;

    try {
      bindEvents(container);
      bindCadastroTableXScroll(container);
    } catch (error) {
      console.error("[Cadastro] Falha ao vincular eventos:", error);
    }
  }

  window.FuncionariosModule = { render, buildEmployeeExportSheet, openEmployeeFromAdmission };
})();
