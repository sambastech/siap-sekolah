import { printCss, sheetClass, type PrintVariant } from './print-styles';

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function printDocumentHtml(
  title: string,
  bodyHtml: string,
  variant: PrintVariant,
  autoPrint: boolean,
): string {
  const script = autoPrint
    ? `<script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.print(); }, 150);
    });
  </script>`
    : '';
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>${printCss(variant)}</style>
</head>
<body>
  <div class="${sheetClass(variant)}">${bodyHtml}</div>
  ${script}
</body>
</html>`;
}

export function openPrintDocument(
  title: string,
  bodyHtml: string,
  variant: PrintVariant = 'receipt',
): void {
  const win = window.open('', '_blank', 'width=860,height=720');
  if (!win) {
    window.print();
    return;
  }
  win.document.write(printDocumentHtml(title, bodyHtml, variant, true));
  win.document.close();
}
