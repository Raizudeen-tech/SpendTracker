import {
  enablePromise,
  openDatabase,
  type ResultSet,
  type SQLiteDatabase,
} from 'react-native-sqlite-storage';

enablePromise(true);

export interface RunResult {
  rowsAffected: number;
  insertId?: number;
  lastInsertRowId: number;
}

export interface AsyncSQLiteDatabase {
  execAsync(sql: string): Promise<void>;
  getAllAsync<T>(sql: string, params?: any[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params?: any[]): Promise<T | null>;
  runAsync(sql: string, params?: any[]): Promise<RunResult>;
}

class SQLiteAdapter implements AsyncSQLiteDatabase {
  constructor(private readonly db: SQLiteDatabase) {}

  async execAsync(sql: string): Promise<void> {
    const statements = splitStatements(sql);
    for (const statement of statements) {
      await this.db.executeSql(statement);
    }
  }

  async getAllAsync<T>(sql: string, params: any[] = []): Promise<T[]> {
    const [result] = await this.db.executeSql(sql, params);
    return resultSetToArray<T>(result);
  }

  async getFirstAsync<T>(sql: string, params: any[] = []): Promise<T | null> {
    const rows = await this.getAllAsync<T>(sql, params);
    return rows[0] ?? null;
  }

  async runAsync(sql: string, params: any[] = []): Promise<RunResult> {
    const [result] = await this.db.executeSql(sql, params);
    return {
      rowsAffected: result.rowsAffected,
      insertId: result.insertId,
      lastInsertRowId: result.insertId ?? 0,
    };
  }
}

export async function openDatabaseAsync(name: string): Promise<AsyncSQLiteDatabase> {
  const db = await openDatabase({
    name,
  });

  return new SQLiteAdapter(db);
}

function resultSetToArray<T>(result: ResultSet): T[] {
  const rows: T[] = [];
  for (let i = 0; i < result.rows.length; i += 1) {
    rows.push(result.rows.item(i));
  }
  return rows;
}

function splitStatements(sql: string): string[] {
  return sql
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .map((part) => `${part};`);
}
