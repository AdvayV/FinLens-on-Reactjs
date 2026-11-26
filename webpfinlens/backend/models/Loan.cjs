const mongoose = require('mongoose');

const loanSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  amount: { type: Number, required: true, min: 1 },
  rate: { type: Number, required: true, min: 0, max: 100 },
  tenure: { type: Number, required: true, min: 1, max: 600 },
  emi: { type: Number, required: true, min: 0 },
  foir: { type: Number, required: true, min: 0 },
  maxEligible: { type: Number, required: true, min: 0 },
  verdict: { type: String, required: true, enum: ['Eligible', 'Conditional', 'Rejected'] },
  calculationSource: { type: String, enum: ['server', 'client-reported'] },
  date: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Loan', loanSchema);
