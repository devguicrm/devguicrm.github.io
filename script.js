"use strict";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

$("#year").textContent = new Date().getFullYear();

/* ---------- Aviso rápido ---------- */
const toast = $("#toast");
let toastTimer;
function notify(text) {
  toast.textContent = text;
  toast.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("on"), 5000);
}

/* ---------- Tema claro / escuro ---------- */
const root = document.documentElement;
$("#themeButton").addEventListener("click", () => {
  const current = root.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  root.dataset.theme = current === "dark" ? "light" : "dark";
  try { localStorage.setItem("theme", root.dataset.theme); } catch { /* navegação privada */ }
});

/* ---------- Menu no celular ---------- */
const menu = $("#menu");
const menuButton = $("#menuButton");
function setMenu(open) {
  menu.classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  document.body.style.overflow = open ? "hidden" : "";
}
menuButton.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
menu.addEventListener("click", (event) => { if (event.target.closest("a")) setMenu(false); });
matchMedia("(min-width: 1121px)").addEventListener("change", () => setMenu(false));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.classList.contains("open")) { setMenu(false); menuButton.focus(); }
});

/* ---------- Link ativo na navbar ---------- */
const links = $$("a", menu);
const sections = $$("main > section");
const langLink = $("#langLink");
const langPage = langLink.getAttribute("href");
function markSection() {
  const line = innerHeight * 0.4;
  let current = sections.filter((section) => section.getBoundingClientRect().top <= line).pop() || sections[0];
  if (innerHeight + scrollY >= root.scrollHeight - 4) current = sections.at(-1);
  links.forEach((link) => {
    if (link.hash === `#${current.id}`) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
  // Trocar de idioma mantém a pessoa na mesma seção
  langLink.href = current.id === "home" ? langPage : `${langPage}#${current.id}`;
}
let ticking = false;
addEventListener("scroll", () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { markSection(); ticking = false; });
}, { passive: true });
addEventListener("resize", markSection);
markSection();

/* ---------- Reações ao mouse e ações rápidas ---------- */
// O botão de pausa da capa (coder.js) grava data-motion="off" na página
const moving = () => root.dataset.motion !== "off" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  // A captura do projeto inclina na direção do cursor
  $$(".shot").forEach((shot) => {
    shot.addEventListener("pointermove", (event) => {
      if (!moving()) return;
      const box = shot.getBoundingClientRect();
      shot.style.setProperty("--ry", `${((event.clientX - box.left) / box.width - 0.5) * 9}deg`);
      shot.style.setProperty("--rx", `${(0.5 - (event.clientY - box.top) / box.height) * 7}deg`);
    });
    shot.addEventListener("pointerleave", () => { shot.style.removeProperty("--rx"); shot.style.removeProperty("--ry"); });
  });
  // Uma luz acompanha o cursor nos cartões de habilidades
  $$(".skill").forEach((card) => card.addEventListener("pointermove", (event) => {
    const box = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${event.clientX - box.left}px`);
    card.style.setProperty("--my", `${event.clientY - box.top}px`);
  }));
}
// As ações rápidas aparecem depois da capa e saem quando o contato já está na tela
const dock = $("#dock");
const covered = new Set();
const dockWatch = new IntersectionObserver((entries) => {
  entries.forEach((entry) => covered[entry.isIntersecting ? "add" : "delete"](entry.target));
  dock.classList.toggle("on", !covered.size);
});
[$("#home"), $("#contact"), $(".footer")].forEach((area) => dockWatch.observe(area));

/* ---------- Filtro de projetos ---------- */
const filters = $$("[data-filter]");
const projects = $$(".project");
const filterStatus = $("#filterStatus");
filters.forEach((button) => button.addEventListener("click", () => {
  const kind = button.dataset.filter;
  filters.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
  projects.forEach((project) => { project.hidden = kind !== "all" && project.dataset.kind !== kind; });
  const shown = projects.filter((project) => !project.hidden);
  filterStatus.textContent = filterStatus.dataset.text.replace("{n}", shown.length);
  if (moving()) shown.forEach((project, i) => project.animate(
    [{ opacity: 0, transform: "translateY(24px) scale(.97)" }, { opacity: 1, transform: "none" }],
    { duration: 420, delay: i * 45, easing: "cubic-bezier(.2, .7, .2, 1)", fill: "backwards" }
  ));
}));

/* ---------- Contato ---------- */
const copyMail = $("#copyMail");
copyMail.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(copyMail.dataset.mail);
    notify(copyMail.dataset.ok);
  } catch {
    notify(`${copyMail.dataset.fail}: ${copyMail.dataset.mail}`);
  }
});

const form = $("#contactForm");
const fields = $$("input, select, textarea", form);
function check(field) {
  const empty = !field.value.trim();
  const message = empty ? form.dataset.required : field.validity.valid ? "" : form.dataset.invalid;
  const id = `${field.id}-error`;
  let error = document.getElementById(id);
  if (!message) {
    error?.remove();
    field.removeAttribute("aria-invalid");
    field.removeAttribute("aria-describedby");
    return true;
  }
  if (!error) {
    error = document.createElement("p");
    error.id = id;
    error.className = "error";
    field.after(error);
  }
  error.textContent = message;
  field.setAttribute("aria-invalid", "true");
  field.setAttribute("aria-describedby", id);
  return false;
}
fields.forEach((field) => field.addEventListener("input", () => {
  if (field.hasAttribute("aria-invalid")) check(field);
}));
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const wrong = fields.filter((field) => !check(field));
  if (wrong.length) { wrong[0].focus(); return; }

  const [name, email, subject, message] = fields.map((field) => field.value.trim());
  const [nameLabel, emailLabel] = $$("label", form).map((label) => label.textContent);
  const body = `${nameLabel}: ${name}\r\n${emailLabel}: ${email}\r\n\r\n${message}`;
  if (event.submitter?.value === "wa") {
    open(`${form.dataset.wa}?text=${encodeURIComponent(`${subject}\n\n${body.replaceAll("\r", "")}`)}`, "_blank", "noopener");
  } else {
    location.href = `mailto:${form.dataset.mail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    notify(form.dataset.opened);
  }
});

/* ---------- Modo apresentação ----------
   Os slides são montados a partir do conteúdo da própria página:
   ao editar um projeto ou emprego no HTML, a apresentação acompanha.
   Projetos com data-star no HTML viram slides. */
const deck = $("#deck");
const slides = $("#slides");
const counter = $("#deckCount");
const previous = $("#deckPrev");
const next = $("#deckNext");
let index = 0;

function make(tag, className, ...children) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children.filter(Boolean));
  return element;
}
const copy = (selector, from = document) => {
  const element = $(selector, from).cloneNode(true);
  element.removeAttribute("id");
  if (element.matches("img")) { element.loading = "eager"; element.removeAttribute("class"); }
  return element;
};
const heading = (selector) => make("h2", "", $(selector).textContent);
const slide = (...children) => make("section", "slide", make("div", "", ...children));
const column = (title, text, key) => make("div", "", make("h3", "", title), key && make("p", "key", key), text && make("p", "", text));

function buildSlides() {
  const photo = copy("#about img");
  slides.append(
    slide(make("div", "split", make("div", "", heading("h1"), copy(".role"), copy(".intro")), copy(".hero-art img"))),
    slide(make("div", "split", photo, make("div", "", heading("#about h2"), ...$$("#about p").slice(0, 2).map((p) => p.cloneNode(true))))),
    slide(heading("#skills h2"), make("div", "cols", ...$$(".skill").map((item) => column($("h3", item).textContent, $("p", item).textContent)))),
    slide(heading("#experience h2"), make("div", "cols", ...$$(".job").map((item) => column($("h3", item).textContent, $(".company", item).textContent, $(".when", item).textContent)))),
    ...$$(".project[data-star]").map((item) => slide(make("div", "split",
      make("div", "", make("h2", "", $("h3", item).textContent), make("p", "", $("p", item).textContent), copy(".links", item)),
      copy("img", item)))),
    slide(heading("#education h2"), make("div", "cols", ...$$(".diploma").map((item) => column($("h3", item).textContent, $("p", item).innerText, $(".done", item).textContent.trim())))),
    slide(heading("#contact h2"), make("div", "cols", ...$$(".channels a").map((link) => {
      const clone = link.cloneNode(true);
      clone.querySelector("svg").remove();
      return make("div", "", make("p", "links", clone));
    })))
  );
}
function showCount() {
  counter.textContent = `${index + 1} / ${slides.children.length}`;
  previous.disabled = index === 0;
  next.disabled = index === slides.children.length - 1;
}
function goTo(target) {
  index = Math.max(0, Math.min(slides.children.length - 1, target));
  // A troca é imediata; a entrada suave de cada slide é feita no CSS (.slide.on)
  slides.scrollTo({ left: index * slides.clientWidth, behavior: "instant" });
  [...slides.children].forEach((item, i) => item.classList.toggle("on", i === index));
  showCount();
}
function openDeck() {
  if (deck.open) return;
  if (!slides.children.length) buildSlides();
  setMenu(false);
  deck.showModal();
  slides.focus();
  goTo(0);
}
$$("[data-deck]").forEach((button) => button.addEventListener("click", openDeck));
previous.addEventListener("click", () => goTo(index - 1));
next.addEventListener("click", () => goTo(index + 1));
$("#deckClose").addEventListener("click", () => deck.close());
deck.addEventListener("close", () => {
  if (location.hash === `#${deck.dataset.hash}`) history.replaceState(null, "", location.pathname);
});
deck.addEventListener("keydown", (event) => {
  const last = slides.children.length - 1;
  const target = { ArrowRight: index + 1, PageDown: index + 1, ArrowLeft: index - 1, PageUp: index - 1, Home: 0, End: last }[event.key];
  if (target === undefined) return;
  event.preventDefault();
  goTo(target);
});
// Arrastar no celular também atualiza o contador
let settle;
slides.addEventListener("scroll", () => {
  clearTimeout(settle);
  settle = setTimeout(() => {
    if (!slides.clientWidth) return;
    index = Math.round(slides.scrollLeft / slides.clientWidth);
    showCount();
  }, 120);
}, { passive: true });
addEventListener("resize", () => { if (deck.open) goTo(index); });

// Link direto: pt-br.html#apresentacao ou index.html#presentation
function openFromHash() { if (location.hash === `#${deck.dataset.hash}`) openDeck(); }
addEventListener("hashchange", openFromHash);
openFromHash();
