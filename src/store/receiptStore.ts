import { create } from 'zustand';
import { v4 as uuid } from 'uuid';
import { supabase } from '@/lib/supabase';
import type { Receipt } from '@/domain/types';

function fromRow(r: Record<string, unknown>): Receipt {
  return {
    id: r.id as string,
    imageDataUrl: r.image_data_url as string,
    mimeType: r.mime_type as string,
    filename: r.filename as string,
    ocrText: r.ocr_text as string | undefined,
    transactionId: r.transaction_id as string | undefined,
    detectedAmount: r.detected_amount != null ? Number(r.detected_amount) : undefined,
    detectedMerchant: r.detected_merchant as string | undefined,
    detectedDate: r.detected_date as string | undefined,
    createdAt: new Date(r.created_at as string),
  };
}

interface ReceiptState {
  receipts: Receipt[];
  loading: boolean;
  loadReceipts: () => Promise<void>;
  addReceipt: (data: Omit<Receipt, 'id' | 'createdAt'>) => Promise<Receipt>;
  linkTransaction: (receiptId: string, transactionId: string) => Promise<void>;
  deleteReceipt: (id: string) => Promise<void>;
}

export const useReceiptStore = create<ReceiptState>((set) => ({
  receipts: [],
  loading: false,

  loadReceipts: async () => {
    set({ loading: true });
    const { data, error } = await supabase
      .from('receipts')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) set({ receipts: data.map(fromRow) });
    set({ loading: false });
  },

  addReceipt: async (data) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    const row = {
      id: uuid(),
      user_id: user.id,
      image_data_url: data.imageDataUrl,
      mime_type: data.mimeType,
      filename: data.filename,
      ocr_text: data.ocrText ?? null,
      transaction_id: data.transactionId ?? null,
      detected_amount: data.detectedAmount ?? null,
      detected_merchant: data.detectedMerchant ?? null,
      detected_date: data.detectedDate ?? null,
      created_at: new Date().toISOString(),
    };
    const { data: inserted, error } = await supabase
      .from('receipts')
      .insert(row)
      .select()
      .single();
    if (error) throw error;
    const receipt = fromRow(inserted);
    set((s) => ({ receipts: [receipt, ...s.receipts] }));
    return receipt;
  },

  linkTransaction: async (receiptId, transactionId) => {
    await supabase.from('receipts').update({ transaction_id: transactionId }).eq('id', receiptId);
    set((s) => ({
      receipts: s.receipts.map((r) =>
        r.id === receiptId ? { ...r, transactionId } : r
      ),
    }));
  },

  deleteReceipt: async (id) => {
    await supabase.from('receipts').delete().eq('id', id);
    set((s) => ({ receipts: s.receipts.filter((r) => r.id !== id) }));
  },
}));
