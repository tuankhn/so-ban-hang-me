import type { TDocumentDefinitions, TableCell } from 'pdfmake/interfaces';
import {
  formatQuantity,
  formatVnd,
  normalizeVietnameseSearch,
  readVietnameseMoney,
} from '@/lib/vietnamese';
import type { Invoice, ShopSettings } from '@/types/shop';

export function formatVietnameseDateLine(isoDate: string): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = String(now.getFullYear());
    return `Ngày ${dd} tháng ${mm} năm ${yyyy}`;
  }
  return `Ngày ${match[3]} tháng ${match[2]} năm ${match[1]}`;
}

export function buildInvoiceFilename(invoice: Invoice): string {
  const rawCustomer = invoice.customerName.trim();
  const cleanedSlug = rawCustomer
    ? normalizeVietnameseSearch(rawCustomer)
        .split(' ')
        .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
        .join('-')
        .replace(/[^a-zA-Z0-9-]/g, '')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
    : '';

  const finalSlug = cleanedSlug || invoice.invoiceNumber || 'Khach-le';
  const datePart = invoice.issuedDate || 'hom-nay';
  return `Hoa-don-${finalSlug}-${datePart}.pdf`;
}

export function buildInvoiceDocDefinition(
  invoice: Invoice,
  settings: ShopSettings
): TDocumentDefinitions {
  const shopTitle = (settings.shopName.trim() || 'TÊN CỬA HÀNG').toUpperCase();
  const shopAddress = settings.address.trim() || '............................................';
  const shopPhone = settings.phone.trim() || '................................................';
  const businessLine =
    settings.businessLine.trim() || 'Mặt hàng bán (Hoặc ngành nghề kinh doanh)';

  const customerNameDisplay = invoice.customerName.trim()
    ? `${invoice.customerName.trim()}${
        invoice.customerPhone?.trim() ? `   —   ĐT: ${invoice.customerPhone.trim()}` : ''
      }`
    : '....................................................................................................................';

  const customerAddressDisplay = invoice.customerAddress.trim()
    ? invoice.customerAddress.trim()
    : '...........................................................................................................................';

  const rowCount = Math.max(10, invoice.items.length);

  const headerRow: TableCell[] = [
    { text: 'STT', bold: true, alignment: 'center', margin: [0, 4, 0, 4] },
    { text: 'TÊN HÀNG', bold: true, alignment: 'center', margin: [0, 4, 0, 4] },
    { text: 'SỐ\nLƯỢNG', bold: true, alignment: 'center', margin: [0, 1, 0, 1] },
    { text: 'ĐƠN GIÁ', bold: true, alignment: 'center', margin: [0, 4, 0, 4] },
    { text: 'THÀNH TIỀN', bold: true, alignment: 'center', margin: [0, 4, 0, 4] },
  ];

  const itemRows: TableCell[][] = Array.from({ length: rowCount }, (_, idx) => {
    const item = invoice.items[idx];
    if (!item) {
      return [
        { text: String(idx + 1), alignment: 'center', margin: [0, 3, 0, 3] },
        { text: '', margin: [0, 3, 0, 3] },
        { text: '', alignment: 'center', margin: [0, 3, 0, 3] },
        { text: '', alignment: 'right', margin: [0, 3, 0, 3] },
        { text: '', alignment: 'right', margin: [0, 3, 0, 3] },
      ];
    }

    const qtyLabel = item.unit
      ? `${formatQuantity(item.quantity)} ${item.unit}`
      : formatQuantity(item.quantity);

    return [
      { text: String(idx + 1), alignment: 'center', margin: [0, 3, 0, 3] },
      { text: item.name, margin: [2, 3, 2, 3] },
      { text: qtyLabel, alignment: 'center', margin: [0, 3, 0, 3] },
      { text: formatVnd(item.unitPrice), alignment: 'right', margin: [0, 3, 2, 3] },
      {
        text: formatVnd(item.lineTotal),
        alignment: 'right',
        bold: true,
        margin: [0, 3, 2, 3],
      },
    ];
  });

  const totalRow: TableCell[] = [
    { text: '', margin: [0, 4, 0, 4] },
    { text: 'CỘNG', bold: true, alignment: 'center', margin: [0, 4, 0, 4] },
    { text: '', margin: [0, 4, 0, 4] },
    { text: '', margin: [0, 4, 0, 4] },
    {
      text: `${formatVnd(invoice.totalAmount)} đ`,
      bold: true,
      alignment: 'right',
      margin: [0, 4, 2, 4],
    },
  ];

  const moneyInWords =
    invoice.totalAmount > 0
      ? readVietnameseMoney(invoice.totalAmount)
      : '...................................................................................................................';

  return {
    pageSize: 'A4',
    pageMargins: [36, 34, 36, 36],
    defaultStyle: {
      font: 'Roboto',
      fontSize: 11,
      color: '#111111',
      lineHeight: 1.25,
    },
    content: [
      {
        columns: [
          {
            width: '46%',
            stack: [
              { text: shopTitle, bold: true, fontSize: 12, alignment: 'center', margin: [0, 0, 0, 5] },
              {
                text: [{ text: 'Địa chỉ: ', bold: true }, { text: shopAddress }],
                fontSize: 10.5,
                margin: [0, 0, 0, 3],
              },
              {
                text: [{ text: 'ĐT: ', bold: true }, { text: shopPhone }],
                fontSize: 10.5,
              },
            ],
          },
          {
            width: '54%',
            stack: [
              {
                text: 'HÓA ĐƠN BÁN HÀNG',
                bold: true,
                fontSize: 16,
                alignment: 'center',
                margin: [0, 0, 0, 5],
              },
              {
                text: businessLine,
                bold: true,
                fontSize: 10.5,
                alignment: 'center',
              },
            ],
          },
        ],
        columnGap: 14,
        margin: [0, 0, 0, 14],
      },
      {
        stack: [
          {
            text: [{ text: 'Tên khách hàng: ' }, { text: customerNameDisplay, bold: Boolean(invoice.customerName.trim()) }],
            margin: [0, 0, 0, 4],
          },
          {
            text: [{ text: 'Địa chỉ: ' }, { text: customerAddressDisplay }],
            margin: [0, 0, 0, 10],
          },
        ],
      },
      {
        table: {
          headerRows: 1,
          widths: [30, '*', 66, 80, 92],
          body: [headerRow, ...itemRows, totalRow],
        },
        layout: {
          hLineWidth: () => 0.8,
          vLineWidth: () => 0.8,
          hLineColor: () => '#141414',
          vLineColor: () => '#141414',
          paddingLeft: () => 5,
          paddingRight: () => 5,
          paddingTop: () => 3,
          paddingBottom: () => 3,
        },
        margin: [0, 0, 0, 12],
      },
      {
        text: [
          { text: 'Thành tiền: ' },
          { text: moneyInWords, italics: true, bold: invoice.totalAmount > 0 },
        ],
        margin: [0, 0, 0, invoice.note?.trim() ? 4 : 10],
      },
      ...(invoice.note?.trim()
        ? [
            {
              text: [{ text: 'Ghi chú: ', bold: true }, { text: invoice.note.trim() }],
              fontSize: 10.5,
              margin: [0, 0, 0, 10] as [number, number, number, number],
            },
          ]
        : []),
      {
        unbreakable: true,
        stack: [
          {
            text: formatVietnameseDateLine(invoice.issuedDate),
            alignment: 'right',
            italics: true,
            margin: [0, 0, 12, 12],
          },
          {
            columns: [
              {
                width: '50%',
                stack: [
                  { text: 'KHÁCH HÀNG', bold: true, alignment: 'center' },
                  { text: '(Ký, ghi rõ họ tên)', fontSize: 9.5, italics: true, alignment: 'center', color: '#444444' },
                ],
              },
              {
                width: '50%',
                stack: [
                  { text: 'NGƯỜI BÁN HÀNG', bold: true, alignment: 'center' },
                  { text: '(Ký, ghi rõ họ tên)', fontSize: 9.5, italics: true, alignment: 'center', color: '#444444' },
                  ...(settings.sellerName.trim()
                    ? [
                        {
                          text: settings.sellerName.trim(),
                          bold: true,
                          alignment: 'center' as const,
                          margin: [0, 46, 0, 0] as [number, number, number, number],
                        },
                      ]
                    : []),
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}

type PdfMakeInstance = {
  vfs?: Record<string, string>;
  addVirtualFileSystem?: (vfs: Record<string, string>) => void;
  createPdf: (docDefinition: TDocumentDefinitions) => {
    getBuffer: (cb: (buffer: Uint8Array) => void) => void;
    getBlob: (cb: (blob: Blob) => void) => void;
  };
};

let cachedPdfMake: PdfMakeInstance | null = null;

async function loadPdfMake(): Promise<PdfMakeInstance> {
  if (cachedPdfMake) return cachedPdfMake;

  const pdfMakeMod = await import('pdfmake/build/pdfmake');
  const vfsFontsMod = await import('pdfmake/build/vfs_fonts');

  const pdfMake = ((pdfMakeMod as { default?: unknown }).default ?? pdfMakeMod) as PdfMakeInstance;
  const rawVfs = (vfsFontsMod as { default?: unknown; pdfMake?: { vfs?: Record<string, string> } });
  const resolvedVfs = (rawVfs.pdfMake?.vfs ?? rawVfs.default ?? vfsFontsMod) as Record<string, string>;

  if (typeof pdfMake.addVirtualFileSystem === 'function') {
    pdfMake.addVirtualFileSystem(resolvedVfs);
  } else {
    pdfMake.vfs = resolvedVfs;
  }

  cachedPdfMake = pdfMake;
  return pdfMake;
}

export async function prewarmPdfEngine(): Promise<void> {
  await loadPdfMake();
}

export async function generateInvoicePdfBytes(
  invoice: Invoice,
  settings: ShopSettings
): Promise<Uint8Array> {
  const pdfMake = await loadPdfMake();
  const docDef = buildInvoiceDocDefinition(invoice, settings);
  return new Promise<Uint8Array>((resolve) => {
    pdfMake.createPdf(docDef).getBuffer((buffer) => {
      resolve(buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer));
    });
  });
}

export async function generateInvoicePdfBlob(
  invoice: Invoice,
  settings: ShopSettings
): Promise<Blob> {
  const bytes = await generateInvoicePdfBytes(invoice, settings);
  return new Blob([bytes.slice()], { type: 'application/pdf' });
}
