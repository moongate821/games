// 会話の箱の決まり（画面を知らない）。どの場面を出すか、既読と答えをどう保存するか。
// 元：3.ゲーム\新作ダンジョン_四重迷宮\実装\modes\talk.js の check・choice の部分（2026-12-22）。
// 【四重迷宮の失敗から】選択と既読は同じ時に保存する。選ぶ前に閉じたら、再開した時にもう一度出す（S.pendingScene）。
(function () {
  const TG = window.TG = window.TG || {};
  const St = TG.story = {};
  const seen = (S, id) => !!(S.flags.story && S.flags.story[id]);
  St.seen = seen;
  St.byId = (id) => TG.STORY.find(s => s.id === id) || null;
  St.text = (S, v) => typeof v === 'function' ? v(S) : v;

  // on に合う、まだ見ていない場面のうち、条件に合う最初の物。無ければ、見た場面の again（最後に見た物）を返す
  St.pick = function (S, on) {
    S.flags.story = S.flags.story || {};
    const list = TG.STORY.filter(s => s.on === on);
    const fresh = list.find(s => !seen(S, s.id) && (!s.if || s.if(S)));
    if (fresh) return { scene: fresh, again: false };
    const done = list.filter(s => seen(S, s.id) && s.again && (!s.if || s.if(S)));
    if (done.length) return { scene: done[done.length - 1], again: true };
    return null;
  };
  // 場面を出す時の記録。選択肢のある場面は、答えるまで既読にしない
  St.begin = function (S, sc) {
    S.flags.story = S.flags.story || {};
    if (sc.choice) { S.pendingScene = sc.id; return; }
    S.flags.story[sc.id] = true;
    if (sc.effect) sc.effect(S);
  };
  // 答えを決める。効き目・既読・答えを一度に書き、保留を消す。続きの行を返す
  St.choose = function (S, sc, i) {
    const c = sc.choice[i];
    if (sc.effect) sc.effect(S);
    if (c[1]) c[1](S);
    S.flags.story[sc.id] = true;
    (S.answers = S.answers || {})[sc.id] = i;
    delete S.pendingScene;
    return c[2] || [];
  };
})();
