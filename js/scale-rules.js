(function () {
  const NAME_PARTICLES = new Set(["de", "da", "do", "das", "dos", "e"]);

  // 2026-11-17 (pedido do usuário): retiradas as regras de cobertura de
  // Catherina (TR) e André Justo (TM). Os códigos TR/TM continuam existindo
  // como turnos comuns; só deixam de gerar alerta de cobertura.
  // 2026-11-17 (pedido do usuário): retirada também a observação de cobertura
  // da Rosana (MR). Nenhuma regra de cobertura ativa — painel, linha
  // "Cobertura" da grade e cartões do Dashboard ficam ocultos. TR/TM/MR
  // continuam como turnos comuns. Para reativar, inclua o principal aqui
  // (formato: { nameKey, displayName, coverageCode, aliases }).
  const COVERAGE_PRINCIPALS = [];

  const DEFAULT_NOT_WORKED = new Set([
    "FOLGA",
    "DOM",
    "FÉRIAS",
    "CO",
    "ATESTADO",
    "FALTA",
    "SUSPENSÃO",
    "LICENÇA"
  ]);

  const DEFAULT_WORKED_EXTRA = new Set(["TR", "TM", "MR", "MM", "MN", "TN", "NO", "NM", "NR", "FT", "FP", "HO"]);

  /** Férias e atestado não exigem cobertura TR/TM/MR */
  const COVERAGE_EXEMPT_CODES = new Set(["FÉRIAS", "ATESTADO"]);

  function normalizeName(value) {
    return String(value || "")
      .trim()
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function formatDateBR(isoDate) {
    return AppData.formatDateBR(isoDate);
  }

  function getCodeConfig(state) {
    if (!state.scaleCodeConfig || typeof state.scaleCodeConfig !== "object") {
      state.scaleCodeConfig = {};
    }
    return state.scaleCodeConfig;
  }

  // Fonte única de verdade: delega para AppData.isWorkedScaleCode (mesmo state.scaleCodeConfig).
  // O parâmetro `state` é mantido por compatibilidade de assinatura.
  function isScaleCodeWorked(code, state) {
    if (typeof AppData.isWorkedScaleCode === "function") {
      return AppData.isWorkedScaleCode(code);
    }
    // Fallback defensivo (não deve ocorrer: data.js carrega antes de scale-rules.js).
    const normalized = String(code ?? "").trim();
    if (!normalized) return true;
    const config = getCodeConfig(state);
    if (config[normalized] === "not-worked") return false;
    if (config[normalized] === "worked") return true;
    if (DEFAULT_NOT_WORKED.has(normalized)) return false;
    if (AppData.VT_WORKED_CODES.has(normalized) || DEFAULT_WORKED_EXTRA.has(normalized)) return true;
    return false;
  }

  function isScaleCodeNotWorked(code, state) {
    if (typeof AppData.isNotWorkedScaleCode === "function") {
      return AppData.isNotWorkedScaleCode(code);
    }
    const normalized = String(code ?? "").trim();
    if (!normalized) return false;
    return !isScaleCodeWorked(normalized, state);
  }

  function requiresCoverageSubstitution(code, state) {
    const normalized = String(code ?? "").trim();
    if (!normalized) return false;
    if (COVERAGE_EXEMPT_CODES.has(normalized)) return false;
    return isScaleCodeNotWorked(normalized, state);
  }

  function situationLabel(code) {
    if (!code) return "dia trabalhado normal";
    if (code === "FOLGA") return "FOLGA";
    if (code === "DOM") return "D";
    return code;
  }

  function isEmployeeActive(employee) {
    return AppData.isEmployeeActive(employee);
  }

  function nameTokens(nameKey) {
    return normalizeName(nameKey)
      .split(/\s+/)
      .filter((token) => token && !NAME_PARTICLES.has(token));
  }

  function scoreNameMatch(employeeName, nameKey) {
    const normalizedEmployee = normalizeName(employeeName);
    const normalizedKey = normalizeName(nameKey);
    if (!normalizedEmployee || !normalizedKey) return 0;
    if (normalizedEmployee === normalizedKey) return 100;

    const tokens = nameTokens(nameKey);
    if (!tokens.length) return 0;

    const matched = tokens.filter((token) => normalizedEmployee.includes(token)).length;
    if (matched === tokens.length) return 95;

    const first = tokens[0];
    const last = tokens[tokens.length - 1];
    if (tokens.length >= 2 && normalizedEmployee.includes(first) && normalizedEmployee.includes(last)) {
      return 80;
    }

    return Math.round((matched / tokens.length) * 70);
  }

  /**
   * A chave do vínculo é montada com NOME (principal.nameKey) e vai para o
   * Realtime Database. Nome com "." ou "/" geraria chave proibida e o RTDB
   * recusaria o envio inteiro — por isso passa pelo mesmo escape dos demais
   * mapas sincronizados. Ver PROJECT_RULES.md → "Chaves do Firebase".
   */
  function bindingKey(nameKey) {
    return ImportUtils.escapeRtdbKey(nameKey);
  }

  function ensureBindings(state) {
    if (!state.coveragePrincipalBindings || typeof state.coveragePrincipalBindings !== "object") {
      state.coveragePrincipalBindings = {};
    }
    // Migração não-destrutiva das chaves gravadas antes do escape.
    Object.keys(state.coveragePrincipalBindings).forEach((key) => {
      if (!ImportUtils.hasForbiddenRtdbKeyChars(key)) return;
      const safeKey = bindingKey(key);
      if (!state.coveragePrincipalBindings[safeKey]) {
        state.coveragePrincipalBindings[safeKey] = state.coveragePrincipalBindings[key];
      }
      delete state.coveragePrincipalBindings[key];
    });
    return state.coveragePrincipalBindings;
  }

  function savePrincipalBinding(state, principal, found) {
    const bindings = ensureBindings(state);
    bindings[bindingKey(principal.nameKey)] = {
      employeeId: found.employee.id,
      company: found.company,
      matchedName: found.employee.name,
      updatedAt: AppData.now()
    };
  }

  function findPrincipalAcrossCompanies(principal, state) {
    const bindings = ensureBindings(state);
    // Leitura tolerante: chave escapada (atual) ou legada.
    const saved = bindings[bindingKey(principal.nameKey)] || bindings[principal.nameKey];
    if (saved?.employeeId && saved?.company) {
      const data = AppData.getCompanyData(saved.company);
      const employee = (data.employees || []).find((item) => item.id === saved.employeeId);
      if (employee) {
        return { employee, company: saved.company, matchType: "vinculo" };
      }
    }

    const keysToTry = [principal.nameKey].concat(principal.aliases || []);
    let best = null;

    AppData.COMPANIES.forEach((company) => {
      const data = AppData.getCompanyData(company);
      (data.employees || []).forEach((employee) => {
        keysToTry.forEach((nameKey) => {
          const score = scoreNameMatch(employee.name, nameKey);
          if (!best || score > best.score || (score === best.score && isEmployeeActive(employee) && !isEmployeeActive(best.employee))) {
            best = { employee, company, score, nameKey };
          }
        });
      });
    });

    if (!best || best.score < 60) return null;

    savePrincipalBinding(state, principal, best);
    return {
      employee: best.employee,
      company: best.company,
      matchType: best.score >= 95 ? "exato" : "aproximado",
      score: best.score
    };
  }

  function getCoveragePrincipalStatus(state) {
    // Mantém a migração não-destrutiva das chaves de vínculo mesmo sem regras ativas.
    ensureBindings(state);
    return COVERAGE_PRINCIPALS.map((principal) => {
      const found = findPrincipalAcrossCompanies(principal, state);
      return {
        displayName: principal.displayName,
        coverageCode: principal.coverageCode,
        found: Boolean(found),
        matchedName: found?.employee?.name || "",
        company: found?.company || "",
        matchType: found?.matchType || "",
        active: found ? isEmployeeActive(found.employee) : false
      };
    });
  }

  function anyoneHasCoverageOnDate(date, coverageCode) {
    return AppData.COMPANIES.some((company) => {
      const data = AppData.getCompanyData(company);
      return (data.employees || [])
        .filter((employee) => isEmployeeActive(employee))
        .some((employee) => AppData.getScaleCode(employee, date, data) === coverageCode);
    });
  }

  function computeCoverageAlertsForMonth(yearMonth, state, options = {}) {
    const days = AppData.getDaysInMonth(yearMonth);
    const alerts = [];
    const allowedCompanies = options.companies?.length ? new Set(options.companies) : null;

    COVERAGE_PRINCIPALS.forEach((principal) => {
      const found = findPrincipalAcrossCompanies(principal, state);
      if (!found) return;

      const { employee, company } = found;
      if (allowedCompanies && !allowedCompanies.has(company)) return;
      const data = AppData.getCompanyData(company);

      days.forEach((date) => {
        const code = AppData.getScaleCode(employee, date, data);
        if (!requiresCoverageSubstitution(code, state)) return;
        if (anyoneHasCoverageOnDate(date, principal.coverageCode)) return;

        alerts.push({
          id: `${principal.nameKey}|${date}`,
          date,
          yearMonth,
          principalName: found.employee.name || principal.displayName,
          principalEmployeeId: employee.id,
          principalCompany: company,
          situation: situationLabel(code),
          coverageCode: principal.coverageCode,
          message: `${formatDateBR(date)} — ${principal.displayName} está de ${situationLabel(code)} e não há nenhum funcionário marcado com ${principal.coverageCode}.`
        });
      });
    });

    return alerts;
  }

  function getCalendarHolidaysOnDate(date, company, state) {
    const list = [];
    (state.calendarHolidays || []).forEach((holiday) => {
      if (holiday.date !== date) return;
      const companies = holiday.companies || [];
      if (
        !companies.length ||
        companies.includes("ambas") ||
        companies.includes(company)
      ) {
        list.push(holiday);
      }
    });

    const data = AppData.getCompanyData(company);
    (data.holidays || []).forEach((holiday) => {
      if (holiday.date !== date) return;
      if (holiday.isDeleted) return; // feriado excluído não recebe auto-vínculo
      if (list.some((item) => item.id === holiday.id)) return;
      list.push({
        id: holiday.id,
        date: holiday.date,
        name: holiday.name,
        source: "feriados"
      });
    });

    return list;
  }

  function holidayWorkedExists(data, employeeId, date) {
    return (data.holidays || []).some(
      (holiday) =>
        holiday.date === date &&
        (holiday.workedEmployees || []).some((item) => item.employeeId === employeeId)
    );
  }

  /**
   * O mês/empresa tem escala REALMENTE preenchida?
   * Considera-se "com escala" quando existe ao menos um lançamento manual de
   * escala (manualScale) com código não vazio dentro do mês, OU férias/ausência
   * que toquem o mês.
   *
   * Motivo: em getScaleCode, dia sem código retorna "" e "" conta como
   * trabalhado. Sem esta trava, abrir um mês retroativo SEM escala (jan/fev/mar)
   * auto-vincularia TODOS os funcionários ativos a TODOS os feriados do mês.
   * Meses já operados (abril/maio/junho) têm folgas/códigos lançados e seguem
   * com auto-vínculo normal. Feriado trabalhado de dia vazio nesses meses
   * continua sendo auto-vinculado, pois o mês como um todo tem escala.
   */
  // Fonte única em AppData (também usada pela regra do vínculo anulado pela escala).
  function monthHasScaleData(yearMonth, data) {
    return AppData.monthHasScaleData(yearMonth, data);
  }

  function syncAutoHolidaysWorkedForMonth(yearMonth, state, options = {}) {
    let created = 0;
    const targetCompanies = options.companies?.length ? options.companies : AppData.COMPANIES;

    targetCompanies.forEach((company) => {
      const data = AppData.getCompanyData(company);
      const days = AppData.getDaysInMonth(yearMonth);

      // Trava: mês PASSADO sem escala preenchida não auto-vincula. Mês atual
      // ou futuro usa o padrão do cadastro (escala planejada) — 2026-11-30.
      if (!AppData.monthUsesScaleForHolidays(yearMonth, data)) return;

      // Desempenho (2026-11-30): só os dias com feriado importam. Calcula os
      // feriados do dia UMA vez e só então lê a escala (getScaleCode é caro) —
      // antes lia todos os dias do mês para cada funcionário.
      const holidayDays = days
        .map((date) => ({ date, holidaysOnDay: getCalendarHolidaysOnDate(date, company, state) }))
        .filter((entry) => entry.holidaysOnDay.length);
      if (!holidayDays.length) return;

      (data.employees || [])
        .filter((employee) => isEmployeeActive(employee))
        .forEach((employee) => {
          holidayDays.forEach(({ date, holidaysOnDay }) => {
            const code = AppData.getScaleCode(employee, date, data);
            if (!isScaleCodeWorked(code, state)) return;

            // GUARDA ANTI-REGRESSÃO: nunca CRIAR um auto-vínculo que já nasceria
            // "Vencido" (feriado cujo prazo de compensação de 120 dias já passou).
            // Um vínculo automático overdue é apenas ruído — recomputar meses
            // antigos não deve materializar dezenas de pendências vencidas. Casos
            // reais de trabalho em feriado já vencido devem ser lançados MANUALMENTE
            // (o cadastro manual não passa por aqui). Não altera vínculos existentes.
            if (typeof AppData.getHolidayCompensationDueDate === "function") {
              const dueDate = AppData.getHolidayCompensationDueDate(date);
              if (dueDate && dueDate < AppData.todayISO()) return;
            }

            // CORREÇÃO: Iterar por CADA feriado no dia (pode haver múltiplos)
            holidaysOnDay.forEach((calendarHoliday) => {
              // Feriado excluído DEFINITIVAMENTE pelo usuário: o auto-vínculo não
              // recria nem o feriado nem o vínculo (respeita o tombstone de feriado).
              if (
                typeof AppData.isHolidayTombstoned === "function" &&
                AppData.isHolidayTombstoned(company, date, calendarHoliday.name)
              ) {
                return;
              }

              // Vínculo deste funcionário excluído DEFINITIVAMENTE: não recriar.
              if (
                typeof AppData.isWorkedLinkTombstoned === "function" &&
                AppData.isWorkedLinkTombstoned(company, date, calendarHoliday.name, employee.id)
              ) {
                return;
              }

              // Procurar feriado existente por data + nome
              // (prefere o registro ativo quando há um excluído com a mesma chave)
              const sameHoliday = (item) =>
                item.date === date &&
                normalizeName(item.name) === normalizeName(calendarHoliday.name);
              let holidayRecord =
                data.holidays.find((item) => sameHoliday(item) && !item.isDeleted) ||
                data.holidays.find(sameHoliday);

              // Só existe o registro excluído: não vincular nem recriar por cima.
              if (holidayRecord?.isDeleted) return;

              // Se não existe, criar novo registro
              if (!holidayRecord) {
                holidayRecord = {
                  id: `feriado-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
                  name: calendarHoliday.name,
                  date,
                  workedEmployees: []
                };
                data.holidays.push(holidayRecord);
              }

              // CORREÇÃO: Verificar se ESTE FUNCIONÁRIO já existe NESTE FERIADO específico
              const employeeAlreadyExists = (holidayRecord.workedEmployees || []).some(
                (item) => item.employeeId === employee.id
              );
              if (employeeAlreadyExists) return; // Não duplicar

              const autoItem = {
                employeeId: employee.id,
                compensationDate: "",
                note: "",
                origin: "Automático pela escala",
                autoCreated: true,
                role: employee.role || "",
                department: employee.department || "",
                company
              };
              AppData.syncWorkedEmployeeStatus(autoItem, holidayRecord.date);
              holidayRecord.workedEmployees.push(autoItem);
              created += 1;
            });
          });
        });
    });

    return created;
  }

  function recomputeScaleIntegrations(yearMonths, options = {}) {
    const state = AppData.state;
    const months = [...new Set((yearMonths || []).filter(Boolean))];
    if (!months.length) months.push(AppData.monthKey());
    const companyScope = options.companies?.length ? new Set(options.companies) : null;

    let allAlerts = [...(state.coverageAlerts || [])];
    let created = 0;

    months.forEach((yearMonth) => {
      if (companyScope) {
        allAlerts = allAlerts.filter(
          (alert) => !(alert.yearMonth === yearMonth && companyScope.has(alert.principalCompany))
        );
        allAlerts.push(...computeCoverageAlertsForMonth(yearMonth, state, options));
        created += syncAutoHolidaysWorkedForMonth(yearMonth, state, options);
      } else {
        allAlerts = allAlerts.filter((alert) => alert.yearMonth !== yearMonth);
        allAlerts.push(...computeCoverageAlertsForMonth(yearMonth, state));
        created += syncAutoHolidaysWorkedForMonth(yearMonth, state);
      }
    });

    state.coverageAlerts = allAlerts;
    return {
      alerts: allAlerts.filter((alert) => months.includes(alert.yearMonth)),
      months,
      created
    };
  }

  /**
   * Alerta gravado ainda vale? Só os de principais vigentes (alertas antigos de
   * Catherina/TR e André/TM já salvos na base são ignorados na leitura — nada é
   * apagado; o próximo recálculo do mês já não os gera).
   */
  function hasCoverageRules() {
    return COVERAGE_PRINCIPALS.length > 0;
  }

  function isActiveCoverageAlert(alert) {
    return COVERAGE_PRINCIPALS.some((principal) => principal.coverageCode === alert?.coverageCode);
  }

  function getCoverageAlertsForMonth(yearMonth) {
    return (AppData.state.coverageAlerts || []).filter(
      (alert) => alert.yearMonth === yearMonth && isActiveCoverageAlert(alert)
    );
  }

  function getCoverageAlertCount() {
    return (AppData.state.coverageAlerts || []).filter(isActiveCoverageAlert).length;
  }

  function countAutoPendingHolidays(company) {
    const data = AppData.getCompanyData(company);
    return (data.holidays || []).reduce((total, holiday) => {
      return (
        total +
        (holiday.workedEmployees || []).filter(
          (item) =>
            item.autoCreated &&
            !item.compensationDate &&
            !AppData.isAutoLinkVoidedByScale(holiday, item, data)
        ).length
      );
    }, 0);
  }

  function countAutoPendingHolidaysAllCompanies() {
    return AppData.COMPANIES.reduce(
      (sum, company) => sum + countAutoPendingHolidays(company),
      0
    );
  }

  function getHolidayDatesForCompany(company, state) {
    const dates = new Set();
    (state.calendarHolidays || []).forEach((holiday) => {
      const companies = holiday.companies || [];
      if (
        !companies.length ||
        companies.includes("ambas") ||
        companies.includes(company)
      ) {
        dates.add(holiday.date);
      }
    });
    (AppData.getCompanyData(company).holidays || []).forEach((holiday) => dates.add(holiday.date));
    return dates;
  }

  function addCalendarHoliday(holiday) {
    const state = AppData.state;
    if (!state.calendarHolidays) state.calendarHolidays = [];
    const name = String(holiday.name || "").trim();
    let date = String(holiday.date || "").trim();
    if (AppData.isPadroeiraBuziosName(name)) date = AppData.correctPadroeiraBuziosDate(date);
    state.calendarHolidays.push({
      id: `cal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      date,
      name,
      type: holiday.type || "nacional",
      companies: holiday.companies || []
    });
    AppData.saveState();
  }

  // REGRA FIXA: feriado cadastrado não se exclui (só o vínculo de um
  // funcionário). Mantida para compatibilidade; recusa sempre.
  function removeCalendarHoliday() {
    return false;
  }

  function updateCalendarHoliday(id, patch = {}) {
    const state = AppData.state;
    const holiday = (state.calendarHolidays || []).find((item) => item.id === id);
    if (!holiday) return false;
    if (patch.name !== undefined) holiday.name = String(patch.name || "").trim();
    if (patch.type !== undefined) holiday.type = patch.type || holiday.type || "nacional";
    if (patch.date !== undefined) {
      let date = String(patch.date || "").trim();
      if (AppData.isPadroeiraBuziosName(holiday.name)) date = AppData.correctPadroeiraBuziosDate(date);
      holiday.date = date;
    }
    if (Array.isArray(patch.companies)) holiday.companies = patch.companies;
    AppData.saveState();
    return true;
  }

  // ── Regras que BLOQUEIAM o salvamento da escala (2026-11-29) ─────────────
  // 1) Posto com cobertura obrigatória: titular sem trabalhar no dia (qualquer
  //    código não trabalhado) exige outro funcionário da mesma empresa com o
  //    código de cobertura do posto (AppData.resolveCoverageCodeForDate).
  // 2) Domingos intercalados (só Rosana Freitas): nunca 2 domingos seguidos
  //    trabalhados — inclusive o último domingo do mês anterior com o 1º do mês.
  // Puras: recebem getCode(employee, date) para validar o RASCUNHO da edição.

  /** Funcionária(s) com domingos intercalados obrigatórios (pedido do usuário: só a Rosana). */
  const STRICT_ALTERNATING_SUNDAY_NAMES = [["rosana", "freitas"]];

  function shiftISO(iso, days) {
    const [y, m, d] = String(iso).split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  function isOnDutyOnDate(employee, date) {
    const admission = String(employee?.admissionDate || "").slice(0, 10);
    if (admission && date < admission) return false;
    if (!isEmployeeActive(employee)) {
      const deactivated = String(employee?.deactivatedAt || "").slice(0, 10);
      if (!deactivated || date > deactivated) return false;
    }
    return true;
  }

  /**
   * options: { yearMonth, employees, getCode(employee, date) }
   * Retorna [{ employeeId, employeeName, date, situation, coverageCode, message }].
   */
  function validateCoverageForMonth(options = {}) {
    const employees = options.employees || [];
    const getCode = options.getCode;
    const violations = [];
    AppData.getDaysInMonth(options.yearMonth).forEach((date) => {
      employees.forEach((holder) => {
        const coverageCode = AppData.resolveCoverageCodeForDate(holder, date);
        if (!coverageCode || !isOnDutyOnDate(holder, date)) return;
        const code = String(getCode(holder, date) ?? "").trim();
        if (AppData.isWorkedScaleCode(code)) return;
        const covered = employees.some(
          (other) =>
            other.id !== holder.id &&
            isOnDutyOnDate(other, date) &&
            String(getCode(other, date) ?? "").trim() === coverageCode
        );
        if (covered) return;
        const name = holder.name || holder.id;
        violations.push({
          employeeId: holder.id,
          employeeName: name,
          date,
          situation: situationLabel(code),
          coverageCode,
          // false = só alerta (postos NM/NR, pedido de 2026-11-29): não impede salvar.
          blocking: !(AppData.isCoverageAlertOnly && AppData.isCoverageAlertOnly(coverageCode)),
          message: `${formatDateBR(date)} — ${name} está de ${situationLabel(code)} e ninguém está escalado com ${coverageCode} (cobertura do posto).`
        });
      });
    });
    return violations;
  }

  function isStrictAlternatingSundayEmployee(employee) {
    return AppData.nameMatchesTokens(employee?.name, STRICT_ALTERNATING_SUNDAY_NAMES);
  }

  /**
   * options: { yearMonth, employees, getCode(employee, date) }
   * Retorna [{ employeeId, employeeName, previousSunday, sunday, message }].
   */
  function validateAlternatingSundaysForMonth(options = {}) {
    const getCode = options.getCode;
    const sundays = AppData.getDaysInMonth(options.yearMonth).filter((date) => AppData.weekdayName(date) === "Domingo");
    const start = AppData.ALTERNATING_FIVE_SUNDAY_START;
    const violations = [];
    (options.employees || []).filter(isStrictAlternatingSundayEmployee).forEach((employee) => {
      sundays.forEach((sunday) => {
        if (sunday < start) return;
        const previousSunday = shiftISO(sunday, -7);
        if (!isOnDutyOnDate(employee, sunday) || !isOnDutyOnDate(employee, previousSunday)) return;
        const worked = (date) => AppData.isWorkedScaleCode(String(getCode(employee, date) ?? "").trim());
        if (!worked(previousSunday) || !worked(sunday)) return;
        const name = employee.name || employee.id;
        violations.push({
          employeeId: employee.id,
          employeeName: name,
          previousSunday,
          sunday,
          message: `${name} trabalha 2 domingos seguidos (${formatDateBR(previousSunday)} e ${formatDateBR(sunday)}) — os domingos de folga precisam ser intercalados.`
        });
      });
    });
    return violations;
  }

  window.ScaleRules = {
    STRICT_ALTERNATING_SUNDAY_NAMES,
    validateCoverageForMonth,
    validateAlternatingSundaysForMonth,
    isStrictAlternatingSundayEmployee,
    COVERAGE_PRINCIPALS,
    isScaleCodeWorked,
    isScaleCodeNotWorked,
    requiresCoverageSubstitution,
    getCoveragePrincipalStatus,
    computeCoverageAlertsForMonth,
    monthHasScaleData,
    syncAutoHolidaysWorkedForMonth,
    recomputeScaleIntegrations,
    getCoverageAlertsForMonth,
    getCoverageAlertCount,
    isActiveCoverageAlert,
    hasCoverageRules,
    countAutoPendingHolidays,
    countAutoPendingHolidaysAllCompanies,
    getHolidayDatesForCompany,
    addCalendarHoliday,
    updateCalendarHoliday,
    removeCalendarHoliday,
    getCalendarHolidaysOnDate,
    formatDateBR,
    situationLabel
  };
})();
