/* Diário de uma Apotecária — script da planilha (Google Apps Script)
   Cole este código em Extensões → Apps Script e implante como "App da Web"
   (Executar como: Eu · Quem pode acessar: Qualquer pessoa).
   O app lê os dados com GET e grava com POST. As abas "Lançamentos" e "Caixinhas"
   são criadas sozinhas e podem ser editadas à mão também. */

const ABA_LANC = 'Lançamentos';
const ABA_CX = 'Caixinhas';
const COL_LANC = ['id', 'tipo', 'descricao', 'valor', 'data', 'pago', 'caixinha', 'movimento', 'parcela', 'de', 'grupo', 'destino'];
const COL_CX = ['id', 'nome', 'cor', 'ja_guardado', 'meta'];
const TIPO = { income: 'entrada', expense: 'despesa', investment: 'caixinha' };
const TIPO_APP = { entrada: 'income', despesa: 'expense', caixinha: 'investment', income: 'income', expense: 'expense', investment: 'investment' };

function doGet() {
  return responder(() => ler());
}

function doPost(e) {
  return responder(() => {
    const dados = JSON.parse(e.postData.contents);
    if (!dados || !Array.isArray(dados.entries)) throw new Error('Dados inválidos.');
    const trava = LockService.getScriptLock();
    trava.waitLock(20000);
    try { gravar(dados); SpreadsheetApp.flush(); return ler(); }
    finally { trava.releaseLock(); }
  });
}

function responder(fn) {
  let saida;
  try { saida = fn(); } catch (err) { saida = { erro: String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(saida)).setMimeType(ContentService.MimeType.JSON);
}

function aba(nome, colunas) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(nome) || ss.insertSheet(nome);
  if (sh.getLastRow() === 0 || sh.getRange(1, 1).getValue() !== colunas[0]) {
    sh.getRange(1, 1, 1, colunas.length).setValues([colunas]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function linhas(sh, n) {
  const ultima = sh.getLastRow();
  if (ultima < 2) return [];
  return sh.getRange(2, 1, ultima - 1, n).getValues().filter(r => String(r[0]).trim() !== '');
}

const vazio = v => v === '' || v === null || v === undefined;
const ehData = v => Object.prototype.toString.call(v) === '[object Date]';
const texto = v => (ehData(v) ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(v).trim());
function centavos(v) {
  if (typeof v === 'number') return Math.round(v * 100);
  const s = String(v).replace(/[R$\s.]/g, '').replace(',', '.');
  return Math.round(Number(s) * 100) || 0;
}
const sim = v => v === true || /^(true|sim|verdadeiro|x|1)$/i.test(String(v).trim());

function ler() {
  const entries = linhas(aba(ABA_LANC, COL_LANC), COL_LANC.length).map(r => {
    const e = {
      id: String(r[0]).trim(),
      type: TIPO_APP[String(r[1]).trim().toLowerCase()] || String(r[1]).trim(),
      description: String(r[2]),
      amount: centavos(r[3]),
      date: texto(r[4]),
      done: sim(r[5]),
    };
    if (!vazio(r[6])) e.boxId = String(r[6]).trim();
    if (!vazio(r[7])) e.direction = /^(resgatar|out)$/i.test(String(r[7]).trim()) ? 'out' : 'in';
    if (!vazio(r[8])) { e.installment = Number(r[8]); e.installments = Number(r[9]); e.group = String(r[10]).trim(); }
    if (!vazio(r[11])) e.destination = String(r[11]).trim();
    return e;
  });
  const boxes = linhas(aba(ABA_CX, COL_CX), COL_CX.length).map(r => ({
    id: String(r[0]).trim(), name: String(r[1]), color: String(r[2] || '#81d8d0').trim(),
    initial: centavos(r[3]), goal: centavos(r[4]),
  }));
  return { version: 1, entries, boxes };
}

function escrever(sh, n, linhasNovas, formatos) {
  const ultima = sh.getLastRow();
  if (ultima > 1) {
    sh.getRange(2, 1, ultima - 1, n).clearContent().clearDataValidations();
  }
  if (!linhasNovas.length) return;
  const area = sh.getRange(2, 1, linhasNovas.length, n);
  formatos(linhasNovas.length);
  area.setValues(linhasNovas);
}

function gravar(d) {
  const lanc = aba(ABA_LANC, COL_LANC);
  escrever(lanc, COL_LANC.length, d.entries.map(e => [
    e.id, TIPO[e.type] || e.type, e.description || '', (e.amount || 0) / 100, e.date || '', !!e.done,
    e.boxId || '', e.direction ? (e.direction === 'out' ? 'resgatar' : 'guardar') : '',
    e.installment || '', e.installments || '', e.group || '', e.destination || '',
  ]), qtd => {
    lanc.getRange(2, 4, qtd, 1).setNumberFormat('#,##0.00');
    lanc.getRange(2, 5, qtd, 1).setNumberFormat('@'); // data como texto AAAA-MM-DD
  });
  const fim = lanc.getLastRow();
  if (fim > 1) lanc.getRange(2, 6, fim - 1, 1).insertCheckboxes();

  const cx = aba(ABA_CX, COL_CX);
  escrever(cx, COL_CX.length, (d.boxes || []).map(b => [b.id, b.name, b.color || '', (b.initial || 0) / 100, (b.goal || 0) / 100]), qtd => {
    cx.getRange(2, 4, qtd, 2).setNumberFormat('#,##0.00');
  });
}
