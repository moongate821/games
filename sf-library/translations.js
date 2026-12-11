const form = document.getElementById('search');
const input = document.getElementById('q');
const results = document.getElementById('results');
const status = document.getElementById('status');
const more = document.getElementById('more');
const category = document.getElementById('category');
const source = document.getElementById('source');
const pageSize = 24;
const books = window.SF_TRANSLATIONS;
const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s・･]+/g, '');
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const entries = (books ?? []).map(book => ({
  book,
  terms: [book.title, book.originalTitle, book.author, book.authorOriginal, book.series, ...(book.aliases ?? []),
    ...[...book.editions, ...book.sources].flatMap(edition => [edition.title, edition.author, edition.translator, edition.editor, edition.isbn])
  ].filter(Boolean).map(normalize)
}));
const kinds = [...new Set(entries.map(({ book }) => book.category))];
for (const kind of kinds) category.add(new Option(kind, kind));
const collections = {
  'hayakawa-2018': '早川書房（2018年目録から）',
  'hayakawa-2019': '早川書房（2019年目録）',
  hayakawa: '早川書房（2020〜2024年目録）',
  'hayakawa-2025': '早川書房（2025年の確認分）',
  'hayakawa-2026': '早川書房（2026年の確認分）',
  tsogen: '東京創元社の確認分',
  kokusho: '国書刊行会の確認分',
  kawade: '河出書房新社の確認分'
};
for (const [id, label] of Object.entries(collections)) source.add(new Option(label, id));
let filtered = entries;
let shown = 0;

function card({ book }) {
  const editions = book.editions.map(edition => {
    const credit = [edition.title, edition.translator && '訳 ' + edition.translator, edition.editor && '編 ' + edition.editor, edition.publisher, edition.year, edition.isbn && 'ISBN ' + edition.isbn]
      .filter(Boolean).map(escape).join(' ／ ');
    const metadata = edition.metadataSource
      ? ` <a href="${escape(edition.metadataSource)}">補足書誌</a>`
      : '';
    return `<li><a href="${escape(edition.source)}">${credit}</a>${metadata}</li>`;
  }).join('');
  const sources = book.sources.map(source =>
    `<li><a href="${escape(source.source)}">${escape(source.title)}の刊行資料</a>${source.translator ? '（訳 ' + escape(source.translator) + '）' : ''}</li>`
  ).join('');
  const detail = book.detailId
    ? `<p><a href="novels.html#novel/${encodeURIComponent(book.detailId)}">詳しい作品解説を読む</a></p>`
    : '';
  return `<article class="bibliography-card">
    <h2>${escape(book.title)}</h2>
    <p class="translation-meta">${escape(book.category)}${book.series ? ' ／ ' + escape(book.series) : ''}</p>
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
    : `${filtered.length}件が該当（${shown}件を表示 ／ 全${books.length}件）`;
}

function search() {
  const query = input.value.trim().split(/\s+/).map(normalize).filter(Boolean);
  filtered = entries.filter(({ book, terms }) =>
    (!category.value || book.category === category.value) &&
    (!source.value || (source.value === 'hayakawa' ? book.hayakawa : book.collections?.includes(source.value))) &&
    query.every(term => terms.some(value => value.includes(term)))
  );
  results.replaceChildren();
  shown = 0;
  appendPage();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  search();
});
input.addEventListener('input', search);
category.addEventListener('change', search);
source.addEventListener('change', search);
document.getElementById('clear').addEventListener('click', () => {
  form.reset();
  search();
  input.focus();
});
more.addEventListener('click', () => {
  const index = shown;
  appendPage();
  results.children[index]?.querySelector('a')?.focus();
});
const params = new URLSearchParams(location.search);
input.value = params.get('q') ?? '';
source.value = Object.prototype.hasOwnProperty.call(collections, params.get('source')) ? params.get('source') : '';
search();
