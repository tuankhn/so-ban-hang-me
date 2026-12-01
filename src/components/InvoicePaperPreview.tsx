'use client';

import React from 'react';
import { formatVietnameseDateLine } from '@/lib/pdf/invoice-doc';
import { formatQuantity, formatVnd, readVietnameseMoney } from '@/lib/vietnamese';
import type { Invoice, ShopSettings } from '@/types/shop';

interface InvoicePaperPreviewProps {
  invoice: Invoice;
  settings: ShopSettings;
}

export function InvoicePaperPreview({ invoice, settings }: InvoicePaperPreviewProps) {
  const rowCount = Math.max(10, invoice.items.length);
  const rows = Array.from({ length: rowCount }, (_, idx) => invoice.items[idx] ?? null);

  const shopTitle = (settings.shopName.trim() || 'TÊN CỬA HÀNG').toUpperCase();
  const businessLine =
    settings.businessLine.trim() || 'Mặt hàng bán (Hoặc ngành nghề kinh doanh)';

  return (
    <div className="print-invoice-root font-invoice-serif rounded-xl border border-[#2C2C2C] bg-white p-2.5 text-[#111111] shadow-sm sm:p-6">
      {/* Top 2-column traditional header */}
      <div className="grid grid-cols-1 gap-2 pb-2.5 sm:grid-cols-12 sm:gap-3 sm:pb-3">
        <div className="sm:col-span-5">
          <p className="text-center text-xs font-bold tracking-tight uppercase sm:text-base">
            {shopTitle}
          </p>
          <p className="mt-1 text-[11px] leading-snug sm:text-sm">
            <span className="font-bold">Địa chỉ: </span>
            {settings.address.trim() || '........................................'}
          </p>
          <p className="text-[11px] leading-snug sm:text-sm">
            <span className="font-bold">ĐT: </span>
            {settings.phone.trim() || '............................................'}
          </p>
        </div>

        <div className="text-center sm:col-span-7">
          <h2 className="text-base font-bold tracking-wide uppercase sm:text-xl">
            HÓA ĐƠN BÁN HÀNG
          </h2>
          <p className="mt-0.5 text-[11px] font-bold sm:text-sm">{businessLine}</p>
        </div>
      </div>

      {/* Customer lines */}
      <div className="space-y-1 pb-2 text-[11px] sm:text-sm">
        <p className="border-b border-dotted border-[#555555] pb-0.5">
          <span>Tên khách hàng: </span>
          <span className="font-semibold">
            {invoice.customerName.trim() || ''}
            {invoice.customerPhone?.trim() ? ` — ĐT: ${invoice.customerPhone.trim()}` : ''}
          </span>
        </p>
        <p className="border-b border-dotted border-[#555555] pb-0.5">
          <span>Địa chỉ: </span>
          <span>{invoice.customerAddress.trim() || ''}</span>
        </p>
      </div>

      {/* 5-column ruled table fitting 390px iPhone screen cleanly without sideways clipping */}
      <div role="region" aria-label="Bảng chi tiết hóa đơn bán hàng">
        <table className="w-full table-fixed border-collapse border border-[#141414] text-[10.5px] leading-tight sm:text-sm">
          <thead>
            <tr className="bg-[#F7F6F2] font-bold">
              <th className="w-[10%] border border-[#141414] px-0.5 py-1.5 text-center whitespace-nowrap sm:px-1.5">
                STT
              </th>
              <th className="w-[36%] border border-[#141414] px-1 py-1.5 text-center sm:px-2">
                TÊN HÀNG
              </th>
              <th className="w-[13%] border border-[#141414] px-0.5 py-1.5 text-center sm:w-[15%] sm:px-1.5">
                <span className="sm:hidden print:hidden">SL</span>
                <span className="hidden sm:inline print:inline">SỐ LƯỢNG</span>
              </th>
              <th className="w-[19%] border border-[#141414] px-1 py-1.5 text-center sm:px-2">
                ĐƠN GIÁ
              </th>
              <th className="w-[22%] border border-[#141414] px-1 py-1.5 text-center sm:w-[20%] sm:px-2">
                THÀNH TIỀN
              </th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((item, idx) => (
              <tr key={idx} className="min-h-6">
                <td className="border border-[#141414] px-0.5 py-1 text-center sm:px-1.5">
                  {idx + 1}
                </td>
                <td className="border border-[#141414] px-1 py-1 text-left break-words sm:px-2">
                  {item ? item.name : ''}
                </td>
                <td className="border border-[#141414] px-0.5 py-1 text-center sm:px-1.5">
                  {item
                    ? `${formatQuantity(item.quantity)}${item.unit ? ` ${item.unit}` : ''}`
                    : ''}
                </td>
                <td className="border border-[#141414] px-1 py-1 text-right sm:px-2">
                  {item ? formatVnd(item.unitPrice) : ''}
                </td>
                <td className="border border-[#141414] px-1 py-1 text-right font-semibold sm:px-2">
                  {item ? formatVnd(item.lineTotal) : ''}
                </td>
              </tr>
            ))}
            <tr className="bg-[#FAF9F5] font-bold">
              <td className="border border-[#141414] px-0.5 py-1.5" />
              <td className="border border-[#141414] px-1 py-1.5 text-center uppercase sm:px-2">
                CỘNG
              </td>
              <td className="border border-[#141414] px-0.5 py-1.5" />
              <td className="border border-[#141414] px-1 py-1.5" />
              <td className="tabular-nums border border-[#141414] px-1 py-1.5 text-right text-[11px] sm:px-2 sm:text-base">
                {formatVnd(invoice.totalAmount)} đ
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Amount in words + Date + Signatures */}
      <div className="mt-2.5 space-y-2 text-[11px] sm:mt-3 sm:text-sm">
        <p className="border-b border-dotted border-[#555555] pb-0.5">
          <span>Thành tiền: </span>
          <span className="font-semibold italic">
            {invoice.totalAmount > 0 ? readVietnameseMoney(invoice.totalAmount) : ''}
          </span>
        </p>

        {invoice.note?.trim() ? (
          <p>
            <span className="font-bold">Ghi chú: </span>
            <span>{invoice.note.trim()}</span>
          </p>
        ) : null}

        <p className="pt-1 text-right italic">{formatVietnameseDateLine(invoice.issuedDate)}</p>

        <div className="grid grid-cols-2 gap-3 pt-1.5 pb-8 text-center sm:gap-4 sm:pb-10">
          <div>
            <p className="font-bold uppercase">KHÁCH HÀNG</p>
            <p className="text-[10px] italic text-[#4A4A4A] sm:text-[11px]">(Ký, ghi rõ họ tên)</p>
          </div>
          <div>
            <p className="font-bold uppercase">NGƯỜI BÁN HÀNG</p>
            <p className="text-[10px] italic text-[#4A4A4A] sm:text-[11px]">(Ký, ghi rõ họ tên)</p>
            {settings.sellerName.trim() ? (
              <p className="mt-8 font-bold sm:mt-9">{settings.sellerName.trim()}</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
