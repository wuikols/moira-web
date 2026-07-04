"use client";

import { useEffect, useId, useRef } from "react";
import Script from "next/script";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
    };
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

interface Props {
  onVerify: (token: string) => void;
  onExpire?: () => void;
}

/**
 * Widget de Cloudflare Turnstile (anti-spam). No renderiza nada si no hay
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY configurada, para que los formularios sigan
 * funcionando mientras el captcha no esté activado.
 */
export default function TurnstileWidget({ onVerify, onExpire }: Props) {
  const containerId = `turnstile-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const widgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!SITE_KEY) return;

    let cancelled = false;

    function render() {
      if (cancelled || !window.turnstile || widgetIdRef.current) return;
      widgetIdRef.current = window.turnstile.render(`#${containerId}`, {
        sitekey: SITE_KEY as string,
        callback: onVerify,
        "expired-callback": onExpire,
      });
    }

    if (window.turnstile) {
      render();
      return;
    }

    const interval = setInterval(() => {
      if (window.turnstile) {
        clearInterval(interval);
        render();
      }
    }, 200);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [containerId, onVerify, onExpire]);

  if (!SITE_KEY) return null;

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" />
      <div id={containerId} />
    </>
  );
}

export const turnstileConfigurado = !!SITE_KEY;
