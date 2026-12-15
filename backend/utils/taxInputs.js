class TaxInputError extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

function amount(value, field, required = false) {
  if (value === undefined && !required) return 0;
  if (typeof value !== 'number' && typeof value !== 'string') {
    throw new TaxInputError(`${field} must be a non-negative number.`);
  }

  const text = typeof value === 'string' ? value.trim() : value;
  if (text === '') throw new TaxInputError(`${field} must be a non-negative number.`);

  const parsed = Number(text);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new TaxInputError(`${field} must be a non-negative number.`);
  }
  return parsed;
}

function normalizeTaxInputs(body = {}) {
  const incomeInput = body.grossIncome ?? body.annualIncome;
  const income = amount(incomeInput, 'Gross income', true);
  if (income === 0) throw new TaxInputError('Gross income must be greater than 0.');

  return {
    income,
    deduction80C: amount(body.deduction80C ?? body.deductions80C, '80C deduction'),
    deduction80D: amount(body.deduction80D ?? body.deductions80D, '80D deduction'),
    hra: amount(body.hra, 'HRA'),
  };
}

module.exports = { normalizeTaxInputs, TaxInputError };
