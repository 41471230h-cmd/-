// =========================
// 三選一：選書桌 → 答題 → 五題後結算
// =========================
const desksImage = loadImage("assets/images/desks.jpg");
const quizCanvas = document.getElementById("quiz-canvas");
const quizCtx = quizCanvas.getContext("2d");

// 各建築對應的學院（要改分配就改這裡）
const COLLEGE = {
    "本部校區｜文學院": "文學院",
    "本部校區｜文薈廳": "文學院",
    "本部校區｜行政大樓": "文學院",
    "本部校區｜體育館": "運動與休閒學院",
    "本部校區｜禮堂": "音樂學院",
    "圖書館校區｜進修推廣學院大樓": "教育學院",
    "圖書館校區｜教育學院大樓": "教育學院",
    "圖書館校區｜師大美術館": "藝術學院",
    "圖書館校區｜圖書館": "藝術學院",
    "圖書館校區｜博愛大樓": "管理學院",
    "圖書館校區｜綜合大樓": "管理學院",
    "圖書館校區｜科技與工程學院大樓": "科技與工程學院",
    "公館校區｜理學院": "理學院",
    "公館校區｜分部圖書館": "理學院",
    "公館校區｜行政大樓": "運動與休閒學院",
    "公館校區｜學二舍": "大雜燴"   // 大雜燴：八個學院的題目全部混在一起抽
};
QUESTIONS["大雜燴"] = Object.values(QUESTIONS).flat();
// 答對 0～5 題可得的學分
const QUIZ_CREDITS = [0, 5, 7, 10, 12, 12];

// [書桌中心 x, 最上緣 y]（圖片像素）
const desks = [[186, 58], [659, 58], [1132, 58], [659, 462], [1132, 462]];
const deskShape = [[-48,0],[48,0],[48,28],[127,28],[127,160],[116,160],[116,256],[55,256],[55,316],
    [-55,316],[-55,256],[-118,256],[-118,160],[-127,160],[-127,28],[-48,28]];

const rounds = {}; // 每棟建築進行中的回合
let round = null, building = "", deskIndex = 0;
let walker = {}, quizFrame = null;

const shuffle = list => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
};

// 抽 5 題；每題留正確答案＋隨機 2 個錯誤選項，打亂成 A、B、C
function newRound(college) {
    return {
        college, correct: 0, done: [false, false, false, false, false],
        items: shuffle(QUESTIONS[college]).slice(0, 5).map(([text, right, wrong]) =>
            ({ text, right, options: shuffle([right, ...shuffle(wrong).slice(0, 2)]) }))
    };
}

function startQuiz() {
    cancelAnimationFrame(hallFrame);
    building = document.getElementById("hall-title").textContent;
    const college = COLLEGE[building];
    if (!college) {
        document.getElementById("room-title").textContent = "這棟建築還沒有指定學院題目";
        showScreen("room-screen");
        return;
    }
    round = rounds[building] || (rounds[building] = newRound(college));
    document.getElementById("quiz-title").textContent = `${building}（${college}）`;
    document.getElementById("quiz-result").hidden = true;
    walker = { x: 200, y: 700, row: 0, time: 0, last: 0 };
    // 第一次進來（還沒答任何一題）先顯示規則
    if (!round.done.some(Boolean)) {
        showScreen("quiz-screen");
        drawDesks();
        document.getElementById("quiz-rules").hidden = false;
    } else resumeQuiz();
}

function startQuizNow() {
    document.getElementById("quiz-rules").hidden = true;
    resumeQuiz();
}

function resumeQuiz() {
    showScreen("quiz-screen");
    pressedKeys = {};
    walker.last = 0;
    cancelAnimationFrame(quizFrame);
    quizFrame = requestAnimationFrame(updateQuiz);
}

function deskPath(x, y) {
    quizCtx.beginPath();
    deskShape.forEach(([px, py], i) => i ? quizCtx.lineTo(x + px, y + py) : quizCtx.moveTo(x + px, y + py));
    quizCtx.closePath();
}

function drawDesks() {
    quizCtx.drawImage(desksImage, 0, 0, 1411, 823);
    desks.forEach(([x, y], i) => {
        if (!round.done[i]) return;
        deskPath(x, y);
        quizCtx.fillStyle = "rgba(0, 0, 0, 0.65)";
        quizCtx.fill();
    });
}

function updateQuiz(now) {
    const dt = walker.last ? Math.min((now - walker.last) / 1000, 0.05) : 0;
    walker.last = now;
    walker.time += dt;

    const dx = (pressedKeys.ArrowRight ? 1 : 0) - (pressedKeys.ArrowLeft ? 1 : 0);
    const dy = (pressedKeys.ArrowDown ? 1 : 0) - (pressedKeys.ArrowUp ? 1 : 0);
    walker.row = dx < 0 ? 1 : dx > 0 ? 2 : dy < 0 ? 3 : dy > 0 ? 4 : 0;
    const step = 330 * dt / (Math.hypot(dx, dy) || 1);
    walker.x = Math.max(70, Math.min(1341, walker.x + dx * step));
    walker.y = Math.max(120, Math.min(810, walker.y + dy * step));

    drawDesks();

    // 只放大最靠近、還沒答過的那張
    const distance = i => Math.hypot(walker.x - desks[i][0], walker.y - (desks[i][1] + 220));
    const open = [0, 1, 2, 3, 4].filter(i => !round.done[i]);
    const near = open.sort((a, b) => distance(a) - distance(b))[0];
    if (near !== undefined && distance(near) < 270) {
        const [x, y] = desks[near];
        quizCtx.save();
        quizCtx.translate(x, y + 170);
        quizCtx.scale(1.15, 1.15);
        quizCtx.translate(-x, -y - 170);
        deskPath(x, y);
        quizCtx.shadowColor = "#fff200";
        quizCtx.shadowBlur = 30;
        quizCtx.fillStyle = "#c8975c";
        quizCtx.fill();
        quizCtx.clip();
        quizCtx.drawImage(desksImage, 0, 0, 1411, 823);
        quizCtx.restore();
    }
    drawLion(quizCtx, walker.x, walker.y, 210, walker.row, walker.time);

    const hit = open.find(i => Math.abs(walker.x - desks[i][0]) <= 120 &&
        walker.y >= desks[i][1] + 60 && walker.y <= desks[i][1] + 316);
    if (hit !== undefined) {
        openQuestion(hit);
        return;
    }
    quizFrame = requestAnimationFrame(updateQuiz);
}

const choiceImage = loadImage("assets/images/choice.jpg");
const questionCanvas = document.getElementById("question-canvas");
const questionCtx = questionCanvas.getContext("2d");
const answerDesks = [448, 672, 896]; // A、B、C 課桌椅的中心 x
let student = {};

function openQuestion(index) {
    deskIndex = index;
    // 回來時站在書桌下方，避免又立刻進去
    walker.x = desks[index][0];
    walker.y = desks[index][1] + 345;
    const answered = round.done.filter(Boolean).length;
    document.getElementById("question-title").textContent = `${round.college}　第 ${answered + 1} / 5 題`;
    showScreen("question-screen");
    student = { x: 220, y: 720, row: 0, time: 0, last: 0 };
    pressedKeys = {};
    cancelAnimationFrame(quizFrame);
    quizFrame = requestAnimationFrame(updateQuestion);
}

// 中文逐字換行，英文單字不切開
function wrapText(text, width) {
    const lines = [""];
    for (const word of text.match(/[A-Za-z0-9'’.,!?%()\-]+|./g)) {
        const next = lines[lines.length - 1] + word;
        if (questionCtx.measureText(next).width > width && lines[lines.length - 1]) lines.push(word);
        else lines[lines.length - 1] = next;
    }
    return lines;
}

// 黑板範圍約 x 232～1078、y 207～447；字太多就自動縮小
function drawBoard(item) {
    let size = 28, blocks, height;
    do {
        questionCtx.font = `bold ${size}px sans-serif`;
        blocks = [item.text, ...item.options.map((o, i) => `(${"ABC"[i]}) ${o}`)].map(t => wrapText(t, 810));
        height = blocks.reduce((h, lines) => h + lines.length * size * 1.25 + 7, 0);
    } while (height > 232 && --size > 12);
    let y = 210 + (236 - height) / 2;
    questionCtx.textAlign = "left";
    questionCtx.textBaseline = "top";
    blocks.forEach((lines, i) => {
        questionCtx.fillStyle = i ? "#fff" : "#ffe680";
        for (const line of lines) {
            questionCtx.fillText(line, 250, y);
            y += size * 1.25;
        }
        y += 7;
    });
}

function updateQuestion(now) {
    const dt = student.last ? Math.min((now - student.last) / 1000, 0.05) : 0;
    student.last = now;
    student.time += dt;

    const dx = (pressedKeys.ArrowRight ? 1 : 0) - (pressedKeys.ArrowLeft ? 1 : 0);
    const dy = (pressedKeys.ArrowDown ? 1 : 0) - (pressedKeys.ArrowUp ? 1 : 0);
    student.row = dx < 0 ? 1 : dx > 0 ? 2 : dy < 0 ? 3 : dy > 0 ? 4 : 0;
    const step = 300 * dt / (Math.hypot(dx, dy) || 1);
    student.x = Math.max(70, Math.min(1274, student.x + dx * step));
    student.y = Math.max(625, Math.min(740, student.y + dy * step));

    const item = round.items[deskIndex];
    questionCtx.drawImage(choiceImage, 0, 0, 1344, 756);
    drawBoard(item);

    // 靠近的課桌椅放大
    answerDesks.forEach(x => {
        if (Math.abs(student.x - x) > 90 || student.y > 700) return;
        questionCtx.save();
        questionCtx.shadowColor = "#fff200";
        questionCtx.shadowBlur = 25;
        questionCtx.strokeStyle = "#fff200";
        questionCtx.lineWidth = 4;
        questionCtx.drawImage(choiceImage, x - 78, 474, 156, 152, x - 86, 465, 172, 167);
        questionCtx.strokeRect(x - 86, 465, 172, 167);
        questionCtx.restore();
    });
    drawLion(questionCtx, student.x, student.y, 170, student.row, student.time);

    // 碰到課桌椅就是作答
    const hit = student.y <= 635 ? answerDesks.findIndex(x => Math.abs(student.x - x) <= 75) : -1;
    if (hit >= 0) {
        answer(item.options[hit]);
        return;
    }
    quizFrame = requestAnimationFrame(updateQuestion);
}

function answer(option) {
    if (round.done[deskIndex]) return;
    round.done[deskIndex] = true;
    if (option === round.items[deskIndex].right) round.correct++;
    if (!round.done.every(Boolean)) {
        resumeQuiz();
        return;
    }
    const value = QUIZ_CREDITS[round.correct];
    setCredit(building, "quiz", value);
    lockGame(building, "quiz"); // 答完就不能再進入
    showScreen("quiz-screen");
    drawDesks();
    document.getElementById("quiz-score").textContent = `你答對了 ${round.correct} / 5 題`;
    document.getElementById("quiz-credit").textContent = `可獲得 ${value} 學分`;
    document.getElementById("quiz-cheer").textContent = cheerFor("quiz", value);
    document.getElementById("quiz-result").hidden = false;
    delete rounds[building];
}

function leaveQuiz() {
    document.getElementById("quiz-rules").hidden = true;
    cancelAnimationFrame(quizFrame);
    openHall(building.split("｜")[1]);
}

document.addEventListener("keydown", event => {
    if ((document.getElementById("quiz-screen").hidden && document.getElementById("question-screen").hidden) || !event.key.startsWith("Arrow")) return;
    event.preventDefault();
    pressedKeys[event.key] = true;
});
