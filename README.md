# Diário de uma Apotecária

As finanças da Isis num painel responsivo e instalável. A demonstração usa valores fictícios. O mês começa pelas entradas: enquanto não houver nenhuma, o painel mostra que está aguardando as entradas. O saldo projetado soma as entradas recebidas e previstas, subtrai as despesas do mês e o que foi guardado nas caixinhas (e soma o que foi resgatado delas).

## Publicação

Em Settings → Pages, selecione Deploy from a branch, a branch padrão e a pasta /(root). As alterações na branch publicada atualizam o site. Só o código da interface deve ser enviado a este repositório público.

## Dados compartilhados entre o app e o chat

Crie um repositório **privado** para os lançamentos da Isis (pode ficar vazio: na primeira conexão o app cria `data/financas.json` sozinho). O arquivo tem este formato:

```json
{
  "version": 1,
  "entries": [],
  "boxes": []
}
```

Cada lançamento tem `id` único, `type` igual a `income` (entrada), `expense` (despesa) ou `investment` (movimento de caixinha), `description`, `amount` em centavos inteiros positivos, `date` em AAAA-MM-DD e `done` booleano (pago ou recebido; sempre `true` em movimentos de caixinha). Para despesas recorrentes e auxílio/diárias previstos, registre uma ocorrência com novo ID em cada mês (o app faz isso com "Repetir todo mês até"). A demonstração local não é migrada ao conectar.

Lançamentos parcelados têm também `installment` (número da parcela, começando em 1), `installments` (total de parcelas) e `group` (o mesmo ID em todas as parcelas da compra ou do recebimento). Cada parcela é um lançamento normal, um por mês, com o próprio `id`, `amount` e `done`.

Cada caixinha em `boxes` tem `id` único, `name`, `color` (hex), `initial` (quanto já tinha guardado, em centavos) e `goal` (meta em centavos, `0` sem meta). Um movimento de caixinha (`type: "investment"`) tem também `boxId` (o `id` da caixinha) e `direction`: `in` para guardar, `out` para resgatar. O saldo de uma caixinha é `initial` mais os movimentos `in` menos os `out` até o mês.

Aportes antigos sem `boxId` continuam valendo: `destination: "reserve"` conta na caixinha `reserva` e `destination: "investment"` na caixinha `investimentos`. Elas aparecem sozinhas no app e só são gravadas em `boxes` quando editadas ou usadas.

1. Dê à conta GitHub da Isis permissão de escrita no repositório privado e conecte essa conta ao GitHub no ChatGPT ou Codex.
2. No painel, escolha **Conectar GitHub**. Informe o repositório privado e um token fine-grained restrito a ele com Contents: Read and write. Cole o token somente no painel. A conexão fica guardada naquele aparelho e o app já abre conectado nas próximas vezes.

   Para conectar outros aparelhos sem digitar o token: toque no indicador de sincronização (canto superior direito) e use **Copiar link de acesso**. Abra esse link uma vez em cada aparelho. O token vai na parte do link depois do `#`, que não é enviada ao servidor do site e é apagada da barra de endereço ao abrir. Mesmo assim, quem tiver o link pode ver e alterar os lançamentos: compartilhe só com quem pode. Para cortar o acesso de todos os links, revogue o token no GitHub e gere outro. Nunca coloque o token no código deste repositório público: o GitHub detecta e revoga tokens publicados.
3. No chat, peça para ler e editar `data/financas.json` na branch padrão do repositório privado. Peça que use o SHA atual ao gravar e preserve os IDs existentes. Se o ambiente escrever em branch separada, faça merge para a branch padrão para o app receber as mudanças.
4. O app grava mudanças como commits. Ele consulta o GitHub ao voltar à tela ou ao clicar em **Sincronizar**, e mescla alterações simultâneas por ID. O navegador guarda uma cópia local para preservar alterações pendentes durante interrupções de conexão.

No iPhone, abra o site no Safari e use Compartilhar → Adicionar à Tela de Início. No Chrome, use a opção de instalar no menu.
