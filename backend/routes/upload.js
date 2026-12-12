const path = require('path');
const express = require('express');
const multer = require('multer');
const fs = require('fs');
const { parse } = require('csv-parse/sync');
const auth = require('../middleware/auth');
const User = require('../models/user');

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
    let records;
    try {
      records = parse(content, { columns: true, skip_empty_lines: true, trim: true });
    } catch {
      return res.status(400).json({ msg: 'The uploaded CSV could not be parsed. Expected columns: date, description, amount, category.' });
    }

    const transactions = records
      .map((r) => {
        const amount = Number.parseFloat(String(r.amount).replace(/,/g, ''));
        if (!r.date || !r.description || !Number.isFinite(amount)) return null;
        return {
          date: String(r.date),
          description: String(r.description),
          amount,
          type: amount >= 0 ? 'credit' : 'debit',
          category: r.category ? String(r.category) : 'uncategorized',
        };
      })
      .filter(Boolean);

    if (transactions.length === 0) {
      return res.status(400).json({ msg: 'No valid transactions were found in the CSV.' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found.' });

    user.transactions.push(...transactions);
    await user.save();

    return res.json({ msg: 'Statement processed', count: transactions.length, transactions });
  } catch (err) {
    return res.status(500).json({ msg: err.message });
  } finally {
    // Always remove the temporary upload, including on validation errors.
    fs.promises.unlink(filePath).catch(() => {});
  }
});

module.exports = router;
