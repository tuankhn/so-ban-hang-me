# Design System — Sổ Bán Hàng Của Mẹ

## 1. Visual World & Operating Context

- **Mode:** Operate (mobile-first PWA workspace for an agricultural supply shop).
- **Physical Scene:** Used one-handed on an iPhone in bright indoor/outdoor daylight at a Southern Vietnamese durian-fertilizer and plant-protection shop.
- **Core Direction:** *Sunlit Agricultural Supply Counter Ledger* — warm paper ground, crisp white product tally cards, high-contrast forest green primary controls, and traditional ruled serif paper invoice previews.

## 2. Color Tokens (`src/app/globals.css`)

| Role | Token | Value | Purpose |
|---|---|---|---|
| Canvas Ground | `--bg-canvas` | `#FAF8F4` | Warm sunlit paper background reducing glare outdoors |
| Card Surface | `--bg-surface` | `#FFFFFF` | Product tally cards, forms, modal sheets |
| Subtle Surface | `--bg-subtle` | `#F1EEE7` | Filter chips, neutral badges, recoverable Trash tray |
| Primary Tint | `--bg-tint-green` | `#EAF4EC` | Active navigation state, selected category pills |
| Warning Tint | `--bg-tint-amber` | `#FCF2E3` | First-time Supabase SQL setup notice |
| Danger Tint | `--bg-tint-danger` | `#FDECEC` | Soft-delete hover/action highlight |
| Primary Ink | `--text-primary` | `#151B16` | Headings, product names, totals (>13:1 contrast) |
| Secondary Ink | `--text-secondary` | `#3E4B41` | Units, metadata, helper labels (>7.5:1 contrast) |
| Muted Ink | `--text-muted` | `#566359` | Placeholders and secondary notes (>5.2:1 contrast) |
| Primary Brand | `--color-primary` | `#14532D` | Primary CTAs, `+` steppers, price emphasis |
| Primary Hover | `--color-primary-hover` | `#0E3E21` | Pressed/hover state for primary buttons |
| Harvest Amber | `--color-amber` | `#9A4406` | Cart count badge, per-order price override note |
| Danger | `--color-danger` | `#B91C1C` | Move-to-trash actions & inline validation errors |
| Subtle Border | `--border-subtle` | `#DDD7CB` | Card & table structural hairlines |
| Strong Border | `--border-strong` | `#8F9C92` | Form input borders (>= 3:1 non-text contrast) |

## 3. Typography

- **Interface Voice (`--font-sans`):** `Be Vietnam Pro` (400, 500, 600, 700) — engineered specifically for stacked Vietnamese diacritics (`ệ`, `ử`, `ẫ`, `đ`) at compact mobile sizes.
- **Paper Invoice Voice (`--font-serif`):** `Noto Serif` (400, 600, 700, italic) — authentic printed Vietnamese receipt aesthetic matching traditional 10-row *HÓA ĐƠN BÁN HÀNG* stationery.
- **Numerals:** `font-variant-numeric: tabular-nums` enforced across all prices, quantities, line totals, and invoice numbers.
- **Form Input Sizing:** Minimum `1rem` (`16px`) on every `<input>`, `<select>`, and `<textarea>` so iOS Safari never triggers viewport auto-zoom on focus.

## 4. Component & Interaction Rules

1. **Forgiving Touch Targets:** Minimum `48px` (`52px` on `pointer: coarse`) height/width on all buttons, steppers, tabs, and inputs.
2. **Zero Destructive Controls on Register:** The `Tính tiền` screen contains only tallying, search, and temporary per-order price/quantity adjustments—never catalog deletion.
3. **Recoverable Soft-Delete Pattern:** Deleting a product or past invoice marks `isDeleted = true` with an immediate *Hoàn tác ngay* toast and stores it in a recoverable *Thùng rác* tray.
4. **Native Top-Layer Overlays:** Modal sheets use native `<dialog>` opened via `showModal()` with `overscroll-behavior: contain`, `closedby` progressive enhancement, and coordinate-checked backdrop dismissal fallback for Safari.
5. **iOS Safe Areas:** Fixed top header and bottom 4-tab bar respect `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`, paired with `scroll-padding-bottom` on `<html>`.
