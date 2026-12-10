const byId = id => document.getElementById(id);
const normalize = text => text.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
const aliases = {
  'Isaac Asimov':'アイザック・アシモフ', 'Sakyo Komatsu':'小松左京',
  'Timothy Zahn':'ティモシイ・ザーン ティモシー・ザーン', '田中芳樹':'Yoshiki Tanaka',
  'Ursula K. Le Guin':'アーシュラ・K・ル＝グウィン', 'Philip K. Dick':'フィリップ・K・ディック',
  'Frank Herbert':'フランク・ハーバート', 'Andy Weir':'アンディ・ウィアー'
};
const authorCounts = new Map();
for (const row of window.BIBLIOGRAPHY) {
  const name = row[2].trim();
  if (name && name.toLowerCase() !== '[unknown]') {
    authorCounts.set(name, (authorCounts.get(name) || 0) + 1);
  }
}
const japanese = new Map();
for (const [title, name] of window.JAPANESE_BIBLIOGRAPHY) {
  if (!japanese.has(name)) japanese.set(name, []);
  japanese.get(name).push(title);
}
const names = [...new Set([...authorCounts.keys(), ...japanese.keys()])];
const collator = new Intl.Collator('ja');
let matches = [];
let page = 0;
function render() {
  const start = page * 50;
  byId('count').textContent = matches.length.toLocaleString('ja-JP') + '件の著者名・共著表記';
  byId('list').replaceChildren(...matches.slice(start, start + 50).map(name => {
    const item = document.createElement('li');
    const count = authorCounts.get(name) || 0;
    item.textContent = name + (count ? ' · 書誌 ' + count + '件' : '');
    if (count) addLink(item, 'bibliography.html?author=' + encodeURIComponent(name), '作品を表示');
    if (japanese.has(name)) addLink(item, 'reviewed.html#japanese', '日本語原著 ' + japanese.get(name).length + '件');
    return item;
  }));
  byId('prev').disabled = page === 0;
  byId('next').disabled = start + 50 >= matches.length;
}
function addLink(item, href, label) {
  const link = document.createElement('a');
  link.href = href;
  link.textContent = label;
  item.append('　', link);
}
function update() {
  const term = normalize(byId('name').value);
  matches = names.filter(name => normalize(name + ' ' + (aliases[name] || '')).includes(term));
  const sortByCount = byId('order').value === 'count';
  matches.sort((a,b) => (sortByCount ? (authorCounts.get(b)||0)-(authorCounts.get(a)||0) : 0) || collator.compare(a,b));
  page = 0;
  render();
}
byId('name').addEventListener('input', update);
byId('order').addEventListener('change', update);
byId('prev').onclick = () => { page--; render(); };
byId('next').onclick = () => { page++; render(); };
update();
