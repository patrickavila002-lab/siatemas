"use client";

import { buscarClientes } from "@/actions/tenant/agenda";
import {
  atualizarPet,
  criarPet,
  excluirPet,
  type PetActionState,
} from "@/actions/tenant/pets";
import { PetAvatar } from "@/components/tenant/pets/pet-avatar";
import { Button } from "@/components/ui/button";
import {
  PANEL_INPUT_CLASS,
  PANEL_SELECT_CLASS,
  PANEL_TEXTAREA_CLASS,
} from "@/components/ui/panel-input";
import { cn } from "@/lib/cn";
import { Panel } from "@/components/ui/panel";
import {
  PORTE_LABELS,
  PORTE_VALUES,
  SEXO_LABELS,
  SEXO_VALUES,
  TEMPERAMENTO_LABELS,
  TEMPERAMENTO_VALUES,
  toDateInputValue,
} from "@/lib/petshop";
import { mascaraTelefoneBR } from "@/lib/phone-mask";
import { resolveTenantHref } from "@/lib/tenant-href";
import { normalizeUploadPublicUrl } from "@/lib/upload-public-url";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const initialState: PetActionState = { success: false, message: "" };

type TutorOption = { id: string; nome: string; telefone: string };

export type PetFormValues = {
  id: string;
  clienteId: string;
  tutorNome: string;
  nome: string;
  raca: string | null;
  porte: string | null;
  peso: number | null;
  nascimento: Date | string | null;
  sexo: string | null;
  temperamento: string | null;
  alergias: string | null;
  observacoes: string | null;
  fotoUrl: string | null;
};

type PetFormProps = {
  tenantSlug: string;
  basePath: string;
  mode: "create" | "edit";
  pet?: PetFormValues;
  tutorInicial?: TutorOption | null;
  showDelete?: boolean;
};

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Panel title={title}>
      {description ? <p className="-mt-1 mb-5 text-sm text-aco">{description}</p> : null}
      {children}
    </Panel>
  );
}

function FieldLabel({
  htmlFor,
  children,
}: {
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-2 block text-sm font-medium tracking-wide text-foreground"
    >
      {children}
    </label>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-error">{message}</p>;
}

export function PetForm({
  tenantSlug,
  basePath,
  mode,
  pet,
  tutorInicial,
  showDelete = false,
}: PetFormProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const action =
    mode === "create"
      ? criarPet.bind(null, tenantSlug)
      : atualizarPet.bind(null, tenantSlug, pet!.id);
  const [state, formAction, pending] = useActionState(action, initialState);
  const listHref = resolveTenantHref(basePath, "/pets");

  const lockedTutor = Boolean(tutorInicial);
  const [tutorModo, setTutorModo] = useState<"existente" | "novo">(
    tutorInicial || pet?.clienteId ? "existente" : "existente",
  );
  const [tutor, setTutor] = useState<TutorOption | null>(
    tutorInicial ??
      (pet ? { id: pet.clienteId, nome: pet.tutorNome, telefone: "" } : null),
  );
  const [buscaTutor, setBuscaTutor] = useState(tutorInicial?.nome ?? "");
  const [resultados, setResultados] = useState<TutorOption[]>([]);
  const [tutorNome, setTutorNome] = useState("");
  const [tutorTelefone, setTutorTelefone] = useState("");
  const [previewFoto, setPreviewFoto] = useState<string | null>(
    normalizeUploadPublicUrl(pet?.fotoUrl) ?? pet?.fotoUrl ?? null,
  );
  const [removerFoto, setRemoverFoto] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  useEffect(() => {
    if (!state.message) return;
    if (state.success) {
      toast.success(state.message);
      if (mode === "create") {
        router.push(listHref);
      } else {
        router.refresh();
      }
      return;
    }
    toast.error(state.message);
  }, [listHref, mode, router, state]);

  useEffect(() => {
    if (tutorModo !== "existente" || lockedTutor) return;
    const termo = buscaTutor.trim();
    if (termo.length < 2 || tutor) {
      setResultados([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void buscarClientes(tenantSlug, termo).then(setResultados);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [buscaTutor, lockedTutor, tenantSlug, tutor, tutorModo]);

  function onFotoChange(file: File | undefined) {
    if (!file) return;
    setRemoverFoto(false);
    setPreviewFoto(URL.createObjectURL(file));
  }

  async function handleExcluir() {
    if (!pet) return;
    if (!confirm(`Excluir "${pet.nome}"? Esta ação não pode ser desfeita.`)) {
      return;
    }
    setExcluindo(true);
    const result = await excluirPet(tenantSlug, pet.id);
    if (result.success) {
      toast.success(result.message);
      router.push(listHref);
      return;
    }
    setExcluindo(false);
    toast.error(result.message);
  }

  const err = (name: string) => state.fieldErrors?.[name]?.[0];

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="removerFoto" value={removerFoto ? "true" : "false"} />
      {tutorModo === "existente" && tutor ? (
        <input type="hidden" name="clienteId" value={tutor.id} />
      ) : null}

      <FormSection
        title="Tutor"
        description="Todo pet precisa de um tutor — busque um cadastro ou crie agora."
      >
        <div className="mb-4 flex flex-wrap gap-2">
          {(
            [
              ["existente", "Tutor existente"],
              ["novo", "Novo tutor"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              disabled={lockedTutor}
              onClick={() => {
                setTutorModo(value);
                if (value === "novo") setTutor(null);
              }}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition",
                tutorModo === value
                  ? "bg-luz-servico/15 text-luz-servico ring-luz-servico/30"
                  : "text-muted ring-border hover:text-foreground",
                lockedTutor && "cursor-not-allowed opacity-60",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tutorModo === "existente" ? (
          <div>
            <FieldLabel htmlFor="buscaTutor">Buscar tutor</FieldLabel>
            {tutor ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
                <div>
                  <p className="font-medium text-foreground">{tutor.nome}</p>
                  {tutor.telefone ? (
                    <p className="text-sm text-muted">{tutor.telefone}</p>
                  ) : null}
                </div>
                {lockedTutor ? null : (
                  <button
                    type="button"
                    className="text-sm text-muted hover:text-foreground"
                    onClick={() => {
                      setTutor(null);
                      setBuscaTutor("");
                    }}
                  >
                    Trocar
                  </button>
                )}
              </div>
            ) : (
              <>
                <input
                  id="buscaTutor"
                  type="search"
                  value={buscaTutor}
                  onChange={(event) => setBuscaTutor(event.target.value)}
                  placeholder="Nome ou telefone"
                  className={PANEL_INPUT_CLASS}
                  autoComplete="off"
                />
                {resultados.length > 0 ? (
                  <ul className="mt-2 overflow-hidden rounded-xl border border-border bg-surface">
                    {resultados.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className="flex w-full flex-col items-start px-4 py-3 text-left hover:bg-luz-servico/8"
                          onClick={() => {
                            setTutor(item);
                            setBuscaTutor(item.nome);
                            setResultados([]);
                          }}
                        >
                          <span className="font-medium text-foreground">
                            {item.nome}
                          </span>
                          <span className="text-sm text-muted">{item.telefone}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
            )}
            <FieldError message={err("clienteId")} />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="tutorNome">Nome do tutor</FieldLabel>
              <input
                id="tutorNome"
                name="tutorNome"
                value={tutorNome}
                onChange={(event) => setTutorNome(event.target.value)}
                className={PANEL_INPUT_CLASS}
                placeholder="Nome completo"
              />
              <FieldError message={err("tutorNome")} />
            </div>
            <div>
              <FieldLabel htmlFor="tutorTelefone">Telefone</FieldLabel>
              <input
                id="tutorTelefone"
                name="tutorTelefone"
                value={tutorTelefone}
                onChange={(event) =>
                  setTutorTelefone(mascaraTelefoneBR(event.target.value))
                }
                className={PANEL_INPUT_CLASS}
                placeholder="(11) 99999-9999"
              />
              <FieldError message={err("tutorTelefone")} />
            </div>
          </div>
        )}
      </FormSection>

      <FormSection title="Foto" description="JPG, PNG ou WebP — até 5 MB.">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <PetAvatar nome={pet?.nome || "Pet"} fotoUrl={previewFoto} size="xl" />
          <div className="space-y-3">
            <input
              ref={fileRef}
              id="foto"
              name="foto"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onChange={(event) => onFotoChange(event.target.files?.[0])}
            />
            <Button
              type="button"
              variant="secondary"
              onClick={() => fileRef.current?.click()}
            >
              {previewFoto ? "Trocar foto" : "Enviar foto"}
            </Button>
            {previewFoto ? (
              <button
                type="button"
                className="block text-sm text-muted hover:text-error"
                onClick={() => {
                  setPreviewFoto(null);
                  setRemoverFoto(true);
                  if (fileRef.current) fileRef.current.value = "";
                }}
              >
                Remover foto
              </button>
            ) : null}
          </div>
        </div>
      </FormSection>

      <FormSection title="Dados do pet">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FieldLabel htmlFor="nome">Nome</FieldLabel>
            <input
              id="nome"
              name="nome"
              required
              defaultValue={pet?.nome ?? ""}
              className={PANEL_INPUT_CLASS}
              placeholder="Thor, Luna, Mel..."
            />
            <FieldError message={err("nome")} />
          </div>
          <div>
            <FieldLabel htmlFor="raca">Raça</FieldLabel>
            <input
              id="raca"
              name="raca"
              defaultValue={pet?.raca ?? ""}
              className={PANEL_INPUT_CLASS}
              placeholder="SRD, Poodle, Golden..."
            />
          </div>
          <div>
            <FieldLabel htmlFor="porte">Porte</FieldLabel>
            <select
              id="porte"
              name="porte"
              defaultValue={pet?.porte ?? ""}
              className={PANEL_SELECT_CLASS}
            >
              <option value="">Selecione</option>
              {PORTE_VALUES.map((value) => (
                <option key={value} value={value}>
                  {PORTE_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="peso">Peso (kg)</FieldLabel>
            <input
              id="peso"
              name="peso"
              inputMode="decimal"
              defaultValue={pet?.peso ?? ""}
              className={PANEL_INPUT_CLASS}
              placeholder="8,5"
            />
          </div>
          <div>
            <FieldLabel htmlFor="nascimento">Nascimento</FieldLabel>
            <input
              id="nascimento"
              name="nascimento"
              type="date"
              defaultValue={toDateInputValue(pet?.nascimento)}
              className={PANEL_INPUT_CLASS}
            />
          </div>
          <div>
            <FieldLabel htmlFor="sexo">Sexo</FieldLabel>
            <select
              id="sexo"
              name="sexo"
              defaultValue={pet?.sexo ?? ""}
              className={PANEL_SELECT_CLASS}
            >
              <option value="">Selecione</option>
              {SEXO_VALUES.map((value) => (
                <option key={value} value={value}>
                  {SEXO_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="temperamento">Temperamento</FieldLabel>
            <select
              id="temperamento"
              name="temperamento"
              defaultValue={pet?.temperamento ?? ""}
              className={PANEL_SELECT_CLASS}
            >
              <option value="">Selecione</option>
              {TEMPERAMENTO_VALUES.map((value) => (
                <option key={value} value={value}>
                  {TEMPERAMENTO_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <FieldLabel htmlFor="alergias">Alergias</FieldLabel>
            <input
              id="alergias"
              name="alergias"
              defaultValue={pet?.alergias ?? ""}
              className={PANEL_INPUT_CLASS}
              placeholder="Shampoo, perfume, alimento..."
            />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel htmlFor="observacoes">Observações</FieldLabel>
            <textarea
              id="observacoes"
              name="observacoes"
              rows={4}
              defaultValue={pet?.observacoes ?? ""}
              className={PANEL_TEXTAREA_CLASS}
              placeholder="Medo de secador, morde se pegar na pata..."
            />
          </div>
        </div>
      </FormSection>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending || excluindo} size="lg">
          {pending
            ? "Salvando..."
            : mode === "create"
              ? "Cadastrar pet"
              : "Salvar alterações"}
        </Button>
        <Link
          href={
            mode === "edit" && pet
              ? resolveTenantHref(basePath, `/pets/${pet.id}`)
              : listHref
          }
          className="rounded-xl px-5 py-3 text-base font-medium text-muted transition-colors hover:text-accent"
        >
          Cancelar
        </Link>
        {showDelete && pet ? (
          <Button
            type="button"
            variant="destructive"
            disabled={pending || excluindo}
            onClick={() => void handleExcluir()}
          >
            {excluindo ? "Excluindo..." : "Excluir pet"}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
