(() => {
  const installButton = document.querySelector("#install-app");
  const installGuide = document.querySelector("#install-guide");
  const closeGuideButton = document.querySelector("#install-guide-close");

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./service-worker.js")
        .catch((error) => console.error("Falha ao registrar o service worker do On:", error));
    });
  }

  if (!installButton) return;

  const isStandalone = window.matchMedia("(display-mode: standalone)").matches ||
    navigator.standalone === true;
  if (isStandalone) return;

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let deferredInstallPrompt = null;

  if (isIOS) installButton.hidden = false;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    installButton.hidden = false;
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    installButton.hidden = true;
  });

  installButton.addEventListener("click", async () => {
    if (isIOS) {
      if (!installGuide) {
        console.error("As instruções de instalação do On não foram encontradas.");
        return;
      }
      if (typeof installGuide.showModal === "function") {
        installGuide.showModal();
      } else {
        installGuide.setAttribute("open", "");
      }
      return;
    }

    if (!deferredInstallPrompt) return;

    const installPrompt = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      installButton.hidden = true;
    } catch (error) {
      installButton.hidden = true;
      console.error("Falha ao iniciar a instalação do On:", error);
    }
  });

  if (closeGuideButton && installGuide) {
    closeGuideButton.addEventListener("click", () => {
      if (typeof installGuide.close === "function") {
        installGuide.close();
      } else {
        installGuide.removeAttribute("open");
      }
    });
  }
})();
