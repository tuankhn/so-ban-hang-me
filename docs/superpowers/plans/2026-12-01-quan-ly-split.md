# Tách Trang Quản Lý `/quan-ly` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Simplify `/` into a jargon-free 3-tab interface for Mom (`Tính tiền`, `Sản phẩm`, `Hoá đơn cũ`) and provide a clean `/quan-ly` single-page dashboard for shop header settings, trash recovery, JSON backup, and Supabase sync.

**Architecture:** Shared `createShopRepository` backs both `/` (`src/app/page.tsx`) and `/quan-ly` (`src/app/quan-ly/page.tsx`). `BottomTabBar` reduces to 3 tabs; `AdminDashboard` consolidates `ShopSettingsTab` + soft-delete recovery trays.

**Tech Stack:** Next.js App Router, TypeScript, Tailwind CSS, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-01-quan-ly-split-design.md`

## Global Constraints
- `/` MUST NOT render technical jargon (`Supabase`, `SQL`, `.json`, `Chờ tạo bảng`) or a 4th `Cửa hàng` tab.
- `/quan-ly` MUST remain clean, single-column scannable, and support editing shop header info, restoring soft-deleted products/invoices, exporting/importing `.json` backups, and syncing Supabase.

---

### Task 1: Simplify Mom's `/` Surface (3 Tabs, Zero Technical Jargon) & Add `/quan-ly` Admin Page

**Files:**
- Modify: `src/components/BottomTabBar.tsx`, `src/components/CatalogTab.tsx`, `src/components/InvoiceHistoryTab.tsx`, `src/app/page.tsx`
- Create: `src/components/AdminManageView.tsx`, `src/app/quan-ly/page.tsx`
- Test: `src/components/__tests__/mom-and-admin-split.test.tsx`

- [ ] **Step 1: Write failing test `src/components/__tests__/mom-and-admin-split.test.tsx`**
- [ ] **Step 2: Run `npx vitest run` to verify RED**
- [ ] **Step 3: Implement 3-tab `BottomTabBar`, simplified `CatalogTab` / `InvoiceHistoryTab` / `HomePage`, and `AdminManageView` + `src/app/quan-ly/page.tsx`**
- [ ] **Step 4: Run `npx vitest run`, `impeccable detect --json`, and `npm run build` to verify GREEN, then commit**
