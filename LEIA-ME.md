# FM Store

Loja virtual completa da FM Store: loja pública + painel administrativo, tudo ligado ao Supabase.
Stack: Vite, React (JavaScript), Tailwind CSS v4, Supabase (banco, login, imagens).

## Como colocar no ar

### 1. Criar o projeto no Supabase
Em supabase.com crie um projeto novo (guarde a senha do banco).

### 2. Criar as tabelas
Supabase > **SQL Editor** > New query. Cole **todo** o conteúdo de `supabase/schema.sql` e clique em **Run**.
Rode uma vez só. Isso cria tabelas, regras de segurança (RLS), regras de estoque/pedido e a pasta de imagens.

### 3. Criar o seu acesso de dono
1. Supabase > **Authentication > Users > Add user**: informe e-mail e senha e marque *Auto confirm user*.
2. No SQL Editor, abra `supabase/primeiro-admin.sql`, troque o e-mail pelo seu e rode.
3. Em **Authentication > Sign In / Providers**, desligue *Allow new users to sign up*. Assim ninguém cria conta por fora; novos administradores você libera pelo próprio painel (Configurações > Equipe).

### 4. Ligar o site ao Supabase
Copie `.env.example` para `.env` e preencha com os dados de **Project Settings > API**:
```
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-ou-publishable
```
Use só a chave *anon/publishable*. Nunca coloque a *service_role* no site.

### 5. Rodar
```
npm install
npm run dev
```
Loja: http://localhost:5173 — Painel: http://localhost:5173/admin (na loja, o link **Área administrativa** fica no rodapé)

### 6. Primeiros passos no painel
1. **Tamanhos e cores**: cadastre P, M, G... e as cores.
2. **Categorias**: crie as categorias, com imagem.
3. **Produtos**: cadastre com fotos, tamanhos, cores e estoque.
4. **Configurações**: confira o WhatsApp, cadastre a chave Pix, as regiões de entrega e o endereço de retirada.
5. **Página inicial**: escolha os destaques, novidades e a foto da campanha.
6. **Avaliações**: cadastre só avaliações reais de clientes.
7. **Configurações > Aparência**: escolha entre Escuro com prata (o padrão), Branco liso ou Branco com detalhes e, se quiser, suba uma imagem de fundo sua.

Enquanto não houver produtos, categorias ou avaliações, a loja mostra só o que existe (nada inventado).

### 7. Publicar (Vercel)
Importe o projeto na Vercel, adicione as duas variáveis `VITE_...` e publique (o `vercel.json` já cuida das rotas).
Depois, no Supabase em **Authentication > URL Configuration**, ponha o endereço do site em *Site URL* e adicione `https://SEU-SITE/admin/nova-senha` em *Redirect URLs* (necessário para "Esqueci minha senha").

## Como colocar estoque

Produtos > abra o produto (ou clique em "Colocar estoque" na lista) > seção **Tamanhos, cores e estoque**: 1) marque os tamanhos, 2) marque as cores, 3) digite a quantidade de cada combinação e salve. Precisa de um tamanho ou cor que não existe? Use "Novo tamanho" / "Nova cor" ali mesmo. P, M, G, GG, XG, Preto e Branco já vêm cadastrados. Depois, o menu **Estoque** serve para entradas, saídas e ajustes com histórico.

## Sobre a loja

A página Sobre a loja já está no menu e no rodapé. Escreva o texto em Configurações > Textos; endereço, horário, WhatsApp e redes sociais vêm de Configurações > Loja.

## Pagamentos

Pix com a chave da própria loja (você confirma o pagamento no pedido) e pagar na entrega ou retirada. Não há cartão nem Mercado Pago.

## Regras importantes
- **Estoque**: ao fazer o pedido, as peças ficam *reservadas* (ninguém compra a última unidade duas vezes). Quando o pagamento é confirmado, o estoque é *baixado*. Cancelar devolve tudo. Cada movimento fica no histórico, com motivo.
- **Venda** (faturamento, relatórios, mais vendidos): pedido com pagamento confirmado e não cancelado.
- **Preços, frete e estoque** são sempre recalculados no servidor, nunca confiando no navegador.
- **Dono** acessa tudo (inclui Configurações, pagamentos e equipe). **Equipe** cuida de produtos, estoque, pedidos, avaliações e página inicial.
- O cliente acompanha o pedido por um link secreto (`/pedido/...`), sem criar conta.

## Estrutura
```
src/components   Navbar, Footer, ProductCard, DragCarousel (carrossel contínuo), Backdrop (fundo)...
src/pages        Home, Catalog, ProductPage, CartPage, Checkout, OrderPage e pages/admin/*
src/services     acesso ao Supabase (store.js loja, admin.js painel)
src/contexts     loja, carrinho, autenticação
supabase/        schema.sql, primeiro-admin.sql
```

## O que foi testado
- Regras do banco em um Postgres real (65 verificações): reserva e baixa de estoque, última unidade com dois clientes, cancelamento, frete, permissões de visitante, equipe e dono, webhook de pagamento.
- Todas as telas da loja e do painel no navegador, em celular e computador, com o carrossel (arrastar, setas, volta sem fim, sem avanço automático).
- **Não foi possível testar aqui**: a loja conectada a um Supabase de verdade, o envio de imagens, e a busca de CEP. Faça uma compra de teste completa depois de configurar (passos 1 a 6).
