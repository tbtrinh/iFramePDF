# iFrame PDF Demo

Parent **shell** page embeds **Webapp 1** in an iframe. Webapp 1 opens a **local PDF** in a modal using PDF.js's built-in `PDFViewer` (pages, text layer, and annotation/link layer). Links inside the PDF open the images route *inside the modal* (iframe and parent stay put). A “Return to PDF” control reopens the PDF and restores the previous page.

## Run

```bash
npm install
npm start
```

Then open http://localhost:3000/shell/

- PDF file: `webapp1/pdf/sample.pdf` (generated on start from `scripts/generate-pdf.mjs`)
- Images: `webapp1/images/`

## Flow

1. Shell loads Webapp 1 in an iframe  
2. Click **Open sample PDF** → modal + PDF.js renders `./pdf/sample.pdf`  
3. Click the green link in the PDF → modal swaps to the images route  
4. Click **Return to PDF** → PDF loads in the modal again  
