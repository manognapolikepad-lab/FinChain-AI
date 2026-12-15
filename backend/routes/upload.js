const path = require('path');
const express = require('express');
const multer = require('multer');
const fs = require('fs');
const auth = require('../middleware/auth');
const { parseTransactionsCsv } = require('../utils/transactionsCsv');

const router = express.Router();

const uploadDir = path.join(__dirname, '../uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.csv' && ext !== '.pdf') {
      const error = new Error('Only .csv and .pdf bank statements are supported.');
      error.status = 400;
      return cb(error);
    }
    return cb(null, true);
  },
});

// CSV upload is fully supported. PDF statements require the optional OCR
// toolchain (see utils/ocr.js and README) -- we return 501 rather than
// inserting placeholder transactions so users never get fake financial data.
router.post('/', auth, upload.single('statement'), async (req, res) => {
  if (!req.file) return res.status(400).json({ msg: 'No statement file was uploaded.' });

  const filePath = req.file.path;
  const ext = path.extname(req.file.originalname).toLowerCase();

  try {
    if (ext === '.pdf') {
      return res.status(501).json({
        msg: 'PDF statement OCR is not enabled on this server. Export your statement as CSV, or enable the optional OCR dependencies documented in the README.',
      });
    }

    const content = fs.readFileSync(filePath, 'utf8');
    let imported;
    try {
      imported = parseTransactionsCsv(content);
    } catch (err) {
      return res.status(400).json({ msg: err.message });
    }
    const { transactions, skippedRows } = imported;

    const rows = transactions.map((transaction) => ({ ...transaction, user_id: req.user.id }));
    for (let offset = 0; offset < rows.length; offset += 500) {
      const { error } = await req.supabase.from('transactions').insert(rows.slice(offset, offset + 500));
      if (error) throw error;
    }

    return res.json({ msg: 'Statement processed', count: transactions.length, skippedRows, transactions });
  } catch (err) {
    console.error('Statement import failed:', err);
    return res.status(500).json({ msg: 'Could not save imported transactions.' });
  } finally {
    try {
      await fs.promises.unlink(filePath);
    } catch (error) {
      if (error.code !== 'ENOENT') console.error('Uploaded statement cleanup failed:', error);
    }
  }
});

module.exports = router;
