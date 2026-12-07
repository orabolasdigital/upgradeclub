**Plano de Execução - Refatoração do Motor de E-mails (White-Label)**

1.  **Criação do Serviço Centralizado (`src/services/emailService.ts`)**:
    *   Implementação da função de carregamento dinâmico de configuração SMTP (prioridade: Variáveis de Ambiente `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` -> Banco de Dados `admin_config/smtp`). Sem nenhum fallback de hardcode ou senhas embutidas.
    *   Criação do Worker único de envio via NodeMailer.
    *   Implementação da função de enfileiramento (`queueEmail`), garantindo que o restante do sistema apenas empilhe mensagens e não dependa do tempo de resposta do servidor SMTP.

2.  **Fila de Disparo e Retentativas (Queue & Retries)**:
    *   Sistema de fila baseado no Firestore (coleção `email_queue`) para garantir que nenhum e-mail seja perdido por crash ou instabilidade.
    *   Cálculo de retentativa automática e progressiva caso haja falha (1min, 5min, 15min, 1h). Marcação de falha definitiva após 4 tentativas falhas.

3.  **Logs de Envio (`email_logs`)**:
    *   Gravação de log histórico na coleção `email_logs` sempre que um e-mail é processado pela fila. Contemplando: destinatário, assunto, status, detalhe de erro (se houver), Message ID e timestamps.

4.  **Limpeza de Código e Remoção de Hardcodes (`server.ts` e afins)**:
    *   Substituição de todas as ocorrências de `nodemailer.createTransport`, `gmail` ou e-mails específicos hardcoded no código (ex: `rgbarclubleather@gmail.com`).
    *   Apontamento de todos os gatilhos (compras, vouchers, automações CRM e fechamento de caixa) para o novo serviço de fila unificado.

5.  **Regra Específica: Fechamento de Caixa**:
    *   Implementação do controle de duplicidade usando a flag `emailSent`, `messageId` e verificação antes de colocar o resumo e PDF na fila de disparo.

6.  **Painel Administrativo SMTP e Testes**:
    *   Criação de um novo bloco de "Configurações SMTP" na área de Configurações do painel Admin.
    *   Formulário para definir host, porta, usuário, senha, segurança e remetente pelo painel (com opção de usar do `.env`).
    *   Criação de um botão e endpoint "Testar Envio" que retorna o diagnóstico claro de conexão e erro se houver, logando no painel o sucesso e métricas diárias/mensais.

Aguardando sua confirmação para prosseguir com a implementação destas etapas em código.
