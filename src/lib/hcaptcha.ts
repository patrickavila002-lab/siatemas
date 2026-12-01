const HCAPTCHA_VERIFY_URL = "https://hcaptcha.com/siteverify";
const HCAPTCHA_TEST_SECRET = "0x0000000000000000000000000000000000000000";

export async function verificarHcaptcha(token: string | null | undefined): Promise<boolean> {
  // Em desenvolvimento o hCaptcha não valida tokens de localhost (400) e o
  // widget nem chega a ser renderizado — ver HcaptchaWidget. Em produção a
  // verificação continua obrigatória.
  if (process.env.NODE_ENV === "development") return true;

  if (!token) return false;

  const secret = process.env.HCAPTCHA_SECRET_KEY ?? HCAPTCHA_TEST_SECRET;

  try {
    const params = new URLSearchParams({ secret, response: token });
    const res = await fetch(HCAPTCHA_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
