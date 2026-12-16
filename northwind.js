import { Product } from "./products.js";

const endpoint = "https://services.odata.org/V4/Northwind/Northwind.svc/Products";
const query = "?$select=ProductID,ProductName,UnitPrice,UnitsInStock,UnitsOnOrder,ReorderLevel,Discontinued" +
  "&$expand=Category($select=CategoryName),Supplier($select=CompanyName,Country)";

export async function loadProducts(request = fetch) {
  const products = [];
  const visited = new Set();
  let url = new URL(endpoint + query);

  while (url) {
    if (url.origin + url.pathname !== endpoint || visited.has(url.href)) {
      throw new Error("Invalid Northwind pagination link");
    }
    visited.add(url.href);

    const response = await request(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15000),
      redirect: "error"
    });
    if (!response.ok) throw new Error(`Northwind HTTP ${response.status}`);

    const page = await response.json();
    if (!Array.isArray(page.value)) throw new Error("Invalid Northwind response");
    for (const row of page.value) products.push(new Product(row));

    const next = page["@odata.nextLink"];
    url = next == null ? null : new URL(next, url);
  }
  return products;
}
