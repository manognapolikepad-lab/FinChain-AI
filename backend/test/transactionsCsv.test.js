const test = require('node:test');
const assert = require('node:assert/strict');
const { parseTransactionsCsv } = require('../utils/transactionsCsv');

test('parses normalized headers, quoted descriptions, and grouped amounts', () => {
  const result = parseTransactionsCsv(
    '\uFEFFDate, Description ,Amount,Category\r\n2026-04-01,"Cafe, Main Street","-1,250.50",Food'
  );

  assert.deepEqual(result, {
    transactions: [{
      date: '2026-04-01',
      description: 'Cafe, Main Street',
      amount: -1250.5,
      type: 'debit',
      category: 'Food',
    }],
    skippedRows: 0,
  });
});

test('skips invalid rows and reports their count', () => {
  const result = parseTransactionsCsv(
    'date,description,amount\n2026-04-01,Salary,50000\n2026-04-02,Unknown,12oops\n,Missing date,10'
  );

  assert.equal(result.transactions.length, 1);
  assert.equal(result.transactions[0].type, 'credit');
  assert.equal(result.skippedRows, 2);
});

test('rejects missing required columns and statements with no valid rows', () => {
  assert.throws(() => parseTransactionsCsv('date,description,value\n2026-04-01,Salary,10'), /must include date, description, and amount/);
  assert.throws(() => parseTransactionsCsv('date,description,amount\n2026-04-01,Unknown,12oops'), /No valid transactions/);
});

test('rejects malformed CSV quoting', () => {
  assert.throws(() => parseTransactionsCsv('date,description,amount\n2026-04-01,"broken,10'), /CSV is malformed/);
});
