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

const filters = [...document.querySelectorAll("[data-filter]")];
let category = "Todos";
function showProducts() {
  const words = normalize(byId("query").value).split(/\s+/);
  let count = 0;
  for (const {card, search} of products.values()) {
    const matches = (category === "Todos" || category === card.dataset.category) &&
      words.every(word => search.includes(word));
    card.hidden = !matches;
    if (matches) count++;
  }
  for (const filter of filters) filter.setAttribute("aria-pressed", String(filter.dataset.filter === category));
  byId("results").textContent = count ? count + (count === 1 ? " produto" : " produtos") : "Nenhum produto encontrado.";
  byId("clear").hidden = count !== 0;
}
filters.forEach(filter => filter.onclick = () => {
  category = filter.dataset.filter;
  showProducts();
});
byId("query").oninput = showProducts;
byId("clear").onclick = () => {
  category = "Todos";
  byId("query").value = "";
  showProducts();
  byId("query").focus();
};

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
  if (quantity > 999) return announce("Limite de 999 unidades por produto.");
  if (quantity > 0) bag.set(id, quantity);
  else bag.delete(id);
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
  const message = ["Olá! Gostaria de fazer este pedido:", ""];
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
    const price = document.createElement("p");
    price.textContent = formatPrice(product.cents * qty);
    const controls = document.createElement("div");
    controls.className = "qty";
    const remove = control("Remover", "Remover " + product.name, "remove");
    remove.className = "remove";
    const more = control("+", "Aumentar quantidade de " + product.name, "plus");
    more.disabled = qty >= 999;
    controls.append(control("−", "Diminuir quantidade de " + product.name, "minus"), String(qty), more, remove);
    info.append(name, price, controls);
    row.append(image, info);
    list.append(row);
    message.push(qty + " × " + product.name + " (" + formatPrice(product.cents) + " cada) — " + price.textContent);
  }
  if (!units) list.textContent = "Sua sacola está vazia.";
  byId("badge").textContent = units;
  byId("subtotal").textContent = formatPrice(subtotal);
  message.push("", "Subtotal dos produtos: " + formatPrice(subtotal));
  const checkout = byId("checkout");
  checkout.hidden = units === 0;
  checkout.href = byId("whatsapp").href + "?text=" + encodeURIComponent(message.join("\n"));
  if (previousRow) {
    const next = list.querySelector('[data-id="' + previousRow.dataset.id + '"] [data-action="' + focused.dataset.action + '"]:enabled');
    (next || list.querySelector("button") || byId("continue")).focus();
  }
}
byId("lines").onclick = event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const id = button.closest(".line").dataset.id;
  const qty = bag.get(id);
  change(id, button.dataset.action === "remove" ? 0 : qty + (button.dataset.action === "plus" ? 1 : -1));
};
for (const [id, product] of products) {
  product.card.querySelector(".add").onclick = () => {
    announce(product.name + " adicionado à sacola.");
    change(id, (bag.get(id) || 0) + 1);
  };
}
const dialog = byId("bag");
byId("open").onclick = () => dialog.showModal();
byId("close").onclick = byId("continue").onclick = () => dialog.close();
window.addEventListener("storage", event => {
  if (event.key === storageKey || event.key === null) {
    bag = readBag();
    renderBag();
  }
});
renderBag();
