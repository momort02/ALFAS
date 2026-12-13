
(() => {
  "use strict";

  const CHANNEL = "ANIME_AMBIENT_LIGHT";
  const INSTALL_FLAG = "__animeAmbientLightInstalled";

  if (window[INSTALL_FLAG]) return;
  window[INSTALL_FLAG] = true;

  const ANIME_HOSTS = [
    "anime-sama.to",
    "anime-sama.tv",
    "anime-sama.si",
    "anime-sama.org"
  ];

  const PLAYER_HOSTS = [
    "ansembed.net",
    "vidmoly.to",
    "vidmoly.net",
    "vidmoly.biz",
    "vidmoly.tv"
  ];

  function hostname() {
    return location.hostname.toLowerCase().replace(/^www\./, "");
  }

  function isAnimeHost(host) {
    return ANIME_HOSTS.some(
      domain => host === domain || host.endsWith("." + domain)
    );
  }

  function isPlayerHost(host) {
    return PLAYER_HOSTS.some(
      domain => host === domain || host.endsWith("." + domain)
    );
  }

  if (window.top === window && isAnimeHost(hostname())) {
    initializeMainPage();
  } else if (window.top !== window && isPlayerHost(hostname())) {
    initializePlayer();
  }

  // ==========================================
  // PAGE ANIME-SAMA
  // ==========================================

  function initializeMainPage() {
    let enabled = false;
    let lastError = "";
    let lastFrameTime = 0;
    const ambientAttribute = "data-anime-ambient-light-active";
    const immersiveAttribute = "data-anime-ambient-light-immersive";
    const modeButtonId = "anime-ambient-light-mode";
    const immersiveSizeProperties = [
      "--anime-ambient-player-width",
      "--anime-ambient-player-height"
    ];
    let previousAmbientAttribute = null;
    let ambientAttributeCaptured = false;
    let immersiveMode = false;
    let immersivePlayer = null;
    let savedImmersivePlayerStyles = null;
    const adContainerSelector = "#bannRight, #bannLeft, #blocBottom";

    function removeAdContainers() {
      document.querySelectorAll(adContainerSelector).forEach(element => {
        element.remove();
      });
    }

    const properties = [
      "background-image",
      "background-color",
      "background-position",
      "background-size",
      "background-repeat",
      "background-attachment"
    ];

    let savedBody = null;
    let savedBodyStyles = null;
    let savedRootStyles = null;
    let savedPlayerContainer = null;
    let savedPlayerContainerStyles = null;

    function saveStyles(element, styleProperties = properties) {
      return styleProperties.map(property => ({
        property,
        value: element.style.getPropertyValue(property),
        priority: element.style.getPropertyPriority(property)
      }));
    }

    function restoreStyles(element, styles) {
      if (!element || !styles) return;

      for (const item of styles) {
        if (item.value) {
          element.style.setProperty(
            item.property,
            item.value,
            item.priority
          );
        } else {
          element.style.removeProperty(item.property);
        }
      }
    }

    function setAmbientAttribute(active) {
      const root = document.documentElement;

      if (active) {
        if (!ambientAttributeCaptured) {
          previousAmbientAttribute = root.getAttribute(ambientAttribute);
          ambientAttributeCaptured = true;
        }

        root.setAttribute(ambientAttribute, "");
        return;
      }

      if (!ambientAttributeCaptured) return;

      if (previousAmbientAttribute === null) {
        root.removeAttribute(ambientAttribute);
      } else {
        root.setAttribute(ambientAttribute, previousAmbientAttribute);
      }

      previousAmbientAttribute = null;
      ambientAttributeCaptured = false;
    }

    function setImmersiveMode(active) {
      immersiveMode = Boolean(active);
      const button = document.getElementById(modeButtonId);
      const cinemaButton = document.getElementById("ctCinema");

      if (immersiveMode) {
        const player = document.querySelector(".ct-lecteur");
        if (player && !immersivePlayer) {
          immersivePlayer = player;
          savedImmersivePlayerStyles = saveStyles(
            player,
            immersiveSizeProperties
          );
          const rect = player.getBoundingClientRect();
          player.style.setProperty(
            immersiveSizeProperties[0],
            `${rect.width}px`
          );
          player.style.setProperty(
            immersiveSizeProperties[1],
            `${rect.height}px`
          );
        }

        document.documentElement.setAttribute(immersiveAttribute, "");
        if (button && button.parentElement !== document.body) {
          document.body.appendChild(button);
        }
      } else {
        document.documentElement.removeAttribute(immersiveAttribute);
        restoreStyles(immersivePlayer, savedImmersivePlayerStyles);
        immersivePlayer = null;
        savedImmersivePlayerStyles = null;
        if (button && cinemaButton) {
          cinemaButton.insertAdjacentElement("afterend", button);
        }
      }

      if (button) {
        button.setAttribute("aria-pressed", String(immersiveMode));
        button.title = immersiveMode
          ? "Quitter le mode Ambilight"
          : "Afficher seulement le lecteur et l’ambilight";
        const label = button.querySelector("span");
        if (label) {
          label.textContent = immersiveMode ? "Quitter" : "Ambilight";
        }
      }
    }

    function toggleImmersiveMode() {
      if (!immersiveMode && !enabled) {
        enabled = true;
        lastError = "";
        lastFrameTime = 0;
        sendToPlayerFrames({
          type: "set-enabled",
          enabled: true
        });
      }

      setImmersiveMode(!immersiveMode);
    }

    function installAmbilightButton() {
      const cinemaButton = document.getElementById("ctCinema");
      if (!cinemaButton || document.getElementById(modeButtonId)) return;

      const button = document.createElement("button");
      button.type = "button";
      button.id = modeButtonId;
      button.className = cinemaButton.className;
      button.setAttribute("aria-pressed", "false");
      button.title = "Afficher seulement le lecteur et l’ambilight";

      const label = document.createElement("span");
      label.textContent = "Ambilight";
      button.appendChild(label);
      button.addEventListener("click", toggleImmersiveMode);
      cinemaButton.insertAdjacentElement("afterend", button);
    }

    function prepareStyles() {
      if (savedBody !== document.body) {
        restoreStyles(savedBody, savedBodyStyles);

        savedBody = document.body;
        savedBodyStyles = saveStyles(savedBody);
      }

      if (!savedRootStyles) {
        savedRootStyles = saveStyles(document.documentElement);
      }

      const currentPlayerContainer = document.querySelector(".ct-lecteur");
      if (currentPlayerContainer !== savedPlayerContainer) {
        restoreStyles(savedPlayerContainer, savedPlayerContainerStyles);
        savedPlayerContainer = currentPlayerContainer;
        savedPlayerContainerStyles = savedPlayerContainer
          ? saveStyles(savedPlayerContainer)
          : null;
      }
    }

    function applyAmbient(dataUrl) {
      if (!enabled) return;

      prepareStyles();
      setAmbientAttribute(true);

      const background =
        `linear-gradient(rgb(2 6 12 / 25%), rgb(2 6 12 / 25%)), ` +
        `url("${dataUrl}")`;
      const elements = [savedBody, document.documentElement];
      if (savedPlayerContainer) elements.push(savedPlayerContainer);

      for (const element of elements) {
        element.style.setProperty(
          "background-image",
          background,
          "important"
        );

        element.style.setProperty(
          "background-color",
          "#020306",
          "important"
        );

        element.style.setProperty(
          "background-position",
          "center",
          "important"
        );

        element.style.setProperty(
          "background-size",
          "cover",
          "important"
        );

        element.style.setProperty(
          "background-repeat",
          "no-repeat",
          "important"
        );

        element.style.setProperty(
          "background-attachment",
          "fixed",
          "important"
        );
      }

      lastFrameTime = Date.now();
      lastError = "";
    }

    function restoreBackground() {
      restoreStyles(savedBody, savedBodyStyles);
      restoreStyles(document.documentElement, savedRootStyles);
      restoreStyles(savedPlayerContainer, savedPlayerContainerStyles);
      setAmbientAttribute(false);

      savedBody = null;
      savedBodyStyles = null;
      savedRootStyles = null;
      savedPlayerContainer = null;
      savedPlayerContainerStyles = null;
    }

    // Transmet les commandes à l'iframe JW Player.
    function sendToPlayerFrames(message) {
      const frames = document.querySelectorAll("iframe");

      frames.forEach(frame => {
        try {
          frame.contentWindow.postMessage(
            {
              channel: CHANNEL,
              ...message
            },
            "*"
          );
        } catch (error) {
          console.warn(
            "Anime Ambient Light : iframe inaccessible",
            error
          );
        }
      });
    }

    window.addEventListener("message", event => {
      if (!isPlayerHost(
        (() => {
          try {
            return new URL(event.origin).hostname
              .toLowerCase()
              .replace(/^www\./, "");
          } catch {
            return "";
          }
        })()
      )) return;

      if (event.data?.channel !== CHANNEL ||
          event.data?.type !== "hello") return;

      event.source?.postMessage({
        channel: CHANNEL,
        type: "set-enabled",
        enabled
      }, event.origin);
    });

    chrome.runtime.onMessage.addListener(
      (message, sender, sendResponse) => {

        if (message.type === "ambilight:get-status") {
          sendResponse({
            ok: true,
            enabled,
            error: lastError ||
              (enabled && !lastFrameTime
                ? "En attente des images JW Player..."
                : "")
          });

          return;
        }

        if (message.type === "ambilight:set-enabled") {
          enabled = Boolean(message.enabled);
          lastError = "";
          lastFrameTime = 0;

          if (enabled) {
            sendToPlayerFrames({
              type: "set-enabled",
              enabled: true
            });
          } else {
            sendToPlayerFrames({
              type: "set-enabled",
              enabled: false
            });

            setImmersiveMode(false);
            restoreBackground();
          }

          sendResponse({
            ok: true,
            enabled
          });

          return;
        }

        if (message.type === "ambilight:video-frame" && enabled) {
          if (
            typeof message.dataUrl === "string" &&
            message.dataUrl.startsWith("data:image/")
          ) {
            applyAmbient(message.dataUrl);
          }

          sendResponse({ ok: true });
          return;
        }

        if (message.type === "ambilight:player-error") {
          lastError = message.error ||
            "Erreur pendant la capture vidéo.";

          console.error(
            "Anime Ambient Light :",
            lastError
          );

          sendResponse({ ok: true });
        }
      }
    );

    // Observe les iframes ajoutées après le chargement.
    const observer = new MutationObserver(() => {
      removeAdContainers();
      installAmbilightButton();

      if (enabled) {
        sendToPlayerFrames({
          type: "set-enabled",
          enabled: true
        });
      }
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });

    installAmbilightButton();
    removeAdContainers();

    console.log("Anime Ambient Light : page principale prête.");
  }

  // ==========================================
  // LECTEUR JW PLAYER / ANSEMBED
  // ==========================================

  function initializePlayer() {
    const FPS_LIMIT = 60;
    const CANVAS_WIDTH = 480;
    const CANVAS_HEIGHT = 270;

    const canvas = document.createElement("canvas");
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;

    const context = canvas.getContext("2d", {
      alpha: false
    });

    if (!context) {
      reportError("Impossible de créer le Canvas.");
      return;
    }

    let enabled = false;
    let video = null;
    let callbackId = null;
    let framePending = false;
    let lastFrameTime = 0;
    let captureFailed = false;

    function findVideo() {
      const videos = [
        ...document.querySelectorAll(
          "video.jw-video, .jw-video video, video"
        )
      ];

      return videos
        .filter(candidate => {
          const rect = candidate.getBoundingClientRect();
          const style = getComputedStyle(candidate);

          return (
            rect.width > 0 &&
            rect.height > 0 &&
            style.display !== "none" &&
            style.visibility !== "hidden" &&
            Number(style.opacity) > 0
          );
        })
        .sort((a, b) => {
          const ra = a.getBoundingClientRect();
          const rb = b.getBoundingClientRect();

          return rb.width * rb.height - ra.width * ra.height;
        })[0] || null;
    }

    function reportError(error) {
      if (captureFailed) return;

      captureFailed = true;
      stopLoop();

      const message = error instanceof Error
        ? error.message
        : String(error);

      console.error("Anime Ambient Light :", message);

      chrome.runtime.sendMessage({
        type: "ambilight:player-error",
        error: message
      }).catch(() => {});
    }

    function stopLoop() {
      if (video && callbackId !== null) {
        if (video.cancelVideoFrameCallback) {
          video.cancelVideoFrameCallback(callbackId);
        } else {
          cancelAnimationFrame(callbackId);
        }
      }

      callbackId = null;
    }

    function captureFrame() {
      if (
        !enabled ||
        framePending ||
        !video ||
        video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
        !video.videoWidth ||
        !video.videoHeight ||
        captureFailed
      ) {
        return;
      }

      framePending = true;

      try {
        context.filter = "none";
        context.fillStyle = "#020306";
        context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        const scale = Math.max(
          CANVAS_WIDTH / video.videoWidth,
          CANVAS_HEIGHT / video.videoHeight
        );

        const width = video.videoWidth * scale;
        const height = video.videoHeight * scale;

        context.filter = "blur(18px) saturate(1.7) brightness(.58)";

        context.drawImage(
          video,
          (CANVAS_WIDTH - width) / 2,
          (CANVAS_HEIGHT - height) / 2,
          width,
          height
        );

        context.filter = "none";

        const dataUrl = canvas.toDataURL(
          "image/jpeg",
          0.65
        );

        chrome.runtime.sendMessage({
          type: "ambilight:video-frame",
          dataUrl
        }).then(response => {
          if (response && response.ok === false) {
            reportError(response.error);
          }
        }).catch(reportError).finally(() => {
          framePending = false;
        });

      } catch (error) {
        framePending = false;
        reportError(error);
      }
    }

    function scheduleFrame(now) {
      if (
        !enabled ||
        !video ||
        video.paused ||
        video.ended
      ) {
        callbackId = null;
        return;
      }

      if (now - lastFrameTime >= 1000 / FPS_LIMIT) {
        lastFrameTime = now;
        captureFrame();
      }

      if (video.requestVideoFrameCallback) {
        callbackId = video.requestVideoFrameCallback(scheduleFrame);
      } else {
        callbackId = requestAnimationFrame(scheduleFrame);
      }
    }

    function startLoop() {
      if (
        !enabled ||
        !video ||
        video.paused ||
        video.ended ||
        callbackId !== null
      ) {
        return;
      }

      captureFrame();

      if (video.requestVideoFrameCallback) {
        callbackId = video.requestVideoFrameCallback(scheduleFrame);
      } else {
        callbackId = requestAnimationFrame(scheduleFrame);
      }
    }

    function attachVideo(candidate) {
      if (candidate === video) return;

      stopLoop();

      if (video) {
        video.removeEventListener("playing", startLoop);
        video.removeEventListener("loadeddata", captureFrame);
        video.removeEventListener("pause", stopLoop);
        video.removeEventListener("emptied", refreshVideo);
      }

      video = candidate;
      captureFailed = false;

      if (!video) {
        console.warn("Anime Ambient Light : vidéo introuvable.");
        return;
      }

      console.log(
        "Anime Ambient Light : vidéo détectée",
        video.className,
        video.currentSrc
      );

      video.addEventListener("playing", startLoop);
      video.addEventListener("loadeddata", captureFrame);
      video.addEventListener("pause", stopLoop);
      video.addEventListener("emptied", refreshVideo);

      if (enabled) {
        if (video.paused) {
          captureFrame();
        } else {
          startLoop();
        }
      }
    }

    function refreshVideo() {
      attachVideo(findVideo());
    }

    function setEnabled(value) {
      enabled = Boolean(value);

      if (!enabled) {
        stopLoop();
        return;
      }

      refreshVideo();

      if (video) {
        if (video.paused) {
          captureFrame();
        } else {
          startLoop();
        }
      }
    }

    // Commandes envoyées par la page Anime-Sama.
    window.addEventListener("message", event => {
      if (
        event.source !== window.parent ||
        !isAnimeHost(
          (() => {
            try {
              return new URL(event.origin).hostname
                .toLowerCase()
                .replace(/^www\./, "");
            } catch {
              return "";
            }
          })()
        )
      ) {
        return;
      }

      const message = event.data;

      if (
        !message ||
        message.channel !== CHANNEL ||
        message.type !== "set-enabled"
      ) {
        return;
      }

      setEnabled(message.enabled);
    });

    window.parent.postMessage({
      channel: CHANNEL,
      type: "hello"
    }, "*");

    // Surveille le remplacement du lecteur JW Player.
    const observer = new MutationObserver(refreshVideo);

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });

    refreshVideo();

    console.log("Anime Ambient Light : lecteur JW Player prêt.");
  }
})();
