# Finanças da Isis

Painel responsivo e instalável. A demonstração usa valores fictícios de dezembro de 2026 a dezembro de 2027. O saldo projetado soma entradas recebidas e previstas e subtrai as despesas do mês.

## Publicação

Em Settings → Pages, selecione Deploy from a branch, a branch padrão e a pasta /(root). As alterações na branch publicada atualizam o site. Só o código da interface deve ser enviado a este repositório público.

## Dados compartilhados entre o app e o chat

Crie um repositório **privado** para os lançamentos da Isis. Na branch padrão dele, crie `data/financas.json` com:

```json
{
  "version": 1,
  "entries": []
}
```

Cada lançamento tem `id` único, `type` igual a `expense` ou `income`, `description`, `amount` em centavos inteiros positivos, `date` em AAAA-MM-DD e `done` booleano (pago ou recebido). Para despesas recorrentes e auxílio/diárias previstos, registre uma ocorrência com novo ID em cada mês. A demonstração local não é migrada ao conectar.

1. Dê à conta GitHub da Isis permissão de escrita no repositório privado e conecte essa conta ao GitHub no ChatGPT ou Codex.
2. No painel, escolha **Conectar GitHub**. Informe o repositório privado e um token fine-grained restrito a ele com Contents: Read and write. Cole o token somente no painel. Ele fica disponível durante a sessão do navegador.
3. No chat, peça para ler e editar `data/financas.json` na branch padrão do repositório privado. Peça que use o SHA atual ao gravar e preserve os IDs existentes. Se o ambiente escrever em branch separada, faça merge para a branch padrão para o app receber as mudanças.
4. O app grava mudanças como commits. Ele consulta o GitHub ao voltar à tela ou ao clicar em **Sincronizar**, e mescla alterações simultâneas por ID. O navegador guarda uma cópia local para preservar alterações pendentes durante interrupções de conexão.

No iPhone, abra o site no Safari e use Compartilhar → Adicionar à Tela de Início. No Chrome, use a opção de instalar no menu.
