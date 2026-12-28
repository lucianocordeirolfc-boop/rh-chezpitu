(function () {
  const MONTHS = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro"
  ];

  const SCALE_DEBUG = false;

  function scaleLog(...args) {
    if (SCALE_DEBUG) console.log("[Escala]", ...args);
  }

  const scaleState = {
    viewCompany: AppData.getPrimaryPageCompany("escala"),
    yearMonth: AppData.getEscalaSelectedYearMonth(),
    department: "todos",
    search: "",
    previewVisible: false,
    printSector: "",
    printMonthYear: "",
    printIssueDate: AppData.todayISO(),
    // Observação em digitação ainda não gravada ({ company, yearMonth, text }).
    // A observação gravada fica em AppData (empresa + mês) — ver currentScaleNote.
    notesBuffer: null,
    // Edição da escala (2026-11-17): a grade fica somente-leitura até clicar em
    // "Editar escala". As alterações ficam num RASCUNHO (não gravado) e só vão
    // para a base no "Salvar escala" — e só se a regra 5x2 estiver cumprida
    // por todos os funcionários (js/scale-5x2.js).
    editing: false,
    draft: new Map()
  };

  function draftKey(company, employeeId, date) {
    return `${company}|${employeeId}|${date}`;
  }

  function getDraftEntry(company, employeeId, date) {
    return scaleState.draft.get(draftKey(company, employeeId, date));
  }

  function setDraftEntry(company, employeeId, date, code, linkedHolidayId = null) {
    scaleState.draft.set(draftKey(company, employeeId, date), {
      company,
      employeeId,
      date,
      code,
      linkedHolidayId: linkedHolidayId || null
    });
  }

  function hasDraftChanges() {
    return scaleState.draft.size > 0;
  }

  function discardDraft() {
    scaleState.draft.clear();
    scaleState.editing = false;
  }

  /** Sai do modo edição (pergunta se houver alterações não salvas). */
  function confirmLeaveEdit() {
    if (!scaleState.editing) return true;
    if (
      hasDraftChanges() &&
      !window.confirm("Há alterações na escala que ainda NÃO foram salvas. Descartar as alterações?")
    ) {
      return false;
    }
    discardDraft();
    return true;
  }

  /** Código final considerando o rascunho da edição (não gravado). */
  function effectiveScaleCode(employee, date, data) {
    const company = employee._scaleCompany || getViewCompany();
    const entry = getDraftEntry(company, employee.id, date);
    return AppData.getScaleCode(employee, date, data, entry ? entry.code : undefined);
  }

  let renderLock = false;
  let pendingRender = false;
  let companySaveTimer = null;
  let monthIntegrationTimer = null;
  let syncRefreshTimer = null;
  let lastCompanySwitchAt = 0;

  function getViewCompany() {
    const company = AppData.getPageCompany("escala");
    if (AppData.isPageCompanyAll(company)) {
      return AppData.getCompanies()[0] || AppData.COMPANIES[0];
    }
    scaleState.viewCompany = company;
    return company;
  }

  function setViewCompany(company) {
    if (!AppData.state.companies[company]) return;
    scaleLog("setViewCompany", company);
    scaleState.viewCompany = company;
    AppData.setPageCompany("escala", company);
  }

  function esc(value) {
    return window.App?.escapeHTML(value) || String(value ?? "");
  }

  function displayName(name) {
    return esc(window.App?.formatDisplayName(name) || name || "");
  }

  function codeClass(code) {
    return code ? `code-${code.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()}` : "code-work";
  }

  function displayCode(code) {
    if (code === "FOLGA") return "F";
    if (code === "DOM") return "D";
    if (code === "FP") return "FT"; // nome antigo da folga trabalhada (20261201.01)
    return code;
  }

  function printCode(code) {
    if (code === "FÉRIAS") return "FÉR";
    if (code === "ATESTADO") return "AT";
    if (code === "LICENÇA") return "LIC";
    if (code === "SUSPENSAO" || code === "SUSPENSÃO") return "SUS";
    return displayCode(code);
  }

  function getPrintDensityClass(employees) {
    const count = Array.isArray(employees) ? employees.length : 0;
    if (count >= 22) return "scale-print-density-dense";
    if (count >= 14) return "scale-print-density-compact";
    return "scale-print-density-normal";
  }

  function renderPrintColgroup(days) {
    return `<colgroup><col class="print-col-name">${days.map(() => `<col class="print-col-day">`).join("")}</colgroup>`;
  }

  function splitYearMonth(yearMonth) {
    const [year, month] = yearMonth.split("-").map(Number);
    return { year, month };
  }

  function getYearMonth(year, month) {
    return `${year}-${String(month).padStart(2, "0")}`;
  }

  function previousMonth(yearMonth) {
    const { year, month } = splitYearMonth(yearMonth);
    const date = new Date(year, month - 2, 1);
    return AppData.monthKey(date);
  }

  function formatMonthYear(yearMonth) {
    const { year, month } = splitYearMonth(yearMonth);
    return `${MONTHS[month - 1]} / ${year}`;
  }

  function weekdayInitial(isoDate) {
    return AppData.weekdayName(isoDate).charAt(0);
  }

  function normalizeSearch(value) {
    return String(value || "").trim().toLocaleLowerCase("pt-BR");
  }

  function monthOptions(selectedMonth) {
    return MONTHS.map((month, index) => {
      const value = index + 1;
      return `<option value="${value}" ${value === selectedMonth ? "selected" : ""}>${month}</option>`;
    }).join("");
  }

  function yearOptions(selectedYear) {
    const years = [];
    for (let year = selectedYear - 2; year <= selectedYear + 3; year += 1) {
      years.push(`<option value="${year}" ${year === selectedYear ? "selected" : ""}>${year}</option>`);
    }
    return years.join("");
  }

  function departmentOptions(data, selected) {
    const departments = [...new Set(data.employees.map((employee) => employee.department).filter(Boolean))].sort();
    const options = [`<option value="todos">Todos os setores</option>`].concat(
      departments.map((department) => `<option value="${esc(department)}" ${department === selected ? "selected" : ""}>${esc(department)}</option>`)
    );
    return options.join("");
  }

  function codeOptions(selectedCode, isManual) {
    const automaticOption = `<option value="__AUTO__" ${isManual ? "" : "selected"}>Automático</option>`;
    return [automaticOption].concat(
      AppData.SCALE_CODES.map((item) => `<option value="${item.code}" ${isManual && item.code === selectedCode ? "selected" : ""}>${item.code || "Em branco"}</option>`)
    ).join("");
  }

  function getManualCode(employeeId, date, data) {
    const entry = AppData.getManualScaleEntry(employeeId, date, data);
    if (entry === undefined) return undefined;
    return typeof entry === "object" ? entry.code : entry;
  }

  function getLinkedHolidayName(employeeId, date, data) {
    const entry = AppData.getManualScaleEntry(employeeId, date, data);
    if (!entry || typeof entry !== "object" || !entry.linkedHolidayId) return null;
    const holiday = (data.holidays || []).find((h) => h.id === entry.linkedHolidayId);
    return holiday ? (holiday.name || holiday.date) : null;
  }

  function getScaleCell(employee, date, data) {
    const company = employee._scaleCompany || getViewCompany();
    const draftEntry = getDraftEntry(company, employee.id, date);
    const finalCode = effectiveScaleCode(employee, date, data);
    const manualCode = draftEntry
      ? draftEntry.code === "__AUTO__"
        ? undefined
        : draftEntry.code
      : getManualCode(employee.id, date, data);
    const absenceConflict = draftEntry ? null : AppData.getScaleAbsenceConflict(employee, date, data);
    const isManual = manualCode !== undefined && !absenceConflict && finalCode !== "FÉRIAS";
    let linkedHolidayName = null;
    if (finalCode === "CO") {
      if (draftEntry?.linkedHolidayId) {
        const holiday = (data.holidays || []).find((h) => h.id === draftEntry.linkedHolidayId);
        linkedHolidayName = holiday ? holiday.name || holiday.date : null;
      } else if (!draftEntry) {
        linkedHolidayName = getLinkedHolidayName(employee.id, date, data);
      }
    }

    return {
      finalCode,
      isManual,
      isDraft: Boolean(draftEntry),
      absenceConflict,
      linkedHolidayName,
      receivesVT: AppData.VT_WORKED_CODES.has(finalCode)
    };
  }

  function isActiveEmployee(employee) {
    return AppData.isEmployeeActive(employee);
  }

  // Funcionário inativo aparece na escala só até o mês em que saiu da empresa
  // (mês do `deactivatedAt`); nunca em meses posteriores nem futuros. Registros
  // legados sem data usam o mês corrente como limite (comportamento anterior).
  function inactiveVisibleForMonth(employee, yearMonth) {
    const currentYearMonth = AppData.todayISO().slice(0, 7);
    const deactivatedMonth = String(employee.deactivatedAt || "").slice(0, 7);
    const limitMonth = deactivatedMonth || currentYearMonth;
    return yearMonth <= limitMonth;
  }

  function normalizeName(value) {
    return String(value || "")
      .trim()
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function getScaleDataForEmployee(employee, fallbackData) {
    return employee._scaleCompany ? AppData.getCompanyData(employee._scaleCompany) : fallbackData;
  }

  function getPrincipalEmployeesExtra() {
    if (!window.ScaleRules?.COVERAGE_PRINCIPALS) return [];

    const rows = [];
    const seen = new Set();
    const bindings = AppData.state.coveragePrincipalBindings || {};

    window.ScaleRules.COVERAGE_PRINCIPALS.forEach((principal) => {
      const binding = bindings[principal.nameKey];
      if (!binding?.employeeId || !binding?.company) return;

      const companyData = AppData.getCompanyData(binding.company);
      const employee = companyData.employees.find((entry) => entry.id === binding.employeeId);
      if (!employee || !isActiveEmployee(employee) || seen.has(`${binding.company}|${employee.id}`)) return;

      seen.add(`${binding.company}|${employee.id}`);
      rows.push({
        ...employee,
        _scaleCompany: binding.company,
        _isCoveragePrincipal: true
      });
    });

    return rows;
  }

  function getFilteredEmployees(data) {
    const search = normalizeSearch(scaleState.search);

    // Funcionário inativo NÃO aparece em escala futura, nem em meses posteriores
    // à sua saída. Nos meses em que ainda fazia parte da empresa (até o mês do
    // `deactivatedAt`) continua aparecendo, marcado em vermelho (_isInactive).
    const rows = (data.employees || [])
      .filter((employee) => isActiveEmployee(employee) || inactiveVisibleForMonth(employee, scaleState.yearMonth))
      .filter((employee) => scaleState.department === "todos" || employee.department === scaleState.department)
      .filter((employee) => {
        if (!search) return true;
        return [employee.name, employee.role, employee.department].some((field) => normalizeSearch(field).includes(search));
      })
      .map((employee) => ({
        ...employee,
        _scaleCompany: getViewCompany(),
        _isInactive: !isActiveEmployee(employee)
      }));

    getPrincipalEmployeesExtra().forEach((employee) => {
      if (employee._scaleCompany !== getViewCompany()) return;

      const matchesDepartment =
        scaleState.department === "todos" || employee.department === scaleState.department;
      const matchesSearch =
        !search ||
        [employee.name, employee.role, employee.department].some((field) => normalizeSearch(field).includes(search));

      if (!matchesDepartment || !matchesSearch) return;
      if (rows.some((item) => item.id === employee.id && item._scaleCompany === employee._scaleCompany)) return;
      rows.push(employee);
    });

    return AppData.sortEmployeesByName(rows);
  }

  function ensureValidDepartment(data) {
    if (scaleState.department === "todos") return;
    const exists = (data.employees || []).some((employee) => employee.department === scaleState.department);
    if (!exists) scaleState.department = "todos";
  }

  function getScaleStats(employees, days, data) {
    return employees.reduce((stats, employee) => {
      const employeeData = getScaleDataForEmployee(employee, data);
      days.forEach((day) => {
        const code = effectiveScaleCode(employee, day, employeeData);
        if (code === "FOLGA" || code === "DOM") stats.daysOff += 1;
        if (code === "FÉRIAS") stats.vacations += 1;
        if (code === "CO") stats.compensations += 1;
        if (AppData.VT_WORKED_CODES.has(code)) stats.vtDays += 1;
      });
      return stats;
    }, { daysOff: 0, vacations: 0, compensations: 0, vtDays: 0 });
  }

  function getHolidayDates(data) {
    if (window.ScaleRules?.getHolidayDatesForCompany) {
      return ScaleRules.getHolidayDatesForCompany(getViewCompany(), AppData.state);
    }
    return new Set(data.holidays.map((holiday) => holiday.date));
  }

  function filterAlertsForSelectedCompany(alerts) {
    const company = getViewCompany();
    return (alerts || []).filter((alert) => alert.principalCompany === company);
  }

  /** Somente leitura — nunca recalcula nem salva ao trocar empresa. */
  function getAlertsForView() {
    try {
      const month = scaleState.yearMonth;
      if (!window.ScaleRules?.getCoverageAlertsForMonth) return [];
      return filterAlertsForSelectedCompany(window.ScaleRules.getCoverageAlertsForMonth(month) || []);
    } catch (error) {
      console.error("[Escala] Erro ao ler alertas:", error);
      return [];
    }
  }

  /** Recálculo pesado apenas ao mudar mês/ano (debounced). */
  function scheduleMonthIntegrations(month) {
    window.clearTimeout(monthIntegrationTimer);
    monthIntegrationTimer = window.setTimeout(() => {
      try {
        const company = getViewCompany();
        scaleLog("scheduleMonthIntegrations", month, company);
        AppData.runScaleIntegrations([month], { companies: [company], save: true });
      } catch (error) {
        console.error("[Escala] Erro ao recalcular integrações do mês:", error);
      }
    }, 400);
  }

  function buildAlertLookups(alerts) {
    const alertDays = new Set(alerts.map((alert) => alert.date));
    const alertCells = new Set(
      alerts.map((alert) => `${alert.principalEmployeeId}|${alert.date}`)
    );
    return { alertDays, alertCells };
  }

  function renderCoverageSetupStatus() {
    if (!window.ScaleRules?.getCoveragePrincipalStatus) {
      return `<p class="scale-coverage-error">Regras de cobertura não carregadas. Use Ctrl+F5 para atualizar.</p>`;
    }

    let statusList = [];
    try {
      statusList = window.ScaleRules.getCoveragePrincipalStatus(AppData.state) || [];
    } catch (error) {
      return `<p class="scale-coverage-error">Erro ao verificar funcionários principais: ${esc(error.message)}</p>`;
    }
    const missing = statusList.filter((item) => !item.found);
    const inactive = statusList.filter((item) => item.found && !item.active);

    if (!missing.length && !inactive.length) {
      return `
        <ul class="scale-coverage-setup scale-coverage-setup-ok">
          ${statusList
            .map(
              (item) =>
                `<li><strong>${esc(item.displayName)}</strong> → ${esc(item.matchedName)} (${esc(item.company)}) · cobertura <strong>${item.coverageCode}</strong></li>`
            )
            .join("")}
        </ul>
      `;
    }

    return `
      <div class="scale-coverage-setup scale-coverage-setup-warn">
        ${missing.length ? `<p><strong>Atenção:</strong> não foi possível localizar no cadastro ativo: ${missing.map((item) => esc(item.displayName)).join(", ")}. Os alertas de cobertura dependem desses nomes no cadastro de funcionários (Chez Pitu ou Pengold).</p>` : ""}
        ${inactive.length ? `<p><strong>Atenção:</strong> funcionário principal inativo: ${inactive.map((item) => esc(item.matchedName)).join(", ")}.</p>` : ""}
        <ul>
          ${statusList
            .map((item) => {
              if (!item.found) {
                return `<li class="missing-principal">${esc(item.displayName)} — <em>não encontrado</em> (exige ${item.coverageCode})</li>`;
              }
              return `<li>${esc(item.displayName)} → ${esc(item.matchedName)} (${esc(item.company)}) · ${item.coverageCode}</li>`;
            })
            .join("")}
        </ul>
      </div>
    `;
  }

  function collectAbsenceConflicts(data, employees, days) {
    const conflicts = [];
    employees.forEach((employee) => {
      const employeeData = getScaleDataForEmployee(employee, data);
      days.forEach((day) => {
        const conflict = AppData.getScaleAbsenceConflict(employee, day, employeeData);
        if (conflict) conflicts.push(conflict);
      });
    });
    return conflicts;
  }

  function renderAbsenceConflictAlerts(conflicts) {
    const list = Array.isArray(conflicts) ? conflicts : [];
    if (!list.length) return "";

    return `
      <section id="scaleAbsenceConflictPanel" class="scale-coverage-alerts scale-absence-conflicts scale-coverage-has-alerts" role="region" aria-label="Conflitos ausência e escala manual">
        <h3>Conflitos ausência × escala manual <span class="coverage-alert-count">${list.length} alerta${list.length === 1 ? "" : "s"}</span></h3>
        <p class="help-text compact-help">Ausência cadastrada prevalece no VT. Remova o código manual ou ajuste a ausência para eliminar o conflito.</p>
        <ul class="scale-coverage-list">
          ${list
            .map(
              (item) =>
                `<li>${esc(displayName(item.employeeName))} — ${esc(AppData.formatDateBR(item.date))}: ausência <strong>${esc(item.absenceCode)}</strong> (${esc(item.absenceType)}) conflita com manual <strong>${esc(displayCode(item.manualCode))}</strong>. VT usa a ausência.</li>`
            )
            .join("")}
        </ul>
      </section>
    `;
  }

  /**
   * Alerta (só aviso): o feriado registra a compensação no dia, mas a escala
   * não mostra CO (ex.: FOLGA lançada à mão). Todos os funcionários da
   * empresa, sobre o rascunho. Pedido do usuário em 2026-11-29.
   */
  function collectCompensationConflicts(data, days) {
    if (!AppData.getCompensationScaleConflicts) return [];
    return AppData.getCompensationScaleConflicts(employeesFor5x2(data), days, data, (employee, date) =>
      effectiveScaleCode(employee, date, data)
    );
  }

  function renderCompensationConflictAlerts(conflicts) {
    const list = Array.isArray(conflicts) ? conflicts : [];
    if (!list.length) return "";
    const items = list
      .map((item) => {
        const shown = item.scaleCode ? `<strong>${esc(displayCode(item.scaleCode))}</strong>` : "<strong>em branco</strong>";
        return `<li>${esc(displayName(item.employeeName))} — ${esc(AppData.formatDateBR(item.date))}: o feriado <strong>${esc(item.holidayName)}</strong> (${esc(AppData.formatDateBR(item.holidayDate))}) está compensado neste dia, mas a escala mostra ${shown} em vez de <strong>CO</strong>.</li>`;
      })
      .join("");
    return `
      <section id="scaleCompensationConflictPanel" class="scale-coverage-alerts scale-absence-conflicts scale-coverage-has-alerts" role="region" aria-label="Compensação de feriado sem CO na escala">
        <h3>Compensação de feriado sem CO na escala <span class="coverage-alert-count">${list.length} alerta${list.length === 1 ? "" : "s"}</span></h3>
        <p class="help-text compact-help">Só aviso. Lance <strong>CO</strong> ligado ao feriado no dia (Editar escala) ou corrija a data da compensação no Controle de Feriados.</p>
        <ul class="scale-coverage-list">${items}</ul>
      </section>
    `;
  }

  function coverageRulesActive() {
    return window.ScaleRules?.hasCoverageRules ? window.ScaleRules.hasCoverageRules() : true;
  }

  function renderCoverageAlerts(alerts) {
    if (!coverageRulesActive()) return "";
    const list = Array.isArray(alerts) ? alerts : [];
    const setupBlock = renderCoverageSetupStatus();
    const rulesReady = Boolean(window.ScaleRules?.recomputeScaleIntegrations);
    const rulesWarning = rulesReady
      ? ""
      : `<p class="scale-coverage-error"><strong>Erro:</strong> regras de cobertura não carregaram. Pressione Ctrl+F5 para atualizar a página.</p>`;

    if (!list.length) {
      return `
        <section id="scaleCoveragePanel" class="scale-coverage-alerts scale-coverage-ok" role="region" aria-label="Alertas de cobertura">
          <h3>Alertas de cobertura <span class="coverage-alert-count">0 alertas</span></h3>
          ${rulesWarning}
          ${setupBlock}
          <p class="help-text compact-help">Nenhuma pendência de cobertura neste mês. Não se aplica a férias nem atestado.</p>
        </section>
      `;
    }

    return `
      <section id="scaleCoveragePanel" class="scale-coverage-alerts scale-coverage-has-alerts" role="region" aria-label="Alertas de cobertura">
        <h3>Alertas de cobertura <span class="coverage-alert-count">${list.length} alerta${list.length === 1 ? "" : "s"}</span></h3>
        ${rulesWarning}
        ${setupBlock}
        <ul class="scale-coverage-list">
          ${list.map((alert) => `<li>${esc(alert.message)}</li>`).join("")}
        </ul>
      </section>
    `;
  }

  function syncPrintDefaults(data) {
    const selectedSector = scaleState.department === "todos" ? "" : scaleState.department;
    if (!scaleState.printSector && selectedSector) scaleState.printSector = selectedSector;
    if (!scaleState.printMonthYear) scaleState.printMonthYear = formatMonthYear(scaleState.yearMonth);

    if (scaleState.department !== "todos" && !data.employees.some((employee) => employee.department === scaleState.department)) {
      scaleState.printSector = selectedSector;
    } else if (scaleState.department === "todos") {
      scaleState.printSector = "";
    } else {
      scaleState.printSector = scaleState.department;
    }
  }

  function getPrintCompanyInfo(data) {
    const info = data.companyInfo || {};
    return {
      legalName: info.legalName || getViewCompany(),
      cnpj: info.cnpj || "",
      responsibleName: info.responsibleName || "",
      logoDataUrl: info.logoDataUrl || ""
    };
  }

  // Só tenta o Storage uma vez por empresa/sessão quando o logo não está disponível.
  const _logoFetchTried = {};

  /**
   * Garante o logo da empresa ativa antes da prévia/impressão. O logo é salvo em
   * `companyInfo.logoDataUrl` (mesmo mecanismo do restante do sistema). Quando
   * ausente, busca a imagem na pasta `logo/` do Firebase Storage pelo CNPJ
   * (FirebaseSync.resolveLogoUrlByCnpj) e PERSISTE via updateCompanyLogo, tornando
   * o logo permanente e visível em todos os módulos. Retorna a URL/dataURL (ou "").
   */
  async function ensureLogoForActiveCompany() {
    const company = getViewCompany();
    const data = AppData.getCompanyData(company);
    if (!data) return "";
    const info = data.companyInfo || (data.companyInfo = {});
    if (info.logoDataUrl) return info.logoDataUrl;       // já disponível
    if (_logoFetchTried[company]) return "";             // já tentou nesta sessão

    _logoFetchTried[company] = true;
    try {
      const cnpj = AppData.resolveCompanyCnpj ? AppData.resolveCompanyCnpj(info) : info.cnpj;
      const url = await window.FirebaseSync?.resolveLogoUrlByCnpj?.(cnpj, company);
      if (url) {
        AppData.updateCompanyLogo(url, company); // persiste (RTDB) + atualiza estado
        console.info(`[Logo] Logo gravada em companyInfo.logoDataUrl (empresa "${company}").`);
        return url;
      }
      return "";
    } catch (error) {
      console.warn("[Escala] Falha ao buscar logo no Storage:", error);
      return "";
    }
  }

  function companyClass() {
    const name = getViewCompany() || "";
    return "scale-company-" + name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
  }

  function renderLegend() {
    return AppData.SCALE_CODES.map((item) => `
      <span class="legend-item ${codeClass(item.code)}">
        <strong>${item.code || "Em branco"}</strong> ${item.label}
      </span>
    `).join("");
  }

  function groupEmployeesByDepartment(employees) {
    const groups = new Map();
    employees.forEach((employee) => {
      const department = employee.department?.trim() || "Sem setor";
      if (!groups.has(department)) groups.set(department, []);
      groups.get(department).push(employee);
    });
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b, "pt-BR"));
  }

  function renderToolbar(data) {
    const { year, month } = splitYearMonth(scaleState.yearMonth);

    return `
      <div class="scale-toolbar scale-toolbar-compact">
        ${window.CompanyUI?.renderToolbar?.("escala") || ""}
        <label>Mês
          <select id="scaleMonth">${monthOptions(month)}</select>
        </label>
        <label>Ano
          <select id="scaleYear">${yearOptions(year)}</select>
        </label>
        <label>Setor
          <select id="scaleDepartment">${departmentOptions(data, scaleState.department)}</select>
        </label>
        <label class="scale-search">Buscar funcionário
          <input id="scaleSearch" type="search" value="${esc(scaleState.search)}" placeholder="Nome, cargo ou setor">
        </label>
      </div>
      ${
        scaleState.editing
          ? `<div class="scale-actions scale-actions-compact scale-actions-editing">
        <span class="scale-edit-badge">✎ Editando${hasDraftChanges() ? ` · ${scaleState.draft.size} alteração(ões) não salva(s)` : ""}</span>
        <button id="copyPreviousScale" class="secondary btn-sm" type="button">Copiar anterior</button>
        <button id="clearScaleMonth" class="secondary btn-sm" type="button">Limpar mês</button>
        <button id="cancelScaleEdit" class="secondary btn-sm" type="button">Cancelar</button>
        <button id="saveScale" class="primary btn-sm scale-save-btn" type="button">Salvar escala</button>
      </div>`
          : `<div class="scale-actions scale-actions-compact">
        <button id="editScale" class="primary btn-sm scale-edit-btn" type="button">✎ Editar escala</button>
        <button id="exportScaleExcel" class="secondary btn-sm" type="button">Excel</button>
        <button id="previewScalePrint" class="secondary btn-sm" type="button">Prévia</button>
        <button id="printScale" class="primary btn-sm" type="button">Imprimir</button>
      </div>`
      }
    `;
  }

  // ── Observações da escala impressa ─────────────────────────────────────────
  // Texto livre por empresa + mês, gravado em AppData (companies[x].scaleNotes)
  // e sincronizado. Sai no campo OBSERVAÇÕES da folha impressa. Não altera
  // nenhuma marcação da escala.
  function currentScaleNote() {
    const company = getViewCompany();
    const buf = scaleState.notesBuffer;
    if (buf && buf.company === company && buf.yearMonth === scaleState.yearMonth) return buf.text;
    return AppData.getScaleNote?.(company, scaleState.yearMonth) || "";
  }

  let notesSaveTimer = null;
  // A caixa OBSERVAÇÕES da folha tem altura fixa (a escala cabe em 1 página).
  // Limite de caracteres + redução automática da fonte na impressão garantem
  // que o texto apareça inteiro.
  const SCALE_NOTES_MAX = 400;

  function scaleNotesCounter(text) {
    return `${String(text || "").length}/${SCALE_NOTES_MAX}`;
  }

  /** Reduz a fonte da caixa de observações da folha até o texto caber (mín. 5,5pt). */
  function fitPrintNotes(root) {
    const box = root?.querySelector(".scale-print-notes-print");
    if (!box || !box.textContent.trim()) return;
    let size = 7.5; // 8,5pt até 2026-12-01 (rodapé compacto)
    box.style.fontSize = `${size}pt`;
    while (box.scrollHeight > box.clientHeight + 1 && size > 5.5) {
      size -= 0.5;
      box.style.fontSize = `${size}pt`;
    }
  }

  function flushScaleNotes() {
    window.clearTimeout(notesSaveTimer);
    notesSaveTimer = null;
    const buf = scaleState.notesBuffer;
    if (!buf) return;
    scaleState.notesBuffer = null;
    AppData.saveScaleNote?.(buf.company, buf.yearMonth, buf.text);
  }

  function renderScaleNotesEditor() {
    return `
      <section class="scale-notes-editor no-print">
        <label for="scaleNotesMain"><strong>Observações da escala impressa</strong>
          <small class="help-text">— saem no campo OBSERVAÇÕES da impressão deste mês; salvas automaticamente.</small>
        </label>
        <textarea id="scaleNotesMain" class="scale-notes-input" data-scale-notes rows="3" maxlength="${SCALE_NOTES_MAX}" placeholder="Ex.: troca de folga combinada, cobertura de férias, avisos para a equipe…">${esc(currentScaleNote())}</textarea>
        <small class="help-text scale-notes-counter" data-scale-notes-counter>${scaleNotesCounter(currentScaleNote())}</small>
      </section>
    `;
  }

  function bindScaleNotes(container) {
    const fields = [...container.querySelectorAll("[data-scale-notes]")];
    fields.forEach((field) => {
      field.addEventListener("input", () => {
        scaleState.notesBuffer = { company: getViewCompany(), yearMonth: scaleState.yearMonth, text: field.value };
        fields.forEach((other) => {
          if (other !== field) other.value = field.value;
        });
        container.querySelectorAll(".scale-print-notes-print").forEach((el) => {
          el.textContent = field.value || "";
        });
        container.querySelectorAll("[data-scale-notes-counter]").forEach((el) => {
          el.textContent = scaleNotesCounter(field.value);
        });
        window.clearTimeout(notesSaveTimer);
        notesSaveTimer = window.setTimeout(flushScaleNotes, 800);
      });
      field.addEventListener("change", flushScaleNotes);
      field.addEventListener("blur", flushScaleNotes);
    });
  }

  function renderStats(employees, days, data, coverageAlertCount) {
    const stats = getScaleStats(employees, days, data);
    const alertChip =
      coverageAlertCount > 0
        ? `<span class="scale-alert-metric"><strong>${coverageAlertCount}</strong> alertas cobertura</span>`
        : "";
    return `
      <div class="scale-metrics-inline">
        <span><strong>${employees.length}</strong> func.</span>
        <span><strong>${stats.daysOff}</strong> folgas</span>
        <span><strong>${stats.vtDays}</strong> VT</span>
        ${alertChip}
      </div>
    `;
  }

  function renderScaleTable(data, employees, days, alertLookups, violationsByEmployee = new Map()) {
    const holidayDates = getHolidayDates(data);
    const { alertDays, alertCells } = alertLookups || { alertDays: new Set(), alertCells: new Set() };
    // Meses passados são somente-leitura para funcionários inativos: evita edição
    // acidental da escala de quem não faz mais parte da empresa.
    const isPastMonth = scaleState.yearMonth < AppData.todayISO().slice(0, 7);

    if (!employees.length) {
      return `<div class="empty-state"><strong>Nenhum funcionário ativo.</strong><span>Cadastre funcionários ativos ou ajuste os filtros para gerar a escala.</span></div>`;
    }

    const headerDays = days.map((day) => {
      const [, , dateDay] = day.split("-");
      const isSunday = AppData.weekdayName(day) === "Domingo";
      const isHoliday = holidayDates.has(day);
      const isAlertDay = alertDays.has(day);
      const dayClasses = [
        isSunday ? "sunday" : "",
        isHoliday ? "holiday" : "",
        isAlertDay ? "coverage-alert-day" : ""
      ]
        .filter(Boolean)
        .join(" ");
      return `<th class="scale-day-head ${dayClasses}"><span class="day-num">${dateDay}</span><small class="day-week">${weekdayInitial(day)}</small></th>`;
    }).join("");

    const coverageIndicatorRow = !coverageRulesActive() ? "" : `
      <tr class="scale-coverage-indicator-row">
        <th class="coverage-indicator-label">Cobertura</th>
        ${days
          .map((day) =>
            alertDays.has(day)
              ? `<th class="coverage-alert-day coverage-indicator-cell" title="Pendência de cobertura neste dia">!</th>`
              : `<th class="coverage-indicator-cell"></th>`
          )
          .join("")}
      </tr>
    `;

    const colSpan = days.length + 1;
    const rows = groupEmployeesByDepartment(employees)
      .map(([department, departmentEmployees]) => {
        const sectorRow = `<tr class="sector-row"><th class="sector-divider" colspan="${colSpan}">${esc(department.toUpperCase())}</th></tr>`;
        const employeeRows = departmentEmployees
          .map((employee) => {
            const employeeData = getScaleDataForEmployee(employee, data);
            const scaleCompany = employee._scaleCompany || getViewCompany();
            const lockRow = Boolean(employee._isInactive) && isPastMonth;
            const cells = days
              .map((day) => {
                const cell = getScaleCell(employee, day, employeeData);
                const code = cell.finalCode;
                const isSunday = AppData.weekdayName(day) === "Domingo";
                const isHoliday = holidayDates.has(day);
                const isAlertCell = alertCells.has(`${employee.id}|${day}`);
                const dayClasses = [
                  isSunday ? "sunday" : "",
                  isHoliday ? "holiday" : "",
                  isAlertCell ? "coverage-alert-cell" : ""
                ]
                  .filter(Boolean)
                  .join(" ");
                const linkedName = cell.linkedHolidayName;
                const conflictNote = cell.absenceConflict
                  ? " — conflito: ausência prevalece no VT"
                  : "";
                const title = `${employee.name} - ${day}: ${code || "Trabalho normal"}${linkedName ? ` (${linkedName})` : ""}${conflictNote}`;

                return `
                  <td class="scale-cell ${codeClass(code)} ${dayClasses} ${cell.isManual ? "manual-cell" : ""} ${cell.isDraft ? "draft-cell" : ""} ${cell.absenceConflict ? "absence-conflict-cell" : ""}" title="${esc(title)}">
                    <select class="scale-select" data-employee="${employee.id}" data-date="${day}" data-scale-company="${esc(scaleCompany)}" aria-label="Escala de ${esc(employee.name)} em ${day}"${lockRow || !scaleState.editing ? " disabled" : ""}>
                      ${codeOptions(code, cell.isManual)}
                    </select>
                    <span class="scale-cell-code">${esc(printCode(code))}</span>
                    ${linkedName ? `<span class="co-holiday-tag" title="${esc(linkedName)}">${esc(linkedName)}</span>` : ""}
                  </td>
                `;
              })
              .join("");

            const companyTag = employee._isCoveragePrincipal && employee._scaleCompany !== getViewCompany()
              ? `<small class="emp-company-tag">${esc(employee._scaleCompany)}</small>`
              : "";

            const rowViolations = violationsByEmployee.get(`${scaleCompany}|${employee.id}`) || [];
            // Meses do termo aditivo: o contador "Folgas: X de 9" substitui a
            // marca "falta folga no mês" (vermelho quando falta).
            const monthBadge = monthlyRestBadge(employee, employeeData);
            const violationFlag = monthBadge
              ? monthBadge
              : rowViolations.length
                ? `<small class="scale-5x2-flag" title="${esc(rowViolations.map((item) => item.message).join(" | "))}">${rowViolations[0]?.yearMonth ? "⚠ falta folga no mês" : "⚠ falta folga (5x2)"}</small>`
                : "";

            return `
              <tr class="${employee._isInactive ? "scale-row-inactive" : ""}${lockRow ? " scale-row-locked" : ""}${rowViolations.length ? " scale-row-5x2-violation" : ""}">
                <th class="employee-sticky employee-name-only" title="${esc(employee.name)}${employee._isInactive ? (lockRow ? " (inativo — somente leitura)" : " (inativo)") : ""}">
                  <span class="emp-name-text">${displayName(employee.name)}</span>
                  ${violationFlag}
                  ${companyTag}
                  ${shiftLabelHTML(employee, "emp-shift-label")}
                </th>
                ${cells}
              </tr>
            `;
          })
          .join("");

        return sectorRow + employeeRows;
      })
      .join("");

    return `
      <div class="table-wrap scale-wrap scale-wrap-compact">
        <table class="scale-table scale-table-compact scale-table-v2${scaleState.editing ? " is-editing" : " is-readonly"}">
          <thead>
            <tr>
              <th class="employee-sticky">
                <span class="col-head-main">Funcionário</span>
                <small class="col-head-sub">Horário</small>
              </th>
              ${headerDays}
            </tr>
            ${coverageIndicatorRow}
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  /**
   * Horário do funcionário NO MÊS exibido (histórico do cadastro): mês passado
   * mostra o horário da época; troca no meio do mês mostra os dois, com a data.
   */
  function shiftLabelHTML(employee, className) {
    return AppData.getShiftsForMonth(employee, scaleState.yearMonth)
      .filter((entry) => entry.shift || entry.from)
      .map((entry) => {
        const [, month, day] = entry.from.split("-");
        const prefix = entry.from ? `${day}/${month}: ` : "";
        const text = prefix + (entry.shift || "sem horário");
        const title = entry.from ? `A partir de ${day}/${month}: ${entry.shift || "sem horário"}` : entry.shift;
        return `<small class="${className}" title="${esc(title)}">${esc(text)}</small>`;
      })
      .join("");
  }

  function renderPrintArea(data, employees, days) {
    const holidayDates = getHolidayDates(data);
    const printClass = scaleState.previewVisible ? "is-visible" : "";
    const densityClass = getPrintDensityClass(employees);
    const companyInfo = getPrintCompanyInfo(data);
    const sectorSubtitle = scaleState.printSector ? `<p class="scale-print-sector-sub">${esc(scaleState.printSector)}</p>` : "";

    if (!employees.length) return "";

    const headerDays = days.map((day) => {
      const [, , dateDay] = day.split("-");
      const isSunday = AppData.weekdayName(day) === "Domingo";
      const isHoliday = holidayDates.has(day);
      return `
        <th class="${isSunday ? "print-day-sunday" : ""} ${isHoliday ? "print-day-holiday" : ""}">
          <span>${dateDay}</span>
          <small>${weekdayInitial(day)}</small>
        </th>
      `;
    }).join("");

    const colSpan = days.length + 1;
    const rows = groupEmployeesByDepartment(employees)
      .map(([department, departmentEmployees]) => {
        const sectorRow = `<tr class="sector-row-print"><th class="sector-divider-print" colspan="${colSpan}">${esc(department.toUpperCase())}</th></tr>`;
        const employeeRows = departmentEmployees
          .map((employee) => {
            const cells = days
              .map((day) => {
                const code = AppData.getScaleCode(employee, day, data);
                const isSunday = AppData.weekdayName(day) === "Domingo";
                const isHoliday = holidayDates.has(day);
                return `<td class="${codeClass(code)} ${isSunday ? "print-day-sunday" : ""} ${isHoliday ? "print-day-holiday" : ""}">${esc(printCode(code))}</td>`;
              })
              .join("");
            return `<tr class="${employee._isInactive ? "scale-print-row-inactive" : ""}"><th class="print-employee-name">
              <span class="print-emp-name-text">${displayName(employee.name)}</span>
              ${shiftLabelHTML(employee, "print-emp-shift")}
              ${printMonthlyRest(employee, data)}
            </th>${cells}</tr>`;
          })
          .join("");
        return sectorRow + employeeRows;
      })
      .join("");

    return `
      <article class="card scale-print-preview-card ${companyClass()} ${printClass}">
        <div class="card-header no-print">
          <div>
            <p class="eyebrow">Pré-visualização</p>
            <h2>Layout de impressão da escala</h2>
          </div>
          <button id="closeScalePreview" class="secondary" type="button">Ocultar prévia</button>
        </div>
        <div class="scale-print-preview-scroll">
          <section class="scale-print-area ${companyClass()} ${densityClass}" aria-label="Pré-visualização da impressão da escala">
                        <header class="scale-print-header scale-print-header-corporate">
              <div class="scale-print-brand">
                <p class="scale-print-legal-name">${esc(companyInfo.legalName)}</p>
                ${companyInfo.logoDataUrl
                  ? `<div class="scale-print-logo-frame"><img src="${companyInfo.logoDataUrl}" alt="Logo ${esc(companyInfo.legalName)}" class="scale-print-logo-img"></div>`
                  : `<div class="scale-print-logo-slot" aria-hidden="true">LOGO</div>`}
                <p class="scale-print-cnpj">CNPJ: ${esc(companyInfo.cnpj || "—")}</p>
              </div>

              <div class="scale-print-title">
                <h2>ESCALA DE FOLGA</h2>
                <p class="scale-print-month-display no-screen">${esc(scaleState.printMonthYear)}</p>
                ${sectorSubtitle}
                <label class="no-print scale-print-month-edit">Mês/Ano
                  <input class="scale-print-field scale-print-month" data-print-field="printMonthYear" value="${esc(scaleState.printMonthYear)}">
                </label>
              </div>

              <div class="scale-print-meta-side">
                <label class="no-print">Emissão
                  <input class="scale-print-field" data-print-field="printIssueDate" type="date" value="${esc(scaleState.printIssueDate)}">
                </label>
                <p class="scale-print-issue-print">Emissão: ${esc(scaleState.printIssueDate.split("-").reverse().join("/"))}</p>
              </div>
            </header>

            <div class="scale-print-table-wrap">
            <table class="scale-print-table">
              ${renderPrintColgroup(days)}
              <thead>
                <tr><th>Funcionários</th>${headerDays}</tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
            </div>

            <section class="scale-print-footer">
              <div class="scale-print-observations">
                <h3>OBSERVAÇÕES</h3>
                <textarea class="scale-print-field no-print" data-scale-notes rows="5" maxlength="${SCALE_NOTES_MAX}" placeholder="Digite observações antes da impressão (salvas automaticamente para este mês)">${esc(currentScaleNote())}</textarea>
                <div class="scale-print-notes-print">${esc(currentScaleNote())}</div>
              </div>

              <div class="scale-print-signature scale-print-signature-simple">
                <div class="scale-print-sign-block">
                  <div class="scale-print-sign-line" aria-hidden="true"></div>
                  ${companyInfo.responsibleName ? `<p class="scale-print-sign-name">${displayName(companyInfo.responsibleName)}</p>` : '<p class="scale-print-sign-name scale-print-sign-name-empty">&nbsp;</p>'}
                </div>
              </div>
            </section>

            <section class="scale-print-bottom">
              <div class="scale-print-legend">
                <strong>Legenda</strong>
                <span><i class="print-swatch code-folga">F</i> Folga Semanal</span>
                <span><i class="print-swatch code-dom">D</i> Folga de Domingo</span>
                <span><i class="print-swatch code-ferias">FÉR</i> Férias</span>
                <span><i class="print-swatch code-co">CO</i> Compensação de Feriado</span>
                <span><i class="print-swatch code-ft">FT</i> Folga Trabalhada</span>
                <span><i class="print-swatch code-ho">HO</i> Home Office</span>
                <span><i class="print-swatch code-mm">MM</i> Manhã Manutenção</span>
                <span><i class="print-swatch code-tm">TM</i> Tarde Manutenção</span>
                <span><i class="print-swatch code-nm">NM</i> Noite Manutenção</span>
                <span><i class="print-swatch code-mr">MR</i> Manhã Recepção</span>
                <span><i class="print-swatch code-tr">TR</i> Tarde Recepção</span>
                <span><i class="print-swatch code-nr">NR</i> Noite Recepção</span>
                <span><i class="print-swatch code-atestado">AT</i> Atestado</span>
                <span><i class="print-swatch code-falta">FALTA</i> Falta</span>
              </div>
            </section>
          </section>
        </div>
      </article>
    `;
  }

  function setPeriodFromControls(container) {
    const year = Number(container.querySelector("#scaleYear").value);
    const month = Number(container.querySelector("#scaleMonth").value);
    scaleState.yearMonth = getYearMonth(year, month);
    scaleState.printMonthYear = formatMonthYear(scaleState.yearMonth);
    AppData.setEscalaSelectedYearMonth(scaleState.yearMonth);
  }

  function renderCurrent(container) {
    if (renderLock) {
      pendingRender = true;
      return;
    }
    render(container, scaleState.yearMonth);
  }

  // Copiar anterior / Limpar mês trabalham no RASCUNHO da edição: nada é
  // gravado até o "Salvar escala" (que exige a regra 5x2 cumprida).
  function copyPreviousScale() {
    const company = getViewCompany();
    const data = AppData.getCompanyData(company);
    const targetDays = AppData.getDaysInMonth(scaleState.yearMonth);
    const sourceDays = AppData.getDaysInMonth(previousMonth(scaleState.yearMonth));
    const sourceByDayNumber = new Map(sourceDays.map((day) => [day.slice(-2), day]));
    let copied = 0;

    data.employees.forEach((employee) => {
      targetDays.forEach((targetDay) => {
        const sourceDay = sourceByDayNumber.get(targetDay.slice(-2));
        if (!sourceDay) return;

        const sourceKey = `${employee.id}|${sourceDay}`;
        if (!Object.prototype.hasOwnProperty.call(data.manualScale, sourceKey)) return;
        const source = data.manualScale[sourceKey];
        const code = typeof source === "object" ? source?.code : source;
        // CO é a compensação de UM feriado: não se copia para outro mês.
        if (code === undefined || code === "CO") return;

        setDraftEntry(company, employee.id, targetDay, code);
        copied += 1;
      });
    });

    return copied;
  }

  function clearMonth() {
    const company = getViewCompany();
    const data = AppData.getCompanyData(company);
    const days = new Set(AppData.getDaysInMonth(scaleState.yearMonth));
    let removed = 0;

    // Rascunho deste mês volta ao automático.
    [...scaleState.draft.values()].forEach((entry) => {
      if (entry.company === company && days.has(entry.date)) {
        scaleState.draft.delete(draftKey(company, entry.employeeId, entry.date));
      }
    });
    Object.keys(data.manualScale).forEach((key) => {
      const [employeeId, date] = key.split("|");
      if (!days.has(date)) return;
      setDraftEntry(company, employeeId, date, "__AUTO__");
      removed += 1;
    });

    return removed;
  }

  /** Funcionários cobrados pela regra 5x2: todos da empresa, sem filtros de tela. */
  function employeesFor5x2(data) {
    const company = getViewCompany();
    return (data.employees || [])
      .filter((employee) => isActiveEmployee(employee) || inactiveVisibleForMonth(employee, scaleState.yearMonth))
      .map((employee) => ({ ...employee, _scaleCompany: company }));
  }

  function validate5x2(data) {
    if (!window.Scale5x2) return { enforced: false, weeks: [], violations: [] };
    return window.Scale5x2.validateMonth({
      yearMonth: scaleState.yearMonth,
      employees: employeesFor5x2(data),
      getCode: (employee, date) => effectiveScaleCode(employee, date, data)
    });
  }

  /**
   * "Folgas no mês: X de 9" na linha do funcionário (desde 2026-12-01, pedido do
   * usuário). Só nos meses do Termo Aditivo CCT 2026/2027 (dez/2026 a
   * mar/2027). Mesma fonte do aviso mensal (Scale5x2.evaluateFlexMonth) e lê o
   * RASCUNHO — muda enquanto se edita. Só exibição: nada é gravado.
   */
  /**
   * Folgas no mês (Termo Aditivo) de um funcionário: { text, state, title } ou
   * null fora do termo. `getCode` define a fonte dos códigos (tela usa o
   * rascunho da edição; impressão usa o gravado, igual às células impressas).
   */
  function monthlyRestInfo(employee, getCode) {
    const S = window.Scale5x2;
    if (!S?.evaluateFlexMonth || !S.isFlexMonth(scaleState.yearMonth)) return null;
    let result;
    try {
      result = S.evaluateFlexMonth(employee, scaleState.yearMonth, getCode);
    } catch (error) {
      return null;
    }
    if (result.exempt) {
      return { text: "Folgas: dispensado", state: "info", title: `Folgas no mês: dispensado (${result.reason})` };
    }
    const total = result.restDays + result.paidFolgas;
    const enforced = S.isMonthlyEnforced(scaleState.yearMonth);
    const state = !enforced ? "info" : result.missing ? "bad" : "ok";
    const ft = result.paidFolgas ? ` (${result.paidFolgas} FT)` : "";
    const proportional = result.required !== result.base;
    const parts = [
      `Folgas no mês: ${total} de ${result.required}`,
      `${result.restDays} F/D` + (result.paidFolgas ? ` + ${result.paidFolgas} folga(s) trabalhada(s) (FT)` : ""),
      proportional ? `mínimo proporcional a ${result.eligibleDays} dia(s) elegível(is) (cheio: ${result.base})` : "",
      result.ignoredPaidFolgas.length ? `${result.ignoredPaidFolgas.length} FT fora da regra da cl. 7ª (não conta)` : "",
      !enforced ? "dezembro/2026: mês de transição, não cobrado" : result.missing ? `falta(m) ${result.missing}` : "mínimo cumprido",
      "Termo Aditivo CCT 2026/2027, cl. 6ª"
    ].filter(Boolean);
    return { text: `Folgas: ${total} de ${result.required}${proportional ? "*" : ""}${ft}`, state, title: parts.join(" · ") };
  }

  function monthlyRestBadge(employee, data) {
    const info = monthlyRestInfo(employee, (emp, date) => effectiveScaleCode(emp, date, data));
    if (!info) return "";
    return `<small class="scale-month-rest scale-month-rest-${info.state}" title="${esc(info.title)}">${esc(info.text)}</small>`;
  }

  /** Linha "Folgas: X de N" abaixo do nome na escala IMPRESSA (só no termo). */
  function printMonthlyRest(employee, data) {
    const info = monthlyRestInfo(employee, (emp, date) => AppData.getScaleCode(emp, date, data));
    return info ? `<small class="print-emp-rest print-emp-rest-${info.state}">${esc(info.text)}</small>` : "";
  }

  function groupViolations(result) {
    const company = getViewCompany();
    const map = new Map();
    (result?.violations || []).forEach((item) => {
      const key = `${company}|${item.employeeId}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    });
    return map;
  }

  function render5x2Banner(result) {
    if (!window.Scale5x2) return "";
    const firstWeek = window.Scale5x2.firstEnforcedMonday();
    // Termo aditivo CCT 2026/2027 (cl. 6ª e 7ª): total mensal no lugar das 2 folgas por semana.
    if (result.mode === "monthly") {
      const S = window.Scale5x2;
      const intro = `<strong>Folgas do mês (Termo Aditivo CCT 2026/2027, cl. 6ª):</strong>`;
      if (!result.enforced) {
        return `<div class="scale-5x2-banner scale-5x2-info">${intro} de ${esc(AppData.formatDateBR(S.FLEX_START))} a ${esc(AppData.formatDateBR(S.FLEX_END))} as folgas podem ser distribuídas livremente no mês, com no máximo ${S.FLEX_MAX_CONSECUTIVE_WORK_DAYS} dias seguidos de trabalho. O total mensal (9 folgas; 8 em fevereiro) é cobrado a partir de janeiro/2027 — dezembro/2026 é mês de transição (2 folgas semanais só a partir de 16/12).</div>`;
      }
      const total = result.violations.length;
      return total
        ? `<div class="scale-5x2-banner scale-5x2-bad">${intro} ${total} funcionário(s) abaixo de ${result.required} folgas (F, D ou 1 FT por semana na Alta Temporada). Só aviso — não impede salvar.</div>`
        : `<div class="scale-5x2-banner scale-5x2-ok">${intro} todos os funcionários com ${result.required} folgas no mês (F, D ou 1 FT por semana na Alta Temporada).</div>`;
    }
    if (!result.enforced) {
      if (scaleState.yearMonth < "2026-11") return "";
      return `<div class="scale-5x2-banner scale-5x2-info"><strong>Escala 5x2 (EC 141/2026):</strong> a partir da semana de ${esc(AppData.formatDateBR(firstWeek))} cada funcionário precisa de 2 folgas (F ou D) por semana. Este mês ainda não é cobrado.</div>`;
    }
    const total = result.violations.length;
    const people = new Set(result.violations.map((item) => item.employeeId)).size;
    return total
      ? `<div class="scale-5x2-banner scale-5x2-bad"><strong>Escala 5x2:</strong> ${people} funcionário(s) sem as 2 folgas semanais (${total} semana(s)). Só aviso — não impede salvar.</div>`
      : `<div class="scale-5x2-banner scale-5x2-ok"><strong>Escala 5x2:</strong> todos os funcionários com 2 folgas semanais nas semanas cobradas deste mês.</div>`;
  }

  /**
   * Alerta (não bloqueia): dias seguidos sem folga acima do limite — 6 na
   * vigência do termo aditivo (cl. 6ª, II), 5 fora dela (folga no 6º dia).
   */
  function validateConsecutive(data) {
    if (!window.Scale5x2?.consecutiveWorkAlerts) return [];
    return window.Scale5x2.consecutiveWorkAlerts({
      yearMonth: scaleState.yearMonth,
      employees: employeesFor5x2(data),
      getCode: (employee, date) => effectiveScaleCode(employee, date, data)
    });
  }

  function renderConsecutiveBanner(alerts) {
    if (!alerts.length) return "";
    const items = alerts
      .slice(0, 12)
      .map(
        (item) =>
          `<li><strong>${esc(displayName(item.employeeName))}</strong> — ${item.length} dias seguidos sem folga (${esc(AppData.formatDateBR(item.start))} a ${esc(AppData.formatDateBR(item.end))}); a folga deveria cair em ${esc(AppData.formatDateBR(item.sixthDay))}</li>`
      )
      .join("");
    const more = alerts.length > 12 ? `<li>… e mais ${alerts.length - 12} sequência(s).</li>` : "";
    const limit = Math.max(...alerts.map((item) => item.limit || 5));
    const title = limit >= 6
      ? `<strong>Atenção — máximo de ${limit} dias seguidos (Termo Aditivo CCT, cl. 6ª, II):</strong> a folga (F ou D) deve cair até o ${limit + 1}º dia; folga trabalhada (FT) conta como dia trabalhado (só aviso — não impede salvar).`
      : `<strong>Atenção — folga no 6º dia:</strong> trabalhar no máximo 5 dias seguidos; uma das 2 folgas semanais (F ou D) deve cair no 6º dia (só aviso — não impede salvar).`;
    return `<div class="scale-5x2-banner scale-overload-warn">${title}<ul>${items}${more}</ul></div>`;
  }

  /** Alerta (não bloqueia): mais de 2 do mesmo setor de folga no mesmo dia. */
  function renderSectorOverloadBanner(data, days) {
    if (!window.Scale5x2?.sectorDayOverload) return "";
    const list = window.Scale5x2.sectorDayOverload({
      days,
      employees: employeesFor5x2(data).filter((employee) => isActiveEmployee(employee)),
      sectorOf: (employee) => employee.department,
      getCode: (employee, date) => effectiveScaleCode(employee, date, data)
    });
    if (!list.length) return "";
    const items = list
      .slice(0, 12)
      .map(
        (item) =>
          `<li><strong>${esc(item.sector)}</strong> — ${esc(AppData.formatDateBR(item.date))}: ${item.count} de folga (${esc(item.names.map((name) => displayName(name)).join(", "))})</li>`
      )
      .join("");
    const more = list.length > 12 ? `<li>… e mais ${list.length - 12} dia(s).</li>` : "";
    return `<div class="scale-5x2-banner scale-overload-warn"><strong>Atenção:</strong> mais de 2 funcionários do mesmo setor de folga no mesmo dia (só aviso — não impede salvar).<ul>${items}${more}</ul></div>`;
  }

  /**
   * Regras de segurança (ScaleRules): posto com cobertura e domingos
   * intercalados. Avaliadas sobre o RASCUNHO, com todos os funcionários da
   * empresa (sem filtros de tela). Desde 2026-11-29 (pedido do usuário)
   * NENHUMA regra bloqueia o salvamento — todas são só alerta.
   */
  function validateScaleSafety(data) {
    const rules = window.ScaleRules;
    if (!rules?.validateCoverageForMonth) return { coverage: [], sundays: [], coverageAlerts: [] };
    const options = {
      yearMonth: scaleState.yearMonth,
      employees: employeesFor5x2(data),
      getCode: (employee, date) => effectiveScaleCode(employee, date, data)
    };
    const allCoverage = rules.validateCoverageForMonth(options);
    return {
      // Postos que antes bloqueavam (TR/TM/MR) — hoje só alerta.
      coverage: allCoverage.filter((item) => item.blocking !== false),
      sundays: rules.validateAlternatingSundaysForMonth(options),
      // Postos NM/NR (alerta desde a 20261129.03).
      coverageAlerts: allCoverage.filter((item) => item.blocking === false)
    };
  }

  /** Mensagens de domingos intercalados e cobertura dos postos TR/TM/MR (só alerta). */
  function safetyMessages(result) {
    return [...(result.sundays || []), ...(result.coverage || [])].map((item) => item.message);
  }

  function bannerList(messages, limit = 12) {
    const items = messages.slice(0, limit).map((message) => `<li>${esc(message)}</li>`).join("");
    const more = messages.length > limit ? `<li>… e mais ${messages.length - limit} pendência(s).</li>` : "";
    return `<ul>${items}${more}</ul>`;
  }

  function renderSafetyBanner(result) {
    const messages = safetyMessages(result);
    const alerts = (result.coverageAlerts || []).map((item) => item.message);
    let html = "";
    if (messages.length) {
      html += `<div class="scale-5x2-banner scale-5x2-bad"><strong>Atenção — cobertura / domingos intercalados (só aviso, não impede salvar):</strong>${bannerList(messages)}</div>`;
    }
    if (alerts.length) {
      html += `<div class="scale-5x2-banner scale-overload-warn scale-coverage-alert"><strong>Atenção — cobertura sem código (só aviso, não impede salvar):</strong>${bannerList(alerts)}</div>`;
    }
    return html;
  }

  /**
   * Salvar: grava SEMPRE o rascunho. Desde 2026-11-29 (pedido do usuário)
   * nenhuma regra bloqueia — 5x2, domingos intercalados, cobertura de posto e
   * folga no 6º dia são avaliadas sobre o rascunho e viram aviso na mensagem
   * de salvo (e nas faixas da tela).
   */
  function saveScaleDraft(container) {
    const company = getViewCompany();
    const data = AppData.getCompanyData(company);
    const result = validate5x2(data);
    const safety = validateScaleSafety(data);
    const consecutiveAlerts = validateConsecutive(data);

    // Só o que realmente difere do que está gravado.
    const entries = [...scaleState.draft.values()].filter((entry) => {
      const stored = AppData.getManualScaleEntry(entry.employeeId, entry.date, AppData.getCompanyData(entry.company));
      if (entry.code === "__AUTO__") return stored !== undefined;
      const storedCode = typeof stored === "object" ? stored?.code : stored;
      const storedLink = typeof stored === "object" ? stored?.linkedHolidayId || null : null;
      return storedCode !== entry.code || storedLink !== (entry.linkedHolidayId || null);
    });

    const byCompany = new Map();
    entries.forEach((entry) => {
      if (!byCompany.has(entry.company)) byCompany.set(entry.company, []);
      byCompany.get(entry.company).push(entry);
    });
    const warnings = [];
    let applied = 0;
    byCompany.forEach((list, entryCompany) => {
      const outcome = AppData.applyManualScaleBatch(list, entryCompany);
      applied += outcome.applied;
      warnings.push(...outcome.warnings);
    });

    discardDraft();
    renderCurrent(container);
    if (result.violations.length) {
      const people = new Set(result.violations.map((item) => item.employeeId)).size;
      warnings.push(
        result.mode === "monthly"
          ? `${people} funcionário(s) abaixo de ${result.required} folgas no mês — termo aditivo CCT (só aviso)`
          : `${people} funcionário(s) sem as 2 folgas semanais da 5x2 (só aviso)`
      );
    }
    if ((safety.sundays || []).length) {
      warnings.push(`${safety.sundays.length} pendência(s) de domingos intercalados (só aviso)`);
    }
    if ((safety.coverage || []).length) {
      warnings.push(`${safety.coverage.length} dia(s) sem cobertura nos postos ${[...new Set(safety.coverage.map((item) => item.coverageCode))].join("/")} (só aviso)`);
    }
    if ((safety.coverageAlerts || []).length) {
      const days = safety.coverageAlerts.length;
      warnings.push(`${days} dia(s) sem cobertura nos postos ${[...new Set(safety.coverageAlerts.map((item) => item.coverageCode))].join("/")} (só aviso)`);
    }
    if (consecutiveAlerts.length) {
      const people = new Set(consecutiveAlerts.map((item) => item.employeeId)).size;
      const limit = Math.max(...consecutiveAlerts.map((item) => item.limit || 5));
      warnings.push(`${people} funcionário(s) com mais de ${limit} dias seguidos sem folga — folga no ${limit + 1}º dia (só aviso)`);
    }
    if (warnings.length) {
      window.App?.toast?.(`Escala salva com avisos: ${warnings.join(" | ")}`, "warning", 8000);
    } else {
      window.App?.toast?.(
        applied ? `Escala salva (${applied} alteração(ões)).` : "Escala salva — nenhuma alteração pendente.",
        "success"
      );
    }
    return true;
  }

  function exportExcel(employees, days, data) {
    const rows = [
      ["Empresa", getViewCompany()],
      ["Competência", scaleState.yearMonth],
      [],
      ["Funcionário", "Cargo", "Setor", "Folga fixa", ...days.map((day) => `${day.slice(-2)} ${AppData.weekdayName(day).slice(0, 3)}`)]
    ];

    employees.forEach((employee) => {
      rows.push([
        employee.name,
        employee.role,
        employee.department,
        employee.fixedDay2 ? `${employee.fixedDay || "—"} + ${employee.fixedDay2}` : employee.fixedDay,
        ...days.map((day) => AppData.getScaleCode(employee, day, data))
      ]);
    });

    const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(";")).join("\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `escala-${getViewCompany()}-${scaleState.yearMonth}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function syncPrintStaticFields(container) {
    if (!container) return;

    const monthField = container.querySelector('[data-print-field="printMonthYear"]');
    const monthDisplay = container.querySelector(".scale-print-month-display");
    if (monthField && monthDisplay) monthDisplay.textContent = monthField.value;

    const issueField = container.querySelector('[data-print-field="printIssueDate"]');
    const issuePrint = container.querySelector(".scale-print-issue-print");
    if (issueField && issuePrint) {
      const parts = issueField.value.split("-");
      issuePrint.textContent =
        parts.length === 3 ? `Emissão: ${parts[2]}/${parts[1]}/${parts[0]}` : "Emissão: —";
    }

    const notesPrint = container.querySelector(".scale-print-notes-print");
    if (notesPrint) notesPrint.textContent = currentScaleNote();
  }

  // Auto-fit: garante que a escala caiba em UMA única página A4 paisagem
  // OCUPANDO A LARGURA INTEIRA DA FOLHA.
  //
  // A altura do quadro varia (número de funcionários e de setores); a largura,
  // não — são sempre 30/31 dias mais a coluna de nomes. Por isso o ajuste é
  // feito em duas partes:
  //
  //   1. fator de escala (`--scale-print-fit`): reduz o conteúdo até caber nos
  //      210mm de altura, sem cortar ninguém e sem 2ª página;
  //   2. compensação horizontal: o CSS (escala-print.css, bloco
  //      `#scalePrintContainer`) desenha a folha, as margens laterais e a coluna
  //      de nomes divididas pelo mesmo fator, e o `transform: scale(fator)`
  //      devolve tudo ao tamanho impresso pretendido. Sem isso, a redução
  //      vertical encolhia junto a largura e sobrava uma faixa branca à direita
  //      — quanto maior o quadro, maior a faixa. Como o encolhimento dependia do
  //      tamanho do quadro, Chez Pitu e Pengold saíam com colunas diferentes.
  //
  // Efeito: nome 26mm e coluna de dia ~8,9mm em QUALQUER quadro e nas duas
  // empresas. Só a altura das linhas e o corpo da fonte acompanham o fator —
  // que é o que de fato precisa ceder para caber na folha.
  function stretchPrintRows(area, scale, maxH, MM) {
    area.style.removeProperty("--scale-print-row-h");
    if (scale < 1) return;
    const rows = [...area.querySelectorAll(".scale-print-table tbody tr:not(.sector-row-print)")];
    if (!rows.length) return;
    const spare = maxH - area.scrollHeight;
    if (spare <= 2) return;
    const tallest = Math.max(...rows.map((tr) => tr.getBoundingClientRect().height));
    let target = Math.min(9 * MM, tallest + spare / rows.length);
    // Ponto fixo curto: a altura real pode passar do alvo (bordas/arredondamento).
    for (let round = 0; round < 4 && target > tallest; round += 1) {
      area.style.setProperty("--scale-print-row-h", `${target.toFixed(2)}px`);
      const over = area.scrollHeight - maxH;
      if (over <= 0) return;
      target -= over / rows.length + 0.5;
    }
    area.style.removeProperty("--scale-print-row-h");
  }

  function applyPrintFitScale(printContainer) {
    const area = printContainer?.querySelector(".scale-print-area");
    if (!area) return;

    const MM = 96 / 25.4; // px por mm @96dpi
    const pageH = 210 * MM;
    const safety = 6; // folga anti-corte (px) para arredondamentos do navegador
    const maxH = pageH - safety;

    // Libera a trava de altura/overflow da prévia para medir o conteúdo natural.
    const prev = {
      height: area.style.height,
      minHeight: area.style.minHeight,
      maxHeight: area.style.maxHeight,
      overflow: area.style.overflow,
      transform: area.style.transform
    };
    area.style.height = "auto";
    area.style.minHeight = "0";
    area.style.maxHeight = "none";
    area.style.overflow = "visible";
    area.style.transform = "none";

    // O fator entra na própria largura da folha (297mm ÷ fator), então mudar o
    // fator muda o conteúdo medido: alargar faz o texto quebrar menos linhas e
    // encurtar um pouco, o que permite um fator maior. Três rodadas de ponto
    // fixo bastam para estabilizar. `scrollHeight` é medida de layout — o
    // `transform` da folha não interfere.
    let scale = 1;
    let contentH = 0;
    for (let round = 0; round < 3; round += 1) {
      area.style.setProperty("--scale-print-fit", String(scale));
      contentH = area.scrollHeight;
      const next = Math.min(1, contentH > 0 ? maxH / contentH : 1);
      if (Math.abs(next - scale) < 0.001) { scale = next; break; }
      scale = next;
    }

    // Confere na largura final: se a última rodada deixou o conteúdo acima dos
    // 210mm, aperta o fator até caber. Melhor perder um pouco de corpo de letra
    // do que cortar funcionário ou gerar uma 2ª página.
    area.style.setProperty("--scale-print-fit", String(scale));
    contentH = area.scrollHeight;
    if (contentH > 0 && contentH * scale > maxH) scale = maxH / contentH;

    // Sobrou altura (quadro pequeno, fator 1): as linhas dos funcionários
    // crescem para usar a folha na vertical (2026-12-01), até 9mm cada. Mesmo
    // quadro → mesma altura nas duas empresas.
    stretchPrintRows(area, scale, maxH, MM);

    // Restaura o estado original (a escala é aplicada via CSS var, só na impressão).
    area.style.height = prev.height;
    area.style.minHeight = prev.minHeight;
    area.style.maxHeight = prev.maxHeight;
    area.style.overflow = prev.overflow;
    area.style.transform = prev.transform;

    area.style.setProperty("--scale-print-fit", String(scale));
    printContainer.style.setProperty("--scale-print-fit", String(scale));
  }

  function printScale(container) {
    flushScaleNotes();
    syncPrintStaticFields(container);

    const source = container?.querySelector(".scale-print-area");
    if (!source) {
      alert("Não foi possível gerar a impressão da escala. Tente abrir a pré-visualização e imprimir novamente.");
      return;
    }

    document.getElementById("scalePrintContainer")?.remove();
    document.getElementById("scale-print-page-override")?.remove();

    const printContainer = document.createElement("div");
    printContainer.id = "scalePrintContainer";
    printContainer.innerHTML = source.outerHTML;
    document.body.appendChild(printContainer);

    const pageStyle = document.createElement("style");
    pageStyle.id = "scale-print-page-override";
    pageStyle.textContent = "@page { size: A4 landscape; margin: 0; }";
    document.head.appendChild(pageStyle);

    // Calcula o fator de auto-fit ANTES de marcar o body para impressão.
    applyPrintFitScale(printContainer);
    fitPrintNotes(printContainer);

    document.body.classList.add("printing-scale");

    function cleanupPrint() {
      document.body.classList.remove("printing-scale");
      document.getElementById("scalePrintContainer")?.remove();
      document.getElementById("scale-print-page-override")?.remove();
      window.removeEventListener("afterprint", cleanupPrint);
    }

    window.addEventListener("afterprint", cleanupPrint);

    window.setTimeout(() => {
      // Garante que a logo (URL externa do Storage) esteja carregada antes do print.
      waitForImages(printContainer, 2000).then(() => {
        window.print();
        window.setTimeout(cleanupPrint, 500);
      });
    }, 200);
  }

  // Aguarda todas as imagens do nó terminarem de carregar (com timeout de segurança).
  function waitForImages(root, timeoutMs) {
    const imgs = [...(root?.querySelectorAll("img") || [])];
    const pending = imgs.filter((img) => !(img.complete && img.naturalWidth > 0));
    if (!pending.length) return Promise.resolve();
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve();
      };
      let left = pending.length;
      const tick = () => {
        left -= 1;
        if (left <= 0) finish();
      };
      pending.forEach((img) => {
        img.addEventListener("load", tick, { once: true });
        img.addEventListener("error", tick, { once: true });
      });
      window.setTimeout(finish, timeoutMs); // não trava a impressão se algo falhar
    });
  }

  function bindPrintFields(container) {
    container.querySelectorAll(".scale-print-field").forEach((field) => {
      if (!field.dataset.printField) return; // observações: ver bindScaleNotes
      field.addEventListener("input", () => {
        scaleState[field.dataset.printField] = field.value;
        if (field.dataset.printField === "printIssueDate") {
          container.querySelectorAll('[data-print-field="printIssueDate"]').forEach((dateField) => {
            if (dateField !== field) dateField.value = field.value;
          });
        }
        if (field.dataset.printField === "printMonthYear") {
          const monthDisplay = container.querySelector(".scale-print-month-display");
          if (monthDisplay) monthDisplay.textContent = field.value;
        }
      });
    });
  }

  function bindEvents(container, employees, days, data) {
    window.CompanyUI?.bindToolbar?.(container, "escala", (nextCompany) => {
      if (AppData.isPageCompanyAll(nextCompany)) return;
      if (nextCompany === getViewCompany()) return;
      if (!confirmLeaveEdit()) {
        renderCurrent(container);
        return;
      }
      scaleLog("change company", nextCompany);
      lastCompanySwitchAt = Date.now();
      window.clearTimeout(container._scaleSearchTimer);
      window.clearTimeout(syncRefreshTimer);
      setViewCompany(nextCompany);
      scaleState.department = "todos";
      scaleState.printSector = "";
      scaleState.search = "";
      renderCurrent(container);
    });

    container.querySelector("#scaleMonth").addEventListener("change", () => {
      if (!confirmLeaveEdit()) {
        renderCurrent(container);
        return;
      }
      setPeriodFromControls(container);
      scheduleMonthIntegrations(scaleState.yearMonth);
      renderCurrent(container);
    });

    container.querySelector("#scaleYear").addEventListener("change", () => {
      if (!confirmLeaveEdit()) {
        renderCurrent(container);
        return;
      }
      setPeriodFromControls(container);
      scheduleMonthIntegrations(scaleState.yearMonth);
      renderCurrent(container);
    });

    container.querySelector("#scaleDepartment").addEventListener("change", (event) => {
      scaleState.department = event.target.value;
      scaleState.printSector = event.target.value === "todos" ? "" : event.target.value;
      renderCurrent(container);
    });

    container.querySelector("#scaleSearch").addEventListener("input", (event) => {
      scaleState.search = event.target.value;
      window.clearTimeout(container._scaleSearchTimer);
      container._scaleSearchTimer = window.setTimeout(() => renderCurrent(container), 150);
    });

    // Aviso (2026-12-06, só aviso — nunca bloqueia): feriado escolhido para o
    // CO ainda não tinha acontecido no dia. Fonte única no AppData.
    function coFutureHolidayWarning(holiday, coDate, eligible) {
      return AppData.compensationBeforeHolidayWarning(holiday, coDate, (eligible || []).map((opt) => opt.holiday), "co");
    }

    function showCoHolidayPicker(cell, employeeId, date, scaleCompany) {
      document.getElementById("coHolidayPicker")?.remove();

      const resolvedEmployeeId = String(employeeId || "").trim();
      if (!resolvedEmployeeId) {
        window.App?.toast?.("Funcionário inválido para vincular CO.", "error");
        return;
      }

      const data = AppData.getCompanyData(scaleCompany || getViewCompany());
      const employee = (data.employees || []).find((entry) => entry.id === resolvedEmployeeId);
      if (!employee) {
        window.App?.toast?.("Funcionário não encontrado no cadastro desta empresa.", "error");
        return;
      }

      const employeeLabel = employee.name || resolvedEmployeeId;
      const currentEntry = AppData.getManualScaleEntry(resolvedEmployeeId, date, data);
      const currentLinkedId = typeof currentEntry === "object" ? currentEntry.linkedHolidayId : null;

      const eligible = AppData.getAvailableCoHolidayOptions(resolvedEmployeeId, date, {
        company: scaleCompany || getViewCompany(),
        data
      });

      const holidayOpts = eligible.length
        ? eligible
            .map(
              ({ holiday, status }) =>
                `<option value="${esc(holiday.id)}" ${holiday.id === currentLinkedId ? "selected" : ""}>${esc(
                  holiday.name || holiday.date
                )} (${esc(AppData.formatDateBR(holiday.date))}) — ${esc(status.label)}${
                  holiday.date > date ? " — ainda não aconteceu" : ""
                }</option>`
            )
            .join("")
        : `<option value="" disabled selected>Nenhum feriado pendente para este funcionário</option>`;

      const selectAttrs = eligible.length
        ? 'required'
        : 'disabled';

      const picker = document.createElement("div");
      picker.id = "coHolidayPicker";
      picker.className = "co-holiday-picker";
      picker.innerHTML = `
        <p class="co-picker-title">Feriado trabalhado — CO</p>
        <p class="co-picker-hint">Funcionário: <strong>${esc(displayName(employeeLabel))}</strong></p>
        <p class="co-picker-hint">Selecione um feriado pendente ou vencido deste funcionário (Controle de Feriados):</p>
        <select id="coHolidaySelect" class="co-picker-select" ${selectAttrs}>
          ${eligible.length ? `<option value="" disabled ${currentLinkedId ? "" : "selected"}>— Selecione o feriado —</option>` : ""}
          ${holidayOpts}
        </select>
        ${eligible.length ? "" : `<p class="co-picker-hint">Este funcionário não possui feriados trabalhados pendentes.</p>`}
        <p id="coPickerWarning" class="co-picker-warning" role="alert" hidden></p>
        <div class="co-picker-actions">
          <button id="coPickerCancel" class="secondary btn-sm" type="button">Cancelar CO</button>
          <button id="coPickerConfirm" class="primary btn-sm" type="button" ${eligible.length ? "" : "disabled"}>Confirmar CO</button>
        </div>
      `;

      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop";
      const wrapper = document.createElement("div");
      wrapper.className = "modal-center";
      wrapper.appendChild(picker);
      backdrop.appendChild(wrapper);
      document.body.appendChild(backdrop);

      let detachOutsideClick = null;

      const holidaySelect = picker.querySelector("#coHolidaySelect");
      const warningEl = picker.querySelector("#coPickerWarning");
      const selectedHoliday = () => (eligible.find((opt) => opt.holiday.id === holidaySelect.value) || {}).holiday || null;
      const updateWarning = () => {
        const msg = coFutureHolidayWarning(selectedHoliday(), date, eligible);
        warningEl.textContent = msg;
        warningEl.hidden = !msg;
      };
      holidaySelect.addEventListener("change", updateWarning);
      updateWarning();

      // Edição em rascunho: cancelar/fechar só desfaz a escolha na tela; o CO
      // escolhido entra no rascunho e só vincula o feriado no "Salvar escala".
      picker.querySelector("#coPickerCancel").addEventListener("click", () => {
        detachOutsideClick?.();
        backdrop.remove();
        renderCurrent(container);
      });

      picker.querySelector("#coPickerConfirm").addEventListener("click", () => {
        if (!eligible.length) {
          detachOutsideClick?.();
          backdrop.remove();
          renderCurrent(container);
          return;
        }

        const linkedId = picker.querySelector("#coHolidaySelect").value || null;
        if (!linkedId) {
          window.App?.toast?.("Selecione o feriado pendente deste funcionário.", "warning");
          return;
        }

        const futureWarning = coFutureHolidayWarning(selectedHoliday(), date, eligible);
        detachOutsideClick?.();
        backdrop.remove();
        setDraftEntry(scaleCompany || getViewCompany(), resolvedEmployeeId, date, "CO", linkedId);
        renderCurrent(container);
        if (futureWarning) window.App?.toast?.(futureWarning, "warning");
      });

      setTimeout(() => {
        const outsideClick = (e) => {
          if (!wrapper.contains(e.target)) {
            detachOutsideClick?.();
            backdrop.remove();
            renderCurrent(container);
          }
        };
        detachOutsideClick = () => document.removeEventListener("mousedown", outsideClick);
        document.addEventListener("mousedown", outsideClick);
      }, 0);
    }

    var RANGE_CODES = new Set(["ATESTADO", "FÉRIAS", "LICENÇA", "FALTA", "SUSPENSÃO"]);

    function showDateRangePicker(employeeId, date, code, scaleCompany) {
      document.getElementById("dateRangePicker")?.remove();

      var data = AppData.getCompanyData(scaleCompany || getViewCompany());
      var emp = (data.employees || []).find(function (e) { return e.id === employeeId; });
      var empName = emp ? emp.name : employeeId;

      var labels = {
        "ATESTADO": "Atestado",
        "FÉRIAS": "Férias",
        "LICENÇA": "Licença",
        "FALTA": "Falta",
        "SUSPENSÃO": "Suspensão"
      };
      var label = labels[code] || code;

      var picker = document.createElement("div");
      picker.id = "dateRangePicker";
      picker.className = "co-holiday-picker";
      picker.innerHTML =
        '<p class="co-picker-title">' + esc(label) + '</p>' +
        '<p class="co-picker-hint">Funcionário: <strong>' + esc(empName) + '</strong></p>' +
        '<div style="display:flex;gap:12px;margin:12px 0">' +
          '<label style="flex:1;display:flex;flex-direction:column;gap:4px;font-size:0.85rem;font-weight:600">Data Início' +
            '<input type="date" id="rangeStartDate" class="field-select" value="' + date + '">' +
          '</label>' +
          '<label style="flex:1;display:flex;flex-direction:column;gap:4px;font-size:0.85rem;font-weight:600">Data Fim' +
            '<input type="date" id="rangeEndDate" class="field-select" value="' + date + '">' +
          '</label>' +
        '</div>' +
        '<div class="co-picker-actions">' +
          '<button id="rangePickerCancel" class="secondary btn-sm" type="button">Cancelar</button>' +
          '<button id="rangePickerConfirm" class="primary btn-sm" type="button">Confirmar</button>' +
        '</div>';

      var backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop";
      var wrapper = document.createElement("div");
      wrapper.className = "modal-center";
      wrapper.appendChild(picker);
      backdrop.appendChild(wrapper);
      document.body.appendChild(backdrop);

      picker.querySelector("#rangePickerCancel").addEventListener("click", function () {
        detachOutsideClick?.();
        backdrop.remove();
        renderCurrent(container);
      });

      picker.querySelector("#rangePickerConfirm").addEventListener("click", function () {
        var startStr = picker.querySelector("#rangeStartDate").value;
        var endStr = picker.querySelector("#rangeEndDate").value;
        if (!startStr || !endStr) { alert("Preencha as duas datas."); return; }
        if (endStr < startStr) { alert("Data fim não pode ser anterior à data início."); return; }

        detachOutsideClick?.();
        backdrop.remove();

        if (code === "FÉRIAS") {
          AppData.addVacation(
            { employeeId: employeeId, startDate: startStr, endDate: endStr, note: "" },
            scaleCompany
          );
          renderCurrent(container);
          window.App.renderCurrent();
          if (window.App?.toast) {
            window.App.toast(
              "Férias registradas de " +
                AppData.formatDateBR(startStr) +
                " a " +
                AppData.formatDateBR(endStr) +
                ".",
              "success",
              3000
            );
          }
          return;
        }

        // Rascunho: os dias entram na edição e só são gravados no "Salvar escala".
        var count = 0;
        var dayStr = startStr;
        while (dayStr <= endStr) {
          setDraftEntry(scaleCompany || getViewCompany(), employeeId, dayStr, code);
          dayStr = window.Scale5x2 ? window.Scale5x2.addDays(dayStr, 1) : new Date(new Date(dayStr + "T12:00:00").getTime() + 86400000).toISOString().slice(0, 10);
          count++;
        }
        renderCurrent(container);
        if (window.App?.toast) window.App.toast(label + " marcado(a) em " + count + " dia(s) — clique em Salvar escala para gravar.", "info", 3500);
      });

      var detachOutsideClick = null;
      setTimeout(function () {
        var outsideClick = function (e) {
          if (!wrapper.contains(e.target)) {
            detachOutsideClick?.();
            backdrop.remove();
            renderCurrent(container);
          }
        };
        detachOutsideClick = function () {
          document.removeEventListener("mousedown", outsideClick);
        };
        document.addEventListener("mousedown", outsideClick);
      }, 0);
    }

    function showAbsencePopup(employeeId, date, employeeName, company) {
      var existing = document.getElementById("scaleAbsencePopup");
      if (existing) existing.remove();

      var TYPES = [
        "Atestado médico",
        "Licença maternidade",
        "Licença paternidade",
        "Licença INSS / Afastamento",
        "Licença não remunerada",
        "Falta justificada",
        "Outro"
      ];
      var typesHTML = TYPES.map(function (t) {
        return '<option value="' + esc(t) + '">' + esc(t) + '</option>';
      }).join("");

      var html =
        '<div class="popup-overlay" id="scaleAbsencePopup">' +
          '<div class="popup-card">' +
            '<div class="popup-header">' +
              '<h3>Registrar Ausência</h3>' +
              '<button class="popup-close" id="absPopupClose" type="button">\u2715</button>' +
            '</div>' +
            '<form id="scaleAbsenceForm" class="popup-form">' +
              '<label class="popup-field">Funcionário' +
                '<input type="text" value="' + esc(employeeName) + '" readonly class="field-readonly">' +
              '</label>' +
              '<label class="popup-field">Tipo de ausência' +
                '<select name="absType" required>' + typesHTML + '</select>' +
              '</label>' +
              '<div class="popup-grid">' +
                '<label class="popup-field">Início' +
                  '<input type="date" name="absStartDate" required value="' + date + '">' +
                '</label>' +
                '<label class="popup-field">Fim' +
                  '<input type="date" name="absEndDate" required value="' + date + '">' +
                '</label>' +
                '<label class="popup-field">Dias' +
                  '<input type="number" name="absDays" min="1" step="1" value="1">' +
                '</label>' +
                '<label class="popup-field">CID <small>(Opcional)</small>' +
                  '<input name="absCid" placeholder="Ex.: Z00.0" autocomplete="off">' +
                '</label>' +
              '</div>' +
              '<label class="popup-field">Observação' +
                '<textarea name="absNote" rows="2"></textarea>' +
              '</label>' +
              '<div class="popup-actions">' +
                '<button type="button" class="btn btn-cancel" id="absPopupCancel">Cancelar</button>' +
                '<button type="submit" class="btn btn-primary">Salvar</button>' +
              '</div>' +
            '</form>' +
          '</div>' +
        '</div>';

      document.body.insertAdjacentHTML("beforeend", html);
      var popup = document.getElementById("scaleAbsencePopup");
      var form = document.getElementById("scaleAbsenceForm");

      var startInput = form.querySelector('[name="absStartDate"]');
      var endInput = form.querySelector('[name="absEndDate"]');
      var daysInput = form.querySelector('[name="absDays"]');

      function syncDays() {
        if (startInput.value && endInput.value && endInput.value >= startInput.value) {
          var d1 = new Date(startInput.value + "T00:00:00");
          var d2 = new Date(endInput.value + "T00:00:00");
          daysInput.value = Math.round((d2 - d1) / 86400000) + 1;
        }
      }
      startInput.addEventListener("change", syncDays);
      endInput.addEventListener("change", syncDays);

      function closePopup() { popup.remove(); }
      document.getElementById("absPopupClose").addEventListener("click", closePopup);
      document.getElementById("absPopupCancel").addEventListener("click", closePopup);
      popup.addEventListener("click", function (e) { if (e.target === popup) closePopup(); });

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var fd = new FormData(form);
        if (fd.get("absEndDate") < fd.get("absStartDate")) {
          alert("A data final não pode ser anterior à data inicial.");
          return;
        }
        AppData.addAbsence({
          employeeId: employeeId,
          type: fd.get("absType"),
          startDate: fd.get("absStartDate"),
          endDate: fd.get("absEndDate"),
          cid: fd.get("absCid") || "",
          note: fd.get("absNote") || ""
        });
        closePopup();
        window.App?.toast?.("Ausência registrada.", "success");
        renderCurrent(container);
        window.App.renderCurrent();
      });
    }

    container.querySelectorAll(".scale-select").forEach((select) => {
      select.addEventListener("change", () => {
        const scaleCompany = select.dataset.scaleCompany || getViewCompany();
        if (select.value === "CO") {
          showCoHolidayPicker(
            select.closest(".scale-cell"),
            select.dataset.employee,
            select.dataset.date,
            scaleCompany
          );
        } else if (RANGE_CODES.has(select.value)) {
          showDateRangePicker(
            select.dataset.employee,
            select.dataset.date,
            select.value,
            scaleCompany
          );
        } else {
          setDraftEntry(scaleCompany, select.dataset.employee, select.dataset.date, select.value);
          renderCurrent(container);
        }
      });

      var cell = select.closest(".scale-cell");
      cell.addEventListener("click", () => {
        select.focus();
      });

      cell.addEventListener("dblclick", (e) => {
        e.preventDefault();
        if (!scaleState.editing || select.disabled) return;
        var code = select.value === "__AUTO__" ? "" : select.value;
        if (!code || code === "" || code === "FOLGA" || code === "DOM") {
          var empId = select.dataset.employee;
          var date = select.dataset.date;
          var scaleCompany = select.dataset.scaleCompany || getViewCompany();
          var data = AppData.getCompanyData(scaleCompany);
          var emp = data.employees.find(function (emp) { return emp.id === empId; });
          var empName = emp ? emp.name : empId;
          showAbsencePopup(empId, date, empName, scaleCompany);
        }
      });
    });

    container.querySelector("#editScale")?.addEventListener("click", () => {
      scaleState.editing = true;
      scaleState.draft.clear();
      scaleState.previewVisible = false;
      renderCurrent(container);
    });

    container.querySelector("#cancelScaleEdit")?.addEventListener("click", () => {
      if (!confirmLeaveEdit()) return;
      renderCurrent(container);
    });

    container.querySelector("#saveScale")?.addEventListener("click", () => {
      saveScaleDraft(container);
    });

    container.querySelector("#copyPreviousScale")?.addEventListener("click", () => {
      const copied = copyPreviousScale();
      window.App?.toast?.(
        `${copied} marcação(ões) copiada(s) da escala anterior para a edição — clique em Salvar escala para gravar.`,
        "info",
        4000
      );
      renderCurrent(container);
    });

    container.querySelector("#clearScaleMonth")?.addEventListener("click", () => {
      if (!confirm("Limpar todas as alterações manuais deste mês na edição? Folgas fixas, férias e ausências são preservadas. Nada é gravado até clicar em Salvar escala.")) return;
      const removed = clearMonth();
      window.App?.toast?.(`${removed} marcação(ões) manual(is) voltam ao automático na edição.`, "info", 4000);
      renderCurrent(container);
    });

    container.querySelector("#exportScaleExcel")?.addEventListener("click", () => {
      exportExcel(employees, days, data);
    });

    container.querySelector("#previewScalePrint")?.addEventListener("click", async () => {
      scaleState.previewVisible = true;
      await ensureLogoForActiveCompany();
      renderCurrent(container);
      container.querySelector(".scale-print-preview-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    container.querySelector("#printScale")?.addEventListener("click", async () => {
      scaleState.previewVisible = true;
      await ensureLogoForActiveCompany();
      renderCurrent(container);
      printScale(container);
    });

    container.querySelector("#closeScalePreview")?.addEventListener("click", () => {
      scaleState.previewVisible = false;
      renderCurrent(container);
    });

    bindPrintFields(container);
    bindScaleNotes(container);
  }

  function render(container, currentMonth = scaleState.yearMonth) {
    if (renderLock) {
      pendingRender = true;
      return;
    }
    renderLock = true;
    const t0 = SCALE_DEBUG ? performance.now() : 0;

    try {
      scaleState.yearMonth = currentMonth;
      if (!AppData.state.companies[scaleState.viewCompany]) {
        scaleState.viewCompany = AppData.getPrimaryPageCompany("escala");
      }
      AppData.setEscalaSelectedYearMonth(scaleState.yearMonth, { save: false });

      const viewCompany = getViewCompany();
      scaleLog("render start", viewCompany, scaleState.yearMonth);

      if (window.ScaleRules?.getCoveragePrincipalStatus) {
        try {
          window.ScaleRules.getCoveragePrincipalStatus(AppData.state);
        } catch (bindError) {
          console.warn("[Escala] Vínculo de principais:", bindError);
        }
      }

      const data = AppData.ensureCompanyDataShape(viewCompany);
      if (!data) throw new Error(`Dados da empresa "${viewCompany}" indisponíveis.`);
      ensureValidDepartment(data);
      syncPrintDefaults(data);
      const employees = getFilteredEmployees(data);
      const days = AppData.getDaysInMonth(scaleState.yearMonth);
      const coverageAlerts = getAlertsForView();
      const alertLookups = buildAlertLookups(coverageAlerts);
      const absenceConflicts = collectAbsenceConflicts(data, employees, days);
      const rule5x2 = validate5x2(data);
      const violationsByEmployee = groupViolations(rule5x2);

      container.innerHTML = `
        ${renderCoverageAlerts(coverageAlerts)}
        ${renderAbsenceConflictAlerts(absenceConflicts)}
        ${renderCompensationConflictAlerts(collectCompensationConflicts(data, days))}
        <article class="card scale-card card-compact ${companyClass()}">
          <div class="card-header card-header-compact scale-card-header">
            <div>
              <p class="eyebrow">Escala mensal</p>
              <h2>${formatMonthYear(scaleState.yearMonth)}</h2>
            </div>
          </div>
          ${renderToolbar(data)}
          ${render5x2Banner(rule5x2)}
          ${renderSafetyBanner(validateScaleSafety(data))}
          ${renderConsecutiveBanner(validateConsecutive(data))}
          ${renderSectorOverloadBanner(data, days)}
          ${renderStats(employees, days, data, coverageAlerts.length)}
          <details class="scale-legend-details">
            <summary>Legenda de códigos</summary>
            <div class="legend legend-compact">${renderLegend()}</div>
          </details>
          ${renderScaleTable(data, employees, days, alertLookups, violationsByEmployee)}
          ${renderScaleNotesEditor()}
        </article>
        ${renderPrintArea(data, employees, days)}
      `;

      bindEvents(container, employees, days, data);
      bindStickyScaleHeader(container);
      if (SCALE_DEBUG) scaleLog("render done", (performance.now() - t0).toFixed(0) + "ms", employees.length, "func.");
    } catch (error) {
      console.error("[Escala] Falha ao renderizar:", error);
      container.innerHTML = `
        <section id="scaleCoveragePanel" class="scale-coverage-alerts scale-coverage-error-block">
          <h3>Alertas de cobertura</h3>
          <p><strong>Não foi possível carregar a escala.</strong> ${esc(error.message)}</p>
          <p class="help-text">Atualize com Ctrl+F5. Se persistir, verifique o cadastro de funcionários.</p>
        </section>
      `;
    } finally {
      renderLock = false;
      if (pendingRender) {
        pendingRender = false;
        window.requestAnimationFrame(() => render(container, scaleState.yearMonth));
      }
    }
  }

  // ── Cabeçalho de datas sempre visível (2026-12-01) ─────────────────────
  // O cabeçalho já é `sticky` dentro da caixa da escala (rolagem interna).
  // Ao rolar a PÁGINA (.app-content), a caixa inteira sobe e o cabeçalho
  // sumiria; aqui ele é deslocado (translateY) para ficar colado no topo da
  // área visível enquanto houver linha da escala embaixo dele, e sai junto com
  // a última linha. Só visual — não toca em dados. Impressão usa outra tabela.
  let stickyHeadScroller = null;
  let stickyHeadFrame = 0;

  function computeStickyHeadShift(viewTop, wrapTop, wrapBottom, lastRowBottom, headHeight) {
    const shift = viewTop - wrapTop;
    if (!(shift > 0)) return 0;
    const limit = Math.min(wrapBottom, lastRowBottom) - wrapTop - headHeight;
    return Math.max(0, Math.min(shift, limit));
  }

  function updateStickyScaleHeader() {
    stickyHeadFrame = 0;
    const wrap = document.querySelector("#escala .scale-wrap-compact");
    const table = wrap?.querySelector("table.scale-table-compact");
    const thead = table?.tHead;
    if (!wrap || !thead) return;
    const scroller = document.querySelector(".app-content");
    const viewTop = scroller ? scroller.getBoundingClientRect().top : 0;
    const wrapRect = wrap.getBoundingClientRect();
    const rows = table.tBodies[0]?.rows;
    const lastRow = rows && rows.length ? rows[rows.length - 1] : null;
    const lastRowBottom = lastRow ? lastRow.getBoundingClientRect().bottom : wrapRect.top;
    const shift = computeStickyHeadShift(viewTop, wrapRect.top, wrapRect.bottom, lastRowBottom, thead.offsetHeight);
    table.style.setProperty("--scale-head-shift", `${Math.round(shift)}px`);
    table.classList.toggle("scale-head-floating", shift > 0);
  }

  function scheduleStickyScaleHeader() {
    if (!stickyHeadFrame) stickyHeadFrame = window.requestAnimationFrame(updateStickyScaleHeader);
  }

  function bindStickyScaleHeader(container) {
    const scroller = document.querySelector(".app-content");
    if (scroller && stickyHeadScroller !== scroller) {
      scroller.addEventListener("scroll", scheduleStickyScaleHeader, { passive: true });
      window.addEventListener("resize", scheduleStickyScaleHeader, { passive: true });
      stickyHeadScroller = scroller;
    }
    const wrap = container.querySelector(".scale-wrap-compact");
    if (wrap) wrap.addEventListener("scroll", scheduleStickyScaleHeader, { passive: true });
    scheduleStickyScaleHeader();
  }

  function softRefreshFromSync() {
    const container = document.getElementById("escala");
    if (!container) return;
    if (renderLock) {
      pendingRender = true;
      return;
    }
    if (Date.now() - lastCompanySwitchAt < 600) return;

    window.clearTimeout(syncRefreshTimer);
    syncRefreshTimer = window.setTimeout(() => {
      if (renderLock) {
        pendingRender = true;
        return;
      }
      // Digitando a observação: não redesenha agora (perderia o foco/cursor).
      if (document.activeElement?.matches?.("[data-scale-notes]")) {
        softRefreshFromSync();
        return;
      }
      const nextCompany = AppData.getPrimaryPageCompany("escala");
      scaleState.viewCompany = nextCompany;
      scaleLog("softRefreshFromSync", scaleState.viewCompany);
      renderCurrent(container);
    }, 250);
  }

  // Fechar/recarregar a página com alterações não salvas na escala: avisa.
  window.addEventListener("beforeunload", (event) => {
    if (scaleState.editing && hasDraftChanges()) {
      event.preventDefault();
      event.returnValue = "";
    }
  });

  window.EscalaModule = {
    render,
    softRefreshFromSync,
    getViewCompany,
    isEditing: () => scaleState.editing,
    hasUnsavedChanges: () => scaleState.editing && hasDraftChanges(),
    discardEdit: () => discardDraft(),
    computeStickyHeadShift
  };
})();
