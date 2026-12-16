import test from "node:test";
import assert from "node:assert/strict";
import { Product, selectProducts, summarize } from "../products.js";
import { loadProducts } from "../northwind.js";
import { buildCsv } from "../csv.js";

function row(overrides = {}) {
  return {
    ProductID: 1, ProductName: "Chai", Category: { CategoryName: "Beverages" },
    Supplier: { CompanyName: "Exotic Liquids", Country: "UK" },
    UnitPrice: 18, UnitsInStock: 3, UnitsOnOrder: 0, ReorderLevel: 3, Discontinued: false,
    ...overrides
  };
}

test("reorder includes the threshold and zero, regardless of pending orders", () => {
  for (const [stock, threshold, discontinued, expected] of [
    [2, 3, false, true], [3, 3, false, true], [4, 3, false, false],
    [0, 0, false, true], [0, 3, true, false], [3, 3, true, false]
  ]) {
    const product = new Product(row({
      UnitsInStock: stock, ReorderLevel: threshold,
      Discontinued: discontinued, UnitsOnOrder: 100
    }));
    assert.equal(product.needsReorder(), expected);
  }
});

test("summary includes discontinued stock and preserves fractional prices", () => {
  const active = new Product(row({ UnitPrice: 0.1 }));
  const retired = new Product(row({ UnitPrice: 2.125, Discontinued: true }));
  assert.equal(retired.stockValue, 6.375);
  assert.deepEqual(summarize([active, retired]), { count: 2, reorder: 1, value: 6.675 });
  assert.deepEqual(summarize([]), { count: 0, reorder: 0, value: 0 });
});

test("a fractional unit price gives the same stock value in a row and its summary", () => {
  const product = new Product(row({ UnitPrice: 1.005, UnitsInStock: 3 }));
  assert.equal(product.stockValue, 3.015);
  assert.equal(summarize([product]).value, product.stockValue);
});

test("search matches German sharp S and equivalent Unicode accents", () => {
  const sauce = new Product(row({ ProductName: "Original Frankfurter grüne Soße" }));
  const spread = new Product(row({ ProductName: "NuNuCa Nuß-Nougat-Creme" }));
  const searchFor = search => selectProducts([sauce, spread], { search });

  assert.deepEqual(searchFor("SOSSE"), [sauce]);
  assert.deepEqual(searchFor("SOẞE"), [sauce]);
  assert.deepEqual(searchFor("NUSS"), [spread]);
  assert.deepEqual(searchFor("GRÜNE".normalize("NFD")), [sauce]);
});

test("search, category, supplier and reorder filters intersect before totals are calculated", () => {
  const products = [
    new Product(row()),
    new Product(row({ ProductName: "Chang", UnitsInStock: 7 })),
    new Product(row({ ProductName: "Coffee" })),
    new Product(row({ ProductName: "Chai syrup", Category: { CategoryName: "Condiments" } })),
    new Product(row({ ProductName: "Chai tea", Supplier: { CompanyName: "Mayumi's", Country: "Japan" } }))
  ];
  const visible = selectProducts(products, {
    search: " cHA ", category: "Beverages", supplier: "Exotic Liquids", reorderOnly: true
  });
  assert.deepEqual(visible, [products[0]]);
  assert.deepEqual(summarize(visible), { count: 1, reorder: 1, value: 54 });
  assert.deepEqual(selectProducts(products, { search: "missing" }), []);
});

test("sort is numeric, stable on ties and never reorders the catalog", () => {
  const a = new Product(row({ UnitPrice: 20, UnitsInStock: 2 }));
  const b = new Product(row({ UnitPrice: 3, UnitsInStock: 12 }));
  const c = new Product(row({ UnitPrice: 3, UnitsInStock: 3 }));
  const products = [a, b, c];
  const sorted = sort => selectProducts(products, { search: "", sort });
  assert.deepEqual(sorted("price-asc"), [b, c, a]);
  assert.deepEqual(sorted("price-desc"), [a, b, c]);
  assert.deepEqual(sorted("stock-asc"), [a, c, b]);
  assert.deepEqual(sorted("stock-desc"), [b, c, a]);
  assert.deepEqual(products, [a, b, c]);
});

test("name sorting handles accents and keeps the catalog in its original order", () => {
  const products = ["Zest", "Éclair", "apple"].map(ProductName => new Product(row({ ProductName })));
  const names = sort => selectProducts(products, { search: "", sort }).map(p => p.name);
  assert.deepEqual(names("name-asc"), ["apple", "Éclair", "Zest"]);
  assert.deepEqual(names("name-desc"), ["Zest", "Éclair", "apple"]);
  assert.deepEqual(names(""), ["Zest", "Éclair", "apple"]);
});

test("CSV includes only the filtered rows in display order with the correct status", () => {
  const products = [
    new Product(row({ ProductName: "Tea", Discontinued: true })),
    new Product(row({ ProductName: "Chai", UnitsOnOrder: 10 })),
    new Product(row({ ProductName: "Milk", Category: { CategoryName: "Dairy Products" } }))
  ];
  const visible = selectProducts(products, { search: "", category: "Beverages", sort: "name-asc" });
  assert.equal(buildCsv(visible), [
    "Product name,Category,Supplier,Unit price (EUR),In stock,Status",
    '"Chai","Beverages","Exotic Liquids",18,3,"Reorder needed"',
    '"Tea","Beverages","Exotic Liquids",18,3,"Discontinued"',
    ""
  ].join("\r\n"));
});

test("CSV quotes separators, newlines and double quotes and protects formula-like labels", () => {
  const product = new Product(row({
    ProductName: 'Café, "dark"\nroast',
    Category: { CategoryName: "  =1+1" },
    Supplier: { CompanyName: "@store", Country: "UK" }
  }));
  const csv = buildCsv([product]);
  assert.ok(csv.includes('"Café, ""dark""\nroast"'));
  assert.ok(csv.includes(`"'  =1+1","'@store"`));
});

test("the first request selects all fields for the table and the details dialog", async () => {
  await loadProducts(async url => {
    const fields = url.searchParams.get("$select").split(",");
    for (const field of ["ProductID", "ProductName", "UnitPrice", "UnitsInStock",
      "UnitsOnOrder", "ReorderLevel", "Discontinued"]) {
      assert.ok(fields.includes(field), `Missing product field: ${field}`);
    }
    const expand = url.searchParams.get("$expand");
    assert.match(expand, /Category\(\$select=CategoryName\)/);
    const supplierFields = expand.match(/Supplier\(\$select=([^)]+)\)/)[1].split(",");
    assert.ok(supplierFields.includes("CompanyName"));
    assert.ok(supplierFields.includes("Country"));
    return Response.json({ value: [] });
  });
});

test("relative and absolute next links are followed until the last page", async () => {
  const urls = [];
  const products = await loadProducts(async url => {
    urls.push(url.href);
    const links = ["Products?$skiptoken=20", new URL("Products?$skiptoken=40", url).href];
    return Response.json({
      value: [row({ ProductName: "Item " + urls.length })],
      "@odata.nextLink": links[urls.length - 1]
    });
  });
  assert.deepEqual(urls.slice(1), ["20", "40"].map(token =>
    "https://services.odata.org/V4/Northwind/Northwind.svc/Products?$skiptoken=" + token
  ));
  assert.deepEqual(products.map(p => p.name), ["Item 1", "Item 2", "Item 3"]);
  assert.equal(products[2].supplier, "Exotic Liquids");
});

test("a failed second page rejects the entire load", async () => {
  const pages = [
    Response.json({ value: [row()], "@odata.nextLink": "?page=2" }),
    new Response(null, { status: 503 })
  ];
  await assert.rejects(loadProducts(async () => pages.shift()), /HTTP 503/);
});

test("looping or foreign links are rejected before a second request", async () => {
  for (const link of [null, "https://example.com/Products"]) {
    let requests = 0;
    await assert.rejects(loadProducts(async url => {
      requests++;
      assert.equal(requests, 1);
      return Response.json({ value: [], "@odata.nextLink": link ?? url.href });
    }), /pagination/);
  }
});

test("invalid records never silently turn into zeroes or active products", async () => {
  for (const invalid of [{ UnitPrice: null }, { UnitsInStock: "0" },
    { ProductID: null }, { UnitsOnOrder: "3" }, { Supplier: { CompanyName: "Test" } },
    { Category: null }, { Supplier: {} }, { Discontinued: "false" }]) {
    await assert.rejects(loadProducts(async () =>
      Response.json({ value: [row(invalid)] })), /Invalid Northwind product/);
  }
  await assert.rejects(loadProducts(async () => Response.json({})), /Invalid Northwind response/);
  assert.deepEqual(await loadProducts(async () => Response.json({ value: [] })), []);
});
