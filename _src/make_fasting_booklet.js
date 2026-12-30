#!/usr/bin/env node
/* Writes assets/pdf/fasting-guide-booklet.pdf from the built /fasting/booklet/ page.
   Run after build.py (needs Node with Playwright):  node _src/make_fasting_booklet.js
   Without Node: open /fasting/booklet/ in Chrome, Print, "Save as PDF". */
const path = require("path");
const { chromium } = require("playwright");
(async () => {
  const root = path.resolve(__dirname, "..");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto("file://" + path.join(root, "fasting/booklet/index.html"), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const out = path.join(root, "assets/pdf/fasting-guide-booklet.pdf");
  await page.pdf({ path: out, preferCSSPageSize: true, printBackground: true });
  await browser.close();
  console.log("wrote", path.relative(root, out));
})();
