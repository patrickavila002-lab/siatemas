import { isNichoEstetica, isNichoPetshop } from "@/lib/nicho";
import { ocultaProfissionaisSidebar, vocabDe } from "@/lib/nicho-vocabulario";

/**
 * Passos do tour de primeira vez no painel da unidade. Cada passo aponta
 * pra um elemento com `data-tour="<alvo>"`; quando o alvo está escondido
 * (sidebar fechada no celular), o tour usa `alvoMobile` — o botão Menu.
 */
export type PainelTourPasso = {
  alvo: string;
  alvoMobile?: string;
  titulo: string;
  texto: string;
  /** Complemento mostrado quando o passo cai no alvo mobile. */
  dicaMobile?: string;
};

export type PainelTourFinal = {
  titulo: string;
  texto: string;
  cta: string;
};

/** Exemplos concretos de serviço por nicho — "corte", não "serviço X". */
function exemplosServicos(nicho?: string | null, subSegmento?: string | null) {
  if (isNichoPetshop(nicho)) {
    if (subSegmento === "DOG_WALKER") return "passeios avulsos e pacotes";
    if (subSegmento === "HOTEL_CRECHE") return "diárias de hotel e creche";
    return "banho, tosa e hidratação";
  }
  if (isNichoEstetica(nicho)) {
    return "limpeza de pele, design de sobrancelha, massagem";
  }
  return "corte, barba e sobrancelha";
}

export function montarPainelTour(params: {
  nicho?: string | null;
  subSegmento?: string | null;
  /** O checklist de primeiros passos ainda tem pendências? */
  configuracaoPendente: boolean;
}): { passos: PainelTourPasso[]; final: PainelTourFinal } {
  const { nicho, subSegmento, configuracaoPendente } = params;
  const v = vocabDe(nicho, subSegmento);
  const clientes = v.clientes.toLowerCase();
  const servicos = v.servicos.toLowerCase();
  const menu = "No celular, ele fica no botão Menu, lá em cima.";

  // Com a configuração pendente, o painel mostra só os primeiros passos:
  // resumo, espelho e encaixe ainda não estão na tela.
  const passos: PainelTourPasso[] = configuracaoPendente
    ? [
        {
          alvo: "primeiros-passos",
          titulo: "Esse é seu painel",
          texto: `Antes de tudo, vamos configurar ${v.negocioPossessivo} pra receber agendamentos. São poucos passos rápidos — quando terminar, o painel passa a mostrar seus números.`,
        },
      ]
    : [
        {
          alvo: "resumo",
          titulo: "Esse é seu painel",
          texto: `Aqui você vê como ${v.negocioPossessivo} está indo, em tempo real: quem veio hoje, quanto entrou e o que vem a seguir.`,
        },
        {
          alvo: "espelho",
          titulo: "E esse é o espelho",
          texto: `Dia mais lucrativo, ${v.servico.toLowerCase()} que mais rende por minuto, ${clientes} que não voltaram, previsão do mês. Cada card se desbloqueia sozinho conforme você registra os atendimentos.`,
        },
      ];

  passos.push({
    alvo: "nav-catalogo",
    alvoMobile: "menu-mobile",
    titulo: "Catálogo",
    texto: `Aqui você cadastra seus ${servicos} — ${exemplosServicos(nicho, subSegmento)} — e define preços e duração.`,
    dicaMobile: menu,
  });

  if (!ocultaProfissionaisSidebar(subSegmento)) {
    passos.push({
      alvo: "nav-equipe",
      alvoMobile: "menu-mobile",
      titulo: "Equipe",
      texto: `Cadastre seus ${v.profissionais.toLowerCase()} e defina a comissão de cada um. Trabalha sozinho? Cadastre você mesmo.`,
      dicaMobile: menu,
    });
  }

  passos.push(
    {
      alvo: "nav-configuracoes",
      alvoMobile: "menu-mobile",
      titulo: "Configurações",
      texto: `Configure os horários de funcionamento. Em Configurações você define os dias e horários que ${v.negocioPossessivo} atende.`,
      dicaMobile: menu,
    },
    {
      alvo: "nav-site",
      alvoMobile: "menu-mobile",
      titulo: "Meu Site",
      texto: `Seu site profissional já está pronto. Personalize e compartilhe o link com seus ${clientes}.`,
      dicaMobile: menu,
    },
  );

  // O encaixe mora nas ações rápidas, que só aparecem com o painel completo.
  if (!configuracaoPendente) {
    passos.push({
      alvo: "encaixe",
      titulo: "Chegou sem horário",
      texto: isNichoPetshop(nicho)
        ? `${v.cliente} chegou com o pet sem agendar? É só tocar aqui e ele entra na fila.`
        : `${v.cliente} chegou sem agendar? É só tocar aqui e ele entra na fila.`,
    });
  }

  const final: PainelTourFinal = configuracaoPendente
    ? {
        titulo: "Pronto! Agora você sabe onde fica tudo.",
        texto:
          "Siga os primeiros passos no painel. A partir do primeiro atendimento, cada atendimento vira dado e cada real vira rastreável.",
        cta: "Começar a configurar",
      }
    : {
        titulo: "Pronto! Seu negócio já tá configurado.",
        texto:
          "A partir de agora, cada atendimento vira dado e cada real vira rastreável.",
        cta: "Começar a usar",
      };

  return { passos, final };
}
