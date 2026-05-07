import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Archive, Search, X, Trash2, Link, ZoomIn,
  FileText, CalendarDays, Euro,
} from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { useReceiptStore } from '@/store/receiptStore';
import { useTransactionStore } from '@/store/transactionStore';
import { useCategoryStore } from '@/store/categoryStore';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import type { Receipt } from '@/domain/types';
import { cn } from '@/utils/cn';

export function ReceiptsPage() {
  const receipts = useReceiptStore((s) => s.receipts);
  const deleteReceipt = useReceiptStore((s) => s.deleteReceipt);
  const transactions = useTransactionStore((s) => s.transactions);
  const getById = useCategoryStore((s) => s.getById);

  const [search, setSearch] = useState('');
  const [lightbox, setLightbox] = useState<Receipt | null>(null);

  const filtered = receipts.filter((r) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      r.filename.toLowerCase().includes(q) ||
      r.detectedMerchant?.toLowerCase().includes(q) ||
      r.ocrText?.toLowerCase().includes(q)
    );
  });

  const linkedTransaction = (r: Receipt) =>
    r.transactionId ? transactions.find((t) => t.id === r.transactionId) : undefined;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Archivo de tickets</h1>
          <p className="mt-1 text-[var(--color-text-secondary)]">
            {receipts.length} {receipts.length === 1 ? 'ticket archivado' : 'tickets archivados'}
          </p>
        </div>
        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]" />
          <input
            type="text"
            placeholder="Buscar tickets..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9 pr-4"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2">
              <X size={14} className="text-[var(--color-text-secondary)]" />
            </button>
          )}
        </div>
      </div>

      {receipts.length === 0 ? (
        <GlassCard>
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-purple/10">
              <Archive size={32} className="text-brand-purple" />
            </div>
            <p className="font-semibold">No hay tickets archivados</p>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Los tickets que escanees quedarán guardados aquí automáticamente
            </p>
          </div>
        </GlassCard>
      ) : filtered.length === 0 ? (
        <GlassCard>
          <p className="py-12 text-center text-sm text-[var(--color-text-secondary)]">
            Sin resultados para «{search}»
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((receipt, i) => {
            const tx = linkedTransaction(receipt);
            const category = tx ? getById(tx.categoryId) : undefined;

            return (
              <motion.div
                key={receipt.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <GlassCard delay={0} className="!p-0 overflow-hidden">
                  {/* Image thumbnail */}
                  <div
                    className="relative cursor-zoom-in group"
                    onClick={() => setLightbox(receipt)}
                  >
                    <img
                      src={receipt.imageDataUrl}
                      alt={receipt.filename}
                      className="h-44 w-full object-cover object-top"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/30 transition-all duration-200">
                      <ZoomIn size={28} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    {/* PDF badge */}
                    {receipt.mimeType === 'application/pdf' && (
                      <span className="absolute left-2 top-2 flex items-center gap-1 rounded-lg bg-brand-purple px-2 py-0.5 text-[10px] font-bold text-white">
                        <FileText size={10} /> PDF
                      </span>
                    )}
                  </div>

                  {/* Info */}
                  <div className="p-4 space-y-2">
                    <p className="font-semibold truncate text-sm">
                      {receipt.detectedMerchant || receipt.filename}
                    </p>

                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {receipt.detectedAmount != null && (
                        <span className="flex items-center gap-1 text-xs text-brand-rose font-semibold">
                          <Euro size={11} />{receipt.detectedAmount.toFixed(2)}
                        </span>
                      )}
                      {receipt.detectedDate && (
                        <span className="flex items-center gap-1 text-xs text-[var(--color-text-secondary)]">
                          <CalendarDays size={11} />{receipt.detectedDate}
                        </span>
                      )}
                    </div>

                    {/* Linked transaction */}
                    {tx ? (
                      <div className="flex items-center gap-1.5 rounded-lg border border-brand-emerald/20 bg-brand-emerald/10 px-2.5 py-1.5">
                        <Link size={11} className="text-brand-emerald shrink-0" />
                        <span className="text-xs text-brand-emerald font-medium truncate">
                          {tx.description}
                        </span>
                        {category && (
                          <CategoryIcon iconName={category.icon} color={category.color} size={11} withBg={false} />
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-2.5 py-1.5">
                        <span className="text-xs text-[var(--color-text-secondary)]">Sin movimiento vinculado</span>
                      </div>
                    )}

                    {/* Created at + delete */}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-[var(--color-text-secondary)]">
                        {new Date(receipt.createdAt).toLocaleDateString('es-ES', {
                          day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                        })}
                      </span>
                      <button
                        onClick={() => deleteReceipt(receipt.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-brand-rose/10 hover:text-brand-rose transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setLightbox(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-h-[90vh] max-w-2xl w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={lightbox.imageDataUrl}
                alt={lightbox.filename}
                className="w-full rounded-2xl object-contain shadow-2xl"
                style={{ maxHeight: '85vh' }}
              />
              {/* Info overlay */}
              <div className="absolute bottom-0 left-0 right-0 rounded-b-2xl bg-gradient-to-t from-black/80 to-transparent p-5">
                <p className="font-bold text-white">{lightbox.detectedMerchant || lightbox.filename}</p>
                <div className="flex gap-4 mt-1">
                  {lightbox.detectedAmount != null && (
                    <span className="text-sm text-brand-rose font-semibold">{lightbox.detectedAmount.toFixed(2)} €</span>
                  )}
                  {lightbox.detectedDate && (
                    <span className="text-sm text-white/70">{lightbox.detectedDate}</span>
                  )}
                </div>
                {lightbox.ocrText && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs text-white/50">Ver texto OCR</summary>
                    <pre className="mt-1 max-h-32 overflow-y-auto text-xs text-white/70 whitespace-pre-wrap">{lightbox.ocrText}</pre>
                  </details>
                )}
              </div>
              <button
                onClick={() => setLightbox(null)}
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
              >
                <X size={18} />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
