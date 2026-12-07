# Guia de Duplicação e Implantação de Novo Cliente (White-Label)

Este documento descreve o passo a passo completo para duplicar o projeto **RG Bar Club** e implantá-lo como um template limpo e personalizado para um novo cliente, sem herdar dados de produção anteriores.

---

## 📋 Pré-requisitos

1. **Google Cloud / Firebase Project**: Criar um novo projeto no Firebase para o cliente.
2. **Mercado Pago**: Conta do cliente pronta com acesso às credenciais (ou usar as credenciais compartilhadas padrão).
3. **Node.js**: Versão 18+ instalada.

---

## 🛠️ Passo a Passo para Duplicação

### Passo 1: Clonar o Repositório
Faça uma cópia limpa do código-fonte do projeto para um novo diretório de trabalho:
```bash
git clone <url-repositorio-template> novo-cliente-app
cd novo-cliente-app
```

### Passo 2: Configurar o Novo Projeto no Firebase
1. Acesse o [Console do Firebase](https://console.firebase.google.com/).
2. Clique em **Adicionar projeto** e crie um novo projeto (ex: `cliente-bar-club`).
3. Vá em **Firestore Database** e ative o banco de dados em modo de produção ou de teste.
4. Vá em **Authentication** e ative o método de login por e-mail/senha.
5. Registre uma nova aplicação Web no console do Firebase e obtenha as chaves de configuração.
6. Copie e cole essas chaves no arquivo `firebase-applet-config.json` na raiz do projeto (este arquivo é ignorado pelo Git):
   ```json
   {
     "apiKey": "SUA_API_KEY",
     "authDomain": "SEU_AUTH_DOMAIN",
     "projectId": "SEU_PROJECT_ID",
     "storageBucket": "SEU_STORAGE_BUCKET",
     "messagingSenderId": "SEU_SENDER_ID",
     "appId": "SEU_APP_ID",
     "firestoreDatabaseId": "(default)"
   }
   ```

---

### Passo 3: Configurar Variáveis de Ambiente
Crie um arquivo `.env` na raiz do projeto copiando o modelo de `.env.example`:
```bash
cp .env.example .env
```
Abra o arquivo `.env` e preencha as seguintes variáveis de acordo com o ambiente do novo cliente:

```env
# Modo do aplicativo: defina como 'template' ou 'client' para isolar totalmente a base de dados
APP_MODE=client

# Credenciais de Admin do Firebase (para integração de servidor)
FIREBASE_PROJECT_ID=seu-projeto-id
FIREBASE_CLIENT_EMAIL=sua-service-account-email
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# Chaves de Cliente do Firebase (para o frontend)
VITE_FIREBASE_API_KEY=sua-api-key
VITE_FIREBASE_AUTH_DOMAIN=seu-projeto-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=seu-projeto-id
VITE_FIREBASE_STORAGE_BUCKET=seu-projeto-id.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=seu-sender-id
VITE_FIREBASE_APP_ID=seu-app-id

# Customizações de SEO & Branding do Cliente (White-Label)
VITE_SEO_TITLE="Nome do Estabelecimento"
VITE_SEO_DESCRIPTION="O melhor clube de encontros e bar da região."
VITE_SEO_KEYWORDS="bar, balada, clube, drinks"
VITE_SEO_URL=https://seu-dominio-cliente.com

# Credenciais do Mercado Pago do Novo Cliente (Se não fornecidas, usará as chaves padrão compartilhadas)
MERCADOPAGO_PUBLIC_KEY=sua-public-key-mp
MERCADOPAGO_ACCESS_TOKEN=seu-access-token-mp

# Usuário de Suporte / Admin Inicial a ser criado pelo Seed
ADMIN_USER=suporte
ADMIN_PASSWORD=SuaSenhaSeguraAqui123
```

---

### Passo 4: Executar o Seed de Dados Limpo
Para garantir que o novo banco de dados do cliente contenha apenas as estruturas e configurações essenciais necessárias para o funcionamento dos módulos (Layout, PDV, Comandas, Administradores, Módulos Comerciais) sem importar dados pessoais ou de consumo do RG Bar Club:

Execute o comando:
```bash
npm run seed:client
```

Este script criará no seu Firestore vazio:
- Um administrador com o usuário e senha configurados nas variáveis de ambiente `ADMIN_USER` e `ADMIN_PASSWORD` (padrão: `suporte` / `Suporte123`);
- Módulos comerciais padrão ativos;
- Configurações do PDV prontas (métodos de pagamento Dinheiro, Pix, Débito, Crédito e Armários de 1 a 20);
- Presets de layout padrão baseados no modelo visual moderno (`orange-black-straight-line`);
- Páginas institucionais de exemplo (Quem Somos, Termos de Uso, Política de Privacidade) na coleção de `guides`.

---

### Passo 5: Iniciar o Servidor em Modo de Desenvolvimento
Instale as dependências e inicie o dev server local para testar a aplicação integrada ao novo banco de dados:
```bash
npm install
npm run dev
```
Acesse o painel administrativo pelo endereço `http://localhost:3000/admin` e faça login com as credenciais administrativas definidas no Passo 3.

---

### Passo 6: Customizar Layout e Conteúdo via Painel
O novo cliente agora pode gerenciar tudo sem encostar no código:
1. **Aparência**: No menu de Configurações Visuais, customize cores, fontes, botões, bordas e imagens de fundo.
2. **Produtos**: No painel do PDV, configure as categorias de produtos e cadastre o estoque real do bar.
3. **Páginas**: No menu de Guias/Páginas, altere os Termos de Uso e Quem Somos do cliente.

---

## 🔒 Considerações de Segurança

1. **backdoors Removidos**: Todos os acessos bypass e senhas fixas codificadas anteriormente foram removidos. O suporte agora é totalmente dinâmico e validado no Firestore (`admin_users`).
2. **Mercado Pago Seguro**: As credenciais do Mercado Pago estão totalmente desacopladas do código de produção e são resolvidas prioritariamente através do arquivo `.env` seguro. Nunca versione o arquivo `mp-keys.json`.
3. **Isolamento de Banco**: A lógica do `APP_MODE` garante que, em desenvolvimento ou modo template, conexões acidentais à base de dados oficial do RG Bar Club sejam 100% bloqueadas.
