/**
 * Deployment-compatible Server-Side Chromium PDF Renderer
 * Supports:
 * 1. Explicit `CHROME_EXECUTABLE_PATH` env var (Docker / VPS / Cloud Run / Vercel Daemon)
 * 2. Local Playwright Chromium (`playwright`) in development & self-hosted Node.js servers
 *
 * Clearly reports runtime requirements if no Chromium binary is installed on a serverless host.
 */
export interface RenderPdfOptions {
  html: string;
  footerLeft?: string;
}

export async function renderHtmlToA4Pdf({
  html,
  footerLeft = "BEIBAC · New Delhi",
}: RenderPdfOptions): Promise<Uint8Array> {
  const { chromium } = await import("playwright");
  const executablePath = process.env.CHROME_EXECUTABLE_PATH || undefined;

  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--font-render-hinting=none",
    ],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle" });
    await page.evaluate(async () => {
      if (document.fonts) await document.fonts.ready;
    });

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate: `<div style="width:100%;font-size:8px;color:#55504C;padding:0 14mm;display:flex;justify-content:space-between;font-family:sans-serif;"><span>${footerLeft}</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`,
      margin: { top: "16mm", right: "14mm", bottom: "18mm", left: "14mm" },
    });

    return new Uint8Array(pdfBuffer);
  } finally {
    await browser.close();
  }
}
