// 校區放大地圖：鏡頭跟著大獅走
const canvas = document.getElementById("campus-canvas");
const ctx = canvas.getContext("2d");
const lionImage = new Image();
lionImage.src = "assets/images/lion-sprite.png";
const campusImages = {};
for (const id in CAMPUSES) {
    campusImages[id] = new Image();
    campusImages[id].src = CAMPUSES[id].image;
}

let campus = null, campusId = "", campusFrame = null;
let hero = { x: 0, y: 0, row: 0, time: 0, last: 0 };

const inRect = (x, y, r) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];

function inPoly(x, y, p) {
    let inside = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        if ((p[i][1] > y) !== (p[j][1] > y) &&
            x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside;
    }
    return inside;
}

// 地面是否可走（單一點）
function walkAt(x, y) {
    if (campus.walk) return campus.walk.some(r => inRect(x, y, r));
    // 公館：建築以外都能走；建築後緣留 25px，走進去會被屋頂遮住
    return inPoly(x, y, campus.bounds) &&
        !campus.blocks.some(r => inRect(x, y, [r[0], r[1] + 25, r[2], r[3]]));
}

// (x, y) 是大獅腳的位置。身體有寬度：左右各留半個身體，
// 不然大獅會有一半「卡進」建築牆面裡（穿模）。入口附近放寬，才走得進門。
function canWalk(x, y) {
    if (!walkAt(x, y)) return false;
    const hw = campus.size * 0.2;
    if (walkAt(x - hw, y) && walkAt(x + hw, y)) return true;
    return campus.doors.some(d => inRect(x, y, [d[1][0] - hw, d[1][1], d[1][2] + hw, d[1][3]]));
}

function openCampus(id) {
    campusId = id;
    campus = CAMPUSES[id];
    hero = { x: campus.spawn[0], y: campus.spawn[1], row: 0, time: 0, last: 0 };
    spawnNpcs(id);
    document.getElementById("campus-title").textContent = campus.name;
    document.getElementById("campus-screen").hidden = false;
    resumeCampus();
}

function resumeCampus() {
    pressedKeys = {};
    hero.last = 0;
    cancelAnimationFrame(campusFrame);
    campusFrame = requestAnimationFrame(updateCampus);
}

function updateCampus(now) {
    const dt = hero.last ? Math.min((now - hero.last) / 1000, 0.05) : 0;
    hero.last = now;
    hero.time += dt;

    let dx = (pressedKeys.ArrowRight ? 1 : 0) - (pressedKeys.ArrowLeft ? 1 : 0);
    let dy = (pressedKeys.ArrowDown ? 1 : 0) - (pressedKeys.ArrowUp ? 1 : 0);
    hero.row = dx < 0 ? 1 : dx > 0 ? 2 : dy < 0 ? 3 : dy > 0 ? 4 : 0;

    const step = 200 * dt / (Math.hypot(dx, dy) || 1);
    const before = { x: hero.x, y: hero.y };
    if (canWalk(hero.x + dx * step, hero.y)) hero.x += dx * step;
    if (canWalk(hero.x, hero.y + dy * step)) hero.y += dy * step;

    const door = campus.doors.find(d => inRect(hero.x, hero.y, d[1]));
    if (door) {
        // 離開房間後回到門外
        hero.x = before.x;
        hero.y = before.y;
        openHall(door[0]);
        return;
    }

    drawCampus();
    campusFrame = requestAnimationFrame(updateCampus);
}

function drawCampus() {
    const map = campusImages[campusId];
    const w = canvas.width = canvas.clientWidth;
    const h = canvas.height = canvas.clientHeight;
    if (!map.complete || !map.naturalWidth) return;

    const mw = map.naturalWidth, mh = map.naturalHeight;
    const scale = Math.max(w / mw, h / mh) * (w > h ? 1.8 : 1.15);
    const camX = Math.max(0, Math.min(mw - w / scale, hero.x - w / scale / 2));
    const camY = Math.max(0, Math.min(mh - h / scale, hero.y - h / scale / 2));

    ctx.setTransform(scale, 0, 0, scale, -camX * scale, -camY * scale);
    ctx.drawImage(map, 0, 0);

    // NPC：在大獅後方（y 比較小）的先畫，大獅會站在牠前面
    const now = performance.now();
    updateNpcs(now);
    for (const n of npcs) if (n.y <= hero.y) drawNpc(n);

    const lw = campus.size, lh = lw * 205 / 300;
    const sw = lionImage.naturalWidth / 4, sh = lionImage.naturalHeight / 5;
    // 站著不動（row 0）時固定第一格，不播放動畫
    const frame = hero.row ? Math.floor(hero.time / 0.13) % 4 : 0;
    if (sw) ctx.drawImage(lionImage, frame * sw, hero.row * sh, sw, sh,
        hero.x - lw / 2, hero.y - lh * 0.85, lw, lh);

    // 大獅在建築後面時，把建築重畫在牠上面
    const covers = (campus.covers || campus.shapes.concat(campus.blocks.filter(r => !r[4]).map(r => ({
        base: r[3], p: [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]
    }))));
    for (const c of covers) {
        if (hero.y >= c.base) continue;
        ctx.save();
        ctx.beginPath();
        c.p.forEach((pt, i) => i ? ctx.lineTo(...pt) : ctx.moveTo(...pt));
        ctx.clip();
        ctx.drawImage(map, 0, 0);
        ctx.restore();
    }

    // 在大獅前方的 NPC（畫在遮擋之後，不會被建築重畫蓋掉）
    for (const n of npcs) if (n.y > hero.y) drawNpc(n);

    // 建築入口發光：每 3 秒閃一次（亮 1.5 秒、暗 1.5 秒；暗的時候光源完全消失）
    if (performance.now() % 3000 < 1500) {
        for (const [, r] of campus.doors) {
            const x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2;
            const radius = Math.max(r[2] - r[0], r[3] - r[1], 24) * 0.45;
            const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
            glow.addColorStop(0, "rgba(255,255,255,1)");
            glow.addColorStop(0.4, "rgba(255,230,0,0.75)");
            glow.addColorStop(1, "rgba(255,230,0,0)");
            ctx.fillStyle = glow;
            ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
        }
    }
    drawNpcBubble(now, scale, camX, camY);
}

// 離開建築，回到校區
function leaveRoom() {
    cancelAnimationFrame(hallFrame);
    showScreen("campus-screen");
    resumeCampus();
}

document.addEventListener("keydown", event => {
    if (document.getElementById("campus-screen").hidden || !event.key.startsWith("Arrow")) return;
    event.preventDefault();
    pressedKeys[event.key] = true;
});
