"use client";

import {
  criarProfissional,
  editarProfissional,
  voltarASeguirHorarioUnidade,
  type ProfissionalActionState,
} from "@/actions/tenant/profissionais";
import styles from "@/components/tenant/profissionais/profissionais.module.css";
import { DIAS_SEMANA, DIA_SEMANA_LABELS } from "@/lib/dia-semana";
import type { DiaSemana } from "@/generated/prisma/client";
import { resolveTenantHref } from "@/lib/tenant-href";
import {
  detectarHorariosInconsistentes,
  type HorarioFuncionamentoDia,
} from "@/lib/validations/profissional-horario";
import { timeStringToDate } from "@/lib/validations/profissional";
import { cn } from "@/lib/cn";
import { mascaraCnpj, mascaraCpf } from "@/lib/document-mask";
import { TIPOS_PRESTADOR } from "@/lib/fiscal-constants";
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  Copy,
  ImagePlus,
  Store,
  Upload,
  UtensilsCrossed,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { vocabDe } from "@/lib/nicho-vocabulario";
import { especialidadesDoProfissional } from "@/lib/profissional-especialidades";
import { segmentAssets } from "@/lib/segment-assets";
import { toast } from "sonner";

const initialState: ProfissionalActionState = {
  success: false,
  message: "",
};

type HorarioDia = {
  ativo: boolean;
  horaInicio: string;
  horaFim: string;
};

type HorarioProfissional = {
  diaSemana: DiaSemana;
  horaInicio: string;
  horaFim: string;
};

type ProfissionalFormProps = {
  tenantSlug: string;
  basePath: string;
  mode: "create" | "edit";
  horariosFuncionamento: Partial<Record<DiaSemana, HorarioFuncionamentoDia>>;
  profissional?: {
    id: string;
    nome: string;
    especialidade: string;
    percentualComissao: string | null;
    ativo: boolean;
    foto: string | null;
    almocoAtivo: boolean;
    almocoInicio: string | null;
    almocoFim: string | null;
    horarios: HorarioProfissional[];
    segueHorarioUnidade: boolean;
    tipoPrestador: string | null;
    cpf: string | null;
    cnpj: string | null;
  };
  nicho?: string | null;
  subSegmento?: string | null;
};

function SectionTitle({
  icon: Icon,
  children,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className={cn(styles.sectionDivider, "pt-6 first:pt-0")}>
      <div className="mb-4 flex items-center gap-2">
        {Icon ? <Icon className="h-4 w-4 text-[var(--primary)]" /> : null}
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
          {children}
        </p>
      </div>
    </div>
  );
}

function ToggleSwitch({
  checked,
  onChange,
  label,
  id,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  id: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="text-sm font-medium text-[var(--foreground)]">
        {label}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-full transition-colors",
          checked ? "bg-[var(--primary)]" : "bg-[color-mix(in_srgb,var(--muted-foreground)_25%,var(--card))]",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-[var(--background)] shadow transition-transform",
            checked ? "translate-x-5" : "translate-x-0",
          )}
        />
      </button>
    </div>
  );
}

function buildInitialHorarios(
  horariosFuncionamento: Partial<Record<DiaSemana, HorarioFuncionamentoDia>>,
  horarios?: HorarioProfissional[],
): Record<DiaSemana, HorarioDia> {
  const map = {} as Record<DiaSemana, HorarioDia>;

  for (const dia of DIAS_SEMANA) {
    const existente = horarios?.find((horario) => horario.diaSemana === dia);
    const funcionamento = horariosFuncionamento[dia];

    map[dia] = {
      ativo: Boolean(existente),
      horaInicio: existente?.horaInicio ?? funcionamento?.horaInicio ?? "09:00",
      horaFim: existente?.horaFim ?? funcionamento?.horaFim ?? "18:00",
    };
  }

  return map;
}

export function ProfissionalForm({
  tenantSlug,
  basePath,
  mode,
  horariosFuncionamento,
  profissional,
  nicho,
  subSegmento,
}: ProfissionalFormProps) {
  const v = vocabDe(nicho, subSegmento);
  const assets = segmentAssets(nicho, subSegmento);
  const especialidadeOpcoes = useMemo(() => {
    const base = especialidadesDoProfissional(nicho, subSegmento);
    const atual = profissional?.especialidade?.trim();
    if (atual && !base.includes(atual)) return [atual, ...base];
    return base;
  }, [nicho, subSegmento, profissional?.especialidade]);
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const action =
    mode === "create"
      ? criarProfissional.bind(null, tenantSlug)
      : editarProfissional.bind(null, tenantSlug);
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [horarios, setHorarios] = useState<Record<DiaSemana, HorarioDia>>(() =>
    buildInitialHorarios(horariosFuncionamento, profissional?.horarios),
  );
  const [segueUnidade, setSegueUnidade] = useState(
    profissional?.segueHorarioUnidade ?? true,
  );
  const [voltandoAUnidade, startVoltarAUnidade] = useTransition();
  const [removerFoto, setRemoverFoto] = useState(false);
  const [previewFoto, setPreviewFoto] = useState<string | null>(
    profissional?.foto ?? null,
  );
  const [dragOver, setDragOver] = useState(false);
  const [ativo, setAtivo] = useState(profissional?.ativo ?? true);
  const [almocoAtivo, setAlmocoAtivo] = useState(profissional?.almocoAtivo ?? false);
  const [almocoInicio, setAlmocoInicio] = useState(
    profissional?.almocoInicio ?? "12:00",
  );
  const [almocoFim, setAlmocoFim] = useState(profissional?.almocoFim ?? "13:00");
  const [comissao, setComissao] = useState(profissional?.percentualComissao ?? "");
  const [tipoPrestador, setTipoPrestador] = useState(
    profissional?.tipoPrestador ?? "",
  );
  const [cpf, setCpf] = useState(
    profissional?.cpf ? mascaraCpf(profissional.cpf) : "",
  );
  const [cnpj, setCnpj] = useState(
    profissional?.cnpj ? mascaraCnpj(profissional.cnpj) : "",
  );

  const mostraCpf =
    tipoPrestador === "AUTONOMO" || tipoPrestador === "CLT";
  const mostraCnpj = tipoPrestador === "MEI" || tipoPrestador === "PJ";

  const listPath = resolveTenantHref(basePath, "/profissionais");

  const comissaoPreview = useMemo(() => {
    const pct = Number(comissao);
    if (!comissao.trim() || !Number.isFinite(pct) || pct <= 0) return null;
    const valor = Math.round((100 * pct) / 100);
    return valor;
  }, [comissao]);

  const horariosParaValidacao = useMemo(
    () =>
      DIAS_SEMANA.map((dia) => ({
        diaSemana: dia,
        ativo: horarios[dia].ativo,
        horaInicio: horarios[dia].horaInicio,
        horaFim: horarios[dia].horaFim,
      })),
    [horarios],
  );

  const horariosFuncionamentoRefs = useMemo(
    () =>
      DIAS_SEMANA.flatMap((dia) => {
        const item = horariosFuncionamento[dia];
        if (!item) return [];
        return [
          {
            diaSemana: dia,
            horaInicio: timeStringToDate(item.horaInicio),
            horaFim: timeStringToDate(item.horaFim),
          },
        ];
      }),
    [horariosFuncionamento],
  );

  const diasInconsistentes = useMemo(
    () =>
      detectarHorariosInconsistentes(
        horariosParaValidacao,
        horariosFuncionamentoRefs,
      ),
    [horariosParaValidacao, horariosFuncionamentoRefs],
  );

  const temInconsistencia = !segueUnidade && diasInconsistentes.length > 0;
  const diasFuncionamento = DIAS_SEMANA.filter((dia) => horariosFuncionamento[dia]);

  useEffect(() => {
    if (!state.message) return;

    if (state.success) {
      toast.success(state.message);
      router.push(listPath);
      return;
    }

    toast.error(state.message);
  }, [state, router, listPath]);

  useEffect(() => {
    return () => {
      if (previewFoto?.startsWith("blob:")) {
        URL.revokeObjectURL(previewFoto);
      }
    };
  }, [previewFoto]);

  function applyFotoFile(file: File) {
    if (previewFoto?.startsWith("blob:")) {
      URL.revokeObjectURL(previewFoto);
    }
    setPreviewFoto(URL.createObjectURL(file));
    setRemoverFoto(false);

    const dt = new DataTransfer();
    dt.items.add(file);
    if (fileRef.current) {
      fileRef.current.files = dt.files;
    }
  }

  function handleFotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      setPreviewFoto(profissional?.foto ?? null);
      return;
    }
    applyFotoFile(file);
  }

  function handleDrop(event: React.DragEvent) {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file?.type.startsWith("image/")) {
      applyFotoFile(file);
    }
  }

  function toggleDia(dia: DiaSemana) {
    const funcionamento = horariosFuncionamento[dia];
    const atual = horarios[dia];

    if (!funcionamento && !atual.ativo) return;

    if (atual.ativo) {
      setHorarios((current) => ({
        ...current,
        [dia]: { ...current[dia], ativo: false },
      }));
      return;
    }

    if (!funcionamento) return;

    setHorarios((current) => ({
      ...current,
      [dia]: {
        ativo: true,
        horaInicio: funcionamento.horaInicio,
        horaFim: funcionamento.horaFim,
      },
    }));
  }

  function updateHorario(
    dia: DiaSemana,
    field: "horaInicio" | "horaFim",
    value: string,
  ) {
    setHorarios((current) => ({
      ...current,
      [dia]: { ...current[dia], [field]: value },
    }));
  }

  function copiarHorarioBarbearia() {
    setHorarios((current) => {
      const next = { ...current };
      for (const dia of DIAS_SEMANA) {
        const funcionamento = horariosFuncionamento[dia];
        if (funcionamento) {
          next[dia] = {
            ativo: true,
            horaInicio: funcionamento.horaInicio,
            horaFim: funcionamento.horaFim,
          };
        } else {
          next[dia] = { ...next[dia], ativo: false };
        }
      }
      return next;
    });
    toast.success(`Horários preenchidos com o funcionamento ${v.negocioPrep}.`);
  }

  function definirHorarioProprio() {
    // Parte do funcionamento quando ainda não há horário próprio para ajustar.
    if (!DIAS_SEMANA.some((dia) => horarios[dia].ativo)) {
      setHorarios((current) => {
        const next = { ...current };
        for (const dia of DIAS_SEMANA) {
          const funcionamento = horariosFuncionamento[dia];
          if (funcionamento) {
            next[dia] = {
              ativo: true,
              horaInicio: funcionamento.horaInicio,
              horaFim: funcionamento.horaFim,
            };
          }
        }
        return next;
      });
    }
    setSegueUnidade(false);
  }

  function voltarASeguirUnidade() {
    // Só o horário próprio já salvo precisa ir ao servidor; o resto é estado do form.
    if (mode !== "edit" || !profissional || profissional.segueHorarioUnidade) {
      setSegueUnidade(true);
      return;
    }

    startVoltarAUnidade(async () => {
      const result = await voltarASeguirHorarioUnidade(tenantSlug, profissional.id);
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      setSegueUnidade(true);
      toast.success(result.message);
      router.refresh();
    });
  }

  function isDiaCheckboxDisabled(dia: DiaSemana) {
    const funcionamento = horariosFuncionamento[dia];
    const ativoDia = horarios[dia].ativo;
    return !funcionamento && !ativoDia;
  }

  const titulo = mode === "create" ? "Novo profissional" : "Editar profissional";

  return (
    <div className={cn(styles.wrapper)}>
      <div className="mb-8">
        <Link
          href={listPath}
          className="inline-flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para equipe
        </Link>
        <h1 className="mt-4 font-display text-2xl font-bold text-[var(--foreground)]">
          {titulo}
        </h1>
        {mode === "edit" && profissional ? (
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Atualize os dados de {profissional.nome}
          </p>
        ) : (
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Cadastre um membro da equipe e defina horários de trabalho
          </p>
        )}
      </div>

      <form action={formAction} className="flex max-h-[calc(100dvh-10rem)] flex-col overflow-hidden">
        {mode === "edit" && profissional ? (
          <input type="hidden" name="id" value={profissional.id} />
        ) : null}

        <input type="hidden" name="removerFoto" value={removerFoto ? "true" : "false"} />
        <input type="hidden" name="almocoAtivo" value={almocoAtivo ? "true" : "false"} />
        <input
          type="hidden"
          name="segueHorarioUnidade"
          value={segueUnidade ? "true" : "false"}
        />
        <input type="hidden" name="ativo" value={ativo ? "on" : ""} />
        <input type="hidden" name="tipoPrestador" value={tipoPrestador} />
        <input type="hidden" name="cpf" value={mostraCpf ? cpf : ""} />
        <input type="hidden" name="cnpj" value={mostraCnpj ? cnpj : ""} />

        <div className="flex-1 space-y-2 overflow-y-auto pr-1">
          <SectionTitle>Informações básicas</SectionTitle>
          <div className={cn(styles.sectionCard, "space-y-4 p-5")}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="sm:col-span-2 lg:col-span-1">
                <label htmlFor="nome" className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">
                  Nome
                </label>
                <input
                  id="nome"
                  name="nome"
                  defaultValue={profissional?.nome}
                  placeholder={assets.placeholders.professionalName}
                  className={styles.input}
                />
                {state.fieldErrors?.nome?.[0] ? (
                  <p className="mt-1 text-xs text-[var(--prof-danger)]">{state.fieldErrors.nome[0]}</p>
                ) : null}
              </div>
              <div>
                <label htmlFor="especialidade" className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">
                  Especialidade
                </label>
                {especialidadeOpcoes.length > 0 ? (
                  <select
                    id="especialidade"
                    name="especialidade"
                    defaultValue={profissional?.especialidade ?? especialidadeOpcoes[0]}
                    className={styles.input}
                  >
                    {especialidadeOpcoes.map((opcao) => (
                      <option key={opcao} value={opcao}>
                        {opcao}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="especialidade"
                    name="especialidade"
                    defaultValue={profissional?.especialidade}
                    placeholder="Ex.: Barba e corte"
                    className={styles.input}
                  />
                )}
                {state.fieldErrors?.especialidade?.[0] ? (
                  <p className="mt-1 text-xs text-[var(--prof-danger)]">
                    {state.fieldErrors.especialidade[0]}
                  </p>
                ) : null}
              </div>
              <div>
                <label htmlFor="percentualComissao" className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">
                  Comissão (%)
                </label>
                <input
                  id="percentualComissao"
                  name="percentualComissao"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={comissao}
                  onChange={(e) => setComissao(e.target.value)}
                  placeholder="Ex.: 30"
                  className={styles.input}
                />
                {state.fieldErrors?.percentualComissao?.[0] ? (
                  <p className="mt-1 text-xs text-[var(--prof-danger)]">
                    {state.fieldErrors.percentualComissao[0]}
                  </p>
                ) : null}
              </div>
            </div>
            {comissaoPreview != null ? (
              <p className="rounded-xl bg-[color-mix(in_srgb,var(--primary)_8%,var(--card))] px-4 py-3 text-sm text-[var(--foreground)]">
                De cada <strong>R$ 100</strong>,{" "}
                <strong className="text-[var(--primary)]">R$ {comissaoPreview}</strong> vai para
                o profissional
              </p>
            ) : null}
          </div>

          <SectionTitle>Dados fiscais</SectionTitle>
          <div className={cn(styles.sectionCard, "space-y-4 p-5")}>
            <p className="text-xs text-[var(--muted-foreground)]">
              Necessário para lançar comissões como despesa dedutível.
            </p>
            <div>
              <label
                htmlFor="tipoPrestadorSelect"
                className="mb-1.5 block text-sm font-medium text-[var(--foreground)]"
              >
                Tipo de prestador
              </label>
              <select
                id="tipoPrestadorSelect"
                value={tipoPrestador}
                onChange={(event) => setTipoPrestador(event.target.value)}
                className={styles.input}
              >
                <option value="">Selecione</option>
                {TIPOS_PRESTADOR.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            {mostraCpf ? (
              <div>
                <label
                  htmlFor="cpf"
                  className="mb-1.5 block text-sm font-medium text-[var(--foreground)]"
                >
                  CPF
                </label>
                <input
                  id="cpf"
                  type="text"
                  inputMode="numeric"
                  value={cpf}
                  onInput={(event) => setCpf(mascaraCpf(event.currentTarget.value))}
                  placeholder="000.000.000-00"
                  className={styles.input}
                />
              </div>
            ) : null}
            {mostraCnpj ? (
              <div>
                <label
                  htmlFor="cnpj"
                  className="mb-1.5 block text-sm font-medium text-[var(--foreground)]"
                >
                  CNPJ
                </label>
                <input
                  id="cnpj"
                  type="text"
                  inputMode="numeric"
                  value={cnpj}
                  onInput={(event) => setCnpj(mascaraCnpj(event.currentTarget.value))}
                  placeholder="00.000.000/0000-00"
                  className={styles.input}
                />
              </div>
            ) : null}
          </div>

          <SectionTitle icon={ImagePlus}>Foto</SectionTitle>
          <div className={cn(styles.sectionCard, "p-5")}>
            <input
              ref={fileRef}
              id="foto"
              name="foto"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFotoChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={cn(
                styles.dropzone,
                "flex w-full flex-col items-center justify-center rounded-2xl p-8 transition",
                dragOver && styles.dropzoneActive,
              )}
            >
              {previewFoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewFoto}
                  alt="Pré-visualização"
                  className="mb-4 h-32 w-32 rounded-full object-cover ring-4 ring-[var(--border)]"
                />
              ) : (
                <ImagePlus className="mb-3 h-12 w-12 text-[var(--muted-foreground)]" />
              )}
              <span className="flex items-center gap-2 text-sm font-medium text-[var(--foreground)]">
                <Upload className="h-4 w-4" />
                Arraste uma foto ou clique para selecionar
              </span>
              <span className="mt-1 text-xs text-[var(--muted-foreground)]">
                JPG, PNG, WebP ou GIF — máximo 5 MB
              </span>
            </button>
            {previewFoto && !removerFoto ? (
              <button
                type="button"
                onClick={() => {
                  setRemoverFoto(true);
                  if (previewFoto.startsWith("blob:")) {
                    URL.revokeObjectURL(previewFoto);
                  }
                  setPreviewFoto(null);
                  if (fileRef.current) fileRef.current.value = "";
                }}
                className="mt-4 text-sm font-medium text-[var(--muted-foreground)] transition hover:text-[var(--prof-danger)]"
              >
                Remover foto
              </button>
            ) : null}
          </div>

          <SectionTitle>Status</SectionTitle>
          <div className={cn(styles.sectionCard, "p-5")}>
            <ToggleSwitch
              id="ativo-toggle"
              label="Profissional ativo"
              checked={ativo}
              onChange={setAtivo}
            />
          </div>

          <SectionTitle icon={Clock}>Horário de trabalho</SectionTitle>
          {segueUnidade ? (
            <div className={cn(styles.sectionCard, "space-y-4 p-5")}>
              <div className="flex items-start gap-3">
                <Store className="mt-0.5 h-5 w-5 shrink-0 text-[var(--primary)]" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    Segue o horário {v.negocioPrep}
                  </p>
                  <p className="text-sm text-[var(--muted-foreground)]">
                    {diasFuncionamento.length > 0
                      ? diasFuncionamento
                          .map(
                            (dia) =>
                              `${DIA_SEMANA_LABELS[dia]} ${horariosFuncionamento[dia]!.horaInicio}–${horariosFuncionamento[dia]!.horaFim}`,
                          )
                          .join(" · ")
                      : `O horário de funcionamento ${v.negocioPrep} ainda não foi definido.`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={definirHorarioProprio}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--foreground)] transition hover:bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))]"
              >
                <Clock className="h-4 w-4 text-[var(--primary)]" />
                Definir horário próprio
              </button>
            </div>
          ) : (
          <div className="space-y-3">
            {temInconsistencia ? (
              <div
                className="flex items-start gap-3 rounded-xl border border-[color-mix(in_srgb,var(--prof-danger)_35%,var(--border))] bg-[color-mix(in_srgb,var(--prof-danger)_8%,var(--card))] p-4"
                role="alert"
              >
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--prof-danger)]" />
                <p className="text-sm text-[var(--prof-danger)]">
                  Este profissional possui horários fora do funcionamento atual {v.negocioPrep}.
                  Ajuste antes de salvar.
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={voltarASeguirUnidade}
                disabled={voltandoAUnidade}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--foreground)] transition hover:bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))] disabled:opacity-60"
              >
                <Store className="h-4 w-4 text-[var(--primary)]" />
                Voltar a seguir o horário {v.negocioPrep}
              </button>
              <button
                type="button"
                onClick={copiarHorarioBarbearia}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--foreground)] transition hover:bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))]"
              >
                <Copy className="h-4 w-4 text-[var(--primary)]" />
                Copiar horário {v.negocioPrep}
              </button>
            </div>

            <div className="space-y-3">
              {DIAS_SEMANA.map((dia) => {
                const funcionamento = horariosFuncionamento[dia];
                const inconsistente = diasInconsistentes.includes(dia);
                const checkboxDisabled = isDiaCheckboxDisabled(dia);

                return (
                  <div
                    key={dia}
                    className={cn(
                      styles.sectionCard,
                      "flex flex-col gap-3 p-4 sm:flex-row sm:items-center",
                      inconsistente && "border-[color-mix(in_srgb,var(--prof-danger)_40%,var(--border))]",
                    )}
                  >
                    <label
                      className={cn(
                        "flex min-w-44 items-center gap-3 text-sm font-medium text-[var(--foreground)]",
                        checkboxDisabled && "cursor-not-allowed opacity-60",
                      )}
                    >
                      <input
                        type="checkbox"
                        name={`horario_${dia}_ativo`}
                        checked={horarios[dia].ativo}
                        disabled={checkboxDisabled}
                        onChange={() => toggleDia(dia)}
                        className="h-4 w-4 rounded border-[var(--border)] accent-[var(--primary)] disabled:cursor-not-allowed"
                      />
                      <span>{DIA_SEMANA_LABELS[dia]}</span>
                    </label>

                    {horarios[dia].ativo ? (
                      <div className="flex flex-1 flex-wrap items-center gap-3">
                        <input
                          type="time"
                          name={`horario_${dia}_inicio`}
                          value={horarios[dia].horaInicio}
                          min={funcionamento?.horaInicio}
                          max={funcionamento?.horaFim}
                          onChange={(event) =>
                            updateHorario(dia, "horaInicio", event.target.value)
                          }
                          className={cn(styles.input, "w-auto min-w-[120px]")}
                        />
                        <span className="text-sm text-[var(--muted-foreground)]">até</span>
                        <input
                          type="time"
                          name={`horario_${dia}_fim`}
                          value={horarios[dia].horaFim}
                          min={funcionamento?.horaInicio}
                          max={funcionamento?.horaFim}
                          onChange={(event) =>
                            updateHorario(dia, "horaFim", event.target.value)
                          }
                          className={cn(styles.input, "w-auto min-w-[120px]")}
                        />
                      </div>
                    ) : (
                      <>
                        <input type="hidden" name={`horario_${dia}_inicio`} value="" />
                        <input type="hidden" name={`horario_${dia}_fim`} value="" />
                        <span className="text-sm text-[var(--muted-foreground)]">
                          {funcionamento ? "Dia desativado" : v.negocioFechado}
                        </span>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          )}

          <SectionTitle icon={UtensilsCrossed}>Horário de almoço</SectionTitle>
          <div className={cn(styles.sectionCard, "space-y-4 p-5")}>
            <ToggleSwitch
              id="almoco-toggle"
              label="Bloquear horário de almoço deste profissional"
              checked={almocoAtivo}
              onChange={setAlmocoAtivo}
            />
            <p className="text-xs text-[var(--muted-foreground)]">
              Se não configurado, o profissional segue o horário de almoço geral {v.negocioPrep}
              (se ativo).
            </p>

            {almocoAtivo ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="almocoInicio" className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">
                    Início
                  </label>
                  <input
                    id="almocoInicio"
                    name="almocoInicio"
                    type="time"
                    value={almocoInicio}
                    onChange={(event) => setAlmocoInicio(event.target.value)}
                    className={styles.input}
                  />
                </div>
                <div>
                  <label htmlFor="almocoFim" className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">
                    Fim
                  </label>
                  <input
                    id="almocoFim"
                    name="almocoFim"
                    type="time"
                    value={almocoFim}
                    onChange={(event) => setAlmocoFim(event.target.value)}
                    className={styles.input}
                  />
                </div>
              </div>
            ) : (
              <>
                <input type="hidden" name="almocoInicio" value="" />
                <input type="hidden" name="almocoFim" value="" />
              </>
            )}
          </div>
        </div>

        <div className={cn(styles.formFooter, "shrink-0 px-1 py-4")}>
          <div className="flex justify-end gap-3">
            <Link
              href={listPath}
              className="rounded-xl border border-[var(--border)] px-5 py-2.5 text-sm font-medium text-[var(--foreground)] transition hover:bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))]"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={isPending || temInconsistencia}
              className="rounded-xl btn-primary px-5 py-2.5 text-sm font-semibold transition hover:opacity-90 disabled:opacity-50"
            >
              {isPending ? "Salvando…" : "Salvar"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
