# Componentes por nicho

Esta pasta abrigará os componentes específicos de cada nicho do tenant.

No futuro, cada nicho terá seu próprio dashboard e módulos, por exemplo:

- `barbearia-dashboard.tsx`
- `academia-dashboard.tsx`
- `petshop-dashboard.tsx`
- `estetica-dashboard.tsx`

A `page.tsx` do tenant (`/app/[tenant]/(protected)/page.tsx`) consultará o campo `nicho` da `Account` e renderizará o componente correspondente. Por enquanto, apenas exibe o nicho identificado — a implementação de cada sistema vem em etapas posteriores.
