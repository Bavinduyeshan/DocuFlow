FROM ubuntu:24.04
RUN apt-get update && apt-get install -y --no-install-recommends libreoffice-writer libreoffice-calc libreoffice-impress libreoffice-draw zip poppler-utils tesseract-ocr tesseract-ocr-eng fonts-liberation && rm -rf /var/lib/apt/lists/*
COPY convert.sh /convert.sh
RUN chmod +x /convert.sh
