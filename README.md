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

Search by product name, choose a category or select **Reorder needed only**. The product count, reorder count and stock value update with the visible rows.

Click **Unit price (EUR)** or **In stock** to sort the table. Click again to reverse the order. On a phone, use **Sort by**. **Reset** clears all filters and restores the original order.

## How it works

- [northwind.js](northwind.js) requests products with their categories and suppliers using `$expand` and follows every `@odata.nextLink`. Each request has a 15-second timeout. If a refresh fails on any page, the dashboard keeps the previous complete catalog and offers a retry.
- [products.js](products.js) defines the `Product` class, filtering, numeric sorting and totals. An active product needs reordering when its stock is **at or below** its reorder level. Pending orders do not affect this rule.
- [app.js](app.js) uses the same filtered products for the table and all three totals. Stock value is the sum of unit price times units in stock, including visible discontinued products.

Northwind supplies unit prices without a currency code. The dashboard treats them as euros (EUR) and displays monetary amounts to two decimal places. No exchange rate is applied.

## Tests

Run the offline tests from the repository root with Node.js 24. No packages are required.

```sh
node --test
```

The tests cover reorder thresholds, stock valuation, combined filters, search, sorting, pagination, error handling and all three SQL queries. The SQL tests use the built-in SQLite module.

For a browser check, select **Seafood** and search for **LaX**. During verification, the only match was **Gravad lax**, with 11 units at 26.00 EUR each, worth 286.00 EUR. **Reset** restored 77 products, 18 needing a reorder and a total stock value of 74,050.85 EUR. These figures reflect the live catalog at the time of testing.

## Time and limitations

The initial AI-assisted implementation, tests and documentation took about 10 minutes before the first deployment. All requested features are implemented. The mobile layout was checked in Edge at a viewport width of 375 CSS pixels. It has not been tested on a physical phone. If Northwind is unavailable on the first visit, the dashboard offers a retry.
