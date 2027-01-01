// 跑酷背景音樂（Web Audio，無縫循環）
// 第 1、2 階段：Pixel Sprinter（Zane Little Music，CC0，放慢為 0.85 倍）
// 第 3 階段：Boss Fight（Juhani Junkala，CC0）
const BGM = {
    ctx: null, buf: {}, src: {}, gain: {}, master: null,
    muted: false, playing: false, stage: -1, startAt: 0, ready: null,
    LOOP12: 34.2857142857 / 0.85,   // 第一首循環長度（秒）
    BAR12: 4 * 60 / 119,            // 第一首一小節（放慢後約 119 BPM）
    VOL: 0.5
};

BGM.load = function () {
    if (this.ready) return this.ready;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return (this.ready = Promise.resolve(false));
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.VOL;
    this.master.connect(this.ctx.destination);
    const files = { a: "assets/audio/run-12.mp3", b: "assets/audio/run-3.mp3" };
    const toBuf = src => {
        if (src.startsWith("data:")) {            // 單檔版：直接把 base64 轉成資料，不用 fetch（避免被頁面安全設定擋掉）
            const bin = atob(src.slice(src.indexOf(",") + 1));
            const u8 = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
            return Promise.resolve(u8.buffer);
        }
        return fetch(src).then(r => r.arrayBuffer());
    };
    this.ready = Promise.all(Object.keys(files).map(k =>
        toBuf(files[k])
            .then(ab => new Promise((ok, no) => { const r = this.ctx.decodeAudioData(ab, ok, no); if (r && r.then) r.then(ok, no); }))
            .then(b => { this.buf[k] = b; })
    )).then(() => { this.LOOP12 = this.buf.a.duration; this.BAR12 = this.LOOP12 / 20; return true; })
      .catch(e => { console.warn("BGM decode failed", e); return false; });
    return this.ready;
};

BGM._make = function (k, when, offset) {
    const s = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    s.buffer = this.buf[k];
    s.loop = true;
    if (k === "a") { s.loopStart = 0; s.loopEnd = Math.min(this.LOOP12, s.buffer.duration); }
    s.connect(g); g.connect(this.master);
    s.start(when, offset || 0);
    this.src[k] = s; this.gain[k] = g;
    return g;
};

BGM._stopSrc = function (k, at) {
    const s = this.src[k]; if (!s) return;
    try { s.stop(at); } catch (e) { }
    this.src[k] = null; this.gain[k] = null;
};

// 開始（或重新開始）一局
BGM.start = async function () {
    this.playing = true;
    const ok = await this.load();
    if (!ok || !this.playing) return;
    if (this.ctx.state === "suspended") { try { await this.ctx.resume(); } catch (e) { } }
    const t = this.ctx.currentTime;
    ["a", "b"].forEach(k => this._stopSrc(k, t + 0.05));
    const g = this._make("a", t + 0.05, 0);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.4);
    this.startAt = t + 0.05;
    this.stage = 0;
};

// 階段改變：1→2 不換曲；2→3 在第一首的小節結尾疊接
BGM.setStage = function (stage) {
    if (!this.playing || !this.ctx || !this.src.a || stage === this.stage) return;
    const prev = this.stage; this.stage = stage;
    if (stage < 2 || prev >= 2) return;
    const now = this.ctx.currentTime;
    const pos = ((now - this.startAt) % this.LOOP12 + this.LOOP12) % this.LOOP12;
    // 等到下一個「兩小節」的交界再接，聽起來才像樂句換段
    const phrase = this.BAR12 * 2;
    let wait = phrase - (pos % phrase);
    if (wait < 0.25) wait += phrase;
    const t0 = now + wait, fade = this.BAR12 * 2;      // 疊接約 4 秒
    const ga = this.gain.a;
    ga.gain.cancelScheduledValues(now);
    ga.gain.setValueAtTime(1, t0);
    ga.gain.linearRampToValueAtTime(0, t0 + fade);
    this._stopSrc("a", t0 + fade + 0.1);
    const gb = this._make("b", t0, 0);
    gb.gain.setValueAtTime(0, t0);
    gb.gain.linearRampToValueAtTime(1, t0 + fade * 0.6);
};

// 結束（撞到或離開）：淡出
BGM.stop = function (fade = 0.8) {
    this.playing = false;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    ["a", "b"].forEach(k => {
        const g = this.gain[k]; if (!g) return;
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(g.gain.value, t);
        g.gain.linearRampToValueAtTime(0, t + fade);
        this._stopSrc(k, t + fade + 0.05);
    });
};

BGM.toggleMute = function () {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : this.VOL;
    const b = document.getElementById("bgm-toggle");
    if (b) b.textContent = this.muted ? "🔇" : "🔊";
};

// ---- 備用：若 Web Audio 不能用，改用一般 <audio> ----
BGM.files = { a: "assets/audio/run-12.mp3", b: "assets/audio/run-3.mp3" };
BGM.el = {};
BGM._elFade = function (el, to, sec, done) {
    clearInterval(el._t);
    const from = el.volume, t0 = performance.now();
    el._t = setInterval(() => {
        const p = Math.min(1, (performance.now() - t0) / (sec * 1000));
        el.volume = Math.max(0, Math.min(1, from + (to - from) * p));
        if (p >= 1) { clearInterval(el._t); if (done) done(); }
    }, 40);
};
BGM._elStart = function () {
    this.playing = true; this.stage = 0;
    ["a", "b"].forEach(k => { const e = this.el[k]; if (e) { clearInterval(e._t); e.pause(); } });
    const e = new Audio(this.files.a);
    e.loop = true; e.volume = 0; e.muted = this.muted;
    this.el.a = e; this.el.b = null;
    e.play().catch(err => console.warn("BGM play blocked", err));
    this._elFade(e, this.VOL, 0.4);
};
BGM._elStage = function (stage) {
    if (!this.playing || !this.el.a || stage === this.stage) return;
    const prev = this.stage; this.stage = stage;
    if (stage < 2 || prev >= 2) return;
    const a = this.el.a, len = a.duration || 40.3, bar = len / 20;
    let wait = bar * 2 - (a.currentTime % (bar * 2));
    if (wait < 0.25) wait += bar * 2;
    setTimeout(() => {
        if (!this.playing) return;
        const b = new Audio(this.files.b);
        b.loop = true; b.volume = 0; b.muted = this.muted; this.el.b = b;
        b.play().catch(() => { });
        this._elFade(b, this.VOL, bar * 1.2);
        this._elFade(a, 0, bar * 2, () => a.pause());
    }, wait * 1000);
};
BGM._elStop = function (fade) {
    this.playing = false;
    ["a", "b"].forEach(k => { const e = this.el[k]; if (e) this._elFade(e, 0, fade, () => e.pause()); });
};

// 包裝：Web Audio 失敗就走備用
(function () {
    const start = BGM.start, setStage = BGM.setStage, stop = BGM.stop, mute = BGM.toggleMute;
    BGM.start = async function () {
        this.playing = true;
        let ok = false;
        try { ok = await this.load(); if (ok && this.ctx.state !== "running") { await this.ctx.resume(); } ok = ok && this.ctx.state === "running"; } catch (e) { ok = false; }
        if (!this.playing) return;
        this.mode = ok ? "wa" : "el";
        if (ok) return start.call(this); else this._elStart();
    };
    BGM.setStage = function (st) { return this.mode === "el" ? this._elStage(st) : setStage.call(this, st); };
    BGM.stop = function (f = 0.8) { return this.mode === "el" ? this._elStop(f) : stop.call(this, f); };
    BGM.toggleMute = function () {
        mute.call(this);
        ["a", "b"].forEach(k => { if (this.el[k]) this.el[k].muted = this.muted; });
    };
})();

// 第一次點擊／按鍵就先把音訊準備好並解鎖，之後跑酷開始才不會被瀏覽器擋
["pointerdown", "keydown"].forEach(ev => document.addEventListener(ev, function once() {
    document.removeEventListener(ev, once);
    BGM.load().then(() => { if (BGM.ctx && BGM.ctx.state === "suspended") BGM.ctx.resume(); });
}, { capture: true }));
