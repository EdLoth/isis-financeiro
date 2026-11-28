/* Diário de uma Apotecária — script da planilha (Google Apps Script)
   Cole este código em Extensões → Apps Script e implante como "App da Web"
   (Executar como: Eu · Quem pode acessar: Qualquer pessoa).
   O app lê os dados com GET e grava com POST. As abas "Lançamentos", "Caixinhas" e "Config"
   são criadas sozinhas. Lançamentos e Caixinhas podem ser editadas à mão; a aba Config guarda,
   em JSON, o resto (categorias, metas e o que vier depois), então o app pode ganhar recursos
   novos sem precisar trocar este script.
   Versão 2. Ao trocar o código: Implantar → Gerenciar implantações → editar (lápis) →
   Versão: Nova versão → Implantar. O endereço continua o mesmo. */

const VERSAO = 2;

const ABA_LANC = 'Lançamentos';
const ABA_CX = 'Caixinhas';
const ABA_CFG = 'Config';
const COL_LANC = ['id', 'tipo', 'descricao', 'valor', 'data', 'pago', 'caixinha', 'movimento', 'parcela', 'de', 'grupo', 'destino', 'categoria', 'outros'];
const COL_CX = ['id', 'nome', 'cor', 'ja_guardado', 'meta', 'outros'];
const COL_CFG = ['chave', 'valor_json'];
const CAMPOS_LANC = ['id', 'type', 'description', 'amount', 'date', 'done', 'boxId', 'direction', 'installment', 'installments', 'group', 'destination', 'category'];
const CAMPOS_CX = ['id', 'name', 'color', 'initial', 'goal'];
const FIXOS = ['version', 'scriptVersion', 'entries', 'boxes'];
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
  if (sh.getLastRow() === 0 || sh.getRange(1, 1, 1, colunas.length).getValues()[0].join('|') !== colunas.join('|')) {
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
/* campos que o app manda e que não têm coluna própria vão juntos, em JSON, na coluna "outros" */
function outros(obj, conhecidos) {
  const o = {};
  Object.keys(obj).forEach(k => { if (conhecidos.indexOf(k) < 0 && obj[k] !== undefined) o[k] = obj[k]; });
  return Object.keys(o).length ? JSON.stringify(o) : '';
}
function juntar(obj, json) {
  if (vazio(json)) return obj;
  try { const o = JSON.parse(json); Object.keys(o).forEach(k => { if (!(k in obj)) obj[k] = o[k]; }); } catch (e) {}
  return obj;
}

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
    if (!vazio(r[12])) e.category = String(r[12]).trim();
    return juntar(e, r[13]);
  });
  const boxes = linhas(aba(ABA_CX, COL_CX), COL_CX.length).map(r => juntar({
    id: String(r[0]).trim(), name: String(r[1]), color: String(r[2] || '#81d8d0').trim(),
    initial: centavos(r[3]), goal: centavos(r[4]),
  }, r[5]));
  const saida = { version: 1, scriptVersion: VERSAO, entries: entries, boxes: boxes };
  linhas(aba(ABA_CFG, COL_CFG), COL_CFG.length).forEach(r => {
    const k = String(r[0]).trim();
    if (FIXOS.indexOf(k) >= 0) return;
    try { saida[k] = JSON.parse(r[1]); } catch (e) {}
  });
  return saida;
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
    e.category || '', outros(e, CAMPOS_LANC),
  ]), qtd => {
    lanc.getRange(2, 4, qtd, 1).setNumberFormat('#,##0.00');
    lanc.getRange(2, 5, qtd, 1).setNumberFormat('@'); // data como texto AAAA-MM-DD
  });
  const fim = lanc.getLastRow();
  if (fim > 1) lanc.getRange(2, 6, fim - 1, 1).insertCheckboxes();

  const cx = aba(ABA_CX, COL_CX);
  escrever(cx, COL_CX.length, (d.boxes || []).map(b => [b.id, b.name, b.color || '', (b.initial || 0) / 100, (b.goal || 0) / 100, outros(b, CAMPOS_CX)]), qtd => {
    cx.getRange(2, 4, qtd, 2).setNumberFormat('#,##0.00');
  });

  const cfg = aba(ABA_CFG, COL_CFG);
  const chaves = Object.keys(d).filter(k => FIXOS.indexOf(k) < 0 && d[k] !== undefined);
  escrever(cfg, COL_CFG.length, chaves.map(k => [k, JSON.stringify(d[k])]), qtd => {
    cfg.getRange(2, 2, qtd, 1).setNumberFormat('@');
  });
}
