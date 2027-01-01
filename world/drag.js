// 按住畫面往想走的方向拖曳，大獅就會走
let dragStart = null;
document.addEventListener("pointerdown", event => {
    if (event.target.closest("#world-screen, #campus-canvas, #hall-canvas, #quiz-canvas, #question-canvas")) {
        event.preventDefault();
        dragStart = { x: event.clientX, y: event.clientY };
    }
});
document.addEventListener("pointermove", event => {
    if (!dragStart) return;
    const dx = event.clientX - dragStart.x, dy = event.clientY - dragStart.y;
    pressedKeys.ArrowLeft = dx < -20;
    pressedKeys.ArrowRight = dx > 20;
    pressedKeys.ArrowUp = dy < -20;
    pressedKeys.ArrowDown = dy > 20;
});
["pointerup", "pointercancel"].forEach(type => document.addEventListener(type, () => {
    if (dragStart) pressedKeys = {};
    dragStart = null;
}));
