#!/bin/sh
# usage: convert.sh SRC DST IN OUT   (runs inside the sandbox: no network, read-only root)
set -e
SRC=$1; DST=$2; IN=$3; OUT=$4
office() { soffice --headless --convert-to "$DST" --outdir /tmp "$IN" >/dev/null 2>&1; mv "/tmp/in.$DST" "$OUT"; }
case "$SRC:$DST" in
  pdf:txt)
    pdftotext -layout "$IN" "$OUT"
    if [ "$(wc -c < "$OUT")" -lt 20 ]; then  # no text layer: scanned PDF, fall back to OCR (first 50 pages)
      pdftoppm -png -r 200 -l 50 "$IN" /tmp/p; : > "$OUT"
      for f in /tmp/p*.png; do tesseract "$f" stdout >> "$OUT" 2>/dev/null; done
    fi ;;
  pdf:xlsx)  # digital PDFs: split text columns on runs of spaces, then import as CSV
    sh "$0" pdf txt "$IN" /tmp/t.txt
    awk '{gsub(/"/,"\"\""); n=split($0,a,/  +/); l=""; for(i=1;i<=n;i++) l=l (i>1?",":"") "\"" a[i] "\""; print l}' /tmp/t.txt > /tmp/in.csv
    soffice --headless --convert-to xlsx --outdir /tmp /tmp/in.csv >/dev/null 2>&1; mv /tmp/in.xlsx "$OUT" ;;
  pdf:pptx) soffice --headless --infilter="impress_pdf_import" --convert-to pptx --outdir /tmp "$IN" >/dev/null 2>&1; mv /tmp/in.pptx "$OUT" ;;
  pdf:zip) pdftoppm -png -r 120 -l 50 "$IN" /tmp/page; zip -qj "$OUT" /tmp/page*.png ;;
  pdf:png) pdftoppm -png -singlefile -r 150 "$IN" "${OUT%.png}" ;;
  pdf:docx) sh "$0" pdf txt "$IN" /tmp/t.txt; cp /tmp/t.txt /tmp/in.txt; soffice --headless --convert-to docx --outdir /tmp /tmp/in.txt >/dev/null 2>&1; mv /tmp/in.docx "$OUT" ;;
  png:txt|jpg:txt|jpeg:txt) tesseract "$IN" "${OUT%.txt}" 2>/dev/null ;;
  png:pdf|jpg:pdf|jpeg:pdf) tesseract "$IN" "${OUT%.pdf}" pdf 2>/dev/null ;;
  doc:*|docx:*|xls:*|xlsx:*|ppt:*|pptx:*|odt:*|rtf:*|csv:*|txt:*|html:*) office ;;
  *) echo "unsupported: $SRC to $DST" >&2; exit 2 ;;
esac
