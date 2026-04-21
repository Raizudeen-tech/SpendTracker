import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';
import { CategoryRepository } from '../data/repositories/CategoryRepository';
import { AccountRepository } from '../data/repositories/AccountRepository';
import { ExpenseRepository } from '../data/repositories/ExpenseRepository';
import { DEFAULT_CATEGORIES } from '../constants/data';

export const seedDefaultCategories = async (): Promise<void> => {
  const categoryRepo = new CategoryRepository();
  try {
    const existingCategories = await categoryRepo.getAll();
    if (existingCategories.length === 0) {
      for (const category of DEFAULT_CATEGORIES) {
        await categoryRepo.create(category);
      }
      console.log('Default categories seeded successfully');
    }
  } catch (error) {
    console.error('Error seeding default categories:', error);
  }
};

export const seedDatabase = async (): Promise<void> => {
  const categoryRepo = new CategoryRepository();
  const accountRepo = new AccountRepository();
  const expenseRepo = new ExpenseRepository();

  try {
    // Check if data already exists
    const existingCategories = await categoryRepo.getAll();
    if (existingCategories.length > 0) {
      console.log('Database already seeded');
      return;
    }

    // Seed categories
    const categoryIdMap = new Map<string, number>();
    for (const category of DEFAULT_CATEGORIES) {
      const id = await categoryRepo.create(category);
      categoryIdMap.set(category.name, id);
    }

    // Seed default account
    const accountId = await accountRepo.create({
      name: 'Main Account',
      balance: 50000,
      currency: 'INR',
    });

    // Seed sample expenses for the current month
    const today = new Date();
    const monthStart = startOfMonth(today);
    const monthEnd = endOfMonth(today);

    const sampleExpenses = [
      // Income
      {
        amount: 50000,
        categoryName: 'Salary',
        note: 'Monthly Salary',
        type: 'income' as const,
        daysAgo: 25,
      },
      
      // Expenses
      { amount: 1500, categoryName: 'Food & Dining', note: 'Grocery shopping', type: 'expense' as const, daysAgo: 2 },
      { amount: 250, categoryName: 'Food & Dining', note: 'Restaurant dinner', type: 'expense' as const, daysAgo: 3 },
      { amount: 500, categoryName: 'Transportation', note: 'Fuel', type: 'expense' as const, daysAgo: 5 },
      { amount: 200, categoryName: 'Transportation', note: 'Uber ride', type: 'expense' as const, daysAgo: 7 },
      { amount: 3000, categoryName: 'Shopping', note: 'New shoes', type: 'expense' as const, daysAgo: 8 },
      { amount: 800, categoryName: 'Entertainment', note: 'Movie tickets', type: 'expense' as const, daysAgo: 10 },
      { amount: 2500, categoryName: 'Bills & Utilities', note: 'Electricity bill', type: 'expense' as const, daysAgo: 12 },
      { amount: 1500, categoryName: 'Bills & Utilities', note: 'Internet bill', type: 'expense' as const, daysAgo: 12 },
      { amount: 1000, categoryName: 'Healthcare', note: 'Medicine', type: 'expense' as const, daysAgo: 15 },
      { amount: 5000, categoryName: 'Education', note: 'Online course', type: 'expense' as const, daysAgo: 18 },
      { amount: 12000, categoryName: 'Travel', note: 'Flight tickets', type: 'expense' as const, daysAgo: 20 },
      { amount: 350, categoryName: 'Food & Dining', note: 'Coffee and snacks', type: 'expense' as const, daysAgo: 1 },
      { amount: 1200, categoryName: 'Shopping', note: 'Books', type: 'expense' as const, daysAgo: 4 },
      { amount: 450, categoryName: 'Entertainment', note: 'Spotify subscription', type: 'expense' as const, daysAgo: 6 },
    ];

    for (const expense of sampleExpenses) {
      const categoryId = categoryIdMap.get(expense.categoryName);
      if (!categoryId) {
        continue;
      }

      const date = format(subDays(today, expense.daysAgo), 'yyyy-MM-dd');
      await expenseRepo.create({
        amount: expense.amount,
        categoryId,
        accountId: accountId,
        note: expense.note,
        date: date,
        type: expense.type,
      });
    }

    console.log('Database seeded successfully');
  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
};
