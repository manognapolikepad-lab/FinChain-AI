const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const PDFDocument = require('pdfkit');
const auth = require('../middleware/auth');
const User = require('../models/user');
const { calcOldRegime, calcNewRegime } = require('../utils/taxCalc');

const router = express.Router();
const reportsDir = path.join(__dirname, '../reports');
const csvCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;

function buildReportPdf(user) {
  return new Promise((resolve, reject) => {
    const income = Number(user.annualIncome) || 0;
    const deductions = Number(user.investments80C) || 0;
    const oldRegimeTax = calcOldRegime(income, deductions, 0, 0);
    const newRegimeTax = calcNewRegime(income);
    const profile = user.profile || {};

    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(20).text('FinChain AI - Financial Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(9).fillColor('#555').text(`Generated: ${new Date().toISOString()}`);
    doc.moveDown();

    doc.fillColor('#000').fontSize(12).text('Taxpayer');
    doc.fontSize(10).text(`Name: ${user.name || '-'}`);
    doc.text(`Email: ${user.email || '-'}`);
    doc.text(`PAN: ${profile.pan || user.itrProfile?.pan || '-'}`);
    doc.moveDown();

    doc.fontSize(12).text('Tax summary (demo calculation)');
    doc.fontSize(10).text(`Gross total income: INR ${income.toLocaleString('en-IN')}`);
    doc.text(`Deductions claimed: INR ${deductions.toLocaleString('en-IN')}`);
    doc.text(`Old regime tax: INR ${oldRegimeTax.toLocaleString('en-IN')}`);
    doc.text(`New regime tax: INR ${newRegimeTax.toLocaleString('en-IN')}`);
    doc.text(`Recommended regime: ${oldRegimeTax <= newRegimeTax ? 'Old' : 'New'}`);
    doc.moveDown();

    doc.fontSize(12).text(`Transactions (${(user.transactions || []).length})`);
    doc.fontSize(9);
    for (const t of (user.transactions || []).slice(-50)) {
      doc.text(`${t.date || '-'}  ${t.description || '-'}  ${t.type || ''}  INR ${Number(t.amount || 0).toLocaleString('en-IN')}`);
    }

    doc.moveDown();
    doc.fontSize(8).fillColor('#777').text(
      'This report is generated for planning/demo purposes only and is not a filed tax return. ' +
        'Verify every figure on the official income tax portal before filing.'
    );

    doc.end();
  });
}

// Generate a real PDF report and a SHA-256 fingerprint of its bytes.
// The fingerprint is stored locally only -- FinChain has no on-chain notary yet.
router.get('/generate', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ msg: 'User not found.' });

    const pdf = await buildReportPdf(user);
    const hash = crypto.createHash('sha256').update(pdf).digest('hex');

    fs.mkdirSync(reportsDir, { recursive: true });
    const fileName = `report_${user._id}_${Date.now()}.pdf`;
    fs.writeFileSync(path.join(reportsDir, fileName), pdf);

    return res.json({
      fileName,
      filePath: `/report/download/${encodeURIComponent(fileName)}`,
      hash,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(500).json({ msg: err.message });
  }
});

router.get('/download/:fileName', auth, async (req, res) => {
  try {
    const fileName = path.basename(req.params.fileName);
    const user = await User.findById(req.user.id).select('_id');
    if (!user) return res.status(404).json({ msg: 'User not found.' });

    if (!fileName.startsWith(`report_${user._id}_`) || !fileName.endsWith('.pdf')) {
      return res.status(404).json({ msg: 'Report not found.' });
    }

    const fullPath = path.join(reportsDir, fileName);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ msg: 'Report not found.' });

    return res.download(fullPath, fileName);
  } catch (err) {
    return res.status(500).json({ msg: err.message });
  }
});

router.get('/csv/:reportId', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const income = Number(user.annualIncome || 0);
    const deductions = Number(user.investments80C || 0);
    const summary = [
      ['Gross Total Income', income],
      ['Total Deductions (80C, 80D, etc.)', deductions],
      ['Taxable Income', Math.max(0, income - deductions)],
    ];
    const lines = [
      'ITR Draft Summary',
      'Field,Amount',
      ...summary.map(([field, amount]) => `${csvCell(field)},${csvCell(amount)}`),
      '',
      'Transactions',
      'Date,Description,Category,Amount',
    ];
    for (const transaction of user.transactions || []) {
      lines.push(
        [transaction.date, transaction.description, transaction.category, transaction.amount]
          .map(csvCell)
          .join(',')
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="ITR_Draft_${req.params.reportId}.csv"`);
    return res.send(lines.join('\n'));
  } catch {
    return res.status(500).json({ error: 'Failed to generate CSV.' });
  }
});

module.exports = router;
