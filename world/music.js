// 場景背景音樂
//  大世界探索（地圖、校園、走廊）：Yoiyami〈Core Theme – Deep Blue Ambient Piano〉CC0
//  三選一：Yoiyami〈First Light Particles〉CC0
//  進入三選一或跑酷時，探索音樂會暫停（記住播到哪裡）；出來之後接著播。
//  跑酷的音樂由 bgm.js 負責。
const Music = {
    muted: false,
    enabled: true,    // 從封面就開始播（瀏覽器要求先有一次點擊／按鍵才能出聲）
    vol: { explore: 0.45, quiz: 0.5 },
    el: {},
    scene: "none",
    // 路徑要寫成完整字串，單檔版才會把音檔包進去
    SRC: { explore: "assets/audio/explore.mp3", quiz: "assets/audio/quiz.mp3" }
};

Music._get = function (k) {
    if (!this.el[k]) {
        const a = new Audio(this.SRC[k]);
        a.loop = true; a.preload = "auto"; a.volume = 0; a.muted = this.muted;
        this.el[k] = a;
    }
    return this.el[k];
};

Music._fade = function (a, to, sec, done) {
    clearInterval(a._t);
    const from = a.volume, t0 = performance.now();
    a._t = setInterval(() => {
        const p = Math.min(1, (performance.now() - t0) / (sec * 1000));
        a.volume = Math.max(0, Math.min(1, from + (to - from) * p));
        if (p >= 1) { clearInterval(a._t); if (done) done(); }
    }, 40);
};

Music._play = function (k, restart) {
    const a = this._get(k);
    if (restart) { try { a.currentTime = 0; } catch (e) { } }
    a.muted = this.muted;
    const p = a.play();
    if (p && p.catch) p.catch(err => { Music._blocked = true; console.warn("Music play blocked", err); });
    this._fade(a, this.vol[k], 1.2);
};

Music._pause = function (k, sec) {
    const a = this.el[k];
    if (!a || a.paused) return;
    this._fade(a, 0, sec, () => a.pause());
};

// 切換場景：none / explore / quiz / run
Music.setScene = function (scene) {
    if (scene === this.scene) return;
    const prev = this.scene; this.scene = scene;
    if (scene === "explore") {
        this._pause("quiz", 0.6);
        if (typeof BGM !== "undefined" && prev === "run") BGM.stop(0.3);
        this._play("explore", false);      // 接著上次播到的地方
    } else if (scene === "quiz") {
        this._pause("explore", 0.6);       // 暫停，記住位置
        this._play("quiz", true);          // 每次進三選一從頭播
    } else if (scene === "run") {
        this._pause("explore", 0.6);
        this._pause("quiz", 0.3);
    } else {                               // none：回到標題等
        this._pause("explore", 0.3);
        this._pause("quiz", 0.3);
    }
    Music.updateButtons();
};

// 喇叭與「音樂資訊」按鈕只在大地圖出現
Music.updateButtons = function () {
    const w = document.getElementById("world-screen");
    const show = this.enabled && !!w && !w.hidden;
    ["bgm-toggle", "bgm-info-btn"].forEach(id => { const b = document.getElementById(id); if (b) b.hidden = !show; });
    if (!show) this.closeInfo();
};

Music.openInfo = function () { document.getElementById("bgm-info").hidden = false; };
Music.closeInfo = function () { const e = document.getElementById("bgm-info"); if (e) e.hidden = true; };

// 回到標題：下次從頭播
Music.reset = function () {
    this.enabled = true;
    this.setScene("none");
    if (this.refresh) this.refresh();
    const a = this.el.explore; if (a) setTimeout(() => { try { a.currentTime = 0; } catch (e) { } }, 400);
};

Music.toggleMute = function () {
    this.muted = !this.muted;
    Object.values(this.el).forEach(a => a.muted = this.muted);
    const b = document.getElementById("bgm-toggle");
    if (b) b.textContent = this.muted ? "🔇" : "🔊";
    // 跑酷音樂（bgm.js）也一起靜音
    if (typeof BGM !== "undefined" && BGM.muted !== this.muted) BGM.toggleMute();
};

// 依目前顯示的畫面決定該播哪一首（不用到處改程式）
(function () {
    const visible = id => { const e = document.getElementById(id); return !!e && !e.hidden; };
    const decide = () => {
        if (!Music.enabled) return "none";
        if (visible("run-screen")) return "run";
        if (visible("video-screen")) return "none";          // 開場影片有自己的聲音
        if (visible("welcome-screen") || visible("howto-screen")) return "explore";
        if (visible("quiz-screen") || visible("question-screen")) return "quiz";
        if (visible("dialogue-screen") || visible("world-screen") || visible("campus-screen") || visible("hall-screen") || visible("room-screen")) return "explore";
        return "none";
    };
    let timer = null;
    const check = () => { clearTimeout(timer); timer = setTimeout(() => { Music.setScene(decide()); Music.updateButtons(); }, 120); };
    Music.refresh = check;
    const ids = ["welcome-screen", "howto-screen", "video-screen", "dialogue-screen", "world-screen", "campus-screen", "hall-screen", "room-screen", "quiz-screen", "question-screen", "run-screen", "result-screen"];
    const start = () => {
        const mo = new MutationObserver(check);
        ids.forEach(id => { const e = document.getElementById(id); if (e) mo.observe(e, { attributes: true, attributeFilter: ["hidden"] }); });
        check();
        // 第一次點擊／按鍵之後，把被瀏覽器擋下的音樂補播
        ["pointerdown", "keydown", "touchstart"].forEach(ev => addEventListener(ev, () => {
            if (Music._blocked) { Music._blocked = false; Music.scene = "none"; check(); }
        }, true));
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
