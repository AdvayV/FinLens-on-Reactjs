const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');

const envCandidates = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(__dirname, '..', '.env'),
  path.resolve(__dirname, '..', '..', 'backend', '.env'),
];

for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    require('dotenv').config({ path: envPath });
    break;
  }
}

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'dev_jwt_secret_change_me';
  console.warn('JWT_SECRET missing. Using development fallback secret.');
}
const connectDB = require('./config/db.cjs');
const authRoutes = require('./routes/auth.cjs');
const txRoutes = require('./routes/transactions.cjs');
const loanRoutes = require('./routes/loans.cjs');
const advisorRoutes = require('./routes/advisor.cjs');

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

app.use('/api', authRoutes);
app.use('/api', txRoutes);
app.use('/api', loanRoutes);
app.use('/api', advisorRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    dbConfigured: Boolean(process.env.MONGODB_URI),
    jwtConfigured: Boolean(process.env.JWT_SECRET),
  });
});

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running on port: ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('DB connection error:', error.message);
    process.exit(1);
  });
