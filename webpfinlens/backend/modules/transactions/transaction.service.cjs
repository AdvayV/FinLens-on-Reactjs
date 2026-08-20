const Transaction = require('../../models/Transaction.cjs');
const { AppError } = require('../../lib/app-error.cjs');
const { transactionSchema } = require('./transaction.schema.cjs');

function splitCsvRow(row) {
  const values = [];
  let value = '';
  let quoted = false;
  for (let index = 0; index < row.length; index += 1) {
    const character = row[index];
    if (character === '"' && quoted && row[index + 1] === '"') {
      value += '"';
      index += 1;
    } else if (character === '"') quoted = !quoted;
    else if (character === ',' && !quoted) {
      values.push(value.trim());
      value = '';
    } else value += character;
  }
  values.push(value.trim());
  return values;
}

function parseCsv(csvContent) {
  const rows = csvContent.split(/\r?\n/).filter((row) => row.trim());
  if (rows.length < 2) throw new AppError(400, 'CSV must include a header and at least one row', 'INVALID_CSV');
  return rows.slice(1).map((row, index) => {
    const [date, desc, cat, rawType, amount] = splitCsvRow(row);
    const parsed = transactionSchema.safeParse({
      date,
      desc,
      cat,
      type: rawType?.toLowerCase(),
      amount,
    });
    if (!parsed.success) {
      throw new AppError(400, `Invalid CSV data on row ${index + 2}`, 'INVALID_CSV', parsed.error.issues);
    }
    return parsed.data;
  });
}

async function list(userId) {
  return Transaction.find({ userId }).sort({ date: -1 }).lean();
}

async function create(userId, input) {
  return Transaction.create({ ...input, userId });
}

async function importCsv(userId, csvContent) {
  const rows = parseCsv(csvContent).map((row) => ({ ...row, userId }));
  await Transaction.insertMany(rows);
  return rows.length;
}

async function remove(userId, id) {
  const result = await Transaction.deleteOne({ _id: id, userId });
  if (!result.deletedCount) throw new AppError(404, 'Transaction not found', 'NOT_FOUND');
}

module.exports = { list, create, importCsv, remove, parseCsv };
