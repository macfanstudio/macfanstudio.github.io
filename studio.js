"use strict";

const fans = [
  {name:"left", rpm:4262, max:5779, mode:0},
  {name:"right", rpm:4611, max:6241, mode:0}
];
const profiles = {quiet:[90,80], balanced:[85,75], gaming:[75,65]};
const sensors = [
  ["CPU", 78, 88, "#159bff", [0,3,4,3,1,2,5,7,6,6,9,10,8,5,5,4,5,9,10,10,11,9,8]],
  ["GPU", 72, 79, "#10dacc", [1,2,5,4,6,5,3,4,7,9,8,5,5,7,5,6,9,10,8,9,12,10,10]],
  ["battery", 33, 35, "#ffab3e", [0,3,4,2,4,5,3,3,6,5,6,9,10,7,5,7,6,6,9,11,11,8,9]],
  ["SSD", 40, 43, "#9974ff", [1,4,3,4,6,5,3,5,7,10,9,6,5,7,6,7,10,9,8,11,12,10,11]]
];
const features = [
  ["free", "freeHeading", "chip"], ["history","history","clock"],
  ["dual","dual","rotor"], ["thermal","thermal","sliders"],
  ["sensors","sensors","thermometer"], ["analysis","fanStats","wave"]
];
const canDownload = typeof macDownload === "string" &&
  macDownload === "https://github.com/macfanstudio/macfanstudio.github.io/releases/download/v1.9.1/Mac-Fan-Studio-1.9.1.dmg";
const canBuy = canDownload && typeof polarCheckout === "string" && /^https:\/\/buy\.polar\.sh\/polar_cl_[\w-]+$/.test(polarCheckout);
// A cached page may predate site.js. Keep the normal homepage usable if that file is absent.
const siteReady = typeof studioLink === "function";
const directLink = siteReady ? studioLink : url =>
  location.origin === "https://macfanstudio.github.io" && !location.search ? url : "#sandbox";
const one = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
if (canDownload) {
  one("#try-demo").hidden = true;
  for (const link of all("[data-download]")) {
    link.href = directLink(macDownload);
    link.hidden = false;
  }
  one("#download-format").hidden = false;
  one("#install").hidden = false;
}
let text;
const picker = one("#language");
for (const [code, text] of Object.entries(copy)) {
  const option = new Option(text.nativeName, code);
  option.lang = code;
  picker.add(option);
}

function preferredLanguage() {
  for (const tag of navigator.languages || [navigator.language]) {
    try {
      const locale = new Intl.Locale(tag);
      if (locale.language === "zh") {
        return locale.maximize().script === "Hant" ? "zh-Hant" : "zh-Hans";
      }
      if (Object.hasOwn(copy, locale.language)) return locale.language;
    } catch {
      // Skip malformed preferences.
    }
  }
  return "en";
}


const demo = one("#demo");
const detail = one("#detail");
const film = one("#film");
const video = one("video");
let isPro = true;
let heavy = false;
let preset = "balanced";
let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;

function icon(name) {
  return '<svg aria-hidden="true" class="' + (name === "rotor" ? "fan" : "") + '"><use href="#' + name + '"/></svg>';
}

// Plot illustrative samples, all from the page itself.
function chart(id, color, values) {
  const step = 240 / (values.length - 1);
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  let path = "";
  let last;
  values.forEach((value, i) => {
    const x = step * i;
    const y = 35 - (value - min) * 24 / range;
    const mid = x - step / 2;
    path += i ? " C" + mid + " " + last + " " + mid + " " + y + " " + x + " " + y : "M0 " + y;
    last = y;
  });
  return '<svg aria-hidden="true" class="chart" viewBox="0 0 240 54" preserveAspectRatio="none">' +
    '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop stop-color="' + color +
    '" stop-opacity=".4"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs>' +
    '<path d="' + path + 'V54H0Z" fill="url(#' + id + ')"/><path d="' + path + '" stroke="' +
    color + '" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
}

for (const fan of fans) {
  const row = one("#fan-row").content.firstElementChild.cloneNode(true);
  row.querySelector(".fan-name").dataset.text = fan.name;
  fan.row = row;
  fan.select = row.querySelector("select");
  fan.select.onchange = () => {
    fan.mode = fan.select.selectedIndex;
    render();
  };
  one("#fans").append(row);
}

function chooseProfile(name) {
  if (name in profiles) preset = name;
  for (const fan of fans) fan.mode = name === "auto" ? 0 : name === "full" ? 2 : 1;
  render();
}
one("#profile").onchange = e => chooseProfile(e.target.value);
for (const button of all("[data-mode]")) {
  button.onclick = () => chooseProfile(["auto",preset,"full"][button.dataset.mode]);
}
for (const button of all("[data-plan]")) {
  button.onclick = () => {
    isPro = button.dataset.plan === "pro";
    render();
  };
}
document.addEventListener("change", event => {
  if (event.target.matches(".load")) {
    heavy = event.target.value === "heavy";
    render();
  }
});

function sensorReading([key, light, high, color, samples]) {
  const current = heavy ? high : light;
  const scale = key === "battery" || key === "SSD" ? .25 : 1;
  const values = samples.map(value => Math.round(current + (value - samples.at(-1)) * scale));
  return {name:text[key] || key, current, color, values};
}

function render() {
  one("#free-view").hidden = isPro;
  one("#pro-view").hidden = !isPro;
  for (const button of all("[data-plan]")) {
    button.setAttribute("aria-pressed", isPro === (button.dataset.plan === "pro"));
  }
  for (const select of all(".load")) select.value = heavy ? "heavy" : "light";
  const common = fans[0].mode === fans[1].mode ? fans[0].mode : null;
  const [start,stop] = profiles[preset];
  // Each workload represents a fresh steady-state example starting on automatic.
  const hot = sensorReading(sensors[0]).current >= start;
  for (const fan of fans) {
    const fast = isPro && (fan.mode === 2 || (fan.mode === 1 && hot));
    fan.row.querySelector(".select").hidden = !isPro;
    const automatic = fan.row.querySelector(".automatic");
    automatic.hidden = isPro;
    automatic.textContent = text.states[0];
    fan.current = fast ? fan.max : fan.rpm + (heavy ? 580 : 0);
    fan.row.classList.toggle("fast",fast);
    fan.row.querySelector(".rpm").textContent = fan.current;
    fan.row.querySelector(".dial").title = "1200 – " + fan.max + " RPM";
    fan.select.selectedIndex = fan.mode;
    fan.select.setAttribute("aria-label",text[fan.name]);
  }
  for (const button of all("[data-mode]")) {
    button.setAttribute("aria-pressed",common === Number(button.dataset.mode));
  }
  one("#profile").value = ["auto",preset,"full"][common] || "mixed";
  const thermal = text.states[1].replace(text.balanced,text[preset]).replace("75",stop).replace("85",start);
  const status = common === null ? text.mixed : common === 1 ? thermal : text.states[common];
  one("#status").textContent = isPro && common !== 0 ? status : "";
  demo.classList.toggle("paused",paused);
  one("#sensors").innerHTML = sensors.map((sensor,i) => {
    const s = sensorReading(sensor);
    const reading = "<span>" + s.name + "</span>" + chart("spark" + i,s.color,s.values) +
      "<strong>" + s.current + " °C</strong>";
    return isPro ? '<button class="sensor" data-sensor="' + i + '">' + reading + icon("chevron") + '</button>' :
      '<div class="sensor">' + reading + '</div>';
  }).join("");
  const metrics = [[text.usage,heavy ? "91%" : "38%"],[text.memory,heavy ? "74%" : "52%"],
    [text.pressure,heavy ? text.high : text.normal]];
  one("#metrics").innerHTML = metrics.map(([label,value],i) =>
    '<button class="sensor" data-action="history" data-metric="' + i + '"><span>' + label + '</span>' +
    chart("metric" + i,sensors[i][3],sensors[i][4]) + '<strong>' + value + '</strong></button>').join("");
}

function compare() {
  const check = '<span class="yes">' + icon("tick") + '</span>';
  const dash = '<span class="no">–</span>';
  one("#features").innerHTML = features.map(([action,key,symbol],i) => {
    const history = action === "history";
    const free = history ? "<span>" + text.hour + "</span>" : action === "free" ? check : dash;
    const pro = history ? "<span>" + text.month + "</span>" : check;
    const label = text[key] + " · " + text.benefits[i] + (history ? " · Free " + text.hour + " · Pro " + text.month :
      action === "free" ? " · Free + Pro" : " · " + text.locked);
    return '<button class="feature" data-action="' + action + '" aria-label="' + label + '"><span>' +
      icon(symbol) + "<span>" + text[key] + "<small>" + text.benefits[i] + "</small></span></span>" + free + pro + icon("chevron") + "</button>";
  }).join("");
  one("#price").textContent = text.notes.buy[0];
  one("#price-note").textContent = canBuy ? text.devices : text.notes.preview;
}

function actionButton(action,label) {
  return '<button class="pill" data-action="' + action + '">' + label + icon("out") + '</button>';
}
function stat(label,value) {
  return '<div class="stat"><span>' + label + '</span><b>' + value + '</b></div>';
}
function show(title,content,sample = true) {
  one("#detail-title").textContent = title;
  one("#detail-body").innerHTML = content + (sample ? '<span class="sim">' + text.sample + '</span>' : '');
  one("#checkout").hidden = true;
  if (!detail.open) detail.showModal();
  else one("#detail .close").focus({preventScroll:true});
  detail.scrollTop = 0;
}
function upgradeButton() {
  return '<button class="text-link" data-dialog="buy">' + text.upgrade + icon("out") + '</button>';
}
function sensorDetails(index) {
  const s = sensorReading(sensors[index]);
  show(s.name + " · " + text.details,chart("detail-chart",s.color,s.values) +
    stat(text.minimum,Math.min(...s.values) + " °C") + stat(text.current,s.current + " °C") +
    stat(text.max,Math.max(...s.values) + " °C") + upgradeButton());
}
function historyDetails(pro,metric) {
  const values = pro ? [14,28,17,40,24,29,34,65,47,30,17,10,43,63,32,23,49,64,19,35,47,45,25,50,23,35,34,49,32] :
    [18,31,24,28,34,44,24,36,46,28,39,28,31,22,36,45];
  const series = [values,values.map(v => 30 + Math.round(v * .6)),values.map(v => v > 50 ? 2 : v > 30 ? 1 : 0)][metric];
  series.push([heavy ? 91 : 38,heavy ? 74 : 52,heavy ? 3 : 0][metric]);
  const label = [text.usage,text.memory,text.pressure][metric];
  const tabs = '<div class="switch" role="group" aria-label="' + text.history + '">' +
    '<button data-action="short" aria-pressed="' + !pro + '" data-metric="' + metric + '">Free · ' + text.hour + '</button>' +
    '<button data-action="long" aria-pressed="' + pro + '" data-metric="' + metric + '">Pro · ' + text.month + '</button></div>';
  show(text.history, tabs + chart("usage",sensors[metric][3],series) +
    stat(label,pro ? text.month : text.hour) + "<p>" + text.benefits[1] + "</p>" +
    (pro ? upgradeButton() : actionButton("pro",text.switchPro)));
  one('#detail-body [aria-pressed="true"]').focus({preventScroll:true});
}

function noteParagraphs(key) {
  const lines = key === "buy" ? [...text.notes.buy, text.licenseNote] : text.notes[key];
  return lines.map(line => "<p>" + line + "</p>").join("");
}

function details(key) {
  const notes = noteParagraphs(key);
  if (key === "buy") {
    show(text.buy + " Pro",notes + (canBuy ? "" : "<p>" + text.notes.preview + "</p>" + actionButton("pro",text.preview)),false);
    if (canBuy) {
      const link = one("#checkout");
      link.href = directLink(polarCheckout);
      link.textContent = (link.hash === "#sandbox" ? "Sandbox · " : "") + text.checkout;
      link.hidden = false;
    }
  } else if (key === "analysis") {
    if (!isPro) {
      show(text.analysis + " · Pro","<p>" + text.proBody + "</p>" + actionButton("analysis",text.switchPro),false);
      return;
    }
    const readings = fans.map((fan,i) => stat(text[fan.name],fan.current + " RPM · ±" + (i ? 18 : 15) + " RPM") +
      stat(text.target + " · " + text.stable,fan.current + " RPM · " + (i ? 7 : 6) + " " + text.seconds) +
      stat(text.minimum + " / " + text.max,"1200 / " + fan.max + " RPM")).join("");
    show(text.analysis,readings + notes + upgradeButton());
  } else if (key === "settings") {
    const motion = matchMedia("(prefers-reduced-motion: reduce)").matches ? "" :
      '<button class="control" data-action="motion">' + icon(paused ? "play" : "pause") + (paused ? text.resume : text.pause) + '</button>';
    show(text.settings,notes + one("#free-view .profile").outerHTML + motion +
      '<button class="control" data-action="reset">' + text.reset + '</button>',false);
    one("#detail .load").value = heavy ? "heavy" : "light";
  } else show(text[key],notes,false);
}

function act(action,metric = 0) {
  if (["history","short","long"].includes(action)) {
    if (action !== "history") {
      isPro = action === "long";
      render();
    }
    historyDetails(isPro,metric);
    return;
  }
  if (action === "motion") {
    paused = !paused;
    render();
    details("settings");
    one("[data-action=motion]").focus();
    return;
  }
  if (detail.open) detail.close();
  if (film.open) film.close();
  if (action === "reset") {
    heavy = false;
    preset = "balanced";
    chooseProfile("auto");
  } else {
    isPro = action !== "free";
    if (action === "dual") {
      fans[0].mode = 2;
      fans[1].mode = 0;
    }
    if (action === "thermal") chooseProfile("gaming");
    else render();
  }
  if (action === "analysis") return details("analysis");
  if (action === "sensors") return sensorDetails(0);
  demo.focus({preventScroll:true});
  const target = action === "thermal" ? one("#pro-view .modes") : demo;
  target.scrollIntoView({block:action === "thermal" ? "center" : "start"});
}

function menu(open) {
  one("#menu").setAttribute("aria-expanded",open);
  one("#menu").setAttribute("aria-label",open ? text.closeMenu : text.menu);
  one("#nav").classList.toggle("open",open);
}
document.addEventListener("keydown",e => {
  if (e.key === "Escape" && one("#nav").classList.contains("open")) {
    menu(false);
    one("#menu").focus();
  }
});
document.addEventListener("click",e => {
  const button = e.target.closest("button");
  if (button === one("#menu")) {
    const open = !one("#nav").classList.contains("open");
    menu(open);
    if (open) one("nav a").focus();
    return;
  }
  menu(false);
  if (button?.dataset.dialog) details(button.dataset.dialog);
  if (button?.dataset.action) act(button.dataset.action,button.dataset.metric);
  if (isPro && button?.dataset.sensor) sensorDetails(button.dataset.sensor);
});

const captions = new Map();
function setupCaptions() {
  const language = picker.value;
  const times = [0,4,9,16,21,24];
  const lines = [text.cue1,text.cue2,text.cue3,text.cue4,text.cue5];
  one("#transcript").innerHTML = lines.map(line => "<p>" + line + "</p>").join("");
  if (!window.VTTCue || !video.addTextTrack) return;
  if (!captions.has(language)) {
    const track = video.addTextTrack("captions",text.nativeName,language);
    lines.forEach((line,i) => track.addCue(new VTTCue(times[i],times[i+1],line)));
    captions.set(language,track);
  }
  for (const [code,track] of captions) track.mode = code === language && code !== "en" ? "showing" : "disabled";
}

one("#watch").onclick = () => {
  film.showModal();
  one("#video-link").hidden = !video.error;
  film.scrollTop = 0;
  setupCaptions();
  video.play().catch(() => { /* Native controls remain available when playback needs a second tap. */ });
};
video.addEventListener("error",() => { one("#video-link").hidden = false; });
film.addEventListener("close",() => {
  video.pause();
  video.currentTime = 0;
  film.querySelector("details").open = false;
});
document.addEventListener("visibilitychange",() => {
  if (document.hidden) video.pause();
});
for (const modal of [detail,film]) {
  modal.addEventListener("click",e => {
    if (e.target !== modal) return;
    const rect = modal.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) modal.close();
  });
}

function translate(code) {
  text = canBuy ? copy[code] : {...copy[code], upgrade:copy[code].aboutPro};
  document.documentElement.lang = code;
  for (const element of all("[data-text]")) element.textContent = text[element.dataset.text];
  for (const element of all("[data-label]")) element.setAttribute("aria-label",text[element.dataset.label]);
  for (const element of all("[data-notes]")) element.innerHTML = noteParagraphs(element.dataset.notes);
  for (const link of all(".policies a")) link.setAttribute("aria-label",link.hostname + " · " + text.privacy);
  picker.value = code;
  picker.setAttribute("aria-label",text.language);
  one("#languageCode").textContent = ({"zh-Hans":"简","zh-Hant":"繁"})[code] || code.toUpperCase();
  one("meta[name=description]").content = text.description;
  compare();
  render();
}
picker.onchange = () => translate(picker.value);
translate(preferredLanguage());

function openGuideSection() {
  if (location.hash === "#buy") { details("buy"); return; }
  const section = document.getElementById(location.hash.slice(1));
  if (section?.matches(".guide details")) section.open = true;
}
window.addEventListener("hashchange",openGuideSection);
openGuideSection();
