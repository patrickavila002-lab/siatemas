"use client";

type ServicoExcluirModalProps = {
  nome: string;
  onConfirm: () => void;
  onCancel: () => void;
  isPending: boolean;
};

export function ServicoExcluirModal({
  nome,
  onConfirm,
  onCancel,
  isPending,
}: ServicoExcluirModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="excluir-servico-titulo"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8">
        <h2
          id="excluir-servico-titulo"
          className="text-xl font-semibold text-foreground"
        >
          Excluir serviço?
        </h2>
        <p className="mt-3 text-base leading-relaxed text-muted">
          O serviço <strong className="text-foreground">{nome}</strong> será
          removido permanentemente. Esta ação não pode ser desfeita.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={isPending}
            onClick={onConfirm}
            className="inline-flex items-center justify-center rounded-xl bg-status-cancelado px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-status-cancelado/90 disabled:opacity-60"
          >
            {isPending ? "Excluindo..." : "Sim, excluir"}
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={onCancel}
            className="rounded-xl px-5 py-3 text-base font-medium text-muted transition-colors hover:text-foreground disabled:opacity-60"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
