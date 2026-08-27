import {
  PDFDocument,
  PDFName,
  PDFString,
  StandardFonts,
  rgb,
} from "pdf-lib";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, "..", "webapp1", "pdf");
const outFile = path.join(outDir, "sample.pdf");

const LINK_URL = "http://localhost:3000/webapp1/images";

function addUriLink(pdfDoc, page, { x, y, width, height, url }) {
  const linkAnnotation = pdfDoc.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: [x, y, x + width, y + height],
    Border: [0, 0, 1],
    C: [0.04, 0.43, 0.31],
    A: {
      Type: "Action",
      S: "URI",
      URI: PDFString.of(url),
    },
  });

  const linkRef = pdfDoc.context.register(linkAnnotation);
  const existing = page.node.lookup(PDFName.of("Annots"));
  if (existing) {
    existing.push(linkRef);
  } else {
    page.node.set(PDFName.of("Annots"), pdfDoc.context.obj([linkRef]));
  }
}

async function createPdf() {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Page 1 — intro (no link)
  const page1 = pdfDoc.addPage([612, 792]);
  const { height } = page1.getSize();

  page1.drawText("Webapp 1 — Sample Document", {
    x: 56,
    y: height - 72,
    size: 22,
    font: bold,
    color: rgb(0.08, 0.16, 0.22),
  });

  page1.drawText("Page 1 of 2", {
    x: 56,
    y: height - 100,
    size: 12,
    font,
    color: rgb(0.35, 0.4, 0.45),
  });

  page1.drawText("This PDF is loaded from the local webapp1/pdf/ directory.", {
    x: 56,
    y: height - 140,
    size: 12,
    font,
    color: rgb(0.25, 0.3, 0.36),
  });

  page1.drawText("Scroll to page 2 to find the gallery link.", {
    x: 56,
    y: height - 170,
    size: 12,
    font,
    color: rgb(0.25, 0.3, 0.36),
  });

  // Page 2 — link lives here so restore-to-page-2 can be verified
  const page2 = pdfDoc.addPage([612, 792]);

  page2.drawText("Page 2 — Gallery link", {
    x: 56,
    y: height - 72,
    size: 22,
    font: bold,
    color: rgb(0.08, 0.16, 0.22),
  });

  page2.drawText(
    "Click the link below to open the images route inside the modal:",
    {
      x: 56,
      y: height - 120,
      size: 12,
      font,
      color: rgb(0.25, 0.3, 0.36),
    }
  );

  const linkText = "Open gallery images";
  const linkSize = 14;
  const linkX = 56;
  const linkY = height - 170;
  const textWidth = bold.widthOfTextAtSize(linkText, linkSize);
  const textHeight = linkSize + 2;

  page2.drawText(linkText, {
    x: linkX,
    y: linkY,
    size: linkSize,
    font: bold,
    color: rgb(0.04, 0.43, 0.31),
  });

  page2.drawLine({
    start: { x: linkX, y: linkY - 2 },
    end: { x: linkX + textWidth, y: linkY - 2 },
    thickness: 1,
    color: rgb(0.04, 0.43, 0.31),
  });

  page2.drawText(
    'After viewing images, use "Return to PDF" — you should land back on this page.',
    {
      x: 56,
      y: height - 220,
      size: 11,
      font,
      color: rgb(0.35, 0.4, 0.45),
      maxWidth: 500,
      lineHeight: 16,
    }
  );

  addUriLink(pdfDoc, page2, {
    x: linkX - 4,
    y: linkY - 4,
    width: textWidth + 12,
    height: textHeight + 4,
    url: LINK_URL,
  });

  await mkdir(outDir, { recursive: true });
  const bytes = await pdfDoc.save();
  await writeFile(outFile, bytes);
  console.log(`Wrote ${outFile}`);
}

createPdf().catch((err) => {
  console.error(err);
  process.exit(1);
});
