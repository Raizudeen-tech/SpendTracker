import { AsyncSQLiteDatabase, openDatabaseAsync } from './sqliteAdapter';

const DATABASE_NAME = 'expense_tracker.db';

export class DatabaseService {
  private static instance: DatabaseService;
  private db: AsyncSQLiteDatabase | null = null;
  // Track readiness so UI can guard DB calls until initialized
  public get isInitialized(): boolean {
    return this.db !== null;
  }

  private constructor() {}

  static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  async initialize(): Promise<void> {
    try {
      // Prevent multiple initializations
      if (this.db !== null) {
        console.log('Database already initialized');
        return;
      }
      
      this.db = await openDatabaseAsync(DATABASE_NAME);
      await this.createTables();
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Error initializing database:', error);
      throw error;
    }
  }

  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    // Create Categories table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        color TEXT NOT NULL,
        icon TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'expense' CHECK(type IN ('expense', 'income')),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await this.migrateCategoryTypeColumn();

    // Create Accounts table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS accounts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        balance REAL NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'INR',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create Expenses table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS expenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        amount REAL NOT NULL,
        category_id INTEGER NOT NULL,
        account_id INTEGER NOT NULL,
        note TEXT,
        date TEXT NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('expense', 'income')),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
        FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
      );
    `);

    // Create Payables table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS payables (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL CHECK(type IN ('payable', 'receivable')),
        person_name TEXT NOT NULL,
        amount REAL NOT NULL,
        note TEXT,
        due_date TEXT,
        account_id INTEGER,
        is_settled INTEGER NOT NULL DEFAULT 0 CHECK(is_settled IN (0, 1)),
        settled_at TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL
      );
    `);

    // Create indexes for better query performance
    await this.db.execAsync(`
      CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date);
      CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id);
      CREATE INDEX IF NOT EXISTS idx_expenses_account ON expenses(account_id);
      CREATE INDEX IF NOT EXISTS idx_expenses_type ON expenses(type);
      CREATE INDEX IF NOT EXISTS idx_categories_type ON categories(type);
      CREATE INDEX IF NOT EXISTS idx_payables_type ON payables(type);
      CREATE INDEX IF NOT EXISTS idx_payables_settled ON payables(is_settled);
      CREATE INDEX IF NOT EXISTS idx_payables_account ON payables(account_id);
    `);
  }

  private async migrateCategoryTypeColumn(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const hasTypeColumn = await this.columnExists('categories', 'type');
    if (!hasTypeColumn) {
      await this.db.execAsync(
        "ALTER TABLE categories ADD COLUMN type TEXT NOT NULL DEFAULT 'expense' CHECK(type IN ('expense', 'income'));"
      );

      // Best-effort mapping for legacy installs where all categories were untyped.
      await this.db.execAsync(`
        UPDATE categories
        SET type = 'income'
        WHERE LOWER(TRIM(name)) IN ('salary', 'freelance', 'bonus', 'interest', 'rental income', 'business income');
      `);
    }
  }

  private async columnExists(tableName: string, columnName: string): Promise<boolean> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.getAllAsync<any>(`PRAGMA table_info(${tableName});`);
    return result.some((col) => col.name === columnName);
  }

  getDatabase(): AsyncSQLiteDatabase {
    if (!this.db) {
      console.error('Database not initialized! Stack trace:');
      console.trace();
      throw new Error('Database not initialized. Call initialize() first.');
    }
    return this.db;
  }

  async resetDatabase(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.execAsync(`DROP TABLE IF EXISTS payables;`);
    await this.db.execAsync(`DROP TABLE IF EXISTS expenses;`);
    await this.db.execAsync(`DROP TABLE IF EXISTS categories;`);
    await this.db.execAsync(`DROP TABLE IF EXISTS accounts;`);
    await this.createTables();
  }
}

export default DatabaseService.getInstance();
