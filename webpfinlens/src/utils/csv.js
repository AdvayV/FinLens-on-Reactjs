export function parseCsv(csvText) {
  const rows = csvText
    .split('\n')
    .map((r) => r.trim())
    .filter(Boolean);
  if (rows.length < 2) return [];
  rows.shift();
  return rows
    .map((row) => {
      const cols = row
        .match(/(\s*"[^"]+"\s*|\s*[^,]+|,)(?=,|$)/g)
        ?.map((c) => c.replace(/^"|"$/g, '').replace(/^,$/, '').trim());
      if (!cols || cols.length < 5) return null;
      const [date, desc, cat, type, amount] = cols;
      const parsedAmount = parseFloat(amount);
      if (Number.isNaN(parsedAmount)) return null;
      return {
        date,
        desc: desc || 'Unknown',
        cat: cat || 'Other',
        type: type.toLowerCase() === 'income' ? 'income' : 'expense',
        amount: parsedAmount,
      };
    })
    .filter(Boolean);
}
