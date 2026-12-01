"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

export function PortfolioFormModal({
  title,
  description,
  children,
  onClose,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = anterior;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <button
        type="button"
        className="fixed inset-0 bg-black/40"
        aria-label="Fechar"
        onClick={onClose}
      />
      <div className="flex min-h-full items-start justify-center px-4 py-8 sm:items-center">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="portfolio-form-title"
          className="relative z-10 w-full max-w-2xl rounded-2xl border border-border bg-surface p-5 shadow-2xl sm:p-6"
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 id="portfolio-form-title" className="font-display text-xl font-bold text-foreground">
                {title}
              </h2>
              {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-muted hover:bg-foreground/5 hover:text-foreground"
              aria-label="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
