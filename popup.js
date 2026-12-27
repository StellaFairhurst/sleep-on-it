const $ = (id) => document.getElementById(id);
const store = chrome.storage.local;
let page = null; // the product page you have open
let undoItem = null;

const money = (amount, currency) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(amount);

function timeLeft(ms) {
  const minutes = Math.ceil(ms / 60000);
  if (minutes < 60) return `${minutes} min left`;
  const hours = Math.ceil(minutes / 60);
  if (hours <= 48) return `${hours} hours left`;
  return `${Math.ceil(hours / 24)} days left`;
}

async function getItems() {
  const all = await store.get(null);
  return Object.entries(all).filter(([key]) => key.startsWith("item:")).map(([, item]) => item);
}

const save = (item) => store.set({ ["item:" + item.id]: item });

async function decide(item, status) {
  await save({ ...item, status });
  undoItem = item;
  $("message").firstElementChild.textContent = status === "skipped" ? "Let go." : "Marked as bought.";
  $("message").hidden = false;
  await draw();
  if (status === "bought") chrome.tabs.create({ url: item.url });
}

function button(text, onClick, main = false) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  if (main) b.className = "main";
  b.addEventListener("click", onClick);
  return b;
}

async function draw() {
  const items = await getItems();
  const now = Date.now();

  // Total up what you decided not to buy, one total per currency.
  const totals = {};
  const skipped = items.filter((i) => i.status === "skipped");
  for (const i of skipped) if (i.price) totals[i.currency] = (totals[i.currency] || 0) + i.price;
  const sums = Object.entries(totals).map(([currency, sum]) => money(sum, currency));
  $("saved").textContent = sums.length
    ? `${sums.join(" + ")} not spent`
    : skipped.length ? `${skipped.length} let go so far` : "Want it? Wait first.";

  const waiting = items.filter((i) => i.status === "waiting").sort((a, b) => a.readyAt - b.readyAt);
  $("list").replaceChildren(...waiting.map((item) => {
    const ready = item.readyAt <= now;
    const card = document.createElement("article");
    if (ready) card.className = "ready";
    const title = document.createElement("h2");
    title.textContent = item.name; // textContent keeps a shop's text from running as code
    const info = document.createElement("p");
    info.textContent = [item.price ? money(item.price, item.currency) : "", ready ? "Still want it?" : timeLeft(item.readyAt - now)]
      .filter(Boolean).join(", ");
    const actions = document.createElement("div");
    actions.className = "actions";
    if (ready) actions.append(button("Yes, buy it", () => decide(item, "bought")));
    actions.append(button("Let it go", () => decide(item, "skipped"), ready));
    card.append(title, info, actions);
    return card;
  }));
  if (!waiting.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "Nothing is waiting.";
    $("list").append(empty);
  }

  const alreadyAdded = page && waiting.some((i) => i.url === page.url);
  $("add").hidden = !page || alreadyAdded;
  $("hint").hidden = Boolean(page);
}

$("add").addEventListener("submit", async (event) => {
  event.preventDefault();
  const hours = Number($("wait").value);
  await save({
    id: crypto.randomUUID(),
    name: $("name").value.trim(),
    price: $("price").value ? Number($("price").value) : null,
    currency: page.currency,
    url: page.url,
    status: "waiting",
    readyAt: Date.now() + hours * 60 * 60 * 1000,
  });
  await store.set({ hours });
  $("message").hidden = true;
  await draw();
});

$("undo").addEventListener("click", async () => {
  if (undoItem) await save(undoItem);
  $("message").hidden = true;
  await draw();
});

async function start() {
  const { hours = 48 } = await store.get("hours");
  $("wait").value = String(hours);
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (/^https?:/.test(tab?.url ?? "")) {
    page = { url: tab.url, name: tab.title, price: null, currency: "GBP" };
    try {
      const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readProduct });
      Object.assign(page, result);
    } catch { /* Chrome blocks some pages, so you can type the details instead */ }
    $("name").value = page.name;
    $("price").value = page.price ?? "";
    $("currency").textContent = page.currency;
  }
  await draw();
}
start();
