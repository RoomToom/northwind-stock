import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { Product } from "../products.js";

const sql = readFileSync(new URL("../sql/queries.sql", import.meta.url), "utf8");
const queries = sql.split(";").filter(query => query.trim());

function createCatalog(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(`
    CREATE TABLE Categories (CategoryID INTEGER, CategoryName TEXT);
    CREATE TABLE Suppliers (SupplierID INTEGER, CompanyName TEXT, Country TEXT);
    CREATE TABLE Products (ProductID INTEGER, ProductName TEXT, CategoryID INTEGER,
      SupplierID INTEGER, UnitPrice REAL, UnitsInStock INTEGER, UnitsOnOrder INTEGER,
      ReorderLevel INTEGER, Discontinued INTEGER);
    INSERT INTO Categories VALUES (1, 'Seafood'), (2, 'Beverages');
    INSERT INTO Suppliers VALUES (10, 'A', 'UK'), (20, 'B', 'Spain');
    INSERT INTO Products VALUES
      (1, 'Fish', 1, 20, 20, 3, 40, 3, 0),
      (2, 'Crab', 1, 10, 80, 0, 0, 4, 1),
      (3, 'Tea', 2, 10, 20.01, 0, 0, 2, 0),
      (4, 'Coffee', 2, 20, 50, 4, 0, 3, 0);
  `);
  return db;
}

test("all three queries handle price, status and reorder boundaries", t => {
  const db = createCatalog(t);
  const results = queries.map(query => db.prepare(query).all().map(Object.values));
  assert.deepEqual(results, [
    [["Coffee", 50], ["Tea", 20.01]],
    [["Crab", "Seafood"], ["Fish", "Seafood"]],
    [["Fish", "Seafood", "B", "Spain"], ["Tea", "Beverages", "A", "UK"]]
  ]);
});

test("Product.needsReorder and SQL query 3 select the same expected products", t => {
  const db = createCatalog(t);
  db.exec(`
    INSERT INTO Products VALUES
      (5, 'Water', 2, 10, 2, 0, 0, 0, 0),
      (6, 'Juice', 2, 10, 4, 3, 0, 3, 1),
      (7, 'Milk', 2, 20, 5, 2, 8, 3, 0);
  `);

  // Read every product without applying the SQL reorder rule to the JavaScript input.
  const rows = db.prepare(`
    SELECT p.*, CategoryName, CompanyName, Country
    FROM Products AS p
    JOIN Categories USING (CategoryID)
    JOIN Suppliers USING (SupplierID)
  `).all();
  const products = rows.map(row => new Product({
    ...row,
    Discontinued: row.Discontinued === 1,
    Category: { CategoryName: row.CategoryName },
    Supplier: { CompanyName: row.CompanyName, Country: row.Country }
  }));

  const jsNames = products.filter(p => p.needsReorder()).map(p => p.name).sort();
  const sqlNames = db.prepare(queries[2]).all().map(row => row.ProductName).sort();

  assert.deepEqual(jsNames, ["Fish", "Milk", "Tea", "Water"]);
  assert.deepEqual(sqlNames, jsNames);
});
