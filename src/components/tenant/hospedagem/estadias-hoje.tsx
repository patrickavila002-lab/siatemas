import { EstadiaAcoes } from "@/components/tenant/hospedagem/hospedagem-cliente";
import { VenderNaEstadia } from "@/components/tenant/hospedagem/vender-na-estadia";
import { HotelAcoesCabecalho } from "@/components/tenant/agenda-reservas-board";
import { PetAlertaInline } from "@/components/tenant/pets/pet-alerta-inline";
import { PageHeader } from "@/components/ui/page-header";
import { Panel, PanelRows } from "@/components/ui/panel";
import { formatarMoeda } from "@/lib/format";
import type { EstadiaResumo } from "@/lib/hospedagem";

const ddmm = (key: string) => `${key.slice(8, 10)}/${key.slice(5, 7)}`;

/**
 * "Estadias" do hotel/creche em 3 blocos: quem chega hoje, quem está
 * hospedado agora e quem sai hoje (mais a creche do dia).
 */
export function EstadiasHoje({
  tenantSlug,
  hojeKey,
  dataLabel,
  estadias,
  profissionais,
}: {
  tenantSlug: string;
  hojeKey: string;
  dataLabel: string;
  estadias: EstadiaResumo[];
  profissionais: Array<{ value: string; label: string }>;
}) {
  const hospedagem = estadias.filter((e) => e.tipo === "HOSPEDAGEM");
  const chegam = hospedagem.filter((e) => e.checkinKey === hojeKey && !e.hospedado);
  const saem = hospedagem.filter((e) => e.checkoutKey === hojeKey && !e.saiu);
  const hospedados = hospedagem.filter(
    (e) => e.hospedado && !e.saiu && e.checkoutKey > hojeKey,
  );
  const creche = estadias.filter((e) => e.tipo === "CRECHE" && !e.saiu);

  return (
    <main>
      <PageHeader
        title="Estadias"
        description={`${dataLabel} · quem chega, quem está e quem sai hoje.`}
        actions={<HotelAcoesCabecalho tenantSlug={tenantSlug} profissionais={profissionais} />}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Bloco titulo="Chegam hoje" vazio="Ninguém chega hoje." itens={chegam} tenantSlug={tenantSlug} />
        <Bloco titulo="Hospedados agora" vazio="Nenhum pet hospedado." itens={hospedados} tenantSlug={tenantSlug} />
        <Bloco titulo="Saem hoje" vazio="Ninguém sai hoje." itens={saem} tenantSlug={tenantSlug} />
      </div>
      {creche.length > 0 ? (
        <div className="mt-6">
          <Bloco titulo="Creche hoje" vazio="" itens={creche} tenantSlug={tenantSlug} />
        </div>
      ) : null}
    </main>
  );
}

function Bloco({
  titulo,
  vazio,
  itens,
  tenantSlug,
}: {
  titulo: string;
  vazio: string;
  itens: EstadiaResumo[];
  tenantSlug: string;
}) {
  return (
    <Panel title={`${titulo} (${itens.length})`} padded={false} aria-label={titulo}>
      {itens.length === 0 ? (
        <p className="px-5 py-6 text-center text-sm text-aco">{vazio}</p>
      ) : (
        <PanelRows>
          {itens.map((e) => (
            <li key={e.id} className="space-y-2 px-5 py-3">
              <div>
                <p className="text-base font-semibold text-foreground">
                  {e.petNome}
                  {e.petRaca ? <span className="font-normal text-aco"> · {e.petRaca}</span> : null}
                </p>
                <p className="text-sm text-aco">
                  Tutor: {e.tutorNome} · {e.tutorTelefone}
                </p>
                <p className="text-sm text-aco">
                  {e.tipo === "HOSPEDAGEM"
                    ? `${ddmm(e.checkinKey)} às ${e.checkinHora} até ${ddmm(e.checkoutKey)}`
                    : `Creche · ${ddmm(e.checkinKey)}`}{" "}
                  · {formatarMoeda(e.valor)}
                </p>
              </div>
              <PetAlertaInline alergias={e.alergias} observacoes={e.observacoes} />
              {e.instrucoes ? <p className="text-sm text-foreground">Instruções: {e.instrucoes}</p> : null}
              <div className="flex flex-wrap items-center gap-2">
                <EstadiaAcoes
                  tenantSlug={tenantSlug}
                  id={e.id}
                  hospedado={e.hospedado}
                  saiu={e.saiu}
                  creche={e.tipo === "CRECHE"}
                />
                <VenderNaEstadia tenantSlug={tenantSlug} agendamentoId={e.id} tutorNome={e.tutorNome} />
              </div>
            </li>
          ))}
        </PanelRows>
      )}
    </Panel>
  );
}
