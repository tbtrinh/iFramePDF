import * as pdfjsLib from "/pdfjs/pdf.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.mjs";
// pdf_viewer.mjs reads the library from globalThis.pdfjsLib
globalThis.pdfjsLib = pdfjsLib;

const { EventBus, PDFLinkService, PDFViewer, LinkTarget } = await import(
  "/pdfjs-web/pdf_viewer.mjs"
);

/** Local PDF served from webapp1/pdf/ */
const LOCAL_PDF_URL = "./pdf/sample.pdf";
const IMAGES_ROUTE = "/webapp1/images";

const modal = document.getElementById("modal");
const modalTitle = document.getElementById("modal-title");
const modalBody = document.getElementById("modal-body");
const openPdfBtn = document.getElementById("open-pdf-btn");

const IMAGE_ASSETS = [
  { src: "./images/forest.svg", caption: "Forest trail" },
  { src: "./images/lake.svg", caption: "Lake overlook" },
  { src: "./images/ridge.svg", caption: "Mountain ridge" },
];

/** @type {{ pageNumber: number } | null} */
let pdfRestoreState = null;

/** @type {InstanceType<typeof PDFViewer> | null} */
let activePdfViewer = null;

function openModal() {
  modal.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeModal() {
  teardownPdfViewer();
  modal.hidden = true;
  modalBody.innerHTML = "";
  document.body.style.overflow = "";
  pdfRestoreState = null;
}

function teardownPdfViewer() {
  if (activePdfViewer) {
    activePdfViewer.setDocument(null);
    activePdfViewer = null;
  }
}

modal.addEventListener("click", (event) => {
  if (event.target.closest("[data-close-modal]")) {
    closeModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) {
    closeModal();
  }
});

function rememberPdfPosition(pageNumber) {
  pdfRestoreState = { pageNumber };
}

function isImagesRoute(url) {
  try {
    const parsed = new URL(url, window.location.href);
    const path = parsed.pathname.replace(/\/$/, "");
    return (
      path === "/webapp1/images" ||
      path === "/images" ||
      parsed.hash === "#/images"
    );
  } catch {
    return false;
  }
}

/**
 * Intercept in-app PDF links so PDF.js's annotation layer still renders them,
 * but clicks swap modal content instead of navigating the iframe/parent.
 */
class AppLinkService extends PDFLinkService {
  addLinkAttributes(link, url, newWindow = false) {
    super.addLinkAttributes(link, url, newWindow);
    // reroute the check links to show the images in modal instead of navigating to the url
    if (isImagesRoute(url)) {
      link.target = "";
      link.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        rememberPdfPosition(this.page);
        showImagesInModal();
      });
      return;
    }
  }
}

function showImagesInModal() {
  teardownPdfViewer();
  modalTitle.textContent = "Images — /webapp1/images";
  modalBody.innerHTML = `
    <div class="images-view">
      <h3>Gallery</h3>
      <p class="lead">
        This is the webapp1 images route, shown inside the modal (the parent
        shell and iframe did not navigate away).
      </p>
      <div class="image-grid">
        ${IMAGE_ASSETS.map(
          (img) => `
            <figure>
              <img src="${img.src}" alt="${img.caption}" />
              <figcaption>${img.caption}</figcaption>
            </figure>
          `
        ).join("")}
      </div>
      <button type="button" class="btn primary" id="return-to-pdf">
        Return to PDF
      </button>
      <p class="hint">
        Path represented: <code>${IMAGES_ROUTE}</code>
        ${
          pdfRestoreState
            ? ` · Will return to page ${pdfRestoreState.pageNumber}`
            : ""
        }
      </p>
    </div>
  `;

  document.getElementById("return-to-pdf").addEventListener("click", () => {
    void openPdfInModal({ restore: true });
  });
}

/**
 * @param {{ restore?: boolean }} [options]
 */
async function openPdfInModal({ restore = false } = {}) {
  teardownPdfViewer();
  modalTitle.textContent = "Sample PDF (local)";
  modalBody.innerHTML = `
    <div class="pdf-viewer-container" id="viewerContainer">
      <div id="viewer" class="pdfViewer"></div>
    </div>
  `;
  openModal();

  const container = document.getElementById("viewerContainer");
  const eventBus = new EventBus();
  const linkService = new AppLinkService({
    eventBus,
    externalLinkTarget: LinkTarget.NONE,
  });

  const pdfViewer = new PDFViewer({
    container,
    eventBus,
    linkService,
  });
  linkService.setViewer(pdfViewer);
  activePdfViewer = pdfViewer;

  try {
    const loadingTask = pdfjsLib.getDocument({
      url: LOCAL_PDF_URL,
      cMapUrl: "/pdfjs-cmaps/",
      cMapPacked: true,
      standardFontDataUrl: "/pdfjs-fonts/",
    });
    const pdfDocument = await loadingTask.promise;

    eventBus.on("pagesinit", () => {
      pdfViewer.currentScaleValue = "page-width";
      if (restore && pdfRestoreState?.pageNumber) {
        pdfViewer.currentPageNumber = pdfRestoreState.pageNumber;
      } else {
        pdfViewer.currentPageNumber = 1;
      }
    });

    pdfViewer.setDocument(pdfDocument);
    linkService.setDocument(pdfDocument, null);
  } catch (error) {
    modalBody.innerHTML = `<p class="hint" style="padding:1rem">Failed to load PDF from <code>${LOCAL_PDF_URL}</code>: ${error.message}</p>`;
  }
}

openPdfBtn.addEventListener("click", () => {
  pdfRestoreState = null;
  void openPdfInModal({ restore: false });
});
