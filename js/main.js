const $ = (id) => document.getElementById(id);
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);

// ---------- Idioma ----------
function savedLang() {
  try { return localStorage.getItem("lang"); } catch { return null; }
}
let lang = savedLang() || (navigator.language.startsWith("es") ? "es" : "en");
if (!SITE.text[lang]) lang = "en";
const t = (key) => SITE.text[lang][key];

// ---------- Horario ----------
// Día (0 = lunes) y minutos del día en la hora de la barbería, no la del visitante.
function shopNow() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: SITE.timeZone, weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date()).map((p) => [p.type, p.value])
  );
  return {
    day: SITE.hours.findIndex((d) => d.en === parts.weekday),
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}
const toMinutes = (time) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};
const clock = (time) => {
  const [h, m] = time.split(":");
  return { text: `${h % 12 || 12}:${m}`, half: h < 12 ? "AM" : "PM" };
};
const shortTime = (time) => {
  const c = clock(time);
  return `${c.text.replace(":00", "")} ${c.half}`;
};
function hoursText(time) {
  if (!time) return t("closed");
  if (time === "all") return t("allDay");
  const [a, b] = time.map(clock);
  return `${a.text}${a.half === b.half ? "" : " " + a.half} – ${b.text} ${b.half}`;
}
function statusText({ day, minutes }) {
  const time = SITE.hours[day].time;
  if (time === "all") return t("openAllDay");
  if (!time || minutes >= toMinutes(time[1])) return t("closedToday");
  if (minutes < toMinutes(time[0])) return fill(t("opensAt"), { time: shortTime(time[0]) });
  return fill(t("openUntil"), { time: shortTime(time[1]) });
}

// Primer día en que todavía se puede ir: hoy, si no ha cerrado, o el siguiente abierto.
function nextOpen({ day, minutes }) {
  for (let i = 0; i <= 7; i++) {
    const d = (day + i) % 7;
    const time = SITE.hours[d].time;
    if (!time || (i === 0 && time !== "all" && minutes >= toMinutes(time[1]))) continue;
    const isOpen = i === 0 && (time === "all" || minutes >= toMinutes(time[0]));
    return { day: d, time, isToday: i === 0, isOpen };
  }
}

// ---------- Calendario de la etiqueta ----------
// Las fechas van como texto "2027-01-15", siempre en la hora de la barbería.
let picked = "";
let month = "";
const todayId = () => new Intl.DateTimeFormat("en-CA", { timeZone: SITE.timeZone }).format(new Date());
function dayInfo(id) {
  const date = new Date(id + "T12:00:00Z");
  return { id, date, day: (date.getUTCDay() + 6) % 7, isToday: id === todayId() };
}
function addDays(id, n) {
  const { date } = dayInfo(id);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}
// Se puede escoger si está en el calendario, no ha pasado y la barbería abre.
function canBook(id) {
  const { from, to } = SITE.calendar;
  if (id < from || id > to || id < todayId()) return false;
  const { day, isToday } = dayInfo(id);
  const time = SITE.hours[day].time;
  return Boolean(time) && !(isToday && time !== "all" && shopNow().minutes >= toMinutes(time[1]));
}
function dateText({ day, date }, long) {
  const name = SITE.hours[day][lang];
  const month = new Intl.DateTimeFormat(lang, { month: long ? "long" : "short", timeZone: "UTC" }).format(date);
  const n = date.getUTCDate();
  if (lang === "es") return long ? `${name.toLowerCase()} ${n} de ${month}` : `${name} ${n} ${month}`;
  return long ? `${name}, ${month} ${n}` : `${name} ${month} ${n}`;
}
// Solo ofrece partes del día en que la barbería está abierta y que no han pasado.
function timesFor({ day, isToday }) {
  const time = SITE.hours[day].time;
  const [open, close] = time === "all" ? [0, 1440] : time.map(toMinutes);
  const from = isToday ? Math.max(open, shopNow().minutes) : open;
  const parts = [["morning", 0, 720], ["afternoon", 720, 1080], ["evening", 1080, 1440]];
  return ["any", ...parts.filter(([, a, b]) => from < b && close > a).map(([id]) => id)];
}
function renderTimes() {
  const times = picked ? timesFor(dayInfo(picked)) : ["any", "morning", "afternoon", "evening"];
  setOptions($("time"), times.map((id) => ({ value: id, text: t("time_" + id) })), $("time").value);
}
function renderCalendar() {
  if (picked && !canBook(picked)) picked = "";
  $("day").textContent = picked ? dateText(dayInfo(picked)) : t("dayPlaceholder");
  $("day").classList.toggle("empty", !picked);

  const { from, to } = SITE.calendar;
  const today = todayId();
  const firstMonth = (today > from ? today : from).slice(0, 7);
  const lastMonth = to.slice(0, 7);
  if (month < firstMonth) month = firstMonth;
  if (month > lastMonth) month = lastMonth;
  $("cal-prev").disabled = month <= firstMonth;
  $("cal-next").disabled = month >= lastMonth;
  $("cal-prev").setAttribute("aria-label", t("prevMonth"));
  $("cal-next").setAttribute("aria-label", t("nextMonth"));

  const first = dayInfo(month + "-01");
  const name = new Intl.DateTimeFormat(lang, { month: "long", timeZone: "UTC" }).format(first.date);
  $("cal-title").textContent = `${name} ${month.slice(0, 4)}`;
  $("cal-week").replaceChildren(...SITE.hours.map((d) => {
    const span = document.createElement("span");
    span.textContent = d[lang].slice(0, 2);
    return span;
  }));
  const days = [];
  for (let id = first.id; id.startsWith(month); id = addDays(id, 1)) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.date = id;
    button.textContent = Number(id.slice(8));
    button.disabled = !canBook(id);
    button.setAttribute("aria-label", dateText(dayInfo(id), true));
    button.setAttribute("aria-pressed", String(id === picked));
    if (id === today) button.setAttribute("aria-current", "date");
    days.push(button);
  }
  days[0].style.gridColumnStart = first.day + 1;
  $("cal-days").replaceChildren(...days);
}
function openCalendar(open) {
  $("calendar").hidden = !open;
  $("day").setAttribute("aria-expanded", String(open));
}
function pickDay(id) {
  picked = id;
  month = id.slice(0, 7);
  $("day-error").textContent = "";
  $("hint").textContent = "";
  renderCalendar();
  renderTimes();
  updateLabel();
}

// ---------- Selector de fade y barba ----------
const FADES = ["taper", "low", "mid", "high"];
let fade = "mid";
let beard = "none";

// Cada fade con barba es una foto: img/<fade>-barba-<barba>.jpg. Si falta, se ve el fade sin barba.
function showLook() {
  const imgs = [...document.querySelectorAll("#fade-view img")];
  const find = (look) => imgs.find((img) => img.dataset.look === look);
  let look = fade;
  if (beard !== "none") {
    look = `${fade}-barba-${beard}`;
    let img = find(look);
    if (!img) {
      img = new Image(880, 984);
      img.alt = "";
      img.dataset.look = look;
      img.onload = () => { img.dataset.state = "ready"; showLook(); };
      img.onerror = () => { img.dataset.state = "missing"; showLook(); };
      img.src = `img/${look}.jpg`;
      $("fade-view").append(img);
    }
    if (!img.dataset.state) return; // sigue cargando
    if (img.dataset.state === "missing") look = fade;
  }
  imgs.forEach((img) => img.classList.toggle("on", img.dataset.look === look));
}

// ---------- Precios ----------
// Fila de la lista: al señalarla cambia el número grande; al tocarla llena la etiqueta.
function priceRow(p) {
  const li = document.createElement("li");
  const link = document.createElement("a");
  link.href = "#cita";
  const name = document.createElement("span");
  name.textContent = p.price === null ? p[lang] : `${p[lang]} $${p.price}`;
  const note = document.createElement("span");
  note.textContent = p.price === null ? t("askPrice") : (lang === "es" ? p.noteEs : p.noteEn) || "";
  link.append(name, note);
  link.addEventListener("pointerenter", () => showPrice(p));
  link.addEventListener("focus", () => showPrice(p));
  link.addEventListener("click", () => {
    const service = p.id === "fade" && fade !== "taper"
      ? fade
      : p.id === "fade" ? "mid" : SITE.services.find((s) => s.priceId === p.id).id;
    $("service").value = service;
    if (p.id === "fade" || p.id === "beard") $("beard").value = beard;
    updateLabel();
  });
  li.append(link);
  return li;
}
let shownPrice = SITE.prices[0];
function showPrice(p) {
  shownPrice = p;
  const [name, number] = $("price-big").children;
  name.textContent = p[lang];
  number.textContent = p.price === null ? "?" : "$" + p.price;
  [...$("prices").children].forEach((li, i) => li.classList.toggle("shown", SITE.prices[i] === p));
}

// ---------- Listas ----------
function row(left, right, today) {
  const li = document.createElement("li");
  if (today) {
    li.className = "today";
    li.setAttribute("aria-current", "date");
  }
  for (const text of [left, right]) {
    const span = document.createElement("span");
    span.textContent = text;
    li.append(span);
  }
  return li;
}
function setOptions(select, options, value) {
  select.replaceChildren(...options.map((o) => new Option(o.text, o.value)));
  if (options.some((o) => String(o.value) === String(value))) select.value = value;
}

// ---------- Etiqueta ----------
function updateLabel() {
  const service = SITE.services.find((s) => s.id === $("service").value);
  // El corte de niño va sin barba.
  const isKids = service.id === "kids";
  if (isKids) $("beard").value = "none";
  $("beard").disabled = isKids;

  const extra = SITE.beards.find((b) => b.id === $("beard").value);
  const findPrice = (id) => SITE.prices.find((p) => p.id === id);
  const { price, withBeard } = findPrice(service.priceId);
  const beardPrice = findPrice("beard").price;
  const hasBeard = extra.id !== "none";
  const onlyBeard = service.id === "beard";

  let priceText = price === null ? t("askPrice") : `$${price}`;
  if (hasBeard && !onlyBeard && price !== null) {
    if (withBeard) priceText = `$${withBeard}`;
    else priceText = beardPrice === null ? fill(t("plusBeard"), { price: "$" + price }) : `$${price + beardPrice}`;
  }
  $("price").textContent = priceText;

  let serviceText = service[lang];
  if (hasBeard) serviceText = onlyBeard ? extra[lang] : `${serviceText} + ${extra[lang].toLowerCase()}`;

  const time = $("time").value;
  $("message").textContent = fill(t("message"), {
    name: $("client").value.trim() || "____",
    service: serviceText,
    day: picked ? dateText(dayInfo(picked), true) : "____",
    time: time === "any" ? "" : (lang === "es" ? " " : ", ") + t("time_" + time).toLowerCase(),
  });
}
function nameIsReady() {
  const ok = $("client").value.trim() !== "";
  $("client-error").textContent = ok ? "" : t("nameError");
  $("client").setAttribute("aria-invalid", String(!ok));
  if (!ok) $("client").focus();
  return ok;
}
function dayIsReady() {
  $("day-error").textContent = picked ? "" : t("dayError");
  if (!picked) {
    openCalendar(true);
    $("day").focus();
  }
  return Boolean(picked);
}
// Revisa las dos cosas y deja el cursor en la primera que falta.
function labelIsReady() {
  const day = dayIsReady();
  return nameIsReady() && day;
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Navegadores viejos o páginas sin https
    const area = document.createElement("textarea");
    area.value = text;
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

// ---------- Pintar todo ----------
function renderHours() {
  const now = shopNow();
  $("status").textContent = statusText(now);
  $("hours").replaceChildren(
    ...SITE.hours.map((d, i) => row(d[lang], hoursText(d.time), i === now.day))
  );

  const next = nextOpen(now);
  $("next-label").textContent = t(next.isOpen ? "openNow" : "nextOpen");
  $("next-day").textContent = next.isToday ? t("today") : SITE.hours[next.day][lang];
  $("next-time").textContent = next.time === "all" ? t("allDay")
    : next.isOpen ? fill(t("until"), { time: shortTime(next.time[1]) })
    : shortTime(next.time[0]);
  $("next-book").dataset.day = addDays(todayId(), next.isToday ? 0 : (next.day - now.day + 7) % 7 || 7);
}
// Pie de página: junta los días que tienen las mismas horas.
function renderFootHours() {
  const groups = new Map();
  SITE.hours.forEach((d) => {
    const text = hoursText(d.time);
    groups.set(text, [...(groups.get(text) || []), d[lang]]);
  });
  $("foot-hours").replaceChildren(...[...groups].flatMap(([text, days]) => {
    const dt = document.createElement("dt");
    dt.textContent = days.map((d, i) => (i && lang === "es" ? d.toLowerCase() : d)).join(", ");
    const dd = document.createElement("dd");
    dd.textContent = text;
    return [dt, dd];
  }));
}
function render() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
  document.querySelectorAll("[data-t-label]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.tLabel));
  });
  $("lang").textContent = lang === "es" ? "EN" : "ES";
  $("lang").setAttribute("aria-label", lang === "es" ? "English" : "Español");
  $("lang").lang = lang === "es" ? "en" : "es";
  document.querySelectorAll(".cuts figure").forEach((fig) => {
    const img = fig.querySelector("img");
    if (img) img.alt = fig.querySelector("figcaption").textContent;
  });

  renderHours();

  $("prices").replaceChildren(...SITE.prices.map(priceRow));
  showPrice(shownPrice);

  $("fade-options").innerHTML = FADES.map((id) =>
    `<label><input type="radio" name="fade" value="${id}"${id === fade ? " checked" : ""}><span>${t("fade_" + id)}</span></label>`
  ).join("");

  $("beard-options").innerHTML = SITE.beards.map(({ id }) =>
    `<label><input type="radio" name="beard" value="${id}"${id === beard ? " checked" : ""}><span>${t("beard_" + id)}</span></label>`
  ).join("");

  setOptions($("service"),
    SITE.services.map((s) => ({ value: s.id, text: s[lang] })), $("service").value || "mid");

  setOptions($("beard"), SITE.beards.map((b) => ({ value: b.id, text: b[lang] })), $("beard").value);

  renderCalendar();
  $("day-error").textContent = "";
  renderTimes();
  $("client").placeholder = t("namePlaceholder");
  $("hint").textContent = "";

  $("barber").textContent = SITE.barber;
  $("client-error").textContent = "";
  $("phone").textContent = fill(t("call"), { phone: SITE.phone });
  $("phone").href = "tel:" + phoneNumber;
  $("email").textContent = SITE.email;
  $("email").href = "mailto:" + SITE.email;
  $("email").hidden = !SITE.email;
  for (const id of ["instagram", "instagram-icon"]) {
    $(id).href = `https://www.instagram.com/${SITE.instagram}/`;
    $(id).hidden = !SITE.instagram;
  }
  $("instagram-icon").setAttribute("aria-label", `Instagram: @${SITE.instagram}`);
  $("copyright").textContent = `© ${Math.max(2027, new Date().getFullYear())} Tórrez Blendz`;
  renderFootHours();
  updateLabel();
}

// ---------- Eventos ----------
const phoneNumber = "+1" + SITE.phone.replace(/\D/g, "");

$("lang").addEventListener("click", () => {
  lang = lang === "es" ? "en" : "es";
  try { localStorage.setItem("lang", lang); } catch { /* modo privado */ }
  render();
});
$("picker").addEventListener("change", (e) => {
  if (e.target.name === "fade") fade = e.target.value;
  else beard = e.target.value;
  showLook();
});
$("next-book").addEventListener("click", (e) => {
  const id = e.currentTarget.dataset.day;
  if (canBook(id)) pickDay(id);
  else openCalendar(true); // ese día todavía no está en el calendario
});
$("picker").addEventListener("submit", (e) => e.preventDefault());
$("fade-book").addEventListener("click", () => {
  $("service").value = fade;
  $("beard").value = beard;
  updateLabel();
});
$("day").addEventListener("click", () => openCalendar($("calendar").hidden));
$("cal-days").addEventListener("click", (e) => {
  if (!e.target.dataset.date) return;
  pickDay(e.target.dataset.date);
  openCalendar(false);
  $("day").focus();
});
for (const [id, step] of [["cal-prev", -1], ["cal-next", 1]]) {
  $(id).addEventListener("click", () => {
    const [y, m] = month.split("-").map(Number);
    month = new Date(Date.UTC(y, m - 1 + step, 1)).toISOString().slice(0, 7);
    renderCalendar();
  });
}
$("calendar").addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  openCalendar(false);
  $("day").focus();
});
$("label").addEventListener("input", (e) => {
  $("hint").textContent = "";
  if ($("client").value.trim()) {
    $("client-error").textContent = "";
    $("client").removeAttribute("aria-invalid");
  }
  updateLabel();
});
$("label").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!labelIsReady()) return;
  // "?&body=" funciona en iPhone y en Android.
  location.href = `sms:${phoneNumber}?&body=${encodeURIComponent($("message").textContent)}`;
  if (onComputer) $("hint").textContent = fill(t("hintSend"), { phone: SITE.phone });
});
$("copy").addEventListener("click", async () => {
  if (!labelIsReady()) return;
  const ok = await copyText($("message").textContent);
  $("hint").textContent = ok ? fill(t("hintCopied"), { phone: SITE.phone }) : "";
  $("copy").textContent = t(ok ? "copied" : "copyFailed");
  setTimeout(() => { $("copy").textContent = t("copy"); }, 2000);
});

// En compu muchas veces no hay app de mensajes: ahí el botón principal es copiar.
const onComputer = matchMedia("(hover: hover) and (pointer: fine)").matches;
if (onComputer) {
  $("send").before($("copy"));
  $("copy").classList.remove("button-light");
  $("send").classList.add("button-light");
}

// Botón fijo de cita en celular. Se esconde donde ya hay otro botón a la vista.
const covered = new Set();
const watcher = new IntersectionObserver((entries) => {
  entries.forEach((e) => (e.isIntersecting ? covered.add(e.target) : covered.delete(e.target)));
  $("book-bar").hidden = covered.size > 0;
});
document.querySelectorAll(".header, .hero, #fades, .next-open, #cita, .footer").forEach((el) => watcher.observe(el));

render();
showLook();

// Cada minuto revisa la hora de Madison: así cambian solos el día de hoy, el próximo día abierto y el calendario.
let lastToday = todayId();
function tick() {
  renderHours();
  if (todayId() !== lastToday || (picked && !canBook(picked))) {
    lastToday = todayId();
    renderCalendar();
  }
  renderTimes();
  updateLabel();
}
setInterval(tick, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
