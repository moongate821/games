/*
 * StoryBook Engine ― ui.js(見開きの絵本UI)
 *
 * 左ページ=挿絵(SVG。絵の中の物をさわって選ぶ)、右ページ=文章と選択肢。
 * ページはめくる。ポケット(持ち物)・結末の本棚・設定・しおり(戻る)つき。
 * game.art = { w, h, defs(), bg(name), prop(name) } を渡すと、絵を描ける。
 */
(function (root) {
  "use strict";
  const Core = root.BookCore;
  const T = (s) => (root.BookI18n ? root.BookI18n.T(s) : s);
  const LANG = root.BookI18n ? root.BookI18n.lang : "ja";

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : (typeof v === "string" && (k === "aria-label" || k === "title" || k === "placeholder") ? T(v) : v));
    }
    kids.flat().forEach((c) => { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(typeof c === "string" ? T(c) : c)); });
    return el;
  }
  // 手描きふうに、線を少しだけゆらす
  const WC0 = '<filter id="sb-wc" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="3" seed="4" result="w1"/><feDisplacementMap in="SourceGraphic" in2="w1" scale="7" result="d1"/><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="11" result="w2"/><feDisplacementMap in="SourceGraphic" in2="w2" scale="4" result="d2"/><feComponentTransfer in="d2" result="d2b"><feFuncA type="linear" slope=".55"/></feComponentTransfer><feMerge result="mm"><feMergeNode in="d2b"/><feMergeNode in="d1"/></feMerge><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="8" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.4 0 0 0 -0.52" result="m"/><feComposite in="mm" in2="m" operator="in"/></filter>';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function mount(game, rootEl) {
    const art = game.art;
    // 作品ごとに、絵全体のフィルター(id="sb-wc")を差しかえられる。なければクレヨン風。
    const WC = (art && art.filterDef) || WC0;
    const eng = Core.createEngine(game);
    const TTS = typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance !== "undefined";
    const K = (s) => game.id + ":" + s;
    const store = {
      get(k, d) { try { const v = localStorage.getItem(K(k)); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
      set(k, v) { try { localStorage.setItem(K(k), JSON.stringify(v)); } catch (e) { /* 保存できなくても遊べる */ } }
    };
    eng.endings = store.get("endings", {});
    const settings = Object.assign({ size: 1, labels: false, sparkle: true, sound: true, music: 0.7, sfx: 0.8, idleFx: true, cameo: true, autoRead: false, readChoices: true, night: false, gothic: false, wide: false, fastTurn: false, songs: true, hard: false }, game.defaults || {}, store.get("settings", {}));
    const settingDefaults = Object.assign({ size: 1, labels: false, sparkle: true, sound: true, music: 0.7, sfx: 0.8, idleFx: true, cameo: true, autoRead: false, readChoices: true, night: false, gothic: false, wide: false, fastTurn: false, songs: true, hard: false }, game.defaults || {});   // 「せっていを はじめに もどす」用
    const audio = (game.audio && root.BookAudio) ? root.BookAudio.create(game) : null;
    if (audio) { audio.on = !!settings.sound; audio.music = settings.music; audio.sfxVol = settings.sfx; audio.songs = settings.songs !== false; }
    const snd = (n) => { if (audio) audio.sfx(n); };
    // 上級(鐘がはやく鳴る): 時計の限界を 80→60 に。1手あたりの進む分も、それに合わせる
    function applyHard() { const c = game.clock; if (!c) return; if (!c.limit0) c.limit0 = c.limit; c.limit = settings.hard ? Math.round(c.limit0 * 0.75) : c.limit0; c.minPerTick = 120 / c.limit; }
    applyHard();
    // 解いた謎の記録(game.puzzles = [{ id, scene, name, en }])。何周しても、残る
    const solved = store.get("solved", {});
    function trackPuzzle() {
      const id = eng.state && eng.state.scene; const p = (game.puzzles || []).find((x) => x.scene === id);
      if (p && !solved[p.id]) { solved[p.id] = 1; store.set("solved", solved); setTimeout(() => toast(LANG === "en" ? "Riddle solved: " + (p.en || p.name) : "謎を解いた: " + p.name), 600); }
    }
    const saveSettings = () => store.set("settings", settings);

    const endingIds = Object.keys(game.scenes).filter((id) => game.scenes[id].ending);
    const endingNo = (id) => endingIds.indexOf(id) + 1;
    const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let pageIdx = 0;
    let busy = false;
    let lastArtKey = "";
    let ui = {};

    // ── 骨組み ─────────────────────────────
    rootEl.replaceChildren();
    rootEl.classList.add("sb-root");
    ui.cover = h("div", { class: "sb-cover", id: "sb-cover" });
    ui.book = h("div", { class: "sb-book", hidden: true },
      h("div", { class: "sb-spine", "aria-hidden": "true" }),
      ui.left = h("section", { class: "sb-page sb-left", "aria-label": "挿絵" },
        ui.stage = h("div", { class: "sb-stage", "aria-hidden": "true" }),
        ui.artwrap = h("div", { class: "sb-artwrap" },
          ui.fxBehind = h("div", { class: "sb-fxbox behind", "aria-hidden": "true" }),
          ui.artFrame = h("div", { class: "sb-art" }, ui.svgHost = h("div", { class: "sb-svghost" }), ui.ambLayer = h("div", { class: "sb-fxlayer", "aria-hidden": "true" }), ui.fxLayer = h("div", { class: "sb-fxlayer", "aria-hidden": "true" })),
          ui.frameOrn = h("div", { class: "sb-frameorn", "aria-hidden": "true" }),
          ui.fxFront = h("div", { class: "sb-fxbox front", "aria-hidden": "true" })),
        ui.caption = h("p", { class: "sb-caption" }),
        ui.pocket = h("div", { class: "sb-pocket", "aria-label": "ポケットの中身" }),
        ui.note = h("div", { class: "sb-note", role: "status", "aria-live": "polite" })),
      ui.right = h("section", { class: "sb-page sb-right", "aria-label": "本文" },
        h("header", { class: "sb-runner" }, ui.zone = h("span"), ui.folio = h("span")),
        ui.body = h("div", { class: "sb-body" }),
        h("footer", { class: "sb-turn" },
          ui.prev = h("button", { class: "sb-turnbtn", type: "button", onclick: () => prevPage() }, "◂ まえ"),
          ui.read = h("button", { class: "sb-turnbtn sb-read", type: "button", "aria-label": "このページを、こえで よみあげる", hidden: !TTS, onclick: () => toggleRead() }, "🔊 よむ"),
          ui.dots = h("span", { class: "sb-dots", "aria-hidden": "true" }),
          ui.next = h("button", { class: "sb-turnbtn sb-next", type: "button", onclick: () => nextPage() }, "めくる ▸"))),
      ui.curl = h("button", { class: "sb-curl", type: "button", "aria-label": "つぎのページへ", onclick: () => nextPage() }));
    ui.menuBtn = h("button", { class: "sb-menubtn", type: "button", "aria-label": "しおりメニュー", onclick: () => toggleMenu() }, "🔖");
    ui.soundBtn = audio ? h("button", { class: "sb-menubtn sb-soundbtn", type: "button", "aria-label": "音のオンオフ", onclick: () => { settings.sound = !settings.sound; saveSettings(); audio.unlock(); audio.setOn(settings.sound); ui.soundBtn.textContent = settings.sound ? "🔊" : "🔇"; } }, settings.sound ? "🔊" : "🔇") : null;
    ui.memoBtn = h("button", { class: "sb-menubtn sb-memobtn", type: "button", "aria-label": "メモ帳", hidden: true, onclick: () => openMemo() }, "📝");
    ui.menu = h("div", { class: "sb-menu", hidden: true });
    ui.modal = h("div", { class: "sb-modal", hidden: true });
    rootEl.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${WC}${art.defs ? art.defs() : ""}</defs></svg>`);
    rootEl.append(ui.cover, ui.book, ui.menuBtn, ui.memoBtn, ...(ui.soundBtn ? [ui.soundBtn] : []), ui.menu, ui.modal);
    applySettings();
    if (audio) {
      const unlock = () => { audio.unlock(); window.removeEventListener("pointerdown", unlock, true); window.removeEventListener("keydown", unlock, true); };
      window.addEventListener("pointerdown", unlock, true); window.addEventListener("keydown", unlock, true);
    }

    ["pointerdown", "keydown", "wheel", "touchstart"].forEach((t) => window.addEventListener(t, (ev) => {
      if (ev.target && ev.target.closest && ev.target.closest(".sb-char")) return;
      idleReset(false);
    }, true));

    function applySettings() {
      rootEl.style.setProperty("--fs", String(settings.size));
      rootEl.classList.toggle("labels-on", !!settings.labels);
      rootEl.classList.toggle("sparkle-on", !!settings.sparkle);
      rootEl.classList.toggle("night-on", !!settings.night);
      rootEl.classList.toggle("gothic-on", !!settings.gothic);
      rootEl.classList.toggle("wide-on", !!settings.wide);
      if (ui.book && !ui.book.hidden) relayout();
    }

    // ── 2026-12 改良(全作品共通) ─────────────────────────────
    const TT = (s) => (root.BookI18n ? root.BookI18n.T(s) : s);
    // 記録が残せるか(プライベートモードなど)を、はじめに確かめる
    const storageOk = (() => { try { const k = K("__t"); localStorage.setItem(k, "1"); localStorage.removeItem(k); return true; } catch (e) { return false; } })();
    const rawSave = () => { try { return localStorage.getItem(K("save")); } catch (e) { return null; } };
    function saveTitle() { try { const d = JSON.parse(rawSave() || "null"); const s = d && d.state && game.scenes[d.state.scene]; return s && !s.ending ? s.title : ""; } catch (e) { return ""; } }
    function savePage() { if (ui.book.hidden || !eng.state) return; store.set("page", { scene: eng.state.scene, page: pageIdx }); }
    // 結末の本棚の「NEW」(まだ本棚で見ていない結末)。前からの記録は、見たことにする
    const shelfSeen = store.get("shelfSeen", null) || Object.assign({}, eng.endings);
    store.set("shelfSeen", shelfSeen);
    const newShelf = () => endingIds.some((id) => eng.endings[id] && !shelfSeen[id]);
    // キーボードで操作しているか(フォーカスの移動や、選択肢の番号の表示に使う)
    let kbd = false;
    window.addEventListener("keydown", (ev) => { const k = String(ev.key || ""); if (k === "Tab" || k.startsWith("Arrow")) { kbd = true; rootEl.classList.add("kbd"); } }, true);
    window.addEventListener("pointerdown", () => { kbd = false; rootEl.classList.remove("kbd"); }, true);
    const focusFirst = (el) => { const b = el && el.querySelector("button:not([disabled]), [tabindex='0'], input, textarea"); if (b) b.focus({ preventScroll: true }); };
    // しおりボタン・音ボタンの状態を、読み上げソフトにも伝える
    ui.menuBtn.setAttribute("aria-haspopup", "true"); ui.menuBtn.setAttribute("aria-expanded", "false");
    function syncSoundBtn() { if (ui.soundBtn) { ui.soundBtn.textContent = settings.sound ? "🔊" : "🔇"; ui.soundBtn.setAttribute("aria-pressed", settings.sound ? "true" : "false"); } }
    if (ui.soundBtn) ui.soundBtn.addEventListener("click", syncSoundBtn);
    ui.modal.addEventListener("change", syncSoundBtn);
    syncSoundBtn();
    ui.prev.setAttribute("aria-label", TT("まえのページへ"));
    ui.next.setAttribute("aria-label", TT("つぎのページへ"));
    if (ui.read) ui.read.setAttribute("aria-pressed", "false");
    // 画面を消したり、ほかのアプリへ行ったら: 音とよみあげを止め、文字の虫を戻し、しおりをはさむ
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopRead(); if (audio && audio.pause) audio.pause();
        clearFloaters(true); idleTimers.forEach(clearTimeout); idleTimers = []; hideCameo(true);
        if (!ui.book.hidden) { persist(); savePage(); }
      } else {
        if (audio && audio.resume) audio.resume();
        if (!ui.book.hidden) idleReset(true);
      }
    });
    window.addEventListener("pagehide", () => { stopRead(); if (!ui.book.hidden) { persist(); savePage(); } });
    // メニューの外をさわったら、メニューを閉じる
    document.addEventListener("pointerdown", (ev) => { if (!ui.menu.hidden && !ui.menu.contains(ev.target) && !ui.menuBtn.contains(ev.target)) toggleMenu(false); });
    // ふせんは、さわると閉じる
    ui.note.addEventListener("click", () => { clearTimeout(noteTimer); ui.note.classList.remove("show"); });
    // スマホで、文がまだ下へ続くときは、下のはしをぼかして知らせる
    function updMore() { ui.body.classList.toggle("more", ui.body.scrollHeight - ui.body.scrollTop - ui.body.clientHeight > 6); }
    ui.body.addEventListener("scroll", updMore, { passive: true });
    // さいごのページで、さらにめくろうとしたら、選ぶところを知らせる
    const nudged = {};
    function nudgeChoices() {
      const els = [ui.body.querySelector(".sb-choices"), ...ui.svgHost.querySelectorAll(".sb-hs:not(.is-locked)")].filter(Boolean);
      els.forEach((e) => { e.classList.remove("nudge"); void e.getBoundingClientRect(); e.classList.add("nudge"); setTimeout(() => e.classList.remove("nudge"), 900); });
      const id = eng.state && eng.state.scene;
      if (id && !nudged[id]) { nudged[id] = 1; toast(eng.scene().ending ? "ここで おしまい。下の ボタンから、つぎを えらべます。" : "このページで、つぎに することを えらんでね。"); }
    }
    // 全画面(タブレットで、本だけを大きく)
    const fsEl = document.documentElement;
    const fsOk = !!(fsEl.requestFullscreen || fsEl.webkitRequestFullscreen);
    const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
    function toggleFullscreen() {
      try {
        const p = isFs() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen).call(fsEl);
        if (p && p.catch) p.catch(() => toast("全画面に できませんでした。"));
      } catch (e) { toast("全画面に できませんでした。"); }
    }
    // 読んでいるところが消える操作は、ひとこと確かめる
    function askYes(title, lead, yes, go, danger) {
      modal(title, [h("p", { class: "sb-shelf-lead" }, lead),
        h("div", { class: "sb-cover-buttons" },
          h("button", { class: "sb-btn" + (danger ? " danger" : " primary"), type: "button", onclick: () => { closeModal(); go(); } }, yes),
          h("button", { class: "sb-btn", type: "button", onclick: () => closeModal() }, "やめておく"))]);
    }
    function askNewGame() {
      if (!rawSave()) { newGame(); return; }
      askYes("はじめから 読みますか?", "いま読んでいる ところの しおりは、はじめに もどります。(あつめた結末は、そのまま のこります)", "はじめから読む", newGame);
    }
    function askRestart() { askYes("はじめから 読みなおしますか?", "いま読んでいる ところから、はじめに もどります。(あつめた結末は、そのまま のこります)", "はじめから読む", doRestart); }
    function askWipe(go) { askYes("記録を 消しますか?", "読み進めた記録と、集めた結末を、すべて消します。もとには もどせません。", "消す", go, true); }
    function resetSettings() {
      Object.keys(settings).forEach((k) => { delete settings[k]; });
      Object.assign(settings, settingDefaults);
      saveSettings(); applySettings();
      if (typeof applyHard === "function") applyHard();
      if (audio) { audio.setOn(settings.sound); audio.setMusic(settings.music); audio.setSfx(settings.sfx); if (audio.setSongs) audio.setSongs(settings.songs !== false); }
      syncSoundBtn(); openSettings(); toast("せっていを はじめに もどしました。");
    }
    // 画面の大きさや、字の設定が変わったら、ページ分けをやり直す(読んでいた位置は、なるべく そのまま)
    function relayout() {
      if (ui.book.hidden || busy) return;
      const oldLen = pgs.length, oldIdx = pageIdx, old = pgsKey;
      layout(true);
      if (old === pgsKey) return;
      if (oldLen > 1 && pgs.length !== oldLen) pageIdx = Math.min(pgs.length - 1, Math.round(oldIdx / (oldLen - 1) * Math.max(0, pgs.length - 1)));
      renderText(); renderArt(false);
    }

    // ── 表紙 ─────────────────────────────
    function showCover() {
      const hasSave = !!rawSave();
      stopRead();
      const got = Object.keys(eng.endings).length;
      ui.book.hidden = true; ui.cover.hidden = false; ui.menuBtn.hidden = true; ui.memoBtn.hidden = true;
      document.title = game.title;
      if (audio) audio.cover();
      ui.cover.replaceChildren(
        h("div", { class: "sb-cover-card" },
          h("p", { class: "sb-cover-eyebrow" }, game.eyebrow || ""),
          h("h1", { class: "sb-cover-title" }, game.title),
          h("p", { class: "sb-cover-sub" }, game.subtitle || ""),
          h("div", { class: "sb-cover-art", html: art.cover ? art.cover() : "" }),
          h("div", { class: "sb-cover-buttons" },
            h("button", { class: "sb-btn primary", type: "button", onclick: () => askNewGame() }, "はじめから読む"),
            hasSave ? h("button", { class: "sb-btn", type: "button", onclick: () => continueGame() }, "つづきから読む", saveTitle() ? h("span", { class: "sb-btn-sub" }, "― " + saveTitle()) : null) : null,
            h("button", { class: "sb-btn", type: "button", onclick: () => openShelf() }, `結末の本棚  ${got} / ${endingIds.length}`, newShelf() ? h("span", { class: "sb-new" }, "NEW") : null),
            h("button", { class: "sb-btn ghost", type: "button", onclick: () => openSettings() }, "せってい"),
            root.BookI18n ? h("button", { class: "sb-btn ghost", type: "button", onclick: () => root.BookI18n.setLang(LANG === "en" ? "ja" : "en") }, LANG === "en" ? "日本語" : "English") : null),
          h("p", { class: "sb-cover-foot" }, game.credit || ""),
          storageOk ? null : h("p", { class: "sb-cover-warn" }, "この ブラウザでは、しおりや 結末の記録が のこりません。")));
      if (kbd) setTimeout(() => focusFirst(ui.cover), 0);
    }
    function newGame() { eng.start(); persist(); openBook(); }
    function continueGame() {
      if (!eng.load(rawSave())) eng.start();
      else if (eng.scene() && eng.scene().ending && eng.canBack()) eng.back();   // 以前の版で結末のまま保存されていた記録は、ひとつ前の分かれ道へ戻す
      const sp = store.get("page", null);   // 前に読んでいたページ(同じ場面のときだけ、そこへ)
      openBook();
      if (sp && eng.state && sp.scene === eng.state.scene && sp.page > 0) { pageIdx = Math.min(sp.page, pgs.length - 1); renderText(); renderArt(false); }
    }
    function openBook() {
      ui.cover.hidden = true; ui.book.hidden = false; ui.menuBtn.hidden = false; ui.memoBtn.hidden = false;
      pageIdx = 0; lastArtKey = "";
      render(true);
    }
    function persist() {
      try {
        let s = eng.serialize();
        // 結末のページでは、ひとつ前の分かれ道を保存する(「つづきから読む」でいきなり結末が開かないように)
        const cs = eng.state && game.scenes[eng.state.scene];
        if (cs && cs.ending && eng.history.length) { const hh = eng.history.slice(); const st = hh.pop(); s = JSON.stringify({ state: st, history: hh.slice(-300) }); }
        localStorage.setItem(K("save"), s);
      } catch (e) { /* 無視 */ }
      store.set("endings", eng.endings);
    }

    // ── 描画 ─────────────────────────────
    function sceneArt() {
      const sc = eng.scene();
      return Object.assign({ bg: "river", deco: [] }, typeof sc.art === "string" ? { bg: sc.art } : sc.art);
    }
    function propG(spec, extra) {
      const [p, x, y, s, flip] = spec;
      const sc = s == null ? 1 : s;
      return `<g class="sb-prop ${extra || ""}" transform="translate(${x} ${y}) scale(${flip ? -sc : sc} ${sc})">${art.prop(p)}</g>`;
    }
    // ── 動くもの(別の小さな層。transform と opacity だけで動かす) ─────────────
    const NS = "http://www.w3.org/2000/svg";
    const boxCache = {};
    function propBox(name) {
      if (boxCache[name]) return boxCache[name];
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("width", "0"); svg.setAttribute("height", "0");
      svg.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden";
      svg.innerHTML = `<g>${art.prop(name)}</g>`;
      document.body.appendChild(svg);
      let bb = { x: -20, y: -40, width: 40, height: 40 };
      try { bb = bboxNoFill(svg.firstChild); } catch (e) { /* 無視 */ }
      document.body.removeChild(svg);
      const pad = 6;
      return (boxCache[name] = { x: bb.x - pad, y: bb.y - pad, w: Math.max(8, bb.width + pad * 2), h: Math.max(8, bb.height + pad * 2) });
    }
    // 子ども描き風の絵は、はみ出す塗り(.kf)を除いて大きさを測る
    function bboxNoFill(el) {
      const fills = el.querySelectorAll(".kf");
      fills.forEach((f) => { f.style.display = "none"; });
      let bb;
      try { bb = el.getBBox(); } finally { fills.forEach((f) => { f.style.display = ""; }); }
      return bb;
    }
    function fxSvg(name, b) {
      return `<svg viewBox="${b.x} ${b.y} ${b.w} ${b.h}" style="overflow:visible"><g filter="url(#sb-wc)">${art.prop(name)}</g></svg>`;
    }
    function animStyle(o) {
      let st = "";
      if (o.d) st += `animation-duration:${o.d}s;`;
      if (o.delay != null) st += `animation-delay:${-Math.abs(o.delay)}s;`;
      if (o.dx) st += `--dx:${o.dx};`;
      if (o.dy) st += `--dy:${o.dy};`;
      return st;
    }
    // 絵の座標(art.w × art.h)で置く
    function worldFx(name, o) {
      const b = propBox(name), s = o.s == null ? 1 : o.s;
      const el = h("div", { class: "sb-fx" + (o.a ? " fx-" + o.a : "") + (o.flap ? " flap" : "") });
      el.innerHTML = fxSvg(name, b);
      el.style.cssText = `left:${(o.x + b.x * s) / art.w * 100}%;top:${(o.y + b.y * s) / art.h * 100}%;width:${b.w * s / art.w * 100}%;height:${b.h * s / art.h * 100}%;` + animStyle(o);
      if (o.flip) el.firstChild.style.transform = "scaleX(-1)";
      if (o.hs) el.dataset.hs = o.hs;
      return el;
    }
    // css で置く(枠・ページのまわり)
    function cssFx(spec) {
      const mk = (name, cls, extra) => {
        const el = h("div", { class: "sb-fx" + cls + (spec.flap ? " flap" : "") });
        el.innerHTML = fxSvg(name, propBox(name));
        el.style.cssText = extra;
        return el;
      };
      if (spec.type === "peek") {
        const box = h("div", { class: "sb-peekbox", style: spec.css });
        const bh = parseFloat((/height:([\d.]+)px/.exec(spec.css) || [0, 60])[1]);
        const el = mk(spec.p, " fx-peek", `left:0;top:0;width:100%;--bh:${bh}px;` + animStyle(spec));
        box.append(el); return box;
      }
      if (spec.type === "orbit") {
        const box = h("div", { class: "sb-orbit", style: `${spec.css};--r:${spec.r}px;` + animStyle({ d: spec.d, delay: spec.delay }) });
        const el = mk(spec.p, "", `left:var(--r);top:0;width:${spec.w}px;`);
        box.append(el); return box;
      }
      return mk(spec.p, spec.a ? " fx-" + spec.a : "", spec.css + ";" + animStyle(spec));
    }
    function buildStage() {
      const st = art.stage; if (!st) return;
      if (st.frameImage) ui.frameOrn.style.borderImageSource = `url("${st.frameImage}")`;
      if (st.wallpaper) { ui.stage.style.backgroundImage = `url("${st.wallpaper}")`; rootEl.style.setProperty("--wall", `url("${st.wallpaper}")`); }
      (st.page || []).forEach((sp) => ui.stage.append(cssFx(sp)));
      (st.frame || []).forEach((sp) => (sp.type === "peek" || sp.z !== "front" ? ui.fxBehind : ui.fxFront).append(cssFx(sp)));
    }

    // ── 枠の演出: まちがえると模様が落ちて、正解のときは模様が光る ─────────────
    const rnd = (a, b) => a + Math.random() * (b - a);
    function edgePos() {
      const side = Math.floor(Math.random() * 4), t = rnd(4, 96);
      if (side === 0) return `left:${t}%;top:-8px`;
      if (side === 1) return `left:${t}%;top:calc(100% - 10px)`;
      if (side === 2) return `left:-10px;top:${t}%`;
      return `left:calc(100% - 10px);top:${t}%`;
    }
    function burst(props, n, a, d) {
      for (let i = 0; i < n; i++) {
        const dur = d * rnd(0.8, 1.3), p = props[i % props.length];
        const el = cssFx({ p, css: `${edgePos()};width:${Math.round(rnd(14, 24))}px;--rot:${Math.round(rnd(-320, 320))}deg`, a, d: dur, dx: `${Math.round(rnd(-160, 160))}%`, dy: `${Math.round(rnd(1500, 3600))}%` });
        ui.fxFront.append(el);
        setTimeout(() => el.remove(), (dur + 0.6) * 1000);
      }
    }
    function frameFx(kind) {
      const orn = ui.frameOrn;
      const again = (c, ms) => { orn.classList.remove(c); void orn.offsetWidth; orn.classList.add(c); setTimeout(() => orn.classList.remove(c), ms); };
      if (kind === "glow") { again("glow", 2200); burst(["sparklestar"], 9, "pop", 1.5); snd("glow"); }
      else if (kind === "fall") { burst(["petal", "leaf", "flower2", "heart"], 16, "drop", 1.9); setTimeout(() => orn.classList.add("withered"), 500); snd("wilt"); }
      else if (kind === "wrong") { again("shake", 700); burst(["petal", "leaf"], 4, "drop", 1.3); }
      else if (kind === "spin") { again("spin", 2600); }
    }
    const isProgress = (o) => Core.arr(o.gives).length > 0 || Core.arr(o.sets).length > 0;

    // ── 特別なキャラクター: ときどき顔を出して、ヒントや世間話を吹き出しで言う ─────────────
    const cam = game.cameos || null;
    let arrivals = 0, lastCam = -99, camTimer = 0, camLeave = 0, camWrap = null;
    const camSeen = {};
    function hideCameo(instant) {
      clearTimeout(camTimer); clearTimeout(camLeave);
      if (!camWrap) return;
      const w = camWrap; camWrap = null;
      if (instant) { w.remove(); return; }
      w.classList.add("out"); setTimeout(() => w.remove(), 450);
    }
    function showCameo(c, line) {
      hideCameo(true);
      const w = h("div", { class: "sb-cameo " + (c.kind || "chat"), role: "note" });
      const names = c.group || [c.p];
      const chars = h("div", { class: "sb-camchars" });
      names.forEach((n, i) => {
        const el = h("div", { class: "sb-fx sb-camchar" });
        el.innerHTML = fxSvg(n, propBox(n));
        el.style.width = (c.w || (names.length > 1 ? 46 : 62)) + "px";
        el.style.animationDelay = (-i * 0.4) + "s";
        chars.append(el);
      });
      const b = h("div", { class: "sb-bubble" }, c.name ? h("b", null, c.name + "：") : null, h("span", null, line));
      w.append(b, chars);
      w.addEventListener("click", () => hideCameo());
      ui.left.append(w);
      camWrap = w; lastCam = arrivals; camSeen[c.id] = (camSeen[c.id] || 0) + 1;
      snd("pop");
      camLeave = setTimeout(() => hideCameo(), 4300 + line.length * 130);
    }
    function chooseCameo(sc) {
      if (!cam) return null;
      const ending = !!sc.ending, gap = cam.gap == null ? 3 : cam.gap;
      for (const c of cam.list) {
        if (c.kinds) { if (!ending || !c.kinds.includes(sc.ending.kind)) continue; } else if (ending) continue;
        if (c.scenes && !c.scenes.includes(sc.id)) continue;
        if (c.zone && sc.zone !== c.zone) continue;
        if (c.once && camSeen[c.id]) continue;
        if (!eng.test(c.when)) continue;
        if (!c.always && arrivals - lastCam < gap) continue;
        if (c.always || Math.random() < (c.chance == null ? 0.2 : c.chance)) return c;
      }
      return null;
    }
    function scheduleCameo(sc) {
      hideCameo(true); clearTimeout(camTimer);
      camTimer = setTimeout(() => {
        if (settings.cameo === false || eng.scene() !== sc || !ui.modal.hidden || ui.book.hidden) return;
        const c = chooseCameo(sc);
        if (c) showCameo(c, c.lines[Math.floor(Math.random() * c.lines.length)]);
      }, sc.ending ? 2400 : 1800);
    }
    function afterRender(sc) {
      arrivals++;
      idleReset(true);
      ui.frameOrn.classList.remove("withered");
      if (sc.ending) {
        const k = sc.ending.kind;
        setTimeout(() => frameFx(k === "bad" || k === "stuck" ? "fall" : k === "loop" ? "spin" : "glow"), 900);
      }
      scheduleCameo(sc);
    }


    // ── しばらく考えていると、文字が浮いて光り、虫に変わる。さわると、もとの位置にもどる ─────────────
    const CHARRE = /[一-龥ぁ-んァ-ヶー々]/;
    const idleCfg = Object.assign({ t1: 25, t2: 45, t3: 70 }, game.idle || {});
    const BUGS = ["ladybug", "bee", "butterfly", "snail", "firefly"];
    let idleTimers = [], floaters = [];
    function restoreChar(f, instant) {
      if (f.done) return;
      f.done = true;
      const finish = () => {
        f.el.remove();
        if (f.gone && f.gone.parentNode) { const par = f.gone.parentNode; f.gone.replaceWith(document.createTextNode(f.gone.textContent)); par.normalize(); }
      };
      if (instant) { finish(); return; }
      f.el.style.animation = "none";
      if (f.bug) { f.inner.innerHTML = ""; f.inner.textContent = f.ch; f.inner.style.width = ""; f.el.classList.remove("bug"); }
      const cur = f.inner.getBoundingClientRect(), home = f.el.getBoundingClientRect();
      const dx = cur.left - home.left, dy = cur.top - home.top;
      f.inner.style.animation = "none";
      f.inner.style.transform = `translate(${dx}px,${dy}px)`;
      void f.inner.offsetWidth;
      f.inner.style.transition = "transform .5s cubic-bezier(.3,1.4,.5,1)";
      f.inner.style.transform = "translate(0,0) rotate(0)";
      f.el.classList.add("home");
      snd("pop");
      setTimeout(finish, 580);
    }
    function clearFloaters(instant) { const fs = floaters; floaters = []; fs.forEach((f) => restoreChar(f, instant)); }
    function floatVars(f, wide) {
      const pr = ui.right.getBoundingClientRect(), hr = f.home;
      const minX = -(hr.left - pr.left) + 10, maxX = pr.right - hr.right - 10;
      const rx = (a) => Math.max(minX, Math.min(maxX, a));
      const w = wide ? 130 : 36, up = wide ? 90 : 60, dn = wide ? 70 : 14;
      const st = f.el.style;
      st.setProperty("--x1", rx(rnd(-w, w)) + "px"); st.setProperty("--y1", rnd(-up, dn) + "px"); st.setProperty("--r1", rnd(-25, 25) + "deg");
      st.setProperty("--x2", rx(rnd(-w, w)) + "px"); st.setProperty("--y2", rnd(-up, dn) + "px"); st.setProperty("--r2", rnd(-25, 25) + "deg");
      st.setProperty("--t", (wide ? rnd(5, 9) : rnd(3, 6)) + "s");
    }
    function bugify(f) {
      if (f.bug || f.done) return;
      f.bug = true;
      const name = BUGS[Math.floor(Math.random() * BUGS.length)];
      f.inner.innerHTML = fxSvg(name, propBox(name));
      f.inner.style.width = Math.round(f.home.height * 1.15) + "px";
      f.el.classList.add("bug");
      floatVars(f, true);
      snd("pop");
    }
    function liftChars(n) {
      if (ui.book.hidden || !ui.modal.hidden || busy) return [];
      const rr = ui.right.getBoundingClientRect(), br = ui.body.getBoundingClientRect();
      const cands = [];
      ui.body.querySelectorAll(".sb-text p").forEach((p) => {
        const tw = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = tw.nextNode())) { const t = node.nodeValue; for (let i = 0; i < t.length; i++) if (CHARRE.test(t[i])) cands.push({ node, i }); }
      });
      for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]]; }
      const chosen = [];
      for (const c of cands) {
        if (chosen.length >= n) break;
        const r = document.createRange(); r.setStart(c.node, c.i); r.setEnd(c.node, c.i + 1);
        const rc = r.getBoundingClientRect();
        if (!rc.width || rc.top < br.top + 4 || rc.bottom > br.bottom - 4) continue;
        chosen.push({ c, rc });
      }
      const byNode = new Map();
      chosen.forEach((x) => { if (!byNode.has(x.c.node)) byNode.set(x.c.node, []); byNode.get(x.c.node).push(x); });
      const made = [];
      byNode.forEach((arr0, node) => {
        arr0.sort((a, b) => b.c.i - a.c.i).forEach(({ c, rc }) => {
          const ch = node.nodeValue[c.i], par = node.parentElement, cs = getComputedStyle(par);
          const r = document.createRange(); r.setStart(node, c.i); r.setEnd(node, c.i + 1);
          const gone = document.createElement("span"); gone.className = "sb-gone";
          try { r.surroundContents(gone); } catch (e) { return; }
          const inner = h("span", { class: "in" }, ch);
          const el = h("div", { class: "sb-char", "aria-hidden": "true", style: `left:${rc.left - rr.left}px;top:${rc.top - rr.top}px;width:${rc.width}px;height:${rc.height}px;font-size:${cs.fontSize};` }, inner);
          const f = { el, inner, gone, ch, home: rc, bug: false, done: false };
          floatVars(f, false);
          el.addEventListener("pointerenter", () => restoreChar(f));
          el.addEventListener("pointerdown", (ev) => { ev.preventDefault(); restoreChar(f); });
          ui.right.append(el);
          floaters.push(f); made.push(f);
        });
      });
      if (made.length) snd("glow");
      return made;
    }
    function idleStage(stage) {
      if (settings.idleFx === false || ui.book.hidden || !ui.modal.hidden || busy || reduceMotion()) return;
      if (stage === 1) liftChars(10);
      else if (stage === 2) { liftChars(10); floaters.filter((f) => !f.bug).slice(0, 6).forEach(bugify); }
      else { liftChars(12); floaters.filter((f) => !f.bug).slice(0, 8).forEach(bugify); }
    }
    function idleReset(instant) {
      idleTimers.forEach(clearTimeout); idleTimers = [];
      clearFloaters(!!instant);
      if (ui.book.hidden) return;
      idleTimers.push(setTimeout(() => idleStage(1), idleCfg.t1 * 1000), setTimeout(() => idleStage(2), idleCfg.t2 * 1000), setTimeout(() => idleStage(3), idleCfg.t3 * 1000));
    }
    let ambKey = "";
    function buildAmbient(bg) {
      if (bg === ambKey) return;
      ambKey = bg; ui.ambLayer.replaceChildren();
      if (art.ambient) art.ambient(bg).forEach((o) => ui.ambLayer.append(worldFx(o.p, o)));
    }

    function renderArt(force) {
      const a = sceneArt();
      const entries = eng.options().filter((e) => e.opt.at);
      const key = eng.state.scene + "|" + entries.map((e) => e.id).join(",") + "|" + eng.state.items.join(",") + "|" + (readyHotspots() ? 1 : 0);
      if (!force && key === lastArtKey) return;
      lastArtKey = key;
      const mot = art.motion || {};
      const deco = (a.deco || []).filter((d) => !mot[d[0]]).map((d) => propG(d)).join("");
      const hs = entries.map((e) => {
        const at = e.opt.at;
        const sc = at[3] == null ? 1 : at[3];
        return `<g class="sb-hs${e.enabled ? "" : " is-locked"}${mot[at[0]] ? " has-actor" : ""}" data-id="${esc(e.id)}" tabindex="0" role="button"${e.enabled ? "" : ' aria-disabled="true"'} aria-label="${esc(e.opt.label)}">` +
          `<g class="sb-hsbody" filter="url(#sb-wc)">${propG(at)}</g>` +
          `<rect class="sb-hit" fill="transparent"/>` +
          `<g class="sb-tag"><rect rx="7"/><text>${esc(e.opt.label)}</text></g></g>`;
      }).join("");
      ui.svgHost.innerHTML = `<svg viewBox="0 0 ${art.w} ${art.h}" class="sb-svg" role="img" aria-label="${esc(eng.scene().title)}の挿絵" preserveAspectRatio="xMidYMid meet">` +
        `<defs>${WC}${art.defs ? art.defs() : ""}</defs><g class="sb-world" filter="url(#sb-wc)">${art.bg(a.bg, eng.state)}${deco}</g><g class="sb-hotspots">${hs}</g></svg>`;
      const svg = ui.svgHost.querySelector("svg");
      ui.fxLayer.replaceChildren();
      buildAmbient(a.bg);
      (a.deco || []).filter((d) => mot[d[0]]).forEach((d, i) => ui.fxLayer.append(worldFx(d[0], { x: d[1], y: d[2], s: d[3], flip: d[4], a: mot[d[0]], d: 3 + (i % 3) * 0.7, delay: i * 0.9 })));
      svg.querySelectorAll(".sb-hs").forEach((g, i) => {
        const bb = bboxNoFill(g.querySelector(".sb-hsbody"));
        const hit = g.querySelector(".sb-hit");
        hit.setAttribute("x", bb.x - 6); hit.setAttribute("y", bb.y - 6);
        hit.setAttribute("width", bb.width + 12); hit.setAttribute("height", bb.height + 12);
        const hsEntry = entries.find((e) => e.id === g.dataset.id);
        const at = hsEntry && hsEntry.opt.at;
        if (settings.sparkle) ui.fxLayer.append(worldFx("sparklestar", { x: bb.x + bb.width - 2, y: bb.y + 18, s: 0.7, a: "twinkle", d: 2.4 + (i % 3) * 0.5, delay: i * 0.45 }));
        if (at && mot[at[0]]) ui.fxLayer.append(worldFx(at[0], { x: at[1], y: at[2], s: at[3] == null ? 1 : at[3], flip: at[4], a: mot[at[0]], d: 3 + (i % 3) * 0.6, delay: i * 0.7, hs: g.dataset.id }));
        const tag = g.querySelector(".sb-tag"), t = tag.querySelector("text"), r = tag.querySelector("rect");
        const w = Math.max(40, t.getComputedTextLength() + 18);
        const tx = Math.min(Math.max(bb.x + bb.width / 2, w / 2 + 6), art.w - w / 2 - 6);
        const below = bb.y + bb.height + 36 < art.h;
        const ty = below ? bb.y + bb.height + 8 : bb.y - 30;
        r.setAttribute("x", tx - w / 2); r.setAttribute("y", ty); r.setAttribute("width", w); r.setAttribute("height", 24);
        t.setAttribute("x", tx); t.setAttribute("y", ty + 16);
      });
      svg.addEventListener("click", (ev) => {
        const g = ev.target.closest(".sb-hs"); if (g) pick(g.dataset.id);
      });
      const hot = (ev, on) => {
        const g = ev.target.closest && ev.target.closest(".sb-hs"); if (!g) return;
        ui.fxLayer.querySelectorAll(`.sb-fx[data-hs="${CSS.escape(g.dataset.id)}"]`).forEach((n) => n.classList.toggle("hot", on));
      };
      svg.addEventListener("mouseover", (ev) => hot(ev, true));
      svg.addEventListener("mouseout", (ev) => hot(ev, false));
      svg.addEventListener("keydown", (ev) => {
        if (ev.key !== "Enter" && ev.key !== " ") return;
        const g = ev.target.closest(".sb-hs"); if (g) { ev.preventDefault(); pick(g.dataset.id); }
      });
    }
    function readyHotspots() { return pageIdx >= pgs.length - 1; }

    function renderPocket() {
      ui.pocket.replaceChildren(h("span", { class: "sb-pocket-label" }, "ポケット"));
      eng.state.items.forEach((id) => {
        const it = game.items[id]; if (!it) return;
        const slot = h("span", { class: "sb-slot", tabindex: "0", title: it.name, "aria-label": it.name + (it.desc ? "。" + it.desc : "") });
        slot.innerHTML = `<svg viewBox="-50 -60 100 70"><g transform="translate(0 0)">${art.prop(it.prop)}</g></svg><span class="sb-slot-name">${esc(it.name)}</span>`;
        const tell = () => { toast(it.name + (it.desc ? " ― " + it.desc : "")); snd("pick"); };
        slot.setAttribute("role", "button");
        slot.addEventListener("click", tell);
        slot.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); tell(); } });
        ui.pocket.append(slot);
        const svg = slot.querySelector("svg"), g = svg.firstChild, bb = g.getBBox();
        const m = 6, side = Math.max(bb.width, bb.height) + m * 2;
        svg.setAttribute("viewBox", `${bb.x + bb.width / 2 - side / 2} ${bb.y + bb.height / 2 - side / 2} ${side} ${side}`);
      });
      ui.pocket.hidden = false;
    }

    // ── 文章を、実際のページの大きさに合わせて自動でページ分けする ─────────────
    let pgs = [{ first: true, items: [] }];
    let pgsKey = "";
    const sentences = (t) => {
      const raw = t.match(/[^。！？]*[。！？]+[」』）)]?|[^。！？]+$/g) || [t];
      const out = [];
      let buf = "";
      raw.forEach((x) => {
        buf += x;
        const open = (buf.match(/\*\*/g) || []).length % 2 || (buf.match(/==/g) || []).length % 2;
        if (!open) { out.push(buf); buf = ""; }
      });
      if (buf) out.push(buf);
      return out;
    };

    function headNodes(sc, first) {
      const z = (game.zones && game.zones[sc.zone]) || {};
      const kids = [];
      if (first) {
        if (sc.ending) {
          const kd = game.endingKinds[sc.ending.kind] || { name: "結末", color: "#8a6a3a" };
          if (kd.banner) kids.push(h("p", { class: "sb-congrats", "aria-label": kd.banner }, kd.banner));
          kids.push(h("p", { class: "sb-ribbon" + (kd.rainbow ? " rb" : ""), style: `--rc:${kd.color}` }, (kd.rank ? T("ランク") + " " + kd.rank + "　" : "") + kd.name));
        } else if (z.kicker) kids.push(h("p", { class: "sb-kicker" }, z.kicker));
        const rb = sc.ending && game.endingKinds[sc.ending.kind].rainbow;
        kids.push(h("h2", { class: "sb-title" }, rb ? h("span", { class: "sb-rainbow" }, sc.ending.name) : (sc.ending ? sc.ending.name : sc.title)));
      } else kids.push(h("p", { class: "sb-orn", "aria-hidden": "true" }, "❦"));
      return kids;
    }
    // 文中の印: **大事な文**(色つき) と ==いちばん大事な文==(虹色)
    function rich(t) {
      const out = [];
      t.split(/(\*\*[^*]+?\*\*|==[^=]+?==)/).forEach((seg) => {
        if (!seg) return;
        if (seg.startsWith("**")) out.push(h("span", { class: "sb-em" }, seg.slice(2, -2)));
        else if (seg.startsWith("==")) out.push(h("span", { class: "sb-rainbow" }, seg.slice(2, -2)));
        else out.push(seg);
      });
      return out;
    }
    const textNode = (items) => h("div", { class: "sb-text" }, items.map((it) => h("p", { class: it.cont ? "cont" : (/^[「『（(〈《“"]/.test(String(it.t).replace(/<[^>]*>/g, "").trim()) ? "q" : null) }, rich(it.t))));

    function paginate() {
      const sc = eng.scene();
      const paras = eng.pages().join("\n").split("\n").filter(Boolean);
      const m = ui.body.cloneNode(false);
      m.className = "sb-body sb-measure";
      m.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;height:auto;overflow:visible;width:" + ui.body.clientWidth + "px";
      ui.right.append(m);
      const avail = ui.body.clientHeight;
      const mk = (first, items, withChoices) => {
        m.replaceChildren(...headNodes(sc, first), textNode(items), ...(withChoices ? [h("div", { class: "sb-choices" }, choiceNodes())] : []));
        return m.scrollHeight;
      };
      const out = [];
      const queue = paras.map((t) => ({ t, cont: false }));
      let first = true;
      let guard = 0;
      while (queue.length && guard++ < 200) {
        const cur = [];
        while (queue.length) {
          const it = queue[0];
          cur.push(it);
          if (mk(first, cur, false) <= avail) { queue.shift(); continue; }
          cur.pop();
          const ss = sentences(it.t);
          let n = 0;
          for (let i = 0; i < ss.length; i++) {
            cur.push({ t: ss.slice(0, i + 1).join(""), cont: it.cont });
            const fits = mk(first, cur, false) <= avail;
            cur.pop();
            if (!fits) break;
            n = i + 1;
          }
          if (n === 0 && !cur.length) n = 1;
          if (n > 0) {
            cur.push({ t: ss.slice(0, n).join(""), cont: it.cont });
            const rest = ss.slice(n).join("");
            if (rest) queue[0] = { t: rest, cont: true }; else queue.shift();
          }
          break;
        }
        out.push({ first, items: cur });
        first = false;
      }
      if (!out.length) out.push({ first: true, items: [] });
      // 最後のページに選択肢が入らなければ、さいごの段落(なければ文)を次のページへ送る
      let last = out[out.length - 1];
      let g2 = 0;
      while (mk(last.first, last.items, true) > avail && g2++ < 20) {
        let moved;
        if (last.items.length > 1) moved = last.items.pop();
        else {
          const ss = sentences(last.items[0].t);
          if (ss.length < 2) break;
          last.items[0] = { t: ss.slice(0, -1).join(""), cont: last.items[0].cont };
          moved = { t: ss[ss.length - 1], cont: true };
        }
        last = { first: false, items: [moved] };
        out.push(last);
      }
      m.remove();
      return out;
    }

    function layout(force) {
      const sc = eng.scene();
      const key = [sc.id, eng.pages().length, eng.pages().join("").length, eng.options().map((e) => e.id).join(","), settings.size, settings.gothic, settings.wide, ui.body.clientWidth, ui.body.clientHeight].join("|");
      if (!force && key === pgsKey) return;
      pgsKey = key;
      pgs = paginate();
      if (pageIdx > pgs.length - 1) pageIdx = pgs.length - 1;
    }

    // 時計(game.clock): 午後4:00に始まり、tick が進むと時刻が進む
    function clockStr() {
      const c = game.clock; if (!c || !eng.state) return "";
      const t = eng.state.counters[c.counter] || 0, total = Math.min(c.startMin + Math.floor(t * c.minPerTick), 24 * 60 - 1), hh = Math.floor(total / 60), mm = String(total % 60).padStart(2, "0");
      return LANG === "en" ? `${hh - 12}:${mm} PM` : `午後${hh - 12}:${mm}`;
    }
    // 時計が進むほど、絵の縁が夕焼けに染まり、終盤は脈打つ(game.clock があるときだけ)
    let warned = 0;
    function duskUpdate(sc) {
      const c = game.clock; if (!c || !eng.state || !ui.artFrame) return;
      const t = eng.state.counters[c.counter] || 0, r = sc.ending ? 0 : Math.max(0, Math.min(1, (t - c.limit * 0.35) / (c.limit * 0.65)));
      ui.artFrame.style.setProperty("--dusk", r.toFixed(3));
      ui.artFrame.classList.toggle("late", !sc.ending && t >= c.limit * 0.85);
    }
    // 鐘が近づく知らせ(場面に入って時計をまたいだときに、一度だけ)
    function clockWarn() {
      const c = game.clock; if (!c || !eng.state || eng.scene().ending) return;
      const t = eng.state.counters[c.counter] || 0, lv = t >= c.limit * 0.92 ? 3 : t >= c.limit * 0.78 ? 2 : t >= c.limit * 0.6 ? 1 : 0;
      if (lv > warned) { warned = lv; const w = (game.clock.warn || [])[lv - 1]; if (w) { toast(w); if (lv >= 2) snd("tick"); } }
      else if (lv < warned) warned = lv;
    }
    // 謎の答えの場面(game.fx の正規表現)に入ったとき、枠と音で「正解/不正解」を伝える
    function sceneFx() {
      const f = game.fx; if (!f || !eng.state) return;
      const id = eng.state.scene;
      if (f.wrong && new RegExp(f.wrong).test(id)) { snd("locked"); frameFx("wrong"); }
      else if (f.ok && new RegExp(f.ok).test(id)) { snd("item"); frameFx("glow"); }
    }
    function renderText() {
      stopRead();
      clearFloaters(true);
      layout();
      const sc = eng.scene();
      const last = pageIdx >= pgs.length - 1;
      const z = (game.zones && game.zones[sc.zone]) || {};
      ui.left.style.setProperty("--hue", ((game.zones && game.zones[sc.zone] && game.zones[sc.zone].hue) || 0) + "deg");
      ui.right.style.setProperty("--accent", z.color || (sc.ending && (game.endingKinds[sc.ending.kind] || {}).color) || "#8a6a3a");
      ui.zone.textContent = sc.ending ? T("― 結末 ―") : (z.name || "");
      ui.caption.textContent = sc.ending ? "― " + sc.ending.name + " ―" : T("挿絵 ― ") + sc.title;
      duskUpdate(sc);
      ui.folio.textContent = sc.ending ? `No. ${String(endingNo(sc.id)).padStart(2, "0")} / ${endingIds.length}` : (clockStr() ? clockStr() + "   " : "") + `${pageIdx + 1} / ${pgs.length}`;
      const pg = pgs[pageIdx];
      const kids = [...headNodes(sc, pg.first), textNode(pg.items)];
      if (last) kids.push(h("div", { class: "sb-choices" }, choiceNodes()));
      ui.body.replaceChildren(...kids);
      ui.body.scrollTop = 0;
      ui.prev.disabled = pageIdx === 0;
      ui.next.hidden = last;
      ui.curl.hidden = last;
      ui.dots.textContent = pgs.length > 1 ? pgs.map((_, i) => (i === pageIdx ? "●" : "○")).join(" ") : "";
      ui.right.classList.toggle("is-last", last);
      savePage(); setTimeout(updMore, 0);
    }

    function choiceNodes() {
      const sc = eng.scene();
      const out = [];
      if (sc.ending) {
        const fresh = lastIsNew;
        const got = Object.keys(eng.endings).length;
        out.push(h("p", { class: "sb-endmark" + (fresh ? " is-new" : "") },
          fresh ? `✦ はじめて出会った結末です(${got} / ${endingIds.length})` : `✦ もう一度、出会った結末です(${got} / ${endingIds.length})`));
        out.push(h("p", { class: "sb-endstat" }, "ここまでに えらんだ回数: ", String(eng.history.length)));
        if (eng.canBack()) out.push(h("button", { class: "sb-choice", type: "button", onclick: () => doBack() }, h("span", { class: "sb-bullet" }, "☞"), "ひとつ前の分かれ道へもどる"));
        out.push(h("button", { class: "sb-choice", type: "button", onclick: () => doRestart() }, h("span", { class: "sb-bullet" }, "☞"), "はじめから読みなおす"));
        out.push(h("button", { class: "sb-choice", type: "button", onclick: () => openShelf() }, h("span", { class: "sb-bullet" }, "☞"), "結末の本棚をひらく"));
        return out;
      }
      const entries = eng.options();
      const texts = entries.filter((e) => !e.opt.at);
      const objs = entries.filter((e) => e.opt.at);
      texts.forEach((e) => {
        out.push(h("button", { class: "sb-choice" + (e.enabled ? "" : " is-locked"), type: "button", "data-id": e.id, "aria-disabled": e.enabled ? null : "true", onclick: () => pick(e.id) },
          h("span", { class: "sb-bullet" }, e.enabled ? "☞" : "✕"), e.opt.label));
      });
      if (objs.length) out.push(h("p", { class: "sb-hinttext" }, texts.length ? "絵の中のものも、えらべます。" : "絵の中のものを、さわってみましょう。"));
      return out;
    }

    let lastIsNew = false;
    function render(fresh) {
      const sc = eng.scene();
      document.title = (sc.ending ? sc.ending.name : sc.title) + " | " + game.title;
      layout(true);
      renderArt(true);
      renderPocket();
      renderText();
      if (audio) audio.scene(sc, lastIsNew);
      afterRender(sc);
      if (kbd) { const tl = ui.body.querySelector(".sb-title"); if (tl) { tl.tabIndex = -1; tl.focus({ preventScroll: true }); } }
    }

    // ── ページをめくる ─────────────────────────────
    function turn(update, dir) {
      if (busy) return;
      busy = true;
      idleReset(true);
      snd("page");
      const instant = reduceMotion() || settings.fastTurn || document.hidden;
      if (instant) { update(); busy = false; return; }
      if (dir === "prev") {
        ui.right.classList.add("fade");
        setTimeout(() => { update(); ui.right.classList.remove("fade"); busy = false; }, 140);
        return;
      }
      const leaf = h("div", { class: "sb-leaf" }, h("div", { class: "sb-face front" }), h("div", { class: "sb-face back" }));
      const snap = h("div", { class: "sb-snap" });
      [...ui.right.children].forEach((c) => { if (!c.classList.contains("sb-leaf")) snap.append(c.cloneNode(true)); });
      leaf.firstChild.append(snap);
      ui.right.append(leaf);
      update();
      void leaf.offsetWidth;
      leaf.classList.add("go");
      const done = () => { leaf.remove(); busy = false; };
      leaf.addEventListener("animationend", done, { once: true });
      setTimeout(() => { if (busy) done(); }, 1200);
    }

    // ── よみあげ(ことばが まだ よめない子や、目を休めたい人のために。ブラウザの音声を使う) ──
    // 2026-12: 段落ごとに読む(長い文をいちどに渡すと、とちゅうで止まるブラウザがある)。読んでいる段落に色。つづけて次のページも読める
    let reading = false, readQ = [], readGen = 0, voiceCache = null, wake = null, continuing = false;
    const readLang = () => (/^en/i.test(document.documentElement.lang || "") ? "en" : "ja");
    function pickVoice() {
      if (!TTS) return null;
      try {
        const L = readLang(), vs = window.speechSynthesis.getVoices().filter((v) => new RegExp("^" + L, "i").test(v.lang));
        if (!vs.length) return null;
        // 聞きとりやすい声を先に(端末にあれば)
        const pref = L === "ja" ? [/Kyoko/i, /O-ren/i, /Nanami/i, /Haruka/i, /Google/i, /Ayumi/i] : [/Samantha/i, /Google US/i, /Aria/i, /Jenny/i, /Zira/i];
        for (const re of pref) { const v = vs.find((x) => re.test(x.name)); if (v) return v; }
        return vs.find((v) => v.localService) || vs[0];
      } catch (e) { return null; }
    }
    if (TTS) { try { voiceCache = pickVoice(); window.speechSynthesis.addEventListener("voiceschanged", () => { voiceCache = pickVoice(); }); } catch (e) { /* 無視 */ } }
    async function holdWake() { try { if (!wake && navigator.wakeLock) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (e) { wake = null; } }
    function releaseWake() { try { if (wake) wake.release(); } catch (e) { /* 無視 */ } wake = null; }
    function readMarks(on) { if (ui.read) { ui.read.classList.toggle("on", on); ui.read.setAttribute("aria-pressed", on ? "true" : "false"); } }
    function stopRead() {
      readGen++; readQ = [];
      if (TTS) { try { window.speechSynthesis.cancel(); } catch (e) { /* 無視 */ } }
      reading = false; readMarks(false);
      ui.body.querySelectorAll(".sb-reading").forEach((p) => p.classList.remove("sb-reading"));
      if (audio && audio.duck) audio.duck(false);
      if (!continuing) releaseWake();
    }
    function readUnits() {
      const units = [];
      const title = pageIdx === 0 ? ui.body.querySelector(".sb-title") : null;
      if (title) units.push({ el: title, t: title.innerText });
      ui.body.querySelectorAll(".sb-text p").forEach((p) => units.push({ el: p, t: p.innerText }));
      if (settings.readChoices !== false && pageIdx >= pgs.length - 1) {
        const cs = [...ui.body.querySelectorAll(".sb-choices .sb-choice:not(.is-locked)")].map((b) => b.innerText.replace(/[☞✕]/g, "").replace(/\s+/g, " ").trim()).filter(Boolean);
        if (cs.length) units.push({ el: ui.body.querySelector(".sb-choices"), t: (readLang() === "en" ? "You can choose: " : "えらべるのは、") + cs.join(readLang() === "en" ? ", " : "、") + (readLang() === "en" ? "." : "。") });
      }
      const out = [];
      units.forEach((u) => {
        const t = String(u.t || "").replace(/[❦☞✕✦]/g, "").replace(/\s+/g, " ").trim(); if (!t) return;
        const parts = t.length > 160 ? (t.match(/[^。！？!?]+[。！？!?」』]*/g) || [t]) : [t];
        parts.forEach((x) => out.push({ el: u.el, t: x }));
      });
      return out;
    }
    function speakNext(gen) {
      if (gen !== readGen) return;
      const u0 = readQ.shift();
      ui.body.querySelectorAll(".sb-reading").forEach((p) => p.classList.remove("sb-reading"));
      if (!u0) {
        reading = false; readMarks(false);
        if (audio && audio.duck) audio.duck(false);
        if (settings.autoRead && pageIdx < pgs.length - 1 && !ui.book.hidden && ui.modal.hidden && !document.hidden) {
          const pg0 = pageIdx; continuing = true; nextPage(); const tok = readGen;
          setTimeout(() => { continuing = false; if (readGen === tok && pageIdx !== pg0 && !ui.book.hidden && ui.modal.hidden) startRead(); else releaseWake(); }, 950);
        } else releaseWake();
        return;
      }
      if (u0.el && u0.el.isConnected) u0.el.classList.add("sb-reading");
      const u = new window.SpeechSynthesisUtterance(u0.t);
      u.lang = readLang() === "en" ? "en-US" : "ja-JP"; u.rate = settings.readRate || 0.9; u.pitch = 1.05;
      if (voiceCache) u.voice = voiceCache;
      u.onend = () => speakNext(gen);
      u.onerror = () => { if (gen === readGen) stopRead(); };
      try { window.speechSynthesis.speak(u); } catch (e) { stopRead(); }
    }
    function startRead() {
      if (!TTS || ui.book.hidden) return;
      continuing = true; stopRead(); continuing = false;
      readQ = readUnits(); if (!readQ.length) return;
      reading = true; readMarks(true);
      if (audio && audio.duck) audio.duck(true);
      if (settings.autoRead) holdWake();
      speakNext(readGen);
    }
    function toggleRead() {
      if (reading) { stopRead(); return; }
      if (!TTS) { toast("この ブラウザでは、よみあげが つかえません。"); return; }
      startRead();
    }
    function nextPage() {
      if (pageIdx >= pgs.length - 1) { nudgeChoices(); return; }
      turn(() => { pageIdx++; renderText(); renderArt(false); }, "next");
    }
    function prevPage() {
      if (pageIdx <= 0) return;
      turn(() => { pageIdx--; renderText(); renderArt(false); }, "prev");
    }

    // ── 選ぶ ─────────────────────────────
    // 結末へ行く選択は、まちがってタップしても終わらないように、ひとこと確かめる
    function askEnd(entry, go) {
      modal("ここで、お話が おわります", [
        h("p", { class: "sb-shelf-lead" }, `「${entry.opt.label || "この選びかた"}」を えらぶと、この お話は ここで おわります。すすみますか?`),
        h("div", { class: "sb-cover-buttons" },
          h("button", { class: "sb-btn primary", type: "button", onclick: () => { closeModal(); go(); } }, "すすむ"),
          h("button", { class: "sb-btn", type: "button", onclick: () => closeModal() }, "やめておく"))
      ]);
    }
    let lastPickAt = 0;
    function pick(id, confirmed) {
      if (busy) return;
      const nowT = Date.now(); if (!confirmed && nowT - lastPickAt < 350) return; lastPickAt = nowT;   // 二度押し防止
      const entry = eng.options().find((e) => e.id === id);
      if (!entry) return;
      if (!readyHotspots() && entry.opt.at) { toast("ページをさいごまで めくってから えらんでね。"); return; }
      if (!confirmed && entry.enabled && entry.opt.next && game.scenes[entry.opt.next] && game.scenes[entry.opt.next].ending) { askEnd(entry, () => pick(id, true)); return; }
      const before = eng.state.items.slice();
      if (entry.enabled && entry.opt.next) {
        let res;
        const cb = ui.body.querySelector(`.sb-choice[data-id="${CSS.escape(id)}"]`); if (cb) cb.classList.add("chosen");
        turn(() => {
          res = eng.choose(id);
          lastIsNew = !!res.isNew;
          pageIdx = 0; render();
          persist();
          if (res.msg) toast(res.msg);
          trackPuzzle(); clockWarn(); sceneFx();
          if (isProgress(entry.opt)) setTimeout(() => frameFx("glow"), 800);
        }, "next");
        return;
      }
      const res = eng.choose(id);
      if (res.kind === "locked") { snd("locked"); toast(res.msg); shake(id); frameFx("wrong"); return; }
      snd(res.kind === "take" ? "item" : "pick");
      const got = eng.state.items.filter((i) => !before.includes(i));
      const lost = before.filter((i) => !eng.state.items.includes(i));
      let msg = res.msg;
      if (!msg && got.length) msg = got.map((i) => `「${game.items[i].name}」をポケットに入れました。`).join(" ");
      if (!msg && lost.length) msg = lost.map((i) => `「${game.items[i].name}」をわたしました。`).join(" ");
      if (msg) toast(msg);
      if (res.kind === "take" || isProgress(entry.opt)) frameFx("glow");
      layout(); lastArtKey = ""; renderArt(true); renderPocket(); renderText(); persist();
    }
    function shake(id) {
      const g = ui.artFrame.querySelector(`.sb-hs[data-id="${CSS.escape(id)}"]`);
      if (g) { g.classList.remove("shake"); void g.getBoundingClientRect(); g.classList.add("shake"); }
    }
    let noteTimer = 0;
    function toast(msg) {
      ui.note.textContent = T(msg);
      ui.note.classList.remove("show"); void ui.note.offsetWidth; ui.note.classList.add("show");
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => ui.note.classList.remove("show"), Math.min(9000, 3200 + String(msg).length * 90));
    }
    function doBack() {
      if (!eng.canBack()) return;
      turn(() => { eng.back(); lastIsNew = false; pageIdx = 0; render(); persist(); }, "prev");
    }
    function doRestart() {
      turn(() => { eng.start(); lastIsNew = false; pageIdx = 0; render(); persist(); }, "next");
    }

    // ── メニュー・本棚・設定 ─────────────────────────────
    function toggleMenu(force) {
      const open = force != null ? force : ui.menu.hidden;
      ui.menu.hidden = !open;
      ui.menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      if (!open) { if (kbd && ui.menu.contains(document.activeElement)) ui.menuBtn.focus(); return; }
      ui.menu.replaceChildren(
        h("button", { type: "button", disabled: !eng.canBack(), onclick: () => { toggleMenu(false); doBack(); } }, "↩ ひとつ前の分かれ道へ"),
        h("button", { type: "button", onclick: () => { toggleMenu(false); askRestart(); } }, "⟲ はじめから"),
        ...((game.hints && game.hints.length) ? [h("button", { type: "button", onclick: () => { toggleMenu(false); useHint(); } }, "💡 ヒント(時間が3すすむ)")] : []),
        h("button", { type: "button", onclick: () => { toggleMenu(false); openMemo(); } }, "📝 メモ"),
        h("button", { type: "button", onclick: () => { toggleMenu(false); openShelf(); } }, "📚 結末の本棚"),
        h("button", { type: "button", onclick: () => { toggleMenu(false); openSettings(); } }, "⚙ せってい"),
        ...(fsOk ? [h("button", { type: "button", onclick: () => { toggleMenu(false); toggleFullscreen(); } }, isFs() ? "⛶ 全画面を やめる" : "⛶ 全画面で 読む")] : []),
        h("button", { type: "button", onclick: () => { toggleMenu(false); persist(); showCover(); } }, "📖 表紙へ"));
      if (kbd) focusFirst(ui.menu);
    }
    // ヒント: いまの場面に合う謎のヒントを出す。見るたびに、時計が3進む
    function useHint() {
      const id = eng.state.scene, hnt = (game.hints || []).find((x) => x.scenes.includes(id));
      if (!hnt) { modal(T("ヒント"), [h("p", { class: "sb-shelf-lead" }, T("ここには、ヒントがありません。"))]); return; }
      const c = game.clock; let forced = false;
      if (c && !eng.scene().ending) { eng.state.counters[c.counter] = (eng.state.counters[c.counter] || 0) + 3; forced = !!(root.BookCore && root.BookCore.clockCheck(game, eng.state)); }
      persist();
      modal(T("ヒント"), [h("p", { class: "sb-shelf-lead" }, hnt.text)]);
      if (forced) { pageIdx = 0; render(); lastArtKey = ""; renderArt(true); } else { duskUpdate(eng.scene()); renderText(); }
    }
    function openMemo() {
      let v = ""; try { v = localStorage.getItem(K("memo")) || ""; } catch (e) { /* 無視 */ }
      const ta = h("textarea", { class: "sb-memo", rows: "12", placeholder: LANG === "en" ? "Write down what you notice…" : "気づいたことを、ここに書いておけます…" });
      ta.value = v;
      ta.addEventListener("input", () => { try { localStorage.setItem(K("memo"), ta.value); } catch (e) { /* 無視 */ } });
      modal("メモ帳", [h("p", { class: "sb-shelf-lead" }, "ここに、気づいたことを、書いておけます(この端末に保存されます)。"), ta]);
      setTimeout(() => ta.focus(), 50);
    }
    let modalReturn = null, modalSeq = 0;
    function closeModal() {
      ui.modal.hidden = true; ui.modal.replaceChildren();
      const r = modalReturn; modalReturn = null;
      if (r && r.isConnected && kbd) r.focus({ preventScroll: true });      // 閉じたら、もとの場所へフォーカスを返す
    }
    function modal(title, content, wide) {
      if (ui.modal.hidden) modalReturn = document.activeElement;
      stopRead();
      ui.modal.hidden = false;
      const hid = "sb-mt-" + (++modalSeq);
      ui.modal.replaceChildren(h("div", { class: "sb-modal-bg", onclick: closeModal }),
        h("div", { class: "sb-modal-card" + (wide ? " wide" : ""), role: "dialog", "aria-modal": "true", "aria-labelledby": hid },
          h("div", { class: "sb-modal-head" }, h("h3", { id: hid }, title), h("button", { type: "button", class: "sb-x", "aria-label": "閉じる", onclick: closeModal }, "✕")),
          h("div", { class: "sb-modal-body" }, content)));
      if (kbd) setTimeout(() => { const x = ui.modal.querySelector(".sb-x"); if (x && !ui.modal.hidden && !ui.modal.contains(document.activeElement)) x.focus({ preventScroll: true }); }, 30);
    }
    function openShelf() {
      const got = Object.keys(eng.endings).length;
      const kinds = Object.keys(game.endingKinds);
      const sections = kinds.map((k) => {
        const kd = game.endingKinds[k];
        const ids = endingIds.filter((id) => game.scenes[id].ending.kind === k);
        const have = ids.filter((id) => eng.endings[id]).length;
        return h("section", { class: "sb-shelf-sec", style: `--rc:${kd.color}` },
          h("h4", null, h("span", { class: "sb-chip" }, (kd.rank ? kd.rank + "　" : "") + kd.name), h("span", { class: "sb-count" }, `${have} / ${ids.length}`)),
          h("ol", null, ids.map((id) => {
            const e = game.scenes[id].ending, has = !!eng.endings[id];
            return h("li", { class: (has ? "got" : "lock") + (has && !shelfSeen[id] ? " new" : "") },
              h("span", { class: "no" }, String(endingNo(id)).padStart(2, "0")),
              h("span", { class: "nm" }, has ? e.name : "？？？？？"),
              h("span", { class: "ht" }, has ? (e.summary || "") : (e.hint ? "ヒント: " + e.hint : "")));
          })));
      });
      endingIds.forEach((id) => { if (eng.endings[id]) shelfSeen[id] = 1; }); store.set("shelfSeen", shelfSeen);
      rootEl.querySelectorAll(".sb-cover .sb-new").forEach((n) => n.remove());
      modal("結末の本棚", [
        h("p", { class: "sb-shelf-lead" }, `これまでに ${got} / ${endingIds.length} の結末に出会いました(${Math.round(got / Math.max(1, endingIds.length) * 100)}%)。`),
        got === endingIds.length ? h("p", { class: "sb-shelf-done" }, "✦ すべての結末に出会いました。さいごまで 読んでくれて、ありがとう。") : null,
        h("div", { class: "sb-bar", "aria-hidden": "true" }, h("i", { style: `width:${Math.round(got / endingIds.length * 100)}%` })),
        ...sections,
        ...(game.puzzles && game.puzzles.length ? [h("section", { class: "sb-shelf-sec", style: "--rc:#8a6a3a" },
          h("h4", null, h("span", { class: "sb-chip" }, LANG === "en" ? "Riddles solved" : "解いた謎"), h("span", { class: "sb-count" }, `${game.puzzles.filter((x) => solved[x.id]).length} / ${game.puzzles.length}`)),
          h("ol", null, game.puzzles.map((x, i) => h("li", { class: solved[x.id] ? "got" : "lock" }, h("span", { class: "no" }, String(i + 1).padStart(2, "0")), h("span", { class: "nm" }, solved[x.id] ? (LANG === "en" ? (x.en || x.name) : x.name) : "？？？？？")))))] : [])], true);
    }
    function openSettings() {
      const sizeBtn = (v, t) => h("button", { type: "button", class: "sb-seg" + (settings.size === v ? " on" : ""), onclick: () => { settings.size = v; saveSettings(); applySettings(); openSettings(); } }, t);
      const tog = (key, t) => h("label", { class: "sb-toggle" }, h("input", { type: "checkbox", checked: !!settings[key], onchange: (ev) => { settings[key] = ev.target.checked; saveSettings(); applySettings(); if (key === "hard") { applyHard(); duskUpdate(eng.scene()); renderText(); } if (key === "songs" && audio) audio.setSongs(settings.songs); if (key === "sound" && audio) { audio.unlock(); audio.setOn(settings.sound); if (ui.soundBtn) ui.soundBtn.textContent = settings.sound ? "🔊" : "🔇"; } } }), t);
      modal("せってい", [
        ...(root.BookI18n ? [h("div", { class: "sb-set" }, h("b", null, "言語 / Language"), h("div", null, ...["ja", "en"].map((l) => h("button", { type: "button", class: "sb-seg" + (LANG === l ? " on" : ""), onclick: () => { if (LANG !== l) root.BookI18n.setLang(l); } }, l === "ja" ? "日本語" : "English"))))] : []),
        h("div", { class: "sb-set" }, h("b", null, "もじの大きさ"), h("div", null, sizeBtn(0.9, "小"), sizeBtn(1, "ふつう"), sizeBtn(1.15, "大"), sizeBtn(1.3, "とても大"))),
        ...(game.clock ? [h("div", { class: "sb-set" }, tog("hard", "上級: 鐘がはやく鳴る(時間の限界が、4分の3に)"))] : []),
        h("div", { class: "sb-set" }, tog("labels", "絵の中のものの名前を、いつも出す")),
        ...(TTS ? [h("div", { class: "sb-set" }, h("b", null, "よみあげの はやさ"), h("div", null, ...[[0.7, "ゆっくり"], [0.9, "ふつう"], [1.1, "はやい"]].map((p) => h("button", { type: "button", class: "sb-seg" + ((settings.readRate || 0.9) === p[0] ? " on" : ""), onclick: () => { settings.readRate = p[0]; saveSettings(); openSettings(); } }, p[1]))))] : []),
        h("div", { class: "sb-set" }, tog("sparkle", "さわれるものに、きらきらを付ける")),
        h("div", { class: "sb-set" }, tog("idleFx", "しばらく考えていると、文字が浮かんで虫になる")),
        h("div", { class: "sb-set" }, tog("cameo", "ときどき、特別なキャラクターが、ひとこと言いに来る")),
        h("div", { class: "sb-set" }, tog("night", "夜よみ: 紙の色を おちつかせて、まぶしさを へらす")),
        h("div", { class: "sb-set" }, tog("gothic", "まるい 読みやすい字(ゴシック体)にする")),
        h("div", { class: "sb-set" }, tog("wide", "行と行のあいだを、ひろくする")),
        h("div", { class: "sb-set" }, tog("fastTurn", "ページを めくる動きを はぶいて、すぐに かわる")),
        ...(TTS ? [h("div", { class: "sb-set" }, tog("autoRead", "よみあげたら、つぎのページも つづけて よむ")), h("div", { class: "sb-set" }, tog("readChoices", "さいごのページでは、えらべることも よみあげる"))] : []),
        ...(audio ? [
          h("div", { class: "sb-set" }, tog("sound", "音を出す(BGMと効果音)")),
          ...((game.audio && game.audio.themes && Object.values(game.audio.themes).some((t) => t.file)) ? [h("div", { class: "sb-set" }, tog("songs", "場面によって、歌入りの曲を流す(切ると、自動作曲のBGM)"))] : []),
          h("div", { class: "sb-set" }, h("b", null, "BGMの大きさ"), h("input", { type: "range", min: "0", max: "100", value: String(Math.round(settings.music * 100)), oninput: (ev) => { settings.music = ev.target.value / 100; saveSettings(); audio.setMusic(settings.music); } })),
          h("div", { class: "sb-set" }, h("b", null, "効果音の大きさ"), h("input", { type: "range", min: "0", max: "100", value: String(Math.round(settings.sfx * 100)), oninput: (ev) => { settings.sfx = ev.target.value / 100; saveSettings(); audio.setSfx(settings.sfx); }, onchange: () => snd("pick") }))
        ] : []),
        h("div", { class: "sb-set" }, h("button", { type: "button", class: "sb-btn ghost", onclick: () => {
          askWipe(() => {
            eng.endings = {}; Object.keys(shelfSeen).forEach((k) => { delete shelfSeen[k]; }); try { localStorage.removeItem(K("save")); localStorage.removeItem(K("endings")); localStorage.removeItem(K("page")); localStorage.removeItem(K("shelfSeen")); } catch (e) { /* 無視 */ }
            closeModal(); showCover();
          });
        } }, "記録をぜんぶ消す")),
        h("div", { class: "sb-set" }, h("button", { type: "button", class: "sb-btn ghost", onclick: () => resetSettings() }, "せっていを はじめに もどす"))]);
    }

    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") { if (!ui.modal.hidden) closeModal(); else if (!ui.menu.hidden) toggleMenu(false); return; }
      // ダイアログの中では、Tab がダイアログの外へ出ないようにする
      if (ev.key === "Tab" && !ui.modal.hidden) {
        const f = [...ui.modal.querySelectorAll("button, input, textarea, select, [tabindex='0']")].filter((x) => !x.disabled && x.offsetParent !== null);
        if (f.length) { const i = f.indexOf(document.activeElement); if (ev.shiftKey && i <= 0) { ev.preventDefault(); f[f.length - 1].focus(); } else if (!ev.shiftKey && (i === f.length - 1 || i < 0)) { ev.preventDefault(); f[0].focus(); } }
        return;
      }
      if (ui.book.hidden || !ui.modal.hidden) return;
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;                       // ブラウザのショートカットは、じゃましない
      const tg = ev.target;
      if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;   // 字を書いているときは、じゃましない
      const onBtn = tg && tg.closest && tg.closest("button, [role='button'], .sb-hs");
      if (ev.key === "ArrowRight" || ev.key === "PageDown") { ev.preventDefault(); nextPage(); }
      else if (ev.key === "ArrowLeft" || ev.key === "PageUp") { ev.preventDefault(); prevPage(); }
      else if (ev.key === " " && !onBtn) { ev.preventDefault(); if (ev.shiftKey) prevPage(); else nextPage(); }
      else if (ev.key === "Home" && pageIdx > 0) { ev.preventDefault(); turn(() => { pageIdx = 0; renderText(); renderArt(false); }, "prev"); }
      else if (ev.key === "End" && pageIdx < pgs.length - 1) { ev.preventDefault(); turn(() => { pageIdx = pgs.length - 1; renderText(); renderArt(false); }, "next"); }
      else if (/^[1-9]$/.test(ev.key) && pageIdx >= pgs.length - 1) { const b = [...ui.body.querySelectorAll(".sb-choices .sb-choice")][+ev.key - 1]; if (b) { ev.preventDefault(); b.click(); } }
      else if ((ev.key === "r" || ev.key === "R") && TTS) toggleRead();
      else if (ev.key === "m" || ev.key === "M") toggleMenu();
    });

    // スマホ・タブレット: 左右に指でなぞって、ページをめくる(左へ=つぎ、右へ=まえ)。たて方向のスクロールや、タップでの選択はじゃましない
    let sw = null;
    ui.book.addEventListener("touchstart", (ev) => {
      sw = null;
      if (ev.touches.length !== 1 || !ui.modal.hidden || !ui.menu.hidden) return;
      if (ev.target.closest && ev.target.closest("input, select, textarea, .sb-modal, .sb-menu")) return;
      const t = ev.touches[0];
      sw = { x: t.clientX, y: t.clientY, t: Date.now() };
    }, { passive: true });
    ui.book.addEventListener("touchend", (ev) => {
      if (!sw || ev.changedTouches.length !== 1) { sw = null; return; }
      const t = ev.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y, dt = Date.now() - sw.t;
      sw = null;
      if (dt > 700 || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
      if (ui.book.hidden || !ui.modal.hidden) return;
      if (dx < 0) nextPage(); else prevPage();
    }, { passive: true });
    ui.book.addEventListener("touchcancel", () => { sw = null; }, { passive: true });

    // 検証・撮影用の入口: #scene=ID&items=a,b&flags=x,y&page=1
    function hashStart() {
      const m = /^#(.+)$/.exec(location.hash); if (!m) return false;
      const q = new URLSearchParams(m[1]);
      if (!q.get("scene") || !game.scenes[q.get("scene")]) return false;
      eng.start(); eng.state.visits = {};
      (q.get("items") || "").split(",").filter(Boolean).forEach((i) => eng.state.items.push(i));
      (q.get("flags") || "").split(",").filter(Boolean).forEach((f) => { eng.state.flags[f] = 1; });
      (q.get("visits") || "").split(",").filter(Boolean).forEach((p) => { const [k, v] = p.split(":"); eng.state.visits[k] = +v; });
      eng.state.scene = q.get("scene");
      eng.state.visits[eng.state.scene] = eng.state.visits[eng.state.scene] || 1;
      const sc = game.scenes[eng.state.scene];
      lastIsNew = !!(sc.ending);
      ui.cover.hidden = true; ui.book.hidden = false; ui.menuBtn.hidden = false; ui.memoBtn.hidden = false;
      pageIdx = +q.get("page") || 0;
      render();
      pageIdx = Math.min(pageIdx, pgs.length - 1);
      renderText(); renderArt(false);
      return true;
    }

    buildStage();
    let rz = 0;
    const relayoutSoon = () => { clearTimeout(rz); rz = setTimeout(relayout, 200); };
    window.addEventListener("resize", relayoutSoon);
    if (window.ResizeObserver) new ResizeObserver(relayoutSoon).observe(ui.body);                   // 画面の向き・アドレスバーの出入りなど
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => relayout());          // 字の形が読みこまれたら、ページ分けをやり直す
    if (!hashStart()) showCover();
    // 撮影・検査用: 好きな場面へ(ページをめくって)移る
    function jump(id, o) {
      o = o || {};
      turn(() => {
        eng.state.scene = id;
        eng.state.visits[id] = (eng.state.visits[id] || 0) + 1;
        (o.items || []).forEach((i) => { if (!eng.state.items.includes(i)) eng.state.items.push(i); });
        (o.flags || []).forEach((f) => { eng.state.flags[f] = 1; });
        const a = eng._arrive(id, true);
        lastIsNew = !!a.isNew; pageIdx = 0; render(); persist();
      }, "next");
    }
    root.__book = { eng, game, pick, nextPage, render, openShelf, audio, jump, closeModal, frameFx, liftChars, idleStage, clearFloaters, hideCameo, cameo: (id, i) => { const c = cam && cam.list.find((x) => x.id === id); if (c) showCameo(c, c.lines[i || 0]); }, pageInfo: () => [pageIdx, pgs.length] };
    return root.__book;
  }

  root.BookUI = { mount };
})(typeof self !== "undefined" ? self : this);
