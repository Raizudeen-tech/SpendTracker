export const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
];

export const DEFAULT_EXPENSE_CATEGORIES = [
  { name: 'Food & Dining', color: '#F87171', icon: 'food', type: 'expense' as const },
  { name: 'Transportation', color: '#FB923C', icon: 'car', type: 'expense' as const },
  { name: 'Shopping', color: '#FBBF24', icon: 'shopping', type: 'expense' as const },
  { name: 'Entertainment', color: '#34D399', icon: 'film', type: 'expense' as const },
  { name: 'Bills & Utilities', color: '#60A5FA', icon: 'receipt', type: 'expense' as const },
  { name: 'Healthcare', color: '#A78BFA', icon: 'medical-bag', type: 'expense' as const },
  { name: 'Education', color: '#F472B6', icon: 'school', type: 'expense' as const },
  { name: 'Travel', color: '#14B8A6', icon: 'airplane', type: 'expense' as const },
  { name: 'Other', color: '#9CA3AF', icon: 'help-circle', type: 'expense' as const },
];

export const DEFAULT_INCOME_CATEGORIES = [
  { name: 'Salary', color: '#10B981', icon: 'cash', type: 'income' as const },
  { name: 'Freelance', color: '#22C55E', icon: 'laptop', type: 'income' as const },
  { name: 'Interest', color: '#059669', icon: 'wallet', type: 'income' as const },
  { name: 'Bonus', color: '#16A34A', icon: 'gift', type: 'income' as const },
];

export const DEFAULT_CATEGORIES = [...DEFAULT_EXPENSE_CATEGORIES, ...DEFAULT_INCOME_CATEGORIES];

export const CATEGORY_ICONS = [
  'food',
  'car',
  'shopping',
  'film',
  'receipt',
  'medical-bag',
  'school',
  'airplane',
  'cash',
  'home',
  'dumbbell',
  'gift',
  'phone',
  'laptop',
  'heart',
  'coffee',
  'pizza',
  'gamepad',
  'music',
  'camera',
  'help-circle',
];
