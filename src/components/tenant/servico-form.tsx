"use client";

import {
  criarServico,
  desfazerCombo,
  editarServico,
  type ServicoActionState,
} from "@/actions/tenant/servicos";
import { ServicoCardPreview } from "@/components/tenant/servico-card-preview";
import { Button } from "@/components/ui/button";
import { PANEL_INPUT_CLASS } from "@/components/ui/panel-input";
import {
  formatarMoedaDigitando,
  moedaDigitosParaNumero,
  numeroParaMoedaDigitos,
} from "@/lib/currency-input";
import { cn } from "@/lib/cn";
import { Panel } from "@/components/ui/panel";
import type { ComboPrefillData } from "@/lib/combo-servico";
import {
  DURACOES_RAPIDAS,
  iconsDoSegmento,
  type ServicoIconSlug,
} from "@/lib/servico-icons";
import { segmentAssets } from "@/lib/segment-assets";
import { vocabDe } from "@/lib/nicho-vocabulario";
import { resolveTenantHref } from "@/lib/tenant-href";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

const initialState: ServicoActionState = {
  success: false,
  message: "",
};

function isComboCategoria(categoria: string | null | undefined): boolean {
  return categoria?.trim().toLowerCase() === "combo";
}

type ServicoCatalogoOption = {
  id: string;
  nome: string;
  categoria: string | null;
  preco: string;
  duracaoMinutos: number;
};

type ServicoFormProps = {
  tenantSlug: string;
  basePath: string;
  mode: "create" | "edit";
  servico?: {
    id: string;
    nome: string;
    descricao: string | null;
    categoria: string | null;
    iconeSlug: string | null;
    imagemUrl: string | null;
    duracaoMinutos: number;
    preco: string;
    comissaoFixaPlano: string | null;
    ativo: boolean;
    capacidadePorHorario?: number;
    tipo?: "PADRAO" | "HOSPEDAGEM" | "CRECHE";
    servicosVinculados?: ServicoCatalogoOption[];
  };
  prefillCombo?: ComboPrefillData;
  servicosCatalogo?: ServicoCatalogoOption[];
  nicho?: string | null;
  subSegmento?: string | null;
  /** Pet shop com Passeios em grupo ligado: campo "pets por horário". */
  mostrarCapacidade?: boolean;
  /** Pet shop com Hospedagem ligada: tipo do serviço (diária, creche). */
  mostrarTipoEstadia?: boolean;
};

const TIPOS_SERVICO = [
  { valor: "PADRAO", rotulo: "Horário na agenda", ajuda: "Banho, tosa, passeio" },
  { valor: "HOSPEDAGEM", rotulo: "Hospedagem", ajuda: "Preço por noite, com check-in e check-out" },
  { valor: "CRECHE", rotulo: "Creche", ajuda: "Preço por dia, vagas por dia" },
] as const;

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

export function ServicoForm({
  tenantSlug,
  basePath,
  mode,
  servico,
  prefillCombo,
  servicosCatalogo = [],
  nicho,
  subSegmento,
  mostrarCapacidade = false,
  mostrarTipoEstadia = false,
}: ServicoFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDesfazendo, startDesfazer] = useTransition();
  const assets = segmentAssets(nicho, subSegmento);
  const vocab = vocabDe(nicho, subSegmento);
  const iconesDisponiveis = iconsDoSegmento(
    assets.serviceIcons,
    servico?.iconeSlug,
  );
  const categoriasPadrao = assets.serviceCategories;
  const action =
    mode === "create"
      ? criarServico.bind(null, tenantSlug)
      : editarServico.bind(null, tenantSlug);
  const [state, formAction, isPending] = useActionState(action, initialState);
  const listPath = resolveTenantHref(basePath, "/catalogo?tab=servicos");

  // Vindo da busca ("Editar Corte · R$ 40"): abre já no campo preço.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("campo") !== "preco") return;
    const campo = document.getElementById("precoDisplay") as HTMLInputElement | null;
    if (!campo) return;
    campo.scrollIntoView({ block: "center" });
    campo.focus();
    campo.select();
  }, []);

  const [nome, setNome] = useState(
    servico?.nome ?? prefillCombo?.nome ?? "",
  );
  const [descricao, setDescricao] = useState(servico?.descricao ?? "");
  const [categoria, setCategoria] = useState(
    servico?.categoria ?? prefillCombo?.categoria ?? "",
  );
  const [categoriaCustom, setCategoriaCustom] = useState(() => {
    if (
      servico?.categoria &&
      !categoriasPadrao.includes(servico.categoria)
    ) {
      return servico.categoria;
    }
    return "";
  });
  const [iconeSlug, setIconeSlug] = useState<ServicoIconSlug | "">(
    (servico?.iconeSlug as ServicoIconSlug) ??
      (assets.serviceIcons[0]?.slug as ServicoIconSlug | undefined) ??
      "tesoura",
  );
  const [previewImagem, setPreviewImagem] = useState<string | null>(
    servico?.imagemUrl ?? null,
  );
  const [usarFoto, setUsarFoto] = useState(Boolean(servico?.imagemUrl));
  const [removerImagem, setRemoverImagem] = useState(false);
  const [capacidade, setCapacidade] = useState(servico?.capacidadePorHorario ?? 1);
  const [tipo, setTipo] = useState(servico?.tipo ?? "PADRAO");
  const estadia = tipo !== "PADRAO";
  const [duracaoMinutos, setDuracaoMinutos] = useState(
    servico?.duracaoMinutos ?? prefillCombo?.duracaoMinutos ?? 30,
  );
  const [precoDigitos, setPrecoDigitos] = useState(() =>
    numeroParaMoedaDigitos(
      servico?.preco ?? String(prefillCombo?.preco ?? "0"),
    ),
  );
  const [comissaoFixaPlanoDigitos, setComissaoFixaPlanoDigitos] = useState(() =>
    servico?.comissaoFixaPlano
      ? numeroParaMoedaDigitos(servico.comissaoFixaPlano)
      : "",
  );
  const [ativo, setAtivo] = useState(servico?.ativo ?? true);
  const [servicosVinculados, setServicosVinculados] = useState<string[]>(() => {
    if (servico?.servicosVinculados?.length) {
      return servico.servicosVinculados.map((s) => s.id);
    }
    if (prefillCombo?.servicosVinculados.length) {
      return prefillCombo.servicosVinculados.map((s) => s.id);
    }
    return [];
  });

  const categoriaFinal =
    categoria === "__outro__" ? categoriaCustom.trim() : categoria;
  const precoNumero = moedaDigitosParaNumero(precoDigitos);
  const comissaoFixaPlanoNumero = comissaoFixaPlanoDigitos
    ? moedaDigitosParaNumero(comissaoFixaPlanoDigitos)
    : "";
  const imagemPreview = usarFoto ? previewImagem : null;
  const iconePreview = usarFoto ? null : iconeSlug || null;
  const isCombo = isComboCategoria(categoriaFinal);
  const servicosVinculadosDetalhes = servicosVinculados
    .map((id) => {
      const doCatalogo = servicosCatalogo.find((s) => s.id === id);
      if (doCatalogo) return doCatalogo;
      const doServico = servico?.servicosVinculados?.find((s) => s.id === id);
      if (doServico) return doServico;
      const doPrefill = prefillCombo?.servicosVinculados.find((s) => s.id === id);
      if (doPrefill) {
        return {
          id: doPrefill.id,
          nome: doPrefill.nome,
          categoria: null,
          preco: String(doPrefill.preco),
          duracaoMinutos: doPrefill.duracaoMinutos,
        };
      }
      return null;
    })
    .filter(Boolean) as ServicoCatalogoOption[];
  const servicosDisponiveis = servicosCatalogo.filter(
    (s) =>
      s.id !== servico?.id &&
      !isComboCategoria(s.categoria) &&
      !servicosVinculados.includes(s.id),
  );
  const catalogoBaseCombo = servicosCatalogo.filter(
    (s) => s.id !== servico?.id && !isComboCategoria(s.categoria),
  );
  const comboSemServicosBase =
    isCombo &&
    catalogoBaseCombo.length === 0 &&
    servicosVinculados.length === 0;

  function handleDesfazerCombo() {
    if (!servico?.id) return;

    const confirmar = window.confirm(
      "Desfazer este combo? Os serviços originais permanecem no catálogo e o registro do combo será removido.",
    );
    if (!confirmar) return;

    startDesfazer(async () => {
      const resultado = await desfazerCombo(tenantSlug, servico.id);
      if (resultado.success) {
        toast.success(resultado.message);
        router.push(listPath);
        return;
      }
      toast.error(resultado.message);
    });
  }

  function toggleServicoVinculado(servicoId: string) {
    setServicosVinculados((atual) =>
      atual.includes(servicoId)
        ? atual.filter((id) => id !== servicoId)
        : [...atual, servicoId],
    );
  }

  useEffect(() => {
    if (!state.message) {
      return;
    }

    if (state.success) {
      toast.success(state.message);
      router.push(listPath);
      return;
    }

    toast.error(state.message);
  }, [state, router, listPath]);

  useEffect(() => {
    return () => {
      if (previewImagem?.startsWith("blob:")) {
        URL.revokeObjectURL(previewImagem);
      }
    };
  }, [previewImagem]);

  function handleImagemChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setUsarFoto(true);
    setRemoverImagem(false);
    setIconeSlug("");

    if (previewImagem?.startsWith("blob:")) {
      URL.revokeObjectURL(previewImagem);
    }

    setPreviewImagem(URL.createObjectURL(file));
  }

  function handleSelecionarIcone(slug: ServicoIconSlug) {
    setUsarFoto(false);
    setRemoverImagem(true);
    setIconeSlug(slug);

    if (previewImagem?.startsWith("blob:")) {
      URL.revokeObjectURL(previewImagem);
    }

    setPreviewImagem(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleRemoverFoto() {
    setUsarFoto(false);
    setRemoverImagem(true);
    setIconeSlug(
      (iconesDisponiveis[0]?.slug as ServicoIconSlug) ?? "tesoura",
    );

    if (previewImagem?.startsWith("blob:")) {
      URL.revokeObjectURL(previewImagem);
    }

    setPreviewImagem(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handlePrecoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const digits = event.target.value.replace(/\D/g, "");
    setPrecoDigitos(digits);
  }

  function handleComissaoFixaPlanoChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const digits = event.target.value.replace(/\D/g, "");
    setComissaoFixaPlanoDigitos(digits);
  }

  return (
    <form action={formAction}>
      {mode === "edit" && servico ? (
        <input type="hidden" name="id" value={servico.id} />
      ) : null}
      <input type="hidden" name="categoria" value={categoriaFinal} />
      <input
        type="hidden"
        name="iconeSlug"
        value={usarFoto ? "" : iconeSlug}
      />
      <input type="hidden" name="preco" value={precoNumero} />
      <input
        type="hidden"
        name="comissaoFixaPlano"
        value={comissaoFixaPlanoNumero}
      />
      <input type="hidden" name="duracaoMinutos" value={duracaoMinutos} />
      {mostrarCapacidade && !estadia ? (
        <input type="hidden" name="capacidadePorHorario" value={capacidade} />
      ) : null}
      {mostrarTipoEstadia ? <input type="hidden" name="tipo" value={tipo} /> : null}
      <input
        type="hidden"
        name="servicosVinculados"
        value={isCombo ? servicosVinculados.join(",") : ""}
      />
      {removerImagem ? (
        <input type="hidden" name="removerImagem" value="on" />
      ) : null}
      {ativo ? <input type="hidden" name="ativo" value="on" /> : null}

      <div className="grid gap-8 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {mode === "edit" ? (
            <div className="rounded-2xl bg-surface px-5 py-4 text-base text-muted shadow-card">
              Alterar o preço{" "}
              <strong className="text-foreground">não afeta</strong>{" "}
              agendamentos já realizados — o valor cobrado fica congelado no
              momento do agendamento.
            </div>
          ) : null}

          {prefillCombo ? (
            <div className="rounded-2xl border border-luz-servico/25 bg-luz-servico/5 px-5 py-4 text-base text-foreground shadow-card">
              <strong>Sugestão do Vellum IA Insights</strong> — revise nome, preço,
              duração e serviços vinculados antes de salvar. Desconto sugerido de{" "}
              {prefillCombo.descontoPercentual}% já aplicado no preço.
            </div>
          ) : null}

          <FormSection
            title="Identidade visual do serviço"
            description={`Escolha um ícone ou envie uma foto. É o que seus ${vocab.clientes.toLowerCase()} vão ver na página.`}
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              {iconesDisponiveis.map((icon) => {
                const selecionado = !usarFoto && iconeSlug === icon.slug;

                return (
                  <button
                    key={icon.slug}
                    type="button"
                    onClick={() => handleSelecionarIcone(icon.slug)}
                    className={cn(
                      "relative flex min-h-[104px] flex-col items-center justify-center gap-2 rounded-2xl border-2 bg-surface p-3 transition-all",
                      "text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-luz-servico/40",
                      selecionado
                        ? "border-luz-servico bg-luz-servico/5 ring-2 ring-luz-servico/20"
                        : "border-border hover:border-luz-servico/40",
                    )}
                    aria-pressed={selecionado}
                    aria-label={`Ícone ${icon.label}`}
                  >
                    {selecionado ? (
                      <span
                        className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-luz-servico text-sm font-bold text-tinta"
                        aria-hidden
                      >
                        ✓
                      </span>
                    ) : null}
                    <span className="text-luz-servico">{icon.svg}</span>
                    <span className="text-center text-base font-medium text-foreground">
                      {icon.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 rounded-2xl border border-dashed border-border bg-surface p-5">
              <p className="text-base font-medium text-foreground">
                Ou use uma foto própria
              </p>
              <p className="mt-1 text-base text-muted">
                JPG, PNG ou WebP — até 5 MB
              </p>

              {usarFoto && previewImagem ? (
                <div className="mt-4 flex items-center gap-4">
                  <Image
                    src={previewImagem}
                    alt="Prévia da foto do serviço"
                    width={80}
                    height={80}
                    className="h-20 w-20 rounded-2xl object-cover shadow-card"
                    unoptimized={previewImagem.startsWith("blob:")}
                  />
                  <button
                    type="button"
                    onClick={handleRemoverFoto}
                    className="rounded-xl px-4 py-2.5 text-base font-medium text-muted transition-colors hover:text-accent"
                  >
                    Remover foto
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 w-full rounded-xl border border-border bg-background px-4 py-3.5 text-base font-medium text-foreground transition-colors hover:border-luz-servico/40 hover:bg-luz-servico/5 sm:w-auto"
                >
                  Escolher foto
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                name="imagem"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={handleImagemChange}
              />
            </div>
          </FormSection>

          <FormSection title="Informações do serviço">
            <div className="space-y-6">
              <div>
                <label
                  htmlFor="nome"
                  className="mb-2 block text-base font-medium text-foreground"
                >
                  Nome do serviço
                </label>
                <input
                  id="nome"
                  name="nome"
                  type="text"
                  required
                  value={nome}
                  onChange={(event) => setNome(event.target.value)}
                  placeholder={assets.placeholders.serviceName}
                  className={cn("servico-text-wrap overflow-x-hidden", PANEL_INPUT_CLASS)}
                />
                {state.fieldErrors?.nome?.[0] ? (
                  <p className="mt-2 text-base text-status-cancelado">
                    {state.fieldErrors.nome[0]}
                  </p>
                ) : null}
              </div>

              <div>
                <p className="mb-3 text-base font-medium text-foreground">
                  Categoria
                </p>
                <div className="flex flex-wrap gap-2">
                  {categoriasPadrao.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategoria(cat);
                        setCategoriaCustom("");
                      }}
                      className={cn(
                        "rounded-xl px-5 py-3 text-base font-medium transition-all",
                        categoria === cat
                          ? "bg-luz-servico/15 text-foreground ring-2 ring-luz-servico/30"
                          : "bg-surface text-muted ring-1 ring-border hover:ring-luz-servico/20",
                      )}
                      aria-pressed={categoria === cat}
                    >
                      {cat}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setCategoria("__outro__")}
                    className={cn(
                      "rounded-xl px-5 py-3 text-base font-medium transition-all",
                      categoria === "__outro__"
                        ? "bg-luz-servico/15 text-foreground ring-2 ring-luz-servico/30"
                        : "bg-surface text-muted ring-1 ring-border hover:ring-luz-servico/20",
                    )}
                    aria-pressed={categoria === "__outro__"}
                  >
                    Outro
                  </button>
                </div>
                {categoria === "__outro__" ? (
                  <input
                    type="text"
                    value={categoriaCustom}
                    onChange={(event) => setCategoriaCustom(event.target.value)}
                    placeholder="Digite a categoria"
                    maxLength={50}
                    className={cn("mt-3", PANEL_INPUT_CLASS)}
                  />
                ) : null}
                {state.fieldErrors?.categoria?.[0] ? (
                  <p className="mt-2 text-base text-status-cancelado">
                    {state.fieldErrors.categoria[0]}
                  </p>
                ) : null}
              </div>

              {isCombo ? (
                <div>
                  <p className="mb-3 text-base font-medium text-foreground">
                    Serviços incluídos no combo
                  </p>
                  {comboSemServicosBase ? (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-base text-foreground">
                      <p>
                        Para criar um combo, cadastre alguns serviços primeiro. O
                        combo é a junção de serviços existentes.
                      </p>
                      <Link
                        href={resolveTenantHref(basePath, "/servicos/novo")}
                        className="mt-3 inline-flex rounded-xl bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-amber-500/25"
                      >
                        Cadastrar serviço
                      </Link>
                    </div>
                  ) : servicosVinculadosDetalhes.length > 0 ? (
                    <ul className="mb-4 space-y-2">
                      {servicosVinculadosDetalhes.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-base font-medium text-foreground">
                              {item.nome}
                            </p>
                            <p className="text-sm text-muted">
                              {item.duracaoMinutos} min · R${" "}
                              {formatarMoedaDigitando(
                                numeroParaMoedaDigitos(item.preco),
                              )}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleServicoVinculado(item.id)}
                            className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:text-accent"
                          >
                            Remover
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mb-4 text-base text-muted">
                      Selecione pelo menos dois serviços abaixo.
                    </p>
                  )}
                  {servicosDisponiveis.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {servicosDisponiveis.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleServicoVinculado(item.id)}
                          className="rounded-xl bg-surface px-4 py-2.5 text-sm font-medium text-muted ring-1 ring-border transition-all hover:ring-luz-servico/30"
                        >
                          + {item.nome}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {state.fieldErrors?.servicosVinculados?.[0] ? (
                    <p className="mt-2 text-base text-status-cancelado">
                      {state.fieldErrors.servicosVinculados[0]}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="descricao"
                  className="mb-2 block text-base font-medium text-foreground"
                >
                  Descrição
                  <span className="ml-1 font-normal text-muted">(opcional)</span>
                </label>
                <textarea
                  id="descricao"
                  name="descricao"
                  value={descricao}
                  onChange={(event) => setDescricao(event.target.value)}
                  maxLength={150}
                  rows={3}
                  placeholder={assets.placeholders.serviceDesc}
                  className={cn("servico-text-wrap resize-y overflow-x-hidden", PANEL_INPUT_CLASS)}
                />
                <p className="mt-1 text-right text-base text-muted">
                  {descricao.length}/150
                </p>
                {state.fieldErrors?.descricao?.[0] ? (
                  <p className="mt-1 text-base text-status-cancelado">
                    {state.fieldErrors.descricao[0]}
                  </p>
                ) : null}
              </div>
            </div>
          </FormSection>

          <FormSection title="Tempo e valor">
            <div className="space-y-6">
              {mostrarTipoEstadia ? (
                <div>
                  <p className="mb-3 text-base font-medium text-foreground">Tipo</p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {TIPOS_SERVICO.map((t) => (
                      <button
                        key={t.valor}
                        type="button"
                        onClick={() => setTipo(t.valor)}
                        aria-pressed={tipo === t.valor}
                        className={cn(
                          "rounded-xl px-4 py-3 text-left text-base transition-all",
                          tipo === t.valor
                            ? "bg-luz-servico/15 text-foreground ring-2 ring-luz-servico/30"
                            : "bg-surface text-muted ring-1 ring-border hover:ring-luz-servico/20",
                        )}
                      >
                        <span className="block font-medium text-foreground">{t.rotulo}</span>
                        <span className="block text-sm text-muted">{t.ajuda}</span>
                      </button>
                    ))}
                  </div>
                  {estadia ? (
                    <p className="mt-3 text-base text-muted">
                      {tipo === "HOSPEDAGEM"
                        ? "O tutor escolhe check-in e check-out; o total é o preço da diária vezes as noites e os pets. As vagas por noite ficam em Configurações."
                        : "O tutor escolhe o dia; o total é o preço vezes os pets. As vagas por dia ficam em Configurações."}
                    </p>
                  ) : null}
                </div>
              ) : null}
              <div className={cn(estadia && "hidden")}>
                <p className="mb-3 text-base font-medium text-foreground">
                  Duração
                </p>
                <div className="flex flex-wrap gap-2">
                  {DURACOES_RAPIDAS.map((minutos) => (
                    <button
                      key={minutos}
                      type="button"
                      onClick={() => setDuracaoMinutos(minutos)}
                      className={cn(
                        "rounded-xl px-5 py-3 text-base font-medium transition-all",
                        duracaoMinutos === minutos
                          ? "bg-luz-servico/15 text-foreground ring-2 ring-luz-servico/30"
                          : "bg-surface text-muted ring-1 ring-border hover:ring-luz-servico/20",
                      )}
                      aria-pressed={duracaoMinutos === minutos}
                    >
                      {minutos} min
                    </button>
                  ))}
                </div>
                <div className="mt-4">
                  <label
                    htmlFor="duracaoManual"
                    className="mb-2 block text-base text-muted"
                  >
                    Outro tempo (em minutos)
                  </label>
                  <input
                    id="duracaoManual"
                    type="number"
                    min={5}
                    max={480}
                    value={duracaoMinutos}
                    onChange={(event) =>
                      setDuracaoMinutos(Number(event.target.value) || 0)
                    }
                    className={cn("max-w-[200px]", PANEL_INPUT_CLASS)}
                  />
                </div>
                {state.fieldErrors?.duracaoMinutos?.[0] ? (
                  <p className="mt-2 text-base text-status-cancelado">
                    {state.fieldErrors.duracaoMinutos[0]}
                  </p>
                ) : null}
              </div>

              {mostrarCapacidade && !estadia ? (
                <div>
                  <label
                    htmlFor="capacidadeManual"
                    className="mb-1 block text-base font-medium text-foreground"
                  >
                    Pets por horário
                  </label>
                  <p className="mb-3 text-base text-muted">
                    Passeio em grupo: quantos pets o mesmo horário aceita, de tutores
                    diferentes. Use 1 para atendimento individual.
                  </p>
                  <input
                    id="capacidadeManual"
                    type="number"
                    min={1}
                    max={30}
                    value={capacidade}
                    onChange={(event) => setCapacidade(Number(event.target.value) || 1)}
                    className={cn("max-w-[200px]", PANEL_INPUT_CLASS)}
                  />
                  {state.fieldErrors?.capacidadePorHorario?.[0] ? (
                    <p className="mt-2 text-base text-status-cancelado">
                      {state.fieldErrors.capacidadePorHorario[0]}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="precoDisplay"
                  className="mb-2 block text-base font-medium text-foreground"
                >
                  {tipo === "HOSPEDAGEM" ? "Preço da diária (por noite, por pet)" : tipo === "CRECHE" ? "Preço por dia (por pet)" : "Preço"}
                </label>
                <div className="relative max-w-xs">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-medium text-muted">
                    R$
                  </span>
                  <input
                    id="precoDisplay"
                    type="text"
                    inputMode="numeric"
                    value={formatarMoedaDigitando(precoDigitos)}
                    onChange={handlePrecoChange}
                    placeholder="0,00"
                    className={cn(PANEL_INPUT_CLASS, "pl-12 pr-4")}
                  />
                </div>
                {state.fieldErrors?.preco?.[0] ? (
                  <p className="mt-2 text-base text-status-cancelado">
                    {state.fieldErrors.preco[0]}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="comissaoFixaPlanoDisplay"
                  className="mb-2 block text-base font-medium text-foreground"
                >
                  Comissão fixa no plano
                  <span className="ml-1 font-normal text-muted">(opcional)</span>
                </label>
                <p className="mb-3 text-base text-muted">
                  Valor pago ao profissional quando este serviço for coberto por
                  um plano. Deixe em branco para não pagar comissão nesse caso.
                </p>
                <div className="relative max-w-xs">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-medium text-muted">
                    R$
                  </span>
                  <input
                    id="comissaoFixaPlanoDisplay"
                    type="text"
                    inputMode="numeric"
                    value={
                      comissaoFixaPlanoDigitos
                        ? formatarMoedaDigitando(comissaoFixaPlanoDigitos)
                        : ""
                    }
                    onChange={handleComissaoFixaPlanoChange}
                    placeholder="0,00"
                    className={cn(PANEL_INPUT_CLASS, "pl-12 pr-4")}
                  />
                </div>
                {state.fieldErrors?.comissaoFixaPlano?.[0] ? (
                  <p className="mt-2 text-base text-status-cancelado">
                    {state.fieldErrors.comissaoFixaPlano[0]}
                  </p>
                ) : null}
              </div>

              <label className="flex cursor-pointer items-center gap-3 text-base text-foreground">
                <input
                  type="checkbox"
                  checked={ativo}
                  onChange={(event) => setAtivo(event.target.checked)}
                  className="h-5 w-5 rounded border-border accent-luz-servico"
                />
                Serviço ativo na agenda e na página pública
              </label>
            </div>
          </FormSection>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              disabled={isPending || comboSemServicosBase}
              size="lg"
            >
              {isPending
                ? "Salvando..."
                : mode === "create"
                  ? isCombo
                    ? "Criar combo"
                    : "Criar serviço"
                  : "Salvar alterações"}
            </Button>
            {mode === "edit" && isCombo && servico ? (
              <Button
                type="button"
                variant="secondary"
                size="lg"
                disabled={isDesfazendo || isPending}
                onClick={handleDesfazerCombo}
                className="border-status-cancelado/30 text-status-cancelado hover:bg-status-cancelado/5"
              >
                {isDesfazendo ? "Desfazendo..." : "Desfazer combo"}
              </Button>
            ) : null}
            <Link
              href={listPath}
              className="rounded-xl px-5 py-3 text-base font-medium text-muted transition-colors hover:text-accent"
            >
              Cancelar
            </Link>
          </div>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <p className="mb-3 text-base font-semibold text-foreground">
            É assim que seus {vocab.clientes.toLowerCase()} vão ver
          </p>
          <ServicoCardPreview
            nome={nome}
            descricao={descricao}
            categoria={categoriaFinal}
            iconeSlug={iconePreview}
            imagemUrl={imagemPreview}
            duracaoMinutos={duracaoMinutos}
            preco={precoNumero}
          />
        </aside>
      </div>
    </form>
  );
}
