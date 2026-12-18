const STORAGE_KEY = "vital-health-dashboard-v1";
const today = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; };
const blankDay = () => ({ weight: "", steps: "", runningIndex: "", sleepHours: "", mentalState: "", notes: "", activities: [], meals: [] });
const MENTAL_STATE_LABELS = { energized: "Energized", calm: "Calm", content: "Content", neutral: "Neutral", stressed: "Stressed", anxious: "Anxious", sad: "Sad", angry: "Angry", overwhelmed: "Overwhelmed" };
const MENTAL_STATE_SCORE = { angry: 1, sad: 2, anxious: 2, stressed: 2, overwhelmed: 2, neutral: 3, content: 4, calm: 5, energized: 5 };
function mentalStateLabel(value) { return MENTAL_STATE_LABELS[value] || "—"; }
const defaultState = () => ({ settings: { weightUnit: "lb", stepGoal: 8000, calorieGoal: "" }, days: {} });
let state = loadState();
let selectedDate = today();
let deferredInstallPrompt = null;

function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return parsed && parsed.days && parsed.settings ? parsed : defaultState();
  } catch { return defaultState(); }
}
function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function getDay(date = selectedDate) { if (!state.days[date]) state.days[date] = blankDay(); return state.days[date]; }
function number(value) { const parsed = Number(value); return Number.isFinite(parsed) ? parsed : 0; }
function formatNumber(value) { return number(value).toLocaleString(undefined, { maximumFractionDigits: 1 }); }
function formatDate(date, options = { month: "short", day: "numeric", year: "numeric" }) { return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, options); }
function escapeHtml(value) { return String(value ?? "").replace(/[&<>'"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c])); }

const $ = id => document.getElementById(id);
const day = () => getDay(selectedDate);

function render() {
  const current = day();
  $("entryDate").value = selectedDate;
  $("friendlyDate").textContent = selectedDate === today() ? "Today" : formatDate(selectedDate, { weekday: "short", month: "short", day: "numeric" });
  $("weightUnitLabel").textContent = `(${state.settings.weightUnit})`;
  $("weightInput").value = current.weight;
  $("stepsInput").value = current.steps;
  $("runningIndexInput").value = current.runningIndex;
  $("sleepInput").value = current.sleepHours || "";
  $("mentalStateInput").value = current.mentalState || "";
  $("notesInput").value = current.notes;
  $("weightMetric").textContent = current.weight ? `${formatNumber(current.weight)} ${state.settings.weightUnit}` : "—";
  $("stepsMetric").textContent = current.steps ? formatNumber(current.steps) : "—";
  $("stepsGoal").textContent = state.settings.stepGoal ? `Goal ${formatNumber(state.settings.stepGoal)}` : "Goal not set";
  const minutes = current.activities.reduce((sum, item) => sum + number(item.duration), 0);
  $("trainingMetric").textContent = `${formatNumber(minutes)} min`;
  $("trainingCount").textContent = current.activities.length ? `${current.activities.length} activit${current.activities.length === 1 ? "y" : "ies"}` : "No activities yet";
  const totals = mealTotals(current);
  $("caloriesMetric").textContent = totals.calories ? `${formatNumber(totals.calories)} kcal` : "—";
  $("proteinMetric").textContent = totals.protein ? `${formatNumber(totals.protein)} g protein` : "Add meals below";
  $("sleepMetric").textContent = current.sleepHours ? `${formatNumber(current.sleepHours)} h` : "—";
  $("mentalMetric").textContent = current.mentalState ? mentalStateLabel(current.mentalState) : "—";
  renderActivities(); renderMeals(); renderHistory(); renderSettings();
}

function mealTotals(current = day()) { return current.meals.reduce((totals, meal) => { ["calories", "protein", "carbs", "fat"].forEach(key => totals[key] += number(meal[key])); return totals; }, { calories: 0, protein: 0, carbs: 0, fat: 0 }); }

function renderActivities() {
  const current = day();
  $("activityList").innerHTML = current.activities.length ? current.activities.map((item, index) => `<div class="list-item"><div><strong>${escapeHtml(item.name)}</strong><small>${formatNumber(item.duration)} min${item.distance ? ` · ${formatNumber(item.distance)} mi` : ""}</small></div><button class="remove-button" type="button" data-remove-activity="${index}" aria-label="Remove activity">×</button></div>`).join("") : '<p class="empty-state">No activities logged yet.</p>';
}

function renderMeals() {
  const current = day(); const totals = mealTotals(current);
  const summary = current.meals.length ? `<div class="list-item"><div><strong>Daily total</strong><small>${formatNumber(totals.protein)} g protein · ${formatNumber(totals.carbs)} g carbs · ${formatNumber(totals.fat)} g fat</small></div><strong>${formatNumber(totals.calories)} kcal</strong></div>` : "";
  const meals = current.meals.map((meal, index) => `<div class="list-item"><div><strong>${escapeHtml(meal.name)}</strong><small>${formatNumber(meal.protein)} g protein · ${formatNumber(meal.carbs)} g carbs · ${formatNumber(meal.fat)} g fat</small></div><div><strong>${formatNumber(meal.calories)} kcal</strong><button class="remove-button" type="button" data-remove-meal="${index}" aria-label="Remove meal">×</button></div></div>`).join("");
  $("mealList").innerHTML = summary + (meals || '<p class="empty-state">No meals logged yet.</p>');
}

function renderSettings() { $("weightUnitSelect").value = state.settings.weightUnit; $("stepGoalInput").value = state.settings.stepGoal; $("calorieGoalInput").value = state.settings.calorieGoal; }

function renderHistory() {
  const records = Object.entries(state.days).filter(([, value]) => Object.values(value).some(v => v !== "" && v !== 0 && !(Array.isArray(v) && v.length === 0))).sort(([a], [b]) => b.localeCompare(a));
  $("loggedDays").textContent = `${records.length} day${records.length === 1 ? "" : "s"}`;
  $("historyList").innerHTML = records.length ? records.slice(0, 30).map(([date, value]) => { const totals = mealTotals(value); const mins = value.activities.reduce((sum, item) => sum + number(item.duration), 0); return `<button class="history-item" data-open-date="${date}" type="button"><div><strong>${formatDate(date)}</strong><small>${value.notes ? escapeHtml(value.notes.slice(0, 52)) : "Tap to open"}</small></div><div class="history-stats">${value.weight ? `<span>${formatNumber(value.weight)} ${state.settings.weightUnit}</span>` : ""}${value.sleepHours ? `<span>${formatNumber(value.sleepHours)} h sleep</span>` : ""}${value.steps ? `<span>${formatNumber(value.steps)} steps</span>` : ""}${value.mentalState ? `<span>${escapeHtml(mentalStateLabel(value.mentalState))}</span>` : ""}${mins ? `<span>${formatNumber(mins)} min</span>` : ""}${totals.calories ? `<span>${formatNumber(totals.calories)} kcal</span>` : ""}</div></button>`; }).join("") : '<p class="empty-state">Nothing logged yet.</p>';
  const trendRecords = records.slice(0, 30).reverse();
  const withSteps = trendRecords.filter(([, value]) => number(value.steps) > 0);
  const average = withSteps.length ? withSteps.reduce((sum, [, value]) => sum + number(value.steps), 0) / withSteps.length : 0;
  $("averageSteps").textContent = average ? `${formatNumber(average)} avg steps` : "—";
  drawNumericChart("weightChart", trendRecords, value => number(value.weight), "#2f80ed", value => `${formatNumber(value)} ${state.settings.weightUnit}`);
  drawNumericChart("sleepChart", trendRecords, value => number(value.sleepHours), "#1aa6a6", value => `${formatNumber(value)} h`);
  drawNumericChart("stepsChart", trendRecords, value => number(value.steps), "#2d9d78", value => formatNumber(value), { goal: state.settings.stepGoal });
  drawMentalChart("mentalChart", trendRecords);
}

function prepareCanvas(canvas, records, getter) {
  const values = records.map(([, value]) => getter(value)).filter(value => value > 0);
  const empty = canvas.parentElement.querySelector(".chart-empty");
  if (!values.length) { canvas.style.display = "none"; empty.style.display = "block"; return null; }
  canvas.style.display = "block"; empty.style.display = "none";
  const width = canvas.clientWidth || 280; const height = 150; const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio; canvas.height = height * ratio;
  const ctx = canvas.getContext("2d"); ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, width, height);
  return { values, width, height, ctx };
}

function drawNumericChart(id, records, getter, color, formatter, options = {}) {
  const canvas = $(id); const prepared = prepareCanvas(canvas, records, getter); if (!prepared) return;
  const { values, width, height, ctx } = prepared; const left = 10; const right = 10; const top = 18; const bottom = 26; const chartHeight = height - top - bottom;
  const rawMin = Math.min(...values); const rawMax = Math.max(...values); const range = rawMax - rawMin || Math.max(rawMax * 0.1, 1); const min = options.min ?? Math.max(0, rawMin - range * 0.15); const max = options.goal ? Math.max(rawMax + range * 0.15, options.goal) : options.max ?? rawMax + range * 0.15;
  const xFor = index => records.length === 1 ? width / 2 : left + (index / (records.length - 1)) * (width - left - right); const yFor = value => height - bottom - ((value - min) / (max - min || 1)) * chartHeight;
  ctx.font = "10px -apple-system, BlinkMacSystemFont, sans-serif"; ctx.textAlign = "center"; ctx.strokeStyle = "#e5ebf1"; ctx.setLineDash([3, 3]);
  [0, .5, 1].forEach(fraction => { const y = top + fraction * chartHeight; ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(width - right, y); ctx.stroke(); }); ctx.setLineDash([]);
  let previous = null; records.forEach(([date, value], index) => { const metric = getter(value); if (!(metric > 0)) { previous = null; return; } const x = xFor(index); const y = yFor(metric); if (previous) { ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(previous.x, previous.y); ctx.lineTo(x, y); ctx.stroke(); } ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#52667a"; ctx.fillText(formatter(metric), x, Math.max(11, y - 8)); if (index % Math.max(1, Math.ceil(records.length / 5)) === 0 || index === records.length - 1) ctx.fillText(new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { month: "numeric", day: "numeric" }), x, height - 8); previous = { x, y }; });
}

function drawMentalChart(id, records) {
  const canvas = $(id); const prepared = prepareCanvas(canvas, records, value => MENTAL_STATE_SCORE[value.mentalState] || 0); if (!prepared) return;
  const { width, height, ctx } = prepared; const left = 10; const right = 10; const top = 16; const bottom = 28; const chartHeight = height - top - bottom; const xFor = index => records.length === 1 ? width / 2 : left + (index / (records.length - 1)) * (width - left - right); const yFor = score => height - bottom - ((score - 1) / 4) * chartHeight;
  ctx.font = "10px -apple-system, BlinkMacSystemFont, sans-serif"; ctx.textAlign = "center"; ctx.strokeStyle = "#e5ebf1"; ctx.setLineDash([3, 3]); [1, 2, 3, 4, 5].forEach(score => { const y = yFor(score); ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(width - right, y); ctx.stroke(); }); ctx.setLineDash([]);
  let previous = null; records.forEach(([date, value], index) => { const stateValue = value.mentalState; const score = MENTAL_STATE_SCORE[stateValue] || 0; if (!score) { previous = null; return; } const x = xFor(index); const y = yFor(score); if (previous) { ctx.strokeStyle = "#d95b86"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(previous.x, previous.y); ctx.lineTo(x, y); ctx.stroke(); } ctx.fillStyle = "#d95b86"; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#52667a"; ctx.fillText(mentalStateLabel(stateValue), x, Math.max(11, y - 8)); if (index % Math.max(1, Math.ceil(records.length / 5)) === 0 || index === records.length - 1) ctx.fillText(new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { month: "numeric", day: "numeric" }), x, height - 8); previous = { x, y }; });
}

function showToast(message) { const toast = $("toast"); toast.textContent = message; toast.classList.remove("show"); void toast.offsetWidth; toast.classList.add("show"); }

$("entryDate").addEventListener("change", event => { selectedDate = event.target.value || today(); render(); });
$("dailyForm").addEventListener("submit", event => { event.preventDefault(); const current = day(); current.weight = $("weightInput").value; current.steps = $("stepsInput").value; current.runningIndex = $("runningIndexInput").value; current.sleepHours = $("sleepInput").value; current.mentalState = $("mentalStateInput").value; current.notes = $("notesInput").value.trim(); saveState(); render(); showToast("Check-in saved on this device"); });
$("activityForm").addEventListener("submit", event => { event.preventDefault(); day().activities.push({ name: $("activityName").value.trim(), duration: $("activityDuration").value, distance: $("activityDistance").value }); saveState(); event.target.reset(); render(); showToast("Activity added"); });
$("mealForm").addEventListener("submit", event => { event.preventDefault(); day().meals.push({ name: $("mealName").value.trim(), calories: $("mealCalories").value || 0, protein: $("mealProtein").value || 0, carbs: $("mealCarbs").value || 0, fat: $("mealFat").value || 0 }); saveState(); event.target.reset(); render(); showToast("Meal added"); });
document.addEventListener("click", event => {
  const activity = event.target.closest("[data-remove-activity]"); if (activity) { day().activities.splice(Number(activity.dataset.removeActivity), 1); saveState(); render(); return; }
  const meal = event.target.closest("[data-remove-meal]"); if (meal) { day().meals.splice(Number(meal.dataset.removeMeal), 1); saveState(); render(); return; }
  const openDate = event.target.closest("[data-open-date]"); if (openDate) { selectedDate = openDate.dataset.openDate; switchView("todayView"); render(); }
});
$("saveSettingsButton").addEventListener("click", () => { const nextUnit = $("weightUnitSelect").value; const previousUnit = state.settings.weightUnit; if (nextUnit !== previousUnit) { const factor = previousUnit === "lb" && nextUnit === "kg" ? 0.453592 : 2.20462; Object.values(state.days).forEach(value => { if (value.weight !== "") value.weight = (number(value.weight) * factor).toFixed(1); }); } state.settings.weightUnit = nextUnit; state.settings.stepGoal = number($("stepGoalInput").value); state.settings.calorieGoal = $("calorieGoalInput").value; saveState(); render(); showToast("Settings saved"); });
$("exportButton").addEventListener("click", () => { const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }); const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `vital-backup-${today()}.json`; link.click(); URL.revokeObjectURL(link.href); showToast("Backup exported"); });
$("importInput").addEventListener("change", event => { const file = event.target.files[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { try { const imported = JSON.parse(reader.result); if (!imported.settings || !imported.days) throw new Error(); state = imported; saveState(); render(); showToast("Backup imported"); } catch { showToast("That backup file was not recognized"); } }; reader.readAsText(file); event.target.value = ""; });
$("clearButton").addEventListener("click", () => { if (confirm("Delete all Vital data from this device? This cannot be undone unless you have an exported backup.")) { state = defaultState(); saveState(); render(); showToast("Local data deleted"); } });
document.querySelectorAll(".nav-button").forEach(button => button.addEventListener("click", () => switchView(button.dataset.view)));
function switchView(viewId) { document.querySelectorAll(".view").forEach(view => view.classList.toggle("active", view.id === viewId)); document.querySelectorAll(".nav-button").forEach(button => button.classList.toggle("active", button.dataset.view === viewId)); if (viewId === "historyView") renderHistory(); window.scrollTo({ top: 0, behavior: "smooth" }); }
window.addEventListener("resize", () => { if ($("historyView").classList.contains("active")) renderHistory(); });
window.addEventListener("beforeinstallprompt", event => { event.preventDefault(); deferredInstallPrompt = event; $("installButton").hidden = false; });
$("installButton").addEventListener("click", async () => { if (!deferredInstallPrompt) { showToast("In Safari: Share → Add to Home Screen"); return; } deferredInstallPrompt.prompt(); await deferredInstallPrompt.userChoice; deferredInstallPrompt = null; $("installButton").hidden = true; });
if ("serviceWorker" in navigator && location.protocol !== "file:") window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
render();
