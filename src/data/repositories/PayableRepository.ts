import { CreatePayableDTO, Payable, PayableType, UpdatePayableDTO } from '../models';
import DatabaseService from '../database/DatabaseService';

export class PayableRepository {
  private get db() {
    return DatabaseService.getDatabase();
  }

  async getAll(type?: PayableType): Promise<Payable[]> {
    try {
      const result = type
        ? await this.db.getAllAsync<any>('SELECT * FROM payables WHERE type = ? ORDER BY is_settled ASC, due_date ASC, created_at DESC', [type])
        : await this.db.getAllAsync<any>('SELECT * FROM payables ORDER BY is_settled ASC, due_date ASC, created_at DESC');
      return result.map(this.mapToPayable);
    } catch (error) {
      console.error('Error fetching payables:', error);
      throw error;
    }
  }

  async getById(id: number): Promise<Payable | null> {
    try {
      const row = await this.db.getFirstAsync<any>('SELECT * FROM payables WHERE id = ?', [id]);
      return row ? this.mapToPayable(row) : null;
    } catch (error) {
      console.error('Error fetching payable:', error);
      throw error;
    }
  }

  async create(payable: CreatePayableDTO): Promise<number> {
    try {
      const result = await this.db.runAsync(
        `INSERT INTO payables (type, person_name, amount, note, due_date, account_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          payable.type,
          payable.personName,
          payable.amount,
          payable.note,
          payable.dueDate ?? null,
          payable.accountId ?? null,
        ]
      );

      return result.lastInsertRowId;
    } catch (error) {
      console.error('Error creating payable:', error);
      throw error;
    }
  }

  async update(payable: UpdatePayableDTO): Promise<void> {
    try {
      const updates: string[] = [];
      const values: any[] = [];

      if (payable.type !== undefined) {
        updates.push('type = ?');
        values.push(payable.type);
      }
      if (payable.personName !== undefined) {
        updates.push('person_name = ?');
        values.push(payable.personName);
      }
      if (payable.amount !== undefined) {
        updates.push('amount = ?');
        values.push(payable.amount);
      }
      if (payable.note !== undefined) {
        updates.push('note = ?');
        values.push(payable.note);
      }
      if (payable.dueDate !== undefined) {
        updates.push('due_date = ?');
        values.push(payable.dueDate ?? null);
      }
      if (payable.accountId !== undefined) {
        updates.push('account_id = ?');
        values.push(payable.accountId ?? null);
      }
      if (payable.isSettled !== undefined) {
        updates.push('is_settled = ?');
        values.push(payable.isSettled ? 1 : 0);
        updates.push('settled_at = ?');
        values.push(payable.isSettled ? new Date().toISOString() : null);
      }

      if (updates.length === 0) return;

      updates.push('updated_at = CURRENT_TIMESTAMP');
      values.push(payable.id);

      await this.db.runAsync(`UPDATE payables SET ${updates.join(', ')} WHERE id = ?`, values);
    } catch (error) {
      console.error('Error updating payable:', error);
      throw error;
    }
  }

  async delete(id: number): Promise<void> {
    try {
      await this.db.runAsync('DELETE FROM payables WHERE id = ?', [id]);
    } catch (error) {
      console.error('Error deleting payable:', error);
      throw error;
    }
  }

  async getOutstandingTotals(accountId?: number): Promise<{ payable: number; receivable: number }> {
    try {
      let query = `
        SELECT type, COALESCE(SUM(amount), 0) as total
        FROM payables
        WHERE is_settled = 0
      `;
      const params: any[] = [];

      if (accountId !== undefined) {
        query += ' AND account_id = ?';
        params.push(accountId);
      }

      query += ' GROUP BY type';

      const result = await this.db.getAllAsync<{ type: PayableType; total: number }>(query, params);

      const totals = { payable: 0, receivable: 0 };
      for (const row of result) {
        totals[row.type] = Number(row.total) || 0;
      }

      return totals;
    } catch (error) {
      console.error('Error calculating outstanding totals:', error);
      throw error;
    }
  }

  private mapToPayable(row: any): Payable {
    return {
      id: row.id,
      type: row.type,
      personName: row.person_name,
      amount: row.amount,
      note: row.note || '',
      dueDate: row.due_date || null,
      accountId: row.account_id ?? null,
      isSettled: row.is_settled === 1,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      settledAt: row.settled_at || null,
    };
  }
}
