(function () {
  // label: rótulo completo (pop-up de lançamento e dica do cabeçalho).
  // short: rótulo abreviado das colunas (grade de Lançamentos, Resumo e PDF).
  const LANCAMENTO_FIELDS = [
    { key: "falta",            label: "Falta (dias)",           short: "Falta",              type: "number" },
    // Desde 2026-12-01: folga trabalhada e paga em dobro (Termo Aditivo CCT
    // 2026/2027, cl. 7ª; Súmula 146/TST) — código FT na Escala.
    { key: "folgaTrabalhada",  label: "Folga Trabalhada (dias)", short: "Folga Trab.",       type: "number", integer: true },
    { key: "horaExtra",        label: "Hora Extra",             short: "H. Extra",           type: "time" },
    { key: "horaExtraNoturna", label: "Hora Extra Noturna",     short: "Hora Extra Noturna", type: "time", wide: true },
    { key: "gratificacao",     label: "Gratificação (R$)",      short: "Gratif.",            type: "number" },
    { key: "comissoes",        label: "Comissões (R$)",         short: "Comiss.",            type: "number" },
    { key: "consumoInterno",   label: "Consumo Interno (R$)",   short: "Cons. Int.",         type: "number" },
    { key: "domingoMulher",    label: "Domingo da Mulher (R$)", short: "Dom. Mulher",        type: "number" },
    { key: "adNoturno",        label: "Ad. Noturno",            short: "Ad. Not.",           type: "time" },
    { key: "vales",            label: "Vales (R$)",             short: "Vales",              type: "number" }
  ];

  // Cabeçalho de coluna: rótulo curto, com o nome completo como dica (title).
  function columnHeader(f, className) {
    var cls = (className || "") + (f.wide ? " col-wide" : "");
    return '<th' + (cls.trim() ? ' class="' + cls.trim() + '"' : '') +
      ' title="' + App.escapeHTML(f.label) + '">' + f.short + '</th>';
  }

  // Normaliza um campo de horas no formato HH:MM aceitando de 00:00 até 200:00.
  // Aceita entradas como "8", "8:30", "120:00", "200:00". Retorna a string
  // normalizada "HH:MM" ou null quando o valor for inválido.
  var HORA_MAXIMA = 200;
  function normalizeHora(raw) {
    if (raw == null) return "00:00";
    var s = String(raw).trim();
    if (!s) return "00:00";
    var m = s.match(/^(\d{1,3})(?::(\d{1,2}))?$/);
    if (!m) return null;
    var h = parseInt(m[1], 10);
    var min = m[2] != null ? parseInt(m[2], 10) : 0;
    if (isNaN(h) || isNaN(min)) return null;
    if (min > 59) return null;
    if (h > HORA_MAXIMA || (h === HORA_MAXIMA && min > 0)) return null;
    return String(h).padStart(2, "0") + ":" + String(min).padStart(2, "0");
  }

  // Máscara de digitação para campos de horas (padrão HHH:MM, até 200:00).
  // Regra única: os 2 últimos dígitos viram minutos e o restante (até 3 dígitos)
  // vira horas. Ex.: "1030" -> "10:30", "20000" -> "200:00", "030" -> "0:30",
  // "17845" -> "178:45". Se o usuário digitar o ":" manualmente, ele é respeitado;
  // e se continuar digitando além dos 2 minutos, os dígitos "transbordam" para as
  // horas (permite chegar a 3 dígitos de hora sem perder o que foi digitado).
  function maskHora(value) {
    var s = String(value || "");
    var idx = s.indexOf(":");
    if (idx >= 0) {
      var hhRaw = s.slice(0, idx).replace(/\D/g, "");
      var mmRaw = s.slice(idx + 1).replace(/\D/g, "");
      if (mmRaw.length <= 2) return hhRaw.slice(0, 3) + ":" + mmRaw;
      // Transbordo: reflui todos os dígitos com os 2 últimos como minutos.
      var all = (hhRaw + mmRaw).slice(0, 5);
      return all.slice(0, all.length - 2) + ":" + all.slice(-2);
    }
    var digits = s.replace(/\D/g, "");
    if (digits.length <= 2) return digits;
    digits = digits.slice(0, 5);
    return digits.slice(0, digits.length - 2) + ":" + digits.slice(-2);
  }

  // Converte "HH:MM" (ou só horas) em minutos; usado para somar totais.
  function horaToMinutes(val) {
    var s = String(val || "").trim();
    if (!s) return 0;
    var m = s.match(/^(\d{1,4})(?::(\d{1,2}))?$/);
    if (!m) return 0;
    return parseInt(m[1], 10) * 60 + (m[2] != null ? parseInt(m[2], 10) : 0);
  }

  function minutesToHora(total) {
    if (!total) return "—";
    var h = Math.floor(total / 60);
    var mm = total % 60;
    return h + ":" + String(mm).padStart(2, "0");
  }

  // Soma cada coluna sobre os funcionários exibidos: horas em HH:MM, valores em R$.
  function computeTotals(employees, lancMap) {
    var totals = {};
    LANCAMENTO_FIELDS.forEach(function (f) {
      var acc = 0;
      employees.forEach(function (emp) {
        var lanc = lancMap[emp.id];
        if (!lanc) return;
        if (f.type === "time") {
          acc += horaToMinutes(lanc[f.key]);
        } else {
          acc += parseFloat(lanc[f.key]) || 0;
        }
      });
      totals[f.key] = f.type === "time" ? minutesToHora(acc) : f.integer ? formatInteger(acc) : formatMoney(acc);
    });
    return totals;
  }

  function getLancamentos(company, yearMonth) {
    var data = AppData.getCompanyData(company);
    if (!data.contadorLancamentos) data.contadorLancamentos = {};
    if (!data.contadorLancamentos[yearMonth]) data.contadorLancamentos[yearMonth] = [];
    return data.contadorLancamentos[yearMonth];
  }

  function saveLancamento(company, yearMonth, lancamento) {
    var data = AppData.getCompanyData(company);
    if (!data.contadorLancamentos) data.contadorLancamentos = {};
    if (!data.contadorLancamentos[yearMonth]) data.contadorLancamentos[yearMonth] = [];

    // Carimbo de versão: permite que a sincronização em tempo real resolva
    // conflitos por "mais recente vence" (ver mergeLancamentosMaps em data.js).
    // Sem ele, o merge "prefere local" descartava a edição remota em outros PCs.
    lancamento.updatedAt = AppData.now();

    var existing = data.contadorLancamentos[yearMonth].findIndex(function (l) {
      return l.employeeId === lancamento.employeeId;
    });

    if (existing >= 0) {
      data.contadorLancamentos[yearMonth][existing] = lancamento;
    } else {
      data.contadorLancamentos[yearMonth].push(lancamento);
    }

    AppData.saveState();
  }

  // Sem gatilho na interface desde a retirada da coluna "Ações" (a edição passa
  // a ser feita pelo pop-up "+ Lançamento"). Mantida para uso programático /
  // recuperação, jamais chamada automaticamente.
  function deleteLancamento(company, yearMonth, employeeId) {
    var data = AppData.getCompanyData(company);
    if (!data.contadorLancamentos || !data.contadorLancamentos[yearMonth]) return;
    data.contadorLancamentos[yearMonth] = data.contadorLancamentos[yearMonth].filter(function (l) {
      return l.employeeId !== employeeId;
    });
    AppData.saveState();
  }

  function getEmployeesForCompany(company) {
    var data = AppData.getCompanyData(company);
    if (!data || !data.employees) return [];
    return data.employees
      .filter(function (e) { return AppData.isEmployeeActive(e); })
      .sort(function (a, b) { return (a.name || "").localeCompare(b.name || "", "pt-BR"); });
  }

  // ── Folgas trabalhadas (FT) lidas da Escala — somente leitura ──────────────
  // Fonte: AppData.getScaleCode (mesma da grade da Escala). "FP" é o nome
  // antigo do código (versão 20261201.01). Datas fora da regra da cl. 7ª
  // (fora da Alta Temporada ou 2ª FT da mesma semana) vêm em `foraDaRegra`:
  // continuam sendo folga trabalhada a pagar, só não contam no total de folgas.
  var FT_CODES = { FT: true, FP: true };

  function monthDates(yearMonth) {
    var parts = String(yearMonth).split("-");
    var last = new Date(Date.UTC(Number(parts[0]), Number(parts[1]), 0)).getUTCDate();
    var list = [];
    for (var d = 1; d <= last; d++) list.push(yearMonth + "-" + String(d).padStart(2, "0"));
    return list;
  }

  function getFolgasTrabalhadas(company, yearMonth) {
    var result = {};
    if (!window.AppData || typeof AppData.getScaleCode !== "function") return result;
    var data = AppData.getCompanyData(company);
    if (!data || !data.employees) return result;
    var dates = monthDates(yearMonth);
    var codeOf = function (emp, date) {
      try { return String(AppData.getScaleCode(emp, date, data) || "").trim(); } catch (e) { return ""; }
    };
    data.employees.forEach(function (emp) {
      var ft = dates.filter(function (date) { return FT_CODES[codeOf(emp, date)]; });
      if (!ft.length) return;
      var foraDaRegra = [];
      if (window.Scale5x2 && typeof Scale5x2.evaluateFlexMonth === "function") {
        try {
          foraDaRegra = Scale5x2.evaluateFlexMonth(emp, yearMonth, codeOf).ignoredPaidFolgas || [];
        } catch (e) { foraDaRegra = []; }
      }
      result[emp.id] = { employeeId: emp.id, name: emp.name || emp.id, dates: ft, foraDaRegra: foraDaRegra };
    });
    return result;
  }

  function formatDayMonth(iso) {
    var p = String(iso).split("-");
    return p[2] + "/" + p[1];
  }

  // Situação do lançamento frente à Escala: confere / diverge / não lançado.
  function folgaTrabalhadaStatus(qtdEscala, lancado) {
    var l = parseFloat(lancado) || 0;
    if (!qtdEscala && !l) return "";
    if (!l) return "nao-lancado";
    return l === qtdEscala ? "confere" : "diverge";
  }

  var FT_STATUS_LABEL = { confere: "Confere", diverge: "Diverge da Escala", "nao-lancado": "Não lançado" };

  // Linhas do relatório: quem tem FT na Escala e/ou Folga Trabalhada lançada.
  function folgaTrabalhadaRows(company, yearMonth) {
    var escala = getFolgasTrabalhadas(company, yearMonth);
    var lancMap = buildLancamentoMap(company, yearMonth);
    var ids = Object.keys(escala);
    Object.keys(lancMap).forEach(function (id) {
      if ((parseFloat(lancMap[id].folgaTrabalhada) || 0) && ids.indexOf(id) < 0) ids.push(id);
    });
    return ids.map(function (id) {
      var e = escala[id];
      var qtd = e ? e.dates.length : 0;
      var lancado = lancMap[id] ? parseFloat(lancMap[id].folgaTrabalhada) || 0 : 0;
      return {
        employeeId: id,
        name: e ? e.name : getEmployeeName(company, id),
        qtdEscala: qtd,
        dates: e ? e.dates : [],
        foraDaRegra: e ? e.foraDaRegra : [],
        lancado: lancado,
        status: folgaTrabalhadaStatus(qtd, lancado)
      };
    }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), "pt-BR"); });
  }

  function renderFolgaTrabalhadaDates(row) {
    if (!row.dates.length) return "—";
    return row.dates.map(function (d) {
      return row.foraDaRegra.indexOf(d) >= 0 ? formatDayMonth(d) + "*" : formatDayMonth(d);
    }).join(", ");
  }

  // Relatório "Folgas trabalhadas (FT)" — aba Resumo e PDF.
  function renderFolgaTrabalhadaReport(company, yearMonth, forPrint) {
    var rows = folgaTrabalhadaRows(company, yearMonth);
    var title = "Folgas trabalhadas (FT) — " + getMonthName(yearMonth);
    if (!rows.length) {
      return forPrint ? "" :
        '<section class="ft-report"><h4>' + title + '</h4>' +
        '<p class="ft-report-empty">Nenhuma folga trabalhada (FT) na Escala nem lançada neste mês.</p></section>';
    }
    var anyFora = rows.some(function (r) { return r.foraDaRegra.length; });
    var body = rows.map(function (r) {
      return '<tr class="ft-row ft-' + (r.status || "vazio") + '">' +
        '<td class="' + (forPrint ? "resumo-print-name" : "cell-name") + '">' + App.escapeHTML(App.formatDisplayName(r.name)) + '</td>' +
        '<td class="cell-number">' + (r.qtdEscala || "—") + '</td>' +
        '<td class="ft-dates">' + renderFolgaTrabalhadaDates(r) + '</td>' +
        '<td class="cell-number">' + formatInteger(r.lancado) + '</td>' +
        '<td class="ft-status">' + (FT_STATUS_LABEL[r.status] || "—") + '</td>' +
      '</tr>';
    }).join("");
    var totalEscala = rows.reduce(function (acc, r) { return acc + r.qtdEscala; }, 0);
    var totalLancado = rows.reduce(function (acc, r) { return acc + r.lancado; }, 0);
    return '<section class="ft-report' + (forPrint ? " ft-report-print" : "") + '">' +
      '<h4>' + title + '</h4>' +
      '<p class="ft-report-note">Pagamento em dobro na folha do próprio mês (Termo Aditivo CCT 2026/2027, cl. 7ª; Súmula 146/TST).</p>' +
      '<table class="' + (forPrint ? "resumo-print-table" : "data-table contador-table") + ' ft-report-table">' +
        '<thead><tr><th>Funcionário</th><th>Na Escala (dias)</th><th>Datas</th><th>Lançado (dias)</th><th>Situação</th></tr></thead>' +
        '<tbody>' + body + '</tbody>' +
        '<tfoot><tr class="' + (forPrint ? "resumo-print-total" : "resumo-total-row") + '"><td>Total</td><td class="cell-number">' + (totalEscala || "—") + '</td><td></td><td class="cell-number">' + formatInteger(totalLancado) + '</td><td></td></tr></tfoot>' +
      '</table>' +
      (anyFora ? '<p class="ft-report-note">* Fora da regra da cl. 7ª (antes de 16/12/2026, depois de 31/03/2027 ou 2ª FT da mesma semana): é folga trabalhada a pagar, mas não conta no total de folgas do mês.</p>' : '') +
    '</section>';
  }

  // Aviso na sub-aba Lançamentos: FT na Escala sem lançamento ou divergente.
  function renderFolgaTrabalhadaPendencias(company, yearMonth) {
    var pend = folgaTrabalhadaRows(company, yearMonth).filter(function (r) {
      return r.status === "nao-lancado" || r.status === "diverge";
    });
    if (!pend.length) return "";
    var items = pend.map(function (r) {
      return '<li><strong>' + App.escapeHTML(App.formatDisplayName(r.name)) + '</strong> — Escala: ' + r.qtdEscala +
        ' FT (' + renderFolgaTrabalhadaDates(r) + '); lançado: ' + (r.lancado || 0) + '</li>';
    }).join("");
    return '<div class="ft-pendencias"><strong>Folga trabalhada (FT) a conferir:</strong> a Escala tem folgas trabalhadas diferentes do lançado neste mês. Abra "+ Lançamento" para lançar.<ul>' + items + '</ul></div>';
  }

  function getEmployeeName(company, employeeId) {
    var data = AppData.getCompanyData(company);
    if (!data || !data.employees) return employeeId;
    var emp = data.employees.find(function (e) { return e.id === employeeId; });
    return emp ? (emp.name || employeeId) : employeeId;
  }

  function currentYearMonth() {
    return AppData.monthKey ? AppData.monthKey() : new Date().toISOString().slice(0, 7);
  }

  function formatMoney(val) {
    var n = parseFloat(val);
    if (isNaN(n) || n === 0) return "—";
    return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatInteger(val) {
    var n = parseFloat(val);
    if (isNaN(n) || n === 0) return "—";
    return String(Math.round(n * 100) / 100).replace(".", ",");
  }

  function formatCellValue(val, field) {
    if (field.integer) return formatInteger(val);
    if (field.type === "time") {
      if (!val || val === "0" || val === 0) return "—";
      return String(val);
    }
    return formatMoney(val);
  }

  // withDecimo: só na sub-aba Líquidos, a partir de DECIMO_INICIO_ANO, inclui
  // "Novembro 13" (13º 1ª parcela) e "Dezembro 13" (2ª parcela) após o mês.
  function renderMonthSelector(selectedYM, withDecimo) {
    var parts = selectedYM.split("-");
    var year = parseInt(parts[0]);
    var selectedVal = parts.slice(1).join("-");

    var months = [
      "Janeiro","Fevereiro","Março","Abril","Maio","Junho",
      "Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"
    ];

    function opt(val, label, title) {
      return '<option value="' + val + '"' + (val === selectedVal ? " selected" : "") +
        (title ? ' title="' + title + '"' : "") + '>' + label + '</option>';
    }
    var monthOpts = months.map(function (m, i) {
      var val = String(i + 1).padStart(2, "0");
      var html = opt(val, m);
      if (withDecimo && year >= DECIMO_INICIO_ANO) {
        Object.keys(DECIMO_PERIODOS).forEach(function (key) {
          var d = DECIMO_PERIODOS[key];
          if (d.mes === val) html += opt(key, d.label, "13º salário — " + d.parcela);
        });
      }
      return html;
    }).join("");

    var yearOpts = "";
    for (var y = year - 2; y <= year + 2; y++) {
      yearOpts += '<option value="' + y + '"' + (y === year ? " selected" : "") + '>' + y + '</option>';
    }

    return '<div class="contador-period">' +
      '<select id="contadorMonth" class="field-select">' + monthOpts + '</select>' +
      '<select id="contadorYear" class="field-select">' + yearOpts + '</select>' +
      '</div>';
  }

  // Um registro só conta como "funcionário com lançamento no mês" quando tem
  // ao menos um valor preenchido: tudo zerado (ou "00:00") é ausência de
  // lançamento, e a grade da sub-aba Lançamentos não deve exibi-lo. O dado
  // continua gravado — some apenas da tela.
  function hasAnyValue(lanc) {
    if (!lanc) return false;
    return LANCAMENTO_FIELDS.some(function (f) {
      var val = lanc[f.key];
      if (f.type === "time") return Boolean(val) && val !== "00:00";
      return (parseFloat(val) || 0) !== 0;
    });
  }

  // Linhas da sub-aba Lançamentos: só quem tem lançamento no mês, na MESMA
  // ordem alfabética da aba Resumo (localeCompare pt-BR sobre o nome oficial).
  // Usa slice() antes de ordenar — o array devolvido por getLancamentos é o
  // próprio dado gravado e não pode ser reordenado no lugar.
  function getLancamentosParaGrade(company, yearMonth) {
    return getLancamentos(company, yearMonth)
      .filter(hasAnyValue)
      .slice()
      .sort(function (a, b) {
        return getEmployeeName(company, a.employeeId)
          .localeCompare(getEmployeeName(company, b.employeeId), "pt-BR");
      });
  }

  function renderLancamentosTable(company, yearMonth) {
    var lancamentos = getLancamentosParaGrade(company, yearMonth);

    if (!lancamentos.length) {
      return '<div class="empty-state"><strong>Nenhum lançamento neste mês.</strong>' +
        '<span>Clique em "+ Lançamento" para adicionar.</span></div>';
    }

    var headerCells = '<th>Funcionário</th>';
    LANCAMENTO_FIELDS.forEach(function (f) {
      headerCells += columnHeader(f);
    });

    var rows = lancamentos.map(function (l) {
      var name = App.formatDisplayName(getEmployeeName(company, l.employeeId));
      var cells = '<td class="cell-name">' + App.escapeHTML(name) + '</td>';
      LANCAMENTO_FIELDS.forEach(function (f) {
        cells += '<td class="cell-number">' + formatCellValue(l[f.key], f) + '</td>';
      });
      return '<tr>' + cells + '</tr>';
    }).join("");

    return '<div class="table-scroll"><table class="data-table contador-table">' +
      '<thead><tr>' + headerCells + '</tr></thead>' +
      '<tbody>' + rows + '</tbody>' +
      '</table></div>';
  }

  // Mapa employeeId -> lancamento do mes: base para preencher o pop-up com o
  // que ja esta registrado no periodo selecionado na barra de ferramentas.
  function buildLancamentoMap(company, yearMonth) {
    var map = {};
    getLancamentos(company, yearMonth).forEach(function (l) {
      if (l && l.employeeId) map[l.employeeId] = l;
    });
    return map;
  }

  // Valor do lancamento pronto para o input (0 e vazio viram campo em branco).
  function fieldInputValue(lancamento, f) {
    if (!lancamento) return "";
    var val = lancamento[f.key];
    // "00:00" e 0 são ausência de lançamento: o campo aparece em branco (ao
    // salvar, normalizeHora devolve "00:00" para o campo vazio).
    if (f.type === "time") return val && val !== "00:00" ? String(val) : "";
    if (val === 0 || val == null || val === "") return "";
    return String(val);
  }

  function renderPopupFields(company, yearMonth, lancMap, selectedId) {
    var employees = getEmployeesForCompany(company);
    var selected = selectedId ? lancMap[selectedId] : null;
    var empOptions = '<option value="">— Selecione —</option>' +
      employees.map(function (e) {
        var sel = selectedId === e.id ? " selected" : "";
        var marca = lancMap[e.id] ? " •" : "";
        return '<option value="' + e.id + '"' + sel + '>' + App.formatDisplayName(e.name) + marca + '</option>';
      }).join("");

    var fieldsHTML = LANCAMENTO_FIELDS.map(function (f) {
      var val = fieldInputValue(selected, f);
      if (f.key === "folgaTrabalhada") {
        return '<label class="popup-field">' + f.label +
          '<input type="number" step="1" min="0" name="' + f.key + '" value="' + val + '" placeholder="0">' +
          '<span class="popup-hint" id="ftEscalaHint">Selecione o funcionário para ver as folgas trabalhadas (FT) da Escala.</span>' +
          '</label>';
      }
      if (f.type === "time") {
        var timeVal = val || "";
        return '<label class="popup-field">' + f.label +
          '<input type="text" inputmode="numeric" class="hora-input" name="' + f.key + '" value="' + timeVal + '"' +
          ' placeholder="HHH:MM (até 200:00)" title="Digite os minutos no final — ex.: 1030 = 10:30, 17845 = 178:45, 20000 = 200:00" maxlength="7" autocomplete="off">' +
          '<span class="popup-hint">Digite os números (minutos no final): 1030 = 10:30, 17845 = 178:45 — máximo 200:00</span>' +
          '</label>';
      }
      return '<label class="popup-field">' + f.label +
        '<input type="number" step="any" min="0" name="' + f.key + '" value="' + val + '" placeholder="0">' +
        '</label>';
    }).join("");

    return '<div class="popup-overlay" id="lancamentoPopup">' +
      '<div class="popup-card">' +
        '<div class="popup-header">' +
          '<h3>Lançamento — ' + getMonthName(yearMonth) + '</h3>' +
          '<button class="popup-close" id="popupClose" type="button">✕</button>' +
        '</div>' +
        '<form id="lancamentoForm" class="popup-form">' +
          '<p class="popup-hint">Selecione o funcionário para ver e editar o que já está lançado em ' +
            getMonthName(yearMonth) + '. O sinal • marca quem já possui lançamento no mês. ' +
            'Salvar altera apenas o funcionário selecionado.</p>' +
          '<label class="popup-field">Funcionário' +
            '<select id="popupEmployee" name="employeeId" required>' + empOptions + '</select>' +
          '</label>' +
          '<div class="popup-grid">' + fieldsHTML + '</div>' +
          '<div class="popup-actions">' +
            '<button type="button" class="btn btn-cancel" id="popupCancel">Cancelar</button>' +
            '<button type="submit" class="btn btn-primary">Salvar</button>' +
          '</div>' +
        '</form>' +
      '</div>' +
    '</div>';
  }

  function openPopup(container, company, yearMonth) {
    var existing = document.getElementById("lancamentoPopup");
    if (existing) existing.remove();

    var lancMap = buildLancamentoMap(company, yearMonth);

    document.body.insertAdjacentHTML("beforeend", renderPopupFields(company, yearMonth, lancMap, ""));

    var popup = document.getElementById("lancamentoPopup");
    var form = document.getElementById("lancamentoForm");
    var employeeSelect = document.getElementById("popupEmployee");

    function closePopup() { popup.remove(); }

    // Espelha no formulario o lancamento ja registrado no mes para o funcionario.
    function fillFields(lanc) {
      LANCAMENTO_FIELDS.forEach(function (f) {
        var input = form.querySelector('[name="' + f.key + '"]');
        if (input) input.value = fieldInputValue(lanc, f);
      });
    }

    // Folga trabalhada: mostra o que a Escala tem (FT) e, se o campo ainda não
    // foi lançado, já sugere a quantidade — o operador confere e salva.
    var ftEscala = getFolgasTrabalhadas(company, yearMonth);
    function showFtHint(empId, lanc) {
      var hint = document.getElementById("ftEscalaHint");
      var input = form.querySelector('[name="folgaTrabalhada"]');
      if (!hint || !input) return;
      if (!empId) {
        hint.textContent = "Selecione o funcionário para ver as folgas trabalhadas (FT) da Escala.";
        return;
      }
      var e = ftEscala[empId];
      if (!e) {
        hint.textContent = "Escala do mês: nenhuma folga trabalhada (FT).";
        return;
      }
      hint.textContent = "Escala do mês: " + e.dates.length + " folga(s) trabalhada(s) (FT) — " +
        renderFolgaTrabalhadaDates({ dates: e.dates, foraDaRegra: e.foraDaRegra }) + ".";
      var jaLancado = lanc && (parseFloat(lanc.folgaTrabalhada) || 0);
      if (!jaLancado && !input.value) {
        input.value = String(e.dates.length);
        hint.textContent += " Sugerido da Escala — confira e salve.";
      }
    }

    employeeSelect.addEventListener("change", function () {
      var lanc = lancMap[employeeSelect.value] || null;
      fillFields(lanc);
      showFtHint(employeeSelect.value, lanc);
    });

    // Máscara de digitação dos campos de horas (insere ":" automaticamente).
    form.querySelectorAll(".hora-input").forEach(function (input) {
      input.addEventListener("input", function () {
        input.value = maskHora(input.value);
      });
      input.addEventListener("blur", function () {
        var norm = normalizeHora(input.value);
        if (norm !== null) input.value = norm;
      });
    });

    document.getElementById("popupClose").addEventListener("click", closePopup);
    document.getElementById("popupCancel").addEventListener("click", closePopup);
    popup.addEventListener("click", function (e) {
      if (e.target === popup) closePopup();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var empId = employeeSelect.value;
      if (!empId) {
        App.toast("Selecione um funcionário.", "warning");
        return;
      }

      // Merge sobre o registro existente: os campos fora do formulário (ex.:
      // updatedAt e dados legados) são preservados, e os lançamentos dos demais
      // funcionários do mês nunca são tocados.
      var atual = lancMap[empId];
      var record = atual ? Object.assign({}, atual) : {};
      record.employeeId = empId;
      var erroCampo = null;
      LANCAMENTO_FIELDS.forEach(function (f) {
        var input = form.querySelector('[name="' + f.key + '"]');
        if (f.type === "time") {
          var norm = normalizeHora(input ? input.value : "");
          if (norm === null) {
            if (!erroCampo) erroCampo = f.label;
            return;
          }
          record[f.key] = norm;
        } else {
          record[f.key] = input ? parseFloat(input.value) || 0 : 0;
        }
      });

      if (erroCampo) {
        App.toast('Valor inválido em "' + erroCampo + '". Use o formato HH:MM (de 00:00 até 200:00).', "warning");
        return;
      }

      // Fase 2 — empresa definida pela aba ativa, nunca por seletor do pop-up.
      // Grava na mesma empresa de onde a lista e os valores foram lidos.
      saveLancamento(company, yearMonth, record);
      App.toast("Lançamento salvo.", "success");

      // Recarrega o mês e mantém o funcionário selecionado com os valores gravados.
      lancMap = buildLancamentoMap(company, yearMonth);
      renderContent(container, yearMonth);
      fillFields(lancMap[empId] || null);
      Array.prototype.forEach.call(employeeSelect.options, function (opt) {
        if (opt.value === empId && opt.textContent.slice(-2) !== " •") {
          opt.textContent += " •";
        }
      });
    });
  }

  // ── Líquidos do contracheque (desde 2026-12-04) ─────────────────────────────
  // Valor líquido de cada funcionário no mês, por empresa:
  // companies[x].contadorLiquidos = { "aaaa-mm": [{ employeeId, valor, updatedAt }] }.
  // Mesmo formato de contadorLancamentos (merge newer-wins por funcionário).
  // Valor apagado vira 0 com carimbo novo (nunca some o registro nem vai null).

  // 13º salário (desde 2026-12-06): a partir de 2026, cada ano ganha dois
  // períodos próprios nos Líquidos, gravados no mesmo mapa contadorLiquidos:
  //   "aaaa-13-1" = 1ª parcela, exibida como "Novembro 13";
  //   "aaaa-13-2" = 2ª parcela, exibida como "Dezembro 13".
  // Não colidem com "aaaa-mm" (meses normais ficam intactos). A folha do
  // período segue a do mês de referência (novembro / dezembro).
  var DECIMO_INICIO_ANO = 2026;
  var DECIMO_PERIODOS = {
    "13-1": { mes: "11", label: "Novembro 13", parcela: "1ª parcela" },
    "13-2": { mes: "12", label: "Dezembro 13", parcela: "2ª parcela" }
  };

  function decimoInfo(period) {
    var m = /^(\d{4})-(13-[12])$/.exec(String(period || ""));
    if (!m || Number(m[1]) < DECIMO_INICIO_ANO) return null;
    return Object.assign({ ano: m[1], key: m[2] }, DECIMO_PERIODOS[m[2]]);
  }

  // Período dos Líquidos → mês "aaaa-mm" que define quem está na folha.
  function payrollMonth(period) {
    var d = decimoInfo(period);
    return d ? d.ano + "-" + d.mes : period;
  }

  function isLiquidoPeriod(period) {
    return /^\d{4}-\d{2}$/.test(String(period)) || Boolean(decimoInfo(period));
  }

  // Data ISO (aaaa-mm-dd) ou dd/mm/aaaa → "aaaa-mm"; vazio quando não lê.
  function monthOfDate(value) {
    var s = String(value || "").trim();
    var iso = s.match(/^(\d{4})-(\d{2})/);
    if (iso) return iso[1] + "-" + iso[2];
    var br = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (br) return br[3] + "-" + String(br[2]).padStart(2, "0");
    return "";
  }

  // Funcionário entra na folha do mês quando: admissão até o mês (admitido
  // depois não aparece) e, se inativo, desligado no próprio mês ou depois
  // (mesma regra da Escala: legado sem data usa o mês corrente como limite).
  function isOnPayrollForMonth(emp, yearMonth) {
    if (!emp) return false;
    yearMonth = payrollMonth(yearMonth);
    var adm = monthOfDate(emp.admissionDate);
    if (adm && adm > yearMonth) return false;
    if (AppData.isEmployeeActive(emp)) return true;
    var limit = monthOfDate(emp.deactivatedAt) || AppData.todayISO().slice(0, 7);
    return yearMonth <= limit;
  }

  function getLiquidosList(company, yearMonth) {
    var data = AppData.getCompanyData(company);
    var map = data && data.contadorLiquidos;
    return map && Array.isArray(map[yearMonth]) ? map[yearMonth] : [];
  }

  function buildLiquidoMap(company, yearMonth) {
    var map = {};
    getLiquidosList(company, yearMonth).forEach(function (l) {
      if (l && l.employeeId) map[l.employeeId] = l;
    });
    return map;
  }

  // Grava só o funcionário informado; os demais do mês não são tocados.
  function saveLiquido(company, yearMonth, employeeId, valor) {
    var data = AppData.getCompanyData(company);
    if (!data || !employeeId || !isLiquidoPeriod(yearMonth)) return false;
    if (!data.contadorLiquidos || typeof data.contadorLiquidos !== "object") data.contadorLiquidos = {};
    if (!Array.isArray(data.contadorLiquidos[yearMonth])) data.contadorLiquidos[yearMonth] = [];
    var list = data.contadorLiquidos[yearMonth];
    var n = Math.round((Number(valor) || 0) * 100) / 100;
    if (!isFinite(n) || n < 0) n = 0;
    var idx = list.findIndex(function (l) { return l && l.employeeId === employeeId; });
    if (idx >= 0 && (Number(list[idx].valor) || 0) === n) return false;
    var record = Object.assign({}, idx >= 0 ? list[idx] : {}, {
      employeeId: employeeId,
      valor: n,
      updatedAt: AppData.now()
    });
    if (idx >= 0) list[idx] = record; else list.push(record);
    AppData.saveState();
    return true;
  }

  // Linhas do mês: quem está na folha do mês + quem já tem valor gravado
  // (valor registrado nunca some da tela, mesmo fora da regra).
  function liquidoRows(company, yearMonth) {
    var data = AppData.getCompanyData(company);
    var employees = (data && data.employees) || [];
    var valMap = buildLiquidoMap(company, yearMonth);
    return employees.filter(function (emp) {
      if (isOnPayrollForMonth(emp, yearMonth)) return true;
      return Boolean(valMap[emp.id] && Number(valMap[emp.id].valor));
    }).map(function (emp) {
      var l = valMap[emp.id];
      return {
        employeeId: emp.id,
        name: emp.name || emp.id,
        role: emp.role || "",
        valor: l ? Number(l.valor) || 0 : 0,
        foraDaRegra: !isOnPayrollForMonth(emp, yearMonth),
        inativo: !AppData.isEmployeeActive(emp)
      };
    }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), "pt-BR"); });
  }

  function liquidoTotal(rows) {
    return Math.round(rows.reduce(function (acc, r) { return acc + (Number(r.valor) || 0); }, 0) * 100) / 100;
  }

  function formatBRL(n) {
    return "R$ " + (Number(n) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  // Aceita "1.234,56", "1234,56", "1234.56" e "1234". Vazio = 0. Inválido = null.
  function parseMoneyInput(raw) {
    var s = String(raw == null ? "" : raw).trim().replace(/^R\$\s*/i, "");
    if (!s) return 0;
    if (s.indexOf(",") >= 0) s = s.replace(/\./g, "").replace(",", ".");
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
    return Number(s);
  }

  function moneyInputValue(n) {
    var v = Number(n) || 0;
    return v ? v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "";
  }

  function renderLiquidosTabContent(company, yearMonth) {
    var rows = liquidoRows(company, yearMonth);
    if (!rows.length) {
      return '<div class="empty-state"><strong>Nenhum funcionário na folha de ' + getMonthName(yearMonth) +
        ' em ' + App.escapeHTML(company) + '.</strong></div>';
    }
    var lancados = rows.filter(function (r) { return r.valor; }).length;
    var body = rows.map(function (r) {
      var marca = r.foraDaRegra
        ? ' <span class="liquido-tag" title="Fora da folha deste mês pela admissão/desligamento; aparece porque já tem valor gravado">fora do mês</span>'
        : (r.inativo ? ' <span class="liquido-tag">inativo</span>' : "");
      return '<tr data-liquido-row="' + App.escapeHTML(r.employeeId) + '">' +
        '<td class="cell-name">' + App.escapeHTML(App.formatDisplayName(r.name)) + marca + '</td>' +
        '<td>' + App.escapeHTML(r.role || "—") + '</td>' +
        '<td class="cell-number">' +
          '<input type="text" inputmode="decimal" class="liquido-input" data-liquido-input="' + App.escapeHTML(r.employeeId) + '"' +
          ' value="' + moneyInputValue(r.valor) + '" placeholder="0,00" autocomplete="off" aria-label="Valor líquido de ' + App.escapeHTML(r.name) + '">' +
        '</td>' +
      '</tr>';
    }).join("");
    return '<p class="help-text liquidos-help">Valor líquido do contracheque de ' + getMonthName(yearMonth) +
      '. Aparecem só os funcionários admitidos até o mês (e não desligados antes dele). Cada valor é salvo ao sair do campo.</p>' +
      '<div class="table-scroll"><table class="data-table contador-table liquidos-table">' +
        '<thead><tr><th>Funcionário</th><th>Função</th><th class="cell-number">Valor líquido (R$)</th></tr></thead>' +
        '<tbody>' + body + '</tbody>' +
        '<tfoot><tr class="resumo-total-row"><td>Total (' + rows.length + ' funcionários; ' +
          '<span id="liquidosLancados">' + lancados + '</span> lançados)</td><td></td>' +
          '<td class="cell-number" id="liquidosTotal">' + formatBRL(liquidoTotal(rows)) + '</td></tr></tfoot>' +
      '</table></div>';
  }

  function renderLiquidosPrintArea(company, yearMonth) {
    var rows = liquidoRows(company, yearMonth);
    var info = getCompanyInfo(company);
    var legalName = info.legalName || company;
    var cnpj = info.cnpj || "";
    var logoHTML = info.logoDataUrl ? '<img src="' + info.logoDataUrl + '" alt="Logo" class="resumo-print-logo">' : "";
    var body = rows.map(function (r, i) {
      return '<tr><td>' + (i + 1) + '</td>' +
        '<td class="resumo-print-name">' + App.escapeHTML(App.formatDisplayName(r.name)) + '</td>' +
        '<td>' + App.escapeHTML(r.role || "—") + '</td>' +
        '<td class="liquido-print-valor">' + (r.valor ? formatBRL(r.valor) : "—") + '</td></tr>';
    }).join("");
    return '<div class="resumo-print-area liquidos-print-area">' +
      '<div class="resumo-print-header">' +
        '<div class="resumo-print-left">' +
          '<span class="resumo-print-title">Valores Líquidos dos Contracheques</span>' +
          '<p class="resumo-print-month">Mês: ' + getMonthName(yearMonth) + '</p>' +
          '<p class="resumo-print-company">' + App.escapeHTML(legalName) + '</p>' +
          (cnpj ? '<p class="resumo-print-cnpj">CNPJ: ' + App.escapeHTML(cnpj) + '</p>' : '') +
        '</div>' +
        '<div class="resumo-print-right">' + logoHTML + '</div>' +
      '</div>' +
      '<table class="resumo-print-table liquidos-print-table">' +
        '<thead><tr><th>#</th><th class="resumo-print-name">Funcionário</th><th>Função</th><th>Valor líquido</th></tr></thead>' +
        '<tbody>' + body + '</tbody>' +
        '<tfoot><tr class="resumo-print-total"><td></td><td class="resumo-print-name resumo-print-total-label">Total (' + rows.length + ' funcionários)</td><td></td>' +
          '<td class="liquido-print-valor">' + formatBRL(liquidoTotal(rows)) + '</td></tr></tfoot>' +
      '</table>' +
    '</div>';
  }

  function bindLiquidosEvents(container, company, yearMonth) {
    container.querySelectorAll("[data-liquido-input]").forEach(function (input) {
      input.addEventListener("change", function () {
        var parsed = parseMoneyInput(input.value);
        if (parsed === null) {
          App.toast("Valor inválido. Use o formato 1.234,56.", "warning");
          input.classList.add("is-invalid");
          return;
        }
        input.classList.remove("is-invalid");
        var changed = saveLiquido(company, yearMonth, input.dataset.liquidoInput, parsed);
        input.value = moneyInputValue(parsed);
        var rows = liquidoRows(company, yearMonth);
        var totalEl = document.getElementById("liquidosTotal");
        if (totalEl) totalEl.textContent = formatBRL(liquidoTotal(rows));
        var lancEl = document.getElementById("liquidosLancados");
        if (lancEl) lancEl.textContent = String(rows.filter(function (r) { return r.valor; }).length);
        if (changed) App.toast("Valor líquido salvo.", "success");
      });
      input.addEventListener("keydown", function (e) {
        if (e.key !== "Enter") return;
        e.preventDefault();
        var inputs = Array.prototype.slice.call(container.querySelectorAll("[data-liquido-input]"));
        var next = inputs[inputs.indexOf(input) + 1];
        if (next) next.focus(); else input.blur();
      });
    });

    var printBtn = document.getElementById("btnPrintLiquidos");
    if (printBtn) {
      printBtn.addEventListener("click", function () {
        printContadorArea(renderLiquidosPrintArea(company, yearMonth), "A4 portrait");
      });
    }
  }

  // Impressão / PDF do Contador: mesmo contêiner e CSS do Resumo.
  function printContadorArea(html, pageSize) {
    var existing = document.getElementById("resumoPrintContainer");
    if (existing) existing.remove();
    var printContainer = document.createElement("div");
    printContainer.id = "resumoPrintContainer";
    printContainer.innerHTML = html;
    document.body.appendChild(printContainer);

    var pageStyle = document.createElement("style");
    pageStyle.id = "contador-page-override";
    pageStyle.textContent = pageSize === "A4 portrait"
      ? "@page { size: A4 portrait; margin: 10mm; }"
      : "@page { size: A4 landscape; margin: 5mm; }";
    document.head.appendChild(pageStyle);
    document.body.classList.add("printing-contador");
    if (pageSize === "A4 portrait") document.body.classList.add("printing-contador-portrait");

    function cleanupPrint() {
      document.body.classList.remove("printing-contador", "printing-contador-portrait");
      var pc = document.getElementById("resumoPrintContainer");
      if (pc) pc.remove();
      var s = document.getElementById("contador-page-override");
      if (s) s.remove();
      window.removeEventListener("afterprint", cleanupPrint);
    }
    window.addEventListener("afterprint", cleanupPrint);
    setTimeout(function () {
      window.print();
      cleanupPrint();
    }, 200);
  }

  function getCompanyInfo(company) {
    var data = AppData.getCompanyData(company);
    return data && data.companyInfo ? data.companyInfo : {};
  }

  function renderResumoGrid(company, yearMonth) {
    var employees = getEmployeesForCompany(company);
    var lancamentos = getLancamentos(company, yearMonth);
    var info = getCompanyInfo(company);

    var lancMap = {};
    lancamentos.forEach(function (l) { lancMap[l.employeeId] = l; });

    var logoHTML = info.logoDataUrl
      ? '<img src="' + info.logoDataUrl + '" alt="Logo" class="resumo-logo">'
      : '';

    if (!employees.length) {
      return '<div class="resumo-grid-header">' +
        '<div class="resumo-grid-title"><h3>' + App.escapeHTML(company) + '</h3></div>' +
        logoHTML +
      '</div>' +
      '<div class="empty-state"><strong>Nenhum funcionário ativo em ' + App.escapeHTML(company) + '.</strong></div>';
    }

    var headerCells = '<th class="resumo-name-col">Funcionário</th>';
    LANCAMENTO_FIELDS.forEach(function (f) {
      headerCells += columnHeader(f, "resumo-data-col");
    });

    var rows = employees.map(function (emp) {
      var lanc = lancMap[emp.id];
      var cells = '<td class="resumo-name-cell">' + App.escapeHTML(App.formatDisplayName(emp.name)) + '</td>';
      LANCAMENTO_FIELDS.forEach(function (f) {
        var val = lanc ? lanc[f.key] : (f.type === "time" ? "" : 0);
        cells += '<td class="resumo-data-cell">' + formatCellValue(val, f) + '</td>';
      });
      return '<tr>' + cells + '</tr>';
    }).join("");

    var totals = computeTotals(employees, lancMap);
    var totalCells = '<td class="resumo-name-cell resumo-total-label">Total</td>';
    LANCAMENTO_FIELDS.forEach(function (f) {
      totalCells += '<td class="resumo-data-cell resumo-total-cell">' + totals[f.key] + '</td>';
    });

    return '<div class="resumo-grid-header">' +
      '<div class="resumo-grid-title"><h3>' + App.escapeHTML(company) + '</h3></div>' +
      logoHTML +
    '</div>' +
    '<div class="table-scroll resumo-scroll">' +
      '<table class="data-table resumo-table">' +
        '<thead><tr>' + headerCells + '</tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
        '<tfoot><tr class="resumo-total-row">' + totalCells + '</tr></tfoot>' +
      '</table>' +
    '</div>';
  }

  function getMonthName(ym) {
    var d = decimoInfo(ym);
    if (d) return d.label + " " + d.ano + " (13º salário — " + d.parcela + ")";
    var months = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho",
      "Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
    var parts = ym.split("-");
    return months[parseInt(parts[1]) - 1] + " " + parts[0];
  }

  function renderResumoPrintArea(company, yearMonth) {
    var employees = getEmployeesForCompany(company);
    var lancamentos = getLancamentos(company, yearMonth);
    var info = getCompanyInfo(company);
    var lancMap = {};
    lancamentos.forEach(function (l) { lancMap[l.employeeId] = l; });

    var headerCells = '<th class="resumo-print-name">Funcionário</th>';
    LANCAMENTO_FIELDS.forEach(function (f) {
      headerCells += columnHeader(f);
    });

    var rows = employees.map(function (emp) {
      var lanc = lancMap[emp.id];
      var cells = '<td class="resumo-print-name">' + App.escapeHTML(App.formatDisplayName(emp.name)) + '</td>';
      LANCAMENTO_FIELDS.forEach(function (f) {
        var val = lanc ? lanc[f.key] : (f.type === "time" ? "" : 0);
        cells += '<td>' + formatCellValue(val, f) + '</td>';
      });
      return '<tr>' + cells + '</tr>';
    }).join("");

    var totals = computeTotals(employees, lancMap);
    var totalCells = '<td class="resumo-print-name resumo-print-total-label">Total</td>';
    LANCAMENTO_FIELDS.forEach(function (f) {
      totalCells += '<td>' + totals[f.key] + '</td>';
    });
    var totalRow = '<tr class="resumo-print-total">' + totalCells + '</tr>';

    var logoHTML = info.logoDataUrl
      ? '<img src="' + info.logoDataUrl + '" alt="Logo" class="resumo-print-logo">'
      : '';

    var legalName = info.legalName || company;
    var cnpj = info.cnpj || '';

    return '<div class="resumo-print-area">' +
      '<div class="resumo-print-header">' +
        '<div class="resumo-print-left">' +
          '<span class="resumo-print-title">Informações Fechamento Folha Salarial</span>' +
          '<p class="resumo-print-month">Mês: ' + getMonthName(yearMonth) + '</p>' +
          '<p class="resumo-print-company">' + App.escapeHTML(legalName) + '</p>' +
          (cnpj ? '<p class="resumo-print-cnpj">CNPJ: ' + App.escapeHTML(cnpj) + '</p>' : '') +
        '</div>' +
        '<div class="resumo-print-right">' +
          logoHTML +
        '</div>' +
      '</div>' +
      '<table class="resumo-print-table">' +
        '<thead><tr>' + headerCells + '</tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
        '<tfoot>' + totalRow + '</tfoot>' +
      '</table>' +
      renderFolgaTrabalhadaReport(company, yearMonth, true) +
    '</div>';
  }

  function renderResumoTabContent(container, yearMonth) {
    var selectedCompany = AppData.getPrimaryPageCompany("contador");
    return '<div id="resumoGridContainer">' +
      renderResumoGrid(selectedCompany, yearMonth) +
    '</div>' +
    renderFolgaTrabalhadaReport(selectedCompany, yearMonth, false);
  }

  function bindResumoEvents(container, yearMonth) {
    var printBtn = document.getElementById("btnPrintResumo");
    if (printBtn) {
      printBtn.addEventListener("click", function () {
        var company = AppData.getPrimaryPageCompany("contador");
        printContadorArea(renderResumoPrintArea(company, yearMonth), "A4 landscape");
      });
    }
  }

  function renderContent(container, yearMonth) {
    var company = AppData.getPrimaryPageCompany("contador");
    var activeTab = container._contadorActiveTab || "lancamentos";
    // Período do 13º só existe nos Líquidos: nas outras sub-abas (ou em ano
    // anterior a 2026) volta para o mês de referência (novembro / dezembro).
    if (/^\d{4}-13-/.test(String(yearMonth)) && (activeTab !== "liquidos" || !decimoInfo(yearMonth))) {
      var parts13 = String(yearMonth).split("-");
      yearMonth = parts13[0] + "-" + (parts13[2] === "1" ? "11" : "12");
    }

    var toolbarRight = '';
    if (activeTab === "lancamentos") {
      toolbarRight = '<button class="btn btn-primary" id="btnLancamento">+ Lançamento</button>' +
        '<span class="contador-toolbar-note">Somente funcionários com lançamentos no mês</span>';
    } else if (activeTab === "liquidos") {
      toolbarRight = '<button class="btn btn-primary btn-sm" id="btnPrintLiquidos">Imprimir / PDF</button>';
    } else {
      toolbarRight = '<button class="btn btn-primary btn-sm" id="btnPrintResumo">Imprimir / PDF</button>';
    }

    var html =
      '<div class="module-header">' +
        '<h2>Informações Contador</h2>' +
      '</div>' +
      '<div class="contador-tabs">' +
        '<button class="contador-tab' + (activeTab === "lancamentos" ? " active" : "") + '" data-tab="lancamentos">Lançamentos</button>' +
        '<button class="contador-tab' + (activeTab === "resumo" ? " active" : "") + '" data-tab="resumo">Resumo</button>' +
        '<button class="contador-tab' + (activeTab === "liquidos" ? " active" : "") + '" data-tab="liquidos">Líquidos dos Contracheques</button>' +
      '</div>' +
      '<div class="contador-toolbar">' +
        renderMonthSelector(yearMonth, activeTab === "liquidos") +
        toolbarRight +
      '</div>' +
      '<div id="contadorTabContent">' +
        (activeTab === "lancamentos"
          ? renderFolgaTrabalhadaPendencias(company, yearMonth) + renderLancamentosTable(company, yearMonth)
          : activeTab === "liquidos"
            ? renderLiquidosTabContent(company, yearMonth)
            : renderResumoTabContent(container, yearMonth)) +
      '</div>';

    container.innerHTML = html;
    container._contadorYearMonth = yearMonth;

    if (activeTab === "resumo") {
      bindResumoEvents(container, yearMonth);
    }
    if (activeTab === "liquidos") {
      bindLiquidosEvents(container, company, yearMonth);
    }

    var lancBtn = document.getElementById("btnLancamento");
    if (lancBtn) {
      lancBtn.addEventListener("click", function () {
        openPopup(container, company, yearMonth);
      });
    }

    var monthSel = document.getElementById("contadorMonth");
    var yearSel = document.getElementById("contadorYear");
    function updatePeriod() {
      var ym = yearSel.value + "-" + monthSel.value;
      renderContent(container, ym);
    }
    monthSel.addEventListener("change", updatePeriod);
    yearSel.addEventListener("change", updatePeriod);

    var tabs = container.querySelectorAll(".contador-tab");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        container._contadorActiveTab = tab.dataset.tab;
        renderContent(container, yearMonth);
      });
    });
  }

  // Re-render vindo do App (troca de módulo ou sincronização em tempo real)
  // preserva o mês já escolhido na tela; só a 1ª abertura usa o mês atual.
  function render(container) {
    var ym = container._contadorYearMonth || currentYearMonth();
    renderContent(container, ym);
  }

  window.ContadorModule = {
    render: render,
    // Exposto para relatórios/testes (somente leitura).
    getFolgasTrabalhadas: getFolgasTrabalhadas,
    folgaTrabalhadaRows: folgaTrabalhadaRows,
    liquidoRows: liquidoRows,
    isOnPayrollForMonth: isOnPayrollForMonth,
    decimoInfo: decimoInfo,
    parseMoneyInput: parseMoneyInput,
    LANCAMENTO_FIELDS: LANCAMENTO_FIELDS,
    // Motor de impressão (A4) reaproveitado pela Relação de Vale-transporte.
    printArea: printContadorArea
  };
})();
