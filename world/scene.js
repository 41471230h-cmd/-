// =========================
// 入口偵測與場景切換
// =========================

// 大地圖上的三個入口
const scenes = {
    main:     { entry: ".main-entry" },
    library:  { entry: ".library-entry" },
    gongguan: { entry: ".gongguan-entry" }
};

let currentScene = null;

// 大獅的腳踩進入口框，就進入場景
function checkEntry() {
    const map = document.getElementById("world-map-container").getBoundingClientRect();
    const footX = map.left + playerX;
    const footY = map.top + playerY + player.offsetHeight * 0.35;

    for (const id in scenes) {
        const box = document.querySelector(scenes[id].entry).getBoundingClientRect();

        if (footX >= box.left && footX <= box.right &&
            footY >= box.top && footY <= box.bottom) {
            enterScene(id);
            return;
        }
    }
}

function enterScene(id) {
    currentScene = id;
    cancelAnimationFrame(worldAnimationId);
    pressedKeys = {};

    document.getElementById("world-screen").hidden = true;
    openCampus(id);
}

function leaveScene() {
    cancelAnimationFrame(campusFrame);
    document.getElementById("campus-screen").hidden = true;
    document.getElementById("world-screen").hidden = false;

    initWorld();

    // 回到該入口前方的馬路上，避免一出來又立刻進去
    const container = document.getElementById("world-map-container");
    const box = document.querySelector(scenes[currentScene].entry);
    playerX = box.offsetLeft;
    // 站在入口正下方的道路上（入口框之外），避免一出來又立刻進去
    const footY = box.offsetTop + box.offsetHeight / 2 + container.clientHeight * 0.02;
    playerY = footY - player.offsetHeight * 0.35;
}

