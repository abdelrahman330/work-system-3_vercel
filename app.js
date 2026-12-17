const $ = (s) => document.querySelector(s);
const KEY = "dailytasks.v1";
const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const DEEDS = [
  "Morning adhkar",
  "Evening adhkar",
  "Quran reading",
  "Duha prayer",
  "Sunnah prayers",
  "Witr prayer",
  "Charity",
];
const MEALS = ["Breakfast", "Lunch", "Dinner"];

let db = load();
db.goals ||= [];
db.flaws ||= [];
db.charImgs ||= {};
let sel = iso(new Date());
let times = null;

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || { days: {}, goal: 2200 };
  } catch {
    return { days: {}, goal: 2200 };
  }
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {}
}
function iso(d) {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 6e4);
  return z.toISOString().slice(0, 10);
}
function parse(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function day(k = sel) {
  const d = (db.days[k] ||= {
    tasks: [],
    meals: [],
    prayers: [],
    deeds: [],
    notes: "",
  });
  d.workouts ||= [];
  d.notes ??= "";
  return d;
}
function peek(k) {
  const d = db.days[k] || { tasks: [], meals: [], prayers: [], deeds: [] };
  return { workouts: [], ...d };
}
function toast(t) {
  const e = $("#toast");
  e.textContent = t;
  e.classList.add("show");
  setTimeout(() => e.classList.remove("show"), 2000);
}
function esc(s) {
  return s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const setRing = (id, txtId, p, txt) => {
  $(id).style.setProperty("--p", p);
  $(txtId).textContent = txt;
};

/* ---------- Navigation ---------- */
function route() {
  const p = ["tasks", "diet", "workout", "faith", "goals", "improve"].includes(
    location.hash.slice(1),
  )
    ? location.hash.slice(1)
    : "tasks";
  document
    .querySelectorAll(".page")
    .forEach((e) => (e.hidden = e.id !== "page-" + p));
  document
    .querySelectorAll("nav a")
    .forEach((a) => a.classList.toggle("on", a.dataset.page === p));
  $("#title").textContent = {
    tasks: "Tasks",
    diet: "Diet",
    workout: "Workout",
    faith: "Faith",
    goals: "Goals",
    improve: "Personal Improvement",
  }[p];
  const g = p === "goals" || p === "improve";
  $("#weekStrip").hidden = $(".cal-tools").hidden = g;
  if (p === "goals") renderGoals();
  else if (p === "improve") renderImprove();
  else renderWeek();
  updateMuallim(p === "faith");
  updatePet(p === "tasks");
  updateCoach(p === "workout");
}
addEventListener("hashchange", () => {
  route();
  scrollTo(0, 0);
});

/* ---------- Faith page companion ---------- */
const MUALLIM_LINES = [
  "يوم جديد من الفروض والتقرب إلى الله",
  "حافظ على الصلوات الخمس، واجعلها نور يومك.",
  "ابدأ يومك بذكر الله، واستعن به على طاعته.",
  "اجعل لك وردًا من القرآن، ولو آيات قليلة كل يوم.",
  "أكثر من الاستغفار، وادعُ الله بقلب حاضر.",
  "لا تنس أذكار الصباح والمساء، ففيها طمأنينة للقلب.",
  "أحسن إلى من حولك، واحتسب الخير عند الله.",
];
let muallimTimer = null,
  muallimIndex = 0;
function updateMuallim(visible) {
  const tutor = $("#muallim");
  if (!tutor) return;
  tutor.classList.toggle("visible", visible);
  tutor.setAttribute("aria-hidden", String(!visible));
  clearInterval(muallimTimer);
  muallimTimer = null;
  if (!visible) return;
  const text = $("#muallimText");
  muallimIndex = 0;
  text.textContent = MUALLIM_LINES[muallimIndex];
  muallimTimer = setInterval(() => {
    muallimIndex = (muallimIndex + 1) % MUALLIM_LINES.length;
    text.classList.add("changing");
    setTimeout(() => {
      text.textContent = MUALLIM_LINES[muallimIndex];
      text.classList.remove("changing");
    }, 220);
  }, 8500);
}

/* ---------- Home page cat companion ---------- */
const PET_LINES = [
  "Small steps every day lead to big results.",
  "You\u2019ve got this. One task at a time!",
  "Don\u2019t wish for it. Work for it.",
  "Today\u2019s effort is tomorrow\u2019s success.",
  "Progress, not perfection.",
  "Start now. Future you will say thanks.",
  "Discipline beats motivation. Keep going!",
  "Every checked task is a tiny victory.",
  "Believe in yourself. You\u2019re doing great!",
  "Work hard, then rest like a cat.",
  "Done is better than perfect.",
  "You\u2019re closer than you were yesterday.",
  "Stay focused. Stay purring.",
  "Make today count!",
];
const PET_DONE_LINES = [
  "All tasks done! I\u2019m so proud of you!",
  "Perfect day! Time to relax.",
  "Nothing left to do. You nailed it!",
];
const pet = { timers: [], x: 0, on: false, last: -1 };
const petReduced = matchMedia("(prefers-reduced-motion: reduce)");
function petLater(fn, ms) {
  const t = setTimeout(() => {
    pet.timers = pet.timers.filter((i) => i !== t);
    fn();
  }, ms);
  pet.timers.push(t);
  return t;
}
function petStop() {
  pet.timers.forEach(clearTimeout);
  pet.timers = [];
  $("#petBubble")?.classList.remove("show");
  $("#petMove")?.classList.remove("jumping", "blink");
}
/* The cat only roams inside the free strip at the far left of the screen. */
function petRange() {
  const el = $("#petBuddy");
  if (!el) return 0;
  const w = el.offsetWidth,
    free = (innerWidth - 1020) / 2 - w - 24;
  return Math.round(Math.max(innerWidth <= 820 ? 16 : 36, Math.min(150, free)));
}
function petSetX(x) {
  pet.x = x;
  $("#petMove").style.setProperty("--pet-x", x + "px");
}
function petSay(text) {
  $("#petText").textContent = text;
  $("#petBubble").classList.add("show");
}
function petLine() {
  if (
    ($("#taskRingTxt")?.textContent || "") === "100%" &&
    (peek(sel).tasks || []).length
  ) {
    return PET_DONE_LINES[Math.floor(Math.random() * PET_DONE_LINES.length)];
  }
  let i;
  do {
    i = Math.floor(Math.random() * PET_LINES.length);
  } while (i === pet.last && PET_LINES.length > 1);
  pet.last = i;
  return PET_LINES[i];
}
function petTalkLoop() {
  if (!pet.on) return;
  petSay(petLine());
  petLater(() => {
    $("#petBubble").classList.remove("show");
    petLater(petTalkLoop, 3200);
  }, 6200);
}
function petBlinkLoop() {
  if (!pet.on) return;
  const m = $("#petMove");
  m.classList.add("blink");
  petLater(() => {
    m.classList.remove("blink");
    if (Math.random() < 0.22)
      petLater(() => {
        m.classList.add("blink");
        petLater(() => m.classList.remove("blink"), 120);
      }, 170);
  }, 140);
  petLater(petBlinkLoop, 2200 + Math.random() * 3400);
}
function petHop(nx) {
  const m = $("#petMove"),
    dist = Math.abs(nx - pet.x);
  if (dist < 4) return;
  const n = Math.max(1, Math.min(3, Math.round(dist / 55))),
    dur = n * 520;
  $("#petFlip").classList.toggle("flip", nx < pet.x); // tail trails behind the direction of travel
  m.style.setProperty("--pet-n", n);
  m.style.setProperty("--pet-dur", dur + "ms");
  m.classList.remove("jumping");
  void m.offsetWidth;
  m.classList.add("jumping");
  petSetX(nx);
  petLater(() => m.classList.remove("jumping"), dur + 60);
}
function petRoamLoop() {
  if (!pet.on || petReduced.matches) return;
  const r = petRange();
  let nx,
    tries = 0;
  do {
    nx = Math.round(Math.random() * r);
    tries++;
  } while (r > 20 && Math.abs(nx - pet.x) < r * 0.3 && tries < 12);
  petHop(nx);
  petLater(petRoamLoop, 6000 + Math.random() * 5000);
}
function petPet() {
  if (!pet.on) return;
  const m = $("#petMove");
  m.style.setProperty("--pet-n", 1);
  m.classList.remove("jumping");
  if (!petReduced.matches) {
    void m.offsetWidth;
    m.classList.add("jumping");
    petLater(() => m.classList.remove("jumping"), 580);
  }
  for (let i = 0; i < 3; i++) {
    const h = document.createElement("span");
    h.className = "pet-heart";
    h.textContent = "\u2665";
    h.style.setProperty("--hx", Math.random() * 60 - 30 + "px");
    h.style.marginLeft = Math.random() * 40 - 20 + "px";
    h.style.animationDelay = i * 0.12 + "s";
    m.appendChild(h);
    setTimeout(() => h.remove(), 1500);
  }
  petSay(petLine());
  petLater(() => $("#petBubble").classList.remove("show"), 5200);
}
function updatePet(visible) {
  const el = $("#petBuddy");
  if (!el) return;
  el.classList.toggle("visible", visible);
  el.setAttribute("aria-hidden", String(!visible));
  petStop();
  pet.on = visible;
  if (!visible) return;
  petSetX(Math.min(pet.x, petRange()));
  petLater(petBlinkLoop, 1500);
  petLater(() => {
    petSay("Hi! I\u2019m Kito. Let\u2019s make today count.");
    petLater(() => {
      $("#petBubble").classList.remove("show");
      petLater(petTalkLoop, 3200);
    }, 6200);
  }, 1300);
  petLater(petRoamLoop, 4500);
}
$("#petJump")?.addEventListener("click", petPet);
addEventListener("resize", () => {
  if (pet.on) {
    const r = petRange();
    if (pet.x > r) petSetX(r);
  }
});
document.addEventListener("visibilitychange", () => {
  if (!pet.on) return;
  if (document.hidden) petStop();
  else updatePet(true);
});

/* ---------- Workout page coach ---------- */
const COACH_LINES = [
  "Let's go, champ! The first set is the hardest one.",
  "You don't have to be strong to start. Start to get strong.",
  "One more rep! Your body is stronger than your mind thinks.",
  "Consistency beats motivation. Show up, even on the off days.",
  "Drink water, and warm up well before lifting heavy.",
  "Rest is part of training. Sleep well.",
  "Good form matters more than heavy weight.",
  "A little better than yesterday is enough.",
];
/* Guided tour: [element to highlight, what the coach says] */
const COACH_STEPS = [
  ["#weekStrip", "Pick a day here. Each day has its own workouts."],
  ["#woName", "Type your workout: chest, running, yoga, anything."],
  ["#woMin", "Add the minutes here (optional)."],
  ["#woNote", "Notes go here: sets, reps or distance."],
  ["#woForm button", "Press Add workout to save it to this day."],
  ["#woList", "This is your list. Tick the circle when done, or ✕ to delete."],
  ["#woRing", "This ring shows how much of today's workout you've done."],
  ["#woMinTotal", "And this is your total minutes trained. Let's go!"],
];
const coach = { on: false, step: -1, timers: [], last: -1 };
const coachReduced = matchMedia("(prefers-reduced-motion: reduce)");
const coachSmall = matchMedia("(max-width: 820px)");
function coachLater(fn, ms) {
  coach.timers.push(setTimeout(fn, ms));
}
function coachClear() {
  coach.timers.forEach(clearTimeout);
  coach.timers = [];
  $("#coachMove")?.classList.remove("nod");
}
/* One small, gentle bounce when he has something to say */
function coachNod() {
  const m = $("#coachMove");
  if (coachReduced.matches) return;
  m.classList.remove("nod");
  void m.offsetWidth;
  m.classList.add("nod");
}
function coachSay(text, stay) {
  $("#coachText").textContent = text;
  $("#coach").classList.add("talking");
  clearTimeout(coach.hide);
  if (!stay)
    coach.hide = setTimeout(
      () => $("#coach").classList.remove("talking"),
      coachSmall.matches ? 5500 : 8000,
    );
}
function coachLine() {
  let i;
  do {
    i = Math.floor(Math.random() * COACH_LINES.length);
  } while (i === coach.last);
  coach.last = i;
  return COACH_LINES[i];
}
function coachIdle() {
  coachLater(() => {
    // On phones he only talks on tap, so he doesn't keep covering the page.
    if (coach.step < 0 && !document.hidden && !coachSmall.matches)
      coachSay(coachLine());
    coachIdle();
  }, 20000);
}
function coachUnmark() {
  document
    .querySelectorAll(".coach-focus")
    .forEach((e) => e.classList.remove("coach-focus"));
}
function coachEndTour() {
  coach.step = -1;
  coachUnmark();
  $("#coachTour").textContent = "Show me around";
  $("#coachEnd").hidden = true;
}
function coachShowStep(i) {
  coachUnmark();
  if (i >= COACH_STEPS.length) {
    coachEndTour();
    coachNod();
    coachSay("You're all set. Add a workout and let's start!");
    return;
  }
  coach.step = i;
  const [selector, text] = COACH_STEPS[i];
  let el = $(selector);
  if (selector === "#woRing") el = el.closest(".card");
  el.classList.add("coach-focus");
  const r = el.getBoundingClientRect();
  scrollTo({
    top: scrollY + r.top - (coachSmall.matches ? 24 : 110),
    behavior: coachReduced.matches ? "auto" : "smooth",
  });
  coachSay(text, true);
  $("#coachTour").textContent =
    i === COACH_STEPS.length - 1 ? "Done" : `Next ${i + 1}/${COACH_STEPS.length}`;
  $("#coachEnd").hidden = false;
}
function updateCoach(visible) {
  const el = $("#coach");
  if (!el) return;
  coach.on = visible;
  coachClear();
  coachEndTour();
  clearTimeout(coach.hide);
  el.classList.remove("talking");
  el.classList.toggle("visible", visible);
  el.setAttribute("aria-hidden", String(!visible));
  document.body.classList.toggle("has-coach", visible);
  if (!visible) return;
  coachLater(() => {
    coachSay("Hi! I'm your coach. Want a quick tour of this page?");
  }, 900);
  coachIdle();
}
$("#coachTour")?.addEventListener("click", () => coachShowStep(coach.step + 1));
$("#coachEnd")?.addEventListener("click", () => {
  coachEndTour();
  coachSay("Okay. Tap me if you need me.");
});
$("#coachClose")?.addEventListener("click", () => {
  coachEndTour();
  $("#coach").classList.remove("talking");
});
$("#coachBody")?.addEventListener("click", () => {
  if (coach.step >= 0) return coachShowStep(coach.step + 1);
  coachNod();
  coachSay(coachLine());
});
/* Cheer when a workout is added or finished */
function coachCheer(text) {
  if (!coach.on || coach.step >= 0) return;
  coachNod();
  coachSay(text);
}
$("#woForm").addEventListener("submit", () =>
  coachCheer("Added! Now let's get it done."),
);
$("#woList").addEventListener("click", (e) => {
  if (!e.target.classList.contains("chk") || !e.target.checked) return;
  // wait for the list's own handler to save the tick first
  setTimeout(() => {
    coachCheer(
      day().workouts.every((w) => w.done)
        ? "All of today's workouts done! Beast mode!"
        : "Nice work! One down, keep going.",
    );
  });
});

/* ---------- Calendar ---------- */
function renderWeek() {
  const d = parse(sel),
    start = new Date(d);
  start.setDate(d.getDate() - ((d.getDay() + 1) % 7)); // week starts Saturday
  $("#weekStrip").innerHTML = Array.from({ length: 7 }, (_, i) => {
    const x = new Date(start);
    x.setDate(start.getDate() + i);
    const k = iso(x);
    return `<div class="day ${k === sel ? "sel" : ""} ${k === iso(new Date()) ? "today" : ""}" data-d="${k}" tabindex="0" role="button">
      <small>${x.toLocaleDateString("en", { weekday: "short" })}</small><b>${x.getDate()}</b></div>`;
  }).join("");
  $("#bigDay").textContent = d.getDate();
  $("#dateLabel").textContent = d.toLocaleDateString("en", {
    weekday: "long",
    month: "long",
    year: "numeric",
  });
  $("#datePick").value = sel;
}
function go(k) {
  sel = k;
  setTimes(k);
  render();
  fetchMonth(k);
}
$("#weekStrip").addEventListener("click", (e) => {
  const t = e.target.closest(".day");
  if (t) go(t.dataset.d);
});
$("#weekStrip").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const t = e.target.closest(".day");
    if (t) go(t.dataset.d);
  }
});
$("#datePick").onchange = (e) => e.target.value && go(e.target.value);
$("#todayBtn").onclick = () => go(iso(new Date()));
const shift = (n) => {
  const d = parse(sel);
  d.setDate(d.getDate() + n);
  go(iso(d));
};
$("#prevDay").onclick = () => shift(-1);
$("#nextDay").onclick = () => shift(1);

/* ---------- Tasks ---------- */
$("#taskForm").onsubmit = (e) => {
  e.preventDefault();
  day().tasks.push({
    id: Date.now(),
    text: $("#taskInput").value.trim(),
    cat: $("#taskCat").value,
    done: false,
  });
  $("#taskInput").value = "";
  save();
  render();
};
$("#taskList").onclick = (e) => {
  const li = e.target.closest("li");
  if (!li) return;
  const t = day().tasks.find((x) => x.id == li.dataset.id);
  if (e.target.classList.contains("chk")) t.done = e.target.checked;
  if (e.target.classList.contains("del"))
    day().tasks = day().tasks.filter((x) => x !== t);
  save();
  render();
};
function renderTasks() {
  const t = day().tasks;
  $("#taskList").innerHTML = t.length
    ? t
        .map(
          (x) => `<li class="item ${x.done ? "done" : ""}" data-id="${x.id}">
    <input type="checkbox" class="chk" ${x.done ? "checked" : ""} aria-label="Done">
    <span class="t">${esc(x.text)}</span><span class="tag">${x.cat}</span>
    <button class="del" aria-label="Delete">✕</button></li>`,
        )
        .join("")
    : '<li class="empty">No tasks yet. Add your first one above.</li>';
  const d = t.filter((x) => x.done).length;
  setRing(
    "#taskRing",
    "#taskRingTxt",
    pct(d, t.length),
    pct(d, t.length) + "%",
  );
  $("#taskCount").textContent = `${d} of ${t.length} done`;
  $("#taskNotes").value = day().notes || "";
}
$("#taskNotes").addEventListener("input", (e) => {
  day().notes = e.target.value;
  save();
});

/* ---------- Diet ---------- */
$("#mealForm").onsubmit = (e) => {
  e.preventDefault();
  day().meals.push({
    id: Date.now(),
    type: $("#mealType").value,
    name: $("#mealName").value.trim(),
    cal: +$("#mealCal").value,
    pro: +$("#mealPro").value,
  });
  e.target.querySelectorAll("input").forEach((i) => (i.value = ""));
  save();
  render();
};
$("#mealGroups").onclick = (e) => {
  if (!e.target.classList.contains("del")) return;
  day().meals = day().meals.filter(
    (m) => m.id != e.target.closest("li").dataset.id,
  );
  save();
  render();
};
$("#calGoal").onchange = (e) => {
  db.goal = Math.max(500, +e.target.value || 2200);
  save();
  render();
};
function renderDiet() {
  const m = day().meals;
  $("#mealGroups").innerHTML = MEALS.map((type) => {
    const l = m.filter((x) => x.type === type),
      c = l.reduce((a, x) => a + x.cal, 0),
      p = l.reduce((a, x) => a + x.pro, 0);
    return (
      `<div class="mg"><h4>${type}<span>${c} kcal · ${+p.toFixed(1)} g protein</span></h4><ul class="list">` +
      (l.length
        ? l
            .map(
              (x) =>
                `<li class="item meal" data-id="${x.id}"><span class="t">${esc(x.name)}<br><small>${x.cal} kcal · ${x.pro} g protein</small></span><button class="del" aria-label="Delete">✕</button></li>`,
            )
            .join("")
        : '<li class="empty">Nothing logged</li>') +
      "</ul></div>"
    );
  }).join("");
  const cal = m.reduce((a, x) => a + x.cal, 0),
    pro = m.reduce((a, x) => a + x.pro, 0);
  setRing("#calRing", "#calRingTxt", Math.min(100, pct(cal, db.goal)), cal);
  $("#calGoal").value = db.goal;
  $("#proTotal").textContent = +pro.toFixed(1) + " g protein";
}

/* ---------- Workout ---------- */
$("#woForm").onsubmit = (e) => {
  e.preventDefault();
  day().workouts.push({
    id: Date.now(),
    name: $("#woName").value.trim(),
    min: +$("#woMin").value || 0,
    note: $("#woNote").value.trim(),
    done: false,
  });
  e.target.querySelectorAll("input").forEach((i) => (i.value = ""));
  save();
  render();
};
$("#woList").onclick = (e) => {
  const li = e.target.closest("li");
  if (!li) return;
  const w = day().workouts.find((x) => x.id == li.dataset.id);
  if (e.target.classList.contains("chk")) w.done = e.target.checked;
  if (e.target.classList.contains("del"))
    day().workouts = day().workouts.filter((x) => x !== w);
  save();
  render();
};
function renderWorkout() {
  const w = day().workouts;
  $("#woList").innerHTML = w.length
    ? w
        .map(
          (x) => `<li class="item ${x.done ? "done" : ""}" data-id="${x.id}">
    <input type="checkbox" class="chk" ${x.done ? "checked" : ""} aria-label="Done">
    <span class="t">${esc(x.name)}${x.note ? `<br><small class="muted">${esc(x.note)}</small>` : ""}</span>
    ${x.min ? `<span class="tag">${x.min} min</span>` : ""}
    <button class="del" aria-label="Delete">✕</button></li>`,
        )
        .join("")
    : '<li class="empty">No workout planned. Pick a day and add one above.</li>';
  const d = w.filter((x) => x.done);
  setRing(
    "#woRing",
    "#woRingTxt",
    pct(d.length, w.length),
    pct(d.length, w.length) + "%",
  );
  $("#woCount").textContent = `${d.length} of ${w.length} done`;
  $("#woMinTotal").textContent =
    d.reduce((a, x) => a + x.min, 0) + " min trained";
}

/* ---------- Iman ---------- */
function checkList(el, names, key) {
  const have = day()[key];
  el.innerHTML = names
    .map(
      (n) => `<li class="item ${have.includes(n) ? "done" : ""}" data-n="${n}">
    <input type="checkbox" class="chk" ${have.includes(n) ? "checked" : ""} aria-label="${n}">
    <span class="t">${n}</span>${key === "prayers" && times ? `<span class="tag">${times[n] || ""}</span>` : ""}</li>`,
    )
    .join("");
  el.onclick = (e) => {
    if (!e.target.classList.contains("chk")) return;
    const n = e.target.closest("li").dataset.n,
      a = day()[key];
    day()[key] = e.target.checked ? [...a, n] : a.filter((x) => x !== n);
    save();
    render();
  };
}
function renderIman() {
  checkList($("#prayerList"), PRAYERS, "prayers");
  checkList($("#deedList"), DEEDS, "deeds");
  const n = day().prayers.length;
  setRing("#prayRing", "#prayRingTxt", pct(n, 5), n + "/5");
  $("#timesNote").textContent = times
    ? "Official Cairo prayer times (Egyptian General Authority of Survey) for this day."
    : "Prayer times load when you are online.";
}
/* Official Cairo timetable (Egyptian General Authority of Survey), per day, cached per month */
const months = {};
const fmt = (s) => {
  const [h, m] = s.slice(0, 5).split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
function setTimes(k) {
  const c = months[k.slice(0, 7)];
  times = c ? c[+k.slice(8) - 1] : null;
}
async function fetchMonth(k) {
  const mk = k.slice(0, 7),
    [y, m] = mk.split("-");
  if (!months[mk]) {
    let c = null;
    try {
      c = JSON.parse(localStorage.getItem("prayer." + mk));
    } catch {}
    if (!c) {
      try {
        const r = await fetch(
          `https://api.aladhan.com/v1/calendarByCity/${y}/${+m}?city=Cairo&country=Egypt&method=5`,
        );
        c = (await r.json()).data.map((x) =>
          Object.fromEntries(PRAYERS.map((p) => [p, fmt(x.timings[p])])),
        );
        try {
          localStorage.setItem("prayer." + mk, JSON.stringify(c));
        } catch {}
      } catch {
        c = null;
      }
    }
    if (c) months[mk] = c;
  }
  if (k === sel) {
    setTimes(k);
    renderIman();
  }
}

/* ---------- Weekly progress ---------- */
function renderBars() {
  const d = parse(sel),
    start = new Date(d);
  start.setDate(d.getDate() - ((d.getDay() + 1) % 7));
  $("#weekBars").innerHTML = Array.from({ length: 7 }, (_, i) => {
    const x = new Date(start);
    x.setDate(start.getDate() + i);
    const v = peek(iso(x)),
      parts = [];
    if (v.tasks.length)
      parts.push(pct(v.tasks.filter((t) => t.done).length, v.tasks.length));
    if (v.workouts.length)
      parts.push(
        pct(v.workouts.filter((w) => w.done).length, v.workouts.length),
      );
    parts.push(pct(v.prayers.length, 5));
    parts.push(Math.min(100, pct(v.meals.length, 3)));
    const s = Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
    return `<div class="bar"><span>${s}%</span><i style="height:${s * 1.1}px"></i><span>${x.toLocaleDateString("en", { weekday: "short" })}</span></div>`;
  }).join("");
}

/* ---------- PDF ---------- */
function makePdf(keys, name) {
  if (!window.jspdf) {
    toast("PDF library failed to load. Check your connection.");
    return;
  }
  const doc = new jspdf.jsPDF();
  let y = 20;
  doc.setFontSize(20);
  doc.text("Work System", 14, y);
  y += 10;
  keys.forEach((k) => {
    const t = peek(k).tasks;
    if (!t.length && keys.length > 1) return;
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(13);
    doc.setFont(undefined, "bold");
    doc.text(
      parse(k).toLocaleDateString("en", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
      14,
      y,
    );
    y += 8;
    doc.setFont(undefined, "normal");
    doc.setFontSize(11);
    if (!t.length) {
      doc.text("No tasks.", 18, y);
      y += 8;
    }
    t.forEach((x) => {
      if (y > 280) {
        doc.addPage();
        y = 20;
      }
      doc.text(
        `[${x.done ? "x" : " "}] ${x.text}  (${x.cat})`.slice(0, 90),
        18,
        y,
      );
      y += 7;
    });
    y += 5;
  });
  doc.save(name);
  toast("PDF downloaded");
}
$("#pdfDay").onclick = () => makePdf([sel], `tasks-${sel}.pdf`);
$("#pdfWeek").onclick = () => {
  const d = parse(sel),
    s = new Date(d);
  s.setDate(d.getDate() - ((d.getDay() + 1) % 7));
  makePdf(
    Array.from({ length: 7 }, (_, i) => {
      const x = new Date(s);
      x.setDate(s.getDate() + i);
      return iso(x);
    }),
    `tasks-week-${iso(s)}.pdf`,
  );
};

/* ---------- Goals ---------- */
let gy = new Date().getFullYear();
function addDur(start, n, unit) {
  const d = parse(start);
  if (unit === "months") d.setMonth(d.getMonth() + n);
  else d.setDate(d.getDate() + n * (unit === "weeks" ? 7 : 1));
  return iso(d);
}
const dayDiff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const longDate = (k) =>
  parse(k).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const goalsOf = () => db.goals.filter((g) => g.year === gy);
function goalStart() {
  const t = iso(new Date());
  return +t.slice(0, 4) === gy ? t : `${gy}-01-01`;
}
function goalStatus(g) {
  if (g.progress >= 100) return ["Completed", "ok"];
  const n = dayDiff(iso(new Date()), g.due);
  if (n < 0) return [`Overdue by ${-n} day${-n > 1 ? "s" : ""}`, "late"];
  if (n === 0) return ["Due today", "warn"];
  return [`${n} day${n > 1 ? "s" : ""} left`, n <= 14 ? "warn" : ""];
}
function previewGoal() {
  const n = Math.max(1, +$("#goalDur").value || 1);
  $("#goalPreview").textContent =
    "Expected finish: " +
    longDate(addDur(goalStart(), n, $("#goalUnit").value));
}
$("#goalDur").oninput = $("#goalUnit").onchange = previewGoal;
$("#prevYear").onclick = () => {
  gy--;
  renderGoals();
};
$("#nextYear").onclick = () => {
  gy++;
  renderGoals();
};
$("#goalForm").onsubmit = (e) => {
  e.preventDefault();
  const n = Math.max(1, +$("#goalDur").value || 1),
    start = goalStart();
  const g = {
    id: Date.now(),
    year: gy,
    title: $("#goalTitle").value.trim(),
    cat: $("#goalCat").value,
    start,
    due: addDur(start, n, $("#goalUnit").value),
    progress: 0,
    main: false,
  };
  if ($("#goalMain").checked || !goalsOf().some((x) => x.main)) {
    goalsOf().forEach((x) => (x.main = false));
    g.main = true;
  }
  db.goals.push(g);
  $("#goalTitle").value = "";
  $("#goalMain").checked = false;
  save();
  renderGoals();
  toast("Goal added");
};
$("#goalList").onclick = (e) => {
  const li = e.target.closest("li[data-id]");
  if (!li) return;
  const g = db.goals.find((x) => x.id == li.dataset.id);
  if (!g) return;
  if (e.target.closest(".star")) {
    const was = g.main;
    goalsOf().forEach((x) => (x.main = false));
    g.main = !was;
  } else if (e.target.classList.contains("del")) {
    db.goals = db.goals.filter((x) => x !== g);
  } else return;
  save();
  renderGoals();
};
$("#goalList").addEventListener("input", (e) => {
  if (!e.target.classList.contains("gprog")) return;
  const li = e.target.closest("li"),
    g = db.goals.find((x) => x.id == li.dataset.id);
  if (!g) return;
  g.progress = +e.target.value;
  li.querySelector(".gp").textContent = g.progress + "%";
  li.querySelector(".gbar i").style.width = g.progress + "%";
  save();
});
$("#goalList").addEventListener("change", (e) => {
  const li = e.target.closest("li");
  if (!li) return;
  const g = db.goals.find((x) => x.id == li.dataset.id);
  if (!g) return;
  if (e.target.classList.contains("gdue") && e.target.value)
    g.due = e.target.value;
  else if (!e.target.classList.contains("gprog")) return;
  save();
  renderGoals();
});
function renderGoals() {
  const l = goalsOf().sort(
    (a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0) || a.due.localeCompare(b.due),
  );
  $("#goalYear").textContent = gy;
  if (location.hash === "#goals")
    $("#dateLabel").textContent = "Your goals for the year";
  const m = l.find((g) => g.main);
  if (m) {
    const [txt, cls] = goalStatus(m);
    $("#mainGoal").innerHTML = `<span class="pill">★ Main goal of ${gy}</span>
      <h2 class="gtitle">${esc(m.title)}</h2>
      <p class="muted">${m.cat} · ${longDate(m.start)} → ${longDate(m.due)} · ${dayDiff(m.start, m.due)} days</p>
      <div class="gbar big"><i style="width:${m.progress}%"></i></div>
      <div class="gfoot"><b>${m.progress}%</b><span class="gstat ${cls}">${txt}</span></div>`;
  } else {
    $("#mainGoal").innerHTML =
      `<span class="pill">★ Main goal of ${gy}</span><p class="empty">No main goal yet. Add a goal and tick “Main goal”, or tap the star on any goal.</p>`;
  }
  $("#goalList").innerHTML = l.length
    ? l
        .map((g) => {
          const [txt, cls] = goalStatus(g);
          return `<li class="item goal ${g.progress >= 100 ? "done" : ""}" data-id="${g.id}">
      <div class="gbody">
        <div class="ghead"><button class="star ${g.main ? "on" : ""}" aria-label="Set as main goal" title="Main goal">${g.main ? "★" : "☆"}</button>
          <span class="t">${esc(g.title)}</span><span class="tag">${g.cat}</span><button class="del" aria-label="Delete">✕</button></div>
        <div class="gbar"><i style="width:${g.progress}%"></i></div>
        <div class="gmeta">
          <input type="range" class="gprog" min="0" max="100" step="5" value="${g.progress}" aria-label="Progress"><b class="gp">${g.progress}%</b>
          <label>Due <input type="date" class="gdue" value="${g.due}"></label>
          <span class="gstat ${cls}">${txt}</span>
        </div>
      </div></li>`;
        })
        .join("")
    : '<li class="empty">No goals for this year yet. Add your first one above.</li>';
  const avg = l.length
    ? Math.round(l.reduce((a, g) => a + g.progress, 0) / l.length)
    : 0;
  setRing("#goalRing", "#goalRingTxt", avg, avg + "%");
  $("#goalCount").textContent =
    `${l.filter((g) => g.progress >= 100).length} of ${l.length} completed`;
  previewGoal();
}

/* ---------- Personal improvement ---------- */
const CHARS = {
  gojo: {
    name: "Satoru Gojo",
    title: "The Strongest",
    head: "Flaw cleared!",
    img: "gojo.webp",
    svg: `<svg viewBox="0 0 120 120"><defs><radialGradient id="gcore"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#9be3ff"/><stop offset="1" stop-color="#0a84ff"/></radialGradient></defs><circle class="e-orbit" cx="60" cy="60" r="55"/><circle class="e-stroke" cx="60" cy="60" r="40" fill="none" stroke-width="3" opacity=".8"/><circle class="e-core" cx="60" cy="60" r="25" fill="url(#gcore)"/></svg>`,
    msgs: [
      "Oh? “{f}” is gone already? I blinked. Kidding. That was all you, and it was seriously impressive. Try not to let the fame change you.",
      "“{f}” has been deleted. Clean work! I would take the credit, but even I know when someone else stole the show. What is next?",
      "Look at you clearing “{f}” like it was nothing. I am not saying I am proud... okay, I am. A little celebration is mandatory.",
      "Whoa, “{f}” never stood a chance. You are getting scary good. Should I start calling you the strongest?",
      "“{f}” is history. I knew you had it in you. I only stayed nearby to make sure the victory looked cool.",
    ],
  },
  sukuna: {
    name: "Ryomen Sukuna",
    title: "King of Curses",
    head: "Flaw slain.",
    img: "sukuna.webp",
    svg: `<svg viewBox="0 0 120 120"><circle class="e-stroke" cx="60" cy="60" r="55" fill="none" stroke-width="2" opacity=".45"/><path class="slash" pathLength="100" d="M32 24 50 96" style="animation-delay:.2s"/><path class="slash" pathLength="100" d="M50 18 70 102" style="animation-delay:.35s"/><path class="slash" pathLength="100" d="M68 20 86 98" style="animation-delay:.5s"/><path class="slash" pathLength="100" d="M86 26 98 90" style="animation-delay:.65s"/></svg>`,
    msgs: [
      "Tch. “{f}” is dead. Do not mistake this praise for kindness, human. You earned a moment of my attention. Make the next one worthy.",
      "You cut down “{f}”. Acceptable. Now find the next weakness and crush it before it gets comfortable.",
      "Keh-heh... “{f}” tried to stand in your way. It has been reduced to nothing. That strength is finally worth watching.",
      "“{f}” fell, and you did not beg for mercy. Good. Keep that edge sharp, or I will lose interest.",
      "I will say it once: defeating “{f}” was satisfying. Do not let this small victory make you soft.",
    ],
  },
  toji: {
    name: "Toji Fushiguro",
    title: "The Sorcerer Killer",
    head: "Flaw handled.",
    img: "toji.webp",
    svg: `<svg viewBox="0 0 120 120"><circle class="e-stroke" cx="60" cy="60" r="55" fill="none" stroke-width="2" opacity=".45"/><path class="slash" pathLength="100" d="M28 96 94 24" style="animation-delay:.2s"/><path class="slash" pathLength="100" d="M50 52 62 66" style="animation-delay:.6s;stroke-width:4"/><path class="slash" pathLength="100" d="M64 38 76 52" style="animation-delay:.7s;stroke-width:4"/><path class="slash" pathLength="100" d="M36 74 48 88" style="animation-delay:.8s;stroke-width:4"/></svg>`,
    msgs: [
      "“{f}” is handled. No ceremony, no excuses. You put in the work. That is what counts.",
      "Not bad. “{f}” will not slow you down now. Stay alert; bad habits come back when you stop paying attention.",
      "You took care of “{f}” with effort, not luck. Good. That is the kind of result I respect.",
      "“{f}” is finished. Catch your breath, take the win, then get moving again.",
      "All right, “{f}” is gone. You do not need applause. Pick your next target.",
    ],
  },
  jinwoo: {
    name: "Sung Jinwoo",
    title: "Shadow Monarch",
    head: "Level up!",
    img: "jinwoo.webp",
    svg: `<svg viewBox="0 0 120 120"><polygon class="e-stroke" points="60,8 108,60 60,112 12,60" fill="none" stroke-width="3"/><polygon class="e-core e-fill" points="60,28 92,60 60,92 28,60" opacity=".3"/><path class="slash" pathLength="100" d="M42 68 60 44 78 68" style="animation-delay:.3s"/></svg>`,
    msgs: [
      "Quest complete: “{f}”. You cleared it through your own effort. Recover your strength. Then we move on to the next objective.",
      "You did not retreat, and “{f}” has been defeated. Strength is earned one battle at a time. Keep going.",
      "Objective cleared: “{f}”. Your past self could not have done this. Your growth is undeniable. Select the next target.",
      "“{f}” stood in your way, so you removed it. No shortcuts. Every repetition brought you here. Continue.",
      "System notification: “{f}” defeated. Experience acquired. Stay focused, hunter. There is still a higher level to reach.",
    ],
  },
  muzan: {
    name: "Muzan Kibutsuji",
    title: "Demon King",
    head: "The flaw is erased.",
    svg: `<svg viewBox="0 0 120 120"><circle class="e-orbit" cx="60" cy="60" r="53"/><path class="muzan-mark" d="M60 17 72 43 101 35 84 59 103 80 73 76 60 104 47 76 17 80 36 59 19 35 48 43Z"/><circle cx="60" cy="60" r="9" fill="#fff" opacity=".9"/></svg>`,
    msgs: [
      "“{f}” has been erased. Good. Do not confuse this acknowledgment with affection. Continue proving your worth.",
      "You have removed “{f}” from your path. A human who can master their own weakness may yet become useful.",
      "I expected “{f}” to break you. It seems I underestimated your resolve. Do not make me regret that.",
      "“{f}” is gone. Remember: hesitation invites ruin. Keep your purpose clear and your discipline absolute.",
      "A small victory over “{f}”. Do not celebrate too long. The next weakness is already waiting.",
    ],
  },
};
const CHAR_ORDER = ["gojo", "sukuna", "toji", "jinwoo", "muzan"];
let celT1, celT2;
function fxHTML(c) {
  let h = '<i class="flash"></i>';
  if (c === "gojo")
    h += [0, 0.25, 0.5]
      .map((d) => `<i class="wave" style="--d:${d}s"></i>`)
      .join("");
  if (c === "sukuna")
    h +=
      '<i class="cut" style="--a:-18deg;--d:.05s"></i><i class="cut" style="--a:14deg;--d:.2s"></i>';
  if (c === "toji") h += '<i class="cut" style="--a:-32deg;--d:.05s"></i>';
  if (c === "muzan")
    h +=
      '<i class="cut" style="--a:-22deg;--d:.05s"></i><i class="cut" style="--a:22deg;--d:.18s"></i>';
  if (c === "jinwoo") {
    h += [0, 0.2, 0.4]
      .map(
        (d, i) => `<i class="beam" style="--d:${d}s;--l:${28 + i * 22}%"></i>`,
      )
      .join("");
    h += '<div class="sys"><b>LEVEL UP</b><span>+1 flaw cleared</span></div>';
    for (let i = 0; i < 30; i++)
      h += `<i class="pt jinwoo" style="--x:${(Math.random() * 340 - 170) | 0}px;--y:${-(160 + Math.random() * 320) | 0}px;--rot:0deg;--d:${(0.15 + Math.random() * 0.9).toFixed(2)}s;--s:${(3 + Math.random() * 5) | 0}px"></i>`;
    return h;
  }
  for (let i = 0; i < (c === "gojo" ? 26 : 20); i++) {
    const a = Math.random() * 6.283,
      r = 140 + Math.random() * 260,
      s = c === "gojo" ? 4 + Math.random() * 6 : 3;
    h += `<i class="pt ${c}" style="--x:${(Math.cos(a) * r) | 0}px;--y:${(Math.sin(a) * r) | 0}px;--rot:${(Math.random() * 360) | 0}deg;--d:${(0.2 + Math.random() * 0.5).toFixed(2)}s;--s:${s | 0}px"></i>`;
  }
  return h;
}
function typeMsg(el, text) {
  clearInterval(celT2);
  el.textContent = "";
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) {
    el.textContent = text;
    return;
  }
  el.classList.add("typing");
  let i = 0;
  celT2 = setInterval(() => {
    el.textContent = text.slice(0, ++i);
    if (i >= text.length) {
      clearInterval(celT2);
      el.classList.remove("typing");
    }
  }, 22);
}
function celebrate(f) {
  const c = CHARS[f.char] ? f.char : "gojo",
    ch = CHARS[c],
    ov = $("#celebrate"),
    msg = $("#celMsg");
  clearTimeout(celT1);
  clearInterval(celT2);
  const pic = db.charImgs[c] || ch.img;
  ov.className = c + (pic ? " portrait" : "");
  $("#celEmblem").innerHTML = pic
    ? `<img src="${esc(pic)}" alt="${ch.name}">`
    : ch.svg;
  const im = $("#celEmblem img");
  if (im)
    im.onerror = () => {
      ov.classList.remove("portrait");
      $("#celEmblem").innerHTML = ch.svg;
    };
  $("#celHint").textContent = pic
    ? ""
    : `Tip: add a picture of ${ch.name.split(" ")[1]} in Character pictures to see them here.`;
  $("#celHead").textContent = ch.head;
  $("#celName").textContent = ch.name;
  $("#celTitle").textContent = ch.title;
  $("#celFlaw").textContent = f.title;
  $("#celFx").innerHTML = fxHTML(c);
  msg.textContent = "";
  msg.classList.remove("typing");
  void ov.offsetWidth;
  ov.classList.add("show");
  ov.setAttribute("aria-hidden", "false");
  const text = ch.msgs[f.id % ch.msgs.length].replaceAll("{f}", f.title);
  celT1 = setTimeout(() => typeMsg(msg, text), 500);
  $("#celClose").focus();
}
function closeCel() {
  clearTimeout(celT1);
  clearInterval(celT2);
  $("#celebrate").classList.remove("show");
  $("#celebrate").setAttribute("aria-hidden", "true");
}
$("#celClose").onclick = closeCel;
$("#celebrate").onclick = (e) => {
  if (e.target.id === "celebrate") closeCel();
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeCel();
});

$("#flawForm").onsubmit = (e) => {
  e.preventDefault();
  const sel = $("#flawChar").value;
  db.flaws.push({
    id: Date.now(),
    title: $("#flawTitle").value.trim(),
    note: $("#flawNote").value.trim(),
    char:
      sel === "auto" ? CHAR_ORDER[db.flaws.length % CHAR_ORDER.length] : sel,
    done: false,
    doneAt: null,
  });
  $("#flawTitle").value = "";
  $("#flawNote").value = "";
  save();
  renderImprove();
  toast("Flaw added. Time to fix it.");
};
function flawLi(f) {
  const ch = CHARS[f.char] || CHARS.gojo,
    col =
      {
        gojo: "#5ac8fa",
        sukuna: "#ff375f",
        toji: "#9fb3a8",
        jinwoo: "#8b6cff",
        muzan: "#c51d3a",
      }[f.char] || "#5ac8fa";
  return `<li class="item flaw ${f.done ? "done" : ""}" data-id="${f.id}">
    <input type="checkbox" class="chk" ${f.done ? "checked" : ""} aria-label="Mark as fixed">
    <div class="gbody"><span class="t">${esc(f.title)}</span>${f.note ? `<small class="fnote">${esc(f.note)}</small>` : ""}</div>
    <span class="tag ctag" style="--cc:${col}">${ch.name.split(" ")[1]}</span>
    ${f.done ? '<button class="ghost replay" aria-label="Replay congratulation">▶</button>' : ""}
    <button class="del" aria-label="Delete">✕</button></li>`;
}
function flawClick(e) {
  const li = e.target.closest("li[data-id]");
  if (!li) return;
  const f = db.flaws.find((x) => x.id == li.dataset.id);
  if (!f) return;
  if (e.target.classList.contains("chk")) {
    f.done = e.target.checked;
    f.doneAt = f.done ? iso(new Date()) : null;
    save();
    renderImprove();
    if (f.done) celebrate(f);
  } else if (e.target.closest(".replay")) celebrate(f);
  else if (e.target.classList.contains("del")) {
    db.flaws = db.flaws.filter((x) => x !== f);
    save();
    renderImprove();
  }
}
$("#flawList").onclick = $("#fixedList").onclick = flawClick;
function renderCharPics() {
  const col = {
    gojo: "#5ac8fa",
    sukuna: "#ff375f",
    toji: "#9fb3a8",
    jinwoo: "#8b6cff",
    muzan: "#c51d3a",
  };
  $("#charPics").innerHTML = CHAR_ORDER.map((c) => {
    const ch = CHARS[c],
      custom = db.charImgs[c],
      pic = custom || ch.img;
    return `<div class="ctile" style="--cc:${col[c]}"><div class="cpic">${pic ? `<img src="${pic}" alt="${ch.name}">` : ch.name[0]}</div><b>${ch.name}</b>
      <div class="cbtns"><label class="filebtn">${pic ? "Change" : "Choose image"}<input type="file" accept="image/*" hidden data-char="${c}"></label>${custom ? `<button class="ghost crm" data-char="${c}">Reset</button>` : ""}</div></div>`;
  }).join("");
}
function readCharImg(file, c) {
  const url = URL.createObjectURL(file),
    img = new Image();
  img.onload = () => {
    const k = Math.min(1, 520 / Math.max(img.width, img.height)),
      cv = document.createElement("canvas");
    cv.width = Math.round(img.width * k);
    cv.height = Math.round(img.height * k);
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    URL.revokeObjectURL(url);
    db.charImgs[c] = cv.toDataURL("image/webp", 0.9);
    try {
      save();
    } catch (err) {
      delete db.charImgs[c];
      toast("Image is too large to store");
      return;
    }
    renderCharPics();
    toast("Picture saved");
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    toast("Could not read that image");
  };
  img.src = url;
}
$("#charPics").addEventListener("change", (e) => {
  const f = e.target.files && e.target.files[0];
  if (e.target.matches("input[type=file]") && f)
    readCharImg(f, e.target.dataset.char);
});
$("#charPics").addEventListener("click", (e) => {
  const b = e.target.closest(".crm");
  if (!b) return;
  delete db.charImgs[b.dataset.char];
  save();
  renderCharPics();
});
function renderImprove() {
  renderCharPics();
  if (location.hash === "#improve")
    $("#dateLabel").textContent = "Find a flaw. Fix it. Level up.";
  const todo = db.flaws.filter((f) => !f.done),
    done = db.flaws.filter((f) => f.done),
    t = db.flaws.length;
  $("#flawList").innerHTML = todo.length
    ? todo.map(flawLi).join("")
    : '<li class="empty">No flaws on the list. Be honest with yourself and add one.</li>';
  $("#fixedList").innerHTML = done.length
    ? done.map(flawLi).join("")
    : '<li class="empty">Nothing fixed yet. Your first win is waiting.</li>';
  setRing(
    "#flawRing",
    "#flawRingTxt",
    t ? Math.round((done.length / t) * 100) : 0,
    `${done.length}/${t}`,
  );
  $("#flawCount").textContent = todo.length
    ? `${todo.length} left to fix`
    : t
      ? "All flaws fixed. Legend."
      : "";
}

function render() {
  renderWeek();
  renderTasks();
  renderDiet();
  renderWorkout();
  renderIman();
  renderBars();
  renderGoals();
  renderImprove();
}
route();
render();
fetchMonth(sel);

/* ---------- Mouse effects ---------- */
(() => {
  if (
    !matchMedia("(hover:hover)").matches ||
    matchMedia("(prefers-reduced-motion:reduce)").matches
  )
    return;
  const glow = document.createElement("div");
  glow.id = "glow";
  document.body.append(glow);
  let tx = innerWidth / 2,
    ty = innerHeight / 2,
    x = tx,
    y = ty,
    hot = null,
    mag = null;
  (function loop() {
    x += (tx - x) * 0.12;
    y += (ty - y) * 0.12;
    glow.style.transform = `translate(${x - 210}px,${y - 210}px)`;
    requestAnimationFrame(loop);
  })();
  const clearHot = (el) => {
    el.classList.remove("lit");
    el.style.transform = "";
  };
  const clearMag = (b) => {
    b.style.translate = "";
  };
  addEventListener("pointermove", (e) => {
    tx = e.clientX;
    ty = e.clientY;
    const el = e.target.closest(".card,.day");
    if (hot && hot !== el) clearHot(hot);
    hot = el;
    if (el) {
      const r = el.getBoundingClientRect(),
        px = e.clientX - r.left,
        py = e.clientY - r.top;
      el.style.setProperty("--mx", px + "px");
      el.style.setProperty("--my", py + "px");
      el.classList.add("lit");
      if (el.classList.contains("card"))
        el.style.transform = `perspective(900px) rotateX(${(0.5 - py / r.height) * 3}deg) rotateY(${(px / r.width - 0.5) * 3}deg)`;
    }
    const b = e.target.closest("button:not(.del)");
    if (mag && mag !== b) clearMag(mag);
    mag = b;
    if (b) {
      const r = b.getBoundingClientRect();
      b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.2}px ${(e.clientY - r.top - r.height / 2) * 0.3}px`;
    }
  });
  document.documentElement.addEventListener("mouseleave", () => {
    if (hot) clearHot(hot);
    if (mag) clearMag(mag);
    hot = mag = null;
  });
})();

/* ---------- Welcome screen ---------- */
(() => {
  const w = $("#welcome");
  if (!w) return;
  const hr = new Date().getHours();
  $("#wHi").textContent =
    hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
  $("#wName").innerHTML = [..."Welcome"]
    .map((c, i) => `<i style="--i:${i}">${c}</i>`)
    .join("");
  const all = peek(iso(new Date())).tasks,
    left = all.filter((t) => !t.done).length;
  $("#wSub").textContent = left
    ? `You have ${left} task${left > 1 ? "s" : ""} to finish today.`
    : all.length
      ? "Everything is done for today."
      : "Your day is clear. Add your first task.";
  const onKey = (e) => {
    if (e.key === "Enter" || e.key === "Escape") close();
  };
  function close() {
    document.removeEventListener("keydown", onKey);
    w.classList.add("out");
    setTimeout(() => w.remove(), 800);
  }
  $("#wBtn").onclick = close;
  document.addEventListener("keydown", onKey);
  $("#wBtn").focus();
})();

/* ---------- Custom cursor ---------- */
(() => {
  if (
    !matchMedia("(hover:hover) and (pointer:fine)").matches ||
    matchMedia("(prefers-reduced-motion:reduce)").matches
  )
    return;
  const dot = Object.assign(document.createElement("div"), { id: "cur-dot" });
  const ring = Object.assign(document.createElement("div"), { id: "cur-ring" });
  document.body.append(ring, dot);
  const root = document.documentElement;
  root.classList.add("has-cursor");
  let x = -100,
    y = -100,
    rx = x,
    ry = y;
  const HOVER =
    "a,button,.day,.chk,select,input[type=date],input[type=range],label,[role=button]";
  const TEXT =
    "input:not([type=checkbox]):not([type=date]):not([type=range]),textarea";
  (function loop() {
    rx += (x - rx) * 0.2;
    ry += (y - ry) * 0.2;
    ring.style.transform = `translate(${rx}px,${ry}px)`;
    requestAnimationFrame(loop);
  })();
  addEventListener("pointermove", (e) => {
    x = e.clientX;
    y = e.clientY;
    dot.style.transform = `translate(${x}px,${y}px)`;
    root.classList.add("cur-on");
    const t = e.target.closest ? e.target : document.body;
    const text = !!t.closest(TEXT);
    root.classList.toggle("cur-text", text);
    root.classList.toggle("cur-hover", !text && !!t.closest(HOVER));
  });
  addEventListener("pointerdown", () => root.classList.add("cur-down"));
  addEventListener("pointerup", () => root.classList.remove("cur-down"));
  root.addEventListener("mouseleave", () => root.classList.remove("cur-on"));
})();
