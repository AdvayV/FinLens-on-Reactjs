const express = require('express');
const Loan = require('../models/Loan.cjs');
const auth = require('../middleware/auth.cjs');

const router = express.Router();

function readScope(userId) {
  if (!userId) return {};
  return {
    $or: [{ userId }, { userId: { $exists: false } }, { userId: null }],
  };
}

router.get('/loans', auth, async (req, res) => {
  try {
    const userId = req.user?.userId;
    const query = readScope(userId);
    const loans = await Loan.find(query).sort({ date: -1 });
    return res.json(loans);
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
});

router.post('/loans', auth, async (req, res) => {
  try {
    const { amount, rate, tenure, emi, foir, maxEligible, verdict } = req.body;
    const newLoan = new Loan({
      userId: req.user?.userId,
      amount,
      rate,
      tenure,
      emi,
      foir,
      maxEligible,
      verdict,
    });
    await newLoan.save();
    return res.status(201).json(newLoan);
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
