import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Upload, Loader2, FileText, X, Check, FileImage } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';
import { cn } from '@/utils/cn';

export interface ScanResult {
  rawText: string;
  amount?: number;
  description?: string;
  concept?: string;
  date?: string;
  /** base64 data URL of the image used for OCR (for archiving) */
  imageDataUrl: string;
  mimeType: string;
  filename: string;
}

interface Props {
  onResult: (result: ScanResult) => void;
}

/** Render the first page of a PDF to a canvas and return a base64 PNG data URL */
async function pdfToImageDataUrl(pdfDataUrl: string): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.mjs',
    import.meta.url
  ).href;

  const data = atob(pdfDataUrl.split(',')[1]);
  const bytes = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i);

  const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 2.5 }); // high-res for better OCR

  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvas, viewport }).promise;
  return canvas.toDataURL('image/png');
}

export function TicketScanner({ onResult }: Props) {
  const [scanning, setScanning] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [isPdf, setIsPdf] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(
    async (imageDataUrl: string, mimeType: string, filename: string) => {
      setScanning(true);
      setProgress(0);
      setStatusMsg('Preparando...');

      try {
        let ocrDataUrl = imageDataUrl;

        // If PDF, render first page to image first
        if (mimeType === 'application/pdf') {
          setStatusMsg('Renderizando PDF...');
          setProgress(10);
          ocrDataUrl = await pdfToImageDataUrl(imageDataUrl);
          setPreview(ocrDataUrl);
          setProgress(20);
        }

        setStatusMsg('Reconociendo texto...');
        const Tesseract = await import('tesseract.js');
        const worker = await Tesseract.createWorker('spa', undefined, {
          logger: (m) => {
            if (m.status === 'recognizing text') {
              setProgress(20 + Math.round(m.progress * 75));
            }
          },
        });
        const { data: { text } } = await worker.recognize(ocrDataUrl);
        await worker.terminate();

        setProgress(100);
        setStatusMsg('Analizando...');

        const parsed = parseTicketText(text);
        const scanResult: ScanResult = {
          ...parsed,
          imageDataUrl: ocrDataUrl,
          mimeType,
          filename,
        };
        setResult(scanResult);
        onResult(scanResult);
      } catch (err) {
        console.error('OCR failed:', err);
        setResult({
          rawText: 'Error al procesar el archivo',
          imageDataUrl: '',
          mimeType,
          filename,
        });
      } finally {
        setScanning(false);
        setStatusMsg('');
      }
    },
    [onResult]
  );

  const handleFile = useCallback(
    (file: File) => {
      const isImage = file.type.startsWith('image/');
      const isPdfFile = file.type === 'application/pdf';
      if (!isImage && !isPdfFile) return;

      setIsPdf(isPdfFile);
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (isImage) setPreview(dataUrl);
        else setPreview(null); // will be set after PDF render
        processFile(dataUrl, file.type, file.name);
      };
      reader.readAsDataURL(file);
    },
    [processFile]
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
    setResult(null);
    setProgress(0);
    setIsPdf(false);
    setStatusMsg('');
  };

  return (
    <div className="space-y-4">
      <AnimatePresence mode="wait">
        {!preview && !scanning ? (
          <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={cn(
                'flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed p-12 transition-all duration-300 cursor-pointer',
                dragOver
                  ? 'border-brand-purple bg-brand-purple/5'
                  : 'border-[var(--color-border)] hover:border-brand-purple/40'
              )}
              onClick={() => fileRef.current?.click()}
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-purple/10">
                <Camera size={32} className="text-brand-purple" />
              </div>
              <div className="text-center">
                <p className="font-semibold">Arrastra un ticket o haz clic para subir</p>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                  Soporta JPG, PNG, WebP y <span className="font-semibold text-brand-purple">PDF</span>
                </p>
              </div>
              <div className="flex gap-2">
                <span className="flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium">
                  <FileImage size={13} /> Imagen
                </span>
                <span className="flex items-center gap-1.5 rounded-lg border border-brand-purple/40 bg-brand-purple/5 px-3 py-1.5 text-xs font-medium text-brand-purple">
                  <FileText size={13} /> PDF
                </span>
              </div>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,application/pdf"
              capture="environment"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />
          </motion.div>
        ) : (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            {/* Preview */}
            <div className="relative">
              {preview ? (
                <img src={preview} alt="Ticket" className="max-h-64 w-full rounded-xl object-contain" />
              ) : (
                <div className="flex h-32 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
                  <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                    <FileText size={24} className="text-brand-purple" />
                    <span className="text-sm font-medium">{isPdf ? 'Procesando PDF...' : 'Cargando...'}</span>
                  </div>
                </div>
              )}
              {!scanning && (
                <button
                  onClick={reset}
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Progress */}
            {scanning && (
              <GlassCard className="!p-4">
                <div className="flex items-center gap-3">
                  <Loader2 size={20} className="animate-spin text-brand-purple shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{statusMsg || 'Procesando...'}</p>
                    <div className="mt-2 h-2 rounded-full bg-[var(--color-border)]">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-brand-purple to-indigo-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">{progress}%</span>
                </div>
              </GlassCard>
            )}

            {/* Result summary */}
            {result && !scanning && (
              <GlassCard className="!p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Check size={18} className="text-brand-emerald" />
                  <p className="font-semibold text-brand-emerald">Ticket procesado</p>
                </div>
                {result.amount != null && (
                  <p className="text-sm">
                    <span className="font-medium">Importe: </span>
                    <span className="font-bold text-lg">{result.amount}€</span>
                  </p>
                )}
                {result.description && (
                  <p className="text-sm mt-1">
                    <span className="font-medium">Comercio: </span>{result.description}
                  </p>
                )}
                {result.date && (
                  <p className="text-sm mt-1">
                    <span className="font-medium">Fecha: </span>{result.date}
                  </p>
                )}
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs text-[var(--color-text-secondary)] flex items-center gap-1">
                    <FileText size={12} /> Texto completo OCR
                  </summary>
                  <pre className="mt-2 max-h-40 overflow-y-auto rounded-lg bg-[var(--color-surface)] p-3 text-xs whitespace-pre-wrap scrollbar-thin">
                    {result.rawText}
                  </pre>
                </details>
              </GlassCard>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Parse common Spanish ticket patterns */
function parseTicketText(text: string): Omit<ScanResult, 'imageDataUrl' | 'mimeType' | 'filename'> {
  const result: Omit<ScanResult, 'imageDataUrl' | 'mimeType' | 'filename'> = { rawText: text };

  // Find total amount
  const totalMatch = text.match(/(?:TOTAL|IMPORTE|SUMA|PAGAR)[:\s]*(\d+[.,]\d{2})/i);
  if (totalMatch) {
    result.amount = parseFloat(totalMatch[1].replace(',', '.'));
  } else {
    const priceMatches = text.match(/(\d+[.,]\d{2})/g);
    if (priceMatches) {
      const amounts = priceMatches.map((p) => parseFloat(p.replace(',', '.')));
      result.amount = Math.max(...amounts);
    }
  }

  // Find date with separators: dd/mm/yyyy
  const dateMatch = text.match(/(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/);
  if (dateMatch) {
    const [, day, month, year] = dateMatch;
    const fullYear = year.length === 2 ? `20${year}` : year;
    result.date = `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${fullYear}`;
  } else {
    const compact8 = text.match(/\b(\d{2})(\d{2})(\d{4})\b/);
    if (compact8) {
      const [, d, m, y] = compact8;
      const di = parseInt(d), mi = parseInt(m);
      if (di >= 1 && di <= 31 && mi >= 1 && mi <= 12) result.date = `${d}/${m}/${y}`;
    }
    if (!result.date) {
      const compact6 = text.match(/\b(\d{2})(\d{2})(\d{2})\b/);
      if (compact6) {
        const [, d, m, yy] = compact6;
        const di = parseInt(d), mi = parseInt(m);
        if (di >= 1 && di <= 31 && mi >= 1 && mi <= 12) result.date = `${d}/${m}/20${yy}`;
      }
    }
  }

  // First real line = merchant
  const lines = text.split('\n').filter((l) => l.trim().length > 2);
  if (lines.length > 0) result.description = lines[0].trim().substring(0, 60);

  // Extract line items as concept
  result.concept = extractLineItems(text);

  return result;
}

function extractLineItems(text: string): string | undefined {
  const skipPatterns = [
    /^(telf|fax|cif|nif|email|web|http|www|calle|avda|plaza|pol|cp|\d{5})/i,
    /^(ticket|factura|albar|fecha|hora|cajero|caja|operador|ref|num)/i,
    /^(total|importe|subtotal|iva|igic|base|descuento|dto|pagar|cambio|efectivo|tarjeta)/i,
    /^(gracias|obrigado|thank|bienvenid|visitenos)/i,
  ];
  const itemLines: string[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line.length < 4) continue;
    if (!/[a-záéíóúüñA-ZÁÉÍÓÚÜÑ]{3,}/.test(line)) continue;
    if (!/\d+[.,]\d{2,3}/.test(line) && !/\d{2,}/.test(line)) continue;
    if (skipPatterns.some((p) => p.test(line))) continue;
    const textPart = line
      .replace(/^\s*\w{0,6}\d+\s+/g, '')
      .replace(/\s+\d+[.,]\d{2,3}\s*$/g, '')
      .replace(/\s+\d+[.,]\d{3,}\s*/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (textPart.length >= 3 && /[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ]{3,}/.test(textPart)) {
      itemLines.push(textPart);
    }
  }
  if (itemLines.length === 0) return undefined;
  const deduped = itemLines.filter((line, i) => i === 0 || line !== itemLines[i - 1]);
  return deduped.slice(0, 5).join(', ');
}
