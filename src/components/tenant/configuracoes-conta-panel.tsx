"use client";

import {
  atualizarPerfilUsuario,
  alterarSenhaUsuario,
  salvarPreferenciasUsuario,
  type ContaActionState,
} from "@/actions/tenant/conta";
import { FotoPerfilUploader } from "@/components/perfil/foto-perfil-uploader";
import {
  FieldGroupAccordion,
  FieldGroupList,
} from "@/components/tenant/configuracoes-tabs";
import { Button } from "@/components/ui/button";
import { SaveFormButton } from "@/components/ui/save-form-button";
import { FormField } from "@/components/ui/form-field";
import {
  PANEL_INPUT_CLASS,
  PANEL_INPUT_READONLY_CLASS,
} from "@/components/ui/panel-input";
import { cn } from "@/lib/cn";
import { mascaraTelefoneBR } from "@/lib/phone-mask";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";

const initialState: ContaActionState = {
  success: false,
  message: "",
};

type ConfiguracoesContaPanelProps = {
  tenantSlug: string;
  conta: {
    nome: string;
    sobrenome: string | null;
    email: string;
    telefone: string | null;
    fotoPerfil: string | null;
    ultimoLogin: string | null;
    notificacoesEmail: boolean;
  };
};

function useActionToast(
  state: ContaActionState,
  router: ReturnType<typeof useRouter>,
) {
  useEffect(() => {
    if (!state.message) return;
    if (state.success) {
      toast.success(state.message);
      router.refresh();
      return;
    }
    toast.error(state.message);
  }, [state, router]);
}

export function ConfiguracoesContaPanel({
  tenantSlug,
  conta,
}: ConfiguracoesContaPanelProps) {
  const [accordionAberto, setAccordionAberto] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <PerfilAccordion
        tenantSlug={tenantSlug}
        conta={conta}
        accordionAberto={accordionAberto}
        onAccordionToggle={(id) =>
          setAccordionAberto((current) => (current === id ? null : id))
        }
      />
      <SegurancaAccordion
        tenantSlug={tenantSlug}
        ultimoLogin={conta.ultimoLogin}
        accordionAberto={accordionAberto}
        onAccordionToggle={(id) =>
          setAccordionAberto((current) => (current === id ? null : id))
        }
      />
      <PreferenciasAccordion
        tenantSlug={tenantSlug}
        conta={conta}
        accordionAberto={accordionAberto}
        onAccordionToggle={(id) =>
          setAccordionAberto((current) => (current === id ? null : id))
        }
      />
    </div>
  );
}

type AccordionControlProps = {
  accordionAberto: string | null;
  onAccordionToggle: (id: string) => void;
};

function PerfilAccordion({
  tenantSlug,
  conta,
  accordionAberto,
  onAccordionToggle,
}: {
  tenantSlug: string;
  conta: ConfiguracoesContaPanelProps["conta"];
} & AccordionControlProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    atualizarPerfilUsuario.bind(null, tenantSlug),
    initialState,
  );
  const [fotoPerfil, setFotoPerfil] = useState(conta.fotoPerfil);
  const [telefone, setTelefone] = useState(
    conta.telefone ? mascaraTelefoneBR(conta.telefone) : "",
  );
  const [dirty, setDirty] = useState(false);
  const [saveTrigger, setSaveTrigger] = useState(0);

  useEffect(() => {
    setFotoPerfil(conta.fotoPerfil);
  }, [conta.fotoPerfil]);

  useEffect(() => {
    if (!state.message) return;
    if (state.success) {
      toast.success(state.message);
      setSaveTrigger((current) => current + 1);
      setDirty(false);
      router.refresh();
      return;
    }
    toast.error(state.message);
  }, [state, router]);

  return (
    <div className="space-y-4">
      <FieldGroupList openId={accordionAberto} onToggle={onAccordionToggle}>
        <FieldGroupAccordion id="conta-foto" title="Foto de perfil" isFirst>
          <FotoPerfilUploader
            fotoAtual={fotoPerfil}
            variant="tenant"
            onUploaded={setFotoPerfil}
          />
        </FieldGroupAccordion>
      </FieldGroupList>

      <form action={formAction} onChange={() => setDirty(true)}>
        <FieldGroupList openId={accordionAberto} onToggle={onAccordionToggle}>
          <FieldGroupAccordion id="conta-perfil" title="Perfil" isLast>
            <div className="space-y-4">
              <FormField
                id="nome"
                name="nome"
                label="Nome"
                defaultValue={conta.nome}
                error={state.fieldErrors?.nome?.[0]}
              />

              <FormField
                id="sobrenome"
                name="sobrenome"
                label="Sobrenome"
                defaultValue={conta.sobrenome ?? ""}
                required={false}
                error={state.fieldErrors?.sobrenome?.[0]}
              />

              <div className="space-y-1.5">
                <FormField
                  id="email"
                  label="E-mail"
                  type="email"
                  name="email-display"
                  defaultValue={conta.email}
                  readOnly
                  required={false}
                />
                <p className="text-xs text-muted">
                  Para alterar o e-mail entre em contato com o suporte.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="telefone"
                  className="block text-sm font-medium text-foreground"
                >
                  Telefone
                </label>
                <input
                  id="telefone"
                  name="telefone"
                  type="text"
                  inputMode="tel"
                  value={telefone}
                  onChange={(event) => {
                    setTelefone(mascaraTelefoneBR(event.target.value));
                    setDirty(true);
                  }}
                  placeholder="(11) 99999-9999"
                  className={PANEL_INPUT_CLASS}
                />
                {state.fieldErrors?.telefone?.[0] ? (
                  <p className="text-xs text-error">
                    {state.fieldErrors.telefone[0]}
                  </p>
                ) : null}
              </div>

              <SaveFormButton
                isPending={isPending}
                isDirty={dirty}
                saveTrigger={saveTrigger}
                idleLabel="Salvar perfil"
              />
            </div>
          </FieldGroupAccordion>
        </FieldGroupList>
      </form>
    </div>
  );
}

function SegurancaAccordion({
  tenantSlug,
  ultimoLogin,
  accordionAberto,
  onAccordionToggle,
}: {
  tenantSlug: string;
  ultimoLogin: string | null;
} & AccordionControlProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    alterarSenhaUsuario.bind(null, tenantSlug),
    initialState,
  );

  useActionToast(state, router);

  return (
    <FieldGroupList openId={accordionAberto} onToggle={onAccordionToggle}>
      <FieldGroupAccordion
        id="conta-seguranca"
        title="Segurança"
        isFirst
        isLast
      >
        <div className="space-y-6">
          <form action={formAction} className="space-y-4">
            <p className="text-sm font-medium text-foreground">Alterar senha</p>

            <FormField
              id="senhaAtual"
              name="senhaAtual"
              label="Senha atual"
              type="password"
              autoComplete="current-password"
              error={state.fieldErrors?.senhaAtual?.[0]}
            />

            <FormField
              id="novaSenha"
              name="novaSenha"
              label="Nova senha"
              type="password"
              autoComplete="new-password"
              error={state.fieldErrors?.novaSenha?.[0]}
            />

            <FormField
              id="confirmarNovaSenha"
              name="confirmarNovaSenha"
              label="Confirmar nova senha"
              type="password"
              autoComplete="new-password"
              error={state.fieldErrors?.confirmarNovaSenha?.[0]}
            />

            <Button type="submit" disabled={isPending}>
              {isPending ? "Alterando..." : "Alterar senha"}
            </Button>
          </form>

          <div className="border-t border-border pt-4">
            <p className="text-sm font-medium text-foreground">Último login</p>
            <p className="mt-1 text-sm text-muted">
              {ultimoLogin ?? "Ainda não registrado"}
            </p>
          </div>

          <div className="border-t border-border pt-4">
            <p className="text-sm font-medium text-foreground">Sessões</p>
            <p className="mt-1 text-sm text-muted">
              Você está conectado neste dispositivo
            </p>
            <button
              type="button"
              onClick={() => toast.info("Funcionalidade em breve")}
              className="mt-3 text-sm font-medium text-muted transition-colors hover:text-accent"
            >
              Encerrar outras sessões
            </button>
          </div>
        </div>
      </FieldGroupAccordion>
    </FieldGroupList>
  );
}

function PreferenciasAccordion({
  tenantSlug,
  conta,
  accordionAberto,
  onAccordionToggle,
}: {
  tenantSlug: string;
  conta: ConfiguracoesContaPanelProps["conta"];
} & AccordionControlProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    salvarPreferenciasUsuario.bind(null, tenantSlug),
    initialState,
  );
  const [notificacoesEmail, setNotificacoesEmail] = useState(
    conta.notificacoesEmail,
  );

  useActionToast(state, router);

  return (
    <form action={formAction}>
      <input
        type="hidden"
        name="notificacoesEmail"
        value={notificacoesEmail ? "true" : "false"}
      />

      <FieldGroupList openId={accordionAberto} onToggle={onAccordionToggle}>
        <FieldGroupAccordion
          id="conta-preferencias"
          title="Preferências"
          isFirst
          isLast
        >
          <div className="space-y-5">
            <div className="space-y-1.5">
              <label
                htmlFor="idioma"
                className="block text-sm font-medium text-foreground"
              >
                Idioma
              </label>
              <select
                id="idioma"
                disabled
                className={cn(
                  PANEL_INPUT_CLASS,
                  PANEL_INPUT_READONLY_CLASS,
                )}
              >
                <option>Português (Brasil)</option>
              </select>
              <p className="text-xs text-muted">Outros idiomas em breve</p>
            </div>

            <ToggleField
              id="notificacoesEmailToggle"
              label="Notificações por e-mail"
              description="Receber avisos importantes por e-mail"
              checked={notificacoesEmail}
              onChange={setNotificacoesEmail}
            />

            <Button type="submit" disabled={isPending}>
              {isPending ? "Salvando..." : "Salvar preferências"}
            </Button>
          </div>
        </FieldGroupAccordion>
      </FieldGroupList>
    </form>
  );
}

function ToggleField({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <label htmlFor={id} className="block text-sm font-medium text-foreground">
          {label}
        </label>
        <p className="text-xs text-muted">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
          checked ? "bg-accent" : "bg-concreto/20"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}
