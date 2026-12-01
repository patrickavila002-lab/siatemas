import { NextResponse } from "next/server";

const attempts = new Map<string, { count: number; resetAt: number }>();

function clientIp(req: Request) {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

export function rateLimitMobile(
  req: Request,
  {
    maxAttempts = 5,
    windowMs = 60000,
    bucket = "default",
  }: { maxAttempts?: number; windowMs?: number; bucket?: string } = {},
) {
  const key = `${bucket}:${clientIp(req)}`;
  const now = Date.now();
  const entry = attempts.get(key);

  if (entry && now < entry.resetAt) {
    if (entry.count >= maxAttempts) {
      return { blocked: true as const, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
    }
    entry.count++;
  } else {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
  }

  if (attempts.size > 1000) {
    for (const [stored, val] of attempts) {
      if (now > val.resetAt) attempts.delete(stored);
    }
  }

  return { blocked: false as const };
}

export function rateLimitedResponse(retryAfter: number) {
  return NextResponse.json(
    { error: `Muitas tentativas. Tente novamente em ${retryAfter} segundos.` },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfter),
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Cache-Control": "no-store",
      },
    },
  );
}

export function enforceMobileRateLimit(
  req: Request,
  opts: { maxAttempts?: number; windowMs?: number; bucket?: string } = {},
) {
  const result = rateLimitMobile(req, opts);
  if (result.blocked) return rateLimitedResponse(result.retryAfter);
  return null;
}
