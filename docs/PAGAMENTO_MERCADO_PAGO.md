# Documentação do Pagamento Mercado Pago

Esta documentação descreve as configurações e fluxos do componente de pagamentos usando o **Checkout Bricks** da SDK oficial do Mercado Pago no React. Esse fluxo é considerado **ESTÁVEL**.

**AVISO:** NÃO ALTERE este fluxo sem expressa necessidade e autorização técnica, para evitar falhas em produção.

## 1. Status dos Métodos de Pagamento

| Método | Status | Descrição |
|--------|--------|-----------|
| **Cartão de Crédito** | Habilitado | Método principal do Checkout Bricks |
| **Cartão de Débito** | Habilitado | Método secundário do Checkout Bricks |
| **Boleto (Ticket)** | Desabilitado | Oculto por padrão via configuração de `paymentMethods` |
| **Pix (Bank Transfer)**| Desabilitado | Temporariamente oculto por problemas de sincronização de status / IDs no fallback do Firebase (referência no webhook x polling do front) |

### Motivo (PIX desativado temporariamente)
Ao fechar uma transação do PIX (quando a guia é fechada antes do callback local e/ou por concorrência e delays), o `payment_id` do MercadoPago não retornava ou ocorria divergência nas informações do polling, o que deixava o usuário travado na tela de "*Aguardando Pagamento...*" mesmo que no Firebase a transação estivesse `approved`. Para garantir uma jornada sem atritos (taxa de conversão), PIX foi **temporariamente desligado**.

## 2. Pontos de Centralização

Existe um arquivo central que injeta a configuração de métodos nos componentes de checkout:
* **Caminho**: `src/config/payment.ts`
* **Constante**: `ENABLED_PAYMENT_METHODS`

### Como usar a constante
Qualquer Checkout Brick (`<Payment />`) neste projeto **DEVE** utilizar a prop `customization.paymentMethods` usando a variável global para manter consistência e segurança. Se houver variação no layout (store vs evento), ela é injetada conforme o exemplo:
```tsx
import { ENABLED_PAYMENT_METHODS } from '../config/payment';

// ...

<Payment
  initialization={...}
  customization={{
    paymentMethods: ENABLED_PAYMENT_METHODS
  }}
/>
```

## 3. Arquivos Envolvidos

* **Configuração Central**: `src/config/payment.ts`
* **Checkout Eventos (Modal)**: `src/components/CheckoutModal.tsx`
* **Checkout Loja (Store)**: `src/components/StoreCheckoutModal.tsx`
* **Checkout Individual / Página**: `src/pages/Checkout.tsx`
* **Status Approval (Verificação de Fallbacks e ID real)**: `src/pages/Aprovado.tsx`
* **Status Pending (Polling pro backend/banco)**: `src/pages/Pendente.tsx`
* **Status Reject/Fail (Repasse para suporte ou tentativas)**: `src/pages/Falhou.tsx`
* **Backend Integration / Webhooks**: `server.ts`

## 4. Variáveis de Ambiente e Configuração

**`mp-keys.json` (Gerecido em Dashboard Admin)**
Armazena chaves ativas do cliente que o `server.ts` e o FrontEnd usam. Não exponha chaves secretas no Frontend (`process.env.VITE_...`), por segurança. Elas devem ser servidas por instâncias/backend ou via um gerenciador (como o que consta na rota `GET /api/mercadopago/config/public`).

Vars necessárias no Server/Runtime e config fallback:
* `publicKey`: Public Key MP
* `accessToken`: Access Token Restrito MP
* Outros dados como webhook, clients etc.

**NOTA IMPORTANTE DO WEBHOOK:**
O backend expõe o webhook principal com as rotas que lidam ativamente com retornos assíncronos (`/api/mercadopago/webhook`). Nunca injete ou force delays sem testar exaustivamente.

## 5. Checklist para duplicar em outro projeto

1. Copie todo o FrontEnd dos Checkouts (`CheckoutModal.tsx`, `StoreCheckoutModal.tsx`, `Checkout.tsx`).
2. Copie os tratamentos de pós-status (`Aprovado`, `Pendente`, `Falhou`).
3. Copie o BackEnd/rotas do `server.ts` relacionados a pagamentos (`create-payment`, `status`, `config/public`, `webhook`).
4. Replique a mesma Collection (Firestore) caso dependa da concorrência entre polling / Webhook.
5. Inicie com **somente Cartão habilitado** pelo `src/config/payment.ts`.
6. Certifique-se de configurar novas chaves na UI de admin ou em `.env`.
