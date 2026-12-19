"use strict";

// Укажите только подходящий для публичного размещения рабочий контакт.
// Пример формата: "mailto:business@example.com". Пустое значение скрывает ссылку.
const CONTACT_URL = "";
const CONTACT_LABEL = "Связаться по рабочему контакту";

const $ = (selector, root = document) => root.querySelector(selector);
const menuToggle = $(".menu-toggle");
const navigation = $("#navigation");

function closeMenu() {
  navigation.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}
menuToggle.addEventListener("click", () => {
  const open = navigation.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});
navigation.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });
window.matchMedia("(min-width: 701px)").addEventListener("change", closeMenu);

if (CONTACT_URL && /^(https:\/\/|mailto:)/i.test(CONTACT_URL)) {
  const link = document.createElement("a");
  link.href = CONTACT_URL;
  link.textContent = CONTACT_LABEL + " ↗";
  link.className = "contact-link";
  $("#contact-link-area").replaceChildren(link);
}

const serviceSelect = $("#service-select");
const description = $("#description");
const status = $("#form-status");
document.querySelectorAll(".order").forEach(button => {
  button.addEventListener("click", () => {
    serviceSelect.value = button.dataset.service;
    status.textContent = "";
    $("#contact").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    description.focus({ preventScroll: true });
  });
});

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.append(field);
    field.select();
    let copied = false;
    try { copied = document.execCommand("copy"); } catch { /* use manual copy */ }
    field.remove();
    return copied;
  }
}
$("#brief-form").addEventListener("submit", async event => {
  event.preventDefault();
  if (!description.value.trim()) {
    status.textContent = "Пожалуйста, опишите задачу.";
    description.focus();
    return;
  }
  const deadline = $("#deadline").value.trim();
  const message = ["Здравствуйте! Хочу обсудить проект.", "Услуга: " + serviceSelect.value,
    "Задача: " + description.value.trim(), deadline && "Желаемый срок: " + deadline].filter(Boolean).join("\n");
  const old = $("#manual-copy");
  if (old) old.remove();
  if (await copyText(message)) {
    status.textContent = "Заявка скопирована. Вставьте её в сообщение для разработчика.";
  } else {
    status.textContent = "Автокопирование недоступно. Скопируйте текст из поля ниже.";
    const manual = document.createElement("textarea");
    manual.id = "manual-copy";
    manual.value = message;
    manual.readOnly = true;
    manual.setAttribute("aria-label", "Текст заявки для ручного копирования");
    status.after(manual);
    manual.focus();
    manual.select();
  }
});

// Демо открываются в стандартном доступном диалоговом окне.
const dialog = $("#demo-dialog");
const content = $("#demo-content");
const title = $("#demo-title");
let opener = null;
$("#dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener("close", () => { if (opener) opener.focus(); });
document.querySelectorAll("[data-demo]").forEach(button => {
  button.addEventListener("click", () => {
    opener = button;
    const demos = { cafe: renderCafe, calc: renderCalculator, tasks: renderTasks };
    demos[button.dataset.demo]();
    dialog.showModal();
    $("#dialog-close").focus();
  });
});

function renderCafe() {
  title.textContent = "Morning Coffee";
  content.innerHTML = `<div class="demo-box">
    <h3>Время для кофе.</h3><p>Вымышленная кофейня. Выберите категорию, чтобы посмотреть пример меню.</p>
    <div class="demo-row" role="group" aria-label="Категория меню">
      <button class="button primary category" data-category="coffee" aria-pressed="true" type="button">Кофе</button>
      <button class="button secondary category" data-category="dessert" aria-pressed="false" type="button">Десерты</button>
    </div><ul class="demo-list" id="cafe-menu" aria-live="polite"></ul>
  </div>`;
  const menus = { coffee: [["Капучино", "180 ₽"], ["Латте", "210 ₽"], ["Американо", "150 ₽"]], dessert: [["Круассан", "150 ₽"], ["Чизкейк", "240 ₽"], ["Печенье", "90 ₽"]] };
  function show(category) {
    const list = $("#cafe-menu");
    list.replaceChildren(...menus[category].map(([name, price]) => {
      const row = document.createElement("li"), label = document.createElement("span"), value = document.createElement("strong");
      label.textContent = name; value.textContent = price; row.append(label, value); return row;
    }));
    content.querySelectorAll(".category").forEach(button => {
      const active = button.dataset.category === category;
      button.classList.toggle("primary", active);
      button.classList.toggle("secondary", !active);
      button.setAttribute("aria-pressed", String(active));
    });
  }
  content.querySelectorAll(".category").forEach(button => button.addEventListener("click", () => show(button.dataset.category)));
  show("coffee");
}

function renderCalculator() {
  title.textContent = "Estimate";
  content.innerHTML = `<div class="demo-box">
    <p>Учебный калькулятор: базовая цена + стоимость дополнительных блоков.</p>
    <label class="demo-label" for="project-type">Тип сайта</label>
    <select id="project-type"><option value="500">Сайт-визитка</option><option value="1000" selected>Лендинг</option></select>
    <div class="mini-line" style="font-size:14px;margin-top:20px"><label for="blocks">Количество блоков</label><strong id="block-count">3</strong></div>
    <input id="blocks" type="range" min="1" max="8" value="3">
    <div class="demo-total"><span>Ориентировочная цена</span><strong id="estimate-price" aria-live="polite"></strong></div>
    <p class="fineprint">Это демонстрационный расчёт, не окончательная смета.</p>
  </div>`;
  const type = $("#project-type"), blocks = $("#blocks");
  function update() {
    $("#block-count").textContent = blocks.value;
    const base = Number(type.value);
    const included = base === 500 ? 3 : 5;
    const price = base + Math.max(0, Number(blocks.value) - included) * 200;
    $("#estimate-price").textContent = price.toLocaleString("ru-RU") + " ₽";
  }
  type.addEventListener("change", update);
  blocks.addEventListener("input", update);
  update();
}

const storageKey = "vertex-web-demo-tasks-v1";
const initialTasks = [{text:"Составить план",done:true},{text:"Сделать макет",done:false},{text:"Проверить сайт",done:false}];
let tasks = initialTasks.map(task => ({...task}));
let canSave = true;
try {
  const raw = localStorage.getItem(storageKey);
  if (raw !== null) {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) tasks = parsed.filter(task => task && typeof task.text === "string" && typeof task.done === "boolean").slice(0,100).map(task => ({text:task.text.slice(0,120),done:task.done}));
  }
} catch { canSave = false; }

function renderTasks() {
  title.textContent = "Focus";
  content.innerHTML = `<div class="demo-box">
    <p>Добавьте задачу, отметьте выполнение или удалите ненужную. Список сохраняется в этом браузере, если доступно локальное хранилище.</p>
    <form class="task-add" id="task-form"><input id="new-task" aria-label="Новая задача" placeholder="Новая задача…" maxlength="120" required><button class="button primary" type="submit">Добавить</button></form>
    <div class="demo-progress" aria-hidden="true"><span id="task-progress"></span></div>
    <p id="task-count" role="status"></p><ul class="demo-list" id="task-list"></ul><p id="storage-note" role="status"></p>
  </div>`;
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(tasks)); canSave = true; }
    catch { canSave = false; }
  }
  function update() {
    const list = $("#task-list");
    list.replaceChildren();
    tasks.forEach((task, index) => {
      const row = document.createElement("li");
      const label = document.createElement("label");
      label.className = "task-label";
      const checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.checked = task.done;
      const text = document.createElement("span"); text.textContent = task.text;
      checkbox.addEventListener("change", () => { task.done = checkbox.checked; save(); summary(); });
      label.append(checkbox,text);
      const remove = document.createElement("button"); remove.type = "button"; remove.className = "delete-task"; remove.textContent = "Удалить";
      remove.setAttribute("aria-label", "Удалить задачу: " + task.text);
      remove.addEventListener("click", () => { tasks.splice(index,1); save(); update(); $("#new-task").focus(); });
      row.append(label, remove); list.append(row);
    });
    summary();
  }
  function summary() {
    const done = tasks.filter(task => task.done).length;
    $("#task-progress").style.width = (tasks.length ? done / tasks.length * 100 : 0) + "%";
    $("#task-count").textContent = done + " из " + tasks.length + " выполнено";
    $("#storage-note").textContent = canSave ? "" : "Локальное сохранение недоступно.";
  }
  $("#task-form").addEventListener("submit", event => {
    event.preventDefault();
    const field = $("#new-task");
    const text = field.value.trim();
    if (!text || tasks.length >= 100) return;
    tasks.push({text,done:false}); field.value = ""; save(); update(); field.focus();
  });
  update();
}
