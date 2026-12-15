const crypto = require('crypto');
const express = require('express');
const PDFDocument = require('pdfkit');
const auth = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const { calcOldRegime, calcNewRegime } = require('../utils/taxCalc');

const router = express.Router();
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
    for (const transaction of (user.transactions || []).slice(0, 50)) {
      doc.text(
        `${transaction.date || '-'}  ${transaction.description || '-'}  ${transaction.type || ''}  INR ${Number(transaction.amount || 0).toLocaleString('en-IN')}`
      );
    }
    doc.moveDown();
    doc.fontSize(8).fillColor('#777').text(
      'This report is generated for planning/demo purposes only and is not a filed tax return. ' +
      'Verify every figure on the official income tax portal before filing.'
    );
    doc.end();
  });
}

async function loadReportData(req) {
  const [profileResult, transactions] = await Promise.all([
    req.supabase
      .from('profiles')
      .select('name,profile,itr_profile,annual_income,investments_80c')
      .eq('id', req.user.id)
      .single(),
    loadTransactions(req),
  ]);
  if (profileResult.error) throw new Error('Could not load report data.');

  const profile = profileResult.data;
  return {
    name: profile.name || req.user.user_metadata?.name || '',
    email: req.user.email || '',
    profile: profile.profile || {},
    itrProfile: profile.itr_profile || {},
    annualIncome: Number(profile.annual_income) || 0,
    investments80C: Number(profile.investments_80c) || 0,
    transactions,
  };
}

async function loadTransactions(req) {
  const transactions = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await req.supabase
      .from('transactions')
      .select('date,description,amount,type,category,created_at')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + 999);
    if (error) throw new Error('Could not load report transactions.');
    transactions.push(...(data || []));
    if (!data || data.length < 1000) return transactions;
  }
}

router.get('/', auth, asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase
    .from('reports')
    .select('id,file_name,sha256,created_at')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) return res.status(500).json({ msg: 'Could not load saved reports.' });
  return res.json({ reports: data || [] });
}));

router.get('/generate', auth, asyncHandler(async (req, res) => {
  let storagePath;
  try {
    const user = await loadReportData(req);
    const pdf = await buildReportPdf(user);
    const hash = crypto.createHash('sha256').update(pdf).digest('hex');
    const reportId = crypto.randomUUID();
    const fileName = `FinChain_Report_${new Date().toISOString().slice(0, 10)}.pdf`;
    storagePath = `${req.user.id}/${reportId}.pdf`;

    const { error: storageError } = await req.supabase.storage
      .from('financial-reports')
      .upload(storagePath, pdf, { contentType: 'application/pdf', upsert: false });
    if (storageError) throw storageError;

    const { data, error } = await req.supabase
      .from('reports')
      .insert({
        id: reportId,
        user_id: req.user.id,
        file_name: fileName,
        storage_path: storagePath,
        sha256: hash,
      })
      .select('id,file_name,sha256,created_at')
      .single();
    if (error) {
      await req.supabase.storage.from('financial-reports').remove([storagePath]);
      throw error;
    }

    return res.json({
      ...data,
      filePath: `/report/download/${data.id}`,
      generatedAt: data.created_at,
    });
  } catch (error) {
    console.error('Report generation failed:', error.message);
    return res.status(500).json({ msg: 'Could not generate and save the report.' });
  }
}));

router.get('/download/:reportId', auth, asyncHandler(async (req, res) => {
  const { data: report, error } = await req.supabase
    .from('reports')
    .select('file_name,storage_path')
    .eq('id', req.params.reportId)
    .eq('user_id', req.user.id)
    .single();
  if (error || !report) return res.status(404).json({ msg: 'Report not found.' });

  const { data: file, error: storageError } = await req.supabase.storage
    .from('financial-reports')
    .download(report.storage_path);
  if (storageError || !file) return res.status(404).json({ msg: 'Report file not found.' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${report.file_name.replace(/["\\]/g, '')}"`);
  return res.send(Buffer.from(await file.arrayBuffer()));
}));

router.get('/csv/:reportId', auth, asyncHandler(async (req, res) => {
  try {
    const user = await loadReportData(req);
    const income = user.annualIncome;
    const deductions = user.investments80C;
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
      ...user.transactions.map((transaction) => (
        [transaction.date, transaction.description, transaction.category, transaction.amount]
          .map(csvCell)
          .join(',')
      )),
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="ITR_Draft_${req.user.id}.csv"`);
    return res.send(lines.join('\n'));
  } catch (error) {
    console.error('ITR CSV generation failed:', error.message);
    return res.status(500).json({ msg: 'Could not generate the ITR CSV.' });
  }
}));

module.exports = router;
