"use strict";

const byId = id => document.getElementById(id);
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const formatPrice = cents => money.format(cents / 100);
const normalize = text => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const products = new Map();
for (const card of document.querySelectorAll("article[data-id]")) {
  const name = card.querySelector("h3").textContent;
  products.set(card.dataset.id, {
    card, name, cents: Number(card.dataset.cents), image: card.querySelector("img").src,
    search: normalize([name, card.dataset.category, card.querySelector(".spec").textContent].join(" "))
  });
}

const hasFeatured = document.querySelector("article[data-featured]") !== null;
byId("destaques").hidden = !hasFeatured;
document.querySelector('nav a[href="#destaques"]').hidden = !hasFeatured;
for (const control of document.querySelectorAll("#colecao .search, #colecao .filters, #colecao .tools")) {
  control.hidden = products.size === 0;
}
const filters = [...document.querySelectorAll("[data-filter]")];
let category = "Todos";
let onlyFavorites = false;
byId("only-favorites").onclick = () => {
  onlyFavorites = !onlyFavorites;
  showProducts();
};
const headerFavorites = byId("header-favorites");
headerFavorites.onclick = () => {
  if (!products.size) {
    byId("colecao").focus();
    return;
  }
  onlyFavorites = true;
  category = "Todos";
  byId("query").value = "";
  showProducts();
  byId("only-favorites").focus({preventScroll:true});
  byId("colecao").scrollIntoView();
};
function showProducts() {
  if (!products.size) return;
  headerFavorites.setAttribute("aria-pressed", String(onlyFavorites));
  const words = normalize(byId("query").value).split(/\s+/);
  let count = 0;
  for (const {card, search} of products.values()) {
    const matches = (category === "Todos" || category === card.dataset.category) &&
      (!onlyFavorites || favorites.has(card.dataset.id)) && words.every(word => search.includes(word));
    card.hidden = !matches;
    if (matches) count++;
  }
  for (const filter of filters) filter.setAttribute("aria-pressed", String(filter.dataset.filter === category));
  byId("results").textContent = count ? count + (count === 1 ? " produto" : " produtos") : "Nenhum produto encontrado.";
  byId("only-favorites").setAttribute("aria-pressed", String(onlyFavorites));
  if (!count && onlyFavorites && !favorites.size) byId("results").textContent = "Marque o coração de um produto para vê-lo aqui.";
  byId("clear").hidden = !onlyFavorites && category === "Todos" && !byId("query").value && byId("sort").value === "original";
}
filters.forEach(filter => filter.onclick = () => {
  category = filter.dataset.filter;
  showProducts();
});
byId("query").oninput = showProducts;
byId("clear").onclick = () => {
  category = "Todos";
  onlyFavorites = false;
  byId("query").value = "";
  showProducts();
  byId("sort").value = "original";
  sortProducts();
  byId("query").focus();
};

const orderByName = new Intl.Collator("pt-BR", { sensitivity: "base" });
function sortProducts() {
  const mode = byId("sort").value;
  const ordered = [...products.values()];
  if (mode === "name") ordered.sort((a,b) => orderByName.compare(a.name,b.name));
  if (mode === "low" || mode === "high") ordered.sort((a,b) => (a.cents-b.cents) * (mode === "low" ? 1 : -1));
  document.querySelector("#colecao .grid").append(...ordered.map(product => product.card));
  showProducts();
}
byId("sort").onchange = sortProducts;

const storageKey = "bruno.sacola.v1";
function readBag() {
  const items = new Map();
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || "{}");
    for (const [id, qty] of Object.entries(data)) {
      if (products.has(id) && Number.isSafeInteger(qty) && qty > 0 && qty <= 999) items.set(id, qty);
    }
  } catch { /* A sacola continua disponível em memória. */ }
  return items;
}
let bag = readBag();
let noticeTimer;
function announce(message) {
  clearTimeout(noticeTimer);
  byId("notice").textContent = message;
  noticeTimer = setTimeout(() => { byId("notice").textContent = ""; }, 2600);
}
function change(id, quantity) {
  if (!Number.isSafeInteger(quantity) || quantity < 0) return;
  if (quantity > 999) return announce("Limite de 999 unidades por produto.");
  if (quantity > 0) bag.set(id, quantity);
  else bag.delete(id);
  saveBag();
}
function saveBag() {
  try { localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(bag))); }
  catch { announce("A sacola está disponível apenas nesta sessão."); }
  renderBag();
}
function control(text, label, action) {
  const button = document.createElement("button");
  button.textContent = text;
  button.setAttribute("aria-label", label);
  button.dataset.action = action;
  return button;
}
function renderBag() {
  const focused = document.activeElement;
  const previousRow = focused.closest(".line");
  const list = byId("lines");
  list.replaceChildren();
  let units = 0;
  let subtotal = 0;
  const message = ["Olá! Montei esta sacola no catálogo da EBruno Cosméticos:", ""];
  for (const [id, qty] of bag) {
    const product = products.get(id);
    units += qty;
    subtotal += product.cents * qty;
    const row = document.createElement("div");
    row.className = "line";
    row.dataset.id = id;
    const image = new Image();
    image.src = product.image;
    image.alt = "";
    const info = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = product.name;
    const price = document.createElement("strong");
    price.textContent = formatPrice(product.cents * qty);
    const controls = document.createElement("div");
    controls.className = "qty";
    const remove = control("Remover", "Remover " + product.name, "remove");
    remove.className = "remove";
    const more = control("+", "Aumentar quantidade de " + product.name, "plus");
    more.disabled = qty >= 999;
    const stepper = document.createElement("div");
    stepper.className = "stepper";
    stepper.setAttribute("role", "group");
    stepper.setAttribute("aria-label", "Quantidade de " + product.name);
    stepper.append(control("−", "Diminuir quantidade de " + product.name, "minus"), textElement("span", String(qty)), more);
    controls.append(stepper, remove);
    const unit = textElement("p", formatPrice(product.cents) + " por unidade");
    unit.className = "unit-price";
    const lineTotal = textElement("p", "Total do item");
    lineTotal.className = "line-total";
    lineTotal.append(price);
    info.append(name, unit, controls, lineTotal);
    row.append(image, info);
    list.append(row);
    message.push(qty + " × " + product.name + " (" + formatPrice(product.cents) + " cada) — " + price.textContent);
  }
  byId("bag-count").textContent = "(" + units + (units === 1 ? " item)" : " itens)");
  byId("bag-empty").hidden = units > 0;
  list.hidden = !units;
  document.querySelector(".bag-foot").hidden = !units;
  byId("empty-bag").hidden = !units;
  byId("badge").textContent = units;
  byId("subtotal").textContent = formatPrice(subtotal);
  message.push("", "Total dos produtos: " + formatPrice(subtotal), "Pode confirmar a disponibilidade, as formas de pagamento e a entrega?");
  const checkout = byId("checkout");
  checkout.hidden = units === 0;
  if (!units) checkout.removeAttribute("href");
  else checkout.href = byId("whatsapp").href + "?text=" + encodeURIComponent(message.join("\n"));
  if (previousRow) {
    const next = list.querySelector('[data-id="' + previousRow.dataset.id + '"] [data-action="' + focused.dataset.action + '"]:enabled');
    (next || list.querySelector("button") || byId("bag-explore")).focus();
  }
}
byId("lines").onclick = event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const id = button.closest(".line").dataset.id;
  const qty = bag.get(id);
  change(id, button.dataset.action === "remove" ? 0 : qty + (button.dataset.action === "plus" ? 1 : -1));
};
function addProduct(id, amount) {
  if (!Number.isSafeInteger(amount) || amount < 1) return false;
  const quantity = (bag.get(id) || 0) + amount;
  if (quantity > 999) {
    announce("Limite de 999 unidades por produto.");
    return false;
  }
  announce(products.get(id).name + " adicionado à sacola.");
  change(id, quantity);
  return true;
}
const favoritesKey = "bruno.favoritos.v1";
function readFavorites() {
  try {
    const ids = JSON.parse(localStorage.getItem(favoritesKey) || "[]");
    return new Set(Array.isArray(ids) ? ids.filter(id => products.has(id)) : []);
  } catch { return new Set(); }
}
let favorites = readFavorites();
function updateFavoriteCount() {
  const count = favorites.size;
  byId("favorite-count").textContent = count;
  headerFavorites.setAttribute("aria-label", "Ver favoritos, " + count + (count === 1 ? " produto" : " produtos"));
}
updateFavoriteCount();
function paintFavorite(button, id) {
  const saved = favorites.has(id);
  button.textContent = saved ? "♥" : "♡";
  button.setAttribute("aria-pressed", String(saved));
}
function activateCard(card, id) {
  const product = products.get(id);
  const media = document.createElement("div");
  media.className = "card-media";
  const photo = card.querySelector("img");
  photo.before(media);
  media.append(photo);
  const favorite = control("", "Favoritar " + product.name, "favorite");
  favorite.className = "heart";
  paintFavorite(favorite, id);
  favorite.onclick = () => {
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    try { localStorage.setItem(favoritesKey, JSON.stringify([...favorites])); } catch {}
    for (const button of document.querySelectorAll('article[data-id="' + id + '"] .heart')) paintFavorite(button, id);
    updateFavoriteCount();
    if (onlyFavorites) showProducts();
  };
  media.append(favorite);
  const details = control("Ver detalhes", "Ver detalhes de " + product.name, "detail");
  details.className = "details-link";
  card.querySelector(".add").before(details);
  details.onclick = () => openDetails(id);
  card.querySelector(".add").onclick = () => addProduct(id, 1);
}
for (const [id, product] of products) {
  if (product.card.hasAttribute("data-featured")) {
    const featured = product.card.cloneNode(true);
    featured.removeAttribute("id");
    document.querySelector(".feature-grid").append(featured);
    activateCard(featured, id);
  }
  activateCard(product.card, id);
}
const detail = byId("detail");
let selected;
function openDetails(id) {
  const product = products.get(id);
  selected = id;
  byId("detail-photo").src = product.image;
  byId("detail-photo").alt = product.name;
  byId("detail-name").textContent = product.name;
  byId("detail-category").textContent = product.card.dataset.category;
  byId("detail-price").textContent = formatPrice(product.cents);
  byId("detail-description").textContent = product.card.dataset.description || "";
  byId("detail-spec").textContent = [product.card.querySelector(".spec").textContent,
    product.card.dataset.volume].filter(Boolean).join(" · ");
  byId("detail-qty").setCustomValidity("");
  byId("detail-qty").value = 1;
  detail.showModal();
}
function closeDetails() {
  if (detail.classList.contains("leaving")) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return detail.close();
  detail.classList.add("leaving");
  setTimeout(() => { detail.classList.remove("leaving"); detail.close(); }, 150);
}
byId("detail-close").onclick = closeDetails;
detail.oncancel = event => { event.preventDefault(); closeDetails(); };
byId("detail-qty").oninput = () => byId("detail-qty").setCustomValidity("");
byId("detail-form").onsubmit = event => {
  event.preventDefault();
  if (addProduct(selected, byId("detail-qty").valueAsNumber)) closeDetails();
  else {
    byId("detail-qty").setCustomValidity("A sacola comporta até 999 unidades por produto.");
    byId("detail-qty").reportValidity();
  }
};
byId("empty-bag").onclick = () => {
  if (confirm("Remover todos os produtos da sacola?")) {
    bag.clear();
    saveBag();
    byId("continue").focus();
  }
};
function textElement(tag, value) {
  const el = document.createElement(tag);
  el.textContent = value;
  return el;
}
for (const info of comercial.informacoes) {
  const tile = document.createElement("div");
  tile.append(textElement("h3",info.titulo),textElement("p",info.texto));
  byId("policies").append(tile);
}
for (const review of comercial.avaliacoes) {
  if (review.autorizada !== true || !review.nome || !review.depoimento ||
      !Number.isInteger(review.nota) || review.nota < 1 || review.nota > 5) continue;
  const quote = document.createElement("figure");
  quote.append(textElement("blockquote",review.depoimento),textElement("figcaption",
    [review.nome,review.nota + "/5",review.data].filter(Boolean).join(" · ")));
  byId("quotes").append(quote);
  byId("reviews").hidden = false;
}
const dialog = byId("bag");
byId("bag-explore").onclick = () => {
  dialog.close();
  onlyFavorites = false;
  category = "Todos";
  byId("query").value = "";
  showProducts();
  byId("colecao").focus({preventScroll:true});
};
byId("open").onclick = () => dialog.showModal();
byId("close").onclick = byId("continue").onclick = () => dialog.close();
window.addEventListener("storage", event => {
  if (event.key === favoritesKey || event.key === null) {
    favorites = readFavorites();
    updateFavoriteCount();
    for (const button of document.querySelectorAll("article[data-id] .heart")) {
      paintFavorite(button, button.closest("article").dataset.id);
    }
    showProducts();
  }
  if (event.key === storageKey || event.key === null) {
    bag = readBag();
    renderBag();
  }
});
showProducts();
renderBag();

if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("section-enter");
      observer.unobserve(entry.target);
    }
  });
  for (const heading of document.querySelectorAll("main section h2")) observer.observe(heading);
}
