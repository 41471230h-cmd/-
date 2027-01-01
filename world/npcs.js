// 校區 NPC：站在筆記上紅圈的位置；大獅靠近就會說話
// 每個校區同時出現的 NPC 數量上限（公館地圖較擁擠，一次只出現 2 位）
const NPC_LIMIT = { library: 5, main: 5, gongguan: 4 };
// 同一時間任兩位 NPC 之間的最小距離（地圖座標），避免擠在同一塊區域
const NPC_MIN_GAP = { library: 260, main: 300, gongguan: 280 };

// NPC 可以出現的位置（地圖座標，腳的位置）：筆記上的紅圈
const NPC_SPOTS = {
    library:  [[994, 93], [462, 274], [604, 352], [576, 457], [688, 477], [1238, 496], [382, 618], [1136, 612], [1234, 727]],
    main:     [[1391, 197], [589, 216], [128, 324], [259, 399], [1204, 501], [720, 779], [477, 872], [1508, 872]],
    gongguan: [[1164, 184], [725, 256], [44, 333], [1068, 499], [542, 548]]
};

// 高度比例：以成人立繪為 1（小孩約 0.55）
const NPC_DEFS = [
    { id: "a11", file: "assets/images/npc/a11.png", fileR: "assets/images/npc/a11_m.png", fileL: "assets/images/npc/a11_s.png", lines: ["晚餐要吃什麼好啊……", "這學期的課業也太難了吧，想翹課。", "昨晚熬夜趕報告，現在眼睛快張不開了。", "下次期中考前我一定要提早準備！大概吧。"] },
    { id: "a12", file: "assets/images/npc/a12.png", fileR: "assets/images/npc/a12_m.png", fileL: "assets/images/npc/a12_s.png", lines: ["好巧，我們又碰面了，真是謝謝你啦。", "你有甚麼想喝的嗎？我請你!", "這間教室在哪裡呢?", "這個月的零用錢好像又要見底了……"] },
    { id: "a21", file: "assets/images/npc/a21.png", fileR: "assets/images/npc/a21_m.png", fileL: "assets/images/npc/a21_s.png", lines: ["走啊！等下去球場打球！", "剛才那一球超帥的，你有看到嗎？", "跑得滿身大汗，好想喝冰水。", "體育課怎麼還不趕快來？"] },
    { id: "a22", file: "assets/images/npc/a22.png", fileR: "assets/images/npc/a22_m.png", fileL: "assets/images/npc/a22_s.png", lines: ["今天也要元氣滿滿地出門！", "慢跑完覺得整個人都神清氣爽的。", "週末要不要約大家一起去爬山？", "我的鞋帶好像又鬆了。"] },
    { id: "a31", file: "assets/images/npc/a31.png", fileR: "assets/images/npc/a31_m.png", fileL: "assets/images/npc/a31_s.png", lines: ["筆記都整理好了，借你看沒關係喔。", "老師剛才說這題會考，要趕快記下來。", "圖書館的冷氣好涼，很適合看書。", "遲到一分鐘就不太好了，走快點吧。"] },
    { id: "a32", file: "assets/images/npc/a32.png", fileR: "assets/images/npc/a32_m.png", fileL: "assets/images/npc/a32_s.png", lines: ["今天的風吹起來好舒服喔。", "不知道花壇裡的小花開了沒有？", "我最喜歡在放學後慢慢散步回家了。", "剛剛好像看到一隻很可愛的橘貓。"] },
    { id: "b11", file: "assets/images/npc/b11.png", fileR: "assets/images/npc/b11_m.png", fileL: "assets/images/npc/b11_s.png", lines: ["唉呦，這天氣一變，膝蓋就開始酸囉。", "以前的街道可沒有現在這麼熱鬧啊。", "走慢點，身體健康最重要。", "老花眼鏡好像又放在客廳忘了拿了。"] },
    { id: "b12", file: "assets/images/npc/b12.png", fileR: "assets/images/npc/b12_m.png", fileL: "assets/images/npc/b12_s.png", lines: ["早上泡的那壺茶，味道真不錯。", "報紙怎麼還沒送來呢？", "去公園下盤棋，看看今天誰輸誰贏。", "年輕人啊，要懂得吃苦也要懂得休息。"] },
    { id: "b21", file: "assets/images/npc/b21.png", fileR: "assets/images/npc/b21_m.png", fileL: "assets/images/npc/b21_s.png", lines: ["孫子最近吃得太少了，要多煮點好吃的。", "菜市場今天的高麗菜很漂亮喔。", "外面風大，記得多加件外套別著涼了。", "這個小包包我用了十幾年，還是很順手。"] },
    { id: "b22", file: "assets/images/npc/b22.png", fileR: "assets/images/npc/b22_m.png", fileL: "assets/images/npc/b22_s.png", lines: ["下午來烤個小餅乾配茶吧。", "你們年輕人工作辛苦，有空要常回家看看。", "太陽這麼好，棉被拿出去曬一定很香。", "這條圍巾是自己織的，很暖和吧？"] },
    { id: "b31", file: "assets/images/npc/b31.png", fileR: "assets/images/npc/b31_m.png", fileL: "assets/images/npc/b31_s.png", lines: ["我有超能力！咻——砰！", "地上的螞蟻在搬家耶！", "我等一下要變成大恐龍！吼——", "媽媽說不可以踩水窪……可是好想踩喔。"] },
    { id: "b32", file: "assets/images/npc/b32.png", fileR: "assets/images/npc/b32_m.png", fileL: "assets/images/npc/b32_s.png", lines: ["我的帽子比太陽還快！", "嘟嘟嘟——火車來了！快讓開！", "剛剛天上的雲長得好像棉花糖喔。", "你看！我撿到一根超酷的樹枝！"] },
    { id: "b41", file: "assets/images/npc/b41.png", fileR: "assets/images/npc/b41_m.png", fileL: "assets/images/npc/b41_s.png", lines: ["轉圈圈～轉圈圈～頭暈了啦！", "今天想要吃粉紅色的冰淇淋。", "蝴蝶蝴蝶飛飛飛～", "咦？我的髮圈怎麼少了一個？"] },
    { id: "b42", file: "assets/images/npc/b42.png", fileR: "assets/images/npc/b42_m.png", fileL: "assets/images/npc/b42_s.png", lines: ["熊熊陪我一起散步喔。", "這個給你好不好？……好啦，還是不要好了。", "哇！亮晶晶的石頭！", "嗯……我想睡覺了，抱抱。"] }
];
// 正面、朝右（斜側）、朝左（側面）三種姿勢
for (const d of NPC_DEFS) {
    d.img = new Image(); d.img.src = d.file;
    d.imgR = new Image(); d.imgR.src = d.fileR;
    d.imgL = new Image(); d.imgL.src = d.fileL;
}

const NPC_TALK_DIST = 75;
const NPC_FACE_DIST = 140;  // 大獅走進這個範圍，NPC 就轉過來面向大獅   // 大獅走到這個距離內，NPC 就會開口
let npcs = [];

function shuffled(a) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
}

// 每次進入校區重新抽：隨機位置 + 隨機人物（同時不重複、彼此保持距離）
function spawnNpcs(id) {
    const limit = NPC_LIMIT[id] || 0, gap = NPC_MIN_GAP[id] || 250;
    const spawn = CAMPUSES[id].spawn;
    let best = [];
    for (let t = 0; t < 40 && best.length < limit; t++) {
        const picked = [];
        for (const s of shuffled(NPC_SPOTS[id] || [])) {
            if (picked.length >= limit) break;
            if (Math.hypot(s[0] - spawn[0], s[1] - spawn[1]) < 120) continue;          // 不要一出生就貼著 NPC
            if (picked.some(p => Math.hypot(p[0] - s[0], p[1] - s[1]) < gap)) continue;   // 太擠就跳過
            picked.push(s);
        }
        if (picked.length > best.length) best = picked;
    }
    const defs = shuffled(NPC_DEFS);
    npcs = best.map(([x, y], i) => ({ x, y, def: defs[i], near: false, line: "", start: 0, last: -1 }));
}

// 依距離更新：靠近時抽一句（不連續重複），離開後收起
function updateNpcs(now) {
    for (const n of npcs) {
        const near = Math.hypot(hero.x - n.x, (hero.y - n.y) * 1.3) < NPC_TALK_DIST;
        if (near && !n.near) {
            let k; const L = n.def.lines;
            do { k = Math.floor(Math.random() * L.length); } while (L.length > 1 && k === n.last);
            n.last = k; n.line = L[k]; n.start = now;
        }
        n.near = near;
    }
}

function npcHeight(n) { return campus.size * 0.62 * (n.def.img.naturalHeight / 520); }

function drawNpc(n) {
    const front = n.def.img;
    if (!front.naturalWidth) return;
    const h = npcHeight(n), k = h / front.naturalHeight;   // 各姿勢用同一比例，腳對齊
    // 面向大獅：大獅在左邊就朝左、在右邊就朝右、正上下方就朝前
    let im = front;
    const dx = hero.x - n.x;
    if (n.near && Math.abs(dx) > 14) {   // 和對話框同一個範圍：轉身的同時跳出對話
        const side = dx < 0 ? n.def.imgL : n.def.imgR;
        if (side.naturalWidth) im = side;
    }
    const ih = im.naturalHeight * k, w = im.naturalWidth * k;
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath(); ctx.ellipse(n.x, n.y, w * 0.38, h * 0.08, 0, 0, 7); ctx.fill();
    ctx.drawImage(im, n.x - w / 2, n.y - ih, w, ih);
}

// 對話框（用螢幕座標畫，文字大小才不會被地圖縮放影響）
function drawNpcBubble(now, scale, camX, camY) {
    const n = npcs.filter(o => o.near).sort((a, b) => Math.hypot(hero.x - a.x, hero.y - a.y) - Math.hypot(hero.x - b.x, hero.y - b.y))[0];
    if (!n) return;
    const shown = [...n.line].slice(0, Math.max(1, Math.floor((now - n.start) / 45))).join("");
    const W = canvas.width, font = Math.max(14, Math.min(22, W / 55));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.font = `700 ${font}px "Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif`;
    ctx.textBaseline = "top"; ctx.textAlign = "left";
    const maxW = Math.min(W * 0.6, font * 18);
    // 依完整句子換行（打字過程中框不會跳動）
    const wrap = s => { const lines = []; let cur = ""; for (const ch of [...s]) { if (ctx.measureText(cur + ch).width > maxW && !"，。！？、…～」）)".includes(ch)) { lines.push(cur); cur = ch; } else cur += ch; } lines.push(cur); return lines; };
    const full = wrap(n.line), part = wrap(shown);
    const lh = font * 1.45, padX = font * 0.9, padY = font * 0.7;
    const bw = Math.max(...full.map(l => ctx.measureText(l).width)) + padX * 2, bh = full.length * lh + padY * 2;
    const sx = (n.x - camX) * scale, top = (n.y - npcHeight(n) - camY) * scale;
    let bx = Math.max(8, Math.min(W - bw - 8, sx - bw / 2)), by = Math.max(8, top - bh - font * 0.9);
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "#4a3a33"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.fill(); ctx.stroke();
    // 小尖角
    const tx = Math.max(bx + 16, Math.min(bx + bw - 16, sx));
    ctx.beginPath(); ctx.moveTo(tx - 9, by + bh - 1); ctx.lineTo(tx, by + bh + font * 0.7); ctx.lineTo(tx + 9, by + bh - 1); ctx.closePath();
    ctx.fillStyle = "#fff"; ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.fillRect(tx - 8, by + bh - 4, 16, 6);
    ctx.fillStyle = "#222";
    part.forEach((l, i) => ctx.fillText(l, bx + padX, by + padY + i * lh));
    ctx.restore();
}
