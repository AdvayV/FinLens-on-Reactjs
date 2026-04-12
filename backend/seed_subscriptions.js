require('dotenv').config();
const mongoose = require('mongoose');
const Transaction = require('./models/Transaction');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/finlensDB';

const PROVIDERS = [
  { name: 'Netflix', amount: 199, category: 'Entertainment' },
  { name: 'Amazon Prime Video', amount: 299, category: 'Entertainment' },
  { name: 'JioTV Premium', amount: 99, category: 'Entertainment' },
  { name: 'Airtel Xstream', amount: 149, category: 'Entertainment' },
  { name: 'Disney+ Hotstar', amount: 299, category: 'Entertainment' },
  { name: 'Spotify Premium', amount: 119, category: 'Entertainment' },
  { name: 'YouTube Premium', amount: 129, category: 'Entertainment' },
  { name: 'SonyLIV Premium', amount: 99, category: 'Entertainment' },
];

// Generate recurring subscriptions across 8 months
function generateSubscriptions() {
  const transactions = [];
  const startDate = new Date('2024-06-01');
  
  // Distribute 50 transactions across providers
  const totalTransactions = 50;
  let transactionCount = 0;
  
  // Each provider gets subscriptions over multiple months
  PROVIDERS.forEach((provider, idx) => {
    const monthsToGenerate = Math.ceil(totalTransactions / PROVIDERS.length);
    
    for (let month = 0; month < 8 && transactionCount < totalTransactions; month++) {
      const date = new Date(startDate);
      date.setMonth(date.getMonth() + month);
      
      // Add some variation to day of month (±2 days)
      const dayVariation = Math.floor(Math.random() * 5) - 2;
      const baseDay = 5 + (idx * 3); // Stagger different providers
      date.setDate(baseDay + dayVariation);
      
      const dd = String(date.getDate()).padStart(2, '0');
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const yyyy = date.getFullYear();
      
      // Small amount variation (±10%)
      const amountVariation = 1 + (Math.random() * 0.2 - 0.1);
      const amount = Math.round(provider.amount * amountVariation);
      
      transactions.push({
        desc: `Recurring Subscription: ${provider.name}`,
        amount: amount,
        date: `${dd}-${mm}-${yyyy}`,
        cat: provider.category,
        type: 'expense',
      });
      
      transactionCount++;
      
      if (transactionCount >= totalTransactions) break;
    }
  });
  
  return transactions.slice(0, totalTransactions);
}

async function seedSubscriptions() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');
    
    // Delete existing recurring subscriptions to make idempotent
    const deleteResult = await Transaction.deleteMany({ 
      desc: { $regex: /^Recurring Subscription:/ } 
    });
    console.log(`🗑️  Deleted ${deleteResult.deletedCount} old subscription transactions`);
    
    // Generate and insert new subscriptions
    const subscriptions = generateSubscriptions();
    await Transaction.insertMany(subscriptions);
    
    console.log(`✅ Inserted ${subscriptions.length} subscription transactions`);
    console.log('\n📊 Subscription Summary:');
    
    // Show breakdown by provider
    const providerCounts = {};
    subscriptions.forEach(sub => {
      const provider = sub.desc.replace('Recurring Subscription: ', '');
      providerCounts[provider] = (providerCounts[provider] || 0) + 1;
    });
    
    Object.entries(providerCounts).forEach(([provider, count]) => {
      console.log(`   ${provider}: ${count} payments`);
    });
    
    await mongoose.disconnect();
    console.log('\n✅ Database seeding complete!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding subscriptions:', error);
    process.exit(1);
  }
}

seedSubscriptions();
