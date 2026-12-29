import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  doc,
  onSnapshot,
  setDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const DEFAULT_TEXTS = [
  "Dystopia turns out to just be London (or UK)",
  "These characters were definitely created by the toy making department",
  "They really want the kids to meme this film",
  "New crush unlocked",
  "That actor from that thing\u2026 you know, I think it was BBC",
  "Am I so out of touch? No, it\u2019s the reviewers that were wrong",
  "The director is also the actor! Woah!",
  "Surprise sex",
  "Surprise straightness",
  "Boomer snowflake criticism of Gen Z",
  "Jarring vampire mention (Saltburn, Resurrection, Marty Supreme\u2026)",
  "PUNishing",
  "FREE SPACE",
  "Surprise queerness",
  "This is just the writer revealing their kink to the world",
  "Gave me the HORN dawg",
  "A MUSICALLLL \u{1F3B9}\u{1FA84}\u{1F4E3}",
  "Wilhelm scream",
  "DID THEY EVEN READ THE BOOK?!",
  "Funky transition (star wipe and friends)",
  "Laughed more than three times",
  "Banging soundtrack",
  "Robert Pattinson",
  "Reference to classic Hollywood film",
  "Add the final trope here\u2026"
];

const FREE_INDEX = 12;
const PLACEHOLDER_INDEX = 24;
const PLACEHOLDER_DEFAULT = DEFAULT_TEXTS[PLACEHOLDER_INDEX];
const STORE_KEY = "media-bingo-local-docs";

const configured = Object.values(firebaseConfig).every(
  (v) => typeof v === "string" && !v.startsWith("PASTE_")
);

let db = null;
let docs = {};

const banner = document.getElementById("banner");
const grid = document.getElementById("grid");
const progress = document.getElementById("progress");
const historyList = document.getElementById("history");
const modal = document.getElementById("modal");

function showBanner(text) {
  banner.textContent = text;
  banner.hidden = false;
}

const LINES = [];
for (let r = 0; r < 5; r++) LINES.push([0, 1, 2, 3, 4].map((c) => r * 5 + c));
for (let c = 0; c < 5; c++) LINES.push([0, 1, 2, 3, 4].map((r) => r * 5 + c));
LINES.push([0, 6, 12, 18, 24]);
LINES.push([4, 8, 12, 16, 20]);

function loadLocal() {
  try {
    docs = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
  } catch {
    docs = {};
  }
}

function persistLocal() {
  localStorage.setItem(STORE_KEY, JSON.stringify(docs));
}

async function saveSquare(i, data) {
  if (configured) {
    await setDoc(doc(db, "squares", String(i)), data, { merge: true });
  } else {
    docs[String(i)] = { ...(docs[String(i)] || {}), ...data };
    persistLocal();
    render();
  }
}

function squareText(i) {
  const d = docs[String(i)];
  return (d && d.text) || DEFAULT_TEXTS[i];
}

function isTicked(i) {
  if (i === FREE_INDEX) return true;
  const d = docs[String(i)];
  return !!(d && d.ticked);
}

function isPlaceholder(i) {
  return i === PLACEHOLDER_INDEX && !(docs[String(i)] && docs[String(i)].text);
}

function bingoCells() {
  const set = new Set();
  for (const line of LINES) {
    if (line.every(isTicked)) line.forEach((i) => set.add(i));
  }
  return set;
}

function render() {
  const bingo = bingoCells();
  grid.innerHTML = "";
  let tickCount = 0;

  for (let i = 0; i < 25; i++) {
    const d = docs[String(i)] || {};
    const ticked = isTicked(i);
    if (ticked && i !== FREE_INDEX) tickCount++;

    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "cell";
    if (ticked) cell.classList.add("ticked");
    if (i === FREE_INDEX) cell.classList.add("free");
    if (bingo.has(i)) cell.classList.add("bingo");

    const trope = document.createElement("span");
    trope.className = "trope";
    trope.textContent = squareText(i);
    cell.appendChild(trope);

    if (ticked && i !== FREE_INDEX && d.name) {
      const who = document.createElement("span");
      who.className = "who";
      who.textContent = d.name;
      cell.appendChild(who);
    }

    const hint = document.createElement("span");
    hint.className = "edit-hint";
    hint.textContent = "\u270E";
    cell.appendChild(hint);

    cell.addEventListener("click", () => openModal(i));
    grid.appendChild(cell);
  }

  progress.textContent = `${tickCount} / 24 squares ticked`;
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = "";
  const entries = Object.entries(docs)
    .filter(([i, d]) => d.ticked && d.name && Number(i) !== FREE_INDEX)
    .map(([i, d]) => ({ i: Number(i), ...d }))
    .sort((a, b) => (b.ts || 0) - (a.ts || 0));

  if (entries.length === 0) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "Nothing ticked off yet. Watch something!";
    historyList.appendChild(li);
    return;
  }

  for (const e of entries) {
    const li = document.createElement("li");
    const name = document.createElement("span");
    name.className = "h-name";
    name.textContent = e.name;
    const pre = document.createElement("span");
    pre.textContent = "ticked";
    const trope = document.createElement("span");
    trope.textContent = `\u201C${squareText(e.i)}\u201D`;
    const mid = document.createElement("span");
    mid.textContent = "with";
    const show = document.createElement("span");
    show.className = "h-show";
    show.textContent = e.show || "(no show given)";
    const when = document.createElement("span");
    when.className = "h-when";
    when.textContent = e.ts ? new Date(e.ts).toLocaleDateString() : "";

    li.append(name, pre, trope, mid, show, when);
    historyList.appendChild(li);
  }
}

function openModal(i) {
  const d = docs[String(i)] || {};
  const text = squareText(i);
  const ticked = isTicked(i);
  const placeholder = isPlaceholder(i);
  modal.innerHTML = "";

  const title = document.createElement("h2");
  title.textContent = placeholder ? "Add the final trope" : text;
  modal.appendChild(title);

  if (i === FREE_INDEX) {
    const info = document.createElement("div");
    info.className = "info";
    info.textContent = "Free square \u2014 always ticked. Rename it to whatever you like below.";
    modal.appendChild(info);
  } else if (ticked) {
    const info = document.createElement("div");
    info.className = "info";
    info.textContent = `Ticked by ${d.name || "someone"}${d.show ? ` \u2014 watching \u201C${d.show}\u201D` : ""}`;
    modal.appendChild(info);
  } else if (placeholder) {
    const info = document.createElement("div");
    info.className = "info";
    info.textContent = "This square has no trope yet. Give it one below, then it can be ticked like any other.";
    modal.appendChild(info);
  }

  if (!ticked && !placeholder) {
    const nameLabel = document.createElement("label");
    nameLabel.textContent = "Your name";
    const nameInput = document.createElement("input");
    nameInput.id = "name-input";
    nameInput.maxLength = 40;
    nameInput.placeholder = "e.g. Alex";

    const showLabel = document.createElement("label");
    showLabel.textContent = "What did you watch?";
    const showInput = document.createElement("input");
    showInput.id = "show-input";
    showInput.maxLength = 120;
    showInput.placeholder = "e.g. Saltburn";

    const actions = document.createElement("div");
    actions.className = "actions";
    const tickBtn = document.createElement("button");
    tickBtn.className = "primary";
    tickBtn.textContent = "Tick it off";
    tickBtn.addEventListener("click", async () => {
      const name = nameInput.value.trim();
      if (!name) {
        nameInput.focus();
        return;
      }
      await saveSquare(i, {
        ticked: true,
        name,
        show: showInput.value.trim(),
        ts: Date.now()
      });
      modal.close();
    });

    actions.appendChild(tickBtn);
    modal.append(nameLabel, nameInput, showLabel, showInput, actions);
  }

  if (ticked && i !== FREE_INDEX) {
    const actions = document.createElement("div");
    actions.className = "actions";
    const untickBtn = document.createElement("button");
    untickBtn.className = "danger";
    untickBtn.textContent = "Un-tick this square";
    untickBtn.addEventListener("click", async () => {
      await saveSquare(i, { ticked: false, name: "", show: "", ts: 0 });
      modal.close();
    });
    actions.appendChild(untickBtn);
    modal.appendChild(actions);
  }

  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = "Edit square text";
  const editLabel = document.createElement("label");
  editLabel.textContent = "Trope for this square";
  const editText = document.createElement("input");
  editText.id = "edit-text";
  editText.maxLength = 120;
  editText.value = placeholder ? "" : text;
  editText.placeholder = placeholder ? "e.g. That is clearly a wig" : "";
  const editActions = document.createElement("div");
  editActions.className = "actions";
  const saveBtn = document.createElement("button");
  saveBtn.className = "secondary";
  saveBtn.textContent = "Save text";
  saveBtn.addEventListener("click", async () => {
    const value = editText.value.trim();
    if (!value) {
      editText.focus();
      return;
    }
    await saveSquare(i, { text: value });
    modal.close();
    render();
  });
  editActions.appendChild(saveBtn);
  details.append(summary, editLabel, editText, editActions);
  modal.appendChild(details);

  const closeActions = document.createElement("div");
  closeActions.className = "actions";
  const closeBtn = document.createElement("button");
  closeBtn.className = "secondary";
  closeBtn.textContent = "Close";
  closeBtn.addEventListener("click", () => modal.close());
  closeActions.appendChild(closeBtn);
  modal.appendChild(closeActions);

  modal.showModal();
}

if (configured) {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  onSnapshot(
    collection(db, "squares"),
    (snap) => {
      docs = {};
      snap.forEach((d) => {
        docs[d.id] = d.data();
      });
      render();
    },
    (err) => showBanner(`Firebase error: ${err.message}`)
  );
} else {
  showBanner(
    "\u26A0\uFE0F Firebase not configured yet \u2014 the board works, but ticks are saved on this device only. See README.md."
  );
  loadLocal();
  render();
}
