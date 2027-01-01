// =========================
// 大世界地圖與玩家系統
// =========================

let player = null;

let playerX = 0;
let playerY = 0;

let playerDirection = "down";
let playerMoving = false;

let pressedKeys = {};

let lastFrameTime = 0;
let animationTime = 0;

let worldAnimationId = null;
let worldSizeW = 0, worldSizeH = 0;

let collisionSoundPlaying = false;


// =========================
// 大地圖碰撞邊界
// 座標使用百分比
// =========================

// 碰撞：只能走在道路上（見 world/world-map.js 的 worldWalkable）


// =========================
// 初始化大世界
// =========================

function initWorld() {

    console.log("大世界地圖初始化成功!");

    const container = document.getElementById("world-map-container");

    player = document.getElementById("world-player");

    if (!container || !player) return;

    // 出生在大道中央的路口
    playerX = container.clientWidth / 2;
    playerY = container.clientHeight * (640 / WORLD_H) - player.offsetHeight * 0.35;

    player.style.left = playerX + "px";
    player.style.top = playerY + "px";

    pressedKeys = {};

    collisionSoundPlaying = false;

    if (worldAnimationId !== null) {
        cancelAnimationFrame(worldAnimationId);
    }

    lastFrameTime = 0;
    animationTime = 0;
    worldSizeW = 0; worldSizeH = 0;

    worldAnimationId = requestAnimationFrame(updatePlayer);
}


// =========================
// 鍵盤控制
// =========================

document.addEventListener("keydown", function(event) {

    const worldScreen = document.getElementById("world-screen");

    if (!worldScreen || worldScreen.hidden) return;

    const keys = [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight"
    ];

    if (!keys.includes(event.key)) return;

    event.preventDefault();

    pressedKeys[event.key] = true;

});


document.addEventListener("keyup", function(event) {

    pressedKeys[event.key] = false;

});


// 避免切換視窗後角色持續移動
window.addEventListener("blur", function() {

    pressedKeys = {};

});


// =========================
// 碰撞判斷
// =========================

function checkCollision(oldX, oldY, newX, newY, width, height) {
    // 腳底位置換算成地圖座標（1600×900）
    const footY = newY + player.offsetHeight * 0.35;
    const sx = WORLD_W / width, sy = WORLD_H / height;
    return !worldWalkable(newX * sx, footY * sy);
}


// =========================
// 玩家移動與動畫
// =========================

function updatePlayer(timestamp) {

    if (!player) return;

    const container = document.getElementById("world-map-container");

    const width = container.clientWidth;
    const height = container.clientHeight;

    // 視窗大小改變（例如按全螢幕）時，依比例調整位置，大獅才不會跑到道路外
    if (worldSizeW && (worldSizeW !== width || worldSizeH !== height)) {
        playerX *= width / worldSizeW;
        playerY *= height / worldSizeH;
    }
    worldSizeW = width; worldSizeH = height;

    if (lastFrameTime === 0) {
        lastFrameTime = timestamp;
    }

    const deltaTime = Math.min((timestamp - lastFrameTime) / 1000, 0.05);

    lastFrameTime = timestamp;

    const speed = width * 0.17;

    let moveX = 0;
    let moveY = 0;

    if (pressedKeys["ArrowLeft"]) moveX -= 1;
    if (pressedKeys["ArrowRight"]) moveX += 1;
    if (pressedKeys["ArrowUp"]) moveY -= 1;
    if (pressedKeys["ArrowDown"]) moveY += 1;

    playerMoving = moveX !== 0 || moveY !== 0;

    if (playerMoving) {

        if (moveX < 0) {
            playerDirection = "left";
        } else if (moveX > 0) {
            playerDirection = "right";
        } else if (moveY < 0) {
            playerDirection = "up";
        } else if (moveY > 0) {
            playerDirection = "down";
        }

        const length = Math.hypot(moveX, moveY);

        moveX /= length;
        moveY /= length;

        const playerWidth = player.offsetWidth;
        const playerHeight = player.offsetHeight;

        let collided = false;

        // 先計算水平移動
        const nextX = playerX + moveX * speed * deltaTime;

        if (
            !checkCollision(
                playerX,
                playerY,
                nextX,
                playerY,
                width,
                height
            )
        ) {

            playerX = nextX;

        } else {

            collided = true;

        }

        // 再計算垂直移動
        const nextY = playerY + moveY * speed * deltaTime;

        if (
            !checkCollision(
                playerX,
                playerY,
                playerX,
                nextY,
                width,
                height
            )
        ) {

            playerY = nextY;

        } else {

            collided = true;

        }

        // （碰到障礙物不再播放音效）

        // 地圖外圍限制
        playerX = Math.max(
            playerWidth / 2,
            Math.min(width - playerWidth / 2, playerX)
        );

        playerY = Math.max(
            playerHeight / 2,
            Math.min(height - playerHeight / 2, playerY)
        );

    } else {

        collisionSoundPlaying = false;

    }

    player.style.left = playerX + "px";
    player.style.top = playerY + "px";


    // =========================
    // 精靈圖動畫
    // =========================

    const directionRows = {
        idle: 0,
        left: 1,
        right: 2,
        up: 3,
        down: 4
    };

    const row = playerMoving
        ? directionRows[playerDirection]
        : directionRows.idle;

    animationTime += deltaTime;

    const frameSpeed = playerMoving ? 0.13 : 0.2;

    // 站著不動時固定在第一格，不播放跑動／待機動畫
    const frame = playerMoving ? Math.floor(animationTime / frameSpeed) % 4 : 0;

    player.style.backgroundPosition =
        `${frame * 100 / 3}% ${row * 100 / 4}%`;

    worldAnimationId = requestAnimationFrame(updatePlayer);

    updateWorldTitle();
    checkEntry();

}