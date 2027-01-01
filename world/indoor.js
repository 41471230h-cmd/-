// =========================
// 建築內走廊 ＋ 跑酷
// =========================
function loadImage(src) { const i = new Image(); i.src = src; return i; }
const hallImage = loadImage("assets/images/hall.jpg");
const runImages = [
    loadImage("assets/images/run1.jpg"),
    loadImage("assets/images/run2.jpg"),
    loadImage("assets/images/run3.jpg")
];
// 障礙物圖片（隨機抽一張）。路徑要寫完整，要換圖就換 assets/images/obstacles/ 裡的檔案
const obstacleImages = [
    loadImage("assets/images/obstacles/1.png"),
    loadImage("assets/images/obstacles/2.png"),
    loadImage("assets/images/obstacles/3.png"),
    loadImage("assets/images/obstacles/4.png"),
    loadImage("assets/images/obstacles/5.png"),
    loadImage("assets/images/obstacles/6.png"),
    loadImage("assets/images/obstacles/7.png")
];
// 每個障礙物的「輪廓高度」：由左到右切成 28 欄，每欄是最高處占圖片高度的比例。
// 碰撞只看真正有畫到東西的地方，不再用整個方框判定。
const OBSTACLE_SKY = [
    [0.159, 0.394, 0.553, 0.621, 0.636, 0.788, 0.816, 0.826, 0.826, 0.967, 0.97, 0.967, 0.97, 0.987, 0.987, 0.972, 0.967, 0.97, 0.967, 0.826, 0.826, 0.816, 0.79, 0.636, 0.621, 0.556, 0.399, 0.159],
    [0.751, 0.754, 0.754, 0.754, 0.754, 0.754, 0.787, 0.986, 0.986, 0.986, 0.986, 0.773, 0.583, 0.533, 0.707, 0.715, 0.707, 0.691, 0.688, 0.688, 0.688, 0.699, 0.707, 0.707, 0.461, 0.47, 0.472, 0.456],
    [0.604, 0.6, 0.633, 0.829, 0.854, 0.854, 0.842, 0.604, 0.708, 0.708, 0.675, 0.796, 0.85, 0.85, 0.846, 0.65, 0.579, 0.429, 0.429, 0.929, 0.979, 0.979, 0.979, 0.979, 0.979, 0.979, 0.858, 0.562],
    [0.694, 0.694, 0.685, 0.648, 0.361, 0.536, 0.588, 0.63, 0.667, 0.7, 0.73, 0.761, 0.791, 0.821, 0.852, 0.936, 0.976, 0.985, 0.985, 0.985, 0.973, 0.933, 0.942, 0.942, 0.942, 0.942, 0.942, 0.912],
    [0.38, 0.38, 0.988, 0.988, 0.988, 0.918, 0.94, 0.94, 0.938, 0.94, 0.981, 0.988, 0.988, 0.988, 0.983, 0.62, 0.596, 0.553, 0.486, 0.553, 0.695, 0.695, 0.688, 0.615, 0.736, 0.736, 0.548, 0.548],
    [0.202, 0.333, 0.372, 0.375, 0.391, 0.538, 0.554, 0.554, 0.554, 0.526, 0.375, 0.375, 0.362, 0.215, 0.984, 0.984, 0.984, 0.542, 0.548, 0.548, 0.545, 0.51, 0.308, 0.333, 0.343, 0.343, 0.276, 0.074],
    [0.58, 0.669, 0.87, 0.896, 0.899, 0.899, 0.885, 0.607, 0.893, 0.899, 0.899, 0.899, 0.899, 0.899, 0.899, 0.899, 0.888, 0.852, 0.891, 0.899, 0.899, 0.891, 0.855, 0.976, 0.985, 0.985, 0.979, 0.704]
];
const OBSTACLE_SCALE = 0.56; // 圖片縮放，數字越大障礙物越大

const hallCanvas = document.getElementById("hall-canvas");
const hallCtx = hallCanvas.getContext("2d");
const runCanvas = document.getElementById("run-canvas");
const runCtx = runCanvas.getContext("2d");

function showScreen(id) {
    ["campus-screen", "hall-screen", "run-screen", "quiz-screen", "question-screen", "room-screen"].forEach(s =>
        document.getElementById(s).hidden = s !== id);
}

// near：放大顯示的輪廓（圖片像素），x：大獅要走到的水平範圍
const hotspots = [
    { id: "run", x: [285, 435], center: 355, parts: [
        [[252,305],[462,305],[462,408],[252,408]],
        [[285,490],[320,455],[375,452],[425,490],[420,550],[395,560],[405,622],[320,622],[295,600],[300,560],[285,530]] ] },
    { id: "choice", x: [715, 885], center: 797, parts: [
        [[645,303],[945,303],[945,405],[645,405]],
        [[712,628],[712,603],[727,600],[727,470],[750,445],[797,432],[845,445],[868,470],[868,600],[882,603],[882,628]] ] }
];

let hall = {}, hallFrame = null;

function openHall(title) {
    document.getElementById("hall-title").textContent = campus.name + "｜" + title;
    showScreen("hall-screen");
    hall = { x: 576, y: 750, row: 0, time: 0, last: 0, building: campus.name + "｜" + title };
    pressedKeys = {};
    cancelAnimationFrame(hallFrame);
    hallFrame = requestAnimationFrame(updateHall);
}

function drawLion(context, x, footY, width, row, time) {
    const sw = lionImage.naturalWidth / 4, sh = lionImage.naturalHeight / 5;
    const frame = Math.floor(time / (row ? 0.13 : 0.2)) % 4;
    const h = width * 205 / 300;
    if (sw) context.drawImage(lionImage, frame * sw, row * sh, sw, sh, x - width / 2, footY - h * 0.85, width, h);
}

const kindOf = spot => spot.id === "run" ? "run" : "quiz";

// 已完成：整個標示和門變暗，並寫上「已完成」
function drawLocked(spot) {
    for (const part of spot.parts) {
        hallCtx.beginPath();
        part.forEach((p, i) => i ? hallCtx.lineTo(...p) : hallCtx.moveTo(...p));
        hallCtx.closePath();
        hallCtx.fillStyle = "rgba(0, 0, 0, 0.55)";
        hallCtx.fill();
    }
    hallCtx.font = "bold 34px sans-serif";
    hallCtx.textAlign = "center";
    hallCtx.fillStyle = "#fff";
    hallCtx.strokeStyle = "#222";
    hallCtx.lineWidth = 6;
    hallCtx.strokeText("已完成", spot.center, 548);
    hallCtx.fillText("已完成", spot.center, 548);
}

// 建築名稱寫在走廊天花板的空白處（兩盞燈之間的上方）
function drawBuildingName(name) {
    let size = 68;
    hallCtx.save();
    hallCtx.textAlign = "center";
    hallCtx.textBaseline = "middle";
    hallCtx.lineJoin = "round";
    do {
        hallCtx.font = `900 ${size}px "Noto Sans TC", "Microsoft JhengHei", sans-serif`;
        size -= 2;
    } while (hallCtx.measureText(name).width > 820 && size > 30);
    hallCtx.lineWidth = 12;
    hallCtx.strokeStyle = "#fff";
    hallCtx.strokeText(name, 576, 70);
    hallCtx.fillStyle = "#4a2f1b";
    hallCtx.fillText(name, 576, 70);
    hallCtx.restore();
}

function updateHall(now) {
    const dt = hall.last ? Math.min((now - hall.last) / 1000, 0.05) : 0;
    hall.last = now;
    hall.time += dt;

    const dx = (pressedKeys.ArrowRight ? 1 : 0) - (pressedKeys.ArrowLeft ? 1 : 0);
    const dy = (pressedKeys.ArrowDown ? 1 : 0) - (pressedKeys.ArrowUp ? 1 : 0);
    hall.row = dx < 0 ? 1 : dx > 0 ? 2 : dy < 0 ? 3 : dy > 0 ? 4 : 0;
    const step = 280 * dt / (Math.hypot(dx, dy) || 1);
    hall.x = Math.max(80, Math.min(1072, hall.x + dx * step));
    hall.y = Math.max(635, Math.min(855, hall.y + dy * step));

    hallCtx.clearRect(0, 0, 1152, 864);
    if (hallImage.complete) hallCtx.drawImage(hallImage, 0, 0, 1152, 864);
    drawBuildingName(hall.building.split("｜")[1]);

    for (const spot of hotspots) {
        if (isLocked(hall.building, kindOf(spot))) {
            drawLocked(spot);
            continue;
        }
        // 靠近時放大
        if (Math.hypot(hall.x - spot.center, hall.y - 640) > 190) continue;
        for (const part of spot.parts) {
            const cx = part.reduce((a, p) => a + p[0], 0) / part.length;
            const by = Math.max(...part.map(p => p[1]));
            hallCtx.save();
            hallCtx.translate(cx, by);
            hallCtx.scale(1.14, 1.14);
            hallCtx.translate(-cx, -by);
            hallCtx.beginPath();
            part.forEach((p, i) => i ? hallCtx.lineTo(...p) : hallCtx.moveTo(...p));
            hallCtx.closePath();
            hallCtx.shadowColor = "#fff200";
            hallCtx.shadowBlur = 30;
            hallCtx.fillStyle = "#fff6a0";
            hallCtx.fill();
            hallCtx.clip();
            hallCtx.drawImage(hallImage, 0, 0, 1152, 864);
            hallCtx.restore();
        }
    }
    drawLion(hallCtx, hall.x, hall.y, 220, hall.row, hall.time);

    hallCtx.font = "bold 28px sans-serif";
    hallCtx.textAlign = "center";
    hallCtx.fillStyle = "#6b4a2b";
    hallCtx.fillText("▼ 往下走離開建築", 576, 852);

    if (hall.y >= 855) {
        leaveRoom();
        return;
    }

    // 真正碰到才傳送
    const hit = hall.y <= 650 && hotspots.find(s => hall.x >= s.x[0] && hall.x <= s.x[1] && !isLocked(hall.building, kindOf(s)));
    if (hit) {
        if (hit.id === "run") startRun();
        else startQuiz();
        return;
    }
    hallFrame = requestAnimationFrame(updateHall);
}

// ---------- 跑酷 ----------
// 每個階段開始的距離（到了就換背景）
const stages = [{ from: 0 }, { from: 200 }, { from: 500 }];
const GROUND = 715;
const LION_X = 270;            // 大獅在畫面上的水平位置
const LION_W = 350;            // 大獅的顯示寬度
// 大獅的碰撞範圍：只算身體（不含尾巴），腳底再給一點寬容，擦到邊不算撞
const LION_BOX_L = 45, LION_BOX_R = 50, HIT_TOLERANCE = 12;
const JUMP_SPEED = 1400;       // 起跳速度：越大跳越高
const GRAVITY = 2600;          // 重力：越小，滯空越久。障礙物變大時要一起調，才保證每個都跳得過去

// 依照距離在各點之間慢慢變化
function ramp(distance, points) {
    for (let i = 1; i < points.length; i++) {
        const [d0, v0] = points[i - 1], [d1, v1] = points[i];
        if (distance < d1) return v0 + (v1 - v0) * (distance - d0) / (d1 - d0);
    }
    return points[points.length - 1][1];
}
const speedAt = d => ramp(d, [[0, 450], [200, 600], [500, 780], [900, 920]]);
let run = null, runFrame = null, bestScore = 0;

function startRun() {
    cancelAnimationFrame(hallFrame);
    showScreen("run-screen");
    pressedKeys = {};
    resetRun(true);
    document.getElementById("run-rules").hidden = false;
    cancelAnimationFrame(runFrame);
    runFrame = requestAnimationFrame(updateRun);
}

function resetRun(first) {
    if (first !== true) BGM.start();
    document.getElementById("run-menu").hidden = true;
    // 三張背景隨機排序，每個階段用一張
    const order = [...runImages].sort(() => Math.random() - 0.5);
    run = { count: 3, order, stage: 0, distance: 0, scroll: 0, y: 0, vy: 0, time: 0, next: 1.5, items: [], over: false, overAt: 0, last: 0, waitRules: first === true };
}

// 按下「開始跑酷」：關掉說明，開始倒數與音樂
function startRunNow() {
    document.getElementById("run-rules").hidden = true;
    if (run) { run.waitRules = false; run.last = 0; }
    BGM.start();
}

function jump() {
    if (run.over) {
        return; // 結束後由中間的按鈕決定
    } else if (run.count <= 0 && run.y === 0) {
        run.vy = JUMP_SPEED;
    }
}

function hitsObstacle(o) {
    const left = LION_X - LION_BOX_L, right = LION_X + LION_BOX_R;
    const n = o.sky.length, cw = o.w / n;
    for (let c = 0; c < n; c++) {
        const x0 = o.x + c * cw;
        if (x0 + cw <= left || x0 >= right) continue;
        const colHeight = (o.sky[c] - 0.015) * o.h;   // 圖片底部有 1.5% 留白
        if (colHeight > 0 && run.y < colHeight - HIT_TOLERANCE) return true;
    }
    return false;
}

function stepRun(dt) {
    let stage = 0;
    stages.forEach((s, i) => { if (run.distance >= s.from) stage = i; });
    run.stage = stage;
    BGM.setStage(stage);
    const speed = speedAt(run.distance);

    run.time += dt;
    run.distance += speed * dt / 40;
    run.scroll += speed * dt;
    award(document.getElementById("hall-title").textContent, run.distance);
    run.vy -= GRAVITY * dt;
    run.y = Math.max(0, run.y + run.vy * dt);
    if (run.y === 0) run.vy = 0;

    run.next -= dt;
    if (run.next <= 0) {
        // 同一種不連續出現兩次
        let pick;
        do { pick = Math.floor(Math.random() * obstacleImages.length); } while (pick === run.lastPick);
        run.lastPick = pick;
        const img = obstacleImages[pick];
        const scale = OBSTACLE_SCALE * (0.92 + Math.random() * 0.16);
        const w = (img.naturalWidth || 400) * scale, h = (img.naturalHeight || 340) * scale;
        run.items.push({ x: 1400, w, h, img, sky: OBSTACLE_SKY[pick] });
        // 間隔秒數慢慢縮短；最短 0.95 秒，比兩個障礙物之間需要的跳躍時間長，已用程式驗證每種組合都跳得過
        const min = ramp(run.distance, [[0, 1.8], [200, 1.05], [500, 0.95]]);
        const max = ramp(run.distance, [[0, 2.8], [200, 1.5], [500, 1.25]]);
        run.next = min + Math.random() * (max - min);
    }
    run.items.forEach(o => o.x -= speed * dt);
    run.items = run.items.filter(o => o.x + o.w > 0);

    // 大獅的身體範圍與障礙物輪廓逐欄比對：腳底比該欄高度低（超過寬容值）才算撞到
    if (run.items.some(hitsObstacle)) {
        run.over = true;
        BGM.stop();
        document.getElementById("run-score").textContent = `撞到了！獲得 ${creditsFor(run.distance)} 學分
${cheerFor("run", creditsFor(run.distance))}`;
        document.getElementById("run-menu").hidden = false;
        run.overAt = performance.now();
        bestScore = Math.max(bestScore, Math.floor(run.distance));
    }
}

// 背景先做成柔和的虛化版本（只做一次），跑的時候不會干擾視線
const softBg = new Map();
function softBackground(img) {
    if (!img.complete || !img.naturalWidth) return null;
    let c = softBg.get(img);
    if (c) return c;
    c = document.createElement("canvas");
    c.width = 1344; c.height = 756;
    const g = c.getContext("2d");
    if ("filter" in g) {
        g.filter = "blur(7px)";
        g.drawImage(img, -24, -24, 1344 + 48, 756 + 48);   // 多畫一圈，避免邊緣發白
        g.filter = "none";
    } else {                                             // 不支援 filter 的瀏覽器：縮小再放大
        const t = document.createElement("canvas");
        t.width = 192; t.height = 108;
        t.getContext("2d").drawImage(img, 0, 0, 192, 108);
        g.imageSmoothingQuality = "high";
        g.drawImage(t, 0, 0, 1344, 756);
    }
    g.fillStyle = "rgba(255, 255, 255, 0.22)";           // 再淡化一點，讓障礙物更突出
    g.fillRect(0, 0, 1344, 756);
    softBg.set(img, c);
    return c;
}

function drawRun() {
    const bg = run.order[run.stage];
    const soft = softBackground(bg);
    const offset = run.scroll % 2688;
    for (let i = 0; i < 4; i++) {
        const x = i * 1344 - offset;
        runCtx.save();
        // 每隔一張左右翻轉，接縫才會連起來
        if (i % 2) { runCtx.translate(x + 1344, 0); runCtx.scale(-1, 1); }
        else runCtx.translate(x, 0);
        if (soft) runCtx.drawImage(soft, 0, 0, 1344, 756);
        runCtx.restore();
    }
    // 大獅的腳底比 GROUND 低一點（圖片底部留白），障礙物也要踩在同一條線上，才不會飄在半空
    const FEET = GROUND + LION_W * 205 / 300 * 0.15;
    run.items.forEach(o => runCtx.drawImage(o.img, o.x, FEET - o.h * 0.985, o.w, o.h));
    drawLion(runCtx, LION_X, GROUND - run.y, LION_W, 2, run.time);

    runCtx.font = "bold 34px sans-serif";
    runCtx.lineWidth = 6;
    runCtx.strokeStyle = "#fff";
    runCtx.fillStyle = "#222";
    const write = (text, x, y, align) => {
        runCtx.textAlign = align;
        runCtx.strokeText(text, x, y);
        runCtx.fillText(text, x, y);
    };
    if (run.count > 0 && !run.waitRules) {
        runCtx.font = "bold 160px sans-serif";
        write(String(Math.ceil(run.count)), 672, 420, "center");
        runCtx.font = "bold 34px sans-serif";
    }
    // 階段與距離畫在遊戲畫面右上角，跟著畫面一起縮放
    runCtx.font = "bold 46px sans-serif";
    runCtx.lineWidth = 8;
    write(`第 ${run.stage + 1} 階段　${Math.floor(run.distance)} m　最佳 ${bestScore} m`, 1324, 62, "right");
    runCtx.font = "bold 34px sans-serif";
    runCtx.lineWidth = 6;
    write("按空白鍵、↑ 或點畫面跳躍", 672, 200, "center");
}

function updateRun(now) {
    const dt = run.last ? Math.min((now - run.last) / 1000, 0.05) : 0;
    run.last = now;
    if (run.waitRules) { /* 說明開著，先不開始 */ }
    else if (run.count > 0) run.count -= dt;
    else if (!run.over) stepRun(dt);
    drawRun();
    runFrame = requestAnimationFrame(updateRun);
}

// 在結算選單按「退出遊戲」：這棟建築的跑酷不能再進入
function exitRun() {
    lockGame(document.getElementById("hall-title").textContent, "run");
    leaveRun();
}

function leaveRun() {
    document.getElementById("run-rules").hidden = true;
    BGM.stop();
    cancelAnimationFrame(runFrame);
    openHall(document.getElementById("hall-title").textContent.split("｜")[1]);
}

runCanvas.addEventListener("pointerdown", jump);
document.addEventListener("keydown", event => {
    const running = !document.getElementById("run-screen").hidden;
    if (running && (event.code === "Space" || event.key === "ArrowUp")) {
        event.preventDefault();
        if (!event.repeat) jump();
    } else if (!document.getElementById("hall-screen").hidden && event.key.startsWith("Arrow")) {
        event.preventDefault();
        pressedKeys[event.key] = true;
    }
});
