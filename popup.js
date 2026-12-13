const toggle = document.getElementById("toggle");
const status = document.getElementById("status");
let activeTabId = null;
let enabled = false;

async function initialize() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    activeTabId = tab?.id ?? null;
    if (activeTabId === null) {
      status.textContent = "Aucun onglet actif.";
      toggle.disabled = true;
      return;
    }

    const state = await chrome.runtime.sendMessage({
      type: "ambilight:get-status",
      tabId: activeTabId
    });
    if (!state.ok) {
      status.textContent = state.error;
      toggle.disabled = true;
      return;
    }

    enabled = state.enabled;
    updateUI(state.error);
  } catch (error) {
    status.textContent = `Impossible de lire l’état : ${error.message}`;
    toggle.disabled = true;
  }
}

function updateUI(error) {
  toggle.textContent = enabled ? "Arrêter" : "Activer";
  status.textContent = error || (enabled ? "Fond ambilight actif" : "Prêt");
}

toggle.addEventListener("click", async () => {
  if (activeTabId === null) {
    status.textContent = "Aucun onglet actif.";
    return;
  }

  toggle.disabled = true;
  status.textContent = "Activation en cours…";
  try {
    const result = await chrome.runtime.sendMessage({
      type: "ambilight:set-enabled",
      tabId: activeTabId,
      enabled: !enabled
    });
    if (!result.ok) {
      status.textContent = result.error;
      return;
    }

    enabled = result.enabled;
    updateUI(result.error);
  } catch (error) {
    status.textContent = `Erreur : ${error.message}`;
  } finally {
    toggle.disabled = false;
  }
});

initialize();
