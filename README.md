# Diário de uma Apotecária

As finanças da Isis num painel responsivo e instalável. A demonstração usa valores fictícios. O mês começa pelas entradas: enquanto não houver nenhuma, o painel mostra que está aguardando as entradas. O saldo projetado soma as entradas recebidas e previstas, subtrai as despesas do mês e o que foi guardado nas caixinhas (e soma o que foi resgatado delas).

## Publicação

Em Settings → Pages, selecione Deploy from a branch, a branch padrão e a pasta /(root). As alterações na branch publicada atualizam o site. Só o código da interface deve ser enviado a este repositório público.

## Onde ficam os dados: Google Sheets

Os lançamentos ficam numa planilha do Google. O app não pede token nem senha: ele fala com um
script da planilha (`planilha.gs`), implantado como **App da Web** com acesso **Qualquer pessoa**.
O endereço desse App da Web fica fixo em `SHEET_URL`, no `index.html`.

1. Na planilha: **Extensões → Apps Script**, apague o que houver e cole o conteúdo de `planilha.gs`. Salve.
2. **Implantar → Nova implantação → tipo App da Web**. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**. Autorize.
3. Copie o endereço que termina em `/exec` e coloque em `SHEET_URL`.

As abas **Lançamentos** e **Caixinhas** são criadas sozinhas e podem ser editadas à mão (valor em reais,
data AAAA-MM-DD, pago marcado). Quem tiver o endereço do site consegue ver e alterar os dados.
Ao mudar o `planilha.gs`, faça **Implantar → Gerenciar implantações → editar → Nova versão** (o endereço continua o mesmo).

No iPhone, abra o site no Safari e use Compartilhar → Adicionar à Tela de Início. No Chrome, use a opção de instalar no menu.
