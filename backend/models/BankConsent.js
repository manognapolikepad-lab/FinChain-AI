const mongoose = require('mongoose');

const bankConsentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    consentId: { type: String, required: true, unique: true, index: true },
    bankCode: { type: String, required: true },
    bankName: { type: String, required: true },
    status: { type: String, enum: ['PENDING', 'CONSENT_APPROVED', 'LINKED'], default: 'PENDING' },
    accountNumber: String,
    maskedAccount: String,
    balance: Number,
    linkedAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('BankConsent', bankConsentSchema);
