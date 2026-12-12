<p align="center">
  <img src="assets/VOIDE1.svg" alt="VOIDE" width="420">
</p>

# VOIDE

Hub de projetos web da VOIDE hospedado em [voide.shop](https://voide.shop), reunindo **EVOVE**,
**InfiniTV**, **ST-Clock** e a loja virtual **VOIDE Store**.

O repositório tem duas partes:

- **Frontend** (raiz): site multipágina em React, empacotado com Vite e publicado no Firebase Hosting.
- **Backend** (`backend/`): API em NestJS com Prisma e PostgreSQL, publicada no Railway.

## Stack

| Camada       | Tecnologias                                                      |
| ------------ | ---------------------------------------------------------------- |
| Frontend     | React 18, Vite, Axios, Firebase Auth                             |
| Backend      | NestJS 11, Prisma 5, PostgreSQL 16, Firebase Admin, class-validator, Zod |
| Pagamentos   | Stripe (cartão); Mercado Pago (Pix, cartão e boleto) implementado, mas desligado |
| Frete        | Melhor Envio, com entrega local gratuita para CEPs cadastrados   |
| Imagens      | Cloudinary                                                       |
| Infra        | Firebase Hosting, Railway, GitHub Actions, Docker Compose        |

## Estrutura

```
.
├── index.html                  # página inicial
├── vite.config.js              # entradas do build e rotas amigáveis no dev
├── firebase.json               # hosting: rewrites e redirects
├── compose.yml                 # PostgreSQL local
├── public/                     # favicons, og-image, robots, sitemap
├── src/
│   ├── modules/                # um módulo por domínio
│   │   ├── catalog/            # catálogo e página de produto
│   │   ├── cart/               # carrinho
│   │   ├── checkout/           # finalização da compra
│   │   ├── orders/             # histórico de pedidos
│   │   ├── storefront/         # home
│   │   └── user/               # login, cadastro, conta
│   ├── shared/                 # cliente da API, layout, UI e utilitários
│   └── styles/                 # tokens, reset e estilos compartilhados
└── backend/
    ├── prisma/                 # schema, migrations e seed por planilha
    ├── scripts/                # utilitários avulsos (Cloudinary, Retool)
    └── src/
        ├── auth/               # guard global com Firebase
        ├── users/
        ├── products/
        ├── cart/
        ├── orders/
        ├── payments/           # interface comum + provedores Stripe e Mercado Pago
        ├── shipping/           # cotação no Melhor Envio
        ├── prisma/
        └── health/
```

Os módulos do frontend seguem as mesmas camadas: `domain` (entidades e contratos de repositório),
`application` (serviços), `infrastructure` (implementações concretas) e `presentation` (páginas
React, HTML de entrada e CSS).

### Páginas

Cada página é uma entrada própria no build do Vite. As URLs amigáveis são resolvidas por um plugin
no `vite.config.js` durante o desenvolvimento e pelos `rewrites` do `firebase.json` em produção.

| URL                   | Página                        |
| --------------------- | ----------------------------- |
| `/`                   | Seletor de projetos (Hub)     |
| `/evove/`             | EVOVE (build Svelte estático) |
| `/infinitv/`          | InfiniTV                      |
| `/st-clock/`          | ST-Clock                      |
| `/loja`               | Loja VOIDE (Home)             |
| `/catalogo`           | Catálogo                      |
| `/produto/:slug`      | Produto                       |
| `/carrinho`           | Carrinho                      |
| `/checkout`           | Checkout                      |
| `/pedidos`            | Pedidos                       |
| `/conta`              | Minha conta                   |
| `/entrar`             | Login                         |
| `/entrar/google`      | Login com Google              |
| `/cadastro`           | Cadastro                      |
| `/cadastro/completar` | Completar perfil              |

Os projetos externos (`evove`, `infinitv` e `st-clock`) ficam embutidos em `public/` para publicação
direta no Firebase Hosting. Sempre que atualizar algum deles localmente, rode `npm run sync:projects`
para recompilar o frontend do EVOVE (com `base=/evove/` e `VITE_API_BASE=https://api.voide.shop`) e
copiar os arquivos atualizados.

Para criar uma página nova, adicione a entrada em `build.rollupOptions.input` e a rota em
`devRewrites` no `vite.config.js`, e repita o rewrite no `firebase.json`.

## Rodando localmente

Pré-requisitos: Node.js 20 ou mais recente, Docker e um projeto no Firebase com Authentication
habilitado.

### 1. Banco de dados

```bash
docker compose up -d
```

Sobe um PostgreSQL 16 em `localhost:5432` com usuário `voide_user`, senha `voide_user` e banco
`voide`.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env    # depois preencha as variáveis (veja abaixo)
npm run prisma:migrate  # aplica as migrations e gera o Prisma Client
npm run start:dev       # API em http://localhost:3333
```

Com o banco do `compose.yml`, a `DATABASE_URL` fica assim:

```
DATABASE_URL="postgresql://voide_user:voide_user@localhost:5432/voide"
```

Para ter produtos no banco logo de cara, use `SEED_PRODUCTS_ON_STARTUP="true"` ou rode o seed por
planilha.

### 3. Frontend

Crie um `.env.local` na raiz:

```
VITE_API_URL=http://localhost:3333
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_APP_ID=
```

Depois:

```bash
npm install
npm run dev   # http://localhost:5173
```

## Variáveis de ambiente do backend

| Variável                   | Para que serve                                                                 |
| -------------------------- | ------------------------------------------------------------------------------ |
| `DATABASE_URL`             | Conexão com o PostgreSQL                                                       |
| `PORT`                     | Porta da API (padrão `3333`)                                                   |
| `APP_URL`                  | URL do frontend, usada nos redirecionamentos depois do pagamento               |
| `BACKEND_URL`              | URL pública da API, usada para montar a URL de notificação do Mercado Pago     |
| `FIREBASE_PROJECT_ID`      | Credenciais da conta de serviço do Firebase Admin                              |
| `FIREBASE_CLIENT_EMAIL`    | idem                                                                           |
| `FIREBASE_PRIVATE_KEY`     | idem; quebras de linha podem vir como `\n`                                     |
| `DEFAULT_PAYMENT_PROVIDER` | `stripe` ou `mercadopago`                                                      |
| `STRIPE_SECRET_KEY`        | Chave secreta da Stripe                                                        |
| `STRIPE_WEBHOOK_SECRET`    | Segredo para validar a assinatura dos webhooks da Stripe                       |
| `MERCADOPAGO_ACCESS_TOKEN` | Access token do Mercado Pago                                                   |
| `MELHORENVIO_TOKEN`        | Token do Melhor Envio; sem ele a cotação de frete volta vazia                  |
| `MELHORENVIO_SANDBOX`      | `false` para usar a API de produção (o padrão é o sandbox)                     |
| `MELHORENVIO_FROM_ZIP`     | CEP de origem dos envios                                                       |
| `MELHORENVIO_APP_EMAIL`    | E-mail de contato enviado no cabeçalho `User-Agent` das chamadas ao Melhor Envio |
| `SEED_PRODUCTS_ON_STARTUP` | `true` para popular os produtos de `products.seed-data.ts` ao subir a API      |

Sem `DEFAULT_PAYMENT_PROVIDER`, a API usa a Stripe se `STRIPE_SECRET_KEY` estiver definida e cai
para o Mercado Pago caso contrário. Enquanto o Mercado Pago estiver desligado (veja
[Pagamentos](#pagamentos)), só `stripe` funciona.

As variáveis `JWT_*` que aparecem no `.env.example` não são lidas pelo código atual: a
autenticação é toda feita pelo Firebase.

Nunca coloque chaves reais no `.env.example`. Ele vai para o repositório.

## API

Um guard global valida o ID token do Firebase enviado em `Authorization: Bearer <token>` e cria o
usuário no banco no primeiro acesso. O cliente Axios do frontend (`src/shared/api/client.js`) anexa
o token sozinho e, se receber 401 ou 403, renova o token e tenta de novo uma vez.

| Método   | Rota                          | Autenticação | Descrição                                           |
| -------- | ----------------------------- | ------------ | --------------------------------------------------- |
| `GET`    | `/health`                     | não          | Health check                                        |
| `GET`    | `/products`                   | não          | Lista produtos (`category`, `featured`, `limit`, `q`, `sort`) |
| `GET`    | `/products/categories`        | não          | Lista categorias                                    |
| `GET`    | `/products/:id`               | não          | Detalhe de um produto                               |
| `POST`   | `/shipping/calculate`         | não          | Cotação de frete por CEP                            |
| `GET`    | `/auth/me`                    | sim          | Dados do usuário logado                             |
| `PATCH`  | `/auth/me`                    | sim          | Atualiza o perfil                                   |
| `GET`    | `/cart`                       | sim          | Carrinho do usuário                                 |
| `POST`   | `/cart/items`                 | sim          | Adiciona ou atualiza um item                        |
| `DELETE` | `/cart/items/:productId`      | sim          | Remove um item                                      |
| `DELETE` | `/cart`                       | sim          | Esvazia o carrinho                                  |
| `POST`   | `/orders`                     | sim          | Cria o pedido e devolve o link de pagamento         |
| `GET`    | `/orders`                     | sim          | Pedidos do usuário                                  |
| `GET`    | `/orders/:id`                 | sim          | Detalhe de um pedido                                |
| `POST`   | `/payments/webhook/:provider` | não          | Webhook de pagamento (`stripe` ou `mercadopago`)    |
| `POST`   | `/payments/webhook`           | não          | Rota antiga do webhook do Mercado Pago              |

### Pagamentos

Cada gateway implementa a interface `PaymentProvider` (`backend/src/payments/payment-provider.interface.ts`),
que expõe `createCheckout` e `handleWebhook`. O pedido nasce como `pending`, o `POST /orders`
devolve um `checkoutUrl` para onde o cliente é mandado, e o webhook do gateway atualiza o status.

Hoje só a Stripe está registrada. O provedor do Mercado Pago
(`providers/mercado-pago-payment.provider.ts`) continua no código, mas está comentado em
`payments.module.ts`; para religá-lo, descomente as linhas e inclua o provedor no array devolvido
pela factory de `PAYMENT_PROVIDERS`.

Para adicionar outro gateway: implemente a interface, inclua o nome no tipo `PaymentProviderName`
e registre o provedor em `payments.module.ts`.

## Seed de produtos por planilha

O script `backend/prisma/seed.ts` lê uma planilha `.xlsx` ou `.csv`, compara com o banco e mostra o
que vai mudar. Por padrão ele só simula e não grava nada.

```bash
cd backend
npx ts-node --project tsconfig.seed.json prisma/seed.ts --input planilha.xlsx                  # só mostra o diff
npx ts-node --project tsconfig.seed.json prisma/seed.ts --input planilha.xlsx --apply          # grava inserções e atualizações
npx ts-node --project tsconfig.seed.json prisma/seed.ts --input planilha.xlsx --apply --apply-deletes  # também remove o que saiu da planilha
```

Colunas aceitas (sem diferenciar maiúsculas nem acentos): `produto`, `categoria`, `tamanho` e
`preço`. Produto, categoria e preço são obrigatórios.

## Deploy

- **Frontend:** cada push na `main` dispara o workflow `firebase-hosting-merge.yml`, que roda
  `npm ci && npm run build` e publica a pasta `dist` no Firebase Hosting. Pull requests ganham um
  canal de preview pelo `firebase-hosting-pull-request.yml`.
- **Backend:** o Railway lê o `backend/railway.toml`. O build roda `npm run build` e
  `prisma generate`; na subida, `prisma migrate deploy` aplica as migrations pendentes antes de
  iniciar a API.

## Scripts

Na raiz:

| Comando                 | O que faz                                                    |
| ----------------------- | ------------------------------------------------------------ |
| `npm run dev`           | Servidor de desenvolvimento do Vite                          |
| `npm run build`         | Build de produção em `dist/`                                 |
| `npm run preview`       | Serve o build localmente                                     |
| `npm run sync:projects` | Recompila/copia `evove`, `infinitv` e `st-clock` p/ `public/`|

Em `backend/`:

| Comando                   | O que faz                                   |
| ------------------------- | ------------------------------------------- |
| `npm run start:dev`       | API com recarga automática                  |
| `npm run build`           | Compila o TypeScript para `dist/`           |
| `npm start`               | Roda a versão compilada                     |
| `npm run prisma:migrate`  | Cria e aplica migrations no banco local     |
| `npm run prisma:generate` | Gera o Prisma Client                        |
