import { loadProducts } from "./northwind.js";
import { selectProducts, summarize } from "./products.js";
import { downloadCsv } from "./csv.js";

const byId = id => document.getElementById(id);
const filters = byId("filters");
const category = byId("category");
const supplier = byId("supplier");
const exportButton = byId("export");
const sort = byId("sort");
const sortButtons = document.querySelectorAll("[data-sort]");
const template = byId("product-row");
const money = new Intl.NumberFormat("en-GB", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});
let products = [];

function showStatus(container, product) {
  container.classList.toggle("warning", product.needsReorder());
  container.classList.toggle("discontinued", product.discontinued);
  container.querySelector(".status").textContent = product.status;
}

function showDetails(product) {
  byId("detail-id").textContent = product.id;
  byId("detail-name").textContent = product.name;
  byId("detail-category").textContent = product.category;
  byId("detail-supplier").textContent = product.supplier;
  byId("detail-country").textContent = product.country;
  byId("detail-price").textContent = money.format(product.price) + " EUR";
  byId("detail-stock").textContent = product.stock;
  byId("detail-level").textContent = product.reorderLevel;
  byId("detail-on-order").textContent = product.onOrder;
  byId("detail-value").textContent = money.format(product.stockValue) + " EUR";
  showStatus(byId("detail-status"), product);
  byId("details").showModal();
}

function createRow(product) {
  const row = template.content.firstElementChild.cloneNode(true);
  const [name, group, company, price, stock] = row.cells;
  const button = name.querySelector("button");
  button.textContent = product.name;
  button.addEventListener("click", () => showDetails(product));
  group.textContent = product.category;
  company.textContent = product.supplier;
  price.textContent = money.format(product.price);
  stock.textContent = product.stock;
  stock.title = `Stock value: ${money.format(product.stockValue)} EUR`;

  showStatus(row, product);
  return row;
}

function render() {
  const criteria = {
    search: byId("search").value,
    category: category.value,
    supplier: supplier.value,
    reorderOnly: byId("reorder-only").checked,
    sort: sort.value
  };
  const visible = selectProducts(products, criteria);
  const summary = summarize(visible);
  byId("count").textContent = summary.count;
  byId("reorder").textContent = summary.reorder;
  byId("total").textContent = money.format(summary.value);
  byId("rows").replaceChildren(...visible.map(createRow));
  byId("empty").hidden = visible.length > 0;
  exportButton.disabled = visible.length === 0;
  exportButton.onclick = () => downloadCsv(visible);
  byId("clear-filters").disabled = !Object.values(criteria).some(Boolean);

  const [field, direction] = sort.value.split("-");
  for (const button of sortButtons) {
    const header = button.parentElement;
    if (button.dataset.sort === field) {
      header.setAttribute("aria-sort", direction === "asc" ? "ascending" : "descending");
    } else {
      header.removeAttribute("aria-sort");
    }
  }
}

function updateOptions(select, values) {
  const selected = select.value;
  const names = [...new Set(values)].sort((a, b) => a.localeCompare(b, "en"));
  select.replaceChildren(select.firstElementChild, ...names.map(name => new Option(name)));
  if (names.includes(selected)) select.value = selected;
}

async function refresh() {
  byId("reload").disabled = true;
  byId("loading").hidden = false;
  byId("error").hidden = true;

  try {
    products = await loadProducts();
    updateOptions(category, products.map(product => product.category));
    updateOptions(supplier, products.map(product => product.supplier));
    render();
    byId("catalog").hidden = false;
    byId("updated").textContent = "Last updated at " + new Date().toLocaleTimeString("en-GB");
  } catch (error) {
    console.error(error);
    byId("error-text").textContent = byId("catalog").hidden
      ? "Could not load products. Check your connection or try again later."
      : "Could not refresh the catalog. Showing the last available data.";
    byId("error").hidden = false;
  } finally {
    byId("loading").hidden = true;
    byId("reload").disabled = false;
  }
}

filters.addEventListener("submit", event => event.preventDefault());
filters.addEventListener("input", render);
byId("clear-filters").addEventListener("click", () => {
  filters.reset();
  render();
});
for (const button of sortButtons) {
  button.addEventListener("click", () => {
    const field = button.dataset.sort;
    sort.value = sort.value === field + "-asc" ? field + "-desc" : field + "-asc";
    render();
  });
}
byId("reload").addEventListener("click", refresh);
byId("retry").addEventListener("click", refresh);
refresh();
