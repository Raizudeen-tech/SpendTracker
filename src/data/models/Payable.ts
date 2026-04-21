export type PayableType = 'payable' | 'receivable';

export interface Payable {
  id: number;
  type: PayableType;
  personName: string;
  amount: number;
  note: string;
  dueDate: string | null;
  accountId: number | null;
  isSettled: boolean;
  createdAt: string;
  updatedAt: string;
  settledAt: string | null;
}

export interface CreatePayableDTO {
  type: PayableType;
  personName: string;
  amount: number;
  note: string;
  dueDate?: string | null;
  accountId?: number | null;
}

export interface UpdatePayableDTO {
  id: number;
  type?: PayableType;
  personName?: string;
  amount?: number;
  note?: string;
  dueDate?: string | null;
  accountId?: number | null;
  isSettled?: boolean;
}
