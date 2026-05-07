import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload, Loader2, FileSpreadsheet, Check, X,
  TrendingDown, TrendingUp, AlertCircle, CheckSquare, Square, Save,
} from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { useCategoryStore } from '@/store/categoryStore';
import { useTransactionStore } from '@/store/transactionStore';
import { parseBankStatement, type DetectedRow } from '@/utils/bankParser';
import { autoCategorize, initCategoryMap } from '@/utils/autoCategorize';
import type { TransactionType } from '@/domain/types';
import { cn } from '@/utils/cn';

export function ImportPage() {
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [rows, setRows] = useState<DetectedRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const categories = useCategoryStore((s) => s.categories);
  const addTransaction = useTransactionStore((s) => s.addTransaction);

  const processImage = useCallback(
    async (imageData: string) => {
      setScanning(true);
      setProgress(0);
      setRows([]);
      setSaved(false);

      try {
        const Tesseract = await import('tesseract.js');
        const worker = await Tesseract.createWorker('spa', undefined, {
          logger: (m) => {
            if (m.status === 'recognizing text') {
              setProgress(Math.round(m.progress * 100));
            }
          },
        });
        const { data: { text } } = await worker.recognize(imageData);
        await worker.terminate();

        // Init category map for auto-categorization
        initCategoryMap(categories);

        const detected = parseBankStatement(text, autoCategorize);
        setRows(detected);
      } catch (err) {
        console.error('OCR failed:', err);
      } finally {
        setScanning(false);
      }
    },
    [categories]
  );

  const handleFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        setPreview(dataUrl);
        processImage(dataUrl);
      };
      reader.readAsDataURL(file);
    },
    [processImage]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const reset = () => {
    setPreview(null);
    setRows([]);
    setSaved(false);
    setProgress(0);
  };

  const toggleRow = (id: string) =>
    setRows((prev) => prev.map((r) => r.id === id ? { ...r, selected: !r.selected } : r));

  const toggleAll = () => {
    const allSelected = rows.every((r) => r.selected);
    setRows((prev) => prev.map((r) => ({ ...r, selected: !allSelected })));
  };

  const updateRow = (id: string, patch: Partial<DetectedRow>) =>
    setRows((prev) => prev.map((r) => r.id === id ? { ...r, ...patch } : r));

  const handleSave = async () => {
    const toSave = rows.filter((r) => r.selected);
    if (toSave.length === 0) return;
    setSaving(true);
    for (const row of toSave) {
      await addTransaction({
        type: row.type,
        amount: row.amount,
        description: row.description,
        concept: row.concept || undefined,
        categoryId: row.categoryId,
        fixedOrVariable: 'variable',
        date: row.date,
      });
    }
    setSaving(false);
    setSaved(true);
    setRows((prev) => prev.filter((r) => !r.selected));
  };

  const selected = rows.filter((r) => r.selected);
  const totalExpenses = selected.filter((r) => r.type === 'expense').reduce((s, r) => s + r.amount, 0);
  const totalIncome = selected.filter((r) => r.type === 'income').reduce((s, r) => s + r.amount, 0);

  const confidenceBadge = (c: DetectedRow['confidence']) => {
    if (c === 'high') return <span className="rounded-full bg-brand-emerald/15 px-2 py-0.5 text-[10px] font-semibold text-brand-emerald">Auto</span>;
    if (c === 'medium') return <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-400">Revisar</span>;
    return <span className="rounded-full bg-brand-rose/15 px-2 py-0.5 text-[10px] font-semibold text-brand-rose">Sin cat.</span>;
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Importar extracto bancario</h1>
        <p className="mt-1 text-[var(--color-text-secondary)]">
          Sube una captura de tu extracto del banco para importar varios movimientos de una vez
        </p>
      </div>

      {/* Upload panel */}
      <GlassCard delay={0.1}>
        <div className="flex items-center gap-2 mb-4">
          <FileSpreadsheet size={20} className="text-brand-purple" />
          <h3 className="text-base font-bold">Captura del extracto</h3>
        </div>

        <AnimatePresence mode="wait">
          {!preview ? (
            <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
                className={cn(
                  'flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed p-10 transition-all duration-300 cursor-pointer',
                  dragOver ? 'border-brand-purple bg-brand-purple/5' : 'border-[var(--color-border)] hover:border-brand-purple/40'
                )}
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-purple/10">
                  <Upload size={32} className="text-brand-purple" />
                </div>
                <div className="text-center">
                  <p className="font-semibold">Arrastra la captura o haz clic para subir</p>
                  <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                    Pantallazo de tu banca online — JPG, PNG, WebP
                  </p>
                </div>
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
            </motion.div>
          ) : (
            <motion.div key="preview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
              <div className="relative">
                <img src={preview} alt="Extracto" className="max-h-48 w-full rounded-xl object-contain" />
                <button onClick={reset}
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80">
                  <X size={16} />
                </button>
              </div>
              {scanning && (
                <div className="flex items-center gap-3 rounded-xl border border-[var(--color-border)] p-4">
                  <Loader2 size={20} className="animate-spin text-brand-purple shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">Analizando extracto...</p>
                    <div className="mt-2 h-2 rounded-full bg-[var(--color-border)]">
                      <motion.div className="h-full rounded-full bg-gradient-to-r from-brand-purple to-indigo-500"
                        initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.3 }} />
                    </div>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">{progress}%</span>
                </div>
              )}
              {!scanning && rows.length > 0 && (
                <div className="flex items-center gap-2 text-sm text-brand-emerald font-medium">
                  <Check size={16} /> {rows.length} movimientos detectados
                </div>
              )}
              {!scanning && rows.length === 0 && preview && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-400">
                  <AlertCircle size={16} className="shrink-0" />
                  No se detectaron movimientos. Asegúrate de que la imagen muestra filas con fecha e importe claramente.
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>

      {/* Review table */}
      <AnimatePresence>
        {rows.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <GlassCard delay={0}>
              {/* Header */}
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-bold">Revisar movimientos detectados</h3>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                    Ajusta categoría o tipo si hace falta y selecciona cuáles importar
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {selected.length > 0 && (
                    <div className="text-right text-xs">
                      {totalExpenses > 0 && <p className="text-brand-rose font-semibold">-{totalExpenses.toFixed(2)} €</p>}
                      {totalIncome > 0 && <p className="text-brand-emerald font-semibold">+{totalIncome.toFixed(2)} €</p>}
                    </div>
                  )}
                  <button
                    onClick={handleSave}
                    disabled={saving || selected.length === 0}
                    className={cn(
                      'btn-primary flex items-center gap-2 text-sm',
                      (saving || selected.length === 0) && 'opacity-50 cursor-not-allowed'
                    )}
                  >
                    {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                    {saving ? 'Guardando...' : `Importar ${selected.length}`}
                  </button>
                </div>
              </div>

              {/* Select all */}
              <div className="mb-2 flex items-center gap-2 px-1">
                <button onClick={toggleAll} className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text)]">
                  {rows.every(r => r.selected) ? <CheckSquare size={14} className="text-brand-purple" /> : <Square size={14} />}
                  {rows.every(r => r.selected) ? 'Deseleccionar todos' : 'Seleccionar todos'}
                </button>
              </div>

              {/* Rows */}
              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1 scrollbar-thin">
                {rows.map((row) => (
                  <motion.div
                    key={row.id}
                    layout
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className={cn(
                      'flex flex-col gap-2 rounded-xl border p-3 transition-all duration-200 sm:flex-row sm:items-center',
                      row.selected
                        ? row.type === 'expense'
                          ? 'border-brand-rose/20 bg-brand-rose/5'
                          : 'border-brand-emerald/20 bg-brand-emerald/5'
                        : 'border-[var(--color-border)] opacity-50'
                    )}
                  >
                    {/* Checkbox */}
                    <button onClick={() => toggleRow(row.id)} className="shrink-0">
                      {row.selected
                        ? <CheckSquare size={18} className="text-brand-purple" />
                        : <Square size={18} className="text-[var(--color-text-secondary)]" />}
                    </button>

                    {/* Date */}
                    <span className="shrink-0 text-xs font-mono text-[var(--color-text-secondary)] w-20">
                      {row.date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                    </span>

                    {/* Description editable */}
                    <input
                      value={row.description}
                      onChange={(e) => updateRow(row.id, { description: e.target.value })}
                      className="flex-1 min-w-0 bg-transparent text-sm focus:outline-none border-b border-transparent hover:border-[var(--color-border)] focus:border-brand-purple/50 transition-colors"
                    />

                    {/* Type toggle */}
                    <div className="flex shrink-0 rounded-lg border border-[var(--color-border)] overflow-hidden text-xs font-semibold">
                      {(['expense', 'income'] as TransactionType[]).map((t) => (
                        <button key={t} type="button"
                          onClick={() => updateRow(row.id, { type: t })}
                          className={cn(
                            'px-2 py-1.5 flex items-center gap-1 transition-all',
                            row.type === t
                              ? t === 'expense' ? 'bg-brand-rose text-white' : 'bg-brand-emerald text-white'
                              : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                          )}>
                          {t === 'expense' ? <TrendingDown size={11} /> : <TrendingUp size={11} />}
                          {t === 'expense' ? 'Gasto' : 'Ingreso'}
                        </button>
                      ))}
                    </div>

                    {/* Category select */}
                    <div className="flex shrink-0 items-center gap-1.5">
                      {row.categoryId && (
                        <CategoryIcon
                          iconName={categories.find(c => c.id === row.categoryId)?.icon ?? ''}
                          color={categories.find(c => c.id === row.categoryId)?.color ?? '#6b7280'}
                          size={14}
                          withBg={false}
                        />
                      )}
                      <select
                        value={row.categoryId}
                        onChange={(e) => updateRow(row.id, { categoryId: e.target.value, confidence: 'high' })}
                        className="input-field !py-1 !px-2 text-xs max-w-[130px]"
                      >
                        <option value="">Sin categoría</option>
                        {categories
                          .filter(c => c.type === row.type)
                          .map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                      </select>
                    </div>

                    {/* Confidence badge */}
                    {confidenceBadge(row.confidence)}

                    {/* Amount */}
                    <span className={cn(
                      'shrink-0 tabular-nums font-bold text-sm',
                      row.type === 'expense' ? 'text-brand-rose' : 'text-brand-emerald'
                    )}>
                      {row.type === 'expense' ? '-' : '+'}{row.amount.toFixed(2)} €
                    </span>
                  </motion.div>
                ))}
              </div>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success toast */}
      <AnimatePresence>
        {saved && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 right-6 flex items-center gap-3 rounded-2xl bg-brand-emerald px-5 py-3 text-white shadow-xl shadow-brand-emerald/30 z-50"
          >
            <Check size={18} />
            <span className="font-semibold">Movimientos importados correctamente</span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
