# Northwind Stock Monitor

[Open the app](https://roomtoom.github.io/northwind-stock/) · [SQL queries](sql/queries.sql) · [AI notes in Ukrainian](AI_NOTES.md)

Find products that need reordering and see the value of the stock on hand. The dashboard runs in the browser using plain HTML, CSS and JavaScript. It requires no libraries, build step or API keys.

## Run locally

Start a static HTTP server from the repository root using Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [127.0.0.1:8000](http://127.0.0.1:8000/) in a modern browser. The browser loads the JavaScript modules over HTTP and fetches live data from [Northwind OData V4](https://services.odata.org/V4/Northwind/Northwind.svc/).

## Using the dashboard

Search by product name, choose a category or supplier, or select **Reorder needed only**. All filters work together. The product count, reorder count and stock value update with the visible rows.

Click the **Product name**, **Unit price (EUR)** or **In stock** column heading to sort. Click again to reverse the order. On a phone, use **Sort by**. **Reset** clears all filters and restores the original order.

## Additional features

- **Supplier filter.** Choose a supplier and select **Reorder needed only** to prepare a list for that company.
- **Product details.** Select a product name in a row to see its ID, category, supplier, country, unit price, stock, reorder level, units on order and stock value. Use **Close** or Escape to return to the same list.
- **CSV export.** **Export CSV** downloads the six visible columns in the current sort order. The button is disabled when no products match. The file uses UTF-8 with a byte order mark, commas between columns and a decimal point for prices. If your spreadsheet opens it in one column, import it as comma-separated text.
- **Name sorting.** A–Z and Z–A use English alphabetical order with case and accent differences treated as ties. Search also matches equivalent Unicode spellings such as `Soße` and `SOSSE`.

## How it works

- [northwind.js](northwind.js) requests products with their categories and suppliers using `$expand` and follows every `@odata.nextLink`. Each request has a 15-second timeout. If a refresh fails on any page, the dashboard keeps the previous complete catalog and offers a retry.
- [products.js](products.js) defines the `Product` class, filtering, sorting and totals. An active product needs reordering when its stock is **at or below** its reorder level. Pending orders do not affect this rule.
- [app.js](app.js) uses the same filtered products for the table, all three totals and export. The details dialog uses the loaded data without extra requests. Stock value is the sum of unit price times units in stock, including visible discontinued products.
- [csv.js](csv.js) quotes text fields, escapes embedded quotes and prefixes formula-like labels with an apostrophe to keep them as text in spreadsheets.

Northwind supplies unit prices without a currency code. The dashboard treats them as euros (EUR) and displays monetary amounts to two decimal places. No exchange rate is applied.

## Tests

Run the offline tests from the repository root with Node.js 24. No packages are required.

```sh
node --test
```

The tests cover reorder thresholds, stock valuation, combined filters, Unicode search, sorting, CSV output, OData fields, pagination, error handling and all three SQL queries. The SQL tests use the built-in SQLite module.

For a browser check, select **Seafood** and search for **LaX**. During verification, the only match was **Gravad lax**, with 11 units at 26.00 EUR each, worth 286.00 EUR. **Reset** restored 77 products, 18 needing a reorder and a total stock value of 74,050.85 EUR. These figures reflect the live catalog at the time of testing.

For a supplier check, select **Exotic Liquids**, enable **Reorder needed only** and sort by name A–Z. The CSV should list **Aniseed Syrup** and **Chang** in that order. Open **Chang** to compare the 17 units in stock with the reorder level of 25. The 40 units on order are shown separately.

## Time and limitations

The initial AI-assisted implementation, tests and documentation took about 10 minutes before the first deployment. The four additional features and their local checks took about 7 more minutes. All requested features are implemented.

The mobile layout was checked in Edge at a viewport width of 375 CSS pixels. It has not been tested on a physical phone. If Northwind is unavailable on the first visit, the dashboard offers a retry.
