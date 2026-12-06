(function () {
  const filterState = {
    quickView: "registros",
    search: "",
    employeeId: "todos",
    holidayId: "todos",
    department: "todos",
    status: "todos",
    prazo: "todos",
    compDateFrom: "",
    compDateTo: "",
    // Vínculos de funcionário inativo ficam fora da tela por padrão. Aqui entram
    // apenas os ids marcados no seletor "Mostrar funcionários inativos".
    visibleInactiveIds: new Set()
  };

  let searchDelegationReady = false;

  function esc(value) {
    return window.App?.escapeHTML(value) || String(value ?? "");
  }

  function formatDateBR(isoDate) {
    return AppData.formatDateBR(isoDate);
  }

  // Tipos de feriado. "Vale para" padrão: feriado de lei (nacional/estadual/
  // municipal) e de convenção coletiva (categoria) vale para TODAS as empresas;
  // "interno" só para a empresa da aba. (2026-11-17: antes todo feriado novo
  // ficava só na empresa da aba e a outra empresa não o enxergava.)
  const HOLIDAY_TYPES = [
    { value: "nacional", label: "Nacional", allCompanies: true },
    { value: "estadual", label: "Estadual", allCompanies: true },
    { value: "municipal", label: "Municipal", allCompanies: true },
    { value: "categoria", label: "Categoria (CCT)", allCompanies: true },
    { value: "interno", label: "Interno", allCompanies: false }
  ];

  function holidayTypeLabel(type) {
    return HOLIDAY_TYPES.find((item) => item.value === type)?.label || String(type || "");
  }

  function holidayTypeOptions(selected = "nacional") {
    return HOLIDAY_TYPES.map(
      (item) => `<option value="${item.value}" ${item.value === selected ? "selected" : ""}>${item.label}</option>`
    ).join("");
  }

  function defaultScopeForType(type) {
    const def = HOLIDAY_TYPES.find((item) => item.value === type);
    return def && !def.allCompanies ? AppData.getActiveCompany() : "ambas";
  }

  /** Empresas que ainda NÃO têm este feriado (data + nome) cadastrado. */
  function companiesMissingHoliday(date, name) {
    const key = AppData.normalizeSearchText(name);
    return AppData.getCompanies().filter(
      (company) =>
        !AppData.listRegisteredHolidays(company).some(
          (item) => item.date === date && AppData.normalizeSearchText(item.name) === key
        )
    );
  }

  function alertLabel(daysLeft) {
    if (daysLeft < 0) return "Vencido";
    if (daysLeft <= 5) return "Faltam 5 dias";
    if (daysLeft <= 10) return "Faltam 10 dias";
    if (daysLeft <= 20) return "Faltam 20 dias";
    return "No prazo";
  }

  function resolveLineStatus(line) {
    const workedItem = line.workedItem || null;
    const holidayDate = line.holiday?.date;
    if (!workedItem || !holidayDate) {
      if (line.daysLeft < 0) return { key: "vencido", label: "Vencido", daysLeft: line.daysLeft };
      return { key: "pendente", label: "Pendente", daysLeft: line.daysLeft };
    }
    return AppData.resolveWorkedHolidayStatus(workedItem, holidayDate);
  }

  function statusKey(line) {
    return resolveLineStatus(line).key;
  }

  function statusLabel(line) {
    return resolveLineStatus(line).label;
  }

  function statusClass(line) {
    const key = statusKey(line);
    if (key === "compensado") return "success";
    if (key === "agendado") return "info";
    if (key === "vencido") return "danger";
    if (key === "pendente") return "warning";
    return "warning";
  }

  function alertClass(daysLeft) {
    if (daysLeft < 0) return "danger";
    if (daysLeft <= 5) return "danger";
    if (daysLeft <= 20) return "warning";
    return "success";
  }

  /** Tons da barra de prazo: azul >20d, amarelo 11–20, laranja 6–10, laranja intenso 1–5, vermelho vencido. */
  function progressBarTone(line) {
    const key = statusKey(line);
    if (key === "compensado") return "progress-tone-success";
    if (key === "agendado") return "progress-tone-info";

    const daysLeft = line.daysLeft;
    if (daysLeft < 0) return "progress-tone-danger";
    if (daysLeft <= 5) return "progress-tone-orange-strong";
    if (daysLeft <= 10) return "progress-tone-orange";
    if (daysLeft <= 20) return "progress-tone-yellow";
    return "progress-tone-blue";
  }

  function progressBarWidth(line) {
    if (statusKey(line) === "compensado") return 100;
    if (line.daysLeft < 0) return 100;
    return Math.max(
      0,
      Math.min(
        100,
        Math.round(
          ((AppData.HOLIDAY_COMPENSATION_DAYS - line.daysLeft) / AppData.HOLIDAY_COMPENSATION_DAYS) * 100
        )
      )
    );
  }

  function progressBarHint(line) {
    const key = statusKey(line);
    if (key === "compensado") return "Compensado";
    if (key === "agendado") return `Agendado · ${alertLabel(line.daysLeft)}`;
    return alertLabel(line.daysLeft);
  }

  function getEmployee(employeeId, data) {
    return data.employees.find((employee) => employee.id === employeeId);
  }

  /**
   * Alerta "Escala indica folga": o funcionário está vinculado como tendo
   * trabalhado no feriado, mas a escala daquele dia diz que não trabalhou
   * (FOLGA, DOM, FÉRIAS, atestado...). Acontece quando a folga foi trocada
   * depois do vínculo automático — que só CRIA vínculo, nunca remove. Só
   * avisa: quem decide é o usuário, pelo "Excluir vínculo". Meses sem escala
   * preenchida não alertam (o padrão do cadastro ali não é confiável).
   * Retorna o código da escala ("" quando não há conflito).
   */
  function scaleOffCodeOnHoliday(employee, date, data) {
    if (!employee || !date || !window.ScaleRules) return "";
    if (!ScaleRules.monthHasScaleData(String(date).slice(0, 7), data)) return "";
    const code = AppData.getScaleCode(employee, date, data);
    if (ScaleRules.isScaleCodeWorked(code, AppData.state)) return "";
    return String(code || "").trim() || "não trabalhado";
  }

  function buildLines(data, companyKey) {
    const companyLabel = companyKey || AppData.getPrimaryPageCompany("feriados");
    // Fase 3A — Filtrar feriados deletados (soft delete)
    return (data.holidays || [])
      .filter((h) => !h.isDeleted)
      .flatMap((holiday) => {
        const dueDate = AppData.getHolidayCompensationDueDate(holiday.date);
        const today = AppData.todayISO();

      if (!holiday.workedEmployees?.length) {
        const daysLeft = AppData.diffDays(today, dueDate);
        return [
          {
            holiday,
            employee: null,
            employeeName: "Nenhum funcionário marcado",
            department: "",
            compensationDate: "",
            dueDate,
            daysLeft,
            workedItem: null,
            company: companyLabel
          }
        ];
      }

      return holiday.workedEmployees
        // Fonte única compartilhada com o modal CO: só vínculos visíveis no Histórico
        // oficial (descarta, p.ex., feriado anterior à admissão do funcionário).
        .filter((item) => AppData.isWorkedEntryVisibleInHistory(holiday, item, data))
        .map((item) => {
          const employee = getEmployee(item.employeeId, data);
          AppData.syncWorkedEmployeeStatus(item, holiday.date);
          const resolved = AppData.resolveWorkedHolidayStatus(item, holiday.date, today);
          return {
            holiday,
            employee,
            // Só marca como inativo quem existe no cadastro e está com status
            // Inativo. Vínculo órfão (funcionário não encontrado) continua
            // visível — é dado a corrigir, não alguém desligado.
            employeeInactive: Boolean(employee) && !AppData.isEmployeeActive(employee),
            employeeId: item.employeeId,
            scaleOffCode: scaleOffCodeOnHoliday(employee, holiday.date, data),
            employeeName: employee?.name || "Funcionário não encontrado",
            department: employee?.department || "",
            compensationDate: item.compensationDate || "",
            scheduledCoDate: item.scheduledCoDate || item.compensationDate || "",
            dueDate,
            daysLeft: resolved.daysLeft,
            workedItem: item,
            company: companyLabel
          };
        });
    });
  }

  /**
   * Regra de visibilidade: o Controle de Feriados mostra apenas funcionários
   * ativos. Um inativo só reaparece se marcado no seletor "Mostrar funcionários
   * inativos". O vínculo continua na base — muda apenas o que a tela exibe.
   *
   * Aplicado logo depois de buildLines, para que os contadores do topo, os
   * filtros e a tabela enxerguem exatamente o mesmo conjunto de linhas.
   */
  function applyInactiveVisibility(lines) {
    return lines.filter((line) => {
      if (!line.employeeInactive) return true;
      return filterState.visibleInactiveIds.has(line.employeeId);
    });
  }

  function buildVisibleLines(data, companyKey) {
    return applyInactiveVisibility(buildLines(data, companyKey));
  }

  /**
   * Inativos que têm vínculo de feriado nesta empresa — os únicos que o seletor
   * tem como trazer de volta à tela. Um inativo sem vínculo nenhum não entra na
   * lista porque marcá-lo não mudaria nada.
   */
  function inactiveEmployeesWithLinks(lines, data) {
    const ids = new Set(lines.filter((line) => line.employeeInactive).map((line) => line.employeeId));
    return (data.employees || []).filter((employee) => ids.has(employee.id));
  }

  function renderInactiveToggle(lines, data) {
    const inactives = inactiveEmployeesWithLinks(lines, data);
    const visibleCount = inactives.filter((employee) => filterState.visibleInactiveIds.has(employee.id)).length;
    return (
      window.InactiveEmployeesUI?.toggleButtonHTML({
        id: "openInactiveHolidayEmployees",
        total: inactives.length,
        visibleCount,
        // Mesma altura dos botões vizinhos desta toolbar (que não usam btn-sm).
        className: "secondary"
      }) || ""
    );
  }

  function openInactiveEmployeesPicker() {
    const company = AppData.getPrimaryPageCompany("feriados");
    const data = AppData.getCompanyData(company);
    const inactives = inactiveEmployeesWithLinks(buildLines(data, company), data);
    window.InactiveEmployeesUI?.openPicker({
      employees: inactives,
      visibleIds: filterState.visibleInactiveIds,
      contextLabel: `Controle de feriados · ${company}`,
      onApply: (chosen) => {
        filterState.visibleInactiveIds = chosen;
        window.App.renderCurrent();
      }
    });
  }

  function hasActiveFilters() {
    return (
      filterState.quickView !== "registros" ||
      Boolean(String(filterState.search || "").trim()) ||
      filterState.employeeId !== "todos" ||
      filterState.holidayId !== "todos" ||
      filterState.department !== "todos" ||
      filterState.status !== "todos" ||
      filterState.prazo !== "todos" ||
      Boolean(filterState.compDateFrom) ||
      Boolean(filterState.compDateTo)
    );
  }

  function matchesQuickView(line) {
    if (filterState.quickView === "registros") return true;
    if (!line.workedItem) return false;
    const key = statusKey(line);
    if (filterState.quickView === "pendentes") return key === "pendente";
    if (filterState.quickView === "agendados") return key === "agendado";
    if (filterState.quickView === "compensados") return key === "compensado";
    if (filterState.quickView === "vencidos") return key === "vencido";
    if (filterState.quickView === "alertas") {
      return (key === "pendente" || key === "agendado") && line.daysLeft <= 20;
    }
    if (filterState.quickView === "escalaFolga") return Boolean(line.scaleOffCode);
    return true;
  }

  function setQuickView(view) {
    filterState.quickView = view;
    const statusMap = {
      pendentes: "pendente",
      agendados: "agendado",
      compensados: "compensado",
      vencidos: "vencido",
      alertas: "alerta20",
      registros: "todos"
    };
    filterState.status = statusMap[view] || "todos";
  }

  function matchesSearch(line, search) {
    if (!search) return true;
    const normalizedSearch = AppData.normalizeSearchText(search);
    if (!normalizedSearch) return true;

    const haystack = AppData.normalizeSearchText(
      [
        line.employeeName,
        line.holiday?.name,
        line.department,
        line.company,
        line.holiday?.date,
        line.dueDate,
        line.compensationDate,
        line.scheduledCoDate,
        statusLabel(line),
        line.workedItem?.status,
        line.workedItem?.origin
      ].join(" ")
    );

    const tokens = normalizedSearch.split(/\s+/).filter(Boolean);
    return tokens.every((token) => haystack.includes(token));
  }

  function matchesStatusFilter(line) {
    if (filterState.status === "todos") return true;
    const key = statusKey(line);
    if (filterState.status === key) return true;
    if (filterState.status === "alerta20") {
      return (key === "pendente" || key === "agendado") && line.daysLeft <= 20 && line.daysLeft > 10;
    }
    if (filterState.status === "alerta10") {
      return (key === "pendente" || key === "agendado") && line.daysLeft <= 10 && line.daysLeft > 5;
    }
    if (filterState.status === "alerta5") {
      return (key === "pendente" || key === "agendado") && line.daysLeft <= 5 && line.daysLeft >= 0;
    }
    return false;
  }

  function matchesPrazoFilter(line) {
    if (filterState.prazo === "todos") return true;
    const d = line.daysLeft;
    const key = statusKey(line);
    switch (filterState.prazo) {
      case "vencido": return key === "vencido" || (key !== "compensado" && d < 0);
      case "5dias": return key !== "compensado" && d >= 0 && d <= 5;
      case "10dias": return key !== "compensado" && d > 5 && d <= 10;
      case "20dias": return key !== "compensado" && d > 10 && d <= 20;
      case "noprazo": return key !== "compensado" && d > 20;
      case "compensado": return key === "compensado";
      default: return true;
    }
  }

  function matchesCompDateFilter(line) {
    var cd = line.compensationDate || line.scheduledCoDate || "";
    if (filterState.compDateFrom && (!cd || cd < filterState.compDateFrom)) return false;
    if (filterState.compDateTo && (!cd || cd > filterState.compDateTo)) return false;
    return true;
  }

  function applyFilters(lines) {
    return lines.filter((line) => {
      if (!matchesQuickView(line)) return false;
      if (!matchesSearch(line, filterState.search)) return false;
      if (filterState.employeeId !== "todos" && line.employeeId !== filterState.employeeId) return false;
      if (filterState.holidayId !== "todos" && line.holiday.id !== filterState.holidayId) return false;
      if (filterState.department !== "todos" && line.department !== filterState.department) return false;
      if (!matchesStatusFilter(line)) return false;
      if (!matchesPrazoFilter(line)) return false;
      if (!matchesCompDateFilter(line)) return false;
      return true;
    });
  }

  function options(items, selected, label) {
    return [`<option value="todos">${label}</option>`].concat(
      items.map((item) => `<option value="${esc(item.value)}" ${item.value === selected ? "selected" : ""}>${esc(item.label)}</option>`)
    ).join("");
  }

  function employeeCheckboxes(employees) {
    if (!employees.length) return `<p class="help-text">Cadastre funcionários ativos para lançar feriados trabalhados.</p>`;
    return employees
      .map(
        (employee) => `
      <label class="check-line">
        <input type="checkbox" name="workedEmployees" value="${employee.id}">
        ${esc(employee.name)}
      </label>
    `
      )
      .join("");
  }

  // REGRA DE SEGURANÇA (2026-11-30): operador e data/hora em que a data de
  // compensação foi informada (só aparece onde há compensação informada).
  function formatStamp(ms) {
    const value = Number(ms);
    if (!Number.isFinite(value) || value <= 0) return "";
    return new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  }

  function workedAuditNotes(item) {
    if (!item) return { compensation: "" };
    let compensation = "";
    if (item.compensationAt) {
      const verb = item.compensationAction === "removida" ? "Removida" : item.compensationAction === "alterada" ? "Alterada" : "Lançada";
      compensation = `<small class="help-text worked-audit">${verb} por ${esc(item.compensationBy || "—")} em ${esc(formatStamp(item.compensationAt))}${item.compensationVia ? ` · ${esc(item.compensationVia)}` : ""}</small>`;
    } else if (AppData.workedLinkCompensationDate(item)) {
      compensation = `<small class="help-text worked-audit muted">Operador não registrado (lançamento anterior a 30/11/2026)</small>`;
    }
    return { compensation };
  }

  // DATA ÚNICA (2026-11-30): aviso das datas de compensação repetidas já
  // gravadas (mesmo dia compensando 2 feriados). Só aviso — corrigir caso a caso.
  function renderDuplicateCompensationAlert(data) {
    const duplicates = AppData.findDuplicateCompensationDates?.(data) || [];
    if (!duplicates.length) return "";
    const items = duplicates
      .map((dup) => {
        const holidays = dup.holidays
          .map((h) => `${esc(h.name)} (${formatDateBR(h.date)}${h.fromScale ? ", CO da escala" : ""})`)
          .join(" e ");
        return `<li><strong>${esc(dup.employeeName)}</strong> — ${formatDateBR(dup.date)}: ${holidays}</li>`;
      })
      .join("");
    return `
      <article class="card card-compact duplicate-comp-alert" data-duplicate-comp-alert>
        <details>
          <summary><strong>⚠ Mesma data de compensação em 2 feriados: ${duplicates.length} caso(s)</strong> — cada dia compensa um só feriado; informe a data certa do outro.</summary>
          <ul>${items}</ul>
        </details>
      </article>
    `;
  }

  function rows(lines, context = {}) {
    if (!lines.length) {
      if (context.totalHolidays === 0) {
        return `<tr><td colspan="8">Nenhum feriado cadastrado. Use <strong>Cadastrar feriado</strong> ou importe dados.</td></tr>`;
      }
      if (context.hasActiveFilter) {
        return `<tr><td colspan="8">Nenhum resultado para os filtros informados.</td></tr>`;
      }
      return `<tr><td colspan="8">Nenhum registro na tabela.</td></tr>`;
    }

    return lines
      .map((line) => {
        const status = statusLabel(line);
        const badgeClass = statusClass(line);
        const progress = progressBarWidth(line);
        const progressTone = progressBarTone(line);
        const compensationDisplay = line.compensationDate ? formatDateBR(line.compensationDate) : "—";
        const auditNotes = workedAuditNotes(line.workedItem);
        const originNote = line.workedItem?.origin
          ? `<small class="help-text">${esc(line.workedItem.origin)}</small>`
          : "";
        // Inativo só chega aqui quando o usuário pediu para exibi-lo; a marca
        // deixa claro que aquela linha é de alguém desligado.
        const inactiveNote = line.employeeInactive ? `<span class="pill muted">Inativo</span>` : "";
        const scaleOffNote = line.scaleOffCode
          ? `<span class="pill danger scale-off-pill" title="A escala deste dia marca &quot;${esc(line.scaleOffCode)}&quot;: o funcionário não aparece como tendo trabalhado. Se ele folgou no feriado (troca de folga), use Excluir vínculo; se trabalhou, corrija a escala.">Escala: ${esc(line.scaleOffCode)}</span>`
          : "";
        return `
        <tr${line.scaleOffCode ? ' class="is-scale-off"' : ""}>
          <td>${esc(line.employeeName)}${inactiveNote}${scaleOffNote}${originNote}</td>
          <td>${esc(line.holiday.name)}</td>
          <td>${esc(line.department || "-")} / ${esc(line.company)}</td>
          <td>${formatDateBR(line.holiday.date)}</td>
          <td>
            <strong>${formatDateBR(line.dueDate)}</strong>
            <div class="progress-bar ${progressTone}" aria-label="Progresso do prazo: ${esc(progressBarHint(line))}">
              <span style="width: ${progress}%"></span>
            </div>
            <small class="progress-hint ${progressTone}">${esc(progressBarHint(line))}</small>
          </td>
          <td>${compensationDisplay}${auditNotes.compensation}</td>
          <td><span class="pill ${badgeClass}">${status}</span></td>
          <td class="actions holiday-actions">
            ${line.employeeId && statusKey(line) === "compensado"
              ? `<input class="compact-date" type="date" value="${esc(line.compensationDate)}" disabled title="Feriado já compensado — regra imutável"><small class="help-text" title="${esc(AppData.COMPENSATED_LINK_LOCKED_MESSAGE)}">🔒 Compensado</small>`
              : `${line.employeeId ? `<input class="compact-date" type="date" data-compensation-date="${line.holiday.id}|${line.employeeId}" value="${esc(line.compensationDate)}" title="Data de compensação">` : ""}
            ${line.employeeId ? `<button class="link-button danger" data-unlink-holiday="${line.holiday.id}|${line.employeeId}" type="button">Excluir vínculo</button>` : ""}`}
          </td>
        </tr>
      `;
      })
      .join("");
  }

  function renderFilters(data) {
    // Só ativos — mais os inativos que o usuário mandou exibir, senão o filtro
    // não teria como selecionar quem está na tela.
    const employees = data.employees
      .filter(
        (employee) =>
          AppData.isEmployeeActive(employee) || filterState.visibleInactiveIds.has(employee.id)
      )
      .map((employee) => ({
        value: employee.id,
        label: AppData.isEmployeeActive(employee) ? employee.name : `${employee.name} (inativo)`
      }));
    // Filtro "Feriado": cada feriado uma única vez — ignora soft-deletados e
    // deduplica por nome + data (defensivo, mesmo antes do dedup persistir).
    const seenHolidayKeys = new Set();
    const holidays = data.holidays
      .filter((holiday) => !holiday.isDeleted)
      .filter((holiday) => {
        const key = `${holiday.date}|${AppData.normalizeSearchText(holiday.name)}`;
        if (seenHolidayKeys.has(key)) return false;
        seenHolidayKeys.add(key);
        return true;
      })
      .map((holiday) => ({ value: holiday.id, label: holiday.name }));
    const departments = [...new Set(data.employees.map((employee) => employee.department).filter(Boolean))]
      .sort()
      .map((department) => ({ value: department, label: department }));
    const statuses = [
      { value: "pendente", label: "Pendente" },
      { value: "agendado", label: "Agendado" },
      { value: "compensado", label: "Compensado" },
      { value: "vencido", label: "Vencido" },
      { value: "alerta20", label: "Alerta 20 dias" },
      { value: "alerta10", label: "Alerta 10 dias" },
      { value: "alerta5", label: "Alerta 5 dias" }
    ];

    const prazos = [
      { value: "noprazo", label: "No prazo (>20 dias)" },
      { value: "20dias", label: "Faltam 11–20 dias" },
      { value: "10dias", label: "Faltam 6–10 dias" },
      { value: "5dias", label: "Faltam ≤5 dias" },
      { value: "vencido", label: "Vencido" },
      { value: "compensado", label: "Compensado" }
    ];

    return `
      <div class="filter-panel filter-panel-compact" data-holiday-filters>
        <label class="full">Buscar
          <input id="holidaySearch" type="text" autocomplete="off" value="${esc(filterState.search)}" placeholder="Nome do funcionário, feriado, setor, empresa, data ou status">
        </label>
        <label>Funcionário<select id="holidayEmployeeFilter">${options(employees, filterState.employeeId, "Todos")}</select></label>
        <label>Feriado<select id="holidayNameFilter">${options(holidays, filterState.holidayId, "Todos")}</select></label>
        <label>Setor<select id="holidayDepartmentFilter">${options(departments, filterState.department, "Todos")}</select></label>
        <label>Status<select id="holidayStatusFilter">${options(statuses, filterState.status, "Todos")}</select></label>
        <label>Prazo / Progresso<select id="holidayPrazoFilter">${options(prazos, filterState.prazo, "Todos")}</select></label>
        <label>Comp. prev. de<input id="holidayCompDateFrom" type="date" value="${esc(filterState.compDateFrom)}"></label>
        <label>Comp. prev. até<input id="holidayCompDateTo" type="date" value="${esc(filterState.compDateTo)}"></label>
        <button id="clearHolidayFilters" class="secondary btn-sm" type="button">Limpar</button>
      </div>
    `;
  }

  function renderAlerts(lines) {
    const alerts = lines
      .filter((line) => {
        const key = statusKey(line);
        return (key === "pendente" || key === "agendado") && line.daysLeft <= 20;
      })
      .sort((a, b) => a.daysLeft - b.daysLeft);

    if (!alerts.length) {
      return `<div class="empty-state compact"><strong>Nenhum alerta de vencimento.</strong></div>`;
    }

    return `<ul class="clean-list">${alerts
      .map(
        (line) => `
      <li>
        <strong>${esc(line.employeeName)}</strong>
        <span>${esc(line.holiday.name)} · ${formatDateBR(line.dueDate)} · <span class="pill ${alertClass(line.daysLeft)}">${alertLabel(line.daysLeft)}</span></span>
      </li>
    `
      )
      .join("")}</ul>`;
  }

  function computeStatsFromLines(allLines) {
    const stats = { pending: 0, agendado: 0, compensado: 0, vencido: 0, deadlineAlerts: 0, scaleOff: 0 };
    allLines.forEach(function (line) {
      if (!line.workedItem) return;
      if (line.scaleOffCode) stats.scaleOff += 1;
      var key = statusKey(line);
      if (key === "pendente") stats.pending += 1;
      if (key === "agendado") stats.agendado += 1;
      if (key === "compensado") stats.compensado += 1;
      if (key === "vencido") stats.vencido += 1;
      if ((key === "pendente" || key === "agendado") && line.daysLeft <= 20) {
        stats.deadlineAlerts += 1;
      }
    });
    return stats;
  }

  function renderQuickNav(allLines, lineStats, autoPendingCount) {
    const q = filterState.quickView;
    const items = [
      { id: "registros", label: "Registros", count: allLines.length, chipClass: "" },
      { id: "pendentes", label: "Pendentes", count: lineStats.pending, chipClass: "" },
      { id: "agendados", label: "Agendados", count: lineStats.agendado, chipClass: "chip-info" },
      { id: "compensados", label: "Compensados", count: lineStats.compensado, chipClass: "" },
      { id: "vencidos", label: "Vencidos", count: lineStats.vencido, chipClass: "chip-danger" },
      { id: "alertas", label: "Alertas prazo", count: lineStats.deadlineAlerts, chipClass: "" },
      {
        id: "escalaFolga",
        label: "Escala indica folga",
        count: lineStats.scaleOff,
        chipClass: lineStats.scaleOff ? "chip-danger" : "",
        title: "Vinculados como tendo trabalhado, mas a escala do dia marca folga — verificar e, se for o caso, Excluir vínculo"
      }
    ];
    return items
      .map(
        (item) => `
      <button
        type="button"
        class="stat-chip feriados-nav-chip ${item.chipClass} ${q === item.id ? "is-active" : ""}"
        data-feriados-view="${item.id}"${item.title ? ` title="${esc(item.title)}"` : ""}
      >
        <span>${item.label}</span>
        <strong>${item.count}</strong>
      </button>
    `
      )
      .concat(
        `<article class="stat-chip" title="Pendências automáticas na escala"><span>Auto escala</span><strong>${autoPendingCount}</strong></article>`
      )
      .join("");
  }

  function updateQuickNavActive(container) {
    const q = filterState.quickView;
    container.querySelectorAll("[data-feriados-view]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.feriadosView === q);
    });
  }

  function refreshTable(container) {
    const company = AppData.getPrimaryPageCompany("feriados");
    const data = AppData.getCompanyData(company);
    const allLines = buildVisibleLines(data, company);
    const filteredLines = applyFilters(allLines);
    const tbody = container.querySelector("[data-holiday-tbody]");
    if (tbody) {
      tbody.innerHTML = rows(filteredLines, {
        totalHolidays: (data.holidays || []).length,
        hasActiveFilter: hasActiveFilters()
      });
    }

    updateQuickNavActive(container);
    bindTableActions(container);
  }

  /**
   * "Imprimir / PDF": abre a janela de opções (conteúdo e formato) sobre
   * exatamente as linhas que a tabela mostra (mesmos filtros). Somente
   * leitura — a montagem vive em js/feriados-report.js.
   */
  function printHolidayReport() {
    if (!window.FeriadosReport) {
      alert("Módulo de relatório não carregado. Recarregue a página.");
      return;
    }
    const company = AppData.getPrimaryPageCompany("feriados");
    const data = AppData.getCompanyData(company);
    window.FeriadosReport.openPrintOptions({
      company,
      data,
      lines: applyFilters(buildVisibleLines(data, company)),
      filters: { ...filterState, visibleInactiveIds: new Set(filterState.visibleInactiveIds) },
      resolveStatus: resolveLineStatus
    });
  }

  function setCompensationDate(holidayId, employeeId, compensationDate) {
    const data = AppData.getCompanyData(AppData.getPrimaryPageCompany("feriados"));
    const holiday = data.holidays.find((item) => item.id === holidayId);
    if (!holiday) return { ok: true };

    const workedEmployee = AppData.resolveWorkedEmployeeEntry(data, employeeId, holiday);
    if (!workedEmployee) return { ok: true };

    // REGRA IMUTÁVEL (2026-11-30): compensação já tirada não é apagada nem trocada.
    if (AppData.isWorkedLinkCompensated?.(workedEmployee, holiday.date)) {
      const message = AppData.COMPENSATED_LINK_LOCKED_MESSAGE;
      window.App?.toast?.(message, "warning", 8000);
      return { ok: false, blocked: true, message };
    }

    // REGRA FIXA (2026-11-23): a mesma data não compensa dois feriados diferentes.
    if (compensationDate) {
      const conflict = AppData.findCompensationDateConflict(data, employeeId, compensationDate, {
        excludeHolidayId: holiday.id
      });
      if (conflict) {
        const message = AppData.compensationDateConflictMessage(compensationDate, conflict);
        window.App?.toast?.(message, "warning", 8000);
        return { ok: false, blocked: true, message };
      }
    }

    if (compensationDate && !AppData.isCompensationWithinDeadline(holiday.date, compensationDate)) {
      window.App?.toast?.(
        `Compensação agendada fora do prazo de ${AppData.HOLIDAY_COMPENSATION_DAYS} dias.`,
        "warning",
        5000
      );
    }

    const previousCompensation = AppData.workedLinkCompensationDate(workedEmployee);
    workedEmployee.compensationDate = compensationDate;
    workedEmployee.scheduledCoDate = compensationDate;
    workedEmployee.linkedFromScale = false;
    workedEmployee.scaleCoDate = "";
    AppData.syncWorkedEmployeeStatus(workedEmployee, holiday.date);
    AppData.stampWorkedCompensation(workedEmployee, previousCompensation, AppData.WORKED_VIA.feriados);
    AppData.saveState();

    // AVISO (2026-12-06, só aviso): feriado ainda não acontecido na data
    // informada. Sugere o homônimo pendente (sem data) deste funcionário.
    const pendentes = (data.holidays || []).filter((h) => {
      if (!h || h.id === holiday.id || h.isDeleted) return false;
      const row = (h.workedEmployees || []).find((w) => w && w.employeeId === workedEmployee.employeeId);
      return row && !AppData.workedLinkCompensationDate(row);
    });
    const futureWarning = AppData.compensationBeforeHolidayWarning?.(holiday, compensationDate, pendentes, "feriados");
    if (futureWarning) window.App?.toast?.(futureWarning, "warning", 10000);
    return { ok: true, warning: futureWarning || "" };
  }

  /**
   * Confirmação de "Excluir vínculo": nomeia funcionário, feriado e status, e
   * alerta em destaque quando o vínculo já tem compensação (Compensado /
   * Agendado / CO na escala) — é o histórico que mais dói perder.
   */
  function confirmUnlinkWorkedEmployee(company, holidayId, employeeId) {
    const data = AppData.getCompanyData(company);
    const holiday = (data.holidays || []).find((item) => item.id === holidayId);
    const item = (holiday?.workedEmployees || []).find((row) => row.employeeId === employeeId);
    if (!holiday || !item) return false;
    const employeeName = getEmployee(employeeId, data)?.name || "Funcionário não encontrado";
    // REGRA IMUTÁVEL (2026-11-30): feriado já compensado não se exclui.
    if (AppData.isWorkedLinkCompensated?.(item, holiday.date)) {
      alert(
        `${employeeName} — ${holiday.name} (${formatDateBR(holiday.date)})\n\n` +
          `${AppData.COMPENSATED_LINK_LOCKED_MESSAGE}` +
          (item.compensationDate ? `\nCompensado em ${formatDateBR(item.compensationDate)}.` : "")
      );
      return false;
    }
    const status = AppData.resolveWorkedHolidayStatus(item, holiday.date).label || item.status || "";
    const compensation = item.compensationDate ? ` · compensação ${formatDateBR(item.compensationDate)}` : "";
    const hasHistory = Boolean(item.compensationDate || item.linkedFromScale || /compensado|agendado/i.test(status));
    const msg =
      `Excluir o vínculo de ${employeeName}\n` +
      `com o feriado ${holiday.name} (${formatDateBR(holiday.date)})?\n\n` +
      `Situação: ${status}${compensation}` +
      (hasHistory
        ? `\n\nATENÇÃO: este vínculo já tem compensação registrada. Ele sairá do histórico do funcionário.`
        : "") +
      `\n\nO vínculo fica guardado na Lixeira e pode ser restaurado.`;
    return window.confirm(msg);
  }

  function showEditHolidayModal(holidayId, onDone) {
    document.getElementById("holidayEditPicker")?.remove();

    const data = AppData.getCompanyData(AppData.getPrimaryPageCompany("feriados"));
    const holiday = (data.holidays || []).find((item) => item.id === holidayId);
    if (!holiday) return;

    const picker = document.createElement("div");
    picker.id = "holidayEditPicker";
    picker.className = "co-holiday-picker";
    picker.innerHTML = `
      <p class="co-picker-title">Editar feriado</p>
      <p class="co-picker-hint">A alteração da data reflete para todos os funcionários vinculados a este feriado.</p>
      <div style="display:flex;flex-direction:column;gap:10px;margin:12px 0">
        <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;font-weight:600">
          Nome do feriado
          <input id="editHolidayName" class="field-select" value="${esc(holiday.name)}" autocomplete="off">
        </label>
        <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;font-weight:600">
          Data do feriado
          <input id="editHolidayDate" type="date" class="field-select" value="${esc(holiday.date)}">
        </label>
      </div>
      <div class="co-picker-actions">
        <button id="editHolidayCancel" class="secondary btn-sm" type="button">Cancelar</button>
        <button id="editHolidaySave" class="primary btn-sm" type="button">Salvar</button>
      </div>
    `;

    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    const wrapper = document.createElement("div");
    wrapper.className = "modal-center";
    wrapper.appendChild(picker);
    backdrop.appendChild(wrapper);
    document.body.appendChild(backdrop);

    picker.querySelector("#editHolidayCancel").addEventListener("click", () => {
      backdrop.remove();
    });

    picker.querySelector("#editHolidaySave").addEventListener("click", () => {
      const nextName = String(picker.querySelector("#editHolidayName").value || "").trim();
      const nextDate = String(picker.querySelector("#editHolidayDate").value || "").trim();
      if (!nextName || !nextDate) {
        alert("Preencha nome e data do feriado.");
        return;
      }
      AppData.updateHoliday(holidayId, { name: nextName, date: nextDate });
      backdrop.remove();
      window.App.renderCurrent();
      if (typeof onDone === "function") onDone();
    });

    setTimeout(() => {
      const outsideClick = (e) => {
        if (!wrapper.contains(e.target)) {
          backdrop.remove();
          document.removeEventListener("mousedown", outsideClick);
        }
      };
      document.addEventListener("mousedown", outsideClick);
    }, 0);
  }

  /**
   * Foca o Histórico do Controle de Feriados exatamente no vínculo existente
   * (mesmo feriado + mesmo funcionário), para o usuário ver onde ele está.
   */
  function focusExistingLink(existing) {
    filterState.quickView = "registros";
    filterState.status = "todos";
    filterState.prazo = "todos";
    filterState.search = "";
    filterState.department = "todos";
    filterState.compDateFrom = "";
    filterState.compDateTo = "";
    filterState.holidayId = existing.holidayId || "todos";
    filterState.employeeId = existing.employeeId || "todos";
    window.App?.renderCurrent?.();
  }

  /**
   * Diálogo "Vínculo já existente": mostra onde o vínculo está (feriado, data,
   * status, origem, compensação) e oferece "Ver vínculo existente" (foca o
   * Histórico). Substitui o antigo bloqueio sem explicação.
   */
  function showExistingLinkDialog(existing, note) {
    document.getElementById("existingLinkDialog")?.remove();
    const fmt = (d) => (d ? formatDateBR(d) : "—");

    const picker = document.createElement("div");
    picker.id = "existingLinkDialog";
    picker.className = "co-holiday-picker";
    picker.innerHTML = `
      <p class="co-picker-title">Vínculo já existente</p>
      <p class="co-picker-hint">Este funcionário já está vinculado a este feriado. Vínculo atual:</p>
      <ul style="list-style:none;margin:12px 0;padding:0;display:flex;flex-direction:column;gap:6px;font-size:0.85rem">
        <li><strong>Feriado:</strong> ${esc(existing.holidayName)}</li>
        <li><strong>Data trabalhada:</strong> ${esc(fmt(existing.holidayDate))}</li>
        <li><strong>Status:</strong> ${esc(existing.status)}</li>
        <li><strong>Origem:</strong> ${esc(existing.origin)}</li>
        <li><strong>Compensação:</strong> ${esc(fmt(existing.compensationDate))}</li>
      </ul>
      ${note ? `<p style="font-size:0.8rem;color:var(--text-muted,#888);margin:0 0 6px">${esc(note)}</p>` : ""}
      <div class="co-picker-actions">
        <button id="existingLinkClose" class="secondary btn-sm" type="button">Fechar</button>
        <button id="existingLinkView" class="primary btn-sm" type="button">Ver vínculo existente</button>
      </div>
    `;

    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    const wrapper = document.createElement("div");
    wrapper.className = "modal-center";
    wrapper.appendChild(picker);
    backdrop.appendChild(wrapper);
    document.body.appendChild(backdrop);

    const close = () => backdrop.remove();
    picker.querySelector("#existingLinkClose").addEventListener("click", close);
    picker.querySelector("#existingLinkView").addEventListener("click", () => {
      close();
      focusExistingLink(existing);
    });
  }

  /**
   * Trata o retorno de addManualWorkedEmployee de forma única para os 3 pontos
   * de vínculo manual:
   *  - ok:true  → fecha modal, atualiza tabela e mostra toast (já visível no Histórico).
   *  - bloqueado com detalhes (Agendado/Compensado) → diálogo "Ver vínculo existente".
   *  - erro genérico → alerta.
   */
  function handleManualLinkResult(result, { container, close } = {}) {
    if (result?.ok) {
      close?.();
      if (container) refreshTable(container);
      else window.App?.renderCurrent?.();
      window.App?.toast?.(result.message || "Vínculo criado com sucesso.", "success");
      return;
    }
    if (result?.existing) {
      close?.();
      if (container) refreshTable(container);
      showExistingLinkDialog(result.existing, result.message || result.error);
      return;
    }
    alert(result?.error || "Não foi possível criar o vínculo.");
  }

  function showAddWorkedEmployeeModal(holidayId, container) {
    document.getElementById("addWorkedEmployeePicker")?.remove();

    const company = AppData.getPrimaryPageCompany("feriados");
    const data = AppData.getCompanyData(company);
    const holiday = (data.holidays || []).find((h) => h.id === holidayId);
    if (!holiday) return;

    const linkedIds = new Set((holiday.workedEmployees || []).map((item) => item.employeeId));
    const available = (data.employees || []).filter(
      (emp) => AppData.isEmployeeActive(emp) && !linkedIds.has(emp.id)
    );

    if (!available.length) {
      alert("Todos os funcionários ativos já estão vinculados a este feriado.");
      return;
    }

    const empOptions = available
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
      .map((emp) => `<option value="${esc(emp.id)}">${esc(emp.name)}</option>`)
      .join("");

    const picker = document.createElement("div");
    picker.id = "addWorkedEmployeePicker";
    picker.className = "co-holiday-picker";
    picker.innerHTML = `
      <p class="co-picker-title">Adicionar funcionário ao feriado</p>
      <p class="co-picker-hint"><strong>${esc(holiday.name)}</strong> · ${esc(formatDateBR(holiday.date))} · ${esc(company)}</p>
      <div style="display:flex;flex-direction:column;gap:10px;margin:12px 0">
        <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;font-weight:600">
          Funcionário
          <select id="addWorkedEmpSelect" class="field-select">
            <option value="" disabled selected>Selecione o funcionário</option>
            ${empOptions}
          </select>
        </label>
        <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;font-weight:600">
          Data trabalhada
          <input type="date" value="${esc(holiday.date)}" readonly style="background:var(--bg-alt,#f5f5f5);cursor:not-allowed">
        </label>
        <p style="font-size:0.8rem;color:var(--text-muted,#888);margin:0">Status inicial: <strong>Pendente</strong> · Origem: <strong>Manual</strong></p>
      </div>
      <div class="co-picker-actions">
        <button id="addWorkedEmpCancel" class="secondary btn-sm" type="button">Cancelar</button>
        <button id="addWorkedEmpSave" class="primary btn-sm" type="button">Salvar vínculo</button>
      </div>
    `;

    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    const wrapper = document.createElement("div");
    wrapper.className = "modal-center";
    wrapper.appendChild(picker);
    backdrop.appendChild(wrapper);
    document.body.appendChild(backdrop);

    const close = () => backdrop.remove();
    picker.querySelector("#addWorkedEmpCancel").addEventListener("click", close);

    picker.querySelector("#addWorkedEmpSave").addEventListener("click", () => {
      const employeeId = picker.querySelector("#addWorkedEmpSelect").value;
      if (!employeeId) {
        alert("Selecione um funcionário.");
        return;
      }
      const result = AppData.addManualWorkedEmployee(holidayId, employeeId, { company });
      handleManualLinkResult(result, { container, close });
    });

    setTimeout(() => {
      const outsideClick = (e) => {
        if (!wrapper.contains(e.target)) {
          close();
          document.removeEventListener("mousedown", outsideClick);
        }
      };
      document.addEventListener("mousedown", outsideClick);
    }, 0);
  }

  /**
   * Modal global "+ Vincular funcionário a feriado".
   * Disponível sempre no topo do Controle de Feriados, mesmo sem linhas na tabela.
   * Permite escolher o feriado (cadastrado na empresa da aba ativa) E o funcionário
   * (ativo, da mesma empresa) num único passo. A data trabalhada é a do feriado.
   */
  function showLinkEmployeeToHolidayModal(container) {
    document.getElementById("linkEmployeeHolidayPicker")?.remove();

    const company = AppData.getPrimaryPageCompany("feriados");
    const data = AppData.getCompanyData(company);

    const holidays = (data.holidays || [])
      .filter((h) => !h.isDeleted)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const employees = (data.employees || [])
      .filter((emp) => AppData.isEmployeeActive(emp))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

    if (!holidays.length) {
      alert(`Nenhum feriado cadastrado para ${company}. Use "+ Cadastrar feriado" antes de vincular funcionários.`);
      return;
    }
    if (!employees.length) {
      alert(`Nenhum funcionário ativo em ${company}.`);
      return;
    }

    const holidayOptions = [
      `<option value="" disabled selected>Selecione o feriado</option>`,
      ...holidays.map(
        (h) => `<option value="${esc(h.id)}" data-holiday-date="${esc(h.date)}">${esc(h.name)} (${esc(formatDateBR(h.date))})</option>`
      )
    ].join("");

    const employeeOptions = [
      `<option value="" disabled selected>Selecione o funcionário</option>`,
      ...employees.map((emp) => `<option value="${esc(emp.id)}">${esc(emp.name)}</option>`)
    ].join("");

    const picker = document.createElement("div");
    picker.id = "linkEmployeeHolidayPicker";
    picker.className = "co-holiday-picker";
    picker.innerHTML = `
      <p class="co-picker-title">Vincular funcionário a feriado</p>
      <p class="co-picker-hint">Empresa da aba ativa: <strong>${esc(company)}</strong>.</p>
      <div style="display:flex;flex-direction:column;gap:10px;margin:12px 0">
        <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;font-weight:600">
          Feriado
          <select id="linkHolidaySelect" class="field-select">${holidayOptions}</select>
        </label>
        <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;font-weight:600">
          Funcionário
          <select id="linkEmployeeSelect" class="field-select">${employeeOptions}</select>
        </label>
        <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;font-weight:600">
          Data trabalhada
          <input id="linkWorkedDate" type="date" readonly class="field-select" style="background:var(--bg-alt,#f5f5f5);cursor:not-allowed">
        </label>
        <p style="font-size:0.8rem;color:var(--text-muted,#888);margin:0">Status inicial: <strong>Pendente</strong> · Origem: <strong>Manual</strong> · Sem data de compensação.</p>
      </div>
      <div class="co-picker-actions">
        <button id="linkEmployeeHolidayCancel" class="secondary btn-sm" type="button">Cancelar</button>
        <button id="linkEmployeeHolidaySave" class="primary btn-sm" type="button">Salvar vínculo</button>
      </div>
    `;

    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    const wrapper = document.createElement("div");
    wrapper.className = "modal-center";
    wrapper.appendChild(picker);
    backdrop.appendChild(wrapper);
    document.body.appendChild(backdrop);

    const close = () => backdrop.remove();
    const holidaySelect = picker.querySelector("#linkHolidaySelect");
    const dateInput = picker.querySelector("#linkWorkedDate");

    const syncDate = () => {
      const selected = holidaySelect.selectedOptions[0];
      dateInput.value = selected?.dataset?.holidayDate || "";
    };
    holidaySelect.addEventListener("change", syncDate);

    picker.querySelector("#linkEmployeeHolidayCancel").addEventListener("click", close);

    picker.querySelector("#linkEmployeeHolidaySave").addEventListener("click", () => {
      const holidayId = holidaySelect.value;
      const employeeId = picker.querySelector("#linkEmployeeSelect").value;
      if (!holidayId) {
        alert("Selecione o feriado.");
        return;
      }
      if (!employeeId) {
        alert("Selecione o funcionário.");
        return;
      }
      const result = AppData.addManualWorkedEmployee(holidayId, employeeId, { company });
      handleManualLinkResult(result, { container, close });
    });

    setTimeout(() => {
      const outsideClick = (e) => {
        if (!wrapper.contains(e.target)) {
          close();
          document.removeEventListener("mousedown", outsideClick);
        }
      };
      document.addEventListener("mousedown", outsideClick);
    }, 0);
  }

  function bindTableActions(container) {
    // Adicionar funcionário a um feriado vive no botão global
    // "+ Vincular funcionário a feriado" (topo da página) e no modal do
    // calendário (data-link-employee-cal) — ambos usam showAddWorkedEmployeeModal
    // / addManualWorkedEmployee. A tabela só edita e desfaz vínculos.

    container.querySelectorAll("[data-unlink-holiday]").forEach((button) => {
      button.addEventListener("click", () => {
        const [holidayId, employeeId] = String(button.dataset.unlinkHoliday || "").split("|");
        if (!holidayId || !employeeId) return;
        const company = AppData.getPrimaryPageCompany("feriados");
        if (!confirmUnlinkWorkedEmployee(company, holidayId, employeeId)) return;
        AppData.removeWorkedEmployeeFromHoliday(holidayId, employeeId, { company });
        refreshTable(container);
        window.App.renderCurrent();
      });
    });

    // Feriado cadastrado nunca é excluído (REGRA FIXA): só o vínculo sai.

    // Data de compensação: grava só ao SAIR do campo (blur) ou com Enter.
    // O "change" do <input type="date"> dispara a cada dígito que forma uma
    // data válida (ao digitar o 1º dígito do ano, o valor já é "0002-10-20");
    // gravar ali redesenhava a tabela e interrompia a digitação pela metade.
    container.querySelectorAll("[data-compensation-date]").forEach((input) => {
      if (input.dataset.compBound) return; // refreshView pode religar a mesma linha
      input.dataset.compBound = "1";
      const commit = () => {
        const value = input.value;
        if (value === input.defaultValue) return;
        const year = Number(String(value).slice(0, 4));
        if (value && (year < 2000 || year > 2100)) {
          window.App?.toast?.("Data de compensação inválida: confira o ano (4 dígitos).", "warning", 5000);
          input.value = input.defaultValue;
          return;
        }
        const [holidayId, employeeId] = input.dataset.compensationDate.split("|");
        const result = setCompensationDate(holidayId, employeeId, value);
        if (result && result.ok === false) {
          input.value = input.defaultValue;
          return;
        }
        refreshTable(container);
      };
      input.addEventListener("blur", commit);
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          input.blur();
        }
      });
    });
  }

  function ensureSearchDelegation() {
    if (searchDelegationReady) return;
    searchDelegationReady = true;
    document.addEventListener(
      "input",
      (event) => {
        if (event.target.id !== "holidaySearch") return;
        const container = document.getElementById("feriados");
        if (!container?.contains(event.target)) return;
        filterState.search = event.target.value;
        refreshTable(container);
      },
      true
    );
  }

  function bindFilterEvents(container) {
    container.querySelector("#holidayEmployeeFilter")?.addEventListener("change", (event) => {
      filterState.employeeId = event.target.value;
      refreshTable(container);
    });

    container.querySelector("#holidayNameFilter")?.addEventListener("change", (event) => {
      filterState.holidayId = event.target.value;
      refreshTable(container);
    });

    container.querySelector("#holidayDepartmentFilter")?.addEventListener("change", (event) => {
      filterState.department = event.target.value;
      refreshTable(container);
    });

    container.querySelector("#holidayStatusFilter")?.addEventListener("change", (event) => {
      filterState.status = event.target.value;
      refreshTable(container);
    });

    container.querySelector("#holidayPrazoFilter")?.addEventListener("change", (event) => {
      filterState.prazo = event.target.value;
      refreshTable(container);
    });

    container.querySelector("#holidayCompDateFrom")?.addEventListener("change", (event) => {
      filterState.compDateFrom = event.target.value;
      refreshTable(container);
    });

    container.querySelector("#holidayCompDateTo")?.addEventListener("change", (event) => {
      filterState.compDateTo = event.target.value;
      refreshTable(container);
    });

    container.querySelector("[data-holiday-quick-nav]")?.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-feriados-view]");
      if (!btn) return;
      setQuickView(btn.dataset.feriadosView);
      const statusFilter = container.querySelector("#holidayStatusFilter");
      if (statusFilter) statusFilter.value = filterState.status;
      updateQuickNavActive(container);
      refreshTable(container);
    });

    container.querySelector("#clearHolidayFilters")?.addEventListener("click", () => {
      setQuickView("registros");
      filterState.search = "";
      filterState.employeeId = "todos";
      filterState.holidayId = "todos";
      filterState.department = "todos";
      filterState.prazo = "todos";
      filterState.compDateFrom = "";
      filterState.compDateTo = "";
      const searchInput = container.querySelector("#holidaySearch");
      if (searchInput) searchInput.value = "";
      const employeeFilter = container.querySelector("#holidayEmployeeFilter");
      const nameFilter = container.querySelector("#holidayNameFilter");
      const departmentFilter = container.querySelector("#holidayDepartmentFilter");
      const statusFilter = container.querySelector("#holidayStatusFilter");
      const prazoFilter = container.querySelector("#holidayPrazoFilter");
      const compFrom = container.querySelector("#holidayCompDateFrom");
      const compTo = container.querySelector("#holidayCompDateTo");
      if (employeeFilter) employeeFilter.value = "todos";
      if (nameFilter) nameFilter.value = "todos";
      if (departmentFilter) departmentFilter.value = "todos";
      if (statusFilter) statusFilter.value = "todos";
      if (prazoFilter) prazoFilter.value = "todos";
      if (compFrom) compFrom.value = "";
      if (compTo) compTo.value = "";
      refreshView(container);
    });
  }

  function refreshView(container) {
    if (!container) return;
    // Sincronização em tempo real chegando enquanto o usuário digita uma data
    // de compensação: não redesenhar agora (destruiria o campo no meio da
    // digitação). A gravação no blur já chama refreshTable com o dado atual.
    const focused = document.activeElement;
    if (focused && container.contains(focused) && focused.matches("[data-compensation-date]")) return;
    refreshTable(container);
    bindTableActions(container);
  }

  async function getHolidayImportPayload(container) {
    const fileInput = container.querySelector("#importHolidayFile");
    const textarea = container.querySelector("#importHolidayText");
    const file = fileInput?.files?.[0];

    if (file) {
      return ImportUtils.readFileAsText(file);
    }

    return textarea?.value || "";
  }

  function runHolidayImport(container) {
    return getHolidayImportPayload(container)
      .then((text) => {
        const rows = ImportUtils.parseImportText(text);
        if (!rows.length) {
          alert("Nenhum registro encontrado no arquivo ou texto informado.");
          return;
        }

        const result = AppData.importHolidaysBatch(rows, {
          fallbackCompany: AppData.getPrimaryPageCompany("feriados"),
          mapRow: ImportUtils.mapHolidayRow
        });

        const fileInput = container.querySelector("#importHolidayFile");
        const textarea = container.querySelector("#importHolidayText");
        if (fileInput) fileInput.value = "";
        if (textarea) textarea.value = "";

        alert(ImportUtils.formatImportSummary(result));
        window.App.renderCurrent();
      })
      .catch(() => {
        alert("Não foi possível importar os feriados. Verifique o formato JSON ou CSV.");
      });
  }

  function submitWorkedHolidayForm(form) {
    const formData = new FormData(form);
    const name = resolveWorkedHolidayName(formData);
    if (!name) return false;

    const date = formData.get("date");
    const compensationDate = formData.get("compensationDate");
    const selectedEmployees = formData.getAll("workedEmployees");
    if (!selectedEmployees.length) {
      alert("Selecione ao menos um funcionário que trabalhou no feriado.");
      return false;
    }

    if (compensationDate && !AppData.isCompensationWithinDeadline(date, compensationDate)) {
      window.App?.toast?.(
        `Compensação agendada fora do prazo de ${AppData.HOLIDAY_COMPENSATION_DAYS} dias.`,
        "warning",
        5000
      );
    }

    const data = AppData.getCompanyData(AppData.getPrimaryPageCompany("feriados"));
    const existing = data.holidays.find(
      (holiday) =>
        holiday.date === date && AppData.normalizeSearchText(holiday.name) === AppData.normalizeSearchText(name)
    );

    // REGRA FIXA (2026-11-23): data de compensação única por funcionário.
    if (compensationDate) {
      const conflicts = selectedEmployees
        .map((employeeId) => {
          const conflict = AppData.findCompensationDateConflict(data, employeeId, compensationDate, {
            excludeHolidayId: existing?.id || ""
          });
          if (!conflict) return "";
          const who = (data.employees || []).find((emp) => emp.id === employeeId)?.name || employeeId;
          return `${who}: ${AppData.compensationDateConflictMessage(compensationDate, conflict)}`;
        })
        .filter(Boolean);
      if (conflicts.length) {
        alert(`Vínculo não salvo.\n\n${conflicts.join("\n")}`);
        return false;
      }
    }

    const workedEmployees = selectedEmployees.map((employeeId) => {
      const item = { employeeId, compensationDate: compensationDate || "" };
      if (compensationDate) {
        AppData.syncWorkedEmployeeStatus(item, date);
      } else {
        item.status = "Pendente";
      }
      return item;
    });

    if (existing) {
      workedEmployees.forEach((item) => {
        const prev = (existing.workedEmployees || []).find((row) => row.employeeId === item.employeeId);
        if (prev) {
          const previousCompensation = AppData.workedLinkCompensationDate(prev);
          Object.assign(prev, item);
          AppData.stampWorkedCompensation(prev, previousCompensation, AppData.WORKED_VIA.feriados);
        } else {
          AppData.stampWorkedCompensation(item, "", AppData.WORKED_VIA.feriados);
          existing.workedEmployees.push(item);
        }
      });
      AppData.saveState();
    } else {
      workedEmployees.forEach((item) => {
        AppData.stampWorkedCompensation(item, "", AppData.WORKED_VIA.feriados);
      });
      AppData.addHoliday({ name, date, workedEmployees });
      // 2026-11-17: feriado NOVO vale para as duas empresas (lei/CCT). A outra
      // empresa recebe só o registro do feriado, sem vínculos; os funcionários
      // marcados aqui continuam só nesta empresa.
      AppData.extendHolidayToCompanies(date, name, ["ambas"]);
    }
    return true;
  }

  function submitCalendarHolidayForm(form) {
    const formData = new FormData(form);
    const name = resolveCalendarHolidayName(formData);
    if (!name) return false;
    let date = String(formData.get("date") || "").trim();
    if (AppData.isPadroeiraBuziosName(name)) date = AppData.correctPadroeiraBuziosDate(date);
    // Recriação explícita pelo usuário: limpa tombstone anterior (empresa + calendário)
    // para que o feriado recadastrado não seja removido pela regra de exclusão definitiva.
    AppData.clearHolidayTombstones?.(name, date);
    // "Vale para": empresa(s) escolhida(s) no formulário. Cada empresa recebe o
    // seu próprio registro do feriado; vínculos de funcionário continuam
    // separados por empresa (não há dado cruzado).
    const scope = String(formData.get("scope") || "").trim();
    const companies =
      scope === "ambas" ? AppData.getCompanies() : [scope || AppData.getActiveCompany()];
    ScaleRules.addCalendarHoliday({
      name,
      date,
      type: formData.get("type"),
      companies
    });
    AppData.syncCompanyHolidaysFromCalendarEntry({ name, date, companies }, { save: false });
    AppData.runScaleIntegrations([date.slice(0, 7)]);
    AppData.saveState();
    return true;
  }

  function refreshPopupCalendarList(overlay) {
    const list = overlay.querySelector("[data-calendar-holiday-list]");
    if (list) list.innerHTML = renderCalendarHolidays();
    bindCalendarHolidayRemoveButtons(overlay);
  }

  /** Identidade do feriado (data + nome) guardada na célula de ações da linha. */
  function readRegisteredHolidayRef(button) {
    const cell = button.closest("[data-holiday-date][data-holiday-name]");
    if (!cell) return null;
    const date = String(cell.dataset.holidayDate || "").trim();
    const name = String(cell.dataset.holidayName || "").trim();
    if (!date || !name) return null;
    return { date, name };
  }

  function bindCalendarHolidayRemoveButtons(root) {
    root.querySelectorAll("[data-holiday-year-filter]").forEach((select) => {
      if (select.dataset.boundYearFilter) return;
      select.dataset.boundYearFilter = "1";
      select.addEventListener("change", () => {
        registeredHolidayYearFilter = String(select.value || "");
        refreshPopupCalendarList(root);
      });
    });

    root.querySelectorAll("[data-link-employee-cal]").forEach((button) => {
      if (button.dataset.boundLinkEmployeeCal) return;
      button.dataset.boundLinkEmployeeCal = "1";
      button.addEventListener("click", () => {
        const ref = readRegisteredHolidayRef(button);
        if (!ref) return;
        const company = AppData.getPrimaryPageCompany("feriados");
        // Garante que o feriado da empresa existe antes de abrir o modal
        AppData.syncCompanyHolidaysFromCalendarEntry(
          { name: ref.name, date: ref.date, companies: [company] },
          { save: true }
        );
        const data = AppData.getCompanyData(company);
        const companyHoliday = (data.holidays || []).find(
          (h) =>
            h.date === ref.date &&
            AppData.normalizeSearchText(h.name) === AppData.normalizeSearchText(ref.name)
        );
        if (!companyHoliday) {
          alert("Não foi possível localizar o feriado nesta empresa. Recarregue a página e tente novamente.");
          return;
        }
        showAddWorkedEmployeeModal(companyHoliday.id, null);
      });
    });

    // REGRA FIXA: feriado cadastrado NÃO pode ser excluído (PROJECT_RULES.md →
    // "Feriado cadastrado não se exclui"). Só o vínculo de um funcionário sai.

    root.querySelectorAll("[data-extend-holiday]").forEach((button) => {
      if (button.dataset.boundExtendHoliday) return;
      button.dataset.boundExtendHoliday = "1";
      button.addEventListener("click", () => {
        const ref = readRegisteredHolidayRef(button);
        const target = button.dataset.extendHoliday;
        if (!ref || !target) return;
        const ok = window.confirm(
          `Cadastrar "${ref.name}" (${formatDateBR(ref.date)}) também em ${target}?

` +
            "Nada é apagado: os vínculos de funcionários desta empresa não mudam e o feriado entra em " +
            `${target} sem vínculos.`
        );
        if (!ok) return;
        const result = AppData.extendHolidayToCompanies(ref.date, ref.name, [target]);
        if (!result?.ok) {
          alert(result?.error || "Não foi possível estender o feriado.");
          return;
        }
        if (result.added.length) {
          window.App?.toast?.(`"${result.name}" cadastrado também em ${result.added.join(", ")}.`, "success");
        } else {
          const reason = result.skipped.map((item) => `${item.company}: ${item.reason}`).join("; ");
          alert(`Nada foi alterado. ${reason}`);
        }
        refreshPopupCalendarList(root);
      });
    });

    root.querySelectorAll("[data-edit-calendar-holiday]").forEach((button) => {
      if (button.dataset.boundEditCalendar) return;
      button.dataset.boundEditCalendar = "1";
      button.addEventListener("click", () => {
        const ref = readRegisteredHolidayRef(button);
        if (!ref) return;
        showEditCalendarHolidayModal(ref, () => refreshPopupCalendarList(root));
      });
    });
  }

  /**
   * Edição de um feriado cadastrado, identificado por data + nome (e não por id),
   * porque a mesma identidade pode existir no calendário e no bloco da empresa.
   * A alteração é aplicada nas duas fontes, preservando os vínculos existentes.
   */
  function showEditCalendarHolidayModal(ref, onDone) {
    document.getElementById("calendarEditPicker")?.remove();
    if (!ref?.date || !ref?.name) return;

    const company = AppData.getActiveCompany();
    const holiday =
      AppData.listRegisteredHolidays(company).find(
        (item) =>
          item.date === ref.date &&
          AppData.normalizeSearchText(item.name) === AppData.normalizeSearchText(ref.name)
      ) || { ...ref, type: "nacional", workedCount: 0 };

    const typeOptions = holidayTypeOptions(holiday.type || "nacional");

    const picker = document.createElement("div");
    picker.id = "calendarEditPicker";
    picker.className = "co-holiday-picker";
    picker.innerHTML = `
      <p class="co-picker-title">Editar feriado cadastrado</p>
      <p class="co-picker-hint">Vinculado a <strong>${esc(company)}</strong>.${
        holiday.workedCount
          ? ` Os ${holiday.workedCount} vínculo(s) de funcionários são preservados.`
          : ""
      }</p>
      <div style="display:flex;flex-direction:column;gap:10px;margin:12px 0">
        <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;font-weight:600">
          Nome do feriado
          <input id="calEditName" class="field-select" value="${esc(holiday.name)}" autocomplete="off">
        </label>
        <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;font-weight:600">
          Data
          <input id="calEditDate" type="date" class="field-select" value="${esc(holiday.date)}">
        </label>
        <label style="display:flex;flex-direction:column;gap:4px;font-size:0.85rem;font-weight:600">
          Tipo
          <select id="calEditType" class="field-select">${typeOptions}</select>
        </label>
      </div>
      <div class="co-picker-actions">
        <button id="calEditCancel" class="secondary btn-sm" type="button">Cancelar</button>
        <button id="calEditSave" class="primary btn-sm" type="button">Salvar</button>
      </div>
    `;

    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    const wrapper = document.createElement("div");
    wrapper.className = "modal-center";
    wrapper.appendChild(picker);
    backdrop.appendChild(wrapper);
    document.body.appendChild(backdrop);

    picker.querySelector("#calEditCancel").addEventListener("click", () => backdrop.remove());

    picker.querySelector("#calEditSave").addEventListener("click", () => {
      const name = String(picker.querySelector("#calEditName").value || "").trim();
      const date = String(picker.querySelector("#calEditDate").value || "").trim();
      const type = picker.querySelector("#calEditType").value;
      if (!name || !date) {
        alert("Preencha nome e data do feriado.");
        return;
      }

      const result = AppData.updateHolidayEverywhere(
        ref.date,
        ref.name,
        { name, date, type },
        { companies: [company] }
      );
      if (!result?.ok) {
        alert(result?.error || "Não foi possível salvar o feriado.");
        return;
      }
      // Garante que o feriado editado continua existindo no bloco da empresa ativa.
      AppData.syncCompanyHolidaysFromCalendarEntry(
        { name: result.name, date: result.date, companies: [company] },
        { save: true }
      );
      backdrop.remove();
      window.App?.toast?.(`Feriado "${result.name}" atualizado.`, "success");
      window.App.renderCurrent();
      if (typeof onDone === "function") onDone();
    });

    setTimeout(() => {
      const outsideClick = (e) => {
        if (!wrapper.contains(e.target)) {
          backdrop.remove();
          document.removeEventListener("mousedown", outsideClick);
        }
      };
      document.addEventListener("mousedown", outsideClick);
    }, 0);
  }

  function closeHolidayRegisterPopup() {
    document.getElementById("holidayRegisterPopup")?.remove();
  }


  function renderHolidayRegisterPopupBody(data) {
    const company = AppData.getActiveCompany();
    return `
      <div class="feriados-register-content">
        <form id="calendarHolidayForm" class="popup-form feriados-popup-form feriados-panel-form">
          <div class="feriados-panel-body">
            <p class="help-text compact-help">Feriado de lei ou de convenção coletiva vale para as duas empresas; "Interno" só para <strong>${esc(company)}</strong>. Os vínculos de funcionários continuam separados por empresa.</p>
            <div class="popup-grid">
              ${renderCalendarHolidayNameField()}
              <label class="popup-field">Data<input type="date" name="date" required value="${AppData.todayISO()}"></label>
              <label class="popup-field">Tipo
                <select name="type" data-holiday-type-select>${holidayTypeOptions("nacional")}</select>
              </label>
              <label class="popup-field">Vale para
                <select name="scope" data-holiday-scope-select>
                  <option value="ambas" selected>Ambas as empresas</option>
                  ${AppData.getCompanies()
                    .map((item) => `<option value="${esc(item)}">Somente ${esc(item)}</option>`)
                    .join("")}
                </select>
              </label>
            </div>
          </div>
          <div class="popup-actions feriados-panel-footer feriados-panel-footer-compact">
            <button class="secondary btn-sm" type="button" data-close-holiday-popup>Cancelar</button>
            <button class="primary btn-sm" type="submit">Salvar feriado</button>
          </div>
        </form>
        <div class="feriados-register-list">
          <h4 class="feriados-register-title">Feriados cadastrados</h4>
          <div class="feriados-popup-calendar-list" data-calendar-holiday-list>${renderCalendarHolidays()}</div>
        </div>
      </div>
    `;
  }

  function renderWorkedEmployeesList(data) {
    const company = AppData.getActiveCompany();
    const rows = [];
    (data.holidays || []).forEach((holiday) => {
      (holiday.workedEmployees || []).forEach((item) => {
        if (!item?.employeeId) return;
        const name = AppData.getEmployeeName(item.employeeId, data);
        const status = AppData.resolveWorkedHolidayStatus(item, holiday.date);
        rows.push({ holiday, item, name, status });
      });
    });
    rows.sort((a, b) => String(b.holiday.date).localeCompare(String(a.holiday.date)) || a.name.localeCompare(b.name, "pt-BR"));

    const header = `<h4 class="feriados-manager-title">Funcionários no feriado — ${esc(company)} <span class="feriados-manager-badge">${rows.length}</span></h4>`;
    if (!rows.length) {
      return `${header}<p class="help-text compact-help">Nenhum funcionário vinculado a feriados ainda. Os vínculos aparecem automaticamente ao lançar o trabalho no feriado pela Escala de Folga.</p>`;
    }

    return `
      ${header}
      <div class="table-wrap table-compact feriados-manager-table">
        <table>
          <thead>
            <tr><th>Data</th><th>Feriado</th><th>Funcionário</th><th>Status</th><th>Ações</th></tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (row) => `
              <tr>
                <td>${formatDateBR(row.holiday.date)}</td>
                <td>${esc(row.holiday.name)}</td>
                <td>${esc(row.name)}</td>
                <td><span class="pill ${esc(row.status.key)}">${esc(row.status.label)}</span></td>
                <td class="actions">
                  <button class="link-button danger" type="button" data-remove-worked="${esc(row.holiday.id)}|${esc(row.item.employeeId)}">Excluir vínculo</button>
                </td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function refreshPopupWorkedList(overlay) {
    const host = overlay?.querySelector("[data-worked-list]");
    if (!host) return;
    const data = AppData.getCompanyData(AppData.getActiveCompany());
    host.innerHTML = renderWorkedEmployeesList(data);
    bindWorkedEmployeesActions(overlay);
  }

  function bindWorkedEmployeesActions(overlay) {
    overlay.querySelectorAll("[data-remove-worked]").forEach((button) => {
      if (button.dataset.boundRemoveWorked) return;
      button.dataset.boundRemoveWorked = "1";
      button.addEventListener("click", () => {
        const [holidayId, employeeId] = String(button.dataset.removeWorked || "").split("|");
        if (!holidayId || !employeeId) return;
        // Mesma empresa da lista exibida no pop-up (refreshPopupWorkedList).
        const company = AppData.getActiveCompany();
        if (!confirmUnlinkWorkedEmployee(company, holidayId, employeeId)) return;
        AppData.removeWorkedEmployeeFromHoliday(holidayId, employeeId, { company });
        refreshPopupWorkedList(overlay);
        window.App.renderCurrent();
      });
    });
  }

  function bindHolidayPopupEvents(overlay, container) {
    const close = () => closeHolidayRegisterPopup();
    overlay.querySelectorAll("[data-close-holiday-popup]").forEach((btn) => btn.addEventListener("click", close));
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close();
    });

    const onKey = (event) => {
      if (event.key === "Escape") {
        document.removeEventListener("keydown", onKey);
        close();
      }
    };
    document.addEventListener("keydown", onKey);


    bindWorkedHolidayNameField(overlay);
    bindCalendarHolidayNameField(overlay);
    bindCalendarHolidayRemoveButtons(overlay);
    bindCompanyHolidayManager(overlay);

    overlay.querySelector("#holidayForm")?.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!submitWorkedHolidayForm(event.currentTarget)) return;
      closeHolidayRegisterPopup();
      window.App.renderCurrent();
    });

    // Tipo define o "Vale para" padrão (lei/CCT → ambas; interno → aba ativa).
    overlay.querySelector("[data-holiday-type-select]")?.addEventListener("change", (event) => {
      const scopeSelect = overlay.querySelector("[data-holiday-scope-select]");
      if (scopeSelect) scopeSelect.value = defaultScopeForType(event.currentTarget.value);
    });

    overlay.querySelector("#calendarHolidayForm")?.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!submitCalendarHolidayForm(event.currentTarget)) return;
      event.currentTarget.reset();
      refreshPopupCalendarList(overlay);
      bindWorkedHolidayNameField(overlay);
      window.App.renderCurrent();
    });
  }

  function openHolidayRegisterPopup(container, tab) {
    closeHolidayRegisterPopup();
    const company = AppData.getPrimaryPageCompany("feriados");
    const data = AppData.getCompanyData(company);
    const employees = (data.employees || []).filter((employee) => AppData.isEmployeeActive(employee));
    const companyList = window.CompanyUI?.listCompanies?.() || AppData.COMPANIES;
    const calendarCompanyOptions = [
      `<option value="ambas">Todas as empresas</option>`,
      ...companyList.map((item) => `<option value="${esc(item)}">${esc(item)}</option>`)
    ].join("");

    const overlay = document.createElement("div");
    overlay.id = "holidayRegisterPopup";
    overlay.className = "popup-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.innerHTML = `
      <div class="popup-card feriados-register-popup">
        <div class="popup-header">
          <h3>Gerenciar Feriados</h3>
          <button class="popup-close" type="button" data-close-holiday-popup aria-label="Fechar">✕</button>
        </div>
        ${renderHolidayRegisterPopupBody(data, employees, calendarCompanyOptions)}
      </div>
    `;
    document.body.appendChild(overlay);
    bindHolidayPopupEvents(overlay, container);
  }

  function bindStaticEvents(container) {
    container.querySelector("#openLinkEmployeeHoliday")?.addEventListener("click", () => {
      showLinkEmployeeToHolidayModal(container);
    });

    container.querySelector("#openHolidayRegister")?.addEventListener("click", () => {
      openHolidayRegisterPopup(container);
    });

    container.querySelector("#openInactiveHolidayEmployees")?.addEventListener("click", () => {
      openInactiveEmployeesPicker();
    });

    container.querySelector("#openHolidayArchive")?.addEventListener("click", () => {
      window.LixeiraUI?.open({
        company: AppData.getPrimaryPageCompany("feriados"),
        kinds: ["vinculo", "feriado"],
        onRestored: () => window.App.renderCurrent()
      });
    });

    container.querySelector("#printHolidayReport")?.addEventListener("click", () => {
      printHolidayReport();
    });

    ImportUtils.bindImportModal(container, "holidayImportModal", {
      buttonId: "importOldHolidays",
      run: () => runHolidayImport(container)
    });

    container.querySelector("#downloadHolidayTemplateFeriados")?.addEventListener("click", () => {
      ImportUtils.downloadCSV(
        "modelo-feriados.csv",
        [
          "empresa",
          "funcionario",
          "nomeFeriado",
          "dataTrabalhada",
          "prazoCompensacao",
          "dataCompensacao",
          "status",
          "observacoes"
        ],
        [
          AppData.getPrimaryPageCompany("feriados"),
          AppData.getCompanyData(AppData.getPrimaryPageCompany("feriados")).employees[0]?.name || "Nome do funcionário",
          "Natal",
          "2025-12-25",
          "",
          "",
          "Pendente",
          ""
        ]
      );
    });

    container.querySelector("#exportCurrentJsonFeriados")?.addEventListener("click", () => {
      ImportUtils.downloadJSON("chez-pitu-dados.json", JSON.parse(AppData.exportCurrentDataJSON()));
    });
  }

  function collectRegisteredHolidayNames() {
    const names = new Set();
    (AppData.state.calendarHolidays || []).forEach((holiday) => {
      const label = String(holiday.name || "").trim();
      if (label) names.add(label);
    });
    (window.CompanyUI?.listCompanies?.() || AppData.COMPANIES).forEach((company) => {
      (AppData.getCompanyData(company).holidays || []).forEach((holiday) => {
        const label = String(holiday.name || "").trim();
        if (label) names.add(label);
      });
    });
    return [...names].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }

  function renderCalendarHolidayNameField() {
    const names = collectRegisteredHolidayNames();
    if (!names.length) {
      return `<label>Nome do feriado<input name="name" required placeholder="Ex.: Corpus Christi"></label>`;
    }

    const options = [
      `<option value="" disabled selected>Selecione o feriado</option>`,
      ...names.map((name) => `<option value="${esc(name)}">${esc(name)}</option>`),
      `<option value="__novo__">— Outro nome —</option>`
    ].join("");

    return `
      <label>Nome do feriado
        <select name="name" id="calendarHolidayNameSelect" required>
          ${options}
        </select>
        <input type="text" name="nameCustom" id="calendarHolidayNameCustom" placeholder="Ex.: Corpus Christi" hidden>
      </label>
    `;
  }

  function bindCalendarHolidayNameField(container) {
    const select = container.querySelector("#calendarHolidayNameSelect");
    const custom = container.querySelector("#calendarHolidayNameCustom");
    if (!select || !custom) return;

    const sync = () => {
      const isOther = select.value === "__novo__";
      custom.hidden = !isOther;
      custom.required = isOther;
      select.required = !isOther;
      if (!isOther) custom.value = "";
    };

    select.addEventListener("change", sync);
    sync();
  }

  function resolveCalendarHolidayName(formData) {
    let name = String(formData.get("name") || "").trim();
    if (name === "__novo__") {
      name = String(formData.get("nameCustom") || "").trim();
      if (!name) {
        alert("Informe o nome do feriado.");
        return null;
      }
    }
    return name;
  }

  function collectHolidayOptionsForWorkedForm() {
    const map = new Map();

    (AppData.state.calendarHolidays || []).forEach((holiday) => {
      const name = String(holiday.name || "").trim();
      if (!name) return;
      map.set(AppData.normalizeSearchText(name), { name, date: holiday.date });
    });

    (AppData.getCompanyData(AppData.getPrimaryPageCompany("feriados")).holidays || []).forEach((holiday) => {
      const name = String(holiday.name || "").trim();
      if (!name) return;
      const key = AppData.normalizeSearchText(name);
      if (!map.has(key)) map.set(key, { name, date: holiday.date });
    });

    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name, "pt-BR"));
  }

  function renderWorkedHolidayNameField(data) {
    const options = collectHolidayOptionsForWorkedForm();
    if (!options.length) {
      return `<label>Nome do feriado<input name="name" required placeholder="Ex.: Natal"></label>`;
    }

    const selectOptions = [
      `<option value="" disabled selected>Selecione o feriado</option>`,
      ...options.map(
        (item) =>
          `<option value="${esc(item.name)}" data-holiday-date="${esc(item.date)}">${esc(item.name)} (${esc(item.date)})</option>`
      ),
      `<option value="__novo__">— Outro nome —</option>`
    ].join("");

    return `
      <label>Nome do feriado
        <select name="name" id="holidayWorkedNameSelect" required>
          ${selectOptions}
        </select>
        <input type="text" name="nameCustom" id="holidayWorkedNameCustom" placeholder="Ex.: Natal" hidden>
      </label>
    `;
  }

  function bindWorkedHolidayNameField(container) {
    const select = container.querySelector("#holidayWorkedNameSelect");
    const custom = container.querySelector("#holidayWorkedNameCustom");
    const dateInput = container.querySelector("#holidayWorkedDate");
    if (!select) return;

    const sync = () => {
      const isOther = select.value === "__novo__";
      if (custom) {
        custom.hidden = !isOther;
        custom.required = isOther;
      }
      select.required = !isOther;
      if (!isOther) {
        if (custom) custom.value = "";
        const selected = select.selectedOptions[0];
        const holidayDate = selected?.dataset?.holidayDate;
        if (holidayDate && dateInput) dateInput.value = holidayDate;
      }
    };

    select.addEventListener("change", sync);
    sync();
  }

  function resolveWorkedHolidayName(formData) {
    let name = String(formData.get("name") || "").trim();
    if (name === "__novo__") {
      name = String(formData.get("nameCustom") || "").trim();
      if (!name) {
        alert("Informe o nome do feriado.");
        return null;
      }
    }
    return name;
  }

  function renderCompanyHolidaysManager(data) {
    const company = AppData.getPrimaryPageCompany("feriados");
    const holidays = [...(data.holidays || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const rows = holidays.length
      ? holidays
          .map((holiday) => {
            const vinculos = (holiday.workedEmployees || []).length;
            return `
              <tr>
                <td>${formatDateBR(holiday.date)}</td>
                <td>${esc(holiday.name)}</td>
                <td class="feriados-manager-count">${vinculos}</td>
                <td class="actions">
                  <button class="link-button" type="button" data-popup-edit-holiday="${esc(holiday.id)}">Editar</button>
                </td>
              </tr>
            `;
          })
          .join("")
      : `<tr><td colspan="4" class="help-text">Nenhum feriado cadastrado para ${esc(company)}.</td></tr>`;

    return `
      <h4 class="feriados-manager-title">Feriados cadastrados — ${esc(company)} <span class="feriados-manager-badge">${holidays.length}</span></h4>
      <p class="help-text compact-help">Editar afeta todos os funcionários vinculados a este feriado. Feriado cadastrado não pode ser excluído — para tirar um funcionário, use "Excluir vínculo".</p>
      <div class="table-wrap table-compact feriados-manager-table">
        <table>
          <thead>
            <tr><th>Data</th><th>Nome do Feriado</th><th>Funcionários Vinculados</th><th>Ações</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  function refreshPopupCompanyHolidayList(overlay) {
    const host = overlay?.querySelector("[data-company-holiday-manager]");
    if (!host) return;
    const data = AppData.getCompanyData(AppData.getPrimaryPageCompany("feriados"));
    host.innerHTML = renderCompanyHolidaysManager(data);
    bindCompanyHolidayManager(overlay);
  }

  function bindCompanyHolidayManager(overlay) {
    overlay.querySelectorAll("[data-popup-edit-holiday]").forEach((button) => {
      button.addEventListener("click", () => {
        showEditHolidayModal(button.dataset.popupEditHoliday, () => refreshPopupCompanyHolidayList(overlay));
      });
    });
  }

  // O recorte por empresa do calendário agora vive em AppData.listRegisteredHolidays
  // (calendarHolidayTargetsCompany), que une calendário + feriados da empresa.

  // Filtro de ano da lista "Feriados cadastrados" ("" = todos os anos).
  // Guardado em memória para sobreviver ao refresh da lista dentro do popup.
  let registeredHolidayYearFilter = "";

  /**
   * Lista "Feriados cadastrados" do popup Gerenciar Feriados.
   *
   * Mostra TODOS os feriados cadastrados da empresa ativa, de qualquer ano,
   * somando as duas fontes (calendário global + feriados do bloco da empresa).
   * Antes lia só o calendário, então feriados de outros anos que existiam
   * apenas no bloco da empresa não apareciam.
   */
  function renderCalendarHolidays() {
    const company = AppData.getActiveCompany();
    const all = AppData.listRegisteredHolidays(company);
    const years = [...new Set(all.map((item) => item.year))].sort();
    if (registeredHolidayYearFilter && !years.includes(registeredHolidayYearFilter)) {
      registeredHolidayYearFilter = "";
    }
    const rows = registeredHolidayYearFilter
      ? all.filter((item) => item.year === registeredHolidayYearFilter)
      : all;

    const yearOptions = [
      `<option value="" ${registeredHolidayYearFilter ? "" : "selected"}>Todos os anos (${all.length})</option>`,
      ...years.map((year) => {
        const total = all.filter((item) => item.year === year).length;
        const selected = registeredHolidayYearFilter === year ? "selected" : "";
        return `<option value="${esc(year)}" ${selected}>${esc(year)} (${total})</option>`;
      })
    ].join("");

    const header = `
      <div class="feriados-manager-head">
        <h4 class="feriados-manager-title">Feriados — ${esc(company)} <span class="feriados-manager-badge">${rows.length}</span></h4>
        ${
          years.length > 1
            ? `<label class="feriados-manager-filter">Ano
                 <select class="field-select btn-sm" data-holiday-year-filter>${yearOptions}</select>
               </label>`
            : ""
        }
      </div>
    `;

    if (!all.length) {
      return `${header}<p class="help-text compact-help">Nenhum feriado cadastrado para ${esc(company)}.</p>`;
    }
    if (!rows.length) {
      return `${header}<p class="help-text compact-help">Nenhum feriado cadastrado em ${esc(registeredHolidayYearFilter)} para ${esc(company)}.</p>`;
    }

    return `
      ${header}
      <div class="table-wrap table-compact feriados-manager-table">
        <table>
          <thead>
            <tr><th>Data</th><th>Nome</th><th>Tipo</th><th>Vínculos</th><th>Ações</th></tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (holiday) => `
              <tr>
                <td>${formatDateBR(holiday.date)}</td>
                <td>${esc(holiday.name)}</td>
                <td>${esc(holidayTypeLabel(holiday.type))}</td>
                <td class="feriados-manager-count">${holiday.workedCount}</td>
                <td class="actions" data-holiday-date="${esc(holiday.date)}" data-holiday-name="${esc(holiday.name)}">
                  <button class="link-button success" data-link-employee-cal type="button">+ Funcionário</button>
                  <button class="link-button" data-edit-calendar-holiday type="button">Editar</button>
                  ${companiesMissingHoliday(holiday.date, holiday.name)
                    .map(
                      (other) =>
                        `<button class="link-button" data-extend-holiday="${esc(other)}" type="button" title="Cadastrar este feriado também em ${esc(other)} (sem vínculos)">+ ${esc(other)}</button>`
                    )
                    .join("")}
                </td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function render(container) {
    ensureSearchDelegation();
    AppData.syncAllCalendarHolidaysToCompanies();

    const company = AppData.getPrimaryPageCompany("feriados");
    const data = AppData.getCompanyData(company);
    const rawLines = buildLines(data, company);
    const allLines = applyInactiveVisibility(rawLines);
    const filteredLines = applyFilters(allLines);
    const lineStats = computeStatsFromLines(allLines);
    const autoPendingCount = window.ScaleRules?.countAutoPendingHolidays(company) || 0;

    container.innerHTML = `
      ${window.CompanyUI?.renderToolbar?.("feriados") || ""}
      <div class="feriados-page-toolbar">
        <div class="dash-metrics feriados-quick-nav" data-holiday-quick-nav>
          ${renderQuickNav(allLines, lineStats, autoPendingCount)}
        </div>
        <div class="feriados-toolbar-actions">
          ${renderInactiveToggle(rawLines, data)}
          ${window.LixeiraUI?.toggleButtonHTML({ id: "openHolidayArchive", company, kinds: ["vinculo", "feriado"] }) || ""}
          <button type="button" class="primary" id="openLinkEmployeeHoliday">+ Vincular funcionário a feriado</button>
          <button type="button" class="primary" id="openHolidayRegister">+ Cadastrar feriado</button>
        </div>
      </div>

      ${renderDuplicateCompensationAlert(data)}

      <article class="card card-compact">
        <div class="card-header card-header-compact">
          <div>
            <p class="eyebrow">Controle</p>
            <h2>Histórico de feriados</h2>
          </div>
          <button type="button" class="primary" id="printHolidayReport" title="Gera o PDF dos filtros atuais: feriados trabalhados e/ou projeção dos próximos feriados">Imprimir / PDF</button>
        </div>
        ${renderFilters(data)}
        <div class="table-wrap table-compact">
          <table>
            <thead>
              <tr>
                <th>Funcionário</th>
                <th>Feriado</th>
                <th>Setor / Empresa</th>
                <th>Data trabalhada</th>
                <th>Prazo / Progresso</th>
                <th>Data de compensação prevista</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody data-holiday-tbody>${rows(filteredLines, {
              totalHolidays: (data.holidays || []).length,
              hasActiveFilter: hasActiveFilters()
            })}</tbody>
          </table>
        </div>
      </article>

      <div class="page-footer-actions">
        <button type="button" class="secondary btn-sm" data-open-modal="holidayImportModal" title="Aceita arquivos CSV e JSON">Importar dados</button>
        <span class="footer-hint">CSV e JSON</span>
      </div>

      ${ImportUtils.importModalMarkup({
        modalId: "holidayImportModal",
        title: "Importar feriados",
        description: "Campos: empresa, funcionario, nomeFeriado, dataTrabalhada, prazoCompensacao, dataCompensacao, status e observacoes.",
        fileInputId: "importHolidayFile",
        textareaId: "importHolidayText",
        importButtonId: "importOldHolidays",
        extraActions: `
          <button id="downloadHolidayTemplateFeriados" class="secondary" type="button">Modelo CSV</button>
          <button id="exportCurrentJsonFeriados" class="secondary" type="button">Exportar JSON</button>
        `
      })}
    `;

    bindStaticEvents(container);
    bindFilterEvents(container);
    window.CompanyUI?.bindToolbar?.(container, "feriados", () => render(container));
    bindTableActions(container);
  }

  function softRefreshFromSync(container) {
    refreshView(container);
  }

  ensureSearchDelegation();

  window.FeriadosModule = {
    render,
    refreshView,
    softRefreshFromSync,
    alertLabel,
    alertClass,
    progressBarTone,
    progressBarHint,
    statusKey,
    statusLabel,
    statusClass,
    scaleOffCodeOnHoliday
  };
})();
