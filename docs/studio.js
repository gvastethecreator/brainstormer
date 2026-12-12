"use strict";

const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const turn = Math.PI * 2;
const ink = "#14120f", paper = "#fff7e1", yellow = "#ffda4f", pink = "#ff91bc";

// The two proposals share one screen print. Draw the plate only once.
function makePlate() {
  const plate = document.createElement("canvas");
  plate.width = plate.height = 900;
  const c = plate.getContext("2d");
  function path(d, color) {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  }
  function disk(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, turn);
    c.fill();
  }
  function star(x, y, size, color) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    path("M0 -1 Q.08 -.1 .78 0 Q.08 .1 0 1 Q-.08 .1 -.78 0 Q-.08 -.1 0 -1", color);
    c.restore();
  }
  c.fillStyle = ink;
  c.fillRect(0, 0, 900, 900);
  c.save();
  c.translate(450, 450);
  for (let i = 0; i < 34; i++) {
    c.rotate(turn / 34);
    path("M-36 -260 L-47 -590 9 -340 21 -238Z", i % 3 ? yellow : pink);
  }
  c.restore();
  disk(450, 450, 320, ink);
  disk(450, 450, 302, pink);
  for (let y = 157; y < 750; y += 13) {
    for (let x = 160; x < 747; x += 13) {
      if (Math.hypot(x - 450, y - 450) < 296) disk(x, y, 1 + (y - 157) / 160, ink);
    }
  }
  path("M-5 66 100 -8H220L-5 165ZM704 -5H820L905 57V154Z", paper);
  path("M-5 256 125 162 185 223 61 346Z M725 168 790 189 909 288 894 367Z", ink);
  star(118, 208, 67, paper);
  star(789, 191, 60, paper);
  star(833, 143, 24, pink);
  star(83, 284, 27, pink);
  path("M12 477Q400 29 888 418 494 874 12 477Z", ink);
  path("M75 469Q433 128 818 424 477 770 75 469Z", paper);
  disk(450, 448, 174, ink);
  disk(450, 448, 145, yellow);
  disk(450, 448, 112, ink);
  star(445, 448, 92, paper);
  disk(513, 392, 15, pink);
  path("M0 603 184 743 279 681 465 787 655 681 742 723 900 567V900H0Z", ink);
  for (let j = 0; j < 4; j++) {
    c.save();
    c.translate(-14, 32 + j * 53);
    path("M0 603 195 743 290 681 480 787 670 681 757 723 928 567V600L757 756 670 714 480 820 290 714 195 776 0 636Z", [yellow, pink, paper, yellow][j]);
    c.restore();
  }
  return plate;
}

const original = makePlate();
const ideas = {
  fold: {
    title: "Mirror press", color: yellow, card: "#mirror",
    use: "Make a record label from a gig poster. Mirror a slice around the center, then move the fold to find a new pattern.",
    amount: ["Wedges", 4, 18, 2], offset: ["Fold position", 0, 100],
    n: 8, shift: 35, vote: "Open"
  },
  tear: {
    title: "Strip shift", color: pink, card: "#strips",
    use: "Give a still poster the feel of a paper jam. Shift narrow bands sideways until the eye almost disappears.",
    amount: ["Strips", 3, 24, 1], offset: ["Displacement", 0, 100],
    n: 9, shift: 40, vote: "Open"
  }
};

function draw(canvas, id, before = false) {
  const c = canvas.getContext("2d");
  const { n, shift } = ideas[id];
  c.setTransform(canvas.width / 900, 0, 0, canvas.height / 900, 0, 0);
  c.fillStyle = ink;
  c.fillRect(0, 0, 900, 900);
  if (before) {
    c.drawImage(original, 0, 0);
  } else if (id === "fold") {
    c.translate(450, 450);
    const angle = turn / n;
    for (let i = 0; i < n; i++) {
      c.save();
      c.rotate(i * angle);
      c.scale(1, i % 2 ? -1 : 1);
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 640, -angle / 2 - .002, angle / 2 + .002);
      c.clip();
      c.drawImage(original, -90 - shift * 3.9, -576, 1152, 1152);
      c.restore();
    }
  } else {
    for (let i = 0; i < n; i++) {
      const y = Math.floor(900 * i / n);
      const height = Math.ceil(900 * (i + 1) / n) - y;
      const x = Math.round(shift * (i % 2 ? 3 : -3) * (.65 + .35 * Math.sin(i * 2.15)));
      for (const left of [x, x > 0 ? x - 900 : x + 900]) {
        c.drawImage(original, 0, y, 900, height, left, y, 900, height);
      }
    }
  }
}

let current;
const press = $("#press"), notes = $("#picks"), compare = $(".compare");
const amount = $("#amount"), offset = $("#offset");
function renderProof(before = false) {
  const data = ideas[current];
  $("#value").value = data.n;
  $("#shift").value = data.shift + "%";
  compare.setAttribute("aria-pressed", String(before));
  compare.textContent = before ? "Show effect" : "Show original";
  $("#proof").setAttribute("aria-label", before ? "Original eye poster" : data.title + " applied to the eye poster");
  draw($("#proof"), current, before);
  if (!before) draw($(data.card), current);
}

function decision() {
  const { vote, title } = ideas[current];
  all("[data-vote]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.vote === vote)));
  $("#vote-status").textContent = title + " · " + vote;
  for (const [key, item] of Object.entries(ideas)) {
    const label = $("#" + key + "-state");
    label.textContent = item.vote;
    label.hidden = item.vote === "Open";
    $(".entry[data-open=" + key + "] span").textContent = item.vote + " ↗";
  }
  const open = Object.values(ideas).every(item => item.vote === "Open");
  $("#summary").textContent = open ? "Both ideas are open. Keep one, both, or neither." :
    "Mirror press — " + ideas.fold.vote + "  /  Strip shift — " + ideas.tear.vote;
}

function choose(id) {
  current = id;
  const data = ideas[id];
  press.style.setProperty("--paper", data.color);
  $("#idea").textContent = data.title;
  $("#use").textContent = data.use;
  all("[data-switch]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.switch === id)));
  for (const [control, description, start] of [[amount, data.amount, data.n], [offset, data.offset, data.shift]]) {
    const [name, min, max, step = 1] = description;
    $("#" + control.id + "-label").textContent = name;
    Object.assign(control, { min, max, step, value: start });
  }
  decision();
  renderProof();
}

all("[data-open]").forEach(button => button.addEventListener("click", () => {
  if (notes.open) notes.close();
  choose(button.dataset.open);
  press.showModal();
}));
all("[data-switch]").forEach(button => button.addEventListener("click", () => choose(button.dataset.switch)));
all("[data-vote]").forEach(button => button.addEventListener("click", () => {
  ideas[current].vote = button.dataset.vote;
  decision();
}));
compare.addEventListener("click", () => renderProof(compare.getAttribute("aria-pressed") !== "true"));
amount.addEventListener("input", () => { ideas[current].n = amount.valueAsNumber; renderProof(); });
offset.addEventListener("input", () => { ideas[current].shift = offset.valueAsNumber; renderProof(); });

$("#notes").addEventListener("click", () => {
  const lines = Object.values(ideas).map(item => item.title + " (" + item.n + " " +
    item.amount[0].toLowerCase() + ", " + item.offset[0].toLowerCase() + " " + item.shift + "%) — " + item.vote.toLowerCase() + ".");
  $("#follow-up").textContent = "Use brainstormer for my poster editor. I tried a radial mirror and a horizontal strip effect. " +
    lines.join(" ") + " Check what already exists. Explore a new direction without repeating discarded ideas or implementing anything.";
  $("#note-copied").textContent = "";
  notes.showModal();
});

all("[data-copy]").forEach(button => button.addEventListener("click", async () => {
  const source = $("#" + button.dataset.copy);
  const status = notes.open ? $("#note-copied") : $("#copied");
  try {
    await navigator.clipboard.writeText(source.textContent);
    status.textContent = "Copied.";
  } catch {
    window.getSelection().selectAllChildren(source);
    status.textContent = "Text selected. Use your device’s Copy command.";
  }
  clearTimeout(status.timer);
  status.timer = setTimeout(() => { status.textContent = ""; }, 3500);
}));
for (const [id, data] of Object.entries(ideas)) draw($(data.card), id);
