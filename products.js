// Northwind unit prices have four decimal places. Round to cents only for display.
const PRICE_SCALE = 10_000;
const collator = new Intl.Collator("en", { sensitivity: "base" });

export class Product {
  constructor(row) {
    this.id = row.ProductID;
    this.name = row.ProductName;
    this.category = row.Category?.CategoryName;
    this.supplier = row.Supplier?.CompanyName;
    this.country = row.Supplier?.Country;
    this.price = row.UnitPrice;
    this.stock = row.UnitsInStock;
    this.onOrder = row.UnitsOnOrder;
    this.reorderLevel = row.ReorderLevel;
    this.discontinued = row.Discontinued;

    const labels = [this.name, this.category, this.supplier, this.country];
    if (labels.some(value => typeof value !== "string" || !value.trim()) ||
        !Number.isInteger(this.id) || !Number.isInteger(this.onOrder) ||
        !Number.isFinite(this.price) || this.price < 0 ||
        !Number.isInteger(this.stock) || !Number.isInteger(this.reorderLevel) ||
        typeof this.discontinued !== "boolean") {
      throw new Error("Invalid Northwind product");
    }
  }

  needsReorder() {
    return !this.discontinued && this.stock <= this.reorderLevel;
  }

  get status() {
    if (this.discontinued) return "Discontinued";
    return this.needsReorder() ? "Reorder needed" : "Stock OK";
  }

  get stockValue() {
    const scaledPrice = Math.round(this.price * PRICE_SCALE);
    return scaledPrice * this.stock / PRICE_SCALE;
  }
}

function searchKey(text) {
  return text.normalize("NFC").toLowerCase().replaceAll("ß", "ss");
}

export function selectProducts(products, { search, category, supplier, reorderOnly, sort }) {
  const query = searchKey(search.trim());
  const visible = products.filter(product =>
    searchKey(product.name).includes(query) &&
    (!category || product.category === category) &&
    (!supplier || product.supplier === supplier) &&
    (!reorderOnly || product.needsReorder())
  );

  if (sort) {
    const [field, direction] = sort.split("-");
    const factor = direction === "asc" ? 1 : -1;
    const compare = field === "name"
      ? (a, b) => collator.compare(a.name, b.name)
      : (a, b) => a[field] - b[field];
    visible.sort((a, b) => factor * compare(a, b));
  }
  return visible;
}

export function summarize(products) {
  let reorder = 0;
  let scaledValue = 0;
  for (const product of products) {
    if (product.needsReorder()) reorder++;
    scaledValue += Math.round(product.stockValue * PRICE_SCALE);
  }
  return { count: products.length, reorder, value: scaledValue / PRICE_SCALE };
}
