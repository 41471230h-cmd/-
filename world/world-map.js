// 大地圖：U 型環繞 + 下方入口大道（本部 / 圖書館 / 公館，下方是分數展示區）
// 地圖由程式繪製；可走區域（道路）用同一份幾何資料產生，碰撞就不會和畫面脫節。
const WORLD_W = 1600, WORLD_H = 900;
const WZ = {
    main:     { name: "本部校區",   x: 96,   y: 198, w: 416, h: 306, img: "assets/images/campus-main.jpg" },
    library:  { name: "圖書館校區", x: 592,  y: 45,  w: 416, h: 288, img: "assets/images/campus-library.jpg" },
    gongguan: { name: "公館校區",   x: 1088, y: 198, w: 416, h: 306, img: "assets/images/campus-gongguan.jpg" }
};
const WSCORE = { x: 592, y: 716, w: 416, h: 170 };
const ROAD_W = 112;
// 道路中心線：三個入口 → 往下匯到大道 → 中央通往分數展示區
function roadPaths(c) {
    c.beginPath();
    c.moveTo(304, 480);  c.lineTo(304, 596);  c.quadraticCurveTo(304, 640, 348, 640);  c.lineTo(800, 640);
    c.moveTo(1296, 480); c.lineTo(1296, 596); c.quadraticCurveTo(1296, 640, 1252, 640); c.lineTo(800, 640);
    c.moveTo(800, 320);  c.lineTo(800, 730);
}

const worldMask = (() => {
    const m = document.createElement("canvas"); m.width = WORLD_W; m.height = WORLD_H;
    const c = m.getContext("2d", { willReadFrequently: true });
    c.strokeStyle = "#fff"; c.lineWidth = ROAD_W; c.lineJoin = "round"; c.lineCap = "butt";
    roadPaths(c); c.stroke();
    return { ctx: c, data: c.getImageData(0, 0, WORLD_W, WORLD_H).data };
})();

// 以地圖座標（0~1600 x 0~900）判斷能不能走
function worldWalkable(mx, my) {
    const x = Math.round(mx), y = Math.round(my);
    if (x < 0 || y < 0 || x >= WORLD_W || y >= WORLD_H) return false;
    return worldMask.data[(y * WORLD_W + x) * 4 + 3] > 128;
}

const worldImgs = {};
function drawWorldMap() {
    const cv = document.getElementById("world-map");
    if (!cv) return;
    const c = cv.getContext("2d");
    // 草地
    c.fillStyle = "#8fc26a"; c.fillRect(0, 0, WORLD_W, WORLD_H);
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 3 ? "#82b65e" : "#9ccd76"; c.fillRect(rnd() * WORLD_W, rnd() * WORLD_H, 10, 4); }
    // 樹（避開道路與區塊）
    const zones = Object.values(WZ).concat([WSCORE]);
    for (let i = 0; i < 260; i++) {
        const x = rnd() * WORLD_W, y = rnd() * WORLD_H;
        // 地圖邊緣不放樹，放大到整個螢幕時兩側才能自然接上草地背景
        if (x < 50 || x > WORLD_W - 50 || y < 40 || y > WORLD_H - 40) continue;
        if (zones.some(z => x > z.x - 40 && x < z.x + z.w + 40 && y > z.y - 40 && y < z.y + z.h + 40)) continue;
        let near = false;
        for (let dx = -70; dx <= 70 && !near; dx += 35) for (let dy = -70; dy <= 70; dy += 35) if (worldWalkable(x + dx, y + dy)) { near = true; break; }
        if (near) continue;
        c.fillStyle = "#6a4a2a"; c.fillRect(x - 4, y + 10, 8, 16);
        c.fillStyle = "#4f8a3c"; c.beginPath(); c.arc(x, y, 22, 0, 7); c.fill();
        c.fillStyle = "#63a24b"; c.beginPath(); c.arc(x - 6, y - 7, 13, 0, 7); c.fill();
    }
    // 道路：外框 → 路面 → 中線虛線
    c.lineJoin = "round"; c.lineCap = "butt";
    c.strokeStyle = "#8d93a6"; c.lineWidth = ROAD_W + 12; roadPaths(c); c.stroke();
    c.strokeStyle = "#d9dce6"; c.lineWidth = ROAD_W; roadPaths(c); c.stroke();
    c.strokeStyle = "#f4f5f9"; c.lineWidth = 6; c.setLineDash([26, 22]); roadPaths(c); c.stroke(); c.setLineDash([]);

    const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
    // 三個探索區：校區照片 + 名稱牌 + 入口
    for (const id in WZ) {
        const z = WZ[id];
        c.save(); rr(z.x, z.y, z.w, z.h, 22); c.clip();
        const im = worldImgs[id];
        if (im && im.complete && im.naturalWidth) {
            const s = Math.max(z.w / im.naturalWidth, z.h / im.naturalHeight);
            c.drawImage(im, z.x + (z.w - im.naturalWidth * s) / 2, z.y + (z.h - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
        } else { c.fillStyle = "#b9cfa0"; c.fillRect(z.x, z.y, z.w, z.h); }
        c.restore();
        c.lineWidth = 9; c.strokeStyle = "#4a3a33"; rr(z.x, z.y, z.w, z.h, 22); c.stroke();
        // 名稱牌
        c.font = "900 40px 'Noto Sans TC','Microsoft JhengHei',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
        const tw = c.measureText(z.name).width + 44;
        c.fillStyle = "#fff"; rr(z.x + z.w / 2 - tw / 2, z.y - 26, tw, 52, 26); c.fill();
        c.lineWidth = 5; c.strokeStyle = "#4a3a33"; c.stroke();
        c.fillStyle = "#222"; c.fillText(z.name, z.x + z.w / 2, z.y + 1);
    }
    // 分數展示區 S
    c.fillStyle = "#fbe38a"; rr(WSCORE.x, WSCORE.y, WSCORE.w, WSCORE.h, 22); c.fill();
    c.lineWidth = 9; c.strokeStyle = "#4a3a33"; c.stroke();
    c.fillStyle = "#f2b33d"; c.font = "54px sans-serif"; c.textAlign = "left"; c.fillText("🏆", WSCORE.x + 14, WSCORE.y + 40);
}

function loadWorldImages() {
    for (const id in WZ) {
        const im = new Image(); im.onload = drawWorldMap; im.src = WZ[id].img; worldImgs[id] = im;
    }
}
loadWorldImages();
drawWorldMap();
