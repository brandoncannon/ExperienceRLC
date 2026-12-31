#!/usr/bin/env python3
"""Writes assets/pdf/fasting-guide-booklet-print-ready.pdf: the booklet's half-letter pages
placed two to a side on landscape letter paper, in the order that folds into a booklet.
Print it double-sided, flipping on the SHORT edge, then fold the stack in half and staple.
Run after make_fasting_booklet.js (needs pypdf):  python3 _src/impose_fasting_booklet.py"""
from pathlib import Path
from pypdf import PdfReader, PdfWriter, Transformation

ROOT = Path(__file__).resolve().parent.parent
src = PdfReader(ROOT / "assets/pdf/fasting-guide-booklet.pdf")
n = len(src.pages)
assert n % 4 == 0, f"{n} pages: a folded booklet needs a multiple of 4"
W, H = 396, 612  # half letter, in points
out = PdfWriter()


def side(left, right):
    sheet = out.add_blank_page(width=2 * W, height=H)
    sheet.merge_transformed_page(src.pages[left - 1], Transformation())
    sheet.merge_transformed_page(src.pages[right - 1], Transformation().translate(W, 0))


for i in range(n // 4):
    side(n - 2 * i, 1 + 2 * i)      # front of sheet i+1
    side(2 + 2 * i, n - 1 - 2 * i)  # back of sheet i+1
dest = ROOT / "assets/pdf/fasting-guide-booklet-print-ready.pdf"
out.write(dest)
print("wrote", dest.relative_to(ROOT), f"({n // 4} sheets, {n // 2} sides)")
