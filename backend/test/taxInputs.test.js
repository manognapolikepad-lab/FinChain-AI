const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeTaxInputs } = require('../utils/taxInputs');

test('normalizes supported income and deduction field names', () => {
  assert.deepEqual(normalizeTaxInputs({
    annualIncome: '850000',
    deductions80C: '120000',
    deductions80D: 15000,
    hra: 50000,
  }), {
    income: 850000,
    deduction80C: 120000,
    deduction80D: 15000,
    hra: 50000,
  });
});

test('defaults omitted optional deductions to zero', () => {
  assert.deepEqual(normalizeTaxInputs({ grossIncome: 500000 }), {
    income: 500000,
    deduction80C: 0,
    deduction80D: 0,
    hra: 0,
  });
});

test('rejects missing, blank, non-finite, and negative amounts', () => {
  for (const body of [{}, { annualIncome: '' }, { annualIncome: 'Infinity' }, { annualIncome: -1 }, { annualIncome: 100, hra: -5 }]) {
    assert.throws(() => normalizeTaxInputs(body), /must be|greater than 0/);
  }
});

test('rejects zero gross income', () => {
  assert.throws(() => normalizeTaxInputs({ annualIncome: 0 }), /greater than 0/);
});
