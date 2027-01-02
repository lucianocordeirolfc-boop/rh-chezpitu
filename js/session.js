/**
 * SESSÃO (2027-01-02) — saída por inatividade e limpeza do computador ao sair.
 *
 * - Sem uso por IDLE_MINUTES em TODAS as abas abertas, o sistema sai sozinho;
 *   WARN_SECONDS antes aparece um aviso. Vale também para quem fechou o
 *   navegador sem clicar em Sair e voltou depois do prazo.
 * - Ao sair, a cópia da base guardada no navegador é apagada — mas SÓ se o
 *   servidor já confirmou tudo (AppData.isLocalCacheSynced). Com alteração não
 *   enviada, a cópia fica e é enviada na próxima entrada: nada se perde.
 *
 * Quem decide entrar/sair é js/auth.js; aqui não há regra de acesso.
 */
(function () {
  const IDLE_MINUTES = 30;
  const WARN_SECONDS = 60;
  const ACTIVITY_KEY = "rh.lastActivity";
  const MESSAGE_KEY = "rh.logoutMessage";
  const IDLE_MESSAGE = `Você saiu por inatividade (${IDLE_MINUTES} minutos sem uso). Entre novamente.`;

  const limitMs = IDLE_MINUTES * 60 * 1000;
  let timer = null;
  let lastWrite = 0;
  let leaving = false;

  function readActivity() {
    try {
      return Number(localStorage.getItem(ACTIVITY_KEY)) || 0;
    } catch (_) {
      return 0;
    }
  }

  function markActivity() {
    lastWrite = Date.now();
    try {
      localStorage.setItem(ACTIVITY_KEY, String(lastWrite));
    } catch (_) {
      /* armazenamento indisponível: vale o lastWrite desta aba */
    }
  }

  /** Tempo sem uso, considerando todas as abas. Sem registro = em uso agora. */
  function idleMs() {
    const last = Math.max(readActivity(), lastWrite);
    return last ? Date.now() - last : 0;
  }

  function onActivity() {
    // Com o aviso na tela, só o botão (ou o uso em outra aba) renova a sessão.
    if (document.getElementById("idleWarning") || Date.now() - lastWrite < 5000) return;
    if (idleMs() >= limitMs) return; // já venceu: o tick encerra
    markActivity();
  }

  function closeWarning() {
    document.getElementById("idleWarning")?.remove();
  }

  function showWarning(secondsLeft) {
    let overlay = document.getElementById("idleWarning");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "idleWarning";
      overlay.className = "popup-overlay idle-warning";
      overlay.setAttribute("role", "alertdialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-label", "Saída por inatividade");
      overlay.innerHTML = `
        <div class="popup-card">
          <div class="popup-header"><h3>Você ainda está aí?</h3></div>
          <p>Por segurança, o sistema vai sair em <strong data-idle-left></strong> segundos.</p>
          <p class="help-text">O que ainda não foi salvo na tela será perdido.</p>
          <div class="popup-actions"><button type="button" class="primary btn-sm" data-idle-stay>Continuar conectado</button></div>
        </div>`;
      document.body.appendChild(overlay);
      const stay = overlay.querySelector("[data-idle-stay]");
      stay.addEventListener("click", () => {
        markActivity();
        closeWarning();
      });
      stay.focus();
    }
    overlay.querySelector("[data-idle-left]").textContent = String(secondsLeft);
  }

  function tick() {
    if (leaving) return;
    const left = limitMs - idleMs();
    if (left <= 0) {
      leaving = true;
      closeWarning();
      waitForSync().then(() => {
        setMessage(IDLE_MESSAGE);
        window.AppAuth.signOutNow();
      });
    } else if (left <= WARN_SECONDS * 1000) {
      showWarning(Math.ceil(left / 1000));
    } else {
      closeWarning();
    }
  }

  function start() {
    if (timer) return;
    markActivity();
    ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"].forEach((type) =>
      document.addEventListener(type, onActivity, { passive: true, capture: true })
    );
    document.addEventListener("visibilitychange", tick);
    timer = window.setInterval(tick, 1000);
  }

  /** Espera o servidor confirmar o que falta. Resolve true se nada ficou pendente. */
  function waitForSync() {
    return window.FirebaseSync?.confirmPending
      ? window.FirebaseSync.confirmPending(window.AppData.state)
      : Promise.resolve(Boolean(window.AppData?.isLocalCacheSynced()));
  }

  /** Botão Sair. */
  function logout() {
    if (leaving) return Promise.resolve(false);
    if (window.App?.confirmLeave && !window.App.confirmLeave()) return Promise.resolve(false);
    leaving = true;
    return waitForSync().then((synced) => {
      if (
        !synced &&
        !window.confirm(
          "Há alterações que ainda não chegaram ao servidor (sem internet?).\n\n" +
            "Se sair agora, elas ficam guardadas neste computador e são enviadas na próxima entrada. Sair mesmo assim?"
        )
      ) {
        leaving = false;
        return false;
      }
      window.AppAuth.signOutNow();
      return true;
    });
  }

  function setMessage(text) {
    try {
      sessionStorage.setItem(MESSAGE_KEY, text);
    } catch (_) {
      /* sem mensagem na próxima tela */
    }
  }

  /** Mensagem a mostrar no login (uma vez só). */
  function takeMessage() {
    try {
      const text = sessionStorage.getItem(MESSAGE_KEY) || "";
      sessionStorage.removeItem(MESSAGE_KEY);
      return text;
    } catch (_) {
      return "";
    }
  }

  /** Sessão encerrada: limpa o navegador (se tudo foi enviado) e a memória. */
  function finish(message) {
    if (message) setMessage(message);
    if (window.AppData?.isLocalCacheSynced()) window.AppData.clearLocalCache();
    try {
      localStorage.removeItem(ACTIVITY_KEY);
      localStorage.removeItem(window.AppAccess.CACHE_KEY);
    } catch (_) {
      /* ignore */
    }
    window.location.reload(); // tira a base da memória da página
  }

  window.AppSession = {
    IDLE_MINUTES,
    IDLE_MESSAGE,
    start,
    logout,
    finish,
    takeMessage,
    markActivity,
    isExpired: () => idleMs() >= limitMs
  };
})();
