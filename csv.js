function quoteText(text) {
  // Keep spreadsheet applications from interpreting a label as a formula.
  if (/^[\t\r\n]|^\s*[=+@\-＝＋＠－]/u.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function buildCsv(products) {
  const lines = ["Product name,Category,Supplier,Unit price (EUR),In stock,Status"];
  for (const product of products) {
    lines.push([
      quoteText(product.name), quoteText(product.category), quoteText(product.supplier),
      product.price, product.stock, quoteText(product.status)
    ].join(","));
  }
  return lines.join("\r\n") + "\r\n";
}

export function downloadCsv(products) {
  // The UTF-8 marker helps Excel detect accented product names.
  const file = new Blob(["\uFEFF", buildCsv(products)], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "northwind-stock.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
