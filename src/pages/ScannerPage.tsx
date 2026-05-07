import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScanLine, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { TransactionForm } from '@/components/ui/TransactionForm';
import { TicketScanner, type ScanResult } from '@/components/ocr/TicketScanner';
import { useReceiptStore } from '@/store/receiptStore';
import type { TransactionType, Transaction } from '@/domain/types';
import { cn } from '@/utils/cn';

function parseDateFromTicket(dateStr: string): Date {
  const parts = dateStr.split('/');
  if (parts.length === 3) return new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
  return new Date();
}

export function ScannerPage() {
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [transactionType, setTransactionType] = useState<TransactionType>('expense');
  const addReceipt = useReceiptStore((s) => s.addReceipt);
  const linkTransaction = useReceiptStore((s) => s.linkTransaction);

  const handleResult = (result: ScanResult) => {
    setScanResult(result);
  };

  const handleSuccess = async (transaction?: Transaction) => {
    // Save receipt to archive
    if (scanResult?.imageDataUrl) {
      const receipt = await addReceipt({
        imageDataUrl: scanResult.imageDataUrl,
        mimeType: scanResult.mimeType,
        filename: scanResult.filename,
        ocrText: scanResult.rawText,
        detectedAmount: scanResult.amount,
        detectedMerchant: scanResult.description,
        detectedDate: scanResult.date,
      });
      // Link to transaction if we have the id
      if (transaction?.id) {
        await linkTransaction(receipt.id, transaction.id);
      }
    }
    setScanResult(null);
  };

  const initialData = scanResult
    ? {
        amount: scanResult.amount,
        description: scanResult.description,
        concept: scanResult.concept,
        date: scanResult.date ? parseDateFromTicket(scanResult.date) : new Date(),
      }
    : undefined;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Escaner de tickets</h1>
        <p className="mt-1 text-[var(--color-text-secondary)]">
          Sube una foto o PDF del ticket — se archivará automáticamente al registrar el gasto
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Scanner */}
        <GlassCard delay={0.1}>
          <div className="flex items-center gap-2 mb-4">
            <ScanLine size={20} className="text-brand-purple" />
            <h3 className="text-base font-bold">Escanear ticket</h3>
          </div>
          <TicketScanner onResult={handleResult} />
        </GlassCard>

        {/* Right: Form */}
        <GlassCard delay={0.2}>
          {/* Type toggle */}
          <div className="mb-5">
            <div className="flex rounded-xl border border-[var(--color-border)] p-1 gap-1">
              <button
                type="button"
                onClick={() => setTransactionType('expense')}
                className={cn(
                  'flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-all duration-200',
                  transactionType === 'expense'
                    ? 'bg-brand-rose text-white shadow-md shadow-brand-rose/30'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
                )}
              >
                <TrendingDown size={15} />
                Gasto
              </button>
              <button
                type="button"
                onClick={() => setTransactionType('income')}
                className={cn(
                  'flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-all duration-200',
                  transactionType === 'income'
                    ? 'bg-brand-emerald text-white shadow-md shadow-brand-emerald/30'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
                )}
              >
                <TrendingUp size={15} />
                Ingreso
              </button>
            </div>
          </div>

          {/* Banner when scan data is ready */}
          <AnimatePresence>
            {scanResult && (
              <motion.div
                initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                animate={{ opacity: 1, height: 'auto', marginBottom: 20 }}
                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-start gap-3 rounded-xl border border-brand-purple/30 bg-brand-purple/10 px-4 py-3">
                  <Sparkles size={18} className="mt-0.5 shrink-0 text-brand-purple" />
                  <div className="text-sm">
                    <p className="font-semibold text-brand-purple">Datos detectados del ticket</p>
                    <p className="mt-0.5 text-[var(--color-text-secondary)]">
                      Revisa los campos y ajusta lo que necesites antes de guardar.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <TransactionForm
            type={transactionType}
            initialData={initialData}
            onSuccess={handleSuccess}
          />
        </GlassCard>
      </div>
    </motion.div>
  );
}
