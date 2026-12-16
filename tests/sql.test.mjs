import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

test("all three queries handle price, status and reorder boundaries", () => {
  const db = new DatabaseSync(":memory:");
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
  const sql = readFileSync(new URL("../sql/queries.sql", import.meta.url), "utf8");
  const queries = sql.split(";").filter(query => query.trim());
  const results = queries.map(query => db.prepare(query).all().map(Object.values));
  db.close();
  assert.deepEqual(results, [
    [["Coffee", 50], ["Tea", 20.01]],
    [["Crab", "Seafood"], ["Fish", "Seafood"]],
    [["Fish", "Seafood", "B", "Spain"], ["Tea", "Beverages", "A", "UK"]]
  ]);
});
