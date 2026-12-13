const { parse } = require('csv-parse/sync');

const AMOUNT_PATTERN = /^-?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)$/;

function parseTransactionsCsv(content) {
  let headers = [];
  let records;
  try {
    records = parse(content, {
      bom: true,
      columns(columns) {
        headers = columns.map((column) => column.trim().toLowerCase());
        return headers;
      },
      skip_empty_lines: true,
      trim: true,
    });
  } catch {
    throw new Error('The uploaded CSV is malformed. Check its quoting and column layout.');
  }

  if (!['date', 'description', 'amount'].every((header) => headers.includes(header))) {
    throw new Error('CSV must include date, description, and amount columns. Category is optional.');
  }

  let skippedRows = 0;
  const transactions = records
    .map((record) => {
      const amountText = String(record.amount || '').trim();
      const amount = Number(amountText.replace(/,/g, ''));
      const date = String(record.date || '').trim();
      const description = String(record.description || '').trim();
      if (!date || !description || !AMOUNT_PATTERN.test(amountText) || !Number.isFinite(amount)) {
        skippedRows += 1;
        return null;
      }

      return {
        date,
        description,
        amount,
        type: amount >= 0 ? 'credit' : 'debit',
        category: String(record.category || '').trim() || 'uncategorized',
      };
    })
    .filter(Boolean);

  if (transactions.length === 0) {
    throw new Error('No valid transactions were found. Check that each row has a date, description, and numeric amount.');
  }

  return { transactions, skippedRows };
}

module.exports = { parseTransactionsCsv };
