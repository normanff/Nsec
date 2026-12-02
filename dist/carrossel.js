const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const millisecondsPerTurn = 120000;

let scrolling = false;
let scrollTimer;
const motionControllers = [];
window.addEventListener("scroll", () => {
  if (!scrolling) {
    scrolling = true;
    motionControllers.forEach(schedule => schedule());
  }
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    scrolling = false;
    motionControllers.forEach(schedule => schedule());
  }, 120);
}, { passive: true });

function mountCarousel(section) {
  const ring = section.querySelector("ul");
  const cards = Array.from(ring.children);
  const viewport = document.createElement("div");
  viewport.className = "cylinder";
  ring.before(viewport);
  viewport.append(ring);

  let position = 0;
  let visible = false;
  let frame;
  let previousTime;
  let activeIndex = -1;
  let drag = null;
  let target = null;
  let dragged = false;
  let velocity = cards.length / millisecondsPerTurn;
  cards.forEach((card, index) => {
    card.querySelector("img").draggable = false;
    const select = document.createElement("button");
    select.className = "select-product";
    select.type = "button";
    select.tabIndex = -1;
    select.setAttribute("aria-label", "Centralizar " + card.querySelector("h3").textContent);
    select.onclick = event => {
      if (event.detail && dragged) return;
      const lap = Math.round((position - index) / cards.length);
      target = index + lap * cards.length;
      velocity = 0;
      if (reducedMotion.matches) {
        position = target;
        target = null;
        render();
      }
    };
    card.append(select);
  });
  const controls = document.createElement("div");
  controls.className = "carousel-controls";
  viewport.after(controls);
  function button(label, caption, action) {
    const el = document.createElement("button");
    el.type = "button";
    el.setAttribute("aria-label", label);
    el.textContent = caption;
    el.onclick = action;
    controls.append(el);
    return el;
  }
  button("Produto anterior", "‹", () => manualMove(-1));
  const count = document.createElement("output");
  controls.append(count);
  button("Próximo produto", "›", () => manualMove(1));
  count.setAttribute("aria-live", "off");
  const order = document.createElement("a");
  order.className = "order-link";
  controls.after(order);
  const contact = document.getElementById("whatsapp").href;
  let stride;

  function render() {
    const nearest = Math.round(position);
    const index = ((nearest % cards.length) + cards.length) % cards.length;
    const half = cards.length / 2;
    cards.forEach((card, i) => {
      // Wrap the row outside the viewport and bend it gently away from the center.
      const offset = ((i - position + half) % cards.length + cards.length) % cards.length - half;
      const distance = Math.abs(offset);
      const tilt = Math.max(-32, Math.min(32, offset * 11));
      card.style.transform = "translateX(" + offset * stride + "px) translateZ(" +
        (-12 * distance * distance) + "px) rotateY(" + tilt + "deg)";
    });
    if (index === activeIndex) return;
    activeIndex = index;
    count.textContent = (index + 1) + " / " + cards.length;
    const name = cards[index].querySelector("h3").textContent;
    const price = cards[index].querySelector("p").textContent;
    order.textContent = "Pedir " + name + " pelo WhatsApp";
    order.href = contact + "?text=" + encodeURIComponent("Olá! Gostaria de pedir " + name + " por " + price + ".");
  }
  function tick(time) {
    if (previousTime !== undefined) {
      const elapsed = Math.min(time - previousTime, 64);
      const cruise = cards.length / millisecondsPerTurn;
      if (target !== null) {
        position += (target - position) * (1 - Math.exp(-elapsed / 85));
        if (Math.abs(target - position) < .002) {
          position = target;
          target = null;
        }
      } else {
        velocity = cruise + (velocity - cruise) * Math.exp(-elapsed / 260);
        position += elapsed * velocity;
      }
      render();
    }
    previousTime = time;
    frame = requestAnimationFrame(tick);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    previousTime = undefined;
    if (!drag && !scrolling && !reducedMotion.matches && visible && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  }
  function manualMove(distance) {
    target = null;
    velocity = cards.length / millisecondsPerTurn;
    position = Math.round(position) + distance;
    render();
  }
  section.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      manualMove(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  viewport.onpointerdown = event => {
    if (drag || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, startX: event.clientX, time: event.timeStamp };
    dragged = false;
    target = null;
    velocity = 0;
    schedule();
    event.target.setPointerCapture(event.pointerId);
    viewport.classList.add("dragging");
  };
  viewport.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    const distance = (drag.x - event.clientX) / stride;
    if (Math.abs(event.clientX - drag.startX) > 6) dragged = true;
    const elapsed = Math.max(1, event.timeStamp - drag.time);
    const speed = Math.max(-.008, Math.min(.008, distance / elapsed));
    velocity += (speed - velocity) * (1 - Math.exp(-elapsed / 28));
    position += distance;
    drag.x = event.clientX;
    drag.time = event.timeStamp;
    render();
  };
  function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    if (event.type === "pointerup") {
      if (Math.abs(event.clientX - drag.startX) > 6) dragged = true;
      position += (drag.x - event.clientX) / stride;
      velocity *= Math.exp(-Math.max(0, event.timeStamp - drag.time) / 60);
      render();
    } else {
      velocity = 0;
    }
    drag = null;
    viewport.classList.remove("dragging");
    schedule();
  }
  viewport.onpointerup = finishDrag;
  viewport.onpointercancel = finishDrag;
  viewport.onlostpointercapture = finishDrag;
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .25;
    viewport.classList.toggle("in-view", visible);
    schedule();
  }, { threshold: .25 }).observe(viewport);
  motionControllers.push(schedule);
  document.addEventListener("visibilitychange", schedule);
  reducedMotion.addEventListener("change", schedule);
  function resize() {
    stride = ring.offsetWidth + Math.min(22, viewport.clientWidth * .024);
    render();
  }
  resize();
  new ResizeObserver(resize).observe(viewport);
}
document.querySelectorAll("main section").forEach(mountCarousel);

function trackCategory(menu) {
  const links = Array.from(menu.querySelectorAll("a"));
  const headings = links.map(link => document.querySelector(link.hash));
  let offsets = [];
  let current = -1;
  function update() {
    const index = Math.max(0, offsets.findLastIndex(top => top <= window.scrollY));
    if (index === current) return;
    current = index;
    links.forEach((link, i) => {
      if (i === Math.max(0, index)) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  function measure() {
    const height = menu.offsetHeight;
    const threshold = height + window.innerHeight * .22;
    offsets = headings.map(heading => heading.getBoundingClientRect().top + window.scrollY - threshold);
    document.documentElement.style.setProperty("--altura-menu", height + "px");
    update();
  }
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", measure);
  const observer = new ResizeObserver(measure);
  observer.observe(menu);
  headings.forEach(heading => observer.observe(heading.parentElement));
  measure();
}
trackCategory(document.querySelector(".categorias"));
