// 影片結束後的對話（視覺小說／二遊風格）：逐字冒出、說話者高亮、旁白
const DIALOGUE = [
    { who: "girl", name: "小美", text: "哇，太感謝你了，這樣我就不會遲到了！" },
    { who: "lion", name: "大獅", text: "舉手之勞而已。" },
    { who: "girl", name: "小美", text: "我真的快迷路迷到崩潰了……師大有三個校區，我連圖書館校區和本部都會搞混。" },
    { who: "lion", name: "大獅", text: "哈哈，很多新生剛來都這樣。我剛來的時候，也常常繞了一大圈才找到教室。" },
    { who: "girl", name: "小美", text: "你對校園好熟喔！你是學長嗎？" },
    { who: "lion", name: "大獅", text: "算是吧。我在這裡待很久了，每一棟大樓、每一間教室都曾走過。" },
    { who: "girl", name: "小美", text: "那你能告訴我，要怎麼在這裡順利念完嗎？聽說要修滿 128 學分才能畢業，我完全沒有概念……" },
    { who: "lion", name: "大獅", text: "這沒有你想的那麼困難啦。只要走進大樓裡進行闖關，都能累積到學分。" },
    { who: "lion", name: "大獅", text: "一步一步來，一定可以集滿學分，順利畢業的。" },
    { who: "girl", name: "小美", text: "聽起來好有趣！我會加油的！啊，快上課了！" },
    { who: "girl", name: "小美", text: "那我先去上課了，今天謝謝你，有空請你吃飯！" },
    { who: "lion", name: "大獅", text: "路上小心，慢慢走，不要再迷路囉！" },
    { who: "narr", name: "", text: "女生說完話，她就前往教室準備上課了。", leave: true },
    { who: "narr", name: "", text: "望著小美遠去的背影，大獅也踏上了自己的校園冒險。他的目標只有一個，那就是再次從師大成功畢業。" }
];

const TYPE_MS = 55;

let dlgIndex = 0, dlgTimer = null, dlgTyping = false, dlgFull = "", dlgPos = 0, dlgActive = false, dlgLeaveTimer = null;

function startDialogue() {
    if (typeof Music !== "undefined") Music.enabled = true;   // 對話一出現就開始播大世界探索音樂
    const screen = document.getElementById("dialogue-screen");
    const girl = document.getElementById("dlg-girl");
    girl.src = "assets/images/girl-front.png";
    girl.classList.remove("leave", "in");
    document.getElementById("dlg-lion").classList.remove("in");
    screen.hidden = false;
    if (typeof Music !== "undefined" && Music.refresh) Music.refresh();
    dlgActive = true;
    dlgIndex = 0;
    // 下一幀再加上 in，讓角色滑入
    requestAnimationFrame(() => requestAnimationFrame(() => {
        girl.classList.add("in");
        document.getElementById("dlg-lion").classList.add("in");
    }));
    showLine();
}

function showLine() {
    const line = DIALOGUE[dlgIndex];
    const girl = document.getElementById("dlg-girl");
    const lion = document.getElementById("dlg-lion");
    const box = document.getElementById("dlg-box");
    const name = document.getElementById("dlg-name");

    girl.classList.toggle("active", line.who === "girl");
    lion.classList.toggle("active", line.who === "lion");
    box.classList.toggle("narr", line.who === "narr");
    box.classList.toggle("side-lion", line.who === "lion");
    name.textContent = line.name;
    name.hidden = !line.name;

    if (line.leave) {
        // 小美轉身走向教室
        girl.src = "assets/images/girl-side.png";
        girl.classList.add("leave");
    }

    dlgFull = line.text; dlgPos = 0; dlgTyping = true;
    document.getElementById("dlg-text").textContent = "";
    document.getElementById("dlg-next").style.visibility = "hidden";
    clearInterval(dlgTimer);
    dlgTimer = setInterval(() => {
        dlgPos++;
        document.getElementById("dlg-text").textContent = [...dlgFull].slice(0, dlgPos).join("");
        if (dlgPos >= [...dlgFull].length) finishTyping();
    }, TYPE_MS);
}

function finishTyping() {
    clearInterval(dlgTimer);
    dlgTyping = false;
    document.getElementById("dlg-text").textContent = dlgFull;
    document.getElementById("dlg-next").style.visibility = "visible";
}

// 點擊音效（沿用開始冒險按鈕的那個音效）
function playClick() {
    const s = document.getElementById("click-sound");
    if (!s) return;
    try { s.currentTime = 0; const p = s.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { }
}

function advanceDialogue() {
    if (!dlgActive) return;
    playClick();
    if (dlgTyping) { finishTyping(); return; }
    if (dlgIndex >= DIALOGUE.length - 1) { endDialogue(); return; }
    dlgIndex++;
    showLine();
}

function stopDialogue() {
    dlgActive = false;
    clearInterval(dlgTimer);
    clearTimeout(dlgLeaveTimer);
    const s = document.getElementById("dialogue-screen");
    if (s) s.hidden = true;
}

function endDialogue() {
    if (!dlgActive) return;
    stopDialogue();
    // 對話結束 → 出現在圖書館校區（出生點在 world/campus-data.js 的 library.spawn）
    currentScene = "library";
    if (typeof Music !== "undefined") { Music.enabled = true; }   // 從這裡開始才播大世界探索音樂
    openCampus("library");
    if (typeof Music !== "undefined") Music.refresh();
}

document.getElementById("dialogue-screen").addEventListener("pointerdown", e => {
    if (e.target.closest("#dlg-skip")) { playClick(); return; }
    advanceDialogue();
});
document.addEventListener("keydown", e => {
    if (!dlgActive) return;
    if (e.code === "Space" || e.key === "Enter") { e.preventDefault(); advanceDialogue(); }
});

