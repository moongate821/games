const form = document.getElementById('search');
const input = document.getElementById('q');
const results = document.getElementById('results');
const status = document.getElementById('status');
const more = document.getElementById('more');
const pageSize = 24;
const books = window.SF_TRANSLATIONS;
const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s・･]+/g, '');
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const entries = (books ?? []).map(book => ({
  book,
  terms: [book.title, book.originalTitle, book.author, book.authorOriginal,
    ...[...book.editions, ...book.sources].flatMap(edition => [edition.title, edition.translator])
  ].filter(Boolean).map(normalize)
}));
let filtered = entries;
let shown = 0;

function card({ book }) {
  const editions = book.editions.map(edition => {
    const credit = [edition.title, edition.translator && '訳 ' + edition.translator, edition.publisher, edition.year]
      .filter(Boolean).map(escape).join(' ／ ');
    return `<li><a href="${escape(edition.source)}">${credit}</a></li>`;
  }).join('');
  const sources = book.sources.map(source =>
    `<li><a href="${escape(source.source)}">${escape(source.title)}の刊行資料</a>${source.translator ? '（訳 ' + escape(source.translator) + '）' : ''}</li>`
  ).join('');
  const detail = book.detailId
    ? `<p><a href="novels.html#novel/${encodeURIComponent(book.detailId)}">詳しい作品解説を読む</a></p>`
    : '';
  return `<article class="bibliography-card">
    <h2>${escape(book.title)}</h2>
    <p>${escape(book.author)}${book.originalTitle ? ' ／ ' + escape(book.originalTitle) : ''}</p>
    <p>${escape(book.intro)}</p>
    ${detail}
    <details><summary>邦訳の書誌</summary><ul>${editions}${sources}</ul></details>
  </article>`;
}

function appendPage() {
  const next = filtered.slice(shown, shown + pageSize);
  results.insertAdjacentHTML('beforeend', next.map(card).join(''));
  shown += next.length;
  more.hidden = shown >= filtered.length;
  status.textContent = !books ? '邦訳のデータを読み込めませんでした。'
    : !filtered.length ? '条件に合う作品がありません。'
    : `${filtered.length}作品が該当（${shown}作品を表示 ／ 全${books.length}作品）`;
}

function search() {
  const query = input.value.trim().split(/\s+/).map(normalize).filter(Boolean);
  filtered = entries.filter(entry => query.every(term => entry.terms.some(value => value.includes(term))));
  results.replaceChildren();
  shown = 0;
  appendPage();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  search();
});
input.addEventListener('input', search);
document.getElementById('clear').addEventListener('click', () => {
  input.value = '';
  search();
  input.focus();
});
more.addEventListener('click', () => {
  const index = shown;
  appendPage();
  results.children[index]?.querySelector('a')?.focus();
});
input.value = new URLSearchParams(location.search).get('q') ?? '';
search();
