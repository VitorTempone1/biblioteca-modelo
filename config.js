// ESTE É O ÚNICO ARQUIVO QUE VOCÊ PRECISA MUDAR.
//
// Como mexer sem quebrar:
// - mude só o que está entre aspas "assim" e não apague as aspas;
// - cada linha termina com vírgula;
// - tudo aqui fica PÚBLICO para quem abrir a página: nunca coloque senha,
//   chave secreta nem dado de cliente.

window.BIBLIOTECA = {

  // 1. LIGAÇÃO COM O BANCO (no Supabase, página inicial do projeto, botão "Copy")
  // O endereço termina em .supabase.co e a chave começa com sb_publishable_
  endereco: "COLE_AQUI_O_ENDERECO",
  chave: "COLE_AQUI_A_CHAVE_PUBLISHABLE",

  // 2. NOME E CORES (cores em código, como "#17453b")
  nome: "Biblioteca de modelos",
  corPrincipal: "#17453b",
  corDestaque: "#e0a32e",

  // 3. LISTAS DO CADASTRO
  areas: [
    "Cível",
    "Trabalhista",
    "Família",
    "Consumidor",
  ],
  tipos: [
    "Petição inicial",
    "Contestação",
    "Recurso",
    "Contrato",
    "Procuração",
  ],

  // 4. CAMPOS EXTRAS
  // Cada campo daqui precisa de uma coluna de mesmo nome no banco, criada
  // pelo arquivo campo-novo.sql. Rode o campo-novo.sql ANTES de publicar.
  // "coluna": minúsculas, sem acento e sem espaço. "nome": o que aparece na tela.
  // Para usar o exemplo, apague as duas barras do começo da linha abaixo.
  camposExtras: [
    // { coluna: "fundamento", nome: "Fundamento legal" },
  ],

};
