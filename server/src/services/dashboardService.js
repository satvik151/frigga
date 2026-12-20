const mongoose = require('mongoose');
const { Expense } = require('../models/Expense');
const budgetService = require('./budgetService');

async function getDashboardSummary(userId, month) {
  const { start, end } = budgetService.getMonthRangeUTC(month);
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const matchStage = {
    $match: {
      user: userObjectId,
      date: { $gte: start, $lt: end },
    },
  };

  const [aggResult, topExpenses, budgetStatusResult] = await Promise.all([
    Expense.aggregate([
      matchStage,
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                totalSpent: { $sum: '$amount' },
                expenseCount: { $sum: 1 },
              },
            },
          ],
          spendByCategory: [
            {
              $group: {
                _id: '$category',
                total: { $sum: '$amount' },
                count: { $sum: 1 },
              },
            },
            {
              $lookup: {
                from: 'categories',
                localField: '_id',
                foreignField: '_id',
                as: 'categoryDoc',
              },
            },
            {
              $unwind: {
                path: '$categoryDoc',
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $project: {
                _id: 0,
                categoryId: '$_id',
                categoryName: { $ifNull: ['$categoryDoc.name', 'Unknown'] },
                total: { $round: ['$total', 2] },
                count: 1,
              },
            },
            { $sort: { total: -1 } },
          ],
          dailyTrend: [
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: '%Y-%m-%d',
                    date: '$date',
                    timezone: 'UTC',
                  },
                },
                total: { $sum: '$amount' },
              },
            },
            {
              $project: {
                _id: 0,
                date: '$_id',
                total: { $round: ['$total', 2] },
              },
            },
            { $sort: { date: 1 } },
          ],
        },
      },
    ]),
    Expense.find({
      user: userObjectId,
      date: { $gte: start, $lt: end },
    })
      .populate('category', 'name')
      .sort({ amount: -1, date: -1 })
      .limit(5),
    budgetService.getBudgetStatus(userId, month),
  ]);

  const facet = aggResult[0] || { summary: [], spendByCategory: [], dailyTrend: [] };
  const summaryRow = facet.summary[0] || { totalSpent: 0, expenseCount: 0 };

  return {
    month,
    totalSpent: Math.round(summaryRow.totalSpent * 100) / 100,
    expenseCount: summaryRow.expenseCount,
    spendByCategory: facet.spendByCategory,
    dailyTrend: facet.dailyTrend,
    topExpenses,
    budgetStatus: budgetStatusResult.data,
  };
}

module.exports = { getDashboardSummary };
