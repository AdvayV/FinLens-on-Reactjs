const Loan = require('../../models/Loan.cjs');

async function list(userId) {
  return Loan.find({ userId }).sort({ date: -1 }).lean();
}
async function create(userId, input) {
  return Loan.create({ ...input, userId });
}

module.exports = { list, create };
