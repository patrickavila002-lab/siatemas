"use client";

import { CategoriaForm } from "@/components/tenant/produtos/categoria-form";
import type { CategoriaItem, ProdutoItem } from "@/components/tenant/produtos/types";
import styles from "@/components/tenant/produtos/produtos.module.css";
import { produtosApiUrl } from "@/lib/produtos-api";
import { cn } from "@/lib/cn";
import {
  FolderPlus,
  ImagePlus,
  Tag,
  Upload,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type ProdutoFormProps = {
  tenantSlug: string;
  produto?: ProdutoItem | null;
  categorias: CategoriaItem[];
  cancelHref: string;
  focoPromocao?: boolean;
};

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn(styles.sectionDivider, "pt-2")}>
      <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
        {children}
      </p>
    </div>
  );
}

function FieldLabel({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-[var(--foreground)]">
      {children}
    </label>
  );
}

function FieldInput({
  id,
  name,
  type = "text",
  value,
  onChange,
  required = true,
  placeholder,
}: {
  id: string;
  name: string;
  type?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <input
      id={id}
      name={name}
      type={type}
      value={value}
      onChange={onChange}
      required={required}
      placeholder={placeholder}
      step={type === "number" ? "0.01" : undefined}
      min={type === "number" ? "0" : undefined}
      className={styles.input}
    />
  );
}

export function ProdutoForm({
  tenantSlug,
  produto,
  categorias: categoriasIniciais,
  cancelHref,
  focoPromocao = false,
}: ProdutoFormProps) {
  const isEdit = Boolean(produto);
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [salvando, setSalvando] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [modalCategoria, setModalCategoria] = useState(false);
  const [categorias, setCategorias] = useState(categoriasIniciais);
  const [foto, setFoto] = useState(produto?.foto ?? "");
  const [nome, setNome] = useState(produto?.nome ?? "");
  const [descricao, setDescricao] = useState(produto?.descricao ?? "");
  const [categoriaId, setCategoriaId] = useState(produto?.categoriaId ?? "");
  const [precoVenda, setPrecoVenda] = useState(String(produto?.precoVenda ?? ""));
  const [precoCusto, setPrecoCusto] = useState(
    produto?.precoCusto != null ? String(produto.precoCusto) : "",
  );
  const [promoAtiva, setPromoAtiva] = useState(
    Boolean(produto?.precoPromo) || focoPromocao,
  );
  const [precoPromo, setPrecoPromo] = useState(
    produto?.precoPromo != null ? String(produto.precoPromo) : "",
  );
  const [promoInicio, setPromoInicio] = useState(
    produto?.promoInicio?.slice(0, 10) ?? "",
  );
  const [promoFim, setPromoFim] = useState(produto?.promoFim?.slice(0, 10) ?? "");
  const [estoque, setEstoque] = useState(String(produto?.estoque ?? 0));
  const [estoqueMinimo, setEstoqueMinimo] = useState(
    String(produto?.estoqueMinimo ?? 5),
  );
  const [linkexterno, setLinkexterno] = useState(produto?.linkexterno ?? "");

  const margem = useMemo(() => {
    const v = Number(precoVenda);
    const c = Number(precoCusto);
    if (!precoCusto || !Number.isFinite(v) || !Number.isFinite(c) || v <= 0) return null;
    return Math.round(((v - c) / v) * 100);
  }, [precoVenda, precoCusto]);

  useEffect(() => {
    if (focoPromocao) {
      setPromoAtiva(true);
      document.getElementById("precoPromo")?.focus();
    }
  }, [focoPromocao]);

  async function handleUpload(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(produtosApiUrl(tenantSlug, "/upload"), {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro no upload.");
      setFoto(data.path);
      toast.success("Foto enviada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro no upload.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      const body = {
        nome,
        descricao,
        foto: foto || null,
        linkexterno,
        categoriaId: categoriaId || null,
        precoVenda: Number(precoVenda),
        precoCusto: precoCusto ? Number(precoCusto) : null,
        precoPromo: precoPromo ? Number(precoPromo) : null,
        promoInicio: promoInicio || null,
        promoFim: promoFim || null,
        estoque: Number(estoque),
        estoqueMinimo: Number(estoqueMinimo),
      };

      const url = isEdit
        ? produtosApiUrl(tenantSlug, `/${produto!.id}`)
        : produtosApiUrl(tenantSlug);

      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao salvar.");

      toast.success(isEdit ? "Produto atualizado." : "Produto criado.");
      router.push(cancelHref);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} className={cn(styles.wrapper, "space-y-6")}>
        <section className="rounded-xl border border-border bg-surface p-5">
          <div className="space-y-2">
            <SectionTitle>Informações básicas</SectionTitle>
            <div className="space-y-4">
              <div>
                <FieldLabel htmlFor="nome">Nome</FieldLabel>
                <FieldInput id="nome" name="nome" value={nome} onChange={(e) => setNome(e.target.value)} />
              </div>
              <div>
                <FieldLabel htmlFor="descricao">Descrição</FieldLabel>
                <textarea
                  id="descricao"
                  name="descricao"
                  rows={2}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  className={styles.input}
                />
              </div>
              <div>
                <FieldLabel htmlFor="categoriaId">Categoria</FieldLabel>
                <div className="flex gap-2">
                  <select
                    id="categoriaId"
                    value={categoriaId}
                    onChange={(e) => setCategoriaId(e.target.value)}
                    className={cn(styles.input, "flex-1")}
                  >
                    <option value="">Sem categoria</option>
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setModalCategoria(true)}
                    title="Criar ou excluir categorias"
                    aria-label="Gerenciar categorias"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition hover:opacity-85"
                    style={{
                      borderColor: "color-mix(in srgb, var(--primary) 45%, var(--border))",
                      background: "color-mix(in srgb, var(--primary) 12%, var(--card))",
                      color: "var(--primary)",
                    }}
                  >
                    <FolderPlus className="h-4 w-4" aria-hidden />
                    <span className="hidden sm:inline">Categorias</span>
                  </button>
                </div>
              </div>
            </div>

            <SectionTitle>Precificação</SectionTitle>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="precoVenda">Preço de venda</FieldLabel>
                <FieldInput
                  id="precoVenda"
                  name="precoVenda"
                  type="number"
                  value={precoVenda}
                  onChange={(e) => setPrecoVenda(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="precoCusto">Preço de custo</FieldLabel>
                <FieldInput
                  id="precoCusto"
                  name="precoCusto"
                  type="number"
                  required={false}
                  value={precoCusto}
                  onChange={(e) => setPrecoCusto(e.target.value)}
                />
              </div>
            </div>
            {margem != null ? (
              <p
                className={cn(
                  "text-sm font-medium",
                  margem >= 0
                    ? "text-[var(--produtos-success)]"
                    : "text-[var(--produtos-danger)]",
                )}
              >
                Margem calculada: {margem}%
              </p>
            ) : null}

            <SectionTitle>Promoção</SectionTitle>
            <label className="mb-4 flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={promoAtiva}
                onChange={(e) => setPromoAtiva(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border)] accent-[var(--primary)]"
              />
              <span className="flex items-center gap-2 text-sm font-medium text-[var(--foreground)]">
                <Tag className="h-4 w-4 text-[var(--primary)]" />
                Ativar promoção
              </span>
            </label>
            {promoAtiva ? (
              <div className="grid grid-cols-2 gap-4 rounded-xl border border-[var(--border)] p-4">
                <div>
                  <FieldLabel htmlFor="precoPromo">Preço promocional</FieldLabel>
                  <FieldInput
                    id="precoPromo"
                    name="precoPromo"
                    type="number"
                    required={false}
                    value={precoPromo}
                    onChange={(e) => setPrecoPromo(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="promoInicio">Início</FieldLabel>
                  <FieldInput
                    id="promoInicio"
                    name="promoInicio"
                    type="date"
                    required={false}
                    value={promoInicio}
                    onChange={(e) => setPromoInicio(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="promoFim">Fim</FieldLabel>
                  <FieldInput
                    id="promoFim"
                    name="promoFim"
                    type="date"
                    required={false}
                    value={promoFim}
                    onChange={(e) => setPromoFim(e.target.value)}
                  />
                </div>
              </div>
            ) : null}

            <SectionTitle>Estoque</SectionTitle>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="estoque">Quantidade</FieldLabel>
                <FieldInput
                  id="estoque"
                  name="estoque"
                  type="number"
                  value={estoque}
                  onChange={(e) => setEstoque(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="estoqueMinimo">Estoque mínimo</FieldLabel>
                <FieldInput
                  id="estoqueMinimo"
                  name="estoqueMinimo"
                  type="number"
                  value={estoqueMinimo}
                  onChange={(e) => setEstoqueMinimo(e.target.value)}
                />
              </div>
            </div>

            <SectionTitle>Mídia</SectionTitle>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file);
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className={cn(
                styles.dropzone,
                "flex w-full flex-col items-center justify-center rounded-2xl p-8 transition",
              )}
            >
              {foto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={foto}
                  alt=""
                  className="mb-3 h-32 w-32 rounded-xl object-cover"
                />
              ) : (
                <ImagePlus className="mb-3 h-10 w-10 text-[var(--muted-foreground)]" />
              )}
              <span className="flex items-center gap-2 text-sm font-medium text-[var(--foreground)]">
                <Upload className="h-4 w-4" />
                {uploading ? "Enviando…" : "Clique para enviar foto"}
              </span>
              <span className="mt-1 text-xs text-[var(--muted-foreground)]">
                JPG, PNG ou WebP — até 2 MB
              </span>
            </button>
            <div className="mt-4">
              <FieldLabel htmlFor="linkexterno">Link externo</FieldLabel>
              <FieldInput
                id="linkexterno"
                name="linkexterno"
                type="url"
                required={false}
                value={linkexterno}
                onChange={(e) => setLinkexterno(e.target.value)}
                placeholder="https://..."
              />
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                Opcional — exibido na página pública
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={salvando || uploading}>
              {salvando ? "Salvando…" : isEdit ? "Salvar produto" : "Criar produto"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => router.push(cancelHref)}
            >
              Cancelar
            </Button>
          </div>
        </section>
      </form>

      {modalCategoria ? (
        <CategoriaForm
          tenantSlug={tenantSlug}
          onClose={() => setModalCategoria(false)}
          onSaved={async () => {
            try {
              const res = await fetch(produtosApiUrl(tenantSlug));
              const data = await res.json();
              if (res.ok && Array.isArray(data.categorias)) {
                setCategorias(data.categorias);
              }
            } catch {
              /* lista local já cobre o caso feliz do CategoriaForm */
            }
          }}
        />
      ) : null}
    </>
  );
}
