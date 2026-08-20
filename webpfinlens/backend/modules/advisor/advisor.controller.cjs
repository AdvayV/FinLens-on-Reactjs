const { generateAdvice } = require('./advisor.service.cjs');

async function advise(req, res) {
  res.json({ response: await generateAdvice(req.body) });
}

module.exports = { advise };
