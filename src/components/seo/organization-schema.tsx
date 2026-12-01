import { JsonLd } from "@/components/seo/json-ld";
import { RAZAO_SOCIAL_PLATAFORMA } from "@/lib/legal";

/** schema.org Organization da Vellum IA — só nas páginas institucionais/marketing, nunca nos sites dos tenants. */
export function OrganizationSchema() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Organization",
        name: "Vellum IA",
        legalName: RAZAO_SOCIAL_PLATAFORMA,
        url: "https://seu-dominio.invalid",
        logo: "https://seu-dominio.invalid/k-icon.png",
        description:
          "Plataforma de gestão completa para negócios locais brasileiros. Sistema de agenda, financeiro, equipe e site profissional com agendamento online para barbearias, pet shops e estéticas.",
        foundingDate: "2026",
        areaServed: {
          "@type": "Country",
          name: "Brasil",
        },
        sameAs: ["https://instagram.com/seuperfil"],
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          url: "https://seu-dominio.invalid/planos",
          availableLanguage: "Portuguese",
        },
      }}
    />
  );
}
