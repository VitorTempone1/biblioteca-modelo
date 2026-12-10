# Biblioteca de modelos de peça

Programa pequeno de um escritório de advocacia. Quem pede é advogado, não programador.

- Altere somente `config.js` e `campo-novo.sql`. Nunca altere `app.js`, `index.html`, `estilo.css`, `banco.sql` ou `vercel.json`; se o pedido exigir isso, avise antes.
- Leia só os arquivos que vai alterar. Não abra `supabase.js` (biblioteca pronta, enorme).
- Não rode git, não instale nada, não publique, não abra navegador nem servidor.
- Em `config.js`, não toque em `endereco` e `chave`. Nunca escreva ali senha, chave secreta ou dado de cliente.
- Cores em hexadecimal de 6 dígitos. O programa já escolhe texto claro ou escuro sobre elas.
- Campo extra: em `camposExtras`, uma linha `{ coluna: "nome_da_coluna", nome: "Nome na tela" }`. A coluna usa minúsculas, sem acento nem espaço.
- `campo-novo.sql`: mantenha o formato atual e troque só o nome da coluna em `alter table public.modelos add column if not exists ... text;`. Mantenha a linha `notify`. Nada de apagar, renomear ou mudar permissão.
- Quem roda o SQL é a pessoa, no Supabase, antes de enviar o `config.js` ao GitHub. Lembre-a disso.
- Responda em português simples, em até três linhas, sem mostrar código.
