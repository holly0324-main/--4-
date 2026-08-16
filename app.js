import { pack } from './packs/dm26ex3.js';

const STORAGE_KEY = `duema4con:${pack.id}:v1`;
const BACKUP_VERSION = 1;
const target = pack.targetCopies;

const els = {
  cardList: document.querySelector('#cardList'),
  missingList: document.querySelector('#missingList'),
  completionText: document.querySelector('#completionText'),
  ownedText: document.querySelector('#ownedText'),
  missingText: document.querySelector('#missingText'),
  progressBar: document.querySelector('#progressBar'),
  missingBadge: document.querySelector('#missingBadge'),
  missingListSummary: document.querySelector('#missingListSummary'),
  checkView: document.querySelector('#checkView'),
  missingView: document.querySelector('#missingView'),
  navButtons: [...document.querySelectorAll('.nav-button')],
  filterButtons: [...document.querySelectorAll('[data-missing-filter]')],
  checkIncompleteButton: document.querySelector('#checkIncompleteButton'),
  moreButton: document.querySelector('#moreButton'),
  dataMenu: document.querySelector('#dataMenu'),
  exportButton: document.querySelector('#exportButton'),
  importInput: document.querySelector('#importInput'),
  resetButton: document.querySelector('#resetButton'),
  imageDialog: document.querySelector('#imageDialog'),
  imageDialogImg: document.querySelector('#imageDialogImg'),
  imageDialogNo: document.querySelector('#imageDialogNo'),
  imageDialogTitle: document.querySelector('#imageDialogTitle'),
  imageDialogClose: document.querySelector('#imageDialogClose'),
  toast: document.querySelector('#toast'),
};

let counts = loadCounts();
let missingFilter = 'incomplete';
let toastTimer = 0;

function loadCounts() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return Object.fromEntries(pack.cards.map(card => [card.number, clampCount(raw[card.number])]));
  } catch {
    return Object.fromEntries(pack.cards.map(card => [card.number, 0]));
  }
}

function clampCount(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(target, Math.max(0, Math.trunc(n)));
}

function saveCounts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(counts));
}

function increment(number) {
  const before = counts[number];
  if (before >= target) {
    showToast('このカードは4枚そろっています');
    return;
  }
  counts[number] = before + 1;
  saveCounts();
  vibrate(8);
  updateCard(number);
  updateSummary();
  renderMissingList();
}

function decrement(number) {
  if (counts[number] <= 0) return;
  counts[number] -= 1;
  saveCounts();
  vibrate(8);
  updateCard(number);
  updateSummary();
  renderMissingList();
}

function cardImageMarkup(card, className = 'card-thumb') {
  const number = String(card.number).padStart(3, '0');
  return `
    <button class="card-image-button" type="button" aria-label="${number} ${escapeAttribute(card.name)} の画像を拡大">
      <span class="card-image-placeholder" aria-hidden="true">${number}</span>
      <img class="${className}" src="${card.imageUrl}" alt="" loading="lazy" decoding="async">
      <span class="card-image-number" aria-hidden="true">${number}</span>
    </button>`;
}

function escapeAttribute(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function wireImageButton(container, card) {
  const button = container.querySelector('.card-image-button');
  const image = button.querySelector('img');
  image.addEventListener('load', () => button.classList.add('loaded'));
  image.addEventListener('error', () => button.classList.add('image-error'));
  button.addEventListener('click', event => {
    event.stopPropagation();
    openImageDialog(card);
  });
}

function renderCardList() {
  const fragment = document.createDocumentFragment();
  for (const card of pack.cards) {
    const row = document.createElement('article');
    row.className = 'card-row';
    row.dataset.number = String(card.number);
    row.tabIndex = 0;
    row.setAttribute('role', 'button');
    row.setAttribute('aria-label', `${card.number}番 ${card.name}。タップで1枚追加`);
    row.innerHTML = `
      ${cardImageMarkup(card)}
      <div class="card-meta">
        <p class="card-name"></p>
        <div class="card-sub">
          <span class="rarity"></span>
          <span class="pips" aria-hidden="true"></span>
        </div>
      </div>
      <div class="count-controls">
        <button class="minus-button" type="button" aria-label="1枚減らす">−</button>
        <div class="count-box" aria-label="所持数"><span><strong>0</strong>/4</span></div>
      </div>`;

    row.querySelector('.card-name').textContent = card.name;
    row.querySelector('.rarity').textContent = card.rarity;
    row.querySelector('.pips').innerHTML = Array.from({ length: target }, () => '<i class="pip"></i>').join('');
    wireImageButton(row, card);

    row.addEventListener('click', event => {
      if (event.target.closest('.minus-button, .card-image-button')) return;
      increment(card.number);
    });
    row.addEventListener('keydown', event => {
      if ((event.key === 'Enter' || event.key === ' ') && !event.target.closest('button')) {
        event.preventDefault();
        increment(card.number);
      }
    });
    row.querySelector('.minus-button').addEventListener('click', event => {
      event.stopPropagation();
      decrement(card.number);
    });

    fragment.append(row);
  }
  els.cardList.replaceChildren(fragment);
  pack.cards.forEach(card => updateCard(card.number));
}

function updateCard(number) {
  const row = els.cardList.querySelector(`[data-number="${number}"]`);
  if (!row) return;
  const count = counts[number];
  row.classList.toggle('complete', count === target);
  row.querySelector('.count-box strong').textContent = String(count);
  row.querySelector('.minus-button').disabled = count === 0;
  row.querySelectorAll('.pip').forEach((pip, index) => pip.classList.toggle('on', index < count));
  const card = pack.cards.find(item => item.number === number);
  row.setAttribute('aria-label', `${number}番 ${card?.name || ''}。所持${count}枚。タップで1枚追加`);
}

function updateSummary() {
  const values = pack.cards.map(card => counts[card.number]);
  const completed = values.filter(count => count === target).length;
  const owned = values.reduce((sum, count) => sum + count, 0);
  const total = pack.cards.length * target;
  const missing = total - owned;
  const incomplete = pack.cards.length - completed;

  els.completionText.textContent = `${completed} / ${pack.cards.length}`;
  els.ownedText.textContent = String(owned);
  els.missingText.textContent = String(missing);
  els.progressBar.style.width = `${(completed / pack.cards.length) * 100}%`;
  els.missingBadge.textContent = String(incomplete);
  els.missingBadge.hidden = incomplete === 0;
}

function renderMissingList() {
  const cards = pack.cards.filter(card => {
    if (missingFilter === 'zero') return counts[card.number] === 0;
    return counts[card.number] < target;
  });

  const missingCopies = cards.reduce((sum, card) => sum + (target - counts[card.number]), 0);
  els.missingListSummary.textContent = missingFilter === 'zero'
    ? `0枚のカード ${cards.length}種`
    : `未完成 ${cards.length}種 / あと ${missingCopies}枚`;

  if (cards.length === 0) {
    els.missingList.innerHTML = `
      <div class="empty-state">
        <strong>${missingFilter === 'zero' ? '0枚のカードはありません' : '4コン完成！'}</strong>
        ${missingFilter === 'zero' ? '全種類を1枚以上持っています。' : '通常版100種がすべて4枚そろっています。'}
      </div>`;
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const card of cards) {
    const row = document.createElement('article');
    row.className = 'missing-row';
    const count = counts[card.number];
    row.innerHTML = `
      ${cardImageMarkup(card, 'missing-thumb')}
      <div class="card-meta">
        <p class="card-name"></p>
        <div class="card-sub">
          <span class="rarity"></span>
          <span>所持 ${count}/4</span>
        </div>
      </div>
      <div class="need-count">あと ${target - count}</div>`;
    row.querySelector('.card-name').textContent = card.name;
    row.querySelector('.rarity').textContent = card.rarity;
    wireImageButton(row, card);
    fragment.append(row);
  }
  els.missingList.replaceChildren(fragment);
}

function openImageDialog(card) {
  els.imageDialogNo.textContent = `DM26-EX3 ${String(card.number).padStart(3, '0')}/100 ・ ${card.rarity}`;
  els.imageDialogTitle.textContent = card.name;
  els.imageDialogImg.src = card.imageUrl;
  els.imageDialogImg.alt = `${card.name} のカード画像`;

  if (typeof els.imageDialog.showModal === 'function') {
    els.imageDialog.showModal();
  } else {
    window.open(card.imageUrl, '_blank', 'noopener');
  }
}

function closeImageDialog() {
  if (els.imageDialog.open) els.imageDialog.close();
}

function switchView(view) {
  const showCheck = view === 'check';
  els.checkView.hidden = !showCheck;
  els.missingView.hidden = showCheck;
  for (const button of els.navButtons) {
    const active = button.dataset.view === view;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  if (!showCheck) renderMissingList();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function exportBackup() {
  const data = {
    app: 'duema-4con-checker',
    version: BACKUP_VERSION,
    packId: pack.id,
    exportedAt: new Date().toISOString(),
    counts,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${pack.id}-4con-backup.json`;
  anchor.click();
  URL.revokeObjectURL(url);
  showToast('バックアップを書き出しました');
}

async function importBackup(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data?.app !== 'duema-4con-checker' || data?.packId !== pack.id || !data?.counts) {
      throw new Error('format');
    }
    counts = Object.fromEntries(pack.cards.map(card => [card.number, clampCount(data.counts[card.number])]));
    saveCounts();
    pack.cards.forEach(card => updateCard(card.number));
    updateSummary();
    renderMissingList();
    showToast('バックアップを読み込みました');
  } catch {
    showToast('このバックアップは読み込めません');
  } finally {
    els.importInput.value = '';
  }
}

function showToast(message) {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.add('show');
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 1800);
}

function vibrate(ms) {
  if ('vibrate' in navigator) navigator.vibrate(ms);
}

els.navButtons.forEach(button => button.addEventListener('click', () => switchView(button.dataset.view)));
els.filterButtons.forEach(button => button.addEventListener('click', () => {
  missingFilter = button.dataset.missingFilter;
  els.filterButtons.forEach(item => item.classList.toggle('active', item === button));
  renderMissingList();
}));

els.checkIncompleteButton.addEventListener('click', () => {
  const first = pack.cards.find(card => counts[card.number] < target);
  if (!first) {
    showToast('全100種が4コン完成しています');
    return;
  }
  document.querySelector(`[data-number="${first.number}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

els.moreButton.addEventListener('click', () => {
  const next = els.dataMenu.hidden;
  els.dataMenu.hidden = !next;
  els.moreButton.setAttribute('aria-expanded', String(next));
});
els.exportButton.addEventListener('click', exportBackup);
els.importInput.addEventListener('change', () => {
  const [file] = els.importInput.files;
  if (file) importBackup(file);
});
els.resetButton.addEventListener('click', () => {
  if (!confirm('所持数をすべて0枚に戻します。バックアップしていないデータは元に戻せません。')) return;
  counts = Object.fromEntries(pack.cards.map(card => [card.number, 0]));
  saveCounts();
  pack.cards.forEach(card => updateCard(card.number));
  updateSummary();
  renderMissingList();
  showToast('所持数を0枚に戻しました');
});

els.imageDialogClose.addEventListener('click', closeImageDialog);
els.imageDialog.addEventListener('click', event => {
  if (event.target === els.imageDialog) closeImageDialog();
});

renderCardList();
updateSummary();
renderMissingList();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
