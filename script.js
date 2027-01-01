function startIntro() {
        // 先顯示操作說明，按「出發」後才播影片
        document.getElementById("welcome-screen").hidden = true;
        document.getElementById("howto-screen").hidden = false;
        const go = document.getElementById("howto-go");
        if (go) go.focus();
}

function beginVideo() {
        document.getElementById("howto-screen").hidden = true;
        document.getElementById("welcome-screen").hidden = true;
        const videoScreen = document.getElementById("video-screen");
        const video = document.getElementById("intro-video");
        const sound = document.getElementById("click-sound");
        videoScreen.hidden = false;

        // 關鍵：必須在「按鈕點擊」當下立刻 play()。
        // 以前延遲 1 秒才播，Safari／手機／嵌入頁面會因為已不屬於使用者操作而拒絕播放。
        try { video.currentTime = 0; } catch (e) {}
        const p = video.play();
        if (p && p.catch) {
                p.catch(() => {
                        // 有聲播放被拒絕 → 改靜音播放，使用者可在控制列開聲音
                        video.muted = true;
                        video.play().catch(() => {});
                });
        }

        // 按鈕音效（與影片同時，不阻擋影片）
        try { sound.volume = 0.5; sound.currentTime = 0; sound.play().catch(() => {}); } catch (e) {}
}

const video = document.getElementById("intro-video");

video.addEventListener("ended", function() {
        document.getElementById("video-screen").hidden = true;

        // 看完影片 → 對話（小美與大獅）→ 圖書館校區
        startDialogue();
});
// 跳過影片：直接當作播完
function skipIntro() {
    const video = document.getElementById("intro-video");
    video.pause();
    video.dispatchEvent(new Event("ended"));
}
