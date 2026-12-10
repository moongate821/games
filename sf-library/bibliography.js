const get = id => document.getElementById(id);
const japanese = window.BIBLIOGRAPHY_JA || {};
const sourceRows = window.BIBLIOGRAPHY;
const rows = [...sourceRows.filter(row => japanese[row[0]]), ...sourceRows.filter(row => !japanese[row[0]])];
const normalize = value => value.normalize('NFKC').toLowerCase();
const languages = new Intl.DisplayNames(['ja'], {type:'language'});
const params = new URLSearchParams(location.search);
const selectedAuthor = params.get('author');
const initialQuery = params.get('q');
let matches = selectedAuthor ? rows.filter(r => r[2].trim() === selectedAuthor) : rows;
if (selectedAuthor) get('query').value = selectedAuthor;
let page = 0;
const pageSize = 50;
function languageName(code) {
  try { return languages.of(code); } catch { return code; }
}
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function link(text, href) {
  const node = element('a', text);
  node.href = href;
  return node;
}
function renderCard([id, title, authors, year, translation, language, series, volume]) {
  const card = element('article', '', 'bibliography-card');
  const publication = /^\d{4}$/.test(year) ? year + '年' : '刊行年未記載';
  const note = japanese[id];
  card.append(element('p', '書誌候補 · ' + publication, 'tag'), element('h2', note?.[0] || title));
  if (note && note[0] !== title) card.append(element('small', '書誌上の表題：' + title));
  const authorLine = element('p', '', 'bibliography-author');
  if (authors && authors.trim().toLowerCase() !== '[unknown]') {
    authorLine.append(link(note?.[1] || authors, 'bibliography.html?author=' + encodeURIComponent(authors.trim())));
  } else {
    authorLine.textContent = '著者未確認';
  }
  card.append(authorLine);
  if (note) card.append(element('p', note[2]));
  if (series) card.append(element('p', series + (volume ? ' · ' + volume : ''), 'bibliography-series'));
  const details = element('details');
  details.append(element('summary', '書誌情報と出典'));
  if (note) details.append(link('日本語紹介の参照資料', note[3]));
  details.append(element('p', '原語：' + (language ? languageName(language) : '未記載')));
  if (translation) details.append(element('p', '英訳の刊行年：' + translation));
  const ids = id.split(',').map(x => x.trim()).filter(x => /^\d+$/.test(x));
  for (const sourceId of ids) {
    const sourceLine = element('p');
    sourceLine.append(link('ISFDB書誌 ' + sourceId, 'https://www.isfdb.org/cgi-bin/title.cgi?' + sourceId));
    details.append(sourceLine);
  }
  card.append(details);
  const reviewedId = window.REVIEWED_VOLUME_LINKS?.[id];
  if (reviewedId) card.append(link('巻の照合記録', 'reviewed.html#' + reviewedId));
  return card;
}
function show() {
  const start = page * pageSize;
  get('count').textContent = matches.length.toLocaleString('ja-JP') + '件 / 候補 ' + rows.length.toLocaleString('ja-JP') + '件';
  const cards = matches.slice(start, start + pageSize).map(renderCard);
  const empty = element('p', '該当する作品はありません。検索条件を変えてください。');
  get('results').replaceChildren(...(cards.length ? cards : [empty]));
  get('previous').disabled = page === 0;
  get('next').disabled = start + pageSize >= matches.length;
}
for (const code of [...new Set(rows.map(r=>r[5]).filter(Boolean))].sort()) {
  get('language').add(new Option(languageName(code), code));
}
function search() {
  const words = normalize(get('query').value).trim().split(/\s+/).filter(Boolean);
  const language = get('language').value;
  const since = get('since').valueAsNumber;
  const localized = get('localized').checked;
  matches = rows.filter(r => (!localized || japanese[r[0]]) && (!language || r[5] === language)
    && (Number.isNaN(since) || Number(r[3]) >= since)
    && (!words.length || words.every(word => normalize([r[1], r[2], r[6], ...(japanese[r[0]] || []).slice(0, 3)].join(' ')).includes(word))));
  page = 0;
  show();
}
get('search').addEventListener('submit', event => {
  event.preventDefault();
  search();
});
for (const button of document.querySelectorAll('[data-series]')) {
  button.addEventListener('click', () => {
    get('search').reset();
    get('query').value = button.dataset.series;
    search();
  });
}
get('previous').onclick = () => { page--; show(); };
get('next').onclick = () => { page++; show(); };
if (initialQuery && !selectedAuthor) {
  get('query').value = initialQuery;
  search();
} else {
  show();
}
