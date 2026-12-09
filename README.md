# Adam Neuetalia – Website Design (clickable prototype)

Design prototype for the new Shopify store of **Adam Neuetalia – Floristik & Geschenke**
(German, English, Arabic RTL). This repo is ready for **GitHub Pages**: `index.html` is in the root.

## Publish on GitHub Pages

1. Put all files of this folder in the **root** of the repository (so `index.html` is next to this README) and push.
2. Repository → **Settings → Pages** → Source: *Deploy from a branch* → Branch `main`, folder `/ (root)` → Save.
3. After about a minute the site is live at `https://<user>.github.io/<repo>/`.

Use the dark **"Seiten"** button at the bottom left to jump between all screens.

## Pages

| File | Screen |
|---|---|
| `index.html` | Home page (German) |
| `ar.html` | Home page (Arabic, RTL) |
| `mobile.html` | Home page, mobile view |
| `collection.html` | Category page with filters |
| `product.html` | Product page with live personalization |
| `cart.html` | Cart (with empty state) |
| `checkout.html` | Checkout (Shopify checkout branding) |
| `confirmation.html` | Order confirmation |
| `login.html` | Login / register |
| `account.html` | Account: orders, wishlist, dates, addresses, password |
| `404.html` | Not-found page (GitHub Pages also uses it for wrong links) |

## How it works

- Each page holds its design as an HTML `<template>` plus a small logic class; `dc-lite.js` (≈200 lines, no
  dependencies) renders it and handles clicks, state and the live preview.
- `assets/` – logo and product illustrations (placeholders until the real product photos arrive).
- `design-source/` – the original design files from the Claude design canvas, kept for reference.
- All motion is CSS only and switches off when the visitor prefers reduced motion.
- This is a **design prototype**, not the Shopify theme. The final store will be built as a Shopify theme
  from this design.

## Design tokens

Primary pink `#B8336A` (hover `#9C2A59`) · dark pink `#8A2752` · light pinks `#F9E4EC`, `#F3E6EB` ·
ink `#1E1B1D` · grey text `#5F5A5D` · light greys `#F7F4F3`, `#EEEAE9` · borders `#ECE8E7`.
Fonts: Fraunces + Inter (Latin), IBM Plex Sans Arabic + Amiri (Arabic).
