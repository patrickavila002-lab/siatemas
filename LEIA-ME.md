# Vellum IA

Sua plataforma de sistemas para barbearia, pet shop e estética, já com a sua marca.

## Testar no seu computador

Precisa só do Node 22 ou mais novo. O banco vem junto.

    node testar.mjs

## Subir na VPS (Ubuntu 24.04, 4 GB de RAM)

1. No seu domínio, crie dois registros A para o IP da VPS: `@` e `*`.
2. Nesta pasta, rode:

       node subir.mjs IP-DA-VPS

Ele envia tudo, instala Node, Postgres e HTTPS, cria o banco e o seu admin.
Se preferir fazer dentro da VPS: `sudo bash instalar-vps.sh seu-dominio.invalid`.

Veio pelo GitHub? Coloque o `configuracao.env` que você baixou nesta pasta antes de rodar.

## Deixou alguma coisa para depois?

- Chaves: `node configurar.mjs`
- Domínio: o `subir.mjs` pergunta, ou rode `node definir-dominio.mjs seudominio.com.br`
- Senha do admin: se não criou, o instalador cria e mostra no fim

## Receber pagamento dos seus clientes

No Mercado Pago, cadastre o webhook `https://seu-dominio.invalid/api/webhooks/mercadopago`.

## O que vem

- One page e uma página de venda para cada segmento
- Cadastro com teste grátis
- Painel completo da unidade: agenda, clientes, equipe, financeiro, produtos, planos e site
- Seu admin: clientes, planos, cobrança, chamados, equipe e configurações
- Bônus escolhidos: Afiliados, Artigos, Campanhas, Serviços, Loja digital, Aulas, IA e FAQ

## Chaves que são suas

| Para | No `.env` |
|---|---|
| Cobrar seus clientes | `MP_ACCESS_TOKEN`, `NEXT_PUBLIC_MP_PUBLIC_KEY`, `MP_WEBHOOK_SECRET` |
| Enviar e-mail | `RESEND_API_KEY` |
| IA no painel (opcional) | `ANTHROPIC_API_KEY` |
| Proteger o login de robôs | `NEXT_PUBLIC_HCAPTCHA_SITE_KEY`, `HCAPTCHA_SECRET_KEY` |

Os termos de uso e a política de privacidade são modelos: revise antes de vender.
