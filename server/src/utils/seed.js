const { connectDB, disconnectDB } = require('../config/db');
const env = require('../config/env');
const User = require('../models/User');
const { Category, DEFAULT_CATEGORIES } = require('../models/Category');
const { Expense } = require('../models/Expense');
const Budget = require('../models/Budget');

function getMonthString(year, monthIndex) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

function makeUTCDate(year, monthIndex, day) {
  return new Date(Date.UTC(year, monthIndex, day, 12, 0, 0));
}

async function seed() {
  await connectDB(env.mongodbUri);

  const demoEmail = 'demo@spendwise.app';
  let user = await User.findOne({ email: demoEmail });
  if (user) {
    await Promise.all([
      Expense.deleteMany({ user: user._id }),
      Budget.deleteMany({ user: user._id }),
      Category.deleteMany({ user: user._id }),
    ]);
    await user.deleteOne();
  }

  user = await User.create({
    name: 'Demo User',
    email: demoEmail,
    password: 'Password123!',
  });

  const categories = await Category.insertMany(
    DEFAULT_CATEGORIES.map((name) => ({
      name,
      user: user._id,
      isDefault: true,
    }))
  );
  const catMap = Object.fromEntries(categories.map((c) => [c.name, c._id]));

  const now = new Date();
  const baseYear = now.getUTCFullYear();
  const baseMonth = now.getUTCMonth();

  const templates = [
    { cat: 'Rent', desc: 'Monthly apartment rent', amount: 1200, method: 'upi', day: 1 },
    { cat: 'Food', desc: 'Whole Foods groceries', amount: 94.5, method: 'card', day: 2 },
    { cat: 'Transport', desc: 'Monthly metro pass', amount: 65, method: 'upi', day: 3 },
    {
      cat: 'Entertainment',
      desc: 'Streaming subscriptions',
      amount: 32.99,
      method: 'card',
      day: 4,
    },
    { cat: 'Food', desc: 'Coffee & pastry', amount: 11.25, method: 'cash', day: 6 },
    { cat: 'Health', desc: 'Pharmacy vitamins', amount: 28.4, method: 'card', day: 8 },
    { cat: 'Food', desc: 'Team lunch', amount: 48.0, method: 'upi', day: 10 },
    { cat: 'Transport', desc: 'Uber airport ride', amount: 42.75, method: 'card', day: 12 },
    { cat: 'Other', desc: 'Desk lamp & cables', amount: 39.99, method: 'card', day: 14 },
    { cat: 'Food', desc: 'Weekend farmer market', amount: 56.8, method: 'cash', day: 16 },
    { cat: 'Entertainment', desc: 'Cinema tickets & snacks', amount: 44.5, method: 'upi', day: 18 },
    { cat: 'Health', desc: 'Dental checkup copay', amount: 75.0, method: 'card', day: 20 },
    { cat: 'Food', desc: 'Takeout Thai dinner', amount: 36.2, method: 'upi', day: 22 },
    { cat: 'Transport', desc: 'Fuel refill', amount: 52.0, method: 'card', day: 25 },
  ];

  const expenseDocs = [];
  for (let offset = 0; offset < 3; offset += 1) {
    const target = new Date(Date.UTC(baseYear, baseMonth - offset, 1));
    const y = target.getUTCFullYear();
    const m = target.getUTCMonth();

    templates.forEach((tpl, idx) => {
      // Keep ~42 realistic expenses across 3 months
      const jitter = offset === 0 ? 0 : ((idx + offset) % 5) * 3.5;
      expenseDocs.push({
        user: user._id,
        category: catMap[tpl.cat],
        description: tpl.desc,
        amount: Math.round((tpl.amount + jitter) * 100) / 100,
        date: makeUTCDate(y, m, tpl.day),
        paymentMethod: tpl.method,
      });
    });
  }

  await Expense.insertMany(expenseDocs);

  const currentMonth = getMonthString(baseYear, baseMonth);
  await Budget.insertMany([
    { user: user._id, category: catMap.Food, month: currentMonth, limit: 250 }, // ~235.5 -> >90% warning
    { user: user._id, category: catMap.Transport, month: currentMonth, limit: 140 }, // ~159.75 -> >100% over budget
    { user: user._id, category: catMap.Entertainment, month: currentMonth, limit: 120 }, // ~77.49 -> on track
    { user: user._id, category: catMap.Health, month: currentMonth, limit: 200 }, // ~103.40 -> on track
    { user: user._id, category: catMap.Rent, month: currentMonth, limit: 1200 }, // 100% exact
  ]);

  console.log(
    `Seeded demo user (${demoEmail} / Password123!), ${categories.length} categories, ${expenseDocs.length} expenses across 3 months, and 5 budgets for ${currentMonth}.`
  );
  await disconnectDB();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
