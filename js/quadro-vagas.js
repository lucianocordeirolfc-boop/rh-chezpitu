/**
 * QUADRO DE VAGAS (2026-11-22) — uma aba por empresa (aba superior ativa).
 * Baseado na planilha "Controle de Vagas" do RH; cada guia virou sub-aba:
 *  - Vagas em aberto  (cargo/função vem de Cargos e Salários)
 *  - Painel RH        (indicadores calculados — nada é gravado)
 *  - Recrutamento e Seleção (candidatos por vaga)
 *  - Admissões        (andamento até o início do funcionário)
 * Regras de negócio em js/rh-catalog.js. Exclusões vão para a Lixeira.
 */
(function () {
  let activeTab = "vagas";
  let showClosed = false;

  const TABS = [
    { id: "vagas", label: "Vagas em aberto" },
    { id: "painel", label: "Painel RH" },
    { id: "rs", label: "Recrutamento e Seleção" },
    { id: "admissoes", label: "Admissões" }
  ];

  const STATUS_CLASS = {
    Aberta: "info",
    Triagem: "info",
    Entrevistas: "info",
    Proposta: "warning",
    "Admissão": "warning",
    "Concluída": "success",
    Suspensa: "muted",
    Cancelada: "danger",
    Urgente: "danger",
    Aprovado: "success",
    Reprovado: "danger",
    Desistiu: "muted",
    Standby: "muted",
    Iniciou: "success",
    "Pronta para cadastro": "success",
    "ASO liberado": "success",
    // Fases do processo seletivo (2026-12-01); "Entrevistas" já está acima.
    Divulgada: "info",
    Selecionado: "warning",
    ASO: "warning",
    Contabilidade: "success",
    "Sem fase": "muted"
  };

  function esc(value) {
    return window.App?.escapeHTML(value) ?? String(value ?? "");
  }

  function company() {
    return AppData.getActiveCompany();
  }

  function pill(text) {
    if (!text) return `<span class="help-text">—</span>`;
    return `<span class="pill ${STATUS_CLASS[text] || "muted"} rh-pill">${esc(text)}</span>`;
  }

  function dateBR(iso) {
    return iso ? esc(AppData.formatDateBR(iso)) : "—";
  }

  function options(list, selected, placeholder = "— Selecionar —") {
    const values = [...list];
    if (selected && !values.includes(selected)) values.push(selected); // valor antigo nunca se perde
    return (
      `<option value="">${esc(placeholder)}</option>` +
      values.map((v) => `<option value="${esc(v)}" ${v === selected ? "selected" : ""}>${esc(v)}</option>`).join("")
    );
  }

  function cargoOptions(selectedId, selectedRole) {
    const cargos = RhCatalog.listCargos(company());
    let html = `<option value="">— Selecionar função —</option>`;
    html += cargos.map((c) => `<option value="${esc(c.id)}" ${c.id === selectedId ? "selected" : ""}>${esc(c.name)}</option>`).join("");
    if (!selectedId && selectedRole) html += `<option value="" selected>${esc(selectedRole)} (fora de Cargos e Salários)</option>`;
    return html;
  }

  function departments() {
    const set = new Set();
    (AppData.getCompanyData(company()).employees || []).forEach((e) => e.department && set.add(e.department));
    (AppData.getCompanyData(company()).vagas || []).forEach((v) => v.department && set.add(v.department));
    return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }

  /** Vagas da empresa; com `cargoId`, só as vagas dessa função. */
  function vagaOptions(selectedId, cargoId = "") {
    const vagas = RhCatalog.listRecords(company(), "vagas")
      .filter((v) => !cargoId || v.cargoId === cargoId)
      .sort((a, b) => String(b.openDate).localeCompare(String(a.openDate)));
    if (cargoId && !vagas.length) return `<option value="">— Nenhuma vaga para esta função —</option>`;
    return (
      `<option value="">— Selecionar vaga —</option>` +
      vagas
        .map((v) => `<option value="${esc(v.id)}" ${v.id === selectedId ? "selected" : ""}>${esc(RhCatalog.vagaLabel(v))}${RhCatalog.VAGA_STATUS_CLOSED.includes(v.status) ? ` (${esc(v.status)})` : ""}</option>`)
        .join("")
    );
  }

  // ── Pop-up genérico ───────────────────────────────────────────────────────

  function closePopup() {
    document.getElementById("vagasPopup")?.remove();
  }

  function openForm(title, fieldsHTML, onSubmit) {
    closePopup();
    const overlay = document.createElement("div");
    overlay.id = "vagasPopup";
    overlay.className = "popup-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.innerHTML = `
      <div class="popup-card rh-popup rh-popup-wide">
        <div class="popup-header">
          <h3>${esc(title)}</h3>
          <button class="popup-close" type="button" data-close aria-label="Fechar">✕</button>
        </div>
        <form class="popup-form func-popup-form" id="vagasForm">
          ${fieldsHTML}
          <div class="popup-actions">
            <button type="button" class="btn btn-cancel" data-close>Cancelar</button>
            <button class="primary btn-sm" type="submit">Salvar</button>
          </div>
        </form>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", closePopup));
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closePopup();
    });
    const form = overlay.querySelector("#vagasForm");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const payload = Object.fromEntries(new FormData(form).entries());
      form.querySelectorAll("input[type='checkbox']").forEach((cb) => { payload[cb.name] = cb.checked; });
      try {
        onSubmit(payload);
        closePopup();
      } catch (error) {
        alert(error.message || "Não foi possível salvar.");
      }
    });
    form.querySelector("input, select, textarea")?.focus();
    return form;
  }

  // ── Vagas ─────────────────────────────────────────────────────────────────

  /**
   * Salário da função (2026-12-07): sempre lido de Cargos e Salários na hora,
   * nunca gravado na vaga (REGRA FIXA de Cargos e Salários).
   */
  function cargoPayInfo(cargo) {
    const money = (v) => (v != null ? RhCatalog.formatMoney(v) : "");
    const insalValor = RhCatalog.insalubridadeValor(cargo);
    return {
      salary: cargo ? (cargo.salary != null ? money(cargo.salary) : "a definir") : "",
      gratificacao: money(cargo?.gratificacao),
      insalubridade: cargo?.insalubridade != null
        ? `${RhCatalog.formatPercent(cargo.insalubridade)}${insalValor != null ? ` — ${money(insalValor)}` : ""}`
        : "",
      insalubridadeTitle: cargo?.insalubridade != null
        ? `${RhCatalog.insalubridadeLabel(cargo.insalubridade)}${insalValor != null ? ` — ${money(insalValor)} sobre ${money(cargo.insalubridadeBase)}` : ""}`
        : "",
      total: money(RhCatalog.remuneracaoCargo(cargo))
    };
  }

  function fillCargoPay(form, co) {
    const info = cargoPayInfo(RhCatalog.getCargo(co, form.elements.cargoId.value));
    Object.entries(info).forEach(([k, val]) => {
      const el = form.querySelector(`[data-vaga-pay="${k}"]`);
      if (el) el.value = val;
    });
    const insal = form.querySelector('[data-vaga-pay="insalubridade"]');
    if (insal) insal.title = info.insalubridadeTitle;
  }

  function shortDate(iso) {
    return iso ? AppData.formatDateBR(iso).slice(0, 5) : "";
  }

  function interviewText(i) {
    if (i.when === "today") return `Hoje${i.time ? ` às ${i.time}` : ""}`;
    if (i.when === "nodate") return "sem data";
    return `${shortDate(i.date)}${i.time ? ` às ${i.time}` : ""}`;
  }

  /**
   * Etiqueta "Entrevista agendada" no topo do cartão (candidatos da vaga com
   * situação "Agendado" em Recrutamento e Seleção). Clique abre a sub-aba R&S.
   */
  function interviewBadgeHTML(co, vagaId) {
    const list = RhCatalog.interviewsForVaga(co, vagaId);
    if (!list.length) return `<span class="vaga-card-interviews"></span>`;
    const first = list[0];
    const past = first.when === "past";
    const label = past
      ? `Entrevista de ${shortDate(first.date)} passou — atualizar situação`
      : `Entrevista · ${first.name.split(" ")[0]} · ${interviewText(first)}`;
    const title = list
      .map((i) => `${i.name} — ${i.when === "past" ? `${shortDate(i.date)} (passou)` : interviewText(i)}`)
      .join("\n");
    return `
      <span class="vaga-card-interviews">
        <button type="button" class="vaga-interview-badge ${past ? "is-past" : first.when === "today" ? "is-today" : ""}"
          data-goto-rs title="${esc(`Entrevistas agendadas:\n${title}\n\nClique para abrir Recrutamento e Seleção`)}">
          <span aria-hidden="true">📅</span> ${esc(label)}${list.length > 1 ? ` <strong>+${list.length - 1}</strong>` : ""}
        </button>
      </span>`;
  }

  /**
   * Linha do tempo das fases do processo seletivo no cartão da vaga
   * (2026-12-01): Divulgada → Entrevistas → Selecionado → ASO → Contabilidade.
   */
  function vagaPhasesHTML(v) {
    const progress = RhCatalog.vagaPhaseProgress(v);
    const closed = RhCatalog.VAGA_STATUS_CLOSED.includes(v.status);
    const steps = progress.steps
      .map(
        (s) => `<li class="adm-step ${s.done ? "is-done" : !closed && progress.next?.key === s.key ? "is-next" : ""}" data-phase="${s.key}">
          <span class="adm-step-dot" aria-hidden="true">${s.done ? "✓" : ""}</span>
          <span class="adm-step-label">${esc(s.short)}</span>
          <span class="adm-step-date">${s.done ? esc(AppData.formatDateBR(s.date)) : "—"}</span>
        </li>`
      )
      .join("");
    const summary = progress.complete
      ? "Processo seletivo concluído (registrado na contabilidade)."
      : `Fase ${progress.doneCount} de ${progress.total}${progress.current ? ` — atual: <strong>${esc(progress.current.short)}</strong>` : ""}. Próxima: <strong>${esc(progress.next?.short || "")}</strong>.`;
    return `
      <div class="vaga-phases" data-vaga-phases="${esc(v.id)}">
        <ol class="adm-steps">${steps}</ol>
        <p class="adm-footer help-text">${summary}${v.selectedCandidate ? ` Selecionado(a): <strong>${esc(v.selectedCandidate)}</strong>.` : ""}</p>
      </div>`;
  }

  /**
   * Tipo da vaga ao lado da prioridade/status (2026-12-01): vem do campo
   * "Tipo de contrato" — "CLT (fixo)" aparece como Fixo. Só exibição: vale
   * para todas as vagas, existentes e futuras, sem alterar dado gravado.
   */
  const CONTRACT_PILL = {
    "CLT (fixo)": { label: "Fixo", cls: "vaga-type-fixo" },
    "Temporário": { label: "Temporário", cls: "vaga-type-temp" }
  };

  function contractPill(v) {
    const type = String(v.contractType || "").trim();
    const info = CONTRACT_PILL[type] || (type ? { label: type, cls: "vaga-type-outro" } : { label: "Tipo não informado", cls: "vaga-type-vazio" });
    return `<span class="pill rh-pill vaga-type-pill ${info.cls}" title="Tipo de contrato: ${esc(type || "não informado")}">${esc(info.label)}</span>`;
  }

  /** Bloco de texto do perfil (atribuições, requisitos, observações). */
  function perfilBlock(label, text, cls = "") {
    if (!String(text || "").trim()) return "";
    return `<div class="vaga-perfil-item ${cls}"><p class="eyebrow">${esc(label)}</p><p class="vaga-perfil-text">${esc(text)}</p></div>`;
  }

  /**
   * Vagas em cartões (2026-11-22): ações no topo do cartão (não disputam
   * espaço com textos longos) e textos em bloco, com quebra de linha.
   */
  function vagaCards() {
    const co = company();
    let vagas = RhCatalog.listRecords(co, "vagas");
    const closed = vagas.filter((v) => RhCatalog.VAGA_STATUS_CLOSED.includes(v.status)).length;
    if (!showClosed) vagas = vagas.filter((v) => !RhCatalog.VAGA_STATUS_CLOSED.includes(v.status));
    vagas.sort((a, b) => (a.priority === "Urgente" ? -1 : 0) - (b.priority === "Urgente" ? -1 : 0) || String(a.openDate).localeCompare(String(b.openDate)));
    if (!vagas.length) {
      return { cards: `<p class="rh-empty">Nenhuma vaga ${showClosed ? "" : "em andamento "}para ${esc(co)}.</p>`, closed };
    }
    const cards = vagas
      .map((v) => {
        const cargo = RhCatalog.getCargo(co, v.cargoId);
        const meta = [
          ["Setor", v.department || "—"],
          ["Quantidade", String(v.quantity)],
          ["Contrato", v.contractType || "—"],
          ["Motivo", v.reason || "—"],
          ["Abertura", v.openDate ? AppData.formatDateBR(v.openDate) : "—"],
          ["Prazo desejado", v.deadline ? AppData.formatDateBR(v.deadline) : "—"],
          ["Gestor solicitante", v.manager || "—"],
          ["Escolaridade", v.escolaridade || "—"]
        ];
        const perfil = RhCatalog.VAGA_PERFIL_FIELDS.map((f) => perfilBlock(f.label, v[f.key])).join("");
        const notes = perfilBlock("Observações / próxima ação", v.notes, "vaga-perfil-notes");
        return `
          <article class="vaga-card ${v.priority === "Urgente" ? "is-urgent" : ""}" data-vaga-card="${esc(v.id)}">
            <header class="vaga-card-head">
              <div class="vaga-card-title">
                <h3>${esc(v.role)}</h3>
                ${cargo?.cbo ? `<span class="vaga-card-cbo">CBO ${esc(cargo.cbo)}</span>` : ""}
                ${cargo ? `<span class="vaga-card-cbo vaga-card-salary" title="Salário da função (Cargos e Salários)">Salário ${esc(cargoPayInfo(cargo).salary)}</span>` : ""}
                ${v.priority ? `<span class="vaga-card-priority">${pill(v.priority)}</span>` : ""} ${pill(v.status)} ${contractPill(v)}
              </div>
              ${interviewBadgeHTML(co, v.id)}
              <div class="vaga-card-actions">
                <button type="button" class="secondary btn-sm" data-edit-vaga="${esc(v.id)}">Editar</button>
                <button type="button" class="link-button danger-link" data-remove-vaga="${esc(v.id)}">Excluir</button>
              </div>
            </header>
            ${vagaPhasesHTML(v)}
            <dl class="vaga-card-meta">${meta.map(([k, val]) => `<div><dt title="${esc(k)}">${esc(k)}</dt><dd>${esc(val)}</dd></div>`).join("")}</dl>
            ${perfil || notes ? `<div class="vaga-perfil-grid">${perfil}${notes}</div>` : ""}
          </article>`;
      })
      .join("");
    return { cards, closed };
  }

  function vagasTabHTML() {
    const { cards, closed } = vagaCards();
    return `
      <article class="card">
        <div class="card-header card-header-compact">
          <div><p class="eyebrow">Controle interno do RH</p><h2>Vagas em aberto</h2></div>
          <div class="rh-actions">
            <label class="rh-inline-check"><input type="checkbox" id="vagasShowClosed" ${showClosed ? "checked" : ""}> Mostrar concluídas/canceladas (${closed})</label>
            ${lixeiraButton()}
            <button type="button" class="primary btn-sm" id="btnNewVaga">+ Nova vaga</button>
          </div>
        </div>
        <div class="vaga-card-list">${cards}</div>
      </article>`;
  }

  function openVagaForm(container, id) {
    const co = company();
    const v = id ? RhCatalog.listRecords(co, "vagas").find((row) => row.id === id) : null;
    const form = openForm(v ? "Editar vaga" : "Nova vaga", `
      <div class="func-form-row cols-3">
        <label>Cargo / Função<select name="cargoId">${cargoOptions(v?.cargoId, v?.role)}</select>
          <small class="help-text">Funções de Cargos e Salários (${esc(co)}).</small></label>
        <label>Setor<input name="department" list="vagaDeptList" value="${esc(v?.department || "")}" autocomplete="off">
          <datalist id="vagaDeptList">${departments().map((d) => `<option value="${esc(d)}">`).join("")}</datalist></label>
        <label>Quantidade<input name="quantity" type="number" min="1" value="${esc(v?.quantity || 1)}"></label>
      </div>
      <div class="func-form-row cols-4" data-vaga-pay-row>
        <label>Salário<input data-vaga-pay="salary" readonly tabindex="-1" class="func-readonly-input" placeholder="—"></label>
        <label>Gratificação<input data-vaga-pay="gratificacao" readonly tabindex="-1" class="func-readonly-input" placeholder="—"></label>
        <label>Insalubridade<input data-vaga-pay="insalubridade" readonly tabindex="-1" class="func-readonly-input" placeholder="—"></label>
        <label>Remuneração total<input data-vaga-pay="total" readonly tabindex="-1" class="func-readonly-input" placeholder="—"></label>
        <small class="help-text full">Valores da função em Cargos e Salários (somente leitura).</small>
      </div>
      <div class="func-form-row cols-3">
        <label>Tipo de contrato<select name="contractType" required>${options(RhCatalog.CONTRACT_TYPES, v?.contractType)}</select>
          <small class="help-text">Aparece no cartão da vaga (Fixo / Temporário).</small></label>
        <label>Motivo da abertura<select name="reason">${options(RhCatalog.VAGA_REASONS, v?.reason)}</select></label>
        <label>Data de abertura<input type="date" name="openDate" value="${esc(v?.openDate || AppData.todayISO())}"></label>
      </div>
      <div class="func-form-row cols-3">
        <label>Prioridade<select name="priority">${options(RhCatalog.VAGA_PRIORITIES, v?.priority)}</select></label>
        <label>Prazo desejado<input type="date" name="deadline" value="${esc(v?.deadline || "")}"></label>
        <label>Status<select name="status">${options(RhCatalog.VAGA_STATUS, v?.status || "Aberta", "Aberta")}</select></label>
      </div>
      <div class="func-form-row cols-3">
        <label>Gestor solicitante<input name="manager" value="${esc(v?.manager || "")}" autocomplete="off"></label>
        <label>Escolaridade<select name="escolaridade">${options(RhCatalog.ESCOLARIDADES, v?.escolaridade)}</select></label>
      </div>
      <p class="help-text" id="vagaPerfilHint" style="display:none"></p>
      ${RhCatalog.VAGA_PERFIL_FIELDS.map(
        (f) => `
      <div class="func-form-row">
        <label class="full">${esc(f.label)}<textarea name="${f.key}" rows="3" placeholder="Um item por linha">${esc(v?.[f.key] || "")}</textarea></label>
      </div>`
      ).join("")}
      <p class="eyebrow adm-form-title">Fases do processo seletivo</p>
      <p class="help-text">Informe a data em que cada fase aconteceu. Só acompanhamento — o Status da vaga continua sendo escolhido acima.</p>
      <div class="func-form-row cols-3">
        ${RhCatalog.VAGA_PHASES.map(
          (p) => `<label>${esc(p.label)}<input type="date" name="phase_${p.key}" value="${esc(v?.phases?.[p.key] || "")}"></label>`
        ).join("")}
        <label>Nome do candidato selecionado<input name="selectedCandidate" value="${esc(v?.selectedCandidate || "")}" autocomplete="off"></label>
      </div>
      <div class="func-form-row">
        <label class="full">Observações / próxima ação (horário, andamento)<textarea name="notes" rows="2">${esc(v?.notes || "")}</textarea></label>
      </div>`, (payload) => {
      if (!payload.cargoId && !v?.role) throw new Error("Selecione a função (cadastre-a antes em Cargos e Salários, se ainda não existir).");
      RhCatalog.saveVaga(co, { ...payload, id: v?.id, role: payload.cargoId ? "" : v?.role });
      window.App?.toast?.("Vaga salva.", "success");
      render(container);
    });
    fillCargoPay(form, co);
    form.elements.cargoId.addEventListener("change", () => fillCargoPay(form, co));
    // Vaga nova: ao escolher a função, sugere o perfil da última vaga dela
    // (só preenche campos vazios; tudo continua editável).
    if (!v) {
      form.elements.cargoId.addEventListener("change", () => {
        const perfil = RhCatalog.lastVagaPerfil(co, form.elements.cargoId.value);
        const hint = form.querySelector("#vagaPerfilHint");
        if (!perfil) {
          hint.style.display = "none";
          return;
        }
        let filled = 0;
        Object.entries(perfil).forEach(([k, val]) => {
          const field = form.elements[k];
          if (field && val && !String(field.value || "").trim()) {
            field.value = val;
            filled += 1;
          }
        });
        hint.style.display = filled ? "" : "none";
        hint.textContent = filled ? "Escolaridade, atribuições e requisitos trazidos da última vaga desta função — revise antes de salvar." : "";
      });
    }
    return form;
  }

  // ── Painel RH ─────────────────────────────────────────────────────────────

  function painelTabHTML() {
    const p = RhCatalog.computePanel(company());
    const kpis = [
      ["Vagas cadastradas", p.vagasCadastradas],
      ["Vagas em andamento", p.vagasEmAndamento],
      ["Vagas urgentes", p.vagasUrgentes],
      ["Vagas concluídas", p.vagasConcluidas],
      ["Posições previstas", p.posicoesPrevistas],
      ["Posições em aberto", p.posicoesEmAberto],
      ["Candidatos em processo", p.candidatosEmProcesso],
      ["Admissões em andamento", p.admissoesEmAndamento],
      ["Admitidos (iniciaram)", p.admitidos]
    ];
    const table = (rows, a, b, empty) =>
      rows.length
        ? `<table class="table-premium rh-table"><thead><tr><th>${a}</th><th>${b}</th></tr></thead><tbody>${rows.join("")}</tbody></table>`
        : `<p class="help-text">${empty}</p>`;
    return `
      <div class="rh-kpi-grid">${kpis.map(([l, v]) => `<article class="rh-kpi"><span>${esc(l)}</span><strong>${v}</strong></article>`).join("")}</div>
      <div class="rh-panel-grid">
        <article class="card"><p class="eyebrow">Vagas</p><h2>Por status</h2>
          ${table(p.byStatus.map((r) => `<tr><td>${pill(r.status)}</td><td class="rh-num">${r.total}</td></tr>`), "Status", "Vagas", "Nenhuma vaga cadastrada.")}
        </article>
        <article class="card"><p class="eyebrow">Em andamento</p><h2>Por fase do processo seletivo</h2>
          ${table(p.byPhase.map((r) => `<tr><td>${pill(r.phase)}</td><td class="rh-num">${r.total}</td></tr>`), "Fase atual", "Vagas", "Nenhuma vaga em andamento.")}
        </article>
        <article class="card"><p class="eyebrow">Em andamento</p><h2>Posições por setor</h2>
          ${table(p.bySector.map((r) => `<tr><td>${esc(r.department)}</td><td class="rh-num">${r.total}</td></tr>`), "Setor", "Posições", "Nenhuma vaga em andamento.")}
        </article>
        <article class="card rh-instructions"><p class="eyebrow">Como usar</p><h2>Instruções de preenchimento</h2>
          <ol>
            <li>Registre cada vaga em "Vagas em aberto" — a função vem de Cargos e Salários.</li>
            <li>Use as listas de setor, contrato, motivo, prioridade e status.</li>
            <li>Quantidade = posições autorizadas; admitidos = admissões da vaga com situação "Iniciou".</li>
            <li>Atualize o status e a próxima ação a cada movimentação.</li>
            <li>Em "Editar" da vaga, registre a data de cada fase: divulgada, entrevistas, candidato selecionado, encaminhado para ASO e registro na contabilidade.</li>
            <li>Candidatos ficam em "Recrutamento e Seleção"; dados pessoais só o necessário (LGPD).</li>
            <li>Os indicadores são calculados das tabelas — nada aqui é digitado.</li>
          </ol>
        </article>
      </div>`;
  }

  // ── Recrutamento e Seleção ────────────────────────────────────────────────

  function rsTabHTML() {
    const co = company();
    const vagas = new Map(RhCatalog.listRecords(co, "vagas").map((v) => [v.id, v]));
    const list = RhCatalog.listRecords(co, "candidatos").sort(
      (a, b) => String(a.vagaLabel).localeCompare(String(b.vagaLabel), "pt-BR") || String(b.date).localeCompare(String(a.date))
    );
    const rows = list.length
      ? list
          .map(
            (c) => `
          <tr>
            <td>${esc(vagas.has(c.vagaId) ? RhCatalog.vagaLabel(vagas.get(c.vagaId)) : c.vagaLabel || "—")}</td>
            <td><strong>${esc(c.name)}</strong></td>
            <td>${esc(c.contact || "—")}</td>
            <td>${pill(c.situation)}</td>
            <td>${dateBR(c.date)}${c.time ? `<small class="help-text">às ${esc(c.time)}</small>` : ""}</td>
            <td class="rh-notes">${esc(c.parecer || "")}</td>
            <td>${c.feedbackSent ? pill("Enviado") : "—"}</td>
            <td class="rh-notes">${esc(c.notes || "")}</td>
            <td class="actions">
              <button type="button" class="link-button" data-edit-cand="${esc(c.id)}">Editar</button>
              <button type="button" class="link-button danger-link" data-remove-cand="${esc(c.id)}">Excluir</button>
            </td>
          </tr>`
          )
          .join("")
      : `<tr><td colspan="9" class="rh-empty">Nenhum candidato registrado.</td></tr>`;
    return `
      <article class="card">
        <div class="card-header card-header-compact">
          <div><p class="eyebrow">R&amp;S</p><h2>Recrutamento e Seleção</h2></div>
          <div class="rh-actions">${lixeiraButton()}<button type="button" class="primary btn-sm" id="btnNewCand">+ Novo candidato</button></div>
        </div>
        <div class="table-wrap">
          <table class="table-premium rh-table">
            <thead><tr><th>Vaga</th><th>Candidato</th><th>Contato</th><th>Situação</th><th>Data</th><th>Parecer</th><th>Feedback</th><th>Observações</th><th>Ações</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </article>`;
  }

  function openCandForm(container, id) {
    const co = company();
    const c = id ? RhCatalog.listRecords(co, "candidatos").find((row) => row.id === id) : null;
    openForm(c ? "Editar candidato" : "Novo candidato", `
      <div class="func-form-row cols-3">
        <label>Vaga<select name="vagaId" required>${vagaOptions(c?.vagaId)}</select></label>
        <label>Nome do candidato<input name="name" required value="${esc(c?.name || "")}" autocomplete="off"></label>
        <label>Contato<input name="contact" value="${esc(c?.contact || "")}" placeholder="(22) 99999-9999" autocomplete="off"></label>
      </div>
      <div class="func-form-row cols-3">
        <label>Situação<select name="situation">${options(RhCatalog.CANDIDATE_SITUATIONS, c?.situation || "Agendar", "Agendar")}</select></label>
        <label>Data (entrevista/contato)<input type="date" name="date" value="${esc(c?.date || "")}"></label>
        <label>Horário da entrevista<input type="time" name="time" value="${esc(c?.time || "")}"></label>
      </div>
      <div class="func-form-row">
        <label class="rh-inline-check"><input type="checkbox" name="feedbackSent" ${c?.feedbackSent ? "checked" : ""}> Feedback enviado ao candidato</label>
      </div>
      <p class="help-text">Com a situação "Agendado", a entrevista aparece como etiqueta no cartão da vaga, em Vagas em aberto.</p>
      <div class="func-form-row">
        <label class="full">Parecer<textarea name="parecer" rows="2">${esc(c?.parecer || "")}</textarea></label>
      </div>
      <div class="func-form-row">
        <label class="full">Observações<textarea name="notes" rows="2">${esc(c?.notes || "")}</textarea></label>
      </div>`, (payload) => {
      RhCatalog.saveCandidato(co, { ...payload, id: c?.id, vagaLabel: c?.vagaLabel });
      window.App?.toast?.("Candidato salvo.", "success");
      render(container);
    });
  }

  // ── Admissões ─────────────────────────────────────────────────────────────

  /** Linha do tempo das etapas da admissão. */
  function admissionStepsHTML(progress) {
    return `<ol class="adm-steps">${progress.steps
      .map(
        (s) => `<li class="adm-step ${s.done ? "is-done" : progress.next?.key === s.key && !progress.cancelled ? "is-next" : ""}">
          <span class="adm-step-dot" aria-hidden="true">${s.done ? "✓" : ""}</span>
          <span class="adm-step-label">${esc(s.short)}</span>
          <span class="adm-step-date">${s.done ? esc(AppData.formatDateBR(s.date)) : "—"}</span>
        </li>`
      )
      .join("")}</ol>`;
  }

  function admissionFooterHTML(a, progress) {
    if (progress.cancelled) return `<p class="adm-footer help-text">Admissão cancelada.</p>`;
    if (progress.registered) {
      return `<p class="adm-footer adm-footer-done">✓ Funcionário cadastrado em Cadastro de Funcionários.</p>`;
    }
    if (progress.ready) {
      return `<div class="adm-footer adm-footer-ready"><span>Processo concluído — pronto para o cadastro.</span>
        <button type="button" class="primary btn-sm" data-register-adm="${esc(a.id)}">Cadastrar funcionário →</button></div>`;
    }
    return `<p class="adm-footer help-text">Etapa ${progress.doneCount} de ${progress.total}. Próxima: <strong>${esc(progress.next?.label || "")}</strong>. O cadastro do funcionário é liberado ao concluir todas as etapas.</p>`;
  }

  function admissoesTabHTML() {
    const co = company();
    const list = RhCatalog.listRecords(co, "admissoes").sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const vagas = new Map(RhCatalog.listRecords(co, "vagas").map((v) => [v.id, v]));
    const cards = list.length
      ? list
          .map((a) => {
            const cargo = RhCatalog.getCargo(co, a.cargoId);
            const progress = RhCatalog.admissionProgress(a);
            return `
          <article class="vaga-card adm-card" data-adm-card="${esc(a.id)}">
            <header class="vaga-card-head">
              <div class="vaga-card-title">
                <h3>${esc(a.name)}</h3>
                <span class="vaga-card-cbo">${esc(cargo?.name || a.role || "—")}${vagas.has(a.vagaId) ? ` · vaga ${esc(RhCatalog.vagaLabel(vagas.get(a.vagaId)))}` : ""}</span>
                ${pill(a.situation)}
              </div>
              <span class="vaga-card-interviews">${a.contact ? `<span class="help-text">${esc(a.contact)}</span>` : ""}</span>
              <div class="vaga-card-actions">
                <button type="button" class="secondary btn-sm" data-edit-adm="${esc(a.id)}">Editar</button>
                <button type="button" class="link-button danger-link" data-remove-adm="${esc(a.id)}">Excluir</button>
              </div>
            </header>
            ${admissionStepsHTML(progress)}
            ${a.notes ? `<div class="vaga-perfil-grid"><div class="vaga-perfil-item vaga-perfil-notes"><p class="eyebrow">Observações</p><p class="vaga-perfil-text">${esc(a.notes)}</p></div></div>` : ""}
            ${admissionFooterHTML(a, progress)}
          </article>`;
          })
          .join("")
      : `<p class="rh-empty">Nenhuma admissão registrada.</p>`;
    return `
      <article class="card">
        <div class="card-header card-header-compact">
          <div><p class="eyebrow">Andamento</p><h2>Admissões</h2>
            <p class="help-text">Registre a data de cada etapa. Concluídas todas, o botão "Cadastrar funcionário" abre o cadastro completo já preenchido.</p></div>
          <div class="rh-actions">${lixeiraButton()}<button type="button" class="primary btn-sm" id="btnNewAdm">+ Nova admissão</button></div>
        </div>
        <div class="vaga-card-list">${cards}</div>
      </article>`;
  }

  /** Fim do processo: vai para Cadastro de Funcionários com o formulário preenchido. */
  function registerFromAdmission(container, admId) {
    const co = company();
    const a = RhCatalog.listRecords(co, "admissoes").find((row) => row.id === admId);
    if (!a || !RhCatalog.admissionProgress(a).ready) return;
    const cargo = RhCatalog.getCargo(co, a.cargoId);
    const vaga = RhCatalog.listRecords(co, "vagas").find((v) => v.id === a.vagaId);
    window.App?.render?.("funcionarios");
    window.FuncionariosModule?.openEmployeeFromAdmission(
      {
        name: a.name,
        role: cargo?.name || a.role || "",
        roleId: cargo?.id || "",
        department: vaga?.department || "",
        admissionDate: a.steps?.inicio || ""
      },
      (employee) => {
        RhCatalog.linkAdmissaoEmployee(co, a.id, employee.id);
        window.App?.toast?.(`Admissão de ${a.name} concluída e vinculada ao cadastro.`, "success");
      }
    );
  }

  function openAdmForm(container, id) {
    const co = company();
    const a = id ? RhCatalog.listRecords(co, "admissoes").find((row) => row.id === id) : null;
    const form = openForm(a ? "Editar admissão" : "Nova admissão", `
      <div class="func-form-row cols-3">
        <label>Nome<input name="name" required value="${esc(a?.name || "")}" autocomplete="off"></label>
        <label>Contato<input name="contact" value="${esc(a?.contact || "")}" autocomplete="off"></label>
        <label>Cargo / Função<select name="cargoId">${cargoOptions(a?.cargoId, a?.role)}</select></label>
      </div>
      <div class="func-form-row cols-3">
        <label>Vaga (opcional)<select name="vagaId">${vagaOptions(a?.vagaId, a?.cargoId)}</select>
          <small class="help-text">Só as vagas da função escolhida.</small></label>
      </div>
      <p class="eyebrow adm-form-title">Etapas do processo</p>
      <div class="func-form-row cols-3">
        ${RhCatalog.ADMISSION_STEPS.map(
          (s) => `<label>${esc(s.label)}<input type="date" name="step_${s.key}" value="${esc(a?.steps?.[s.key] || "")}"></label>`
        ).join("")}
      </div>
      ${a && !a.steps && a.situation ? `<p class="help-text">Situação anterior: ${esc(a.situation)}${a.date ? ` (${esc(AppData.formatDateBR(a.date))})` : ""} — informe as datas das etapas.</p>` : ""}
      <div class="func-form-row">
        <label class="rh-inline-check"><input type="checkbox" name="cancelled" ${a?.situation === "Cancelada" ? "checked" : ""} ${a?.employeeId ? "disabled" : ""}> Admissão cancelada</label>
      </div>
      <div class="func-form-row">
        <label class="full">Observações<textarea name="notes" rows="3">${esc(a?.notes || "")}</textarea></label>
      </div>`, (payload) => {
      RhCatalog.saveAdmissao(co, {
        ...payload,
        id: a?.id,
        role: payload.cargoId ? "" : a?.role,
        cancelled: payload.cancelled === true,
        situation: payload.cancelled === true ? "Cancelada" : ""
      });
      window.App?.toast?.("Admissão salva.", "success");
      render(container);
    });
    // Vaga amarrada à função: trocar a função refaz a lista de vagas (mantém a
    // vaga só se for da função); escolher a vaga sem função preenche a função.
    const cargoSelect = form.elements.cargoId;
    const vagaSelect = form.elements.vagaId;
    const refreshVagas = () => {
      const current = RhCatalog.listRecords(co, "vagas").find((v) => v.id === vagaSelect.value);
      const keep = current && current.cargoId === cargoSelect.value ? current.id : "";
      vagaSelect.innerHTML = vagaOptions(keep, cargoSelect.value);
    };
    cargoSelect.addEventListener("change", refreshVagas);
    vagaSelect.addEventListener("change", () => {
      if (cargoSelect.value) return;
      const vaga = RhCatalog.listRecords(co, "vagas").find((v) => v.id === vagaSelect.value);
      if (vaga?.cargoId && [...cargoSelect.options].some((o) => o.value === vaga.cargoId)) {
        cargoSelect.value = vaga.cargoId;
        refreshVagas();
      }
    });
  }

  // ── Render ────────────────────────────────────────────────────────────────

  const ARCHIVE_KINDS = ["vaga", "candidato", "admissao"];

  function lixeiraButton() {
    return window.LixeiraUI?.toggleButtonHTML({ id: `btnVagasArchive-${activeTab}`, company: company(), kinds: ARCHIVE_KINDS }) || "";
  }

  function render(container) {
    if (!container) return;
    const co = company();
    const p = RhCatalog.computePanel(co);
    const body = { vagas: vagasTabHTML, painel: painelTabHTML, rs: rsTabHTML, admissoes: admissoesTabHTML }[activeTab] || vagasTabHTML;
    container.innerHTML = `
      <div class="rh-page">
        <header class="func-page-intro">
          <div class="func-page-intro-head">
            <h2 class="func-module-title">Quadro de Vagas</h2>
            <p class="func-module-subtitle">Controle de vagas, seleção e admissões — ${esc(co)}</p>
          </div>
          <div class="func-stats-row stat-row">
            <article class="stat-chip highlight"><span>Vagas em andamento</span><strong>${p.vagasEmAndamento}</strong></article>
            <article class="stat-chip"><span>Posições em aberto</span><strong>${p.posicoesEmAberto}</strong></article>
            <article class="stat-chip ${p.vagasUrgentes ? "warn" : ""}"><span>Urgentes</span><strong>${p.vagasUrgentes}</strong></article>
          </div>
        </header>
        <div class="ausencias-tabs-bar">
          <div class="ausencias-tabs" role="tablist">
            ${TABS.map((t) => `<button type="button" class="ausencias-tab-btn ${activeTab === t.id ? "active" : ""}" data-vagas-tab="${t.id}">${esc(t.label)}</button>`).join("")}
          </div>
          <button type="button" class="secondary btn-sm" id="btnVagasReport" title="Gera relatório para impressão ou PDF">Relatório PDF</button>
        </div>
        ${body()}
      </div>`;
    bind(container);
  }

  function confirmRemove(container, label, fn) {
    if (!window.confirm(`Excluir ${label}? O registro vai para a Lixeira e pode ser restaurado.`)) return;
    const result = fn();
    if (!result.ok) {
      alert(result.error);
      return;
    }
    window.App?.toast?.("Excluído (disponível na Lixeira).", "success");
    render(container);
  }

  function bind(container) {
    const co = company();
    container.querySelectorAll("[data-vagas-tab]").forEach((btn) =>
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.vagasTab;
        render(container);
      })
    );
    container.querySelector("#btnVagasReport")?.addEventListener("click", () => window.RhReports?.openVagasReport(co));
    container.querySelectorAll("[data-goto-rs]").forEach((btn) =>
      btn.addEventListener("click", () => {
        activeTab = "rs";
        render(container);
      })
    );
    container.querySelector("#vagasShowClosed")?.addEventListener("change", (e) => {
      showClosed = e.target.checked;
      render(container);
    });
    container.querySelector(`#btnVagasArchive-${activeTab}`)?.addEventListener("click", () =>
      window.LixeiraUI?.open({ company: co, kinds: ARCHIVE_KINDS, onRestored: () => render(container) })
    );
    container.querySelector("#btnNewVaga")?.addEventListener("click", () => openVagaForm(container));
    container.querySelector("#btnNewCand")?.addEventListener("click", () => {
      if (!RhCatalog.listRecords(co, "vagas").length) {
        alert("Cadastre a vaga antes, em \"Vagas em aberto\".");
        return;
      }
      openCandForm(container);
    });
    container.querySelector("#btnNewAdm")?.addEventListener("click", () => openAdmForm(container));
    container.querySelectorAll("[data-edit-vaga]").forEach((b) => b.addEventListener("click", () => openVagaForm(container, b.dataset.editVaga)));
    container.querySelectorAll("[data-edit-cand]").forEach((b) => b.addEventListener("click", () => openCandForm(container, b.dataset.editCand)));
    container.querySelectorAll("[data-register-adm]").forEach((b) =>
      b.addEventListener("click", () => registerFromAdmission(container, b.dataset.registerAdm))
    );
    container.querySelectorAll("[data-edit-adm]").forEach((b) => b.addEventListener("click", () => openAdmForm(container, b.dataset.editAdm)));
    container.querySelectorAll("[data-remove-vaga]").forEach((b) =>
      b.addEventListener("click", () => confirmRemove(container, "esta vaga", () => RhCatalog.removeVaga(co, b.dataset.removeVaga)))
    );
    container.querySelectorAll("[data-remove-cand]").forEach((b) =>
      b.addEventListener("click", () => confirmRemove(container, "este candidato", () => RhCatalog.removeCandidato(co, b.dataset.removeCand)))
    );
    container.querySelectorAll("[data-remove-adm]").forEach((b) =>
      b.addEventListener("click", () => confirmRemove(container, "esta admissão", () => RhCatalog.removeAdmissao(co, b.dataset.removeAdm)))
    );
  }

  window.QuadroVagasModule = { render };
})();
