# Biblioteca de modelos de peça

Um programa pequeno para a equipe do escritório achar os próprios modelos: título, área, tipo e o arquivo. Com login, busca e filtro. O arquivo pode ser enviado do computador (Word, PDF ou ODT, até 10 MB) ou continuar no seu Drive ou OneDrive, e aqui fica só o link.

**Nunca cadastre nome de cliente, número de processo ou dado pessoal, e só envie modelo em branco.**

São três peças: o **GitHub** guarda os arquivos do programa, o **Supabase** guarda os dados e confere quem entra, a **Vercel** põe a página no ar.

## Antes de começar

Deixe o celular à mão, se você usa verificação em duas etapas. Tenha as três contas criadas e abertas no mesmo navegador: [GitHub](https://github.com), [Supabase](https://supabase.com) e [Vercel](https://vercel.com). Nas duas últimas, entre com a conta do GitHub. Escolha sempre o plano grátis.

Os botões estão em inglês, como aparecem na tela. Se algum nome tiver mudado, procure o mais parecido.

## Parte 1: pôr no ar (sem Claude)

### 1. Criar o banco (minutos 0 a 4)
1. No Supabase, clique em **New project**. Confira que a organização mostra **Free**.
2. Nome: `biblioteca`.
3. Clique em **Generate a password** e guarde a senha do banco. Ela não é a senha de entrar no programa.
4. Em **Region**, clique em **Need a specific region?**, role a lista e escolha **South America (São Paulo)**.
5. Clique em **Create new project** e siga adiante enquanto ele é preparado.

### 2. Copiar o programa para a sua conta (4 a 7)
1. Nesta página do GitHub, clique em **Use this template** e em **Create a new repository**.
2. Dono: a sua conta. Nome: `biblioteca`. Em **Choose visibility**, troque **Public** por **Private**.
3. Clique em **Create repository**.

### 3. Criar a tabela e o lugar dos arquivos (7 a 11)
1. No **seu** repositório, abra `banco.sql` e clique no botão de copiar.
2. No Supabase, abra **SQL Editor**, cole e clique em **Run**.
3. Deve aparecer uma mensagem de sucesso, e a tabela `modelos` em **Table Editor**. Rodar de novo não apaga nada.

### 4. Criar o seu acesso e fechar a porta (11 a 15)
1. No Supabase, abra **Authentication**, **Users**, **Add user**, **Create new user**.
2. Escreva seu e-mail e uma senha forte, deixe **Auto confirm user?** marcado e clique em **Create user**.
3. Em **Authentication**, abra **Sign In / Providers**, desligue **Allow new users to sign up** e clique em **Save changes**.

O item 3 é o que impede um estranho de criar conta. Enquanto ele não for feito, o programa mostra uma faixa vermelha.

### 5. Ligar a tela ao banco (15 a 20)
1. No Supabase, volte à página inicial do projeto (a casinha, no alto à esquerda). Ao lado do endereço, clique em **Copy**: ali estão **Project URL** (o endereço) e **Publishable key** (a chave).
2. No GitHub, abra `config.js` e clique no lápis.
3. Dê dois cliques em `COLE_AQUI_O_ENDERECO` e cole o endereço. Faça o mesmo com a chave em `COLE_AQUI_A_CHAVE_PUBLISHABLE`. As aspas ficam.
4. Clique em **Commit changes...** e, na janela que abre, em **Commit changes**.

A chave publishable pode ficar na página. A que começa com `sb_secret_`, nunca.

### 6. Publicar (20 a 27)
1. Na Vercel, clique em **Add New** e em **Project**.
2. Autorize o GitHub para o repositório `biblioteca` e clique em **Import**.
3. Não mude nada (em **Application Preset** aparece **Other**) e clique em **Deploy**. Se a Vercel pedir um código, é o da sua verificação em duas etapas.
4. Em **Deployed to Production**, clique em **Continue to Project** e abra o endereço que aparece em **Domains**. É esse que você usa e compartilha.
5. Entre com o e-mail e a senha do passo 4 e cadastre o primeiro modelo, enviando um Word em branco do computador ou colando um link.

**Marco 1: o programa está no ar.**

## Parte 2: deixar com a cara do escritório (com o Claude)

### 7. Baixar a pasta (27 a 30)
1. No seu repositório, clique em **Code** e em **Download ZIP**.
2. No Windows: botão direito, **Extrair tudo**. No Mac: duplo clique.
3. Leve a pasta para Documentos, fora da pasta do escritório.
4. No aplicativo Claude, aba **Code**, abra uma conversa nova, **Local**, e escolha a pasta onde está o `index.html`.

### 8. Três pedidos, na mesma conversa (30 a 40)
Troque o que está entre colchetes.

**Pedido 1, nome e cores**
> Esta pasta é a biblioteca de modelos do meu escritório. Altere somente o `config.js`: o nome passa a ser [NOME DO ESCRITÓRIO], a cor principal [COR] e a cor de destaque [COR]. Não mexa no endereço nem na chave. Responda em duas linhas.

**Pedido 2, áreas e tipos**
> No `config.js`, troque a lista de áreas por: [ÁREA 1, ÁREA 2, ÁREA 3]. Em tipos, deixe: Petição inicial, Contestação, Recurso, Contrato e [OUTRO]. Não altere mais nada. Responda em duas linhas.

**Pedido 3, um campo novo**
> Quero um campo novo no cadastro, chamado [FUNDAMENTO LEGAL], de texto e opcional. Nos campos extras do `config.js` e no `campo-novo.sql` já existe um exemplo, `fundamento`: troque o exemplo pelo meu campo nos dois arquivos. Não altere mais nada e não rode o comando: eu colo no Supabase. Explique em três linhas o que muda na tela e o que muda no banco.

Para ver como ficou antes de publicar, abra `index.html` com duplo clique.

### 9. Publicar a mudança (40 a 45)
1. **Primeiro o banco:** abra `campo-novo.sql` no Bloco de Notas ou no TextEdit, copie tudo, cole no **SQL Editor** do Supabase e clique em **Run**.
2. **Depois a tela:** no GitHub, clique em **Add file**, **Upload files**, arraste **só o arquivo** `config.js` (ou use **choose your files**) e clique em **Commit changes**. Ele substitui o antigo, e a Vercel publica sozinha.
3. Espere cerca de um minuto, recarregue a página e cadastre um modelo com o campo novo.
4. Abra o endereço no celular.

**Marco 2: a biblioteca é do seu escritório.** O campo novo mostra a ideia toda: a tela pede o dado, mas é o banco que precisa ter onde guardá-lo.

## Sem o Claude, ou sem limite

No GitHub, abra `config.js`, clique no lápis e mude o que está entre aspas; os comentários explicam. Para o campo novo, rode o `campo-novo.sql` como está e apague as duas barras do começo da linha do `fundamento`.

## Se travar

| O que aparece | O que fazer |
|---|---|
| "Falta preencher o config.js" | Volte ao passo 5. |
| "Erro de digitação" no `config.js` | Falta uma aspa ou vírgula. No GitHub, abra o arquivo, clique em **History** e copie a versão anterior. |
| Faixa vermelha, "Cadastro aberto" | Refaça o item 3 do passo 4, salve e recarregue. |
| "Pare: essa é a chave secreta" | Apague essa chave no Supabase, em **Settings**, **API Keys**. Depois cole a publishable. |
| "E-mail ou senha não conferem" | Use a senha do passo 4, não a do banco. Se preciso, apague o usuário no painel e crie outro. |
| "A tabela ainda não existe", "não tem lugar para arquivos" ou "não deu permissão" | Rode o `banco.sql` inteiro outra vez. |
| "O banco ainda não tem um dos campos extras" | Rode o `campo-novo.sql`. |
| A Vercel não mostra o repositório | Clique em **Adjust GitHub App Permissions**, inclua `biblioteca` e salve. |
| O celular pede login da Vercel | Use o endereço de **Domains**. |
| GitHub ou Vercel não funciona | Preencha o `config.js` no computador e arraste a pasta para [vercel.com/drop](https://vercel.com/drop). |

## Depois da aula

- **Nova pessoa na equipe:** repita os itens 1 e 2 do passo 4. Todos que entram leem, cadastram e corrigem todos os modelos.
- **Apagar um modelo:** só pelo painel do Supabase, em **Table Editor**, `modelos`. Se ele tinha arquivo enviado, apague também em **Storage**, `modelos`. Arquivo trocado ou de cadastro desistido continua lá até alguém apagar.
- **Sem uso, o banco dorme:** o Supabase grátis pode pausar o projeto após cerca de uma semana parado. Retome pelo painel. Ele também não serve de cópia de segurança.
- **Uso no dia a dia:** o plano grátis da Vercel é para uso pessoal e não comercial. Este é um exercício, com modelos de exemplo; antes de adotar no escritório, confira os termos e escolha um plano adequado.
