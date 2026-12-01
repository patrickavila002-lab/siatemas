"use client";

import {
  criarMovimentoManual,
  editarMovimentoManual,
  type FinanceiroActionState,
  type MovimentoFinanceiroItem,
} from "@/actions/tenant/financeiro";
import {
  IconCalendar,
  IconCash,
  IconCheck,
  IconCreditCard,
  IconDots,
  IconPackage,
  IconReceipt,
  IconScissors,
} from "@/components/tenant/financeiro-icons";
import styles from "@/components/tenant/financeiro.module.css";
import { Button } from "@/components/ui/button";
import { PANEL_INPUT_CLASS } from "@/components/ui/panel-input";
import {
  CATEGORIAS_DESPESA_GRUPOS,
  FORMAS_PAGAMENTO,
  labelFormaPagamento,
  labelTipoReceita,
  TIPOS_RECEITA,
} from "@/lib/financeiro-categorias";
import { formatarData, formatarMoeda } from "@/lib/format";
import { mascaraCnpj, mascaraCpf } from "@/lib/document-mask";
import { cn } from "@/lib/cn";
import { dataInputToDate } from "@/lib/validations/financeiro";
import {
  ArrowDownLeft,
  ArrowUpRight,
  DollarSign,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const initialState: FinanceiroActionState = {
  success: false,
  message: "",
};

const GRUPO_CORES: Record<string, string> = {
  Estrutura: "#3b82f6",
  Produtos: "#22c55e",
  Funcionários: "#f97316",
  Marketing: "#ec4899",
  Equipamentos: "#64748b",
  Outros: "#a78bfa",
};

const FORMA_CHIP_LABELS: Record<string, string> = {
  DINHEIRO: "Dinheiro",
  PIX: "PIX",
  CARTAO_CREDITO: "Crédito",
  CARTAO_DEBITO: "Débito",
  OUTROS: "Outros",
};

const TIPO_RECEITA_ICON: Record<string, typeof IconScissors> = {
  SERVICO: IconScissors,
  GORJETA: IconCash,
  VENDA_PRODUTO: IconPackage,
  PACOTE: IconReceipt,
  OUTROS: IconDots,
};

type WizardData = {
  tipo: "RECEITA" | "DESPESA";
  tipoReceita: string;
  categoria: string;
  descricao: string;
  valorCentavos: number;
  profissionalId: string;
  fornecedor: string;
  formaPagamento: string;
  data: string;
  observacao: string;
  recorrente: boolean;
  diaRecorrente: number;
  numeroNF: string;
  cnpjFornecedor: string;
  cpfPrestador: string;
  dedutivel: boolean;
};

type FinanceiroLancamentoModalProps = {
  tenantSlug: string;
  profissionais: Array<{ value: string; label: string }>;
  movimento?: MovimentoFinanceiroItem;
  onClose: () => void;
  onSaved: () => void;
};

function hojeInput() {
  return new Date().toISOString().slice(0, 10);
}

function valorParaCentavos(valor: string | number) {
  return Math.round(Number(valor) * 100);
}

function centavosParaInput(centavos: number) {
  return formatarMoeda(centavos / 100);
}

function parseMoedaDigitada(value: string) {
  const digits = value.replace(/\D/g, "");
  return Number(digits || "0");
}

function buildInitialData(movimento?: MovimentoFinanceiroItem): WizardData {
  const data = movimento?.dataInput ?? hojeInput();
  const dia = Number(data.split("-")[2] ?? 1);

  return {
    tipo: movimento?.tipo ?? "DESPESA",
    tipoReceita: movimento?.tipoReceita ?? "",
    categoria: movimento?.categoria ?? "",
    descricao: movimento?.descricao ?? "",
    valorCentavos: movimento ? valorParaCentavos(movimento.valor) : 0,
    profissionalId: movimento?.profissionalId ?? "",
    fornecedor: movimento?.fornecedor ?? "",
    formaPagamento: movimento?.formaPagamento ?? "",
    data,
    observacao: movimento?.observacao ?? "",
    recorrente: false,
    diaRecorrente: dia,
    numeroNF: movimento?.numeroNF ?? "",
    cnpjFornecedor: movimento?.cnpjFornecedor
      ? mascaraCnpj(movimento.cnpjFornecedor)
      : "",
    cpfPrestador: movimento?.cpfPrestador
      ? mascaraCpf(movimento.cpfPrestador)
      : "",
    dedutivel:
      movimento?.dedutivel ??
      Boolean(
        movimento?.numeroNF ||
          movimento?.cnpjFornecedor ||
          movimento?.cpfPrestador,
      ),
  };
}

function temDadosPreenchidos(data: WizardData, isEdit: boolean) {
  if (isEdit) return true;
  return (
    data.descricao.length > 0 ||
    data.valorCentavos > 0 ||
    data.tipoReceita.length > 0 ||
    data.categoria.length > 0
  );
}

export function FinanceiroLancamentoModal({
  tenantSlug,
  profissionais,
  movimento,
  onClose,
  onSaved,
  tipoInicial,
}: FinanceiroLancamentoModalProps & {
  /** "Lançar despesa" do cabeçalho: abre direto nos detalhes da despesa. */
  tipoInicial?: "RECEITA" | "DESPESA";
}) {
  const router = useRouter();
  const isEdit = Boolean(movimento);
  const formRef = useRef<HTMLFormElement>(null);
  const action = isEdit
    ? editarMovimentoManual.bind(null, tenantSlug)
    : criarMovimentoManual.bind(null, tenantSlug);
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [step, setStep] = useState<1 | 2 | 3>(isEdit || tipoInicial ? 2 : 1);
  const [data, setData] = useState<WizardData>(() => ({
    ...buildInitialData(movimento),
    ...(tipoInicial && !movimento ? { tipo: tipoInicial } : {}),
  }));
  const [erros, setErros] = useState<Record<string, string>>({});

  const handleClose = useCallback(() => {
    if (temDadosPreenchidos(data, isEdit)) {
      if (!confirm("Descartar o lançamento em andamento?")) return;
    }
    onClose();
  }, [data, isEdit, onClose]);

  useEffect(() => {
    if (!state.message) return;

    if (state.success) {
      toast.success(state.message);
      onSaved();
      router.refresh();
      onClose();
      return;
    }

    toast.error(state.message);
    if (state.fieldErrors) {
      const mapped: Record<string, string> = {};
      for (const [key, msgs] of Object.entries(state.fieldErrors)) {
        if (msgs?.[0]) mapped[key] = msgs[0];
      }
      setErros(mapped);
      setStep(2);
    }
  }, [state, onClose, onSaved, router]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClose]);

  function selecionarTipo(tipo: "RECEITA" | "DESPESA") {
    setData((prev) => ({ ...prev, tipo }));
    setErros({});
    setStep(2);
  }

  function validarPasso2(): boolean {
    const novosErros: Record<string, string> = {};

    if (data.valorCentavos < 1) {
      novosErros.valor = "Informe um valor maior que zero.";
    }
    if (data.descricao.trim().length === 1) {
      novosErros.descricao = "Descrição deve ter pelo menos 2 caracteres.";
    }
    if (!data.data) {
      novosErros.data = "Selecione uma data.";
    }
    if (data.tipo === "RECEITA" && !data.tipoReceita) {
      novosErros.tipoReceita = "Selecione o tipo de receita.";
    }
    if (data.tipo === "DESPESA" && !data.categoria) {
      novosErros.categoria = "Selecione uma categoria.";
    }
    if (data.recorrente && data.tipo === "DESPESA") {
      if (data.diaRecorrente < 1 || data.diaRecorrente > 31) {
        novosErros.diaRecorrente = "Dia deve ser entre 1 e 31.";
      }
    }

    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  }

  // Sem tela "Revisar": validou, lança (1 confirmação só).
  function irParaRevisao() {
    if (validarPasso2()) {
      handleConfirmar();
    }
  }

  function dataParaEnvio() {
    if (data.tipo === "DESPESA" && data.recorrente && !isEdit) {
      const [ano, mes] = data.data.split("-");
      const dia = String(data.diaRecorrente).padStart(2, "0");
      return `${ano}-${mes}-${dia}`;
    }
    return data.data;
  }

  function handleConfirmar() {
    const form = formRef.current;
    if (!form) return;

    const valor = (data.valorCentavos / 100).toFixed(2);
    const set = (name: string, value: string) => {
      const input = form.elements.namedItem(name) as HTMLInputElement | null;
      if (input) input.value = value;
    };

    set("tipo", data.tipo);
    // Sem descrição, vale o nome da categoria/tipo ("Aluguel", "Gorjeta").
    set(
      "descricao",
      data.descricao.trim() ||
        (data.tipo === "DESPESA" ? data.categoria : labelTipoReceita(data.tipoReceita)) ||
        "Lançamento",
    );
    set("valor", valor);
    set("data", dataParaEnvio());
    set("profissionalId", data.profissionalId);
    set("categoria", data.tipo === "DESPESA" ? data.categoria : "");
    set("tipoReceita", data.tipo === "RECEITA" ? data.tipoReceita : "");
    set("fornecedor", data.tipo === "DESPESA" ? data.fornecedor : "");
    set("formaPagamento", data.formaPagamento);
    set("observacao", data.observacao);

    const setFiscal = (name: string, value: string) => {
      const input = form.elements.namedItem(name) as HTMLInputElement | null;
      if (input) input.value = value;
    };

    setFiscal("numeroNF", data.numeroNF);
    setFiscal("cnpjFornecedor", data.cnpjFornecedor);
    setFiscal("cpfPrestador", data.cpfPrestador);

    const dedutivelInput = form.elements.namedItem("dedutivel") as HTMLInputElement;
    if (dedutivelInput) {
      dedutivelInput.value = data.dedutivel ? "on" : "";
    }

    const recorrenteInput = form.elements.namedItem("recorrente") as HTMLInputElement;
    if (recorrenteInput) {
      recorrenteInput.value =
        data.tipo === "DESPESA" && data.recorrente && !isEdit ? "on" : "";
    }

    form.requestSubmit();
  }

  const profissionalNome =
    profissionais.find((p) => p.value === data.profissionalId)?.label ?? null;
  const categoriaLabel =
    data.tipo === "RECEITA"
      ? labelTipoReceita(data.tipoReceita)
      : data.categoria;

  return (
    <div
      className={cn(styles.financeiroRoot, "fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4")}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-border bg-surface shadow-card">
        <div className="border-b border-border px-6 pb-5 pt-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className={styles.modalHeaderIcon}>
                <DollarSign className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  {isEdit ? "Editar lançamento" : "Novo lançamento"}
                </h2>
                <p className="mt-0.5 text-base text-aco">
                  {isEdit
                    ? "Atualize os dados do lançamento manual"
                    : "Registre uma receita ou despesa"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg p-1 text-muted transition-colors hover:bg-concreto/5 hover:text-foreground"
              aria-label="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <WizardProgress step={step} isEdit={isEdit} />
        </div>

        <div className="px-6 py-5">
          {step === 1 ? (
            <PassoTipo onSelect={selecionarTipo} />
          ) : step === 2 ? (
            <PassoDetalhes
              data={data}
              setData={setData}
              erros={erros}
              profissionais={profissionais}
              isEdit={isEdit}
              onVoltar={() => (isEdit ? handleClose() : setStep(1))}
              onRevisar={irParaRevisao}
            />
          ) : (
            <PassoConfirmar
              data={data}
              profissionalNome={profissionalNome}
              categoriaLabel={categoriaLabel}
              isEdit={isEdit}
              isPending={isPending}
              onVoltar={() => setStep(2)}
              onConfirmar={handleConfirmar}
            />
          )}
        </div>

        <form ref={formRef} action={formAction} className="hidden">
          {isEdit && movimento ? <input type="hidden" name="id" value={movimento.id} /> : null}
          <input type="hidden" name="tipo" />
          <input type="hidden" name="descricao" />
          <input type="hidden" name="valor" />
          <input type="hidden" name="data" />
          <input type="hidden" name="profissionalId" />
          <input type="hidden" name="categoria" />
          <input type="hidden" name="tipoReceita" />
          <input type="hidden" name="fornecedor" />
          <input type="hidden" name="formaPagamento" />
          <input type="hidden" name="observacao" />
          <input type="hidden" name="recorrente" />
          <input type="hidden" name="numeroNF" />
          <input type="hidden" name="cnpjFornecedor" />
          <input type="hidden" name="cpfPrestador" />
          <input type="hidden" name="dedutivel" />
        </form>
      </div>
    </div>
  );
}

function WizardProgress({ step, isEdit }: { step: 1 | 2 | 3; isEdit: boolean }) {
  const steps = [
    { num: 1, label: "Tipo" },
    { num: 2, label: "Detalhes" },
    { num: 3, label: "Confirmar" },
  ] as const;

  return (
    <div className="flex items-start justify-between">
      {steps.map((item, index) => {
        const concluido = step > item.num || (isEdit && item.num === 1);
        const ativo = step === item.num;
        const pendente = step < item.num && !concluido;

        return (
          <div key={item.num} className="flex flex-1 flex-col items-center">
            <div className="flex w-full items-center">
              {index > 0 ? (
                <div
                  className="h-px flex-1"
                  style={{
                    background:
                      concluido || ativo ? "var(--accent)" : "var(--border)",
                  }}
                />
              ) : (
                <div className="flex-1" />
              )}

              <div
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors",
                  concluido && "text-white",
                  ativo && !concluido && "text-tinta",
                  pendente && "border-border bg-transparent text-muted",
                )}
                style={
                  concluido
                    ? {
                        borderColor: "var(--fin-receita)",
                        background: "var(--fin-receita)",
                      }
                    : ativo && !concluido
                      ? {
                          borderColor: "var(--accent)",
                          background: "var(--accent)",
                        }
                      : undefined
                }
              >
                {concluido ? <IconCheck size={14} /> : item.num}
              </div>

              {index < steps.length - 1 ? (
                <div
                  className="h-px flex-1"
                  style={{
                    background:
                      step > item.num ? "var(--accent)" : "var(--border)",
                  }}
                />
              ) : (
                <div className="flex-1" />
              )}
            </div>

            <span
              className={cn(
                "mt-2 text-xs font-medium",
                ativo ? "text-foreground" : "text-muted",
              )}
            >
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function PassoTipo({
  onSelect,
}: {
  onSelect: (tipo: "RECEITA" | "DESPESA") => void;
}) {
  return (
    <div>
      <h3 className="mb-4 text-base font-bold text-foreground">
        Qual tipo de lançamento?
      </h3>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onSelect("RECEITA")}
          className={cn(styles.tipoToggle, styles.tipoToggleReceita)}
        >
          <ArrowDownLeft
            className="h-8 w-8"
            strokeWidth={1.75}
            style={{ color: "var(--fin-receita)" }}
          />
          <span className="text-base font-bold">Receita</span>
          <span className="text-center text-base text-muted">
            Serviço, gorjeta, produto...
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelect("DESPESA")}
          className={cn(styles.tipoToggle, styles.tipoToggleDespesa)}
        >
          <ArrowUpRight
            className="h-8 w-8"
            strokeWidth={1.75}
            style={{ color: "var(--fin-despesa)" }}
          />
          <span className="text-base font-bold">Despesa</span>
          <span className="text-center text-base text-muted">
            Produtos, aluguel, energia...
          </span>
        </button>
      </div>
    </div>
  );
}

function PassoDetalhes({
  data,
  setData,
  erros,
  profissionais,
  isEdit,
  onVoltar,
  onRevisar,
}: {
  data: WizardData;
  setData: React.Dispatch<React.SetStateAction<WizardData>>;
  erros: Record<string, string>;
  profissionais: Array<{ value: string; label: string }>;
  isEdit: boolean;
  onVoltar: () => void;
  onRevisar: () => void;
}) {
  const isReceita = data.tipo === "RECEITA";

  return (
    <div className="space-y-6">
      <h3 className="text-base font-bold text-foreground">Detalhes do lançamento</h3>

      {/* Valor primeiro: é o que o dono tem na cabeça na hora de lançar. */}
      <ValorInput
        value={data.valorCentavos}
        onChange={(centavos) =>
          setData((prev) => ({ ...prev, valorCentavos: centavos }))
        }
        error={erros.valor}
        autoFocus
      />

      <div className={styles.modalSection}>
        <p className="mb-3 text-base font-medium text-concreto">Tipo de lançamento</p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setData((prev) => ({ ...prev, tipo: "RECEITA" }))}
            className={cn(
              styles.tipoToggle,
              styles.tipoToggleReceita,
              isReceita && styles.tipoToggleReceitaSelected,
            )}
          >
            <ArrowDownLeft
              className="h-6 w-6"
              style={{ color: "var(--fin-receita)" }}
            />
            <span>Receita</span>
          </button>
          <button
            type="button"
            onClick={() => setData((prev) => ({ ...prev, tipo: "DESPESA" }))}
            className={cn(
              styles.tipoToggle,
              styles.tipoToggleDespesa,
              !isReceita && styles.tipoToggleDespesaSelected,
            )}
          >
            <ArrowUpRight
              className="h-6 w-6"
              style={{ color: "var(--fin-despesa)" }}
            />
            <span>Despesa</span>
          </button>
        </div>
      </div>

      {isReceita ? (
        <div className={styles.modalSection}>
          <p className="mb-3 text-base font-medium text-concreto">Tipo de receita</p>
          <div className="flex flex-wrap gap-2">
            {TIPOS_RECEITA.map((tipo) => {
              const Icon = TIPO_RECEITA_ICON[tipo.value] ?? IconDots;
              const selected = data.tipoReceita === tipo.value;
              return (
                <button
                  key={tipo.value}
                  type="button"
                  onClick={() =>
                    setData((prev) => ({ ...prev, tipoReceita: tipo.value }))
                  }
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
                    selected
                      ? "border-accent bg-accent/10 text-foreground"
                      : "border-border bg-surface text-aco hover:border-concreto/20",
                  )}
                >
                  <Icon size={16} />
                  {tipo.label}
                </button>
              );
            })}
          </div>
          {erros.tipoReceita ? (
            <p className="text-base text-error">{erros.tipoReceita}</p>
          ) : null}
        </div>
      ) : (
        <div className={styles.modalSection}>
          <p className="mb-3 text-base font-medium text-concreto">Categoria</p>
          <div className="max-h-56 space-y-3 overflow-y-auto pr-1">
            {CATEGORIAS_DESPESA_GRUPOS.map((grupo) => (
              <div key={grupo.grupo}>
                <p
                  className="mb-2 rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-white"
                  style={{ background: GRUPO_CORES[grupo.grupo] ?? "#64748b" }}
                >
                  {grupo.grupo}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {grupo.categorias.map((cat) => {
                    const selected = data.categoria === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          setData((prev) => ({ ...prev, categoria: cat }))
                        }
                        className={cn(
                          "rounded-xl border px-3 py-2 text-left text-sm transition-colors",
                          selected
                            ? "border-accent bg-accent/10 font-medium text-foreground"
                            : "border-border text-aco hover:border-concreto/20",
                        )}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          {erros.categoria ? (
            <p className="text-base text-error">{erros.categoria}</p>
          ) : null}
        </div>
      )}

      <div className={cn(styles.modalSection, "space-y-5")}>

      <Field label="Descrição (opcional)" error={erros.descricao}>
        <input
          type="text"
          value={data.descricao}
          onChange={(e) =>
            setData((prev) => ({ ...prev, descricao: e.target.value }))
          }
          placeholder={
            isReceita ? "Ex.: Gorjeta do cliente" : "Ex.: Compra de produtos"
          }
          className={inputClass}
        />
      </Field>

      {isReceita ? (
        <Field label="Profissional (opcional)">
          <select
            value={data.profissionalId}
            onChange={(e) =>
              setData((prev) => ({ ...prev, profissionalId: e.target.value }))
            }
            className={inputClass}
          >
            <option value="">Nenhum</option>
            {profissionais.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
      ) : (
        <Field label="Fornecedor (opcional)">
          <input
            type="text"
            value={data.fornecedor}
            onChange={(e) =>
              setData((prev) => ({ ...prev, fornecedor: e.target.value }))
            }
            placeholder="Ex: Distribuidora XYZ"
            className={inputClass}
          />
        </Field>
      )}

      <div className="space-y-2">
        <p className="text-base font-medium text-concreto">Forma de pagamento</p>
        <div className="flex flex-wrap gap-2">
          {FORMAS_PAGAMENTO.map((forma) => {
            const selected = data.formaPagamento === forma.value;
            return (
              <button
                key={forma.value}
                type="button"
                onClick={() =>
                  setData((prev) => ({
                    ...prev,
                    formaPagamento: selected ? "" : forma.value,
                  }))
                }
                className={cn(
                  "rounded-xl border px-3 py-2 text-sm font-medium transition-colors",
                  selected
                    ? "border-accent bg-accent/10 text-foreground"
                    : "border-border text-aco hover:border-concreto/20",
                )}
              >
                {FORMA_CHIP_LABELS[forma.value]}
              </button>
            );
          })}
        </div>
      </div>

      <Field label="Data" error={erros.data}>
        <input
          type="date"
          value={data.data}
          onChange={(e) =>
            setData((prev) => ({ ...prev, data: e.target.value }))
          }
          className={inputClass}
        />
      </Field>

      {!isReceita && !isEdit ? (
        <div className="space-y-3 rounded-xl border border-border bg-concreto/[0.02] p-4">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="text-sm font-medium text-foreground">
              Conta recorrente?
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={data.recorrente}
              onClick={() =>
                setData((prev) => ({ ...prev, recorrente: !prev.recorrente }))
              }
              className={cn(
                "relative h-6 w-11 rounded-full transition-colors",
                data.recorrente ? "bg-accent" : "bg-border",
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
                  data.recorrente && "translate-x-5",
                )}
              />
            </button>
          </label>

          {data.recorrente ? (
            <Field label="Dia do mês" error={erros.diaRecorrente}>
              <select
                value={data.diaRecorrente}
                onChange={(e) =>
                  setData((prev) => ({
                    ...prev,
                    diaRecorrente: Number(e.target.value),
                  }))
                }
                className={inputClass}
              >
                {Array.from({ length: 31 }, (_, i) => i + 1).map((dia) => (
                  <option key={dia} value={dia}>
                    Dia {dia}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
        </div>
      ) : null}

      {!isReceita ? (
        <div className={styles.modalSection}>
          <p className="mb-1 text-base font-medium text-concreto">
            Informações fiscais (opcional)
          </p>
          <p className="mb-4 text-sm text-muted">
            Despesas com comprovante são dedutíveis no IR.
          </p>
          <div className="space-y-4">
            <Field label="Número da NF">
              <input
                type="text"
                value={data.numeroNF}
                onChange={(e) => {
                  const numeroNF = e.target.value;
                  setData((prev) => ({
                    ...prev,
                    numeroNF,
                    dedutivel:
                      Boolean(numeroNF || prev.cnpjFornecedor || prev.cpfPrestador) ||
                      prev.dedutivel,
                  }));
                }}
                placeholder="Ex.: 12345"
                className={inputClass}
              />
            </Field>
            <Field label="CNPJ do fornecedor">
              <input
                type="text"
                inputMode="numeric"
                value={data.cnpjFornecedor}
                onInput={(e) => {
                  const cnpjFornecedor = mascaraCnpj(e.currentTarget.value);
                  setData((prev) => ({
                    ...prev,
                    cnpjFornecedor,
                    dedutivel:
                      Boolean(prev.numeroNF || cnpjFornecedor || prev.cpfPrestador) ||
                      prev.dedutivel,
                  }));
                }}
                placeholder="00.000.000/0000-00"
                className={inputClass}
              />
            </Field>
            <Field label="CPF do prestador">
              <input
                type="text"
                inputMode="numeric"
                value={data.cpfPrestador}
                onInput={(e) => {
                  const cpfPrestador = mascaraCpf(e.currentTarget.value);
                  setData((prev) => ({
                    ...prev,
                    cpfPrestador,
                    dedutivel:
                      Boolean(prev.numeroNF || prev.cnpjFornecedor || cpfPrestador) ||
                      prev.dedutivel,
                  }));
                }}
                placeholder="000.000.000-00"
                className={inputClass}
              />
            </Field>
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={data.dedutivel}
                onChange={(e) =>
                  setData((prev) => ({ ...prev, dedutivel: e.target.checked }))
                }
                className="h-4 w-4 rounded border-border accent-accent"
              />
              <span className="text-sm font-medium text-foreground">
                Despesa dedutível
              </span>
            </label>
          </div>
        </div>
      ) : null}

      <Field label="Observação (opcional)">
        <input
          type="text"
          value={data.observacao}
          onChange={(e) =>
            setData((prev) => ({ ...prev, observacao: e.target.value }))
          }
          placeholder="Anotações adicionais"
          className={inputClass}
        />
      </Field>
      </div>

      <div className="sticky -bottom-5 -mx-6 flex gap-3 border-t border-border bg-surface px-6 py-3">
        <Button type="button" variant="secondary" onClick={onVoltar}>
          Voltar
        </Button>
        <Button type="button" className="flex-1" onClick={onRevisar}>
          {isEdit ? "Salvar" : data.tipo === "DESPESA" ? "Lançar despesa" : "Lançar receita"}
        </Button>
      </div>
    </div>
  );
}

function PassoConfirmar({
  data,
  profissionalNome,
  categoriaLabel,
  isEdit,
  isPending,
  onVoltar,
  onConfirmar,
}: {
  data: WizardData;
  profissionalNome: string | null;
  categoriaLabel: string;
  isEdit: boolean;
  isPending: boolean;
  onVoltar: () => void;
  onConfirmar: () => void;
}) {
  const isReceita = data.tipo === "RECEITA";
  const dataFormatada = formatarData(dataInputToDate(dataParaEnvioLocal(data)));

  return (
    <div className="space-y-5">
      <h3 className="text-base font-semibold text-foreground">Confirmar</h3>

      <div className="rounded-2xl border border-border bg-concreto/[0.03] p-6 text-center">
        <span
          className="inline-block rounded-full px-3 py-1 text-sm font-bold uppercase tracking-wide"
          style={
            isReceita
              ? {
                  background: "color-mix(in srgb, var(--fin-receita) 15%, var(--surface))",
                  color: "var(--fin-receita)",
                }
              : {
                  background: "color-mix(in srgb, var(--fin-despesa) 15%, var(--surface))",
                  color: "var(--fin-despesa)",
                }
          }
        >
          {data.tipo}
        </span>

        <p className="mt-4 text-[36px] font-bold leading-none text-foreground">
          {centavosParaInput(data.valorCentavos)}
        </p>

        <p className="mt-3 text-sm text-aco">{categoriaLabel}</p>
        <p className="mt-1 text-sm font-medium text-foreground">{data.descricao}</p>

        <div className="mt-5 space-y-2 text-left text-sm text-aco">
          {profissionalNome ? (
            <p>
              <span className="text-muted">Profissional:</span> {profissionalNome}
            </p>
          ) : null}
          {!isReceita && data.fornecedor ? (
            <p>
              <span className="text-muted">Fornecedor:</span> {data.fornecedor}
            </p>
          ) : null}
          {data.formaPagamento ? (
            <p className="flex items-center gap-2">
              <IconCreditCard size={16} />
              {labelFormaPagamento(data.formaPagamento)}
            </p>
          ) : null}
          <p className="flex items-center gap-2">
            <IconCalendar size={16} />
            {dataFormatada}
          </p>
          {data.recorrente && !isEdit && data.tipo === "DESPESA" ? (
            <p>Recorrente — vence todo dia {data.diaRecorrente}</p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <Button
          type="button"
          size="lg"
          className="w-full rounded-xl"
          style={
            isReceita
              ? { background: "var(--fin-receita)" }
              : { background: "var(--fin-despesa)" }
          }
          disabled={isPending}
          onClick={onConfirmar}
        >
          {isPending
            ? "Salvando..."
            : isEdit
              ? "Salvar alterações"
              : "Confirmar lançamento"}
        </Button>
        <Button type="button" variant="secondary" onClick={onVoltar}>
          Voltar
        </Button>
      </div>
    </div>
  );
}

function dataParaEnvioLocal(data: WizardData) {
  if (data.tipo === "DESPESA" && data.recorrente) {
    const [ano, mes] = data.data.split("-");
    const dia = String(data.diaRecorrente).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
  }
  return data.data;
}

function ValorInput({
  value,
  onChange,
  error,
  autoFocus,
}: {
  value: number;
  onChange: (centavos: number) => void;
  error?: string;
  autoFocus?: boolean;
}) {
  return (
    <div className="space-y-2">
      <p className="text-base font-medium text-concreto">Valor</p>
      <input
        type="text"
        inputMode="numeric"
        autoFocus={autoFocus}
        aria-label="Valor"
        value={value > 0 ? centavosParaInput(value) : ""}
        onChange={(e) => onChange(parseMoedaDigitada(e.target.value))}
        placeholder="R$ 0,00"
        className={cn(
          inputClass,
          "py-4 text-center text-[28px] font-bold",
        )}
      />
      {error ? <p className="text-base text-error">{error}</p> : null}
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label className="block text-base font-medium text-concreto">{label}</label>
      {children}
      {error ? <p className="text-base text-error">{error}</p> : null}
    </div>
  );
}

const inputClass = PANEL_INPUT_CLASS;
