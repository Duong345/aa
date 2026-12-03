import { readState, writeState } from "./storage.js";
import { track } from "./analytics.js";
import { escapeHtml, renderError, showToast } from "./ui.js";

const root = document.querySelector("[data-challenge-root]");
const progressText = document.querySelector("[data-challenge-progress]");
const progressBar = document.querySelector("[data-challenge-bar]");
let tasks = [];
let state = readState("challenge", null);

function dayDifference(startedOn) {
  const start = new Date(`${startedOn}T00:00:00+07:00`);
  const now = new Date();
  return Math.max(0, Math.floor((now - start) / 86_400_000));
}

function render() {
  if (!state?.startedOn) {
    root.innerHTML = '<div class="split"><div><p class="eyebrow">Sẵn sàng?</p><h2>Bắt đầu vào ngày phù hợp với bạn.</h2><p class="lead">Ngày 1 mở ngay. Các ngày tiếp theo mở theo ngày lịch Việt Nam.</p><button class="btn btn--primary" type="button" data-start-challenge>Bắt đầu thử thách</button></div><div class="quote-card"><h3>Quy tắc nhỏ</h3><p>Mỗi nhiệm vụ chỉ cần hoàn thành một lần. Bạn có thể làm bù nhiệm vụ đã mở và tiến độ được lưu trên thiết bị.</p></div></div>';
    progressText.textContent = "0/7 ngày";
    progressBar.style.width = "0%";
    return;
  }
  const completed = Array.isArray(state.completedDays) ? state.completedDays : [];
  const unlockedDay = Math.min(7, dayDifference(state.startedOn) + 1);
  progressText.textContent = `${completed.length}/7 ngày`;
  progressBar.style.width = `${(completed.length / 7) * 100}%`;
  root.innerHTML = `<div class="cluster" style="justify-content:space-between;margin-bottom:2rem"><div><p class="eyebrow">Bắt đầu ${escapeHtml(state.startedOn)}</p><h2>Hành trình của bạn.</h2></div>${completed.length === 7 ? '<a class="btn btn--secondary" href="rewards.html">Mở phần thưởng</a>' : ""}</div><div class="challenge-list">${tasks.map((task) => { const locked = task.day > unlockedDay; const done = completed.includes(task.day); return `<article class="challenge-day ${locked ? "is-locked" : ""}"><div class="day-number">${task.day}</div><div><h3>${escapeHtml(task.title)}</h3><p class="muted">${escapeHtml(task.description)}</p></div><button class="btn ${done ? "btn--ghost" : "btn--primary"}" type="button" data-complete-day="${task.day}" ${locked || done ? "disabled" : ""}>${locked ? "Chưa mở" : done ? "Đã xong" : "Hoàn thành"}</button></article>`; }).join("")}</div>`;
}

root.addEventListener("click", (event) => {
  if (event.target.closest("[data-start-challenge]")) {
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    state = { startedOn: date, completedDays: [], rewardUnlocked: false };
    writeState("challenge", state);
    track("challenge_start");
    render();
    return;
  }
  const button = event.target.closest("[data-complete-day]");
  if (!button || button.disabled || !state?.startedOn) return;
  const day = Number(button.dataset.completeDay);
  const wasUnlocked = state.rewardUnlocked;
  state.completedDays = [...new Set([...(state.completedDays || []), day])].sort((a, b) => a - b);
  state.rewardUnlocked = state.completedDays.length === 7;
  writeState("challenge", state);
  if (state.rewardUnlocked && !wasUnlocked) {
    track("challenge_complete");
    track("reward_unlocked");
  }
  showToast(`Đã hoàn thành nhiệm vụ ngày ${day}.`);
  render();
});

async function init() {
  const response = await fetch(new URL("../data/challenge-tasks.json", import.meta.url));
  if (!response.ok) throw new Error("Không tải được nhiệm vụ thử thách.");
  tasks = (await response.json()).tasks;
  render();
}

init().catch((error) => renderError(root, error.message));
