/**
 * Boot hooks do Next.js (Node runtime).
 * Worker de reconcile interno — substitui crontab externo em VPS.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  // Dynamic import: evita puxar Prisma/MP para o bundle Edge.
  const { startReconcileWorker } = await import(
    "@/lib/background/reconcile-worker"
  );
  startReconcileWorker();

  const { startDominioDnsWorker } = await import(
    "@/lib/background/dominio-dns-worker"
  );
  startDominioDnsWorker();
}
