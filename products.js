export class Product {
  constructor(row) {
    this.name = row.ProductName;
    this.category = row.Category?.CategoryName;
    this.supplier = row.Supplier?.CompanyName;
    this.price = row.UnitPrice;
    this.stock = row.UnitsInStock;
    this.reorderLevel = row.ReorderLevel;
    this.discontinued = row.Discontinued;

    const labels = [this.name, this.category, this.supplier];
    if (labels.some(value => typeof value !== "string" || !value.trim()) ||
        !Number.isFinite(this.price) || this.price < 0 ||
        !Number.isInteger(this.stock) || !Number.isInteger(this.reorderLevel) ||
        typeof this.discontinued !== "boolean") {
      throw new Error("Invalid Northwind product");
    }
  }

  needsReorder() {
    return !this.discontinued && this.stock <= this.reorderLevel;
  }

  get stockValue() {
    return this.price * this.stock;
  }
}

export function selectProducts(products, { search, category, reorderOnly, sort }) {
  const query = search.trim().toLowerCase();
  const visible = products.filter(product =>
    product.name.toLowerCase().includes(query) &&
    (!category || product.category === category) &&
    (!reorderOnly || product.needsReorder())
  );

  if (sort) {
    const [field, direction] = sort.split("-");
    const factor = direction === "asc" ? 1 : -1;
    visible.sort((a, b) => factor * (a[field] - b[field]));
  }
  return visible;
}

export function summarize(products) {
  // Keep Northwind's four decimal places until the final display rounding.
  const scale = 10_000;
  let reorder = 0;
  let value = 0;
  for (const product of products) {
    if (product.needsReorder()) reorder++;
    value += Math.round(product.stockValue * scale);
  }
  return { count: products.length, reorder, value: value / scale };
}
