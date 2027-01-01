// =========================
// 學分與畢業
// =========================
const GOAL = 128;
// 每次打開遊戲都從 0 開始，不會存檔
let credits = {};   // credits[建築] = { run: 跑酷學分, quiz: 三選一學分 }
const locked = {};  // locked[建築] = { run: true, quiz: true }（結束後不能再進入）
let graduated = false;

// 同一棟建築的學分 = 兩個關卡之間的最高分
const buildingCredit = name => Math.max(credits[name]?.run || 0, credits[name]?.quiz || 0);
const totalCredits = () => Object.keys(credits).reduce((sum, name) => sum + buildingCredit(name), 0);
// 100 m 得 6 學分，每多 100 m 加 1，600 m 以上最多 11
const creditsFor = distance => distance < 100 ? 0 : 5 + Math.min(6, Math.floor(distance / 100));

// 依學分給一句鼓勵的話（跑酷與三選一共用，句子要短）
//   跑酷：0、6 → 再接再厲；7、8 → 不錯；9、10、11 → 非常棒
//   三選一：0、5 → 再接再厲；7、10 → 不錯；12 → 非常棒
function cheerFor(kind, value) {
    const tier = kind === "run"
        ? (value >= 9 ? 2 : value >= 7 ? 1 : 0)
        : (value >= 12 ? 2 : value >= 7 ? 1 : 0);
    return ["再接再厲喔！", "不錯唷，還可以更好！", "非常棒！"][tier];
}

// kind：run（跑酷）或 quiz（三選一）；同一關只記最高分
function setCredit(name, kind, value) {
    const entry = credits[name] || (credits[name] = { run: 0, quiz: 0 });
    if (value > entry[kind]) entry[kind] = value;
    refreshCredits();
}

const award = (name, distance) => setCredit(name, "run", creditsFor(distance));

const isLocked = (name, kind) => !!locked[name]?.[kind];
function lockGame(name, kind) {
    (locked[name] || (locked[name] = {}))[kind] = true;
}

function refreshCredits() {
    document.getElementById("credit-total").textContent = `已獲得的學分量：${totalCredits()}`;
    document.getElementById("credit-left").textContent = `未獲得的學分量：${Math.max(0, GOAL - totalCredits())}`;
    document.getElementById("credit-list").textContent = Object.keys(credits)
        .filter(name => buildingCredit(name) > 0)
        .map(name => `${name}：${buildingCredit(name)}（跑酷 ${credits[name].run}／三選一 ${credits[name].quiz}）`)
        .join("\n") || "還沒有學分，去闖關吧！";
}

function toggleCredits() {
    const detail = document.getElementById("credit-detail");
    detail.hidden = !detail.hidden;
}

function showResult() {
    const passed = totalCredits() >= GOAL;
    graduated = passed;
    document.getElementById("result-title").textContent = passed ? "🎓 畢業成功！" : "畢業失敗";
    document.getElementById("result-text").textContent =
        `目前 ${totalCredits()} 學分` + (passed ? "" : `，還差 ${GOAL - totalCredits()} 學分`);
    // 失敗只能重新開始；成功只能結束遊戲
    document.getElementById("result-fail-img").hidden = passed;
    document.getElementById("result-pass-img").hidden = !passed;
    document.getElementById("result-restart").hidden = passed;
    document.getElementById("result-finish").hidden = !passed;
    document.getElementById("result-screen").hidden = false;
}

// 回到一開始的畫面，整個遊戲重來
function returnToStart() {
    if (typeof stopDialogue === "function") stopDialogue();
    if (typeof BGM !== "undefined") BGM.stop(0.2);
    if (typeof Music !== "undefined") Music.reset();
    [worldAnimationId, campusFrame, hallFrame, runFrame, quizFrame].forEach(id => cancelAnimationFrame(id));
    pressedKeys = {};
    currentScene = null;
    bestScore = 0;

    ["dialogue-screen", "howto-screen", "video-screen", "world-screen", "campus-screen", "hall-screen", "run-screen",
     "quiz-screen", "question-screen", "room-screen", "run-menu", "quiz-result", "credit-detail"]
        .forEach(id => document.getElementById(id).hidden = true);

    const video = document.getElementById("intro-video");
    video.pause();
    video.currentTime = 0;
    video.muted = false;

    resetCredits();
    document.getElementById("welcome-screen").hidden = false;

}

function resetCredits() {
    credits = {};
    graduated = false;
    for (const name in locked) delete locked[name];
    for (const name in rounds) delete rounds[name];
    refreshCredits();
    document.getElementById("result-screen").hidden = true;
}

// 上方白色格子：大地圖依大獅位置顯示校區
function updateWorldTitle() {
    const box = document.getElementById("world-map-container");
    const x = playerX / box.clientWidth;
    const y = (playerY + player.offsetHeight * 0.35) / box.clientHeight;
    let name = "大地圖";
    if (x > 0.34 && x < 0.66 && y < 0.6) name = "圖書館校區";
    else if (x <= 0.34 && y > 0.5) name = "本部校區";
    else if (x >= 0.66 && y > 0.5) name = "公館校區";
    document.getElementById("world-title").textContent = name;
    // 回到大地圖時，達標就自動畢業
    if (!graduated && totalCredits() >= GOAL) showResult();
}

refreshCredits();
