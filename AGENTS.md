# DIRETRIZ OBRIGATÓRIA PARA TODOS OS PROJETOS RG / ORABOLAS

Antes de implementar qualquer funcionalidade nova, corrigir bugs ou alterar fluxos de pagamento, siga obrigatoriamente estas etapas:

## 1. ANÁLISE ANTES DA ALTERAÇÃO
Nunca altere código diretamente sem antes:
* identificar a origem do problema;
* mapear frontend;
* mapear backend;
* mapear banco de dados;
* mapear integrações externas;
* listar possíveis impactos.

Se houver dúvida sobre regra de negócio, pare e pergunte antes de implementar.

## 2. NÃO REMOVER FUNCIONALIDADES EXISTENTES
Antes de modificar qualquer fluxo:
* verificar onde ele é utilizado;
* verificar dependências;
* verificar componentes reutilizados;
* verificar rotas relacionadas.

Nunca remover funcionalidades sem confirmação explícita.

## 3. FLUXOS DE PAGAMENTO
Sempre validar:
* Mercado Pago
* Checkout Bricks
* Cartão de crédito
* Cartão de débito
* Pix
* Webhook
* Firestore
* Atualização de status

Jamais assumir que um pagamento foi aprovado.
O status real deve vir exclusivamente do Mercado Pago.

## 4. PIX
Sempre verificar:
* qr_code
* qr_code_base64
* copia e cola
* status pending
* status approved

Se houver Pix disponível:
* exibir QR Code;
* exibir código copia e cola;
* exibir botão copiar;
* exibir status real.

Nunca exibir tela genérica quando os dados do Pix estiverem disponíveis.

## 5. FIREBASE
Antes de investigar qualquer erro validar:
* FIREBASE_PROJECT_ID
* FIREBASE_CLIENT_EMAIL
* FIREBASE_PRIVATE_KEY

Validar também:
* inicialização do Admin SDK;
* acesso ao Firestore;
* permissões da conta de serviço.

Criar endpoints de diagnóstico quando necessário.

## 6. VERCEL
Antes de concluir que o problema é código validar:
* variáveis de ambiente;
* ambiente Production;
* ambiente Preview;
* logs da Function;
* build atual implantado.

## 7. WEBHOOKS
Nunca assumir que o webhook está funcionando.
Sempre validar:
* recebimento;
* autenticação;
* atualização do Firestore;
* atualização do status.

## 8. EXPERIÊNCIA DO USUÁRIO
Toda tela nova deve seguir obrigatoriamente:
* mesmas fontes do projeto;
* mesmas cores do projeto;
* mesmos componentes visuais;
* mesma identidade visual.

Nunca criar telas com cores, botões ou estilos diferentes sem autorização.

## 9. POPUPS
Sempre reutilizar componentes existentes antes de criar novos.
Prioridade:
* Voucher emitido
* Voucher já utilizado
* Compra aprovada
* Compra pendente

Todos devem seguir o mesmo padrão visual.

## 10. WHATSAPP
Sempre utilizar as mensagens configuradas no painel administrativo.
Nunca criar mensagens fixas em código se já existir configuração no painel.

## 11. DIAGNÓSTICO
Antes de propor soluções identificar exatamente:
* onde ocorre o erro;
* em qual etapa ocorre;
* qual dado está chegando;
* qual dado está saindo.

Evitar tentativas por adivinhação.

## 12. REGRA PRINCIPAL
Quando houver qualquer dúvida técnica ou de negócio:
**PARAR A IMPLEMENTAÇÃO.**
Explicar:
* o que foi encontrado;
* quais são as opções;
* quais impactos existem;
e solicitar a confirmação antes de prosseguir.

## 13. CAIXA PDV E ESTADO DO FIRESTORE (pdv_caixa_atual)
* **JAMAIS** reintroduzir scripts, rotinas de boot ou código no backend (`server.ts`) ou frontend que forcem o fechamento, override ou reset automático do documento `admin_config/pdv_caixa_atual` durante a inicialização do servidor.
* O estado do caixa (aberto/fechado, evento ativo, valor inicial e operador) no documento `admin_config/pdv_caixa_atual` é a fonte da verdade em tempo real compartilhada entre todos os computadores e deve ser alterado EXCLUSIVAMENTE pelas ações manuais do operador no painel do PDV.
* Ao clonar ou atualizar código de repositórios/commits antigos, verificar e remover imediatamente qualquer trecho de código no servidor que force o reset do documento do caixa no boot.

## 14. FLUXO OBRIGATÓRIO DE EXECUÇÃO, COMMIT E RELATÓRIO (REGRA GERAL)
Em toda solicitação de correção, ajuste ou nova funcionalidade:
1. **Analisar todo o projeto** — mapear riscos, dependências e interligações antes de alterar qualquer arquivo.
2. **Apresentar resumo direto ao Cristiano** — explicar objetivamente o que vai acontecer ao aplicar a alteração e quais impactos existem.
3. **Perguntar se deseja incluir mais alguma coisa** antes de executar.
4. **Executar, commitar e subir no GitHub direto** — após a aprovação, aplicar as mudanças, validar (`lint`/`build`), criar o commit e fazer `git push` automaticamente sem precisar perguntar novamente se deve subir.
5. **Gerar relatório final** — após o push, entregar o relatório completo de tudo que foi feito, incluindo hash do commit e arquivos alterados.
