import { loadProducts } from "./northwind.js";
import { selectProducts, summarize } from "./products.js";

const byId = id => document.getElementById(id);
const filters = byId("filters");
const category = byId("category");
const sort = byId("sort");
const sortButtons = document.querySelectorAll("[data-sort]");
const template = byId("product-row");
const money = new Intl.NumberFormat("uk-UA", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});
let products = [];

function createRow(product) {
  const row = template.content.firstElementChild.cloneNode(true);
  const [name, group, supplier, price, stock, status] = row.cells;
  name.textContent = product.name;
  group.textContent = product.category;
  supplier.textContent = product.supplier;
  price.textContent = money.format(product.price);
  stock.textContent = product.stock;
  stock.title = `Вартість залишку: ${money.format(product.stockValue)} USD`;

  const reorder = product.needsReorder();
  if (reorder) row.className = "warning";
  if (product.discontinued) row.className = "discontinued";
  status.firstElementChild.textContent = product.discontinued
    ? "Знято з продажу"
    : reorder ? "Потребує дозамовлення" : "У нормі";
  return row;
}

function render() {
  const criteria = {
    search: byId("search").value,
    category: category.value,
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

async function refresh() {
  byId("reload").disabled = true;
  byId("loading").hidden = false;
  byId("error").hidden = true;

  try {
    products = await loadProducts();
    const selected = category.value;
    const names = [...new Set(products.map(product => product.category))].sort();
    category.replaceChildren(category.firstElementChild, ...names.map(name => new Option(name)));
    if (names.includes(selected)) category.value = selected;
    render();
    byId("catalog").hidden = false;
    byId("updated").textContent = "Оновлено " + new Date().toLocaleTimeString("uk-UA");
  } catch (error) {
    console.error(error);
    byId("error-text").textContent = byId("catalog").hidden
      ? "Не вдалося завантажити товари. Перевірте з’єднання або спробуйте пізніше."
      : "Не вдалося оновити каталог. Показано попередні дані.";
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
