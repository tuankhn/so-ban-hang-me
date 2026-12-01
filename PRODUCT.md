# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: Next.js App Router (TypeScript, Tailwind CSS) PWA connected to Supabase Postgres & Storage (`NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) with local IndexedDB offline-first cache and client-side Unicode Vietnamese PDF generation.

## Users

- **Primary user:** Vietnamese shop owner (mother) running a home-based agricultural supply shop selling durian fertilizers, plant protection products (thuốc BVTV cho sầu riêng), and resold retail goods. Uses an iPhone (iOS Safari / Home Screen PWA) in bright warehouse/shop daylight, values large legible text, forgiving controls, and visual product recognition.
- **Secondary user:** Her son (remote helper) who opens the same web app from laptop or phone to help add products, adjust prices, or restore accidentally deleted items.

## Product Purpose

Replaces manual typing of paper sales invoices with a fast mobile-first register and catalog app: store product photos and prices once, tap quantities to compute accurate totals, and export/share a traditional Vietnamese "HÓA ĐƠN BÁN HÀNG" PDF via Zalo, Files, or AirPrint in seconds without risking accidental data loss.

## Positioning

Combines visual tap-to-count agricultural POS with an exact traditional Vietnamese 10-row lined "HÓA ĐƠN BÁN HÀNG" PDF generator (complete with automatic Vietnamese amount-in-words) and dual-layer accidental-deletion protection (no delete actions on the register screen + cloud-backed soft-delete trash bin + offline IndexedDB sync).

## Operating Context

Used one-handed or on a counter on an iPhone in bright indoor/outdoor light at a farm-supply shop in Vietnam. Customers (durian orchard owners and neighbors) buy multiple bags/bottles of fertilizer and pesticides, occasionally negotiate slight per-order price adjustments, and receive printed or Zalo-shared receipts matching the familiar paper invoice form. Network connectivity in storage areas may be spotty.

## Capabilities and Constraints

- Capture product photos directly from iPhone camera or library, auto-compressing on client (~600px, ~50–80KB) before storing.
- Fast search (Vietnamese accent-insensitive) and category filtering (*Phân bón*, *Thuốc sầu riêng*, *Hàng khác*).
- Tap `+`/`-` or enter exact/decimal quantities (`0.5`, `20`), plus optional per-invoice unit price override without mutating catalog price.
- Generate real `.pdf` files matching the uploaded paper invoice template (`TÊN CỬA HÀNG`, `Địa chỉ`, `ĐT`, `HÓA ĐƠN BÁN HÀNG`, `Mặt hàng bán`, customer fields with dotted leaders when blank, 5-column table `STT | TÊN HÀNG | SỐ LƯỢNG | ĐƠN GIÁ | THÀNH TIỀN` padded to at least 10 rows + `CỘNG` row, Vietnamese `Thành tiền` in words, date line, `KHÁCH HÀNG` / `NGƯỜI BÁN HÀNG` signatures) and share via iOS Web Share API (`navigator.share`).
- Persist to Supabase (`https://eodzpxedoizzazkxuovh.supabase.co`) + local IndexedDB fallback so the app works immediately even before first-time SQL table setup or while offline, with 1-tap SQL setup copy in the shop settings tab and soft-delete recovery (*Thùng rác*).

## Evidence on Hand

- Reference paper invoice template provided by user (`HÓA ĐƠN BÁN HÀNG` 10-row layout).
- Live Supabase project URL and publishable key provided by user.
- No existing brand logo; shop name, address, and phone are user-configurable in the app with sensible Vietnamese agricultural shop defaults until edited.

## Product Principles

1. **Zero fear of mistakes:** Never expose destructive catalog actions during checkout, and make every deletion reversible with one tap.
2. **Daylight clarity for older eyes:** Prioritize high-contrast Vietnamese typography, unmistakable touch targets, and real product photos over dense chrome.
3. **Paper-faithful output, mobile-native speed:** Keep tapping as effortless as a calculator while producing a PDF indistinguishable from a carefully typed Vietnamese invoice form.
4. **Offline resilience first:** Every action succeeds locally right away and syncs to Supabase seamlessly.

## Accessibility & Inclusion

Designed for an older adult on iOS touch screens under bright ambient light: minimum 48px touch targets (52px on coarse pointers), >= 4.5:1 text contrast (aiming >= 7:1 for prices and names), >= 16px form inputs to prevent iOS Safari auto-zoom, tabular numerals for all currency/quantity columns, and visible Vietnamese labels on every control and navigation item.
