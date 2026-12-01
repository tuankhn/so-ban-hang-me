import type { Invoice, ShopSettings } from '@/types/shop';
import { buildInvoiceFilename, generateInvoicePdfBlob } from './invoice-doc';

export type PdfActionOutcome = 'shared' | 'downloaded' | 'cancelled';

export async function shareOrDownloadInvoicePdf(
  invoice: Invoice,
  settings: ShopSettings,
  mode: 'share-first' | 'download-only' = 'share-first'
): Promise<PdfActionOutcome> {
  const blob = await generateInvoicePdfBlob(invoice, settings);
  const filename = buildInvoiceFilename(invoice);

  if (mode === 'share-first' && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const file = new File([blob], filename, { type: 'application/pdf' });
    const canShareFiles =
      typeof navigator.canShare === 'function' ? navigator.canShare({ files: [file] }) : false;

    if (canShareFiles) {
      try {
        await navigator.share({
          files: [file],
          title: `Hóa đơn bán hàng - ${invoice.customerName || 'Khách lẻ'}`,
        });
        return 'shared';
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return 'cancelled';
        }
        // Fall through to direct download if share fails for another reason
      }
    }
  }

  triggerBlobDownload(blob, filename);
  return 'downloaded';
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
