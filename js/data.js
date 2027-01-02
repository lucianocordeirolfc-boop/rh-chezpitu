(function () {
  const STORAGE_KEY = "chezPituPeopleSystem.v1";
  /** "1" = o servidor confirmou tudo que está na cópia local (ver js/session.js). */
  const CACHE_SYNCED_KEY = "rh.cacheSynced";
  const LEGACY_VT_BACKUP_KEY = "chezPituVtBackup.v1";

  // ───────────────────────────────────────────────────────────────────────────
  // RELÓGIO DE REFERÊNCIA (todos os computadores no mesmo tempo)
  //
  // Todo o desempate da sincronização é "newer-wins" por carimbo de tempo
  // (updatedAt, deletedAt, manualScaleMeta…). Usar o relógio do PC fazia com que
  // uma máquina atrasada perdesse SEMPRE o desempate: o que o usuário acabara de
  // digitar voltava sozinho ao valor antigo do outro computador.
  //
  // `now()` aplica o desvio entre o relógio local e o do servidor do Firebase
  // (.info/serverTimeOffset, informado por FirebaseSync.setSyncClockOffset).
  // Sem Firebase disponível o desvio é 0 e o comportamento é o de antes.
  // ───────────────────────────────────────────────────────────────────────────
  let syncClockOffsetMs = 0;

  function now() {
    return Date.now() + syncClockOffsetMs;
  }

  function setSyncClockOffset(offsetMs) {
    const parsed = Number(offsetMs);
    syncClockOffsetMs = Number.isFinite(parsed) ? parsed : 0;
    return syncClockOffsetMs;
  }

  function getSyncClockOffset() {
    return syncClockOffsetMs;
  }

  /**
   * Versão do esquema persistido sob STORAGE_KEY. O leitor (loadState) tolera
   * tanto o payload completo legado (sem schemaVersion) quanto os payloads
   * reduzidos ("slim"/"lean") — a migração é sempre não-destrutiva: o que falta
   * localmente é restaurado pelo merge com o Firebase (fonte de verdade).
   */
  const PERSIST_SCHEMA_VERSION = 2;
  const CACHE_VERSION = "v1";

  const COMPANIES = ["Chez Pitu", "Pengold"];
  const DEFAULT_SELECTED_COMPANY = "Pengold";
  const HOLIDAY_COMPENSATION_DAYS = 120;

  const ABSENCE_TYPE_SCALE_CODES = {
    "Atestado médico": "ATESTADO",
    "Licença maternidade": "LICENÇA",
    "Licença paternidade": "LICENÇA",
    "Licença INSS / Afastamento": "LICENÇA",
    "Licença não remunerada": "LICENÇA",
    "Falta justificada": "FALTA",
    Outro: "FALTA"
  };
  /** Valor interno do filtro "Todas" por página (não é chave de companies). */
  const PAGE_COMPANY_ALL = "__todas__";

  const PAGE_FILTER_KEYS = {
    dashboard: "dashboardEmpresaSelecionada",
    funcionarios: "cadastroEmpresaSelecionada",
    escala: "escalaEmpresaSelecionada",
    ferias: "ausenciasEmpresaSelecionada",
    "vale-transporte": "vtEmpresaSelecionada",
    feriados: "feriadosEmpresaSelecionada",
    contador: "contadorEmpresaSelecionada",
    cargos: "cargosEmpresaSelecionada",
    "quadro-vagas": "quadroVagasEmpresaSelecionada"
  };

  /**
   * Cargos e Salários + Quadro de Vagas (2026-11-22). Coleções por empresa,
   * registros com id/updatedAt: merge por id (newer-wins), exclusão com
   * tombstone + Lixeira. Regras de negócio em js/rh-catalog.js.
   */
  const RH_COLLECTIONS = ["cargos", "comissoes", "vagas", "candidatos", "admissoes"];

  const PAGE_MODULE_IDS = Object.keys(PAGE_FILTER_KEYS);

  const WEEK_DAYS = [
    "Segunda-feira",
    "Terça-feira",
    "Quarta-feira",
    "Quinta-feira",
    "Sexta-feira",
    "Sábado",
    "Domingo"
  ];

  const SCALE_CODES = [
    { code: "", label: "Trabalhado normal" },
    { code: "FOLGA", label: "Folga semanal" },
    { code: "DOM", label: "Folga de domingo" },
    { code: "FÉRIAS", label: "Férias" },
    { code: "CO", label: "Compensação de feriado" },
    // Termo aditivo CCT 2026/2027, cl. 7ª: folga semanal TRABALHADA e paga
    // (Súmula 146/TST) na Alta Temporada — dia TRABALHADO (VT, feriado) que conta
    // no total mensal de folgas (js/scale-5x2.js) e vai para o Contador. Desde
    // 2026-12-01 ("FP" na versão 20261201.01 — ainda lido como FT, fora da lista).
    { code: "FT", label: "Folga trabalhada (paga — cl. 7ª)" },
    // Home Office (2026-12-18): dia TRABALHADO em tudo (feriado, folgas, dias
    // seguidos, cobertura) — só não recebe vale-transporte (NO_VT_WORKED_CODES).
    { code: "HO", label: "Home Office (trabalhado, sem VT)" },
    { code: "MM", label: "Manhã Manutenção" },
    { code: "TM", label: "Tarde Manutenção" },
    { code: "NM", label: "Noite Manutenção" },
    { code: "MN", label: "Manhã" },
    { code: "TN", label: "Tarde" },
    { code: "NO", label: "Noite" },
    { code: "MR", label: "Manhã Recepção (cobertura)" },
    { code: "TR", label: "Tarde Recepção" },
    { code: "NR", label: "Noite Recepção" },
    { code: "ATESTADO", label: "Atestado" },
    { code: "FALTA", label: "Falta" },
    { code: "SUSPENSÃO", label: "Suspensão" },
    { code: "LICENÇA", label: "Licença" }
  ];

  const VT_WORKED_CODES = new Set(["", "MM", "TM", "NM", "MN", "TN", "NO", "MR", "TR", "NR", "FT", "FP"]);

  /** Dia trabalhado que NÃO dá direito a vale-transporte (sem deslocamento). */
  const NO_VT_WORKED_CODES = new Set(["HO"]);

  /**
   * Códigos que NUNCA contam como dia trabalhado (folga, ausência e compensação).
   * Fonte única de verdade compartilhada por VT, Escala, Feriados e Dashboard.
   */
  const NOT_WORKED_SCALE_CODES = new Set([
    "FOLGA",
    "DOM",
    "FÉRIAS",
    "CO",
    "ATESTADO",
    "FALTA",
    "SUSPENSÃO",
    "LICENÇA"
  ]);

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  function uid(prefix) {
    return `${prefix}-${now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  // Janela em que um funcionário recém-cadastrado ainda pode ser EXCLUÍDO.
  // Passadas 24h do cadastro, a exclusão é bloqueada permanentemente — inclusive
  // ao editar o cadastro. Nesse caso, apenas a inativação (status Inativo) é
  // permitida, preservando o histórico do funcionário.
  const EMPLOYEE_DELETE_WINDOW_MS = 24 * 60 * 60 * 1000;

  function canDeleteEmployee(employee) {
    if (!employee) return false;
    const createdAt = Number(employee.createdAt);
    // Sem carimbo de criação (cadastros anteriores a esta regra) => não excluível.
    if (!createdAt) return false;
    return now() - createdAt <= EMPLOYEE_DELETE_WINDOW_MS;
  }

  // ── Trilha de auditoria de funcionários ──────────────────────────────────
  // Registra QUEM (e-mail do usuário logado) fez QUAL ação e QUANDO. Nunca
  // apaga registros antigos; apenas mantém um teto para não estourar a cota.
  const AUDIT_LOG_LIMIT = 3000;
  const AUDIT_ACTION_LABELS = {
    cadastro: "Cadastrou",
    nova_admissao: "Cadastrou nova admissão (CPF já existente)",
    inativacao: "Inativou",
    reativacao: "Reativou",
    exclusao: "Excluiu",
    restauracao: "Restaurou"
  };

  // Por onde a data de compensação foi informada (ver stampWorkedCompensation).
  // Declarado no topo: loadState() roda antes do meio do arquivo (TDZ).
  const WORKED_VIA = {
    feriados: "Controle de Feriados",
    escala: "Escala (CO)",
    importacao: "Importação"
  };

  function currentUserEmail() {
    try {
      const g = typeof window !== "undefined" ? window : {};
      return g.AppAuth?.getUser?.()?.email || "sistema";
    } catch (_) {
      return "sistema";
    }
  }

  // Contador monotônico por dispositivo: desempata eventos gravados no mesmo
  // milissegundo, garantindo ordem de exibição estável.
  let auditSeq = 0;

  function recordAudit(action, info = {}) {
    if (!Array.isArray(state.auditLog)) state.auditLog = [];
    auditSeq += 1;
    state.auditLog.push({
      id: uid("audit"),
      at: now(),
      seq: auditSeq,
      action,
      employeeId: info.employeeId || "",
      employeeName: info.employeeName || "",
      company: info.company || "",
      ...(info.detail ? { detail: info.detail } : {}),
      user: currentUserEmail()
    });
    if (state.auditLog.length > AUDIT_LOG_LIMIT) {
      state.auditLog = state.auditLog.slice(-AUDIT_LOG_LIMIT);
    }
  }

  // Ordena crescente por (timestamp, seq) — seq desempata mesmo milissegundo.
  function compareAuditAsc(a, b) {
    return (a.at || 0) - (b.at || 0) || (a.seq || 0) - (b.seq || 0);
  }

  // Une duas trilhas de auditoria (local/remoto) sem duplicar por id. Mantém a
  // ordem cronológica e respeita o teto — usado no merge entre PCs.
  function mergeAuditLogs(localArr = [], remoteArr = []) {
    const map = new Map();
    [...(remoteArr || []), ...(localArr || [])].forEach((entry) => {
      if (entry && entry.id) map.set(entry.id, entry);
    });
    const merged = [...map.values()].sort(compareAuditAsc);
    return merged.length > AUDIT_LOG_LIMIT ? merged.slice(-AUDIT_LOG_LIMIT) : merged;
  }

  function getAuditLog(options = {}) {
    const list = Array.isArray(state.auditLog) ? [...state.auditLog] : [];
    const filtered = options.company
      ? list.filter((entry) => entry.company === options.company)
      : list;
    // Mais recentes primeiro para exibição (desempate estável por seq).
    filtered.sort((a, b) => -compareAuditAsc(a, b));
    return options.limit ? filtered.slice(0, options.limit) : filtered;
  }

  function getEmployeeAuditLog(employeeId, company) {
    return getAuditLog({ company }).filter((entry) => entry.employeeId === employeeId);
  }

  function addDays(isoDate, days) {
    const date = new Date(`${isoDate}T00:00:00`);
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
  }

  /** Primeiro dia do mês seguinte à data informada (regra para folga fixa). */
  function getNextMonthFirstDay(fromIso = todayISO()) {
    const date = new Date(`${fromIso}T00:00:00`);
    date.setMonth(date.getMonth() + 1, 1);
    return date.toISOString().slice(0, 10);
  }

  function formatDateBR(isoDate) {
    if (!isoDate) return "—";
    const [year, month, day] = String(isoDate).split("-");
    return `${day}/${month}/${year}`;
  }

  // ── 2ª folga semanal (escala 5x2, EC 141/2026) ──────────────────────────
  // Dia da semana da 2ª folga. Até 03/01/2027 vale só nas semanas (seg→dom) em
  // que o funcionário NÃO tem domingo de folga; desde 04/01/2027, na semana com
  // domingo de folga sai a folga mais próxima dele (losesFolgaToSunday). Exceção: 2ª folga "Domingo" vale todo domingo (código DOM). Guarda histórico {day, from, extraSundays}: mudar vale a partir da
  // próxima segunda-feira e nunca altera semana passada. `extraSundays` são
  // domingos de folga ADICIONAIS do mês (ex.: 2º domingo do regime feminino,
  // CLT art. 386) também só daqui para frente — o campo sundayOffWeeks do
  // cadastro não tem histórico, por isso não é alterado pela sugestão.
  // Nunca antes da primeira semana cobrada pela 5x2.
  const SECOND_FOLGA_START = "2026-12-21";
  // Sequência máx. sem folga (mesma regra do alerta Scale5x2.consecutiveWorkAlerts):
  // só FOLGA/DOM são folga; FÉRIAS/ATESTADO/LICENÇA/SUSPENSÃO zeram a contagem.
  const MAX_CONSECUTIVE_WORK_DAYS = 5;
  const RUN_REST_CODES = new Set(["FOLGA", "DOM"]);
  const RUN_RESET_CODES = new Set(["FÉRIAS", "ATESTADO", "LICENÇA", "SUSPENSÃO"]);


  function normalizeSecondFixedDayHistory(employee) {
    if (!employee || !Array.isArray(employee.secondFixedDayHistory)) return [];
    return employee.secondFixedDayHistory
      .map((entry) => ({
        day: String(entry?.day || "").trim(),
        from: String(entry?.from || "").trim(),
        extraSundays: normalizeSundayList(entry?.extraSundays)
      }))
      .filter((entry) => entry.from)
      .sort((a, b) => a.from.localeCompare(b.from));
  }

  function normalizeSundayList(value) {
    const list = Array.isArray(value) ? value : String(value || "").split(",");
    return [...new Set(list.map((n) => String(n).trim()).filter((n) => /^[1-5]$/.test(n)))].sort();
  }

  /** Entrada da 2ª folga vigente na data (ou null). */
  function resolveSecondFolgaEntry(employee, date) {
    if (!employee || !date || date < SECOND_FOLGA_START) return null;
    let found = null;
    normalizeSecondFixedDayHistory(employee).forEach((entry) => {
      if (entry.from <= date) found = entry;
    });
    return found;
  }

  function resolveSecondFixedDayForDate(employee, date) {
    return resolveSecondFolgaEntry(employee, date)?.day || "";
  }

  // REGRA FIXA (2026-11-17): domingos de folga alterados no cadastro valem A
  // PARTIR DA DATA DA ALTERAÇÃO. Histórico [{weeks, from}] — "from" vazio =
  // desde sempre. Sem histórico, vale o campo sundayOffWeeks (registro legado).
  function normalizeSundayOffHistory(employee) {
    if (!employee || !Array.isArray(employee.sundayOffWeeksHistory)) return [];
    return employee.sundayOffWeeksHistory
      .map((entry) => {
        const normalized = { weeks: normalizeSundayList(entry?.weeks).join(","), from: String(entry?.from || "").trim() };
        // Regime de domingos alternados do período (desde 2026-11-29). Entradas
        // antigas não têm o campo: valem pelo doubleSundayOff do cadastro.
        if (entry && entry.alternating !== undefined && entry.alternating !== null) {
          normalized.alternating = entry.alternating === true || entry.alternating === "true";
        }
        return normalized;
      })
      .sort((a, b) => a.from.localeCompare(b.from));
  }

  function isTrueFlag(value) {
    return value === true || value === "true";
  }

  // ── Domingos alternados (regime quinzenal) — REGRA 2026-11-29 ─────────────
  // Pedido do usuário: o regime alternado dá 2 domingos de folga no mês, mas no
  // mês com 5 domingos são 3 domingos alternados (1º, 3º e 5º) — assim nunca há
  // 2 domingos trabalhados seguidos, nem na virada do mês. Vale só para meses a
  // partir de dezembro/2026 (nada para trás muda).
  const ALTERNATING_FIVE_SUNDAY_START = "2026-12-01";
  const ALTERNATING_FIVE_SUNDAY_WEEKS = ["1", "3", "5"];

  /** Regime de domingos alternados vigente na data (histórico; legado = flag do cadastro). */
  function cadastroAlternatingForDate(employee, date) {
    let alternating = null;
    normalizeSundayOffHistory(employee).forEach((entry) => {
      if (entry.from && entry.from > date) return;
      alternating = entry.alternating === undefined ? null : entry.alternating;
    });
    return alternating === null ? isTrueFlag(employee?.doubleSundayOff) : alternating;
  }

  /** O mês da data tem 5 domingos? */
  function monthHasFiveSundays(isoDate) {
    const [y, m] = String(isoDate).split("-").map(Number);
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const firstWeekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    const firstSunday = 1 + ((7 - firstWeekday) % 7);
    return firstSunday + 28 <= daysInMonth;
  }

  /**
   * Domingo de mês com 5 domingos para funcionário no regime alternado?
   * Nesse caso a folga é sempre no 1º, 3º e 5º domingos (substitui o par do
   * cadastro e os domingos adicionais da 5x2).
   */
  function isFiveSundayAlternating(employee, date) {
    if (!employee || !date || date < ALTERNATING_FIVE_SUNDAY_START) return false;
    if (weekdayName(date) !== "Domingo") return false;
    if (!monthHasFiveSundays(date)) return false;
    if (resolveFixedDayForDate(employee, date) === "Domingo") return false;
    return cadastroAlternatingForDate(employee, date);
  }

  /** Domingos de folga do CADASTRO vigentes na data (sem os adicionais da 5x2). */
  function cadastroSundayWeeksForDate(employee, date) {
    const history = normalizeSundayOffHistory(employee);
    if (!history.length) return normalizeSundayList(employee?.sundayOffWeeks);
    let weeks = "";
    history.forEach((entry) => {
      if (!entry.from || entry.from <= date) weeks = entry.weeks;
    });
    return normalizeSundayList(weeks);
  }

  /** Aplica a troca de domingos ao histórico — só da data da alteração em diante. */
  function scheduleSundayOffWeeks(existing, requested, requestedAlternating) {
    const next = normalizeSundayList(requested).join(",");
    if (!existing) return { sundayOffWeeks: next, sundayOffWeeksHistory: [] };
    const current = normalizeSundayList(existing.sundayOffWeeks).join(",");
    const currentAlt = isTrueFlag(existing.doubleSundayOff);
    const nextAlt = requestedAlternating === undefined ? currentAlt : isTrueFlag(requestedAlternating);
    const history = normalizeSundayOffHistory(existing);
    if (next === current && nextAlt === currentAlt) return { sundayOffWeeks: next, sundayOffWeeksHistory: history };
    const from = todayISO();
    const kept = history.length
      ? history.filter((entry) => !entry.from || entry.from < from)
      : [{ weeks: current, from: "", alternating: currentAlt }];
    if (!kept.length) kept.push({ weeks: current, from: "", alternating: currentAlt });
    // Entradas antigas sem o regime gravado: fixa o que valia até agora.
    kept.forEach((entry) => {
      if (entry.alternating === undefined) entry.alternating = currentAlt;
    });
    const last = kept[kept.length - 1];
    if (last.weeks !== next || last.alternating !== nextAlt) kept.push({ weeks: next, from, alternating: nextAlt });
    return { sundayOffWeeks: next, sundayOffWeeksHistory: kept };
  }

  /**
   * Domingos ADICIONAIS da 5x2 que valem na data (REGRA 2026-11-30, pedido do
   * usuário — caso Claudiana): 2 domingos de folga no mês só com "Domingos
   * alternados" marcado no cadastro (vigente na data). Sem o regime, o
   * adicional só vale para quem não tem nenhum domingo no cadastro e no máximo
   * 1 (Lei 10.101/2000, art. 6º). O histórico gravado não é alterado.
   */
  function effectiveExtraSundays(employee, date, base) {
    const extra = resolveSecondFolgaEntry(employee, date)?.extraSundays || [];
    if (!extra.length) return [];
    if (cadastroAlternatingForDate(employee, date)) return extra;
    const cadastro = base || cadastroSundayWeeksForDate(employee, date);
    return cadastro.length ? [] : extra.slice(0, 1);
  }

  /** Domingos de folga do mês vigentes na data: cadastro + adicionais da 5x2. */
  function sundayOffWeeksForDate(employee, date) {
    const base = cadastroSundayWeeksForDate(employee, date);
    const extra = effectiveExtraSundays(employee, date, base);
    return normalizeSundayList([...base, ...extra]);
  }

  function addDaysISO(iso, days) {
    const [y, m, d] = String(iso).split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  /** Domingo que fecha a semana (seg→dom) da data. */
  function sundayOfWeek(iso) {
    const [y, m, d] = String(iso).split("-").map(Number);
    const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    return addDaysISO(iso, weekday === 0 ? 0 : 7 - weekday);
  }

  /** A semana da data já tem domingo de folga pelo cadastro (DOM)? */
  function weekHasCadastroSundayOff(employee, date) {
    const sunday = sundayOfWeek(date);
    if (resolveFixedDayForDate(employee, sunday) === "Domingo") return false; // domingo é a folga fixa
    if (isFiveSundayAlternating(employee, sunday)) {
      return ALTERNATING_FIVE_SUNDAY_WEEKS.includes(String(getNthSundayOfMonth(sunday)));
    }
    return sundayOffWeeksForDate(employee, sunday).includes(String(getNthSundayOfMonth(sunday)));
  }

  // ── Domingo de folga tira a folga mais próxima — REGRA 2026-12-30 ─────────
  // Pedido do usuário: "sempre que tiver folga aos domingos, deve perder uma
  // folga da semana, sempre a mais próxima". Semana DOMINGO→SÁBADO (corrigido em
  // 2026-12-30, caso Edna: domingo 03/01 tira a quarta 06/01): das 2 folgas da
  // semana (folga fixa + 2ª folga 5x2 ou 2ª folga fixa) sai a primeira depois do
  // domingo e fica a mais distante — assim o padrão do cadastro nunca passa de
  // 5 dias seguidos, e a exceção do 6º dia não se aplica mais. Quem só tem 1
  // folga na semana além do domingo não perde nada (mínimo de 2), nem quem tem
  // "Domingos alternados" marcado (pedido do usuário, 2026-12-30). Vale a partir
  // do domingo 03/01/2027 (dias de 04/01 em diante); antes disso continua a regra anterior.
  const SUNDAY_DROPS_NEAREST_START = "2027-01-04";
  const WEEK_ORDER = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

  /**
   * A folga semanal que cairia em `date` é retirada pelo domingo de folga que
   * abre a semana (dom→sáb)? As folgas são lidas pelo cadastro vigente na
   * própria data e o domingo pelo vigente no domingo: trocar no meio da semana
   * não muda os dias que já passaram.
   */
  function losesFolgaToSunday(employee, date) {
    if (!employee || !date || date < SUNDAY_DROPS_NEAREST_START) return false;
    const fixed = resolveFixedDayForDate(employee, date);
    const fixed2 = resolveFixedDay2ForDate(employee, date);
    const first = WEEK_ORDER.indexOf(fixed);
    const second = WEEK_ORDER.indexOf(fixed2 || resolveSecondFixedDayForDate(employee, date));
    if (first < 0 || second < 0) return false; // só 1 folga na semana, ou o domingo já é uma das 2
    if (weekdayName(date) !== WEEK_ORDER[Math.min(first, second)]) return false;

    const sunday = addDaysISO(date, -(1 + Math.min(first, second)));
    const fixed2OnSunday = resolveFixedDay2ForDate(employee, sunday);
    if (resolveFixedDayForDate(employee, sunday) === "Domingo" || fixed2OnSunday === "Domingo") return false;
    // Domingos alternados marcado no cadastro: não perde folga (2026-12-30).
    if (cadastroAlternatingForDate(employee, sunday)) return false;
    // Com 2ª folga fixa, os domingos adicionais da 5x2 não se aplicam.
    const weeks = fixed2OnSunday ? cadastroSundayWeeksForDate(employee, sunday) : sundayOffWeeksForDate(employee, sunday);
    return weeks.includes(String(getNthSundayOfMonth(sunday)));
  }

  // ── Cobertura obrigatória do posto — REGRA 2026-11-29 ─────────────────────
  // Pedido do usuário: quando o titular de um posto não trabalha (folga,
  // domingo, CO, férias, atestado, licença, falta…), alguém da mesma empresa
  // precisa estar na escala com o CÓDIGO DE COBERTURA do posto naquele dia;
  // senão a escala não é salva. O posto fica no cadastro (`coverageHistory`
  // [{code, from}], vale a partir da data em que é salvo — nada para trás) e
  // passa para quem assume quando o titular é inativado.
  // Titulares iniciais (sem coverageHistory gravado): reconhecidos pelo nome,
  // só em memória — nada é gravado na base por causa disso.
  const COVERAGE_RULE_START = "2026-12-01";
  const COVERAGE_CODES = ["MM", "TM", "NM", "MN", "TN", "NO", "MR", "TR", "NR"];
  // 2026-11-29 (pedido do usuário): postos de Fernando (NM) e Carlos Andrey (NR)
  // só ALERTAM — a escala pode ser salva sem a cobertura. A regra segue o posto
  // (quem assumir herda o alerta). Os demais postos continuam bloqueando.
  const COVERAGE_ALERT_ONLY_CODES = ["NM", "NR"];

  function isCoverageAlertOnly(code) {
    return COVERAGE_ALERT_ONLY_CODES.includes(String(code || "").trim().toUpperCase());
  }
  const COVERAGE_SEED = [
    { label: "Fernando Conceição", code: "NM", names: [["fernando", "conceicao"]] },
    { label: "Carlos Andrey", code: "NR", names: [["carlos", "andrey"], ["carlos", "andrei"]] },
    { label: "Rosana Freitas", code: "MR", names: [["rosana", "freitas"]] },
    {
      label: "Catherina Vitória",
      code: "TR",
      names: [["catherina", "victoria"], ["catherina", "vitoria"], ["catarina", "victoria"], ["catarina", "vitoria"], ["catherina", "azeredo"]]
    },
    { label: "André Justo", code: "TM", names: [["andre", "justo"]] }
  ];

  function nameWords(name) {
    return String(name || "")
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
  }

  /** Todas as palavras de algum dos conjuntos aparecem no nome (palavra inteira)? */
  function nameMatchesTokens(name, tokenSets) {
    const words = new Set(nameWords(name));
    return (tokenSets || []).some((tokens) => tokens.every((token) => words.has(token)));
  }

  function seedCoverageCode(employee) {
    if (!employee) return "";
    return COVERAGE_SEED.find((seed) => nameMatchesTokens(employee.name, seed.names))?.code || "";
  }

  function normalizeCoverageCode(value) {
    const code = String(value || "").trim().toUpperCase();
    return COVERAGE_CODES.includes(code) ? code : "";
  }

  /** Histórico gravado do posto, ou null quando nunca foi configurado no cadastro. */
  function normalizeCoverageHistory(employee) {
    if (!employee || !Array.isArray(employee.coverageHistory)) return null;
    return employee.coverageHistory
      .map((entry) => ({ code: normalizeCoverageCode(entry?.code), from: String(entry?.from || "").trim() }))
      .filter((entry) => entry.from)
      .sort((a, b) => a.from.localeCompare(b.from));
  }

  /** Código de cobertura exigido pelo posto do funcionário na data ("" = nenhum). */
  function resolveCoverageCodeForDate(employee, date) {
    if (!employee || !date || date < COVERAGE_RULE_START) return "";
    const history = normalizeCoverageHistory(employee);
    if (!history) return seedCoverageCode(employee);
    let code = "";
    history.forEach((entry) => {
      if (entry.from <= date) code = entry.code;
    });
    return code;
  }

  /** Código do posto mais recente (inclui troca já agendada) — para o formulário. */
  function getCurrentCoverageCode(employee) {
    const history = normalizeCoverageHistory(employee);
    if (!history) return seedCoverageCode(employee);
    return history.length ? history[history.length - 1].code : "";
  }

  /** Aplica a troca do posto ao histórico — só da data da alteração em diante. */
  function scheduleCoverageChange(existing, requested) {
    const next = normalizeCoverageCode(requested);
    const today = todayISO();
    const from = today > COVERAGE_RULE_START ? today : COVERAGE_RULE_START;
    const stored = normalizeCoverageHistory(existing);
    const seed = stored ? "" : seedCoverageCode(existing);
    const base = stored || (seed ? [{ code: seed, from: COVERAGE_RULE_START }] : []);
    const last = base.length ? base[base.length - 1].code : "";
    if (next === last) return stored || (base.length ? base : undefined);
    const kept = base.filter((entry) => entry.from < from);
    const previous = kept.length ? kept[kept.length - 1].code : "";
    if (previous !== next) kept.push({ code: next, from });
    return kept;
  }

  /**
   * Passa o posto do titular inativado para quem assume (a partir de hoje).
   * O titular não é alterado (o histórico dele fica como está). Retorna o
   * código transferido ou "" se o titular não tinha posto.
   */
  function transferCoveragePost(fromEmployeeId, toEmployeeId, company) {
    const data = getCompanyData(company);
    const holder = (data.employees || []).find((item) => item.id === fromEmployeeId);
    const successor = (data.employees || []).find((item) => item.id === toEmployeeId);
    if (!holder || !successor || holder.id === successor.id) return "";
    const code = getCurrentCoverageCode(holder);
    if (!code) return "";
    const history = scheduleCoverageChange(successor, code);
    if (history) successor.coverageHistory = history;
    successor.updatedAt = now();
    saveState();
    return code;
  }

  /** Próxima segunda-feira depois de hoje, nunca antes do início da 5x2. */
  function nextSecondFolgaStart() {
    const today = todayISO();
    const [y, m, d] = today.split("-").map(Number);
    const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const nextMonday = addDaysISO(today, weekday === 1 ? 7 : (8 - weekday) % 7 || 7);
    return nextMonday > SECOND_FOLGA_START ? nextMonday : SECOND_FOLGA_START;
  }

  /** Aplica a 2ª folga (e domingos adicionais) ao histórico — somente para frente. */
  function scheduleSecondFixedDay(existing, requested, requestedSundays) {
    const history = normalizeSecondFixedDayHistory(existing);
    const last = history.length ? history[history.length - 1] : { day: "", extraSundays: [] };
    const next = String(requested ?? last.day ?? "").trim();
    const nextSundays = requestedSundays === undefined ? last.extraSundays : normalizeSundayList(requestedSundays);
    const same = (entry) => entry.day === next && entry.extraSundays.join(",") === nextSundays.join(",");
    if (same(last)) return history;
    const from = nextSecondFolgaStart();
    const kept = history.filter((entry) => entry.from < from);
    if (kept.length && same(kept[kept.length - 1])) return kept;
    if (!kept.length && !next && !nextSundays.length) return kept;
    kept.push({ day: next, from, extraSundays: nextSundays });
    return kept;
  }

  function normalizeFixedDayHistory(employee) {
    if (!employee || !Array.isArray(employee.fixedDayHistory)) return [];
    return employee.fixedDayHistory
      .map((entry) => ({
        fixedDay: String(entry.fixedDay || "").trim(),
        from: String(entry.from || "").trim(),
        to: String(entry.to || "").trim()
      }))
      // Entrada "sem folga" só é mantida quando delimita um período (regra
      // de 2026-11-17); registros antigos vazios continuam descartados.
      .filter((entry) => entry.fixedDay || entry.to || entry.from);
  }

  function resolveFixedDayForDate(employee, date) {
    if (!employee) return "";
    const history = normalizeFixedDayHistory(employee);
    if (history.length) {
      for (const entry of history) {
        const from = entry.from || "0000-01-01";
        const to = entry.to || "9999-12-31";
        if (date >= from && date <= to) return entry.fixedDay;
      }
    }
    return String(employee.fixedDay || "").trim();
  }

  // ── 2ª folga fixa (REGRA 2026-11-29) ───────────────────────────────────
  // Para quem folga 2 dias fixos TODA semana (ex.: sábado + domingo),
  // independente da escala 5x2. Mesmo histórico da folga fixa
  // ({fixedDay, from, to}): a troca vale a partir da data da alteração e nada
  // para trás muda. Enquanto vigente, a 2ª folga da 5x2 (e os domingos
  // adicionais dela) não se aplica ao funcionário.
  function fixedDay2View(employee) {
    return employee ? { fixedDay: employee.fixedDay2 || "", fixedDayHistory: employee.fixedDay2History } : null;
  }

  function resolveFixedDay2ForDate(employee, date) {
    return employee ? resolveFixedDayForDate(fixedDay2View(employee), date) : "";
  }

  function scheduleFixedDayChange(existing, newFixedDay) {
    const oldDay = String(existing?.fixedDay || "").trim();
    const nextDay = String(newFixedDay || "").trim();

    if (!existing) {
      return { fixedDay: nextDay, fixedDayHistory: [] };
    }

    if (oldDay === nextDay) {
      return {
        fixedDay: nextDay,
        fixedDayHistory: normalizeFixedDayHistory(existing)
      };
    }

    // REGRA FIXA (2026-11-17): a nova folga fixa vale A PARTIR DA DATA DA
    // ALTERAÇÃO; nada anterior muda (o dia de ontem para trás segue a folga
    // antiga). Antes valia só no 1º dia do mês seguinte. Trocas agendadas que
    // ainda não começaram são substituídas pela nova.
    const effectiveFrom = todayISO();
    const lastDayBefore = addDays(effectiveFrom, -1);
    let history = normalizeFixedDayHistory(existing).filter((entry) => !entry.from || entry.from < effectiveFrom);

    if (!history.length && oldDay) {
      history.push({ fixedDay: oldDay, from: "", to: lastDayBefore });
    } else if (!history.length && !oldDay) {
      history.push({ fixedDay: "", from: "", to: lastDayBefore });
    } else {
      history = history.map((entry) => {
        if (!entry.to || entry.to >= effectiveFrom) {
          return { ...entry, to: lastDayBefore };
        }
        return entry;
      });
    }

    history.push({ fixedDay: nextDay, from: effectiveFrom, to: "" });

    return { fixedDay: nextDay, fixedDayHistory: history };
  }

  // ── Horário de trabalho (REGRA 2026-12-28) ─────────────────────────────
  // Mesma regra da folga: trocar o horário vale A PARTIR de uma data (hoje ou
  // futura); nada para trás muda. `shiftHistory` = [{shift, from}] (from "" =
  // desde sempre); `defaultShift` é sempre o último horário (inclusive o já
  // agendado). Registro sem histórico usa `defaultShift` em qualquer data.
  function normalizeShiftHistory(employee) {
    if (!employee || !Array.isArray(employee.shiftHistory)) return [];
    return employee.shiftHistory
      .filter(Boolean)
      .map((entry) => ({ shift: String(entry.shift || "").trim(), from: String(entry.from || "").trim() }))
      .sort((a, b) => a.from.localeCompare(b.from));
  }

  /** Horário vigente na data. */
  function resolveShiftForDate(employee, date) {
    const history = normalizeShiftHistory(employee);
    if (!history.length) return String(employee?.defaultShift || "").trim();
    let shift = history[0].from ? "" : history[0].shift;
    history.forEach((entry) => {
      if (entry.from <= date) shift = entry.shift;
    });
    return shift;
  }

  /** Troca de horário ainda não iniciada: {shift, from} ou null. */
  function getPendingShiftChange(employee) {
    const today = todayISO();
    return normalizeShiftHistory(employee).find((entry) => entry.from > today) || null;
  }

  /** Horários do mês: o do dia 1 (from "") e cada troca ocorrida dentro do mês. */
  function getShiftsForMonth(employee, yearMonth) {
    const firstDay = `${yearMonth}-01`;
    const changes = normalizeShiftHistory(employee).filter(
      (entry) => entry.from > firstDay && entry.from.slice(0, 7) === yearMonth
    );
    return [{ shift: resolveShiftForDate(employee, firstDay), from: "" }, ...changes];
  }

  /** Aplica a troca ao histórico. Sem `from`: vale a partir de hoje. */
  function scheduleShiftChange(existing, requested, from) {
    const next = String(requested || "").trim();
    const current = String(existing?.defaultShift || "").trim();
    if (!existing) return { defaultShift: next, shiftHistory: [] };
    const history = normalizeShiftHistory(existing);
    if (!from && next === current) return { defaultShift: next, shiftHistory: history };
    const today = todayISO();
    const start = from && from > today ? from : today;
    const kept = history.length
      ? history.filter((entry) => !entry.from || entry.from < start)
      : [{ shift: current, from: "" }];
    if (!kept.length) kept.push({ shift: "", from: "" });
    if (kept[kept.length - 1].shift !== next) kept.push({ shift: next, from: start });
    return { defaultShift: next, shiftHistory: kept };
  }

  /**
   * Troca de horário em lote (Cadastro → Alterar horários). Só mexe no horário;
   * recusa data passada. changes = [{employeeId, shift}]. Retorna quantos mudaram.
   */
  function applyShiftChanges(company, changes, from) {
    const date = String(from || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Informe a data de início dos novos horários.");
    if (date < todayISO()) throw new Error("A data de início não pode ser anterior a hoje: horários passados não são alterados.");
    const employees = getCompanyData(company).employees || [];
    let changed = 0;
    (changes || []).forEach((change) => {
      const employee = employees.find((item) => item.id === change.employeeId);
      const shift = String(change.shift || "").trim();
      if (!employee || !shift || resolveShiftForDate(employee, date) === shift) return;
      Object.assign(employee, scheduleShiftChange(employee, shift, date));
      employee.updatedAt = now();
      changed += 1;
    });
    if (changed) saveState();
    return changed;
  }

  function getFixedDayChangeInfo(employee) {
    if (!employee) return null;
    const today = todayISO();
    const currentDay = resolveFixedDayForDate(employee, today);
    const nextDay = String(employee.fixedDay || "").trim();
    if (currentDay === nextDay) return null;
    // Troca agendada antes da regra de 2026-11-17 (ex.: para 01/12): usa a data gravada.
    const pending = normalizeFixedDayHistory(employee).find((entry) => entry.from && entry.from > today);
    const effectiveFrom = pending?.from || getNextMonthFirstDay();
    return {
      currentDay,
      nextDay,
      effectiveFrom,
      effectiveFromLabel: formatDateBR(effectiveFrom)
    };
  }

  function diffDays(fromISO, toISO) {
    const from = new Date(`${fromISO}T00:00:00`);
    const to = new Date(`${toISO}T00:00:00`);
    return Math.ceil((to - from) / 86400000);
  }

  function monthKey(date = new Date()) {
    return date.toISOString().slice(0, 7);
  }

  function getDaysInMonth(yearMonth) {
    const [year, month] = yearMonth.split("-").map(Number);
    const date = new Date(year, month - 1, 1);
    const days = [];

    while (date.getMonth() === month - 1) {
      days.push(date.toISOString().slice(0, 10));
      date.setDate(date.getDate() + 1);
    }

    return days;
  }

  function weekdayName(isoDate) {
    const date = new Date(`${isoDate}T00:00:00`);
    const index = date.getDay();
    const names = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
    return names[index];
  }

  function isBetween(dateISO, startISO, endISO) {
    return dateISO >= startISO && dateISO <= endISO;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // PROTEÇÃO DOS DADOS DA EMPRESA (dados críticos — nunca apagar automaticamente)
  // ─────────────────────────────────────────────────────────────────────────
  const COMPANY_CRITICAL_FIELDS = [
    { key: "legalName", label: "Razão Social" },
    { key: "tradeName", label: "Nome Fantasia" },
    { key: "cnpj", label: "CNPJ" },
    { key: "responsibleName", label: "Responsável" },
    { key: "address", label: "Endereço" },
    { key: "phones", label: "Telefones" },
    { key: "email", label: "E-mail" },
    { key: "bankInfo", label: "Dados Bancários" },
    { key: "logoDataUrl", label: "Logo" },
    { key: "contadorInfo", label: "Informações do Contador" },
    { key: "vtInfo", label: "Informações do Vale Transporte" }
  ];
  const COMPANY_INFO_HISTORY_LIMIT = 15;
  /** CNPJ pode estar salvo sob qualquer um destes nomes de campo. */
  const COMPANY_CNPJ_FIELDS = ["cnpj", "CNPJ", "document", "taxId", "companyCnpj"];

  function emptyCompanyInfo(companyName = "") {
    const info = {};
    COMPANY_CRITICAL_FIELDS.forEach((field) => {
      info[field.key] = "";
    });
    info.legalName = companyName;
    info.updatedAt = 0;
    return info;
  }

  function resolveCompanyCnpj(info) {
    if (!info || typeof info !== "object") return "";
    for (const field of COMPANY_CNPJ_FIELDS) {
      const value = info[field];
      if (value != null && String(value).trim()) return String(value).trim();
    }
    return "";
  }

  /** Um registro é "significativo" (válido) se tiver CNPJ OU Razão Social. */
  function isMeaningfulCompanyInfo(info) {
    if (!info || typeof info !== "object") return false;
    const cnpj = resolveCompanyCnpj(info);
    const legal = String(info.legalName || "").trim();
    return Boolean(cnpj || legal);
  }

  function valueIsFilled(value) {
    return value !== null && value !== undefined && String(value).trim() !== "";
  }

  /**
   * Merge campo a campo que NUNCA substitui um valor preenchido por vazio/null/undefined.
   * Só sobrescreve quando o valor de entrada está realmente preenchido.
   */
  function mergeCompanyInfoPreserving(existing = {}, incoming = {}) {
    const result = { ...(existing || {}) };
    Object.keys(incoming || {}).forEach((key) => {
      if (valueIsFilled(incoming[key])) result[key] = incoming[key];
    });
    return result;
  }

  function normalizeCompanyInfoShape(info, companyName = "") {
    const base = emptyCompanyInfo(companyName);
    const merged = { ...base, ...(info || {}) };
    // Consolida CNPJ vindo de campos variantes para o campo canônico `cnpj`.
    const cnpj = resolveCompanyCnpj(merged);
    if (cnpj && !valueIsFilled(merged.cnpj)) merged.cnpj = cnpj;
    return merged;
  }

  function ensureCompanyInfoBackupStores(targetState) {
    if (!targetState.companyInfoBackup || typeof targetState.companyInfoBackup !== "object") {
      targetState.companyInfoBackup = {};
    }
    if (!targetState.companyInfoHistory || typeof targetState.companyInfoHistory !== "object") {
      targetState.companyInfoHistory = {};
    }
  }

  /** Guarda backup + histórico de uma versão válida dos dados da empresa. */
  function backupCompanyInfoInState(targetState, company, info) {
    if (!isMeaningfulCompanyInfo(info)) return;
    ensureCompanyInfoBackupStores(targetState);
    const snapshot = { ...info };
    const prev = targetState.companyInfoBackup[company];
    targetState.companyInfoBackup[company] = snapshot;
    // Só registra no histórico se mudou de fato.
    if (!prev || JSON.stringify(prev) !== JSON.stringify(snapshot)) {
      const hist = Array.isArray(targetState.companyInfoHistory[company])
        ? targetState.companyInfoHistory[company]
        : [];
      hist.unshift({ info: snapshot, at: snapshot.updatedAt || now() });
      targetState.companyInfoHistory[company] = hist.slice(0, COMPANY_INFO_HISTORY_LIMIT);
    }
  }

  function getCompanyInfoBackup(targetState, company) {
    const direct = targetState.companyInfoBackup?.[company];
    if (isMeaningfulCompanyInfo(direct)) return direct;
    const fromHistory = targetState.companyInfoHistory?.[company]?.find((entry) =>
      isMeaningfulCompanyInfo(entry?.info)
    );
    return fromHistory?.info || null;
  }

  /**
   * Recuperação automática: se a empresa estiver sem CNPJ e sem Razão Social
   * (vazia/resetada) mas existir backup válido, restaura. Caso contrário,
   * mantém o que existe e atualiza o backup com a versão válida atual.
   */
  function recoverCompanyInfoForState(targetState) {
    ensureCompanyInfoBackupStores(targetState);
    let recovered = false;
    companyKeysFromState(targetState).forEach((company) => {
      const block = targetState.companies?.[company];
      if (!block) return;
      const info = normalizeCompanyInfoShape(block.companyInfo, company);
      const backup = getCompanyInfoBackup(targetState, company);

      // Recuperação campo a campo: preenche QUALQUER campo crítico vazio a partir do
      // backup válido — nunca apaga o que já existe. Cobre "sem CNPJ", "sem Razão
      // Social" e "empresa vazia".
      if (backup) {
        let filled = false;
        COMPANY_CRITICAL_FIELDS.forEach((field) => {
          if (!valueIsFilled(info[field.key]) && valueIsFilled(backup[field.key])) {
            info[field.key] = backup[field.key];
            filled = true;
          }
        });
        if (filled) {
          recovered = true;
          console.warn(`[AppData] Dados da empresa "${company}" recuperados do backup.`);
        }
      }

      // Garante uma Razão Social mínima (nome da empresa) só para exibição.
      if (!valueIsFilled(info.legalName)) info.legalName = company;

      block.companyInfo = info;
      if (isMeaningfulCompanyInfo(info)) backupCompanyInfoInState(targetState, company, info);
    });
    return recovered;
  }

  function createCompanyData(companyName = "") {
    return {
      companyInfo: emptyCompanyInfo(companyName),
      employees: [],
      vacations: [],
      absences: [],
      holidays: [],
      manualScale: {},
      manualScaleMeta: {},
      contadorLancamentos: {},
      // Líquidos dos contracheques por mês: { "aaaa-mm": [{ employeeId, valor, updatedAt }] }.
      contadorLiquidos: {},
      // Observações da Escala de Folga impressa, por mês: { "aaaa-mm": { text, updatedAt } }.
      scaleNotes: {},
      cargos: [],
      comissoes: [],
      vagas: [],
      candidatos: [],
      admissoes: []
    };
  }

  function getCompanies() {
    if (!state?.companies || typeof state.companies !== "object") {
      return [...COMPANIES];
    }
    const keys = Object.keys(state.companies);
    const ordered = [];
    COMPANIES.forEach((company) => {
      if (state.companies[company]) ordered.push(company);
    });
    keys.forEach((company) => {
      if (!ordered.includes(company)) ordered.push(company);
    });
    if (!ordered.length) return [...COMPANIES];
    return ordered;
  }

  function ensureVtStructuresForCompany(company) {
    const vt = ensureValeTransporteState();
    if (!vt.discountValues[company]) vt.discountValues[company] = {};
    if (!vt.deductionDays[company]) vt.deductionDays[company] = {};
  }

  function registerCompany(companyKey) {
    const name = String(companyKey || "").trim();
    if (!name) throw new Error("Informe o nome da empresa.");
    if (state.companies[name]) throw new Error("Esta empresa já está cadastrada.");
    state.companies[name] = createCompanyData(name);
    ensureCompanyDataShape(state.companies[name]);
    ensureVtStructuresForCompany(name);
    saveState();
    return name;
  }

  function mergeSavedCompanyBlocks(parsed, defaults) {
    parsed.companies = parsed.companies || {};
    const allKeys = new Set([...COMPANIES, ...Object.keys(parsed.companies)]);
    allKeys.forEach((company) => {
      parsed.companies[company] = {
        ...defaults.companies[company] || createCompanyData(company),
        ...(parsed.companies[company] || {})
      };
      parsed.companies[company].companyInfo = {
        ...(defaults.companies[company]?.companyInfo || createCompanyData(company).companyInfo),
        ...(parsed.companies[company].companyInfo || {})
      };
      parsed.companies[company].employees = parsed.companies[company].employees || [];
      parsed.companies[company].manualScale = parsed.companies[company].manualScale || {};
      normalizeCompanyHolidays(parsed.companies[company]);
      parsed.companies[company].vacations = parsed.companies[company].vacations || [];
      parsed.companies[company].absences = parsed.companies[company].absences || [];
      normalizeCompanyBlock(parsed.companies[company]);
    });
    return parsed;
  }

  function createDefaultPageFilters(legacyCompany = DEFAULT_SELECTED_COMPANY) {
    const filters = {};
    const singleDefault = COMPANIES.includes(legacyCompany) ? legacyCompany : COMPANIES[0];
    PAGE_MODULE_IDS.forEach((moduleId) => {
      filters[moduleId] = singleDefault;
    });
    filters.dashboard = PAGE_COMPANY_ALL;
    filters.funcionarios = PAGE_COMPANY_ALL;
    return filters;
  }

  function isValidStoredPageFilter(value, companiesMap = state?.companies) {
    if (value === PAGE_COMPANY_ALL || value === "todas" || value === "Todas") return true;
    return Boolean(companiesMap?.[value]) || COMPANIES.includes(value);
  }

  function normalizePageFilterValue(value, fallback = DEFAULT_SELECTED_COMPANY, companiesMap = state?.companies) {
    if (value === PAGE_COMPANY_ALL || value === "todas" || value === "Todas" || value === "ambas") {
      return PAGE_COMPANY_ALL;
    }
    if (value && (companiesMap?.[value] || COMPANIES.includes(value))) return value;
    const fb = COMPANIES.includes(fallback) ? fallback : COMPANIES[0];
    return fb;
  }

  function isPageCompanyAll(value) {
    return normalizePageFilterValue(value) === PAGE_COMPANY_ALL;
  }

  function migratePageFilters(parsed, defaults) {
    const legacy =
      parsed.selectedCompany ||
      parsed.pageFilters?.escala ||
      parsed.pageFilters?.funcionarios ||
      DEFAULT_SELECTED_COMPANY;
    const companiesMap = parsed.companies || defaults.companies || {};
    parsed.pageFilters = { ...createDefaultPageFilters(legacy), ...(parsed.pageFilters || {}) };
    PAGE_MODULE_IDS.forEach((moduleId) => {
      const lsKey = PAGE_FILTER_KEYS[moduleId];
      let value = parsed.pageFilters[moduleId];
      if (!isValidStoredPageFilter(value, companiesMap)) {
        try {
          const fromLs = lsKey ? localStorage.getItem(lsKey) : null;
          if (fromLs) value = fromLs;
        } catch (_) {
          /* ignore */
        }
      }
      if (!isValidStoredPageFilter(value, companiesMap)) {
        value = moduleId === "dashboard" || moduleId === "funcionarios" ? PAGE_COMPANY_ALL : legacy;
      }
      parsed.pageFilters[moduleId] = normalizePageFilterValue(value, legacy, companiesMap);
      if (lsKey) {
        try {
          localStorage.removeItem(lsKey);
        } catch (_) {
          /* ignore */
        }
      }
    });
    delete parsed.selectedCompany;
    return parsed.pageFilters;
  }

  function getPageCompany(moduleId) {
    if (!state.pageFilters) state.pageFilters = createDefaultPageFilters();
    return normalizePageFilterValue(state.pageFilters[moduleId], DEFAULT_SELECTED_COMPANY);
  }

  function setPageCompany(moduleId, company, options = {}) {
    if (!state.pageFilters) state.pageFilters = createDefaultPageFilters();
    const normalized = normalizePageFilterValue(company, DEFAULT_SELECTED_COMPANY);
    state.pageFilters[moduleId] = normalized;
    if (options.save !== false) saveState();
  }

  function resolveCompaniesForPage(moduleId, options = {}) {
    const allowAll = options.allowAll !== false;
    const page = getPageCompany(moduleId);
    if (isPageCompanyAll(page)) {
      return allowAll ? getCompanies() : [getCompanies()[0] || COMPANIES[0]];
    }
    return [page];
  }

  function getPrimaryPageCompany(moduleId) {
    return resolveCompaniesForPage(moduleId, { allowAll: false })[0];
  }

  function findEmployeeRecord(employeeId) {
    if (!employeeId) return null;
    for (const company of getCompanies()) {
      const employee = getCompanyData(company)?.employees?.find((item) => item.id === employeeId);
      if (employee) return { employee, company };
    }
    return null;
  }

  function createDefaultState() {
    const companies = {};
    COMPANIES.forEach((company) => {
      companies[company] = createCompanyData(company);
    });

    return {
      pageFilters: createDefaultPageFilters(),
      activeCompany: COMPANIES[0],
      escalaSelectedYearMonth: monthKey(),
      companies,
      companyInfoBackup: {},
      companyInfoHistory: {},
      calendarHolidays: [],
      coverageAlerts: [],
      coveragePrincipalBindings: {},
      scaleCodeConfig: {},
      // Edições dos atalhos da Verificação Documental ({ id: registro }).
      docLinks: {},
      valeTransporte: {
        selectedYearMonth: monthKey(),
        discountValues: {},
        deductionDays: {}
      },
      // Registro de exclusões (tombstones) por coleção/empresa: { id: deletedAt }.
      // Permite propagar exclusões entre PCs sem ressuscitar registros no merge.
      tombstones: { employees: {}, vacations: {}, absences: {} },
      // Exclusões DEFINITIVAS de feriado por conteúdo (data|nome): { escopo: { chave: deletedAt } }.
      // Escopo = empresa (feriado da empresa) ou "__calendar__" (calendário).
      holidayTombstones: {},
      // Exclusões DEFINITIVAS de VÍNCULO (data|nome|employeeId): { empresa: { chave: deletedAt } }.
      // Impede que o auto-vínculo da escala / o merge recriem um vínculo removido.
      workedLinkTombstones: {},
      // Lixeira: cópia completa de tudo que foi excluído pela interface
      // ({ id: entrada }). Nunca é podada; restaurar só marca restoredAt.
      deletedArchive: {},
      // Trilha de auditoria de funcionários: quem cadastrou/inativou/reativou/
      // excluiu e quando. Ver recordAudit / getAuditLog.
      auditLog: []
    };
  }

  /**
   * Fase 2 — empresa ativa (aba superior). É o contexto único de todo o sistema.
   * Substitui os filtros de empresa internos: cada módulo lê getPrimaryPageCompany
   * (que segue pageFilters), e setActiveCompany propaga a empresa para todos os
   * pageFilters de uma vez. Nunca apaga dados — apenas troca o contexto de exibição.
   */
  function getActiveCompany() {
    const raw = String(state?.activeCompany || "").trim();
    if (raw && (state?.companies?.[raw] || COMPANIES.includes(raw))) return raw;
    const fromEscala = state?.pageFilters?.escala;
    if (fromEscala && fromEscala !== PAGE_COMPANY_ALL && (state?.companies?.[fromEscala] || COMPANIES.includes(fromEscala))) {
      return fromEscala;
    }
    return getCompanies()[0] || COMPANIES[0];
  }

  function setActiveCompany(company, options = {}) {
    const normalized = normalizePageFilterValue(company, COMPANIES[0]);
    const resolved = isPageCompanyAll(normalized) ? getCompanies()[0] || COMPANIES[0] : normalized;
    state.activeCompany = resolved;
    if (!state.pageFilters) state.pageFilters = createDefaultPageFilters();
    PAGE_MODULE_IDS.forEach((moduleId) => {
      state.pageFilters[moduleId] = resolved;
    });
    if (options.save !== false) saveState();
    return resolved;
  }

  /** Dados locais prevalecem sobre remoto vazio/desatualizado (evita apagar descontos VT no sync). */
  function mergeRecordMapsPreferLocal(remoteMap = {}, localMap = {}) {
    return { ...remoteMap, ...localMap };
  }

  /**
   * Resolução de conflito por versão (newer-wins) entre dois registros do mesmo
   * id/chave. Vence o de `updatedAt` mais recente. Em empate ou registros legados
   * sem `updatedAt`, mantém o LOCAL — preserva o comportamento anterior e garante
   * que dados existentes (sem carimbo) não sejam perturbados pela sincronização.
   */
  function pickNewerRecord(local, remote) {
    if (!remote) return local;
    if (!local) return remote;
    return (remote.updatedAt || 0) > (local.updatedAt || 0) ? remote : local;
  }

  /**
   * Merge de mapa chave→valor (ex.: escala manual, descontos/valores de VT) com
   * resolução por timestamp a partir de mapas de metadados paralelos (`*Meta`,
   * que guardam o `updatedAt` de cada chave). Regras:
   *  - chave nova em apenas um lado → propaga (união);
   *  - chave nos dois lados → vence o `updatedAt` maior (newer-wins);
   *  - empate ou sem meta (dados legados) → mantém o LOCAL (sem regressão).
   * Retorna { values, meta } já mesclados. Sem `options.deletions`, exclusões
   * não são propagadas e metadados órfãos são ignorados (VT).
   *
   * Com `options.deletions` (escala manual, desde 2026-12-01): meta SEM valor é
   * a MARCA DE EXCLUSÃO gravada quando o usuário volta o dia ao "Automático"
   * (ou "Limpar mês"). A exclusão vence o valor do outro lado quando é mais
   * recente; um lançamento posterior à exclusão vence a marca. Antes, a união
   * ressuscitava o lançamento antigo do Firebase na abertura (caso André Justo,
   * FOLGA de 22/12/2026 que "sempre voltava").
   */
  function mergeTimestampedMap(localMap = {}, remoteMap = {}, localMeta = {}, remoteMeta = {}, options = {}) {
    const values = { ...remoteMap, ...localMap };
    const meta = {};
    const keys = options.deletions
      ? new Set([...Object.keys(values), ...Object.keys(localMeta || {}), ...Object.keys(remoteMeta || {})])
      : new Set(Object.keys(values));
    keys.forEach((key) => {
      const lt = Number(localMeta?.[key]) || 0;
      const rt = Number(remoteMeta?.[key]) || 0;
      const hasLocal = Object.prototype.hasOwnProperty.call(localMap, key);
      const hasRemote = Object.prototype.hasOwnProperty.call(remoteMap, key);
      if (hasLocal && hasRemote && rt > lt) values[key] = remoteMap[key];
      if (options.deletions) {
        // Marca de exclusão (meta sem valor) mais recente que o valor do outro lado.
        if (hasLocal && !hasRemote && rt > lt) delete values[key];
        if (!hasLocal && hasRemote && lt > rt) delete values[key];
      }
      const winner = Math.max(lt, rt);
      if (winner) meta[key] = winner;
    });
    return { values, meta };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // TOMBSTONES (exclusões) — propagam exclusões entre PCs com segurança.
  //
  // Modelo: registro paralelo `state.tombstones[colecao][empresa][id] = deletedAt`
  // (ms). O registro real é REMOVIDO do array (comportamento atual preservado);
  // o tombstone evita que o merge com outro PC o ressuscite. Resolução por versão:
  //   - exclusão vence quando deletedAt >= updatedAt do registro sobrevivente;
  //   - edição/recriação posterior vence quando updatedAt > deletedAt (e o
  //     tombstone é então descartado — "edição depois da exclusão prevalece").
  // União de tombstones por id usa o MAIOR deletedAt (a exclusão mais recente).
  // Cobre coleções por id (funcionários, férias, ausências). Feriados usam
  // soft-delete próprio (isDeleted) e propagam via newer-wins de mergeHolidayLists.
  // ─────────────────────────────────────────────────────────────────────────
  const TOMBSTONE_COLLECTIONS = ["employees", "vacations", "absences", ...RH_COLLECTIONS];

  function ensureTombstoneStore(targetState) {
    if (!targetState.tombstones || typeof targetState.tombstones !== "object") {
      targetState.tombstones = {};
    }
    TOMBSTONE_COLLECTIONS.forEach((col) => {
      if (!targetState.tombstones[col] || typeof targetState.tombstones[col] !== "object") {
        targetState.tombstones[col] = {};
      }
    });
    return targetState.tombstones;
  }

  /** Marca uma exclusão (só na ação do usuário). Mantém sempre o deletedAt maior. */
  function recordTombstone(collection, company, id, when = now()) {
    if (!collection || !company || !id) return;
    const store = ensureTombstoneStore(state);
    if (!store[collection]) store[collection] = {};
    if (!store[collection][company]) store[collection][company] = {};
    const prev = Number(store[collection][company][id]) || 0;
    store[collection][company][id] = Math.max(prev, Number(when) || now());
  }

  /** União de dois registros de tombstones; por id mantém o deletedAt mais recente. */
  function mergeTombstoneStores(localTomb = {}, remoteTomb = {}) {
    const merged = {};
    const cols = new Set([
      ...TOMBSTONE_COLLECTIONS,
      ...Object.keys(localTomb || {}),
      ...Object.keys(remoteTomb || {})
    ]);
    cols.forEach((col) => {
      const out = {};
      const companies = new Set([
        ...Object.keys(localTomb?.[col] || {}),
        ...Object.keys(remoteTomb?.[col] || {})
      ]);
      companies.forEach((company) => {
        const lc = localTomb?.[col]?.[company] || {};
        const rc = remoteTomb?.[col]?.[company] || {};
        const ids = {};
        new Set([...Object.keys(lc), ...Object.keys(rc)]).forEach((id) => {
          const t = Math.max(Number(lc[id]) || 0, Number(rc[id]) || 0);
          if (t) ids[id] = t;
        });
        if (Object.keys(ids).length) out[company] = ids;
      });
      merged[col] = out;
    });
    return merged;
  }

  /**
   * Aplica os tombstones aos arrays já mesclados: remove registros excluídos e
   * descarta tombstones obsoletos (quando o registro foi reeditado/recriado
   * depois da exclusão — updatedAt maior que deletedAt). Idempotente.
   */
  function applyTombstonesToState(targetState) {
    const store = ensureTombstoneStore(targetState);
    TOMBSTONE_COLLECTIONS.forEach((col) => {
      Object.keys(store[col] || {}).forEach((company) => {
        const tombs = store[col][company] || {};
        const block = targetState.companies?.[company];
        if (!block || !Array.isArray(block[col])) return;
        block[col] = block[col].filter((record) => {
          const id = record?.id;
          if (!id) return true;
          const deletedAt = Number(tombs[id]) || 0;
          if (!deletedAt) return true;
          const updatedAt = Number(record.updatedAt) || 0;
          if (updatedAt > deletedAt) {
            // Recriado/reeditado após a exclusão → ressuscita e descarta o tombstone.
            delete tombs[id];
            return true;
          }
          return false; // exclusão vence
        });
      });
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // TOMBSTONES DE FERIADO — exclusão DEFINITIVA por conteúdo (data|nome).
  //
  // Diferente dos tombstones por id (funcionários/férias/ausências): feriados
  // duplicados possuem ids distintos, então a identidade do usuário é
  // data + nome normalizado. Escopo = nome da empresa (feriado da empresa) ou
  // "__calendar__" (calendário). Bloqueia a ressurreição via merge do Firebase,
  // via seeds e via auto-sync do calendário. Só é criado por ação explícita do
  // usuário e é removido quando o usuário recria o mesmo feriado.
  // ─────────────────────────────────────────────────────────────────────────
  const HOLIDAY_TOMBSTONE_CALENDAR_SCOPE = "__calendar__";

  /**
   * Chave da exclusão definitiva. O nome vem digitado pelo usuário, então a
   * chave é ESCAPADA para o Realtime Database — nomes como "Sto. Antônio" ou
   * "Carnaval 16/02" geravam chave inválida e faziam ref.update() lançar,
   * derrubando toda a sincronização daquele computador.
   */
  function holidayTombstoneKey(date, name) {
    return ImportUtils.escapeRtdbKey(legacyHolidayTombstoneKey(date, name));
  }

  /** Formato anterior ao escape (sem escapar). Mantido só para leitura/migração. */
  function legacyHolidayTombstoneKey(date, name) {
    return `${String(date || "").trim()}|${normalizeSearchText(name)}`;
  }

  /**
   * Migra chaves gravadas antes do escape (com . # $ / [ ]) para o formato
   * escapado, preservando sempre o deletedAt maior. Não apaga exclusão alguma:
   * a identidade (data + nome) é a mesma, só a grafia da chave muda. Chaves já
   * escapadas são ignoradas (não há duplo escape).
   */
  function migrateTombstoneKeysToRtdbSafe(store) {
    if (!store || typeof store !== "object") return store;
    Object.keys(store).forEach((scope) => {
      const bucket = store[scope];
      if (!bucket || typeof bucket !== "object") return;
      Object.keys(bucket).forEach((key) => {
        if (!ImportUtils.hasForbiddenRtdbKeyChars(key)) return;
        const safeKey = ImportUtils.escapeRtdbKey(key);
        bucket[safeKey] = Math.max(Number(bucket[safeKey]) || 0, Number(bucket[key]) || 0);
        delete bucket[key];
      });
    });
    return store;
  }

  function ensureHolidayTombstoneStore(targetState) {
    if (!targetState.holidayTombstones || typeof targetState.holidayTombstones !== "object") {
      targetState.holidayTombstones = {};
    }
    return migrateTombstoneKeysToRtdbSafe(targetState.holidayTombstones);
  }

  // Novos tombstones de feriado não são mais gravados: feriado cadastrado não
  // se exclui (REGRA FIXA 2026-10-30). Os já existentes continuam valendo.

  // Leitura tolerante: aceita a chave escapada (formato atual) e a legada, para
  // que nenhuma exclusão já registrada deixe de valer após a migração.
  function isHolidayTombstoned(scope, date, name, targetState = state) {
    const bucket = targetState.holidayTombstones?.[scope];
    if (!bucket) return false;
    return Boolean(bucket[holidayTombstoneKey(date, name)] || bucket[legacyHolidayTombstoneKey(date, name)]);
  }

  function clearHolidayTombstone(scope, date, name, targetState = state) {
    const bucket = targetState.holidayTombstones?.[scope];
    if (!bucket) return;
    delete bucket[holidayTombstoneKey(date, name)];
    delete bucket[legacyHolidayTombstoneKey(date, name)];
  }

  /** Limpa o tombstone de um feriado (data+nome) em TODAS as empresas e no calendário. */
  function clearHolidayTombstones(name, date) {
    const store = state.holidayTombstones;
    if (!store) return;
    Object.keys(store).forEach((scope) => clearHolidayTombstone(scope, date, name));
  }

  /** União de dois registros de tombstones de feriado; por chave mantém o deletedAt maior. */
  function mergeHolidayTombstoneStores(localStore = {}, remoteStore = {}) {
    const merged = {};
    const scopes = new Set([...Object.keys(localStore || {}), ...Object.keys(remoteStore || {})]);
    scopes.forEach((scope) => {
      const out = {};
      const lc = localStore?.[scope] || {};
      const rc = remoteStore?.[scope] || {};
      new Set([...Object.keys(lc), ...Object.keys(rc)]).forEach((key) => {
        const t = Math.max(Number(lc[key]) || 0, Number(rc[key]) || 0);
        if (t) out[key] = t;
      });
      if (Object.keys(out).length) merged[scope] = out;
    });
    return merged;
  }

  /**
   * Remove dos arrays já mesclados os feriados excluídos definitivamente:
   * por empresa (block.holidays) e no calendário (calendarHolidays). Idempotente.
   * Não usa updatedAt: o tombstone só some quando o usuário recria explicitamente
   * o feriado (clearHolidayTombstones), garantindo que a exclusão permaneça.
   */
  function applyHolidayTombstones(targetState) {
    const store = ensureHolidayTombstoneStore(targetState);
    // Exceção única ao "não usa updatedAt": restauração explícita pela Lixeira
    // (restoredAt posterior à exclusão) vence o tombstone e o descarta.
    const keep = (scope, holiday) => {
      const deletedAt = tombstoneTime(
        store[scope],
        holidayTombstoneKey(holiday?.date, holiday?.name),
        legacyHolidayTombstoneKey(holiday?.date, holiday?.name)
      );
      if (!deletedAt) return true;
      if ((Number(holiday?.restoredAt) || 0) > deletedAt) {
        clearHolidayTombstone(scope, holiday.date, holiday.name, targetState);
        return true;
      }
      return false;
    };

    Object.keys(store).forEach((scope) => {
      if (scope === HOLIDAY_TOMBSTONE_CALENDAR_SCOPE) return;
      const block = targetState.companies?.[scope];
      if (!block || !Array.isArray(block.holidays)) return;
      block.holidays = block.holidays.filter((holiday) => keep(scope, holiday));
    });

    if (store[HOLIDAY_TOMBSTONE_CALENDAR_SCOPE] && Array.isArray(targetState.calendarHolidays)) {
      targetState.calendarHolidays = targetState.calendarHolidays.filter((holiday) =>
        keep(HOLIDAY_TOMBSTONE_CALENDAR_SCOPE, holiday)
      );
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // TOMBSTONES DE VÍNCULO (workedEmployee) — exclusão DEFINITIVA de um
  // funcionário em um feriado. Chave por conteúdo: data|nomeNormalizado|employeeId,
  // escopo por empresa. Sem isto, o auto-vínculo da escala
  // (syncAutoHolidaysWorkedForMonth) e a UNIÃO do merge recriam o vínculo removido.
  // ─────────────────────────────────────────────────────────────────────────
  /** Escapada para o RTDB pelo mesmo motivo do tombstone de feriado. */
  function workedLinkTombstoneKey(date, name, employeeId) {
    return ImportUtils.escapeRtdbKey(legacyWorkedLinkTombstoneKey(date, name, employeeId));
  }

  /** Formato anterior ao escape. Mantido só para leitura/migração. */
  function legacyWorkedLinkTombstoneKey(date, name, employeeId) {
    return `${String(date || "").trim()}|${normalizeSearchText(name)}|${String(employeeId || "").trim()}`;
  }

  function ensureWorkedLinkTombstoneStore(targetState) {
    if (!targetState.workedLinkTombstones || typeof targetState.workedLinkTombstones !== "object") {
      targetState.workedLinkTombstones = {};
    }
    return migrateTombstoneKeysToRtdbSafe(targetState.workedLinkTombstones);
  }

  function recordWorkedLinkTombstone(company, date, name, employeeId, when = now(), targetState = state) {
    if (!company || !date || !name || !employeeId) return;
    const store = ensureWorkedLinkTombstoneStore(targetState);
    if (!store[company]) store[company] = {};
    const key = workedLinkTombstoneKey(date, name, employeeId);
    const prev = Number(store[company][key]) || 0;
    store[company][key] = Math.max(prev, Number(when) || now());
  }

  function isWorkedLinkTombstoned(company, date, name, employeeId, targetState = state) {
    const bucket = targetState.workedLinkTombstones?.[company];
    if (!bucket) return false;
    return Boolean(
      bucket[workedLinkTombstoneKey(date, name, employeeId)] ||
        bucket[legacyWorkedLinkTombstoneKey(date, name, employeeId)]
    );
  }

  function clearWorkedLinkTombstone(company, date, name, employeeId, targetState = state) {
    const bucket = targetState.workedLinkTombstones?.[company];
    if (!bucket) return;
    delete bucket[workedLinkTombstoneKey(date, name, employeeId)];
    delete bucket[legacyWorkedLinkTombstoneKey(date, name, employeeId)];
  }

  /**
   * Copia as marcas de vínculo excluído de um feriado (data + nome antigos)
   * para a identidade nova. Aditivo: nunca remove a marca antiga.
   *
   * NÃO copia a marca de funcionário que está VINCULADO hoje ao feriado (no
   * nome antigo ou no novo): applyWorkedLinkTombstones apagaria esse vínculo
   * em silêncio, sem Lixeira. Vínculo que voltou depois da exclusão é decisão
   * do usuário ("Excluir vínculo", que arquiva).
   * Retorna quantas marcas foram copiadas.
   */
  function carryWorkedLinkTombstones(company, oldDate, oldName, nextDate, nextName, targetState = state) {
    const bucket = targetState.workedLinkTombstones?.[company];
    if (!bucket) return 0;
    const identities = new Set([holidayTombstoneKey(oldDate, oldName), holidayTombstoneKey(nextDate, nextName)]);
    const linkedNow = new Set();
    (targetState.companies?.[company]?.holidays || []).forEach((holiday) => {
      if (!identities.has(holidayTombstoneKey(holiday?.date, holiday?.name))) return;
      (holiday.workedEmployees || []).forEach((item) => item?.employeeId && linkedNow.add(item.employeeId));
    });
    const prefixes = [
      ImportUtils.escapeRtdbKey(`${String(oldDate || "").trim()}|${normalizeSearchText(oldName)}|`),
      `${String(oldDate || "").trim()}|${normalizeSearchText(oldName)}|`
    ];
    let copied = 0;
    Object.entries({ ...bucket }).forEach(([key, when]) => {
      const prefix = prefixes.find((item) => key.startsWith(item));
      if (!prefix) return;
      const employeeId = key.slice(prefix.length);
      if (!employeeId || linkedNow.has(employeeId)) return;
      if (isWorkedLinkTombstoned(company, nextDate, nextName, employeeId, targetState)) return;
      recordWorkedLinkTombstone(company, nextDate, nextName, employeeId, Number(when) || now(), targetState);
      copied += 1;
    });
    return copied;
  }

  function mergeWorkedLinkTombstoneStores(localStore = {}, remoteStore = {}) {
    // Mesma forma de holidayTombstones (escopo → chave → deletedAt).
    return mergeHolidayTombstoneStores(localStore, remoteStore);
  }

  /**
   * Remove dos feriados já mesclados os vínculos excluídos definitivamente.
   * Percorre companies[*].holidays e filtra workedEmployees tombados por
   * (data|nome|employeeId). Idempotente.
   */
  function applyWorkedLinkTombstones(targetState) {
    const store = ensureWorkedLinkTombstoneStore(targetState);
    Object.keys(store).forEach((company) => {
      const block = targetState.companies?.[company];
      if (!block || !Array.isArray(block.holidays)) return;
      block.holidays.forEach((holiday) => {
        if (!Array.isArray(holiday.workedEmployees)) return;
        holiday.workedEmployees = holiday.workedEmployees.filter((item) => {
          const deletedAt = tombstoneTime(
            store[company],
            workedLinkTombstoneKey(holiday.date, holiday.name, item?.employeeId),
            legacyWorkedLinkTombstoneKey(holiday.date, holiday.name, item?.employeeId)
          );
          if (!deletedAt) return true;
          // REGRA IMUTÁVEL: vínculo já compensado nunca sai por tombstone (ex.:
          // tombstone de duplicado com a mesma data+nome) — o tombstone é que cai.
          if (isWorkedLinkCompensated(item, holiday.date)) {
            clearWorkedLinkTombstone(company, holiday.date, holiday.name, item?.employeeId, targetState);
            return true;
          }
          // Restaurado pela Lixeira DEPOIS da exclusão → o vínculo fica e o
          // tombstone obsoleto sai (senão outro PC o apagaria de novo).
          if ((Number(item?.restoredAt) || 0) > deletedAt) {
            clearWorkedLinkTombstone(company, holiday.date, holiday.name, item?.employeeId, targetState);
            return true;
          }
          return false;
        });
      });
    });
  }

  /** deletedAt de um tombstone por conteúdo (chave escapada ou legada); 0 se não houver. */
  function tombstoneTime(bucket, key, legacyKey) {
    if (!bucket) return 0;
    return Math.max(Number(bucket[key]) || 0, Number(bucket[legacyKey]) || 0);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // LIXEIRA — arquivo de exclusões (REGRA FIXA: nada some do sistema).
  //
  // Toda exclusão definitiva feita pela interface (vínculo, feriado,
  // funcionário, férias, ausência) guarda ANTES uma cópia completa do que sai,
  // com quem/quando. Os tombstones continuam impedindo a ressurreição pelo
  // merge, mas o conteúdo não se perde: "Restaurar" devolve o registro (com
  // compensação, status e o vínculo do CO na escala) e vence o tombstone por
  // restoredAt. Nenhuma rotina apaga entradas da lixeira; a restauração só
  // marca restoredAt. Trafega aninhada em "tombstones" no Firebase.
  // ─────────────────────────────────────────────────────────────────────────
  const DELETED_ARCHIVE_KIND_LABELS = {
    vinculo: "Vínculo de feriado",
    feriado: "Feriado",
    funcionario: "Funcionário",
    ferias: "Férias",
    ausencia: "Ausência",
    cargo: "Função (Cargos e Salários)",
    vaga: "Vaga (Quadro de Vagas)",
    candidato: "Candidato (R&S)",
    admissao: "Admissão"
  };

  /** Tipo da Lixeira → coleção do bloco da empresa (Cargos e Salários / Vagas). */
  const RH_ARCHIVE_COLLECTION = {
    cargo: "cargos",
    vaga: "vagas",
    candidato: "candidatos",
    admissao: "admissoes"
  };

  function ensureDeletedArchive(targetState = state) {
    if (!targetState.deletedArchive || typeof targetState.deletedArchive !== "object" ||
        Array.isArray(targetState.deletedArchive)) {
      targetState.deletedArchive = {};
    }
    return targetState.deletedArchive;
  }

  function cloneForArchive(value) {
    return value === undefined ? null : JSON.parse(JSON.stringify(value));
  }

  /** Guarda a cópia do que vai ser excluído. Chamar ANTES de remover. */
  function archiveDeletion(kind, company, summary, payload) {
    const archive = ensureDeletedArchive();
    const id = uid("lixeira");
    archive[id] = {
      id,
      kind,
      company: company || "",
      summary: String(summary || DELETED_ARCHIVE_KIND_LABELS[kind] || kind),
      deletedAt: now(),
      deletedBy: currentUserEmail(),
      restoredAt: 0,
      restoredBy: "",
      payload: cloneForArchive(payload)
    };
    return id;
  }

  /** União por id (nada se perde); restoredAt fica com o maior dos dois lados. */
  function mergeDeletedArchives(localArchive = {}, remoteArchive = {}) {
    const merged = {};
    [remoteArchive || {}, localArchive || {}].forEach((source) => {
      Object.keys(source).forEach((id) => {
        const entry = source[id];
        if (!entry || typeof entry !== "object") return;
        const prev = merged[id];
        if (!prev) {
          merged[id] = { ...entry };
          return;
        }
        if ((Number(entry.restoredAt) || 0) > (Number(prev.restoredAt) || 0)) {
          merged[id] = { ...prev, restoredAt: entry.restoredAt, restoredBy: entry.restoredBy || "" };
        }
      });
    });
    return merged;
  }

  function listDeletedArchive(options = {}) {
    const kinds = Array.isArray(options.kinds) && options.kinds.length ? options.kinds : null;
    return Object.values(ensureDeletedArchive())
      .filter((entry) => entry && entry.id)
      .filter(
        (entry) =>
          !options.company ||
          entry.company === "Calendário" ||
          String(entry.company || "").split(", ").includes(options.company)
      )
      .filter((entry) => !kinds || kinds.includes(entry.kind))
      .filter((entry) => options.includeRestored !== false || !entry.restoredAt)
      .sort((a, b) => (Number(b.deletedAt) || 0) - (Number(a.deletedAt) || 0));
  }

  /** Entradas da escala (manualScale) cujo CO aponta para algum dos feriados. */
  function collectScaleLinksToHolidays(data, holidayIds, employeeId) {
    const ids = new Set(holidayIds);
    const links = [];
    Object.keys(data.manualScale || {}).forEach((key) => {
      if (employeeId && !key.startsWith(`${employeeId}|`)) return;
      const entry = data.manualScale[key];
      if (entry && typeof entry === "object" && ids.has(entry.linkedHolidayId)) {
        links.push({ key, value: cloneForArchive(entry) });
      }
    });
    return links;
  }

  /**
   * Devolve à escala o vínculo do CO com o feriado restaurado — só quando a
   * célula ainda é o "CO" simples deixado pela exclusão (nunca sobrescreve um
   * lançamento que o usuário fez depois).
   */
  function restoreScaleLinks(data, links, holidayIdMap) {
    if (!data.manualScale) data.manualScale = {};
    (links || []).forEach((link) => {
      if (!link?.key || !link.value) return;
      const current = data.manualScale[link.key];
      const stillPlainCo = current === "CO" || (current && typeof current === "object" &&
        current.code === "CO" && !current.linkedHolidayId);
      if (current !== undefined && !stillPlainCo) return;
      const value = { ...link.value };
      if (holidayIdMap?.has(value.linkedHolidayId)) value.linkedHolidayId = holidayIdMap.get(value.linkedHolidayId);
      data.manualScale[link.key] = value;
    });
  }

  function findLiveHolidayByIdentity(data, date, name) {
    const key = holidayTombstoneKey(date, name);
    return (data.holidays || []).find(
      (holiday) => holiday && !holiday.isDeleted && holidayTombstoneKey(holiday.date, holiday.name) === key
    );
  }

  /** Recoloca vínculos num feriado sem sobrescrever o que já existe nele hoje. */
  function restoreWorkedItemsInto(company, holiday, items, restoredAt) {
    if (!Array.isArray(holiday.workedEmployees)) holiday.workedEmployees = [];
    let restored = 0;
    (items || []).forEach((item) => {
      if (!item?.employeeId) return;
      clearWorkedLinkTombstone(company, holiday.date, holiday.name, item.employeeId);
      const existing = holiday.workedEmployees.find((row) => row.employeeId === item.employeeId);
      if (existing) {
        Object.assign(existing, mergeWorkedEmployeeItems({ ...item }, existing), { restoredAt });
        return;
      }
      holiday.workedEmployees.push({ ...item, restoredAt });
      restored += 1;
    });
    return restored;
  }

  function restoreArchivedLink(entry, restoredAt) {
    const { holiday: ref, item, scaleLinks } = entry.payload || {};
    if (!ref || !item?.employeeId) return { ok: false, error: "Registro da lixeira incompleto." };
    const data = getCompanyData(entry.company);
    const holiday =
      (data.holidays || []).find((row) => row.id === ref.id && !row.isDeleted) ||
      findLiveHolidayByIdentity(data, ref.date, ref.name);
    if (!holiday) {
      return {
        ok: false,
        error: `O feriado "${ref.name}" (${ref.date}) não existe mais em ${entry.company}. ` +
          "Restaure primeiro o feriado na Lixeira."
      };
    }
    clearWorkedLinkTombstone(entry.company, ref.date, ref.name, item.employeeId);
    restoreWorkedItemsInto(entry.company, holiday, [item], restoredAt);
    restoreScaleLinks(data, scaleLinks, new Map([[ref.id, holiday.id]]));
    syncWorkedEmployeeStatus(
      holiday.workedEmployees.find((row) => row.employeeId === item.employeeId),
      holiday.date
    );
    return { ok: true, months: [String(holiday.date).slice(0, 7)] };
  }

  function restoreArchivedHoliday(entry, restoredAt) {
    const { holidays = [], calendar = [], scaleLinks = [] } = entry.payload || {};
    const months = new Set();
    let date = "";
    let name = "";

    holidays.forEach(({ company, record }) => {
      if (!company || !record) return;
      date = record.date;
      name = record.name;
      months.add(String(record.date).slice(0, 7));
      clearHolidayTombstone(company, record.date, record.name);
      const data = getCompanyData(company);
      if (!Array.isArray(data.holidays)) data.holidays = [];
      let target = findLiveHolidayByIdentity(data, record.date, record.name);
      if (!target) {
        target = { ...record, workedEmployees: [], isDeleted: false, updatedAt: now(), restoredAt };
        delete target.deletedAt;
        data.holidays.push(target);
      } else {
        target.restoredAt = restoredAt;
      }
      restoreWorkedItemsInto(company, target, record.workedEmployees, restoredAt);
      (target.workedEmployees || []).forEach((row) => syncWorkedEmployeeStatus(row, target.date));
      const links = scaleLinks.filter((link) => link.company === company);
      restoreScaleLinks(data, links, new Map([[record.id, target.id]]));
    });

    if (!Array.isArray(state.calendarHolidays)) state.calendarHolidays = [];
    calendar.forEach(({ record, companies }) => {
      if (!record) return;
      date = date || record.date;
      name = name || record.name;
      clearHolidayTombstone(HOLIDAY_TOMBSTONE_CALENDAR_SCOPE, record.date, record.name);
      const key = holidayTombstoneKey(record.date, record.name);
      const existing = state.calendarHolidays.find(
        (row) => holidayTombstoneKey(row?.date, row?.name) === key
      );
      const restoredCompanies = Array.isArray(companies) && companies.length ? companies : record.companies;
      if (!existing) {
        state.calendarHolidays.push({ ...record, companies: restoredCompanies, updatedAt: now(), restoredAt });
        return;
      }
      if (Array.isArray(existing.companies) && !existing.companies.includes("ambas")) {
        existing.companies = [...new Set([...existing.companies, ...(restoredCompanies || [])])];
      }
      existing.restoredAt = restoredAt;
    });

    if (!holidays.length && !calendar.length) return { ok: false, error: "Registro da lixeira incompleto." };
    return { ok: true, months: [...months], date, name };
  }

  /** Dígitos do CBO (6). Usado no aviso de CBO repetido (findCboShared). */
  function cboDigits(value) {
    return String(value || "").replace(/\D/g, "");
  }

  // Nível no fim do nome da função: I..X, 1..99, Júnior/Jr, Pleno, Sênior/Sr.
  const CARGO_LEVEL_SUFFIX = /(\s+(?:x|ix|viii|vii|vi|v|iv|iii|ii|i|\d{1,2}|junior|jr\.?|pleno|senior|sr\.?))+$/;

  /**
   * Chave da "função igualitária": nome normalizado sem o nível final.
   * "Cozinheiro I" e "Cozinheiro II" → "cozinheiro" (podem dividir o CBO).
   */
  function cargoFamilyKey(name) {
    const key = normalizeSearchText(String(name || "").replace(/\s+/g, " ").trim());
    return key.replace(CARGO_LEVEL_SUFFIX, "").trim() || key;
  }

  /**
   * Mensagem de conflito se `record` repetir o nome (normalizado) de outra
   * função, ou usar o CBO de outra função que NÃO seja um nível da mesma
   * função (função igualitária: "Cozinheiro I" / "Cozinheiro II" podem dividir
   * o CBO); "" quando está livre. Fonte única da regra — usada pela tela
   * (js/rh-catalog.js) e pela restauração da Lixeira.
   */
  function findCargoConflict(list, record) {
    if (!record) return "";
    const nameKey = normalizeSearchText(String(record.name || "").replace(/\s+/g, " ").trim());
    const cbo = cboDigits(record.cbo);
    for (const other of list || []) {
      if (!other || other.id === record.id) continue;
      if (nameKey && normalizeSearchText(String(other.name || "").replace(/\s+/g, " ").trim()) === nameKey) {
        return `Já existe a função "${other.name}" nesta empresa (uma função só pode ter um salário).`;
      }
    }
    return "";
  }

  /**
   * CBO repetido em função DIFERENTE (outra família) — desde 2026-11-22 não
   * bloqueia: devolve as funções que já usam o CBO, para a tela avisar e pedir
   * confirmação. Níveis da mesma função (Cozinheiro I / II) não entram.
   */
  function findCboShared(list, record) {
    const cbo = cboDigits(record?.cbo);
    if (!cbo) return [];
    return (list || []).filter(
      (other) =>
        other && other.id !== record.id && cboDigits(other.cbo) === cbo && cargoFamilyKey(other.name) !== cargoFamilyKey(record.name)
    );
  }

  function restoreArchivedRecords(entry, restoredAt) {
    const data = getCompanyData(entry.company);
    const payload = entry.payload || {};
    const months = new Set();
    const putBack = (collection, record) => {
      if (!record?.id) return;
      if (!Array.isArray(data[collection])) data[collection] = [];
      if (data[collection].some((row) => row.id === record.id)) return;
      // updatedAt > deletedAt: o tombstone por id deixa de valer (applyTombstonesToState).
      const deletedAt = Number(state.tombstones?.[collection]?.[entry.company]?.[record.id]) || 0;
      const updatedAt = Math.max(now(), deletedAt + 1);
      data[collection].push({ ...record, updatedAt, restoredAt: Math.max(restoredAt, updatedAt) });
      monthsTouchedByRange(record.startDate, record.endDate).forEach((month) => months.add(month));
    };

    if (RH_ARCHIVE_COLLECTION[entry.kind]) {
      // Função restaurada não pode furar a regra de nome/CBO únicos da empresa.
      const conflict = entry.kind === "cargo" ? findCargoConflict(data.cargos || [], payload.record) : "";
      if (conflict) return { ok: false, error: conflict };
      putBack(RH_ARCHIVE_COLLECTION[entry.kind], payload.record);
    }
    if (entry.kind === "ferias") putBack("vacations", payload.record);
    if (entry.kind === "ausencia") putBack("absences", payload.record);
    if (entry.kind === "funcionario") {
      putBack("employees", payload.employee);
      (payload.vacations || []).forEach((record) => putBack("vacations", record));
      (payload.absences || []).forEach((record) => putBack("absences", record));
      if (!data.manualScale) data.manualScale = {};
      (payload.manualScale || []).forEach(({ key, value }) => {
        if (key && data.manualScale[key] === undefined) data.manualScale[key] = value;
      });
      (payload.links || []).forEach(({ holidayId, date, name, item }) => {
        const holiday =
          (data.holidays || []).find((row) => row.id === holidayId && !row.isDeleted) ||
          findLiveHolidayByIdentity(data, date, name);
        if (holiday) restoreWorkedItemsInto(entry.company, holiday, [item], restoredAt);
      });
      applyTombstonesToState(state);
      recordAudit("restauracao", {
        employeeId: payload.employee?.id,
        employeeName: payload.employee?.name,
        company: entry.company
      });
    } else {
      applyTombstonesToState(state);
    }
    return { ok: true, months: [...months] };
  }

  /**
   * Restaura uma entrada da lixeira (ação explícita do usuário). Nunca
   * sobrescreve dado lançado depois da exclusão; só devolve o que falta.
   */
  function restoreDeletedArchiveEntry(id, options = {}) {
    const entry = ensureDeletedArchive()[id];
    if (!entry) return { ok: false, error: "Item não encontrado na lixeira." };
    if (entry.restoredAt) return { ok: false, error: "Este item já foi restaurado." };

    // Estritamente depois da exclusão (o tombstone é gravado no mesmo instante
    // do arquivamento): empate faria a exclusão vencer no merge.
    const restoredAt = Math.max(now(), (Number(entry.deletedAt) || 0) + 1000);
    let result;
    if (entry.kind === "vinculo") result = restoreArchivedLink(entry, restoredAt);
    else if (entry.kind === "feriado") result = restoreArchivedHoliday(entry, restoredAt);
    else if (["funcionario", "ferias", "ausencia"].includes(entry.kind) || RH_ARCHIVE_COLLECTION[entry.kind]) {
      result = restoreArchivedRecords(entry, restoredAt);
    } else result = { ok: false, error: "Tipo de item desconhecido." };
    if (!result.ok) return result;

    entry.restoredAt = restoredAt;
    entry.restoredBy = currentUserEmail();
    if (options.recompute !== false && result.months?.length) runScaleIntegrations(result.months);
    saveState();
    return { ...result, entry };
  }

  function mergeEmployeesById(localArr = [], remoteArr = []) {
    const byId = {};
    remoteArr.forEach((employee) => {
      if (employee?.id) byId[employee.id] = employee;
    });
    localArr.forEach((employee) => {
      if (employee?.id) byId[employee.id] = pickNewerRecord(employee, byId[employee.id]);
    });
    return Object.values(byId);
  }

  function isEmployeeActive(employee) {
    return String(employee?.status || "").trim().toLocaleLowerCase("pt-BR") === "ativo";
  }

  function resolveVtCompany(company) {
    return company || getPrimaryPageCompany("vale-transporte");
  }

  /** Alerta não-bloqueante (console + toast quando a UI existir). */
  function emitDataAlert(message, type = "warning") {
    console.warn(`[AppData] ${message}`);
    try {
      window.App?.toast?.(message, type, 6000);
    } catch (_) {
      /* ambiente sem UI (testes) */
    }
  }

  /**
   * Resolve a empresa de destino de uma GRAVAÇÃO sem depender do filtro de página.
   * Ordem: (1) empresa real do funcionário (employeeId) → (2) bloco de empresa
   * explícito → (3) fallback seguro + alerta. Nunca usa o filtro como verdade.
   */
  function resolveCompanyForEmployeeWrite(employeeId, explicitCompany, moduleId = "escala") {
    const id = String(employeeId || "").trim();
    const record = id ? findEmployeeRecord(id) : null;
    if (record?.company) return record.company;

    if (explicitCompany && state?.companies?.[explicitCompany]) return explicitCompany;

    const fallback = explicitCompany || getPrimaryPageCompany(moduleId);
    emitDataAlert(
      `Funcionário "${id || "?"}" não localizado pelo employeeId; gravando em "${fallback}" como destino seguro. Verifique o cadastro.`
    );
    return fallback;
  }

  function mergeDiscountValuesByCompany(localVt = {}, remoteVt = {}) {
    const merged = {};
    COMPANIES.forEach((company) => {
      merged[company] = mergeRecordMapsPreferLocal(
        remoteVt.discountValues?.[company] || {},
        localVt.discountValues?.[company] || {}
      );
    });
    return merged;
  }

  function mergeDeductionDaysByCompany(localVt = {}, remoteVt = {}) {
    const merged = {};
    COMPANIES.forEach((company) => {
      merged[company] = mergeRecordMapsPreferLocal(
        remoteVt.deductionDays?.[company] || {},
        localVt.deductionDays?.[company] || {}
      );
    });
    return merged;
  }

  function asObjectMap(value) {
    return value && typeof value === "object" ? value : {};
  }

  function normalizeValeTransporteBlock(parsedVt, defaultsVt) {
    return {
      selectedYearMonth: parsedVt?.selectedYearMonth || defaultsVt?.selectedYearMonth || monthKey(),
      discountValues: mergeDiscountValuesByCompany(defaultsVt, parsedVt),
      deductionDays: mergeDeductionDaysByCompany(defaultsVt, parsedVt),
      // Preserva os metadados de versão (newer-wins) por empresa através do
      // finalize/persistência — sem eles, a resolução de conflito do VT se perde.
      discountValuesMeta: asObjectMap(parsedVt?.discountValuesMeta),
      deductionDaysMeta: asObjectMap(parsedVt?.deductionDaysMeta)
    };
  }

  function mergeRecordsById(localArr = [], remoteArr = [], idField = "id") {
    const byId = {};
    remoteArr.forEach((record) => {
      if (record?.[idField]) byId[record[idField]] = record;
    });
    localArr.forEach((record) => {
      if (record?.[idField]) byId[record[idField]] = pickNewerRecord(record, byId[record[idField]]);
    });
    return Object.values(byId);
  }

  function getHolidayCompensationDueDate(holidayDate) {
    return addDays(holidayDate, HOLIDAY_COMPENSATION_DAYS);
  }

  function isCompensationWithinDeadline(workedDate, compensationDate) {
    if (!compensationDate) return true;
    return diffDays(workedDate, compensationDate) <= HOLIDAY_COMPENSATION_DAYS;
  }

  // AVISO (2026-12-06, só aviso — nunca bloqueia): compensação numa data em
  // que o feriado ainda não tinha acontecido (ex.: CO 03/12/2026 ligado a
  // Finados 2027 — caso Mariana). Sugere, entre `candidates` (feriados que o
  // operador poderia ter querido), o de mesmo nome (ano ignorado) já ocorrido.
  // Fonte única para a Escala (seletor do CO) e o Controle de Feriados.
  // context: "co" (dia do CO) | "feriados" (data de compensação). "" = sem aviso.
  function compensationBeforeHolidayWarning(holiday, compensationDate, candidates = [], context = "co") {
    if (!holiday || !holiday.date || !compensationDate || holiday.date <= compensationDate) return "";
    const baseName = (name) => String(name || "").replace(/\b(19|20)\d{2}\b/g, "").replace(/\s+/g, " ").trim().toLowerCase();
    const alt = (candidates || [])
      .filter((h) => h && h.id !== holiday.id && h.date && h.date <= compensationDate && baseName(h.name) && baseName(h.name) === baseName(holiday.name))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
    const where = context === "feriados"
      ? `na data de compensação informada (${formatDateBR(compensationDate)})`
      : `no dia deste CO (${formatDateBR(compensationDate)})`;
    const altText = context === "feriados" ? "Esse funcionário também tem" : "Na lista também há";
    return `Atenção: ${holiday.name || "o feriado"} (${formatDateBR(holiday.date)}) ainda não aconteceu ${where}. ` +
      "Confira se escolheu o feriado/ano certo." +
      (alt ? ` ${altText} ${alt.name || "o feriado"} (${formatDateBR(alt.date)}) pendente.` : "") +
      " É só um aviso: pode manter se estiver correto.";
  }

  function getAbsenceScaleCode(absenceType) {
    return ABSENCE_TYPE_SCALE_CODES[String(absenceType || "").trim()] || "FALTA";
  }

  const PADROEIRA_BUZIOS_CORRECT_SUFFIX = "-07-26";

  function isPadroeiraBuziosName(name) {
    const normalized = normalizeSearchText(name);
    return normalized.includes("padroeira") && normalized.includes("buzios");
  }

  function correctPadroeiraBuziosDate(isoDate) {
    const trimmed = String(isoDate || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    return `${trimmed.slice(0, 4)}${PADROEIRA_BUZIOS_CORRECT_SUFFIX}`;
  }

  function migratePadroeiraBuziosInHolidayList(holidays) {
    if (!Array.isArray(holidays) || !holidays.length) return false;

    let changed = false;
    const keep = [];
    const mergedPadroeira = new Map();

    holidays.forEach((holiday) => {
      if (!holiday || typeof holiday !== "object") return;
      if (!isPadroeiraBuziosName(holiday.name)) {
        keep.push(holiday);
        return;
      }

      const correctDate = correctPadroeiraBuziosDate(holiday.date);
      if (holiday.date !== correctDate) changed = true;

      const bucketKey = `${correctDate}|${normalizeSearchText(holiday.name)}`;
      if (!mergedPadroeira.has(bucketKey)) {
        mergedPadroeira.set(bucketKey, {
          ...holiday,
          date: correctDate,
          workedEmployees: [...(holiday.workedEmployees || [])]
        });
        return;
      }

      const bucket = mergedPadroeira.get(bucketKey);
      const employees = new Map();
      [...(bucket.workedEmployees || []), ...(holiday.workedEmployees || [])].forEach((item) => {
        if (!item?.employeeId) return;
        employees.set(item.employeeId, mergeWorkedEmployeeItems(employees.get(item.employeeId) || {}, item));
      });
      bucket.workedEmployees = [...employees.values()];
      changed = true;
    });

    if (!mergedPadroeira.size) return changed;

    // Idempotência: só reescreve o array quando houve correção/deduplicação real.
    // Já estando tudo em 26/07 e sem duplicatas, não muta nem sinaliza mudança.
    if (!changed) return false;

    holidays.length = 0;
    holidays.push(...keep, ...mergedPadroeira.values());
    return true;
  }

  function migratePadroeiraBuziosHoliday(targetState) {
    if (!targetState) return false;
    let changed = false;

    if (!targetState.calendarHolidays) targetState.calendarHolidays = [];
    if (migratePadroeiraBuziosInHolidayList(targetState.calendarHolidays)) changed = true;

    companyKeysFromState(targetState).forEach((company) => {
      const block = targetState.companies?.[company];
      if (!block) return;
      if (!block.holidays) block.holidays = [];
      if (migratePadroeiraBuziosInHolidayList(block.holidays)) changed = true;
    });

    return changed;
  }

  function companyKeysFromState(targetState) {
    return [...new Set([...COMPANIES, ...Object.keys(targetState?.companies || {})])];
  }

  /**
   * Deduplica o calendário global de feriados (state.calendarHolidays).
   * Chave de unicidade: data + nome normalizado. Quando há duplicados, mantém
   * um único registro e une as empresas (companies) — assim o mesmo feriado não
   * aparece repetido no filtro nem é processado em dobro pela escala. Idempotente.
   */
  function dedupeCalendarHolidays(targetState) {
    if (!targetState || !Array.isArray(targetState.calendarHolidays)) return false;

    const byKey = new Map();
    let changed = false;

    targetState.calendarHolidays.forEach((holiday) => {
      if (!holiday || !holiday.date || !holiday.name) return;
      const key = `${holiday.date}|${normalizeSearchText(holiday.name)}`;
      const existing = byKey.get(key);
      if (!existing) {
        byKey.set(key, holiday);
        return;
      }
      const companies = new Set([...(existing.companies || []), ...(holiday.companies || [])]);
      existing.companies = Array.from(companies);
      changed = true; // duplicado descartado
    });

    if (changed) {
      targetState.calendarHolidays = Array.from(byKey.values());
    }
    return changed;
  }

  /**
   * SEED 2026 — Semana Santa, Tiradentes e São Jorge (Fase 3B).
   * Esses feriados de abril/2026 não existiam na base e por isso nunca
   * apareciam para vinculação manual de CO. O seed apenas DISPONIBILIZA os
   * feriados (workedEmployees vazio): nenhum vínculo automático é criado e
   * nenhum lançamento existente é alterado. Idempotente por conteúdo
   * (data 2026 + nome normalizado, com variantes) e executado uma única vez
   * por dispositivo (flag em localStorage).
   */
  const HOLIDAY_SEED_2026_FLAG = "chezPituHolidaySeed2026.v3";
  const HOLIDAY_SEED_2026 = [
    {
      slug: "ano-novo",
      name: "Ano Novo",
      date: "2026-01-01",
      type: "nacional",
      aliases: [
        "ano novo",
        "confraternizacao universal",
        "confraternizacao",
        "reveillon"
      ]
    },
    {
      slug: "quarta-cinzas",
      name: "Quarta-feira de Cinzas",
      date: "2026-02-18",
      type: "facultativo",
      aliases: [
        "quarta-feira de cinzas",
        "quarta feira de cinzas",
        "cinzas"
      ]
    },
    {
      slug: "semana-santa",
      name: "Semana Santa",
      date: "2026-04-03",
      type: "nacional",
      aliases: [
        "semana santa",
        "sexta-feira santa",
        "sexta feira santa",
        "sexta-feira da paixao",
        "sexta feira da paixao",
        "paixao de cristo"
      ]
    },
    {
      slug: "tiradentes",
      name: "Tiradentes",
      date: "2026-04-21",
      type: "nacional",
      aliases: ["tiradentes", "dia de tiradentes"]
    },
    {
      slug: "sao-jorge",
      name: "São Jorge",
      date: "2026-04-23",
      type: "estadual",
      aliases: ["sao jorge", "dia de sao jorge"]
    }
  ];

  /** Variante do mesmo feriado em 2026 (qualquer data do ano, nome equivalente). */
  function holidayMatchesSeed2026(holiday, seed) {
    if (!holiday || !String(holiday.date || "").startsWith("2026")) return false;
    const name = normalizeSearchText(holiday.name);
    return seed.aliases.some((alias) => name === normalizeSearchText(alias));
  }

  function applyHolidaySeed2026(targetState) {
    if (!targetState) return false;
    let changed = false;

    if (!Array.isArray(targetState.calendarHolidays)) targetState.calendarHolidays = [];
    HOLIDAY_SEED_2026.forEach((seed) => {
      if (targetState.calendarHolidays.some((holiday) => holidayMatchesSeed2026(holiday, seed))) return;
      // Excluído definitivamente pelo usuário: o seed não recria.
      if (isHolidayTombstoned(HOLIDAY_TOMBSTONE_CALENDAR_SCOPE, seed.date, seed.name, targetState)) return;
      targetState.calendarHolidays.push({
        id: `cal-seed-2026-${seed.slug}`,
        date: seed.date,
        name: seed.name,
        type: seed.type,
        companies: ["ambas"]
      });
      changed = true;
    });

    companyKeysFromState(targetState).forEach((company) => {
      const block = targetState.companies?.[company];
      if (!block) return;
      if (!Array.isArray(block.holidays)) block.holidays = [];
      HOLIDAY_SEED_2026.forEach((seed) => {
        // Soft-deletados também contam como existentes: o seed nunca ressuscita
        // um feriado que o usuário removeu de propósito.
        if (block.holidays.some((holiday) => holidayMatchesSeed2026(holiday, seed))) return;
        // Excluído definitivamente pelo usuário: o seed não recria.
        if (isHolidayTombstoned(company, seed.date, seed.name, targetState)) return;
        block.holidays.push({
          id: `feriado-seed-2026-${seed.slug}-${normalizeSearchText(company).replace(/\s+/g, "-")}`,
          name: seed.name,
          date: seed.date,
          workedEmployees: []
        });
        changed = true;
      });
    });

    return changed;
  }

  function applyHolidaySeed2026IfNeeded() {
    try {
      if (localStorage.getItem(HOLIDAY_SEED_2026_FLAG)) return false;
    } catch (_) {
      /* storage indisponível: segue — o seed é idempotente por conteúdo */
    }
    const changed = applyHolidaySeed2026(state);
    try {
      localStorage.setItem(HOLIDAY_SEED_2026_FLAG, new Date().toISOString());
    } catch (_) {
      /* sem flag o seed continua seguro (idempotente por conteúdo) */
    }
    if (changed) saveState();
    return changed;
  }

  /**
   * Calendário no merge: UNIÃO de local + remoto por conteúdo (data + nome
   * normalizado), unindo as empresas de cada lado.
   *
   * Antes o remoto prevalecia por completo quando existia: qualquer feriado de
   * calendário cadastrado localmente (ex.: os feriados de 2027) e ainda não
   * presente no remoto era DESCARTADO na primeira sincronização e sumia da
   * lista "Feriados cadastrados". A união preserva os dois lados; as exclusões
   * definitivas continuam garantidas pelos tombstones (applyHolidayTombstones
   * roda depois, em finalizeIncomingState), então nada excluído ressuscita.
   * Os seeds 2026 locais também sobrevivem por consequência da união.
   */
  function mergeCalendarHolidaysPreservingSeeds(localList = [], remoteList = []) {
    const byKey = new Map();

    function upsert(holiday) {
      if (!holiday || !holiday.date || !holiday.name) return;
      const key = holidayTombstoneKey(holiday.date, holiday.name);
      const existing = byKey.get(key);
      if (!existing) {
        byKey.set(key, { ...holiday, companies: [...(holiday.companies || [])] });
        return;
      }
      // Mesmo feriado nos dois lados: une as empresas e completa o tipo.
      existing.companies = [
        ...new Set([...(existing.companies || []), ...(holiday.companies || [])])
      ];
      if (!existing.type && holiday.type) existing.type = holiday.type;
    }

    (localList || []).forEach(upsert);
    (remoteList || []).forEach(upsert);
    return [...byKey.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }

  /**
   * Detecta o ambiente de execução a partir da URL.
   * file:// ou localhost → LOCAL; Firebase Hosting
   * (*.web.app / *.firebaseapp.com) → PRODUÇÃO.
   */
  function detectEnvironment() {
    if (typeof window === "undefined" || !window.location) return "LOCAL";
    const loc = window.location;
    if (loc.protocol === "file:") return "LOCAL";
    const host = loc.hostname || "";
    if (/(web\.app|firebaseapp\.com)$/i.test(host)) return "PRODUÇÃO";
    if (host === "localhost" || host === "127.0.0.1" || host === "") return "LOCAL";
    return "PRODUÇÃO";
  }

  /**
   * Auditoria de versão (item F). Consome a fonte única js/version.js
   * (window.APP_BUILD_INFO). Retorna { version, environment, buildDate, branch, commit }.
   */
  function getSystemVersion() {
    const info = (typeof window !== "undefined" && window.APP_BUILD_INFO) || {};
    return {
      version: info.APP_VERSION || "dev",
      environment: detectEnvironment(),
      buildDate: info.BUILD_DATE || "",
      branch: info.BUILD_BRANCH || "",
      commit: info.BUILD_COMMIT || ""
    };
  }

  function migrateVtStorage(targetState) {
    if (!targetState) return targetState;
    if (!targetState.valeTransporte) targetState.valeTransporte = createDefaultState().valeTransporte;
    const vt = targetState.valeTransporte;
    if (!vt.discountValues) vt.discountValues = {};
    if (!vt.deductionDays) vt.deductionDays = {};

    companyKeysFromState(targetState).forEach((company) => {
      if (!targetState.companies?.[company]) {
        targetState.companies[company] = createCompanyData(company);
      }
      if (!vt.deductionDays[company]) vt.deductionDays[company] = {};
      if (!vt.discountValues[company]) vt.discountValues[company] = {};
      const legacyCompanyVt = targetState.companies[company].vtDeductions;
      if (legacyCompanyVt && typeof legacyCompanyVt === "object") {
        vt.deductionDays[company] = mergeRecordMapsPreferLocal(vt.deductionDays[company], legacyCompanyVt);
      }
      delete targetState.companies[company].vtDeductions;
    });

    try {
      const raw = localStorage.getItem(LEGACY_VT_BACKUP_KEY);
      if (raw) {
        const backup = JSON.parse(raw);
        const backupVt = {
          selectedYearMonth: backup.selectedYearMonth,
          discountValues: backup.discountValues || {},
          deductionDays: backup.deductionDays || {}
        };
        vt.selectedYearMonth = vt.selectedYearMonth || backupVt.selectedYearMonth;
        vt.discountValues = mergeDiscountValuesByCompany(vt, backupVt);
        vt.deductionDays = mergeDeductionDaysByCompany(vt, backupVt);
        COMPANIES.forEach((company) => {
          const fromCompaniesVt = backup.companiesVt?.[company] || {};
          vt.deductionDays[company] = mergeRecordMapsPreferLocal(vt.deductionDays[company] || {}, fromCompaniesVt);
        });
        localStorage.removeItem(LEGACY_VT_BACKUP_KEY);
      }
    } catch (error) {
      console.warn("[VT] Falha ao migrar backup legado.", error);
    }

    return targetState;
  }

  function finalizeIncomingState(rawState) {
    const defaults = createDefaultState();
    const next = {
      ...defaults,
      ...rawState,
      pageFilters: {
        ...defaults.pageFilters,
        ...(rawState.pageFilters || {})
      },
      companies: rawState.companies || defaults.companies,
      valeTransporte: normalizeValeTransporteBlock(rawState.valeTransporte, defaults.valeTransporte),
      auditLog: Array.isArray(rawState.auditLog) ? rawState.auditLog : []
    };
    migratePageFilters(next, defaults);
    migrateVtStorage(next);
    migratePadroeiraBuziosHoliday(next);
    dedupeCalendarHolidays(next);
    delete next.selectedCompany;

    // Fase 2 — empresa ativa (aba). Migra de pageFilters.escala quando ausente; nunca apaga dados.
    const activeRaw = String(next.activeCompany || "").trim();
    if (!activeRaw || !(next.companies[activeRaw] || COMPANIES.includes(activeRaw))) {
      const legacy = next.pageFilters?.escala;
      next.activeCompany =
        legacy && legacy !== PAGE_COMPANY_ALL && (next.companies[legacy] || COMPANIES.includes(legacy))
          ? legacy
          : COMPANIES[0];
    }
    companyKeysFromState(next).forEach((company) => {
      if (!next.companies[company]) next.companies[company] = createCompanyData(company);
      normalizeCompanyBlock(next.companies[company]);
      normalizeCompanyHolidays(next.companies[company]);
    });

    // Exclusões (tombstones): remove registros excluídos e poda tombstones obsoletos.
    ensureTombstoneStore(next);
    applyTombstonesToState(next);
    // Exclusões DEFINITIVAS de feriado (por conteúdo): remove os excluídos e evita
    // ressurreição via merge/seed/auto-sync do calendário.
    ensureHolidayTombstoneStore(next);
    applyHolidayTombstones(next);
    // Exclusões DEFINITIVAS de vínculo (workedEmployee): remove os vínculos tombados
    // (evita ressurreição via união do merge e via auto-vínculo da escala).
    ensureWorkedLinkTombstoneStore(next);
    applyWorkedLinkTombstones(next);
    ensureDeletedArchive(next);

    // Proteção dos dados da empresa: restaura do backup se vazio; atualiza backup se válido.
    recoverCompanyInfoForState(next);

    if (companyKeysFromState(next).some((company) => next.companies[company]?._vacationRepairPending)) {
      companyKeysFromState(next).forEach((company) => {
        delete next.companies[company]?._vacationRepairPending;
      });
      queueMicrotask(() => saveState());
    }
    return next;
  }

  /**
   * Quando o remoto vence o merge de calendarHolidays, reanexa apenas as
   * entradas do seed 2026 criadas localmente (ids "cal-seed-2026-*") que ainda
   * não existem no remoto — sem isso, o seed seria perdido na primeira
   * sincronização e a flag impediria nova tentativa.
   */
  function preserveSeededCalendarHolidays(remoteList, localList) {
    const result = [...(remoteList || [])];
    (localList || []).forEach((holiday) => {
      const id = String(holiday?.id || "");
      if (!id.startsWith("cal-seed-2026-")) return;
      const seed = HOLIDAY_SEEDS_2026.find((item) => `cal-seed-2026-${item.slug}` === id);
      const alreadyInRemote = result.some(
        (item) =>
          item?.id === id ||
          (seed && String(item?.date || "").startsWith("2026") && holidayNameMatchesSeed(item?.name, seed))
      );
      if (!alreadyInRemote) result.push(holiday);
    });
    return result;
  }

  function mergeRemoteIntoLocal(localState, remoteState) {
    if (!localState) return finalizeIncomingState(remoteState);
    if (!remoteState) return finalizeIncomingState(localState);

    const local = JSON.parse(JSON.stringify(localState));
    const remote = JSON.parse(JSON.stringify(remoteState));
    const defaults = createDefaultState();
    const merged = {
      ...defaults,
      ...remote,
      ...local,
      pageFilters: {
        ...defaults.pageFilters,
        ...(remote.pageFilters || {}),
        ...(local.pageFilters || {})
      },
      escalaSelectedYearMonth: local.escalaSelectedYearMonth || remote.escalaSelectedYearMonth || monthKey(),
      calendarHolidays: mergeCalendarHolidaysPreservingSeeds(
        local.calendarHolidays,
        remote.calendarHolidays
      ),
      coverageAlerts: (remote.coverageAlerts || []).length ? remote.coverageAlerts : local.coverageAlerts || [],
      coveragePrincipalBindings: {
        ...(remote.coveragePrincipalBindings || {}),
        ...(local.coveragePrincipalBindings || {})
      },
      scaleCodeConfig: { ...(remote.scaleCodeConfig || {}), ...(local.scaleCodeConfig || {}) },
      // Mesmo formato das observações da escala: união por chave, newer-wins.
      docLinks: mergeScaleNotes(local.docLinks, remote.docLinks),
      companies: {},
      valeTransporte: {
        selectedYearMonth:
          local.valeTransporte?.selectedYearMonth ||
          remote.valeTransporte?.selectedYearMonth ||
          monthKey(),
        discountValues: mergeDiscountValuesByCompany(local.valeTransporte, remote.valeTransporte),
        deductionDays: mergeDeductionDaysByCompany(local.valeTransporte, remote.valeTransporte),
        // Metadados de versão por chave (employeeId|aaaa-mm) p/ resolução newer-wins.
        discountValuesMeta: {},
        deductionDaysMeta: {}
      },
      // União das exclusões dos dois lados (deletedAt mais recente por id).
      tombstones: mergeTombstoneStores(local.tombstones, remote.tombstones),
      // União das exclusões definitivas de feriado (deletedAt mais recente por chave).
      holidayTombstones: mergeHolidayTombstoneStores(
        local.holidayTombstones,
        remote.holidayTombstones
      ),
      // União das exclusões definitivas de vínculo.
      workedLinkTombstones: mergeWorkedLinkTombstoneStores(
        local.workedLinkTombstones,
        remote.workedLinkTombstones
      ),
      // Lixeira: união por id — uma exclusão feita em qualquer PC fica guardada.
      deletedArchive: mergeDeletedArchives(local.deletedArchive, remote.deletedArchive),
      // União das trilhas de auditoria dos dois lados (sem duplicar por id).
      auditLog: mergeAuditLogs(local.auditLog, remote.auditLog)
    };

    const companyKeys = new Set([
      ...COMPANIES,
      ...Object.keys(local.companies || {}),
      ...Object.keys(remote.companies || {})
    ]);

    companyKeys.forEach((company) => {
      const localCo = local.companies?.[company] || {};
      const remoteCo = remote.companies?.[company] || {};
      const defaultBlock = defaults.companies[company] || createCompanyData(company);

      // VT — descontos (dias): combina o legado vtDeductions (bloco da empresa) e
      // resolve conflitos por timestamp (deductionDaysMeta). newer-wins por chave.
      const remoteDeduction = mergeRecordMapsPreferLocal(
        remote.valeTransporte?.deductionDays?.[company] || {},
        remoteCo.vtDeductions || {}
      );
      const localDeduction = mergeRecordMapsPreferLocal(
        local.valeTransporte?.deductionDays?.[company] || {},
        localCo.vtDeductions || {}
      );
      const deductionMerge = mergeTimestampedMap(
        localDeduction,
        remoteDeduction,
        local.valeTransporte?.deductionDaysMeta?.[company] || {},
        remote.valeTransporte?.deductionDaysMeta?.[company] || {}
      );
      merged.valeTransporte.deductionDays[company] = deductionMerge.values;
      merged.valeTransporte.deductionDaysMeta[company] = deductionMerge.meta;

      // VT — valores (R$): newer-wins por chave via discountValuesMeta.
      const discountMerge = mergeTimestampedMap(
        local.valeTransporte?.discountValues?.[company] || {},
        remote.valeTransporte?.discountValues?.[company] || {},
        local.valeTransporte?.discountValuesMeta?.[company] || {},
        remote.valeTransporte?.discountValuesMeta?.[company] || {}
      );
      merged.valeTransporte.discountValues[company] = discountMerge.values;
      merged.valeTransporte.discountValuesMeta[company] = discountMerge.meta;

      // Escala manual: newer-wins por chave (employeeId|data) via manualScaleMeta,
      // com marca de exclusão (volta ao Automático propaga entre PCs).
      const manualScaleMerge = mergeTimestampedMap(
        localCo.manualScale || {},
        remoteCo.manualScale || {},
        localCo.manualScaleMeta || {},
        remoteCo.manualScaleMeta || {},
        { deletions: true }
      );

      merged.companies[company] = {
        ...defaultBlock,
        ...remoteCo,
        ...localCo,
        // Dados da empresa: merge campo a campo que NUNCA apaga valor preenchido.
        companyInfo: mergeCompanyInfoPreserving(
          mergeCompanyInfoPreserving(defaultBlock.companyInfo, remoteCo.companyInfo),
          localCo.companyInfo
        ),
        employees: mergeEmployeesById(localCo.employees, remoteCo.employees),
        manualScale: manualScaleMerge.values,
        manualScaleMeta: manualScaleMerge.meta,
        holidays: mergeHolidayLists(localCo.holidays, remoteCo.holidays),
        vacations: mergeRecordsById(localCo.vacations, remoteCo.vacations),
        absences: mergeRecordsById(localCo.absences, remoteCo.absences),
        contadorLancamentos: mergeLancamentosMaps(
          localCo.contadorLancamentos || {},
          remoteCo.contadorLancamentos || {}
        ),
        // Mesmo formato dos lançamentos: união por funcionário, newer-wins.
        contadorLiquidos: mergeLancamentosMaps(
          localCo.contadorLiquidos || {},
          remoteCo.contadorLiquidos || {}
        ),
        scaleNotes: mergeScaleNotes(localCo.scaleNotes, remoteCo.scaleNotes),
        // Cargos e Salários / Quadro de Vagas: união por id, newer-wins.
        ...Object.fromEntries(
          RH_COLLECTIONS.map((col) => [col, mergeRecordsById(localCo[col] || [], remoteCo[col] || [])])
        )
      };
      delete merged.companies[company].vtDeductions;
    });

    // Preserva backups/histórico dos dados da empresa através da sincronização Firebase.
    merged.companyInfoBackup = {};
    merged.companyInfoHistory = {};
    companyKeys.forEach((company) => {
      const backupCandidate =
        [local.companyInfoBackup?.[company], remote.companyInfoBackup?.[company]].find(isMeaningfulCompanyInfo) ||
        null;
      if (backupCandidate) merged.companyInfoBackup[company] = backupCandidate;

      const histLocal = Array.isArray(local.companyInfoHistory?.[company]) ? local.companyInfoHistory[company] : [];
      const histRemote = Array.isArray(remote.companyInfoHistory?.[company]) ? remote.companyInfoHistory[company] : [];
      const seen = new Set();
      const histMerged = [...histLocal, ...histRemote]
        .filter((entry) => entry && isMeaningfulCompanyInfo(entry.info))
        .sort((a, b) => (b.at || 0) - (a.at || 0))
        .filter((entry) => {
          const key = JSON.stringify(entry.info);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .slice(0, COMPANY_INFO_HISTORY_LIMIT);
      if (histMerged.length) merged.companyInfoHistory[company] = histMerged;
    });

    return finalizeIncomingState(merged);
  }

  function readLocalStateSnapshot() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      console.warn("[AppData] Snapshot local inválido.", error);
      return null;
    }
  }

  function ensureValeTransporteState() {
    if (!state.valeTransporte || typeof state.valeTransporte !== "object") {
      state.valeTransporte = { selectedYearMonth: monthKey(), discountValues: {}, deductionDays: {} };
    }
    if (!state.valeTransporte.discountValues || typeof state.valeTransporte.discountValues !== "object") {
      state.valeTransporte.discountValues = {};
    }
    if (!state.valeTransporte.deductionDays || typeof state.valeTransporte.deductionDays !== "object") {
      state.valeTransporte.deductionDays = {};
    }
    // Metadados de versão por chave (newer-wins na sincronização entre PCs).
    if (!state.valeTransporte.discountValuesMeta || typeof state.valeTransporte.discountValuesMeta !== "object") {
      state.valeTransporte.discountValuesMeta = {};
    }
    if (!state.valeTransporte.deductionDaysMeta || typeof state.valeTransporte.deductionDaysMeta !== "object") {
      state.valeTransporte.deductionDaysMeta = {};
    }
    if (!state.valeTransporte.selectedYearMonth) {
      state.valeTransporte.selectedYearMonth = monthKey();
    }
    return state.valeTransporte;
  }

  function getVtSelectedYearMonth() {
    return ensureValeTransporteState().selectedYearMonth;
  }

  function setVtSelectedYearMonth(yearMonth, options = {}) {
    const normalized = String(yearMonth || "").trim();
    if (!/^\d{4}-\d{2}$/.test(normalized)) return;
    const vt = ensureValeTransporteState();
    if (vt.selectedYearMonth === normalized) return;
    vt.selectedYearMonth = normalized;
    if (options.save !== false) saveState();
  }

  function getEscalaSelectedYearMonth() {
    const stored = String(state.escalaSelectedYearMonth || "").trim();
    if (/^\d{4}-\d{2}$/.test(stored)) return stored;
    return monthKey();
  }

  function setEscalaSelectedYearMonth(yearMonth, options = {}) {
    const normalized = String(yearMonth || "").trim();
    if (!/^\d{4}-\d{2}$/.test(normalized)) return;
    if (state.escalaSelectedYearMonth === normalized) return;
    state.escalaSelectedYearMonth = normalized;
    if (options.save !== false) saveState();
  }

  function discountStorageKey(employeeId, yearMonth) {
    return `${employeeId}|${yearMonth}`;
  }

  function normalizeCurrencyInput(value) {
    if (value === undefined || value === null) return "";
    let raw = String(value).trim();
    if (!raw) return "";

    raw = raw.replace(/[R$\s]/gi, "");
    if (!raw) return "";

    const lastComma = raw.lastIndexOf(",");
    const lastDot = raw.lastIndexOf(".");

    if (lastComma > -1 && lastDot > -1) {
      if (lastComma > lastDot) {
        raw = raw.replace(/\./g, "").replace(",", ".");
      } else {
        raw = raw.replace(/,/g, "");
      }
    } else if (lastComma > -1) {
      raw = raw.replace(/\./g, "").replace(",", ".");
    } else if (/^\d{1,3}(\.\d{3})+$/.test(raw)) {
      raw = raw.replace(/\./g, "");
    }

    const amount = Number(raw);
    if (!Number.isFinite(amount) || amount < 0) return "";
    return amount.toFixed(2);
  }

  function parseDiscountAmount(value) {
    const normalized = normalizeCurrencyInput(value);
    if (normalized === "") return null;
    return Number(normalized);
  }

  function formatDiscountDisplay(value) {
    if (value === null || value === undefined || value === "") return "";
    return ImportUtils.formatVtInput(value);
  }

  function getDiscountValue(employeeId, yearMonth, company) {
    company = resolveVtCompany(company);
    const vt = ensureValeTransporteState();
    const companyValues = vt.discountValues[company] || {};
    const key = discountStorageKey(employeeId, yearMonth);
    if (!Object.prototype.hasOwnProperty.call(companyValues, key)) return null;
    const stored = companyValues[key];
    if (stored === null || stored === undefined || stored === "") return null;
    return Number(stored);
  }

  function saveDiscountValue(employeeId, yearMonth, rawInput, options = {}) {
    const company = resolveVtCompany(options.company);
    const shouldSave = options.save !== false;
    const vt = ensureValeTransporteState();
    if (!vt.discountValues[company]) vt.discountValues[company] = {};
    if (!vt.discountValuesMeta[company]) vt.discountValuesMeta[company] = {};

    const key = discountStorageKey(employeeId, yearMonth);
    const parsed = parseDiscountAmount(rawInput);

    if (parsed === null) {
      delete vt.discountValues[company][key];
    } else {
      vt.discountValues[company][key] = parsed;
    }
    stampMapMeta(vt.discountValuesMeta[company], vt.discountValues[company], key);

    if (shouldSave) saveState();
    return parsed;
  }

  function runScaleIntegrations(yearMonths, options = {}) {
    if (!window.ScaleRules?.recomputeScaleIntegrations) return { created: 0 };
    const result = window.ScaleRules.recomputeScaleIntegrations(yearMonths, options);
    if (options.save !== false && (result?.created || 0) > 0) saveState();
    return result;
  }

  /**
   * Auto-vínculo dos FERIADOS FUTUROS (2026-11-30). Os meses futuros só eram
   * processados quando abertos na Escala, e sem escala lançada ficavam
   * travados — feriados de 2027 da Pengold sem nenhum vínculo. Roda o mesmo
   * auto-vínculo da escala (só CRIA; respeita tombstones, férias, folgas e o
   * padrão do cadastro) nos meses que têm feriado de hoje em diante, por
   * empresa. Não recalcula cobertura nem mexe em vínculo existente.
   */
  function syncFutureHolidayAutoLinks(options = {}) {
    const syncMonth = window.ScaleRules?.syncAutoHolidaysWorkedForMonth;
    if (typeof syncMonth !== "function") return 0;
    const today = todayISO();
    let created = 0;
    COMPANIES.forEach((company) => {
      const months = new Set();
      const add = (holiday) => {
        const date = String(holiday?.date || "");
        if (holiday && !holiday.isDeleted && date >= today) months.add(date.slice(0, 7));
      };
      (getCompanyData(company).holidays || []).forEach(add);
      (state.calendarHolidays || [])
        .filter((holiday) => calendarHolidayTargetsCompany(holiday, company))
        .forEach(add);
      [...months].sort().forEach((yearMonth) => {
        created += syncMonth(yearMonth, state, { companies: [company] }) || 0;
      });
    });
    if (created > 0 && options.save !== false) saveState();
    return created;
  }

  function enumerateDates(startDate, endDate) {
    if (!startDate || !endDate || endDate < startDate) return [];
    const dates = [];
    let cursor = startDate;
    while (cursor <= endDate) {
      dates.push(cursor);
      cursor = addDays(cursor, 1);
    }
    return dates;
  }

  function resolveEmployeeIdInBlock(ref, companyBlock) {
    const refStr = String(ref || "").trim();
    if (!refStr) return null;
    const employees = companyBlock?.employees || [];
    if (employees.some((employee) => employee.id === refStr)) return refStr;
    const targetName = normalizeEmployeeName(refStr);
    const byName = employees.find((employee) => normalizeEmployeeName(employee.name) === targetName);
    return byName?.id || null;
  }

  function remapManualScaleEmployeeIds(companyBlock) {
    const next = {};
    let changed = false;

    Object.entries(companyBlock.manualScale || {}).forEach(([key, entry]) => {
      const sep = key.indexOf("|");
      if (sep < 0) {
        next[key] = entry;
        return;
      }
      const ref = key.slice(0, sep);
      const date = key.slice(sep + 1);
      const canonical = resolveEmployeeIdInBlock(ref, companyBlock) || ref;
      const newKey = `${canonical}|${date}`;
      if (newKey !== key) changed = true;
      if (Object.prototype.hasOwnProperty.call(next, newKey)) return;
      next[newKey] = entry;
    });

    if (changed) companyBlock.manualScale = next;
    return changed;
  }

  function matchEmployeeIdByVacationNote(vacation, employees) {
    const note = normalizeEmployeeName(vacation?.note);
    if (!note || note === normalizeEmployeeName("Sincronizado da escala")) return null;

    const exact = employees.filter((employee) => normalizeEmployeeName(employee.name) === note);
    if (exact.length === 1) return exact[0].id;

    const partial = employees.filter((employee) => {
      const name = normalizeEmployeeName(employee.name);
      return name.includes(note) || note.includes(name);
    });
    if (partial.length === 1) return partial[0].id;
    return null;
  }

  function relinkOrphanVacations(companyBlock) {
    const employees = companyBlock.employees || [];
    const validIds = new Set(employees.map((employee) => employee.id));
    let changed = false;

    (companyBlock.vacations || []).forEach((vacation) => {
      if (!vacation?.employeeId || validIds.has(vacation.employeeId)) return;

      const byRef = resolveEmployeeIdInBlock(vacation.employeeId, companyBlock);
      if (byRef) {
        vacation.employeeId = byRef;
        changed = true;
        return;
      }

      const byNote = matchEmployeeIdByVacationNote(vacation, employees);
      if (byNote) {
        vacation.employeeId = byNote;
        changed = true;
        return;
      }

      const overlapDates = enumerateDates(vacation.startDate, vacation.endDate);
      const matched = employees.filter((employee) =>
        overlapDates.some((date) => manualScaleEntryCode(companyBlock.manualScale?.[`${employee.id}|${date}`]) === "FÉRIAS")
      );

      if (matched.length === 1) {
        vacation.employeeId = matched[0].id;
        changed = true;
      }
    });

    return changed;
  }

  function repairVacationAndAbsenceIds(companyBlock) {
    let changed = false;
    (companyBlock.vacations || []).forEach((vacation) => {
      const canonical = resolveEmployeeIdInBlock(vacation.employeeId, companyBlock);
      if (canonical && canonical !== vacation.employeeId) {
        vacation.employeeId = canonical;
        changed = true;
      }
    });
    (companyBlock.absences || []).forEach((absence) => {
      const canonical = resolveEmployeeIdInBlock(absence.employeeId, companyBlock);
      if (canonical && canonical !== absence.employeeId) {
        absence.employeeId = canonical;
        changed = true;
      }
    });
    return changed;
  }

  function migrateEmployeeRefs(companyBlock) {
    if (!companyBlock) return false;
    return (
      remapManualScaleEmployeeIds(companyBlock) ||
      relinkOrphanVacations(companyBlock) ||
      repairVacationAndAbsenceIds(companyBlock)
    );
  }

  function findVacationForDate(employeeId, date, data) {
    const canonicalId = String(employeeId || "").trim();
    if (!canonicalId) return null;

    const direct = (data.vacations || []).find(
      (item) => item.employeeId === canonicalId && isBetween(date, item.startDate, item.endDate)
    );
    if (direct) return direct;

    const employee = (data.employees || []).find((item) => item.id === canonicalId);
    if (employee) {
      const byNote = (data.vacations || []).find((item) => {
        if (!isBetween(date, item.startDate, item.endDate)) return false;
        return matchEmployeeIdByVacationNote(item, [employee]) === canonicalId;
      });
      if (byNote) return byNote;
    }

    const resolvedId = resolveEmployeeIdInBlock(canonicalId, data);
    if (resolvedId && resolvedId !== canonicalId) {
      return (data.vacations || []).find(
        (item) => item.employeeId === resolvedId && isBetween(date, item.startDate, item.endDate)
      );
    }

    return null;
  }

  function syncManualFeriasPrefixesToVacations(companyBlock) {
    const prefixes = new Set();
    Object.entries(companyBlock.manualScale || {}).forEach(([key, entry]) => {
      if (manualScaleEntryCode(entry) !== "FÉRIAS") return;
      const sep = key.indexOf("|");
      if (sep < 0) return;
      prefixes.add(key.slice(0, sep));
    });

    prefixes.forEach((prefix) => {
      const employeeId = resolveEmployeeIdInBlock(prefix, companyBlock);
      if (!employeeId) return;
      collectManualFeriasRanges(companyBlock, employeeId).forEach(({ startDate, endDate }) => {
        upsertVacationRange(companyBlock, employeeId, startDate, endDate, "Sincronizado da escala");
      });
    });
  }

  function manualScaleEntryCode(entry) {
    if (entry === undefined) return undefined;
    return typeof entry === "object" ? entry.code : entry;
  }

  function clearManualScaleCodeInRange(data, employeeId, startDate, endDate, codeFilter) {
    const prefix = `${employeeId}|`;
    Object.keys(data.manualScale || {}).forEach((key) => {
      if (!key.startsWith(prefix)) return;
      const date = key.slice(prefix.length);
      if (!isBetween(date, startDate, endDate)) return;
      const code = manualScaleEntryCode(data.manualScale[key]);
      if (codeFilter && code !== codeFilter) return;
      delete data.manualScale[key];
    });
  }

  function groupConsecutiveDates(sortedDates) {
    if (!sortedDates.length) return [];
    const ranges = [];
    let start = sortedDates[0];
    let end = sortedDates[0];
    for (let index = 1; index < sortedDates.length; index += 1) {
      const expected = addDays(end, 1);
      if (sortedDates[index] === expected) {
        end = sortedDates[index];
      } else {
        ranges.push({ startDate: start, endDate: end });
        start = sortedDates[index];
        end = sortedDates[index];
      }
    }
    ranges.push({ startDate: start, endDate: end });
    return ranges;
  }

  function collectManualFeriasRanges(data, employeeId) {
    const prefix = `${employeeId}|`;
    const dates = [];
    Object.entries(data.manualScale || {}).forEach(([key, entry]) => {
      if (!key.startsWith(prefix)) return;
      if (manualScaleEntryCode(entry) !== "FÉRIAS") return;
      dates.push(key.slice(prefix.length));
    });
    return groupConsecutiveDates([...new Set(dates)].sort());
  }

  function upsertVacationRange(data, employeeId, startDate, endDate, note = "") {
    if (!employeeId || !startDate || !endDate || endDate < startDate) return null;
    data.vacations = Array.isArray(data.vacations) ? data.vacations : [];
    let target = data.vacations.find(
      (item) =>
        item.employeeId === employeeId && !(endDate < item.startDate || startDate > item.endDate)
    );
    if (target) {
      if (target.startDate > startDate) target.startDate = startDate;
      if (target.endDate < endDate) target.endDate = endDate;
      if (note && !target.note) target.note = note;
    } else {
      target = {
        id: uid("ferias"),
        employeeId,
        startDate,
        endDate,
        note: note || ""
      };
      data.vacations.push(target);
    }
    clearManualScaleCodeInRange(data, employeeId, target.startDate, target.endDate, "FÉRIAS");
    return target;
  }

  function normalizeVacations(companyBlock) {
    if (!companyBlock) return false;
    let changed = migrateEmployeeRefs(companyBlock);
    companyBlock.vacations = Array.isArray(companyBlock.vacations) ? companyBlock.vacations : [];

    (companyBlock.employees || []).forEach((employee) => {
      if (!employee?.id) return;
      collectManualFeriasRanges(companyBlock, employee.id).forEach(({ startDate, endDate }) => {
        upsertVacationRange(companyBlock, employee.id, startDate, endDate, "Sincronizado da escala");
        changed = true;
      });
    });

    syncManualFeriasPrefixesToVacations(companyBlock);

    const validIds = new Set((companyBlock.employees || []).map((employee) => employee.id));
    companyBlock.vacations.forEach((vacation) => {
      if (!vacation?.employeeId || !vacation.startDate || !vacation.endDate) return;
      if (!validIds.has(vacation.employeeId)) return;
      clearManualScaleCodeInRange(
        companyBlock,
        vacation.employeeId,
        vacation.startDate,
        vacation.endDate,
        "FÉRIAS"
      );
    });

    return changed;
  }

  function normalizeCompanyBlock(block) {
    if (!block) return null;
    block.employees = sortEmployeesByName(Array.isArray(block.employees) ? block.employees : []);
    block.vacations = Array.isArray(block.vacations) ? block.vacations : [];
    block.absences = Array.isArray(block.absences) ? block.absences : [];
    block.holidays = Array.isArray(block.holidays) ? block.holidays : [];
    block.manualScale = block.manualScale && typeof block.manualScale === "object" ? block.manualScale : {};
    block.manualScaleMeta =
      block.manualScaleMeta && typeof block.manualScaleMeta === "object" ? block.manualScaleMeta : {};
    block.contadorLancamentos =
      block.contadorLancamentos && typeof block.contadorLancamentos === "object" ? block.contadorLancamentos : {};
    block.contadorLiquidos =
      block.contadorLiquidos && typeof block.contadorLiquidos === "object" && !Array.isArray(block.contadorLiquidos)
        ? block.contadorLiquidos
        : {};
    block.scaleNotes =
      block.scaleNotes && typeof block.scaleNotes === "object" && !Array.isArray(block.scaleNotes) ? block.scaleNotes : {};
    RH_COLLECTIONS.forEach((col) => {
      block[col] = Array.isArray(block[col]) ? block[col].filter((row) => row && row.id) : [];
    });
    delete block.vtDeductions;
    if (normalizeVacations(block)) block._vacationRepairPending = true;
    return block;
  }

  function resolveCompanyKey(company) {
    const key = String(company || "").trim();
    if (key && state.companies?.[key]) return key;
    return getCompanies()[0] || COMPANIES[0];
  }

  function ensureCompanyDataShape(company) {
    return normalizeCompanyBlock(getCompanyData(company));
  }

  // ───────────────────────────────────────────────────────────────────────────
  // PERSISTÊNCIA ENXUTA / ANTI-QUOTA (QuotaExceededError)
  //
  // O estado completo (todas as empresas, funcionários, feriados, escalas,
  // ausências, históricos, backups e logos base64) pode ultrapassar a cota do
  // localStorage (~5 MB). Quando isso ocorre, setItem lança QuotaExceededError.
  // Aqui a gravação é feita em CAMADAS, com try/catch, e NUNCA lança:
  //   0) full  — estado completo (cache offline ideal);
  //   1) slim  — remove logos base64, históricos/backups, feriados soft-deletados
  //              e alertas (mantém dados operacionais offline);
  //   2) lean  — apenas sessão, empresa ativa, filtros, preferências e versão de
  //              cache; dados operacionais passam a vir do Firebase.
  // Se nem o "lean" couber, registra warning e desliga o cache local na sessão.
  // Em todos os casos o `state` em memória permanece completo e o Firebase
  // continua sendo a fonte de verdade — a aplicação não quebra.
  // ───────────────────────────────────────────────────────────────────────────

  let persistFloor = 0; // menor camada já aceita nesta sessão (sticky, evita re-tentar full caro)
  let storageDegraded = false;
  let degradedAlertShown = false;

  function isQuotaError(error) {
    if (!error) return false;
    return (
      error.name === "QuotaExceededError" ||
      error.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
      error.code === 22 ||
      error.code === 1014
    );
  }

  /** Camada "slim": preserva dados operacionais, descarta o que mais pesa. */
  function buildSlimPersistedState(src) {
    const clone = JSON.parse(JSON.stringify(src));
    delete clone.companyInfoHistory; // histórico/backup recuperável do Firebase
    delete clone.companyInfoBackup;
    clone.coverageAlerts = [];
    Object.values(clone.companies || {}).forEach((block) => {
      if (!block) return;
      if (block.companyInfo) block.companyInfo.logoDataUrl = ""; // logo base64 é o maior vilão
      if (Array.isArray(block.holidays)) {
        block.holidays = block.holidays.filter((holiday) => !holiday?.isDeleted);
      }
    });
    clone.schemaVersion = PERSIST_SCHEMA_VERSION;
    clone.cacheVersion = src.cacheVersion || CACHE_VERSION;
    clone.persistTier = "slim";
    return clone;
  }

  /** Camada "lean": só sessão/empresa/filtros/preferências/versão de cache. */
  function buildLeanPersistedState(src) {
    return {
      schemaVersion: PERSIST_SCHEMA_VERSION,
      cacheVersion: src.cacheVersion || CACHE_VERSION,
      persistTier: "lean",
      activeCompany: src.activeCompany || "",
      pageFilters: src.pageFilters || {},
      escalaSelectedYearMonth: src.escalaSelectedYearMonth || "",
      scaleCodeConfig: src.scaleCodeConfig || {},
      docLinks: src.docLinks || {},
      coveragePrincipalBindings: src.coveragePrincipalBindings || {},
      valeTransporte: { selectedYearMonth: src.valeTransporte?.selectedYearMonth || "" },
      // Exclusões são minúsculas e críticas para o merge: preserva mesmo no lean.
      tombstones: src.tombstones || {},
      holidayTombstones: src.holidayTombstones || {},
      workedLinkTombstones: src.workedLinkTombstones || {},
      // Lixeira: o que foi excluído offline não pode sumir antes de sincronizar.
      deletedArchive: src.deletedArchive || {},
      // Auditoria é pequena e não pode ser perdida no cache enxuto.
      auditLog: Array.isArray(src.auditLog) ? src.auditLog : [],
      companies: {} // dados operacionais vêm do Firebase
    };
  }

  const PERSIST_TIERS = [
    { name: "full", build: (src) => src },
    { name: "slim", build: buildSlimPersistedState },
    { name: "lean", build: buildLeanPersistedState }
  ];

  let localCacheCleared = false;

  /** Marca se a cópia local está toda no servidor. Ver js/firebase-sync.js. */
  function setLocalCacheSynced(synced) {
    if (localCacheCleared) return;
    try {
      if (synced) localStorage.setItem(CACHE_SYNCED_KEY, "1");
      else localStorage.removeItem(CACHE_SYNCED_KEY);
    } catch (_) {
      /* sem marca = tratada como não enviada (não apaga) */
    }
  }

  function isLocalCacheSynced() {
    try {
      return localStorage.getItem(CACHE_SYNCED_KEY) === "1";
    } catch (_) {
      return false;
    }
  }

  /**
   * Saída do sistema: apaga a CÓPIA da base guardada no navegador. Só com tudo
   * confirmado pelo servidor; nada é apagado no Firebase. Depois disto esta
   * página não grava mais localmente (é recarregada em seguida).
   */
  function clearLocalCache() {
    if (!isLocalCacheSynced()) return false;
    try {
      [STORAGE_KEY, LEGACY_VT_BACKUP_KEY, CACHE_SYNCED_KEY].forEach((key) => localStorage.removeItem(key));
    } catch (error) {
      console.warn("[AppData] Não foi possível limpar a cópia local:", error);
      return false;
    }
    localCacheCleared = true;
    return true;
  }

  function trySetStorage(payload) {
    let serialized;
    try {
      serialized = JSON.stringify(payload);
    } catch (error) {
      return { ok: false, quota: false, error };
    }
    try {
      localStorage.setItem(STORAGE_KEY, serialized);
      return { ok: true, bytes: serialized.length };
    } catch (error) {
      return { ok: false, quota: isQuotaError(error), error };
    }
  }

  /**
   * Persiste o estado no localStorage em camadas. Nunca lança: uma falha de
   * cota jamais pode quebrar a aplicação nem o fluxo de sincronização.
   * @returns {{ok:boolean, tier:string, bytes?:number}}
   */
  function persistStateToLocal(stateObj) {
    if (!stateObj || typeof stateObj !== "object" || localCacheCleared) return { ok: false, tier: "none" };

    for (let i = persistFloor; i < PERSIST_TIERS.length; i += 1) {
      const tier = PERSIST_TIERS[i];
      const result = trySetStorage(tier.build(stateObj));

      if (result.ok) {
        if (i > persistFloor) {
          persistFloor = i; // a partir de agora começamos direto nesta camada
          storageDegraded = i > 0;
          emitDataAlert(
            `Armazenamento local quase cheio: salvando em modo "${tier.name}". ` +
              `Dados completos preservados no Firebase.`
          );
        }
        return { ok: true, tier: tier.name, bytes: result.bytes };
      }

      if (!result.quota) {
        // Erro não relacionado à cota (ex.: storage indisponível): registra e desiste sem quebrar.
        console.warn("[AppData] Falha ao persistir no localStorage (não-cota):", result.error);
        return { ok: false, tier: tier.name };
      }
      // QuotaExceededError → tenta a próxima camada mais enxuta.
    }

    // Nem a camada "lean" coube: desliga o cache local nesta sessão.
    persistFloor = PERSIST_TIERS.length;
    storageDegraded = true;
    if (!degradedAlertShown) {
      degradedAlertShown = true;
      emitDataAlert(
        "Armazenamento local cheio (QuotaExceededError). Os dados continuam salvos no " +
          "Firebase; o cache local foi desativado nesta sessão para não quebrar a aplicação."
      );
    }
    return { ok: false, tier: "none" };
  }

  /**
   * Diagnóstico de uso do localStorage. Rode no console de produção:
   *   AppData.measureStorageUsage()
   * Retorna tamanho total e por estrutura (em bytes) — base para o relatório.
   */
  function measureStorageUsage(targetState = state) {
    const bytesOf = (value) => {
      try {
        return JSON.stringify(value ?? null).length;
      } catch (_) {
        return 0;
      }
    };

    const perCompany = {};
    const totals = {
      employees: 0,
      holidays: 0,
      manualScale: 0,
      vacations: 0,
      absences: 0,
      contadorLancamentos: 0,
      logos: 0
    };

    Object.entries(targetState.companies || {}).forEach(([name, block]) => {
      const entry = {
        employees: bytesOf(block?.employees),
        holidays: bytesOf(block?.holidays),
        manualScale: bytesOf(block?.manualScale),
        vacations: bytesOf(block?.vacations),
        absences: bytesOf(block?.absences),
        contadorLancamentos: bytesOf(block?.contadorLancamentos),
        logo: bytesOf(block?.companyInfo?.logoDataUrl)
      };
      perCompany[name] = entry;
      totals.employees += entry.employees;
      totals.holidays += entry.holidays;
      totals.manualScale += entry.manualScale;
      totals.vacations += entry.vacations;
      totals.absences += entry.absences;
      totals.contadorLancamentos += entry.contadorLancamentos;
      totals.logos += entry.logo;
    });

    let storedBytes = 0;
    try {
      storedBytes = (localStorage.getItem(STORAGE_KEY) || "").length;
    } catch (_) {
      storedBytes = 0;
    }

    const report = {
      storageKey: STORAGE_KEY,
      quotaApproxMB: 5,
      storedBytes,
      storedKB: Number((storedBytes / 1024).toFixed(1)),
      stateBytes: bytesOf(targetState),
      breakdown: {
        ...totals,
        backups:
          bytesOf(targetState.companyInfoHistory) + bytesOf(targetState.companyInfoBackup),
        calendarHolidays: bytesOf(targetState.calendarHolidays),
        coverageAlerts: bytesOf(targetState.coverageAlerts),
        valeTransporte: bytesOf(targetState.valeTransporte),
        scaleCodeConfig: bytesOf(targetState.scaleCodeConfig)
      },
      perCompany,
      persistTier: PERSIST_TIERS[Math.min(persistFloor, PERSIST_TIERS.length - 1)]?.name || "none",
      degraded: storageDegraded
    };

    try {
      console.info("[AppData] Uso de armazenamento (bytes):", report);
      console.table(report.breakdown);
    } catch (_) {
      /* ambiente sem console.table */
    }
    return report;
  }

  function loadState() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return finalizeIncomingState(createDefaultState());
    }

    try {
      const parsed = JSON.parse(saved);
      const defaults = createDefaultState();
      mergeSavedCompanyBlocks(parsed, defaults);
      parsed.escalaSelectedYearMonth = parsed.escalaSelectedYearMonth || monthKey();
      parsed.calendarHolidays = parsed.calendarHolidays || [];
      parsed.coverageAlerts = parsed.coverageAlerts || [];
      parsed.coveragePrincipalBindings = parsed.coveragePrincipalBindings || {};
      parsed.scaleCodeConfig = parsed.scaleCodeConfig || {};
      return finalizeIncomingState({ ...defaults, ...parsed });
    } catch (error) {
      console.warn("Não foi possível carregar os dados salvos.", error);
      return finalizeIncomingState(createDefaultState());
    }
  }

  let state = loadState();

  function saveState() {
    delete state.selectedCompany;
    setLocalCacheSynced(false); // até o servidor confirmar este salvamento
    // Persiste localmente em camadas (nunca lança). A sincronização com o
    // Firebase ocorre SEMPRE, mesmo que o cache local esteja cheio/indisponível.
    persistStateToLocal(state);
    if (window.FirebaseSync?.isReady()) {
      // Uma falha de sincronização NUNCA pode interromper a ação do usuário: o
      // dado já está no estado e no cache local, e o FirebaseSync reporta o erro
      // no selo de status. (Antes, uma exceção do RTDB subia até a UI.)
      try {
        window.FirebaseSync.save(state);
      } catch (error) {
        console.error("[AppData] Falha ao enviar ao Firebase:", error);
      }
    }
  }

  // Seed 2026 (Semana Santa, Tiradentes, São Jorge): roda uma única vez por
  // dispositivo, logo após o carregamento — antes de qualquer renderização.
  applyHolidaySeed2026IfNeeded();

  function normalizeHolidayRecord(holiday) {
    if (!holiday || typeof holiday !== "object") return null;
    const normalized = {
      ...holiday,
      id: holiday.id || uid("feriado"),
      name: String(holiday.name || "").trim(),
      date: String(holiday.date || "").trim(),
      workedEmployees: Array.isArray(holiday.workedEmployees) ? holiday.workedEmployees : []
    };
    if (isPadroeiraBuziosName(normalized.name)) {
      normalized.date = correctPadroeiraBuziosDate(normalized.date);
    }
    normalized.workedEmployees = normalized.workedEmployees.map((item) => ({
      ...item,
      employeeId: item.employeeId,
      compensationDate: item.compensationDate || "",
      scheduledCoDate: item.scheduledCoDate || item.compensationDate || "",
      status: item.status || "Pendente"
    }));
    return normalized;
  }

  function mergeHolidayLists(localList, remoteList) {
    const map = new Map();

    function upsert(holiday) {
      const normalized = normalizeHolidayRecord(holiday);
      if (!normalized) return;

      const existing = map.get(normalized.id);
      if (!existing) {
        map.set(normalized.id, normalized);
        return;
      }

      // Campos-base (nome/data) seguem newer-wins por updatedAt; em empate/legado
      // mantém o existente (local entra primeiro). Os vínculos de funcionários
      // (workedEmployees) continuam por UNIÃO + preservação — garante que CO e
      // compensações lançadas em PCs diferentes coexistam, sem perda.
      const base = (normalized.updatedAt || 0) > (existing.updatedAt || 0) ? normalized : existing;

      const employees = new Map();
      [...(existing.workedEmployees || []), ...(normalized.workedEmployees || [])].forEach((item) => {
        if (!item?.employeeId) return;
        const prev = employees.get(item.employeeId) || {};
        employees.set(item.employeeId, mergeWorkedEmployeeItems(prev, item));
      });
      base.workedEmployees = [...employees.values()];
      map.set(normalized.id, base);
    }

    (localList || []).forEach(upsert);
    (remoteList || []).forEach(upsert);
    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
  }

  /**
   * Observações da escala impressa: { "aaaa-mm": { text, updatedAt } }.
   * União dos meses dos dois lados; no mesmo mês vence o updatedAt maior
   * (newer-wins); empate/legado mantém o local. Texto apagado é gravado como
   * "" com carimbo — assim a limpeza também propaga, sem remover a chave.
   */
  function mergeScaleNotes(localMap, remoteMap) {
    const local = localMap && typeof localMap === "object" ? localMap : {};
    const remote = remoteMap && typeof remoteMap === "object" ? remoteMap : {};
    const merged = {};
    new Set([...Object.keys(local), ...Object.keys(remote)]).forEach((ym) => {
      const picked = pickNewerRecord(local[ym], remote[ym]);
      if (picked && typeof picked === "object") merged[ym] = picked;
    });
    return merged;
  }

  function getDocLinks() {
    return state?.docLinks && typeof state.docLinks === "object" ? state.docLinks : {};
  }

  /**
   * Alteração administrativa de um atalho da Verificação Documental (regras e
   * permissão ficavam na tela, retirada em 2027-01-02). Registra quem/quando/o quê na trilha
   * de auditoria. Nunca recebe dado de candidato.
   */
  function saveDocLink(id, link, detail) {
    state.docLinks = {
      ...getDocLinks(),
      [id]: {
        name: link.name,
        service: link.service,
        url: link.url,
        active: link.active,
        updatedAt: now(),
        updatedBy: currentUserEmail()
      }
    };
    recordAudit("atalho_verificacao_documental", { detail });
    saveState();
  }

  function getScaleNote(company, yearMonth) {
    const block = state?.companies?.[company];
    const entry = block?.scaleNotes?.[yearMonth];
    return entry && typeof entry.text === "string" ? entry.text : "";
  }

  /** Grava a observação da escala impressa (empresa + mês). Não toca em nada mais. */
  function saveScaleNote(company, yearMonth, text, options = {}) {
    const block = state?.companies?.[company];
    if (!block || !/^\d{4}-\d{2}$/.test(String(yearMonth || ""))) return false;
    const value = String(text ?? "");
    if (!block.scaleNotes || typeof block.scaleNotes !== "object") block.scaleNotes = {};
    const current = block.scaleNotes[yearMonth];
    if ((current?.text ?? "") === value && (current || value === "")) return false;
    block.scaleNotes[yearMonth] = { text: value, updatedAt: now() };
    if (options.save !== false) saveState();
    return true;
  }

  function mergeLancamentosMaps(localMap, remoteMap) {
    const merged = {};
    const allKeys = new Set([...Object.keys(localMap), ...Object.keys(remoteMap)]);
    allKeys.forEach((ym) => {
      const localArr = Array.isArray(localMap[ym]) ? localMap[ym] : [];
      const remoteArr = Array.isArray(remoteMap[ym]) ? remoteMap[ym] : [];
      const byEmp = {};
      remoteArr.forEach((r) => { if (r.employeeId) byEmp[r.employeeId] = r; });
      // Resolução de conflito por versão (newer-wins): mantém o lançamento com
      // updatedAt mais recente. Quando o remoto é mais novo (edição feita em
      // outro PC), ele prevalece — corrige a falta de sincronização instantânea.
      // Em empate ou registros legados sem updatedAt, mantém o local (sem regressão).
      localArr.forEach((l) => {
        if (l.employeeId) byEmp[l.employeeId] = pickNewerRecord(l, byEmp[l.employeeId]);
      });
      const arr = Object.values(byEmp);
      if (arr.length) merged[ym] = arr;
    });
    return merged;
  }

  function mergeWorkedEmployeeItems(prev = {}, next = {}) {
    const merged = { ...prev, ...next };
    if (prev.compensationDate && !next.compensationDate) merged.compensationDate = prev.compensationDate;
    if (prev.scheduledCoDate && !next.scheduledCoDate) merged.scheduledCoDate = prev.scheduledCoDate;
    if (prev.scaleCoDate && !next.scaleCoDate) merged.scaleCoDate = prev.scaleCoDate;
    if (prev.linkedFromScale || next.linkedFromScale) {
      merged.linkedFromScale = Boolean(prev.linkedFromScale || next.linkedFromScale);
      merged.scaleCoDate = next.scaleCoDate || prev.scaleCoDate || merged.scaleCoDate;
    }
    if (prev.linkedHolidayId && !next.linkedHolidayId) merged.linkedHolidayId = prev.linkedHolidayId;
    if (prev.status === "Compensado" && next.status === "Pendente") merged.status = prev.status;
    // REGRA IMUTÁVEL: cópia de outro PC sem a compensação não rebaixa um
    // vínculo compensado (Vencido/Pendente/vazio nunca vencem "Compensado").
    if (
      normalizeSearchText(prev.status).includes("compens") &&
      !normalizeSearchText(next.status).includes("compens") &&
      !workedLinkCompensationDate(next)
    ) {
      merged.status = prev.status;
    }
    // Rastreio (2026-11-30): vale o carimbo de compensação mais recente, com
    // os 4 campos juntos (nunca mistura autores).
    const compSrc = [prev, next]
      .filter((side) => Number(side.compensationAt) > 0)
      .sort((a, b) => Number(b.compensationAt) - Number(a.compensationAt))[0];
    if (compSrc) {
      merged.compensationAt = compSrc.compensationAt;
      merged.compensationBy = compSrc.compensationBy || "";
      merged.compensationVia = compSrc.compensationVia || "";
      merged.compensationAction = compSrc.compensationAction || "";
      // DATA ÚNICA (2026-11-30): a data de compensação informada por último
      // (carimbo mais novo) vence por inteiro. Antes o merge "preservava" a data
      // do lado que ainda a tinha — um PC com cópia antiga ressuscitava a data
      // apagada/trocada e o mesmo dia ficava compensando 2 feriados (caso
      // Evania 10/09). Sem carimbo nos dois lados, segue a regra antiga.
      const prevAt = Number(prev.compensationAt) || 0;
      const nextAt = Number(next.compensationAt) || 0;
      if (prevAt !== nextAt) {
        const winner = compSrc;
        merged.compensationDate = winner.compensationDate || "";
        merged.scheduledCoDate = winner.scheduledCoDate || "";
        merged.scaleCoDate = winner.scaleCoDate || "";
        merged.linkedFromScale = Boolean(winner.linkedFromScale);
        merged.linkedHolidayId = winner.linkedHolidayId || "";
        if (winner.status) merged.status = winner.status;
      }
    }
    // Restauração pela Lixeira precisa sobreviver ao merge (vence o tombstone).
    const restoredAt = Math.max(Number(prev.restoredAt) || 0, Number(next.restoredAt) || 0);
    if (restoredAt) merged.restoredAt = restoredAt;
    return merged;
  }

  function normalizeCompanyHolidays(companyBlock) {
    if (!companyBlock) return;
    companyBlock.holidays = mergeHolidayLists([], companyBlock.holidays || []);
    // Dedup automático e idempotente a cada carga: mescla feriados duplicados
    // (mesma data + nome) preservando vínculos compensados/agendados e CO.
    mergeDuplicateHolidaysInBlock(companyBlock);
    normalizeWorkedEmployeeRefs(companyBlock);
    reconcileCoCompensationLinks(companyBlock);
  }

  function buildScaleCoHolidayIndex(data, employeeId) {
    const linked = new Map();
    const prefix = `${employeeId}|`;
    Object.entries(data?.manualScale || {}).forEach(([key, entry]) => {
      if (!key.startsWith(prefix)) return;
      const coDate = key.slice(prefix.length);
      const code = typeof entry === "object" ? entry?.code : entry;
      if (code !== "CO") return;
      const linkedHolidayId =
        typeof entry === "object" ? String(entry.linkedHolidayId || "").trim() : "";
      if (linkedHolidayId) linked.set(linkedHolidayId, coDate);
    });
    return linked;
  }

  /** Status exibidos como pendência no Controle de Feriados (abas Pendentes e Vencidos). */
  const FERIADOS_CO_PICKER_STATUSES = new Set(["pendente", "vencido"]);

  function isWorkedHolidayPendingInFeriadosControl(item, holiday, employeeId, data, today, options = {}) {
    const employee = (data?.employees || []).find((entry) => entry.id === employeeId);
    if (employee?.admissionDate && holiday.date < employee.admissionDate) return false;

    syncWorkedEmployeeStatus(item, holiday.date);
    const status = resolveWorkedHolidayStatus(item, holiday.date, today);
    const isEditingThisCo = Boolean(options.isEditingThisCo);
    const coDate = options.coDate || "";

    if (status.key === "compensado" && !isEditingThisCo) return false;
    if (status.key === "agendado" && !isEditingThisCo) return false;

    // Regra crítica: Se não estou editando este CO específico, exclua feriados já marcados
    if (!isEditingThisCo) {
      // Verificar se o feriado já está no índice de COs (mapa de COs já lançados na escala)
      if (options.scaleCoLinks?.has(holiday.id)) return false;

      // Verificar se o feriado já está vinculado a um CO na escala (mesma verificação, mais explícita)
      if (item.linkedFromScale && item.scaleCoDate) return false;
    }

    if (item.linkedFromScale && item.scaleCoDate && item.scaleCoDate !== coDate && !isEditingThisCo) {
      return false;
    }

    if (item.compensationDate && item.compensationDate !== coDate) {
      if (status.key === "agendado" || status.key === "compensado") return isEditingThisCo;
    }

    if (isEditingThisCo) return true;
    return FERIADOS_CO_PICKER_STATUSES.has(status.key);
  }

  function reconcileCoCompensationLinks(companyBlock) {
    if (!companyBlock) return false;
    let changed = false;

    Object.entries(companyBlock.manualScale || {}).forEach(([key, entry]) => {
      const sep = key.indexOf("|");
      if (sep < 0) return;
      const employeeId = key.slice(0, sep);
      const coDate = key.slice(sep + 1);
      if (!employeeId || !coDate) return;

      const code = typeof entry === "object" ? entry?.code : entry;
      if (code !== "CO") return;

      const linkedHolidayId =
        typeof entry === "object" ? String(entry.linkedHolidayId || "").trim() : "";
      if (!linkedHolidayId) return;

      const holiday = (companyBlock.holidays || []).find((item) => item.id === linkedHolidayId);
      if (!holiday) return;

      const item = resolveWorkedEmployeeEntry(companyBlock, employeeId, holiday);
      if (!item) return;

      // REGRA IMUTÁVEL: compensação já tirada em OUTRA data não é sobrescrita.
      const currentDate = workedLinkCompensationDate(item);
      if (currentDate && currentDate !== coDate && isWorkedLinkCompensated(item, holiday.date)) return;

      if (
        item.compensationDate !== coDate ||
        item.scaleCoDate !== coDate ||
        !item.linkedFromScale ||
        item.linkedHolidayId !== linkedHolidayId
      ) {
        item.compensationDate = coDate;
        item.scheduledCoDate = coDate;
        item.scaleCoDate = coDate;
        item.linkedFromScale = true;
        item.linkedHolidayId = linkedHolidayId;
        syncWorkedEmployeeStatus(item, holiday.date);
        changed = true;
      }
    });

    return changed;
  }

  function resolveWorkedEmployeeEntry(data, employeeId, holiday) {
    const canonicalId = String(employeeId || "").trim();
    if (!canonicalId || !holiday) return null;

    const employees = data?.employees || [];
    const employee = employees.find((entry) => entry.id === canonicalId);
    if (!employee) return null;

    const targetNameKey = normalizeSearchText(employee.name);
    let matched = null;

    (holiday.workedEmployees || []).forEach((row) => {
      if (!row || matched) return;

      let rowRef = String(row.employeeId || "").trim();
      if (!rowRef && row.employeeName) rowRef = String(row.employeeName).trim();
      if (!rowRef) return;

      if (rowRef === canonicalId) {
        row.employeeId = canonicalId;
        matched = row;
        return;
      }

      const rowNameKey = normalizeSearchText(rowRef);
      if (rowNameKey === targetNameKey) {
        row.employeeId = canonicalId;
        matched = row;
      }
    });

    return matched && matched.employeeId === canonicalId ? matched : null;
  }

  function normalizeWorkedEmployeeRefs(companyBlock) {
    if (!companyBlock?.holidays) return;
    const employees = companyBlock.employees || [];
    const idByName = new Map();
    employees.forEach((employee) => {
      if (employee?.id && employee?.name) {
        idByName.set(normalizeSearchText(employee.name), employee.id);
      }
    });

    companyBlock.holidays.forEach((holiday) => {
      const byEmployee = new Map();
      (holiday.workedEmployees || []).forEach((item) => {
        if (!item) return;

        let ref = String(item.employeeId || "").trim();
        if (!ref && item.employeeName) ref = String(item.employeeName).trim();
        if (!ref) return;

        let canonicalId = employees.find((employee) => employee.id === ref)?.id;
        if (!canonicalId) canonicalId = idByName.get(normalizeSearchText(ref));
        if (!canonicalId) {
          // Funcionário não encontrado (cadastro ainda não carregado, outra
          // empresa, legado): o vínculo é PRESERVADO como está — rotina
          // automática nunca descarta dado (antes ele sumia em silêncio).
          if (!byEmployee.has(ref)) byEmployee.set(ref, item);
          return;
        }

        item.employeeId = canonicalId;
        const prev = byEmployee.get(canonicalId) || {};
        byEmployee.set(canonicalId, mergeWorkedEmployeeItems(prev, item));
      });
      holiday.workedEmployees = [...byEmployee.values()];
    });
  }

  function isPendingCoCandidate(item, holiday, coDate, today, isEditingThisCo, context = {}) {
    return isWorkedHolidayPendingInFeriadosControl(item, holiday, context.employeeId, context.data, today, {
      coDate,
      isEditingThisCo,
      scaleCoLinks: context.scaleCoLinks
    });
  }

  // Persiste estado já mesclado (merge ocorre apenas em mergeRemoteIntoLocal).
  // O estado vem do Firebase/merge; uma QuotaExceededError aqui NÃO pode gerar
  // erro de sincronização — persistStateToLocal degrada com segurança e nunca lança.
  function setRemoteState(remoteState) {
    if (!remoteState || typeof remoteState !== "object") return;
    state = finalizeIncomingState(remoteState);
    persistStateToLocal(state);
  }

  function getCompanyData(company) {
    const resolved = resolveCompanyKey(company);
    if (!state.companies[resolved]) {
      state.companies[resolved] = createCompanyData(resolved);
    }
    return normalizeCompanyBlock(state.companies[resolved]);
  }

  function buildIncomingCompanyInfo(companyInfo) {
    const incoming = {};
    COMPANY_CRITICAL_FIELDS.forEach((field) => {
      if (field.key === "logoDataUrl") return; // logo tratado em updateCompanyLogo
      if (Object.prototype.hasOwnProperty.call(companyInfo || {}, field.key)) {
        const raw = companyInfo[field.key];
        incoming[field.key] = raw == null ? "" : String(raw).trim();
      }
    });
    return incoming;
  }

  /**
   * Atualiza dados da empresa com PROTEÇÃO:
   * - merge campo a campo (não apaga valor preenchido com vazio);
   * - bloqueia substituir registro válido por vazio sem options.force;
   * - cria backup automático + carimba updatedAt.
   * @returns {boolean} true se salvou.
   */
  function updateCompanyInfo(companyInfo, company, options = {}) {
    const resolved = company || getActiveCompany();
    const data = getCompanyData(resolved);
    if (!data) return false;

    const existing = data.companyInfo || {};
    const incoming = buildIncomingCompanyInfo(companyInfo || {});
    const force = options.force === true;
    const candidate = force ? { ...existing, ...incoming } : mergeCompanyInfoPreserving(existing, incoming);

    if (isMeaningfulCompanyInfo(existing) && !isMeaningfulCompanyInfo(candidate) && !force) {
      emitDataAlert(
        `Alteração ignorada: os dados da empresa "${resolved}" ficariam sem Razão Social e CNPJ. Dados preservados.`
      );
      return false;
    }

    candidate.updatedAt = now();
    candidate.updatedBy = window.AppAuth?.getUser?.()?.email || candidate.updatedBy || "";
    data.companyInfo = normalizeCompanyInfoShape(candidate, resolved);
    backupCompanyInfoInState(state, resolved, data.companyInfo);
    saveState();
    return true;
  }

  function updateCompanyLogo(logoDataUrl, company, options = {}) {
    const resolved = company || getActiveCompany();
    const data = getCompanyData(resolved);
    if (!data) return false;

    const existing = data.companyInfo || {};
    const force = options.force === true;
    const value = logoDataUrl || "";

    if (!value && existing.logoDataUrl && !force) {
      emitDataAlert(`Logo da empresa "${resolved}" preservado (remoção exige confirmação).`);
      return false;
    }

    data.companyInfo = normalizeCompanyInfoShape(
      { ...existing, logoDataUrl: value, updatedAt: now() },
      resolved
    );
    backupCompanyInfoInState(state, resolved, data.companyInfo);
    saveState();
    return true;
  }

  /** Diagnóstico de integridade dos dados da empresa. */
  function diagnoseCompanyData(company) {
    const target = company || getActiveCompany();
    const block = state.companies?.[target];
    const info = block?.companyInfo || {};
    const backup = getCompanyInfoBackup(state, target);
    const meaningful = isMeaningfulCompanyInfo(info);
    const inconsistencies = [];
    if (!resolveCompanyCnpj(info)) inconsistencies.push("CNPJ ausente");
    if (!String(info.legalName || "").trim()) inconsistencies.push("Razão Social ausente");
    if (!meaningful) inconsistencies.push("Registro vazio (sem CNPJ e sem Razão Social)");

    return {
      activeCompany: getActiveCompany(),
      company: target,
      source: meaningful ? "cadastro" : backup ? "backup disponível" : "sem dados",
      updatedAt: info.updatedAt || 0,
      updatedAtLabel: info.updatedAt ? new Date(info.updatedAt).toLocaleString("pt-BR") : "—",
      updatedBy: info.updatedBy || "",
      hasBackup: Boolean(backup),
      backupUpdatedAt: backup?.updatedAt || 0,
      historyCount: (state.companyInfoHistory?.[target] || []).length,
      meaningful,
      cnpj: resolveCompanyCnpj(info),
      inconsistencies
    };
  }

  /** Restauração manual a partir do backup (confirmação na UI). */
  function restoreCompanyInfoFromBackup(company) {
    const target = company || getActiveCompany();
    const backup = getCompanyInfoBackup(state, target);
    if (!backup) return false;
    const data = getCompanyData(target);
    data.companyInfo = normalizeCompanyInfoShape(backup, target);
    saveState();
    return true;
  }

  const MOCK_EMPLOYEE_NAMES = new Set(
    [
      "Ana Paula Silva",
      "Carlos Eduardo Lima",
      "Fernanda Costa",
      "Roberto Alves",
      "Juliana Mendes",
      "Marcos Pereira",
      "Maria Exemplo"
    ].map((name) => normalizeEmployeeName(name))
  );

  const COMPANY_ALIASES = {
    chezpitu: "Chez Pitu",
    "chez pitu": "Chez Pitu",
    "grupo chez pitu": "Chez Pitu",
    hotelchezpitu: "Chez Pitu",
    pengold: "Pengold",
    "pengold joias": "Pengold"
  };

  function normalizeCompanyName(value) {
    const clean = String(value || "").trim();
    if (!clean) return "";
    const key = clean
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR")
      .replace(/\s+/g, "");
    if (COMPANY_ALIASES[key]) return COMPANY_ALIASES[key];
    const match = COMPANIES.find((company) => company.toLocaleLowerCase("pt-BR") === clean.toLocaleLowerCase("pt-BR"));
    return match || "";
  }

  function normalizeEmployeeName(value) {
    return String(value || "").trim().toLocaleLowerCase("pt-BR");
  }

  function compareEmployeeName(a, b) {
    return String(a?.name || "").localeCompare(String(b?.name || ""), "pt-BR", {
      sensitivity: "base",
      numeric: true
    });
  }

  function sortEmployeesByName(employees) {
    if (!Array.isArray(employees)) return [];
    return [...employees].sort(compareEmployeeName);
  }

  function findEmployeeIdInOtherCompany(employeeId, company) {
    const targetId = String(employeeId || "").trim();
    if (!targetId) return null;
    return (
      companyKeysFromState(state)
        .map((co) => {
          if (co === company) return null;
          const match = getCompanyData(co).employees.find((item) => item.id === targetId);
          return match ? { company: co, employee: match } : null;
        })
        .find(Boolean) || null
    );
  }

  function getTotalEmployeeCount() {
    return getCompanies().reduce(
      (total, company) => total + (state.companies[company]?.employees?.length || 0),
      0
    );
  }

  function getEmployeeCounts() {
    const byCompany = getCompanies().map((company) => ({
      company,
      total: state.companies[company]?.employees?.length || 0,
      active: (state.companies[company]?.employees || []).filter((employee) => isEmployeeActive(employee)).length
    }));
    return {
      total: byCompany.reduce((sum, item) => sum + item.total, 0),
      byCompany
    };
  }

  function isMockEmployee(employee) {
    if (!employee) return false;
    if (employee.source === "seed") return true;
    return MOCK_EMPLOYEE_NAMES.has(normalizeEmployeeName(employee.name));
  }

  function purgeMockEmployees() {
    let removed = 0;

    COMPANIES.forEach((company) => {
      const data = getCompanyData(company);
      const mockIds = data.employees.filter((employee) => isMockEmployee(employee)).map((employee) => employee.id);
      mockIds.forEach((id) => {
        removeEmployeeFromCompany(company, id, false);
        removed += 1;
      });
    });

    if (removed) saveState();
    return removed;
  }

  function normalizeCpfDigits(value) {
    return ImportUtils.normalizeCpfDigits(value);
  }

  function formatCpf(value) {
    return ImportUtils.formatCpf(value);
  }

  function formatCtps(value) {
    return ImportUtils.formatCtps(value);
  }

  function findEmployeeByCpf(cpf, company) {
    const digits = normalizeCpfDigits(cpf);
    if (!digits) return null;
    // Nova admissão confirmada pode deixar mais de um cadastro com o mesmo CPF:
    // vale o ativo; entre iguais, o de admissão mais recente.
    return (
      getCompanyData(company)
        .employees.filter((employee) => normalizeCpfDigits(employee.cpf) === digits)
        .sort(
          (a, b) =>
            Number(isEmployeeActive(b)) - Number(isEmployeeActive(a)) ||
            String(b.admissionDate || "").localeCompare(String(a.admissionDate || ""))
        )[0] || null
    );
  }

  /** Cadastros (ativos e inativos, das duas empresas) com o CPF, menos `excludeId`. */
  function findEmployeesByCpf(cpf, excludeId = "") {
    const digits = normalizeCpfDigits(cpf);
    if (!digits) return [];
    return COMPANIES.flatMap((company) =>
      (getCompanyData(company).employees || [])
        .filter((employee) => employee.id !== excludeId && normalizeCpfDigits(employee.cpf) === digits)
        .map((employee) => ({ company, employee }))
    );
  }

  /**
   * CPFs com 2+ cadastros ATIVOS sem nova admissão confirmada, envolvendo a
   * empresa. A sincronização une por id e pode trazer o mesmo CPF cadastrado em
   * outro computador; aqui só se avisa, nada é alterado.
   */
  function findUnconfirmedDuplicateCpfs(company) {
    const groups = new Map();
    COMPANIES.forEach((co) => {
      (getCompanyData(co).employees || []).filter(isEmployeeActive).forEach((employee) => {
        const digits = normalizeCpfDigits(employee.cpf);
        if (!digits) return;
        if (!groups.has(digits)) groups.set(digits, []);
        groups.get(digits).push({ company: co, employee });
      });
    });
    const confirms = (a, b) => (a.employee.newAdmission?.previousIds || []).includes(b.employee.id);
    return [...groups.values()].filter(
      (rows) =>
        rows.some((row) => row.company === company) &&
        rows.some((a, i) => rows.slice(i + 1).some((b) => !confirms(a, b) && !confirms(b, a)))
    );
  }

  function findEmployeeCompanyByCpf(cpf, excludeCompany = "") {
    const digits = normalizeCpfDigits(cpf);
    if (!digits) return null;

    for (const company of COMPANIES) {
      if (company === excludeCompany) continue;
      const employee = findEmployeeByCpf(digits, company);
      if (employee) return { company, employee };
    }

    return null;
  }

  function findEmployeeByName(name, company) {
    const target = normalizeEmployeeName(name);
    if (!target) return null;
    const data = getCompanyData(company);
    return data.employees.find((employee) => normalizeEmployeeName(employee.name) === target) || null;
  }

  function resolveImportCompany(rowCompany, fallbackCompany) {
    const normalized = normalizeCompanyName(rowCompany);
    if (COMPANIES.includes(normalized)) return normalized;
    return fallbackCompany;
  }

  function upsertEmployee(employee, company, options = {}) {
    const resolved = company || getPrimaryPageCompany("funcionarios");
    const data = getCompanyData(resolved);
    const hasFixedDay = Object.prototype.hasOwnProperty.call(employee, "fixedDay");
    const hasFixedDay2 = Object.prototype.hasOwnProperty.call(employee, "fixedDay2");
    const cpfFormatted = formatCpf(employee.cpf || "");
    const cpfDigits = normalizeCpfDigits(cpfFormatted);
    const existing = employee.id ? data.employees.find((item) => item.id === employee.id) || null : null;

    // CPF que já tem cadastro (ativo ou inativo, nas duas empresas): só grava
    // com nova admissão confirmada, sempre em registro NOVO — o antigo nunca é
    // sobrescrito. Editar sem trocar o CPF não pede nada.
    const cpfInformed = cpfDigits && (!existing || normalizeCpfDigits(existing.cpf) !== cpfDigits);
    const sameCpf = cpfInformed ? findEmployeesByCpf(cpfDigits, existing?.id) : [];
    if (sameCpf.length && !options.newAdmission && !options.allowCrossCompany) {
      const { company: cpfCompany, employee: holder } = sameCpf[0];
      throw new Error(
        `CPF já cadastrado em ${cpfCompany}: ${holder.name} (${holder.status || "Ativo"}). Confirme que é uma nova admissão para cadastrar.`
      );
    }
    const newAdmission =
      sameCpf.length && options.newAdmission
        ? {
            confirmedAt: now(),
            confirmedBy: currentUserEmail(),
            previousIds: sameCpf.map((row) => row.employee.id)
          }
        : existing?.newAdmission;

    const source = employee.source || existing?.source || "manual";
    const normalized = {
      id: existing?.id || employee.id || uid("func"),
      name: String(employee.name || "").trim(),
      cpf: cpfFormatted,
      ctps: formatCtps(employee.ctps || ""),
      role: String(employee.role ?? existing?.role ?? "").trim(),
      // Vínculo com a função de Cargos e Salários (salário e CBO vêm dela).
      roleId: String(employee.roleId ?? existing?.roleId ?? "").trim(),
      department: String(employee.department ?? existing?.department ?? "").trim(),
      status: employee.status || existing?.status || "Ativo",
      admissionDate: employee.admissionDate || existing?.admissionDate || todayISO(),
      fixedDay: hasFixedDay ? String(employee.fixedDay || "").trim() : existing?.fixedDay || "",
      vtDaily:
        employee.vtDaily === "" || employee.vtDaily === undefined
          ? ImportUtils.repairVtDailyValue(existing?.vtDaily || 0)
          : ImportUtils.repairVtDailyValue(ImportUtils.parseVtDaily(employee.vtDaily)),
      // Horário com histórico: a troca vale de hoje em diante, nunca para trás.
      ...scheduleShiftChange(existing, employee.defaultShift ?? existing?.defaultShift),
      sundayOffWeeks: String(employee.sundayOffWeeks ?? existing?.sundayOffWeeks ?? "").trim(),
      sundayOffWeeksHistory: normalizeSundayOffHistory(existing),
      doubleSundayOff: String(employee.doubleSundayOff ?? existing?.doubleSundayOff ?? "false"),
      secondFixedDayHistory:
        Object.prototype.hasOwnProperty.call(employee, "secondFixedDay") ||
        Object.prototype.hasOwnProperty.call(employee, "secondExtraSundays")
          ? scheduleSecondFixedDay(
              existing,
              Object.prototype.hasOwnProperty.call(employee, "secondFixedDay") ? employee.secondFixedDay : undefined,
              Object.prototype.hasOwnProperty.call(employee, "secondExtraSundays") ? employee.secondExtraSundays : undefined
            )
          : normalizeSecondFixedDayHistory(existing),
      notes: employee.notes ?? existing?.notes ?? "",
      source,
      // Carimbo de criação (imutável): define a janela de 24h em que o
      // funcionário ainda pode ser excluído. Preserva o valor do registro
      // existente; só é definido no primeiro cadastro. Ver canDeleteEmployee.
      createdAt: existing?.createdAt || employee.createdAt || now(),
      fixedDayHistory: normalizeFixedDayHistory(existing),
      fixedDay2: hasFixedDay2 ? String(employee.fixedDay2 || "").trim() : String(existing?.fixedDay2 || "").trim(),
      fixedDay2History: normalizeFixedDayHistory(fixedDay2View(existing))
    };

    // Nova admissão com CPF já existente: quem confirmou, quando e os cadastros anteriores.
    if (newAdmission) normalized.newAdmission = newAdmission;

    // Posto com cobertura obrigatória (histórico, só para frente).
    const coverageHistory = Object.prototype.hasOwnProperty.call(employee, "coverageCode")
      ? scheduleCoverageChange(existing, employee.coverageCode)
      : normalizeCoverageHistory(existing) || undefined;
    if (coverageHistory) normalized.coverageHistory = coverageHistory;

    const hasSundayWeeks = Object.prototype.hasOwnProperty.call(employee, "sundayOffWeeks");
    const hasDoubleSunday = Object.prototype.hasOwnProperty.call(employee, "doubleSundayOff");
    if (existing && (hasSundayWeeks || hasDoubleSunday)) {
      const sundays = scheduleSundayOffWeeks(
        existing,
        hasSundayWeeks ? employee.sundayOffWeeks : existing.sundayOffWeeks,
        hasDoubleSunday ? employee.doubleSundayOff : undefined
      );
      normalized.sundayOffWeeks = sundays.sundayOffWeeks;
      normalized.sundayOffWeeksHistory = sundays.sundayOffWeeksHistory;
    }

    if (existing && hasFixedDay) {
      const scheduled = scheduleFixedDayChange(existing, normalized.fixedDay);
      normalized.fixedDay = scheduled.fixedDay;
      normalized.fixedDayHistory = scheduled.fixedDayHistory;
    }

    // 2ª folga fixa não pode repetir a folga fixa.
    if (normalized.fixedDay2 && normalized.fixedDay2 === normalized.fixedDay) {
      throw new Error("A 2ª folga fixa não pode ser no mesmo dia da folga fixa.");
    }
    if (existing && hasFixedDay2) {
      const scheduled2 = scheduleFixedDayChange(fixedDay2View(existing), normalized.fixedDay2);
      normalized.fixedDay2 = scheduled2.fixedDay;
      normalized.fixedDay2History = scheduled2.fixedDayHistory;
    }

    const idClash = findEmployeeIdInOtherCompany(normalized.id, resolved);
    if (idClash && (!existing || existing.id !== normalized.id)) {
      throw new Error(`ID interno já utilizado em ${idClash.company}.`);
    }

    // Data de inativação: registra o dia em que o funcionário saiu para que a
    // Escala o exiba apenas até o mês em que deixou a empresa (não em meses
    // posteriores). Preserva a data original enquanto seguir inativo; ao reativar
    // (status Ativo) o campo simplesmente não é recriado — fica limpo.
    if (normalized.status === "Inativo") {
      const stillInactive =
        existing && String(existing.status || "").trim().toLowerCase() === "inativo";
      // Data informada no formulário tem prioridade (o pop-up a exige ao passar
      // de Ativo para Inativo); depois a já registrada; por último, hoje.
      const informed = String(employee.deactivatedAt || "").trim();
      normalized.deactivatedAt =
        informed || (stillInactive && existing.deactivatedAt ? existing.deactivatedAt : todayISO());
    }

    // Carimbo de versão p/ sincronização newer-wins entre PCs (mergeEmployeesById).
    normalized.updatedAt = now();

    const index = data.employees.findIndex((item) => item.id === normalized.id);
    if (index >= 0) {
      data.employees[index] = normalized;
    } else {
      data.employees.push(normalized);
    }
    data.employees = sortEmployeesByName(data.employees);

    // Auditoria: cadastro novo, inativação ou reativação (quando o status muda
    // numa edição). Não registra edições que não mexem no status, salvo o
    // primeiro cadastro. `options.silentAudit` desativa (usado por migrações).
    if (!options.silentAudit) {
      const prevStatus = String(existing?.status || "").trim().toLowerCase();
      const nextStatus = String(normalized.status || "").trim().toLowerCase();
      const auditInfo = { employeeId: normalized.id, employeeName: normalized.name, company: resolved };
      if (!existing) {
        recordAudit(newAdmission ? "nova_admissao" : "cadastro", auditInfo);
      } else if (prevStatus !== nextStatus) {
        recordAudit(nextStatus === "inativo" ? "inativacao" : "reativacao", auditInfo);
      }
    }

    if (options.save !== false) saveState();
    return normalized;
  }

  function removeEmployeeFromCompany(company, id, shouldSave = true) {
    const data = getCompanyData(company);
    const employee = (data.employees || []).find((item) => item.id === id);
    if (employee) {
      const links = [];
      (data.holidays || []).forEach((holiday) => {
        (holiday.workedEmployees || []).forEach((item) => {
          if (item.employeeId === id) links.push({ holidayId: holiday.id, date: holiday.date, name: holiday.name, item });
        });
      });
      archiveDeletion("funcionario", company, employee.name || id, {
        employee,
        vacations: (data.vacations || []).filter((vacation) => vacation.employeeId === id),
        absences: (data.absences || []).filter((absence) => absence.employeeId === id),
        manualScale: Object.keys(data.manualScale || {})
          .filter((key) => key.startsWith(`${id}|`))
          .map((key) => ({ key, value: data.manualScale[key] })),
        links
      });
    }
    const deletedAt = now();
    // Tombstones: o funcionário e, em cascata, suas férias e ausências — para que
    // o merge com outro PC não ressuscite o funcionário nem registros órfãos.
    recordTombstone("employees", company, id, deletedAt);
    (data.vacations || []).forEach((vacation) => {
      if (vacation.employeeId === id && vacation.id) recordTombstone("vacations", company, vacation.id, deletedAt);
    });
    (data.absences || []).forEach((absence) => {
      if (absence.employeeId === id && absence.id) recordTombstone("absences", company, absence.id, deletedAt);
    });
    data.employees = data.employees.filter((employee) => employee.id !== id);
    data.vacations = data.vacations.filter((vacation) => vacation.employeeId !== id);
    data.absences = (data.absences || []).filter((absence) => absence.employeeId !== id);
    Object.keys(data.manualScale).forEach((key) => {
      if (key.startsWith(`${id}|`)) delete data.manualScale[key];
    });
    data.holidays.forEach((holiday) => {
      holiday.workedEmployees = holiday.workedEmployees.filter((item) => item.employeeId !== id);
    });
    if (shouldSave) saveState();
  }

  function removeEmployee(id, company) {
    const resolved = company || getPrimaryPageCompany("funcionarios");
    const data = getCompanyData(resolved);
    const employee = (data.employees || []).find((item) => item.id === id);
    // Regra: exclusão permitida somente dentro de 24h após o cadastro. Depois
    // disso NUNCA é permitido excluir — apenas inativar. Bloqueio também na
    // camada de dados para que nenhum caminho (UI, import, etc.) contorne.
    if (!canDeleteEmployee(employee)) {
      throw new Error(
        "Exclusão não permitida: o funcionário só pode ser excluído em até 24h após o cadastro. Utilize a opção Inativar."
      );
    }
    // REGRA IMUTÁVEL: funcionário com feriado já compensado não é excluído
    // (a exclusão levaria junto os vínculos compensados) — só inativar.
    if ((data.holidays || []).some((holiday) =>
      (holiday.workedEmployees || []).some((item) => item.employeeId === id && isWorkedLinkCompensated(item, holiday.date))
    )) {
      throw new Error(`Exclusão não permitida: ${COMPENSATED_LINK_LOCKED_MESSAGE} Utilize a opção Inativar.`);
    }
    // Registra a auditoria ANTES de remover (precisamos do nome do funcionário).
    recordAudit("exclusao", { employeeId: id, employeeName: employee.name, company: resolved });
    removeEmployeeFromCompany(resolved, id, true);
  }

  // Altera apenas o status (Ativo/Inativo) preservando todos os demais campos —
  // usado pelo botão "Inativar/Reativar" da lista. Registra auditoria e ajusta
  // deactivatedAt com a mesma regra do upsertEmployee. Retorna o funcionário.
  function setEmployeeStatus(id, status, company, options = {}) {
    const resolved = company || getPrimaryPageCompany("funcionarios");
    const data = getCompanyData(resolved);
    const employee = (data.employees || []).find((item) => item.id === id);
    if (!employee) throw new Error("Funcionário não encontrado.");

    const nextStatus = String(status).trim().toLowerCase() === "inativo" ? "Inativo" : "Ativo";
    if (String(employee.status || "").trim() === nextStatus) return employee;

    employee.status = nextStatus;
    if (nextStatus === "Inativo") {
      // Data de desligamento informada pelo usuário quando existir (a UI a
      // exige). Sem ela, mantém o comportamento anterior: data já registrada
      // ou hoje — importações e chamadas antigas continuam funcionando.
      const informed = String(options.terminationDate || "").trim();
      employee.deactivatedAt = informed || employee.deactivatedAt || todayISO();
    } else {
      delete employee.deactivatedAt;
    }
    employee.updatedAt = now();

    recordAudit(nextStatus === "Inativo" ? "inativacao" : "reativacao", {
      employeeId: id,
      employeeName: employee.name,
      company: resolved
    });
    saveState();
    return employee;
  }

  function monthsTouchedByRange(startDate, endDate) {
    const months = new Set();
    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);
    const cursor = new Date(start);
    while (cursor <= end) {
      months.add(monthKey(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    return [...months];
  }

  function addVacation(vacation, company) {
    const data = getCompanyData(resolveCompanyForEmployeeWrite(vacation.employeeId, company, "ferias"));
    const employeeName = getEmployeeName(vacation.employeeId, data);
    const target = upsertVacationRange(
      data,
      vacation.employeeId,
      vacation.startDate,
      vacation.endDate,
      String(vacation.note || "").trim() || employeeName
    );
    // Carimbo de versão p/ sincronização newer-wins (só na escrita do usuário).
    if (target) target.updatedAt = now();
    runScaleIntegrations(monthsTouchedByRange(vacation.startDate, vacation.endDate));
    saveState();
  }

  function removeVacation(id, company) {
    const resolvedCompany = company || getPrimaryPageCompany("ferias");
    const data = getCompanyData(resolvedCompany);
    const vacation = data.vacations.find((item) => item.id === id);
    if (vacation) {
      archiveDeletion(
        "ferias",
        resolvedCompany,
        `${getEmployeeName(vacation.employeeId, data)} — ${vacation.startDate} a ${vacation.endDate}`,
        { record: vacation }
      );
      recordTombstone("vacations", resolvedCompany, id);
    }
    data.vacations = data.vacations.filter((item) => item.id !== id);
    if (vacation) runScaleIntegrations(monthsTouchedByRange(vacation.startDate, vacation.endDate));
    saveState();
  }

  function updateVacation(id, vacation, company) {
    const data = getCompanyData(resolveCompanyForEmployeeWrite(vacation.employeeId, company, "ferias"));
    const existing = data.vacations.find((item) => item.id === id);
    if (!existing) return false;

    const oldStart = existing.startDate;
    const oldEnd = existing.endDate;
    const employeeName = getEmployeeName(vacation.employeeId, data);

    existing.employeeId = vacation.employeeId;
    existing.startDate = vacation.startDate;
    existing.endDate = vacation.endDate;
    existing.note = String(vacation.note || "").trim() || employeeName;
    existing.updatedAt = now();

    clearManualScaleCodeInRange(data, existing.employeeId, existing.startDate, existing.endDate, "FÉRIAS");

    const months = new Set([
      ...monthsTouchedByRange(oldStart, oldEnd),
      ...monthsTouchedByRange(vacation.startDate, vacation.endDate)
    ]);
    runScaleIntegrations([...months]);
    saveState();
    return true;
  }

  function addAbsence(absence, company) {
    const resolved = resolveCompanyForEmployeeWrite(absence.employeeId, company, "ferias");
    const data = getCompanyData(resolved);
    if (!data.absences) data.absences = [];
    data.absences.push({
      id: uid("ausencia"),
      employeeId: absence.employeeId,
      type: absence.type || "Atestado médico",
      startDate: absence.startDate,
      endDate: absence.endDate,
      cid: absence.cid || "",
      note: absence.note || "",
      updatedAt: now()
    });
    runScaleIntegrations(monthsTouchedByRange(absence.startDate, absence.endDate));
    saveState();
  }

  function removeAbsence(id, company) {
    const resolvedCompany = company || getPrimaryPageCompany("ferias");
    const data = getCompanyData(resolvedCompany);
    const absence = (data.absences || []).find((item) => item.id === id);
    if (absence) {
      archiveDeletion(
        "ausencia",
        resolvedCompany,
        `${getEmployeeName(absence.employeeId, data)} — ${absence.type || "Ausência"} ${absence.startDate} a ${absence.endDate}`,
        { record: absence }
      );
      recordTombstone("absences", resolvedCompany, id);
    }
    data.absences = (data.absences || []).filter((item) => item.id !== id);
    if (absence) runScaleIntegrations(monthsTouchedByRange(absence.startDate, absence.endDate));
    saveState();
  }

  /**
   * Validação automática de Padroeira de Búzios (Fase 3A).
   * Falha com erro se encontrar data incorreta (21/05 em vez de 26/07).
   */
  function validatePadroeiraBuziosIntegrity() {
    const errors = [];

    COMPANIES.forEach((company) => {
      const data = getCompanyData(company);
      (data.holidays || []).forEach((holiday) => {
        if (!holiday.date) return;

        const isBuzios = String(holiday.name || "").includes("Padroeira");
        const isWrongDate = holiday.date.endsWith("-05-21");

        if (isBuzios && isWrongDate) {
          errors.push({
            company,
            holidayId: holiday.id,
            message: `Padroeira de Búzios em ${holiday.date} (deveria ser 26/07)`
          });
        }
      });
    });

    if (errors.length > 0) {
      console.error("[Validação] FALHA: Padroeira de Búzios com data incorreta", errors);
      return { valid: false, errors };
    }

    return { valid: true, errors: [] };
  }

  /**
   * Corrigir automaticamente Padroeira de Búzios (Fase 3A).
   * Muda de 21/05 para 26/07 se encontrado.
   */
  function correctPadroeiraBuziosAutomatically() {
    let corrected = 0;

    COMPANIES.forEach((company) => {
      const data = getCompanyData(company);
      (data.holidays || []).forEach((holiday) => {
        if (!holiday.date) return;

        const isBuzios = String(holiday.name || "").includes("Padroeira");
        const isWrongDate = holiday.date.endsWith("-05-21");

        if (isBuzios && isWrongDate) {
          const year = holiday.date.slice(0, 4);
          holiday.date = `${year}-07-26`;
          corrected += 1;
          console.warn(
            `[Validação] Padroeira de Búzios corrigida para ${holiday.date} (empresa: ${company})`
          );
        }
      });
    });

    if (corrected > 0) {
      saveState();
    }

    return corrected;
  }

  function updateAbsence(id, absence, company) {
    const data = getCompanyData(resolveCompanyForEmployeeWrite(absence.employeeId, company, "ferias"));
    const existing = (data.absences || []).find((item) => item.id === id);
    if (!existing) return false;

    const oldStart = existing.startDate;
    const oldEnd = existing.endDate;

    existing.employeeId = absence.employeeId;
    existing.type = absence.type || existing.type;
    existing.startDate = absence.startDate;
    existing.endDate = absence.endDate;
    existing.cid = absence.cid || "";
    existing.note = absence.note || "";
    existing.updatedAt = now();

    const months = new Set([
      ...monthsTouchedByRange(oldStart, oldEnd),
      ...monthsTouchedByRange(absence.startDate, absence.endDate)
    ]);
    runScaleIntegrations([...months]);
    saveState();
    return true;
  }

  function addHoliday(holiday, options = {}) {
    const company = options.company || getPrimaryPageCompany("feriados");
    const data = getCompanyData(company);
    let name = String(holiday.name || "").trim();
    let date = String(holiday.date || "").trim();
    if (isPadroeiraBuziosName(name)) date = correctPadroeiraBuziosDate(date);
    // Recriação explícita pelo usuário: remove um eventual tombstone anterior
    // deste feriado (data+nome) nesta empresa, para que a recriação permaneça.
    clearHolidayTombstone(company, date, name);
    data.holidays.push({
      id: uid("feriado"),
      name,
      date,
      workedEmployees: holiday.workedEmployees || [],
      updatedAt: now()
    });
    saveState();
  }

  function resolveCalendarTargetCompanies(companies) {
    const list = Array.isArray(companies) ? companies : [];
    if (!list.length || list.includes("ambas")) return [...COMPANIES];
    return list.filter((company) => COMPANIES.includes(company));
  }

  function findCompanyHolidayByNameDate(data, name, date) {
    const normalizedName = normalizeSearchText(name);
    return (data.holidays || []).find(
      (holiday) => holiday.date === date && normalizeSearchText(holiday.name) === normalizedName
    );
  }

  function syncCompanyHolidaysFromCalendarEntry(entry, options = {}) {
    const name = String(entry?.name || "").trim();
    let date = String(entry?.date || "").trim();
    if (!name || !date) return false;
    if (isPadroeiraBuziosName(name)) date = correctPadroeiraBuziosDate(date);

    const shouldSave = options.save !== false;
    let changed = false;

    resolveCalendarTargetCompanies(entry.companies).forEach((company) => {
      const data = getCompanyData(company);
      if (!data.holidays) data.holidays = [];
      if (findCompanyHolidayByNameDate(data, name, date)) return;
      // Não recriar automaticamente um feriado excluído definitivamente pelo usuário.
      if (isHolidayTombstoned(company, date, name)) return;

      data.holidays.push({
        id: uid("feriado"),
        name,
        date,
        workedEmployees: []
      });
      changed = true;
    });

    if (changed && shouldSave) saveState();
    return changed;
  }

  function syncAllCalendarHolidaysToCompanies(options = {}) {
    let changed = false;
    (state.calendarHolidays || []).forEach((calendarHoliday) => {
      if (
        syncCompanyHolidaysFromCalendarEntry(
          {
            name: calendarHoliday.name,
            date: calendarHoliday.date,
            companies: calendarHoliday.companies || ["ambas"]
          },
          { save: false }
        )
      ) {
        changed = true;
      }
    });
    if (changed && options.save !== false) saveState();
    return changed;
  }

  /**
   * Estende um feriado já cadastrado (identidade data + nome) a outras empresas.
   * Operação SOMENTE ADITIVA (2026-11-17): acrescenta as empresas na entrada do
   * calendário e cria o feriado — sem vínculos — no bloco de cada empresa alvo
   * que ainda não o tem. Nunca altera nome/data/tipo, nunca toca em vínculos
   * (workedEmployees) de nenhuma empresa e nunca remove nada.
   *
   * Feriado com tombstone na empresa alvo (excluído lá antes da regra fixa) NÃO
   * é recriado, salvo `options.overrideTombstone === true` (ação explícita).
   * Retorna { ok, error, name, date, added: [empresas], skipped: [{company, reason}] }.
   */
  function extendHolidayToCompanies(date, name, companies, options = {}) {
    const targetDate = String(date || "").trim();
    const targetName = String(name || "").trim();
    if (!targetDate || !targetName) return { ok: false, error: "Feriado não informado.", added: [], skipped: [] };

    const key = holidayTombstoneKey(targetDate, targetName);
    const known = getCompanies();
    const targets = (Array.isArray(companies) ? companies : [])
      .flatMap((company) => (company === "ambas" ? known : [company]))
      .filter((company, index, list) => known.includes(company) && list.indexOf(company) === index);
    if (!targets.length) return { ok: false, error: "Nenhuma empresa válida informada.", added: [], skipped: [] };

    const sameIdentity = (holiday) => holiday?.date && holiday?.name && !holiday.isDeleted &&
      holidayTombstoneKey(holiday.date, holiday.name) === key;
    const companyHas = (company) => (getCompanyData(company).holidays || []).some(sameIdentity);

    if (!Array.isArray(state.calendarHolidays)) state.calendarHolidays = [];
    const calendarEntries = state.calendarHolidays.filter(sameIdentity);
    const holderCompanies = known.filter(companyHas);
    if (!calendarEntries.length && !holderCompanies.length) {
      return { ok: false, error: "Feriado não encontrado no cadastro.", added: [], skipped: [] };
    }

    const added = [];
    const skipped = [];
    let changed = false;
    const overridden = new Set();

    targets.forEach((company) => {
      if (companyHas(company)) {
        skipped.push({ company, reason: "já cadastrado" });
        return;
      }
      if (isHolidayTombstoned(company, targetDate, targetName)) {
        if (options.overrideTombstone !== true) {
          skipped.push({ company, reason: "excluído anteriormente nesta empresa (tombstone)" });
          return;
        }
        clearHolidayTombstone(company, targetDate, targetName);
        overridden.add(company);
      }
      const data = getCompanyData(company);
      if (!data.holidays) data.holidays = [];
      const record = { id: uid("feriado"), name: targetName, date: targetDate, workedEmployees: [], updatedAt: now() };
      // Recriação sobre tombstone: restoredAt faz a recriação vencer o tombstone
      // que outro PC ainda tenha (o merge de tombstones é por união/max).
      if (overridden.has(company)) record.restoredAt = now();
      data.holidays.push(record);
      added.push(company);
      changed = true;
    });

    // Calendário: o merge entre PCs une as empresas, então acrescentar é seguro.
    const coveredByCalendar = (company) =>
      calendarEntries.some((holiday) => calendarHolidayTargetsCompany(holiday, company));
    // Empresa recusada pela trava de tombstone não entra no calendário.
    const blocked = new Set(skipped.filter((item) => item.reason !== "já cadastrado").map((item) => item.company));
    const missingInCalendar = targets.filter((company) => !blocked.has(company) && !coveredByCalendar(company));
    if (missingInCalendar.length && !isHolidayTombstoned(HOLIDAY_TOMBSTONE_CALENDAR_SCOPE, targetDate, targetName)) {
      if (calendarEntries.length) {
        const entry = calendarEntries[0];
        entry.companies = [...new Set([...(entry.companies || []), ...missingInCalendar])];
        entry.updatedAt = now();
      } else {
        state.calendarHolidays.push({
          id: `cal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
          date: targetDate,
          name: targetName,
          type: options.type || "nacional",
          // Só as empresas alvo: a empresa que já tinha o feriado (sem entrada de
          // calendário) mantém exatamente o comportamento de antes.
          companies: [...missingInCalendar],
          updatedAt: now()
        });
      }
      changed = true;
    }

    if (changed && options.save !== false) saveState();
    return { ok: true, name: targetName, date: targetDate, added, skipped, changed };
  }

  // REGRA FIXA (2026-10-30): feriado cadastrado NUNCA é excluído pelo usuário —
  // nem marcado como excluído (soft delete). Só o vínculo de um funcionário
  // sai (removeWorkedEmployeeFromHoliday). As funções de exclusão continuam
  // exportadas para compatibilidade, mas recusam sempre sem tocar em nada.
  // Exclusões antigas (tombstones já gravados) continuam valendo.
  const HOLIDAY_DELETE_BLOCKED =
    "Feriado cadastrado não pode ser excluído. Para tirar um funcionário, use \"Excluir vínculo\".";

  function holidayDeleteBlocked(extra = {}) {
    return { ok: false, blocked: true, error: HOLIDAY_DELETE_BLOCKED, removed: 0, removedLinks: 0, ...extra };
  }

  /** Bloqueado (REGRA FIXA). Antes: soft delete. Retorna false. */
  function removeHoliday() {
    return false;
  }

  /**
   * Restaurar feriado que foi marcado como deletado.
   */
  function restoreHoliday(id, options = {}) {
    const company = options.company || getPrimaryPageCompany("feriados");
    const data = getCompanyData(company);
    const holiday = (data.holidays || []).find((h) => h.id === id);
    if (!holiday) return false;

    delete holiday.deletedAt;
    holiday.isDeleted = false;
    // Restauração também precisa vencer o merge: carimba versão mais recente.
    holiday.updatedAt = now();

    saveState();
    return true;
  }

  /**
   * Listar feriados não deletados (filtro padrão na UI).
   */
  function getActiveHolidays(company) {
    const data = getCompanyData(company);
    return (data.holidays || []).filter((h) => !h.isDeleted);
  }

  /** Bloqueado (REGRA FIXA): feriado cadastrado não se exclui. */
  function removeCompanyHolidayPermanently() {
    return holidayDeleteBlocked();
  }

  /** Bloqueado (REGRA FIXA): feriado cadastrado não se exclui. */
  function removeCalendarHolidayPermanently() {
    return holidayDeleteBlocked();
  }

  // ─────────────────────────────────────────────────────────────────────────
  // FERIADOS CADASTRADOS — VISÃO UNIFICADA
  // Um feriado pode existir em duas fontes: o calendário global
  // (state.calendarHolidays) e o bloco da empresa (companies[x].holidays).
  // A UI mostrava apenas o calendário, então feriados que só existiam no bloco
  // da empresa (ou cujo registro de calendário se perdeu em uma sincronização
  // antiga) ficavam invisíveis. As funções abaixo tratam as duas fontes como
  // uma coisa só, usando a mesma chave de identidade dos tombstones
  // (data + nome normalizado), sem nenhum recorte de ano.
  // ─────────────────────────────────────────────────────────────────────────

  /** Um feriado de calendário vale para a empresa? (vazio/"ambas" = todas.) */
  function calendarHolidayTargetsCompany(holiday, company) {
    const companies = holiday?.companies || [];
    if (!companies.length || companies.includes("ambas")) return true;
    return companies.includes(company);
  }

  /**
   * Lista TODOS os feriados cadastrados de uma empresa (calendário + bloco da
   * empresa), de qualquer ano, sem duplicar. Cada item traz as duas origens e
   * a contagem de vínculos, para a UI editar/excluir a identidade inteira.
   */
  function listRegisteredHolidays(company, options = {}) {
    const target = company || getPrimaryPageCompany("feriados");
    const includeDeleted = options.includeDeleted === true;
    const byKey = new Map();

    function ensure(date, name) {
      const key = holidayTombstoneKey(date, name);
      let entry = byKey.get(key);
      if (!entry) {
        entry = {
          key,
          date: String(date || "").trim(),
          name: String(name || "").trim(),
          year: String(date || "").slice(0, 4),
          type: "",
          calendarIds: [],
          companyHolidayIds: [],
          workedCount: 0,
          inCalendar: false,
          inCompany: false
        };
        byKey.set(key, entry);
      }
      return entry;
    }

    (state.calendarHolidays || []).forEach((holiday) => {
      if (!holiday?.date || !holiday?.name) return;
      if (!includeDeleted && holiday.isDeleted) return;
      if (!calendarHolidayTargetsCompany(holiday, target)) return;
      const entry = ensure(holiday.date, holiday.name);
      entry.inCalendar = true;
      entry.calendarIds.push(holiday.id);
      if (!entry.type) entry.type = holiday.type || "";
    });

    (getCompanyData(target).holidays || []).forEach((holiday) => {
      if (!holiday?.date || !holiday?.name) return;
      if (!includeDeleted && holiday.isDeleted) return;
      const entry = ensure(holiday.date, holiday.name);
      entry.inCompany = true;
      entry.companyHolidayIds.push(holiday.id);
      entry.workedCount += (holiday.workedEmployees || []).length;
    });

    return [...byKey.values()]
      .map((entry) => ({ ...entry, type: entry.type || "nacional" }))
      .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name, "pt-BR"));
  }

  /**
   * Empresas efetivamente atendidas por uma entrada de calendário.
   * Lista vazia ou "ambas" (legado/seed) significam TODAS as empresas.
   */
  function expandCalendarHolidayCompanies(companies) {
    const listed = (Array.isArray(companies) ? companies : []).filter(Boolean);
    if (!listed.length || listed.includes("ambas")) return getCompanies();
    return listed.filter((company) => company !== "ambas");
  }

  /**
   * Empresas alvo de uma edição/exclusão de feriado. Padrão: SOMENTE a empresa
   * da aba ativa — os dados da outra empresa nunca são tocados por tabela.
   */
  function resolveHolidayScopeCompanies(companies) {
    const listed = (Array.isArray(companies) ? companies : []).filter(Boolean);
    if (!listed.length) return [getActiveCompany()];
    if (listed.includes("ambas")) return getCompanies();
    return listed.filter((company) => getCompanies().includes(company));
  }

  /** Quantos vínculos (funcionários) este feriado tem, por empresa. */
  function countHolidayLinksAllCompanies(date, name) {
    const key = holidayTombstoneKey(date, name);
    const byCompany = {};
    let total = 0;
    getCompanies().forEach((company) => {
      const count = (getCompanyData(company).holidays || [])
        .filter((holiday) => holidayTombstoneKey(holiday?.date, holiday?.name) === key)
        .reduce((sum, holiday) => sum + (holiday.workedEmployees || []).length, 0);
      if (count) {
        byCompany[company] = count;
        total += count;
      }
    });
    return { total, byCompany };
  }

  /** Bloqueado (REGRA FIXA): feriado cadastrado não se exclui — nem pelo calendário. */
  function removeHolidayEverywhere(date, name) {
    return holidayDeleteBlocked({ name: String(name || "").trim(), date: String(date || "").trim() });
  }

  /**
   * Edição de um feriado nas duas fontes (calendário + bloco da empresa) pela
   * identidade atual (data + nome), preservando os vínculos existentes e
   * reajustando o status pela nova data.
   *
   * Escopo por empresa igual ao da exclusão: por padrão só a empresa da aba
   * ativa. Se a entrada do calendário também atende outra empresa, ela é
   * DIVIDIDA — a original continua com a data/nome antigos para as demais e uma
   * nova entrada recebe os dados editados para o escopo.
   * Retorna { ok, error, name, date, changed }.
   */
  function updateHolidayEverywhere(date, name, patch = {}, options = {}) {
    const oldDate = String(date || "").trim();
    const oldName = String(name || "").trim();
    if (!oldDate || !oldName) return { ok: false, error: "Feriado não encontrado." };

    const nextName = patch.name !== undefined ? String(patch.name || "").trim() : oldName;
    let nextDate = patch.date !== undefined ? String(patch.date || "").trim() : oldDate;
    if (!nextName || !nextDate) return { ok: false, error: "Informe o nome e a data do feriado." };
    if (isPadroeiraBuziosName(nextName)) nextDate = correctPadroeiraBuziosDate(nextDate);

    const scope = resolveHolidayScopeCompanies(options.companies);
    if (!scope.length) return { ok: false, error: "Empresa não identificada." };

    const nextType = patch.type !== undefined ? String(patch.type || "").trim() : "";
    const oldKey = holidayTombstoneKey(oldDate, oldName);
    const nextKey = holidayTombstoneKey(nextDate, nextName);

    // Edição explícita do usuário: a nova identidade não pode ficar bloqueada
    // por um tombstone antigo (senão o feriado editado sumiria na próxima carga).
    if (nextKey !== oldKey) clearHolidayTombstones(nextName, nextDate);

    let changed = false;

    // ── Calendário ────────────────────────────────────────────────────────
    const nextCalendar = [];
    (state.calendarHolidays || []).forEach((holiday) => {
      if (holidayTombstoneKey(holiday?.date, holiday?.name) !== oldKey) {
        nextCalendar.push(holiday);
        return;
      }
      const covered = expandCalendarHolidayCompanies(holiday.companies);
      const moved = covered.filter((company) => scope.includes(company));
      if (!moved.length) {
        nextCalendar.push(holiday);
        return;
      }
      const remaining = covered.filter((company) => !scope.includes(company));
      if (remaining.length) {
        // Entrada compartilhada: preserva o feriado das demais empresas.
        nextCalendar.push({ ...holiday, companies: remaining });
        nextCalendar.push({
          ...holiday,
          id: uid("cal"),
          date: nextDate,
          name: nextName,
          type: nextType || holiday.type || "nacional",
          companies: moved
        });
        changed = true;
        return;
      }
      if (holiday.name !== nextName || holiday.date !== nextDate) changed = true;
      holiday.name = nextName;
      holiday.date = nextDate;
      if (nextType && holiday.type !== nextType) {
        holiday.type = nextType;
        changed = true;
      }
      nextCalendar.push(holiday);
    });
    state.calendarHolidays = nextCalendar;

    // ── Tipo: feriado que só existe no bloco da empresa (sem calendário) ──
    // O tipo mora no calendário. Sem entrada de calendário a edição do tipo
    // se perdia; cria a entrada (só para as empresas do escopo que têm o
    // feriado). Não muda o auto-vínculo: ele já lê o bloco da empresa.
    if (nextType) {
      const calendarCovers = (company) =>
        state.calendarHolidays.some(
          (holiday) =>
            holidayTombstoneKey(holiday?.date, holiday?.name) === nextKey &&
            calendarHolidayTargetsCompany(holiday, company)
        );
      const missingType = scope.filter(
        (company) =>
          !calendarCovers(company) &&
          (getCompanyData(company).holidays || []).some(
            (holiday) => holidayTombstoneKey(holiday?.date, holiday?.name) === oldKey
          )
      );
      if (missingType.length && !isHolidayTombstoned(HOLIDAY_TOMBSTONE_CALENDAR_SCOPE, nextDate, nextName)) {
        state.calendarHolidays.push({
          id: uid("cal"),
          date: nextDate,
          name: nextName,
          type: nextType,
          companies: missingType,
          updatedAt: now()
        });
        changed = true;
      }
    }

    // ── Vínculos excluídos acompanham o feriado renomeado/redatado ────────
    // (2026-11-17) O tombstone de vínculo usa data|nome|funcionário. Sem
    // copiá-lo, renomear o feriado liberava o auto-vínculo a recriar vínculos
    // que o usuário excluiu (aconteceu com "01 de Mario"/"Ninados" 2027).
    // Somente aditivo: as marcas antigas são mantidas.
    if (nextKey !== oldKey) {
      scope.forEach((company) => {
        if (carryWorkedLinkTombstones(company, oldDate, oldName, nextDate, nextName)) changed = true;
      });
    }

    // ── Feriados das empresas do escopo ───────────────────────────────────
    scope.forEach((company) => {
      const data = getCompanyData(company);
      const targets = (data.holidays || []).filter(
        (holiday) => holidayTombstoneKey(holiday?.date, holiday?.name) === oldKey
      );
      targets.forEach((holiday) => {
        // Só age se o feriado ainda existir (um duplicado pode ter sido
        // consolidado pelo updateHoliday na iteração anterior).
        if (!(data.holidays || []).some((item) => item.id === holiday.id)) return;
        if (updateHoliday(holiday.id, { name: nextName, date: nextDate }, { company, save: false })) {
          changed = true;
        }
      });
    });

    if (changed) {
      dedupeCalendarHolidays(state);
      if (options.recompute !== false) {
        runScaleIntegrations([oldDate.slice(0, 7), nextDate.slice(0, 7)].filter(Boolean));
      }
      saveState();
    }
    return { ok: true, name: nextName, date: nextDate, changed };
  }

  /**
   * FASE 3A — Deduplicação de feriados
   *
   * Chave de unicidade (por empresa/bloco): data + nome normalizado.
   *
   * Pontuação de um vínculo (workedEmployee) — quanto maior, mais completo:
   *   Compensado(4) > Agendado(3) > Vencido(1) > Pendente(0), reforçado por
   *   data de compensação, vínculo da escala e CO da escala. Garante que um
   *   vínculo compensado/agendado nunca seja substituído por um pendente.
   */
  function scoreWorkedHolidayItem(item, holidayDate) {
    if (!item) return -1;
    const status = resolveWorkedHolidayStatus(item, holidayDate);
    const statusRank =
      status.key === "compensado" ? 4 : status.key === "agendado" ? 3 : status.key === "vencido" ? 1 : 0;
    return (
      statusRank * 100 +
      (item.compensationDate ? 20 : 0) +
      (item.linkedFromScale ? 10 : 0) +
      (item.scaleCoDate ? 5 : 0) +
      (item.status ? 1 : 0)
    );
  }

  // Registro canônico = o mais completo: maior pontuação de vínculo e mais funcionários.
  function scoreHolidayRecord(holiday) {
    const worked = holiday.workedEmployees || [];
    let best = 0;
    worked.forEach((item) => {
      best = Math.max(best, scoreWorkedHolidayItem(item, holiday.date));
    });
    return best * 1000 + worked.length;
  }

  /**
   * Mescla, dentro de um bloco de empresa, feriados duplicados (mesma data + nome).
   * - Escolhe o registro mais completo como canônico (prioridade req. 4).
   * - Consolida todos os workedEmployees únicos por employeeId, preferindo o mais
   *   completo (compensado/agendado nunca vira pendente — req. 5/6).
   * - Aplica soft delete nos duplicados (idempotente — só agrupa registros ativos).
   * - Religa vínculos CO (manualScale.linkedHolidayId e item.linkedHolidayId) do id
   *   removido para o id canônico, preservando o vínculo CO existente (req. 2).
   * Idempotente: rodar várias vezes não recria nem perde duplicados.
   */
  function mergeDuplicateHolidaysInBlock(data) {
    if (!data || !Array.isArray(data.holidays) || data.holidays.length < 2) {
      return { merged: 0, details: [] };
    }

    const byKey = new Map();
    (data.holidays || []).forEach((holiday) => {
      if (!holiday || holiday.isDeleted) return; // só agrupa registros ativos (idempotência)
      if (!holiday.date || !holiday.name) return;
      const key = `${holiday.date}|${normalizeSearchText(holiday.name)}`;
      if (!byKey.has(key)) byKey.set(key, []);
      byKey.get(key).push(holiday);
    });

    const details = [];
    const remap = new Map(); // id removido -> id canônico (para religar vínculos CO)
    let merged = 0;

    byKey.forEach((group) => {
      if (group.length < 2) return;

      const primary = group.slice().sort((a, b) => scoreHolidayRecord(b) - scoreHolidayRecord(a))[0];

      // Consolidar workedEmployees únicos por employeeId, preferindo o mais completo
      const workedMap = new Map();
      group.forEach((holiday) => {
        (holiday.workedEmployees || []).forEach((item) => {
          if (!item || !item.employeeId) return;
          const existing = workedMap.get(item.employeeId);
          if (!existing) {
            workedMap.set(item.employeeId, item);
            return;
          }
          const keepNew =
            scoreWorkedHolidayItem(item, holiday.date) > scoreWorkedHolidayItem(existing, primary.date);
          workedMap.set(item.employeeId, keepNew ? item : existing);
        });
      });

      primary.workedEmployees = Array.from(workedMap.values());
      primary.isDeleted = false;
      delete primary.deletedAt;

      group.forEach((holiday) => {
        if (holiday === primary) return;
        holiday.isDeleted = true;
        holiday.deletedAt = todayISO();
        if (holiday.id && holiday.id !== primary.id) remap.set(holiday.id, primary.id);
        details.push({
          action: "merged",
          kept: primary.id,
          deleted: holiday.id,
          date: holiday.date,
          name: holiday.name,
          keptCount: primary.workedEmployees.length
        });
        merged += 1;
      });
    });

    // Religar vínculos CO que apontavam para o registro removido (preserva o vínculo)
    if (remap.size) {
      Object.values(data.manualScale || {}).forEach((entry) => {
        if (entry && typeof entry === "object" && remap.has(entry.linkedHolidayId)) {
          entry.linkedHolidayId = remap.get(entry.linkedHolidayId);
        }
      });
      (data.holidays || []).forEach((holiday) => {
        (holiday.workedEmployees || []).forEach((item) => {
          if (item && remap.has(item.linkedHolidayId)) {
            item.linkedHolidayId = remap.get(item.linkedHolidayId);
          }
        });
      });
    }

    return { merged, details };
  }

  function findOrMergeDuplicateHolidays(company, options = {}) {
    const data = getCompanyData(company);
    const result = mergeDuplicateHolidaysInBlock(data);
    if (result.merged > 0 && options.save !== false) {
      saveState();
    }
    return result;
  }

  /**
   * Deduplicação global para todas as empresas.
   */
  function deduplicateAllHolidays(options = {}) {
    const results = {};
    COMPANIES.forEach((company) => {
      const result = findOrMergeDuplicateHolidays(company, { save: false });
      if (result.merged > 0) {
        results[company] = result;
      }
    });

    if (Object.keys(results).length > 0 && options.save !== false) {
      saveState();
    }

    return results;
  }

  function removeWorkedEmployeeFromHoliday(holidayId, employeeId, options = {}) {
    const company = options.company || getPrimaryPageCompany("feriados");
    const data = getCompanyData(company);
    const holiday = (data.holidays || []).find((item) => item.id === holidayId);
    if (!holiday) return false;

    const removedItem = (holiday.workedEmployees || []).find((item) => item.employeeId === employeeId);
    // REGRA IMUTÁVEL: vínculo já compensado nunca é excluído.
    if (removedItem && isWorkedLinkCompensated(removedItem, holiday.date)) return false;
    if (removedItem) {
      const employeeName = (data.employees || []).find((row) => row.id === employeeId)?.name || employeeId;
      archiveDeletion("vinculo", company, `${employeeName} — ${holiday.name} (${holiday.date})`, {
        holiday: { id: holiday.id, date: holiday.date, name: holiday.name },
        employeeName,
        item: removedItem,
        scaleLinks: collectScaleLinksToHolidays(data, [holidayId], employeeId)
      });
    }

    const before = (holiday.workedEmployees || []).length;
    holiday.workedEmployees = (holiday.workedEmployees || []).filter((item) => item.employeeId !== employeeId);
    const changed = before !== holiday.workedEmployees.length;
    if (!changed) return false;

    // Tombstone de vínculo: impede que o auto-vínculo da escala ou o merge
    // recriem este vínculo removido (exclusão definitiva do vínculo).
    recordWorkedLinkTombstone(company, holiday.date, holiday.name, employeeId);

    Object.keys(data.manualScale || {}).forEach((key) => {
      if (!key.startsWith(`${employeeId}|`)) return;
      const entry = data.manualScale[key];
      if (entry && typeof entry === "object" && entry.linkedHolidayId === holidayId) {
        // Mantém o CO, mas remove o vínculo específico.
        data.manualScale[key] = "CO";
      }
    });

    if (options.save !== false) saveState();
    return true;
  }

  /**
   * Descreve um vínculo (workedEmployee) de forma legível para a UI, para que,
   * quando o cadastro manual encontrar um vínculo já existente, seja possível
   * mostrar EXATAMENTE onde ele está (feriado, data, status, origem e data de
   * compensação) em vez de um bloqueio sem explicação.
   */
  function describeWorkedLink(holiday, item) {
    const resolved = resolveWorkedHolidayStatus(item, holiday.date);
    return {
      holidayId: holiday.id,
      holidayName: holiday.name,
      holidayDate: holiday.date,
      employeeId: item.employeeId,
      status: resolved.label,
      statusKey: resolved.key,
      origin: item.origin || (item.autoCreated ? "Automático pela escala" : "Manual"),
      compensationDate: String(item.compensationDate || item.scheduledCoDate || "").trim(),
      isDeleted: Boolean(holiday.isDeleted)
    };
  }

  function addManualWorkedEmployee(holidayId, employeeId, options = {}) {
    const company = options.company || getPrimaryPageCompany("feriados");
    const data = getCompanyData(company);
    const holiday = (data.holidays || []).find((item) => item.id === holidayId);
    if (!holiday) return { ok: false, error: "Feriado não encontrado." };

    const emp = (data.employees || []).find((e) => e.id === employeeId);
    if (!emp) return { ok: false, error: "Funcionário não encontrado nesta empresa." };

    // Revínculo explícito pelo usuário: remove eventual tombstone de vínculo,
    // para que a inclusão permaneça (não seja apagada por applyWorkedLinkTombstones).
    clearWorkedLinkTombstone(company, holiday.date, holiday.name, employeeId);

    const existing = (holiday.workedEmployees || []).find((item) => item.employeeId === employeeId);
    if (existing) {
      const resolved = resolveWorkedHolidayStatus(existing, holiday.date);

      // Vínculo confirmado manualmente pelo usuário SEMPRE deve aparecer no
      // Histórico do Controle de Feriados, mesmo que a data do feriado seja
      // anterior à admissão registrada (caso clássico dos feriados retroativos,
      // ex.: André Justo). historyOverride libera a trava de admissão sem apagar
      // nem recriar nada. Ver isWorkedEntryVisibleInHistory.
      existing.historyOverride = true;

      // Compensação real em andamento: NÃO converte nem reabre (preserva a
      // compensação). Mas garante visibilidade no Histórico e devolve os
      // detalhes do vínculo para a UI oferecer "Ver vínculo existente".
      if (resolved.key === "compensado" || resolved.key === "agendado") {
        syncWorkedEmployeeStatus(existing, holiday.date);
        if (options.save !== false) saveState();
        return {
          ok: false,
          blocked: true,
          code: resolved.key,
          existing: describeWorkedLink(holiday, existing),
          error:
            resolved.key === "compensado"
              ? `${emp.name} já tem este feriado compensado.`
              : `${emp.name} já tem compensação agendada para este feriado.`,
          message:
            `O vínculo de ${emp.name} já existe como ${resolved.label} e agora aparece no ` +
            `Histórico do Controle de Feriados. Por estar ${resolved.label}, não é oferecido no modal CO da Escala.`
        };
      }

      // Pendente/Vencido: normalmente é um vínculo AUTOMÁTICO antigo (origem
      // "Automático pela escala") criado ao recomputar a escala. Em vez de
      // bloquear o cadastro retroativo, confirma e converte para Manual,
      // preservando status/datas/compensação. Não apaga nem recria nada —
      // apenas reclassifica a origem ("retira o vínculo antigo com cuidado").
      const wasAuto =
        existing.autoCreated === true || normalizeSearchText(existing.origin).includes("automatico");
      existing.origin = "Manual";
      existing.autoCreated = false;
      if (existing.compensationDate === undefined) existing.compensationDate = "";
      syncWorkedEmployeeStatus(existing, holiday.date);
      if (options.save !== false) saveState();
      return {
        ok: true,
        converted: wasAuto,
        existing: describeWorkedLink(holiday, existing),
        message: wasAuto
          ? `${emp.name} já tinha vínculo automático com este feriado. Vínculo confirmado, convertido para Manual e visível no Histórico.`
          : `${emp.name} já estava vinculado (Pendente). Vínculo confirmado e visível no Histórico.`
      };
    }

    if (!holiday.workedEmployees) holiday.workedEmployees = [];
    holiday.workedEmployees.push({
      employeeId,
      status: "Pendente",
      origin: "Manual",
      compensationDate: "",
      autoCreated: false,
      historyOverride: true
    });

    if (options.save !== false) saveState();
    return { ok: true };
  }

  function updateHoliday(id, patch = {}, options = {}) {
    const data = getCompanyData(options.company || getPrimaryPageCompany("feriados"));
    const list = data.holidays || [];
    const idx = list.findIndex((holiday) => holiday.id === id);
    if (idx < 0) return false;

    const holiday = list[idx];
    const oldName = String(holiday.name || "").trim();
    const oldDate = String(holiday.date || "").trim();
    const nextName = patch.name !== undefined ? String(patch.name || "").trim() : oldName;
    const nextDate = patch.date !== undefined ? String(patch.date || "").trim() : oldDate;

    if (!nextName || !nextDate) return false;
    if (nextName === oldName && nextDate === oldDate) return false;

    const conflict = list.find(
      (item) =>
        item.id !== id &&
        item.date === nextDate &&
        normalizeSearchText(item.name) === normalizeSearchText(nextName)
    );

    if (conflict) {
      const byEmployee = new Map();
      [...(holiday.workedEmployees || []), ...(conflict.workedEmployees || [])].forEach((item) => {
        if (!item?.employeeId) return;
        const prev = byEmployee.get(item.employeeId) || {};
        byEmployee.set(item.employeeId, { ...prev, ...item });
      });
      holiday.workedEmployees = [...byEmployee.values()];

      Object.keys(data.manualScale || {}).forEach((key) => {
        const entry = data.manualScale[key];
        if (entry && typeof entry === "object" && entry.linkedHolidayId === conflict.id) {
          data.manualScale[key] = { ...entry, linkedHolidayId: id };
        }
      });

      data.holidays = list.filter((item) => item.id !== conflict.id);
    }

    holiday.name = nextName;
    holiday.date = nextDate;
    holiday.updatedAt = now();
    (holiday.workedEmployees || []).forEach((item) => syncWorkedEmployeeStatus(item, holiday.date));

    if (options.save !== false) {
      runScaleIntegrations([oldDate.slice(0, 7), nextDate.slice(0, 7)].filter(Boolean));
      saveState();
    }
    return true;
  }

  function normalizeSearchText(value) {
    return String(value || "")
      .trim()
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function resolveWorkedHolidayStatus(item, holidayDate, today = todayISO()) {
    const dueDate = getHolidayCompensationDueDate(holidayDate);
    const daysLeft = diffDays(today, dueDate);
    const effectiveCompDate = String(
      item.compensationDate || item.scheduledCoDate || item.scaleCoDate || ""
    ).trim();
    const statusNorm = normalizeSearchText(item.status);

    if (
      !effectiveCompDate &&
      (statusNorm.includes("compens") || statusNorm.includes("tirad"))
    ) {
      return { key: "compensado", label: "Compensado", daysLeft };
    }

    if (effectiveCompDate) {
      if (effectiveCompDate > today) return { key: "agendado", label: "Agendado", daysLeft };
      return { key: "compensado", label: "Compensado", daysLeft };
    }

    if (daysLeft < 0) return { key: "vencido", label: "Vencido", daysLeft };
    return { key: "pendente", label: "Pendente", daysLeft };
  }

  // ── REGRA IMUTÁVEL (2026-11-30): feriado já compensado não se apaga ────────
  // Pedido do usuário (caso Raquel: compensações registradas que sumiram).
  // Vínculo com folga compensatória JÁ TIRADA (status Compensado: data de
  // compensação até hoje, ou status gravado "Compensado") nunca é excluído,
  // nunca tem a data apagada/trocada e nunca perde a ligação com o CO — por
  // nenhum caminho: tela, escala, sincronização, tombstone ou rotina.
  // Agendado (data futura) continua editável.
  const COMPENSATED_LINK_LOCKED_MESSAGE =
    "Feriado já compensado não pode ser excluído nem alterado (regra imutável).";

  function isWorkedLinkCompensated(item, holidayDate, today = todayISO()) {
    if (!item) return false;
    return resolveWorkedHolidayStatus(item, holidayDate, today).key === "compensado";
  }

  function workedLinkCompensationDate(item) {
    return String(item?.compensationDate || item?.scheduledCoDate || item?.scaleCoDate || "").trim();
  }

  /** Vínculo compensado do funcionário cuja compensação foi o CO desta data (ou null). */
  function findCompensatedLinkOnDate(data, employeeId, date) {
    for (const holiday of data?.holidays || []) {
      for (const item of holiday.workedEmployees || []) {
        if (item?.employeeId !== employeeId) continue;
        if (workedLinkCompensationDate(item) !== date && item.scaleCoDate !== date) continue;
        if (isWorkedLinkCompensated(item, holiday.date)) return { holiday, item };
      }
    }
    return null;
  }

  function syncWorkedEmployeeStatus(item, holidayDate) {
    const resolved = resolveWorkedHolidayStatus(item, holidayDate);
    item.status = resolved.label;
    return resolved;
  }

  function canAutoLinkWorkedEmployee(item, coDate = "") {
    if (!item) return false;
    if (item.status === "Compensado" && !item.linkedFromScale) return false;
    if (item.linkedFromScale && item.scaleCoDate === coDate) return true;
    if (item.scaleCoDate && item.scaleCoDate !== coDate) return false;
    if (!item.compensationDate) return true;
    return item.status === "Pendente" || item.status === "Agendado";
  }

  /**
   * Predicado ÚNICO de visibilidade de um vínculo (workedEmployee) no Histórico
   * oficial do Controle de Feriados. É a fonte de verdade compartilhada entre o
   * Controle de Feriados (feriados.js) e o dropdown do modal CO (Escala).
   *
   * Um vínculo é visível somente se:
   *  - o feriado não está soft-deletado;
   *  - tem employeeId;
   *  - a data trabalhada NÃO é anterior à admissão do funcionário (feriado de
   *    antes da admissão — ex.: "Natal 2025" para quem entrou depois — é invisível).
   *
   * Mantém a mesma semântica do filtro do Controle de Feriados: quando o
   * funcionário não é encontrado ou não tem admissionDate, o vínculo é visível.
   */
  /**
   * O mês tem escala lançada? (manual com código, férias ou ausência no mês.)
   * Sem isso o padrão do cadastro não é confiável para decidir nada.
   * Fonte única — ScaleRules.monthHasScaleData delega para cá.
   */
  function monthHasScaleData(yearMonth, data) {
    const ym = String(yearMonth || "");
    if (!ym || !data) return false;

    const manual = data.manualScale || {};
    for (const key of Object.keys(manual)) {
      const datePart = String(key).split("|")[1] || "";
      if (!datePart.startsWith(`${ym}-`)) continue;
      const entry = manual[key];
      const code = entry && typeof entry === "object" ? entry.code : entry;
      if (String(code || "").trim()) return true;
    }

    const touchesMonth = (start, end) => {
      const s = String(start || "").slice(0, 7);
      const e = String(end || start || "").slice(0, 7);
      return (s && s <= ym && ym <= (e || s)) || s === ym || e === ym;
    };
    if ((data.vacations || []).some((v) => touchesMonth(v.startDate, v.endDate))) return true;
    if ((data.absences || []).some((a) => touchesMonth(a.startDate, a.endDate))) return true;

    return false;
  }

  /**
   * O padrão da escala vale para o auto-vínculo de feriado neste mês?
   * (2026-11-30) Mês com escala lançada → sim. Mês ATUAL ou FUTURO sem escala
   * lançada → sim também: ali o padrão do cadastro (folga fixa, domingos,
   * 2ª folga, férias) É a escala planejada — sem isso feriados futuros não
   * ganhavam vínculo (caso Pengold 2027). Mês PASSADO sem escala continua
   * travado (não auto-vincular todo mundo em jan/fev/mar retroativos).
   */
  function monthUsesScaleForHolidays(yearMonth, data) {
    const ym = String(yearMonth || "");
    if (!ym || !data) return false;
    return monthHasScaleData(ym, data) || ym >= monthKey();
  }

  /**
   * Vínculo AUTOMÁTICO anulado pela escala (REGRA FIXA 2026-10-30): o vínculo
   * nasceu porque a escala dizia "trabalhado", mas hoje a escala daquele dia
   * marca folga (FOLGA, DOM, FÉRIAS, atestado...) — troca de folga feita depois.
   * Ele deixa de aparecer em toda relação de feriados (Histórico, cards, modal
   * CO, relatório), antes e depois da data. Nada é apagado: se a escala voltar
   * a marcar trabalho, o vínculo reaparece sozinho.
   *
   * Só vale para vínculo automático SEM nenhuma compensação. Vínculo manual, ou
   * com compensação/CO lançado, continua visível (com o alerta "Escala indica
   * folga") — ali há decisão do usuário a tomar.
   */
  function isAutoLinkVoidedByScale(holiday, item, data) {
    if (!holiday?.date || !item?.employeeId || !data) return false;
    if (item.autoCreated !== true || item.historyOverride === true) return false;
    if (!normalizeSearchText(item.origin).includes("automatico")) return false;
    if (item.compensationDate || item.scheduledCoDate || item.scaleCoDate) return false;
    if (item.linkedFromScale || item.linkedHolidayId) return false;
    if (!monthHasScaleData(String(holiday.date).slice(0, 7), data)) return false;
    const employee = (data.employees || []).find((entry) => entry.id === item.employeeId);
    if (!employee) return false;
    return !isWorkedScaleCode(getScaleCode(employee, holiday.date, data));
  }

  function isWorkedEntryVisibleInHistory(holiday, item, data) {
    if (!holiday || holiday.isDeleted) return false;
    if (!item || !item.employeeId) return false;
    // Vínculo confirmado manualmente pelo usuário sempre é visível: ele afirmou
    // explicitamente que o funcionário trabalhou neste feriado retroativo, então
    // a trava de admissão (pensada para vínculos automáticos/legados) não se
    // aplica. Vínculos automáticos (origem "Automático pela escala", sem
    // historyOverride) continuam ocultos quando anteriores à admissão.
    const isManualConfirmed =
      item.historyOverride === true ||
      (item.autoCreated === false && normalizeSearchText(item.origin) === "manual");
    if (isManualConfirmed) return true;
    const emp = (data?.employees || []).find((entry) => entry.id === item.employeeId);
    if (emp && emp.admissionDate && holiday.date < emp.admissionDate) return false;
    if (isAutoLinkVoidedByScale(holiday, item, data)) return false;
    return true;
  }

  /**
   * FONTE ÚNICA das opções do dropdown do modal CO (Escala de Folga).
   *
   * Chave lógica: employeeId + empresa + nome normalizado + data trabalhada.
   * Para cada chave, agrega TODOS os registros do funcionário e decide UMA opção:
   *   1. Se a chave tem o feriado já vinculado a ESTE CO (coDate em edição) → mantém
   *      esse registro selecionável (permite reabrir/editar o CO atual).
   *   2. Senão, se QUALQUER registro da chave está Agendado/Compensado, tem
   *      compensationDate, ou já tem CO lançado na escala (qualquer data, inclusive
   *      futura) → a chave inteira some do dropdown (remove o Pendente duplicado).
   *   3. Senão, oferece um único representante Pendente/Vencido da chave.
   *
   * Exclui ainda: soft-deletados, duplicados, registros de outro employeeId e de
   * outra empresa (os dados já chegam com escopo da empresa da aba ativa).
   * Retorno: [{ holiday, item, status, company }] ordenado por data.
   */
  function getAvailableCoHolidayOptions(employeeId, coDate, options = {}) {
    const canonicalId = String(employeeId || "").trim();
    if (!canonicalId) return [];

    const company =
      options.company ||
      findEmployeeRecord(canonicalId)?.company ||
      getPrimaryPageCompany("escala");
    const data = options.data || getCompanyData(company);
    normalizeWorkedEmployeeRefs(data);
    reconcileCoCompensationLinks(data);

    // Empresa da aba ativa (regra 9): o funcionário precisa pertencer a este bloco.
    if (!data.employees.some((entry) => entry.id === canonicalId)) return [];

    const today = todayISO();
    const currentEntry = getManualScaleEntry(canonicalId, coDate, data);
    const currentLinkedId =
      currentEntry && typeof currentEntry === "object" ? currentEntry.linkedHolidayId : null;
    const scaleCoIndex = buildScaleCoHolidayIndex(data, canonicalId); // linkedHolidayId -> coDate

    // 1) Agrupar registros do funcionário por chave lógica (data + nome normalizado)
    const groups = new Map();
    (data.holidays || []).forEach((holiday) => {
      if (!holiday || holiday.isDeleted) return; // regra 6: soft-deleted
      if (!holiday.date || !holiday.name) return;

      const item = resolveWorkedEmployeeEntry(data, canonicalId, holiday); // regra 8: employeeId
      if (!item) return;

      // Dropdown CO = subconjunto do Histórico oficial: descarta vínculos que o
      // Controle de Feriados não exibe (ex.: feriado anterior à admissão).
      if (!isWorkedEntryVisibleInHistory(holiday, item, data)) return;

      syncWorkedEmployeeStatus(item, holiday.date);
      const status = resolveWorkedHolidayStatus(item, holiday.date, today);

      // O feriado já vinculado a ESTE CO (em edição) permanece disponível.
      // 2026-11-29: também o feriado cuja compensação JÁ está neste dia mas sem
      // CO na escala (ex.: FOLGA lançada por cima) — o alerta "Compensação de
      // feriado sem CO" orienta religar por aqui.
      const isEditingThisCo =
        holiday.id === currentLinkedId ||
        (item.linkedFromScale && (item.scaleCoDate === coDate || item.compensationDate === coDate)) ||
        (item.compensationDate === coDate && (!item.scaleCoDate || item.scaleCoDate === coDate));

      // Este registro torna a chave indisponível? (regras 1,2,3,4,5)
      const hasScaleCo = scaleCoIndex.has(holiday.id) || (item.linkedFromScale && Boolean(item.scaleCoDate));
      const isResolved = status.key === "agendado" || status.key === "compensado";
      const hasCompDate = Boolean(item.compensationDate);
      const blocks = !isEditingThisCo && (isResolved || hasCompDate || hasScaleCo);

      const key = `${holiday.date}|${normalizeSearchText(holiday.name)}`;
      let group = groups.get(key);
      if (!group) {
        group = { blocked: false, editing: null, pending: null };
        groups.set(key, group);
      }
      if (blocks) group.blocked = true;
      if (isEditingThisCo && !group.editing) {
        group.editing = { holiday, item, status, company };
      }
      if (!group.pending && FERIADOS_CO_PICKER_STATUSES.has(status.key)) {
        group.pending = { holiday, item, status, company };
      }
    });

    // 2) Uma opção por chave: edição > (bloqueado: nada) > pendente/vencido
    const available = [];
    groups.forEach((group) => {
      if (group.editing) {
        available.push(group.editing);
        return;
      }
      if (group.blocked) return; // existe Agendado/Compensado/CO → some o Pendente (regra 7)
      if (group.pending) available.push(group.pending);
    });

    return available.sort((a, b) => a.holiday.date.localeCompare(b.holiday.date));
  }

  // Mantidos como alias da fonte única para não divergirem (root cause original).
  function getAvailableHolidaysForCo(employeeId, coDate, options = {}) {
    return getAvailableCoHolidayOptions(employeeId, coDate, options);
  }

  function getPendingCoHolidaysForEmployee(employeeId, coDate, options = {}) {
    return getAvailableCoHolidayOptions(employeeId, coDate, options);
  }

  /**
   * AUDITORIA de consistência dos feriados (Fase 3B) — SOMENTE LEITURA.
   * Não altera nenhum dado. Rode no console: AppData.auditHolidayConsistency()
   *
   * Verifica, por empresa:
   *  - vínculos invisíveis para CO (feriado soft-deletado com pendência);
   *  - vínculos anteriores à admissão (invisíveis no Histórico);
   *  - status gravado divergente do status calculado;
   *  - vínculos órfãos (employeeId inexistente na empresa);
   *  - "Compensado" sem nenhuma data de compensação;
   *  - duplicidades ativas (mesma data + nome normalizado);
   *  - data divergente entre feriado da empresa e calendário (mesmo ano);
   *  - feriados sem nenhum funcionário vinculado (informativo).
   * E no calendário: mesmo feriado (variantes de nome) em datas diferentes
   * no mesmo ano (risco de duplicidade futura).
   */
  function auditHolidayConsistency() {
    const today = todayISO();
    const report = {
      generatedAt: new Date().toISOString(),
      calendar: [],
      companies: {},
      totalIssues: 0
    };

    // Calendário global: nome equivalente em datas diferentes no mesmo ano.
    const calendarByKey = new Map();
    (state.calendarHolidays || []).forEach((holiday) => {
      if (!holiday?.date || !holiday?.name) return;
      const key = `${String(holiday.date).slice(0, 4)}|${normalizeSearchText(holiday.name)}`;
      const knownDate = calendarByKey.get(key);
      if (knownDate && knownDate !== holiday.date) {
        report.calendar.push({
          tipo: "datas-divergentes-calendario",
          feriado: holiday.name,
          datas: [knownDate, holiday.date]
        });
      } else if (!knownDate) {
        calendarByKey.set(key, holiday.date);
      }
    });

    getCompanies().forEach((company) => {
      const data = getCompanyData(company);
      const findings = {
        invisiveisParaCo: [],
        anterioresAdmissao: [],
        statusDivergente: [],
        vinculoOrfao: [],
        compensadoSemData: [],
        duplicadosAtivos: [],
        dataDivergenteCalendario: [],
        semFuncionarioVinculado: []
      };
      const employeeIds = new Set((data.employees || []).map((employee) => employee.id));
      const activeByKey = new Map();

      (data.holidays || []).forEach((holiday) => {
        if (!holiday?.date || !holiday?.name) return;
        const base = { feriado: holiday.name, data: holiday.date, id: holiday.id };
        const worked = holiday.workedEmployees || [];

        if (!holiday.isDeleted) {
          const key = `${holiday.date}|${normalizeSearchText(holiday.name)}`;
          if (activeByKey.has(key)) {
            findings.duplicadosAtivos.push({ ...base, duplicaDe: activeByKey.get(key) });
          } else {
            activeByKey.set(key, holiday.id);
          }

          const yearKey = `${String(holiday.date).slice(0, 4)}|${normalizeSearchText(holiday.name)}`;
          const calendarDate = calendarByKey.get(yearKey);
          if (calendarDate && calendarDate !== holiday.date) {
            findings.dataDivergenteCalendario.push({ ...base, dataCalendario: calendarDate });
          }

          if (!worked.length) findings.semFuncionarioVinculado.push(base);
        }

        worked.forEach((item) => {
          if (!item) return;
          const employee = (data.employees || []).find((entry) => entry.id === item.employeeId);
          const who = { funcionarioId: item.employeeId || "", funcionario: employee?.name || "" };
          const resolved = resolveWorkedHolidayStatus(item, holiday.date, today);

          if (holiday.isDeleted && resolved.key !== "compensado") {
            findings.invisiveisParaCo.push({ ...base, ...who, status: resolved.label });
          }
          if (!item.employeeId || !employeeIds.has(item.employeeId)) {
            findings.vinculoOrfao.push({ ...base, ...who });
            return;
          }
          if (employee?.admissionDate && holiday.date < employee.admissionDate) {
            findings.anterioresAdmissao.push({ ...base, ...who, admissao: employee.admissionDate });
          }
          if (item.status && item.status !== resolved.label) {
            findings.statusDivergente.push({
              ...base,
              ...who,
              statusGravado: item.status,
              statusCalculado: resolved.label
            });
          }
          const hasAnyCompDate = Boolean(
            item.compensationDate || item.scheduledCoDate || item.scaleCoDate
          );
          if (resolved.key === "compensado" && !hasAnyCompDate) {
            findings.compensadoSemData.push({ ...base, ...who });
          }
        });
      });

      report.companies[company] = findings;
      report.totalIssues += Object.entries(findings)
        .filter(([name]) => name !== "semFuncionarioVinculado")
        .reduce((sum, [, list]) => sum + list.length, 0);
    });

    report.totalIssues += report.calendar.length;
    return report;
  }

  function findOldestLinkableHolidayWorked(data, employeeId, preferredHolidayId, coDate = "") {
    const pending = getPendingCoHolidaysForEmployee(employeeId, coDate, { data });

    if (preferredHolidayId) {
      const preferred = pending.find((entry) => entry.holiday.id === preferredHolidayId);
      if (preferred) return preferred;
    }

    return pending[0] || null;
  }

  /**
   * REGRA FIXA (2026-11-23): a mesma data de compensação não pode servir a dois
   * feriados diferentes do mesmo funcionário. Devolve { holiday, item } do
   * vínculo que JÁ usa `date` (compensação manual, agendada ou CO da escala),
   * ou null. Só lê — nunca altera dado.
   *   options.excludeHolidayId  → feriado que está sendo editado (não conflita consigo).
   *   options.replacingScaleCoOn → data cujo CO da escala está sendo substituído:
   *                                o vínculo LFS daquela data será desfeito, não conta.
   *   options.isSameHoliday(h)   → predicado p/ quando o feriado ainda não tem id
   *                                (importação: mesmo nome + data = mesmo feriado).
   */
  function findCompensationDateConflict(data, employeeId, date, options = {}) {
    const canonicalId = String(employeeId || "").trim();
    const target = String(date || "").trim();
    if (!canonicalId || !target) return null;
    const excludeHolidayId = String(options.excludeHolidayId || "").trim();
    const replacingOn = String(options.replacingScaleCoOn || "").trim();
    for (const holiday of data?.holidays || []) {
      if (!holiday || holiday.isDeleted) continue;
      if (excludeHolidayId && holiday.id === excludeHolidayId) continue;
      if (typeof options.isSameHoliday === "function" && options.isSameHoliday(holiday)) continue;
      for (const item of holiday.workedEmployees || []) {
        if (!item || item.employeeId !== canonicalId) continue;
        const uses =
          item.compensationDate === target || item.scheduledCoDate === target || item.scaleCoDate === target;
        if (!uses) continue;
        if (replacingOn && replacingOn === target && item.linkedFromScale && item.scaleCoDate === target) continue;
        return { holiday, item };
      }
    }
    return null;
  }

  /**
   * Datas de compensação repetidas já gravadas (mesmo funcionário, mesma data,
   * 2+ feriados). Só LÊ — a correção é decisão do usuário, caso a caso.
   * Retorna [{ employeeId, employeeName, date, holidays: [{ id, name, date, status, fromScale }] }].
   */
  function findDuplicateCompensationDates(data) {
    const byKey = new Map();
    (data?.holidays || []).forEach((holiday) => {
      if (!holiday || holiday.isDeleted) return;
      (holiday.workedEmployees || []).forEach((item) => {
        const date = workedLinkCompensationDate(item);
        if (!item?.employeeId || !date) return;
        const key = `${item.employeeId}|${date}`;
        if (!byKey.has(key)) byKey.set(key, []);
        byKey.get(key).push({
          id: holiday.id,
          name: holiday.name,
          date: holiday.date,
          status: item.status || "",
          fromScale: Boolean(item.linkedFromScale)
        });
      });
    });
    const names = new Map((data?.employees || []).map((employee) => [employee.id, employee.name]));
    return [...byKey.entries()]
      .filter(([, list]) => list.length > 1)
      .map(([key, list]) => {
        const [employeeId, date] = key.split("|");
        return {
          employeeId,
          employeeName: names.get(employeeId) || employeeId,
          date,
          holidays: list.sort((a, b) => a.date.localeCompare(b.date))
        };
      })
      .sort((a, b) => a.employeeName.localeCompare(b.employeeName, "pt-BR") || a.date.localeCompare(b.date));
  }

  function compensationDateConflictMessage(date, conflict) {
    const holiday = conflict?.holiday || {};
    return (
      `A data informada para compensação (${formatDateBR(date)}) já está cadastrada ` +
      `com o vínculo do feriado ${holiday.name || "—"} (${formatDateBR(holiday.date)}).`
    );
  }

  /**
   * REGRA DE SEGURANÇA (2026-11-30): quem INFORMOU a data de compensação do
   * feriado e quando. Carimba só quando um operador muda a data (lançada,
   * trocada ou removida) — pela Escala (CO), pelo Controle de Feriados ou pela
   * importação. Rotinas automáticas (auto-vínculo, reconciliação do CO) NÃO
   * carimbam: não foram informadas por ninguém. Operador = e-mail logado.
   * Compensações anteriores a esta regra ficam sem carimbo (não se inventa autor).
   */
  function stampWorkedCompensation(item, previousDate, via) {
    if (!item) return false;
    const before = String(previousDate || "").trim();
    const after = workedLinkCompensationDate(item);
    if (before === after) return false;
    item.compensationAt = now();
    item.compensationBy = currentUserEmail();
    item.compensationVia = via || "";
    item.compensationAction = !after ? "removida" : before ? "alterada" : "lançada";
    return true;
  }

  function applyCoLinkToWorkedItem(holiday, item, coDate) {
    const previousCompensation = workedLinkCompensationDate(item);
    item.compensationDate = coDate;
    item.scheduledCoDate = coDate;
    item.scaleCoDate = coDate;
    item.linkedFromScale = true;
    item.linkedHolidayId = holiday.id;
    syncWorkedEmployeeStatus(item, holiday.date);
    stampWorkedCompensation(item, previousCompensation, WORKED_VIA.escala);
    const warning = isCompensationWithinDeadline(holiday.date, coDate)
      ? ""
      : `Compensação agendada fora do prazo de ${HOLIDAY_COMPENSATION_DAYS} dias.`;
    return {
      linked: true,
      holiday,
      item,
      warning,
      status: item.status
    };
  }

  function linkScaleCoToHoliday(employeeId, coDate, options = {}) {
    const company =
      options.company ||
      findEmployeeRecord(employeeId)?.company ||
      getPrimaryPageCompany("escala");
    const data = getCompanyData(company);
    normalizeWorkedEmployeeRefs(data);

    const preferredHolidayId = String(options.preferredHolidayId || "").trim();
    if (preferredHolidayId) {
      const holiday = (data.holidays || []).find((entry) => entry.id === preferredHolidayId);
      const item = holiday ? resolveWorkedEmployeeEntry(data, employeeId, holiday) : null;
      if (holiday && item) {
        // REGRA IMUTÁVEL: feriado já compensado em outra data não é religado.
        const currentDate = workedLinkCompensationDate(item);
        if (currentDate && currentDate !== coDate && isWorkedLinkCompensated(item, holiday.date)) {
          return {
            linked: false,
            message: `${COMPENSATED_LINK_LOCKED_MESSAGE} ${holiday.name} já foi compensado em ${formatDateBR(currentDate)}.`
          };
        }
        if (
          item.linkedFromScale &&
          item.scaleCoDate === coDate &&
          item.linkedHolidayId === holiday.id
        ) {
          return applyCoLinkToWorkedItem(holiday, item, coDate);
        }
        const conflict = findCompensationDateConflict(data, employeeId, coDate, { excludeHolidayId: holiday.id });
        if (conflict) {
          return { linked: false, conflict: true, message: compensationDateConflictMessage(coDate, conflict) };
        }
        return applyCoLinkToWorkedItem(holiday, item, coDate);
      }
    }

    const target = findOldestLinkableHolidayWorked(data, employeeId, preferredHolidayId, coDate);

    if (!target) {
      return { linked: false, message: "Nenhum feriado trabalhado pendente encontrado para vincular ao CO." };
    }

    const conflict = findCompensationDateConflict(data, employeeId, coDate, { excludeHolidayId: target.holiday.id });
    if (conflict) {
      return { linked: false, conflict: true, message: compensationDateConflictMessage(coDate, conflict) };
    }

    return applyCoLinkToWorkedItem(target.holiday, target.item, coDate);
  }

  function unlinkScaleCoFromHoliday(employeeId, coDate, options = {}) {
    const company =
      options.company ||
      findEmployeeRecord(employeeId)?.company ||
      getPrimaryPageCompany("escala");
    const data = getCompanyData(company);
    let changed = false;

    (data.holidays || []).forEach((holiday) => {
      (holiday.workedEmployees || []).forEach((item) => {
        if (item.employeeId !== employeeId) return;
        const matchesCo =
          item.linkedFromScale &&
          (item.scaleCoDate === coDate || item.compensationDate === coDate);
        if (!matchesCo) return;
        // REGRA IMUTÁVEL: compensação já tirada nunca é desfeita.
        if (isWorkedLinkCompensated(item, holiday.date)) return;

        const previousCompensation = workedLinkCompensationDate(item);
        item.compensationDate = "";
        item.scheduledCoDate = "";
        item.scaleCoDate = "";
        item.linkedFromScale = false;
        item.linkedHolidayId = "";
        syncWorkedEmployeeStatus(item, holiday.date);
        stampWorkedCompensation(item, previousCompensation, WORKED_VIA.escala);
        changed = true;
      });
    });

    return { changed };
  }

  function getPreviousManualScaleCode(data, employeeId, date) {
    const entry = data.manualScale[`${employeeId}|${date}`];
    if (entry === undefined) return undefined;
    return typeof entry === "object" ? entry.code : entry;
  }

  function getHolidayStats(company) {
    const data = getCompanyData(company || getPrimaryPageCompany("feriados"));
    const today = todayISO();
    const stats = {
      pending: 0,
      agendado: 0,
      compensado: 0,
      vencido: 0,
      deadlineAlerts: 0
    };

    (data.holidays || []).forEach((holiday) => {
      (holiday.workedEmployees || []).forEach((item) => {
        // Mesma visibilidade do Histórico do Controle de Feriados (não diverge
        // dos cards): exclui soft-deletados/sem employeeId/anteriores à admissão,
        // mas conta vínculos manuais confirmados (historyOverride).
        if (!isWorkedEntryVisibleInHistory(holiday, item, data)) return;

        const resolved = resolveWorkedHolidayStatus(item, holiday.date, today);
        if (resolved.key === "pendente") stats.pending += 1;
        if (resolved.key === "agendado") stats.agendado += 1;
        if (resolved.key === "compensado") stats.compensado += 1;
        if (resolved.key === "vencido") stats.vencido += 1;
        if ((resolved.key === "pendente" || resolved.key === "agendado") && resolved.daysLeft <= 20) {
          stats.deadlineAlerts += 1;
        }
      });
    });

    return stats;
  }

  /**
   * Carimba (ou remove) o metadado de versão de uma chave em um mapa `*Meta`,
   * conforme a chave exista ou não no mapa de valores. Usado para resolução
   * newer-wins por chave (escala manual e VT) na sincronização entre PCs.
   */
  /**
   * Carimba a chave alterada. `options.markDeletion`: chave removida por ação do
   * usuário guarda o carimbo SEM valor (marca de exclusão — ver
   * mergeTimestampedMap); sem a opção, chave removida perde o carimbo.
   */
  function stampMapMeta(metaMap, valueMap, key, options = {}) {
    if (!metaMap) return;
    if (Object.prototype.hasOwnProperty.call(valueMap || {}, key) || options.markDeletion) {
      metaMap[key] = now();
    } else {
      delete metaMap[key];
    }
  }

  /**
   * Aplica UM lançamento manual da escala na memória (sem recalcular nem
   * salvar). Fonte única usada por setManualScale (gravação imediata) e por
   * applyManualScaleBatch (botão Salvar da Escala). Retorna { coWarning }.
   */
  function applyManualScaleEntry(employeeId, date, code, linkedHolidayId, company) {
    const resolvedCompany = resolveCompanyForEmployeeWrite(employeeId, company, "escala");
    const data = getCompanyData(resolvedCompany);
    if (!data.manualScaleMeta) data.manualScaleMeta = {};
    const key = `${employeeId}|${date}`;
    const previousCode = getPreviousManualScaleCode(data, employeeId, date);
    let coWarning = "";

    // REGRA FIXA (2026-11-23): data de compensação única por funcionário. Checa
    // ANTES de mexer em qualquer coisa — se conflita, o lançamento anterior do
    // dia fica intacto e o usuário recebe o aviso com o feriado que já usa a data.
    if (code === "CO" && linkedHolidayId) {
      const conflict = findCompensationDateConflict(data, employeeId, date, {
        excludeHolidayId: linkedHolidayId,
        replacingScaleCoOn: previousCode === "CO" ? date : ""
      });
      if (conflict) {
        return { coWarning: compensationDateConflictMessage(date, conflict), blocked: true };
      }
    }

    const previousEntry = data.manualScale[key];
    const previousLinkedId =
      previousEntry && typeof previousEntry === "object" ? String(previousEntry.linkedHolidayId || "") : "";

    // REGRA IMUTÁVEL: CO que já compensou um feriado (dia já passado) não sai
    // da escala nem troca de feriado — apagaria a compensação registrada.
    if (previousCode === "CO") {
      const locked = findCompensatedLinkOnDate(data, employeeId, date);
      const changesLink =
        code !== "CO" || (linkedHolidayId && locked && locked.holiday.id !== linkedHolidayId);
      if (locked && changesLink) {
        return {
          coWarning: `${COMPENSATED_LINK_LOCKED_MESSAGE} CO de ${formatDateBR(date)} compensa ${locked.holiday.name} (${formatDateBR(locked.holiday.date)}).`,
          blocked: true
        };
      }
    }
    if (
      previousCode === "CO" &&
      (code !== "CO" || (linkedHolidayId && previousLinkedId && previousLinkedId !== linkedHolidayId))
    ) {
      // Troca de feriado no mesmo CO também desfaz o vínculo anterior; antes
      // ficavam dois feriados com a mesma data de compensação.
      unlinkScaleCoFromHoliday(employeeId, date, { company: resolvedCompany });
    }

    if (code === "__AUTO__") {
      delete data.manualScale[key];
    } else if (linkedHolidayId) {
      data.manualScale[key] = { code, linkedHolidayId };
    } else {
      data.manualScale[key] = code;
    }

    if (code === "CO") {
      if (!linkedHolidayId) {
        coWarning = "Selecione o feriado pendente deste funcionário.";
        delete data.manualScale[key];
        stampMapMeta(data.manualScaleMeta, data.manualScale, key);
        return { coWarning };
      }

      const result = linkScaleCoToHoliday(employeeId, date, {
        company: resolvedCompany,
        preferredHolidayId: linkedHolidayId
      });
      if (result.warning) coWarning = result.warning;
      if (!result.linked && result.message) coWarning = result.message;
      if (result.linked) {
        data.manualScale[key] = { code: "CO", linkedHolidayId: result.holiday.id };
      } else {
        delete data.manualScale[key];
      }
    }

    // "Automático" (e "Limpar mês") é exclusão do usuário: fica a marca para o
    // merge com o Firebase/outros PCs não trazer o lançamento antigo de volta.
    stampMapMeta(data.manualScaleMeta, data.manualScale, key, { markDeletion: code === "__AUTO__" });
    return { coWarning };
  }

  function setManualScale(employeeId, date, code, linkedHolidayId, company) {
    const result = applyManualScaleEntry(employeeId, date, code, linkedHolidayId, company);
    runScaleIntegrations([String(date).slice(0, 7)]);
    saveState();
    return result;
  }

  /**
   * Grava de uma vez os lançamentos do rascunho da Escala (botão Salvar).
   * entries: [{ employeeId, date, code, linkedHolidayId }]. Mesma regra de
   * setManualScale por item; recalcula as integrações dos meses tocados e salva
   * UMA vez. Retorna { applied, warnings: [texto] }.
   */
  function applyManualScaleBatch(entries, company) {
    const months = new Set();
    const warnings = [];
    let applied = 0;
    (entries || []).forEach((entry) => {
      if (!entry?.employeeId || !entry?.date) return;
      const result = applyManualScaleEntry(entry.employeeId, entry.date, entry.code, entry.linkedHolidayId || null, company);
      if (result?.coWarning) warnings.push(`${formatDateBR(entry.date)}: ${result.coWarning}`);
      months.add(String(entry.date).slice(0, 7));
      applied += 1;
    });
    if (applied) {
      runScaleIntegrations([...months]);
      saveState();
    }
    return { applied, warnings };
  }

  function setVtDeduction(employeeId, yearMonth, days, options = {}) {
    const company = resolveCompanyForEmployeeWrite(employeeId, options.company, "vale-transporte");
    const vt = ensureValeTransporteState();
    if (!vt.deductionDays[company]) vt.deductionDays[company] = {};
    if (!vt.deductionDaysMeta[company]) vt.deductionDaysMeta[company] = {};
    const key = `${employeeId}|${yearMonth}`;
    const raw = String(days ?? "").trim();

    if (raw === "") {
      delete vt.deductionDays[company][key];
    } else {
      vt.deductionDays[company][key] = Math.max(0, parseInt(raw, 10) || 0);
    }
    stampMapMeta(vt.deductionDaysMeta[company], vt.deductionDays[company], key);

    if (options.save !== false) saveState();
  }

  function getVtDeduction(employeeId, yearMonth, data, company) {
    company = resolveVtCompany(company);
    const key = `${employeeId}|${yearMonth}`;
    const fromVt = ensureValeTransporteState().deductionDays?.[company]?.[key];
    if (fromVt === undefined || fromVt === null || fromVt === "") return 0;
    return Math.max(0, parseInt(fromVt, 10) || 0);
  }

  function getVtDeductionDisplay(employeeId, yearMonth, data, company) {
    company = resolveVtCompany(company);
    const key = `${employeeId}|${yearMonth}`;
    const fromVt = ensureValeTransporteState().deductionDays?.[company]?.[key];
    if (fromVt === undefined || fromVt === null || fromVt === "") return "";
    return String(fromVt);
  }

  function getManualScaleEntry(employeeId, date, data) {
    const key = `${employeeId}|${date}`;
    return Object.prototype.hasOwnProperty.call(data.manualScale, key)
      ? data.manualScale[key]
      : undefined;
  }

  function getNthSundayOfMonth(isoDate) {
    // Returns which occurrence (1–5) of Sunday this date is in its month
    return Math.ceil(new Date(`${isoDate}T00:00:00`).getDate() / 7);
  }

  function findAbsenceForDate(employeeId, date, data) {
    return (data.absences || []).find(
      (item) => item.employeeId === employeeId && isBetween(date, item.startDate, item.endDate)
    );
  }

  function getManualScaleCodeValue(employeeId, date, data) {
    const key = `${employeeId}|${date}`;
    if (!Object.prototype.hasOwnProperty.call(data.manualScale, key)) return undefined;
    const manual = data.manualScale[key];
    return typeof manual === "object" ? manual.code : manual;
  }

  function getScaleAbsenceConflict(employee, date, data = getCompanyData()) {
    const absence = findAbsenceForDate(employee.id, date, data);
    if (!absence) return null;

    const manualCode = getManualScaleCodeValue(employee.id, date, data);
    if (manualCode === undefined) return null;

    const absenceCode = getAbsenceScaleCode(absence.type);
    if (manualCode === absenceCode) return null;

    return {
      employeeId: employee.id,
      employeeName: getEmployeeName(employee.id, data),
      date,
      absenceType: absence.type,
      absenceCode,
      manualCode
    };
  }

  /**
   * Alerta (2026-11-29, pedido do usuário): dia em que o feriado registra a
   * COMPENSAÇÃO do funcionário, mas a escala não mostra CO (ex.: FOLGA lançada
   * à mão por cima — caso Edna 16/11 e Tatiane 19/11). Só leitura: não altera
   * nada. `getCode(employee, date)` opcional (a Escala passa o rascunho).
   * Retorna [{ employeeId, employeeName, date, holidayId, holidayName,
   *   holidayDate, scaleCode }].
   */
  function getCompensationScaleConflicts(employees, days, data = getCompanyData(), getCode) {
    const daySet = new Set(days || []);
    const byKey = new Map();
    (data.holidays || []).forEach((holiday) => {
      if (!holiday || holiday.isDeleted) return;
      (holiday.workedEmployees || []).forEach((item) => {
        const date = String(item?.compensationDate || "").trim();
        if (!item?.employeeId || !daySet.has(date)) return;
        const key = `${item.employeeId}|${date}`;
        if (!byKey.has(key)) byKey.set(key, []);
        byKey.get(key).push(holiday);
      });
    });
    const conflicts = [];
    (employees || []).forEach((employee) => {
      byKey.forEach((holidays, key) => {
        const [employeeId, date] = key.split("|");
        if (employeeId !== employee.id) return;
        const code = String((getCode ? getCode(employee, date) : getScaleCode(employee, date, data)) ?? "").trim();
        if (code === "CO") return;
        holidays.forEach((holiday) =>
          conflicts.push({
            employeeId,
            employeeName: employee.name || getEmployeeName(employeeId, data),
            date,
            holidayId: holiday.id,
            holidayName: holiday.name,
            holidayDate: holiday.date,
            scaleCode: code
          })
        );
      });
    });
    return conflicts.sort((a, b) => a.date.localeCompare(b.date) || a.employeeName.localeCompare(b.employeeName, "pt-BR"));
  }

  /**
   * Fonte única de verdade: um código de escala conta como dia trabalhado?
   * Respeita state.scaleCodeConfig (override do usuário) e os defaults canônicos.
   * Usado por VT, Escala, Controle de Feriados e Dashboard para eliminar divergências.
   */
  function isWorkedScaleCode(code) {
    const normalized = String(code ?? "").trim();
    if (!normalized) return true;

    const config = state?.scaleCodeConfig;
    if (config && typeof config === "object") {
      if (config[normalized] === "not-worked") return false;
      if (config[normalized] === "worked") return true;
    }

    if (NOT_WORKED_SCALE_CODES.has(normalized)) return false;
    if (VT_WORKED_CODES.has(normalized) || NO_VT_WORKED_CODES.has(normalized)) return true;
    return false;
  }

  /** O dia dá direito a vale-transporte? Trabalhado, exceto Home Office (HO). */
  function isVtScaleCode(code) {
    return isWorkedScaleCode(code) && !NO_VT_WORKED_CODES.has(String(code ?? "").trim());
  }

  function isNotWorkedScaleCode(code) {
    return !isWorkedScaleCode(code);
  }

  /**
   * Código final da escala no dia. `manualOverride` (opcional) simula um
   * lançamento manual ainda NÃO gravado — rascunho da edição da Escala:
   * undefined = usa o gravado; "__AUTO__" = como se não houvesse manual;
   * outro valor = como se esse código estivesse lançado. Férias e ausências
   * continuam prevalecendo, igual ao gravado.
   */
  function getScaleCode(employee, date, data = getCompanyData(), manualOverride) {
    const vacation = findVacationForDate(employee.id, date, data);
    if (vacation) return "FÉRIAS";

    const absence = findAbsenceForDate(employee.id, date, data);
    if (absence) return getAbsenceScaleCode(absence.type);

    const manual =
      manualOverride === undefined
        ? getManualScaleCodeValue(employee.id, date, data)
        : manualOverride === "__AUTO__"
          ? undefined
          : manualOverride;
    if (manual !== undefined) return manual;

    const compensation = data.holidays.some((holiday) =>
      holiday.workedEmployees.some((item) => item.employeeId === employee.id && item.compensationDate === date)
    );
    if (compensation) return "CO";

    // Sunday off weeks: mark specific Sundays as "DOM" based on cadastro —
    // vigentes NA DATA (histórico: troca só vale da data da alteração em diante).
    // Regime alternado em mês com 5 domingos: folga no 1º, 3º e 5º (2026-11-29).
    const fiveSundayAlternating = isFiveSundayAlternating(employee, date);
    if (fiveSundayAlternating && ALTERNATING_FIVE_SUNDAY_WEEKS.includes(String(getNthSundayOfMonth(date)))) {
      return "DOM";
    }
    if (!fiveSundayAlternating && weekdayName(date) === "Domingo") {
      const weeks = cadastroSundayWeeksForDate(employee, date);
      if (weeks.length > 0 && weeks.includes(String(getNthSundayOfMonth(date)))) {
        return "DOM";
      }
    }
    // 2ª folga fixa vigente (2 folgas fixas por semana) substitui a 5x2.
    const fixedDay2ForDate = resolveFixedDay2ForDate(employee, date);

    // Domingo de folga ADICIONAL da 5x2 (ex.: 2º domingo do regime feminino),
    // vigente só a partir da data registrada.
    if (!fixedDay2ForDate && weekdayName(date) === "Domingo") {
      const entry = resolveSecondFolgaEntry(employee, date);
      // 2ª folga no domingo vale TODO domingo (ex.: sábado fixo + domingo).
      if (entry?.day === "Domingo") return "DOM";
      // Adicionais só com "Domingos alternados" marcado (ou 1 para quem não tem domingo).
      if (!fiveSundayAlternating && entry && effectiveExtraSundays(employee, date).includes(String(getNthSundayOfMonth(date)))) return "DOM";
    }

    // Domingo de folga na semana: a folga mais próxima dele não é lançada.
    if (losesFolgaToSunday(employee, date)) return "";

    const fixedDayForDate = resolveFixedDayForDate(employee, date);
    if (fixedDayForDate && fixedDayForDate === weekdayName(date)) return "FOLGA";

    if (fixedDay2ForDate) {
      if (fixedDay2ForDate !== weekdayName(date)) return "";
      return fixedDay2ForDate === "Domingo" ? "DOM" : "FOLGA";
    }

    // 2ª folga semanal (5x2). Desde 04/01/2027 quem decide a folga retirada na
    // semana com domingo de folga é losesFolgaToSunday (acima). Antes: só nas
    // semanas sem domingo de folga no cadastro e,
    // desde 2026-11-29 (pedido do usuário), também quando sem ela o
    // funcionário passaria de 5 dias seguidos sem folga (ex.: Rosana em
    // 28/12/2026 — semana fecha no domingo de folga 03/01, mas 24–29/12 dariam
    // 6 dias seguidos).
    const secondDay = resolveSecondFixedDayForDate(employee, date);
    if (secondDay && secondDay === weekdayName(date)) {
      if (date >= SUNDAY_DROPS_NEAREST_START) return "FOLGA";
      if (!weekHasCadastroSundayOff(employee, date)) return "FOLGA";
      if (secondFolgaNeededForSixthDay(employee, date, data)) return "FOLGA";
    }
    return "";
  }

  /**
   * Sem folga em `date`, o funcionário passaria de 5 dias seguidos sem folga?
   * Olha no máximo 5 dias para trás e 5 para frente (nunca alcança outro dia
   * da mesma semana-dia da 2ª folga, então não há recursão em cadeia).
   */
  function secondFolgaNeededForSixthDay(employee, date, data) {
    const breaksRun = (iso) => {
      const admission = String(employee?.admissionDate || "").slice(0, 10);
      if (admission && iso < admission) return true;
      const code = String(getScaleCode(employee, iso, data) ?? "").trim();
      return RUN_REST_CODES.has(code) || RUN_RESET_CODES.has(code);
    };
    let run = 1;
    for (let i = 1; i <= MAX_CONSECUTIVE_WORK_DAYS && !breaksRun(addDaysISO(date, -i)); i += 1) run += 1;
    for (let i = 1; i <= MAX_CONSECUTIVE_WORK_DAYS && !breaksRun(addDaysISO(date, i)); i += 1) run += 1;
    return run > MAX_CONSECUTIVE_WORK_DAYS;
  }

  function getEmployeeName(employeeId, data = getCompanyData()) {
    return data.employees.find((employee) => employee.id === employeeId)?.name || "Funcionário não encontrado";
  }

  function findOrCreateHoliday(data, name, date, onCreate) {
    const holidayName = String(name || "").trim();
    const holidayDate = String(date || "").trim();
    let holiday = data.holidays.find((item) => item.name === holidayName && item.date === holidayDate);

    if (!holiday) {
      holiday = {
        id: uid("feriado"),
        name: holidayName,
        date: holidayDate,
        workedEmployees: []
      };
      data.holidays.push(holiday);
      if (typeof onCreate === "function") onCreate(holiday);
    }

    return holiday;
  }

  function importEmployeesBatch(rows, options = {}) {
    const fallbackCompany = options.fallbackCompany || getPrimaryPageCompany("funcionarios");
    const mapRow = options.mapRow || ((row) => row);
    const result = { imported: 0, skipped: 0, updated: 0, messages: [] };
    const cpfSeenInBatch = new Set();

    rows.forEach((rawRow, index) => {
      const mapped = mapRow(rawRow);
      const name = String(mapped.name || "").trim();
      if (!name) {
        result.skipped += 1;
        result.messages.push(`Linha ${index + 1}: ignorada — nome do funcionário ausente.`);
        return;
      }

      if (MOCK_EMPLOYEE_NAMES.has(normalizeEmployeeName(name))) {
        result.skipped += 1;
        result.messages.push(`Linha ${index + 1}: ignorada — registro de demonstração.`);
        return;
      }

      const company = resolveImportCompany(mapped.company, fallbackCompany);
      if (!COMPANIES.includes(company)) {
        result.skipped += 1;
        result.messages.push(`Linha ${index + 1}: empresa "${mapped.company || ""}" inválida. Use Chez Pitu ou Pengold.`);
        return;
      }

      const cpfDigits = normalizeCpfDigits(mapped.cpf || "");
      if (cpfDigits) {
        const batchKey = `${company}|${cpfDigits}`;
        if (cpfSeenInBatch.has(batchKey)) {
          result.skipped += 1;
          result.messages.push(`Linha ${index + 1}: CPF duplicado no arquivo (${formatCpf(cpfDigits)}).`);
          return;
        }
        cpfSeenInBatch.add(batchKey);

        const otherCompany = findEmployeeCompanyByCpf(cpfDigits, company);
        if (otherCompany && !findEmployeeByCpf(cpfDigits, company)) {
          result.skipped += 1;
          result.messages.push(
            `Linha ${index + 1}: CPF ${formatCpf(cpfDigits)} já pertence a ${otherCompany.company}.`
          );
          return;
        }
      }

      const fixedDayRaw = mapped.fixedDay;
      const hasFixedDay = fixedDayRaw !== undefined && fixedDayRaw !== null;
      const existing = cpfDigits ? findEmployeeByCpf(cpfDigits, company) : null;

      upsertEmployee(
        {
          id: existing?.id,
          name,
          cpf: mapped.cpf || "",
          ctps: mapped.ctps || "",
          role: mapped.role || existing?.role || "",
          department: mapped.department || existing?.department || "",
          status: mapped.status || "Ativo",
          admissionDate: mapped.admissionDate || existing?.admissionDate || todayISO(),
          fixedDay: hasFixedDay ? String(fixedDayRaw).trim() : existing?.fixedDay || "",
          vtDaily: mapped.vtDaily,
          defaultShift: mapped.defaultShift || existing?.defaultShift || "",
          notes: mapped.notes || existing?.notes || "",
          source: "imported"
        },
        company,
        { save: false, allowCrossCompany: true }
      );

      if (existing) {
        result.updated += 1;
      }
      result.imported += 1;
    });

    if (result.imported) saveState();
    result.counts = getEmployeeCounts();
    return result;
  }

  function importHolidaysBatch(rows, options = {}) {
    const createdHolidays = [];
    const fallbackCompany = options.fallbackCompany || getPrimaryPageCompany("funcionarios");
    const mapRow = options.mapRow || ((row) => row);
    const result = { imported: 0, skipped: 0, messages: [] };
    let touched = false;

    rows.forEach((rawRow, index) => {
      const mapped = mapRow(rawRow);
      const employeeName = String(mapped.employeeName || "").trim();
      const holidayName = String(mapped.holidayName || "").trim();
      const workedDate = String(mapped.workedDate || "").trim();

      if (!employeeName) {
        result.skipped += 1;
        result.messages.push(`Linha ${index + 1}: ignorada — nome do funcionário ausente.`);
        return;
      }

      if (!holidayName || !workedDate) {
        result.skipped += 1;
        result.messages.push(`Linha ${index + 1}: ignorada — feriado ou data trabalhada ausente.`);
        return;
      }

      const company = resolveImportCompany(mapped.company, fallbackCompany);
      if (!COMPANIES.includes(company)) {
        result.skipped += 1;
        result.messages.push(`Linha ${index + 1}: empresa "${mapped.company}" não reconhecida.`);
        return;
      }

      const data = getCompanyData(company);
      const employee = findEmployeeByName(employeeName, company);
      if (!employee) {
        result.skipped += 1;
        result.messages.push(`Linha ${index + 1}: funcionário "${employeeName}" não encontrado em ${company}.`);
        return;
      }

      const dueDate = mapped.dueDate || getHolidayCompensationDueDate(workedDate);
      let compensationDate = String(mapped.compensationDate || "").trim();
      const statusText = String(mapped.status || "").toLocaleLowerCase("pt-BR");

      if (!compensationDate && (statusText.includes("compens") || statusText.includes("tirad"))) {
        compensationDate = dueDate;
      }

      if (compensationDate && !isCompensationWithinDeadline(workedDate, compensationDate)) {
        result.skipped += 1;
        result.messages.push(`Linha ${index + 1}: compensação fora do prazo de ${HOLIDAY_COMPENSATION_DAYS} dias.`);
        return;
      }

      // REGRA FIXA (2026-11-23): checada ANTES de criar o feriado, para a linha
      // recusada não deixar feriado novo vazio para trás.
      if (compensationDate) {
        const exactName = String(holidayName || "").trim();
        const conflict = findCompensationDateConflict(data, employee.id, compensationDate, {
          // mesmo critério de findOrCreateHoliday (nome exato + data)
          isSameHoliday: (h) => h.date === String(workedDate || "").trim() && h.name === exactName
        });
        if (conflict) {
          result.skipped += 1;
          result.messages.push(`Linha ${index + 1}: ${compensationDateConflictMessage(compensationDate, conflict)}`);
          return;
        }
      }

      const holiday = findOrCreateHoliday(data, holidayName, workedDate, (created) =>
        createdHolidays.push({ date: created.date, name: created.name })
      );
      const existing = holiday.workedEmployees.find((item) => item.employeeId === employee.id);

      if (existing) {
        const previousCompensation = workedLinkCompensationDate(existing);
        if (compensationDate) existing.compensationDate = compensationDate;
        if (mapped.notes) existing.note = mapped.notes;
        syncWorkedEmployeeStatus(existing, holiday.date);
        stampWorkedCompensation(existing, previousCompensation, WORKED_VIA.importacao);
      } else {
        const item = {
          employeeId: employee.id,
          compensationDate,
          note: mapped.notes || ""
        };
        syncWorkedEmployeeStatus(item, holiday.date);
        stampWorkedCompensation(item, "", WORKED_VIA.importacao);
        holiday.workedEmployees.push(item);
      }

      touched = true;
      result.imported += 1;
    });

    // 2026-11-17: feriado NOVO criado pela importação vale para todas as
    // empresas (só o registro do feriado, sem vínculos — estes ficam na
    // empresa da linha importada). Feriado de lei/CCT é comum às duas.
    createdHolidays.forEach((created) => {
      const extended = extendHolidayToCompanies(created.date, created.name, ["ambas"], { save: false });
      if (extended.changed) touched = true;
    });

    if (touched) saveState();
    return result;
  }

  function exportCurrentDataJSON() {
    return JSON.stringify(state, null, 2);
  }

  function migrateEmployeeSources() {
    COMPANIES.forEach((company) => {
      getCompanyData(company).employees.forEach((employee) => {
        if (!employee.source) {
          employee.source = isMockEmployee(employee) ? "seed" : "manual";
        }
        employee.vtDaily = ImportUtils.repairVtDailyValue(employee.vtDaily);
      });
    });
  }

  /**
   * Feriados de 2026 que precisam ficar disponíveis para vincular funcionários
   * pendentes de compensação (Pengold e Chez Pitu). Apenas ADICIONA quando o
   * feriado ainda não existe — nunca altera ou remove lançamentos existentes.
   */
  const HOLIDAY_SEED_FLAG_KEY = "chezPituHolidaySeed2026.v1";
  const HOLIDAY_SEEDS_2026 = [
    {
      slug: "semana-santa",
      name: "Semana Santa",
      date: "2026-04-03",
      type: "nacional",
      aliases: ["semana santa", "sexta-feira santa", "sexta feira santa", "sexta-feira da paixao", "paixao de cristo"]
    },
    { slug: "tiradentes", name: "Tiradentes", date: "2026-04-21", type: "nacional", aliases: ["tiradentes"] },
    { slug: "sao-jorge", name: "São Jorge", date: "2026-04-23", type: "estadual", aliases: ["sao jorge", "dia de sao jorge"] }
  ];

  function holidayNameMatchesSeed(name, seed) {
    const normalized = normalizeSearchText(name);
    return seed.aliases.some((alias) => normalized === normalizeSearchText(alias));
  }

  function companySlug(company) {
    return normalizeSearchText(company).replace(/[^a-z0-9]+/g, "-");
  }

  function seedComplianceHolidays2026() {
    try {
      if (localStorage.getItem(HOLIDAY_SEED_FLAG_KEY)) return false;
    } catch (_) {
      /* ignore */
    }

    let changed = false;
    if (!Array.isArray(state.calendarHolidays)) state.calendarHolidays = [];

    HOLIDAY_SEEDS_2026.forEach((seed) => {
      const inCalendar = state.calendarHolidays.some(
        (holiday) => String(holiday?.date || "").startsWith("2026") && holidayNameMatchesSeed(holiday?.name, seed)
      );
      if (!inCalendar && !isHolidayTombstoned(HOLIDAY_TOMBSTONE_CALENDAR_SCOPE, seed.date, seed.name)) {
        state.calendarHolidays.push({
          id: `cal-seed-2026-${seed.slug}`,
          date: seed.date,
          name: seed.name,
          type: seed.type,
          companies: ["ambas"]
        });
        changed = true;
      }

      getCompanies().forEach((company) => {
        const data = getCompanyData(company);
        if (!data) return;
        if (!Array.isArray(data.holidays)) data.holidays = [];
        const exists = data.holidays.some(
          (holiday) => String(holiday?.date || "").startsWith("2026") && holidayNameMatchesSeed(holiday?.name, seed)
        );
        if (exists) return;
        // Excluído definitivamente pelo usuário: o seed não recria.
        if (isHolidayTombstoned(company, seed.date, seed.name)) return;
        data.holidays.push({
          id: `feriado-seed-2026-${seed.slug}-${companySlug(company)}`,
          name: seed.name,
          date: seed.date,
          workedEmployees: []
        });
        changed = true;
      });
    });

    try {
      localStorage.setItem(HOLIDAY_SEED_FLAG_KEY, todayISO());
    } catch (_) {
      /* ignore */
    }

    if (changed) saveState();
    return changed;
  }

  migrateEmployeeSources();
  purgeMockEmployees();
  seedComplianceHolidays2026();

  window.AppData = {
    COMPANIES,
    PAGE_COMPANY_ALL,
    PAGE_FILTER_KEYS,
    HOLIDAY_COMPENSATION_DAYS,
    ABSENCE_TYPE_SCALE_CODES,
    getCompanies,
    registerCompany,
    getPageCompany,
    setPageCompany,
    resolveCompaniesForPage,
    getPrimaryPageCompany,
    getActiveCompany,
    setActiveCompany,
    isPageCompanyAll,
    findEmployeeRecord,
    isEmployeeActive,
    mergeEmployeesById,
    mergeRecordsById,
    getHolidayCompensationDueDate,
    isCompensationWithinDeadline,
    compensationBeforeHolidayWarning,
    getAbsenceScaleCode,
    isPadroeiraBuziosName,
    correctPadroeiraBuziosDate,
    migratePadroeiraBuziosHoliday,
    findAbsenceForDate,
    getScaleAbsenceConflict,
    getCompensationScaleConflicts,
    getPendingCoHolidaysForEmployee,
    getAvailableHolidaysForCo,
    getAvailableCoHolidayOptions,
    isWorkedEntryVisibleInHistory,
    isAutoLinkVoidedByScale,
    monthHasScaleData,
    monthUsesScaleForHolidays,
    resolveWorkedEmployeeEntry,
    isWorkedHolidayPendingInFeriadosControl,
    reconcileCoCompensationLinks,
    mergeHolidayLists,
    normalizeVacations,
    buildScaleCoHolidayIndex,
    finalizeIncomingState,
    migrateVtStorage,
    WEEK_DAYS,
    SCALE_CODES,
    VT_WORKED_CODES,
    runScaleIntegrations,
    syncFutureHolidayAutoLinks,
    WORKED_VIA,
    stampWorkedCompensation,
    findDuplicateCompensationDates,
    addDays,
    getNextMonthFirstDay,
    resolveFixedDayForDate,
    resolveShiftForDate,
    getPendingShiftChange,
    getShiftsForMonth,
    applyShiftChanges,
    getFixedDayChangeInfo,
    formatDateBR,
    diffDays,
    getCompanyData,
    ensureCompanyDataShape,
    getDaysInMonth,
    getEmployeeName,
    compareEmployeeName,
    sortEmployeesByName,
    getScaleCode,
    isWorkedScaleCode,
    isNotWorkedScaleCode,
    isVtScaleCode,
    NO_VT_WORKED_CODES,
    NOT_WORKED_SCALE_CODES,
    resolveCompanyForEmployeeWrite,
    exportCurrentDataJSON,
    findEmployeeByCpf,
    findEmployeesByCpf,
    findUnconfirmedDuplicateCpfs,
    findEmployeeByName,
    formatCpf,
    getEmployeeCounts,
    getTotalEmployeeCount,
    importEmployeesBatch,
    importHolidaysBatch,
    isBetween,
    normalizeCompanyName,
    purgeMockEmployees,
    monthKey,
    removeEmployee,
    canDeleteEmployee,
    setEmployeeStatus,
    getAuditLog,
    getEmployeeAuditLog,
    removeHoliday,
    restoreHoliday,
    removeCompanyHolidayPermanently,
    removeCalendarHolidayPermanently,
    listRegisteredHolidays,
    countHolidayLinksAllCompanies,
    removeHolidayEverywhere,
    updateHolidayEverywhere,
    clearHolidayTombstones,
    isHolidayTombstoned,
    applyHolidayTombstones,
    isWorkedLinkTombstoned,
    applyWorkedLinkTombstones,
    getActiveHolidays,
    findOrMergeDuplicateHolidays,
    deduplicateAllHolidays,
    dedupeCalendarHolidays,
    validatePadroeiraBuziosIntegrity,
    correctPadroeiraBuziosAutomatically,
    applyHolidaySeed2026,
    auditHolidayConsistency,
    getSystemVersion,
    updateHoliday,
    removeWorkedEmployeeFromHoliday,
    listDeletedArchive,
    restoreDeletedArchiveEntry,
    mergeDeletedArchives,
    DELETED_ARCHIVE_KIND_LABELS,
    RH_COLLECTIONS,
    archiveDeletion,
    recordTombstone,
    findCargoConflict,
    cargoFamilyKey,
    findCboShared,
    cboDigits,
    newId: uid,
    currentUserEmail,
    getDocLinks,
    saveDocLink,
    setLocalCacheSynced,
    isLocalCacheSynced,
    clearLocalCache,
    addManualWorkedEmployee,
    removeVacation,
    saveState,
    setManualScale,
    state,
    todayISO,
    updateCompanyInfo,
    updateCompanyLogo,
    diagnoseCompanyData,
    restoreCompanyInfoFromBackup,
    resolveCompanyCnpj,
    isMeaningfulCompanyInfo,
    COMPANY_CRITICAL_FIELDS,
    setRemoteState,
    mergeRemoteIntoLocal,
    readLocalStateSnapshot,
    now,
    setSyncClockOffset,
    getSyncClockOffset,
    holidayTombstoneKey,
    workedLinkTombstoneKey,
    measureStorageUsage,
    STORAGE_KEY,
    getManualScaleEntry,
    applyManualScaleBatch,
    SECOND_FOLGA_START,
    SUNDAY_DROPS_NEAREST_START,
    losesFolgaToSunday,
    resolveSecondFixedDayForDate,
    resolveFixedDay2ForDate,
    getSecondFixedDay: (employee) => {
      const history = normalizeSecondFixedDayHistory(employee);
      return history.length ? history[history.length - 1].day : "";
    },
    getSecondFixedDayFrom: (employee) => {
      const history = normalizeSecondFixedDayHistory(employee);
      return history.length ? history[history.length - 1].from : "";
    },
    getSecondExtraSundays: (employee) => {
      const history = normalizeSecondFixedDayHistory(employee);
      return history.length ? history[history.length - 1].extraSundays : [];
    },
    sundayOffWeeksForDate,
    cadastroSundayWeeksForDate,
    cadastroAlternatingForDate,
    monthHasFiveSundays,
    isFiveSundayAlternating,
    ALTERNATING_FIVE_SUNDAY_START,
    COVERAGE_RULE_START,
    COVERAGE_CODES,
    COVERAGE_ALERT_ONLY_CODES,
    isCoverageAlertOnly,
    COVERAGE_SEED,
    nameMatchesTokens,
    resolveCoverageCodeForDate,
    getCurrentCoverageCode,
    transferCoveragePost,
    nextSecondFolgaStart,
    carryWorkedLinkTombstones,
    setVtDeduction,
    getVtDeduction,
    getVtDeductionDisplay,
    getVtSelectedYearMonth,
    setVtSelectedYearMonth,
    getEscalaSelectedYearMonth,
    getScaleNote,
    saveScaleNote,
    mergeScaleNotes,
    setEscalaSelectedYearMonth,
    normalizeCurrencyInput,
    saveDiscountValue,
    getDiscountValue,
    formatDiscountDisplay,
    parseDiscountAmount,
    upsertEmployee,
    addVacation,
    updateVacation,
    addAbsence,
    updateAbsence,
    removeAbsence,
    addHoliday,
    syncCompanyHolidaysFromCalendarEntry,
    syncAllCalendarHolidaysToCompanies,
    extendHolidayToCompanies,
    resolveWorkedHolidayStatus,
    isWorkedLinkCompensated,
    workedLinkCompensationDate,
    COMPENSATED_LINK_LOCKED_MESSAGE,
    syncWorkedEmployeeStatus,
    linkScaleCoToHoliday,
    unlinkScaleCoFromHoliday,
    findCompensationDateConflict,
    compensationDateConflictMessage,
    getHolidayStats,
    normalizeSearchText,
    weekdayName,
    formatVtCurrency: ImportUtils.formatVtCurrency,
    formatVtInput: ImportUtils.formatVtInput,
    parseVtDaily: ImportUtils.parseVtDaily
  };

  // CORREÇÃO CRÍTICA (2026-11-17): `state` é REATRIBUÍDO quando chega dado do
  // Firebase (setRemoteState). A propriedade `state` acima guardava só o objeto
  // do carregamento da página, então tudo que lia/gravava via AppData.state
  // depois de uma sincronização (ScaleRules.addCalendarHoliday/updateCalendar-
  // Holiday, alertas, firebase-sync ao reconectar) usava um objeto ANTIGO — e a
  // gravação se perdia. Agora AppData.state sempre devolve o estado vigente.
  Object.defineProperty(window.AppData, "state", {
    configurable: true,
    enumerable: true,
    get() {
      return state;
    },
    set(next) {
      if (next && typeof next === "object") state = next;
    }
  });
})();
