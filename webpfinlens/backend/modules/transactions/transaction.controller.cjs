const service = require('./transaction.service.cjs');

async function list(req, res) {
  res.json(await service.list(req.user.userId));
}
async function create(req, res) {
  res.status(201).json(await service.create(req.user.userId, req.body));
}
async function upload(req, res) {
  const count = await service.importCsv(req.user.userId, req.body.csvContent);
  res.json({ message: `Successfully imported ${count} transactions!`, count });
}
async function remove(req, res) {
  await service.remove(req.user.userId, req.params.id);
  res.status(204).end();
}

module.exports = { list, create, upload, remove };
