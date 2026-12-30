"use client";

import { useEffect, useState } from "react";
import { UiIcon } from "@/components/ui-icon";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const DISMISSED_KEY = "togarya-install-dismissed";

/**
 * "Install Togarya on this device".
 *
 * Chrome and Android offer a real install prompt, so the button asks the browser
 * to show it. Safari on an iPhone never offers one: there the card says what to
 * press instead of pretending a button will work. It never appears inside the
 * installed app itself.
 */
export function PwaInstall() {
  const [prompt, setPrompt] = useState<PromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) return;
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(DISMISSED_KEY) === "1";
    } catch {}
    if (dismissed) return;

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as PromptEvent);
      setHidden(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);

    const ua = window.navigator.userAgent;
    const isIos = /iphone|ipad|ipod/i.test(ua);
    const isSafari = isIos && !/crios|fxios|edgios/i.test(ua);
    if (isSafari) {
      setIos(true);
      setHidden(false);
    }
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  function dismiss() {
    setHidden(true);
    try {
      localStorage.setItem(DISMISSED_KEY, "1");
    } catch {}
  }

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    await prompt.userChoice.catch(() => null);
    setHidden(true);
  }

  if (hidden) return null;

  return (
    <div className="pwa-install" role="region" aria-label="Install the app">
      <span className="pwa-install-icon"><UiIcon name="plus-circle" size={20} /></span>
      <div className="pwa-install-text">
        <strong>Install Togarya on your device</strong>
        <span>
          {ios
            ? "From Safari: the share button ⬆️, then Add to Home Screen."
            : "It opens from the home screen like any app, without the browser bar."}
        </span>
      </div>
      {ios ? null : (
        <button type="button" className="pwa-install-go" onClick={install}>
          Install
        </button>
      )}
      <button type="button" className="pwa-install-close" aria-label="Close" onClick={dismiss}>
        <UiIcon name="x" size={16} />
      </button>
    </div>
  );
}
