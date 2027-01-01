/* 保存。壊れていたら控えから戻す。使えない時（プライベート表示など）も遊べる。
   STORE.get('settings', 初めの値) ／ STORE.set('settings', 値)。知らない項目と、型の違う値は捨てる */
(function (root) {
'use strict';
var ID = 'tokihori', mem = {};
function raw(k) { try { return localStorage.getItem(ID + '.' + k); } catch (e) { return mem[k] || null; } }
function put(k, v) { try { localStorage.setItem(ID + '.' + k, v); return true; } catch (e) { mem[k] = v; return false; } }
function parse(s) { try { var o = JSON.parse(s); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; } }
function kind(v) { return Array.isArray(v) ? 'array' : typeof v; }
function get(k, def) {
  var d = parse(raw(k)) || parse(raw(k + '.bak')) || {}, o = JSON.parse(JSON.stringify(def));
  Object.keys(o).forEach(function (n) { if (n in d && kind(d[n]) === kind(o[n]) && (typeof d[n] !== 'number' || isFinite(d[n]))) o[n] = d[n]; });
  return o;
}
function set(k, v) { var now = raw(k); if (parse(now)) put(k + '.bak', now); return put(k, JSON.stringify(v)); }
root.STORE = { get: get, set: set, ID: ID, prefix: function (p) { ID = p; } };
})(window);
