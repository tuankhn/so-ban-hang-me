# Sổ Bán Hàng Của Mẹ Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a sunlit, high-contrast iOS-ready Next.js PWA for managing agricultural product photos/prices, tallying orders with forgiving touch controls, syncing safely with Supabase + IndexedDB (with soft-delete recovery), and exporting traditional Vietnamese 10-row "HÓA ĐƠN BÁN HÀNG" PDFs.

**Architecture:** Client-responsive Next.js App Router PWA backed by a dual-layer repository (`IndexedDB` local cache + `Supabase` Postgres & Storage sync queue) so every read/write succeeds instantaneously offline or prior to first-time DDL execution. Pure TypeScript domain modules handle Vietnamese diacritic search, integer-safe decimal quantity arithmetic, Vietnamese currency-to-words conversion, and `pdfmake` Unicode PDF generation.

**Tech Stack:** Next.js (App Router, TypeScript, Tailwind CSS), `@supabase/supabase-js`, `pdfmake` (Unicode Vietnamese VFS), `lucide-react`, `vitest`.

**Spec:** `/Users/khangnguyen/.gemini/antigravity/brain/73527e7c-abaf-4198-a698-db93ab060f65/design.md`

## Global Constraints

- Target primary device: iOS Safari & iOS Home Screen PWA (375px–430px portrait + desktop responsive), respecting `100dvh` and `env(safe-area-inset-*)`.
- Form inputs MUST stay `>= 16px` (`1rem`) so iOS Safari never auto-zooms on focus; touch targets `>= 48px` (`52px` on coarse pointers).
- Zero emojis as structural icons; use consistent `lucide-react` vector icons with `aria-hidden="true"` alongside text and explicit `aria-label` on icon-only buttons.
- Register (`Tính tiền`) screen MUST NOT contain any button that deletes a product from the catalog.
- All product and invoice deletions MUST be soft deletes (`isDeleted: true`, `deletedAt` timestamp) recoverable from Trash (*Thùng rác*).
- Exported PDF MUST match the traditional 5-column Vietnamese "HÓA ĐƠN BÁN HÀNG" form: shop block top-left, invoice title + business line top-right, optional customer name/address with dotted leaders when blank, `STT | TÊN HÀNG | SỐ LƯỢNG | ĐƠN GIÁ | THÀNH TIỀN` padded to at least 10 rows (`1..10`) plus `CỘNG` row, Vietnamese `Thành tiền` in words, `Ngày ... tháng ... năm ...`, and `KHÁCH HÀNG` / `NGƯỜI BÁN HÀNG` signatures.
- App MUST NOT crash or block if Supabase tables are not yet created; it operates seamlessly on local IndexedDB and surfaces a 1-tap SQL setup copy helper in the Shop tab.

## Review Focus

1. **Fractional fertilizer/pesticide quantities (`0.5` kg or `0.25` lít) × unit price:** Floating-point multiplication (`0.3 * 35000`) must round cleanly to integer VND (`10500`), never leaking decimals into totals or Vietnamese words.
2. **Vietnamese number-to-words grammar edge cases (`105.000`, `215.000`, `221.000`, `1.000.005.000`, `0`):** Must apply `lẻ`, `mười lăm`, `mươi mốt`, and `không trăm` accurately without trailing garbage when lower groups are zero.
3. **Vietnamese `đ/Đ` and stacked diacritics in search (`Phân Đạm Phú Mỹ`, `Thuốc trừ bệnh`):** NFD normalization alone leaves `đ/Đ` untouched; search normalizer must explicitly map `đ/Đ -> d` so typing `"dam phu my"` matches `"Đạm Phú Mỹ"`.
4. **Invoices with `0` Blank Customer Fields vs `> 10` Line Items:** Blank customer name/address must render dotted leaders (`................`) rather than `"undefined"` or empty gaps, and `12` line items must render all `12` numbered rows without truncating at `10`.
5. **Supabase uninitialized schema (`PGRST205` / `42P01`) during product creation or soft-delete:** Repository must catch missing-table responses, preserve local IndexedDB state + sync queue, and mark status `'needs_setup'` without throwing unhandled promise rejections.

---

### Task 1: Scaffold Next.js PWA, Test Runner & Supabase SQL Schema

**Files:**
- Create: `package.json`, `tsconfig.json`, `vitest.config.ts`, `next.config.ts`, `.env.local`, `.env.example`
- Create: `supabase/schema.sql`, `src/lib/supabase/schema-sql.ts`, `src/lib/supabase/client.ts`
- Create: `src/types/shop.ts`, `src/app/manifest.ts`, `public/icon.svg`
- Test: `src/lib/supabase/__tests__/schema-sql.test.ts`

**Interfaces:**
- Produces:
  - `src/types/shop.ts`: `ProductCategory` (`'phan-bon' | 'thuoc-sau-rieng' | 'hang-khac'`), `Product`, `CartItem`, `InvoiceItem`, `Invoice`, `ShopSettings`, `SyncState`
  - `SUPABASE_SETUP_SQL: string` in `src/lib/supabase/schema-sql.ts`
  - `getSupabaseClient(): SupabaseClient | null` in `src/lib/supabase/client.ts`

- [ ] **Step 1: Scaffold project & install dependencies (`next`, `react`, `react-dom`, `@supabase/supabase-js`, `lucide-react`, `pdfmake`, `@types/pdfmake`, `vitest`, `tailwindcss`)**
- [ ] **Step 2: Write failing test `src/lib/supabase/__tests__/schema-sql.test.ts` asserting `SUPABASE_SETUP_SQL` defines tables `shop_settings`, `products`, `invoices`, soft-delete columns `is_deleted`/`deleted_at`, and storage bucket `product-images`**
- [ ] **Step 3: Run `npx vitest run src/lib/supabase/__tests__/schema-sql.test.ts` and verify RED**
- [ ] **Step 4: Implement `src/types/shop.ts`, `supabase/schema.sql`, `src/lib/supabase/schema-sql.ts`, `src/lib/supabase/client.ts`, `.env.local`, and `src/app/manifest.ts`**
- [ ] **Step 5: Run `npx vitest run` and verify GREEN, then commit**

---

### Task 2: Vietnamese Money-to-Words, Diacritic Search & Cart Math Engine

**Files:**
- Create: `src/lib/vietnamese.ts`, `src/lib/cart.ts`
- Test: `src/lib/__tests__/vietnamese.test.ts`, `src/lib/__tests__/cart.test.ts`

**Interfaces:**
- Consumes: `Product`, `CartItem`, `InvoiceItem` from `src/types/shop.ts`
- Produces:
  - `formatVnd(amount: number): string`
  - `formatQuantity(qty: number): string`
  - `readVietnameseMoney(amount: number): string`
  - `normalizeVietnameseSearch(input: string): string`
  - `matchesProductSearch(product: Pick<Product, 'name' | 'category' | 'unit'>, query: string): boolean`
  - `upsertCartItem(items: CartItem[], product: Product, deltaQty: number): CartItem[]`
  - `setCartQuantity(items: CartItem[], productId: string, quantity: number): CartItem[]`
  - `setCartUnitPrice(items: CartItem[], productId: string, unitPrice: number): CartItem[]`
  - `computeLineTotal(quantity: number, unitPrice: number): number`
  - `computeCartTotal(items: CartItem[]): number`

- [ ] **Step 1: Write failing tests in `src/lib/__tests__/vietnamese.test.ts` and `src/lib/__tests__/cart.test.ts` covering all 3 Review Focus cases (`đ/Đ` search, `lẻ/mốt/lăm/không trăm` money grammar, fractional `0.3 * 35000` rounding, per-order price override)**
- [ ] **Step 2: Run `npx vitest run` and verify RED**
- [ ] **Step 3: Implement `src/lib/vietnamese.ts` and `src/lib/cart.ts`**
- [ ] **Step 4: Run `npx vitest run` and verify GREEN, then commit**

---

### Task 3: Dual-Layer Offline-First Repository (IndexedDB + Supabase + Soft Delete) & Image Compressor

**Files:**
- Create: `src/lib/storage/local-db.ts`, `src/lib/storage/seed-data.ts`, `src/lib/storage/repository.ts`, `src/lib/image-compress.ts`
- Test: `src/lib/storage/__tests__/repository.test.ts`

**Interfaces:**
- Consumes: `Product`, `Invoice`, `ShopSettings`, `SyncState` from `src/types/shop.ts`; `getSupabaseClient` from `src/lib/supabase/client.ts`
- Produces:
  - `createShopRepository(deps?: { supabase?: RemoteAdapter | null; storage?: LocalStoreAdapter })` with methods:
    - `loadInitialState(): Promise<{ settings: ShopSettings; products: Product[]; invoices: Invoice[]; syncState: SyncState }>`
    - `saveProduct(input: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'isDeleted' | 'deletedAt'> & { id?: string }): Promise<Product>`
    - `softDeleteProduct(id: string): Promise<void>`
    - `restoreProduct(id: string): Promise<void>`
    - `saveInvoice(input: Omit<Invoice, 'id' | 'createdAt' | 'isDeleted' | 'deletedAt'>): Promise<Invoice>`
    - `softDeleteInvoice(id: string): Promise<void>`
    - `restoreInvoice(id: string): Promise<void>`
    - `saveSettings(settings: ShopSettings): Promise<ShopSettings>`
    - `syncNow(): Promise<SyncState>`
    - `exportBackupJson(): Promise<string>` / `importBackupJson(raw: string): Promise<void>`
  - `compressProductImage(file: File, maxDimension?: number): Promise<{ blob: Blob; dataUrl: string }>`

- [ ] **Step 1: Write failing tests in `src/lib/storage/__tests__/repository.test.ts` verifying soft-delete + restore, uninitialized Supabase `PGRST205` fallback to `'needs_setup'` without data loss, and cloud-to-local merge**
- [ ] **Step 2: Run `npx vitest run` and verify RED**
- [ ] **Step 3: Implement `local-db.ts`, `seed-data.ts`, `repository.ts`, and `image-compress.ts`**
- [ ] **Step 4: Run `npx vitest run` and verify GREEN, then commit**

---

### Task 4: Traditional Vietnamese "HÓA ĐƠN BÁN HÀNG" PDF Builder & Share Helper

**Files:**
- Create: `src/lib/pdf/invoice-doc.ts`, `src/lib/pdf/export-pdf.ts`
- Test: `src/lib/pdf/__tests__/invoice-doc.test.ts`

**Interfaces:**
- Consumes: `Invoice`, `ShopSettings` from `src/types/shop.ts`; `formatVnd`, `formatQuantity`, `readVietnameseMoney` from `src/lib/vietnamese.ts`
- Produces:
  - `buildInvoiceDocDefinition(invoice: Invoice, settings: ShopSettings): TDocumentDefinitions`
  - `generateInvoicePdfBlob(invoice: Invoice, settings: ShopSettings): Promise<Blob>`
  - `buildInvoiceFilename(invoice: Invoice): string`
  - `shareOrDownloadInvoicePdf(invoice: Invoice, settings: ShopSettings): Promise<'shared' | 'downloaded'>`

- [ ] **Step 1: Write failing tests in `src/lib/pdf/__tests__/invoice-doc.test.ts` asserting minimum 10 numbered rows when invoice has 3 items, full 12 rows when invoice has 12 items, dotted leaders when customer fields are blank, `CỘNG` row total, Vietnamese amount-in-words, and valid `%PDF-` binary output with Vietnamese diacritics**
- [ ] **Step 2: Run `npx vitest run` and verify RED**
- [ ] **Step 3: Implement `src/lib/pdf/invoice-doc.ts` and `src/lib/pdf/export-pdf.ts` using `pdfmake` Unicode VFS**
- [ ] **Step 4: Run `npx vitest run` and verify GREEN, then commit**

---

### Task 5: Sunlit Agricultural Ledger UI (4 Tabs, Native `<dialog>` Modals & Live Paper Preview)

**Files:**
- Create: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`
- Create: `src/components/ModalDialog.tsx`, `src/components/BottomTabBar.tsx`, `src/components/InvoicePaperPreview.tsx`
- Create: `src/components/PosRegisterTab.tsx`, `src/components/CatalogTab.tsx`, `src/components/InvoiceHistoryTab.tsx`, `src/components/ShopSettingsTab.tsx`
- Test: `src/components/__tests__/register-safety.test.tsx`

**Interfaces:**
- Consumes: Repository, Cart engine, Vietnamese helpers, Image compressor, PDF exporter

- [ ] **Step 1: Write failing test `src/components/__tests__/register-safety.test.tsx` verifying `PosRegisterTab` renders products, increments cart quantities, updates total, and renders zero catalog-deletion controls**
- [ ] **Step 2: Run `npx vitest run` and verify RED**
- [ ] **Step 3: Implement semantic design tokens in `src/app/globals.css` (`Be Vietnam Pro` + `Noto Serif`, sunlit warm ledger palette, `tabular-nums`, `<dialog>` top-layer scroll containment + Safari `closedby="any"` light-dismiss fallback, safe-area utilities) and all 4 tab components**
- [ ] **Step 4: Run `npx vitest run` and `npm run build` to verify TypeScript + production bundle GREEN, then commit**

---

### Task 6: Visual Verification, Impeccable Detector, `DESIGN.md` & Independent Code Review

**Files:**
- Create: `DESIGN.md`, `README.md`

- [ ] **Step 1: Run `impeccable detect --json` on built source files and resolve any mechanical findings**
- [ ] **Step 2: Start Next.js server, verify desktop & mobile (390×844 iPhone viewport) UI, product creation, cart math, soft-delete + Trash restore, and PDF export in real browser**
- [ ] **Step 3: Document the built visual system in `DESIGN.md` and setup instructions in `README.md`**
- [ ] **Step 4: Run full test suite (`npx vitest run`), production build (`npm run build`), and dispatch a fresh code-reviewer subagent to audit the git diff against spec & Review Focus**
