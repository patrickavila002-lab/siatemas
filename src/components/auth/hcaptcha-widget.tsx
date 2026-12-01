"use client";

import HCaptcha from "@hcaptcha/react-hcaptcha";
import { forwardRef, useEffect, useRef } from "react";

const SITE_KEY =
  process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY ?? "10000000-ffff-ffff-ffff-000000000001";

/** Em localhost o hCaptcha responde 400 — em dev o widget nem é montado. */
const DEV = process.env.NODE_ENV === "development";

/**
 * Token falso emitido em dev. Os formulários só liberam o submit quando têm um
 * token, então sem isso o login/cadastro ficaria travado em desenvolvimento.
 * O `verificarHcaptcha` do servidor também pula a validação em dev.
 */
export const HCAPTCHA_DEV_TOKEN = "dev-sem-captcha";

export const HcaptchaWidget = forwardRef<
  HCaptcha,
  {
    onVerify: (token: string) => void;
    onExpire?: () => void;
    theme?: "light" | "dark";
  }
>(function HcaptchaWidget({ onVerify, onExpire, theme }, ref) {
  const onVerifyRef = useRef(onVerify);
  onVerifyRef.current = onVerify;

  useEffect(() => {
    if (!DEV) return;
    onVerifyRef.current(HCAPTCHA_DEV_TOKEN);
  }, []);

  if (DEV) return null;

  return (
    <HCaptcha
      ref={ref}
      sitekey={SITE_KEY}
      onVerify={onVerify}
      onExpire={() => onExpire?.()}
      theme={theme}
    />
  );
});
