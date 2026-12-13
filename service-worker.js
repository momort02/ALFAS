const ANIME_SAMA_HOSTS = new Set([
  "anime-sama.to",
  "anime-sama.tv",
  "anime-sama.si",
  "anime-sama.org"
]);

const PLAYER_HOSTS = new Set([
  "ansembed.net",
  "vidmoly.to",
  "vidmoly.net",
  "vidmoly.biz",
  "vidmoly.tv"
]);

function getHost(url) {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

function sendToPage(tabId, message, sendResponse) {
  chrome.tabs.sendMessage(tabId, message, { frameId: 0 })
    .then((response) => sendResponse(response || { ok: true }))
    .catch((error) => sendResponse({ ok: false, error: error.message }));
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "ambilight:get-status" ||
      message.type === "ambilight:set-enabled") {
    const tabId = Number(message.tabId);
    if (!Number.isInteger(tabId)) {
      sendResponse({ ok: false, error: "Onglet invalide." });
      return;
    }

    chrome.tabs.get(tabId)
      .then((tab) => {
        if (!ANIME_SAMA_HOSTS.has(getHost(tab.url))) {
          sendResponse({ ok: false, error: "Ouvre d’abord une page Anime-Sama." });
          return;
        }

        if (message.type === "ambilight:get-status") {
          sendToPage(tabId, { type: "ambilight:get-status" }, sendResponse);
          return;
        }

        const enabled = Boolean(message.enabled);
        chrome.tabs.sendMessage(tabId, {
          type: "ambilight:set-enabled",
          enabled
        })
          .then((response) => sendResponse(response || { ok: true, enabled }))
          .catch((error) => sendResponse({
            ok: false,
            error: `Recharge Anime-Sama après avoir autorisé les sites Vidmoly : ${error.message}`
          }));
      })
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === "ambilight:video-frame" ||
      message.type === "ambilight:player-error") {
    const senderHost = getHost(sender.url);
    if (!sender.tab ||
        !ANIME_SAMA_HOSTS.has(getHost(sender.tab.url)) ||
        !PLAYER_HOSTS.has(senderHost)) {
      sendResponse({ ok: false, error: "Frame vidéo non autorisée." });
      return;
    }

    if (message.type === "ambilight:video-frame" &&
        (typeof message.dataUrl !== "string" || message.dataUrl.length > 1_000_000)) {
      sendResponse({ ok: false, error: "Image vidéo invalide." });
      return;
    }

    sendToPage(sender.tab.id, message, sendResponse);
    return true;
  }
});
