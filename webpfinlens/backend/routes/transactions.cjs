const express = require('express');
const Transaction = require('../models/Transaction.cjs');
const auth = require('../middleware/auth.cjs');

const router = express.Router();

function readScope(userId) {
  if (!userId) return {};
  return {
    $or: [{ userId }, { userId: { $exists: false } }, { userId: null }],
  };
}

router.get('/transactions', auth, async (req, res) => {
  try {
    const userId = req.user?.userId;
    const query = readScope(userId);
    const transactions = await Transaction.find(query).sort({ date: -1 });
    return res.json(transactions);
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
});

router.post('/transactions', auth, async (req, res) => {
  try {
    const { date, desc, cat, type, amount } = req.body;
    const newTx = new Transaction({
      userId: req.user?.userId,
      date,
      desc,
      cat,
      type,
      amount,
    });
    await newTx.save();
    return res.status(201).json(newTx);
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
});

router.post('/transactions/upload', auth, async (req, res) => {
  try {
    const { csvContent } = req.body;
    if (!csvContent) {
      return res.status(400).json({ message: 'No CSV data provided' });
    }
    const rows = csvContent
      .split('\n')
      .map((row) => row.trim())
      .filter((row) => row.length > 0);
    rows.shift();
    const transactionsToInsert = [];
    for (const row of rows) {
      const cols =
        row
          .match(/(\s*"[^"]+"\s*|\s*[^,]+|,)(?=,|$)/g)
          ?.map((c) => c.replace(/^"|"$/g, '').replace(/^,$/, '').trim()) || [];
      for (let i = 0; i < cols.length; i += 1) {
        if (cols[i] === ',') cols[i] = '';
      }
      if (cols.length < 5) continue;
      const [dateStr, desc, cat, type, amountStr] = cols;
      const parsedAmount = parseFloat(amountStr);
      if (Number.isNaN(parsedAmount)) continue;
      transactionsToInsert.push({
        userId: req.user?.userId,
        date: new Date(dateStr) || new Date(),
        desc: desc || 'Unknown',
        cat: cat || 'Other',
        type: type.toLowerCase() === 'income' ? 'income' : 'expense',
        amount: parsedAmount,
      });
    }
    if (transactionsToInsert.length > 0) {
      await Transaction.insertMany(transactionsToInsert);
    }
    return res
      .status(200)
      .json({ message: `Successfully imported ${transactionsToInsert.length} transactions!` });
  } catch (error) {
    return res.status(500).json({ message: 'Error processing CSV', error: error.message });
  }
});

router.delete('/transactions/:id', auth, async (req, res) => {
  try {
    const userId = req.user?.userId;
    const delQuery = userId
      ? { _id: req.params.id, $or: [{ userId }, { userId: { $exists: false } }, { userId: null }] }
      : { _id: req.params.id };
    await Transaction.deleteOne(delQuery);
    return res.json({ message: 'Transaction removed' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
